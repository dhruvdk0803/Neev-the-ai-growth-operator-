"use client";

import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export interface RoadmapTaskView {
  id: string;
  phase: number;
  category: string;
  title: string;
  description: string;
  impact: string | null;
  effort: string | null;
  status: "TODO" | "IN_PROGRESS" | "DONE";
}

export function RoadmapBoard({ tasks }: { tasks: RoadmapTaskView[] }) {
  const [statuses, setStatuses] = useState<Record<string, RoadmapTaskView["status"]>>(
    () => Object.fromEntries(tasks.map((t) => [t.id, t.status]))
  );

  const phases = useMemo(() => {
    const map = new Map<number, RoadmapTaskView[]>();
    for (const task of tasks) {
      map.set(task.phase, [...(map.get(task.phase) ?? []), task]);
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [tasks]);

  async function toggle(task: RoadmapTaskView) {
    const current = statuses[task.id] ?? "TODO";
    const next = current === "DONE" ? "TODO" : "DONE";
    setStatuses((s) => ({ ...s, [task.id]: next }));
    await fetch(`/api/roadmap/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    }).catch(() => setStatuses((s) => ({ ...s, [task.id]: current })));
  }

  return (
    <Tabs defaultValue={String(phases[0]?.[0] ?? 30)}>
      <TabsList>
        {phases.map(([phase, phaseTasks]) => {
          const done = phaseTasks.filter((t) => (statuses[t.id] ?? t.status) === "DONE").length;
          return (
            <TabsTrigger key={phase} value={String(phase)}>
              First {phase} days
              <span className="ml-1.5 text-xs text-muted">
                {done}/{phaseTasks.length}
              </span>
            </TabsTrigger>
          );
        })}
      </TabsList>

      {phases.map(([phase, phaseTasks]) => (
        <TabsContent key={phase} value={String(phase)}>
          <div className="grid gap-4 md:grid-cols-2">
            {phaseTasks.map((task, i) => {
              const done = (statuses[task.id] ?? task.status) === "DONE";
              return (
                <Card
                  key={task.id}
                  className={cn(
                    "animate-fade-up transition-opacity",
                    done && "opacity-60"
                  )}
                  style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
                >
                  <CardContent className="flex items-start gap-4 pt-5">
                    <button
                      onClick={() => toggle(task)}
                      className={cn(
                        "mt-0.5 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-[8px] border-2 transition-colors",
                        done
                          ? "border-success bg-success text-white"
                          : "border-black/20 hover:border-terracotta"
                      )}
                      aria-label={done ? "Mark as not done" : "Mark as done"}
                    >
                      {done && <Check className="size-4" />}
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="terracotta">{task.category}</Badge>
                        {task.impact === "high" && <Badge variant="success">high impact</Badge>}
                        {task.effort === "low" && <Badge variant="gold">low effort</Badge>}
                      </div>
                      <p className={cn("mt-2 font-bold", done && "line-through")}>{task.title}</p>
                      <p className="mt-1 text-sm leading-relaxed text-muted">{task.description}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      ))}
    </Tabs>
  );
}
