import { Prisma } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";
import { ForbiddenError } from "@/shared/errors";
import type { Actor } from "@/shared/auth/types";
import { adminScope } from "@/shared/auth/scope";
import { SUPER_ADMIN_ROLE_CODE } from "@/shared/auth/roles";
import { memberOfLodge } from "@/shared/db/lodge-members";
import { nextAnniversary } from "@/shared/time";
import { canManageUsers } from "../policy";
import { userFiltersSchema } from "../schemas/user-filters";

/**
 * Ids of users matching a free-text search. Every word must match the first name, last name, registration number or email,
 * ignoring case and accents, so "juan perez" finds Juan Pérez.
 */
async function searchUserIds(query: string): Promise<string[]> {
  const terms = query.split(/\s+/).filter(Boolean);
  const conditions = terms.map((term) => {
    const pattern = `%${term.replace(/[\\%_]/g, "\\$&")}%`;
    return Prisma.sql`(unaccent(first_name) ILIKE unaccent(${pattern})
      OR unaccent(last_name) ILIKE unaccent(${pattern})
      OR unaccent(COALESCE(registration_number, '')) ILIKE unaccent(${pattern})
      OR unaccent(email) ILIKE unaccent(${pattern}))`;
  });
  if (conditions.length === 0) return [];

  const rows = await prisma.$queryRaw<{ id: string }[]>(
    Prisma.sql`SELECT id FROM users WHERE ${Prisma.join(conditions, " AND ")}`,
  );
  return rows.map((row) => row.id);
}

/** Lists users. `filters` is untrusted (URL query or JSON) and validated here. */
export async function listUsers(actor: Actor, filters: unknown = {}) {
  if (!canManageUsers(actor)) throw new ForbiddenError();

  const { q, lodgeId: requestedLodgeId, office, role } = userFiltersSchema.parse(filters ?? {});

  // A lodge administrator only ever sees their own lodge, whatever the filter says.
  const scope = adminScope(actor);
  const lodgeId = scope && !scope.all ? scope.lodgeId : requestedLodgeId;

  const searchIds = q ? await searchUserIds(q) : undefined;

  const where: Prisma.UserWhereInput = {
    // Super admins are system accounts, not lodge members, so they are not listed.
    role: { code: role && role !== SUPER_ADMIN_ROLE_CODE ? role : { not: SUPER_ADMIN_ROLE_CODE } },
    ...(lodgeId && memberOfLodge(lodgeId)),
    ...(office && { offices: { some: { endDate: null, office: { code: office } } } }),
    ...(searchIds && { id: { in: searchIds } }),
  };

  return prisma.user.findMany({
    where,
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      registrationNumber: true,
      initiationDate: true,
      lodgeId: true,
      role: { select: { code: true, name: true, scope: true, canManageUsers: true, canManageLodges: true, canManageAgenda: true, canManageLibrary: true, canManageCatalogs: true } },
      degree: true,
      status: true,
      lodge: { select: { name: true, number: true } },
      capitularLodges: { select: { lodgeId: true, lodge: { select: { name: true, number: true } } } },
      offices: {
        where: { endDate: null },
        select: { office: { select: { name: true } } },
        orderBy: { office: { sortOrder: "asc" } },
      },
    },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });
}

/** Offices for the "office" filter, in catalog order. */
export async function listOfficeOptions(actor: Actor) {
  if (!canManageUsers(actor)) throw new ForbiddenError();

  // Lodge offices belong to each lodge: a lodge administrator only sees their own.
  const scope = adminScope(actor);
  const offices = await prisma.office.findMany({
    where: scope && !scope.all ? { OR: [{ scope: "GRAND" }, { lodgeId: scope.lodgeId }] } : {},
    select: { code: true, name: true, scope: true, lodgeId: true, lodge: { select: { name: true, number: true, type: true } } },
    orderBy: [{ scope: "asc" }, { lodge: { name: "asc" } }, { sortOrder: "asc" }],
  });
  return offices.map(({ lodge, ...office }) => ({
    ...office,
    lodgeName: lodge ? `${lodge.name}${lodge.number ? ` N° ${lodge.number}` : ""}` : null,
    lodgeType: lodge?.type ?? null,
  }));
}

/** Informational roles each lodge defines, for the member form. A lodge administrator only sees their own lodge's. */
export async function listLodgeRoleOptions(actor: Actor) {
  if (!canManageUsers(actor)) throw new ForbiddenError();
  const scope = adminScope(actor);
  const roles = await prisma.lodgeRole.findMany({
    where: scope && !scope.all ? { lodgeId: scope.lodgeId } : {},
    select: { id: true, name: true, lodgeId: true },
    orderBy: [{ lodge: { name: "asc" } }, { sortOrder: "asc" }],
  });
  return roles;
}

/** Headline numbers and upcoming birthdays for the member roll, limited to the actor's scope. */
export async function getMemberOverview(actor: Actor, filters: unknown = {}, birthdayWindowDays = 30) {
  if (!canManageUsers(actor)) throw new ForbiddenError();

  const { lodgeId: requestedLodgeId } = userFiltersSchema.parse(filters ?? {});
  const scope = adminScope(actor);
  const lodgeId = scope && !scope.all ? scope.lodgeId : requestedLodgeId;
  const base: Prisma.UserWhereInput = { role: { code: { not: SUPER_ADMIN_ROLE_CODE } }, ...(lodgeId && memberOfLodge(lodgeId)) };

  const [byStatus, withBirthDate] = await Promise.all([
    prisma.user.groupBy({ by: ["status"], where: base, _count: { _all: true } }),
    prisma.user.findMany({
      where: { ...base, status: "ACTIVE", birthDate: { not: null } },
      select: { id: true, firstName: true, lastName: true, birthDate: true },
    }),
  ]);

  const count = (status: string) => byStatus.find((row) => row.status === status)?._count._all ?? 0;
  const total = byStatus.reduce((sum, row) => sum + row._count._all, 0);

  const birthdays = withBirthDate
    .map((row) => ({ ...row, ...nextAnniversary(row.birthDate!) }))
    .filter((row) => row.days <= birthdayWindowDays)
    .sort((a, b) => a.days - b.days)
    .map(({ id, firstName, lastName, date, days, years }) => ({ id, firstName, lastName, date, days, turns: years }));

  return {
    stats: { total, active: count("ACTIVE"), suspended: count("SUSPENDED"), deceased: count("DECEASED") },
    birthdays,
  };
}
