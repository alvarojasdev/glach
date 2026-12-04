import { prisma } from "@/shared/db/prisma";
import { recordAudit } from "@/shared/audit/record-audit";
import { ForbiddenError } from "@/shared/errors";
import { fieldErrors } from "@/shared/validation";
import { isLodgeMasterCode } from "@/shared/offices";
import type { Actor } from "@/shared/auth/types";
import { canManageCatalogs } from "../policy";
import { codeFromName, lodgeCatalogSchema } from "../schemas/catalog";
import type { CatalogResult } from "../types";

// Every lodge has the same offices. Each lodge keeps its own rows (its history and holders point to them),
// and this is the only place that changes them: always in all lodges at once. Rows are matched by name.

type Field = "name" | "sortOrder";

async function loadCommon(actor: Actor) {
  if (!canManageCatalogs(actor)) throw new ForbiddenError();
  const rows = await prisma.office.findMany({
    where: { scope: "LODGE" },
    include: { _count: { select: { userOffices: true, libraryFiles: true } } },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  });
  const byName = new Map<string, { id: number; name: string; sortOrder: number; inUse: boolean; isMaster: boolean }>();
  for (const row of rows) {
    const entry = byName.get(row.name) ?? { id: row.id, name: row.name, sortOrder: row.sortOrder, inUse: false, isMaster: false };
    entry.id = Math.min(entry.id, row.id);
    entry.inUse ||= row._count.userOffices + row._count.libraryFiles > 0;
    entry.isMaster ||= isLodgeMasterCode(row.code);
    byName.set(row.name, entry);
  }
  return [...byName.values()];
}

/** The offices every lodge has. `id` identifies one of them in the screens. */
export const listCommonLodgeOffices = (actor: Actor) => loadCommon(actor);

export async function getCommonLodgeOffice(actor: Actor, id: number) {
  return (await loadCommon(actor)).find((office) => office.id === id) ?? null;
}

/** Creates (id null) or updates an office in every lodge. Input is untrusted. */
export async function saveCommonLodgeOffice(actor: Actor, id: number | null, input: unknown): Promise<CatalogResult<Field>> {
  const offices = await loadCommon(actor);
  const parsed = lodgeCatalogSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: fieldErrors<Field>(parsed.error) };
  const data = parsed.data;

  const current = id === null ? null : offices.find((office) => office.id === id);
  if (current === undefined) return { ok: false, errors: { form: "El cargo no existe." } };
  if (offices.some((office) => office !== current && office.name.toLowerCase() === data.name.toLowerCase())) {
    return { ok: false, errors: { name: "Ya existe un cargo de logia con ese nombre." } };
  }

  if (current) {
    await prisma.office.updateMany({ where: { scope: "LODGE", name: current.name }, data });
  } else {
    const base = codeFromName(data.name).slice(0, 40);
    // Those codes give administrator access and belong to the existing Venerable Master office.
    if (base === "VENERABLE_MAESTRO" || base === "WORSHIPFUL_MASTER") return { ok: false, errors: { name: "Ese nombre está reservado." } };
    const lodges = await prisma.lodge.findMany({ select: { id: true } });
    const taken = new Set((await prisma.office.findMany({ select: { code: true } })).map((office) => office.code));
    await prisma.office.createMany({
      data: lodges.map((lodge) => {
        const stem = `${base}_${lodge.id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
        let code = stem;
        for (let n = 2; taken.has(code); n++) code = `${stem}_${n}`;
        return { ...data, code, scope: "LODGE" as const, lodgeId: lodge.id };
      }),
    });
  }
  await recordAudit({
    actorId: actor.id,
    action: current ? "lodge_office.update_all" : "lodge_office.create_all",
    entity: "office",
    entityId: current ? String(current.id) : data.name,
    ...(current && { before: { name: current.name, sortOrder: current.sortOrder } }),
    after: data,
  });
  return { ok: true };
}

/** Removes an office from every lodge, unless any lodge has used it. */
export async function deleteCommonLodgeOffice(actor: Actor, id: number): Promise<{ ok: true } | { ok: false; error: string }> {
  const office = await getCommonLodgeOffice(actor, id);
  if (!office) return { ok: false, error: "El cargo no existe." };
  if (office.isMaster) return { ok: false, error: "El Venerable Maestro no se puede eliminar: da acceso de administrador de logia." };
  if (office.inUse) return { ok: false, error: "No se puede eliminar: el cargo está en uso (historial o biblioteca)." };
  await prisma.office.deleteMany({ where: { scope: "LODGE", name: office.name } });
  await recordAudit({ actorId: actor.id, action: "lodge_office.delete_all", entity: "office", entityId: String(id), before: { name: office.name } });
  return { ok: true };
}
