import crypto from "node:crypto";
import type {
  CartItemInput,
  Order,
  OrderQuote,
  OrderStatus,
  PaymentMethod,
  QuotedLine,
} from "@/lib/domain/types";
import {
  findVariantWithProduct,
  getStore,
  releaseStockAtomically,
  reserveStockAtomically,
} from "@/lib/store/memory-store";
import { notificationAdapter } from "@/lib/adapters/notifications";
import { logStructured } from "@/lib/adapters/logger";

export interface QuoteInput {
  items: CartItemInput[];
  deliveryZoneId?: string;
  promoCode?: string;
}

export interface CreateOrderInput {
  items: CartItemInput[];
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryZoneId: string;
  promoCode?: string;
  paymentMethod: PaymentMethod;
  utm?: { source?: string; medium?: string; campaign?: string };
}

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  en_attente_paiement: ["confirmee", "annulee"],
  confirmee: ["en_preparation", "annulee"],
  en_preparation: ["en_livraison", "annulee"],
  en_livraison: ["livree", "annulee"],
  livree: [],
  annulee: [],
};

// Simple in-memory sliding window limiter per phone/client key (#364)
const recentSubmissions = new Map<string, number[]>();

export function resetOrderRateLimit(): void {
  recentSubmissions.clear();
}

export function getAllowedNextStatuses(status: OrderStatus): OrderStatus[] {
  return ALLOWED_TRANSITIONS[status] ?? [];
}

export function normalizePhone(phone: string): string {
  return phone.replace(/\s+/g, "").replace(/^\+?221/, "").trim();
}

function checkRateLimit(key: string, maxRequests = 5, windowMs = 60_000): boolean {
  const now = Date.now();
  const timestamps = (recentSubmissions.get(key) ?? []).filter((ts) => now - ts < windowMs);
  if (timestamps.length >= maxRequests) {
    recentSubmissions.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  recentSubmissions.set(key, timestamps);
  return true;
}

/**
 * Server-side cart quote calculation (#364): ignores client totals and recomputes
 * prices, promos, delivery fees, and stock availability on the server.
 */
export function calculateOrderQuote(input: QuoteInput): OrderQuote {
  if (!input.items.length) {
    throw new Error("Le panier est vide");
  }

  const store = getStore();
  const lines: QuotedLine[] = [];
  let subtotalFcfa = 0;

  for (const item of input.items) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error("Quantité invalide");
    }
    const found = findVariantWithProduct(item.variantId);
    if (!found || !found.product.published) {
      throw new Error(`Produit ou variante introuvable (${item.variantId})`);
    }
    if (found.variant.stock < item.quantity) {
      throw new Error(
        `Stock insuffisant pour ${found.product.name} (${found.variant.color} / ${found.variant.size})`,
      );
    }

    const lineTotalFcfa = found.product.priceFcfa * item.quantity;
    subtotalFcfa += lineTotalFcfa;
    lines.push({
      productId: found.product.id,
      productName: found.product.name,
      universe: found.product.universe,
      variantId: found.variant.id,
      color: found.variant.color,
      size: found.variant.size,
      quantity: item.quantity,
      unitPriceFcfa: found.product.priceFcfa,
      lineTotalFcfa,
    });
  }

  let discountFcfa = 0;
  let appliedPromoCode: string | undefined;
  if (input.promoCode?.trim()) {
    const normalized = input.promoCode.trim().toUpperCase();
    const promo = store.promoCodes.find((p) => p.code === normalized && p.active);
    if (!promo) {
      throw new Error("Code promo invalide ou expiré");
    }
    if (subtotalFcfa < promo.minSubtotalFcfa) {
      throw new Error(
        `Le code ${promo.code} nécessite un minimum de ${promo.minSubtotalFcfa} FCFA`,
      );
    }
    discountFcfa = Math.round((subtotalFcfa * promo.discountPercent) / 100);
    appliedPromoCode = promo.code;
  }

  let deliveryFeeFcfa = 0;
  let deliveryZoneName: string | undefined;
  if (input.deliveryZoneId) {
    const zone = store.deliveryZones.find((z) => z.id === input.deliveryZoneId && z.active);
    if (!zone) {
      throw new Error("Zone de livraison invalide");
    }
    deliveryFeeFcfa = zone.feeFcfa;
    deliveryZoneName = zone.name;
  }

  const totalFcfa = Math.max(0, subtotalFcfa - discountFcfa + deliveryFeeFcfa);
  return {
    lines,
    subtotalFcfa,
    discountFcfa,
    deliveryFeeFcfa,
    totalFcfa,
    appliedPromoCode,
    deliveryZoneName,
  };
}

/**
 * Creates an order with rate-limiting and atomic stock reservation (#364, #366).
 */
