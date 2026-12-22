import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type * as s from "./schema";

// Types de lignes partagés (contrat commun entre les deux développeurs).
export type Universe = InferSelectModel<typeof s.universes>;
export type Category = InferSelectModel<typeof s.categories>;
export type SizeScale = InferSelectModel<typeof s.sizeScales>;
export type Size = InferSelectModel<typeof s.sizes>;
export type Color = InferSelectModel<typeof s.colors>;
export type SizeGuide = InferSelectModel<typeof s.sizeGuides>;
export type DeliveryZone = InferSelectModel<typeof s.deliveryZones>;
export type Setting = InferSelectModel<typeof s.settings>;
export type Product = InferSelectModel<typeof s.products>;
export type ProductImage = InferSelectModel<typeof s.productImages>;
export type ProductVariant = InferSelectModel<typeof s.productVariants>;
export type Order = InferSelectModel<typeof s.orders>;
export type NewOrder = InferInsertModel<typeof s.orders>;
export type OrderItem = InferSelectModel<typeof s.orderItems>;
export type NewOrderItem = InferInsertModel<typeof s.orderItems>;
export type OrderStatusHistory = InferSelectModel<typeof s.orderStatusHistory>;
export type Payment = InferSelectModel<typeof s.payments>;
export type PromoCode = InferSelectModel<typeof s.promoCodes>;
export type StockMovement = InferSelectModel<typeof s.stockMovements>;
