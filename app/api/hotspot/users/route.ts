import { NextResponse } from "next/server";
import { z } from "zod";
import { readSession } from "@/lib/auth";
import { audit } from "@/lib/db";
import { addHotspotUser } from "@/lib/routeros/service";

const schema = z.object({
  name: z.string().min(1).max(120).regex(/^[a-zA-Z0-9_.@-]+$/),
  password: z.string().min(1).max(120),
  profile: z.string().min(1).max(120),
  limitUptime: z.string().max(40).optional(),
  comment: z.string().max(200).optional(),
});

export async function POST(request: Request) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "ข้อมูลผู้ใช้ไม่ถูกต้อง" }, { status: 400 });
  if (process.env.DEMO_MODE !== "false") return NextResponse.json({ id: `demo-${Date.now()}` });
  try {
    const result = await addHotspotUser(parsed.data);
    await audit("create", "hotspot-user", { name: parsed.data.name, profile: parsed.data.profile }, session.id);
    return NextResponse.json({ id: result[0]?.[".id"] || null }, { status: 201 });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "RouterOS error" }, { status: 502 }); }
}
