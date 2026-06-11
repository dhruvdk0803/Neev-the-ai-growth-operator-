import "server-only";
import { ReportType, type Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { scrapeWebsite, type WebsiteSnapshot } from "./scraper";
import {
  runBusinessAnalysis,
  runCompetitorResearch,
  runContentStrategy,
  runConversionAudit,
  runGrowthRoadmap,
  runLeadGenPlan,
  runSeoAudit,
  type StepContext,
} from "./steps";
import type { ContentStrategy, GrowthRoadmap } from "./schemas";

// The analysis pipeline: each step persists its report independently, so a
// single failing step degrades the run instead of killing it.

export const PIPELINE_STEPS = [
  { id: "scrape", label: "Scanning website" },
  { id: "business", label: "Analyzing business" },
  { id: "competitors", label: "Researching competitors" },
  { id: "seo", label: "Auditing SEO" },
  { id: "content", label: "Creating content strategy" },
  { id: "leads", label: "Building lead generation plan" },
  { id: "conversion", label: "Auditing conversion" },
  { id: "roadmap", label: "Drafting growth roadmap" },
] as const;

export type StepId = (typeof PIPELINE_STEPS)[number]["id"];
type StepState = { status: "pending" | "running" | "done" | "failed"; error?: string };
type StepStates = Record<string, StepState>;

async function setStep(runId: string, states: StepStates, currentStep: string | null) {
  await db.analysisRun.update({
    where: { id: runId },
    data: { stepStates: states as Prisma.InputJsonValue, currentStep },
  });
}

async function saveReport(
  businessId: string,
  runId: string,
  type: ReportType,
  data: unknown,
  score?: number
) {
  await db.report.create({
    data: {
      businessId,
      runId,
      type,
      data: data as Prisma.InputJsonValue,
      score,
    },
  });
}

async function persistContentItems(businessId: string, strategy: ContentStrategy) {
  await db.contentItem.deleteMany({ where: { businessId } });
  const rows: Prisma.ContentItemCreateManyInput[] = [
    ...strategy.linkedinPosts.map((p) => ({
      businessId,
      channel: "LINKEDIN" as const,
      hook: p.hook,
      body: p.body,
      cta: p.cta,
      hashtags: p.hashtags,
    })),
    ...strategy.xPosts.map((p) => ({
      businessId,
      channel: "X" as const,
      hook: p.hook,
      body: p.body,
      cta: p.cta,
      hashtags: p.hashtags,
    })),
    ...strategy.instagramIdeas.map((p) => ({
      businessId,
      channel: "INSTAGRAM" as const,
      hook: p.hook,
      body: p.body,
      cta: p.cta,
      hashtags: p.hashtags,
    })),
    ...strategy.blogTopics.map((t) => ({
      businessId,
      channel: "BLOG" as const,
      title: t.title,
      hook: t.title,
      body: `Outline:\n${t.outline.map((o, i) => `${i + 1}. ${o}`).join("\n")}\n\nTarget keywords: ${t.keywords.join(", ")}`,
      hashtags: t.keywords,
    })),
    ...strategy.videoIdeas.map((v) => ({
      businessId,
      channel: "VIDEO" as const,
      title: v.title,
      hook: v.title,
      body: v.concept,
      hashtags: [],
    })),
    ...strategy.reelIdeas.map((r) => ({
      businessId,
      channel: "REEL" as const,
      hook: r.hook,
      body: r.concept,
      hashtags: [],
    })),
  ];
  await db.contentItem.createMany({ data: rows });
}

async function persistRoadmapTasks(businessId: string, roadmap: GrowthRoadmap) {
  await db.roadmapTask.deleteMany({ where: { businessId } });
  const rows: Prisma.RoadmapTaskCreateManyInput[] = roadmap.plans.flatMap((plan) =>
    plan.tasks.map((task, i) => ({
      businessId,
      phase: plan.phase,
      category: task.category,
      title: task.title,
      description: task.description,
      impact: task.impact,
      effort: task.effort,
      sortOrder: i,
    }))
  );
  await db.roadmapTask.createMany({ data: rows });
}

export async function executeAnalysisRun(runId: string): Promise<void> {
  const run = await db.analysisRun.findUnique({
    where: { id: runId },
    include: { business: true },
  });
  if (!run) throw new Error(`AnalysisRun ${runId} not found`);
  const business = run.business;

  const states: StepStates = Object.fromEntries(
    PIPELINE_STEPS.map((s) => [s.id, { status: "pending" as const }])
  );
  await db.analysisRun.update({
    where: { id: runId },
    data: {
      status: "RUNNING",
      startedAt: new Date(),
      stepStates: states as Prisma.InputJsonValue,
      error: null,
    },
  });

  let snapshot: WebsiteSnapshot | null = null;
  const ctx: StepContext = { business, snapshot, prior: {} };
  let anySucceeded = false;
  let anyFailed = false;

  const execute = async (stepId: StepId, fn: () => Promise<void>) => {
    states[stepId] = { status: "running" };
    await setStep(runId, states, stepId);
    try {
      await fn();
      states[stepId] = { status: "done" };
      anySucceeded = true;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      states[stepId] = { status: "failed", error: message.slice(0, 500) };
      anyFailed = true;
      console.error(`[pipeline] step ${stepId} failed for run ${runId}:`, message);
    }
    await setStep(runId, states, stepId);
  };

  await execute("scrape", async () => {
    snapshot = await scrapeWebsite(business.websiteUrl);
    ctx.snapshot = snapshot;
    await saveReport(business.id, runId, ReportType.WEBSITE_SNAPSHOT, snapshot);
    if (!snapshot.ok) throw new Error(snapshot.error ?? "scrape failed");
  });

  await execute("business", async () => {
    const result = await runBusinessAnalysis(ctx);
    ctx.prior.businessAnalysis = result;
    await saveReport(business.id, runId, ReportType.BUSINESS_ANALYSIS, result);
  });

  await execute("competitors", async () => {
    const result = await runCompetitorResearch(ctx);
    ctx.prior.competitors = result;
    await saveReport(business.id, runId, ReportType.COMPETITORS, result);
  });

  await execute("seo", async () => {
    const result = await runSeoAudit(ctx);
    ctx.prior.seo = result;
    await saveReport(business.id, runId, ReportType.SEO_AUDIT, result, result.score);
  });

  await execute("content", async () => {
    const result = await runContentStrategy(ctx);
    await saveReport(business.id, runId, ReportType.CONTENT_STRATEGY, result);
    await persistContentItems(business.id, result);
  });

  await execute("leads", async () => {
    const result = await runLeadGenPlan(ctx);
    await saveReport(business.id, runId, ReportType.LEAD_GENERATION, result);
  });

  await execute("conversion", async () => {
    const result = await runConversionAudit(ctx);
    await saveReport(business.id, runId, ReportType.CONVERSION_AUDIT, result, result.score);
  });

  await execute("roadmap", async () => {
    const result = await runGrowthRoadmap(ctx);
    await saveReport(business.id, runId, ReportType.GROWTH_ROADMAP, result);
    await persistRoadmapTasks(business.id, result);
  });

  await db.analysisRun.update({
    where: { id: runId },
    data: {
      status: anySucceeded ? "COMPLETED" : "FAILED",
      currentStep: null,
      finishedAt: new Date(),
      error: anySucceeded
        ? anyFailed
          ? "Some steps failed — see step details"
          : null
        : "All analysis steps failed",
    },
  });
}
