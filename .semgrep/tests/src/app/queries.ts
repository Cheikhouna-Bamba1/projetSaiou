// Cas de test des règles maison (semgrep --test). Code d'exemple, non compilé.
import { sql } from "drizzle-orm";
import { env } from "@/env";

const slug = "robe-wax";
// ruleid: dakar-no-sql-raw
export const brute = sql.raw(`select * from products where slug = '${slug}'`);
// ok: dakar-no-sql-raw
export const parametree = sql`select * from products where slug = ${slug}`;

// ruleid: dakar-no-process-env-outside-env
export const url = process.env.DATABASE_URL;
// ok: dakar-no-process-env-outside-env
export const url2 = env.DATABASE_URL;
