import { afterAll } from "vitest";
import { connect, type Db } from "@/db/connect";
import { env } from "@/env";

// Prérequis : base migrée (`npm run db:reset`). Connexion avec le rôle de l'app (app_rw).
export const { db, pool } = connect(env.DATABASE_URL);
afterAll(() => pool.end());

class Rollback extends Error {}

/** Exécute fn dans une transaction toujours annulée : les tests ne laissent aucune trace. */
export async function inRollback(fn: (tx: Db) => Promise<void>) {
  await db
    .transaction(async (tx) => {
      await fn(tx as unknown as Db);
      throw new Rollback();
    })
    .catch((e: unknown) => {
      if (!(e instanceof Rollback)) throw e;
    });
}

/** Code d'erreur PostgreSQL (23514 check, 23505 unique, 23001 suppression restreinte, 42501 droits). */
export async function pgErrorCode(
  promise: Promise<unknown>,
): Promise<string | undefined> {
  try {
    await promise;
    return undefined;
  } catch (e) {
    const err = e as { code?: string; cause?: { code?: string } };
    return err.cause?.code ?? err.code;
  }
}
