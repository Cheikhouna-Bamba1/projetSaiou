import { eq, sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { connect, type Db } from "@/db/connect";
import { auditLog } from "@/db/schema";
import { env } from "@/env";
import { audit, canonicalJson } from "@/server/security/audit";
import { verifyAuditChain } from "../../scripts/verify-audit-chain";
import { db, inRollback, pgErrorCode } from "../db/helpers";

// Rôle propriétaire (app_migrator) : seul capable de désactiver les triggers.
const migrator = connect(env.MIGRATION_DATABASE_URL!);
afterAll(() => migrator.pool.end());

class Rollback extends Error {}
async function asMigratorInRollback(fn: (tx: Db) => Promise<void>) {
  await migrator.db
    .transaction(async (tx) => {
      await fn(tx as unknown as Db);
      throw new Rollback();
    })
    .catch((e: unknown) => {
      if (!(e instanceof Rollback)) throw e;
    });
}

async function head(tx: Db) {
  const [row] = await tx
    .select({ id: auditLog.id, hash: auditLog.hash })
    .from(auditLog)
    .orderBy(sql`id desc`)
    .limit(1);
  return row!;
}

describe("journal d'audit (#397)", () => {
  it("AUD-1 app_rw n'a que SELECT et INSERT sur audit_log", async () => {
    const { rows } = await db.execute(sql`
      select p, has_table_privilege('app_rw', 'audit_log', p) as granted
      from unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE']) as p`);
    expect(Object.fromEntries(rows.map((r) => [r.p, r.granted]))).toEqual({
      SELECT: true,
      INSERT: true,
      UPDATE: false,
      DELETE: false,
      TRUNCATE: false,
    });
    expect(
      await pgErrorCode(db.execute(sql`update audit_log set action = 'x'`)),
    ).toBe("42501");
  });

  it("AUD-2 les triggers refusent UPDATE, DELETE et TRUNCATE même au propriétaire", async () => {
    for (const q of [
      sql`update audit_log set action = 'x'`,
      sql`delete from audit_log`,
      sql`truncate audit_log`,
    ])
      await asMigratorInRollback(async (tx) => {
        await audit(tx, "test.trigger", { actorType: "system" });
        await expect(tx.execute(q)).rejects.toMatchObject({
          cause: { message: expect.stringMatching(/ajout seul/) },
        });
      });
  });

  it("AUD-3 chaîne valide après des ajouts, première ligne chaînée à 64 zéros", async () => {
    await inRollback(async (tx) => {
      for (const action of [
        "stock.ajuster",
        "commande.statut",
        "client.consulter",
      ])
        await audit(tx, action, {
          actorType: "admin",
          actorId: "admin-1",
          target: "commande:DD-2026-000001",
          meta: {
            b: 2,
            montant: 12500.5,
            a: { zz: 1, y: [3, { d: 1, cc: "é" }] },
          },
        });
      const result = await verifyAuditChain(tx, { batchSize: 2 });
      expect(result).toMatchObject({ ok: true });
      expect(result.count).toBeGreaterThanOrEqual(3);
      const [first] = await tx
        .select()
        .from(auditLog)
        .orderBy(auditLog.id)
        .limit(1);
      expect(first!.prevHash).toBe("0".repeat(64));
    });
  });

  it("AUD-4 une ligne modifiée ou supprimée au milieu (triggers désactivés) rompt la chaîne", async () => {
    for (const tamper of [
      (id: number) =>
        sql`update audit_log set meta = '{"montant": 1}' where id = ${id}`,
      (id: number) => sql`delete from audit_log where id = ${id}`,
    ])
      await asMigratorInRollback(async (tx) => {
        await audit(tx, "remise.argent", {
          actorType: "admin",
          meta: { montant: 5000 },
        });
        const target = (await head(tx)).id;
        await audit(tx, "remise.argent", {
          actorType: "admin",
          meta: { montant: 7000 },
        });
        expect((await verifyAuditChain(tx)).ok).toBe(true);

        await tx.execute(
          sql`alter table audit_log disable trigger audit_log_ajout_seul_lignes`,
        );
        await tx.execute(tamper(target));
        expect(await verifyAuditChain(tx)).toMatchObject({ ok: false });
      });
  });

  it("AUD-5 une fin de chaîne supprimée est détectée grâce à l'ancre gardée hors base", async () => {
    await asMigratorInRollback(async (tx) => {
      await audit(tx, "stock.ajuster", { actorType: "admin" });
      const anchor = await verifyAuditChain(tx);
      expect(anchor.ok).toBe(true);
      const expected = anchor.ok ? anchor.head! : "";
      expect(expected).toMatch(/^\d+:[0-9a-f]{64}$/);
      expect(await verifyAuditChain(tx, { expect: expected })).toMatchObject({
        ok: true,
      });

      await tx.execute(
        sql`alter table audit_log disable trigger audit_log_ajout_seul_lignes`,
      );
      await tx.execute(
        sql`delete from audit_log where id = ${(await head(tx)).id}`,
      );
      expect((await verifyAuditChain(tx)).ok).toBe(true); // préfixe encore cohérent
      expect(await verifyAuditChain(tx, { expect: expected })).toMatchObject({
        ok: false,
        reason: expect.stringMatching(/ancre/),
      });
    });
  });

  it("AUD-6 un INSERT direct hors chaîne est refusé ; l'id est imposé par la séquence", async () => {
    await inRollback(async (tx) => {
      await audit(tx, "test.chaine", { actorType: "system" });
      const forged =
        tx.execute(sql`insert into audit_log (at, action, actor_type, prev_hash, hash)
        values (now(), 'x', 'system', ${"0".repeat(64)}, ${"a".repeat(64)})`);
      await expect(forged).rejects.toMatchObject({
        cause: { message: expect.stringMatching(/prev_hash/) },
      });
    });
    await inRollback(async (tx) => {
      await audit(tx, "test.chaine", { actorType: "system" });
      const last = await head(tx);
      const badHash =
        tx.execute(sql`insert into audit_log (at, action, actor_type, prev_hash, hash)
        values (now(), 'x', 'system', ${last.hash}, ${"pas-une-empreinte"})`);
      await expect(badHash).rejects.toMatchObject({
        cause: { message: expect.stringMatching(/hash mal formé/) },
      });
    });
    await inRollback(async (tx) => {
      await audit(tx, "test.chaine", { actorType: "system" });
      const last = await head(tx);
      await tx.execute(sql`insert into audit_log (id, at, action, actor_type, prev_hash, hash)
        overriding system value values (9007199254740000, now(), 'x', 'system', ${last.hash}, ${"b".repeat(64)})`);
      expect((await head(tx)).id).toBeLessThan(9007199254740000);
    });
  });

  it("AUD-7 50 ajouts concurrents gardent une chaîne valide", async () => {
    // Écritures réelles (ajout seul : impossible à annuler) ; actions de test reconnaissables.
    await Promise.all(
      Array.from({ length: 50 }, (_, i) =>
        audit(db, "test.concurrence", { actorType: "system", meta: { i } }),
      ),
    );
    const rows = await db
      .select({ id: auditLog.id })
      .from(auditLog)
      .where(eq(auditLog.action, "test.concurrence"));
    expect(rows.length).toBeGreaterThanOrEqual(50);
    expect(await verifyAuditChain(db)).toMatchObject({ ok: true });
  }, 30_000);

  it("AUD-8 refuse une donnée personnelle (clé, valeur, cible, IP) ; JSON canonique stable", async () => {
    for (const data of [
      { meta: { phone: "x" } },
      { meta: { client: { adresse: "Médina" } } },
      { meta: { nomComplet: "x" } },
      { meta: { note: "rappeler le 77 123 45 67" } },
      { meta: { note: "ecrire a client@exemple.sn" } },
      { meta: { lignes: ["+221771234567"] } },
      { meta: { note: "00221771234567" } },
      { meta: { note: "tel771234567" } },
      { meta: { x: 771234567 } },
      { target: "client:+221771234567" },
      { actorId: "client@exemple.sn" },
      { ipHash: "196.207.10.1" },
    ])
      await expect(
        audit(db, "test.pii", { actorType: "system", ...data }),
      ).rejects.toThrow(/donnée personnelle|empreinte/);
    expect(
      canonicalJson({ b: 1, a: { d: [1, { f: 1, e: 2 }], c: null } }),
    ).toBe('{"a":{"c":null,"d":[1,{"e":2,"f":1}]},"b":1}');
  });

  it("AUD-9 accepte les clés et valeurs légitimes (nombre, hôtel, empreinte, identifiant)", async () => {
    await inRollback(async (tx) => {
      await audit(tx, "test.pii-ok", {
        actorType: "admin",
        actorId: "admin-1",
        target: "commande:DD-2026-000123",
        ipHash: "f".repeat(64),
        meta: {
          nombreArticles: 3,
          hotelId: 12,
          filename: "export.csv",
          phoneHash: "a".repeat(64),
          clientId: 42,
          montantFcfa: 125000,
        },
      });
      expect(await verifyAuditChain(tx)).toMatchObject({ ok: true });
    });
  });
});
