import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { recordAudit } from "@/shared/audit/record-audit";
import { ForbiddenError } from "@/shared/errors";
import type { Actor } from "@/shared/auth/types";
import { canManageLibrary } from "../policy";
import { uploadLibraryFileSchema } from "../schemas/library-file";
import type { EditAudienceState } from "../types";
import { resolveAudience } from "./resolve-audience";

const audienceSchema = uploadLibraryFileSchema.pick({ roles: true, offices: true });

async function findFile(actor: Actor, id: unknown) {
  if (!canManageLibrary(actor)) throw new ForbiddenError();
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return null;
  return prisma.libraryFile.findUnique({
    where: { id: parsed.data },
    select: { id: true, title: true, roles: { select: { role: { select: { code: true } } } }, offices: { select: { office: { select: { code: true } } } } },
  });
}

/** A file's title and who it is shared with, as role and office codes. Null when it does not exist. */
export async function getLibraryFileAudience(actor: Actor, id: unknown) {
  const file = await findFile(actor, id);
  if (!file) return null;
  return { id: file.id, title: file.title, roles: file.roles.map((row) => row.role.code), offices: file.offices.map((row) => row.office.code) };
}

/** Replaces who can see a file. */
export async function updateLibraryFileAudience(
  actor: Actor,
  id: unknown,
  input: { roles: unknown; offices: unknown },
): Promise<{ ok: true } | { ok: false; errors: EditAudienceState["errors"] }> {
  const current = await getLibraryFileAudience(actor, id);
  if (!current) return { ok: false, errors: { form: "El archivo no existe." } };

  const parsed = audienceSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: { form: "Revisa los roles y cargos seleccionados." } };
  const audience = await resolveAudience(parsed.data.roles, parsed.data.offices);
  if (audience.errors.roles || audience.errors.offices) return { ok: false, errors: audience.errors };

  await prisma.$transaction([
    prisma.libraryFileRole.deleteMany({ where: { fileId: current.id } }),
    prisma.libraryFileOffice.deleteMany({ where: { fileId: current.id } }),
    prisma.libraryFileRole.createMany({ data: audience.roleRows.map((role) => ({ fileId: current.id, roleId: role.id })) }),
    prisma.libraryFileOffice.createMany({ data: audience.officeRows.map((office) => ({ fileId: current.id, officeId: office.id })) }),
  ]);
  await recordAudit({
    actorId: actor.id,
    action: "library_file.update_audience",
    entity: "library_file",
    entityId: current.id,
    before: { roles: current.roles, offices: current.offices },
    after: { roles: audience.roles, offices: audience.offices },
  });
  return { ok: true };
}
