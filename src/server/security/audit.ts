import { createHash } from "node:crypto";
import { desc, sql } from "drizzle-orm";
import type { Db } from "@/db/connect";
import { auditLog } from "@/db/schema";

// Journal d'audit (#397) : chaque ligne porte sha256(prev_hash + JSON canonique), la table
// est en ajout seul (triggers + droits) et le chaînage est vérifié à l'insertion. Une
// réécriture par le propriétaire de la base est détectée par audit:verify --expect (ancre
// gardée hors base). Toute action sensible appelle audit(), en dernier avant le commit.

/** Base ou transaction en cours : audit() s'écrit dans la transaction métier. */
export type DbOrTx = Pick<Db, "transaction">;

export type AuditActorType = (typeof auditLog.$inferInsert)["actorType"];

export type AuditData = {
  actorId?: string;
  actorType: AuditActorType;
  target?: string;
  /** Identifiants ou empreintes seulement : jamais de donnée personnelle en clair. */
  meta?: Record<string, unknown>;
  /** Empreinte HMAC-SHA256 de l'adresse IP en hexadécimal (jamais l'IP en clair). */
  ipHash?: string;
};

export const GENESIS_HASH = "0".repeat(64);
// Verrou consultatif du journal (le même dans le trigger audit_log_chainage).
// ponytail: verrou global, toutes les actions auditées sont sérialisées ; à revoir si le débit l'exige.
const AUDIT_LOCK = 397_001;
// Données personnelles en clair (STD-8) : mots de clé (camelCase ou snake_case découpés)
// et valeurs reconnaissables. Une clé d'empreinte ou d'identifiant (phoneHash, clientId) passe.
const PII_WORDS = new Set(
  "phone telephone téléphone tel mobile whatsapp address adresse ville quartier email mail contact name fullname nom prenom prénom".split(
    " ",
  ),
);
const SAFE_WORDS = new Set(["hash", "hmac", "id"]);
const PII_VALUE = [
  /(?<!\d)(?:(?:\+|00)221[\s.-]?)?[37]\d(?:[\s.-]?\d){7}(?!\d)/, // téléphone sénégalais
  /[^\s@]+@[^\s@]+\.[a-z]{2,}/i, // e-mail
];

function isPiiKey(key: string): boolean {
  const words = key
    .replace(/([a-zà-ÿ])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-zà-ÿ0-9]+/);
  return (
    words.some((w) => PII_WORDS.has(w)) && !words.some((w) => SAFE_WORDS.has(w))
  );
}

/** JSON avec clés triées à tous les niveaux : même entrée, même texte. */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_k, v: unknown) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.entries(v as Record<string, unknown>).sort(([a], [b]) =>
            a < b ? -1 : a > b ? 1 : 0,
          ),
        )
      : v,
  );
}

type Row = Pick<
  typeof auditLog.$inferSelect,
  "at" | "action" | "actorType" | "actorId" | "target" | "meta" | "ipHash"
>;

/** Empreinte d'une ligne chaînée à la précédente. */
export function auditHash(prevHash: string, row: Row): string {
  const body = canonicalJson({
    at: row.at.toISOString(),
    action: row.action,
    actor_type: row.actorType,
    actor_id: row.actorId ?? null,
    target: row.target ?? null,
    meta: row.meta ?? null,
    ip_hash: row.ipHash ?? null,
  });
  return createHash("sha256")
    .update(prevHash + body)
    .digest("hex");
}

function assertNoPii(value: unknown, path: string): void {
  if (typeof value === "string" || typeof value === "number") {
    if (PII_VALUE.some((r) => r.test(String(value))))
      throw new Error(`audit : ${path} ressemble à une donnée personnelle`);
    return;
  }
  if (!value || typeof value !== "object") return;
  for (const [k, v] of Object.entries(value)) {
    if (!Array.isArray(value) && isPiiKey(k))
      throw new Error(
        `audit : ${path}.${k} ressemble à une donnée personnelle`,
      );
    assertNoPii(v, `${path}.${k}`);
  }
}

/** Ajoute une ligne au journal, dans la transaction fournie (ou une nouvelle avec db). */
export async function audit(
  db: DbOrTx,
  action: string,
  data: AuditData,
): Promise<void> {
  // Contrôles sur la forme stockée (meta relue depuis jsonb : clés triées, sans undefined).
  const meta = data.meta
    ? (JSON.parse(canonicalJson(data.meta)) as Record<string, unknown>)
    : null;
  assertNoPii(meta, "meta");
  assertNoPii(data.target, "target");
  assertNoPii(data.actorId, "actorId");
  if (data.ipHash !== undefined && !/^[0-9a-f]{64}$/.test(data.ipHash))
    throw new Error("audit : ipHash doit être une empreinte hexadécimale");

  // Sur une transaction existante : point de sauvegarde ; le verrou vaut jusqu'au commit.
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${AUDIT_LOCK})`);
    const [last] = await tx
      .select({ hash: auditLog.hash })
      .from(auditLog)
      .orderBy(desc(auditLog.id))
      .limit(1);
    const row: Row = {
      at: new Date(),
      action,
      actorType: data.actorType,
      actorId: data.actorId ?? null,
      target: data.target ?? null,
      meta,
      ipHash: data.ipHash ?? null,
    };
    const prevHash = last?.hash ?? GENESIS_HASH;
    await tx
      .insert(auditLog)
      .values({ ...row, prevHash, hash: auditHash(prevHash, row) });
  });
}
