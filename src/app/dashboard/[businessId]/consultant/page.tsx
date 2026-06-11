import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { getBusinessForUser } from "@/server/queries";
import { ConsultantChat } from "@/components/dashboard/consultant-chat";

export const metadata = { title: "AI Consultant" };

export default async function ConsultantPage({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  const { businessId } = await params;
  const business = await getBusinessForUser(session.user.id, businessId);
  if (!business) notFound();

  // resume the most recent conversation if one exists
  const conversation = await db.chatConversation.findFirst({
    where: { businessId, userId: session.user.id },
    orderBy: { updatedAt: "desc" },
    include: { messages: { orderBy: { createdAt: "asc" }, take: 50 } },
  });

  return (
    <ConsultantChat
      businessId={businessId}
      businessName={business.name}
      initialConversationId={conversation?.id ?? null}
      initialMessages={
        conversation?.messages.map((m) => ({
          id: m.id,
          role: m.role as "user" | "assistant",
          content: m.content,
        })) ?? []
      }
    />
  );
}
