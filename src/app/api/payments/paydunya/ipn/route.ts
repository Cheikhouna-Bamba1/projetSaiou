import { NextRequest, NextResponse } from "next/server";
import { handlePayDunyaIpn } from "@/lib/services/payment-service";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      invoiceToken?: string;
      status?: "completed" | "failed" | "cancelled";
      signature?: string;
    };

    if (!body.invoiceToken || !body.status) {
      return NextResponse.json({ ok: false, error: "Paramètres IPN manquants" }, { status: 400 });
    }

    const result = await handlePayDunyaIpn({
      invoiceToken: body.invoiceToken,
      status: body.status,
      signature: body.signature,
    });

    return NextResponse.json({
      ok: true,
      idempotentReplay: result.idempotentReplay,
      paymentStatus: result.payment.status,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur IPN";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
