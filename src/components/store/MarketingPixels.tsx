"use client";

import { useEffect } from "react";
import { useStorefront } from "@/components/store/StoreProvider";

export function MarketingPixels() {
  const { cookieConsent, hydrated } = useStorefront();

  useEffect(() => {
    if (!hydrated || cookieConsent !== "accepted") return;

    fetch("/api/store/config")
      .then((res) => res.json())
      .then(
        (data: {
          ok: boolean;
          settings?: {
            metaPixelEnabled?: boolean;
            metaPixelId?: string;
            tiktokPixelEnabled?: boolean;
            tiktokPixelId?: string;
          };
        }) => {
          if (!data.ok || !data.settings) return;
          if (data.settings.metaPixelEnabled && data.settings.metaPixelId) {
            document.documentElement.dataset.metaPixel = data.settings.metaPixelId;
          }
          if (data.settings.tiktokPixelEnabled && data.settings.tiktokPixelId) {
            document.documentElement.dataset.tiktokPixel = data.settings.tiktokPixelId;
          }
        },
      )
      .catch(() => {
        // ignore
      });
  }, [cookieConsent, hydrated]);

  return null;
}
