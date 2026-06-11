import { NextResponse } from "next/server";
import { z } from "zod";
import { ReportType } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { streamText } from "@/server/ai/gateway";
import type { ChatTurn } from "@/server/ai/types";
import { mockConsultantReply } from "@/server/analysis/mock-data";
import type {
  BusinessAnalysis,
  CompetitorReport,
  ConversionAudit,
  GrowthRoadmap,
  SeoAudit,
} from "@/server/analysis/schemas";
import { rateLimit } from "@/server/rate-limit";
import { getBusinessForUser, getLatestReports } from "@/server/queries";

const chatSchema = z.object({
  businessId: z.string().min(1),
  conversationId: z.string().optional(),
  message: z.string().min(1).max(4000),
});

// Compact all stored reports into a context block the consultant can use.
function buildContext(reports: Awaited<ReturnType<typeof getLatestReports>>): string {
  const parts: string[] = [];

  const ba = reports.get(ReportType.BUSINESS_ANALYSIS)?.data as BusinessAnalysis | undefined;
  if (ba) {
    parts.push(
      `BUSINESS ANALYSIS\nSummary: ${ba.executiveSummary}\nPositioning: ${ba.positioning}\nUSP: ${ba.usp}\nWeaknesses: ${ba.weaknesses.map((w) => w.title).join("; ")}\nOpportunities: ${ba.growthOpportunities.map((o) => o.title).join("; ")}`
    );
  }
  const comp = reports.get(ReportType.COMPETITORS)?.data as CompetitorReport | undefined;
  if (comp) {
    parts.push(
      `COMPETITORS: ${comp.competitors.map((c) => `${c.name} (${c.positioning})`).join(" | ")}\nMarket gaps: ${comp.marketGaps.map((g) => g.title).join("; ")}`
    );
  }
  const seo = reports.get(ReportType.SEO_AUDIT)?.data as SeoAudit | undefined;
  if (seo) {
    parts.push(
      `SEO AUDIT — score ${seo.score}/100. Top issues: ${seo.issues.slice(0, 5).map((i) => i.title).join("; ")}. Quick wins: ${seo.quickWins.slice(0, 4).join("; ")}`
    );
  }
  const conv = reports.get(ReportType.CONVERSION_AUDIT)?.data as ConversionAudit | undefined;
  if (conv) {
    parts.push(
      `CONVERSION AUDIT — score ${conv.score}/100. Findings: ${conv.findings.map((f) => `${f.area}: ${f.issue}`).join("; ")}`
    );
  }
  const roadmap = reports.get(ReportType.GROWTH_ROADMAP)?.data as GrowthRoadmap | undefined;
  if (roadmap) {
    parts.push(
      `ROADMAP\n${roadmap.plans.map((p) => `${p.phase}-day: ${p.summary}`).join("\n")}`
    );
  }
  return parts.join("\n\n").slice(0, 12_000);
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const limit = rateLimit(`chat:${session.user.id}`, { limit: 30, windowMs: 60 * 1000 });
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Slow down a little — try again shortly." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = chatSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const { businessId, message } = parsed.data;
  const business = await getBusinessForUser(session.user.id, businessId);
  if (!business) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // resolve or create the conversation
  let conversationId = parsed.data.conversationId ?? null;
  if (conversationId) {
    const owned = await db.chatConversation.findFirst({
      where: { id: conversationId, userId: session.user.id, businessId },
    });
    if (!owned) conversationId = null;
  }
  if (!conversationId) {
    const conversation = await db.chatConversation.create({
      data: {
        businessId,
        userId: session.user.id,
        title: message.slice(0, 60),
      },
    });
    conversationId = conversation.id;
  }

  await db.chatMessage.create({
    data: { conversationId, role: "user", content: message },
  });

  const [reports, history] = await Promise.all([
    getLatestReports(businessId),
    db.chatMessage.findMany({
      where: { conversationId },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const messages: ChatTurn[] = [
    {
      role: "system",
      content: `You are Neev, the AI growth consultant for ${business.name} (${business.industry}, ${business.country}; target customers: ${business.targetCustomers}). You have already produced a full growth analysis for this business — use it. Be specific and practical; reference scores, findings, and roadmap items by name. Format with short paragraphs and markdown lists. Never mention which AI model or provider you run on.\n\nANALYSIS CONTEXT:\n${buildContext(reports)}`,
    },
    ...history
      .reverse()
      .map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
  ];

  const convId = conversationId;
  let assistantText = "";
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of streamText(
          "chat",
          messages,
          { maxTokens: 2048, temperature: 0.7 },
          {
            userId: session.user.id,
            mock: () => mockConsultantReply(business, message),
          }
        )) {
          assistantText += chunk;
          controller.enqueue(encoder.encode(chunk));
        }
      } catch {
        const fallback = "Something went wrong reaching the AI service. Please try again.";
        assistantText ||= fallback;
        controller.enqueue(encoder.encode(fallback));
      } finally {
        if (assistantText) {
          await db.chatMessage
            .create({ data: { conversationId: convId, role: "assistant", content: assistantText } })
            .catch(() => {});
          await db.chatConversation
            .update({ where: { id: convId }, data: { updatedAt: new Date() } })
            .catch(() => {});
        }
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Conversation-Id": conversationId,
      "Cache-Control": "no-store",
    },
  });
}
