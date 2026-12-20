import crypto from "node:crypto";
import type { PaymentRecord } from "@/lib/domain/types";
import { paymentAdapter, type PayDunyaIpnPayload } from "@/lib/adapters/payment";
import { notificationAdapter } from "@/lib/adapters/notifications";
import { logStructured } from "@/lib/adapters/logger";
import { getStore } from "@/lib/store/memory-store";
import { transitionOrderStatus } from "@/lib/services/order-service";

/**
 * Initiates a PayDunya invoice for an existing order (#373).
 */
export async function initiateOrderPayment(orderId: string, baseUrl: string): Promise<PaymentRecord> {
  const store = getStore();
  const order = store.orders.find((o) => o.id === orderId);
  if (!order) {
    throw new Error("Commande introuvable");
  }
  if (order.paid) {
    throw new Error("Commande déjà payée");
  }

  const existing = store.payments.find(
    (p) => p.orderId === orderId && p.status === "pending",
  );
  if (existing) {
    return existing;
  }

  const invoice = await paymentAdapter.createInvoice({
    orderId: order.id,
    orderNumber: order.orderNumber,
    amountFcfa: order.quote.totalFcfa,
    description: `Commande Dakar Dress ${order.orderNumber}`,
    returnUrl: `${baseUrl}/suivi?order=${order.orderNumber}`,
    cancelUrl: `${baseUrl}/commande/paiement?order=${order.orderNumber}&cancelled=1`,
    callbackUrl: `${baseUrl}/api/payments/paydunya/ipn`,
  });

  const record: PaymentRecord = {
    id: `pay_${crypto.randomUUID()}`,
    orderId: order.id,
    invoiceToken: invoice.invoiceToken,
    amountFcfa: order.quote.totalFcfa,
    status: "pending",
    paymentUrl: invoice.paymentUrl,
  };
  store.payments.push(record);
  return record;
}

/**
 * Handles PayDunya IPN callback with server-to-server verification & idempotency (#373).
 */
export async function handlePayDunyaIpn(payload: PayDunyaIpnPayload): Promise<{
  idempotentReplay: boolean;
  payment: PaymentRecord;
}> {
  const store = getStore();
  const payment = store.payments.find((p) => p.invoiceToken === payload.invoiceToken);
  if (!payment) {
    throw new Error("Facture de paiement introuvable");
  }

  // Idempotency guard: already finalized payments do not mutate state twice
  if (payment.status === "completed") {
    return { idempotentReplay: true, payment };
  }

  const verification = await paymentAdapter.verifyAndConfirm(payload);
  if (!verification.verified) {
    logStructured("warn", "payment.ipn_unverified", { invoiceToken: payload.invoiceToken });
    throw new Error("IPN PayDunya invalide");
  }

  if (verification.confirmedStatus === "completed") {
    payment.status = "completed";
    payment.confirmedAt = new Date().toISOString();

    const order = store.orders.find((o) => o.id === payment.orderId);
    if (order && !order.paid) {
      order.paid = true;
      if (order.status === "en_attente_paiement") {
        transitionOrderStatus(order.id, "confirmee", "Paiement PayDunya confirmé");
      }
      await notificationAdapter.enqueueTeamAlert(
        "payment_received",
        `Paiement reçu pour ${order.orderNumber} (${payment.amountFcfa} FCFA)`,
      );
    }
  } else {
    payment.status = "failed";
  }

  return { idempotentReplay: false, payment };
}
