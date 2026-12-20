import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET as getStoreConfig } from "@/app/api/store/config/route";
import { POST as postQuote } from "@/app/api/orders/quote/route";
import { POST as postOrder } from "@/app/api/orders/route";
import { GET as getPaymentStatus } from "@/app/api/payments/paydunya/status/route";
import { POST as postIpn } from "@/app/api/payments/paydunya/ipn/route";
import { POST as postInitiate } from "@/app/api/payments/paydunya/initiate/route";
import { GET as getTrack, POST as postReturn } from "@/app/api/orders/track/route";
import { GET as getReceipt } from "@/app/api/orders/receipt/route";
import { PATCH as patchAdminOrder } from "@/app/api/admin/orders/route";
import { GET as getDeliverySlip } from "@/app/api/admin/orders/delivery-slip/route";
import { PATCH as patchAdminProduct, POST as postAdminProduct } from "@/app/api/admin/products/route";
import { POST as postAdminRefs } from "@/app/api/admin/refs/route";
import { POST as postMcp } from "@/app/api/mcp/route";
import { resetOrderRateLimit } from "@/lib/services/order-service";
import { notificationAdapter } from "@/lib/adapters/notifications";
import { findVariantWithProduct, getStore, resetStore } from "@/lib/store/memory-store";

