"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { t } from "@/lib/i18n";
import { useStorefront } from "@/components/store/StoreProvider";
import type { DeliveryZone, Order, OrderQuote, PaymentMethod } from "@/lib/domain/types";

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, hydrated, clearCart, utm } = useStorefront();

  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryZoneId, setDeliveryZoneId] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("paydunya");

  const [quote, setQuote] = useState<OrderQuote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<{
    order: Order;
    whatsappUrl: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/store/config")
      .then((res) => res.json())
      .then((data: { ok: boolean; deliveryZones?: DeliveryZone[] }) => {
        const firstZone = data.deliveryZones?.[0];
        if (data.ok && data.deliveryZones?.length && firstZone) {
          setZones(data.deliveryZones);
          setDeliveryZoneId((prev) => prev || firstZone.id);
        }
      })
      .catch(() => {
        // ignore
      });
  }, []);

  useEffect(() => {
    if (!hydrated || cart.length === 0 || !deliveryZoneId) return;
    let cancelled = false;

    fetch("/api/orders/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: cart.map((c) => ({ variantId: c.variantId, quantity: c.quantity })),
        deliveryZoneId,
        promoCode: appliedPromo || undefined,
      }),
    })
      .then((res) => res.json())
      .then((data: { ok: boolean; quote?: OrderQuote; error?: string }) => {
        if (cancelled) return;
        if (data.ok && data.quote) {
          setQuote(data.quote);
          setQuoteError(null);
        } else {
          setQuoteError(data.error ?? "Erreur de calcul");
        }
      })
      .catch(() => {
        if (!cancelled) setQuoteError("Erreur réseau");
      });

    return () => {
      cancelled = true;
    };
  }, [cart, hydrated, deliveryZoneId, appliedPromo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((c) => ({ variantId: c.variantId, quantity: c.quantity })),
          customerName,
          customerPhone,
          deliveryAddress,
          deliveryZoneId,
          promoCode: appliedPromo || undefined,
          paymentMethod,
          utm,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        order?: Order;
        payment?: { paymentUrl: string } | null;
        whatsappUrl?: string;
        error?: string;
      };

      if (!data.ok || !data.order) {
        setSubmitError(data.error ?? "Impossible de valider la commande");
        setSubmitting(false);
        return;
      }

      clearCart();

      if (paymentMethod === "paydunya" && data.payment?.paymentUrl) {
        router.push(data.payment.paymentUrl);
        return;
      }

      setConfirmed({
        order: data.order,
        whatsappUrl: data.whatsappUrl ?? "#",
      });
    } catch {
      setSubmitError("Erreur réseau lors de l'envoi");
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <div className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-emerald-200 bg-white p-6">
        <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900">
          Commande confirmée
        </span>
        <h1 className="text-2xl font-bold text-stone-900">
          Merci {confirmed.order.customerName} — Commande {confirmed.order.orderNumber}
        </h1>
        <p className="text-sm text-stone-600">
          Total à régler à la livraison :{" "}
          <strong className="text-stone-900">
            {confirmed.order.quote.totalFcfa.toLocaleString("fr-FR")} FCFA
          </strong>
        </p>

        <div className="flex flex-wrap gap-3 pt-2">
          <a
            href={confirmed.whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-600"
          >
            {t("checkout.whatsappConfirm")}
          </a>
          <Link
            href={`/suivi?token=${encodeURIComponent(confirmed.order.trackingToken)}`}
            className="rounded-lg border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-800 hover:border-stone-500"
          >
            {t("checkout.trackOrder")}
          </Link>
          <a
            href={`/api/orders/receipt?token=${encodeURIComponent(confirmed.order.trackingToken)}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-800 hover:border-stone-500"
          >
            {t("checkout.receiptPdf")}
          </a>
        </div>
      </div>
    );
  }

  if (!hydrated) {
    return <p className="text-sm text-stone-500">Chargement...</p>;
  }

  if (cart.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center">
        <p className="text-sm text-stone-600">Votre panier est vide.</p>
        <Link
          href="/catalogue"
          className="mt-4 inline-block rounded-lg bg-orange-700 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Retour au catalogue
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-stone-200 bg-white p-6 lg:col-span-2">
        <h1 className="text-2xl font-bold text-stone-900">{t("checkout.title")}</h1>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm">
            <span className="font-medium text-stone-700">{t("checkout.fullName")}</span>
            <input
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Ex. Aminata Diallo"
              className="w-full rounded-lg border border-stone-300 px-3 py-2"
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium text-stone-700">{t("checkout.phone")}</span>
            <input
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="Ex. 77 123 45 67"
              className="w-full rounded-lg border border-stone-300 px-3 py-2"
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm">
            <span className="font-medium text-stone-700">Zone de livraison *</span>
            <select
              required
              value={deliveryZoneId}
              onChange={(e) => setDeliveryZoneId(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2"
            >
              {zones.map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {zone.name} (+{zone.feeFcfa.toLocaleString("fr-FR")} FCFA)
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium text-stone-700">Adresse précise *</span>
            <input
              required
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="Quartier, rue, repère"
              className="w-full rounded-lg border border-stone-300 px-3 py-2"
            />
          </label>
        </div>

        <div className="space-y-2">
          <span className="text-sm font-medium text-stone-700">Code promo</span>
          <div className="flex gap-2">
            <input
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value)}
              placeholder="Ex. BIENVENUE10 ou DAKAR15"
              className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm uppercase"
            />
            <button
              type="button"
              onClick={() => setAppliedPromo(promoCode.trim())}
              className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-100"
            >
              Appliquer
            </button>
          </div>
          {quoteError ? <p className="text-xs text-red-600">{quoteError}</p> : null}
          {quote?.appliedPromoCode ? (
            <p className="text-xs text-emerald-700">
              Code {quote.appliedPromoCode} appliqué (-{quote.discountFcfa.toLocaleString("fr-FR")} FCFA).
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <span className="text-sm font-medium text-stone-700">Mode de paiement *</span>
          <div className="grid gap-3 sm:grid-cols-2">
            <label
              className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm ${
                paymentMethod === "paydunya" ? "border-orange-700 bg-orange-50" : "border-stone-200"
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                checked={paymentMethod === "paydunya"}
                onChange={() => setPaymentMethod("paydunya")}
                className="mt-1"
              />
              <div>
                <p className="font-semibold text-stone-900">PayDunya (Wave / Orange Money)</p>
                <p className="text-xs text-stone-600">Paiement en ligne sécurisé (sandbox).</p>
              </div>
            </label>

            <label
              className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm ${
                paymentMethod === "paiement_livraison"
                  ? "border-orange-700 bg-orange-50"
                  : "border-stone-200"
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                checked={paymentMethod === "paiement_livraison"}
                onChange={() => setPaymentMethod("paiement_livraison")}
                className="mt-1"
              />
              <div>
                <p className="font-semibold text-stone-900">Paiement à la livraison</p>
                <p className="text-xs text-stone-600">Espèces ou mobile money à la réception.</p>
              </div>
            </label>
          </div>
        </div>

        {submitError ? (
          <p className="rounded-lg bg-red-50 p-3 text-xs font-medium text-red-700">{submitError}</p>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-orange-700 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-600 disabled:bg-stone-300"
        >
          {submitting
            ? t("checkout.submitting")
            : paymentMethod === "paydunya"
              ? t("checkout.confirmPaydunya")
              : t("checkout.confirmCod")}
        </button>
      </form>

      <aside className="h-fit space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="text-lg font-bold text-stone-900">Récapitulatif serveur</h2>
        <div className="space-y-2 border-b border-stone-200 pb-3 text-xs">
          {(quote?.lines ?? []).map((line) => (
            <div key={line.variantId} className="flex justify-between gap-2">
              <span className="text-stone-700">
                {line.quantity}× {line.productName} ({line.color}/{line.size})
              </span>
              <span className="font-semibold text-stone-900">
                {line.lineTotalFcfa.toLocaleString("fr-FR")} FCFA
              </span>
            </div>
          ))}
        </div>
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between text-stone-600">
            <span>Sous-total</span>
            <span>{(quote?.subtotalFcfa ?? 0).toLocaleString("fr-FR")} FCFA</span>
          </div>
          {quote && quote.discountFcfa > 0 ? (
            <div className="flex justify-between text-emerald-700">
              <span>Réduction</span>
              <span>-{quote.discountFcfa.toLocaleString("fr-FR")} FCFA</span>
            </div>
          ) : null}
          <div className="flex justify-between text-stone-600">
            <span>Livraison</span>
            <span>{(quote?.deliveryFeeFcfa ?? 0).toLocaleString("fr-FR")} FCFA</span>
          </div>
          <div className="flex justify-between border-t border-stone-200 pt-2 text-base font-bold text-stone-900">
            <span>Total</span>
            <span>{(quote?.totalFcfa ?? 0).toLocaleString("fr-FR")} FCFA</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
