import { beforeEach, describe, expect, it } from "vitest";
import {
  calculateOrderQuote,
  createOrder,
  resetOrderRateLimit,
  transitionOrderStatus,
} from "@/lib/services/order-service";
import { findVariantWithProduct, resetStore } from "@/lib/store/memory-store";
import { sanitizeLogPayload } from "@/lib/adapters/logger";
import { t } from "@/lib/i18n";

describe("Order Service (#364, #371) & Helpers (#383, #403)", () => {
  beforeEach(() => {
    resetStore();
    resetOrderRateLimit();
  });

  it("calculates server-side quote with promo code and delivery fee", () => {
    const quote = calculateOrderQuote({
      items: [{ variantId: "var-1-bleu-m", quantity: 1 }],
      deliveryZoneId: "zone-dakar-centre",
      promoCode: "bienvenue10",
    });

    expect(quote.subtotalFcfa).toBe(45000);
    expect(quote.discountFcfa).toBe(4500);
    expect(quote.deliveryFeeFcfa).toBe(1500);
    expect(quote.totalFcfa).toBe(42000);
    expect(quote.appliedPromoCode).toBe("BIENVENUE10");
  });

  it("reserves stock atomically and rolls back completely if one item fails", async () => {
    await expect(
      createOrder({
        items: [
          { variantId: "var-1-bleu-m", quantity: 2 },
          { variantId: "var-3-emeraude-l", quantity: 99 },
        ],
        customerName: "Awa Ndiaye",
        customerPhone: "770001122",
        deliveryAddress: "Plateau Rue Carnot",
        deliveryZoneId: "zone-dakar-centre",
        paymentMethod: "paydunya",
      }),
    ).rejects.toThrow("Stock insuffisant");

    // First variant stock must remain untouched (6)
    expect(findVariantWithProduct("var-1-bleu-m")?.variant.stock).toBe(6);
  });

  it("creates order, decrements stock, and restores stock on cancellation", async () => {
    const order = await createOrder({
      items: [{ variantId: "var-1-bleu-m", quantity: 2 }],
      customerName: "Moussa Diop",
      customerPhone: "771112233",
      deliveryAddress: "Almadies",
      deliveryZoneId: "zone-almadies",
      paymentMethod: "paiement_livraison",
    });

    expect(order.status).toBe("confirmee");
    expect(findVariantWithProduct("var-1-bleu-m")?.variant.stock).toBe(4);

    const cancelled = transitionOrderStatus(order.id, "annulee", "Client annulé");
    expect(cancelled.status).toBe("annulee");
    expect(findVariantWithProduct("var-1-bleu-m")?.variant.stock).toBe(6);
  });

  it("redacts personal data in structured logs and resolves i18n keys", () => {
    const redacted = sanitizeLogPayload({
      orderId: "ord_1",
      customerPhone: "770000000",
      deliveryAddress: "Dakar",
    });
    expect(redacted.orderId).toBe("ord_1");
    expect(redacted.customerPhone).toBe("[REDACTED]");
    expect(redacted.deliveryAddress).toBe("[REDACTED]");
    expect(t("brand.name")).toBe("Dakar Dress");
  });
});
