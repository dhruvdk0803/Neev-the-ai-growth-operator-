import { notFound, redirect } from "next/navigation";
import { ReportType } from "@prisma/client";
import { Zap } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getBusinessForUser, getLatestReport } from "@/server/queries";
import type { ConversionAudit, SeoAudit } from "@/server/analysis/schemas";
import { EmptyReport, PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScoreRing } from "@/components/ui/score-ring";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const metadata = { title: "SEO & Website Audit" };

const SEVERITY_VARIANT = {
  critical: "error",
  warning: "gold",
  info: "default",
} as const;

export default async function SeoPage({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  const { businessId } = await params;
  const business = await getBusinessForUser(session.user.id, businessId);
  if (!business) notFound();

  const [seoReport, conversionReport] = await Promise.all([
    getLatestReport(businessId, ReportType.SEO_AUDIT),
    getLatestReport(businessId, ReportType.CONVERSION_AUDIT),
  ]);

  if (!seoReport && !conversionReport) {
    return (
      <>
        <PageHeader title="SEO & Website Audit" />
        <EmptyReport label="The website audit" />
      </>
    );
  }

  const seo = seoReport?.data as unknown as SeoAudit | undefined;
  const conversion = conversionReport?.data as unknown as ConversionAudit | undefined;

  return (
    <div>
      <PageHeader
        title="SEO & Website Audit"
        description="How visible your site is — and how well it converts the visitors it gets."
      />

      <Tabs defaultValue={seo ? "seo" : "conversion"}>
        <TabsList>
          {seo && <TabsTrigger value="seo">SEO audit</TabsTrigger>}
          {conversion && <TabsTrigger value="conversion">Conversion audit</TabsTrigger>}
        </TabsList>

        {seo && (
          <TabsContent value="seo" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-4">
              <Card className="animate-fade-up flex items-center justify-center py-6">
                <ScoreRing score={seo.score} size={120} label="SEO score" />
              </Card>
              <Card className="animate-fade-up lg:col-span-3">
                <CardHeader>
                  <CardTitle>Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="leading-relaxed text-charcoal/85">{seo.summary}</p>
                </CardContent>
              </Card>
            </div>

            <Card className="animate-fade-up">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="size-4 text-gold" /> Quick wins
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="grid gap-2.5 md:grid-cols-2">
                  {seo.quickWins.map((win) => (
                    <li key={win} className="rounded-[12px] bg-sand p-3.5 text-sm leading-relaxed">
                      {win}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card className="animate-fade-up">
              <CardHeader>
                <CardTitle>Issues & recommendations</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {seo.issues.map((issue) => (
                  <div key={issue.title} className="rounded-[12px] border border-black/[0.06] p-4">
                    <div className="flex items-center gap-2">
                      <Badge variant={SEVERITY_VARIANT[issue.severity]}>{issue.severity}</Badge>
                      <p className="font-bold">{issue.title}</p>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{issue.detail}</p>
                    <p className="mt-2 text-sm leading-relaxed">
                      <span className="font-bold text-success">Fix: </span>
                      {issue.recommendation}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="animate-fade-up">
                <CardHeader>
                  <CardTitle>Keywords to target</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {seo.keywords.map((kw) => (
                    <div key={kw.keyword} className="rounded-[12px] bg-sand p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold">“{kw.keyword}”</p>
                        <Badge variant="terracotta">{kw.intent}</Badge>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-muted">{kw.opportunity}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {seo.pageFindings.length > 0 && (
                <Card className="animate-fade-up">
                  <CardHeader>
                    <CardTitle>Page-by-page findings</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {seo.pageFindings.map((page) => (
                      <div key={page.url} className="rounded-[12px] border border-black/[0.06] p-3.5">
                        <p className="truncate text-sm font-bold">{page.title}</p>
                        <p className="truncate text-xs text-muted">{page.url}</p>
                        {page.issues.length > 0 ? (
                          <ul className="mt-2 list-inside list-disc space-y-0.5 text-sm text-charcoal/85">
                            {page.issues.map((i) => (
                              <li key={i}>{i}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-2 text-sm text-success">No issues found</p>
                        )}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
        )}

        {conversion && (
          <TabsContent value="conversion" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-4">
              <Card className="animate-fade-up flex items-center justify-center py-6">
                <ScoreRing score={conversion.score} size={120} label="Conversion score" />
              </Card>
              <Card className="animate-fade-up lg:col-span-3">
                <CardHeader>
                  <CardTitle>Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="leading-relaxed text-charcoal/85">{conversion.summary}</p>
                </CardContent>
              </Card>
            </div>

            <Card className="animate-fade-up">
              <CardHeader>
                <CardTitle>Findings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {conversion.findings.map((finding) => (
                  <div key={finding.area + finding.issue} className="rounded-[12px] border border-black/[0.06] p-4">
                    <div className="flex items-center gap-2">
                      <Badge variant="terracotta">{finding.area}</Badge>
                    </div>
                    <p className="mt-2 text-sm font-bold">{finding.issue}</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{finding.recommendation}</p>
                    {finding.suggestedCopy && (
                      <p className="mt-2 rounded-[10px] bg-terracotta-soft p-3 text-sm font-medium text-charcoal">
                        Suggested copy: “{finding.suggestedCopy}”
                      </p>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="animate-fade-up">
                <CardHeader>
                  <CardTitle>Headline rewrites</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {conversion.headlineRewrites.map((rewrite, i) => (
                    <div key={i} className="rounded-[12px] bg-sand p-3.5 text-sm">
                      <p className="text-muted line-through">{rewrite.current}</p>
                      <p className="mt-1.5 font-bold">{rewrite.suggested}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="animate-fade-up">
                <CardHeader>
                  <CardTitle>CTA suggestions</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {conversion.ctaSuggestions.map((cta) => (
                      <span
                        key={cta}
                        className="rounded-[14px] bg-terracotta px-4 py-2 text-sm font-medium text-white"
                      >
                        {cta}
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
