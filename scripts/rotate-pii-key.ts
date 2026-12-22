// Rotation de la clé de chiffrement des données personnelles (#396).
// 1. PII_ENCRYPTION_KEY = nouvelle clé, PII_ENCRYPTION_KEY_PREVIOUS = ancienne.
// 2. npm run pii:rotate (rejouable : déchiffre avec l'une ou l'autre, rechiffre avec la nouvelle).
// Redéployer d'abord l'application avec ces clés : sinon les commandes créées pendant la
// rotation sont chiffrées avec l'ancienne clé et deviendront illisibles.
// 3. Retirer PII_ENCRYPTION_KEY_PREVIOUS. Sauvegarder la nouvelle clé hors serveur.
import { asc, eq, gt } from "drizzle-orm";
import { pathToFileURL } from "node:url";
import { connect, type Db } from "@/db/connect";
import { orders } from "@/db/schema";
import { env } from "@/env";
import { pii, PURGED, type Pii } from "@/server/security/pii";

/** Rechiffre nom, téléphone et adresse de toutes les commandes, par lots. Renvoie le nombre traité. */
export async function rotatePiiKey(db: Db, cipher: Pii, batchSize = 500) {
  let lastId = 0;
  let total = 0;
  for (;;) {
    // Lecture et écriture dans la même transaction, lignes verrouillées : une purge ou
    // une correction concurrente n'est ni écrasée ni annulée.
    const n = await db.transaction(async (tx) => {
      const batch = await tx
        .select({
          id: orders.id,
          customerNameEnc: orders.customerNameEnc,
          phoneEnc: orders.phoneEnc,
          addressEnc: orders.addressEnc,
        })
        .from(orders)
        .where(gt(orders.id, lastId))
        .orderBy(asc(orders.id))
        .limit(batchSize)
        .for("update");
      for (const row of batch) {
        const again = (v: string) => {
          if (v === PURGED) return v; // ligne purgée : reste « [supprimé] »
          try {
            return cipher.encryptPii(cipher.decryptPii(v));
          } catch {
            throw new Error(`Commande ${row.id} : donnée chiffrée illisible`);
          }
        };
        await tx
          .update(orders)
          .set({
            customerNameEnc: again(row.customerNameEnc),
            phoneEnc: again(row.phoneEnc),
            addressEnc: again(row.addressEnc),
          })
          .where(eq(orders.id, row.id));
      }
      lastId = batch.at(-1)?.id ?? lastId;
      return batch.length;
    });
    if (n === 0) return total;
    total += n;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { db, pool } = connect(env.DATABASE_URL);
  rotatePiiKey(db, pii())
    .then((n) => process.stdout.write(`${n} commandes rechiffrées.\n`))
    .finally(() => pool.end());
}
