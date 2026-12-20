"use client";

import Link from "next/link";
import { t } from "@/lib/i18n";
import { useStorefront } from "@/components/store/StoreProvider";

export function SiteHeader() {
  const { cartCount, favorites, hydrated } = useStorefront();

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="text-lg font-bold tracking-tight text-stone-900">
          {t("brand.name")}
        </Link>
        <nav className="flex flex-wrap items-center gap-3 text-sm font-medium text-stone-700 sm:gap-4">
          <Link href="/catalogue?univers=homme" className="hover:text-orange-800">
            {t("nav.men")}
          </Link>
          <Link href="/catalogue?univers=femme" className="hover:text-orange-800">
            {t("nav.women")}
          </Link>
          <Link href="/catalogue" className="hover:text-orange-800">
            {t("nav.catalog")}
          </Link>
          <Link href="/catalogue?favoris=1" className="hover:text-orange-800">
            {t("nav.favorites")}{hydrated && favorites.length > 0 ? ` (${favorites.length})` : ""}
          </Link>
          <Link
            href="/panier"
            className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-stone-50 px-2.5 py-1 text-stone-900 hover:border-orange-700"
          >
            <span>{t("nav.cart")}</span>
            <span className="rounded-full bg-orange-700 px-1.5 py-0.5 text-xs font-semibold text-white">
              {hydrated ? cartCount : 0}
            </span>
          </Link>
          <Link href="/suivi" className="hover:text-orange-800">
            {t("nav.tracking")}
          </Link>
          <Link
            href="/admin"
            className="rounded-md bg-stone-900 px-3 py-1.5 text-white hover:bg-stone-700"
          >
            {t("nav.admin")}
          </Link>
        </nav>
      </div>
    </header>
  );
}
