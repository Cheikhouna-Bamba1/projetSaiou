import type { MetadataRoute } from "next";
import { getStore } from "@/lib/store/memory-store";

export default function sitemap(): MetadataRoute.Sitemap {
  const store = getStore();
  const baseUrl = "https://dakardress.sn";

  return [
    { url: baseUrl, lastModified: new Date() },
    { url: `${baseUrl}/catalogue`, lastModified: new Date() },
    { url: `${baseUrl}/contact`, lastModified: new Date() },
    ...store.products
      .filter((p) => p.published)
      .map((p) => ({
        url: `${baseUrl}/produits/${p.slug}`,
        lastModified: new Date(),
      })),
    ...store.contentPages.map((p) => ({
      url: `${baseUrl}/pages/${p.slug}`,
      lastModified: new Date(p.updatedAt),
    })),
  ];
}
