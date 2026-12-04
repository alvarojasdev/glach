import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { recordAudit } from "@/shared/audit/record-audit";
import { ForbiddenError } from "@/shared/errors";
import { adminScope, canAccessLodge, type AdminScope } from "@/shared/auth/scope";
import { today } from "@/shared/time";
import type { Actor } from "@/shared/auth/types";
import { canHoldOffice, canManageUsers, officeAccess } from "../policy";
import { grantGrandMaster, grantLodgeAdmin, revokeGrandMaster, revokeLodgeAdmin } from "./office-access";
import { getUserForEdit } from "./update-user";

type Result = { ok: true } | { ok: false; error: string };

// A lodge administrator cannot appoint administrators, so the office that grants access is reserved.
const MASTER_ONLY_GLOBAL = "Solo un administrador general puede nombrar o terminar al Venerable Maestro, porque el cargo da acceso de administrador.";

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Ingresa una fecha válida.")
  .transform((value) => new Date(`${value}T00:00:00.000Z`))
  .refine((date) => !Number.isNaN(date.getTime()), "Ingresa una fecha válida.");

/** An office is the actor's to hand out when it is a Grand Lodge one (global admins) or belongs to a lodge in their reach. */
function officeInReach(scope: AdminScope, office: { lodgeId: string | null }) {
  return office.lodgeId ? canAccessLodge(scope, office.lodgeId) : scope.all;
}

/** Offices this member can be given by the actor: those of the member's own lodges, plus Grand Lodge ones for global admins. */
export async function listAssignableOffices(actor: Actor, userId: unknown) {
  if (!canManageUsers(actor)) throw new ForbiddenError();
  const member = await getUserForEdit(actor, userId);
  const scope = adminScope(actor);
  if (!member || !scope || !canHoldOffice(member.degree)) return [];

  const lodgeIds = [member.lodgeId, ...member.capitularLodges.map((row) => row.lodgeId)].filter((id): id is string => Boolean(id));
  const offices = await prisma.office.findMany({
    where: { OR: [{ lodgeId: { in: lodgeIds } }, ...(scope.all ? [{ scope: "GRAND" as const }] : [])] },
    select: { id: true, code: true, name: true, lodgeId: true, lodge: { select: { name: true, type: true } } },
    orderBy: [{ scope: "asc" }, { lodge: { name: "asc" } }, { sortOrder: "asc" }],
  });
  return offices
    .filter((office) => officeInReach(scope, office))
    .map((office) => ({
      id: office.id,
      name: office.name,
      lodgeName: office.lodge?.name ?? null,
      lodgeType: office.lodge?.type ?? null,
      access: officeAccess(office),
    }));
}

/** The member's office history, current terms first. */
export async function listUserTerms(actor: Actor, userId: unknown) {
  if (!canManageUsers(actor)) throw new ForbiddenError();
  const member = await getUserForEdit(actor, userId);
  if (!member) return [];
  const terms = await prisma.userOffice.findMany({
    where: { userId: member.id },
    select: { id: true, startDate: true, endDate: true, office: { select: { code: true, name: true, lodgeId: true } }, lodge: { select: { name: true, type: true } } },
    orderBy: [{ endDate: { sort: "desc", nulls: "first" } }, { startDate: "desc" }],
  });
  const scope = adminScope(actor);
  // Only terms the actor can manage may be ended from the screen.
  return terms.map((term) => {
    const access = officeAccess(term.office);
    return { ...term, access, canEnd: Boolean(scope && officeInReach(scope, term.office) && (!access || scope.all)) };
  });
}

/**
 * Records a term of an office: current when there is no end date, past otherwise.
 * One person holds a given office at a time, so periods of the same office cannot overlap.
 */
