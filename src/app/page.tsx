import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CalendarCheck,
  FileText,
  Globe,
  MessageSquare,
  Search,
  Target,
  Users,
} from "lucide-react";
import { NeevLogo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/auth";

const FEATURES = [
  {
    icon: Globe,
    title: "Business Analyzer",
    description: "We read your entire website and extract your model, positioning, USP, and the gaps holding growth back.",
  },
  {
    icon: Users,
    title: "Competitor Research",
    description: "Who you're really up against, where they're weak, and the market gaps you can own.",
  },
  {
    icon: Search,
    title: "SEO Audit",
    description: "A scored audit of titles, metadata, structure, and the commercial keywords you should be ranking for.",
  },
  {
    icon: FileText,
    title: "Content Engine",
    description: "90 ready-to-post pieces: LinkedIn, X, Instagram — plus blog topics, video and reel concepts.",
  },
  {
    icon: Target,
    title: "Lead Generation Plan",
    description: "Your ICP, buyer personas, outreach angles, and complete ready-to-send email & LinkedIn sequences.",
  },
  {
    icon: BarChart3,
    title: "Conversion Audit",
    description: "Headline rewrites, CTA fixes, and trust-signal placement — actual copy, not vague advice.",
  },
  {
    icon: CalendarCheck,
    title: "30/60/90 Roadmap",
    description: "A sequenced action plan across SEO, content, sales, and website — trackable task by task.",
  },
  {
    icon: MessageSquare,
    title: "AI Growth Consultant",
    description: "Ask anything. It knows every report, every score, every task — and answers like a senior operator.",
  },
];

export default async function LandingPage() {
  const session = await getSession();
  const appHref = session ? "/dashboard" : "/sign-up";

  return (
    <div className="min-h-screen bg-sand">
      {/* Nav */}
      <header className="mx-auto flex max-w-[1280px] items-center justify-between px-6 py-6">
        <NeevLogo />
        <nav className="flex items-center gap-3">
          {session ? (
            <Link href="/dashboard">
              <Button size="sm">Open dashboard</Button>
            </Link>
          ) : (
            <>
              <Link href="/sign-in">
                <Button variant="ghost" size="sm">
                  Sign in
                </Button>
              </Link>
              <Link href="/sign-up">
                <Button size="sm">Start free</Button>
              </Link>
            </>
          )}
        </nav>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-[1280px] px-6 pb-24 pt-16 text-center md:pt-24">
        <p className="animate-fade-up mb-6 inline-block rounded-full border border-black/10 bg-white px-4 py-1.5 text-sm font-medium text-muted">
          Not another chatbot — a business operating tool
        </p>
        <h1
          className="animate-fade-up mx-auto max-w-4xl text-5xl font-black leading-[1.05] tracking-tight md:text-7xl"
          style={{ animationDelay: "60ms" }}
        >
          Your AI Growth
          <br />
          <span className="text-terracotta">Operator.</span>
        </h1>
        <p
          className="animate-fade-up mx-auto mt-8 max-w-xl text-lg leading-relaxed text-muted md:text-xl"
          style={{ animationDelay: "120ms" }}
        >
          Marketing. Sales. SEO. Content.
          <br />
          Enter your website — get the complete growth strategy a consultant
          would charge thousands for.
        </p>
        <div
          className="animate-fade-up mt-10 flex items-center justify-center gap-4"
          style={{ animationDelay: "180ms" }}
        >
          <Link href={appHref}>
            <Button size="lg">
              Start free <ArrowRight className="size-4" />
            </Button>
          </Link>
          <Link href="/sign-in">
            <Button variant="secondary" size="lg">
              Book demo
            </Button>
          </Link>
        </div>
        <p
          className="animate-fade-up mt-6 text-sm text-muted"
          style={{ animationDelay: "240ms" }}
        >
          Website in. Growth plan out. Under 5 minutes.
        </p>
      </section>

      {/* How it works */}
      <section className="border-y border-black/[0.06] bg-white py-20">
        <div className="mx-auto max-w-[1280px] px-6">
          <h2 className="text-center text-3xl font-black tracking-tight md:text-4xl">
            Hire five experts. Pay for none.
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-center text-muted">
            Neev works like a growth consultant, marketing strategist, SEO
            expert, content strategist, and sales consultant — simultaneously.
          </p>
          <div className="mt-14 grid gap-8 md:grid-cols-3">
            {[
              { step: "01", title: "Tell us about your business", text: "Company, website, industry, target customers, goals. Two minutes." },
              { step: "02", title: "Neev analyzes everything", text: "Website scan, competitor research, SEO and conversion audits, strategy generation — automatically." },
              { step: "03", title: "Execute the plan", text: "A full dashboard: reports, 90 content pieces, outreach sequences, and a 30/60/90-day roadmap." },
            ].map((item) => (
              <div key={item.step} className="rounded-[18px] bg-sand p-8">
                <span className="text-sm font-bold text-terracotta">{item.step}</span>
                <h3 className="mt-3 text-xl font-bold">{item.title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-[1280px] px-6 py-24">
        <h2 className="text-center text-3xl font-black tracking-tight md:text-4xl">
          Everything a growth team would build.
        </h2>
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => (
            <div key={feature.title} className="card p-6">
              <feature.icon className="size-6 text-terracotta" strokeWidth={1.75} />
              <h3 className="mt-4 font-bold">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-6 pb-24">
        <div className="mx-auto max-w-[1280px] rounded-[24px] bg-charcoal px-8 py-20 text-center">
          <h2 className="mx-auto max-w-2xl text-3xl font-black tracking-tight text-white md:text-5xl">
            Built to grow businesses.
          </h2>
          <p className="mx-auto mt-5 max-w-md text-white/60">
            Stop guessing what to do next. Get your complete growth operating
            system today.
          </p>
          <Link href={appHref} className="mt-9 inline-block">
            <Button size="lg">
              Get your growth plan <ArrowRight className="size-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-black/[0.06] py-10">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between px-6">
          <NeevLogo />
          <p className="text-sm text-muted">
            © {new Date().getFullYear()} Neev. Foundation for growth.
          </p>
        </div>
      </footer>
    </div>
  );
}
