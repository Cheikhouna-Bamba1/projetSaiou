import { NextResponse } from "next/server";
import { getStore } from "@/lib/store/memory-store";

export async function GET() {
  const store = getStore();
  return NextResponse.json({
    ok: true,
    mode: process.env.APP_MODE ?? "standalone",
    products: store.products.length,
    zones: store.deliveryZones.length,
  });
}
