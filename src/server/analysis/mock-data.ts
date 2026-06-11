import type { Business } from "@prisma/client";
import type {
  BusinessAnalysis,
  CompetitorReport,
  ContentStrategy,
  ConversionAudit,
  GrowthRoadmap,
  LeadGenPlan,
  SeoAudit,
  SocialPost,
} from "./schemas";
import type { WebsiteSnapshot } from "./scraper";

// Deterministic demo-mode generators. Used when NEEV_AI_MOCK=1 or as the
// final fallback so the product is fully explorable without provider keys.
// Output is parameterized by the real business profile so it reads true.

type Biz = Pick<
  Business,
  "name" | "websiteUrl" | "industry" | "country" | "targetCustomers" | "goals"
>;

export function mockBusinessAnalysis(b: Biz, snapshot?: WebsiteSnapshot): BusinessAnalysis {
  const scanned = snapshot?.ok
    ? `Across ${snapshot.pages.length} scanned pages, the messaging leans on features over outcomes.`
    : `The website could not be fully scanned, so this analysis leans on the business profile.`;
  return {
    executiveSummary: `${b.name} operates in ${b.industry} serving ${b.targetCustomers} in ${b.country}. ${scanned} The core growth constraint is not the offer — it is visibility and conversion: too few qualified visitors, and too little urgency for the ones who arrive. The fastest wins are sharpening positioning around a single measurable outcome, building a consistent content engine, and instrumenting the website to convert visitors into booked conversations.`,
    businessModel: `Service/product revenue from ${b.targetCustomers}, with website-driven inbound as the primary acquisition surface.`,
    industry: b.industry,
    services: [
      `Core ${b.industry} offering`,
      "Consultation / discovery calls",
      "Ongoing support & retention",
    ],
    targetAudience: b.targetCustomers,
    positioning: `Currently positioned as a capable generalist in ${b.industry}. The market rewards specialists — narrowing the promise to one audience and one outcome would lift both conversion and pricing power.`,
    usp: `Hands-on expertise in ${b.industry} with direct access to senior people — larger competitors can't match the speed and accountability.`,
    pricingSignals: [
      "No public pricing detected — adds friction for self-qualifying buyers",
      "No tiered packaging — harder to anchor value",
    ],
    growthOpportunities: [
      {
        title: "Own one keyword cluster",
        detail: `Build topical authority around 2–3 commercial-intent ${b.industry} keywords instead of spreading thin across many.`,
      },
      {
        title: "Founder-led content",
        detail: "Consistent LinkedIn presence from the founder converts 3–5× better than brand-account posts in this segment.",
      },
      {
        title: "Productize the first step",
        detail: "A fixed-price entry offer (audit, assessment, pilot) lowers buying risk and starts relationships sooner.",
      },
      {
        title: "Systematic outbound",
        detail: `A focused list of ${b.targetCustomers} with a 4-touch sequence can produce meetings within 2 weeks.`,
      },
    ],
    weaknesses: [
      { title: "Unclear above-the-fold promise", detail: "The homepage doesn't state who it's for and what outcome it delivers within 5 seconds." },
      { title: "Thin social proof", detail: "Few named testimonials, logos, or quantified case studies visible near decision points." },
      { title: "Single acquisition channel", detail: "Over-reliance on referrals/word-of-mouth makes pipeline unpredictable." },
    ],
    missingOpportunities: [
      { title: "No lead magnet", detail: "Visitors who aren't ready to buy have no low-commitment way to stay in orbit (guide, checklist, teardown)." },
      { title: "No email nurture", detail: "Past leads and site visitors are never re-engaged automatically." },
      { title: "No case-study engine", detail: "Every delivered project should become a public, keyword-targeted proof asset." },
    ],
  };
}

