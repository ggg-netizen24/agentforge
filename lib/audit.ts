import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export interface AuditLogParams {
  userId: string;
  action: string;
  resource: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}

export async function auditLog(params: AuditLogParams): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId,
        action: params.action,
        resource: params.resource,
        resourceId: params.resourceId,
        metadata: (params.metadata ?? {}) as Prisma.InputJsonValue,
        ipAddress: params.ipAddress,
      },
    });
  } catch (err) {
    // Audit log failures should never crash the main request
    console.error("[AuditLog] Failed to write audit entry:", err);
  }
}
