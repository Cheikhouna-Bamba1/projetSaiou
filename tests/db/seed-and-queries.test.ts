import { sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import {
  getProductBySlug,
  listCategories,
  listPublishedProducts,
} from "@/db/queries/catalog";
import { seed } from "@/db/seed";
import { db } from "./helpers";

const TABLES = [
  "universes",
  "categories",
  "size_scales",
  "sizes",
  "colors",
  "delivery_zones",
  "settings",
  "products",
  "product_variants",
];

async function counts() {
  const result: Record<string, number> = {};
  for (const t of TABLES) {
    const { rows } = await db.execute<{ n: number }>(
      sql`select count(*)::int as n from ${sql.identifier(t)}`,
    );
    result[t] = rows[0]!.n;
  }
  return result;
}

describe("données de départ et requêtes (#358)", () => {
  it("DB-4 le seed est rejouable sans créer de doublon", async () => {
    const before = await counts();
    await seed(db, { demo: true });
    expect(await counts()).toEqual(before);
    expect(before.universes).toBeGreaterThanOrEqual(2);
  });

  it("DB-8 liste les catégories et produits d'un univers", async () => {
    const femme = await listCategories(db, "femme");
    expect(femme.map((c) => c.slug)).toContain("robes");
    expect(femme.map((c) => c.slug)).not.toContain("mocassins");

    const homme = await listPublishedProducts(db, { universeSlug: "homme" });
    expect(homme.map((p) => p.slug)).toEqual(
      expect.arrayContaining(["jean-coupe-droite", "grand-boubou-bazin-brode"]),
    );
    expect(homme.map((p) => p.slug)).not.toContain("robe-wax-evasee");
    const jeans = await listPublishedProducts(db, {
      universeSlug: "homme",
      categorySlug: "jeans",
    });
    expect(jeans.map((p) => p.slug)).toEqual(["jean-coupe-droite"]);
  });

  it("DB-9 charge une fiche produit avec ses variantes couleur × taille", async () => {
    const product = await getProductBySlug(db, "jean-coupe-droite");
    expect(product?.category.universe.slug).toBe("homme");
    expect(product?.variants).toHaveLength(8);
    expect(product?.variants[0]).toMatchObject({
      color: { name: expect.any(String) },
      size: { label: expect.any(String) },
    });
    expect(await getProductBySlug(db, "inexistant")).toBeUndefined();
  });
});
