import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { audit } from "@/server/audit";
import { enqueueAnalysis } from "@/server/analysis/runner";
import { clientIp, rateLimit } from "@/server/rate-limit";
import { getBusinessForUser, getLatestRun } from "@/server/queries";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ businessId: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { businessId } = await params;
  const business = await getBusinessForUser(session.user.id, businessId);
  if (!business) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const limit = rateLimit(`analyze:${session.user.id}`, { limit: 10, windowMs: 60 * 60 * 1000 });
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many analyses started — try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const latest = await getLatestRun(businessId);
  if (latest && (latest.status === "QUEUED" || latest.status === "RUNNING")) {
    return NextResponse.json({ runId: latest.id, alreadyRunning: true });
  }

  const run = await db.analysisRun.create({ data: { businessId } });
  enqueueAnalysis(run.id);

  audit({
    userId: session.user.id,
    action: "analysis.started",
    targetType: "business",
    targetId: businessId,
    ipAddress: clientIp(req),
  });

  return NextResponse.json({ runId: run.id }, { status: 201 });
}
