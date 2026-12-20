import { beforeEach, describe, expect, it } from "vitest";
import { createOrder, resetOrderRateLimit } from "@/lib/services/order-service";
import { handlePayDunyaIpn, initiateOrderPayment } from "@/lib/services/payment-service";
import { getStore, resetStore } from "@/lib/store/memory-store";

describe("Payment Service (#373)", () => {
  beforeEach(() => {
    resetStore();
    resetOrderRateLimit();
  });

  it("initiates invoice, confirms order via IPN, and handles idempotent replays", async () => {
    const order = await createOrder({
      items: [{ variantId: "var-2-sable-m", quantity: 1 }],
      customerName: "Fatou Fall",
      customerPhone: "772223344",
      deliveryAddress: "Médina",
      deliveryZoneId: "zone-dakar-centre",
      paymentMethod: "paydunya",
    });

    const payment = await initiateOrderPayment(order.id, "http://localhost:3000");
    expect(payment.status).toBe("pending");
    expect(payment.invoiceToken).toContain("mock_inv_");

    const firstIpn = await handlePayDunyaIpn({
      invoiceToken: payment.invoiceToken,
      status: "completed",
    });
    expect(firstIpn.idempotentReplay).toBe(false);
    expect(firstIpn.payment.status).toBe("completed");

    const updatedOrder = getStore().orders.find((o) => o.id === order.id);
    expect(updatedOrder?.paid).toBe(true);
    expect(updatedOrder?.status).toBe("confirmee");

    const replayIpn = await handlePayDunyaIpn({
      invoiceToken: payment.invoiceToken,
      status: "completed",
    });
    expect(replayIpn.idempotentReplay).toBe(true);
    expect(updatedOrder?.history.filter((h) => h.status === "confirmee")).toHaveLength(1);
  });
});
