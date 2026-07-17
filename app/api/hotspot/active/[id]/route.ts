import { NextResponse } from "next/server";
import { readSession } from "@/lib/auth";
import { audit } from "@/lib/db";
import { disconnectSession } from "@/lib/routeros/service";

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  try {
    if (process.env.DEMO_MODE === "false") await disconnectSession(id);
    await audit("disconnect", "hotspot-session", { id }, session.id);
    return NextResponse.json({ ok: true });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "RouterOS error" }, { status: 502 }); }
}
