-- ==============================================================================
-- Gearters Sports: Admin Authentication, Role Profiles & Strict Supabase RLS
-- Run this ENTIRE script first in your Supabase Dashboard SQL Editor:
-- https://supabase.com/dashboard -> SQL Editor -> New Query
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. PROFILES TABLE (Shared Foundation for Admin & Upcoming Customer Accounts)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::TEXT, NOW()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::TEXT, NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS profiles_email_idx ON public.profiles (LOWER(email));
CREATE INDEX IF NOT EXISTS profiles_role_idx ON public.profiles (role);

-- Backfill profiles for any existing auth.users already created in Dashboard
INSERT INTO public.profiles (id, email, full_name, role)
SELECT
  u.id,
  COALESCE(u.email, ''),
  COALESCE(u.raw_user_meta_data->>'full_name', ''),
  'customer'
FROM auth.users u
WHERE NOT EXISTS (
  SELECT 1 FROM public.profiles p WHERE p.id = u.id
);

-- Automatically create a profile row whenever a new user signs up in auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'customer'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ------------------------------------------------------------------------------
-- 2. SECURE ADMIN ROLE CHECK HELPER
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

-- Lock down profiles RLS (prevent users from escalating their own role)
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile or admin all" ON public.profiles;
CREATE POLICY "Users can view own profile or admin all"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Users can update own non-role fields" ON public.profiles;
CREATE POLICY "Users can update own non-role fields"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (auth.uid() = id AND role = public.current_user_role())
  );

-- ------------------------------------------------------------------------------
-- 3. DROP LEGACY PERMISSIVE ANON POLICIES CLEANLY
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'categories',
        'subcategories',
        'products',
        'portfolio',
        'testimonials',
        'blogs',
        'campaigns',
        'campaign_recipients',
        'email_suppressions'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  END LOOP;
END $$;

-- ------------------------------------------------------------------------------
-- 4. HARDENED RLS POLICIES FOR STOREFRONT CATALOG & CONTENT TABLES
-- ------------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.categories') IS NOT NULL THEN
    ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Public read categories" ON public.categories FOR SELECT USING (true);
    CREATE POLICY "Admin insert categories" ON public.categories FOR INSERT WITH CHECK (public.is_admin());
    CREATE POLICY "Admin update categories" ON public.categories FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
    CREATE POLICY "Admin delete categories" ON public.categories FOR DELETE USING (public.is_admin());
  END IF;

  IF to_regclass('public.subcategories') IS NOT NULL THEN
    ALTER TABLE public.subcategories ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Public read subcategories" ON public.subcategories FOR SELECT USING (true);
    CREATE POLICY "Admin insert subcategories" ON public.subcategories FOR INSERT WITH CHECK (public.is_admin());
    CREATE POLICY "Admin update subcategories" ON public.subcategories FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
    CREATE POLICY "Admin delete subcategories" ON public.subcategories FOR DELETE USING (public.is_admin());
  END IF;

  IF to_regclass('public.products') IS NOT NULL THEN
    ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Public read products" ON public.products FOR SELECT USING (true);
    CREATE POLICY "Admin insert products" ON public.products FOR INSERT WITH CHECK (public.is_admin());
    CREATE POLICY "Admin update products" ON public.products FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
    CREATE POLICY "Admin delete products" ON public.products FOR DELETE USING (public.is_admin());
  END IF;

  IF to_regclass('public.portfolio') IS NOT NULL THEN
    ALTER TABLE public.portfolio ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Public read portfolio" ON public.portfolio FOR SELECT USING (true);
    CREATE POLICY "Admin insert portfolio" ON public.portfolio FOR INSERT WITH CHECK (public.is_admin());
    CREATE POLICY "Admin update portfolio" ON public.portfolio FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
    CREATE POLICY "Admin delete portfolio" ON public.portfolio FOR DELETE USING (public.is_admin());
  END IF;

  IF to_regclass('public.testimonials') IS NOT NULL THEN
    ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Public read testimonials" ON public.testimonials FOR SELECT USING (true);
    CREATE POLICY "Admin insert testimonials" ON public.testimonials FOR INSERT WITH CHECK (public.is_admin());
    CREATE POLICY "Admin update testimonials" ON public.testimonials FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
    CREATE POLICY "Admin delete testimonials" ON public.testimonials FOR DELETE USING (public.is_admin());
  END IF;

  IF to_regclass('public.blogs') IS NOT NULL THEN
    ALTER TABLE public.blogs ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Public read published blogs or admin all" ON public.blogs
      FOR SELECT USING (is_published = true OR public.is_admin());
    CREATE POLICY "Admin insert blogs" ON public.blogs FOR INSERT WITH CHECK (public.is_admin());
    CREATE POLICY "Admin update blogs" ON public.blogs FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
    CREATE POLICY "Admin delete blogs" ON public.blogs FOR DELETE USING (public.is_admin());
  END IF;
END $$;

-- ------------------------------------------------------------------------------
-- 5. EMAIL CAMPAIGNS & SUPPRESSIONS (Private Admin Data)
-- ------------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.campaigns') IS NOT NULL THEN
    ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Admin all campaigns" ON public.campaigns
      FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  END IF;

  IF to_regclass('public.campaign_recipients') IS NOT NULL THEN
    ALTER TABLE public.campaign_recipients ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Admin all campaign_recipients" ON public.campaign_recipients
      FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  END IF;

  IF to_regclass('public.email_suppressions') IS NOT NULL THEN
    ALTER TABLE public.email_suppressions ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Admin read email_suppressions" ON public.email_suppressions
      FOR SELECT USING (public.is_admin());
    CREATE POLICY "Allow unsubscribe insert on email_suppressions" ON public.email_suppressions
      FOR INSERT WITH CHECK (true);
    CREATE POLICY "Admin update email_suppressions" ON public.email_suppressions
      FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
    CREATE POLICY "Admin delete email_suppressions" ON public.email_suppressions
      FOR DELETE USING (public.is_admin());
  END IF;
END $$;

-- ------------------------------------------------------------------------------
-- 6. SUPABASE STORAGE POLICIES ('product-images' bucket)
-- ------------------------------------------------------------------------------
DO $$
BEGIN
  DROP POLICY IF EXISTS "Public read product-images" ON storage.objects;
  DROP POLICY IF EXISTS "Admin upload product-images" ON storage.objects;
  DROP POLICY IF EXISTS "Admin update product-images" ON storage.objects;
  DROP POLICY IF EXISTS "Admin delete product-images" ON storage.objects;

  CREATE POLICY "Public read product-images"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'product-images');

  CREATE POLICY "Admin upload product-images"
    ON storage.objects FOR INSERT
    WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

  CREATE POLICY "Admin update product-images"
    ON storage.objects FOR UPDATE
    USING (bucket_id = 'product-images' AND public.is_admin())
    WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

  CREATE POLICY "Admin delete product-images"
    ON storage.objects FOR DELETE
    USING (bucket_id = 'product-images' AND public.is_admin());
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'Skipped storage.objects policies due to storage schema ownership; manage product-images bucket policies via Supabase Dashboard -> Storage -> Policies.';
END $$;

-- ==============================================================================
-- 7. PROMOTE YOUR ADMIN USER (RUN AFTER CREATING USER IN SUPABASE AUTH)
-- ==============================================================================
-- After creating admin@gearterssports.com in Authentication -> Users, run:
--
-- UPDATE public.profiles
-- SET role = 'admin'
-- WHERE LOWER(email) = LOWER('admin@gearterssports.com');
-- ==============================================================================
