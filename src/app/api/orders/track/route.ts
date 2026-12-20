import { NextRequest, NextResponse } from "next/server";
import { buildWhatsAppOrderUrl, findOrderForTracking } from "@/lib/services/order-service";
import { createReturnRequest } from "@/lib/services/admin-service";
import { getStore } from "@/lib/store/memory-store";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const token = searchParams.get("token") ?? undefined;
  const orderNumber = searchParams.get("orderNumber") ?? undefined;
  const phone = searchParams.get("phone") ?? undefined;

  const order = findOrderForTracking({ token, orderNumber, phone });
  if (!order) {
    return NextResponse.json(
      { ok: false, error: "Commande introuvable. Vérifiez le numéro et le téléphone." },
      { status: 404 },
    );
  }

  const store = getStore();
  const returnRequests = store.returnRequests.filter(
    (r) => r.orderNumber === order.orderNumber,
  );

  return NextResponse.json({
    ok: true,
    order,
    whatsappUrl: buildWhatsAppOrderUrl(order),
    returnRequests,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      orderNumber?: string;
      customerPhone?: string;
      variantId?: string;
      reason?: string;
      desiredAction?: "echange_taille" | "remboursement";
      desiredSize?: string;
    };

    const found = findOrderForTracking({
      orderNumber: body.orderNumber,
      phone: body.customerPhone,
    });
    if (!found) {
      return NextResponse.json(
        { ok: false, error: "Commande introuvable pour ce téléphone" },
        { status: 404 },
      );
    }

    const ret = createReturnRequest({
      orderNumber: found.orderNumber,
      customerPhone: body.customerPhone ?? "",
      variantId: body.variantId ?? "",
      reason: body.reason ?? "Demande depuis suivi client",
      desiredAction: body.desiredAction === "remboursement" ? "remboursement" : "echange_taille",
      desiredSize: body.desiredSize,
    });

    return NextResponse.json({ ok: true, returnRequest: ret });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur demande de retour";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