export function mockCompetitors(b: Biz): CompetitorReport {
  const mk = (n: number, angle: string, strength: string[], weak: string[]) => ({
    name: `${b.industry.split(/\s+/)[0]} ${["Peak", "Northstar", "Atlas"][n]} (representative)`,
    website: `https://example-competitor-${n + 1}.com`,
    positioning: angle,
    strengths: strength,
    weaknesses: weak,
    contentStrategy:
      n === 0
        ? "High-volume SEO blog targeting informational keywords; weekly newsletter."
        : n === 1
          ? "Founder-led LinkedIn plus webinars; strong gated assets."
          : "Paid-first: search ads on commercial keywords, retargeting on social.",
    seoOpportunities: [
      "Their comparison pages rank but are outdated — beatable with fresher data",
      "Weak coverage of localized/long-tail queries",
    ],
  });
  return {
    competitors: [
      mk(0, `Volume player — broad ${b.industry} services at aggressive prices`, ["Brand recognition", "Large content library", "Fast response times"], ["Generic positioning", "Junior delivery teams", "Poor reviews on support"]),
      mk(1, `Premium specialist — narrow focus, outcome-based pricing`, ["Sharp niche positioning", "Strong case studies", "High perceived authority"], ["Expensive", "Long waitlists", "Limited service breadth"]),
      mk(2, `Tech-enabled challenger — productized + self-serve`, ["Transparent pricing", "Slick onboarding", "Strong paid acquisition"], ["Shallow customization", "Weak human touch", "High churn signals"]),
    ],
    marketGaps: [
      { title: "Speed + seniority", detail: "Nobody credibly combines fast turnaround with senior-level delivery — the volume player is junior, the specialist is slow." },
      { title: "Transparent mid-market pricing", detail: `${b.targetCustomers} are underserved between cheap generalists and premium specialists.` },
      { title: "Proof-first selling", detail: "Competitors gate their results; publishing open, quantified case studies would stand out immediately." },
    ],
    positioningRecommendations: [
      `Anchor on one outcome ${b.targetCustomers} already pay for, and name it in the headline`,
      "Publish pricing (or ranges) to win trust the volume player can't",
      "Build comparison pages targeting competitor brand searches",
      "Turn delivery speed into a named guarantee",
    ],
  };
}

export function mockSeoAudit(b: Biz, snapshot?: WebsiteSnapshot): SeoAudit {
  const home = snapshot?.pages?.[0];
  const missingMeta = home ? !home.metaDescription : true;
  const missingAlt = home?.imagesMissingAlt ?? 4;
  const issues: SeoAudit["issues"] = [
    {
      severity: "critical",
      title: "Homepage title doesn't target a commercial keyword",
      detail: home?.title
        ? `Current title: "${home.title}". It's brand-only and wastes the highest-authority page.`
        : "The homepage title could not be read or is brand-only.",
      recommendation: `Rewrite to "{Primary keyword} for ${b.targetCustomers} | ${b.name}".`,
    },
    ...(missingMeta
      ? [{
          severity: "critical" as const,
          title: "Missing meta descriptions",
          detail: "Key pages have no meta description, hurting click-through from search results.",
          recommendation: "Write 150–160 character descriptions with the keyword and a concrete benefit.",
        }]
      : []),
    {
      severity: "warning",
      title: "Thin service-page content",
      detail: "Service pages under ~500 words rarely rank for commercial keywords in this market.",
      recommendation: "Expand each service page to 800–1,200 words: process, deliverables, FAQs, proof.",
    },
    {
      severity: "warning",
      title: `${missingAlt} images missing alt text`,
      detail: "Reduces accessibility and image-search visibility.",
      recommendation: "Add descriptive alt text including the page's target keyword where natural.",
    },
    {
      severity: "info",
      title: "No internal linking strategy",
      detail: "Blog posts and service pages don't reference each other, diluting authority.",
      recommendation: "Link every blog post to one service page with keyword-rich anchor text.",
    },
  ];
  return {
    score: 54,
    summary: `${b.name}'s site has a workable technical base but is invisible for commercial-intent searches. Titles, metadata, and content depth are the bottleneck — all fixable within 30 days without engineering work.`,
    issues,
    pageFindings: (snapshot?.pages ?? []).slice(0, 5).map((p) => ({
      url: p.url,
      title: p.title || "(no title)",
      issues: [
        ...(p.metaDescription ? [] : ["Missing meta description"]),
        ...(p.h1.length === 0 ? ["No H1 heading"] : []),
        ...(p.h1.length > 1 ? ["Multiple H1 headings"] : []),
        ...(p.imagesMissingAlt > 0 ? [`${p.imagesMissingAlt} images missing alt text`] : []),
      ],
    })),
    keywords: [
      { keyword: `${b.industry.toLowerCase()} for ${b.targetCustomers.toLowerCase()}`, intent: "commercial", opportunity: "High intent, beatable competition — target with the homepage" },
      { keyword: `best ${b.industry.toLowerCase()} ${b.country.toLowerCase()}`, intent: "commercial", opportunity: "Build a comparison/listicle page" },
      { keyword: `how to choose ${b.industry.toLowerCase()}`, intent: "informational", opportunity: "Top-funnel blog post feeding the email list" },
      { keyword: `${b.industry.toLowerCase()} pricing`, intent: "transactional", opportunity: "Publish a pricing guide — competitors hide theirs" },
    ],
    quickWins: [
      "Rewrite homepage title tag and meta description (1 hour, biggest single lever)",
      "Add alt text to all images",
      "Create one comparison page targeting competitor brand searches",
      "Submit an XML sitemap in Search Console",
    ],
  };
}

