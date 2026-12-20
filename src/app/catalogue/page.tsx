import { getStore } from "@/lib/store/memory-store";
import { CatalogClient } from "@/components/store/CatalogClient";

export const dynamic = "force-dynamic";

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{
    univers?: string;
    categorie?: string;
    promo?: string;
    favoris?: string;
    q?: string;
  }>;
}) {
  const params = await searchParams;
  const store = getStore();
  const published = store.products.filter((p) => p.published);
  const initialUniverse =
    params.univers === "homme" || params.univers === "femme" ? params.univers : undefined;

  return (
    <CatalogClient
      products={published}
      categories={store.categories}
      initialUniverse={initialUniverse}
      initialCategory={params.categorie}
      initialPromoOnly={params.promo === "1"}
      initialFavoritesOnly={params.favoris === "1"}
      initialQuery={params.q ?? ""}
    />
  );
}
