import type { Prisma } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";

type AuditEntry = {
  actorId: string | null;
  lodgeId?: string | null;
  action: string; // "<entity>.<verb>", e.g. "lodge.create"
  entity: string;
  entityId?: string | null;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
  ipAddress?: string | null;
};

/** Appends a row to the audit trail. Call it from services, never from pages. */
export async function recordAudit(entry: AuditEntry): Promise<void> {
  await prisma.auditLog.create({ data: entry });
}
