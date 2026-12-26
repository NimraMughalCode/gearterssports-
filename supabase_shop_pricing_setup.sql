-- ============================================================================
-- Gearters Sports: Ready-to-Buy Shop Pricing & Inventory Columns
-- Run this script in Supabase SQL Editor.
-- Safe to re-run (uses IF NOT EXISTS).
-- ============================================================================

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS price NUMERIC(10, 2) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS compare_at_price NUMERIC(10, 2) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS is_purchasable BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS available_sizes TEXT[] NOT NULL DEFAULT ARRAY['10oz', '12oz', '14oz', '16oz'],
  ADD COLUMN IF NOT EXISTS stock_qty INTEGER NOT NULL DEFAULT 100;

-- Partial index for fast querying of Ready-to-Buy (priced) shop products
CREATE INDEX IF NOT EXISTS idx_products_shop_ready
  ON public.products (price)
  WHERE price IS NOT NULL AND price > 0 AND is_purchasable = true;

-- Ensure prices are never negative if set
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_products_price_non_negative'
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT chk_products_price_non_negative
      CHECK (price IS NULL OR price >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_products_compare_price_non_negative'
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT chk_products_compare_price_non_negative
      CHECK (compare_at_price IS NULL OR compare_at_price >= 0);
  END IF;
END $$;
