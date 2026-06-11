import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ReportType } from "@prisma/client";
import { ArrowRight, FileText, Lightbulb, ListChecks, TrendingUp } from "lucide-react";
import { getSession } from "@/lib/auth";
import {
  getBusinessForUser,
  getContentItems,
  getLatestReports,
  getRoadmapTasks,
} from "@/server/queries";
import type { BusinessAnalysis } from "@/server/analysis/schemas";
import { AnalysisProgress } from "@/components/dashboard/analysis-progress";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScoreRing } from "@/components/ui/score-ring";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Overview" };

export default async function OverviewPage({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  const { businessId } = await params;
  const business = await getBusinessForUser(session.user.id, businessId);
  if (!business) notFound();

  const [reports, contentItems, tasks] = await Promise.all([
    getLatestReports(businessId),
    getContentItems(businessId),
    getRoadmapTasks(businessId),
  ]);

  const seoScore = reports.get(ReportType.SEO_AUDIT)?.score ?? null;
  const conversionScore = reports.get(ReportType.CONVERSION_AUDIT)?.score ?? null;
  const analysis = reports.get(ReportType.BUSINESS_ANALYSIS)?.data as
    | BusinessAnalysis
    | undefined;
  const tasksDone = tasks.filter((t) => t.status === "DONE").length;
  const base = `/dashboard/${businessId}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title={business.name}
        description={`${business.industry} · ${business.country}`}
      />

      <AnalysisProgress businessId={businessId} />

      {/* Score row */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="animate-fade-up flex items-center justify-center py-6">
          {seoScore !== null ? (
            <Link href={`${base}/seo`}>
              <ScoreRing score={seoScore} label="SEO score" />
            </Link>
          ) : (
            <ScorePlaceholder label="SEO score" />
          )}
        </Card>
        <Card className="animate-fade-up flex items-center justify-center py-6" style={{ animationDelay: "50ms" }}>
          {conversionScore !== null ? (
            <Link href={`${base}/seo`}>
              <ScoreRing score={conversionScore} label="Conversion score" />
            </Link>
          ) : (
            <ScorePlaceholder label="Conversion score" />
          )}
        </Card>
        <StatCard
          icon={FileText}
          value={contentItems.length}
          label="Content pieces ready"
          href={`${base}/content`}
          delay="100ms"
        />
        <StatCard
          icon={ListChecks}
          value={tasks.length ? `${tasksDone}/${tasks.length}` : "—"}
          label="Roadmap tasks done"
          href={`${base}/roadmap`}
          delay="150ms"
        />
      </div>

      {/* Executive summary + opportunities */}
      {analysis && (
        <div className="grid gap-6 lg:grid-cols-5">
          <Card className="animate-fade-up lg:col-span-3" style={{ animationDelay: "200ms" }}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="size-4 text-terracotta" /> Executive summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="leading-relaxed text-charcoal/85">{analysis.executiveSummary}</p>
              <Link
                href={`${base}/analysis`}
                className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-terracotta hover:underline"
              >
                Full business analysis <ArrowRight className="size-3.5" />
              </Link>
            </CardContent>
          </Card>

          <Card className="animate-fade-up lg:col-span-2" style={{ animationDelay: "250ms" }}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lightbulb className="size-4 text-gold" /> Top opportunities
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {analysis.growthOpportunities.slice(0, 4).map((opp) => (
                <div key={opp.title} className="rounded-[12px] bg-sand p-3.5">
                  <p className="text-sm font-bold">{opp.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{opp.detail}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* This week from the roadmap */}
      {tasks.length > 0 && (
        <Card className="animate-fade-up" style={{ animationDelay: "300ms" }}>
          <CardHeader>
            <CardTitle>Do these next</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-3 md:grid-cols-2">
              {tasks
                .filter((t) => t.status !== "DONE")
                .slice(0, 6)
                .map((task) => (
                  <li key={task.id} className="flex items-start gap-3 rounded-[12px] border border-black/[0.06] p-3.5">
                    <Badge variant="terracotta" className="mt-0.5 shrink-0">
                      {task.category}
                    </Badge>
                    <div>
                      <p className="text-sm font-bold">{task.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-sm text-muted">{task.description}</p>
                    </div>
                  </li>
                ))}
            </ul>
            <Link
              href={`${base}/roadmap`}
              className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-terracotta hover:underline"
            >
              Open the full roadmap <ArrowRight className="size-3.5" />
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ScorePlaceholder({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex size-24 items-center justify-center rounded-full border-[8px] border-black/[0.07] text-2xl font-bold text-muted">
        —
      </div>
      <span className="text-xs font-medium text-muted">{label}</span>
    </div>
  );
}

function StatCard({
  icon: Icon,
  value,
  label,
  href,
  delay,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  value: string | number;
  label: string;
  href: string;
  delay: string;
}) {
  return (
    <Link href={href}>
      <Card
        className="animate-fade-up flex h-full flex-col justify-center px-6 py-6 transition-shadow hover:shadow-[var(--shadow-elev-md)]"
        style={{ animationDelay: delay }}
      >
        <Icon className="size-5 text-terracotta" strokeWidth={1.75} />
        <p className="mt-3 text-3xl font-black">{value}</p>
        <p className="mt-1 text-sm text-muted">{label}</p>
      </Card>
    </Link>
  );
}
