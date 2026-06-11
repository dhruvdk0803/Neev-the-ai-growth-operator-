"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";

const REVENUE_RANGES = [
  "Pre-revenue",
  "Under $100k / year",
  "$100k – $500k / year",
  "$500k – $2M / year",
  "$2M – $10M / year",
  "Over $10M / year",
];

interface FormState {
  name: string;
  websiteUrl: string;
  industry: string;
  country: string;
  targetCustomers: string;
  revenueRange: string;
  goals: string;
}

export function OnboardingWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<FormState>({
    name: "",
    websiteUrl: "",
    industry: "",
    country: "",
    targetCustomers: "",
    revenueRange: "",
    goals: "",
  });

  const set = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const stepOneValid = form.name.trim() && form.websiteUrl.trim() && form.industry.trim() && form.country.trim();
  const stepTwoValid = form.targetCustomers.trim() && form.goals.trim();

  async function submit() {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          revenueRange: form.revenueRange || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong — please try again.");
        setSubmitting(false);
        return;
      }
      router.push(`/dashboard/${data.business.id}`);
    } catch {
      setError("Network error — please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div>
      {/* Progress */}
      <div className="mb-10 flex items-center gap-2">
        {[0, 1].map((i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
              i <= step ? "bg-terracotta" : "bg-black/10"
            }`}
          />
        ))}
      </div>

      <AnimatePresence mode="wait">
        {step === 0 && (
          <motion.div
            key="step-1"
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.25 }}
          >
            <h1 className="text-3xl font-black tracking-tight">Tell us about your business</h1>
            <p className="mt-2 text-muted">Neev analyzes your website and market from these basics.</p>

            <div className="mt-8 space-y-4">
              <div>
                <Label htmlFor="name">Company name</Label>
                <Input id="name" value={form.name} onChange={set("name")} placeholder="Acme Studio" />
              </div>
              <div>
                <Label htmlFor="websiteUrl">Website URL</Label>
                <Input
                  id="websiteUrl"
                  value={form.websiteUrl}
                  onChange={set("websiteUrl")}
                  placeholder="acmestudio.com"
                  inputMode="url"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="industry">Industry</Label>
                  <Input id="industry" value={form.industry} onChange={set("industry")} placeholder="Web design agency" />
                </div>
                <div>
                  <Label htmlFor="country">Country</Label>
                  <Input id="country" value={form.country} onChange={set("country")} placeholder="United States" />
                </div>
              </div>
            </div>

            <Button className="mt-8 w-full" disabled={!stepOneValid} onClick={() => setStep(1)}>
              Continue <ArrowRight className="size-4" />
            </Button>
          </motion.div>
        )}

        {step === 1 && (
          <motion.div
            key="step-2"
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.25 }}
          >
            <h1 className="text-3xl font-black tracking-tight">Who do you serve — and where are you headed?</h1>
            <p className="mt-2 text-muted">The sharper this is, the sharper your strategy.</p>

            <div className="mt-8 space-y-4">
              <div>
                <Label htmlFor="targetCustomers">Target customers</Label>
                <Input
                  id="targetCustomers"
                  value={form.targetCustomers}
                  onChange={set("targetCustomers")}
                  placeholder="Small e-commerce brands, local service businesses…"
                />
              </div>
              <div>
                <Label htmlFor="revenueRange">Revenue range (optional)</Label>
                <select
                  id="revenueRange"
                  value={form.revenueRange}
                  onChange={(e) => setForm((f) => ({ ...f, revenueRange: e.target.value }))}
                  className="h-11 w-full rounded-[14px] border border-black/10 bg-white px-4 text-sm text-charcoal focus:border-terracotta focus:outline-none focus:ring-2 focus:ring-terracotta/20"
                >
                  <option value="">Prefer not to say</option>
                  {REVENUE_RANGES.map((range) => (
                    <option key={range} value={range}>
                      {range}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="goals">Business goals</Label>
                <Textarea
                  id="goals"
                  value={form.goals}
                  onChange={set("goals")}
                  placeholder="Double inbound leads in 6 months, expand to a second market, raise prices with confidence…"
                />
              </div>
            </div>

            {error && <p className="mt-4 text-sm text-error">{error}</p>}

            <div className="mt-8 flex gap-3">
              <Button variant="ghost" onClick={() => setStep(0)} disabled={submitting}>
                <ArrowLeft className="size-4" /> Back
              </Button>
              <Button className="flex-1" disabled={!stepTwoValid} loading={submitting} onClick={submit}>
                <Rocket className="size-4" /> Analyze my business
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
