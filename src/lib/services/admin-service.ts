import crypto from "node:crypto";
import type {
  AdminRole,
  AdminUser,
  Category,
  ContactMessage,
  CustomerSummary,
  DeliveryZone,
  HomeBanner,
  Order,
  Product,
  ProductVariant,
  PromoCode,
  ReturnRequest,
  SiteContentPage,
  SizeGuide,
  SizeGuideRow,
  StoreSettings,
  Universe,
} from "@/lib/domain/types";
import {
  findVariantWithProduct,
  getStore,
  recordStockMovement,
  releaseStockAtomically,
} from "@/lib/store/memory-store";
import { notificationAdapter } from "@/lib/adapters/notifications";
import { normalizePhone } from "@/lib/services/order-service";

export interface UpsertProductInput {
  id?: string;
  name: string;
  description: string;
  universe: Universe;
  categorySlug: string;
  priceFcfa: number;
  compareAtPriceFcfa?: number;
  published: boolean;
  isNew: boolean;
  imageUrl?: string;
  variants: Array<{
    id?: string;
    color: string;
    size: string;
    stock: number;
    sku: string;
  }>;
}

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function upsertAdminProduct(input: UpsertProductInput): Product {
  if (!input.name.trim() || input.priceFcfa <= 0) {
    throw new Error("Nom du produit et prix positif requis");
  }
  if (!input.variants.length) {
    throw new Error("Ajoutez au moins une variante couleur/taille");
  }

  const store = getStore();
  const productId = input.id ?? `prod_${crypto.randomUUID().slice(0, 8)}`;
  const existing = store.products.find((p) => p.id === productId);
  const baseSlug = slugify(input.name) || productId;

  const variants: ProductVariant[] = input.variants.map((v, idx) => {
    const stock = Math.max(0, Math.floor(v.stock));
    const variantId = v.id ?? `var_${productId}_${idx}_${Date.now()}`;
    const prevVariant = existing?.variants.find((ev) => ev.id === variantId);
    const delta = prevVariant ? stock - prevVariant.stock : stock;

    if (delta !== 0) {
      recordStockMovement({
        variantId,
        sku: v.sku.trim() || `SKU-${idx + 1}`,
        productName: `${input.name.trim()} (${v.color.trim()} ${v.size.trim()})`,
        delta,
        reason: prevVariant ? "inventaire" : "creation",
        note: prevVariant ? "Ajustement back-office" : "Création produit",
      });
    }

    return {
      id: variantId,
      productId,
      color: v.color.trim(),
      size: v.size.trim(),
      stock,
      sku: v.sku.trim() || `DD-${productId.slice(-4).toUpperCase()}-${idx + 1}`,
    };
  });

  const product: Product = {
    id: productId,
    slug: existing?.slug ?? `${baseSlug}-${productId.slice(-4)}`,
    name: input.name.trim(),
    description: input.description.trim() || "Création Dakar Dress.",
    universe: input.universe,
    categorySlug: input.categorySlug,
    priceFcfa: Math.round(input.priceFcfa),
    compareAtPriceFcfa:
      input.compareAtPriceFcfa && input.compareAtPriceFcfa > input.priceFcfa
        ? Math.round(input.compareAtPriceFcfa)
        : undefined,
    published: input.published,
    isNew: input.isNew,
    imageUrl:
      input.imageUrl?.trim() ||
      existing?.imageUrl ||
      (input.universe === "homme"
        ? "/images/placeholder-homme-1.svg"
        : "/images/placeholder-femme-1.svg"),
    galleryUrls: existing?.galleryUrls,
    variants,
  };

  if (existing) {
    const index = store.products.findIndex((p) => p.id === productId);
    store.products[index] = product;
  } else {
    store.products.unshift(product);
  }

  return product;
}

export function setProductPublished(productId: string, published: boolean): Product {
  const store = getStore();
  const product = store.products.find((p) => p.id === productId);
  if (!product) {
    throw new Error("Produit introuvable");
  }
  product.published = published;
  return product;
}

