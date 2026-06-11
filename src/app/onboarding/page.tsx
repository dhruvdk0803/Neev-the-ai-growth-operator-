import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { NeevLogo } from "@/components/logo";
import { OnboardingWizard } from "@/components/onboarding-wizard";

export const metadata = { title: "Set up your business" };

export default async function OnboardingPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  return (
    <div className="min-h-screen bg-sand">
      <header className="mx-auto flex max-w-[1280px] items-center justify-between px-6 py-6">
        <Link href="/">
          <NeevLogo />
        </Link>
      </header>
      <main className="mx-auto max-w-2xl px-6 pb-24 pt-8">
        <OnboardingWizard />
      </main>
    </div>
  );
}