const HOOK_PATTERNS = [
  (b: Biz) => `Most ${b.targetCustomers} overpay for ${b.industry.toLowerCase()} and get average results. Here's why.`,
  (b: Biz) => `We audited 20 ${b.industry.toLowerCase()} websites. 17 made the same mistake.`,
  (b: Biz) => `The fastest way to lose a customer in ${b.industry.toLowerCase()}? Make them guess what you do.`,
  (b: Biz) => `Unpopular opinion: ${b.targetCustomers} don't need more leads. They need fewer, better ones.`,
  (b: Biz) => `3 questions to ask before hiring anyone in ${b.industry.toLowerCase()}:`,
  (b: Biz) => `What ${b.targetCustomers} think matters vs. what actually moves revenue:`,
  (b: Biz) => `I'd rather lose a deal than overpromise. Here's the standard we hold at ${b.name}.`,
  (b: Biz) => `A client asked: "Why is your process different?" Honest answer below.`,
  (b: Biz) => `The ${b.industry.toLowerCase()} playbook changed this year. Most haven't noticed.`,
  (b: Biz) => `If you serve ${b.targetCustomers}, steal this framework.`,
];

const BODY_PATTERNS = [
  (b: Biz) => `The pattern is always the same: unclear promise, generic proof, slow follow-up.\n\nFix those three and ${b.targetCustomers.toLowerCase()} stop comparing you on price.\n\n1. Lead with the outcome, not the service\n2. Show one quantified result above the fold\n3. Reply to every inquiry within an hour`,
  (b: Biz) => `Here's what we see working right now for ${b.targetCustomers.toLowerCase()}:\n\n→ One narrow promise instead of five vague ones\n→ Proof next to every claim\n→ A low-risk first step (audit, pilot, assessment)\n\nSimple beats clever. Every time.`,
  (b: Biz) => `${b.goals ? `Most teams chasing "${b.goals.slice(0, 60)}" skip the foundation:` : "Most teams skip the foundation:"}\n\n• Who exactly is this for?\n• What outcome do they buy?\n• Why you and not the cheaper option?\n\nAnswer those in one sentence and growth gets easier everywhere — site, content, sales.`,
];

const CTAS = [
  "If this resonates, follow for more — we post what we learn from real client work.",
  "Want the full checklist? Comment \"checklist\" and I'll send it over.",
  "Curious where you stand? We do a free 20-minute teardown — link in profile.",
  "Repost this if your network needs to hear it.",
  "DM me \"audit\" and I'll take a look at your setup this week.",
];

