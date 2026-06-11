import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { encryptSecret, decryptSecret, maskSecret } from "@/lib/crypto";
import { audit } from "@/server/audit";
import { clientIp } from "@/server/rate-limit";

const PROVIDERS = [
  "openai",
  "anthropic",
  "gemini",
  "openrouter",
  "groq",
  "mistral",
  "ollama",
  "custom",
] as const;

const createSchema = z.object({
  provider: z.enum(PROVIDERS),
  label: z.string().min(1).max(80),
  apiKey: z.string().min(1).max(500),
  baseUrl: z.string().url().optional().or(z.literal("")),
  defaultModel: z.string().max(120).optional().or(z.literal("")),
});

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rows = await db.providerCredential.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "asc" },
  });

  // never return plaintext keys — only a masked hint
  const credentials = rows.map((row) => {
    let masked = "••••••••";
    try {
      masked = maskSecret(decryptSecret(row.encryptedApiKey));
    } catch {
      // key encrypted under an older NEEV_ENCRYPTION_KEY — still listable
    }
    return {
      id: row.id,
      provider: row.provider,
      label: row.label,
      baseUrl: row.baseUrl,
      defaultModel: row.defaultModel,
      isEnabled: row.isEnabled,
      maskedKey: masked,
      createdAt: row.createdAt,
    };
  });
  return NextResponse.json({ credentials });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const credential = await db.providerCredential.create({
    data: {
      userId: session.user.id,
      provider: parsed.data.provider,
      label: parsed.data.label,
      baseUrl: parsed.data.baseUrl || null,
      defaultModel: parsed.data.defaultModel || null,
      encryptedApiKey: encryptSecret(parsed.data.apiKey),
    },
  });

  audit({
    userId: session.user.id,
    action: "provider.credential.created",
    targetType: "providerCredential",
    targetId: credential.id,
    metadata: { provider: parsed.data.provider },
    ipAddress: clientIp(req),
  });

  return NextResponse.json({ id: credential.id }, { status: 201 });
}
