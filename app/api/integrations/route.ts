import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createIntegrationSchema } from "@/lib/validations";
import { encrypt } from "@/lib/encryption";
import { auditLog } from "@/lib/audit";

export async function GET(_request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const integrations = await prisma.integration.findMany({
    where: { userId: session.user.id },
    select: {
      id: true,
      name: true,
      provider: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      oauthExpiresAt: true,
      // Never expose encryptedConfig, oauthAccessToken, oauthRefreshToken, webhookSecret
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ integrations });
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

  const parsed = createIntegrationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const { name, provider, config, webhookSecret } = parsed.data;

  const encryptedConfig = encrypt(JSON.stringify(config));

  const integration = await prisma.integration.create({
    data: {
      name,
      provider,
      encryptedConfig,
      webhookSecret: webhookSecret ?? null,
      userId: session.user.id,
    },
    select: {
      id: true,
      name: true,
      provider: true,
      isActive: true,
      createdAt: true,
    },
  });

  await auditLog({
    userId: session.user.id,
    action: "integration.connected",
    resource: "integration",
    resourceId: integration.id,
    metadata: { provider, name },
  });

  return NextResponse.json({ integration }, { status: 201 });
}
