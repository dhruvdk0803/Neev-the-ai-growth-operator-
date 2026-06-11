import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { reapStaleRuns } from "@/server/analysis/runner";
import { PIPELINE_STEPS } from "@/server/analysis/pipeline";
import { getBusinessForUser, getLatestRun } from "@/server/queries";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ businessId: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { businessId } = await params;
  const business = await getBusinessForUser(session.user.id, businessId);
  if (!business) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await reapStaleRuns(businessId);
  const run = await getLatestRun(businessId);

  return NextResponse.json({
    steps: PIPELINE_STEPS,
    run: run
      ? {
          id: run.id,
          status: run.status,
          currentStep: run.currentStep,
          stepStates: run.stepStates,
          error: run.error,
          startedAt: run.startedAt,
          finishedAt: run.finishedAt,
        }
      : null,
  });
}
