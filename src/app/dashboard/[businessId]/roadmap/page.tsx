import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getBusinessForUser, getRoadmapTasks } from "@/server/queries";
import { EmptyReport, PageHeader } from "@/components/dashboard/page-header";
import { RoadmapBoard } from "@/components/dashboard/roadmap-board";

export const metadata = { title: "Growth Roadmap" };

export default async function RoadmapPage({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  const { businessId } = await params;
  const business = await getBusinessForUser(session.user.id, businessId);
  if (!business) notFound();

  const tasks = await getRoadmapTasks(businessId);

  return (
    <div>
      <PageHeader
        title="Growth Roadmap"
        description="Your 30/60/90-day plan, sequenced so early wins compound."
      />
      {tasks.length === 0 ? (
        <EmptyReport label="The growth roadmap" />
      ) : (
        <RoadmapBoard
          tasks={tasks.map((task) => ({
            id: task.id,
            phase: task.phase,
            category: task.category,
            title: task.title,
            description: task.description,
            impact: task.impact,
            effort: task.effort,
            status: task.status,
          }))}
        />
      )}
    </div>
  );
}
