import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { audit } from "@/server/audit";
import { clientIp } from "@/server/rate-limit";

const patchSchema = z.object({ isEnabled: z.boolean() });

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ credentialId: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { credentialId } = await params;
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const owned = await db.providerCredential.findFirst({
    where: { id: credentialId, userId: session.user.id },
  });
  if (!owned) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await db.providerCredential.update({
    where: { id: credentialId },
    data: { isEnabled: parsed.data.isEnabled },
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ credentialId: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { credentialId } = await params;
  const owned = await db.providerCredential.findFirst({
    where: { id: credentialId, userId: session.user.id },
  });
  if (!owned) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await db.providerCredential.delete({ where: { id: credentialId } });
  audit({
    userId: session.user.id,
    action: "provider.credential.deleted",
    targetType: "providerCredential",
    targetId: credentialId,
    ipAddress: clientIp(req),
  });
  return NextResponse.json({ ok: true });
}
