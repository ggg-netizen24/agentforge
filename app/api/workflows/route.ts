import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createWorkflowSchema } from "@/lib/validations";
import { auditLog } from "@/lib/audit";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const isTemplate = searchParams.get("template") === "true";

  const workflows = await prisma.workflow.findMany({
    where: {
      userId: session.user.id,
      ...(status ? { status: status as "DRAFT" | "ACTIVE" | "PAUSED" } : {}),
      ...(isTemplate ? { isTemplate: true } : {}),
    },
    include: {
      _count: { select: { runs: true } },
      runs: {
        take: 1,
        orderBy: { createdAt: "desc" },
        select: { status: true, createdAt: true },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({ workflows });
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createWorkflowSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const workflow = await prisma.workflow.create({
    data: {
      ...parsed.data,
      userId: session.user.id,
      definition: parsed.data.definition as object,
    },
  });

  await auditLog({
    userId: session.user.id,
    action: "workflow.created",
    resource: "workflow",
    resourceId: workflow.id,
    metadata: { name: workflow.name },
  });

  return NextResponse.json({ workflow }, { status: 201 });
}