function buildPosts(b: Biz, count: number, channel: "linkedin" | "x" | "instagram"): SocialPost[] {
  const posts: SocialPost[] = [];
  const tag = b.industry.replace(/[^a-zA-Z0-9]/g, "");
  for (let i = 0; i < count; i++) {
    const hook = HOOK_PATTERNS[i % HOOK_PATTERNS.length](b);
    const body = BODY_PATTERNS[i % BODY_PATTERNS.length](b);
    const cta = CTAS[i % CTAS.length];
    if (channel === "x") {
      posts.push({
        hook,
        body: body.split("\n\n")[1] ?? body.slice(0, 200),
        cta: "Follow for daily takes on growth.",
        hashtags: [],
      });
    } else {
      posts.push({
        hook,
        body,
        cta,
        hashtags: channel === "instagram" ? [`#${tag}`, "#growth", "#smallbusiness"] : [`#${tag}`],
      });
    }
  }
  return posts;
}

export function mockContentStrategy(b: Biz): ContentStrategy {
  return {
    linkedinPosts: buildPosts(b, 30, "linkedin"),
    xPosts: buildPosts(b, 30, "x"),
    instagramIdeas: buildPosts(b, 30, "instagram"),
    blogTopics: Array.from({ length: 10 }, (_, i) => {
      const topics = [
        `How ${b.targetCustomers} Should Evaluate ${b.industry} Partners in ${new Date().getFullYear()}`,
        `${b.industry} Pricing Explained: What You Should Actually Pay`,
        `7 Red Flags When Hiring for ${b.industry}`,
        `Case Study: How We Helped a ${b.targetCustomers.split(",")[0]} Grow`,
        `The Complete ${b.industry} Checklist for ${b.targetCustomers}`,
        `${b.industry} In-House vs. Outsourced: An Honest Comparison`,
        `10 ${b.industry} Mistakes Costing You Customers`,
        `What "Good" Looks Like in ${b.industry}: Benchmarks & Examples`,
        `How to Get Results from ${b.industry} in 90 Days`,
        `${b.industry} Trends ${b.targetCustomers} Can't Ignore This Year`,
      ];
      return {
        title: topics[i],
        outline: [
          "The problem & why it matters now",
          "Framework / step-by-step breakdown",
          "Real example with numbers",
          "Common mistakes to avoid",
          "Next step + soft CTA",
        ],
        keywords: [b.industry.toLowerCase(), `${b.industry.toLowerCase()} guide`, "how to choose"],
      };
    }),
    videoIdeas: [
      { title: `Behind the scenes: how ${b.name} delivers a project`, concept: "Trust-building walkthrough of the real process, imperfections included." },
      { title: "Client Q&A: the 5 questions we always get", concept: "Founder answers real objections on camera — doubles as sales enablement." },
      { title: `${b.industry} teardown series`, concept: "Review a real (anonymized) example each week; show what you'd fix and why." },
      { title: "90-day result recap", concept: "Show a before/after with the exact steps taken. Strong proof asset." },
    ],
    reelIdeas: [
      { hook: "POV: you finally hired someone who explains what they're doing", concept: "Relatable skit contrasting jargon vs. plain-talk service." },
      { hook: "3 signs you're overpaying", concept: "Fast-cut list with on-screen text; end on free-audit CTA." },
      { hook: "We fixed this in 48 hours", concept: "Screen-recorded before/after of a quick client win." },
      { hook: `What ${b.targetCustomers.toLowerCase()} ask us most`, concept: "Founder answers one FAQ in under 30 seconds; series format." },
      { hook: "Don't make this mistake", concept: "Single most expensive mistake in the niche, told as a story." },
      { hook: "Our exact process in 30 seconds", concept: "Step-by-step visual of the delivery pipeline." },
    ],
  };
}

