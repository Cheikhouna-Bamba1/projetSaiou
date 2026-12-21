import { migrate } from "drizzle-orm/node-postgres/migrator";
import { env } from "@/env";
import { connect } from "./connect";

export function migratorUrl(): string {
  if (!env.MIGRATION_DATABASE_URL) {
    throw new Error("MIGRATION_DATABASE_URL manquante (rôle app_migrator).");
  }
  return env.MIGRATION_DATABASE_URL;
}

export async function runMigrations(url = migratorUrl()) {
  const { db, pool } = connect(url);
  try {
    await migrate(db, { migrationsFolder: "drizzle" });
  } finally {
    await pool.end();
  }
}
