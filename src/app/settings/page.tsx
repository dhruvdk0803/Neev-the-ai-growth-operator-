import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/lib/auth";
import { aiMockEnabled } from "@/lib/env";
import { NeevLogo } from "@/components/logo";
import { PageHeader } from "@/components/dashboard/page-header";
import { ProvidersManager } from "@/components/settings/providers-manager";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  return (
    <div className="min-h-screen bg-sand">
      <header className="mx-auto flex max-w-[1280px] items-center justify-between px-6 py-6">
        <NeevLogo />
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-charcoal"
        >
          <ArrowLeft className="size-4" /> Back to dashboard
        </Link>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-6 pb-24 pt-4">
        <PageHeader title="Settings" description="Account and platform configuration." />

        <Card className="animate-fade-up">
          <CardHeader>
            <CardTitle>Account</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              <span className="font-bold text-muted">Name: </span>
              {session.user.name}
            </p>
            <p>
              <span className="font-bold text-muted">Email: </span>
              {session.user.email}
            </p>
          </CardContent>
        </Card>

        <Card className="animate-fade-up">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>AI engine</CardTitle>
              {aiMockEnabled() && <Badge variant="gold">demo mode active</Badge>}
            </div>
            <p className="mt-1 text-sm text-muted">
              Connect one or more AI providers. Neev routes each kind of work to the best
              available engine and falls back automatically — your team never needs to know
              or care which model ran. Keys are encrypted at rest (AES-256-GCM).
            </p>
          </CardHeader>
          <CardContent>
            <ProvidersManager />
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
