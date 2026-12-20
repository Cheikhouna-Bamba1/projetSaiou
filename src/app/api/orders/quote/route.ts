import { NextRequest, NextResponse } from "next/server";
import { calculateOrderQuote } from "@/lib/services/order-service";
import type { CartItemInput } from "@/lib/domain/types";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      items?: CartItemInput[];
      deliveryZoneId?: string;
      promoCode?: string;
    };

    const quote = calculateOrderQuote({
      items: Array.isArray(body.items) ? body.items : [],
      deliveryZoneId: body.deliveryZoneId,
      promoCode: body.promoCode,
    });

    return NextResponse.json({ ok: true, quote });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur de devis";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
