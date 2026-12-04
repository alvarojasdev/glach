import { Prisma } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";
import { recordAudit } from "@/shared/audit/record-audit";
import { ForbiddenError } from "@/shared/errors";
import { fieldErrors } from "@/shared/validation";
import { hashPassword } from "@/shared/auth/password";
import { parseDocument } from "../lib/identity-document";
import type { Actor } from "@/shared/auth/types";
import { canManageUsers, NEW_MEMBER_ROLE_CODE } from "../policy";
import { resolveAssignment } from "./user-assignment";
import { createUserSchema } from "../schemas/user";
import type { CreateUserField } from "../types";

export type CreateUserResult =
  | { ok: true; userId: string }
  | { ok: false; errors: Partial<Record<CreateUserField | "form", string>> };

/** Creates an active user with the temporary password chosen by the admin. Input is untrusted and validated here. */
export async function createUser(actor: Actor, input: unknown): Promise<CreateUserResult> {
  if (!canManageUsers(actor)) throw new ForbiddenError();

  const parsed = createUserSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, errors: fieldErrors<CreateUserField>(parsed.error) };
  }

  const { password, role: roleCode, nationalIdType, capitularLodgeIds: capitularInput, lodgeRoleIds: roleIdsInput, ...data } = parsed.data;
  const capitularLodgeIds = [...new Set(capitularInput)];
  const lodgeRoleIds = [...new Set(roleIdsInput)];

  if (data.nationalId) {
    const document = parseDocument(nationalIdType, data.nationalId);
    if (!document.ok) return { ok: false, errors: { nationalId: document.error } };
    data.nationalId = document.value;
  }

  if (roleCode !== NEW_MEMBER_ROLE_CODE) {
    return { ok: false, errors: { role: "Un miembro nuevo solo puede registrarse como Hermano." } };
  }

  const assignment = await resolveAssignment(actor, { role: roleCode, lodgeId: data.lodgeId, adminLodgeId: data.adminLodgeId, capitularLodgeIds, lodgeRoleIds });
  if (!assignment.ok) return assignment;
  const { role } = assignment;

  const emailTaken = await prisma.user.findFirst({
    where: { email: { equals: data.email, mode: "insensitive" } },
    select: { id: true },
  });
  if (emailTaken) return { ok: false, errors: { email: "Ya existe un usuario con este correo." } };

  try {
    const user = await prisma.user.create({
      data: {
        ...data,
        roleId: role.id,
        capitularLodges: { create: capitularLodgeIds.map((lodgeId) => ({ lodgeId })) },
        lodgeRoles: { create: lodgeRoleIds.map((lodgeRoleId) => ({ lodgeRoleId })) }, passwordHash: await hashPassword(password), status: "ACTIVE" },
    });

    await recordAudit({
      actorId: actor.id,
      lodgeId: user.lodgeId,
      action: "user.create",
      entity: "user",
      entityId: user.id,
      after: {
        email: user.email,
        role: role.code,
        degree: user.degree,
        lodgeId: user.lodgeId,
        capitularLodgeIds,
        lodgeRoleIds,
        adminLodgeId: user.adminLodgeId,
        nationalId: user.nationalId,
      },
    });

    return { ok: true, userId: user.id };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      if (String(error.meta?.target ?? "").includes("admin_lodge_id")) {
        return { ok: false, errors: { adminLodgeId: "Esta logia ya tiene un administrador." } };
      }
      return { ok: false, errors: { nationalId: "Ya existe un usuario con este documento de identidad." } };
    }
    throw error;
  }
}
