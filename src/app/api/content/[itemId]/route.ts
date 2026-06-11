import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";

const patchSchema = z.object({
  status: z.enum(["DRAFT", "SCHEDULED", "PUBLISHED"]),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ itemId: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { itemId } = await params;
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const item = await db.contentItem.findFirst({
    where: { id: itemId, business: { userId: session.user.id } },
  });
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const updated = await db.contentItem.update({
    where: { id: itemId },
    data: { status: parsed.data.status },
  });
  return NextResponse.json({ item: updated });
}
