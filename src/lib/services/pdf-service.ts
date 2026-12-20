import type { Order } from "@/lib/domain/types";

function escapePdfText(text: string): string {
  // Normalize accents to basic ASCII-compatible Latin1 representation for standard Helvetica
  const normalized = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, " ");
  return normalized.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

/**
 * Builds a single-page valid PDF 1.4 document using standard Helvetica font (#385, #393).
 */
export function buildSimplePdf(lines: string[]): Uint8Array {
  const textCommands: string[] = ["BT", "/F1 11 Tf", "50 760 Td", "15 TL"];
  lines.forEach((line, idx) => {
    const safe = escapePdfText(line);
    if (idx === 0) {
      textCommands.push(`(${safe}) Tj`);
    } else {
      textCommands.push(`T* (${safe}) Tj`);
    }
  });
  textCommands.push("ET");

  const streamContent = textCommands.join("\n");
  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, "utf8")} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }
  const xrefStart = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return Buffer.from(pdf, "utf8");
}

export function generateOrderReceiptPdf(order: Order): Uint8Array {
  const lines: string[] = [
    "DAKAR DRESS - RECU DE COMMANDE",
    `Commande : ${order.orderNumber} | Date : ${new Date(order.createdAt).toLocaleString("fr-FR")}`,
    `Client : ${order.customerName} (${order.customerPhone})`,
    `Livraison : ${order.deliveryAddress} (${order.quote.deliveryZoneName ?? ""})`,
    `Statut : ${order.status} | Paiement : ${order.paid ? "REGLE" : "EN ATTENTE / A LA LIVRAISON"}`,
    "------------------------------------------------------------",
    ...order.quote.lines.map(
      (l) => `${l.quantity}x ${l.productName} (${l.color} / ${l.size}) - ${l.lineTotalFcfa} FCFA`,
    ),
    "------------------------------------------------------------",
    `Sous-total : ${order.quote.subtotalFcfa} FCFA`,
    `Reduction : -${order.quote.discountFcfa} FCFA${order.quote.appliedPromoCode ? ` (${order.quote.appliedPromoCode})` : ""}`,
    `Livraison : ${order.quote.deliveryFeeFcfa} FCFA`,
    `TOTAL : ${order.quote.totalFcfa} FCFA`,
    "Merci pour votre confiance - Dakar Dress",
  ];
  return buildSimplePdf(lines);
}

export function generateDeliverySlipPdf(order: Order, courierName?: string): Uint8Array {
  const codDue = order.paid ? 0 : order.quote.totalFcfa;
  const lines: string[] = [
    "DAKAR DRESS - BON DE LIVRAISON",
    `Commande : ${order.orderNumber} | Livreur : ${courierName ?? "Non affecte"}`,
    `Destinataire : ${order.customerName}`,
    `Telephone : ${order.customerPhone}`,
    `Adresse : ${order.deliveryAddress} (${order.quote.deliveryZoneName ?? ""})`,
    "------------------------------------------------------------",
    ...order.quote.lines.map(
      (l) => `[ ] ${l.quantity}x ${l.productName} - ${l.color} / Taille ${l.size}`,
    ),
    "------------------------------------------------------------",
    `Montant a encaisser a la livraison : ${codDue} FCFA`,
    "Signature client : ________________________",
  ];
  return buildSimplePdf(lines);
}
