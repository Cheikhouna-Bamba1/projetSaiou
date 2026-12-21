import { env } from "@/env";
import { connect } from "./connect";
import { migratorUrl, runMigrations } from "./migrate";
import { seed } from "./seed";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

/** Vrai seulement pour une base sur la machine (ou le service PostgreSQL de la CI). */
export function isLocalDatabase(url: string) {
  return LOCAL_HOSTS.has(new URL(url).hostname);
}

/** Remise à zéro de la base LOCALE : supprime tout, migre, puis remplit (seed). */
export async function resetDatabase() {
  const url = migratorUrl();
  if (env.NODE_ENV === "production" || !isLocalDatabase(url)) {
    throw new Error("db:reset refusé : réservé à une base locale (localhost).");
  }

  const { pool } = connect(url);
  try {
    await pool.query(`
      DROP SCHEMA IF EXISTS drizzle CASCADE;
      DROP SCHEMA IF EXISTS public CASCADE;
      CREATE SCHEMA public;
      GRANT USAGE ON SCHEMA public TO app_rw;
    `);
  } finally {
    await pool.end();
  }

  await runMigrations();
  await seedWithAppRole();
}

/** Référentiels partout ; catalogue de démonstration hors production seulement. */
export async function seedWithAppRole() {
  const app = connect(env.DATABASE_URL);
  try {
    await seed(app.db, { demo: env.NODE_ENV !== "production" });
  } finally {
    await app.pool.end();
  }
}
