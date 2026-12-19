import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import { neon } from "@neondatabase/serverless";

function loadDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) throw new Error("Missing .env.local");
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  const map = {};
  for (const line of lines) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) map[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return map.DATABASE_URL || map.DATABASE_URL_UNPOOLED;
}

function splitSqlStatements(sqlText) {
  return sqlText
    .split(/;\s*(?:\r?\n|$)/)
    .map((s) => s.trim())
    .filter((s) => {
      const stripped = s.replace(/--.*$/gm, "").trim();
      return stripped.length > 0;
    });
}

async function main() {
  const url = loadDatabaseUrl();
  if (!url) throw new Error("DATABASE_URL not found in .env.local");
  const sql = neon(url);

  const initSqlPath = path.resolve(process.cwd(), "../backend/migrations/0001_init.sql");
  const seedSqlPath = path.resolve(process.cwd(), "../backend/migrations/0002_seed.sql");

  const initSql = fs.readFileSync(initSqlPath, "utf8");
  const demoHash = bcrypt.hashSync("Demo@123456", 10);
  const seedSql = fs
    .readFileSync(seedSqlPath, "utf8")
    .replace("$argon2id$v=19$m=19456,t=2,p=1$c2FsdG5oYXRyb3NhYXM$PLACEHOLDER_UPDATED_IN_SEED_TEST", demoHash);

  const stmts = splitSqlStatements(initSql);
  console.log(`Executing ${stmts.length} DDL statements via Neon HTTP driver...`);
  for (const stmt of stmts) {
    await sql.query(stmt);
  }
  console.log("Executed 0001_init.sql successfully.");

  await sql.query(seedSql);
  console.log("Executed 0002_seed.sql successfully.");

  await sql.query(
    "UPDATE users SET password_hash = $1 WHERE password_hash LIKE '%PLACEHOLDER%'",
    [demoHash]
  );

  const tables = [
    "users",
    "properties",
    "floors",
    "rooms",
    "tenants",
    "contracts",
    "services",
    "meter_readings",
    "invoices",
    "payments",
    "cashflow_transactions",
    "maintenance_requests",
    "notifications",
    "assets",
    "viewing_bookings",
  ];
  for (const t of tables) {
    const rows = await sql.query(`SELECT COUNT(*)::int AS cnt FROM ${t}`);
    console.log(`${t}: ${rows[0].cnt}`);
  }
  console.log("Migration and seed completed!");
}

main().catch((err) => {
  console.error("Migration error:", err);
  process.exit(1);
});
