-- REVIEW FIRST. NOT EXECUTED ON YOUR DATABASE.
-- Apply after reviewing 000_inspect_schema.sql and 001_owner_guards.sql.
-- Requires addresses.id/user_id UUID and is_default boolean from original Checkout.
-- Does not replace place_order or any existing trigger/FK.
BEGIN;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='addresses' AND column_name='id' AND udt_name='uuid')
    OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='addresses' AND column_name='is_default' AND udt_name='bool') THEN
    RAISE EXCEPTION 'Review addresses schema: id UUID and is_default boolean required';
  END IF;
  IF EXISTS (SELECT 1 FROM public.addresses WHERE is_default GROUP BY user_id HAVING count(*) > 1) THEN
    RAISE EXCEPTION 'Multiple defaults exist. Review them manually before applying; no data has been changed';
  END IF;
END $$;
CREATE UNIQUE INDEX ae_addresses_one_default ON public.addresses(user_id) WHERE is_default;

CREATE FUNCTION public.ae_set_default_address(p_address_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501'; END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('ae-address:' || v_user::text, 0));
  PERFORM 1 FROM public.addresses WHERE user_id = v_user ORDER BY id FOR UPDATE;
  IF NOT EXISTS (SELECT 1 FROM public.addresses WHERE id = p_address_id AND user_id = v_user) THEN
    RAISE EXCEPTION 'Address not found for your account' USING ERRCODE='42501';
  END IF;
  UPDATE public.addresses SET is_default = false WHERE user_id = v_user AND is_default AND id <> p_address_id;
  UPDATE public.addresses SET is_default = true WHERE id = p_address_id AND user_id = v_user;
  IF NOT FOUND THEN RAISE EXCEPTION 'Address update was blocked'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.ae_set_default_address(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ae_set_default_address(uuid) TO authenticated;

-- Safe deletion refuses ANY existing FK reference, including ON DELETE CASCADE
-- and SET NULL. It never deletes orders or changes historical order links.
-- SECURITY DEFINER is limited to this owner-checked operation so it can detect
-- references even in rows hidden by RLS. All identifiers come from pg_catalog,
-- are quoted with %I and the address ID is parameterized.
CREATE FUNCTION public.ae_delete_address(p_address_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_user uuid := auth.uid();
  v_address public.addresses%ROWTYPE;
  fk record;
  predicate text;
  referenced boolean;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501'; END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('ae-address:' || v_user::text, 0));
  SELECT * INTO v_address FROM public.addresses WHERE id=p_address_id AND user_id=v_user FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Address not found for your account' USING ERRCODE='42501'; END IF;
  FOR fk IN
    SELECT c.oid, c.conrelid, c.conkey, c.confkey, n.nspname, t.relname
    FROM pg_catalog.pg_constraint c
    JOIN pg_catalog.pg_class t ON t.oid=c.conrelid
    JOIN pg_catalog.pg_namespace n ON n.oid=t.relnamespace
    WHERE c.contype='f' AND c.confrelid='public.addresses'::regclass
  LOOP
    SELECT string_agg(pg_catalog.format('r.%I = a.%I', src.attname, dst.attname), ' AND ')
      INTO predicate
    FROM ROWS FROM (pg_catalog.unnest(fk.conkey), pg_catalog.unnest(fk.confkey)) AS k(src_num,dst_num)
    JOIN pg_catalog.pg_attribute src ON src.attrelid=fk.conrelid AND src.attnum=k.src_num
    JOIN pg_catalog.pg_attribute dst ON dst.attrelid='public.addresses'::regclass AND dst.attnum=k.dst_num;
    EXECUTE pg_catalog.format('SELECT EXISTS (SELECT 1 FROM %I.%I r JOIN public.addresses a ON %s WHERE a.id = $1)', fk.nspname, fk.relname, predicate)
      INTO referenced USING p_address_id;
    IF referenced THEN
      RAISE EXCEPTION 'This address is linked to an existing record and cannot be deleted. Add a new address instead.' USING ERRCODE='23503';
    END IF;
  END LOOP;
  DELETE FROM public.addresses WHERE id=p_address_id AND user_id=v_user;
END $$;
REVOKE ALL ON FUNCTION public.ae_delete_address(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ae_delete_address(uuid) TO authenticated;
-- Prevent a direct REST deletion from bypassing the reference-preserving helper.
REVOKE DELETE ON public.addresses FROM PUBLIC, anon, authenticated;
COMMIT;
