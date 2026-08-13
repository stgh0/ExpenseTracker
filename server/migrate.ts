import "dotenv/config";
import { createConnection } from "mysql2/promise";

/**
 * Ensures the categories/expenses tables exist at startup.
 * `CREATE TABLE IF NOT EXISTS` mirrors the Drizzle-generated schema
 * (`drizzle/0001_lazy_changeling.sql`) so the app bootstraps itself when run
 * locally with a fresh database (per the college-review brief).
 */
const MIGRATION_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS \`categories\` (
    \`id\` int AUTO_INCREMENT NOT NULL,
    \`name\` varchar(64) NOT NULL,
    \`createdAt\` timestamp NOT NULL DEFAULT (now()),
    PRIMARY KEY(\`id\`),
    UNIQUE KEY \`categories_name_unique\`(\`name\`)
  )`,
  `CREATE TABLE IF NOT EXISTS \`expenses\` (
    \`id\` int AUTO_INCREMENT NOT NULL,
    \`amount\` decimal(12,2) NOT NULL,
    \`type\` enum('debit','credit') NOT NULL DEFAULT 'debit',
    \`categoryId\` int NOT NULL,
    \`description\` varchar(255) NOT NULL DEFAULT '',
    \`notes\` text,
    \`paymentMethod\` enum('cash','card','upi','bank_transfer','other') NOT NULL DEFAULT 'cash',
    \`date\` date NOT NULL,
    \`createdAt\` timestamp NOT NULL DEFAULT (now()),
    \`updatedAt\` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY(\`id\`)
  )`,
];

export async function runMigrations() {
  if (!process.env.DATABASE_URL) {
    console.warn("[Database] DATABASE_URL missing, skipping startup migrations");
    return;
  }
  try {
    const conn = await createConnection(process.env.DATABASE_URL);
    for (const stmt of MIGRATION_STATEMENTS) {
      await conn.query(stmt);
    }
    await conn.end();
    console.log("[Database] Schema verified at startup");
  } catch (error) {
    console.error("[Database] Startup migration failed:", error);
  }
}
