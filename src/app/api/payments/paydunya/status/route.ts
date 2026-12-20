import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/store/memory-store";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  const orderNumber = req.nextUrl.searchParams.get("order");
  const store = getStore();

  const payment = token
    ? store.payments.find((p) => p.invoiceToken === token)
    : undefined;
  const order = payment
    ? store.orders.find((o) => o.id === payment.orderId)
    : orderNumber
      ? store.orders.find((o) => o.orderNumber === orderNumber)
      : undefined;

  if (!order) {
    return NextResponse.json({ ok: false, error: "Paiement ou commande introuvable" }, { status: 404 });
  }

  const latestPayment =
    payment ??
    store.payments
      .filter((p) => p.orderId === order.id)
      .at(-1) ??
    null;

  return NextResponse.json({
    ok: true,
    order: {
      id: order.id,
      orderNumber: order.orderNumber,
      trackingToken: order.trackingToken,
      status: order.status,
      paid: order.paid,
      totalFcfa: order.quote.totalFcfa,
    },
    payment: latestPayment,
  });
}
