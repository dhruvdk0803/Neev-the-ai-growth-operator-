import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { normalizeUrl } from "@/lib/utils";
import { audit } from "@/server/audit";
import { enqueueAnalysis } from "@/server/analysis/runner";
import { clientIp, rateLimit } from "@/server/rate-limit";
import { getBusinessesForUser } from "@/server/queries";

const createBusinessSchema = z.object({
  name: z.string().min(1).max(120),
  websiteUrl: z.string().min(3).max(300),
  industry: z.string().min(2).max(120),
  country: z.string().min(2).max(80),
  targetCustomers: z.string().min(2).max(400),
  revenueRange: z.string().max(80).optional(),
  goals: z.string().min(2).max(1000),
});

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const businesses = await getBusinessesForUser(session.user.id);
  return NextResponse.json({ businesses });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const limit = rateLimit(`create-business:${session.user.id}`, {
    limit: 5,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many analyses started — try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = createBusinessSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const business = await db.business.create({
    data: {
      ...parsed.data,
      websiteUrl: normalizeUrl(parsed.data.websiteUrl),
      userId: session.user.id,
    },
  });
  const run = await db.analysisRun.create({ data: { businessId: business.id } });
  enqueueAnalysis(run.id);

  audit({
    userId: session.user.id,
    action: "business.created",
    targetType: "business",
    targetId: business.id,
    ipAddress: clientIp(req),
  });

  return NextResponse.json({ business, runId: run.id }, { status: 201 });
}
