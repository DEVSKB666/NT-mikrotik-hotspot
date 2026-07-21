import { NextResponse } from "next/server";
import { z } from "zod";
import { readSession } from "@/lib/auth";
import { audit } from "@/lib/db";
import { removeHotspotProfile, setHotspotProfile } from "@/lib/routeros/service";

const schema = z.object({
  name: z.string().min(1).max(120).regex(/^[a-zA-Z0-9_.-]+$/).optional(),
  rateLimit: z.string().max(80).optional(), sessionTimeout: z.string().max(40).optional(),
  idleTimeout: z.string().max(40).optional(), sharedUsers: z.coerce.number().int().min(1).max(100).optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "ข้อมูลแพ็กเกจไม่ถูกต้อง" }, { status: 400 });
  const { id } = await params;
  try {
    if (process.env.DEMO_MODE === "false") await setHotspotProfile(id, parsed.data);
    await audit("update", "hotspot-profile", { id, ...parsed.data }, session.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "RouterOS error" }, { status: 502 });
  }
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  try {
    if (process.env.DEMO_MODE === "false") await removeHotspotProfile(id);
    await audit("delete", "hotspot-profile", { id }, session.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "RouterOS error" }, { status: 502 });
  }
}