export function mockLeadGen(b: Biz): LeadGenPlan {
  return {
    icp: {
      description: `${b.targetCustomers} in ${b.country} actively investing in growth, with an existing website and at least one person responsible for marketing or sales.`,
      industries: [b.industry, "Adjacent professional services"],
      companySize: "2–50 employees",
      roles: ["Founder / Owner", "Head of Marketing", "Operations Lead"],
      painPoints: [
        "Inconsistent lead flow month to month",
        "Website doesn't convert visitors into conversations",
        "No time or system for content and follow-up",
        "Burned before by vendors who overpromised",
      ],
      buyingTriggers: [
        "Just lost a major client or revenue dipped",
        "New funding, expansion, or ambitious yearly target",
        "Competitor visibly outgrowing them",
        "Key marketing hire just left",
      ],
    },
    personas: [
      {
        name: "Owner Olivia",
        role: "Founder / Owner",
        goals: ["Predictable pipeline", "Spend time on delivery, not chasing leads"],
        pains: ["Wears every hat", "Skeptical of agencies", "Budget-conscious"],
        channels: ["LinkedIn", "Email", "Referrals / communities"],
      },
      {
        name: "Marketing Maya",
        role: "Head of Marketing",
        goals: ["Hit MQL targets", "Prove ROI to leadership"],
        pains: ["Too many channels, too little time", "Needs results inside a quarter"],
        channels: ["LinkedIn", "Industry newsletters", "Webinars"],
      },
    ],
    outreachStrategy: {
      summary: `Lead with insight, not a pitch: open with one specific, useful observation about the prospect's website or marketing, then offer a free teardown. Position ${b.name} as the obvious low-risk next step.`,
      angles: [
        "Free 20-minute website/funnel teardown (highest conversion opener)",
        "Relevant case study: 'we did X for a company like yours'",
        "Competitor gap: 'your competitor ranks for Y, you don't — here's how to fix it'",
        "Event/trigger based: funding, hiring, or product-launch congratulations + offer",
      ],
    },
    emailSequences: [
      {
        name: "Cold outbound — teardown offer",
        emails: [
          {
            dayOffset: 0,
            subject: "Quick note about {{company}}'s website",
            body: `Hi {{firstName}},\n\nI looked at {{company}}'s site while researching ${b.industry.toLowerCase()} companies in ${b.country} — one thing stood out: {{specific observation}}.\n\nWe help ${b.targetCustomers.toLowerCase()} fix exactly this. Want me to record a free 5-minute teardown of your site? No call needed — I'll just send the video.\n\n— {{senderName}}, ${b.name}`,
          },
          {
            dayOffset: 3,
            subject: "Re: Quick note about {{company}}'s website",
            body: `Hi {{firstName}},\n\nFloating this back up. The teardown takes me 20 minutes and usually surfaces 2–3 quick wins worth real revenue.\n\nWorst case you ignore it; best case it pays for itself this month. Want it?\n\n— {{senderName}}`,
          },
          {
            dayOffset: 7,
            subject: "One example before I close the loop",
            body: `Hi {{firstName}},\n\nLast one from me. Here's what happened when we ran this exact playbook for a company like yours: {{one-line case study with a number}}.\n\nIf the timing's wrong, no worries — happy to share the teardown whenever it's useful.\n\n— {{senderName}}`,
          },
        ],
      },
      {
        name: "Warm nurture — past leads",
        emails: [
          {
            dayOffset: 0,
            subject: "Since we last spoke…",
            body: `Hi {{firstName}},\n\nWe talked a while back about ${b.industry.toLowerCase()}. Since then we've sharpened how we work — including {{new offer/result}}.\n\nIf growth is back on the agenda this quarter, I'd love to show you what's changed. 15 minutes?\n\n— {{senderName}}`,
          },
          {
            dayOffset: 5,
            subject: "A result you might find relevant",
            body: `Hi {{firstName}},\n\nJust wrapped a project for a ${b.targetCustomers.split(",")[0].toLowerCase()} — {{quantified result}}.\n\nThought of you because the starting point looked a lot like {{company}}'s. Happy to walk through what we did.\n\n— {{senderName}}`,
          },
        ],
      },
    ],
    linkedinSequence: [
      { step: "Day 0 — Connect", message: "Hi {{firstName}} — I work with ${TARGET} on growth and keep seeing {{company}} come up. Would love to connect." },
      { step: "Day 2 — Value, no ask", message: "Thanks for connecting! Noticed {{specific observation}} on your site — if it's useful, here's a quick fix: {{one-line tip}}. No pitch, just sharing." },
      { step: "Day 6 — Soft offer", message: "Been thinking about {{company}} — I record free 5-minute teardowns for companies in your space. Want one? Zero obligation." },
      { step: "Day 12 — Case study close", message: "Last nudge from me: we recently {{quantified result}} for a company like yours. If that's the kind of outcome you're after this year, happy to chat." },
    ],
    followUps: [
      "Reply to every inbound within 1 hour during business hours",
      "No-show on a call → same-day reschedule link + one-line agenda",
      "Proposal sent → follow up at day 2 and day 5 with one new piece of value each time",
      "Closed-lost → automatic 60-day re-engagement email",
    ],
    recommendations: [
      "Start with 25 hand-picked prospects, not 500 — personalization beats volume at this stage",
      "Track replies, not opens — aim for a 5–10% reply rate before scaling",
      "Connect the teardown offer to the website CTA so inbound and outbound reinforce each other",
      "Block 45 minutes daily for outreach; consistency compounds",
    ],
  };
}

