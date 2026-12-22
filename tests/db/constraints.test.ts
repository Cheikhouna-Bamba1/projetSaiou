import { eq, sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import {
  categories,
  deliveryZones,
  orders,
  productVariants,
  promoCodes,
} from "@/db/schema";
import type { Db } from "@/db/connect";
import { db, inRollback, pgErrorCode } from "./helpers";

async function firstVariant() {
  const [v] = await db.select().from(productVariants).limit(1);
  if (!v) throw new Error("Base vide : lancer npm run db:reset");
  return v;
}

/** Code d'erreur d'une écriture faite dans une transaction toujours annulée. */
async function codeInRollback(write: (tx: Db) => Promise<unknown>) {
  let code: string | undefined;
  await inRollback(async (tx) => {
    code = await pgErrorCode(write(tx));
  });
  return code;
}

describe("contraintes du schéma (#358)", () => {
  it("DB-1 refuse un stock négatif", async () => {
    const v = await firstVariant();
    const code = await codeInRollback((tx) =>
      tx
        .update(productVariants)
        .set({ stock: -1 })
        .where(eq(productVariants.id, v.id)),
    );
    expect(code).toBe("23514");
  });

  it("DB-2 refuse une variante couleur × taille en double", async () => {
    const { productId, colorId, sizeId, sku } = await firstVariant();
    const code = await codeInRollback((tx) =>
      tx
        .insert(productVariants)
        .values({ productId, colorId, sizeId, sku: `${sku}-DOUBLON` }),
    );
    expect(code).toBe("23505");
  });

  it("DB-3 refuse de supprimer une catégorie qui contient des produits", async () => {
    const v = await firstVariant();
    const code = await codeInRollback((tx) =>
      tx
        .delete(categories)
        .where(
          eq(
            categories.id,
            sql`(select category_id from products where id = ${v.productId})`,
          ),
        ),
    );
    expect(code).toBe("23001"); // restrict_violation (ON DELETE RESTRICT)
  });

  it("DB-10 refuse une remise supérieure au sous-total", async () => {
    const [zone] = await db.select().from(deliveryZones).limit(1);
    const code = await codeInRollback((tx) =>
      tx.insert(orders).values({
        // Colonnes chiffrées (#396) : le contenu n'importe pas ici.
        customerNameEnc: "chiffre-test",
        phoneEnc: "chiffre-test",
        phoneHash: "empreinte-test",
        addressEnc: "chiffre-test",
        zoneId: zone!.id,
        subtotalFcfa: 5000,
        discountFcfa: 6000,
        deliveryFeeFcfa: 1000,
        totalFcfa: 0,
        paymentMethod: "cash_on_delivery",
        idempotencyKey: "test-remise",
      }),
    );
    expect(code).toBe("23514");
  });

  it("DB-5 numérote la commande DD-AAAA-000NNN et tire un jeton de suivi aléatoire", async () => {
    await inRollback(async (tx) => {
      const [zone] = await tx.select().from(deliveryZones).limit(1);
      const base = {
        // Colonnes chiffrées (#396) : le contenu n'importe pas ici.
        customerNameEnc: "chiffre-test",
        phoneEnc: "chiffre-test",
        phoneHash: "empreinte-test",
        addressEnc: "chiffre-test",
        zoneId: zone!.id,
        subtotalFcfa: 10000,
        deliveryFeeFcfa: zone!.feeFcfa,
        totalFcfa: 10000 + zone!.feeFcfa,
        paymentMethod: "cash_on_delivery" as const,
      };
      const [a, b] = await tx
        .insert(orders)
        .values([
          { ...base, idempotencyKey: "test-a" },
          { ...base, idempotencyKey: "test-b" },
        ])
        .returning();
      const year = new Date().getFullYear();
      expect(a!.number).toMatch(new RegExp(`^DD-${year}-\\d{6}$`));
      expect(a!.number).not.toBe(b!.number);
      expect(a!.trackingToken).toMatch(/^[\w-]{43}$/); // 32 octets en base64url
      expect(a!.trackingToken).not.toBe(b!.trackingToken);
    });
  });

  it("DB-7 refuse un code promo identique à la casse près", async () => {
    await inRollback(async (tx) => {
      await tx
        .insert(promoCodes)
        .values({ code: "TABASKI", type: "percent", value: 10 });
      const code = await pgErrorCode(
        tx
          .insert(promoCodes)
          .values({ code: "tabaski", type: "percent", value: 10 }),
      );
      expect(code).toBe("23505");
    });
  });

  it("DB-6 l'application (app_rw) ne peut pas modifier la structure", async () => {
    const code = await pgErrorCode(
      db.execute(sql`create table intrusion (id int)`),
    );
    expect(code).toBe("42501");
  });
});
