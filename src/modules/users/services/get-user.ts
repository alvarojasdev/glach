import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { ForbiddenError } from "@/shared/errors";
import type { Actor } from "@/shared/auth/types";
import { adminScope } from "@/shared/auth/scope";
import { SUPER_ADMIN_ROLE_CODE } from "@/shared/auth/roles";
import { memberOfLodge } from "@/shared/db/lodge-members";
import { canManageUsers } from "../policy";

/** Returns one user's profile, or null when it does not exist (or is not listable, like super admins). */
export async function getUser(actor: Actor, id: unknown) {
  if (!canManageUsers(actor)) throw new ForbiddenError();

  const parsedId = z.string().uuid().safeParse(id);
  if (!parsedId.success) return null;

  const scope = adminScope(actor);

  return prisma.user.findFirst({
    where: {
      id: parsedId.data,
      role: { code: { not: SUPER_ADMIN_ROLE_CODE } },
      ...(scope && !scope.all && memberOfLodge(scope.lodgeId)),
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      nationalId: true,
      registrationNumber: true,
      birthDate: true,
      birthPlace: true,
      nationality: true,
      maritalStatus: true,
      profession: true,
      phone: true,
      city: true,
      address: true,
      notes: true,
      emergencyContactName: true,
      emergencyContactRelationship: true,
      emergencyContactPhone: true,
      emergencyContactEmail: true,
      emergencyContactAddress: true,
      role: { select: { code: true, name: true } },
      degree: true,
      initiationDate: true,
      status: true,
      lastLoginAt: true,
      createdAt: true,
      lodge: { select: { name: true, number: true, valley: true } },
      capitularLodges: { select: { lodge: { select: { name: true, number: true, valley: true } } } },
      adminLodge: { select: { name: true, number: true } },
      lodgeRoles: { select: { lodgeRole: { select: { name: true, lodge: { select: { name: true } } } } } },
      offices: {
        where: { endDate: null },
        select: { startDate: true, office: { select: { name: true } } },
        orderBy: { office: { sortOrder: "asc" } },
      },
    },
  });
}
