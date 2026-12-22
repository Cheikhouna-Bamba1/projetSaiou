import { randomBytes } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import type { Db } from "@/db/connect";
import { deliveryZones, orders } from "@/db/schema";
import { parseEnv } from "@/env";
import { createPii, normalizePhone, PURGED } from "@/server/security/pii";
import { purgePii } from "../../scripts/purge-pii";
import { rotatePiiKey } from "../../scripts/rotate-pii-key";
import { inRollback } from "../db/helpers";

const newKey = () => randomBytes(32).toString("base64");
const keyA = newKey();
const keyB = newKey();
const hashKey = newKey();
const piiA = createPii({ encryptionKey: keyA, hashKey });

describe("chiffrement des données personnelles (#396)", () => {
  it("PII-1 aller-retour, IV aléatoire, format v1:<iv>:<tag>:<chiffré>", () => {
    const text = "Aïssatou Ndiaye, Sicap Liberté 6 — villa n°12";
    const a = piiA.encryptPii(text);
    const b = piiA.encryptPii(text);
    expect(a).toMatch(/^v1:[\w-]{16}:[\w-]{22}:[\w-]+$/);
    expect(a).not.toBe(b);
    expect(a).not.toContain("Ndiaye");
    expect(piiA.decryptPii(a)).toBe(text);
  });

  it("PII-2 détecte un chiffré altéré sans divulguer son contenu", () => {
    const [v, iv, tag, data] = piiA.encryptPii("Rue 10, Médina").split(":");
    const flipped = (data![0] === "A" ? "B" : "A") + data!.slice(1);
    for (const bad of [
      [v, iv, tag, flipped].join(":"),
      [v, iv, "A".repeat(22), data].join(":"),
      [v, iv, tag!.slice(0, 6), data].join(":"), // tag tronqué (4 octets)
      [v, iv!.slice(0, 8), tag, data].join(":"), // IV de 6 octets
      "v2:x:y:z",
      "texte en clair",
    ])
      expect(() => piiA.decryptPii(bad)).toThrow(/^Donnée chiffrée illisible$/);
  });

  it("PII-3 refuse une autre clé, accepte l'ancienne clé pendant une rotation", () => {
    const stored = piiA.encryptPii("+221771234567");
    expect(() =>
      createPii({ encryptionKey: keyB, hashKey }).decryptPii(stored),
    ).toThrow();
    const rotating = createPii({
      encryptionKey: keyB,
      previousEncryptionKey: keyA,
      hashKey,
    });
    expect(rotating.decryptPii(stored)).toBe("+221771234567");
    expect(rotating.decryptPii(PURGED)).toBe(PURGED);
  });

  it("PII-4 refuse une clé qui ne fait pas 32 octets", () => {
    const short = randomBytes(16).toString("base64");
    expect(() => createPii({ encryptionKey: short, hashKey })).toThrow(
      /32 octets/,
    );
  });

  it("PII-5 exige les clés au démarrage en production, pas pendant next build", () => {
    const base = {
      NODE_ENV: "production",
      DATABASE_URL: "postgres://u:p@127.0.0.1:5432/db",
    };
    expect(() => parseEnv(base)).toThrow(/PII_ENCRYPTION_KEY, PII_HASH_KEY/);
    expect(() =>
      parseEnv({ ...base, PII_ENCRYPTION_KEY: keyA, PII_HASH_KEY: "court" }),
    ).toThrow(/PII_HASH_KEY/);
    expect(
      parseEnv({ ...base, PII_ENCRYPTION_KEY: keyA, PII_HASH_KEY: hashKey })
        .PII_HASH_KEY,
    ).toBe(hashKey);
    expect(() =>
      parseEnv({ ...base, NEXT_PHASE: "phase-production-build" }),
    ).not.toThrow();
    expect(() =>
      parseEnv({ ...base, PII_ENCRYPTION_KEY: keyA, PII_HASH_KEY: keyA }),
    ).toThrow(/PII_HASH_KEY/);
  });

  it("PII-6 normalise les téléphones sénégalais en +221XXXXXXXXX", () => {
    for (const input of [
      "77 123 45 67",
      "771234567",
      "+221 77 123 45 67",
      "00221771234567",
      "221-77-123-45-67",
      "(77) 123.45.67",
    ])
      expect(normalizePhone(input)).toBe("+221771234567");
    expect(normalizePhone("33 820 00 00")).toBe("+221338200000");
    for (const bad of [
      "",
      "12345",
      "57 123 45 67",
      "+33 6 12 34 56 78",
      "77123456a",
    ])
      expect(normalizePhone(bad)).toBeNull();
  });

  it("PII-7 empreinte déterministe, liée à la clé, sur téléphone normalisé seulement", () => {
    const phone = normalizePhone("77 123 45 67")!;
    expect(piiA.hashPhone(phone)).toMatch(/^[0-9a-f]{64}$/);
    expect(piiA.hashPhone(phone)).toBe(piiA.hashPhone("+221771234567"));
    expect(
      createPii({ encryptionKey: keyA, hashKey: newKey() }).hashPhone(phone),
    ).not.toBe(piiA.hashPhone(phone));
    expect(() => piiA.hashPhone("771234567")).toThrow(/normalizePhone/);
    expect(() => piiA.hashPhone("+221012345678")).toThrow(/normalizePhone/);
  });
});

