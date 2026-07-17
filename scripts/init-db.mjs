import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");

const connection = await mysql.createConnection(url);
const email = process.env.ADMIN_EMAIL || "admin@local.test";
const password = process.env.ADMIN_PASSWORD || "change-this-password";
const hash = await bcrypt.hash(password, 12);

await connection.execute(
  `INSERT INTO admins (name, email, password_hash, role)
   VALUES (?, ?, ?, 'owner')
   ON DUPLICATE KEY UPDATE name=VALUES(name), password_hash=VALUES(password_hash)`,
  ["Network Owner", email, hash],
);
await connection.end();
console.log(`Admin account ready: ${email}`);
