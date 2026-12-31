-- ==============================================================================
-- Gearters Sports: Custom Admin Invoices / Orders Schema Update
-- Run this script in Supabase Dashboard -> SQL Editor -> New Query
-- Prerequisite: supabase_shop_orders_setup.sql must already be executed.
-- ==============================================================================

-- 1. Add custom invoice fields on public.orders
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS order_type TEXT NOT NULL DEFAULT 'storefront'
    CHECK (order_type IN ('storefront', 'custom_invoice')),
  ADD COLUMN IF NOT EXISTS invoice_token UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS attachments TEXT[] NOT NULL DEFAULT '{}'::text[];

CREATE INDEX IF NOT EXISTS orders_order_type_idx ON public.orders (order_type);
CREATE INDEX IF NOT EXISTS orders_invoice_token_idx ON public.orders (invoice_token);

-- 2. Allow blank shipping fields when Admin creates an invoice before the customer fills shipping
ALTER TABLE public.orders
  ALTER COLUMN customer_name SET DEFAULT '',
  ALTER COLUMN customer_phone SET DEFAULT '',
  ALTER COLUMN shipping_address SET DEFAULT '',
  ALTER COLUMN shipping_city SET DEFAULT '',
  ALTER COLUMN shipping_country SET DEFAULT '';

-- 3. Allow Admin inserts via RLS (server routes also use service_role)
DROP POLICY IF EXISTS "Admin insert orders" ON public.orders;
CREATE POLICY "Admin insert orders"
  ON public.orders FOR INSERT
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin insert order items" ON public.order_items;
CREATE POLICY "Admin insert order items"
  ON public.order_items FOR INSERT
  WITH CHECK (public.is_admin());