export function mockConversionAudit(b: Biz, snapshot?: WebsiteSnapshot): ConversionAudit {
  const home = snapshot?.pages?.[0];
  const currentH1 = home?.h1?.[0] || `${b.name} — welcome`;
  return {
    score: 48,
    summary: `The site presents the business but doesn't sell it. Visitors aren't told within 5 seconds who it's for, what outcome they get, or what to do next. Messaging, proof placement, and a single repeated call-to-action are the three levers — all copy changes, no redesign required.`,
    findings: [
      {
        area: "Hero / Headline",
        issue: "Headline describes the company instead of the customer's outcome.",
        recommendation: "Lead with the #1 outcome your best customers buy, name the audience explicitly.",
        suggestedCopy: `${capitalize(b.industry)} that turns ${b.targetCustomers.toLowerCase()} into repeat customers — without the agency runaround.`,
      },
      {
        area: "Call to action",
        issue: "CTAs are generic ('Contact us') and inconsistent across pages.",
        recommendation: "One primary CTA everywhere, phrased as a low-risk first step.",
        suggestedCopy: "Get your free growth teardown",
      },
      {
        area: "Social proof",
        issue: "Testimonials are buried or unquantified; no logos or numbers near CTAs.",
        recommendation: "Place one quantified result + named testimonial directly under the hero and beside every CTA.",
      },
      {
        area: "Forms",
        issue: "Contact form asks for too much, too early.",
        recommendation: "Cut to name + email + one question. Every removed field measurably lifts completions.",
      },
      {
        area: "Trust signals",
        issue: "No guarantees, process transparency, or 'what happens next' after form submit.",
        recommendation: "Add a 3-step 'how it works' section and confirm response time ('we reply within 1 business hour').",
      },
    ],
    headlineRewrites: [
      { current: currentH1, suggested: `Grow your ${b.industry.toLowerCase()} revenue — predictably.` },
      { current: currentH1, suggested: `The ${b.industry.toLowerCase()} partner ${b.targetCustomers.toLowerCase()} recommend to each other.` },
      { current: currentH1, suggested: `More customers. Less guesswork. ${capitalize(b.industry)} done right.` },
    ],
    ctaSuggestions: [
      "Get your free growth teardown",
      "Book a 20-minute strategy call",
      "See pricing & packages",
      "Get the checklist (free)",
    ],
  };
}

