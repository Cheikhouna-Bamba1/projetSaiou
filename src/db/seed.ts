import { inArray } from "drizzle-orm";
import type { Db } from "./connect";
import {
  categories,
  colors,
  deliveryZones,
  productVariants,
  products,
  settings,
  sizeScales,
  sizes,
  universes,
} from "./schema";

// Données de départ idempotentes (onConflictDoNothing) : rejouable sans doublon.
// Aucune donnée personnelle.

const SCALES = {
  vetements: { name: "Vêtements", labels: ["S", "M", "L", "XL", "XXL"] },
  "pointures-homme": {
    name: "Pointures homme",
    labels: ["39", "40", "41", "42", "43", "44", "45"],
  },
  "pointures-femme": {
    name: "Pointures femme",
    labels: ["36", "37", "38", "39", "40", "41"],
  },
  "taille-unique": { name: "Taille unique", labels: ["TU"] },
} as const;
type ScaleSlug = keyof typeof SCALES;

const CATEGORIES: Record<
  string,
  [slug: string, name: string, scale: ScaleSlug][]
> = {
  homme: [
    ["t-shirts", "T-shirts", "vetements"],
    ["chemises", "Chemises", "vetements"],
    ["pantalons", "Pantalons", "vetements"],
    ["jeans", "Jeans", "vetements"],
    ["tenues-traditionnelles", "Tenues traditionnelles", "vetements"],
    ["baskets", "Baskets", "pointures-homme"],
    ["mocassins", "Mocassins", "pointures-homme"],
    ["sandales", "Sandales", "pointures-homme"],
    ["montres", "Montres", "taille-unique"],
    ["lunettes-photogray", "Lunettes photogray", "taille-unique"],
  ],
  femme: [
    ["robes", "Robes", "vetements"],
    ["hauts", "Hauts", "vetements"],
    ["jupes", "Jupes", "vetements"],
    ["pantalons", "Pantalons", "vetements"],
    ["tenues-traditionnelles", "Tenues traditionnelles", "vetements"],
    ["talons", "Talons", "pointures-femme"],
    ["sandales", "Sandales", "pointures-femme"],
    ["baskets", "Baskets", "pointures-femme"],
    ["sacs", "Sacs", "taille-unique"],
    ["bijoux", "Bijoux", "taille-unique"],
    ["montres", "Montres", "taille-unique"],
    ["lunettes-photogray", "Lunettes photogray", "taille-unique"],
  ],
};

const COLORS: [string, string][] = [
  ["Noir", "#1a1a1a"],
  ["Blanc", "#ffffff"],
  ["Bleu marine", "#1f2a44"],
  ["Beige", "#d8c3a5"],
  ["Rouge", "#b3261e"],
  ["Vert", "#2e6b3f"],
  ["Gris", "#8a8d91"],
  ["Marron", "#6b4226"],
  ["Doré", "#c9a227"],
];

// Frais et délais À CONFIRMER par le PO avant la mise en ligne.
const ZONES: [string, number, string][] = [
  ["Dakar Plateau et Médina", 1500, "24 h"],
  ["Dakar (autres quartiers)", 2000, "24 à 48 h"],
  ["Pikine et Guédiawaye", 2500, "48 h"],
  ["Rufisque", 3000, "48 h"],
  ["Thiès", 3500, "2 à 3 jours"],
  ["Autres régions", 5000, "3 à 5 jours"],
];

const SETTINGS: [string, string][] = [
  ["whatsapp_number", ""],
  ["low_stock_threshold", "3"],
];

type DemoProduct = {
  universe: "homme" | "femme";
  category: string;
  slug: string;
  name: string;
  price: number;
  compareAt?: number;
  isNew?: boolean;
  colors: string[];
  sizes?: string[];
};

