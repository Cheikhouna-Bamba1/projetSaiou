"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

interface PaymentStatusResponse {
  ok: boolean;
  error?: string;
  order?: {
    id: string;
    orderNumber: string;
    trackingToken: string;
    status: string;
    paid: boolean;
    totalFcfa: number;
  };
  payment?: {
    invoiceToken: string;
    status: "pending" | "completed" | "failed";
    amountFcfa: number;
  } | null;
}

function PayDunyaScreenInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const orderParam = searchParams.get("order") ?? "";

  const [data, setData] = useState<PaymentStatusResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    const qs = new URLSearchParams();
    if (token) qs.set("token", token);
    if (orderParam) qs.set("order", orderParam);
    const res = await fetch(`/api/payments/paydunya/status?${qs.toString()}`);
    const json = (await res.json()) as PaymentStatusResponse;
    setData(json);
  }, [token, orderParam]);

  useEffect(() => {
    loadStatus().catch(() => {
      // ignore
    });
  }, [loadStatus]);

  const triggerIpn = async (status: "completed" | "failed") => {
    if (!data?.payment?.invoiceToken) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/payments/paydunya/ipn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceToken: data.payment.invoiceToken,
          status,
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) {
        setFeedback(json.error ?? "Erreur IPN");
      } else {
        setFeedback(
          status === "completed"
            ? "Paiement confirmé via IPN vérifiée !"
            : "Paiement marqué comme échoué.",
        );
      }
      await loadStatus();
    } finally {
      setBusy(false);
    }
  };

  const retryPayment = async () => {
    if (!data?.order?.id) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/payments/paydunya/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: data.order.id }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        payment?: { invoiceToken: string };
        error?: string;
      };
      if (json.ok && json.payment) {
        window.location.href = `/commande/paiement?token=${encodeURIComponent(json.payment.invoiceToken)}&order=${encodeURIComponent(data.order.orderNumber)}`;
      } else {
        setFeedback(json.error ?? "Impossible de relancer le paiement");
      }
    } finally {
      setBusy(false);
    }
  };

  if (!data) {
    return <p className="text-sm text-stone-500">Chargement de la facture PayDunya...</p>;
  }

  if (!data.ok || !data.order) {
    return (
      <div className="rounded-xl border border-red-200 bg-white p-6 text-sm text-red-700">
        {data.error ?? "Facture introuvable."}
      </div>
    );
  }

  const payStatus = data.payment?.status ?? "pending";

  return (
    <div className="mx-auto max-w-xl space-y-5 rounded-2xl border border-stone-200 bg-white p-6">
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
          PayDunya Sandbox (#373 / #374)
        </span>
        <span className="text-xs font-medium text-stone-500">
          Commande {data.order.orderNumber}
        </span>
      </div>

      <div>
        <h1 className="text-2xl font-bold text-stone-900">
          {data.order.paid
            ? "Paiement confirmé"
            : payStatus === "failed"
              ? "Paiement refusé ou annulé"
              : "En attente de règlement"}
        </h1>
        <p className="mt-1 text-sm text-stone-600">
          Montant à régler :{" "}
          <strong className="text-stone-900">
            {data.order.totalFcfa.toLocaleString("fr-FR")} FCFA
          </strong>
        </p>
        {data.payment?.invoiceToken ? (
          <p className="mt-1 text-xs text-stone-500">Facture : {data.payment.invoiceToken}</p>
        ) : null}
      </div>

      {feedback ? (
        <p className="rounded-lg bg-stone-100 p-3 text-xs font-medium text-stone-800">{feedback}</p>
      ) : null}

      {!data.order.paid && payStatus === "pending" ? (
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => triggerIpn("completed")}
            className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-600 disabled:bg-stone-300"
          >
            Simuler paiement Wave / OM réussi
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => triggerIpn("failed")}
            className="rounded-lg border border-red-300 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            Simuler échec
          </button>
        </div>
      ) : null}

      {!data.order.paid && payStatus === "failed" ? (
        <button
          type="button"
          disabled={busy}
          onClick={retryPayment}
          className="rounded-lg bg-orange-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
        >
          Réessayer le paiement
        </button>
      ) : null}

      <div className="border-t border-stone-200 pt-4">
        <Link
          href={`/suivi?token=${encodeURIComponent(data.order.trackingToken)}`}
          className="inline-block rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-700"
        >
          Accéder au suivi de commande →
        </Link>
      </div>
    </div>
  );
}

export default function PaymentPage() {
  return (
    <Suspense fallback={<p className="text-sm text-stone-500">Chargement du paiement...</p>}>
      <PayDunyaScreenInner />
    </Suspense>
  );
}
