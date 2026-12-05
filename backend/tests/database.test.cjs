// Runs REAL PostgreSQL SQL in an isolated PGlite database using a synthetic schema.
// This does NOT validate the user's hosted schema or execute against Supabase.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { PGlite } = require('@electric-sql/pglite');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const userA = '11111111-1111-4111-8111-111111111111';
const userB = '11111111-1111-4111-8111-222222222222';
const a1 = '22222222-2222-4222-8222-111111111111';
const a2 = '22222222-2222-4222-8222-222222222222';
const b1 = '22222222-2222-4222-8222-333333333333';
async function setup() {
 const db = new PGlite();
 await db.exec(`
 CREATE ROLE anon; CREATE ROLE authenticated;
 CREATE SCHEMA auth;
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
 CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$ SELECT current_setting('request.jwt.claim.role', true) $$;
 GRANT USAGE ON SCHEMA auth, public TO authenticated, anon;
 GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA auth TO authenticated, anon;
 CREATE TABLE public.profiles(id uuid PRIMARY KEY, full_name text, account_type text, updated_at timestamptz);
 CREATE TABLE public.addresses(id uuid PRIMARY KEY, user_id uuid NOT NULL REFERENCES public.profiles(id), recipient_name text, is_default boolean DEFAULT false);
 CREATE TABLE public.carts(id uuid PRIMARY KEY, user_id uuid REFERENCES public.profiles(id));
 CREATE TABLE public.cart_items(id uuid PRIMARY KEY, cart_id uuid REFERENCES public.carts(id), quantity integer);
 CREATE TABLE public.orders(id uuid PRIMARY KEY, shipping_address_id uuid REFERENCES public.addresses(id) ON DELETE CASCADE);
 ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
 GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO authenticated, anon;
 CREATE POLICY existing_open_addresses ON public.addresses FOR ALL TO authenticated, anon USING(true) WITH CHECK(true);
 CREATE POLICY existing_open_profiles ON public.profiles FOR ALL TO authenticated, anon USING(true) WITH CHECK(true);
 CREATE POLICY existing_open_carts ON public.carts FOR ALL TO authenticated, anon USING(true) WITH CHECK(true);
 CREATE POLICY existing_open_items ON public.cart_items FOR ALL TO authenticated, anon USING(true) WITH CHECK(true);
 INSERT INTO public.profiles VALUES ('${userA}','User A','customer',NULL),('${userB}','User B','seller',NULL);
 INSERT INTO public.addresses(id,user_id,recipient_name,is_default) VALUES ('${a1}','${userA}','Home',true),('${a2}','${userA}','Office',false),('${b1}','${userB}','Other user',true);
 INSERT INTO public.carts VALUES ('33333333-3333-4333-8333-111111111111','${userA}'),('33333333-3333-4333-8333-222222222222','${userB}');
 INSERT INTO public.cart_items VALUES ('44444444-4444-4444-8444-111111111111','33333333-3333-4333-8333-111111111111',1),('44444444-4444-4444-8444-222222222222','33333333-3333-4333-8333-222222222222',1);
 `);
 for (const file of ['001_owner_guards.sql','002_address_actions.sql']) await db.exec(readFileSync(join(__dirname,'../../database/migrations',file),'utf8'));
 await db.exec(`SET ROLE authenticated; SELECT set_config('request.jwt.claim.sub','${userA}',false); SELECT set_config('request.jwt.claim.role','authenticated',false);`);
 return db;
}

test('migrations enforce isolation even with existing overly broad permissive policies', async () => {
 const db = await setup();
 try {
  assert.equal((await db.query('SELECT * FROM public.addresses')).rows.length,2);
  assert.equal((await db.query('SELECT * FROM public.profiles')).rows.length,1);
  assert.equal((await db.query('SELECT * FROM public.carts')).rows.length,1);
  assert.equal((await db.query('SELECT * FROM public.cart_items')).rows.length,1);
  assert.equal((await db.query(`UPDATE public.addresses SET recipient_name='hacked' WHERE id='${b1}' RETURNING id`)).rows.length,0);
  await assert.rejects(db.exec(`INSERT INTO public.addresses(id,user_id) VALUES('22222222-2222-4222-8222-444444444444','${userB}')`),/row-level security/);
  await assert.rejects(db.exec(`UPDATE public.addresses SET user_id='${userB}' WHERE id='${a1}'`),/row-level security/);
  await assert.rejects(db.exec(`UPDATE public.profiles SET account_type='seller' WHERE id='${userA}'`),/Only full_name/);
  await db.exec(`UPDATE public.profiles SET full_name='Updated name' WHERE id='${userA}'`);
  assert.equal((await db.query('SELECT full_name FROM public.profiles')).rows[0].full_name,'Updated name');
  await db.exec(`SET ROLE anon; SELECT set_config('request.jwt.claim.sub','',false); SELECT set_config('request.jwt.claim.role','anon',false);`);
  for(const table of ['addresses','profiles','carts','cart_items']) assert.equal((await db.query('SELECT * FROM public.'+table)).rows.length,0);
 } finally { await db.close(); }
});

test('default action is owner-scoped and preserves previous default on rejected change', async () => {
 const db = await setup();
 try {
  await db.exec(`SELECT public.ae_set_default_address('${a2}')`);
  assert.deepEqual((await db.query('SELECT id FROM public.addresses WHERE is_default')).rows.map(r=>r.id),[a2]);
  await assert.rejects(db.exec(`SELECT public.ae_set_default_address('${b1}')`),/Address not found/);
  assert.deepEqual((await db.query('SELECT id FROM public.addresses WHERE is_default')).rows.map(r=>r.id),[a2]);
  await assert.rejects(db.exec(`UPDATE public.addresses SET is_default=true WHERE id='${a1}'`),/unique constraint/);
 } finally { await db.close(); }
});

test('safe deletion rejects foreign IDs and hidden FK references; no cascade deletion', async () => {
 const db = await setup();
 try {
  await assert.rejects(db.exec(`SELECT public.ae_delete_address('${b1}')`),/Address not found/);
  await db.exec(`RESET ROLE; INSERT INTO public.orders VALUES('55555555-5555-4555-8555-111111111111','${a1}'); SET ROLE authenticated;`);
  assert.equal((await db.query('SELECT * FROM public.orders')).rows.length,0);
  await assert.rejects(db.exec(`SELECT public.ae_delete_address('${a1}')`),/linked to an existing record/);
  await assert.rejects(db.exec(`DELETE FROM public.addresses WHERE id='${a2}'`),/permission denied/);
  await db.exec(`SELECT public.ae_delete_address('${a2}')`);
  assert.equal((await db.query('SELECT * FROM public.addresses')).rows.length,1);
  await db.exec('RESET ROLE'); assert.equal((await db.query('SELECT * FROM public.orders')).rows.length,1);
 } finally { await db.close(); }
});
