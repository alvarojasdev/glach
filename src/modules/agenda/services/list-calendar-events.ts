import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { ForbiddenError } from "@/shared/errors";
import type { Actor } from "@/shared/auth/types";
import { buildMonthGrid, type MonthRef } from "../lib/month";
import { canManageEvents } from "../policy";
import { visibleTo } from "./list-events-overview";

/**
 * Every event the actor can see that falls in the month grid, across all lodges.
 * `lodgeId` narrows to one lodge's events plus the ones for everyone.
 */
export async function listCalendarEvents(actor: Actor, month: MonthRef, lodgeId?: unknown) {
  if (!canManageEvents(actor)) throw new ForbiddenError();

  const weeks = buildMonthGrid(month);
  const from = weeks[0][0].date;
  const to = weeks[weeks.length - 1][6].date;
  const lodge = z.string().uuid().safeParse(lodgeId);

  return prisma.lodgeEvent.findMany({
    where: {
      AND: [
        visibleTo(actor),
        { eventDate: { gte: from, lte: to } },
        ...(lodge.success
          ? [{ OR: [{ lodges: { some: { lodgeId: lodge.data } } }, { audience: "EVERYONE" as const }] }]
          : []),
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
      location: true,
      lodges: { select: { lodge: { select: { name: true, number: true } } }, orderBy: { lodge: { name: "asc" } } },
      endTime: true,
      _count: { select: { participants: true } },
      participants: {
        select: { user: { select: { id: true, firstName: true, lastName: true, degree: true } } },
        orderBy: [{ user: { lastName: "asc" } }, { user: { firstName: "asc" } }],
      },
    },
    orderBy: [{ eventDate: "asc" }, { startTime: { sort: "asc", nulls: "first" } }, { title: "asc" }],
  });
}
