import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { enqueueWorkflowRun } from "@/lib/execution";
import crypto from "crypto";

type Params = { params: Promise<{ integration: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  const { integration: provider } = await params;

  // Validate webhook secret if provided
  const incomingSecret = request.headers.get("x-webhook-secret");
  const signature = request.headers.get("x-hub-signature-256");

  let payload: Record<string, unknown>;
  let rawBody: string;
  try {
    rawBody = await request.text();
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  // Find integrations for this provider with webhook secrets
  const integrations = await prisma.integration.findMany({
    where: { provider, isActive: true },
    select: { id: true, webhookSecret: true, userId: true },
  });

  if (integrations.length === 0) {
    return NextResponse.json({ error: "No active integration found for this provider" }, { status: 404 });
  }

  const runIds: string[] = [];

  for (const integration of integrations) {
    // Validate HMAC signature if webhook secret is configured
    if (integration.webhookSecret) {
      if (signature) {
        const expectedSig =
          "sha256=" +
          crypto
            .createHmac("sha256", integration.webhookSecret)
            .update(rawBody)
            .digest("hex");
        if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig))) {
          console.warn(`[Webhook] Invalid signature for integration ${integration.id}`);
          continue;
        }
      } else if (incomingSecret) {
        if (incomingSecret !== integration.webhookSecret) {
          console.warn(`[Webhook] Invalid secret for integration ${integration.id}`);
          continue;
        }
      }
    }

    // Find ACTIVE workflows for this user that have a TRIGGER node matching this provider
    const workflows = await prisma.workflow.findMany({
      where: { userId: integration.userId, status: "ACTIVE" },
    });

    for (const workflow of workflows) {
      const definition = workflow.definition as {
        nodes?: Array<{ type: string; config?: { integration?: string } }>;
      };

      const hasTrigger = definition?.nodes?.some(
        (node) =>
          node.type === "TRIGGER" &&
          (node.config?.integration === provider || node.config?.integration === "webhook")
      );

      if (hasTrigger) {
        const runId = await enqueueWorkflowRun(workflow.id, integration.userId, {
          provider,
          payload,
          receivedAt: new Date().toISOString(),
        });
        runIds.push(runId);
      }
    }
  }

  return NextResponse.json({ received: true, runIds });
}
