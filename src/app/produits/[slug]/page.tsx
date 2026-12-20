import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStore } from "@/lib/store/memory-store";
import { ProductDetailClient } from "@/components/store/ProductDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = getStore().products.find((p) => p.slug === slug && p.published);
  if (!product) {
    return { title: "Produit introuvable — Dakar Dress" };
  }
  return {
    title: `${product.name} (${product.priceFcfa.toLocaleString("fr-FR")} FCFA) — Dakar Dress`,
    description: product.description,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = getStore();
  const product = store.products.find((p) => p.slug === slug && p.published);

  if (!product) {
    notFound();
  }

  const sizeGuide = store.sizeGuides.find((g) => g.universe === product.universe);
  const similarProducts = store.products
    .filter((p) => p.published && p.id !== product.id && p.universe === product.universe)
    .slice(0, 3);

  return (
    <div className="space-y-6">
      <Link href="/catalogue" className="inline-block text-sm font-medium text-orange-800 hover:underline">
        ← Retour au catalogue
      </Link>
      <ProductDetailClient
        product={product}
        sizeGuide={sizeGuide}
        similarProducts={similarProducts}
      />
    </div>
  );
}
