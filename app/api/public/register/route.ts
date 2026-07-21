import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, getDb } from "@/lib/db";
import { ensureHotspotProfile, upsertHotspotUser } from "@/lib/routeros/service";
import { getWifiSettings } from "@/lib/settings";

const schema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^[0-9+ -]{8,20}$/),
  macAddress: z.string().trim().regex(/^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/),
  clientIp: z.string().max(64).optional(),
});

const attempts = new Map<string, { count: number; reset: number }>();
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Cache-Control": "no-store" };

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: cors });
}

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "กรุณากรอกชื่อ เบอร์โทร และ MAC address ให้ถูกต้อง" }, { status: 400, headers: cors });
  const input = parsed.data;
  const mac = input.macAddress.toUpperCase();
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || input.clientIp || "unknown";
  const rateKey = `${mac}:${forwarded}`;
  const now = Date.now();
  const current = attempts.get(rateKey);
  if (current && current.reset > now && current.count >= 5) return NextResponse.json({ error: "สมัครถี่เกินไป กรุณารอ 1 นาที" }, { status: 429, headers: cors });
  attempts.set(rateKey, current && current.reset > now ? { ...current, count: current.count + 1 } : { count: 1, reset: now + 60_000 });

  const settings = await getWifiSettings();
  if (!settings.registrationEnabled) return NextResponse.json({ error: "ระบบสมัครสมาชิกถูกปิดชั่วคราว" }, { status: 403, headers: cors });
  const db = getDb();
  if (!db) return NextResponse.json({ error: "ระบบฐานข้อมูลยังไม่พร้อม" }, { status: 503, headers: cors });

  const compactMac = mac.replaceAll(":", "").toLowerCase();
  const username = `free-${compactMac}`;
  const secret = process.env.AUTH_SECRET || "development-only-secret-change-me";
  const password = crypto.createHmac("sha256", secret).update(`wifi:${mac}`).digest("base64url").slice(0, 18);
  try {
    await ensureHotspotProfile({ name: settings.freeProfile, rateLimit: settings.freeRateLimit, sessionTimeout: settings.freeSessionTimeout, sharedUsers: settings.freeSharedUsers });
    await upsertHotspotUser({
      name: username, password, profile: settings.freeProfile, limitUptime: settings.freeLimitUptime,
      limitBytesTotal: settings.freeDataLimit || undefined, comment: `Self-register ${mac}`,
    });
    await db.execute(`INSERT INTO members (full_name, phone, mac_address, username, profile, registered_ip, last_seen_at)
      VALUES (?, ?, ?, ?, ?, ?, NOW()) ON DUPLICATE KEY UPDATE full_name=VALUES(full_name), phone=VALUES(phone),
      username=VALUES(username), profile=VALUES(profile), status='active', registered_ip=VALUES(registered_ip), last_seen_at=NOW()`,
      [input.fullName, input.phone.replaceAll(" ", ""), mac, username, settings.freeProfile, forwarded]);
    await audit("self-register", "wifi-member", { username, macAddress: mac, profile: settings.freeProfile });
    return NextResponse.json({ username, password, profile: settings.freeProfile, limitUptime: settings.freeLimitUptime }, { status: 201, headers: cors });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "สมัครสมาชิกไม่สำเร็จ" }, { status: 502, headers: cors });
  }
}
