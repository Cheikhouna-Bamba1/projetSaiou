import { buildWhatsAppOrderUrl, findOrderForTracking } from "@/lib/services/order-service";
import { getStore } from "@/lib/store/memory-store";
import { TrackingClient } from "@/components/store/TrackingClient";

export const dynamic = "force-dynamic";

export default async function TrackingPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; order?: string }>;
}) {
  const { token, order: orderNumber } = await searchParams;
  const store = getStore();
  const initialOrder = token
    ? findOrderForTracking({ token })
    : orderNumber
      ? store.orders.find((o) => o.orderNumber === orderNumber) ?? null
      : null;

  const initialReturns = initialOrder
    ? store.returnRequests.filter((r) => r.orderNumber === initialOrder.orderNumber)
    : [];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-stone-900">Suivi de commande sans compte</h1>
      <p className="text-sm text-stone-600">
        Retrouvez votre commande avec son numéro (ex. DD-1001) et votre téléphone, ou utilisez le
        lien sécurisé reçu après validation.
      </p>
      <TrackingClient
        initialOrder={initialOrder}
        initialWhatsappUrl={initialOrder ? buildWhatsAppOrderUrl(initialOrder) : null}
        initialReturns={initialReturns}
      />
    </div>
  );
}
