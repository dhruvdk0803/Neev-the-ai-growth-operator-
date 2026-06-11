import "server-only";
import type { ChatTurn, GenerateOptions, ProviderHandle, ProviderId } from "./types";

const DEFAULT_MAX_TOKENS = 4096;

// ─── OpenAI-compatible (OpenAI, OpenRouter, Groq, Mistral, Ollama, custom) ───

export function openAICompatible(args: {
  id: ProviderId;
  baseUrl: string;
  apiKey?: string;
  model: string;
}): ProviderHandle {
  const { id, baseUrl, apiKey, model } = args;
  const url = `${baseUrl.replace(/\/$/, "")}/chat/completions`;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  return {
    id,
    model,
    async complete(messages, opts) {
      const res = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model,
          messages,
          max_tokens: opts?.maxTokens ?? DEFAULT_MAX_TOKENS,
          temperature: opts?.temperature ?? 0.7,
          ...(opts?.json ? { response_format: { type: "json_object" } } : {}),
        }),
      });
      if (!res.ok) throw await httpError(id, res);
      const data = await res.json();
      const text = data.choices?.[0]?.message?.content;
      if (typeof text !== "string") throw new Error(`${id}: empty completion`);
      return text;
    },
    async *stream(messages, opts) {
      const res = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model,
          messages,
          max_tokens: opts?.maxTokens ?? DEFAULT_MAX_TOKENS,
          temperature: opts?.temperature ?? 0.7,
          stream: true,
        }),
      });
      if (!res.ok) throw await httpError(id, res);
      for await (const event of sseEvents(res)) {
        if (event === "[DONE]") return;
        try {
          const chunk = JSON.parse(event);
          const delta = chunk.choices?.[0]?.delta?.content;
          if (typeof delta === "string" && delta) yield delta;
        } catch {
          // ignore malformed keep-alive frames
        }
      }
    },
  };
}

// ─── Anthropic (native Messages API) ───

export function anthropic(args: { apiKey: string; model: string }): ProviderHandle {
  const { apiKey, model } = args;
  const url = "https://api.anthropic.com/v1/messages";
  const headers = {
    "Content-Type": "application/json",
    "x-api-key": apiKey,
    "anthropic-version": "2023-06-01",
  };

  const toBody = (messages: ChatTurn[], opts?: GenerateOptions, stream = false) => {
    const system = messages
      .filter((m) => m.role === "system")
      .map((m) => m.content)
      .join("\n\n");
    return JSON.stringify({
      model,
      max_tokens: opts?.maxTokens ?? DEFAULT_MAX_TOKENS,
      temperature: opts?.temperature ?? 0.7,
      ...(system ? { system } : {}),
      messages: messages
        .filter((m) => m.role !== "system")
        .map((m) => ({ role: m.role, content: m.content })),
      ...(stream ? { stream: true } : {}),
    });
  };

  return {
    id: "anthropic",
    model,
    async complete(messages, opts) {
      const res = await fetch(url, { method: "POST", headers, body: toBody(messages, opts) });
      if (!res.ok) throw await httpError("anthropic", res);
      const data = await res.json();
      const text = data.content
        ?.filter((b: { type: string }) => b.type === "text")
        .map((b: { text: string }) => b.text)
        .join("");
      if (!text) throw new Error("anthropic: empty completion");
      return text;
    },
    async *stream(messages, opts) {
      const res = await fetch(url, {
        method: "POST",
        headers,
        body: toBody(messages, opts, true),
      });
      if (!res.ok) throw await httpError("anthropic", res);
      for await (const event of sseEvents(res)) {
        try {
          const chunk = JSON.parse(event);
          if (chunk.type === "content_block_delta" && chunk.delta?.type === "text_delta") {
            yield chunk.delta.text as string;
          }
        } catch {
          // ignore
        }
      }
    },
  };
}

// ─── Google Gemini (native API) ───

export function gemini(args: { apiKey: string; model: string }): ProviderHandle {
  const { apiKey, model } = args;
  const base = `https://generativelanguage.googleapis.com/v1beta/models/${model}`;

  const toBody = (messages: ChatTurn[], opts?: GenerateOptions) => {
    const system = messages
      .filter((m) => m.role === "system")
      .map((m) => m.content)
      .join("\n\n");
    return JSON.stringify({
      ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
      contents: messages
        .filter((m) => m.role !== "system")
        .map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        })),
      generationConfig: {
        maxOutputTokens: opts?.maxTokens ?? DEFAULT_MAX_TOKENS,
        temperature: opts?.temperature ?? 0.7,
        ...(opts?.json ? { responseMimeType: "application/json" } : {}),
      },
    });
  };

  const extractText = (data: {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  }) =>
    data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join("") ?? "";

  return {
    id: "gemini",
    model,
    async complete(messages, opts) {
      const res = await fetch(`${base}:generateContent?key=${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: toBody(messages, opts),
      });
      if (!res.ok) throw await httpError("gemini", res);
      const text = extractText(await res.json());
      if (!text) throw new Error("gemini: empty completion");
      return text;
    },
    async *stream(messages, opts) {
      const res = await fetch(`${base}:streamGenerateContent?alt=sse&key=${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: toBody(messages, opts),
      });
      if (!res.ok) throw await httpError("gemini", res);
      for await (const event of sseEvents(res)) {
        try {
          const text = extractText(JSON.parse(event));
          if (text) yield text;
        } catch {
          // ignore
        }
      }
    },
  };
}

// ─── Shared helpers ───

async function httpError(provider: string, res: Response): Promise<Error> {
  const body = await res.text().catch(() => "");
  return new Error(`${provider}: HTTP ${res.status} ${body.slice(0, 300)}`);
}

/** Parse a text/event-stream body into `data:` payload strings. */
async function* sseEvents(res: Response): AsyncGenerator<string> {
  if (!res.body) throw new Error("No response body");
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith("data:")) yield trimmed.slice(5).trim();
      }
    }
  } finally {
    reader.releaseLock();
  }
}
