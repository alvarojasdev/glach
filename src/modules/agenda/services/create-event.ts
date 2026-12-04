import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { recordAudit } from "@/shared/audit/record-audit";
import { ForbiddenError } from "@/shared/errors";
import { fieldErrors } from "@/shared/validation";
import type { Actor } from "@/shared/auth/types";
import { adminScope, canAccessLodge } from "@/shared/auth/scope";
import { canManageEvents } from "../policy";
import { createEventSchema } from "../schemas/event";
import type { CreateEventField } from "../types";

export type CreateEventResult =
  | { ok: true; eventId: string }
  | { ok: false; errors: Partial<Record<CreateEventField | "form", string>> };

// Prisma maps TIME columns to a Date on 1970-01-01 (UTC).
const toTime = (value?: string) => (value ? new Date(`1970-01-01T${value}:00Z`) : undefined);

/** Adds an event or activity to a lodge's calendar. Input is untrusted and validated here. */
export async function createEvent(actor: Actor, lodgeId: unknown, input: unknown): Promise<CreateEventResult> {
  if (!canManageEvents(actor)) throw new ForbiddenError();

  const id = z.string().uuid().safeParse(lodgeId);
  const scope = adminScope(actor);
  const lodge = id.success && scope && canAccessLodge(scope, id.data)
    ? await prisma.lodge.findUnique({ where: { id: id.data }, select: { id: true } })
    : null;
  if (!lodge) return { ok: false, errors: { form: "La logia no existe." } };

  const parsed = createEventSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, errors: fieldErrors<CreateEventField>(parsed.error) };
  }

  const { title, kind, date, startTime, endTime, location, description } = parsed.data;

  const event = await prisma.lodgeEvent.create({
    data: {
      audience: "LODGE",
      lodges: { create: { lodgeId: lodge.id } },
      createdById: actor.id,
      kind,
      title,
      description,
      location,
      eventDate: new Date(`${date}T00:00:00Z`),
      startTime: toTime(startTime),
      endTime: toTime(endTime),
    },
  });

  await recordAudit({
    actorId: actor.id,
    lodgeId: lodge.id,
    action: "event.create",
    entity: "lodge_event",
    entityId: event.id,
    after: { title, kind, date, startTime: startTime ?? null, endTime: endTime ?? null },
  });

  return { ok: true, eventId: event.id };
}
