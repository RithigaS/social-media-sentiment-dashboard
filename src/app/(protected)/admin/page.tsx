import { redirect } from "next/navigation";
import { verifySession } from "@/lib/auth";
import { AdminAnalyticsClient } from "@/components/admin/AdminAnalyticsClient";

export default async function AdminPage() {
  const session = await verifySession();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "admin") {
    redirect("/dashboard");
  }

  return <AdminAnalyticsClient />;
}
