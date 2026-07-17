import { NextResponse } from "next/server";
import { z } from "zod";
import { readSession } from "@/lib/auth";
import { audit } from "@/lib/db";
import { removeHotspotUser, setHotspotUser } from "@/lib/routeros/service";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const input = z.object({ disabled: z.boolean().optional(), profile: z.string().optional(), password: z.string().optional() }).safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const { id } = await params;
  if (process.env.DEMO_MODE === "false") await setHotspotUser(id, input.data);
  await audit("update", "hotspot-user", { id, ...input.data }, session.id);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  try {
    if (process.env.DEMO_MODE === "false") await removeHotspotUser(id);
    await audit("delete", "hotspot-user", { id }, session.id);
    return NextResponse.json({ ok: true });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "RouterOS error" }, { status: 502 }); }
}
