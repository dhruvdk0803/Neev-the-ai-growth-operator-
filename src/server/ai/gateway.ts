import "server-only";
import type { ZodType } from "zod";
import { db } from "@/lib/db";
import { decryptSecret } from "@/lib/crypto";
import { env, aiMockEnabled } from "@/lib/env";
import { extractJson } from "./json";
import { anthropic, gemini, openAICompatible } from "./providers";
import {
  AiGatewayError,
  type ChatTurn,
  type GenerateOptions,
  type ProviderHandle,
  type ProviderId,
  type TaskKind,
} from "./types";

// ─────────────────────────────────────────────────────────────────────────
// The gateway hides every vendor behind task-kind routing with automatic
// fallback. Callers say *what* they need ("content", "research"); the
// gateway decides *who* serves it. Users never see provider names.
// ─────────────────────────────────────────────────────────────────────────

interface Candidate {
  id: ProviderId;
  model: string;
  baseUrl?: string;
  apiKey?: string;
}

const DEFAULTS: Record<Exclude<ProviderId, "mock">, { baseUrl?: string; model: string }> = {
  openai: { baseUrl: "https://api.openai.com/v1", model: "gpt-4o-mini" },
  anthropic: { model: "claude-sonnet-4-6" },
  gemini: { model: "gemini-2.5-flash" },
  openrouter: { baseUrl: "https://openrouter.ai/api/v1", model: "openai/gpt-4o-mini" },
  groq: { baseUrl: "https://api.groq.com/openai/v1", model: "llama-3.3-70b-versatile" },
  mistral: { baseUrl: "https://api.mistral.ai/v1", model: "mistral-large-latest" },
  ollama: { model: "llama3.1" },
  custom: { model: "default" },
};

// Preferred provider order per task kind (used when several are configured).
const TASK_PREFERENCE: Record<TaskKind, ProviderId[]> = {
  research: ["gemini", "openai", "openrouter", "anthropic", "groq", "mistral"],
  analysis: ["anthropic", "openai", "gemini", "openrouter", "mistral", "groq"],
  content: ["anthropic", "openai", "gemini", "openrouter", "mistral", "groq"],
  reasoning: ["openai", "anthropic", "gemini", "openrouter", "mistral", "groq"],
  chat: ["anthropic", "openai", "gemini", "openrouter", "groq", "mistral"],
};

const ROUTE_ENV: Record<TaskKind, string | undefined> = {
  research: env.AI_ROUTE_RESEARCH,
  analysis: env.AI_ROUTE_ANALYSIS,
  content: env.AI_ROUTE_CONTENT,
  reasoning: env.AI_ROUTE_REASONING,
  chat: env.AI_ROUTE_CHAT,
};

function envCandidates(): Candidate[] {
  const out: Candidate[] = [];
  if (env.ANTHROPIC_API_KEY)
    out.push({ id: "anthropic", apiKey: env.ANTHROPIC_API_KEY, model: DEFAULTS.anthropic.model });
  if (env.OPENAI_API_KEY)
    out.push({
      id: "openai",
      apiKey: env.OPENAI_API_KEY,
      baseUrl: DEFAULTS.openai.baseUrl,
      model: DEFAULTS.openai.model,
    });
  if (env.GEMINI_API_KEY)
    out.push({ id: "gemini", apiKey: env.GEMINI_API_KEY, model: DEFAULTS.gemini.model });
  if (env.OPENROUTER_API_KEY)
    out.push({
      id: "openrouter",
      apiKey: env.OPENROUTER_API_KEY,
      baseUrl: DEFAULTS.openrouter.baseUrl,
      model: DEFAULTS.openrouter.model,
    });
  if (env.GROQ_API_KEY)
    out.push({
      id: "groq",
      apiKey: env.GROQ_API_KEY,
      baseUrl: DEFAULTS.groq.baseUrl,
      model: DEFAULTS.groq.model,
    });
  if (env.MISTRAL_API_KEY)
    out.push({
      id: "mistral",
      apiKey: env.MISTRAL_API_KEY,
      baseUrl: DEFAULTS.mistral.baseUrl,
      model: DEFAULTS.mistral.model,
    });
  if (env.CUSTOM_AI_BASE_URL)
    out.push({
      id: "custom",
      apiKey: env.CUSTOM_AI_API_KEY,
      baseUrl: env.CUSTOM_AI_BASE_URL,
      model: env.CUSTOM_AI_MODEL || DEFAULTS.custom.model,
    });
  if (env.OLLAMA_BASE_URL)
    out.push({
      id: "ollama",
      baseUrl: env.OLLAMA_BASE_URL,
      model: env.OLLAMA_MODEL || DEFAULTS.ollama.model,
    });
  return out;
}

async function storedCandidates(userId?: string): Promise<Candidate[]> {
  if (!userId) return [];
  const rows = await db.providerCredential.findMany({
    where: { userId, isEnabled: true },
    orderBy: { createdAt: "asc" },
  });
  return rows.flatMap((row) => {
    const id = row.provider as ProviderId;
    if (!(id in DEFAULTS)) return [];
    try {
      return [
        {
          id,
          apiKey: decryptSecret(row.encryptedApiKey),
          baseUrl: row.baseUrl ?? DEFAULTS[id as Exclude<ProviderId, "mock">].baseUrl,
          model: row.defaultModel || DEFAULTS[id as Exclude<ProviderId, "mock">].model,
        },
      ];
    } catch {
      return []; // skip credentials that fail to decrypt
    }
  });
}

function parseRouteOverride(value: string | undefined, pool: Candidate[]): Candidate[] {
  if (!value) return [];
  const [providerId, ...modelParts] = value.split(":");
  const model = modelParts.join(":");
  const base = pool.find((c) => c.id === providerId);
  if (!base) return [];
  return [{ ...base, model: model || base.model }];
}

