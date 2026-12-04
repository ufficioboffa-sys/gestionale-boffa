// Boffa Gestionale · ingresso e area Staffing del titolare
import { accesso, esci, token, REST_ORDINI } from '/accesso.js';

accesso({ ruoli: ['amministratore'], vai: { magazzino: '/magazzino/' }, pronto: async () => {
  let cfg = { eventi: [], ruoli: [], maxTurni: 12, oggi: '', vapid: '' };
  try { cfg = await (await fetch(REST_ORDINI + '/config', { cache: 'no-store' })).json(); } catch { /* resta il predefinito */ }
  window.BOP = { mode: 'owner', rest: REST_ORDINI, eventi: cfg.eventi, ruoli: cfg.ruoli, maxTurni: cfg.maxTurni, oggi: cfg.oggi,
    logo: '/assets/logo-riga-bianco.svg', vapid: cfg.vapid, sw: '/sw.js', token, esci };
  const s = document.createElement('script'); s.src = '/ordini/app.js'; document.body.appendChild(s);
} });
