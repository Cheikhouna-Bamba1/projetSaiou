// Vérification de la chaîne du journal d'audit (#397).
//   npm run audit:verify                       vérifie toute la chaîne, affiche la tête
//   npm run audit:verify -- --expect <id>:<hash>  échoue aussi si la tête du passage
//                                                 précédent a disparu ou changé
// La chaîne seule ne prouve pas l'absence de troncature ou de réécriture par le
// propriétaire de la base : l'ancre (tête affichée) est gardée HORS base, dans les
// journaux de la tâche planifiée ou l'alerte S10 (#401), et repassée au passage suivant.
// Tâche quotidienne (Coolify > Scheduled Tasks, ex. « 0 4 * * * ») ; code 1 si rupture.
import { asc, gt } from "drizzle-orm";
import { pathToFileURL } from "node:url";
import { connect, type Db } from "@/db/connect";
import { auditLog } from "@/db/schema";
import { env } from "@/env";
import { auditHash, GENESIS_HASH } from "@/server/security/audit";

export type ChainResult =
  | { ok: true; count: number; head: string | null }
  | { ok: false; count: number; reason: string };

/** Relit tout le journal par lots, recalcule chaque empreinte et contrôle l'ancre. */
export async function verifyAuditChain(
  db: Pick<Db, "select">,
  { expect, batchSize = 10_000 }: { expect?: string; batchSize?: number } = {},
): Promise<ChainResult> {
  let prevHash = GENESIS_HASH;
  let lastId = 0;
  let count = 0;
  let anchorSeen = false;
  for (;;) {
    const batch = await db
      .select()
      .from(auditLog)
      .where(gt(auditLog.id, lastId))
      .orderBy(asc(auditLog.id))
      .limit(batchSize);
    for (const row of batch) {
      if (row.prevHash !== prevHash || row.hash !== auditHash(prevHash, row))
        return { ok: false, count, reason: `ligne ${row.id} altérée` };
      prevHash = row.hash;
      count++;
      if (`${row.id}:${row.hash}` === expect) anchorSeen = true;
    }
    if (batch.length === 0) break;
    lastId = batch.at(-1)!.id;
  }
  if (expect && !anchorSeen)
    return { ok: false, count, reason: `ancre ${expect} absente ou modifiée` };
  return { ok: true, count, head: count ? `${lastId}:${prevHash}` : null };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  // --expect <id>:<hash> ou --expect=<id>:<hash> ; une valeur invalide est une erreur
  // (sinon l'ancre serait ignorée sans prévenir).
  const args = process.argv.slice(2).join(" ");
  const expect = /--expect[= ]?(\S*)/.exec(args)?.[1];
  if (expect !== undefined && !/^\d+:[0-9a-f]{64}$/.test(expect)) {
    process.stderr.write(
      "--expect attend <id>:<hash> (tête du passage précédent).\n",
    );
    process.exit(1);
  }
  const { db, pool } = connect(env.DATABASE_URL);
  verifyAuditChain(db, { expect })
    .then((r) => {
      if (r.ok)
        process.stdout.write(
          `Chaîne d'audit valide (${r.count} lignes). Tête : ${r.head ?? "aucune"}\n`,
        );
      else {
        process.stderr.write(`Chaîne d'audit rompue : ${r.reason}.\n`);
        process.exitCode = 1;
      }
    })
    .catch((e: unknown) => {
      process.stderr.write(
        `Vérification impossible : ${e instanceof Error ? e.message : "erreur inconnue"}\n`,
      );
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
