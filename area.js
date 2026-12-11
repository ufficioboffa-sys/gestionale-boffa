// Boffa Gestionale · area riservata di una struttura, con la sua email e password
import { accesso, esci, token, REST_ORDINI } from '/accesso.js?v=e93631200b';

const CK = 'gx-cache-config';
const DEF = { eventi: [], ruoli: [], maxTurni: 12, oggi: '', vapid: '' };
const fresca = fetch(REST_ORDINI + '/config', { cache: 'no-store' }).then(r => r.json()).then(c => { try { localStorage.setItem(CK, JSON.stringify(c)); } catch {} return c; });
let salvata = null; try { salvata = JSON.parse(localStorage.getItem(CK) || 'null'); } catch {}

accesso({ ruoli: ['struttura'], vai: { amministratore: '/', ordini: '/', magazzino: '/magazzino/' }, pronto: async ({ profilo }) => {
  let cfg = salvata;
  if (!cfg) cfg = await fresca.catch(() => DEF); else fresca.catch(() => {});
  window.BOP = { mode: 'dir', k: '', rest: REST_ORDINI, eventi: cfg.eventi, ruoli: cfg.ruoli, maxTurni: cfg.maxTurni, oggi: '',
    logo: '/assets/logo-riga-bianco.svg', vapid: cfg.vapid, sw: '/sw.js', struttura: { nome: profilo.nome || '' }, token, esci };
  const s = document.createElement('script'); s.src = '/ordini/app.min.js?v=8cd8069f50'; document.body.appendChild(s);
} });
