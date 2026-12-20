"use client";

import { useCallback, useState } from "react";
import type {
  AdminRole,
  AdminUser,
  Category,
  ContactMessage,
  Courier,
  CustomerSummary,
  DeliveryZone,
  HomeBanner,
  Order,
  OrderStatus,
  Product,
  PromoCode,
  ReturnRequest,
  SiteContentPage,
  SizeGuide,
  StockMovement,
  StoreSettings,
  Universe,
} from "@/lib/domain/types";
import type { TeamAlert } from "@/lib/adapters/notifications";

interface DashboardStats {
  totalOrders: number;
  paidOrders: number;
  totalRevenueFcfa: number;
  hommeRevenueFcfa: number;
  femmeRevenueFcfa: number;
  lowStockVariants: Array<{
    productId: string;
    productName: string;
    variantId: string;
    color: string;
    size: string;
    sku: string;
    stock: number;
  }>;
  queuedAlerts: TeamAlert[];
  utmBreakdown: Record<string, { orders: number; revenueFcfa: number }>;
  courierSummary: Array<{
    courierId: string;
    courierName: string;
    assignedCount: number;
    collectedFcfa: number;
    pendingRemitFcfa: number;
  }>;
}

export interface AdminOverviewPayload {
  stats: DashboardStats;
  products: Product[];
  categories: Category[];
  deliveryZones: DeliveryZone[];
  promoCodes: PromoCode[];
  sizeGuides: SizeGuide[];
  orders: Order[];
  adminUsers: AdminUser[];
  couriers: Courier[];
  stockMovements: StockMovement[];
  returnRequests: ReturnRequest[];
  contentPages: SiteContentPage[];
  contactMessages: ContactMessage[];
  customers: CustomerSummary[];
  homeBanners: HomeBanner[];
  settings: StoreSettings;
}

const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  en_attente_paiement: ["confirmee", "annulee"],
  confirmee: ["en_preparation", "annulee"],
  en_preparation: ["en_livraison", "annulee"],
  en_livraison: ["livree", "annulee"],
  livree: [],
  annulee: [],
};

type AdminTab = "dashboard" | "orders" | "products" | "refs" | "customers" | "cms" | "team";

