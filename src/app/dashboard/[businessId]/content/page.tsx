import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getBusinessForUser, getContentItems } from "@/server/queries";
import { EmptyReport, PageHeader } from "@/components/dashboard/page-header";
import { ContentLibrary } from "@/components/dashboard/content-library";

export const metadata = { title: "Content" };

export default async function ContentPage({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  const { businessId } = await params;
  const business = await getBusinessForUser(session.user.id, businessId);
  if (!business) notFound();

  const items = await getContentItems(businessId);

  return (
    <div>
      <PageHeader
        title="Content"
        description="Your ready-to-publish library — hooks, captions, and CTAs included."
      />
      {items.length === 0 ? (
        <EmptyReport label="The content library" />
      ) : (
        <ContentLibrary
          items={items.map((item) => ({
            id: item.id,
            channel: item.channel,
            title: item.title,
            hook: item.hook,
            body: item.body,
            cta: item.cta,
            hashtags: item.hashtags,
            status: item.status,
          }))}
        />
      )}
    </div>
  );
}
