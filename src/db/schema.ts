import { randomBytes } from "node:crypto";
import { relations, sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgSequence,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  unique,
} from "drizzle-orm/pg-core";

// Montants : FCFA entiers (STD-1). Les listes métier sont des données (#358).

const id = () => integer().primaryKey().generatedAlwaysAsIdentity();
const createdAt = () =>
  timestamp({ withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

// ---------- Référentiels ----------

export const universes = pgTable("universes", {
  id: id(),
  slug: text().notNull().unique(),
  name: text().notNull(),
  position: integer().notNull().default(0),
  active: boolean().notNull().default(true),
});

export const sizeScales = pgTable("size_scales", {
  id: id(),
  slug: text().notNull().unique(),
  name: text().notNull(),
});

export const sizes = pgTable(
  "sizes",
  {
    id: id(),
    scaleId: integer()
      .notNull()
      .references(() => sizeScales.id, { onDelete: "restrict" }),
    label: text().notNull(),
    position: integer().notNull().default(0),
  },
  (t) => [unique().on(t.scaleId, t.label)],
);

export const categories = pgTable(
  "categories",
  {
    id: id(),
    universeId: integer()
      .notNull()
      .references(() => universes.id, { onDelete: "restrict" }),
    parentId: integer().references((): AnyPgColumn => categories.id, {
      onDelete: "restrict",
    }),
    slug: text().notNull(),
    name: text().notNull(),
    sizeScaleId: integer()
      .notNull()
      .references(() => sizeScales.id, { onDelete: "restrict" }),
    position: integer().notNull().default(0),
    active: boolean().notNull().default(true),
  },
  (t) => [unique().on(t.universeId, t.slug)],
);

export const colors = pgTable(
  "colors",
  {
    id: id(),
    name: text().notNull().unique(),
    hex: text().notNull(),
  },
  (t) => [check("colors_hex_format", sql`${t.hex} ~ '^#[0-9a-fA-F]{6}$'`)],
);

/** Tableau du guide des tailles : en-têtes puis lignes (ex. Taille | Poitrine | Taille). */
export type SizeGuideTable = { columns: string[]; rows: string[][] };

export const sizeGuides = pgTable("size_guides", {
  id: id(),
  categoryId: integer()
    .notNull()
    .unique()
    .references(() => categories.id, { onDelete: "cascade" }),
  content: jsonb().$type<SizeGuideTable>().notNull(),
});

export const deliveryZones = pgTable(
  "delivery_zones",
  {
    id: id(),
    name: text().notNull().unique(),
    feeFcfa: integer().notNull(),
    delay: text().notNull(),
    active: boolean().notNull().default(true),
  },
  (t) => [check("delivery_zones_fee_positive", sql`${t.feeFcfa} >= 0`)],
);

export const settings = pgTable("settings", {
  key: text().primaryKey(),
  value: text().notNull(),
});

// ---------- Catalogue ----------

export const products = pgTable(
  "products",
  {
    id: id(),
    categoryId: integer()
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    name: text().notNull(),
    slug: text().notNull().unique(),
    description: text().notNull().default(""),
    priceFcfa: integer().notNull(),
    compareAtPriceFcfa: integer(),
    published: boolean().notNull().default(false),
    isNew: boolean().notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index().on(t.categoryId),
    check("products_price_positive", sql`${t.priceFcfa} > 0`),
    check(
      "products_compare_at_above_price",
      sql`${t.compareAtPriceFcfa} IS NULL OR ${t.compareAtPriceFcfa} > ${t.priceFcfa}`,
    ),
  ],
);

export const productImages = pgTable(
  "product_images",
  {
    id: id(),
    productId: integer()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    cloudinaryPublicId: text().notNull(),
    alt: text().notNull(),
    position: integer().notNull().default(0),
  },
  (t) => [index().on(t.productId)],
);

export const productVariants = pgTable(
  "product_variants",
  {
    id: id(),
    productId: integer()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    colorId: integer()
      .notNull()
      .references(() => colors.id, { onDelete: "restrict" }),
    sizeId: integer()
      .notNull()
      .references(() => sizes.id, { onDelete: "restrict" }),
    sku: text().notNull().unique(),
    stock: integer().notNull().default(0),
  },
  (t) => [
    unique().on(t.productId, t.colorId, t.sizeId),
    index().on(t.colorId),
    index().on(t.sizeId),
    check("product_variants_stock_non_negative", sql`${t.stock} >= 0`),
  ],
);

// ---------- Ventes ----------

export const paymentMethod = pgEnum("payment_method", [
  "cash_on_delivery",
  "paydunya",
]);
export const paymentStatus = pgEnum("payment_status", [
  "pending",
  "paid",
  "failed",
  "cancelled",
]);
export const orderStatus = pgEnum("order_status", [
  "new",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
]);
export const promoType = pgEnum("promo_type", ["percent", "fixed"]);
export const stockReason = pgEnum("stock_reason", [
  "order",
  "cancellation",
  "return",
  "adjustment",
  "import",
]);

export const orderNumberSeq = pgSequence("order_number_seq");

/** Jeton de suivi : 32 octets aléatoires, jamais déduit de l'ID. */
export const newTrackingToken = () => randomBytes(32).toString("base64url");

export const promoCodes = pgTable(
  "promo_codes",
  {
    id: id(),
    code: text().notNull(),
    type: promoType().notNull(),
    value: integer().notNull(),
    minOrderFcfa: integer().notNull().default(0),
    startsAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    endsAt: timestamp({ withTimezone: true }),
    maxUses: integer(),
    usedCount: integer().notNull().default(0),
  },
  (t) => [
    uniqueIndex("promo_codes_code_lower_unique").on(sql`lower(${t.code})`),
    check("promo_codes_value_positive", sql`${t.value} > 0`),
    check(
      "promo_codes_percent_max",
      sql`${t.type} <> 'percent' OR ${t.value} <= 100`,
    ),
    check("promo_codes_used_count", sql`${t.usedCount} >= 0`),
    check(
      "promo_codes_max_uses",
      sql`${t.maxUses} IS NULL OR (${t.maxUses} > 0 AND ${t.usedCount} <= ${t.maxUses})`,
    ),
    check(
      "promo_codes_period",
      sql`${t.endsAt} IS NULL OR ${t.endsAt} > ${t.startsAt}`,
    ),
  ],
);

export const orders = pgTable(
  "orders",
  {
    id: id(),
    // Numéro lisible : DD-2026-000123.
    number: text()
      .notNull()
      .unique()
      .default(
        sql`'DD-' || extract(year from now())::int || '-' || lpad(nextval('order_number_seq')::text, 6, '0')`,
      ),
    trackingToken: text().notNull().unique().$defaultFn(newTrackingToken),
    // Données personnelles chiffrées par src/server/security/pii.ts (encryptPii) ;
    // phone_hash = hashPhone(normalizePhone(...)) pour la recherche par téléphone.
    customerNameEnc: text().notNull(),
    phoneEnc: text().notNull(),
    phoneHash: text().notNull(),
    addressEnc: text().notNull(),
    zoneId: integer()
      .notNull()
      .references(() => deliveryZones.id, { onDelete: "restrict" }),
    promoCodeId: integer().references(() => promoCodes.id, {
      onDelete: "restrict",
    }),
    subtotalFcfa: integer().notNull(),
    discountFcfa: integer().notNull().default(0),
    deliveryFeeFcfa: integer().notNull(),
    totalFcfa: integer().notNull(),
    paymentMethod: paymentMethod().notNull(),
    paymentStatus: paymentStatus().notNull().default("pending"),
    status: orderStatus().notNull().default("new"),
    idempotencyKey: text().notNull().unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index().on(t.phoneHash),
    index().on(t.status),
    check(
      "orders_amounts_non_negative",
      sql`${t.subtotalFcfa} >= 0 AND ${t.discountFcfa} >= 0 AND ${t.deliveryFeeFcfa} >= 0`,
    ),
    check(
      "orders_discount_within_subtotal",
      sql`${t.discountFcfa} <= ${t.subtotalFcfa}`,
    ),
    check(
      "orders_total_consistent",
      sql`${t.totalFcfa} = ${t.subtotalFcfa} - ${t.discountFcfa} + ${t.deliveryFeeFcfa}`,
    ),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: id(),
    orderId: integer()
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    variantId: integer()
      .notNull()
      .references(() => productVariants.id, { onDelete: "restrict" }),
    // Valeurs figées au moment de la commande.
    productName: text().notNull(),
    colorName: text().notNull(),
    sizeLabel: text().notNull(),
    unitPriceFcfa: integer().notNull(),
    quantity: integer().notNull(),
  },
  (t) => [
    index().on(t.orderId),
    index().on(t.variantId),
    check("order_items_quantity_positive", sql`${t.quantity} > 0`),
    check("order_items_price_non_negative", sql`${t.unitPriceFcfa} >= 0`),
  ],
);

export const orderStatusHistory = pgTable(
  "order_status_history",
  {
    id: id(),
    orderId: integer()
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    status: orderStatus().notNull(),
    note: text(),
    author: text(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.orderId)],
);

export const payments = pgTable(
  "payments",
  {
    id: id(),
    orderId: integer()
      .notNull()
      .references(() => orders.id, { onDelete: "restrict" }),
    provider: text().notNull(),
    invoiceToken: text().notNull().unique(),
    amountFcfa: integer().notNull(),
    status: paymentStatus().notNull().default("pending"),
    receivedAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index().on(t.orderId),
    check("payments_amount_positive", sql`${t.amountFcfa} > 0`),
  ],
);

export const stockMovements = pgTable(
  "stock_movements",
  {
    id: id(),
    variantId: integer()
      .notNull()
      .references(() => productVariants.id, { onDelete: "restrict" }),
    delta: integer().notNull(),
    reason: stockReason().notNull(),
    orderId: integer().references(() => orders.id, { onDelete: "restrict" }),
    author: text(),
    createdAt: createdAt(),
  },
  (t) => [
    index().on(t.variantId),
    index().on(t.orderId),
    check("stock_movements_delta_non_zero", sql`${t.delta} <> 0`),
  ],
);

// ---------- Relations (requêtes relationnelles) ----------

export const universesRelations = relations(universes, ({ many }) => ({
  categories: many(categories),
}));

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  universe: one(universes, {
    fields: [categories.universeId],
    references: [universes.id],
  }),
  sizeScale: one(sizeScales, {
    fields: [categories.sizeScaleId],
    references: [sizeScales.id],
  }),
  sizeGuide: one(sizeGuides),
  products: many(products),
}));

