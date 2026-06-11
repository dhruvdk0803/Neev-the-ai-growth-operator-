import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

/** Fire-and-forget audit trail. Never throws into the calling request. */
export function audit(entry: {
  userId?: string;
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}): void {
  void db.auditLog
    .create({
      data: {
        userId: entry.userId,
        action: entry.action,
        targetType: entry.targetType,
        targetId: entry.targetId,
        metadata: entry.metadata as Prisma.InputJsonValue | undefined,
        ipAddress: entry.ipAddress,
      },
    })
    .catch((error) => console.error("[audit] write failed:", error));
}
