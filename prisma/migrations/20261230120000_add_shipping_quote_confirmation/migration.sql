ALTER TABLE "envios"
ADD COLUMN "shipping_cost" DOUBLE PRECISION,
ADD COLUMN "shipping_quote_confirmed" BOOLEAN NOT NULL DEFAULT false;
