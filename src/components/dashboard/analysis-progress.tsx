"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { AlertCircle, Check, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface StatusResponse {
  steps: { id: string; label: string }[];
  run: {
    id: string;
    status: "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED";
    currentStep: string | null;
    stepStates: Record<string, { status: string; error?: string }>;
    error: string | null;
  } | null;
}

// Live pipeline progress. Polls while the run is active, then refreshes the
// page so the freshly generated reports render.
export function AnalysisProgress({ businessId }: { businessId: string }) {
  const router = useRouter();
  const wasActive = useRef(false);

  const { data } = useQuery<StatusResponse>({
    queryKey: ["run-status", businessId],
    queryFn: async () => {
      const res = await fetch(`/api/businesses/${businessId}/status`);
      if (!res.ok) throw new Error("status fetch failed");
      return res.json();
    },
    refetchInterval: (query) => {
      const status = query.state.data?.run?.status;
      return status === "QUEUED" || status === "RUNNING" ? 2000 : false;
    },
  });

  const run = data?.run;
  const active = run?.status === "QUEUED" || run?.status === "RUNNING";

  useEffect(() => {
    if (active) wasActive.current = true;
    else if (wasActive.current) {
      wasActive.current = false;
      router.refresh();
    }
  }, [active, router]);

  if (!run || (!active && run.status !== "FAILED")) return null;

  if (run.status === "FAILED" && !active) {
    return (
      <Card className="animate-fade-up border-error/30">
        <CardContent className="flex items-start gap-3 pt-6">
          <AlertCircle className="mt-0.5 size-5 shrink-0 text-error" />
          <div>
            <p className="font-bold">The last analysis didn&apos;t finish</p>
            <p className="mt-1 text-sm text-muted">
              {run.error ?? "Something went wrong."} Use “Re-run analysis” above to try again.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const states = run.stepStates ?? {};
  const doneCount = Object.values(states).filter((s) => s.status === "done").length;
  const total = data?.steps.length ?? 8;

  return (
    <Card className="animate-fade-up overflow-hidden">
      <div className="h-1 bg-black/[0.06]">
        <motion.div
          className="h-full bg-terracotta"
          animate={{ width: `${Math.max(4, (doneCount / total) * 100)}%` }}
          transition={{ duration: 0.4 }}
        />
      </div>
      <CardContent className="pt-6">
        <p className="text-lg font-bold">Building your growth plan…</p>
        <p className="mt-1 text-sm text-muted">
          This usually takes a few minutes. You can leave this page — we&apos;ll keep working.
        </p>
        <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
          {data?.steps.map((step) => {
            const state = states[step.id]?.status ?? "pending";
            return (
              <li key={step.id} className="flex items-center gap-2.5 text-sm">
                {state === "done" ? (
                  <span className="flex size-5 items-center justify-center rounded-full bg-success/15">
                    <Check className="size-3 text-success" />
                  </span>
                ) : state === "running" ? (
                  <Loader2 className="size-5 animate-spin text-terracotta" />
                ) : state === "failed" ? (
                  <AlertCircle className="size-5 text-error" />
                ) : (
                  <span className="size-5 rounded-full border border-black/15" />
                )}
                <span
                  className={
                    state === "running"
                      ? "font-medium text-charcoal"
                      : state === "pending"
                        ? "text-muted"
                        : "text-charcoal"
                  }
                >
                  {step.label}
                </span>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
