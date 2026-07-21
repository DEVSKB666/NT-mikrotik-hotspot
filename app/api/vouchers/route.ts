import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "node:crypto";
import { readSession } from "@/lib/auth";
import { audit, getDb } from "@/lib/db";
import { addHotspotUser } from "@/lib/routeros/service";

const schema = z.object({ count: z.coerce.number().int().min(1).max(100), prefix: z.string().max(12).default("NT"), profile: z.string().min(1), limitUptime: z.string().max(40).optional() });
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const randomCode = () => Array.from(crypto.randomBytes(6), b => alphabet[b % alphabet.length]).join("");

export async function GET() {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = getDb();
  if (!db) return NextResponse.json([]);
  const [rows] = await db.query("SELECT id, code, password, profile, time_limit timeLimit, status, created_at createdAt FROM vouchers ORDER BY id DESC LIMIT 500");
  return NextResponse.json(rows);
}

export async function POST(request: Request) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  const vouchers = Array.from({ length: parsed.data.count }, () => ({ code: `${parsed.data.prefix}-${randomCode()}`, password: randomCode() }));
  if (process.env.DEMO_MODE === "false") {
    const db = getDb();
    for (const voucher of vouchers) {
      await addHotspotUser({ name: voucher.code, password: voucher.password, profile: parsed.data.profile, limitUptime: parsed.data.limitUptime, comment: "Dashboard voucher" });
      if (db) await db.execute("INSERT INTO vouchers (code, password, profile, time_limit, created_by) VALUES (?, ?, ?, ?, ?)", [voucher.code, voucher.password, parsed.data.profile, parsed.data.limitUptime || null, session.id]);
    }
  }
  await audit("create-batch", "voucher", { count: vouchers.length, profile: parsed.data.profile }, session.id);
  return NextResponse.json({ vouchers }, { status: 201 });
}
