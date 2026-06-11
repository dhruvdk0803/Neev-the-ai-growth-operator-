import { notFound, redirect } from "next/navigation";
import { ReportType } from "@prisma/client";
import { AlertTriangle, Lightbulb, SearchX } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getBusinessForUser, getLatestReport } from "@/server/queries";
import type { BusinessAnalysis } from "@/server/analysis/schemas";
import { EmptyReport, PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Business Analysis" };

export default async function AnalysisPage({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  const { businessId } = await params;
  const business = await getBusinessForUser(session.user.id, businessId);
  if (!business) notFound();

  const report = await getLatestReport(businessId, ReportType.BUSINESS_ANALYSIS);
  if (!report) {
    return (
      <>
        <PageHeader title="Business Analysis" />
        <EmptyReport label="The business analysis" />
      </>
    );
  }
  const data = report.data as unknown as BusinessAnalysis;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Business Analysis"
        description="What your business is today — and where the growth is hiding."
      />

      <Card className="animate-fade-up">
        <CardHeader>
          <CardTitle>Executive summary</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="leading-relaxed text-charcoal/85">{data.executiveSummary}</p>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="animate-fade-up">
          <CardHeader>
            <CardTitle>Positioning & USP</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-relaxed">
            <div>
              <p className="font-bold text-muted">Current positioning</p>
              <p className="mt-1 text-charcoal/85">{data.positioning}</p>
            </div>
            <div>
              <p className="font-bold text-muted">Unique selling proposition</p>
              <p className="mt-1 text-charcoal/85">{data.usp}</p>
            </div>
            <div>
              <p className="font-bold text-muted">Business model</p>
              <p className="mt-1 text-charcoal/85">{data.businessModel}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="animate-fade-up" style={{ animationDelay: "60ms" }}>
          <CardHeader>
            <CardTitle>Audience & offer</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-relaxed">
            <div>
              <p className="font-bold text-muted">Target audience</p>
              <p className="mt-1 text-charcoal/85">{data.targetAudience}</p>
            </div>
            <div>
              <p className="font-bold text-muted">Services & products</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {data.services.map((service) => (
                  <Badge key={service} variant="outline">
                    {service}
                  </Badge>
                ))}
              </div>
            </div>
            {data.pricingSignals.length > 0 && (
              <div>
                <p className="font-bold text-muted">Pricing signals</p>
                <ul className="mt-1 list-inside list-disc space-y-1 text-charcoal/85">
                  {data.pricingSignals.map((signal) => (
                    <li key={signal}>{signal}</li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <InsightList
          title="Growth opportunities"
          icon={<Lightbulb className="size-4 text-success" />}
          items={data.growthOpportunities}
          delay="120ms"
        />
        <InsightList
          title="Weaknesses"
          icon={<AlertTriangle className="size-4 text-error" />}
          items={data.weaknesses}
          delay="180ms"
        />
        <InsightList
          title="Missing opportunities"
          icon={<SearchX className="size-4 text-gold" />}
          items={data.missingOpportunities}
          delay="240ms"
        />
      </div>
    </div>
  );
}

function InsightList({
  title,
  icon,
  items,
  delay,
}: {
  title: string;
  icon: React.ReactNode;
  items: { title: string; detail: string }[];
  delay: string;
}) {
  return (
    <Card className="animate-fade-up" style={{ animationDelay: delay }}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {icon} {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.map((item) => (
          <div key={item.title} className="rounded-[12px] bg-sand p-3.5">
            <p className="text-sm font-bold">{item.title}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">{item.detail}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
