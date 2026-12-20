import { NextRequest, NextResponse } from "next/server";
import { buildWhatsAppOrderUrl, createOrder } from "@/lib/services/order-service";
import { initiateOrderPayment } from "@/lib/services/payment-service";
import type { CartItemInput, PaymentMethod } from "@/lib/domain/types";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      items?: CartItemInput[];
      customerName?: string;
      customerPhone?: string;
      deliveryAddress?: string;
      deliveryZoneId?: string;
      promoCode?: string;
      paymentMethod?: PaymentMethod;
      utm?: { source?: string; medium?: string; campaign?: string };
    };

    const paymentMethod: PaymentMethod =
      body.paymentMethod === "paydunya" ? "paydunya" : "paiement_livraison";

    const order = await createOrder({
      items: Array.isArray(body.items) ? body.items : [],
      customerName: body.customerName ?? "",
      customerPhone: body.customerPhone ?? "",
      deliveryAddress: body.deliveryAddress ?? "",
      deliveryZoneId: body.deliveryZoneId ?? "",
      promoCode: body.promoCode,
      paymentMethod,
      utm: body.utm,
    });

    const origin = req.nextUrl.origin || "http://localhost:3000";
    const payment =
      paymentMethod === "paydunya" ? await initiateOrderPayment(order.id, origin) : null;

    return NextResponse.json({
      ok: true,
      order,
      payment,
      whatsappUrl: buildWhatsAppOrderUrl(order),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur de commande";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
