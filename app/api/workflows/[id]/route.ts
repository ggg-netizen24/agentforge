import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { updateWorkflowSchema } from "@/lib/validations";
import { auditLog } from "@/lib/audit";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const workflow = await prisma.workflow.findFirst({
    where: { id, userId: session.user.id },
    include: {
      runs: {
        take: 10,
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { logs: true } } },
      },
      agent: { select: { id: true, name: true } },
    },
  });

  if (!workflow) {
    return NextResponse.json({ error: "Workflow not found" }, { status: 404 });
  }

  return NextResponse.json({ workflow });
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const existing = await prisma.workflow.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Workflow not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = updateWorkflowSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const workflow = await prisma.workflow.update({
    where: { id },
    data: {
      ...parsed.data,
      ...(parsed.data.definition ? { definition: parsed.data.definition as object } : {}),
      version: { increment: 1 },
    },
  });

  await auditLog({
    userId: session.user.id,
    action: "workflow.updated",
    resource: "workflow",
    resourceId: id,
    metadata: { changes: Object.keys(parsed.data) },
  });

  return NextResponse.json({ workflow });
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const existing = await prisma.workflow.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Workflow not found" }, { status: 404 });
  }

  await prisma.workflow.delete({ where: { id } });

  await auditLog({
    userId: session.user.id,
    action: "workflow.deleted",
    resource: "workflow",
    resourceId: id,
    metadata: { name: existing.name },
  });

  return NextResponse.json({ success: true });
}
