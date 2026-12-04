import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { ForbiddenError } from "@/shared/errors";
import type { Actor } from "@/shared/auth/types";
import { buildMonthGrid, type MonthRef } from "../lib/month";
import { adminScope, canAccessLodge } from "@/shared/auth/scope";
import { canManageEvents } from "../policy";

/** Events of a lodge shown in the month grid (the month plus the neighbouring days of its first and last week). */
export async function listMonthEvents(actor: Actor, lodgeId: unknown, month: MonthRef) {
  if (!canManageEvents(actor)) throw new ForbiddenError();

  const id = z.string().uuid().safeParse(lodgeId);
  const scope = adminScope(actor);
  if (!id.success || !scope || !canAccessLodge(scope, id.data)) return null;

  const lodge = await prisma.lodge.findUnique({
    where: { id: id.data },
    select: { id: true, name: true, number: true },
  });
  if (!lodge) return null;

  const weeks = buildMonthGrid(month);
  const from = weeks[0][0].date;
  const to = weeks[weeks.length - 1][6].date;

  const events = await prisma.lodgeEvent.findMany({
    where: {
      OR: [{ lodges: { some: { lodgeId: lodge.id } } }, { audience: "EVERYONE" }],
      eventDate: { gte: from, lte: to },
    },
    select: {
      id: true,
      kind: true,
      title: true,
      description: true,
      eventDate: true,
      startTime: true,
      endTime: true,
      location: true,
    },
    orderBy: [{ eventDate: "asc" }, { startTime: { sort: "asc", nulls: "first" } }, { title: "asc" }],
  });

  return { lodge, events };
}
