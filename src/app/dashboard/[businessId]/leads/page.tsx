import { notFound, redirect } from "next/navigation";
import { ReportType } from "@prisma/client";
import { Mail, MessageCircle, Target, Users } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getBusinessForUser, getLatestReport } from "@/server/queries";
import type { LeadGenPlan } from "@/server/analysis/schemas";
import { EmptyReport, PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const metadata = { title: "Leads" };

export default async function LeadsPage({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  const { businessId } = await params;
  const business = await getBusinessForUser(session.user.id, businessId);
  if (!business) notFound();

  const report = await getLatestReport(businessId, ReportType.LEAD_GENERATION);
  if (!report) {
    return (
      <>
        <PageHeader title="Leads" />
        <EmptyReport label="The lead generation plan" />
      </>
    );
  }
  const data = report.data as unknown as LeadGenPlan;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lead Generation"
        description="Who to target, what to say, and the exact sequences to send."
      />

      {/* ICP */}
      <Card className="animate-fade-up">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="size-4 text-terracotta" /> Ideal customer profile
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="leading-relaxed text-charcoal/85">{data.icp.description}</p>
          <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            <IcpBlock label="Industries" items={data.icp.industries} />
            <IcpBlock label="Roles to target" items={data.icp.roles} />
            <IcpBlock label="Pain points" items={data.icp.painPoints} />
            <IcpBlock label="Buying triggers" items={data.icp.buyingTriggers} />
          </div>
          <p className="mt-4 text-sm text-muted">
            Company size: <span className="font-medium text-charcoal">{data.icp.companySize}</span>
          </p>
        </CardContent>
      </Card>

      {/* Personas */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {data.personas.map((persona, i) => (
          <Card key={persona.name} className="animate-fade-up" style={{ animationDelay: `${i * 60}ms` }}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="size-4 text-terracotta" /> {persona.name}
              </CardTitle>
              <p className="mt-0.5 text-sm text-muted">{persona.role}</p>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <PersonaBlock label="Goals" items={persona.goals} />
              <PersonaBlock label="Pains" items={persona.pains} />
              <div>
                <p className="mb-1.5 font-bold text-muted">Where to reach them</p>
                <div className="flex flex-wrap gap-1.5">
                  {persona.channels.map((channel) => (
                    <Badge key={channel} variant="outline">
                      {channel}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Outreach strategy */}
      <Card className="animate-fade-up">
        <CardHeader>
          <CardTitle>Outreach strategy</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="leading-relaxed text-charcoal/85">{data.outreachStrategy.summary}</p>
          <div className="mt-4 grid gap-2.5 md:grid-cols-2">
            {data.outreachStrategy.angles.map((angle) => (
              <p key={angle} className="rounded-[12px] bg-sand p-3.5 text-sm leading-relaxed">
                {angle}
              </p>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Sequences */}
      <Card className="animate-fade-up">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="size-4 text-terracotta" /> Email sequences
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue={data.emailSequences[0]?.name}>
            <TabsList>
              {data.emailSequences.map((sequence) => (
                <TabsTrigger key={sequence.name} value={sequence.name}>
                  {sequence.name}
                </TabsTrigger>
              ))}
            </TabsList>
            {data.emailSequences.map((sequence) => (
              <TabsContent key={sequence.name} value={sequence.name} className="space-y-4">
                {sequence.emails.map((email) => (
                  <div key={email.subject} className="rounded-[12px] border border-black/[0.06] p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="terracotta">Day {email.dayOffset}</Badge>
                      <p className="font-bold">{email.subject}</p>
                    </div>
                    <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-charcoal/85">
                      {email.body}
                    </p>
                  </div>
                ))}
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      {/* LinkedIn sequence + follow-ups */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="animate-fade-up">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="size-4 text-terracotta" /> LinkedIn sequence
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.linkedinSequence.map((step) => (
              <div key={step.step} className="rounded-[12px] bg-sand p-3.5">
                <p className="text-sm font-bold">{step.step}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">{step.message}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="animate-fade-up">
          <CardHeader>
            <CardTitle>Follow-up rules & recommendations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <p className="mb-1.5 font-bold text-muted">Follow-up system</p>
              <ul className="list-inside list-disc space-y-1 leading-relaxed text-charcoal/85">
                {data.followUps.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-1.5 font-bold text-muted">Recommendations</p>
              <ul className="list-inside list-disc space-y-1 leading-relaxed text-charcoal/85">
                {data.recommendations.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function IcpBlock({ label, items }: { label: string; items: string[] }) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-bold text-muted">{label}</p>
      <ul className="space-y-1 text-sm leading-relaxed text-charcoal/85">
        {items.map((item) => (
          <li key={item}>• {item}</li>
        ))}
      </ul>
    </div>
  );
}

function PersonaBlock({ label, items }: { label: string; items: string[] }) {
  return (
    <div>
      <p className="mb-1.5 font-bold text-muted">{label}</p>
      <ul className="space-y-1 leading-relaxed text-charcoal/85">
        {items.map((item) => (
          <li key={item}>• {item}</li>
        ))}
      </ul>
    </div>
  );
}