function jsonReq(url: string, method: string, body: unknown): NextRequest {
  return new NextRequest(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("End-to-End Customer & Admin Journey (#374)", () => {
  beforeEach(() => {
    resetStore();
    resetOrderRateLimit();
    notificationAdapter.clearAlerts();
  });

  it("completes full checkout, failed PayDunya retry, IPN confirmation, tracking, PDF receipt, and return restock", async () => {
    // 1. Store config
    const cfgRes = await getStoreConfig();
    const cfgJson = (await cfgRes.json()) as { ok: boolean; deliveryZones: Array<{ id: string }> };
    expect(cfgJson.ok).toBe(true);
    expect(cfgJson.deliveryZones.length).toBeGreaterThan(0);

    // 2. Quote
    const quoteRes = await postQuote(
      jsonReq("http://localhost:3000/api/orders/quote", "POST", {
        items: [{ variantId: "var-1-bleu-m", quantity: 1 }],
        deliveryZoneId: "zone-dakar-centre",
        promoCode: "BIENVENUE10",
      }),
    );
    const quoteJson = (await quoteRes.json()) as { ok: boolean; quote: { totalFcfa: number } };
    expect(quoteJson.ok).toBe(true);
    expect(quoteJson.quote.totalFcfa).toBe(42000);

    // 3. Create order with PayDunya + UTM
    const orderRes = await postOrder(
      jsonReq("http://localhost:3000/api/orders", "POST", {
        items: [{ variantId: "var-1-bleu-m", quantity: 1 }],
        customerName: "Aminata Sow",
        customerPhone: "778889900",
        deliveryAddress: "Plateau Avenue Lamine Guèye",
        deliveryZoneId: "zone-dakar-centre",
        promoCode: "BIENVENUE10",
        paymentMethod: "paydunya",
        utm: { source: "instagram", medium: "story", campaign: "eid" },
      }),
    );
    const orderJson = (await orderRes.json()) as {
      ok: boolean;
      order: { id: string; orderNumber: string; trackingToken: string };
      payment: { invoiceToken: string; paymentUrl: string };
    };
    expect(orderJson.ok).toBe(true);
    expect(orderJson.payment.invoiceToken).toContain("mock_inv_");

    // 4a. Simulate first payment failure -> status failed
    const failIpnRes = await postIpn(
      jsonReq("http://localhost:3000/api/payments/paydunya/ipn", "POST", {
        invoiceToken: orderJson.payment.invoiceToken,
        status: "failed",
      }),
    );
    expect(((await failIpnRes.json()) as { paymentStatus: string }).paymentStatus).toBe("failed");

    const statusAfterFail = await getPaymentStatus(
      new NextRequest(
        `http://localhost:3000/api/payments/paydunya/status?token=${encodeURIComponent(orderJson.payment.invoiceToken)}`,
      ),
    );
    expect(((await statusAfterFail.json()) as { order: { paid: boolean } }).order.paid).toBe(false);

    // 4b. Retry payment -> new invoice -> IPN completed -> idempotent replay
    const retryRes = await postInitiate(
      jsonReq("http://localhost:3000/api/payments/paydunya/initiate", "POST", {
        orderId: orderJson.order.id,
      }),
    );
    const retryJson = (await retryRes.json()) as {
      ok: boolean;
      payment: { invoiceToken: string };
    };
    expect(retryJson.ok).toBe(true);

    const okIpnRes = await postIpn(
      jsonReq("http://localhost:3000/api/payments/paydunya/ipn", "POST", {
        invoiceToken: retryJson.payment.invoiceToken,
        status: "completed",
      }),
    );
    const okIpnJson = (await okIpnRes.json()) as { idempotentReplay: boolean; paymentStatus: string };
    expect(okIpnJson.idempotentReplay).toBe(false);
    expect(okIpnJson.paymentStatus).toBe("completed");

    // 5. Accountless tracking + PDF receipt
    const trackRes = await getTrack(
      new NextRequest(
        `http://localhost:3000/api/orders/track?orderNumber=${orderJson.order.orderNumber}&phone=778889900`,
      ),
    );
    const trackJson = (await trackRes.json()) as {
      ok: boolean;
      order: { paid: boolean; status: string };
    };
    expect(trackJson.ok).toBe(true);
    expect(trackJson.order.paid).toBe(true);
    expect(trackJson.order.status).toBe("confirmee");

    const receiptRes = await getReceipt(
      new NextRequest(
        `http://localhost:3000/api/orders/receipt?token=${encodeURIComponent(orderJson.order.trackingToken)}`,
      ),
    );
    expect(receiptRes.status).toBe(200);
    expect(receiptRes.headers.get("Content-Type")).toBe("application/pdf");

    // 6. Admin assigns courier, downloads delivery slip, customer requests return -> admin restocks
    await patchAdminOrder(
      jsonReq("http://localhost:3000/api/admin/orders", "PATCH", {
        orderId: orderJson.order.id,
        courierId: "cour-1",
      }),
    );
    const slipRes = await getDeliverySlip(
      new NextRequest(
        `http://localhost:3000/api/admin/orders/delivery-slip?orderId=${encodeURIComponent(orderJson.order.id)}`,
      ),
    );
    expect(slipRes.status).toBe(200);
    expect(slipRes.headers.get("Content-Type")).toBe("application/pdf");

    const retRes = await postReturn(
      jsonReq("http://localhost:3000/api/orders/track", "POST", {
        orderNumber: orderJson.order.orderNumber,
        customerPhone: "778889900",
        variantId: "var-1-bleu-m",
        desiredAction: "echange_taille",
        desiredSize: "L",
        reason: "Un peu juste",
      }),
    );
    const retJson = (await retRes.json()) as { ok: boolean; returnRequest: { id: string } };
    expect(retJson.ok).toBe(true);
    expect(findVariantWithProduct("var-1-bleu-m")?.variant.stock).toBe(5);

    await postAdminRefs(
      jsonReq("http://localhost:3000/api/admin/refs", "POST", {
        action: "processReturn",
        returnId: retJson.returnRequest.id,
        status: "approuvee",
        restock: true,
      }),
    );
    expect(findVariantWithProduct("var-1-bleu-m")?.variant.stock).toBe(6);
  });

  it("supports MCP draft -> Admin publish and size guide management (#369, #370, #394)", async () => {
    const mcpRes = await postMcp(
      jsonReq("http://localhost:3000/api/mcp", "POST", {
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
          name: "create_product_draft",
          arguments: { name: "Boubou Soie IA", universe: "homme", priceFcfa: 55000, stock: 2 },
        },
      }),
    );
    const mcpJson = (await mcpRes.json()) as {
      result: { content: Array<{ text: string }> };
    };
    const created = JSON.parse(mcpJson.result.content[0]?.text ?? "{}") as {
      id: string;
      published: boolean;
    };
    expect(created.published).toBe(false);

    const pubRes = await patchAdminProduct(
      jsonReq("http://localhost:3000/api/admin/products", "PATCH", {
        productId: created.id,
        published: true,
      }),
    );
    expect(((await pubRes.json()) as { ok: boolean }).ok).toBe(true);
    expect(getStore().products.find((p) => p.id === created.id)?.published).toBe(true);

    const guideRes = await postAdminRefs(
      jsonReq("http://localhost:3000/api/admin/refs", "POST", {
        action: "sizeGuide",
        universe: "homme",
        row: { size: "XXL", chestCm: "119 - 126 cm", waistCm: "107 - 114 cm", lengthCm: "152 cm" },
      }),
    );
    expect(((await guideRes.json()) as { ok: boolean }).ok).toBe(true);
    expect(
      getStore().sizeGuides.find((g) => g.universe === "homme")?.rows.some((r) => r.size === "XXL"),
    ).toBe(true);
  });

  it("edits an existing product with multiple variants and enforces MCP_API_TOKEN when set (#369, #394)", async () => {
    const editRes = await postAdminProduct(
      jsonReq("http://localhost:3000/api/admin/products", "POST", {
        id: "prod-1",
        name: "Grand Boubou Bazin Royal Brodé (Édition Or)",
        description: "Version mise à jour",
        universe: "homme",
        categorySlug: "boubous-homme",
        priceFcfa: 49000,
        published: true,
        isNew: true,
        variants: [
          { id: "var-1-bleu-m", color: "Bleu Nuit", size: "M", stock: 8, sku: "DD-H-001-BM" },
          { color: "Or", size: "XXL", stock: 3, sku: "DD-H-001-OXXL" },
        ],
      }),
    );
    const editJson = (await editRes.json()) as {
      ok: boolean;
      product: { name: string; priceFcfa: number; variants: Array<{ sku: string }> };
    };
    expect(editJson.ok).toBe(true);
    expect(editJson.product.name).toContain("Édition Or");
    expect(editJson.product.priceFcfa).toBe(49000);
    expect(editJson.product.variants).toHaveLength(2);

    const prevToken = process.env.MCP_API_TOKEN;
    process.env.MCP_API_TOKEN = "secret-mcp-token";
    try {
      const denied = await postMcp(
        jsonReq("http://localhost:3000/api/mcp", "POST", {
          jsonrpc: "2.0",
          id: 1,
          method: "tools/list",
        }),
      );
      expect(denied.status).toBe(401);

      const allowed = await postMcp(
        new NextRequest("http://localhost:3000/api/mcp", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer secret-mcp-token",
          },
          body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
        }),
      );
      expect(allowed.status).toBe(200);
    } finally {
      if (prevToken === undefined) delete process.env.MCP_API_TOKEN;
      else process.env.MCP_API_TOKEN = prevToken;
    }
  });
});
