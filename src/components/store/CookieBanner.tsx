"use client";

import Link from "next/link";
import { useStorefront } from "@/components/store/StoreProvider";

export function CookieBanner() {
  const { cookieConsent, setCookieConsent, hydrated } = useStorefront();

  if (!hydrated || cookieConsent !== "unknown") return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-3xl rounded-xl border border-stone-200 bg-white p-4 shadow-lg">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-stone-700">
          Dakar Dress utilise le stockage local pour conserver votre panier et vos favoris. Les
          pixels de mesure d&apos;audience ne sont chargés qu&apos;avec votre accord.{" "}
          <Link href="/pages/politique-cookies" className="font-semibold text-orange-800 underline">
            Politique de cookies
          </Link>
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => setCookieConsent("declined")}
            className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
          >
            Refuser
          </button>
          <button
            type="button"
            onClick={() => setCookieConsent("accepted")}
            className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-700"
          >
            Accepter
          </button>
        </div>
      </div>
    </div>
  );
}
