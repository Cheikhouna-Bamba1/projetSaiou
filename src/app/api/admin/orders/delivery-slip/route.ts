import { NextRequest, NextResponse } from "next/server";
import { authAdapter } from "@/lib/adapters/auth";
import { generateDeliverySlipPdf } from "@/lib/services/pdf-service";
import { getStore } from "@/lib/store/memory-store";

export async function GET(req: NextRequest) {
  try {
    await authAdapter.requireRole(["admin", "gestionnaire"]);
  } catch {
    return NextResponse.json({ ok: false, error: "Accès refusé" }, { status: 403 });
  }

  const orderId = req.nextUrl.searchParams.get("orderId");
  const store = getStore();
  const order = orderId ? store.orders.find((o) => o.id === orderId) : undefined;
  if (!order) {
    return NextResponse.json({ ok: false, error: "Commande introuvable" }, { status: 404 });
  }

  const courier = order.courierId
    ? store.couriers.find((c) => c.id === order.courierId)?.name
    : undefined;
  const pdfBytes = generateDeliverySlipPdf(order, courier);

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="bon-livraison-${order.orderNumber}.pdf"`,
    },
  });
}