async function resolveCandidates(task: TaskKind, userId?: string): Promise<Candidate[]> {
  const pool = [...(await storedCandidates(userId)), ...envCandidates()];
  // dedupe by provider id — stored credentials win over env
  const seen = new Set<string>();
  const deduped = pool.filter((c) => (seen.has(c.id) ? false : (seen.add(c.id), true)));

  const preference = TASK_PREFERENCE[task];
  deduped.sort((a, b) => {
    const ai = preference.indexOf(a.id);
    const bi = preference.indexOf(b.id);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });

  const ordered = [...parseRouteOverride(ROUTE_ENV[task], deduped), ...deduped];
  if (aiMockEnabled()) ordered.push({ id: "mock", model: "neev-sim-1" });

  if (ordered.length === 0) {
    throw new AiGatewayError(
      "No AI provider configured. Add a provider key in Settings (or set NEEV_AI_MOCK=1 for demo mode)."
    );
  }
  return ordered;
}

function buildHandle(c: Candidate): ProviderHandle | null {
  switch (c.id) {
    case "anthropic":
      return c.apiKey ? anthropic({ apiKey: c.apiKey, model: c.model }) : null;
    case "gemini":
      return c.apiKey ? gemini({ apiKey: c.apiKey, model: c.model }) : null;
    case "mock":
      return null; // handled inline by the gateway
    default:
      if (!c.baseUrl) return null;
      return openAICompatible({ id: c.id, baseUrl: c.baseUrl, apiKey: c.apiKey, model: c.model });
  }
}

export interface GatewayContext {
  /** Used to load workspace-stored provider credentials. */
  userId?: string;
  /** Deterministic data served when the mock provider handles the call. */
  mock?: () => unknown;
}

export async function generateText(
  task: TaskKind,
  messages: ChatTurn[],
  opts: GenerateOptions = {},
  ctx: GatewayContext = {}
): Promise<string> {
  const attempts: { provider: string; model: string; error: string }[] = [];
  for (const candidate of await resolveCandidates(task, ctx.userId)) {
    if (candidate.id === "mock") {
      const data = ctx.mock?.();
      return typeof data === "string" ? data : JSON.stringify(data ?? mockFallbackText(task));
    }
    const handle = buildHandle(candidate);
    if (!handle) continue;
    try {
      return await handle.complete(messages, opts);
    } catch (error) {
      attempts.push({
        provider: candidate.id,
        model: candidate.model,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
  throw new AiGatewayError("All AI providers failed", attempts);
}

export async function generateObject<T>(
  task: TaskKind,
  schema: ZodType<T>,
  messages: ChatTurn[],
  opts: GenerateOptions = {},
  ctx: GatewayContext = {}
): Promise<T> {
  const attempts: { provider: string; model: string; error: string }[] = [];
  const jsonMessages: ChatTurn[] = [
    ...messages,
    {
      role: "system",
      content:
        "Respond with a single valid JSON value only. No prose, no markdown fences, no commentary.",
    },
  ];

  for (const candidate of await resolveCandidates(task, ctx.userId)) {
    if (candidate.id === "mock") {
      const data = ctx.mock?.();
      if (data === undefined) {
        attempts.push({ provider: "mock", model: candidate.model, error: "no mock data supplied" });
        continue;
      }
      return schema.parse(data);
    }
    const handle = buildHandle(candidate);
    if (!handle) continue;

    // up to 2 tries per provider: initial + repair pass with the error attached
    let feedback: string | null = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const ask: ChatTurn[] = feedback
          ? [
              ...jsonMessages,
              {
                role: "user",
                content: `Your previous response was invalid: ${feedback}. Return corrected JSON only.`,
              },
            ]
          : jsonMessages;
        const text = await handle.complete(ask, { ...opts, json: true });
        const parsed = extractJson(text);
        const validated = schema.safeParse(parsed);
        if (validated.success) return validated.data;
        feedback = validated.error.issues
          .slice(0, 5)
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join("; ");
      } catch (error) {
        feedback = null;
        attempts.push({
          provider: candidate.id,
          model: candidate.model,
          error: error instanceof Error ? error.message : String(error),
        });
        break; // transport error — move to next provider
      }
    }
    if (feedback) {
      attempts.push({ provider: candidate.id, model: candidate.model, error: feedback });
    }
  }
  throw new AiGatewayError("All AI providers failed to produce valid JSON", attempts);
}

export async function* streamText(
  task: TaskKind,
  messages: ChatTurn[],
  opts: GenerateOptions = {},
  ctx: GatewayContext = {}
): AsyncGenerator<string, void, unknown> {
  const attempts: { provider: string; model: string; error: string }[] = [];
  for (const candidate of await resolveCandidates(task, ctx.userId)) {
    if (candidate.id === "mock") {
      const data = ctx.mock?.();
      const text = typeof data === "string" ? data : mockFallbackText(task);
      // stream word-by-word so the UI behaves like a real provider
      for (const word of text.split(/(?<=\s)/)) {
        yield word;
        await new Promise((r) => setTimeout(r, 12));
      }
      return;
    }
    const handle = buildHandle(candidate);
    if (!handle) continue;
    try {
      let yielded = false;
      for await (const chunk of handle.stream(messages, opts)) {
        yielded = true;
        yield chunk;
      }
      if (yielded) return;
    } catch (error) {
      attempts.push({
        provider: candidate.id,
        model: candidate.model,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
  throw new AiGatewayError("All AI providers failed to stream", attempts);
}

function mockFallbackText(task: TaskKind): string {
  return `(${task}) Demo mode is active — configure an AI provider in Settings to get live results.`;
}
