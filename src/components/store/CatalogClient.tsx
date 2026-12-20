"use client";

import { useMemo, useState } from "react";
import type { Category, Product, Universe } from "@/lib/domain/types";
import { ProductCard } from "@/components/store/ProductCard";
import { useStorefront } from "@/components/store/StoreProvider";

interface CatalogClientProps {
  products: Product[];
  categories: Category[];
  initialUniverse?: Universe;
  initialCategory?: string;
  initialPromoOnly?: boolean;
  initialFavoritesOnly?: boolean;
  initialQuery?: string;
}

export function CatalogClient({
  products,
  categories,
  initialUniverse,
  initialCategory,
  initialPromoOnly = false,
  initialFavoritesOnly = false,
  initialQuery = "",
}: CatalogClientProps) {
  const { favorites, hydrated } = useStorefront();
  const [universe, setUniverse] = useState<Universe | "all">(initialUniverse ?? "all");
  const [categorySlug, setCategorySlug] = useState(initialCategory ?? "");
  const [query, setQuery] = useState(initialQuery);
  const [color, setColor] = useState("");
  const [size, setSize] = useState("");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [promoOnly, setPromoOnly] = useState(initialPromoOnly);
  const [favoritesOnly, setFavoritesOnly] = useState(initialFavoritesOnly);
  const [sort, setSort] = useState<"nouveautes" | "prix_asc" | "prix_desc">("nouveautes");

  const availableColors = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      for (const v of p.variants) set.add(v.color);
    }
    return [...set].sort();
  }, [products]);

  const availableSizes = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      for (const v of p.variants) set.add(v.size);
    }
    return [...set];
  }, [products]);

  const filteredCategories = useMemo(
    () => (universe === "all" ? categories : categories.filter((c) => c.universe === universe)),
    [categories, universe],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const maxP = maxPrice ? Number(maxPrice) : undefined;

    const list = products.filter((p) => {
      if (universe !== "all" && p.universe !== universe) return false;
      if (categorySlug && p.categorySlug !== categorySlug) return false;
      if (q && !`${p.name} ${p.description}`.toLowerCase().includes(q)) return false;
      if (color && !p.variants.some((v) => v.color === color && v.stock > 0)) return false;
      if (size && !p.variants.some((v) => v.size === size && v.stock > 0)) return false;
      if (maxP && !Number.isNaN(maxP) && p.priceFcfa > maxP) return false;
      if (promoOnly && !(p.compareAtPriceFcfa && p.compareAtPriceFcfa > p.priceFcfa)) return false;
      if (favoritesOnly && hydrated && !favorites.includes(p.id)) return false;
      return true;
    });

    if (sort === "prix_asc") {
      return [...list].sort((a, b) => a.priceFcfa - b.priceFcfa);
    }
    if (sort === "prix_desc") {
      return [...list].sort((a, b) => b.priceFcfa - a.priceFcfa);
    }
    return [...list].sort((a, b) => Number(b.isNew) - Number(a.isNew));
  }, [products, universe, categorySlug, query, color, size, maxPrice, promoOnly, favoritesOnly, hydrated, favorites, sort]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Catalogue Dakar Dress</h1>
          <p className="text-sm text-stone-600">{filtered.length} article(s) affiché(s)</p>
        </div>

        <div className="flex flex-wrap gap-2 text-sm">
          {(["all", "homme", "femme"] as const).map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => {
                setUniverse(u);
                setCategorySlug("");
              }}
              className={`rounded-lg px-3 py-1.5 font-medium ${
                universe === u
                  ? "bg-stone-900 text-white"
                  : "border border-stone-300 bg-white text-stone-700 hover:border-stone-500"
              }`}
            >
              {u === "all" ? "Tous" : u === "homme" ? "Homme" : "Femme"}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher un modèle..."
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm lg:col-span-2"
        />

        <select
          value={categorySlug}
          onChange={(e) => setCategorySlug(e.target.value)}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        >
          <option value="">Toutes catégories</option>
          {filteredCategories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        >
          <option value="">Toutes couleurs</option>
          {availableColors.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={size}
          onChange={(e) => setSize(e.target.value)}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        >
          <option value="">Toutes tailles</option>
          {availableSizes.map((s) => (
            <option key={s} value={s}>
              Taille {s}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as "nouveautes" | "prix_asc" | "prix_desc")}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        >
          <option value="nouveautes">Trier : Nouveautés</option>
          <option value="prix_asc">Prix croissant</option>
          <option value="prix_desc">Prix décroissant</option>
        </select>

        <div className="flex flex-wrap items-center gap-4 sm:col-span-2 lg:col-span-6">
          <label className="flex items-center gap-2 text-xs text-stone-700">
            <span>Prix max (FCFA)</span>
            <input
              type="number"
              min={0}
              step={1000}
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="ex. 40000"
              className="w-28 rounded-lg border border-stone-300 px-2 py-1 text-xs"
            />
          </label>
          <label className="flex items-center gap-1.5 text-xs font-medium text-stone-700">
            <input
              type="checkbox"
              checked={promoOnly}
              onChange={(e) => setPromoOnly(e.target.checked)}
            />
            Promotions uniquement
          </label>
          <label className="flex items-center gap-1.5 text-xs font-medium text-stone-700">
            <input
              type="checkbox"
              checked={favoritesOnly}
              onChange={(e) => setFavoritesOnly(e.target.checked)}
            />
            Mes favoris uniquement
          </label>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
          Aucun produit ne correspond à vos critères.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
