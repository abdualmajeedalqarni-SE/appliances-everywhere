# Existing integration contract

This inventory is derived from source, not a complete database schema dump. Read-only zero-row SDK probes accepted the catalogue/profile/cart selections. `addresses` could not be probed anonymously. RLS, grants, triggers, enums and `place_order` implementation remain unknown until inspected.

| Entity | Referenced fields / relationships |
|---|---|
| profiles | id = Auth user ID, full_name, account_type (customer / seller) |
| addresses | id (UUID implied by original order endpoint), user_id, recipient_name, phone, address_line1, address_line2, city, region, postal_code, country_code, is_default |
| carts | id, user_id, status (`active`), created_at |
| cart_items | id, cart_id → carts, variant_id → product_variants, quantity |
| product_variants | id, product_id → products, sku, options, price, stock_quantity, is_active |
| products | id, store_id, category_id, name, slug, description, image_url, is_active, is_suspended |
| orders | id, customer_id, order_number, status, currency, subtotal, shipping_total, tax_total, total, created_at |
| store_orders | id, order_id, store_id, status, subtotal, shipping_total, created_at, updated_at; nested order_items and stores |
| order_items | id, product_name, sku, variant_options, unit_price, quantity, line_total |
| businesses / stores | businesses.owner_id → Auth user, stores.business_id → businesses |
| categories | id, name, slug |
| storage | existing `product-images` bucket for seller uploads |

Authentication: Supabase JS in the frontend persists/refreshes the session. Express validates the JWT via getUser and creates a user-scoped Supabase client. Public catalogue requests use the existing public key. No service role client is introduced.

Order creation: POST `/api/orders` receives `{addressId}`. Express now validates customer role and address ownership, then calls the unchanged `place_order({p_address_id: addressId})`. The existing response contract is a scalar order ID. No client-supplied prices, customer IDs, totals or card fields are sent.

All normal address reads/updates are explicitly filtered by the authenticated user, and inserts assign user_id from getUser. RLS must still be correct because clients can call Supabase directly. SQL files provide reviewable ownership guards and safe address RPCs; they have not been applied to the hosted project.
