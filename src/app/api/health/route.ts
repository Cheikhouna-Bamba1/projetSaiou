import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";

const TIMEOUT_MS = 2000;

/** Santé pour le HEALTHCHECK Docker et Coolify : SELECT 1 en 2 s au plus, sans détail interne. */
export async function GET() {
  await connection(); // toujours à la requête, jamais prérendu au build
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      db.execute(sql`select 1`),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("délai")), TIMEOUT_MS);
      }),
    ]);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  } finally {
    clearTimeout(timer);
  }
}
