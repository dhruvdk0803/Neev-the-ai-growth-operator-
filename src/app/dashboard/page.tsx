import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getBusinessesForUser } from "@/server/queries";

export default async function DashboardIndex() {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  const businesses = await getBusinessesForUser(session.user.id);
  if (businesses.length === 0) redirect("/onboarding");
  redirect(`/dashboard/${businesses[0].id}`);
}
