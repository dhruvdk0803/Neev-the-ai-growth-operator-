"use client";

import { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface ContentItemView {
  id: string;
  channel: "LINKEDIN" | "X" | "INSTAGRAM" | "BLOG" | "VIDEO" | "REEL";
  title: string | null;
  hook: string;
  body: string;
  cta: string | null;
  hashtags: string[];
  status: "DRAFT" | "SCHEDULED" | "PUBLISHED";
}

const CHANNELS: { id: ContentItemView["channel"]; label: string }[] = [
  { id: "LINKEDIN", label: "LinkedIn" },
  { id: "X", label: "X / Twitter" },
  { id: "INSTAGRAM", label: "Instagram" },
  { id: "BLOG", label: "Blog" },
  { id: "VIDEO", label: "Video" },
  { id: "REEL", label: "Reels" },
];

const STATUS_VARIANT = {
  DRAFT: "default",
  SCHEDULED: "gold",
  PUBLISHED: "success",
} as const;

export function ContentLibrary({ items }: { items: ContentItemView[] }) {
  const [statuses, setStatuses] = useState<Record<string, ContentItemView["status"]>>(
    () => Object.fromEntries(items.map((i) => [i.id, i.status]))
  );

  const byChannel = useMemo(() => {
    const map = new Map<string, ContentItemView[]>();
    for (const item of items) {
      map.set(item.channel, [...(map.get(item.channel) ?? []), item]);
    }
    return map;
  }, [items]);

  async function cycleStatus(item: ContentItemView) {
    const order: ContentItemView["status"][] = ["DRAFT", "SCHEDULED", "PUBLISHED"];
    const current = statuses[item.id] ?? "DRAFT";
    const next = order[(order.indexOf(current) + 1) % order.length];
    setStatuses((s) => ({ ...s, [item.id]: next }));
    await fetch(`/api/content/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    }).catch(() => setStatuses((s) => ({ ...s, [item.id]: current })));
  }

  const availableChannels = CHANNELS.filter((c) => byChannel.has(c.id));

  return (
    <Tabs defaultValue={availableChannels[0]?.id}>
      <TabsList className="flex-wrap">
        {availableChannels.map((channel) => (
          <TabsTrigger key={channel.id} value={channel.id}>
            {channel.label}
            <span className="ml-1.5 text-xs text-muted">
              {byChannel.get(channel.id)?.length}
            </span>
          </TabsTrigger>
        ))}
      </TabsList>

      {availableChannels.map((channel) => (
        <TabsContent key={channel.id} value={channel.id}>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {byChannel.get(channel.id)?.map((item, i) => (
              <ContentCard
                key={item.id}
                item={item}
                status={statuses[item.id] ?? item.status}
                onCycleStatus={() => cycleStatus(item)}
                delay={Math.min(i, 8) * 40}
              />
            ))}
          </div>
        </TabsContent>
      ))}
    </Tabs>
  );
}

function ContentCard({
  item,
  status,
  onCycleStatus,
  delay,
}: {
  item: ContentItemView;
  status: ContentItemView["status"];
  onCycleStatus: () => void;
  delay: number;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const text = [item.hook, "", item.body, "", item.cta, item.hashtags.map((h) => (h.startsWith("#") ? h : `#${h}`)).join(" ")]
      .filter(Boolean)
      .join("\n");
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <Card className="animate-fade-up flex flex-col" style={{ animationDelay: `${delay}ms` }}>
      <CardContent className="flex flex-1 flex-col pt-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <button onClick={onCycleStatus} title="Click to change status" className="cursor-pointer">
            <Badge variant={STATUS_VARIANT[status]}>{status.toLowerCase()}</Badge>
          </button>
          <button
            onClick={copy}
            title="Copy to clipboard"
            className="flex size-8 cursor-pointer items-center justify-center rounded-[10px] text-muted transition-colors hover:bg-black/[0.05] hover:text-charcoal"
          >
            {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
          </button>
        </div>
        <p className="font-bold leading-snug">{item.title ?? item.hook}</p>
        {item.title === null || item.title === item.hook ? null : (
          <p className="mt-1 text-sm font-medium text-charcoal/80">{item.hook}</p>
        )}
        <p className="mt-2 flex-1 whitespace-pre-line text-sm leading-relaxed text-muted">
          {item.body}
        </p>
        {item.cta && <p className="mt-3 text-sm font-medium text-terracotta">{item.cta}</p>}
        {item.hashtags.length > 0 && (
          <p className="mt-2 text-xs text-muted">
            {item.hashtags.map((h) => (h.startsWith("#") ? h : `#${h}`)).join(" ")}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
