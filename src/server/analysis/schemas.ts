import { z } from "zod";

// Zod schemas for every report the pipeline produces. These are the single
// source of truth: AI output is validated against them before being stored,
// and the dashboard renders from the inferred types.

const insight = z.object({
  title: z.string(),
  detail: z.string(),
});

export const businessAnalysisSchema = z.object({
  executiveSummary: z.string(),
  businessModel: z.string(),
  industry: z.string(),
  services: z.array(z.string()),
  targetAudience: z.string(),
  positioning: z.string(),
  usp: z.string(),
  pricingSignals: z.array(z.string()),
  growthOpportunities: z.array(insight),
  weaknesses: z.array(insight),
  missingOpportunities: z.array(insight),
});
export type BusinessAnalysis = z.infer<typeof businessAnalysisSchema>;

export const competitorReportSchema = z.object({
  competitors: z.array(
    z.object({
      name: z.string(),
      website: z.string(),
      positioning: z.string(),
      strengths: z.array(z.string()),
      weaknesses: z.array(z.string()),
      contentStrategy: z.string(),
      seoOpportunities: z.array(z.string()),
    })
  ),
  marketGaps: z.array(insight),
  positioningRecommendations: z.array(z.string()),
});
export type CompetitorReport = z.infer<typeof competitorReportSchema>;

export const seoAuditSchema = z.object({
  score: z.number().min(0).max(100),
  summary: z.string(),
  issues: z.array(
    z.object({
      severity: z.enum(["critical", "warning", "info"]),
      title: z.string(),
      detail: z.string(),
      recommendation: z.string(),
    })
  ),
  pageFindings: z.array(
    z.object({
      url: z.string(),
      title: z.string(),
      issues: z.array(z.string()),
    })
  ),
  keywords: z.array(
    z.object({
      keyword: z.string(),
      intent: z.string(),
      opportunity: z.string(),
    })
  ),
  quickWins: z.array(z.string()),
});
export type SeoAudit = z.infer<typeof seoAuditSchema>;

const socialPost = z.object({
  hook: z.string(),
  body: z.string(),
  cta: z.string(),
  hashtags: z.array(z.string()).default([]),
});

export const contentStrategySchema = z.object({
  linkedinPosts: z.array(socialPost),
  xPosts: z.array(socialPost),
  instagramIdeas: z.array(socialPost),
  blogTopics: z.array(
    z.object({
      title: z.string(),
      outline: z.array(z.string()),
      keywords: z.array(z.string()),
    })
  ),
  videoIdeas: z.array(z.object({ title: z.string(), concept: z.string() })),
  reelIdeas: z.array(z.object({ hook: z.string(), concept: z.string() })),
});
export type ContentStrategy = z.infer<typeof contentStrategySchema>;
export type SocialPost = z.infer<typeof socialPost>;

export const leadGenPlanSchema = z.object({
  icp: z.object({
    description: z.string(),
    industries: z.array(z.string()),
    companySize: z.string(),
    roles: z.array(z.string()),
    painPoints: z.array(z.string()),
    buyingTriggers: z.array(z.string()),
  }),
  personas: z.array(
    z.object({
      name: z.string(),
      role: z.string(),
      goals: z.array(z.string()),
      pains: z.array(z.string()),
      channels: z.array(z.string()),
    })
  ),
  outreachStrategy: z.object({
    summary: z.string(),
    angles: z.array(z.string()),
  }),
  emailSequences: z.array(
    z.object({
      name: z.string(),
      emails: z.array(
        z.object({
          dayOffset: z.number(),
          subject: z.string(),
          body: z.string(),
        })
      ),
    })
  ),
  linkedinSequence: z.array(z.object({ step: z.string(), message: z.string() })),
  followUps: z.array(z.string()),
  recommendations: z.array(z.string()),
});
export type LeadGenPlan = z.infer<typeof leadGenPlanSchema>;

export const conversionAuditSchema = z.object({
  score: z.number().min(0).max(100),
  summary: z.string(),
  findings: z.array(
    z.object({
      area: z.string(),
      issue: z.string(),
      recommendation: z.string(),
      suggestedCopy: z.string().optional(),
    })
  ),
  headlineRewrites: z.array(
    z.object({
      current: z.string(),
      suggested: z.string(),
    })
  ),
  ctaSuggestions: z.array(z.string()),
});
export type ConversionAudit = z.infer<typeof conversionAuditSchema>;

export const roadmapSchema = z.object({
  plans: z.array(
    z.object({
      phase: z.number(), // 30 | 60 | 90
      summary: z.string(),
      tasks: z.array(
        z.object({
          category: z.enum(["SEO", "Content", "Sales", "Lead Generation", "Website", "Branding"]),
          title: z.string(),
          description: z.string(),
          impact: z.enum(["high", "medium", "low"]),
          effort: z.enum(["high", "medium", "low"]),
        })
      ),
    })
  ),
});
export type GrowthRoadmap = z.infer<typeof roadmapSchema>;
