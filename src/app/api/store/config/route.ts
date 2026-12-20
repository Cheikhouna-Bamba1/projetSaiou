import { NextResponse } from "next/server";
import { getStore } from "@/lib/store/memory-store";

export async function GET() {
  const store = getStore();
  return NextResponse.json({
    ok: true,
    categories: store.categories,
    deliveryZones: store.deliveryZones.filter((z) => z.active),
    sizeGuides: store.sizeGuides,
    homeBanners: store.homeBanners.filter((b) => b.active),
    settings: {
      whatsappPhone: store.settings.whatsappPhone,
      heroDealTitle: store.settings.heroDealTitle,
      heroDealEndsAt: store.settings.heroDealEndsAt,
      metaPixelEnabled: store.settings.metaPixelEnabled,
      metaPixelId: store.settings.metaPixelEnabled ? store.settings.metaPixelId : undefined,
      tiktokPixelEnabled: store.settings.tiktokPixelEnabled,
      tiktokPixelId: store.settings.tiktokPixelEnabled ? store.settings.tiktokPixelId : undefined,
    },
  });
}