export function upsertSizeGuideRow(input: {
  universe: Universe;
  row: SizeGuideRow;
}): SizeGuide {
  if (!input.row.size.trim()) {
    throw new Error("Taille requise");
  }
  const store = getStore();
  let guide = store.sizeGuides.find((g) => g.universe === input.universe);
  if (!guide) {
    guide = {
      id: `guide-${input.universe}`,
      universe: input.universe,
      title: `Guide des tailles ${input.universe === "homme" ? "Homme" : "Femme"}`,
      rows: [],
    };
    store.sizeGuides.push(guide);
  }
  const sizeKey = input.row.size.trim().toUpperCase();
  const nextRow: SizeGuideRow = {
    size: sizeKey,
    chestCm: input.row.chestCm.trim() || "—",
    waistCm: input.row.waistCm.trim() || "—",
    lengthCm: input.row.lengthCm.trim() || "—",
  };
  const idx = guide.rows.findIndex((r) => r.size.toUpperCase() === sizeKey);
  if (idx >= 0) guide.rows[idx] = nextRow;
  else guide.rows.push(nextRow);
  return guide;
}

export function adjustVariantStock(variantId: string, newStock: number, note?: string): ProductVariant {
  const found = findVariantWithProduct(variantId);
  if (!found) {
    throw new Error("Variante introuvable");
  }
  const target = Math.max(0, Math.floor(newStock));
  const delta = target - found.variant.stock;
  found.variant.stock = target;

  if (delta !== 0) {
    recordStockMovement({
      variantId: found.variant.id,
      sku: found.variant.sku,
      productName: `${found.product.name} (${found.variant.color} ${found.variant.size})`,
      delta,
      reason: "inventaire",
      note: note ?? "Mise à jour inventaire",
    });
  }

  return found.variant;
}

export function exportProductsCsv(): string {
  const store = getStore();
  const header = "product_id,slug,name,universe,category,price_fcfa,published,variant_id,sku,color,size,stock";
  const rows: string[] = [header];

  const escapeCsv = (val: string | number | boolean): string => {
    const text = String(val);
    const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
  };

  for (const p of store.products) {
    for (const v of p.variants) {
      rows.push(
        [
          escapeCsv(p.id),
          escapeCsv(p.slug),
          escapeCsv(p.name),
          escapeCsv(p.universe),
          escapeCsv(p.categorySlug),
          escapeCsv(p.priceFcfa),
          escapeCsv(p.published),
          escapeCsv(v.id),
          escapeCsv(v.sku),
          escapeCsv(v.color),
          escapeCsv(v.size),
          escapeCsv(v.stock),
        ].join(","),
      );
    }
  }
  return rows.join("\n");
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

/**
 * Imports products/variants CSV (columns: name,universe,category,price_fcfa,color,size,stock,sku) (#390).
 */
export function importProductsCsv(csvText: string): { created: number; updated: number } {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    throw new Error("Le CSV doit contenir un en-tête et au moins une ligne");
  }
  const headers = parseCsvLine(lines[0] ?? "").map((h) => h.toLowerCase());
  const col = (name: string) => headers.indexOf(name);
  const nameIdx = col("name");
  const universeIdx = col("universe");
  const catIdx = col("category");
  const priceIdx = col("price_fcfa");
  const colorIdx = col("color");
  const sizeIdx = col("size");
  const stockIdx = col("stock");
  const skuIdx = col("sku");

  if (nameIdx < 0 || priceIdx < 0 || stockIdx < 0) {
    throw new Error("Colonnes requises : name, price_fcfa, stock");
  }

  const store = getStore();
  let created = 0;
  let updated = 0;

  for (const rowText of lines.slice(1)) {
    const cells = parseCsvLine(rowText);
    const name = cells[nameIdx] ?? "";
    const price = Number(cells[priceIdx] ?? 0);
    const stock = Math.max(0, Math.floor(Number(cells[stockIdx] ?? 0)));
    const sku = (skuIdx >= 0 ? cells[skuIdx] : "") || `CSV-${Date.now()}`;
    const color = (colorIdx >= 0 ? cells[colorIdx] : "") || "Standard";
    const size = (sizeIdx >= 0 ? cells[sizeIdx] : "") || "M";
    const universe: Universe = cells[universeIdx] === "femme" ? "femme" : "homme";
    const categorySlug =
      (catIdx >= 0 ? cells[catIdx] : "") ||
      (universe === "femme" ? "robes-femme" : "boubous-homme");

    if (!name || price <= 0) continue;

    const existingVariant = store.products
      .flatMap((p) => p.variants)
      .find((v) => v.sku.toLowerCase() === sku.toLowerCase());

    if (existingVariant) {
      adjustVariantStock(existingVariant.id, stock, "Import CSV");
      updated += 1;
    } else {
      upsertAdminProduct({
        name,
        description: "Importé par CSV",
        universe,
        categorySlug,
        priceFcfa: price,
        published: true,
        isNew: true,
        variants: [{ color, size, stock, sku }],
      });
      created += 1;
    }
  }

  return { created, updated };
}

