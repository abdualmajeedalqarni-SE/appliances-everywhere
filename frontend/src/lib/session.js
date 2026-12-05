import { supabase } from './supabase';

export function sessionExpired() {
  window.dispatchEvent(new Event('ae:session-expired'));
  return new Error('Your session has expired. Please sign in again.');
}

export function checkError(error) {
  if (!error) return;
  if (error.status === 401 || ['PGRST301', 'PGRST303'].includes(error.code)) {
    throw sessionExpired();
  }
  throw error;
}

export async function requireUser() {
  const { data, error } = await supabase.auth.getUser();
  checkError(error);
  if (!data?.user) throw sessionExpired();
  return data.user;
}
