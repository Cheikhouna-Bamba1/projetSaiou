import { beforeEach, describe, expect, it } from "vitest";
import {
  addCustomerNote,
  assignOrderCourier,
  createContactMessage,
  getSalesDashboardStats,
  importProductsCsv,
  listCustomersSummary,
  markContactMessageProcessed,
  recordOrderCodCollection,
  upsertContentPage,
} from "@/lib/services/admin-service";
import { createOrder, resetOrderRateLimit } from "@/lib/services/order-service";
import { generateDeliverySlipPdf, generateOrderReceiptPdf } from "@/lib/services/pdf-service";
import { handleMcpRpc } from "@/lib/services/mcp-service";
import { findVariantWithProduct, getStore, resetStore } from "@/lib/store/memory-store";

describe("Extended Features (#385-#394, #405)", () => {
  beforeEach(() => {
    resetStore();
    resetOrderRateLimit();
  });

  it("generates valid PDF receipts and delivery slips (#385, #393)", async () => {
    const order = await createOrder({
      items: [{ variantId: "var-1-bleu-m", quantity: 1 }],
      customerName: "Samba Ndiaye",
      customerPhone: "770009988",
      deliveryAddress: "Plateau",
      deliveryZoneId: "zone-dakar-centre",
      paymentMethod: "paiement_livraison",
    });

    const receipt = Buffer.from(generateOrderReceiptPdf(order)).toString("utf8");
    expect(receipt.startsWith("%PDF-1.4")).toBe(true);
    expect(receipt).toContain("DAKAR DRESS - RECU DE COMMANDE");
    expect(receipt).toContain(order.orderNumber);
    expect(receipt.trim().endsWith("%%EOF")).toBe(true);

    const slip = Buffer.from(generateDeliverySlipPdf(order, "Ibrahima Fall")).toString("utf8");
    expect(slip).toContain("BON DE LIVRAISON");
    expect(slip).toContain("Ibrahima Fall");
  });

  it("imports CSV products and updates existing SKUs (#390)", () => {
    const csv = [
      "name,universe,category,price_fcfa,color,size,stock,sku",
      "Grand Boubou Bazin Royal Brodé,homme,boubous-homme,45000,Bleu Nuit,M,12,DD-H-001-BM",
      "Caftan Soie Dakar,femme,robes-femme,39000,Ivoire,M,4,DD-CSV-NEW-1",
    ].join("\n");

    const res = importProductsCsv(csv);
    expect(res.updated).toBe(1);
    expect(res.created).toBe(1);
    expect(findVariantWithProduct("var-1-bleu-m")?.variant.stock).toBe(12);
    expect(getStore().products.some((p) => p.name === "Caftan Soie Dakar")).toBe(true);
  });

  it("groups accountless customers, tracks UTM stats, and records COD remittances (#391, #393, #405)", async () => {
    const order1 = await createOrder({
      items: [{ variantId: "var-2-sable-m", quantity: 1 }],
      customerName: "Binta Diallo",
      customerPhone: "+221 77 123 45 67",
      deliveryAddress: "Médina",
      deliveryZoneId: "zone-dakar-centre",
      paymentMethod: "paiement_livraison",
      utm: { source: "tiktok", medium: "cpc", campaign: "tabaski" },
    });

    await createOrder({
      items: [{ variantId: "var-2-noir-l", quantity: 1 }],
      customerName: "Binta Diallo",
      customerPhone: "771234567",
      deliveryAddress: "Médina",
      deliveryZoneId: "zone-dakar-centre",
      paymentMethod: "paiement_livraison",
      utm: { source: "tiktok" },
    });

    assignOrderCourier(order1.id, "cour-1");
    recordOrderCodCollection(order1.id, order1.quote.totalFcfa, false);

    addCustomerNote("771234567", "Cliente fidèle, préfère livraison matin");
    const customers = listCustomersSummary();
    expect(customers).toHaveLength(1);
    expect(customers[0]?.ordersCount).toBe(2);
    expect(customers[0]?.notes[0]).toContain("fidèle");

    const stats = getSalesDashboardStats();
    expect(stats.utmBreakdown.tiktok?.orders).toBe(2);
    expect(stats.courierSummary.find((c) => c.courierId === "cour-1")?.pendingRemitFcfa).toBe(
      order1.quote.totalFcfa,
    );
  });

  it("manages CMS pages and contact messages (#387, #388)", () => {
    const page = upsertContentPage({
      slug: "faq",
      title: "FAQ Mise à jour",
      body: "Livraison 24h.",
    });
    expect(page.title).toBe("FAQ Mise à jour");

    const msg = createContactMessage({
      name: "Moussa",
      phone: "775554433",
      subject: "Taille L",
      message: "Disponible ?",
    });
    expect(msg.status).toBe("nouveau");
    const processed = markContactMessageProcessed(msg.id, "Répondu sur WhatsApp");
    expect(processed.status).toBe("traite");
  });

  it("exposes catalog/stock MCP tools safely without exposing orders or accounts (#394)", () => {
    const list = handleMcpRpc({ jsonrpc: "2.0", id: 1, method: "tools/list" });
    expect("result" in list).toBe(true);

    const draftRes = handleMcpRpc({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: {
        name: "create_product_draft",
        arguments: { name: "Chemise Wax IA", universe: "homme", priceFcfa: 22000, stock: 3 },
      },
    });
    expect("result" in draftRes).toBe(true);
    const created = getStore().products.find((p) => p.name === "Chemise Wax IA");
    expect(created?.published).toBe(false);

    const forbidden = handleMcpRpc({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "list_orders", arguments: {} },
    });
    expect("error" in forbidden).toBe(true);
  });
});
