-- AlterTable: add payment/shipping columns (nullable first for existing rows)
ALTER TABLE "orders" ADD COLUMN "card_holder_name" TEXT,
ADD COLUMN "card_last4" TEXT,
ADD COLUMN "payment_method" TEXT,
ADD COLUMN "shipping_address" TEXT,
ADD COLUMN "shipping_city" TEXT,
ADD COLUMN "shipping_name" TEXT,
ADD COLUMN "shipping_phone" TEXT,
ADD COLUMN "shipping_postal_code" TEXT;

-- Backfill existing orders
UPDATE "orders"
SET
  "payment_method" = 'cash_on_delivery',
  "shipping_address" = 'Not provided',
  "shipping_city" = 'Not provided',
  "shipping_name" = 'Not provided',
  "shipping_phone" = 'Not provided',
  "shipping_postal_code" = '00000'
WHERE "payment_method" IS NULL;

-- Enforce required fields for new orders
ALTER TABLE "orders" ALTER COLUMN "payment_method" SET NOT NULL,
ALTER COLUMN "shipping_address" SET NOT NULL,
ALTER COLUMN "shipping_city" SET NOT NULL,
ALTER COLUMN "shipping_name" SET NOT NULL,
ALTER COLUMN "shipping_phone" SET NOT NULL,
ALTER COLUMN "shipping_postal_code" SET NOT NULL;