const PRODUCTS: DemoProduct[] = [
  {
    universe: "homme",
    category: "chemises",
    slug: "chemise-lin-manches-longues",
    name: "Chemise en lin manches longues",
    price: 15000,
    isNew: true,
    colors: ["Blanc", "Beige"],
    sizes: ["M", "L", "XL"],
  },
  {
    universe: "homme",
    category: "tenues-traditionnelles",
    slug: "grand-boubou-bazin-brode",
    name: "Grand boubou en bazin brodé",
    price: 45000,
    compareAt: 55000,
    colors: ["Bleu marine", "Blanc"],
    sizes: ["L", "XL", "XXL"],
  },
  {
    universe: "homme",
    category: "jeans",
    slug: "jean-coupe-droite",
    name: "Jean coupe droite",
    price: 18000,
    colors: ["Bleu marine", "Noir"],
    sizes: ["S", "M", "L", "XL"],
  },
  {
    universe: "homme",
    category: "t-shirts",
    slug: "t-shirt-coton-col-rond",
    name: "T-shirt coton col rond",
    price: 6500,
    compareAt: 8000,
    isNew: true,
    colors: ["Noir", "Blanc", "Gris"],
    sizes: ["S", "M", "L", "XL"],
  },
  {
    universe: "homme",
    category: "mocassins",
    slug: "mocassins-cuir-souple",
    name: "Mocassins en cuir souple",
    price: 25000,
    colors: ["Marron", "Noir"],
    sizes: ["40", "41", "42", "43", "44"],
  },
  {
    universe: "homme",
    category: "montres",
    slug: "montre-acier-cadran-noir",
    name: "Montre acier cadran noir",
    price: 22000,
    colors: ["Noir"],
  },
  {
    universe: "femme",
    category: "robes",
    slug: "robe-wax-evasee",
    name: "Robe évasée en wax",
    price: 17500,
    isNew: true,
    colors: ["Rouge", "Vert"],
    sizes: ["S", "M", "L"],
  },
  {
    universe: "femme",
    category: "tenues-traditionnelles",
    slug: "taille-basse-bazin",
    name: "Taille basse en bazin",
    price: 38000,
    compareAt: 45000,
    colors: ["Doré", "Blanc"],
    sizes: ["M", "L", "XL"],
  },
  {
    universe: "femme",
    category: "hauts",
    slug: "blouse-fluide-manches-bouffantes",
    name: "Blouse fluide manches bouffantes",
    price: 9500,
    colors: ["Blanc", "Noir"],
    sizes: ["S", "M", "L"],
  },
  {
    universe: "femme",
    category: "talons",
    slug: "escarpins-talon-carre",
    name: "Escarpins à talon carré",
    price: 21000,
    compareAt: 26000,
    colors: ["Noir", "Beige"],
    sizes: ["37", "38", "39", "40"],
  },
  {
    universe: "femme",
    category: "sacs",
    slug: "sac-a-main-cuir-tresse",
    name: "Sac à main en cuir tressé",
    price: 27500,
    isNew: true,
    colors: ["Marron", "Noir"],
  },
  {
    universe: "femme",
    category: "bijoux",
    slug: "collier-perles-dorees",
    name: "Collier de perles dorées",
    price: 8000,
    colors: ["Doré"],
  },
];

/** Élément attendu par le seed ; absent = modifié par l'admin : erreur explicite. */
function must<T>(value: T | undefined, what: string): T {
  if (value === undefined) {
    throw new Error(
      `Seed : ${what} introuvable (modifié ou supprimé dans l'admin ?)`,
    );
  }
  return value;
}

