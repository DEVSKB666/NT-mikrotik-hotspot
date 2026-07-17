import { NextResponse } from "next/server";
import { readSession } from "@/lib/auth";
import { testRouter } from "@/lib/routeros/service";

export async function POST() {
  if (!(await readSession())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (process.env.DEMO_MODE !== "false") return NextResponse.json({ identity: "NT-HOTSPOT-01", version: "6.49", demo: true });
  try { return NextResponse.json(await testRouter()); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "เชื่อมต่อไม่สำเร็จ" }, { status: 502 }); }
}
