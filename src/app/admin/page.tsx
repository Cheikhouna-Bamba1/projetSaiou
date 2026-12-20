import { authAdapter } from "@/lib/adapters/auth";
import { t } from "@/lib/i18n";
import { getSalesDashboardStats, listCustomersSummary } from "@/lib/services/admin-service";
import { getStore } from "@/lib/store/memory-store";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await authAdapter.requireRole(["admin", "gestionnaire"]);
  const store = getStore();
  const stats = getSalesDashboardStats();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{t("admin.title")}</h1>
          <p className="text-sm text-stone-600">
            Connecté : {session.user.name} ({session.user.role})
          </p>
        </div>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-900">
          {t("admin.standaloneBadge")}
        </span>
      </div>

      <AdminDashboardClient
        initial={{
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
        }}
      />
    </div>
  );
}
