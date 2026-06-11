import { notFound, redirect } from "next/navigation";
import { ReportType } from "@prisma/client";
import { Check, ExternalLink, Minus } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getBusinessForUser, getLatestReport } from "@/server/queries";
import type { CompetitorReport } from "@/server/analysis/schemas";
import { EmptyReport, PageHeader } from "@/components/dashboard/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Competitors" };

export default async function CompetitorsPage({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  const { businessId } = await params;
  const business = await getBusinessForUser(session.user.id, businessId);
  if (!business) notFound();

  const report = await getLatestReport(businessId, ReportType.COMPETITORS);
  if (!report) {
    return (
      <>
        <PageHeader title="Competitors" />
        <EmptyReport label="Competitor research" />
      </>
    );
  }
  const data = report.data as unknown as CompetitorReport;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Competitors"
        description="Who you're up against, where they win, and where they're beatable."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {data.competitors.map((competitor, i) => (
          <Card key={competitor.name} className="animate-fade-up" style={{ animationDelay: `${i * 60}ms` }}>
            <CardHeader>
              <CardTitle>{competitor.name}</CardTitle>
              <a
                href={competitor.website}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-terracotta hover:underline"
              >
                {competitor.website.replace(/^https?:\/\//, "")} <ExternalLink className="size-3" />
              </a>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p className="leading-relaxed text-charcoal/85">{competitor.positioning}</p>
              <div>
                <p className="mb-1.5 font-bold text-muted">Strengths</p>
                <ul className="space-y-1">
                  {competitor.strengths.map((s) => (
                    <li key={s} className="flex items-start gap-2">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-success" /> {s}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-1.5 font-bold text-muted">Weaknesses</p>
                <ul className="space-y-1">
                  {competitor.weaknesses.map((w) => (
                    <li key={w} className="flex items-start gap-2">
                      <Minus className="mt-0.5 size-3.5 shrink-0 text-error" /> {w}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-1 font-bold text-muted">Content strategy</p>
                <p className="leading-relaxed text-charcoal/85">{competitor.contentStrategy}</p>
              </div>
              {competitor.seoOpportunities.length > 0 && (
                <div>
                  <p className="mb-1 font-bold text-muted">SEO openings for you</p>
                  <ul className="list-inside list-disc space-y-1 text-charcoal/85">
                    {competitor.seoOpportunities.map((o) => (
                      <li key={o}>{o}</li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="animate-fade-up" style={{ animationDelay: "200ms" }}>
          <CardHeader>
            <CardTitle>Market gaps you can own</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.marketGaps.map((gap) => (
              <div key={gap.title} className="rounded-[12px] bg-sand p-3.5">
                <p className="text-sm font-bold">{gap.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">{gap.detail}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="animate-fade-up" style={{ animationDelay: "260ms" }}>
          <CardHeader>
            <CardTitle>Positioning recommendations</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-3">
              {data.positioningRecommendations.map((rec, i) => (
                <li key={rec} className="flex items-start gap-3 text-sm leading-relaxed">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-terracotta-soft text-xs font-bold text-terracotta">
                    {i + 1}
                  </span>
                  {rec}
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
