ALTER TABLE "pedidos" ADD COLUMN "customer_phone" TEXT, ADD COLUMN "delivered_at" TIMESTAMP(3);
CREATE TABLE "product_reviews" ("id" TEXT NOT NULL, "pedido_id" TEXT NOT NULL, "product_id" TEXT NOT NULL, "rating" INTEGER NOT NULL, "quality" TEXT NOT NULL, "comment" TEXT, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "product_reviews_pkey" PRIMARY KEY ("id"));
CREATE TABLE "delivery_reviews" ("id" TEXT NOT NULL, "pedido_id" TEXT NOT NULL, "rating" INTEGER NOT NULL, "comment" TEXT, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "delivery_reviews_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "product_reviews_pedido_id_product_id_key" ON "product_reviews"("pedido_id", "product_id");
CREATE INDEX "product_reviews_product_id_created_at_idx" ON "product_reviews"("product_id", "created_at");
CREATE UNIQUE INDEX "delivery_reviews_pedido_id_key" ON "delivery_reviews"("pedido_id");
ALTER TABLE "product_reviews" ADD CONSTRAINT "product_reviews_pedido_id_fkey" FOREIGN KEY ("pedido_id") REFERENCES "pedidos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "product_reviews" ADD CONSTRAINT "product_reviews_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "delivery_reviews" ADD CONSTRAINT "delivery_reviews_pedido_id_fkey" FOREIGN KEY ("pedido_id") REFERENCES "pedidos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
