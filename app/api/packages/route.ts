import { NextResponse } from "next/server";
import { z } from "zod";
import { readSession } from "@/lib/auth";
import { audit } from "@/lib/db";
import { addHotspotProfile } from "@/lib/routeros/service";

const schema = z.object({
  name: z.string().min(1).max(120).regex(/^[a-zA-Z0-9_.-]+$/),
  rateLimit: z.string().max(80).optional(),
  sessionTimeout: z.string().max(40).optional(),
  idleTimeout: z.string().max(40).optional(),
  sharedUsers: z.coerce.number().int().min(1).max(100).default(1),
});

export async function POST(request: Request) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "ข้อมูลแพ็กเกจไม่ถูกต้อง" }, { status: 400 });
  try {
    const result = process.env.DEMO_MODE === "false" ? await addHotspotProfile(parsed.data) : [];
    await audit("create", "hotspot-profile", parsed.data, session.id);
    return NextResponse.json({ id: result[0]?.[".id"] || `demo-${Date.now()}` }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "RouterOS error" }, { status: 502 });
  }
}
