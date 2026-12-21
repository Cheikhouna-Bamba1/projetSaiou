DROP INDEX "orders_phone_index";--> statement-breakpoint
ALTER TABLE "orders" DROP COLUMN "customer_name";--> statement-breakpoint
ALTER TABLE "orders" DROP COLUMN "phone";--> statement-breakpoint
ALTER TABLE "orders" DROP COLUMN "address";