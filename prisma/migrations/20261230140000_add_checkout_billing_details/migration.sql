ALTER TABLE "pedidos"
  ADD COLUMN "customer_phone" TEXT,
  ADD COLUMN "billing_document_type" TEXT,
  ADD COLUMN "billing_document_number" TEXT;

ALTER TABLE "facturas"
  ADD COLUMN "customer_phone" TEXT,
  ADD COLUMN "billing_document_type" TEXT,
  ADD COLUMN "billing_document_number" TEXT;
