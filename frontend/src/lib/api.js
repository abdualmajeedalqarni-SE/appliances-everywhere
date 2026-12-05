import { supabase } from './supabase';
import { checkError, sessionExpired } from './session';

export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5050').replace(/\/$/, '');

export async function apiRequest(path, { authenticated = false, ...options } = {}) {
  const headers = { ...options.headers };
  if (options.body) headers['Content-Type'] = 'application/json';
  if (authenticated) {
    const { data, error } = await supabase.auth.getSession();
    checkError(error);
    if (!data.session?.access_token) throw sessionExpired();
    headers.Authorization = `Bearer ${data.session.access_token}`;
  }
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error('Unable to reach the server. Check your connection and try again.');
  }
  if (authenticated && response.status === 401) throw Object.assign(sessionExpired(), { status: 401 });
  const result = await response.json().catch(() => null);
  if (!response.ok) throw Object.assign(new Error(result?.error || 'The request failed. Please try again.'), { status: response.status });
  if (result === null) throw new Error('The server returned an invalid response.');
  return result;
}
