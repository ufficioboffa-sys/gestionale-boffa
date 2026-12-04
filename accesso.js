// Boffa Gestionale · accesso comune a tutti i moduli: email e password, poi controllo del ruolo (tabella profili)
import { createClient } from '/vendor/supabase.js?v=666ebc7df7';
import { SUPABASE_URL, SUPABASE_KEY } from '/config.js?v=3ded41cb62';

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY);
export const REST_ORDINI = SUPABASE_URL + '/functions/v1/ordini';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PK = 'gx-profilo';

function login(gx, msg = '') {
  document.documentElement.classList.add('gx-out');
  gx.innerHTML = `<div class="gx-login"><form class="gx-in" id="lf" autocomplete="on">
    <img class="sym" src="/assets/icon-192.png" alt="Boffa Eventi" width="96" height="96">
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
   ruoli: chi può entrare in questa pagina; vai: dove mandare gli altri ruoli.
   Per aprire subito, il profilo già controllato in questa sessione si riusa e si ricontrolla dietro le quinte
   (i dati restano comunque protetti dal database: senza il ruolo giusto non arriva nulla). */
export function accesso({ ruoli, vai = {}, pronto }) {
  const gx = document.getElementById('gx');
  let avviato = false, inCorso = false;
  const salta = (p) => { if (vai[p.ruolo]) { location.replace(vai[p.ruolo]); return true; } return false; };
  async function profilo(session) {
    const { data: p } = await sb.from('profili').select('ruolo,attivo,nome').eq('user_id', session.user.id).maybeSingle();
    if (p) try { sessionStorage.setItem(PK, JSON.stringify({ id: session.user.id, ...p })); } catch {}
    return p;
  }
  function parti(session, p) {
    avviato = true; gx.innerHTML = ''; document.documentElement.classList.remove('gx-out');
    // la B di apertura solo al primo ingresso: passando da una sezione all'altra non si ripete
    const t = document.getElementById('splash');
    if (t && !sessionStorage.getItem('gx-dentro')) { document.body.insertAdjacentHTML('afterbegin', t.innerHTML); document.getElementById('bop-splash').dataset.t0 = performance.now(); }
    try { sessionStorage.setItem('gx-dentro', '1'); } catch {}
    pronto({ session, profilo: p });
  }
  async function entra(session) {
    if (!session) { if (avviato) return location.reload(); return login(gx); }
    if (avviato || inCorso) return; // all'apertura arrivano due avvisi uguali: si parte una volta sola
    let c = null; try { c = JSON.parse(sessionStorage.getItem(PK) || 'null'); } catch {}
    if (c && c.id === session.user.id && c.attivo && ruoli.includes(c.ruolo)) {
      parti(session, c);
      profilo(session).then(p => { if (!p || !p.attivo || !ruoli.includes(p.ruolo)) { sessionStorage.removeItem(PK); location.reload(); } }).catch(() => {});
      return;
    }
    inCorso = true;
    const p = await profilo(session).finally(() => { inCorso = false; });
    if (avviato) return;
    if (!p || !p.attivo) { await sb.auth.signOut(); return login(gx, 'Questo accesso non è abilitato.'); }
    if (!ruoli.includes(p.ruolo)) { if (salta(p)) return; await sb.auth.signOut(); return login(gx, 'Questo accesso non è abilitato.'); }
    parti(session, p);
  }
  sb.auth.onAuthStateChange((ev, session) => { if (ev === 'TOKEN_REFRESHED' || ev === 'USER_UPDATED') return; setTimeout(() => entra(session), 0); });
}

/* Quando la pagina è pronta, scarica in anticipo l'altra sezione: il passaggio è immediato */
export function prepara(urls) {
  const go = () => urls.forEach(u => { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = u; document.head.appendChild(l); });
  ('requestIdleCallback' in window) ? requestIdleCallback(go, { timeout: 4000 }) : setTimeout(go, 2500);
}

export async function esci() {
  try {
    sessionStorage.removeItem('gx-dentro'); sessionStorage.removeItem(PK);
    Object.keys(localStorage).filter(k => /^(bop-c-regia|gx-cache)/.test(k)).forEach(k => localStorage.removeItem(k));
  } catch {}
  await sb.auth.signOut(); location.href = '/';
}
export const token = async () => (await sb.auth.getSession()).data.session?.access_token || '';
