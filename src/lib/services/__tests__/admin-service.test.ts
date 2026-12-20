import { beforeEach, describe, expect, it } from "vitest";
import {
  adjustVariantStock,
  assignOrderCourier,
  createReturnRequest,
  exportProductsCsv,
  getSalesDashboardStats,
  inviteAdminUser,
  processReturnRequest,
  updateAdminUser,
  upsertAdminProduct,
  upsertPromoCode,
} from "@/lib/services/admin-service";
import {
  createOrder,
  findOrderForTracking,
  resetOrderRateLimit,
} from "@/lib/services/order-service";
import { notificationAdapter } from "@/lib/adapters/notifications";
import { findVariantWithProduct, getStore, resetStore } from "@/lib/store/memory-store";

describe("Admin & Tracking Services (#367, #369-#372, #384, #389, #390, #392, #393)", () => {
  beforeEach(() => {
    resetStore();
    resetOrderRateLimit();
    notificationAdapter.clearAlerts();
  });

  it("creates products, logs stock movements, and neutralizes CSV formula injection", () => {
    const product = upsertAdminProduct({
      name: "=HYPERLINK(\"http://evil\",\"Kaftan\")",
      description: "Test sécurité CSV",
      universe: "femme",
      categorySlug: "robes-femme",
      priceFcfa: 30000,
      published: true,
      isNew: true,
      variants: [{ color: "Or", size: "M", stock: 4, sku: "DD-TEST-1" }],
    });

    const firstVariant = product.variants[0];
    expect(firstVariant).toBeDefined();
    if (!firstVariant) return;

    adjustVariantStock(firstVariant.id, 7, "Réassort");
    expect(findVariantWithProduct(firstVariant.id)?.variant.stock).toBe(7);
    expect(getStore().stockMovements.length).toBeGreaterThanOrEqual(2);

    const csv = exportProductsCsv();
    expect(csv).toContain("\"'=HYPERLINK");
  });

  it("computes Homme/Femme sales stats and triggers low-stock Telegram alerts", async () => {
    const order = await createOrder({
      items: [
        { variantId: "var-1-bleu-m", quantity: 1 }, // Homme 45000
        { variantId: "var-3-emeraude-l", quantity: 1 }, // Femme 35000, stock 2 -> 1 (low stock!)
      ],
      customerName: "Khadija Sow",
      customerPhone: "+221 77 333 44 55",
      deliveryAddress: "Ngor",
      deliveryZoneId: "zone-almadies",
      paymentMethod: "paiement_livraison",
    });

    const stats = getSalesDashboardStats();
    expect(stats.hommeRevenueFcfa).toBe(45000);
    expect(stats.femmeRevenueFcfa).toBe(35000);
    expect(stats.queuedAlerts.some((a) => a.type === "low_stock")).toBe(true);

    // Tracking by token and by orderNumber + normalized phone
    expect(findOrderForTracking({ token: order.trackingToken })?.id).toBe(order.id);
    expect(
      findOrderForTracking({ orderNumber: order.orderNumber, phone: "773334455" })?.id,
    ).toBe(order.id);
  });

  it("manages promo codes, team accounts, couriers, and returns with restock", async () => {
    const promo = upsertPromoCode({
      code: "tabaski20",
      discountPercent: 20,
      minSubtotalFcfa: 25000,
    });
    expect(promo.code).toBe("TABASKI20");

    const invited = inviteAdminUser({
      email: "staff@dakardress.local",
      name: "Oumar Sy",
      role: "gestionnaire",
    });
    const updated = updateAdminUser(invited.id, { role: "admin", resetTwoFactor: true });
    expect(updated.role).toBe("admin");
    expect(updated.twoFactorEnabled).toBe(false);

    const order = await createOrder({
      items: [{ variantId: "var-4-bordeaux-m", quantity: 1 }],
      customerName: "Mariama Ba",
      customerPhone: "774445566",
      deliveryAddress: "Fass",
      deliveryZoneId: "zone-dakar-centre",
      paymentMethod: "paiement_livraison",
    });

    assignOrderCourier(order.id, "cour-1");
    expect(getStore().orders.find((o) => o.id === order.id)?.courierId).toBe("cour-1");

    const ret = createReturnRequest({
      orderNumber: order.orderNumber,
      customerPhone: "774445566",
      variantId: "var-4-bordeaux-m",
      reason: "Trop petit",
      desiredAction: "echange_taille",
      desiredSize: "L",
    });

    expect(findVariantWithProduct("var-4-bordeaux-m")?.variant.stock).toBe(3);
    processReturnRequest(ret.id, "approuvee", true);
    expect(findVariantWithProduct("var-4-bordeaux-m")?.variant.stock).toBe(4);
  });
});
