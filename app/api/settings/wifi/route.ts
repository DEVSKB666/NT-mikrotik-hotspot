import { NextResponse } from "next/server";
import { z } from "zod";
import { readSession } from "@/lib/auth";
import { audit, getDb } from "@/lib/db";
import { syncFreePlan } from "@/lib/routeros/service";

const schema = z.object({
  brandName: z.string().min(1).max(120), registrationEnabled: z.boolean(),
  freeProfile: z.string().min(1).max(120).regex(/^[a-zA-Z0-9_.-]+$/),
  freeLimitUptime: z.string().min(1).max(40), freeRateLimit: z.string().max(80),
  freeSessionTimeout: z.string().max(40), freeSharedUsers: z.coerce.number().int().min(1).max(100),
  freeDataLimit: z.coerce.number().int().min(0).nullable(), supportText: z.string().max(190),
  termsUrl: z.string().max(500), privacyUrl: z.string().max(500),
});

export async function PATCH(request: Request) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "ข้อมูลตั้งค่าไม่ถูกต้อง", detail: parsed.error.flatten() }, { status: 400 });
  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database is not configured" }, { status: 503 });
  const x = parsed.data;
  try {
    await syncFreePlan({ profile: x.freeProfile, rateLimit: x.freeRateLimit, sessionTimeout: x.freeSessionTimeout, sharedUsers: x.freeSharedUsers, limitUptime: x.freeLimitUptime, limitBytesTotal: x.freeDataLimit });
    await db.execute(`UPDATE wifi_settings SET brand_name=?, registration_enabled=?, free_profile=?, free_limit_uptime=?, free_rate_limit=?, free_session_timeout=?, free_shared_users=?, free_data_limit=?, support_text=?, terms_url=?, privacy_url=? WHERE id=1`,
      [x.brandName, x.registrationEnabled, x.freeProfile, x.freeLimitUptime, x.freeRateLimit, x.freeSessionTimeout, x.freeSharedUsers, x.freeDataLimit || null, x.supportText, x.termsUrl || null, x.privacyUrl || null]);
    await db.execute("UPDATE members SET profile=? WHERE status='active'", [x.freeProfile]);
    await audit("update", "wifi-settings", { ...x, freeDataLimit: x.freeDataLimit || null }, session.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "บันทึกไม่สำเร็จ" }, { status: 502 });
  }
}
