"use client";

import Link from "next/link";
import type { Product } from "@/lib/domain/types";
import { useStorefront } from "@/components/store/StoreProvider";

export function ProductCard({ product }: { product: Product }) {
  const { isFavorite, toggleFavorite, hydrated } = useStorefront();
  const totalStock = product.variants.reduce((acc, v) => acc + v.stock, 0);
  const fav = hydrated && isFavorite(product.id);
  const discountPercent =
    product.compareAtPriceFcfa && product.compareAtPriceFcfa > product.priceFcfa
      ? Math.round(
          ((product.compareAtPriceFcfa - product.priceFcfa) / product.compareAtPriceFcfa) * 100,
        )
      : 0;

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white transition hover:border-orange-700">
      <Link href={`/produits/${product.slug}`} className="relative block aspect-[5/6] bg-stone-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.imageUrl}
          alt={product.name}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
        />
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {product.isNew ? (
            <span className="rounded-full bg-stone-900 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              Nouveau
            </span>
          ) : null}
          {discountPercent > 0 ? (
            <span className="rounded-full bg-orange-700 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              -{discountPercent}%
            </span>
          ) : null}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between text-xs uppercase text-stone-500">
          <span>{product.universe}</span>
          <span className={totalStock > 0 ? "text-emerald-700" : "text-red-600"}>
            {totalStock > 0 ? `${totalStock} en stock` : "Épuisé"}
          </span>
        </div>

        <Link href={`/produits/${product.slug}`} className="mt-1.5 font-semibold text-stone-900 hover:text-orange-800">
          {product.name}
        </Link>
        <p className="mt-1 line-clamp-2 flex-1 text-xs text-stone-600">{product.description}</p>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="font-bold text-stone-900">
              {product.priceFcfa.toLocaleString("fr-FR")} FCFA
            </span>
            {product.compareAtPriceFcfa ? (
              <span className="text-xs text-stone-400 line-through">
                {product.compareAtPriceFcfa.toLocaleString("fr-FR")}
              </span>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => toggleFavorite(product.id)}
            aria-label={fav ? "Retirer des favoris" : "Ajouter aux favoris"}
            className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
              fav
                ? "border-orange-700 bg-orange-50 text-orange-800"
                : "border-stone-200 text-stone-600 hover:border-stone-400"
            }`}
          >
            {fav ? "♥" : "♡"}
          </button>
        </div>
      </div>
    </div>
  );
}
