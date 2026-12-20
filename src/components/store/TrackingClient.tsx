"use client";

import { useState } from "react";
import { t } from "@/lib/i18n";
import type { Order, ReturnRequest } from "@/lib/domain/types";

const STATUS_LABELS: Record<Order["status"], string> = {
  en_attente_paiement: "En attente de paiement",
  confirmee: "Confirmée",
  en_preparation: "En préparation",
  en_livraison: "En livraison",
  livree: "Livrée",
  annulee: "Annulée",
};

export function TrackingClient({
  initialOrder,
  initialWhatsappUrl,
  initialReturns,
}: {
  initialOrder: Order | null;
  initialWhatsappUrl: string | null;
  initialReturns: ReturnRequest[];
}) {
  const [orderNumber, setOrderNumber] = useState(initialOrder?.orderNumber ?? "");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<Order | null>(initialOrder);
  const [whatsappUrl, setWhatsappUrl] = useState<string | null>(initialWhatsappUrl);
  const [returns, setReturns] = useState<ReturnRequest[]>(initialReturns);
  const [error, setError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  const [retVariantId, setRetVariantId] = useState(initialOrder?.quote.lines[0]?.variantId ?? "");
  const [retAction, setRetAction] = useState<"echange_taille" | "remboursement">("echange_taille");
  const [retDesiredSize, setRetDesiredSize] = useState("");
  const [retReason, setRetReason] = useState("");
  const [retMsg, setRetMsg] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearching(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ orderNumber, phone });
      const res = await fetch(`/api/orders/track?${qs.toString()}`);
      const json = (await res.json()) as {
        ok: boolean;
        order?: Order;
        whatsappUrl?: string;
        returnRequests?: ReturnRequest[];
        error?: string;
      };
      if (!json.ok || !json.order) {
        setOrder(null);
        setError(json.error ?? "Commande introuvable");
      } else {
        setOrder(json.order);
        setWhatsappUrl(json.whatsappUrl ?? null);
        setReturns(json.returnRequests ?? []);
        setRetVariantId(json.order.quote.lines[0]?.variantId ?? "");
      }
    } finally {
      setSearching(false);
    }
  };

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setRetMsg(null);
    const res = await fetch("/api/orders/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderNumber: order.orderNumber,
        customerPhone: phone || order.customerPhone,
        variantId: retVariantId,
        desiredAction: retAction,
        desiredSize: retDesiredSize,
        reason: retReason,
      }),
    });
    const json = (await res.json()) as {
      ok: boolean;
      returnRequest?: ReturnRequest;
      error?: string;
    };
    if (json.ok && json.returnRequest) {
      setReturns((prev) => [json.returnRequest!, ...prev]);
      setRetReason("");
      setRetDesiredSize("");
      setRetMsg("Demande de retour/échange enregistrée.");
    } else {
      setRetMsg(json.error ?? "Erreur lors de la demande");
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSearch}
        className="grid gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-3"
      >
        <input
          required
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="N° commande (ex. DD-1001)"
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        />
        <input
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Téléphone utilisé"
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={searching}
          className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-700"
        >
          {searching ? t("tracking.searching") : t("tracking.searchButton")}
        </button>
      </form>

      {error ? (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
      ) : null}

      {order ? (
        <div className="space-y-6 rounded-2xl border border-stone-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-stone-900">
                Commande {order.orderNumber}
              </h2>
              <p className="text-xs text-stone-500">
                {order.customerName} · {order.deliveryAddress} ({order.quote.deliveryZoneName})
              </p>
            </div>
            <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-900">
              {STATUS_LABELS[order.status]} · {order.paid ? "Payée" : "À régler"}
            </span>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-stone-900">Articles</h3>
            <ul className="space-y-1 text-sm text-stone-700">
              {order.quote.lines.map((line) => (
                <li key={line.variantId} className="flex justify-between">
                  <span>
                    {line.quantity}× {line.productName} ({line.color} / {line.size})
                  </span>
                  <span className="font-semibold">
                    {line.lineTotalFcfa.toLocaleString("fr-FR")} FCFA
                  </span>
                </li>
              ))}
            </ul>
            <p className="border-t border-stone-200 pt-2 text-right font-bold text-stone-900">
              Total : {order.quote.totalFcfa.toLocaleString("fr-FR")} FCFA
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-stone-900">Historique des statuts</h3>
            <ol className="space-y-1.5 text-xs text-stone-600">
              {order.history.map((entry, idx) => (
                <li key={idx} className="flex items-center justify-between rounded bg-stone-50 px-3 py-1.5">
                  <span className="font-semibold text-stone-900">
                    {STATUS_LABELS[entry.status]} {entry.note ? `— ${entry.note}` : ""}
                  </span>
                  <span>{new Date(entry.at).toLocaleString("fr-FR")}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="flex flex-wrap gap-2">
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-block rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-600"
              >
                {t("tracking.whatsappHelp")}
              </a>
            ) : null}
            <a
              href={`/api/orders/receipt?token=${encodeURIComponent(order.trackingToken)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-block rounded-lg border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-800 hover:border-stone-500"
            >
              {t("tracking.downloadReceipt")}
            </a>
          </div>

          <details className="rounded-xl border border-stone-200 bg-stone-50 p-4">
            <summary className="cursor-pointer text-sm font-semibold text-stone-900">
              {t("tracking.returnTitle")}
            </summary>
            <form onSubmit={handleReturnSubmit} className="mt-3 space-y-3 text-sm">
              <div className="grid gap-3 sm:grid-cols-3">
                <select
                  value={retVariantId}
                  onChange={(e) => setRetVariantId(e.target.value)}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2"
                >
                  {order.quote.lines.map((l) => (
                    <option key={l.variantId} value={l.variantId}>
                      {l.productName} ({l.color}/{l.size})
                    </option>
                  ))}
                </select>
                <select
                  value={retAction}
                  onChange={(e) => setRetAction(e.target.value as "echange_taille" | "remboursement")}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2"
                >
                  <option value="echange_taille">Échange de taille</option>
                  <option value="remboursement">Retour / remboursement</option>
                </select>
                <input
                  value={retDesiredSize}
                  onChange={(e) => setRetDesiredSize(e.target.value)}
                  placeholder="Taille souhaitée (ex. L)"
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2"
                />
              </div>
              <input
                required
                value={retReason}
                onChange={(e) => setRetReason(e.target.value)}
                placeholder="Motif de la demande"
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2"
              />
              <button
                type="submit"
                className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white"
              >
                Envoyer la demande
              </button>
              {retMsg ? <p className="text-xs font-medium text-emerald-700">{retMsg}</p> : null}
            </form>

            {returns.length > 0 ? (
              <div className="mt-3 space-y-1 text-xs">
                {returns.map((r) => (
                  <p key={r.id} className="text-stone-700">
                    • {r.desiredAction} ({r.desiredSize || "—"}) : <strong>{r.status}</strong> — {r.reason}
                  </p>
                ))}
              </div>
            ) : null}
          </details>
        </div>
      ) : null}
    </div>
  );
}
