-- REVIEW FIRST. NOT EXECUTED ON YOUR DATABASE.
-- Requires the original public tables/columns below. No tables/FKs/triggers/policies
-- are dropped or disabled, and no existing data is edited or deleted.
-- Restrictive ownership policies AND with existing permissive policies.
-- Scope: private customer/account data; seller catalogue/order rules stay intact.
BEGIN;
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['profiles','addresses','carts','cart_items'] LOOP
    IF to_regclass('public.' || t) IS NULL THEN
      RAISE EXCEPTION 'Missing required table public.%', t;
    END IF;
  END LOOP;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='addresses' AND column_name='user_id' AND udt_name='uuid')
     OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles' AND column_name='id' AND udt_name='uuid') THEN
    RAISE EXCEPTION 'Review the schema: UUID ownership columns are required';
  END IF;
END $$;

ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;

-- Names are unique to this change. Apply once through your migration process.
CREATE POLICY ae_addresses_owner_guard ON public.addresses AS RESTRICTIVE
 FOR ALL TO authenticated USING (user_id = (SELECT auth.uid()))
 WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY ae_addresses_owner_access ON public.addresses AS PERMISSIVE
 FOR ALL TO authenticated USING (user_id = (SELECT auth.uid()))
 WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY ae_addresses_no_anon ON public.addresses AS RESTRICTIVE
 FOR ALL TO anon USING (false) WITH CHECK (false);

CREATE POLICY ae_profiles_owner_guard ON public.profiles AS RESTRICTIVE
 FOR ALL TO authenticated USING (id = (SELECT auth.uid()))
 WITH CHECK (id = (SELECT auth.uid()));
CREATE POLICY ae_profiles_owner_read ON public.profiles FOR SELECT TO authenticated
 USING (id = (SELECT auth.uid()));
CREATE POLICY ae_profiles_owner_update ON public.profiles FOR UPDATE TO authenticated
 USING (id = (SELECT auth.uid())) WITH CHECK (id = (SELECT auth.uid()));
CREATE POLICY ae_profiles_no_anon ON public.profiles AS RESTRICTIVE
 FOR ALL TO anon USING (false) WITH CHECK (false);

CREATE POLICY ae_carts_owner_guard ON public.carts AS RESTRICTIVE
 FOR ALL TO authenticated USING (user_id = (SELECT auth.uid()))
 WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY ae_carts_no_anon ON public.carts AS RESTRICTIVE
 FOR ALL TO anon USING (false) WITH CHECK (false);
CREATE POLICY ae_cart_items_owner_guard ON public.cart_items AS RESTRICTIVE
 FOR ALL TO authenticated
 USING (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = (SELECT auth.uid())))
 WITH CHECK (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = (SELECT auth.uid())));
CREATE POLICY ae_cart_items_no_anon ON public.cart_items AS RESTRICTIVE
 FOR ALL TO anon USING (false) WITH CHECK (false);

-- UI restrictions alone cannot prevent a REST caller from promoting its own role.
-- Preserve all existing profile fields except the explicitly editable display name.
-- updated_at is allowed for the project's timestamp triggers.
CREATE FUNCTION public.ae_guard_profile_update() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF auth.role() = 'authenticated'
     AND (to_jsonb(NEW) - ARRAY['full_name','updated_at']) IS DISTINCT FROM
         (to_jsonb(OLD) - ARRAY['full_name','updated_at']) THEN
    RAISE EXCEPTION 'Only full_name may be changed by an authenticated account' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER ae_profile_fields_guard BEFORE UPDATE ON public.profiles
 FOR EACH ROW EXECUTE FUNCTION public.ae_guard_profile_update();
COMMIT;
