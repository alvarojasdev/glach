import type { Prisma } from "@prisma/client";
import { GRAND_OFFICER_ADMIN_ROLE_CODE, LODGE_ADMIN_ROLE_CODE } from "@/shared/auth/roles";
import { NEW_MEMBER_ROLE_CODE, officeAccess } from "../policy";

// Some offices carry access (see officeAccess): it is granted when a current term starts and taken back
// when the term ends. Venerable Master: administrator of the lodge. Grand Master: global administrator.

type Tx = Prisma.TransactionClient;
type Change = { before: { role: string; adminLodgeId: string | null }; after: { role: string; adminLodgeId: string | null } };

async function setAccess(tx: Tx, userId: string, roleCode: string, adminLodgeId: string | null) {
  const role = await tx.role.findUniqueOrThrow({ where: { code: roleCode }, select: { id: true } });
  await tx.user.update({ where: { id: userId }, data: { roleId: role.id, adminLodgeId } });
}

const member = { select: { adminLodgeId: true, role: { select: { code: true, scope: true } } } } as const;

/**
 * Makes the member the administrator of the lodge. Returns null when nothing changes (global administrators
 * already reach every lodge, or the member already administers it) and an error when someone else holds the seat.
 */
export async function grantLodgeAdmin(tx: Tx, userId: string, lodgeId: string): Promise<{ ok: true; change: Change | null } | { ok: false; error: string }> {
  const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, ...member });
  if (user.role.scope === "GLOBAL") return { ok: true, change: null };
  if (user.adminLodgeId && user.adminLodgeId !== lodgeId) {
    return { ok: false, error: "Este miembro ya administra otra logia. Termina ese período antes de asignarle este cargo." };
  }

  const holder = await tx.user.findUnique({ where: { adminLodgeId: lodgeId }, select: { id: true, firstName: true, lastName: true } });
  if (holder && holder.id !== userId) {
    return { ok: false, error: `${holder.firstName} ${holder.lastName} ya administra esta logia. Termina su período o quítale el acceso antes.` };
  }
  if (user.role.code === LODGE_ADMIN_ROLE_CODE && user.adminLodgeId === lodgeId) return { ok: true, change: null };

  await setAccess(tx, userId, LODGE_ADMIN_ROLE_CODE, lodgeId);
  return {
    ok: true,
    change: { before: { role: user.role.code, adminLodgeId: user.adminLodgeId }, after: { role: LODGE_ADMIN_ROLE_CODE, adminLodgeId: lodgeId } },
  };
}

/** Returns the member to the brother role if they administer that lodge. Returns null when there was nothing to take back. */
export async function revokeLodgeAdmin(tx: Tx, userId: string, lodgeId: string): Promise<Change | null> {
  const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, ...member });
  if (user.role.code !== LODGE_ADMIN_ROLE_CODE || user.adminLodgeId !== lodgeId) return null;

  await setAccess(tx, userId, NEW_MEMBER_ROLE_CODE, null);
  return { before: { role: user.role.code, adminLodgeId: lodgeId }, after: { role: NEW_MEMBER_ROLE_CODE, adminLodgeId: null } };
}

/** Gives the member the Grand Master's global access. Returns null when they already reach the whole system. */
export async function grantGrandMaster(tx: Tx, userId: string): Promise<Change | null> {
  const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, ...member });
  if (user.role.scope === "GLOBAL") return null;

  // A global administrator holds no lodge seat; a current Venerable Master term gets it back afterwards.
  await setAccess(tx, userId, GRAND_OFFICER_ADMIN_ROLE_CODE, null);
  return { before: { role: user.role.code, adminLodgeId: user.adminLodgeId }, after: { role: GRAND_OFFICER_ADMIN_ROLE_CODE, adminLodgeId: null } };
}

/** Takes the Grand Master's access back, leaving the member with what their other current offices give. */
export async function revokeGrandMaster(tx: Tx, userId: string): Promise<Change | null> {
  const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, ...member });
  if (user.role.code !== GRAND_OFFICER_ADMIN_ROLE_CODE) return null;

  await setAccess(tx, userId, NEW_MEMBER_ROLE_CODE, null);
  const terms = await tx.userOffice.findMany({
    where: { userId, endDate: null },
    select: { office: { select: { code: true, lodgeId: true } } },
    orderBy: { startDate: "desc" },
  });
  for (const { office } of terms) {
    if (officeAccess(office) !== "lodge" || !office.lodgeId) continue;
    const restored = await grantLodgeAdmin(tx, userId, office.lodgeId);
    if (restored.ok && restored.change) return { before: { role: user.role.code, adminLodgeId: null }, after: restored.change.after };
  }
  return { before: { role: user.role.code, adminLodgeId: null }, after: { role: NEW_MEMBER_ROLE_CODE, adminLodgeId: null } };
}
