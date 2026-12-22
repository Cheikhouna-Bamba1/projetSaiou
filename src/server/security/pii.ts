import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from "node:crypto";
import { env } from "@/env";

// Serveur uniquement (node:crypto). Données personnelles (nom, téléphone, adresse) :
// chiffrées en base (AES-256-GCM), téléphone cherchable par empreinte HMAC-SHA256. Jamais de clair dans les logs ou erreurs.
// Format : v1:<iv>:<tag>:<chiffré> en base64url. Rotation : la nouvelle clé dans
// PII_ENCRYPTION_KEY, l'ancienne dans PII_ENCRYPTION_KEY_PREVIOUS, puis npm run pii:rotate.

/** Valeur posée par la purge (scripts/purge-pii.ts) à la place des données. */
export const PURGED = "[supprimé]";

export type PiiKeys = {
  encryptionKey: string;
  previousEncryptionKey?: string;
  hashKey: string;
};

const PREFIX = "v1";

function key32(base64: string, name: string): Buffer {
  const key = Buffer.from(base64, "base64");
  if (key.length !== 32) throw new Error(`${name} doit faire 32 octets`);
  return key;
}

function decryptWith(key: Buffer, iv: Buffer, tag: Buffer, data: Buffer) {
  // Tag de 16 octets imposé : un tag tronqué serait sinon accepté (DEP0182).
  const decipher = createDecipheriv("aes-256-gcm", key, iv, {
    authTagLength: 16,
  });
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString(
    "utf8",
  );
}

/** Jeu de fonctions lié à des clés données (tests, rotation). L'app utilise les exports ci-dessous. */
export function createPii(keys: PiiKeys) {
  const current = key32(keys.encryptionKey, "PII_ENCRYPTION_KEY");
  const previous = keys.previousEncryptionKey
    ? key32(keys.previousEncryptionKey, "PII_ENCRYPTION_KEY_PREVIOUS")
    : undefined;
  const hashKey = key32(keys.hashKey, "PII_HASH_KEY");

  return {
    encryptPii(text: string): string {
      const iv = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", current, iv);
      const data = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
      return [PREFIX, iv, cipher.getAuthTag(), data]
        .map((p) => (typeof p === "string" ? p : p.toString("base64url")))
        .join(":");
    },

    /** Lève une erreur (sans le contenu) si le chiffré est altéré ou la clé inconnue. */
    decryptPii(stored: string): string {
      if (stored === PURGED) return PURGED;
      const [prefix, iv, tag, data, extra] = stored.split(":");
      if (prefix !== PREFIX || !iv || !tag || data === undefined || extra)
        throw new Error("Donnée chiffrée illisible");
      const parts = [iv, tag, data].map((p) => Buffer.from(p, "base64url")) as [
        Buffer,
        Buffer,
        Buffer,
      ];
      if (parts[0].length !== 12 || parts[1].length !== 16)
        throw new Error("Donnée chiffrée illisible");
      for (const key of previous ? [current, previous] : [current]) {
        try {
          return decryptWith(key, ...parts);
        } catch {
          // Clé suivante (rotation en cours) ; sinon erreur générique ci-dessous.
        }
      }
      throw new Error("Donnée chiffrée illisible");
    },

    /** Empreinte de recherche d'un téléphone déjà normalisé (+221XXXXXXXXX). */
    hashPhone(phoneE164: string): string {
      if (!/^\+221[37]\d{8}$/.test(phoneE164))
        throw new Error("Téléphone non normalisé : utilisez normalizePhone");
      return createHmac("sha256", hashKey).update(phoneE164).digest("hex");
    },
  };
}

export type Pii = ReturnType<typeof createPii>;

/** Téléphone sénégalais saisi librement → +221XXXXXXXXX, ou null s'il est invalide. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/[\s.\-()]/g, "");
  const local = digits.replace(/^(\+|00)?221(?=\d{9}$)/, "");
  return /^[37]\d{8}$/.test(local) ? `+221${local}` : null;
}

let fromEnv: Pii | undefined;

/** Fonctions liées aux clés de l'environnement (obligatoires en production, cf. src/env.ts). */
export function pii(): Pii {
  if (!fromEnv) {
    if (!env.PII_ENCRYPTION_KEY || !env.PII_HASH_KEY)
      throw new Error("PII_ENCRYPTION_KEY et PII_HASH_KEY sont obligatoires");
    fromEnv = createPii({
      encryptionKey: env.PII_ENCRYPTION_KEY,
      previousEncryptionKey: env.PII_ENCRYPTION_KEY_PREVIOUS,
      hashKey: env.PII_HASH_KEY,
    });
  }
  return fromEnv;
}

export const encryptPii = (text: string) => pii().encryptPii(text);
export const decryptPii = (stored: string) => pii().decryptPii(stored);
export const hashPhone = (phoneE164: string) => pii().hashPhone(phoneE164);
