export interface PayDunyaInvoiceRequest {
  orderId: string;
  orderNumber: string;
  amountFcfa: number;
  description: string;
  returnUrl: string;
  cancelUrl: string;
  callbackUrl: string;
}

export interface PayDunyaInvoiceResult {
  invoiceToken: string;
  paymentUrl: string;
}

export interface PayDunyaIpnPayload {
  invoiceToken: string;
  status: "completed" | "failed" | "cancelled";
  signature?: string;
}

export interface PaymentAdapter {
  createInvoice(req: PayDunyaInvoiceRequest): Promise<PayDunyaInvoiceResult>;
  verifyAndConfirm(payload: PayDunyaIpnPayload): Promise<{
    verified: boolean;
    confirmedStatus: "completed" | "failed";
  }>;
}

/**
 * Local sandbox/mock PayDunya adapter (#373, #374) that decouples development
 * from external merchant account onboarding (#375).
 */
export class MockPayDunyaAdapter implements PaymentAdapter {
  async createInvoice(req: PayDunyaInvoiceRequest): Promise<PayDunyaInvoiceResult> {
    const invoiceToken = `mock_inv_${req.orderNumber}_${Date.now()}`;
    const paymentUrl = `/commande/paiement?token=${encodeURIComponent(invoiceToken)}&order=${encodeURIComponent(req.orderNumber)}`;
    return { invoiceToken, paymentUrl };
  }

  async verifyAndConfirm(payload: PayDunyaIpnPayload): Promise<{
    verified: boolean;
    confirmedStatus: "completed" | "failed";
  }> {
    if (!payload.invoiceToken.startsWith("mock_inv_")) {
      return { verified: false, confirmedStatus: "failed" };
    }
    return {
      verified: true,
      confirmedStatus: payload.status === "completed" ? "completed" : "failed",
    };
  }
}

export const paymentAdapter: PaymentAdapter = new MockPayDunyaAdapter();
