import crypto from "node:crypto";
import type {
  AdminUser,
  Category,
  ContactMessage,
  Courier,
  DeliveryZone,
  HomeBanner,
  Order,
  PaymentRecord,
  Product,
  ProductVariant,
  PromoCode,
  ReturnRequest,
  SiteContentPage,
  SizeGuide,
  StockMovement,
  StoreSettings,
} from "@/lib/domain/types";

export interface StoreState {
  categories: Category[];
  deliveryZones: DeliveryZone[];
  promoCodes: PromoCode[];
  sizeGuides: SizeGuide[];
  products: Product[];
  orders: Order[];
  payments: PaymentRecord[];
  adminUsers: AdminUser[];
  stockMovements: StockMovement[];
  couriers: Courier[];
  returnRequests: ReturnRequest[];
  contentPages: SiteContentPage[];
  contactMessages: ContactMessage[];
  customerNotes: Record<string, string[]>;
  homeBanners: HomeBanner[];
  settings: StoreSettings;
}

function createInitialState(): StoreState {
  const now = new Date().toISOString();
  const dealEnds = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
  return {
    categories: [
      { id: "cat-h-boubous", slug: "boubous-homme", name: "Boubous & Grands Boubous", universe: "homme" },
      { id: "cat-h-chemises", slug: "chemises-homme", name: "Chemises & Ensembles", universe: "homme" },
      { id: "cat-h-chaussures", slug: "chaussures-homme", name: "Babouches & Chaussures", universe: "homme" },
      { id: "cat-f-robes", slug: "robes-femme", name: "Robes & Caftans", universe: "femme" },
      { id: "cat-f-ensembles", slug: "ensembles-femme", name: "Ensembles Bazin & Wax", universe: "femme" },
      { id: "cat-f-accessoires", slug: "accessoires-femme", name: "Foulards & Sacs", universe: "femme" },
    ],
    deliveryZones: [
      { id: "zone-dakar-centre", name: "Dakar Plateau / Médina / Fass", feeFcfa: 1500, active: true },
      { id: "zone-almadies", name: "Almadies / Ngor / Mamelles", feeFcfa: 2000, active: true },
      { id: "zone-banlieue", name: "Pikine / Guédiawaye / Keur Massar", feeFcfa: 2500, active: true },
      { id: "zone-regions", name: "Thiès / Mbour / Saint-Louis", feeFcfa: 4000, active: true },
    ],
    promoCodes: [
      { code: "BIENVENUE10", discountPercent: 10, minSubtotalFcfa: 15000, active: true },
      { code: "DAKAR15", discountPercent: 15, minSubtotalFcfa: 40000, active: true },
    ],
    sizeGuides: [
      {
        id: "guide-homme",
        universe: "homme",
        title: "Guide des tailles Homme",
        rows: [
          { size: "M", chestCm: "96 - 102 cm", waistCm: "82 - 88 cm", lengthCm: "140 cm (boubou)" },
          { size: "L", chestCm: "103 - 110 cm", waistCm: "89 - 96 cm", lengthCm: "144 cm (boubou)" },
          { size: "XL", chestCm: "111 - 118 cm", waistCm: "97 - 106 cm", lengthCm: "148 cm (boubou)" },
        ],
      },
      {
        id: "guide-femme",
        universe: "femme",
        title: "Guide des tailles Femme",
        rows: [
          { size: "S", chestCm: "84 - 88 cm", waistCm: "66 - 70 cm", lengthCm: "136 cm (robe)" },
          { size: "M", chestCm: "89 - 94 cm", waistCm: "71 - 76 cm", lengthCm: "140 cm (robe)" },
          { size: "L", chestCm: "95 - 102 cm", waistCm: "77 - 84 cm", lengthCm: "143 cm (robe)" },
        ],
      },
    ],
    products: [
      {
        id: "prod-1",
        slug: "grand-boubou-bazin-royal-homme",
        name: "Grand Boubou Bazin Royal Brodé",
        description: "Bazin riche brodé main, coupe ample élégante pour cérémonies.",
        universe: "homme",
        categorySlug: "boubous-homme",
        priceFcfa: 45000,
        compareAtPriceFcfa: 52000,
        published: true,
        isNew: true,
        imageUrl: "/images/placeholder-homme-1.svg",
        galleryUrls: ["/images/placeholder-homme-1.svg", "/images/placeholder-homme-2.svg"],
        variants: [
          { id: "var-1-bleu-m", productId: "prod-1", color: "Bleu Nuit", size: "M", stock: 6, sku: "DD-H-001-BM" },
          { id: "var-1-bleu-l", productId: "prod-1", color: "Bleu Nuit", size: "L", stock: 4, sku: "DD-H-001-BL" },
          { id: "var-1-blanc-xl", productId: "prod-1", color: "Blanc Cassé", size: "XL", stock: 3, sku: "DD-H-001-WXL" },
        ],
      },
      {
        id: "prod-2",
        slug: "ensemble-lin-dakar-homme",
        name: "Ensemble Chemise & Pantalon Lin Dakar",
        description: "Lin respirant adapté au climat dakarois, coupe moderne.",
        universe: "homme",
        categorySlug: "chemises-homme",
        priceFcfa: 28000,
        published: true,
        isNew: true,
        imageUrl: "/images/placeholder-homme-2.svg",
        variants: [
          { id: "var-2-sable-m", productId: "prod-2", color: "Sable", size: "M", stock: 8, sku: "DD-H-002-SM" },
          { id: "var-2-noir-l", productId: "prod-2", color: "Noir", size: "L", stock: 5, sku: "DD-H-002-NL" },
        ],
      },
      {
        id: "prod-3",
        slug: "robe-soie-wax-femme",
        name: "Robe Longue Soie & Wax Artisanal",
        description: "Coupe fluide ceinturée à la taille avec finitions brodées.",
        universe: "femme",
        categorySlug: "robes-femme",
        priceFcfa: 35000,
        compareAtPriceFcfa: 42000,
        published: true,
        isNew: true,
        imageUrl: "/images/placeholder-femme-1.svg",
        galleryUrls: ["/images/placeholder-femme-1.svg", "/images/placeholder-femme-2.svg"],
        variants: [
          { id: "var-3-or-s", productId: "prod-3", color: "Or & Terracotta", size: "S", stock: 5, sku: "DD-F-001-OS" },
          { id: "var-3-or-m", productId: "prod-3", color: "Or & Terracotta", size: "M", stock: 7, sku: "DD-F-001-OM" },
          { id: "var-3-emeraude-l", productId: "prod-3", color: "Émeraude", size: "L", stock: 2, sku: "DD-F-001-EL" },
        ],
      },
      {
        id: "prod-4",
        slug: "ensemble-bazin-soiree-femme",
        name: "Ensemble Tailleur Bazin Soirée",
        description: "Deux pièces structuré avec détails perlés, prêt pour vos événements.",
        universe: "femme",
        categorySlug: "ensembles-femme",
        priceFcfa: 48000,
        published: true,
        isNew: false,
        imageUrl: "/images/placeholder-femme-2.svg",
        variants: [
          { id: "var-4-bordeaux-m", productId: "prod-4", color: "Bordeaux", size: "M", stock: 4, sku: "DD-F-002-BM" },
          { id: "var-4-bordeaux-l", productId: "prod-4", color: "Bordeaux", size: "L", stock: 3, sku: "DD-F-002-BL" },
        ],
      },
    ],
    orders: [],
    payments: [],
    adminUsers: [
      {
        id: "adm-standalone-1",
        email: "admin@dakardress.local",
        name: "Ahmadou Bamba Diop",
        role: "admin",
        active: true,
        twoFactorEnabled: true,
      },
      {
        id: "adm-standalone-2",
        email: "gestion@dakardress.local",
        name: "Aïssatou Ndiaye",
        role: "gestionnaire",
        active: true,
        twoFactorEnabled: false,
      },
    ],
    stockMovements: [],
    couriers: [
      { id: "cour-1", name: "Ibrahima Fall (Plateau / Centre)", phone: "775551100", active: true },
      { id: "cour-2", name: "Cheikh Mbaye (Almadies / Banlieue)", phone: "775552200", active: true },
    ],
    returnRequests: [],
    contentPages: [
      {
        slug: "a-propos",
        title: "À propos de Dakar Dress",
        body: "Dakar Dress sélectionne et confectionne des tenues Homme et Femme inspirées du savoir-faire sénégalais : bazin riche brodé, lin respirant, soie et wax artisanal.",
        updatedAt: now,
      },
      {
        slug: "livraison-retours",
        title: "Livraison et retours",
        body: "Livraison en 24h à Dakar et 48-72h dans les régions. Les échanges de taille sont acceptés sous 7 jours sur demande depuis votre suivi de commande.",
        updatedAt: now,
      },
      {
        slug: "faq",
        title: "Questions fréquentes (FAQ)",
        body: "Puis-je commander sans créer de compte ? Oui, un numéro de téléphone suffit. Quels moyens de paiement sont acceptés ? Wave, Orange Money, carte bancaire via PayDunya ou paiement à la livraison.",
        updatedAt: now,
      },
      {
        slug: "cgv",
        title: "Conditions Générales de Vente (CGV)",
        body: "Les prix sont affichés en FCFA TTC. Les commandes passées sont confirmées après validation du stock et, pour le paiement en ligne, après confirmation du règlement.",
        updatedAt: now,
      },
      {
        slug: "confidentialite",
        title: "Politique de confidentialité",
        body: "Vos coordonnées (nom, téléphone, adresse) servent uniquement à préparer, livrer et suivre vos commandes. Conformément à la loi sénégalaise sur les données personnelles (CDP), vous pouvez demander leur suppression à tout moment.",
        updatedAt: now,
      },
      {
        slug: "politique-cookies",
        title: "Politique de cookies",
        body: "Nous utilisons le stockage local essentiel pour conserver votre panier et vos favoris sans compte. Les pixels publicitaires (Meta, TikTok) ne sont activés qu'après votre consentement explicite.",
        updatedAt: now,
      },
    ],
    contactMessages: [],
    customerNotes: {},
    homeBanners: [
      {
        id: "ban-1",
        title: "Collection Cérémonies & Tabaski",
        subtitle: "Bazin riche brodé main et coupes contemporaines pour Homme & Femme.",
        ctaLabel: "Voir les nouveautés",
        ctaHref: "/catalogue",
        active: true,
      },
    ],
    settings: {
      whatsappPhone: "221770000000",
      lowStockThreshold: 3,
      heroDealTitle: "Bonnes affaires Tabaski & Cérémonies — Jusqu'à -15 %",
      heroDealEndsAt: dealEnds,
      metaPixelEnabled: false,
      tiktokPixelEnabled: false,
    },
  };
}

