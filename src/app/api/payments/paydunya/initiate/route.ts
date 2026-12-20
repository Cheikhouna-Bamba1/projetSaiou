import { NextRequest, NextResponse } from "next/server";
import { initiateOrderPayment } from "@/lib/services/payment-service";
import { getStore } from "@/lib/store/memory-store";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { orderId?: string; orderNumber?: string };
    const store = getStore();
    const order = body.orderId
      ? store.orders.find((o) => o.id === body.orderId)
      : store.orders.find((o) => o.orderNumber === body.orderNumber);

    if (!order) {
      return NextResponse.json({ ok: false, error: "Commande introuvable" }, { status: 404 });
    }

    const origin = req.nextUrl.origin || "http://localhost:3000";
    const payment = await initiateOrderPayment(order.id, origin);
    return NextResponse.json({ ok: true, payment, order });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur d'initialisation PayDunya";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