export async function createOrder(input: CreateOrderInput): Promise<Order> {
  if (!input.customerName.trim() || !input.customerPhone.trim() || !input.deliveryAddress.trim()) {
    throw new Error("Coordonnées client incomplètes");
  }
  const phoneKey = normalizePhone(input.customerPhone);
  if (phoneKey.length < 7) {
    throw new Error("Numéro de téléphone invalide");
  }
  if (!checkRateLimit(phoneKey)) {
    throw new Error("Trop de tentatives de commande, veuillez patienter une minute");
  }

  const quote = calculateOrderQuote({
    items: input.items,
    deliveryZoneId: input.deliveryZoneId,
    promoCode: input.promoCode,
  });

  const store = getStore();
  const orderNumber = `DD-${String(store.orders.length + 1001)}`;
  const reservation = reserveStockAtomically(input.items, `Commande ${orderNumber}`);
  if (!reservation.ok) {
    throw new Error(reservation.error);
  }

  const now = new Date().toISOString();
  const initialStatus: OrderStatus =
    input.paymentMethod === "paydunya" ? "en_attente_paiement" : "confirmee";

  const order: Order = {
    id: `ord_${crypto.randomUUID()}`,
    orderNumber,
    trackingToken: crypto.randomBytes(12).toString("hex"),
    customerName: input.customerName.trim(),
    customerPhone: input.customerPhone.trim(),
    deliveryAddress: input.deliveryAddress.trim(),
    deliveryZoneId: input.deliveryZoneId,
    paymentMethod: input.paymentMethod,
    status: initialStatus,
    paid: false,
    utm:
      input.utm && (input.utm.source || input.utm.medium || input.utm.campaign)
        ? {
            source: input.utm.source?.trim() || undefined,
            medium: input.utm.medium?.trim() || undefined,
            campaign: input.utm.campaign?.trim() || undefined,
          }
        : undefined,
    quote,
    history: [{ status: initialStatus, at: now, note: "Commande créée" }],
    createdAt: now,
  };

  store.orders.unshift(order);

  await notificationAdapter.enqueueTeamAlert(
    "new_order",
    `Nouvelle commande ${order.orderNumber} (${order.quote.totalFcfa} FCFA)`,
  );

  for (const low of reservation.lowStockVariants) {
    await notificationAdapter.enqueueTeamAlert(
      "low_stock",
      `Stock faible : ${low.product.name} (${low.variant.color} / ${low.variant.size}) — ${low.variant.stock} restant(s)`,
    );
  }

  logStructured("info", "order.created", {
    orderId: order.id,
    orderNumber: order.orderNumber,
    totalFcfa: order.quote.totalFcfa,
    customerPhone: order.customerPhone,
  });

  return order;
}

/**
 * Finds an order securely by tracking token OR orderNumber + phone (#367).
 */
export function findOrderForTracking(params: {
  token?: string;
  orderNumber?: string;
  phone?: string;
}): Order | null {
  const store = getStore();
  if (params.token?.trim()) {
    return store.orders.find((o) => o.trackingToken === params.token?.trim()) ?? null;
  }
  if (params.orderNumber?.trim() && params.phone?.trim()) {
    const targetNum = params.orderNumber.trim().toUpperCase();
    const targetPhone = normalizePhone(params.phone);
    return (
      store.orders.find(
        (o) =>
          o.orderNumber.toUpperCase() === targetNum &&
          normalizePhone(o.customerPhone) === targetPhone,
      ) ?? null
    );
  }
  return null;
}

export function buildWhatsAppOrderUrl(order: Order): string {
  const store = getStore();
  const linesText = order.quote.lines
    .map((l) => `- ${l.quantity}x ${l.productName} (${l.color}, ${l.size})`)
    .join("\n");
  const message =
    `Bonjour Dakar Dress, je confirme ma commande ${order.orderNumber} :\n` +
    `${linesText}\n` +
    `Total : ${order.quote.totalFcfa.toLocaleString("fr-FR")} FCFA\n` +
    `Livraison : ${order.deliveryAddress} (${order.quote.deliveryZoneName ?? ""})`;
  return `https://wa.me/${store.settings.whatsappPhone}?text=${encodeURIComponent(message)}`;
}

/**
 * Controlled admin status transition with automatic stock restoration on cancel (#371).
 */
export function transitionOrderStatus(
  orderId: string,
  nextStatus: OrderStatus,
  note?: string,
): Order {
  const store = getStore();
  const order = store.orders.find((o) => o.id === orderId);
  if (!order) {
    throw new Error("Commande introuvable");
  }

  const allowed = ALLOWED_TRANSITIONS[order.status];
  if (!allowed.includes(nextStatus)) {
    throw new Error(`Transition interdite : ${order.status} -> ${nextStatus}`);
  }

  order.status = nextStatus;
  order.history.push({
    status: nextStatus,
    at: new Date().toISOString(),
    note,
  });

  if (nextStatus === "annulee") {
    releaseStockAtomically(
      order.quote.lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
      "annulation",
      `Annulation ${order.orderNumber}`,
    );
  }

  return order;
}
