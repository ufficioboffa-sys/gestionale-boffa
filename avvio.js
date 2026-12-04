// Boffa Gestionale · ingresso e area Staffing del titolare
import { accesso, esci, token, prepara, REST_ORDINI } from '/accesso.js?v=02a9bff1b6';

// impostazioni (eventi, ruoli, chiave notifiche): si chiedono subito, mentre si controlla l'accesso,
// e l'ultima copia permette di aprire senza aspettarle
const CK = 'gx-cache-config';
const DEF = { eventi: [], ruoli: [], maxTurni: 12, oggi: '', vapid: '' };
const fresca = fetch(REST_ORDINI + '/config', { cache: 'no-store' }).then(r => r.json()).then(c => { try { localStorage.setItem(CK, JSON.stringify(c)); } catch {} return c; });
let salvata = null; try { salvata = JSON.parse(localStorage.getItem(CK) || 'null'); } catch {}

accesso({ ruoli: ['amministratore'], vai: { magazzino: '/magazzino/' }, pronto: async () => {
  let cfg = salvata;
  if (!cfg) cfg = await fresca.catch(() => DEF);
  else fresca.catch(() => {});
  cfg.oggi = ''; // la data di oggi la calcola il telefono
  window.BOP = { mode: 'owner', rest: REST_ORDINI, eventi: cfg.eventi, ruoli: cfg.ruoli, maxTurni: cfg.maxTurni, oggi: cfg.oggi,
    logo: '/assets/logo-riga-bianco.svg', vapid: cfg.vapid, sw: '/sw.js', token, esci };
  const s = document.createElement('script'); s.src = '/ordini/app.min.js?v=53f1b7d17a'; document.body.appendChild(s);
  prepara(['/magazzino/', '/magazzino/app.min.js?v=8174bdc3a3']);
} });