export function mockRoadmap(b: Biz): GrowthRoadmap {
  return {
    plans: [
      {
        phase: 30,
        summary: "Foundation month: fix the highest-leverage messaging, SEO, and conversion issues, and start the content + outreach engines.",
        tasks: [
          { category: "Website", title: "Rewrite homepage hero & CTA", description: "Outcome-led headline, audience named, one primary CTA repeated on every page.", impact: "high", effort: "low" },
          { category: "SEO", title: "Fix title tags & meta descriptions", description: "Target one commercial keyword per key page; submit sitemap to Search Console.", impact: "high", effort: "low" },
          { category: "Content", title: "Publish first 12 LinkedIn posts", description: "3 posts/week from the generated content library; founder account, not brand page.", impact: "high", effort: "medium" },
          { category: "Lead Generation", title: "Build 25-prospect outbound list", description: "Hand-pick ideal-fit prospects matching the ICP; enrich with one personal observation each.", impact: "high", effort: "medium" },
          { category: "Sales", title: "Launch teardown offer", description: "Free 20-minute audit as the universal low-risk first step for inbound and outbound.", impact: "high", effort: "low" },
          { category: "Branding", title: "Collect 3 quantified testimonials", description: "Ask best clients for results-based quotes; place next to hero and CTAs.", impact: "medium", effort: "low" },
        ],
      },
      {
        phase: 60,
        summary: "Momentum month: deepen content, scale outreach to a repeatable weekly rhythm, and publish proof assets.",
        tasks: [
          { category: "Content", title: "Publish 4 blog articles", description: "From the generated topics — prioritize the comparison and pricing-guide posts.", impact: "high", effort: "medium" },
          { category: "Lead Generation", title: "Run full email sequence on 50 prospects", description: "Track reply rate; iterate the opener until replies exceed 5%.", impact: "high", effort: "medium" },
          { category: "SEO", title: "Build internal linking + one comparison page", description: "Link blog posts to service pages; target competitor-brand searches.", impact: "medium", effort: "medium" },
          { category: "Website", title: "Add lead magnet + email capture", description: "Checklist or guide behind a 2-field form; wire a 3-email welcome sequence.", impact: "high", effort: "medium" },
          { category: "Sales", title: "Systematize follow-up", description: "Implement the 1-hour reply rule and day-2/day-5 proposal follow-ups.", impact: "high", effort: "low" },
          { category: "Branding", title: "Publish first case study", description: "Before/after with real numbers; becomes the anchor proof asset for outreach.", impact: "high", effort: "medium" },
        ],
      },
      {
        phase: 90,
        summary: "Scale month: double down on what the data says is working, raise prices on proof, and remove the founder bottleneck.",
        tasks: [
          { category: "Lead Generation", title: "Scale outbound to 100/month", description: "Keep personalization on the first line only; template the rest.", impact: "high", effort: "medium" },
          { category: "Content", title: "Launch video/reel series", description: "Repurpose the best-performing written posts into 4 short videos.", impact: "medium", effort: "medium" },
          { category: "SEO", title: "Review rankings & double down", description: "Identify pages at positions 5–15 and strengthen them — fastest ranking gains.", impact: "high", effort: "low" },
          { category: "Sales", title: "Introduce productized entry offer", description: "Fixed-price assessment/pilot with public pricing to shorten sales cycles.", impact: "high", effort: "medium" },
          { category: "Website", title: "A/B test hero headline", description: "Test the top two rewrites from the conversion audit against each other.", impact: "medium", effort: "low" },
          { category: "Branding", title: "Quarterly proof review", description: "Refresh testimonials, update case-study numbers, archive weak claims.", impact: "medium", effort: "low" },
        ],
      },
    ],
  };
}

export function mockConsultantReply(b: Biz, question: string): string {
  return `Good question. Based on everything in ${b.name}'s analysis, here's my take:\n\n**Where you stand.** Your fundamentals are solid, but the growth bottleneck is visibility and conversion — not the offer itself. The SEO audit scored the site 54/100 and the conversion audit 48/100, which means the cheapest wins are messaging and metadata, not new channels.\n\n**What I'd do first.**\n1. Rewrite the homepage hero to name ${b.targetCustomers.toLowerCase()} and the outcome they buy — this touches every visitor you already get.\n2. Ship the first week of LinkedIn posts from your content library (they're drafted and waiting in the Content tab).\n3. Start the 25-prospect outbound list with the teardown offer — it's the fastest path to booked conversations this month.\n\n**Why this order.** Fixing conversion before adding traffic means every later win compounds. Content builds the audience while outbound pays the bills.\n\nYou asked: "${question.slice(0, 140)}" — if you want, I can break any of these into specific tasks for this week's roadmap.`;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