const globalForStore = globalThis as typeof globalThis & {
  __dakarDressStore?: StoreState;
};

export function getStore(): StoreState {
  if (!globalForStore.__dakarDressStore) {
    globalForStore.__dakarDressStore = createInitialState();
  }
  return globalForStore.__dakarDressStore;
}

export function resetStore(): void {
  globalForStore.__dakarDressStore = createInitialState();
}

export function findVariantWithProduct(
  variantId: string,
): { product: Product; variant: ProductVariant } | null {
  const store = getStore();
  for (const product of store.products) {
    const variant = product.variants.find((v) => v.id === variantId);
    if (variant) {
      return { product, variant };
    }
  }
  return null;
}

export function recordStockMovement(
  entry: Omit<StockMovement, "id" | "at">,
): StockMovement {
  const store = getStore();
  const movement: StockMovement = {
    ...entry,
    id: `mov_${crypto.randomUUID()}`,
    at: new Date().toISOString(),
  };
  store.stockMovements.unshift(movement);
  return movement;
}

export function reserveStockAtomically(
  items: Array<{ variantId: string; quantity: number }>,
  note?: string,
): { ok: true; lowStockVariants: Array<{ product: Product; variant: ProductVariant }> } | { ok: false; error: string } {
  const store = getStore();
  const snapshots: Array<{ product: Product; variant: ProductVariant; previousStock: number; delta: number }> = [];

  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      rollback(snapshots);
      return { ok: false, error: `Quantité invalide pour ${item.variantId}` };
    }
    const found = findVariantWithProduct(item.variantId);
    if (!found || !found.product.published) {
      rollback(snapshots);
      return { ok: false, error: `Variante introuvable ou non publiée: ${item.variantId}` };
    }
    if (found.variant.stock < item.quantity) {
      rollback(snapshots);
      return {
        ok: false,
        error: `Stock insuffisant pour ${found.product.name} (${found.variant.color} / ${found.variant.size})`,
      };
    }
    snapshots.push({
      product: found.product,
      variant: found.variant,
      previousStock: found.variant.stock,
      delta: -item.quantity,
    });
    found.variant.stock -= item.quantity;
  }

  const lowStockVariants: Array<{ product: Product; variant: ProductVariant }> = [];
  for (const snap of snapshots) {
    recordStockMovement({
      variantId: snap.variant.id,
      sku: snap.variant.sku,
      productName: `${snap.product.name} (${snap.variant.color} ${snap.variant.size})`,
      delta: snap.delta,
      reason: "vente",
      note,
    });
    if (snap.variant.stock <= store.settings.lowStockThreshold) {
      lowStockVariants.push({ product: snap.product, variant: snap.variant });
    }
  }

  return { ok: true, lowStockVariants };
}

export function releaseStockAtomically(
  items: Array<{ variantId: string; quantity: number }>,
  reason: StockMovement["reason"] = "annulation",
  note?: string,
): void {
  for (const item of items) {
    const found = findVariantWithProduct(item.variantId);
    if (found && item.quantity > 0) {
      found.variant.stock += item.quantity;
      recordStockMovement({
        variantId: found.variant.id,
        sku: found.variant.sku,
        productName: `${found.product.name} (${found.variant.color} ${found.variant.size})`,
        delta: item.quantity,
        reason,
        note,
      });
    }
  }
}

function rollback(snapshots: Array<{ variant: ProductVariant; previousStock: number }>): void {
  for (const snap of snapshots) {
    snap.variant.stock = snap.previousStock;
  }
}
