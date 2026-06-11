import { z } from "zod";

// Server-side environment, validated once at boot. Import only from server code.
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1),
  BETTER_AUTH_SECRET: z.string().min(16),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEEV_ENCRYPTION_KEY: z
    .string()
    .regex(/^[0-9a-f]{64}$/i, "must be 32 bytes of hex (openssl rand -hex 32)"),

  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  OPENROUTER_API_KEY: z.string().optional(),
  GROQ_API_KEY: z.string().optional(),
  MISTRAL_API_KEY: z.string().optional(),
  OLLAMA_BASE_URL: z.string().optional(),
  OLLAMA_MODEL: z.string().optional(),
  CUSTOM_AI_BASE_URL: z.string().optional(),
  CUSTOM_AI_API_KEY: z.string().optional(),
  CUSTOM_AI_MODEL: z.string().optional(),

  AI_ROUTE_RESEARCH: z.string().optional(),
  AI_ROUTE_ANALYSIS: z.string().optional(),
  AI_ROUTE_CONTENT: z.string().optional(),
  AI_ROUTE_REASONING: z.string().optional(),
  AI_ROUTE_CHAT: z.string().optional(),

  NEEV_AI_MOCK: z.string().optional(),
  REDIS_URL: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((i) => `  ${i.path.join(".")}: ${i.message}`)
    .join("\n");
  throw new Error(`Invalid environment configuration:\n${issues}`);
}

export const env = parsed.data;

export const aiMockEnabled = () => env.NEEV_AI_MOCK === "1" || env.NEEV_AI_MOCK === "true";
