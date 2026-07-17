import mysql, { type Pool } from "mysql2/promise";

const globalForDb = globalThis as unknown as { mysqlPool?: Pool };

export function getDb(): Pool | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  if (!globalForDb.mysqlPool) {
    globalForDb.mysqlPool = mysql.createPool({
      uri: url,
      connectionLimit: 10,
      enableKeepAlive: true,
      decimalNumbers: true,
    });
  }
  return globalForDb.mysqlPool;
}

export async function audit(action: string, resource: string, detail: unknown, adminId?: number) {
  const db = getDb();
  if (!db) return;
  try {
    await db.execute(
      "INSERT INTO audit_logs (admin_id, action, resource, detail) VALUES (?, ?, ?, ?)",
      [adminId || null, action, resource, JSON.stringify(detail)],
    );
  } catch (error) {
    // Audit logging should never make a successful RouterOS operation fail.
    console.error("Unable to write audit log", error);
  }
}
