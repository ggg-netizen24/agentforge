import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const limitParam = searchParams.get("limit");
  const limit = Math.min(parseInt(limitParam ?? "50", 10), 100);

  const runs = await prisma.workflowRun.findMany({
    where: {
      workflow: { userId: session.user.id },
      ...(status ? { status: status as "QUEUED" | "RUNNING" | "SUCCESS" | "FAILED" | "RETRYING" } : {}),
    },
    include: {
      workflow: { select: { id: true, name: true } },
      _count: { select: { logs: true } },
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return NextResponse.json({ runs });
}
