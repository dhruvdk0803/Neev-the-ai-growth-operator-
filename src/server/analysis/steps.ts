import "server-only";
import { z } from "zod";
import type { Business } from "@prisma/client";
import { generateObject } from "@/server/ai/gateway";
import type { ChatTurn, TaskKind } from "@/server/ai/types";
import {
  businessAnalysisSchema,
  competitorReportSchema,
  contentStrategySchema,
  conversionAuditSchema,
  leadGenPlanSchema,
  roadmapSchema,
  seoAuditSchema,
  type BusinessAnalysis,
  type CompetitorReport,
  type ContentStrategy,
  type ConversionAudit,
  type GrowthRoadmap,
  type LeadGenPlan,
  type SeoAudit,
} from "./schemas";
import { snapshotToPrompt, type WebsiteSnapshot } from "./scraper";
import {
  mockBusinessAnalysis,
  mockCompetitors,
  mockContentStrategy,
  mockConversionAudit,
  mockLeadGen,
  mockRoadmap,
  mockSeoAudit,
} from "./mock-data";

export interface StepContext {
  business: Business;
  snapshot: WebsiteSnapshot | null;
  /** Prior step outputs, keyed by report type, for cross-referencing. */
  prior: {
    businessAnalysis?: BusinessAnalysis;
    competitors?: CompetitorReport;
    seo?: SeoAudit;
  };
}

const SYSTEM = `You are Neev, a senior growth operator — equal parts marketing strategist, SEO expert, content strategist, and sales consultant. You produce specific, actionable output for real businesses, never generic filler. Numbers, examples, and concrete copy beat vague advice. You write in clear, confident, plain English.`;

function businessBrief(b: Business): string {
  return [
    `Company: ${b.name}`,
    `Website: ${b.websiteUrl}`,
    `Industry: ${b.industry}`,
    `Country: ${b.country}`,
    `Target customers: ${b.targetCustomers}`,
    b.revenueRange && `Revenue range: ${b.revenueRange}`,
    `Stated goals: ${b.goals}`,
  ]
    .filter(Boolean)
    .join("\n");
}

function ask<T>(
  task: TaskKind,
  schema: z.ZodType<T>,
  userPrompt: string,
  ctx: StepContext,
  mock: () => unknown,
  maxTokens = 4096
): Promise<T> {
  const messages: ChatTurn[] = [
    { role: "system", content: SYSTEM },
    {
      role: "user",
      content: [
        "BUSINESS PROFILE:",
        businessBrief(ctx.business),
        "",
        "WEBSITE SCAN:",
        ctx.snapshot ? snapshotToPrompt(ctx.snapshot) : "(no scan available)",
        "",
        userPrompt,
      ].join("\n"),
    },
  ];
  return generateObject(task, schema, messages, { maxTokens, temperature: 0.6 }, {
    userId: ctx.business.userId,
    mock,
  });
}

export function runBusinessAnalysis(ctx: StepContext): Promise<BusinessAnalysis> {
  return ask(
    "analysis",
    businessAnalysisSchema,
    `Produce a complete business analysis as JSON with keys: executiveSummary, businessModel, industry, services (string[]), targetAudience, positioning, usp, pricingSignals (string[]), growthOpportunities, weaknesses, missingOpportunities (each an array of {title, detail}). Extract what the business actually does from the website scan. Be direct about weaknesses. 3-5 items per list.`,
    ctx,
    () => mockBusinessAnalysis(ctx.business, ctx.snapshot ?? undefined)
  );
}

export function runCompetitorResearch(ctx: StepContext): Promise<CompetitorReport> {
  const positioning = ctx.prior.businessAnalysis?.positioning ?? "";
  return ask(
    "research",
    competitorReportSchema,
    `Identify the 3-5 most relevant competitors (real companies if you are confident; otherwise realistic representative archetypes clearly labeled "(representative)"). Current positioning of the analyzed business: ${positioning}\n\nReturn JSON: competitors (array of {name, website, positioning, strengths[], weaknesses[], contentStrategy, seoOpportunities[]}), marketGaps (array of {title, detail}), positioningRecommendations (string[]).`,
    ctx,
    () => mockCompetitors(ctx.business)
  );
}

export function runSeoAudit(ctx: StepContext): Promise<SeoAudit> {
  return ask(
    "research",
    seoAuditSchema,
    `Perform an SEO audit of the scanned pages: meta titles, meta descriptions, headings, content depth, internal links, keyword targeting. Return JSON: score (0-100, be honest — most small-business sites score 40-65), summary, issues (array of {severity: "critical"|"warning"|"info", title, detail, recommendation}), pageFindings (array of {url, title, issues[]}), keywords (array of {keyword, intent, opportunity} — commercial-intent keywords this business should target), quickWins (string[]).`,
    ctx,
    () => mockSeoAudit(ctx.business, ctx.snapshot ?? undefined)
  );
}

