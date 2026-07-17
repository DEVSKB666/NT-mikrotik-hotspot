import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  let database = "not-configured";
  const db = getDb();
  if (db) {
    try { await db.query("SELECT 1"); database = "ok"; }
    catch { database = "unavailable"; }
  }
  return NextResponse.json({ status: "ok", database, timestamp: new Date().toISOString() });
}
