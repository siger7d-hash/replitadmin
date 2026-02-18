import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import pg from "pg";

const { Client } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  const sqlPath = path.join(__dirname, "admin-schema.sql");
  const sql = fs.readFileSync(sqlPath, "utf8");

  const connectionString =
    process.env.ADMIN_DB_URL ||
    "postgresql://neondb_owner:npg_crFjX7tPw3sZ@ep-bitter-resonance-ahdcotj4-pooler.c-3.us-east-1.aws.neon.tech/adminpan?sslmode=require&channel_binding=require";

  console.log("[admin-migrate] Connecting to:", connectionString.split("@").pop());

  const client = new Client({ connectionString });

  try {
    await client.connect();
    console.log("[admin-migrate] Connected, running schema...");
    await client.query(sql);
    console.log("[admin-migrate] Schema applied successfully.");
  } catch (err) {
    console.error("[admin-migrate] Error applying schema:", err);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

main();

