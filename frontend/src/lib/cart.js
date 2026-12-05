import { supabase } from './supabase';
import { checkError, requireUser } from './session';
import { lineIssue } from './commerce';

const ITEM_FIELDS = 'id, cart_id, quantity, product_variants(id, sku, price, stock_quantity, is_active, products(id, name, description, image_url, is_active, is_suspended))';

async function activeCarts(userId) {
  const { data, error } = await supabase.from('carts').select('id').eq('user_id', userId).eq('status', 'active').order('created_at', { ascending: false });
  checkError(error);
  return data || [];
}

export async function loadCart() {
  const user = await requireUser();
  const carts = await activeCarts(user.id);
  if (!carts.length) return [];
  const { data, error } = await supabase.from('cart_items').select(ITEM_FIELDS).in('cart_id', carts.map((c) => c.id)).order('id');
  checkError(error);
  return data || [];
}

async function verifyOwnedItem(item) {
  const user = await requireUser();
  const carts = await activeCarts(user.id);
  if (!carts.some((cart) => cart.id === item.cart_id)) throw new Error('This cart is no longer active. Please refresh.');
  return user;
}

async function currentVariant(id) {
  const { data, error } = await supabase.from('product_variants').select('id, sku, price, stock_quantity, is_active, products(id, name, image_url, is_active, is_suspended)').eq('id', id).single();
  checkError(error);
  return data;
}

export async function updateCartQuantity(item, quantity) {
  if (!Number.isInteger(quantity) || quantity < 1) throw new Error('Enter a positive whole quantity.');
  await verifyOwnedItem(item);
  const variant = await currentVariant(item.product_variants?.id);
  const issue = lineIssue({ quantity, product_variants: variant });
  if (issue) throw new Error(issue);
  const { data, error } = await supabase.from('cart_items').update({ quantity }).eq('id', item.id).eq('cart_id', item.cart_id).eq('quantity', item.quantity).select('id, quantity').single();
  checkError(error);
  return { ...item, quantity: data.quantity, product_variants: variant };
}

export async function removeCartItem(item) {
  await verifyOwnedItem(item);
  const { data, error } = await supabase.from('cart_items').delete().eq('id', item.id).eq('cart_id', item.cart_id).select('id');
  checkError(error);
  if (!data?.length) throw new Error('Item was not removed. Refresh your cart and try again.');
}

export async function addToCart(variantId, quantity = 1) {
  if (!variantId || !Number.isInteger(quantity) || quantity < 1) throw new Error('Invalid appliance variant or quantity.');
  const user = await requireUser();
  const { data: profile, error: profileError } = await supabase.from('profiles').select('account_type').eq('id', user.id).single();
  checkError(profileError);
  if (profile.account_type !== 'customer') throw new Error('Please use a customer account to shop.');
  const variant = await currentVariant(variantId);
  const carts = await activeCarts(user.id);
  let cartId = carts[0]?.id;
  if (!cartId) {
    const { data, error } = await supabase.from('carts').insert({ user_id: user.id, status: 'active' }).select('id').single();
    checkError(error);
    cartId = data.id;
  }
  const { data: items, error: itemError } = await supabase.from('cart_items').select('id, cart_id, quantity').eq('cart_id', cartId).eq('variant_id', variantId).limit(1);
  checkError(itemError);
  const item = items?.[0];
  const issue = lineIssue({ quantity: (item?.quantity || 0) + quantity, product_variants: variant });
  if (issue) throw new Error(issue);
  const query = item
    ? supabase.from('cart_items').update({ quantity: item.quantity + quantity }).eq('id', item.id).eq('cart_id', cartId).eq('quantity', item.quantity)
    : supabase.from('cart_items').insert({ cart_id: cartId, variant_id: variantId, quantity });
  const { error } = await query.select('id').single();
  checkError(error);
  return cartId;
}

export async function getCartCount() {
  const { data, error } = await supabase.auth.getSession();
  checkError(error);
  if (!data.session) return 0;
  const carts = await activeCarts(data.session.user.id);
  if (!carts.length) return 0;
  const { data: items, error: itemsError } = await supabase.from('cart_items').select('quantity').in('cart_id', carts.map((cart) => cart.id));
  checkError(itemsError);
  return (items || []).reduce((n, item) => n + item.quantity, 0);
}
