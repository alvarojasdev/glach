import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";

export const dynamic = "force-dynamic";

// Liveness + database check. Used by Docker and the AWS load balancer.
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok", database: "up" });
  } catch {
    return NextResponse.json({ status: "error", database: "down" }, { status: 503 });
  }
}
