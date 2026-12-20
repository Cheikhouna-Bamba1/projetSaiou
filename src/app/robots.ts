import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/catalogue", "/produits/", "/pages/", "/contact"],
        disallow: ["/admin", "/api/"],
      },
    ],
  };
}