export function upsertCategory(input: { id?: string; name: string; universe: Universe }): Category {
  if (!input.name.trim()) {
    throw new Error("Nom de catégorie requis");
  }
  const store = getStore();
  const slug = `${slugify(input.name)}-${input.universe}`;
  const existing = input.id ? store.categories.find((c) => c.id === input.id) : undefined;
  if (existing) {
    existing.name = input.name.trim();
    existing.universe = input.universe;
    return existing;
  }
  const cat: Category = {
    id: `cat_${crypto.randomUUID().slice(0, 8)}`,
    slug,
    name: input.name.trim(),
    universe: input.universe,
  };
  store.categories.push(cat);
  return cat;
}

export function upsertDeliveryZone(input: {
  id?: string;
  name: string;
  feeFcfa: number;
  active?: boolean;
}): DeliveryZone {
  if (!input.name.trim() || input.feeFcfa < 0) {
    throw new Error("Nom et tarif valides requis");
  }
  const store = getStore();
  const existing = input.id ? store.deliveryZones.find((z) => z.id === input.id) : undefined;
  if (existing) {
    existing.name = input.name.trim();
    existing.feeFcfa = Math.round(input.feeFcfa);
    if (typeof input.active === "boolean") existing.active = input.active;
    return existing;
  }
  const zone: DeliveryZone = {
    id: `zone_${crypto.randomUUID().slice(0, 8)}`,
    name: input.name.trim(),
    feeFcfa: Math.round(input.feeFcfa),
    active: input.active ?? true,
  };
  store.deliveryZones.push(zone);
  return zone;
}

export function upsertPromoCode(input: {
  code: string;
  discountPercent: number;
  minSubtotalFcfa: number;
  active?: boolean;
}): PromoCode {
  const code = input.code.trim().toUpperCase();
  if (!code || input.discountPercent <= 0 || input.discountPercent > 90) {
    throw new Error("Code promo et pourcentage (1-90) requis");
  }
  const store = getStore();
  const existing = store.promoCodes.find((p) => p.code === code);
  if (existing) {
    existing.discountPercent = Math.round(input.discountPercent);
    existing.minSubtotalFcfa = Math.max(0, Math.round(input.minSubtotalFcfa));
    if (typeof input.active === "boolean") existing.active = input.active;
    return existing;
  }
  const promo: PromoCode = {
    code,
    discountPercent: Math.round(input.discountPercent),
    minSubtotalFcfa: Math.max(0, Math.round(input.minSubtotalFcfa)),
    active: input.active ?? true,
  };
  store.promoCodes.push(promo);
  return promo;
}

export function inviteAdminUser(input: {
  email: string;
  name: string;
  role: AdminRole;
}): AdminUser {
  const email = input.email.trim().toLowerCase();
  if (!email.includes("@") || !input.name.trim()) {
    throw new Error("Email et nom valides requis");
  }
  const store = getStore();
  if (store.adminUsers.some((u) => u.email === email)) {
    throw new Error("Un compte existe déjà avec cet email");
  }
  const user: AdminUser = {
    id: `adm_${crypto.randomUUID().slice(0, 8)}`,
    email,
    name: input.name.trim(),
    role: input.role,
    active: true,
    twoFactorEnabled: false,
  };
  store.adminUsers.push(user);
  return user;
}

export function updateAdminUser(
  userId: string,
  patch: { role?: AdminRole; active?: boolean; resetTwoFactor?: boolean },
): AdminUser {
  const store = getStore();
  const user = store.adminUsers.find((u) => u.id === userId);
  if (!user) {
    throw new Error("Compte administrateur introuvable");
  }
  if (patch.role) user.role = patch.role;
  if (typeof patch.active === "boolean") user.active = patch.active;
  if (patch.resetTwoFactor) user.twoFactorEnabled = false;
  return user;
}

export function assignOrderCourier(orderId: string, courierId: string): Order {
  const store = getStore();
  const order = store.orders.find((o) => o.id === orderId);
  if (!order) throw new Error("Commande introuvable");
  const courier = store.couriers.find((c) => c.id === courierId && c.active);
  if (!courier) throw new Error("Livreur introuvable ou inactif");
  order.courierId = courier.id;
  order.history.push({
    status: order.status,
    at: new Date().toISOString(),
    note: `Affectée au livreur ${courier.name}`,
  });
  return order;
}

/**
 * Records COD cash collected by courier & remittance status (#393).
 */