export async function assignOffice(actor: Actor, userId: string, input: { officeId: unknown; startDate: unknown; endDate?: unknown }): Promise<Result> {
  if (!canManageUsers(actor)) throw new ForbiddenError();
  const member = await getUserForEdit(actor, userId);
  const scope = adminScope(actor);
  if (!member || !scope) return { ok: false, error: "El miembro no existe o no puedes editarlo." };

  if (!canHoldOffice(member.degree)) return { ok: false, error: "Un aprendiz no puede tener ningún cargo." };

  const officeId = z.coerce.number().int().positive().safeParse(input.officeId);
  const startDate = dateSchema.safeParse(input.startDate);
  if (!officeId.success) return { ok: false, error: "Selecciona un cargo." };
  if (!startDate.success) return { ok: false, error: "Ingresa una fecha de inicio válida." };
  const todayDate = today();
  if (startDate.data > todayDate) return { ok: false, error: "La fecha de inicio no puede ser futura." };

  let endDate: Date | null = null;
  if (input.endDate) {
    const parsed = dateSchema.safeParse(input.endDate);
    if (!parsed.success) return { ok: false, error: "Ingresa una fecha de término válida." };
    if (parsed.data < startDate.data) return { ok: false, error: "El término no puede ser anterior al inicio." };
    if (parsed.data > todayDate) return { ok: false, error: "La fecha de término no puede ser futura." };
    endDate = parsed.data;
  }

  const office = await prisma.office.findUnique({ where: { id: officeId.data }, select: { id: true, code: true, name: true, lodgeId: true } });
  if (!office || !officeInReach(scope, office)) return { ok: false, error: "No puedes asignar este cargo." };

  // A lodge office is held in its own lodge, by a member of it.
  if (office.lodgeId) {
    const belongs = member.lodgeId === office.lodgeId || member.capitularLodges.some((row) => row.lodgeId === office.lodgeId);
    if (!belongs) return { ok: false, error: "El miembro no pertenece a la logia de este cargo." };
  }

  // A term may start the same day the previous one ends.
  const holder = await prisma.userOffice.findFirst({
    where: {
      officeId: office.id,
      OR: [{ endDate: null }, { endDate: { gt: startDate.data } }],
      ...(endDate && { startDate: { lt: endDate } }),
    },
    select: { startDate: true, endDate: true, user: { select: { firstName: true, lastName: true } } },
  });
  if (holder) {
    const period = `desde ${holder.startDate.toISOString().slice(0, 10)}${holder.endDate ? ` hasta ${holder.endDate.toISOString().slice(0, 10)}` : ", vigente"}`;
    return { ok: false, error: `Las fechas se cruzan con el período de ${holder.user.firstName} ${holder.user.lastName} en este cargo (${period}).` };
  }

  // Only a current term gives access; recording a past one changes nothing.
  const gives = endDate ? null : officeAccess(office);
  if (gives && !scope.all) return { ok: false, error: MASTER_ONLY_GLOBAL };

  let saved;
  try {
    saved = await prisma.$transaction(async (tx) => {
      const seat = gives === "lodge" && office.lodgeId ? await grantLodgeAdmin(tx, member.id, office.lodgeId) : null;
      if (seat && !seat.ok) return seat;
      const change = gives === "grand" ? await grantGrandMaster(tx, member.id) : (seat?.change ?? null);
      const term = await tx.userOffice.create({
        data: { userId: member.id, officeId: office.id, lodgeId: office.lodgeId, startDate: startDate.data, endDate },
      });
      return { ok: true as const, term, change };
    });
  } catch (error) {
    // Someone else took the administrator seat in the meantime.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return { ok: false, error: "Esta logia ya tiene un administrador." };
    throw error;
  }
  if (!saved.ok) return saved;
  const { term, change } = saved;
  await recordAudit({
    actorId: actor.id,
    lodgeId: office.lodgeId,
    action: "user_office.assign",
    entity: "user_office",
    entityId: term.id,
    after: { userId: member.id, office: office.name, startDate: startDate.data.toISOString().slice(0, 10), endDate: endDate?.toISOString().slice(0, 10) ?? null },
  });
  if (change) await recordAudit({ actorId: actor.id, lodgeId: office.lodgeId, action: "user.admin_access_grant", entity: "user", entityId: member.id, ...change });
  return { ok: true };
}

/** Closes a term on the given date (not before it started). */
export async function endOffice(actor: Actor, termId: string, endDateInput: unknown): Promise<Result> {
  if (!canManageUsers(actor)) throw new ForbiddenError();
  const scope = adminScope(actor);
  const id = z.string().uuid().safeParse(termId);
  if (!scope || !id.success) return { ok: false, error: "El período no existe." };

  const term = await prisma.userOffice.findUnique({
    where: { id: id.data },
    select: { id: true, userId: true, officeId: true, startDate: true, endDate: true, office: { select: { code: true, name: true, lodgeId: true } } },
  });
  if (!term || !officeInReach(scope, term.office) || !(await getUserForEdit(actor, term.userId))) {
    return { ok: false, error: "El período no existe." };
  }
  if (term.endDate) return { ok: false, error: "Este período ya terminó." };
  const gives = officeAccess(term.office);
  if (gives && !scope.all) return { ok: false, error: MASTER_ONLY_GLOBAL };

  const endDate = dateSchema.safeParse(endDateInput);
  if (!endDate.success) return { ok: false, error: "Ingresa una fecha de término válida." };
  if (endDate.data < term.startDate) return { ok: false, error: "El término no puede ser anterior al inicio." };

  if (endDate.data > today()) return { ok: false, error: "La fecha de término no puede ser futura." };

  const change = await prisma.$transaction(async (tx) => {
    await tx.userOffice.update({ where: { id: term.id }, data: { endDate: endDate.data } });
    if (!gives) return null;
    // The access stays while another current term of the office remains.
    const others = await tx.userOffice.count({ where: { userId: term.userId, officeId: term.officeId, endDate: null } });
    if (others) return null;
    if (gives === "grand") return revokeGrandMaster(tx, term.userId);
    return term.office.lodgeId ? revokeLodgeAdmin(tx, term.userId, term.office.lodgeId) : null;
  });
  await recordAudit({
    actorId: actor.id,
    lodgeId: term.office.lodgeId,
    action: "user_office.end",
    entity: "user_office",
    entityId: term.id,
    after: { userId: term.userId, office: term.office.name, endDate: endDate.data.toISOString().slice(0, 10) },
  });
  if (change) await recordAudit({ actorId: actor.id, lodgeId: term.office.lodgeId, action: "user.admin_access_revoke", entity: "user", entityId: term.userId, ...change });
  return { ok: true };
}