export async function runContentStrategy(ctx: StepContext): Promise<ContentStrategy> {
  const mockAll = mockContentStrategy(ctx.business);
  const voice = ctx.prior.businessAnalysis
    ? `Positioning: ${ctx.prior.businessAnalysis.positioning}\nUSP: ${ctx.prior.businessAnalysis.usp}`
    : "";

  // Each channel is its own call so token limits never truncate the batch.
  const postArray = z.object({
    posts: z.array(
      z.object({
        hook: z.string(),
        body: z.string(),
        cta: z.string(),
        hashtags: z.array(z.string()).default([]),
      })
    ),
  });

  const channel = (
    name: string,
    count: number,
    guidance: string,
    mock: () => unknown
  ) =>
    ask(
      "content",
      postArray,
      `Write ${count} ${name} for this business. ${guidance}\n${voice}\nEvery post must be specific to this business and audience — no generic filler. Vary formats: contrarian takes, frameworks, stories, lists, questions.\nReturn JSON: {"posts": [{hook, body, cta, hashtags}]}.`,
      ctx,
      mock,
      8192
    );

  const [linkedin, x, instagram] = await Promise.all([
    channel(
      "LinkedIn posts",
      30,
      "Hook on line one (it must stop the scroll), 60-150 word body with line breaks, soft CTA. Professional but human.",
      () => ({ posts: mockAll.linkedinPosts })
    ),
    channel(
      "X (Twitter) posts",
      30,
      "Max 280 characters total per post (hook+body combined). Punchy, opinionated, zero hashtags.",
      () => ({ posts: mockAll.xPosts })
    ),
    channel(
      "Instagram post ideas",
      30,
      "Hook is the on-image text, body describes the visual concept and caption, 3-5 niche hashtags.",
      () => ({ posts: mockAll.instagramIdeas })
    ),
  ]);

  const longform = await ask(
    "content",
    z.object({
      blogTopics: contentStrategySchema.shape.blogTopics,
      videoIdeas: contentStrategySchema.shape.videoIdeas,
      reelIdeas: contentStrategySchema.shape.reelIdeas,
    }),
    `Create: blogTopics (10 SEO-targeted articles: {title, outline[5], keywords[]}), videoIdeas (4-6 of {title, concept}), reelIdeas (6-8 of {hook, concept}). Target keywords this business can actually rank for.\n${voice}`,
    ctx,
    () => ({
      blogTopics: mockAll.blogTopics,
      videoIdeas: mockAll.videoIdeas,
      reelIdeas: mockAll.reelIdeas,
    }),
    8192
  );

  return contentStrategySchema.parse({
    linkedinPosts: linkedin.posts,
    xPosts: x.posts,
    instagramIdeas: instagram.posts,
    ...longform,
  });
}

export function runLeadGenPlan(ctx: StepContext): Promise<LeadGenPlan> {
  const audience = ctx.prior.businessAnalysis?.targetAudience ?? ctx.business.targetCustomers;
  return ask(
    "analysis",
    leadGenPlanSchema,
    `Build a complete lead generation plan for reaching: ${audience}.\nReturn JSON: icp ({description, industries[], companySize, roles[], painPoints[], buyingTriggers[]}), personas (2-3 of {name, role, goals[], pains[], channels[]}), outreachStrategy ({summary, angles[]}), emailSequences (2 sequences of {name, emails: [{dayOffset, subject, body}]} — write COMPLETE ready-to-send emails with {{firstName}}/{{company}} merge tags, 3 emails each), linkedinSequence (4 steps of {step, message}), followUps (string[]), recommendations (string[]).`,
    ctx,
    () => mockLeadGen(ctx.business),
    8192
  );
}

export function runConversionAudit(ctx: StepContext): Promise<ConversionAudit> {
  return ask(
    "reasoning",
    conversionAuditSchema,
    `Audit the website for conversion: headlines, CTAs, forms, trust signals, layout, messaging clarity. Return JSON: score (0-100, honest), summary, findings (array of {area, issue, recommendation, suggestedCopy?} — write actual replacement copy where possible), headlineRewrites (3 of {current, suggested} using the real current H1), ctaSuggestions (string[]).`,
    ctx,
    () => mockConversionAudit(ctx.business, ctx.snapshot ?? undefined)
  );
}

export function runGrowthRoadmap(ctx: StepContext): Promise<GrowthRoadmap> {
  const seoScore = ctx.prior.seo?.score;
  const gaps = ctx.prior.competitors?.marketGaps?.map((g) => g.title).join("; ") ?? "";
  return ask(
    "reasoning",
    roadmapSchema,
    `Create a 30/60/90-day growth roadmap. Context — SEO score: ${seoScore ?? "n/a"}; market gaps: ${gaps || "n/a"}.\nReturn JSON: plans (exactly 3, phase = 30, 60, 90, each with summary and 5-7 tasks of {category: one of "SEO"|"Content"|"Sales"|"Lead Generation"|"Website"|"Branding", title, description, impact: "high"|"medium"|"low", effort: "high"|"medium"|"low"}). Sequence tasks so early wins compound: fix conversion before scaling traffic. Tasks must be concrete enough to execute without further explanation.`,
    ctx,
    () => mockRoadmap(ctx.business),
    8192
  );
}
