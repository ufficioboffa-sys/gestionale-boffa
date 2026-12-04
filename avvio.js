// Boffa Gestionale · ingresso: accesso con email e password, poi l'area Staffing (o il Magazzino per chi ha solo quel ruolo)
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from '/config.js';

const sb = createClient(SUPABASE_URL, SUPABASE_KEY);
const REST = SUPABASE_URL + '/functions/v1/ordini';
const gx = document.getElementById('gx');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function login(msg = '') {
  gx.innerHTML = `<div class="gx-login"><form class="gx-in" id="lf" autocomplete="on">
    <img class="sym" src="/assets/icon-512.png" alt=""><img class="riga" src="/assets/logo-riga-bianco.svg" alt="Boffa Eventi">
    <span class="lab">Area riservata</span><h1>Gestionale</h1>
    <label><span class="lab" style="text-align:left">Email</span><input type="email" id="le" autocomplete="username" required></label>
    <label><span class="lab" style="text-align:left">Password</span><input type="password" id="lp" autocomplete="current-password" required></label>
    <button type="submit" id="lb">Entra</button><p class="gx-err" id="lerr">${esc(msg)}</p></form></div>`;
  document.getElementById('lf').addEventListener('submit', async e => {
    e.preventDefault(); const b = document.getElementById('lb'); b.disabled = true;
    const { error } = await sb.auth.signInWithPassword({ email: document.getElementById('le').value.trim(), password: document.getElementById('lp').value });
    if (error) { b.disabled = false; document.getElementById('lerr').textContent = /Invalid/i.test(error.message) ? 'Email o password non corrette.' : 'Accesso non riuscito: ' + error.message; }
  });
}

let avviato = false;
async function entra(session) {
  if (!session) { if (avviato) return location.reload(); return login(); }
  if (avviato) return;
  const { data: p } = await sb.from('profili').select('ruolo,attivo,nome').eq('user_id', session.user.id).maybeSingle();
  if (!p || !p.attivo) { await sb.auth.signOut(); return login('Questo accesso non è abilitato.'); }
  if (p.ruolo === 'magazzino') return location.replace('/magazzino/');
  if (p.ruolo !== 'amministratore') { await sb.auth.signOut(); return login('Questo accesso non è abilitato.'); }
  avviato = true; gx.innerHTML = '';
  document.body.insertAdjacentHTML('afterbegin', document.getElementById('splash').innerHTML);
  let cfg = { eventi: [], ruoli: [], maxTurni: 12, oggi: '', vapid: '' };
  try { cfg = await (await fetch(REST + '/config', { cache: 'no-store' })).json(); } catch { /* resta il predefinito */ }
  window.BOP = { mode: 'owner', rest: REST, eventi: cfg.eventi, ruoli: cfg.ruoli, maxTurni: cfg.maxTurni, oggi: cfg.oggi,
    logo: '/assets/logo-riga-bianco.svg', vapid: cfg.vapid, sw: '/sw.js',
    token: async () => (await sb.auth.getSession()).data.session?.access_token || '',
    esci: async () => { await sb.auth.signOut(); location.reload(); } };
  const s = document.createElement('script'); s.src = '/ordini/app.js'; document.body.appendChild(s);
}
sb.auth.onAuthStateChange((ev, session) => { if (ev === 'TOKEN_REFRESHED' || ev === 'USER_UPDATED') return; setTimeout(() => entra(session), 0); });
