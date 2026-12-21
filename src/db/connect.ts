import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

/** Client Drizzle (colonnes en snake_case). Utilisé par l'app, les scripts et les tests. */
export function connect(url: string) {
  const pool = new Pool({ connectionString: url, max: 10 });
  return { db: drizzle(pool, { schema, casing: "snake_case" }), pool };
}

export type Db = ReturnType<typeof connect>["db"];
