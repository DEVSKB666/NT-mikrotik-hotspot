import { NextResponse } from "next/server";
import { readSession } from "@/lib/auth";
import { audit, getDb } from "@/lib/db";
import { removeHotspotUser } from "@/lib/routeros/service";
import { getDashboardData } from "@/lib/routeros/service";

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database is not configured" }, { status: 503 });
  const { id } = await params;
  const [rows] = await db.query("SELECT code FROM vouchers WHERE id=? LIMIT 1", [id]);
  const voucher = (rows as Array<{ code: string }>)[0];
  if (!voucher) return NextResponse.json({ error: "ไม่พบ Voucher" }, { status: 404 });
  try {
    if (process.env.DEMO_MODE === "false") {
      const dashboard = await getDashboardData();
      const user = dashboard.users.find((item) => item.name === voucher.code);
      if (user) await removeHotspotUser(user.id);
    }
    await db.execute("DELETE FROM vouchers WHERE id=?", [id]);
    await audit("delete", "voucher", { id, code: voucher.code }, session.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "ลบไม่สำเร็จ" }, { status: 502 });
  }
}
