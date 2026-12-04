import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { recordAudit } from "@/shared/audit/record-audit";
import { ForbiddenError } from "@/shared/errors";
import { fieldErrors } from "@/shared/validation";
import { hashPassword } from "@/shared/auth/password";
import { SUPER_ADMIN_ROLE_CODE } from "@/shared/auth/roles";
import { adminScope } from "@/shared/auth/scope";
import { memberOfLodge } from "@/shared/db/lodge-members";
import { documentTypeOf, parseDocument } from "../lib/identity-document";
import type { Actor } from "@/shared/auth/types";
import { assignableRoles, canHoldOffice, canManageUsers, NEW_MEMBER_ROLE_CODE } from "../policy";
import { updateUserSchema } from "../schemas/user";
import type { CreateUserField } from "../types";
import { resolveAssignment } from "./user-assignment";

export type UpdateUserResult =
  | { ok: true; userId: string }
  | { ok: false; errors: Partial<Record<CreateUserField | "form", string>> };

/** The user as the edit form needs it, or null when missing or outside the actor's reach. */
export async function getUserForEdit(actor: Actor, id: unknown) {
  if (!canManageUsers(actor)) throw new ForbiddenError();
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return null;
  const scope = adminScope(actor);

  const user = await prisma.user.findFirst({
    where: {
      id: parsed.data,
      role: { code: { not: SUPER_ADMIN_ROLE_CODE } },
      ...(scope && !scope.all && memberOfLodge(scope.lodgeId)),
    },
    include: {
      role: true,
      capitularLodges: { select: { lodgeId: true } },
      lodgeRoles: { select: { lodgeRoleId: true } },
    },
  });
  if (!user) return null;
  // Someone whose role the actor could not hand out (an administrator, for a lodge admin) is not theirs to edit, except themselves.
  if (user.id !== actor.id && !assignableRoles(actor, [user.role]).length) return null;
  return user;
}

const day = (date: Date | null) => (date ? date.toISOString().slice(0, 10) : "");

/** Form values of a stored user, as strings (the shape the form works with). */
export function toFormValues(user: NonNullable<Awaited<ReturnType<typeof getUserForEdit>>>) {
  return {
    firstName: user.firstName,
    lastName: user.lastName,
    nationalIdType: documentTypeOf(user.nationalId ?? ""),
    nationalId: user.nationalId ?? "",
    birthDate: day(user.birthDate),
    initiationDate: day(user.initiationDate),
    birthPlace: user.birthPlace ?? "",
    nationality: user.nationality ?? "",
    maritalStatus: user.maritalStatus ?? "",
    profession: user.profession ?? "",
    phone: user.phone ?? "",
    email: user.email,
    city: user.city ?? "",
    address: user.address ?? "",
    notes: user.notes ?? "",
    emergencyContactName: user.emergencyContactName ?? "",
    emergencyContactRelationship: user.emergencyContactRelationship ?? "",
    emergencyContactPhone: user.emergencyContactPhone ?? "",
    emergencyContactEmail: user.emergencyContactEmail ?? "",
    emergencyContactAddress: user.emergencyContactAddress ?? "",
    role: user.role.code,
    degree: user.degree,
    lodgeId: user.lodgeId ?? "",
    adminLodgeId: user.adminLodgeId ?? "",
    password: "",
  };
}

