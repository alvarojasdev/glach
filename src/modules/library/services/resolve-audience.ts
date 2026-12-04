import { prisma } from "@/shared/db/prisma";
import { SUPER_ADMIN_ROLE_CODE } from "@/shared/auth/roles";

/** Turns the chosen role and office codes into rows, with an error per list that has an unknown code. */
export async function resolveAudience(roleCodes: string[], officeCodes: string[]) {
  const roles = [...new Set(roleCodes)];
  const offices = [...new Set(officeCodes)];
  // SUPER_ADMIN always has access and is not grantable; every other role in the catalog is.
  const [roleRows, officeRows] = await Promise.all([
    prisma.role.findMany({ where: { code: { in: roles, not: SUPER_ADMIN_ROLE_CODE } }, select: { id: true } }),
    prisma.office.findMany({ where: { code: { in: offices } }, select: { id: true } }),
  ]);
  const errors: { roles?: string; offices?: string } = {};
  if (roleRows.length !== roles.length) errors.roles = "Selecciona roles válidos.";
  if (officeRows.length !== offices.length) errors.offices = "Selecciona cargos válidos.";
  return { roles, offices, roleRows, officeRows, errors };
}
