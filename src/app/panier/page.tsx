"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { useStorefront } from "@/components/store/StoreProvider";
import type { OrderQuote } from "@/lib/domain/types";

export default function CartPage() {
  const { cart, hydrated, updateQuantity, removeFromCart } = useStorefront();
  const [quote, setQuote] = useState<OrderQuote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    if (cart.length === 0) {
      setQuote(null);
      setQuoteError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    fetch("/api/orders/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: cart.map((c) => ({ variantId: c.variantId, quantity: c.quantity })),
      }),
    })
      .then((res) => res.json())
      .then((data: { ok: boolean; quote?: OrderQuote; error?: string }) => {
        if (cancelled) return;
        if (data.ok && data.quote) {
          setQuote(data.quote);
          setQuoteError(null);
        } else {
          setQuote(null);
          setQuoteError(data.error ?? "Impossible de calculer le panier");
        }
      })
      .catch(() => {
        if (!cancelled) setQuoteError("Erreur réseau lors du calcul serveur");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [cart, hydrated]);

  if (!hydrated) {
    return <p className="text-sm text-stone-500">Chargement du panier...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-stone-900">{t("cart.title")}</h1>
        <Link href="/catalogue" className="text-sm font-medium text-orange-800 hover:underline">
          {t("cart.continueShopping")}
        </Link>
      </div>

      {cart.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center">
          <p className="text-sm text-stone-600">{t("cart.empty")}</p>
          <Link
            href="/catalogue"
            className="mt-4 inline-block rounded-lg bg-orange-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
          >
            {t("cart.discoverCollections")}
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            {cart.map((item) => (
              <div
                key={item.variantId}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-stone-200 bg-white p-4"
              >
                <div className="flex items-center gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-16 w-14 rounded-lg object-cover bg-stone-100"
                  />
                  <div>
                    <p className="text-[11px] font-semibold uppercase text-stone-500">
                      {item.universe}
                    </p>
                    <Link
                      href={`/produits/${item.slug}`}
                      className="font-semibold text-stone-900 hover:text-orange-800"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-stone-600">
                      {item.color} · Taille {item.size}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center rounded-lg border border-stone-300">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                      className="px-2.5 py-1 text-sm font-bold text-stone-700 hover:bg-stone-100"
                    >
                      -
                    </button>
                    <span className="px-3 text-sm font-medium">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                      className="px-2.5 py-1 text-sm font-bold text-stone-700 hover:bg-stone-100"
                    >
                      +
                    </button>
                  </div>

                  <p className="w-28 text-right font-semibold text-stone-900">
                    {(item.priceFcfa * item.quantity).toLocaleString("fr-FR")} FCFA
                  </p>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.variantId)}
                    className="text-xs text-red-600 hover:underline"
                  >
                    Retirer
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="h-fit space-y-4 rounded-xl border border-stone-200 bg-white p-5">
            <h2 className="text-lg font-bold text-stone-900">{t("cart.serverSummary")}</h2>

            {quoteError ? (
              <p className="rounded-lg bg-red-50 p-3 text-xs font-medium text-red-700">
                {quoteError}
              </p>
            ) : null}

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-stone-600">
                <span>{t("cart.verifiedSubtotal")}</span>
                <span className="font-semibold text-stone-900">
                  {loading
                    ? "..."
                    : `${(quote?.subtotalFcfa ?? 0).toLocaleString("fr-FR")} ${t("brand.currency")}`}
                </span>
              </div>
              <p className="text-xs text-stone-500">
                Les frais de livraison et codes promo sont appliqués à l&apos;étape suivante.
              </p>
            </div>

            <Link
              href="/commande"
              className={`block w-full rounded-lg px-4 py-2.5 text-center text-sm font-semibold text-white ${
                quoteError || loading
                  ? "pointer-events-none bg-stone-300"
                  : "bg-orange-700 hover:bg-orange-600"
              }`}
            >
              {t("cart.checkout")}
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
