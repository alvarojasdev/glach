import { prisma } from "@/shared/db/prisma";
import type { Actor } from "@/shared/auth/types";
import { buildMonthGrid, type MonthRef } from "../lib/month";

/**
 * Read-only calendar for any signed-in member: events for everyone, events of the lodges they belong to
 * (symbolic or capitular) and events that name them. Nothing else is exposed.
 */
export async function listMemberCalendarEvents(actor: Actor, month: MonthRef) {
  const weeks = buildMonthGrid(month);
  const from = weeks[0][0].date;
  const to = weeks[weeks.length - 1][6].date;

  const capitular = await prisma.userCapitularLodge.findMany({ where: { userId: actor.id }, select: { lodgeId: true } });
  const lodgeIds = [actor.lodgeId, ...capitular.map((row) => row.lodgeId)].filter((id): id is string => Boolean(id));

  return prisma.lodgeEvent.findMany({
    where: {
      eventDate: { gte: from, lte: to },
      OR: [
        { audience: "EVERYONE" },
        { lodges: { some: { lodgeId: { in: lodgeIds } } } },
        { participants: { some: { userId: actor.id } } },
      ],
    },
    select: {
      id: true,
      kind: true,
      audience: true,
      title: true,
      description: true,
      eventDate: true,
      startTime: true,
      endTime: true,
      location: true,
      lodges: { select: { lodge: { select: { name: true, number: true } } }, orderBy: { lodge: { name: "asc" } } },
    },
    orderBy: [{ eventDate: "asc" }, { startTime: { sort: "asc", nulls: "first" } }, { title: "asc" }],
  });
}
