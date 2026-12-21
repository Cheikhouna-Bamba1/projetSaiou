// Purge des données personnelles (#396) : 24 mois après la dernière commande d'un client
// (même empreinte de téléphone), nom, téléphone et adresse deviennent « [supprimé] ».
// Montants et articles restent pour la comptabilité. Durée À CONFIRMER avec la déclaration CDP (#379).
// Tâche planifiée mensuelle (Coolify > Scheduled Tasks, ex. « 0 3 1 * * ») : npm run pii:purge
import { sql } from "drizzle-orm";
import { pathToFileURL } from "node:url";
import { connect, type Db } from "@/db/connect";
import { orders } from "@/db/schema";
import { env } from "@/env";
import { PURGED } from "@/server/security/pii";

export const RETENTION_MONTHS = 24;

/** Purge les clients inactifs depuis `months` mois. Renvoie le nombre de commandes purgées. */
export async function purgePii(db: Db, months = RETENTION_MONTHS) {
  const purged = await db
    .update(orders)
    .set({
      customerNameEnc: PURGED,
      phoneEnc: PURGED,
      phoneHash: PURGED,
      addressEnc: PURGED,
    })
    .where(
      sql`${orders.phoneHash} in (
        select phone_hash from orders where phone_hash <> ${PURGED}
        group by phone_hash
        having max(created_at) < now() - make_interval(months => ${months}::int)
      )`,
    )
    .returning({ id: orders.id });
  return purged.length;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { db, pool } = connect(env.DATABASE_URL);
  purgePii(db)
    .then((n) => process.stdout.write(`${n} commandes purgées.\n`))
    .finally(() => pool.end());
}
