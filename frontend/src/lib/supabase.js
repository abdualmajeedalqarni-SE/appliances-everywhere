import { createClient } from '@supabase/supabase-js';
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
function privilegedKey(value) {
  if (value?.startsWith('sb_secret_')) return true;
  try { return JSON.parse(atob(value.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role'; }
  catch { return false; }
}
export const configurationError = !url || !key ? 'Supabase configuration is missing.'
  : !/^https?:\/\//.test(url) ? 'The Supabase project URL is invalid.'
  : privilegedKey(key) ? 'A privileged Supabase key cannot be used in the frontend. Use a publishable key.' : '';
export const supabase = configurationError ? null : createClient(url, key);
