ALTER TABLE "orders" ADD COLUMN "customer_name_enc" text NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "phone_enc" text NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "phone_hash" text NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "address_enc" text NOT NULL;--> statement-breakpoint
CREATE INDEX "orders_phone_hash_index" ON "orders" USING btree ("phone_hash");