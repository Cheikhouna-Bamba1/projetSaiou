import { NextResponse } from "next/server";
import { authAdapter } from "@/lib/adapters/auth";
import { getSalesDashboardStats, listCustomersSummary } from "@/lib/services/admin-service";
import { getStore } from "@/lib/store/memory-store";

export async function GET() {
  try {
    const session = await authAdapter.requireRole(["admin", "gestionnaire"]);
    const store = getStore();
    const stats = getSalesDashboardStats();

    return NextResponse.json({
      ok: true,
      session,
      stats,
      products: store.products,
      categories: store.categories,
      deliveryZones: store.deliveryZones,
      promoCodes: store.promoCodes,
      sizeGuides: store.sizeGuides,
      orders: store.orders,
      adminUsers: store.adminUsers,
      couriers: store.couriers,
      stockMovements: store.stockMovements.slice(0, 50),
      returnRequests: store.returnRequests,
      contentPages: store.contentPages,
      contactMessages: store.contactMessages,
      customers: listCustomersSummary(),
      homeBanners: store.homeBanners,
      settings: store.settings,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Accès refusé";
    return NextResponse.json({ ok: false, error: message }, { status: 403 });
  }
}
