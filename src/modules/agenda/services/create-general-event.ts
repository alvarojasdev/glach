import { prisma } from "@/shared/db/prisma";
import { recordAudit } from "@/shared/audit/record-audit";
import { ForbiddenError } from "@/shared/errors";
import { fieldErrors } from "@/shared/validation";
import type { Actor } from "@/shared/auth/types";
import { adminScope, canAccessLodge } from "@/shared/auth/scope";
import { SUPER_ADMIN_ROLE_CODE } from "@/shared/auth/roles";
import { memberOfLodge } from "@/shared/db/lodge-members";
import { canManageEvents } from "../policy";
import { createGeneralEventSchema } from "../schemas/general-event";
import type { GeneralEventField } from "../types";

export type CreateGeneralEventResult =
  | { ok: true; eventId: string }
  | { ok: false; errors: Partial<Record<GeneralEventField | "form", string>> };

const toTime = (value?: string) => (value ? new Date(`1970-01-01T${value}:00Z`) : undefined);

/**
 * Creates an event for everyone, for one lodge, or for selected people (optional).
 * Input is untrusted: audience, lodge and participants are all checked against the actor's scope here.
 */
export async function createGeneralEvent(actor: Actor, input: unknown): Promise<CreateGeneralEventResult> {
  if (!canManageEvents(actor)) throw new ForbiddenError();
  const scope = adminScope(actor);
  if (!scope) throw new ForbiddenError();

  const parsed = createGeneralEventSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: fieldErrors<GeneralEventField>(parsed.error) };

  const { title, date, startTime, endTime, location, description, audience, participantIds } = parsed.data;

  // Lodges only count for audience LODGE. A lodge administrator can only address their own lodge,
  // never "everyone".
  let lodgeIds = audience === "LODGE" ? [...new Set(parsed.data.lodgeIds)] : [];
  if (!scope.all) {
    if (audience === "EVERYONE") {
      return { ok: false, errors: { audience: "Solo puedes crear eventos para tu logia." } };
    }
    if (audience === "LODGE") lodgeIds = [scope.lodgeId];
  }
  // Checked here, after a lodge administrator got their lodge: their form does not ask for it.
  if (audience === "LODGE" && lodgeIds.length === 0) return { ok: false, errors: { lodgeIds: "Selecciona al menos una logia." } };

  if (lodgeIds.length > 0) {
    if (!lodgeIds.every((id) => canAccessLodge(scope, id))) {
      return { ok: false, errors: { lodgeIds: "No puedes crear eventos para alguna de estas logias." } };
    }
    const found = await prisma.lodge.count({ where: { id: { in: lodgeIds } } });
    if (found !== lodgeIds.length) {
      return { ok: false, errors: { lodgeIds: "Selecciona logias válidas." } };
    }
  }

  // Participants only count for SELECTED; each one must be a real, visible member.
  const wanted = audience === "SELECTED" ? [...new Set(participantIds)] : [];
  if (wanted.length > 0) {
    const found = await prisma.user.count({
      where: {
        id: { in: wanted },
        role: { code: { not: SUPER_ADMIN_ROLE_CODE } },
        ...(!scope.all && memberOfLodge(scope.lodgeId)),
      },
    });
    if (found !== wanted.length) {
      return { ok: false, errors: { participantIds: "Alguno de los participantes no es válido." } };
    }
  }

  const event = await prisma.lodgeEvent.create({
    data: {
      title,
      description,
      location,
      audience,
      lodges: { create: lodgeIds.map((lodgeId) => ({ lodgeId })) },
      createdById: actor.id,
      eventDate: new Date(`${date}T00:00:00Z`),
      startTime: toTime(startTime),
      endTime: toTime(endTime),
      participants: { create: wanted.map((userId) => ({ userId })) },
    },
  });

  await recordAudit({
    actorId: actor.id,
    lodgeId: lodgeIds.length === 1 ? lodgeIds[0] : null,
    action: "event.create",
    entity: "lodge_event",
    entityId: event.id,
    after: { title, date, audience, lodgeIds, participants: wanted.length },
  });

  return { ok: true, eventId: event.id };
}
