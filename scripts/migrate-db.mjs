import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");

const schema = await readFile(new URL("../database/schema.sql", import.meta.url), "utf8");
const connection = await mysql.createConnection({ uri: url, multipleStatements: true });
await connection.query(schema);
await connection.end();
console.log("Database schema is ready");