/** SKU stable d'un environnement à l'autre : slug-couleur-taille, sans accents. */
export function sku(slug: string, color: string, size: string) {
  return `${slug}-${color}-${size}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .toUpperCase();
}

/**
 * Référentiels toujours ; catalogue de démonstration seulement si `demo`
 * (jamais en production : il serait publié).
 */
export async function seed(db: Db, { demo }: { demo: boolean }) {
  await db.transaction(async (tx) => {
    await tx
      .insert(universes)
      .values([
        { slug: "homme", name: "Homme", position: 1 },
        { slug: "femme", name: "Femme", position: 2 },
      ])
      .onConflictDoNothing();

    await tx
      .insert(sizeScales)
      .values(
        Object.entries(SCALES).map(([slug, s]) => ({ slug, name: s.name })),
      )
      .onConflictDoNothing();
    const scaleRows = await tx.select().from(sizeScales);
    const scaleId = (slug: string) =>
      must(
        scaleRows.find((s) => s.slug === slug),
        `échelle ${slug}`,
      ).id;

    await tx
      .insert(sizes)
      .values(
        Object.entries(SCALES).flatMap(([slug, s]) =>
          s.labels.map((label, position) => ({
            scaleId: scaleId(slug),
            label,
            position,
          })),
        ),
      )
      .onConflictDoNothing();

    const universeRows = await tx.select().from(universes);
    const universeId = (slug: string) =>
      must(
        universeRows.find((u) => u.slug === slug),
        `univers ${slug}`,
      ).id;
    await tx
      .insert(categories)
      .values(
        Object.entries(CATEGORIES).flatMap(([universe, list]) =>
          list.map(([slug, name, scale], position) => ({
            universeId: universeId(universe),
            slug,
            name,
            sizeScaleId: scaleId(scale),
            position,
          })),
        ),
      )
      .onConflictDoNothing();

    await tx
      .insert(colors)
      .values(COLORS.map(([name, hex]) => ({ name, hex })))
      .onConflictDoNothing();
    await tx
      .insert(deliveryZones)
      .values(ZONES.map(([name, feeFcfa, delay]) => ({ name, feeFcfa, delay })))
      .onConflictDoNothing();
    await tx
      .insert(settings)
      .values(SETTINGS.map(([key, value]) => ({ key, value })))
      .onConflictDoNothing();

    if (!demo) return;

    const categoryRows = await tx.select().from(categories);
    const colorRows = await tx.select().from(colors);
    const sizeRows = await tx.select().from(sizes);

    for (const p of PRODUCTS) {
      const category = must(
        categoryRows.find(
          (c) =>
            c.universeId === universeId(p.universe) && c.slug === p.category,
        ),
        `catégorie ${p.universe}/${p.category}`,
      );
      await tx
        .insert(products)
        .values({
          categoryId: category.id,
          name: p.name,
          slug: p.slug,
          description: `${p.name} — article de démonstration.`,
          priceFcfa: p.price,
          compareAtPriceFcfa: p.compareAt ?? null,
          published: true,
          isNew: p.isNew ?? false,
        })
        .onConflictDoNothing();
    }

    const productRows = await tx
      .select()
      .from(products)
      .where(
        inArray(
          products.slug,
          PRODUCTS.map((p) => p.slug),
        ),
      );

    for (const p of PRODUCTS) {
      const product = must(
        productRows.find((r) => r.slug === p.slug),
        `produit ${p.slug}`,
      );
      const category = must(
        categoryRows.find((c) => c.id === product.categoryId),
        `catégorie du produit ${p.slug}`,
      );
      const labels = p.sizes ?? ["TU"];
      const variants = p.colors.flatMap((colorName, ci) =>
        labels.map((label, si) => {
          const size = must(
            sizeRows.find(
              (s) => s.scaleId === category.sizeScaleId && s.label === label,
            ),
            `taille ${label} de ${p.slug}`,
          );
          const color = must(
            colorRows.find((c) => c.name === colorName),
            `couleur ${colorName}`,
          );
          return {
            productId: product.id,
            colorId: color.id,
            sizeId: size.id,
            sku: sku(p.slug, colorName, label),
            stock: ((ci + 1) * 3 + si * 2) % 12, // quelques variantes à 0 = épuisées
          };
        }),
      );
      await tx.insert(productVariants).values(variants).onConflictDoNothing();
    }
  });
}
