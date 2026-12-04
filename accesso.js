// Boffa Gestionale · accesso comune a tutti i moduli: email e password, poi controllo del ruolo (tabella profili)
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from '/config.js';

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY);
export const REST_ORDINI = SUPABASE_URL + '/functions/v1/ordini';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function login(gx, msg = '') {
  document.documentElement.classList.add('gx-out');
  gx.innerHTML = `<div class="gx-login"><form class="gx-in" id="lf" autocomplete="on">
    <img class="sym" src="/assets/icon-512.png" alt="Boffa Eventi">
    <span class="lab">Area riservata</span><h1>Gestionale</h1>
    <label><span class="lab" style="text-align:left">Email</span><input type="email" id="le" autocomplete="username" required></label>
    <label><span class="lab" style="text-align:left">Password</span><input type="password" id="lp" autocomplete="current-password" required></label>
    <button type="submit" id="lb">Entra</button><p class="gx-err" id="lerr">${esc(msg)}</p></form></div>`;
  gx.querySelector('#lf').addEventListener('submit', async e => {
    e.preventDefault(); const b = gx.querySelector('#lb'); b.disabled = true;
    const { error } = await sb.auth.signInWithPassword({ email: gx.querySelector('#le').value.trim(), password: gx.querySelector('#lp').value });
    if (error) { b.disabled = false; gx.querySelector('#lerr').textContent = /Invalid/i.test(error.message) ? 'Email o password non corrette.' : 'Accesso non riuscito: ' + error.message; }
  });
}

/* Mostra l'accesso finché serve, poi chiama pronto({ session, profilo }) una sola volta.
   ruoli: chi può entrare in questa pagina; vai: dove mandare gli altri ruoli. */
export function accesso({ ruoli, vai = {}, pronto }) {
  const gx = document.getElementById('gx');
  let avviato = false;
  async function entra(session) {
    if (!session) { if (avviato) return location.reload(); return login(gx); }
    if (avviato) return;
    const { data: p } = await sb.from('profili').select('ruolo,attivo,nome').eq('user_id', session.user.id).maybeSingle();
    if (!p || !p.attivo) { await sb.auth.signOut(); return login(gx, 'Questo accesso non è abilitato.'); }
    if (!ruoli.includes(p.ruolo)) { if (vai[p.ruolo]) return location.replace(vai[p.ruolo]); await sb.auth.signOut(); return login(gx, 'Questo accesso non è abilitato.'); }
    avviato = true; gx.innerHTML = ''; document.documentElement.classList.remove('gx-out');
    // la B di apertura solo al primo ingresso: passando da una sezione all'altra non si ripete
    const t = document.getElementById('splash');
    if (t && !sessionStorage.getItem('gx-dentro')) document.body.insertAdjacentHTML('afterbegin', t.innerHTML);
    try { sessionStorage.setItem('gx-dentro', '1'); } catch {}
    pronto({ session, profilo: p });
  }
  sb.auth.onAuthStateChange((ev, session) => { if (ev === 'TOKEN_REFRESHED' || ev === 'USER_UPDATED') return; setTimeout(() => entra(session), 0); });
}
export async function esci() { try { sessionStorage.removeItem('gx-dentro'); } catch {} await sb.auth.signOut(); location.href = '/'; }
export const token = async () => (await sb.auth.getSession()).data.session?.access_token || '';