export function recordOrderCodCollection(
  orderId: string,
  collectedFcfa: number,
  remitted: boolean,
): Order {
  const store = getStore();
  const order = store.orders.find((o) => o.id === orderId);
  if (!order) throw new Error("Commande introuvable");
  order.codCollectedFcfa = Math.max(0, Math.round(collectedFcfa));
  order.codRemitted = remitted;
  if (order.codCollectedFcfa >= order.quote.totalFcfa) {
    order.paid = true;
  }
  order.history.push({
    status: order.status,
    at: new Date().toISOString(),
    note: `Encaissement livraison : ${order.codCollectedFcfa} FCFA${remitted ? " (remis)" : ""}`,
  });
  return order;
}

export function createReturnRequest(input: {
  orderNumber: string;
  customerPhone: string;
  variantId: string;
  reason: string;
  desiredAction: "echange_taille" | "remboursement";
  desiredSize?: string;
}): ReturnRequest {
  const store = getStore();
  const order = store.orders.find(
    (o) => o.orderNumber.toUpperCase() === input.orderNumber.trim().toUpperCase(),
  );
  if (!order) {
    throw new Error("Commande introuvable pour ce retour");
  }
  const req: ReturnRequest = {
    id: `ret_${crypto.randomUUID().slice(0, 8)}`,
    orderNumber: order.orderNumber,
    customerPhone: input.customerPhone.trim(),
    variantId: input.variantId,
    reason: input.reason.trim() || "Changement de taille",
    desiredAction: input.desiredAction,
    desiredSize: input.desiredSize?.trim(),
    status: "en_attente",
    createdAt: new Date().toISOString(),
  };
  store.returnRequests.unshift(req);
  return req;
}

export function processReturnRequest(
  returnId: string,
  status: "approuvee" | "refusee" | "terminee",
  restock = false,
): ReturnRequest {
  const store = getStore();
  const req = store.returnRequests.find((r) => r.id === returnId);
  if (!req) throw new Error("Demande de retour introuvable");
  req.status = status;
  if (restock && (status === "approuvee" || status === "terminee")) {
    releaseStockAtomically(
      [{ variantId: req.variantId, quantity: 1 }],
      "retour",
      `Retour ${req.orderNumber}`,
    );
  }
  return req;
}

/**
 * Groups accountless customers by normalized phone with spend totals and notes (#391).
 */
export function listCustomersSummary(): CustomerSummary[] {
  const store = getStore();
  const map = new Map<string, CustomerSummary>();

  for (const order of store.orders) {
    const key = normalizePhone(order.customerPhone);
    if (!key) continue;
    const existing = map.get(key);
    const spend = order.status === "annulee" ? 0 : order.quote.totalFcfa;
    if (!existing) {
      map.set(key, {
        normalizedPhone: key,
        displayPhone: order.customerPhone,
        latestName: order.customerName,
        ordersCount: 1,
        totalSpentFcfa: spend,
        lastOrderAt: order.createdAt,
        notes: store.customerNotes[key] ?? [],
      });
    } else {
      existing.ordersCount += 1;
      existing.totalSpentFcfa += spend;
      if (order.createdAt > existing.lastOrderAt) {
        existing.lastOrderAt = order.createdAt;
        existing.latestName = order.customerName;
      }
    }
  }

  return [...map.values()].sort((a, b) => b.totalSpentFcfa - a.totalSpentFcfa);
}

export function addCustomerNote(phone: string, note: string): string[] {
  const key = normalizePhone(phone);
  if (!key || !note.trim()) {
    throw new Error("Téléphone et note requis");
  }
  const store = getStore();
  const current = store.customerNotes[key] ?? [];
  current.unshift(note.trim());
  store.customerNotes[key] = current;
  return current;
}

export function upsertContentPage(input: {
  slug: string;
  title: string;
  body: string;
}): SiteContentPage {
  const slug = slugify(input.slug);
  if (!slug || !input.title.trim()) {
    throw new Error("Slug et titre requis");
  }
  const store = getStore();
  const now = new Date().toISOString();
  const existing = store.contentPages.find((p) => p.slug === slug);
  if (existing) {
    existing.title = input.title.trim();
    existing.body = input.body.trim();
    existing.updatedAt = now;
    return existing;
  }
  const page: SiteContentPage = {
    slug,
    title: input.title.trim(),
    body: input.body.trim(),
    updatedAt: now,
  };
  store.contentPages.push(page);
  return page;
}

