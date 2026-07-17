import { redirect } from "next/navigation";
import { readSession } from "@/lib/auth";
import { getDashboardData } from "@/lib/routeros/service";
import DashboardClient from "@/components/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage({ params }: { params: Promise<{ section?: string[] }> }) {
  const user = await readSession();
  if (!user) redirect("/login");
  const { section } = await params;
  let data;
  let connectionError = "";
  try {
    data = await getDashboardData();
  } catch (error) {
    const { demoDashboard } = await import("@/lib/demo");
    data = demoDashboard();
    connectionError = error instanceof Error ? error.message : "ไม่สามารถเชื่อมต่อ RouterOS";
  }
  return <DashboardClient initialData={data} section={section?.[0] || "overview"} admin={user} connectionError={connectionError} />;
}