/** Commande chiffrée avec `pii`, sur la première zone de livraison. */
async function orderValues(
  tx: Db,
  pii: ReturnType<typeof createPii>,
  phone: string,
  key: string,
) {
  const [zone] = await tx.select().from(deliveryZones).limit(1);
  const e164 = normalizePhone(phone)!;
  return {
    customerNameEnc: pii.encryptPii("Client Test"),
    phoneEnc: pii.encryptPii(e164),
    phoneHash: pii.hashPhone(e164),
    addressEnc: pii.encryptPii("Adresse test, Dakar"),
    zoneId: zone!.id,
    subtotalFcfa: 10000,
    deliveryFeeFcfa: zone!.feeFcfa,
    totalFcfa: 10000 + zone!.feeFcfa,
    paymentMethod: "cash_on_delivery" as const,
    idempotencyKey: key,
  };
}

describe("données personnelles en base (#396)", () => {
  it("PII-8 aucune donnée en clair dans orders, recherche par phone_hash", async () => {
    await inRollback(async (tx) => {
      await tx
        .insert(orders)
        .values([
          await orderValues(tx, piiA, "77 123 45 67", "pii-8-a"),
          await orderValues(tx, piiA, "78 000 00 01", "pii-8-b"),
        ]);
      const raw = await tx.execute(sql`select * from orders`);
      const dump = JSON.stringify(raw.rows);
      for (const clear of ["Client Test", "Adresse test", "771234567"])
        expect(dump).not.toContain(clear);

      const found = await tx
        .select()
        .from(orders)
        .where(
          eq(
            orders.phoneHash,
            piiA.hashPhone(normalizePhone("+221771234567")!),
          ),
        );
      expect(found.map((o) => o.idempotencyKey)).toEqual(["pii-8-a"]);
      expect(piiA.decryptPii(found[0]!.phoneEnc)).toBe("+221771234567");
    });
  });

  it("PII-9 rotation de clé sur 1 000 commandes, par lots de 500, lignes purgées intactes", async () => {
    await inRollback(async (tx) => {
      const one = await orderValues(tx, piiA, "77 123 45 67", "x");
      await tx.insert(orders).values([
        ...Array.from({ length: 1000 }, (_, i) => ({
          ...one,
          customerNameEnc: piiA.encryptPii(`Client ${i}`),
          idempotencyKey: `pii-9-${i}`,
        })),
        {
          ...one,
          customerNameEnc: PURGED,
          phoneEnc: PURGED,
          phoneHash: PURGED,
          addressEnc: PURGED,
          idempotencyKey: "pii-9-purgee",
        },
      ]);
      const rotating = createPii({
        encryptionKey: keyB,
        previousEncryptionKey: keyA,
        hashKey,
      });
      expect(await rotatePiiKey(tx, rotating)).toBe(1001);

      const onlyB = createPii({ encryptionKey: keyB, hashKey });
      const all = await tx.select().from(orders);
      const purged = all.find((r) => r.idempotencyKey === "pii-9-purgee")!;
      expect(purged.customerNameEnc).toBe(PURGED);
      expect(purged.addressEnc).toBe(PURGED);
      const rows = all.filter((r) => r !== purged);
      expect(rows).toHaveLength(1000);
      for (const r of rows) {
        expect(onlyB.decryptPii(r.customerNameEnc)).toMatch(/^Client \d+$/);
        expect(onlyB.decryptPii(r.phoneEnc)).toBe("+221771234567");
        expect(() => piiA.decryptPii(r.addressEnc)).toThrow();
      }
    });
  }, 60_000);

  it("PII-10 purge les clients inactifs depuis 24 mois, garde montants et clients actifs", async () => {
    await inRollback(async (tx) => {
      const old = sql`now() - interval '25 months'`;
      const [inactive] = await tx
        .insert(orders)
        .values({
          ...(await orderValues(tx, piiA, "77 111 11 11", "pii-10-a")),
          createdAt: old,
        })
        .returning();
      await tx.insert(orders).values([
        {
          ...(await orderValues(tx, piiA, "77 222 22 22", "pii-10-b")),
          createdAt: old,
        },
        await orderValues(tx, piiA, "77 222 22 22", "pii-10-c"),
      ]);

      expect(await purgePii(tx)).toBe(1);
      const rows = await tx.select().from(orders);
      const byKey = Object.fromEntries(rows.map((r) => [r.idempotencyKey, r]));
      expect(byKey["pii-10-a"]).toMatchObject({
        customerNameEnc: PURGED,
        phoneEnc: PURGED,
        phoneHash: PURGED,
        addressEnc: PURGED,
        totalFcfa: inactive!.totalFcfa,
      });
      expect(piiA.decryptPii(byKey["pii-10-a"]!.phoneEnc)).toBe(PURGED);
      for (const k of ["pii-10-b", "pii-10-c"])
        expect(piiA.decryptPii(byKey[k]!.phoneEnc)).toBe("+221772222222");
      expect(await purgePii(tx)).toBe(0);
    });
  });
});
