export type Universe = "homme" | "femme";

export type OrderStatus =
  | "en_attente_paiement"
  | "confirmee"
  | "en_preparation"
  | "en_livraison"
  | "livree"
  | "annulee";

export type PaymentMethod = "paydunya" | "paiement_livraison";

export type AdminRole = "admin" | "gestionnaire";

export interface Category {
  id: string;
  slug: string;
  name: string;
  universe: Universe;
}

export interface DeliveryZone {
  id: string;
  name: string;
  feeFcfa: number;
  active: boolean;
}

export interface PromoCode {
  code: string;
  discountPercent: number;
  minSubtotalFcfa: number;
  active: boolean;
}

export interface SizeGuideRow {
  size: string;
  chestCm: string;
  waistCm: string;
  lengthCm: string;
}

export interface SizeGuide {
  id: string;
  universe: Universe;
  title: string;
  rows: SizeGuideRow[];
}

export interface ProductVariant {
  id: string;
  productId: string;
  color: string;
  size: string;
  stock: number;
  sku: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  universe: Universe;
  categorySlug: string;
  priceFcfa: number;
  compareAtPriceFcfa?: number;
  published: boolean;
  isNew: boolean;
  imageUrl: string;
  galleryUrls?: string[];
  variants: ProductVariant[];
}

export interface CartItemInput {
  variantId: string;
  quantity: number;
}

export interface UtmParams {
  source?: string;
  medium?: string;
  campaign?: string;
}

export interface QuotedLine {
  productId: string;
  productName: string;
  universe: Universe;
  variantId: string;
  color: string;
  size: string;
  quantity: number;
  unitPriceFcfa: number;
  lineTotalFcfa: number;
}

export interface OrderQuote {
  lines: QuotedLine[];
  subtotalFcfa: number;
  discountFcfa: number;
  deliveryFeeFcfa: number;
  totalFcfa: number;
  appliedPromoCode?: string;
  deliveryZoneName?: string;
}

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  at: string;
  note?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  trackingToken: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryZoneId: string;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  paid: boolean;
  courierId?: string;
  codCollectedFcfa?: number;
  codRemitted?: boolean;
  utm?: UtmParams;
  quote: OrderQuote;
  history: OrderStatusHistoryEntry[];
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  invoiceToken: string;
  amountFcfa: number;
  status: "pending" | "completed" | "failed";
  paymentUrl: string;
  confirmedAt?: string;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  active: boolean;
  twoFactorEnabled: boolean;
}

export interface StockMovement {
  id: string;
  variantId: string;
  sku: string;
  productName: string;
  delta: number;
  reason: "vente" | "annulation" | "inventaire" | "retour" | "creation";
  note?: string;
  at: string;
}

export interface Courier {
  id: string;
  name: string;
  phone: string;
  active: boolean;
}

export interface ReturnRequest {
  id: string;
  orderNumber: string;
  customerPhone: string;
  variantId: string;
  reason: string;
  desiredAction: "echange_taille" | "remboursement";
  desiredSize?: string;
  status: "en_attente" | "approuvee" | "refusee" | "terminee";
  createdAt: string;
}

export interface SiteContentPage {
  slug: string;
  title: string;
  body: string;
  updatedAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  phone: string;
  email?: string;
  subject: string;
  message: string;
  status: "nouveau" | "traite";
  adminReplyNote?: string;
  createdAt: string;
}

export interface HomeBanner {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  active: boolean;
}

export interface CustomerSummary {
  normalizedPhone: string;
  displayPhone: string;
  latestName: string;
  ordersCount: number;
  totalSpentFcfa: number;
  lastOrderAt: string;
  notes: string[];
}

export interface StoreSettings {
  whatsappPhone: string;
  lowStockThreshold: number;
  heroDealTitle: string;
  heroDealEndsAt: string;
  metaPixelId?: string;
  tiktokPixelId?: string;
  metaPixelEnabled: boolean;
  tiktokPixelEnabled: boolean;
}
