import { NextRequest, NextResponse } from "next/server";
import { authAdapter } from "@/lib/adapters/auth";
import { assignOrderCourier, recordOrderCodCollection } from "@/lib/services/admin-service";
import { transitionOrderStatus } from "@/lib/services/order-service";
import type { OrderStatus } from "@/lib/domain/types";

export async function PATCH(req: NextRequest) {
  try {
    await authAdapter.requireRole(["admin", "gestionnaire"]);
    const body = (await req.json()) as {
      orderId?: string;
      nextStatus?: OrderStatus;
      note?: string;
      courierId?: string;
      codCollectedFcfa?: number;
      codRemitted?: boolean;
    };

    if (!body.orderId) {
      return NextResponse.json({ ok: false, error: "orderId requis" }, { status: 400 });
    }

    if (typeof body.codCollectedFcfa === "number") {
      const order = recordOrderCodCollection(
        body.orderId,
        body.codCollectedFcfa,
        Boolean(body.codRemitted),
      );
      return NextResponse.json({ ok: true, order });
    }

    if (body.courierId) {
      const order = assignOrderCourier(body.orderId, body.courierId);
      return NextResponse.json({ ok: true, order });
    }

    if (body.nextStatus) {
      const order = transitionOrderStatus(body.orderId, body.nextStatus, body.note);
      return NextResponse.json({ ok: true, order });
    }

    return NextResponse.json({ ok: false, error: "Action commande manquante" }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur commande admin";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
