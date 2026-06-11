"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Sparkle } from "lucide-react";
import { NeevMark } from "@/components/logo";
import { cn } from "@/lib/utils";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const SUGGESTIONS = [
  "What should I do first?",
  "How do I get more leads this month?",
  "Rewrite my homepage headline.",
  "Which roadmap task has the highest ROI?",
];

export function ConsultantChat({
  businessId,
  businessName,
  initialConversationId,
  initialMessages,
}: {
  businessId: string;
  businessName: string;
  initialConversationId: string | null;
  initialMessages: Message[];
}) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [conversationId, setConversationId] = useState(initialConversationId);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;
    setInput("");
    setStreaming(true);

    const userMessage: Message = { id: `u-${Date.now()}`, role: "user", content: trimmed };
    const assistantId = `a-${Date.now()}`;
    setMessages((m) => [...m, userMessage, { id: assistantId, role: "assistant", content: "" }]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId,
          conversationId: conversationId ?? undefined,
          message: trimmed,
        }),
      });
      if (!res.ok || !res.body) {
        throw new Error((await res.json().catch(() => null))?.error ?? "Request failed");
      }
      const newConversationId = res.headers.get("X-Conversation-Id");
      if (newConversationId) setConversationId(newConversationId);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setMessages((m) =>
          m.map((msg) =>
            msg.id === assistantId ? { ...msg, content: msg.content + chunk } : msg
          )
        );
      }
    } catch (error) {
      setMessages((m) =>
        m.map((msg) =>
          msg.id === assistantId
            ? {
                ...msg,
                content:
                  msg.content ||
                  (error instanceof Error ? error.message : "Something went wrong — try again."),
              }
            : msg
        )
      );
    } finally {
      setStreaming(false);
    }
  }

  return (
    <div className="flex h-[calc(100vh-12rem)] flex-col">
      <div className="mb-6">
        <h1 className="text-3xl font-black tracking-tight">AI Consultant</h1>
        <p className="mt-1.5 text-muted">
          Knows every report, score, and task for {businessName}. Ask anything.
        </p>
      </div>

      <div className="card flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Messages */}
        <div className="scrollbar-thin flex-1 space-y-5 overflow-y-auto p-6">
          {messages.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <NeevMark size={40} className="text-terracotta" />
              <p className="mt-4 text-lg font-bold">Your growth consultant is ready</p>
              <p className="mt-1 max-w-sm text-sm text-muted">
                It has read your full analysis — strategy, SEO, content, leads, and roadmap.
              </p>
              <div className="mt-6 grid gap-2 sm:grid-cols-2">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => send(suggestion)}
                    className="cursor-pointer rounded-[14px] border border-black/10 bg-sand px-4 py-2.5 text-sm font-medium transition-colors hover:border-terracotta hover:text-terracotta"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message) => (
            <div
              key={message.id}
              className={cn("flex gap-3", message.role === "user" && "justify-end")}
            >
              {message.role === "assistant" && (
                <span className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-charcoal">
                  <NeevMark size={16} className="text-terracotta" />
                </span>
              )}
              <div
                className={cn(
                  "max-w-[80%] rounded-[18px] px-4 py-3 text-sm leading-relaxed",
                  message.role === "user"
                    ? "bg-terracotta text-white"
                    : "bg-sand text-charcoal"
                )}
              >
                {message.content ? (
                  <FormattedText text={message.content} />
                ) : (
                  <span className="inline-flex items-center gap-2 text-muted">
                    <Sparkle className="size-3.5 animate-pulse" /> Thinking…
                  </span>
                )}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="flex items-end gap-3 border-t border-black/[0.06] p-4"
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            placeholder={`Ask about growing ${businessName}…`}
            rows={1}
            className="max-h-32 min-h-11 flex-1 resize-none rounded-[14px] border border-black/10 bg-white px-4 py-2.5 text-sm focus:border-terracotta focus:outline-none focus:ring-2 focus:ring-terracotta/20"
          />
          <button
            type="submit"
            disabled={!input.trim() || streaming}
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-[14px] bg-terracotta text-white transition-colors hover:bg-terracotta-hover disabled:opacity-40"
            aria-label="Send"
          >
            <ArrowUp className="size-5" />
          </button>
        </form>
      </div>
    </div>
  );
}

// Minimal markdown-ish rendering: paragraphs, **bold**, and simple lists.
function FormattedText({ text }: { text: string }) {
  const blocks = text.split(/\n\n+/);
  return (
    <div className="space-y-2.5">
      {blocks.map((block, i) => {
        const lines = block.split("\n");
        const isList = lines.every((l) => /^(\d+\.|[-•*])\s/.test(l.trim()) || l.trim() === "");
        if (isList) {
          return (
            <ul key={i} className="space-y-1 pl-1">
              {lines
                .filter((l) => l.trim())
                .map((line, j) => (
                  <li key={j} className="flex gap-2">
                    <span className="text-terracotta">•</span>
                    <span>
                      <Bold text={line.replace(/^(\d+\.|[-•*])\s/, "")} />
                    </span>
                  </li>
                ))}
            </ul>
          );
        }
        return (
          <p key={i} className="whitespace-pre-line">
            <Bold text={block} />
          </p>
        );
      })}
    </div>
  );
}

function Bold({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={i}>{part.slice(2, -2)}</strong>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}