export function createContactMessage(input: {
  name: string;
  phone: string;
  email?: string;
  subject: string;
  message: string;
}): ContactMessage {
  if (!input.name.trim() || !input.phone.trim() || !input.message.trim()) {
    throw new Error("Nom, téléphone et message requis");
  }
  const store = getStore();
  const entry: ContactMessage = {
    id: `msg_${crypto.randomUUID().slice(0, 8)}`,
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email?.trim() || undefined,
    subject: input.subject.trim() || "Demande client",
    message: input.message.trim(),
    status: "nouveau",
    createdAt: new Date().toISOString(),
  };
  store.contactMessages.unshift(entry);
  return entry;
}

export function markContactMessageProcessed(id: string, note?: string): ContactMessage {
  const store = getStore();
  const msg = store.contactMessages.find((m) => m.id === id);
  if (!msg) throw new Error("Message introuvable");
  msg.status = "traite";
  if (note?.trim()) msg.adminReplyNote = note.trim();
  return msg;
}

export function updateStoreSettings(
  patch: Partial<Pick<StoreSettings, "heroDealTitle" | "heroDealEndsAt" | "metaPixelId" | "tiktokPixelId" | "metaPixelEnabled" | "tiktokPixelEnabled" | "whatsappPhone" | "lowStockThreshold">>,
): StoreSettings {
  const store = getStore();
  store.settings = { ...store.settings, ...patch };
  return store.settings;
}

export function upsertHomeBanner(input: {
  id?: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  active?: boolean;
}): HomeBanner {
  if (!input.title.trim()) throw new Error("Titre de bannière requis");
  const store = getStore();
  const existing = input.id ? store.homeBanners.find((b) => b.id === input.id) : undefined;
  if (existing) {
    existing.title = input.title.trim();
    existing.subtitle = input.subtitle.trim();
    existing.ctaLabel = input.ctaLabel.trim() || "Découvrir";
    existing.ctaHref = input.ctaHref.trim() || "/catalogue";
    if (typeof input.active === "boolean") existing.active = input.active;
    return existing;
  }
  const banner: HomeBanner = {
    id: `ban_${crypto.randomUUID().slice(0, 8)}`,
    title: input.title.trim(),
    subtitle: input.subtitle.trim(),
    ctaLabel: input.ctaLabel.trim() || "Découvrir",
    ctaHref: input.ctaHref.trim() || "/catalogue",
    active: input.active ?? true,
  };
  store.homeBanners.unshift(banner);
  return banner;
}

export function getSalesDashboardStats() {
  const store = getStore();
  const validOrders = store.orders.filter((o) => o.status !== "annulee");
  let hommeRevenueFcfa = 0;
  let femmeRevenueFcfa = 0;
  const totalOrders = validOrders.length;
  let paidOrders = 0;
  const utmBreakdown: Record<string, { orders: number; revenueFcfa: number }> = {};

  for (const order of validOrders) {
    if (order.paid || order.status === "livree") {
      paidOrders += 1;
    }
    for (const line of order.quote.lines) {
      if (line.universe === "homme") hommeRevenueFcfa += line.lineTotalFcfa;
      else femmeRevenueFcfa += line.lineTotalFcfa;
    }
    const sourceKey = order.utm?.source || "direct";
    const entry = utmBreakdown[sourceKey] ?? { orders: 0, revenueFcfa: 0 };
    entry.orders += 1;
    entry.revenueFcfa += order.quote.totalFcfa;
    utmBreakdown[sourceKey] = entry;
  }

  const lowStockVariants = store.products.flatMap((p) =>
    p.variants
      .filter((v) => v.stock <= store.settings.lowStockThreshold)
      .map((v) => ({
        productId: p.id,
        productName: p.name,
        variantId: v.id,
        color: v.color,
        size: v.size,
        sku: v.sku,
        stock: v.stock,
      })),
  );

  const courierSummary = store.couriers.map((courier) => {
    const assigned = validOrders.filter((o) => o.courierId === courier.id);
    const collectedFcfa = assigned.reduce((s, o) => s + (o.codCollectedFcfa ?? 0), 0);
    const pendingRemitFcfa = assigned
      .filter((o) => !o.codRemitted)
      .reduce((s, o) => s + (o.codCollectedFcfa ?? 0), 0);
    return {
      courierId: courier.id,
      courierName: courier.name,
      assignedCount: assigned.length,
      collectedFcfa,
      pendingRemitFcfa,
    };
  });

  return {
    totalOrders,
    paidOrders,
    totalRevenueFcfa: validOrders.reduce((sum, o) => sum + o.quote.totalFcfa, 0),
    hommeRevenueFcfa,
    femmeRevenueFcfa,
    lowStockVariants,
    queuedAlerts: notificationAdapter.getQueuedAlerts(),
    utmBreakdown,
    courierSummary,
  };
}
