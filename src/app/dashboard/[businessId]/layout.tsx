import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getBusinessesForUser, getBusinessForUser } from "@/server/queries";
import { Sidebar } from "@/components/dashboard/sidebar";
import { Topbar } from "@/components/dashboard/topbar";

export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ businessId: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  const { businessId } = await params;
  const [business, businesses] = await Promise.all([
    getBusinessForUser(session.user.id, businessId),
    getBusinessesForUser(session.user.id),
  ]);
  if (!business) notFound();

  return (
    <div className="flex min-h-screen bg-sand">
      <Sidebar businessId={business.id} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          business={{ id: business.id, name: business.name }}
          businesses={businesses.map((b) => ({ id: b.id, name: b.name }))}
          userName={session.user.name}
        />
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-8 lg:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
