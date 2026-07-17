import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { createSession } from "@/lib/auth";
import { getDb } from "@/lib/db";

const inputSchema = z.object({ email: z.email(), password: z.string().min(6) });

export async function POST(request: Request) {
  const parsed = inputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "กรุณากรอกอีเมลและรหัสผ่านให้ถูกต้อง" }, { status: 400 });
  const { email, password } = parsed.data;

  if (process.env.DEMO_MODE !== "false" && email === "admin@local.test" && password === "admin123") {
    await createSession({ id: 1, name: "Network Admin", email, role: "owner" });
    return NextResponse.json({ ok: true });
  }

  const db = getDb();
  if (!db) return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  const [rows] = await db.execute("SELECT id, name, email, password_hash, role FROM admins WHERE email=? LIMIT 1", [email]);
  const admin = (rows as Array<{ id: number; name: string; email: string; password_hash: string; role: string }>)[0];
  if (!admin || !(await bcrypt.compare(password, admin.password_hash))) return NextResponse.json({ error: "อีเมลหรือรหัสผ่านไม่ถูกต้อง" }, { status: 401 });
  await createSession({ id: admin.id, name: admin.name, email: admin.email, role: admin.role });
  return NextResponse.json({ ok: true });
}