export function AdminDashboardClient({ initial }: { initial: AdminOverviewPayload }) {
  const [data, setData] = useState<AdminOverviewPayload>(initial);
  const [tab, setTab] = useState<AdminTab>("dashboard");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [notice, setNotice] = useState<string | null>(null);

  // Product create/edit form (#369)
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodName, setProdName] = useState("");
  const [prodUniverse, setProdUniverse] = useState<Universe>("homme");
  const [prodCategory, setProdCategory] = useState(initial.categories[0]?.slug ?? "boubous-homme");
  const [prodPrice, setProdPrice] = useState("35000");
  const [prodDesc, setProdDesc] = useState("");
  const [prodComparePrice, setProdComparePrice] = useState("");
  const [prodImageUrl, setProdImageUrl] = useState("");
  const [prodPublished, setProdPublished] = useState(true);
  const [prodVariants, setProdVariants] = useState<
    Array<{ id?: string; color: string; size: string; stock: string; sku: string }>
  >([{ color: "Bleu Nuit", size: "M", stock: "5", sku: "" }]);
  const [csvImportText, setCsvImportText] = useState("");

  // Promo / Zone / Category forms (#370, #372)
  const [catName, setCatName] = useState("");
  const [catUniverse, setCatUniverse] = useState<Universe>("homme");
  const [zoneName, setZoneName] = useState("");
  const [zoneFee, setZoneFee] = useState("2000");
  const [promoCode, setPromoCode] = useState("");
  const [promoDiscount, setPromoDiscount] = useState("10");
  const [promoMin, setPromoMin] = useState("20000");
  const [guideUniverse, setGuideUniverse] = useState<Universe>("homme");
  const [guideSize, setGuideSize] = useState("");
  const [guideChest, setGuideChest] = useState("");
  const [guideWaist, setGuideWaist] = useState("");
  const [guideLength, setGuideLength] = useState("");
  const [whatsappPhone, setWhatsappPhone] = useState(initial.settings.whatsappPhone);
  const [lowStockThreshold, setLowStockThreshold] = useState(String(initial.settings.lowStockThreshold));

  // Customer note state (#391)
  const [noteInputs, setNoteInputs] = useState<Record<string, string>>({});

  // CMS & Marketing state (#386, #387, #405)
  const [selectedPageSlug, setSelectedPageSlug] = useState(initial.contentPages[0]?.slug ?? "a-propos");
  const [pageTitle, setPageTitle] = useState(initial.contentPages[0]?.title ?? "");
  const [pageBody, setPageBody] = useState(initial.contentPages[0]?.body ?? "");
  const [dealTitle, setDealTitle] = useState(initial.settings.heroDealTitle);
  const [metaPixelId, setMetaPixelId] = useState(initial.settings.metaPixelId ?? "");
  const [tiktokPixelId, setTiktokPixelId] = useState(initial.settings.tiktokPixelId ?? "");
  const [metaEnabled, setMetaEnabled] = useState(initial.settings.metaPixelEnabled);
  const [tiktokEnabled, setTiktokEnabled] = useState(initial.settings.tiktokPixelEnabled);
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSubtitle, setBannerSubtitle] = useState("");
  const [bannerHref, setBannerHref] = useState("/catalogue");

  // Invite admin form (#389)
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteRole, setInviteRole] = useState<AdminRole>("gestionnaire");

  const refresh = useCallback(async () => {
    const res = await fetch("/api/admin/overview");
    const json = (await res.json()) as { ok: boolean } & AdminOverviewPayload;
    if (json.ok) {
      setData({
        stats: json.stats,
        products: json.products,
        categories: json.categories,
        deliveryZones: json.deliveryZones,
        promoCodes: json.promoCodes,
        sizeGuides: json.sizeGuides,
        orders: json.orders,
        adminUsers: json.adminUsers,
        couriers: json.couriers,
        stockMovements: json.stockMovements,
        returnRequests: json.returnRequests,
        contentPages: json.contentPages,
        contactMessages: json.contactMessages,
        customers: json.customers,
        homeBanners: json.homeBanners,
        settings: json.settings,
      });
    }
  }, []);

  const sendJson = async (
    url: string,
    method: "POST" | "PATCH" | "PUT",
    body: unknown,
    okMsg: string,
  ) => {
    setNotice(null);
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = (await res.json()) as { ok: boolean; error?: string };
    if (!json.ok) {
      setNotice(`Erreur : ${json.error ?? "Opération refusée"}`);
      return false;
    }
    setNotice(okMsg);
    await refresh();
    return true;
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setProdName("");
    setProdUniverse("homme");
    setProdCategory(data.categories[0]?.slug ?? "boubous-homme");
    setProdPrice("35000");
    setProdDesc("");
    setProdComparePrice("");
    setProdImageUrl("");
    setProdPublished(true);
    setProdVariants([{ color: "Bleu Nuit", size: "M", stock: "5", sku: "" }]);
  };

  const startEditingProduct = (product: Product) => {
    setEditingProductId(product.id);
    setProdName(product.name);
    setProdUniverse(product.universe);
    setProdCategory(product.categorySlug);
    setProdPrice(String(product.priceFcfa));
    setProdDesc(product.description);
    setProdComparePrice(product.compareAtPriceFcfa ? String(product.compareAtPriceFcfa) : "");
    setProdImageUrl(product.imageUrl);
    setProdPublished(product.published);
    setProdVariants(
      product.variants.map((v) => ({
        id: v.id,
        color: v.color,
        size: v.size,
        stock: String(v.stock),
        sku: v.sku,
      })),
    );
    setNotice(`Édition du produit : ${product.name}`);
  };

  const handleMockUpload = async (fileName?: string) => {
    const res = await fetch("/api/admin/media/mock-upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ universe: prodUniverse, fileName }),
    });
    const json = (await res.json()) as { ok: boolean; imageUrl?: string };
    if (json.ok && json.imageUrl) {
      setProdImageUrl(json.imageUrl);
      setNotice(
        `Upload signé simulé prêt${fileName ? ` (${fileName})` : ""} : ${json.imageUrl}`,
      );
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = Boolean(editingProductId);
    const ok = await sendJson(
      "/api/admin/products",
      "POST",
      {
        id: editingProductId ?? undefined,
        name: prodName,
        description: prodDesc,
        universe: prodUniverse,
        categorySlug: prodCategory,
        priceFcfa: Number(prodPrice),
        compareAtPriceFcfa: prodComparePrice ? Number(prodComparePrice) : undefined,
        published: prodPublished,
        isNew: true,
        imageUrl: prodImageUrl || undefined,
        variants: prodVariants.map((v, idx) => ({
          id: v.id,
          color: v.color,
          size: v.size,
          stock: Number(v.stock) || 0,
          sku: v.sku.trim() || `DD-${Date.now().toString().slice(-5)}-${idx + 1}`,
        })),
      },
      isEdit ? "Produit mis à jour." : "Produit créé et publié.",
    );
    if (ok) {
      resetProductForm();
    }
  };

  const visibleOrders = statusFilter
    ? data.orders.filter((o) => o.status === statusFilter)
    : data.orders;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
        {(
          [
            ["dashboard", "Tableau de bord"],
            ["orders", `Commandes (${data.orders.length})`],
            ["products", `Produits & Stock (${data.products.length})`],
            ["customers", `Clients & Messages (${data.customers.length}/${data.contactMessages.length})`],
            ["refs", "Référentiels & Promos"],
            ["cms", "Vitrine, CMS & Pixels"],
            ["team", `Équipe (${data.adminUsers.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-lg px-3 py-2 text-xs font-semibold sm:text-sm ${
              tab === key
                ? "bg-stone-900 text-white"
                : "border border-stone-200 bg-white text-stone-700 hover:border-stone-400"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {notice ? (
        <div className="rounded-lg border border-stone-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-stone-900">
          {notice}
        </div>
      ) : null}

      {tab === "dashboard" ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <p className="text-xs uppercase text-stone-500">Chiffre d&apos;affaires</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">
                {data.stats.totalRevenueFcfa.toLocaleString("fr-FR")} FCFA
              </p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <p className="text-xs uppercase text-stone-500">Ventes Homme / Femme</p>
              <p className="mt-1 text-sm font-bold text-stone-900">
                H : {data.stats.hommeRevenueFcfa.toLocaleString("fr-FR")} F
              </p>
              <p className="text-sm font-bold text-orange-800">
                F : {data.stats.femmeRevenueFcfa.toLocaleString("fr-FR")} F
              </p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <p className="text-xs uppercase text-stone-500">Commandes actives</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">
                {data.stats.totalOrders} ({data.stats.paidOrders} réglées)
              </p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <p className="text-xs uppercase text-stone-500">Alertes stock faible</p>
              <p className="mt-1 text-2xl font-bold text-red-700">
                {data.stats.lowStockVariants.length}
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <h2 className="text-sm font-bold text-stone-900">Statistiques par source UTM (#405)</h2>
              {Object.keys(data.stats.utmBreakdown).length === 0 ? (
                <p className="mt-2 text-xs text-stone-500">Aucune commande enregistrée.</p>
              ) : (
                <ul className="mt-3 space-y-1.5 text-xs">
                  {Object.entries(data.stats.utmBreakdown).map(([source, info]) => (
                    <li key={source} className="flex justify-between rounded bg-stone-50 px-3 py-2">
                      <span className="font-semibold text-stone-900">{source}</span>
                      <span>
                        {info.orders} cmd · {info.revenueFcfa.toLocaleString("fr-FR")} FCFA
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <h2 className="text-sm font-bold text-stone-900">Encaissements par livreur (#393)</h2>
              <ul className="mt-3 space-y-1.5 text-xs">
                {data.stats.courierSummary.map((c) => (
                  <li key={c.courierId} className="flex justify-between rounded bg-stone-50 px-3 py-2">
                    <span className="font-semibold text-stone-900">{c.courierName}</span>
                    <span>
                      {c.assignedCount} cmd · Encaissé {c.collectedFcfa.toLocaleString("fr-FR")} F (à remettre{" "}
                      {c.pendingRemitFcfa.toLocaleString("fr-FR")} F)
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <h2 className="text-sm font-bold text-stone-900">Variantes en stock faible</h2>
              {data.stats.lowStockVariants.length === 0 ? (
                <p className="mt-2 text-xs text-stone-500">Aucune alerte de stock.</p>
              ) : (
                <ul className="mt-3 space-y-2 text-xs">
                  {data.stats.lowStockVariants.map((v) => (
                    <li key={v.variantId} className="flex justify-between rounded bg-red-50 px-3 py-2">
                      <span>
                        {v.productName} ({v.color} / {v.size}) · {v.sku}
                      </span>
                      <strong className="text-red-700">{v.stock} restant(s)</strong>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <h2 className="text-sm font-bold text-stone-900">File d&apos;alertes équipe / Telegram (#384)</h2>
              {data.stats.queuedAlerts.length === 0 ? (
                <p className="mt-2 text-xs text-stone-500">Aucune alerte en file.</p>
              ) : (
                <ul className="mt-3 space-y-2 text-xs">
                  {data.stats.queuedAlerts.slice(0, 8).map((a) => (
                    <li key={a.id} className="rounded bg-stone-50 px-3 py-2">
                      <span className="font-semibold uppercase text-orange-800">[{a.type}]</span>{" "}
                      {a.message}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {tab === "orders" ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-stone-900">Commandes &amp; Livreurs (#371, #385, #393)</h2>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm"
            >
              <option value="">Tous les statuts</option>
              <option value="en_attente_paiement">En attente de paiement</option>
              <option value="confirmee">Confirmée</option>
              <option value="en_preparation">En préparation</option>
              <option value="en_livraison">En livraison</option>
              <option value="livree">Livrée</option>
              <option value="annulee">Annulée</option>
            </select>
          </div>

          {visibleOrders.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stone-300 bg-white p-6 text-sm text-stone-500">
              Aucune commande dans cette vue.
            </div>
          ) : (
            <div className="space-y-3">
              {visibleOrders.map((order) => (
                <div
                  key={order.id}
                  className="space-y-3 rounded-xl border border-stone-200 bg-white p-4 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-stone-900">{order.orderNumber}</span> ·{" "}
                      <span>{order.customerName}</span> ({order.customerPhone})
                      <p className="text-xs text-stone-500">
                        {order.deliveryAddress} — {order.quote.deliveryZoneName} ·{" "}
                        <strong>{order.quote.totalFcfa.toLocaleString("fr-FR")} FCFA</strong>
                        {order.utm?.source ? ` · UTM: ${order.utm.source}` : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`/api/orders/receipt?orderId=${encodeURIComponent(order.id)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:border-stone-500"
                      >
                        Reçu PDF
                      </a>
                      <a
                        href={`/api/admin/orders/delivery-slip?orderId=${encodeURIComponent(order.id)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:border-stone-500"
                      >
                        Bon de livraison
                      </a>
                      <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-800">
                        {order.status} {order.paid ? "· Payée" : ""}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {NEXT_STATUSES[order.status].map((next) => (
                      <button
                        key={next}
                        type="button"
                        onClick={() =>
                          sendJson(
                            "/api/admin/orders",
                            "PATCH",
                            { orderId: order.id, nextStatus: next },
                            `Commande ${order.orderNumber} passée à ${next}.`,
                          )
                        }
                        className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                          next === "annulee"
                            ? "border border-red-300 text-red-700 hover:bg-red-50"
                            : "bg-stone-900 text-white hover:bg-stone-700"
                        }`}
                      >
                        Passer à : {next}
                      </button>
                    ))}

                    <select
                      value={order.courierId ?? ""}
                      onChange={(e) => {
                        if (!e.target.value) return;
                        sendJson(
                          "/api/admin/orders",
                          "PATCH",
                          { orderId: order.id, courierId: e.target.value },
                          `Livreur affecté à ${order.orderNumber}.`,
                        );
                      }}
                      className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs"
                    >
                      <option value="">Affecter un livreur...</option>
                      {data.couriers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>

                    {order.paymentMethod === "paiement_livraison" && !order.codRemitted ? (
                      <button
                        type="button"
                        onClick={() =>
                          sendJson(
                            "/api/admin/orders",
                            "PATCH",
                            {
                              orderId: order.id,
                              codCollectedFcfa: order.quote.totalFcfa,
                              codRemitted: true,
                            },
                            `Encaissement et remise validés pour ${order.orderNumber}.`,
                          )
                        }
                        className="rounded-lg bg-emerald-700 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-600"
                      >
                        Valider encaissement &amp; remise COD
                      </button>
                    ) : null}
                  </div>

                  <details className="rounded-lg bg-stone-50 p-2.5 text-xs">
                    <summary className="cursor-pointer font-semibold text-stone-700">
                      Détails articles ({order.quote.lines.length}) &amp; historique ({order.history.length})
                    </summary>
                    <div className="mt-2 grid gap-3 sm:grid-cols-2">
                      <ul className="space-y-1 text-stone-700">
                        {order.quote.lines.map((l) => (
                          <li key={l.variantId}>
                            • {l.quantity}× {l.productName} ({l.color} / {l.size}) —{" "}
                            {l.lineTotalFcfa.toLocaleString("fr-FR")} F
                          </li>
                        ))}
                      </ul>
                      <ul className="space-y-1 text-stone-600">
                        {order.history.map((h, idx) => (
                          <li key={idx}>
                            • <strong>{h.status}</strong> ({new Date(h.at).toLocaleString("fr-FR")})
                            {h.note ? ` — ${h.note}` : ""}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </details>
                </div>
              ))}
            </div>
          )}

          {data.returnRequests.length > 0 ? (
            <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-4">
              <h3 className="text-sm font-bold text-stone-900">Demandes de retours / échanges (#392)</h3>
              {data.returnRequests.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-2 text-xs"
                >
                  <span>
                    <strong>{r.orderNumber}</strong> · {r.desiredAction} ({r.desiredSize || "—"}) —{" "}
                    {r.reason} [<strong>{r.status}</strong>]
                  </span>
                  {r.status === "en_attente" ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          sendJson(
                            "/api/admin/refs",
                            "POST",
                            { action: "processReturn", returnId: r.id, status: "approuvee", restock: true },
                            "Retour approuvé avec remise en stock.",
                          )
                        }
                        className="rounded bg-emerald-700 px-2.5 py-1 font-semibold text-white"
                      >
                        Approuver + Remise en stock
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          sendJson(
                            "/api/admin/refs",
                            "POST",
                            { action: "processReturn", returnId: r.id, status: "refusee", restock: false },
                            "Demande refusée.",
                          )
                        }
                        className="rounded border border-red-300 px-2.5 py-1 font-semibold text-red-700"
                      >
                        Refuser
                      </button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {tab === "products" ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-stone-900">Catalogue &amp; Inventaire (#369, #390)</h2>
            <a
              href="/api/admin/products?format=csv"
              className="rounded-lg border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-800 hover:border-stone-500"
            >
              Exporter CSV produits/variantes
            </a>
          </div>

          <form
            onSubmit={handleSaveProduct}
            className="space-y-4 rounded-xl border border-stone-200 bg-white p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-stone-900">
                {editingProductId ? "Modifier le produit" : "Ajouter un produit (formulaire simplifié)"}
              </h3>
              {editingProductId ? (
                <button
                  type="button"
                  onClick={resetProductForm}
                  className="text-xs font-medium text-stone-600 underline"
                >
                  Annuler l&apos;édition
                </button>
              ) : null}
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                required
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                placeholder="Nom du modèle *"
                className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
              <select
                value={prodUniverse}
                onChange={(e) => setProdUniverse(e.target.value as Universe)}
                className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
              >
                <option value="homme">Homme</option>
                <option value="femme">Femme</option>
              </select>
              <select
                value={prodCategory}
                onChange={(e) => setProdCategory(e.target.value)}
                className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
              >
                {data.categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                required
                type="number"
                min={100}
                value={prodPrice}
                onChange={(e) => setProdPrice(e.target.value)}
                placeholder="Prix FCFA *"
                className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-700">
                  Variantes couleur × taille ({prodVariants.length})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setProdVariants((prev) => [
                      ...prev,
                      { color: "Noir", size: "L", stock: "3", sku: "" },
                    ])
                  }
                  className="rounded border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100"
                >
                  + Ajouter une variante
                </button>
              </div>
              {prodVariants.map((variant, idx) => (
                <div key={idx} className="grid gap-2 sm:grid-cols-5">
                  <input
                    required
                    value={variant.color}
                    onChange={(e) =>
                      setProdVariants((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, color: e.target.value } : item)),
                      )
                    }
                    placeholder="Couleur *"
                    className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                  />
                  <input
                    required
                    value={variant.size}
                    onChange={(e) =>
                      setProdVariants((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, size: e.target.value } : item)),
                      )
                    }
                    placeholder="Taille *"
                    className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                  />
                  <input
                    required
                    type="number"
                    min={0}
                    value={variant.stock}
                    onChange={(e) =>
                      setProdVariants((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, stock: e.target.value } : item)),
                      )
                    }
                    placeholder="Stock *"
                    className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                  />
                  <input
                    value={variant.sku}
                    onChange={(e) =>
                      setProdVariants((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, sku: e.target.value } : item)),
                      )
                    }
                    placeholder="SKU (auto si vide)"
                    className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                  />
                  {prodVariants.length > 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setProdVariants((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="rounded-lg border border-red-200 px-2 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                    >
                      Retirer
                    </button>
                  ) : (
                    <div />
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs font-medium text-stone-700">
                <input
                  type="checkbox"
                  checked={prodPublished}
                  onChange={(e) => setProdPublished(e.target.checked)}
                />
                Publier immédiatement sur la boutique
              </label>
              <button
                type="submit"
                className="rounded-lg bg-orange-700 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-600"
              >
                {editingProductId ? "Enregistrer les modifications" : "Publier le produit"}
              </button>
            </div>

            <details className="rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs">
              <summary className="cursor-pointer font-semibold text-stone-800">
                Options avancées &amp; Import CSV (#369, #390)
              </summary>
              <div className="mt-3 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    value={prodDesc}
                    onChange={(e) => setProdDesc(e.target.value)}
                    placeholder="Description détaillée"
                    className="rounded-lg border border-stone-300 bg-white px-3 py-2"
                  />
                  <input
                    type="number"
                    value={prodComparePrice}
                    onChange={(e) => setProdComparePrice(e.target.value)}
                    placeholder="Ancien prix barré (FCFA)"
                    className="rounded-lg border border-stone-300 bg-white px-3 py-2"
                  />
                  <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
                    <input
                      value={prodImageUrl}
                      onChange={(e) => setProdImageUrl(e.target.value)}
                      placeholder="URL image produit"
                      className="flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2"
                    />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleMockUpload(file.name);
                      }}
                      className="text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => handleMockUpload()}
                      className="rounded-lg border border-stone-300 bg-white px-3 py-2 font-semibold text-stone-800"
                    >
                      Upload signé Cloudinary (mock)
                    </button>
                  </div>
                </div>

                <div className="space-y-2 border-t border-stone-200 pt-3">
                  <p className="font-semibold text-stone-700">
                    Importer des produits/stocks par CSV (name,universe,category,price_fcfa,color,size,stock,sku)
                  </p>
                  <textarea
                    rows={3}
                    value={csvImportText}
                    onChange={(e) => setCsvImportText(e.target.value)}
                    placeholder={"name,universe,category,price_fcfa,color,size,stock,sku\nCaftan Royal,homme,boubous-homme,42000,Blanc,L,5,DD-CSV-01"}
                    className="w-full rounded-lg border border-stone-300 bg-white p-2 font-mono text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      sendJson(
                        "/api/admin/products",
                        "PUT",
                        { csvText: csvImportText },
                        "Import CSV appliqué.",
                      ).then((ok) => {
                        if (ok) setCsvImportText("");
                      })
                    }
                    className="rounded-lg bg-stone-900 px-3 py-1.5 font-semibold text-white"
                  >
                    Lancer l&apos;import CSV
                  </button>
                </div>
              </div>
            </details>
          </form>

          <div className="space-y-3">
            {data.products.map((p) => (
              <div key={p.id} className="rounded-xl border border-stone-200 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs uppercase text-stone-500">
                      {p.universe} {!p.published ? "· BROUILLON" : ""}
                    </span>
                    <h3 className="font-bold text-stone-900">{p.name}</h3>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-stone-900">
                      {p.priceFcfa.toLocaleString("fr-FR")} FCFA
                    </span>
                    <button
                      type="button"
                      onClick={() => startEditingProduct(p)}
                      className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-semibold text-stone-800 hover:bg-stone-100"
                    >
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        sendJson(
                          "/api/admin/products",
                          "PATCH",
                          { productId: p.id, published: !p.published },
                          `${p.name} ${p.published ? "passé en brouillon" : "publié"}.`,
                        )
                      }
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                        p.published
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                          : "border-amber-300 bg-amber-50 text-amber-900"
                      }`}
                    >
                      {p.published ? "Publié (Dépublier)" : "Brouillon (Publier)"}
                    </button>
                  </div>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  {p.variants.map((v) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between rounded-lg border border-stone-200 px-3 py-2 text-xs"
                    >
                      <span>
                        {v.color} · {v.size} ({v.sku})
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            sendJson(
                              "/api/admin/products",
                              "PATCH",
                              { variantId: v.id, stock: Math.max(0, v.stock - 1) },
                              `Stock ${v.sku} ajusté.`,
                            )
                          }
                          className="rounded border px-1.5 py-0.5 font-bold"
                        >
                          -
                        </button>
                        <strong className="w-6 text-center">{v.stock}</strong>
                        <button
                          type="button"
                          onClick={() =>
                            sendJson(
                              "/api/admin/products",
                              "PATCH",
                              { variantId: v.id, stock: v.stock + 1 },
                              `Stock ${v.sku} ajusté.`,
                            )
                          }
                          className="rounded border px-1.5 py-0.5 font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {data.stockMovements.length > 0 ? (
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <h3 className="text-sm font-bold text-stone-900">Journal récent des mouvements de stock (#390)</h3>
              <ul className="mt-2 space-y-1 text-xs text-stone-600">
                {data.stockMovements.slice(0, 10).map((m) => (
                  <li key={m.id} className="flex justify-between">
                    <span>
                      [{m.reason}] {m.productName} ({m.sku})
                    </span>
                    <strong className={m.delta < 0 ? "text-red-700" : "text-emerald-700"}>
                      {m.delta > 0 ? `+${m.delta}` : m.delta}
                    </strong>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      {tab === "customers" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-4">
            <h2 className="text-sm font-bold text-stone-900">Fiches clients sans compte (#391)</h2>
            {data.customers.length === 0 ? (
              <p className="text-xs text-stone-500">Aucun client enregistré pour le moment.</p>
            ) : (
              data.customers.map((c) => (
                <div key={c.normalizedPhone} className="space-y-2 rounded-lg border border-stone-200 p-3 text-xs">
                  <div className="flex justify-between">
                    <strong>
                      {c.latestName} ({c.displayPhone})
                    </strong>
                    <span>
                      {c.ordersCount} cmd · {c.totalSpentFcfa.toLocaleString("fr-FR")} FCFA
                    </span>
                  </div>
                  {c.notes.length > 0 ? (
                    <ul className="space-y-0.5 text-stone-600">
                      {c.notes.map((n, idx) => (
                        <li key={idx}>• {n}</li>
                      ))}
                    </ul>
                  ) : null}
                  <div className="flex gap-2">
                    <input
                      value={noteInputs[c.normalizedPhone] ?? ""}
                      onChange={(e) =>
                        setNoteInputs((prev) => ({ ...prev, [c.normalizedPhone]: e.target.value }))
                      }
                      placeholder="Ajouter une note interne..."
                      className="flex-1 rounded border border-stone-300 px-2 py-1"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const note = noteInputs[c.normalizedPhone] ?? "";
                        if (!note.trim()) return;
                        sendJson(
                          "/api/admin/refs",
                          "POST",
                          { action: "customerNote", phone: c.normalizedPhone, note },
                          "Note client ajoutée.",
                        ).then((ok) => {
                          if (ok) {
                            setNoteInputs((prev) => ({ ...prev, [c.normalizedPhone]: "" }));
                          }
                        });
                      }}
                      className="rounded bg-stone-900 px-3 py-1 font-semibold text-white"
                    >
                      Noter
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-4">
            <h2 className="text-sm font-bold text-stone-900">Messages de contact (#388)</h2>
            {data.contactMessages.length === 0 ? (
              <p className="text-xs text-stone-500">Aucun message reçu.</p>
            ) : (
              data.contactMessages.map((m) => (
                <div key={m.id} className="space-y-1.5 rounded-lg border border-stone-200 p-3 text-xs">
                  <div className="flex justify-between">
                    <strong>
                      {m.name} ({m.phone}) — {m.subject}
                    </strong>
                    <span className="rounded bg-stone-100 px-2 py-0.5 font-semibold">{m.status}</span>
                  </div>
                  <p className="text-stone-700">{m.message}</p>
                  {m.status === "nouveau" ? (
                    <button
                      type="button"
                      onClick={() =>
                        sendJson(
                          "/api/admin/refs",
                          "POST",
                          { action: "processContact", id: m.id, note: "Traité par l'équipe" },
                          "Message marqué comme traité.",
                        )
                      }
                      className="rounded bg-emerald-700 px-2.5 py-1 font-semibold text-white"
                    >
                      Marquer comme traité
                    </button>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </div>
      ) : null}

      {tab === "refs" ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendJson(
                "/api/admin/refs",
                "POST",
                { action: "category", name: catName, universe: catUniverse },
                "Catégorie enregistrée.",
              ).then((ok) => {
                if (ok) setCatName("");
              });
            }}
            className="space-y-3 rounded-xl border border-stone-200 bg-white p-4"
          >
            <h3 className="text-sm font-bold text-stone-900">Catégories (#370)</h3>
            <ul className="space-y-1 text-xs text-stone-600">
              {data.categories.map((c) => (
                <li key={c.id}>
                  • {c.name} ({c.universe})
                </li>
              ))}
            </ul>
            <input
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Nouvelle catégorie"
              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
            />
            <select
              value={catUniverse}
              onChange={(e) => setCatUniverse(e.target.value as Universe)}
              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
            >
              <option value="homme">Homme</option>
              <option value="femme">Femme</option>
            </select>
            <button
              type="submit"
              className="w-full rounded-lg bg-stone-900 py-2 text-xs font-semibold text-white"
            >
              Ajouter catégorie
            </button>
          </form>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendJson(
                "/api/admin/refs",
                "POST",
                { action: "zone", name: zoneName, feeFcfa: Number(zoneFee) },
                "Zone de livraison ajoutée.",
              ).then((ok) => {
                if (ok) setZoneName("");
              });
            }}
            className="space-y-3 rounded-xl border border-stone-200 bg-white p-4"
          >
            <h3 className="text-sm font-bold text-stone-900">Zones de livraison (#370)</h3>
            <ul className="space-y-1 text-xs text-stone-600">
              {data.deliveryZones.map((z) => (
                <li key={z.id} className="flex justify-between">
                  <span>{z.name}</span>
                  <strong>{z.feeFcfa.toLocaleString("fr-FR")} F</strong>
                </li>
              ))}
            </ul>
            <input
              required
              value={zoneName}
              onChange={(e) => setZoneName(e.target.value)}
              placeholder="Nom de la zone"
              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
            />
            <input
              required
              type="number"
              min={0}
              value={zoneFee}
              onChange={(e) => setZoneFee(e.target.value)}
              placeholder="Tarif FCFA"
              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-stone-900 py-2 text-xs font-semibold text-white"
            >
              Ajouter zone
            </button>
          </form>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendJson(
                "/api/admin/refs",
                "POST",
                {
                  action: "promo",
                  code: promoCode,
                  discountPercent: Number(promoDiscount),
                  minSubtotalFcfa: Number(promoMin),
                },
                "Code promo enregistré.",
              ).then((ok) => {
                if (ok) setPromoCode("");
              });
            }}
            className="space-y-3 rounded-xl border border-stone-200 bg-white p-4"
          >
            <h3 className="text-sm font-bold text-stone-900">Codes promo (#372)</h3>
            <ul className="space-y-1.5 text-xs text-stone-600">
              {data.promoCodes.map((p) => (
                <li key={p.code} className="flex items-center justify-between">
                  <span>
                    <strong>{p.code}</strong> (-{p.discountPercent}%, min {p.minSubtotalFcfa} F)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      sendJson(
                        "/api/admin/refs",
                        "POST",
                        {
                          action: "promo",
                          code: p.code,
                          discountPercent: p.discountPercent,
                          minSubtotalFcfa: p.minSubtotalFcfa,
                          active: !p.active,
                        },
                        `Code ${p.code} ${p.active ? "désactivé" : "activé"}.`,
                      )
                    }
                    className="rounded border px-2 py-0.5 text-[11px]"
                  >
                    {p.active ? "Actif" : "Inactif"}
                  </button>
                </li>
              ))}
            </ul>
            <input
              required
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value)}
              placeholder="Code (ex. TABASKI20)"
              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm uppercase"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                type="number"
                min={1}
                max={90}
                value={promoDiscount}
                onChange={(e) => setPromoDiscount(e.target.value)}
                placeholder="% remise"
                className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
              />
              <input
                required
                type="number"
                min={0}
                value={promoMin}
                onChange={(e) => setPromoMin(e.target.value)}
                placeholder="Min FCFA"
                className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-stone-900 py-2 text-xs font-semibold text-white"
            >
              Enregistrer code promo
            </button>
          </form>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendJson(
                "/api/admin/refs",
                "POST",
                {
                  action: "sizeGuide",
                  universe: guideUniverse,
                  row: {
                    size: guideSize,
                    chestCm: guideChest,
                    waistCm: guideWaist,
                    lengthCm: guideLength,
                  },
                },
                "Guide des tailles mis à jour.",
              ).then((ok) => {
                if (ok) {
                  setGuideSize("");
                  setGuideChest("");
                  setGuideWaist("");
                  setGuideLength("");
                }
              });
            }}
            className="space-y-3 rounded-xl border border-stone-200 bg-white p-4 lg:col-span-2"
          >
            <h3 className="text-sm font-bold text-stone-900">Guides des tailles (#370)</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {data.sizeGuides.map((g) => (
                <div key={g.id} className="rounded-lg border border-stone-200 p-2.5 text-xs">
                  <p className="font-semibold text-stone-900">{g.title}</p>
                  <ul className="mt-1 space-y-0.5 text-stone-600">
                    {g.rows.map((r) => (
                      <li key={r.size}>
                        <strong>{r.size}</strong> : Poitrine {r.chestCm} · Taille {r.waistCm} · Long. {r.lengthCm}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="grid gap-2 sm:grid-cols-5">
              <select
                value={guideUniverse}
                onChange={(e) => setGuideUniverse(e.target.value as Universe)}
                className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
              >
                <option value="homme">Homme</option>
                <option value="femme">Femme</option>
              </select>
              <input
                required
                value={guideSize}
                onChange={(e) => setGuideSize(e.target.value)}
                placeholder="Taille (ex. XXL)"
                className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs uppercase"
              />
              <input
                value={guideChest}
                onChange={(e) => setGuideChest(e.target.value)}
                placeholder="Poitrine (cm)"
                className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
              />
              <input
                value={guideWaist}
                onChange={(e) => setGuideWaist(e.target.value)}
                placeholder="Tour taille (cm)"
                className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
              />
              <input
                value={guideLength}
                onChange={(e) => setGuideLength(e.target.value)}
                placeholder="Longueur"
                className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white"
            >
              Ajouter / Mettre à jour la ligne
            </button>
          </form>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendJson(
                "/api/admin/refs",
                "POST",
                {
                  action: "settings",
                  patch: {
                    whatsappPhone,
                    lowStockThreshold: Math.max(0, Number(lowStockThreshold) || 3),
                  },
                },
                "Réglages généraux enregistrés.",
              );
            }}
            className="space-y-3 rounded-xl border border-stone-200 bg-white p-4"
          >
            <h3 className="text-sm font-bold text-stone-900">Réglages boutique (#370)</h3>
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-stone-700">Numéro WhatsApp (format 221...)</span>
              <input
                required
                value={whatsappPhone}
                onChange={(e) => setWhatsappPhone(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-stone-700">Seuil alerte stock faible</span>
              <input
                required
                type="number"
                min={0}
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
              />
            </label>
            <button
              type="submit"
              className="w-full rounded-lg bg-stone-900 py-2 text-xs font-semibold text-white"
            >
              Enregistrer réglages
            </button>
          </form>
        </div>
      ) : null}

      {tab === "cms" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendJson(
                "/api/admin/refs",
                "POST",
                { action: "contentPage", slug: selectedPageSlug, title: pageTitle, body: pageBody },
                `Page /pages/${selectedPageSlug} mise à jour.`,
              );
            }}
            className="space-y-3 rounded-xl border border-stone-200 bg-white p-4"
          >
            <h2 className="text-sm font-bold text-stone-900">Pages éditoriales &amp; légales (#387, #404)</h2>
            <select
              value={selectedPageSlug}
              onChange={(e) => {
                const slug = e.target.value;
                setSelectedPageSlug(slug);
                const found = data.contentPages.find((p) => p.slug === slug);
                if (found) {
                  setPageTitle(found.title);
                  setPageBody(found.body);
                }
              }}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            >
              {data.contentPages.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.title} (/pages/{p.slug})
                </option>
              ))}
            </select>
            <input
              required
              value={pageTitle}
              onChange={(e) => setPageTitle(e.target.value)}
              placeholder="Titre"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
            <textarea
              required
              rows={5}
              value={pageBody}
              onChange={(e) => setPageBody(e.target.value)}
              className="w-full rounded-lg border border-stone-300 p-3 text-xs"
            />
            <button
              type="submit"
              className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white"
            >
              Enregistrer la page
            </button>
          </form>

          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendJson(
                  "/api/admin/refs",
                  "POST",
                  {
                    action: "settings",
                    patch: {
                      heroDealTitle: dealTitle,
                      metaPixelEnabled: metaEnabled,
                      metaPixelId,
                      tiktokPixelEnabled: tiktokEnabled,
                      tiktokPixelId,
                    },
                  },
                  "Réglages accueil et pixels enregistrés.",
                );
              }}
              className="space-y-3 rounded-xl border border-stone-200 bg-white p-4 text-xs"
            >
              <h2 className="text-sm font-bold text-stone-900">Bonnes affaires &amp; Pixels (#386, #405)</h2>
              <input
                value={dealTitle}
                onChange={(e) => setDealTitle(e.target.value)}
                placeholder="Titre Bonnes affaires"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={metaEnabled}
                    onChange={(e) => setMetaPixelEnabledOrUpdate(e.target.checked)}
                  />
                  Activer Pixel Meta
                </label>
                <input
                  value={metaPixelId}
                  onChange={(e) => setMetaPixelId(e.target.value)}
                  placeholder="ID Pixel Meta"
                  className="rounded border border-stone-300 px-2 py-1"
                />
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={tiktokEnabled}
                    onChange={(e) => setTiktokEnabled(e.target.checked)}
                  />
                  Activer Pixel TikTok
                </label>
                <input
                  value={tiktokPixelId}
                  onChange={(e) => setTiktokPixelId(e.target.value)}
                  placeholder="ID Pixel TikTok"
                  className="rounded border border-stone-300 px-2 py-1"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-stone-900 px-4 py-2 font-semibold text-white"
              >
                Enregistrer réglages
              </button>
            </form>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendJson(
                  "/api/admin/refs",
                  "POST",
                  {
                    action: "banner",
                    title: bannerTitle,
                    subtitle: bannerSubtitle,
                    ctaLabel: "Découvrir",
                    ctaHref: bannerHref,
                  },
                  "Bannière ajoutée à l'accueil.",
                ).then((ok) => {
                  if (ok) {
                    setBannerTitle("");
                    setBannerSubtitle("");
                  }
                });
              }}
              className="space-y-2 rounded-xl border border-stone-200 bg-white p-4 text-xs"
            >
              <h3 className="text-sm font-bold text-stone-900">Ajouter une bannière d&apos;accueil (#386)</h3>
              <input
                required
                value={bannerTitle}
                onChange={(e) => setBannerTitle(e.target.value)}
                placeholder="Titre bannière"
                className="w-full rounded border border-stone-300 px-3 py-1.5"
              />
              <input
                value={bannerSubtitle}
                onChange={(e) => setBannerSubtitle(e.target.value)}
                placeholder="Sous-titre"
                className="w-full rounded border border-stone-300 px-3 py-1.5"
              />
              <input
                value={bannerHref}
                onChange={(e) => setBannerHref(e.target.value)}
                placeholder="Lien (/catalogue?univers=femme)"
                className="w-full rounded border border-stone-300 px-3 py-1.5"
              />
              <button
                type="submit"
                className="rounded-lg bg-orange-700 px-4 py-1.5 font-semibold text-white"
              >
                Publier bannière
              </button>
            </form>

            <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-xs text-stone-700">
              <strong className="text-stone-900">Serveur MCP catalogue &amp; stock (#394) :</strong>{" "}
              <code>POST /api/mcp</code> (outils : <code>list_stock</code>, <code>create_product_draft</code> — aucun accès aux commandes, paiements ni comptes).
            </div>
          </div>
        </div>
      ) : null}

      {tab === "team" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-4">
            <h2 className="text-sm font-bold text-stone-900">Comptes back-office (#389)</h2>
            {data.adminUsers.map((user) => (
              <div
                key={user.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-200 p-3 text-xs"
              >
                <div>
                  <p className="font-bold text-stone-900">{user.name}</p>
                  <p className="text-stone-500">
                    {user.email} · {user.role} · 2FA : {user.twoFactorEnabled ? "Active" : "Réinitialisée"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      sendJson(
                        "/api/admin/refs",
                        "POST",
                        {
                          action: "updateAdmin",
                          userId: user.id,
                          role: user.role === "admin" ? "gestionnaire" : "admin",
                        },
                        `Rôle modifié pour ${user.name}.`,
                      )
                    }
                    className="rounded border border-stone-300 px-2 py-1"
                  >
                    Basculer rôle
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      sendJson(
                        "/api/admin/refs",
                        "POST",
                        { action: "updateAdmin", userId: user.id, active: !user.active },
                        `Compte ${user.active ? "désactivé" : "activé"}.`,
                      )
                    }
                    className="rounded border border-stone-300 px-2 py-1"
                  >
                    {user.active ? "Désactiver" : "Activer"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      sendJson(
                        "/api/admin/refs",
                        "POST",
                        { action: "updateAdmin", userId: user.id, resetTwoFactor: true },
                        `2FA réinitialisée pour ${user.name}.`,
                      )
                    }
                    className="rounded border border-stone-300 px-2 py-1"
                  >
                    Reset 2FA
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendJson(
                "/api/admin/refs",
                "POST",
                {
                  action: "inviteAdmin",
                  email: inviteEmail,
                  name: inviteName,
                  role: inviteRole,
                },
                "Invitation envoyée.",
              ).then((ok) => {
                if (ok) {
                  setInviteEmail("");
                  setInviteName("");
                }
              });
            }}
            className="h-fit space-y-3 rounded-xl border border-stone-200 bg-white p-4"
          >
            <h2 className="text-sm font-bold text-stone-900">Inviter un collaborateur (#389)</h2>
            <input
              required
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder="Nom complet"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
            <input
              required
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="Email professionnel"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as AdminRole)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            >
              <option value="gestionnaire">Gestionnaire</option>
              <option value="admin">Administrateur</option>
            </select>
            <button
              type="submit"
              className="w-full rounded-lg bg-stone-900 py-2 text-sm font-semibold text-white"
            >
              Inviter
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );

  function setMetaPixelEnabledOrUpdate(checked: boolean) {
    setMetaEnabled(checked);
  }
}
