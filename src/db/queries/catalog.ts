import { and, asc, desc, eq } from "drizzle-orm";
import type { Db } from "../connect";
import { categories, products, universes } from "../schema";

// Requêtes de lecture partagées par les deux développeurs (contrat commun).
// Elles reçoivent le client en paramètre : `db` de "@/db" dans l'app, un client de test ailleurs.

export async function listUniverses(db: Db) {
  return db.query.universes.findMany({
    where: eq(universes.active, true),
    orderBy: asc(universes.position),
  });
}

export async function listCategories(db: Db, universeSlug: string) {
  return db
    .select({
      id: categories.id,
      slug: categories.slug,
      name: categories.name,
      parentId: categories.parentId,
    })
    .from(categories)
    .innerJoin(universes, eq(universes.id, categories.universeId))
    .where(and(eq(universes.slug, universeSlug), eq(categories.active, true)))
    .orderBy(asc(categories.position));
}

export async function listPublishedProducts(
  db: Db,
  filter: { universeSlug: string; categorySlug?: string },
) {
  return db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      priceFcfa: products.priceFcfa,
      compareAtPriceFcfa: products.compareAtPriceFcfa,
      isNew: products.isNew,
      categorySlug: categories.slug,
    })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .innerJoin(universes, eq(universes.id, categories.universeId))
    .where(
      and(
        eq(products.published, true),
        eq(universes.slug, filter.universeSlug),
        filter.categorySlug
          ? eq(categories.slug, filter.categorySlug)
          : undefined,
      ),
    )
    .orderBy(desc(products.createdAt), asc(products.id));
}

/** Fiche produit publiée avec photos, variantes (couleur, taille, stock) et guide des tailles. */
export async function getProductBySlug(db: Db, slug: string) {
  return db.query.products.findFirst({
    where: and(eq(products.slug, slug), eq(products.published, true)),
    with: {
      images: { orderBy: (i, { asc }) => asc(i.position) },
      variants: { with: { color: true, size: true } },
      category: { with: { universe: true, sizeGuide: true } },
    },
  });
}

export type ProductDetail = NonNullable<
  Awaited<ReturnType<typeof getProductBySlug>>
>;
