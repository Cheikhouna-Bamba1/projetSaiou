"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Product, SizeGuide } from "@/lib/domain/types";
import { t } from "@/lib/i18n";
import { useStorefront } from "@/components/store/StoreProvider";
import { ProductCard } from "@/components/store/ProductCard";

export function ProductDetailClient({
  product,
  sizeGuide,
  similarProducts,
}: {
  product: Product;
  sizeGuide?: SizeGuide;
  similarProducts: Product[];
}) {
  const { addToCart, isFavorite, toggleFavorite, hydrated } = useStorefront();

  const gallery = useMemo(() => {
    const urls = [product.imageUrl, ...(product.galleryUrls ?? [])].filter(Boolean);
    return [...new Set(urls)];
  }, [product.imageUrl, product.galleryUrls]);
  const [activeImage, setActiveImage] = useState(gallery[0] ?? product.imageUrl);

  const colors = useMemo(
    () => [...new Set(product.variants.map((v) => v.color))],
    [product.variants],
  );
  const [selectedColor, setSelectedColor] = useState(colors[0] ?? "");

  const variantsForColor = useMemo(
    () => product.variants.filter((v) => v.color === selectedColor),
    [product.variants, selectedColor],
  );

  const [selectedVariantId, setSelectedVariantId] = useState(() => {
    const firstAvailable = product.variants.find((v) => v.stock > 0);
    return firstAvailable?.id ?? product.variants[0]?.id ?? "";
  });

  const activeVariant = useMemo(() => {
    const exact = variantsForColor.find((v) => v.id === selectedVariantId);
    return exact ?? variantsForColor.find((v) => v.stock > 0) ?? variantsForColor[0];
  }, [variantsForColor, selectedVariantId]);

  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const handleSelectColor = (color: string) => {
    setSelectedColor(color);
    const matching = product.variants.filter((v) => v.color === color);
    const available = matching.find((v) => v.stock > 0) ?? matching[0];
    if (available) {
      setSelectedVariantId(available.id);
    }
  };

  const handleAdd = () => {
    if (!activeVariant || activeVariant.stock <= 0) return;
    addToCart(
      {
        variantId: activeVariant.id,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        universe: product.universe,
        color: activeVariant.color,
        size: activeVariant.size,
        priceFcfa: product.priceFcfa,
        imageUrl: product.imageUrl,
      },
      Math.min(quantity, activeVariant.stock),
    );
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 2500);
  };

  const fav = hydrated && isFavorite(product.id);

  return (
    <div className="space-y-10">
      <div className="grid gap-8 rounded-2xl border border-stone-200 bg-white p-6 md:grid-cols-2">
        <div className="space-y-3">
          <div className="overflow-hidden rounded-xl bg-stone-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeImage}
              alt={product.name}
              className="h-full max-h-[480px] w-full object-cover"
            />
          </div>
          {gallery.length > 1 ? (
            <div className="flex gap-2 overflow-x-auto">
              {gallery.map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setActiveImage(url)}
                  aria-label={`Voir photo ${idx + 1} de ${product.name}`}
                  className={`h-16 w-14 shrink-0 overflow-hidden rounded-lg border-2 ${
                    activeImage === url ? "border-orange-700" : "border-stone-200"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="flex flex-col space-y-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-orange-800">
                Collection {product.universe}
              </span>
              <button
                type="button"
                onClick={() => toggleFavorite(product.id)}
                className="rounded-lg border border-stone-200 px-3 py-1 text-xs font-medium text-stone-700 hover:border-orange-700"
              >
                {fav ? t("product.inFavorites") : t("product.addFavorite")}
              </button>
            </div>
            <h1 className="mt-1 text-2xl font-bold text-stone-900">{product.name}</h1>
            <p className="mt-2 text-sm text-stone-600">{product.description}</p>
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-2xl font-bold text-stone-900">
              {product.priceFcfa.toLocaleString("fr-FR")} FCFA
            </span>
            {product.compareAtPriceFcfa ? (
              <span className="text-sm text-stone-400 line-through">
                {product.compareAtPriceFcfa.toLocaleString("fr-FR")} FCFA
              </span>
            ) : null}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase text-stone-600">
              {t("product.color")} : <span className="text-stone-900">{selectedColor}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {colors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => handleSelectColor(color)}
                  className={`rounded-lg border px-3 py-1.5 text-sm font-medium ${
                    selectedColor === color
                      ? "border-stone-900 bg-stone-900 text-white"
                      : "border-stone-300 bg-white text-stone-700 hover:border-stone-500"
                  }`}
                >
                  {color}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase text-stone-600">{t("product.size")}</p>
            <div className="flex flex-wrap gap-2">
              {variantsForColor.map((variant) => {
                const disabled = variant.stock <= 0;
                const active = activeVariant?.id === variant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => setSelectedVariantId(variant.id)}
                    className={`rounded-lg border px-3.5 py-2 text-sm font-medium ${
                      disabled
                        ? "cursor-not-allowed border-stone-200 bg-stone-100 text-stone-400 line-through"
                        : active
                          ? "border-orange-700 bg-orange-700 text-white"
                          : "border-stone-300 bg-white text-stone-800 hover:border-stone-500"
                    }`}
                  >
                    {variant.size} ({variant.stock})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <label className="flex items-center gap-2 text-sm text-stone-700">
              <span>{t("product.quantity")}</span>
              <input
                type="number"
                min={1}
                max={Math.max(1, activeVariant?.stock ?? 1)}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                className="w-16 rounded-lg border border-stone-300 px-2.5 py-2 text-sm"
              />
            </label>

            <button
              type="button"
              disabled={!activeVariant || activeVariant.stock <= 0}
              onClick={handleAdd}
              className="flex-1 rounded-lg bg-orange-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-stone-300"
            >
              {activeVariant && activeVariant.stock > 0
                ? t("product.addToCart")
                : t("product.soldOut")}
            </button>

            <Link
              href="/panier"
              className="rounded-lg border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-800 hover:border-stone-500"
            >
              {t("product.viewCart")}
            </Link>
          </div>

          {addedFeedback ? (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
              Article ajouté au panier ({activeVariant?.color} / Taille {activeVariant?.size}).
            </p>
          ) : null}

          {sizeGuide ? (
            <details className="rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs">
              <summary className="cursor-pointer font-semibold text-stone-800">
                {sizeGuide.title}
              </summary>
              <table className="mt-2 w-full text-left">
                <thead>
                  <tr className="border-b border-stone-200 text-stone-500">
                    <th className="py-1">Taille</th>
                    <th className="py-1">Poitrine</th>
                    <th className="py-1">Tour de taille</th>
                    <th className="py-1">Longueur</th>
                  </tr>
                </thead>
                <tbody>
                  {sizeGuide.rows.map((row) => (
                    <tr key={row.size} className="border-b border-stone-100">
                      <td className="py-1 font-semibold">{row.size}</td>
                      <td className="py-1">{row.chestCm}</td>
                      <td className="py-1">{row.waistCm}</td>
                      <td className="py-1">{row.lengthCm}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          ) : null}
        </div>
      </div>

      {similarProducts.length > 0 ? (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-stone-900">{t("product.similarTitle")}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {similarProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
