// Client Supabase ridotto per il gestionale: solo accesso (auth) e tabelle (PostgREST).
import { AuthClient } from '@supabase/auth-js';
import { PostgrestClient } from '@supabase/postgrest-js';
export function createClient(url, key) {
  const storageKey = 'sb-' + new URL(url).hostname.split('.')[0] + '-auth-token';
  const auth = new AuthClient({ url: url + '/auth/v1', headers: { apikey: key, Authorization: 'Bearer ' + key }, storageKey, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false });
  const authFetch = async (input, init = {}) => {
    const { data } = await auth.getSession();
    const h = new Headers(init.headers);
    h.set('apikey', key); h.set('Authorization', 'Bearer ' + (data.session ? data.session.access_token : key));
    return fetch(input, { ...init, headers: h });
  };
  const rest = new PostgrestClient(url + '/rest/v1', { headers: { apikey: key }, fetch: authFetch });
  return { auth, from: t => rest.from(t), rpc: (f, a) => rest.rpc(f, a) };
}