/** Updates a member's data, role and lodges. A new password is optional. Input is untrusted and validated here. */
export async function updateUser(actor: Actor, id: string, input: unknown): Promise<UpdateUserResult> {
  if (!canManageUsers(actor)) throw new ForbiddenError();

  const current = await getUserForEdit(actor, id);
  if (!current) return { ok: false, errors: { form: "El miembro no existe o no puedes editarlo." } };

  const parsed = updateUserSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: fieldErrors<CreateUserField>(parsed.error) };

  const { password, role: roleCode, nationalIdType, capitularLodgeIds: capitularInput, lodgeRoleIds: roleIdsInput, ...data } = parsed.data;
  const capitularLodgeIds = [...new Set(capitularInput)];
  const lodgeRoleIds = [...new Set(roleIdsInput)];

  // A document saved before these rules is only validated once it is changed.
  if (data.nationalId && data.nationalId !== current.nationalId) {
    const document = parseDocument(nationalIdType, data.nationalId);
    if (!document.ok) return { ok: false, errors: { nationalId: document.error } };
    data.nationalId = document.value;
  }

  if (roleCode !== current.role.code && roleCode !== NEW_MEMBER_ROLE_CODE) {
    return { ok: false, errors: { role: "Por ahora solo se puede asignar el rol Hermano." } };
  }

  const assignment = await resolveAssignment(
    actor,
    { role: roleCode, lodgeId: data.lodgeId, adminLodgeId: data.adminLodgeId, capitularLodgeIds, lodgeRoleIds },
    { userId: current.id, roleCode: current.role.code },
  );
  if (!assignment.ok) return assignment;
  const { role } = assignment;

  if (!canHoldOffice(data.degree)) {
    const openTerms = await prisma.userOffice.count({ where: { userId: current.id, endDate: null } });
    if (openTerms > 0) return { ok: false, errors: { degree: "Tiene cargos vigentes; termínalos antes de dejarlo como aprendiz o profano." } };
  }

  const emailTaken = await prisma.user.findFirst({
    where: { email: { equals: data.email, mode: "insensitive" }, NOT: { id: current.id } },
    select: { id: true },
  });
  if (emailTaken) return { ok: false, errors: { email: "Ya existe un usuario con este correo." } };

  try {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: current.id },
        data: {
          ...data,
          // A cleared optional field must really be cleared (undefined would leave the old value).
          lodgeId: data.lodgeId ?? null,
          adminLodgeId: data.adminLodgeId ?? null,
          nationalId: data.nationalId ?? null,
          birthDate: data.birthDate ?? null,
          initiationDate: data.initiationDate ?? null,
          birthPlace: data.birthPlace ?? null,
          nationality: data.nationality ?? null,
          maritalStatus: data.maritalStatus ?? null,
          profession: data.profession ?? null,
          phone: data.phone ?? null,
          city: data.city ?? null,
          address: data.address ?? null,
          notes: data.notes ?? null,
          emergencyContactName: data.emergencyContactName ?? null,
          emergencyContactRelationship: data.emergencyContactRelationship ?? null,
          emergencyContactPhone: data.emergencyContactPhone ?? null,
          emergencyContactEmail: data.emergencyContactEmail ?? null,
          emergencyContactAddress: data.emergencyContactAddress ?? null,
          roleId: role.id,
          ...(password && { passwordHash: await hashPassword(password) }),
        },
      });
      await tx.userCapitularLodge.deleteMany({ where: { userId: current.id } });
      if (capitularLodgeIds.length) await tx.userCapitularLodge.createMany({ data: capitularLodgeIds.map((lodgeId) => ({ userId: current.id, lodgeId })) });
      await tx.userLodgeRole.deleteMany({ where: { userId: current.id } });
      if (lodgeRoleIds.length) await tx.userLodgeRole.createMany({ data: lodgeRoleIds.map((lodgeRoleId) => ({ userId: current.id, lodgeRoleId })) });
    });

    await recordAudit({
      actorId: actor.id,
      lodgeId: data.lodgeId ?? current.lodgeId,
      action: "user.update",
      entity: "user",
      entityId: current.id,
      before: { email: current.email, role: current.role.code, degree: current.degree, lodgeId: current.lodgeId },
      after: { email: data.email, role: role.code, degree: data.degree, lodgeId: data.lodgeId ?? null, capitularLodgeIds, lodgeRoleIds, passwordChanged: Boolean(password) },
    });
    return { ok: true, userId: current.id };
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
