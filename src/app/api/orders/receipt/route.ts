import { NextRequest, NextResponse } from "next/server";
import { authAdapter } from "@/lib/adapters/auth";
import { findOrderForTracking } from "@/lib/services/order-service";
import { generateOrderReceiptPdf } from "@/lib/services/pdf-service";
import { getStore } from "@/lib/store/memory-store";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  const orderId = req.nextUrl.searchParams.get("orderId");

  let order = token ? findOrderForTracking({ token }) : null;

  if (!order && orderId) {
    try {
      await authAdapter.requireRole(["admin", "gestionnaire"]);
      order = getStore().orders.find((o) => o.id === orderId) ?? null;
    } catch {
      return NextResponse.json({ ok: false, error: "Accès refusé" }, { status: 403 });
    }
  }

  if (!order) {
    return NextResponse.json({ ok: false, error: "Reçu introuvable" }, { status: 404 });
  }

  const pdfBytes = generateOrderReceiptPdf(order);
  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="recu-${order.orderNumber}.pdf"`,
    },
  });
}