export const sizeGuidesRelations = relations(sizeGuides, ({ one }) => ({
  category: one(categories, {
    fields: [sizeGuides.categoryId],
    references: [categories.id],
  }),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  images: many(productImages),
  variants: many(productVariants),
}));

export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, {
    fields: [productImages.productId],
    references: [products.id],
  }),
}));

export const productVariantsRelations = relations(
  productVariants,
  ({ one }) => ({
    product: one(products, {
      fields: [productVariants.productId],
      references: [products.id],
    }),
    color: one(colors, {
      fields: [productVariants.colorId],
      references: [colors.id],
    }),
    size: one(sizes, {
      fields: [productVariants.sizeId],
      references: [sizes.id],
    }),
  }),
);

// ---------- Journal d'audit (#397) ----------
// Ajout seul : trigger anti UPDATE/DELETE/TRUNCATE et droits retirés à app_rw
// (migration 0004, qui vérifie aussi le chaînage à l'insertion). Écriture uniquement par audit() (src/server/security/audit.ts).

export const auditActorType = pgEnum("audit_actor_type", [
  "admin",
  "system",
  "agent",
  "customer",
]);

export const auditLog = pgTable("audit_log", {
  id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  at: timestamp({ withTimezone: true }).notNull(),
  action: text().notNull(),
  actorType: auditActorType().notNull(),
  actorId: text(),
  target: text(),
  // Identifiants ou empreintes seulement : jamais de donnée personnelle en clair.
  meta: jsonb().$type<Record<string, unknown>>(),
  ipHash: text(),
  // hash = sha256(prev_hash + JSON canonique de la ligne) ; 1re ligne : 64 zéros.
  // Unique : deux lignes ne peuvent pas suivre la même (pas de chaîne dédoublée).
  prevHash: text().notNull().unique(),
  hash: text().notNull().unique(),
});
