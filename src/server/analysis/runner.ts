import "server-only";
import { db } from "@/lib/db";
import { executeAnalysisRun } from "./pipeline";

// In-process background job runner.
//
// Architecture note (ADR-003): the queue is a swappable seam. This default
// driver runs jobs inside the Next.js server process — correct for a
// single-node deployment. For horizontal scale, implement the same
// `enqueueAnalysis` contract with BullMQ + Redis (REDIS_URL) and a separate
// worker process; no caller changes needed.

const globalForRunner = globalThis as unknown as {
  neevQueue?: { pending: string[]; active: boolean };
};

const queue = (globalForRunner.neevQueue ??= { pending: [], active: false });

export function enqueueAnalysis(runId: string): void {
  queue.pending.push(runId);
  void pump();
}

async function pump(): Promise<void> {
  if (queue.active) return;
  queue.active = true;
  try {
    while (queue.pending.length > 0) {
      const runId = queue.pending.shift()!;
      try {
        await executeAnalysisRun(runId);
      } catch (error) {
        console.error(`[runner] run ${runId} crashed:`, error);
        await db.analysisRun
          .update({
            where: { id: runId },
            data: {
              status: "FAILED",
              finishedAt: new Date(),
              error: error instanceof Error ? error.message.slice(0, 500) : "Unknown error",
            },
          })
          .catch(() => {});
      }
    }
  } finally {
    queue.active = false;
  }
}

/**
 * Marks runs orphaned by a server restart (dev hot-reload, deploy) as failed
 * so the UI never shows an eternal spinner. Called from run-status reads.
 */
export async function reapStaleRuns(businessId: string): Promise<void> {
  const cutoff = new Date(Date.now() - 15 * 60 * 1000);
  await db.analysisRun.updateMany({
    where: {
      businessId,
      status: { in: ["QUEUED", "RUNNING"] },
      OR: [{ startedAt: { lt: cutoff } }, { startedAt: null, createdAt: { lt: cutoff } }],
    },
    data: { status: "FAILED", error: "Run interrupted (server restarted). Start a new analysis." },
  });
}
