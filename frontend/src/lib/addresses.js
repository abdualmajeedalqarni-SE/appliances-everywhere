import { supabase } from './supabase';
import { checkError, requireUser } from './session';

// Only columns already referenced by the original Checkout are used.
export const ADDRESS_FIELDS = 'id, user_id, recipient_name, phone, address_line1, address_line2, city, region, postal_code, country_code, is_default';
export const emptyAddress = { recipient_name: '', phone: '', address_line1: '', address_line2: '', city: '', region: '', postal_code: '', country_code: 'SA' };

export async function listAddresses() {
  const user = await requireUser();
  const { data, error } = await supabase.from('addresses').select(ADDRESS_FIELDS).eq('user_id', user.id).order('is_default', { ascending: false }).order('id');
  checkError(error);
  return data || [];
}

export async function saveAddress(form, id) {
  const user = await requireUser();
  const values = Object.fromEntries(Object.keys(emptyAddress).map((key) => [key, String(form[key] || '').trim() || null]));
  if (!values.recipient_name || !values.phone || !values.address_line1 || !values.city || !/^[A-Z]{2}$/.test(values.country_code || '')) {
    throw new Error('Enter a recipient, phone number, street, city and valid country.');
  }
  // Never accept user_id, is_default or arbitrary columns from the form.
  const query = id
    ? supabase.from('addresses').update(values).eq('id', id).eq('user_id', user.id)
    : supabase.from('addresses').insert({ ...values, user_id: user.id, is_default: false });
  const { data, error } = await query.select(ADDRESS_FIELDS).single();
  checkError(error);
  return data;
}

export async function deleteAddress(id) {
  await requireUser();
  const { error } = await supabase.rpc('ae_delete_address', { p_address_id: id });
  if (error?.code === '23503') throw new Error('This address is linked to an order or another record and cannot be deleted. Add a new address instead.');
  if (error?.code === 'PGRST202' || error?.code === '42883') throw new Error('Address deletion is not enabled yet. Your saved addresses have not been changed.');
  checkError(error);
}

export async function setDefaultAddress(id) {
  await requireUser();
  // Atomic, owner-scoped operation. No unsafe two-request reset/set fallback.
  const { error } = await supabase.rpc('ae_set_default_address', { p_address_id: id });
  if (error?.code === 'PGRST202' || error?.code === '42883') {
    throw new Error('Changing the default address is not enabled yet. You can still choose any saved address at checkout.');
  }
  checkError(error);
}
