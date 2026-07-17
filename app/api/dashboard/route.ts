import { NextResponse } from "next/server";
import { readSession } from "@/lib/auth";
import { getDashboardData } from "@/lib/routeros/service";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await readSession())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try { return NextResponse.json(await getDashboardData()); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "RouterOS error" }, { status: 502 }); }
}
