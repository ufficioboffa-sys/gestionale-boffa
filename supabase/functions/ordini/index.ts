// Boffa Gestionale · motore del modulo Staffing (ordini delle strutture)
// Stesse regole e stessi indirizzi del plugin WordPress "Boffa Ordini" v2.8, così l'interfaccia resta identica.
//  /dir/...    aree riservate delle strutture (email e password con ruolo struttura, oppure link segreto k finché i link sono attivi)
//  /admin/...  area del titolare (accesso con email e password del gestionale, ruolo amministratore)
import { createClient } from 'npm:@supabase/supabase-js@2';
import { nuoveChiavi, invia, type Vapid } from './push.ts';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

const EVENTI = ['Matrimonio', 'Battesimo', 'Comunione', 'Cresima', 'Compleanno', 'Laurea', 'Evento aziendale', 'Altro'];
const RUOLI = ['Pass Cucina', 'Bar', 'Pasticceria', 'Pass Bar/Pasticceria', 'Commis', 'Palmarista', 'Accoglienza'];
const STATI = ['inviato', 'confermato', 'pronto', 'nondisp', 'annullato'];
const MAX_TURNI = 12;
const APP_DEFAULT = 'https://gestionale.boffaeventi.it';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info, x-app-origin',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};
class Err extends Error { constructor(msg: string, public code = 400) { super(msg); } }
const json = (b: unknown, code = 200) => new Response(JSON.stringify(b), { status: code, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store, private, max-age=0', 'X-Robots-Tag': 'noindex, nofollow' } });
const must = <T>(r: { data: T; error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); return r.data; };

// ---------- utilità ----------
type D = Record<string, any>;
const now = () => Date.now();
const oggi = (t = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(t);
const piuGiorni = (s: string, n: number) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const strip = (s: unknown, max: number) => String(s ?? '').slice(0, max).replace(/<[^>]*>/g, '');
const txt = (s: unknown, max: number) => strip(s, max).replace(/[\r\n\t ]+/g, ' ').trim();
const area = (s: unknown, max: number) => strip(s, max).split('\n').map(l => l.replace(/[\t ]+/g, ' ').trim()).join('\n').trim();
const casuale = (n: number, chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') => { const b = crypto.getRandomValues(new Uint8Array(n)); return Array.from(b, x => chars[x % chars.length]).join(''); };
const nuovoToken = () => casuale(32);
const nuovoIdStruttura = () => 's' + casuale(10, 'abcdefghijklmnopqrstuvwxyz0123456789');
const reT = /^\d{2}:\d{2}$/;
const jn = (s: string) => { const d = new Date(s + 'T12:00:00Z'); return `${d.getUTCDate()}/${d.getUTCMonth() + 1}`; };
const giornoBreve = (s: string) => new Intl.DateTimeFormat('it-IT', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(s + 'T12:00:00Z')).replace(/\./g, '');

// ---------- impostazioni ----------
async function imp(k: string) { const r = must(await sb.from('ord_impostazioni').select('v').eq('k', k).maybeSingle()); return r ? (r as D).v : null; }
async function setImp(k: string, v: unknown) { must(await sb.from('ord_impostazioni').upsert({ k, v })); }
let vapidCache: Vapid | null = null;
async function vapid(): Promise<Vapid> {
  if (vapidCache) return vapidCache;
  let v = await imp('vapid') as Vapid | null;
  if (!v || !v.pub || !v.jwk) { v = await nuoveChiavi(); await setImp('vapid', v); }
  return vapidCache = v;
}

// ---------- strutture ----------
type S = { id: string; nome: string; tipo: string; modulo: string; token: string; sospesa: boolean; visto: number; luogo?: string };
async function strutture(): Promise<Record<string, S>> {
  const rows = must(await sb.from('ord_strutture').select('*').order('ordine').order('creata_il')) as S[];
  const o: Record<string, S> = {}; rows.forEach(s => o[s.id] = { ...s, visto: Number(s.visto) || 0 }); return o;
}
async function linkAttivi() { return (await imp('link_attivi')) === true; } // spenti finché il titolare non li riaccende
async function byToken(k: string): Promise<S | null> {
  if (typeof k !== 'string' || k.length < 20 || k.length > 64) return null;
  if (!(await linkAttivi())) return null;
  const s = must(await sb.from('ord_strutture').select('*').eq('token', k).eq('sospesa', false).maybeSingle()) as S | null;
  return s ? { ...s, visto: Number(s.visto) || 0 } : null;
}
const publicStruttura = (s: S) => ({ id: s.id, nome: s.nome, tipo: s.tipo, modulo: s.modulo });

// ---------- ordini ----------
function toArray(row: D, owner: boolean) {
  const d: D = { ...(row.d || {}) };
  d.id = Number(row.id); d.numero = String(row.id).padStart(4, '0');
  if (owner) { d.interna = row.interna || ''; d.nominativi = Array.isArray(row.nominativi) ? row.nominativi : []; d.ruoliRighe = Array.isArray(row.ruoli_righe) ? row.ruoli_righe : null; }
  return d;
}
function pulito(d: D) { const x = { ...d }; for (const k of ['id', 'numero', 'interna', 'nominativi', 'ruoliRighe']) delete x[k]; return x; }
async function salva(id: number, d: D, extra: D = {}) {
  const x = pulito(d);
  must(await sb.from('ord_ordini').update({ d: x, struttura_id: x.strutturaId, data: x.data, ...extra }).eq('id', id));
}
// due persone sullo stesso ordine: se è cambiato dopo che l'hai aperto, non si sovrascrive il lavoro dell'altro
function nonCambiato(d: D, inp: D, tu: boolean) {
  const base = Number(inp.base) || 0;
  if (!base || !d.aggiornato || Number(d.aggiornato) === base) return;
  const chi = d.ultimoDa ? String(d.ultimoDa) : '';
  throw new Err(tu ? `Questo ordine è appena stato cambiato${chi ? ' da ' + chi : ''}. Ho ricaricato i dati: controlla e rifai la modifica.`
    : `Questo ordine è appena stato cambiato${chi ? ' da ' + chi : ''}. Abbiamo ricaricato i dati: controllate e rifate la modifica.`, 409);
}
async function riga(id: number) { return must(await sb.from('ord_ordini').select('*').eq('id', id).maybeSingle()) as D | null; }
async function query(sid: string | null, giorni = 400) {
  let q = sb.from('ord_ordini').select('*').gte('data', piuGiorni(oggi(), -giorni)).order('data').order('id').limit(800);
  if (sid) q = q.eq('struttura_id', sid);
  return must(await q) as D[];
}

function cleanTurno(t: D, s: S): [D, string[]] {
  const out: D = { inizio: reT.test(t.inizio ?? '') ? t.inizio : '', fine: reT.test(t.fine ?? '') ? t.fine : '', ruoli: {}, unita: 0 };
  if (s.tipo === 'banqueting') { out.pasto = ['Pranzo', 'Cena'].includes(t.pasto) ? t.pasto : ''; out.fine = ''; }
  const errs: string[] = [];
  if (s.modulo === 'ruoli') {
    for (const r of RUOLI) { const q = t.ruoli && t.ruoli[r] != null ? Math.max(0, Math.min(50, parseInt(t.ruoli[r]) || 0)) : 0; if (q > 0) { out.ruoli[r] = q; out.unita += q; } }
  } else out.unita = Math.max(0, Math.min(99, parseInt(t.unita) || 0));
  const lab = out.inizio ? 'turno delle ' + out.inizio : 'un turno';
  if (s.tipo === 'banqueting' && !out.pasto) errs.push(`pranzo o cena del ${lab}`);
  if (!out.inizio) errs.push((s.tipo === 'banqueting' ? 'orario di arrivo del ' : 'inizio del ') + lab);
  if (s.tipo === 'ristorante' && !out.fine) errs.push(`fine del ${lab}`);
  if (out.fine && out.fine === out.inizio) errs.push(`orari del ${lab}`);
  if (out.unita < 1) errs.push((s.modulo === 'ruoli' ? 'almeno un ruolo nel ' : 'persone nel ') + lab);
  return [out, errs];
}
function cleanFields(inp: D, s: S): [D, string[]] {
  const out: D = { data: /^\d{4}-\d{2}-\d{2}$/.test(inp.data ?? '') ? inp.data : '', evento: '', note: area(inp.note, 1500), turni: [], unita: 0,
    struttura: s.nome, strutturaId: s.id, tipo: s.tipo, modulo: s.modulo };
  let errs: string[] = [];
  if (!out.data) errs.push('data');
  if (s.tipo === 'banqueting') {
    const ev = txt(inp.evento, 80); const base = ev.startsWith('Altro') ? 'Altro' : ev;
    if (EVENTI.includes(base)) out.evento = ev; else errs.push('tipo di evento');
  }
  let turni = Array.isArray(inp.turni) ? inp.turni : (inp.turni && typeof inp.turni === 'object' ? Object.values(inp.turni) : []);
  turni = turni.slice(0, s.tipo === 'banqueting' ? 1 : MAX_TURNI);
  if (!turni.length) errs.push('almeno un turno');
  for (const t of turni) { const [ct, e] = cleanTurno((t || {}) as D, s); out.turni.push(ct); out.unita += ct.unita; errs = errs.concat(e); }
  out.turni.sort((a: D, b: D) => a.inizio < b.inizio ? -1 : a.inizio > b.inizio ? 1 : 0);
  return [out, errs];
}
function diff(o: D, n: D) {
  const c: string[] = [];
  if ((o.data ?? '') !== (n.data ?? '')) c.push(`data ${jn(o.data)} → ${jn(n.data)}`);
  const ot = (o.turni ?? []).length, nt = (n.turni ?? []).length; if (ot !== nt) c.push(`${ot} → ${nt} turni`);
  const ou = +(o.unita ?? 0), nu = +(n.unita ?? 0); if (ou !== nu) c.push(`${ou} → ${nu} unità`);
  if (!c.length) {
    const f = (l: D[]) => JSON.stringify((l ?? []).map(t => t.inizio + '-' + t.fine));
    if (f(o.turni) !== f(n.turni)) c.push('orari');
    else if (JSON.stringify(o.turni ?? []) !== JSON.stringify(n.turni ?? [])) c.push('ruoli');
    else if ((o.note ?? '') !== (n.note ?? '')) c.push('note');
  }
  return c.join(', ');
}

// ---------- avvisi e notifiche ----------
type Avviso = { per: string; sid: string; nome: string; testo: string; data: string };
function evento(d: D, per: string, tipo: string, testo: string, coda: Avviso[]) {
  const e = Array.isArray(d.eventi) ? d.eventi : [];
  e.push({ ts: now(), per, tipo, testo });
  d.eventi = e.slice(-30);
  if (per === 'dir' || per === 'adm') coda.push({ per, sid: d.strutturaId ?? '', nome: d.struttura ?? '', testo, data: d.data ?? '' });
}
// dove porta una notifica: l'area della struttura (con email e password), o il suo link se i link sono accesi
async function areaUrl(app: string, s: S) { return (await linkAttivi()) && s.token ? app + '/s/' + s.token : app + '/area/'; }
async function appUrl() { return (await imp('app_url') as string) || APP_DEFAULT; }
async function inviaPush(coda: Avviso[]) {
  if (!coda.length) return;
  try {
    const v = await vapid(), app = await appUrl(), strs = await strutture();
    const subs = must(await sb.from('ord_push').select('*')) as D[];
    const morti: string[] = [];
    for (const n of coda) {
      const g = n.per === 'adm' ? 'adm' : n.sid;
      const lista = subs.filter(x => x.gruppo === g); if (!lista.length) continue;
      const giorno = n.data ? giornoBreve(n.data) : '';
      let msg: D;
      if (n.per === 'adm') msg = { title: n.nome, body: n.testo + (giorno ? ' · ' + giorno : ''), url: app + '/' };
      else { if (!strs[n.sid]) continue; msg = { title: 'Boffa Eventi', body: n.testo + (giorno ? ' · ' + giorno : ''), url: await areaUrl(app, strs[n.sid]) }; }
      for (const sub of lista) {
        try { const r = await invia(sub as any, msg, v, app); if (r.code === 404 || r.code === 410) morti.push(sub.endpoint); else if (r.code < 200 || r.code >= 300) console.error('push HTTP', r.code, r.testo); }
        catch (e) { console.error('push', e); }
      }
    }
    if (morti.length) must(await sb.from('ord_push').delete().in('endpoint', morti));
  } catch (e) { console.error('push', e); }
}
async function salvaAbbonamento(gruppo: string, inp: D, app: string) {
  const sub = inp.sub || {}; const ep = String(sub.endpoint || ''); const keys = sub.keys || {};
  if (ep) must(await sb.from('ord_push').delete().eq('endpoint', ep));
  if (!inp.off) {
    let ok = false; try { ok = new URL(ep).protocol === 'https:'; } catch { /* */ }
    const p = String(keys.p256dh || '').replace(/[^A-Za-z0-9_\-]/g, ''), a = String(keys.auth || '').replace(/[^A-Za-z0-9_\-]/g, '');
    if (!ok || ep.length > 1000 || p.length < 80 || a.length < 16) throw new Err('Abbonamento non valido.');
    must(await sb.from('ord_push').insert({ gruppo, endpoint: ep, p256dh: p, auth: a }));
    const tutti = must(await sb.from('ord_push').select('id').eq('gruppo', gruppo).order('id', { ascending: false })) as D[];
    if (tutti.length > 30) must(await sb.from('ord_push').delete().in('id', tutti.slice(30).map(x => x.id)));
  }
  const attive = (must(await sb.from('ord_push').select('id').eq('gruppo', gruppo)) as D[]).length;
  const out: D = { ok: true, attive };
  if (!inp.off && inp.prova) {
    try {
      const strs = await strutture();
      const url = gruppo === 'adm' ? app + '/' : strs[gruppo] ? await areaUrl(app, strs[gruppo]) : app + '/area/';
      const r = await invia({ endpoint: ep, p256dh: String(keys.p256dh), auth: String(keys.auth) }, { title: 'Boffa Eventi', body: 'Notifiche attive su questo telefono.', url }, await vapid(), app);
      out.prova = r.code >= 200 && r.code < 300 ? 'ok' : String(r.code);
      if (out.prova !== 'ok') console.error('push prova', r.code, r.testo);
    } catch (e) { console.error('push prova', e); out.prova = 'rete'; }
  }
  return out;
}

// ---------- operazioni ----------
async function nuovo(f: D, daAgenzia: boolean, coda: Avviso[]) {
  const t = now();
  const d: D = { ...f, stato: 'inviato', creato: t, aggiornato: t, modificato: false, daAgenzia, messaggio: '', chiusura: null };
  if (daAgenzia) evento(d, 'dir', 'nuovo', 'Nuovo ordine inserito da Boffa Eventi', coda); else evento(d, 'adm', 'nuovo', 'Nuovo ordine', coda);
  const r = must(await sb.from('ord_ordini').insert({ d: pulito(d), struttura_id: d.strutturaId, data: d.data }).select('*').single()) as D;
  return r;
}

async function dirGet(s: S) {
  const list = (await query(s.id, 400)).map(r => toArray(r, false));
  return { struttura: publicStruttura(s), ordini: list, oggi: oggi(), visto: s.visto || 0 };
}
async function dirVisto(s: S) { const v = now(); must(await sb.from('ord_strutture').update({ visto: v }).eq('id', s.id)); return { visto: v }; }
async function dirCreate(s: S, inp: D, coda: Avviso[]) {
  const [f, errs] = cleanFields(inp, s);
  if (errs.length) throw new Err('Mancano: ' + errs.join(', ') + '.');
  if (f.data < oggi()) throw new Err('La data è già passata.');
  return toArray(await nuovo(f, false, coda), false);
}
async function dirUpdate(s: S, id: number, inp: D, coda: Avviso[]) {
  const r = await riga(id); if (!r || r.struttura_id !== s.id) throw new Err('Ordine non trovato', 404);
  let d = toArray(r, false); const az = inp.azione ?? 'modifica'; const today = oggi();
  if (az !== 'vista') nonCambiato(d, inp, false);
  if (az === 'annulla') {
    if (d.data < today || d.stato === 'annullato') throw new Err('Questo ordine non si può più annullare.');
    d.stato = 'annullato'; evento(d, 'adm', 'annullato', 'Ordine annullato dal direttore', coda);
  } else if (az === 'vista') {
    const inv = +(d.squadraInviata ?? 0);
    if (!inv || +(d.squadraVista ?? 0) >= inv) return d;
    d.squadraVista = now(); evento(d, 'log', 'vista', 'Lista vista da ' + s.nome, coda);
    await salva(id, d); return toArray((await riga(id))!, false);
  } else if (az === 'chiudi') {
    if (!['confermato', 'pronto'].includes(d.stato) || d.data > today || d.chiusura) throw new Err('Questo servizio non si può chiudere.');
    const c = inp.chiusura || {}; const turni: D[] = [];
    (d.turni || []).forEach((_t: D, i: number) => {
      const ct = (c.turni || [])[i] || {};
      const x = { presenti: Math.max(0, Math.min(99, parseInt(ct.presenti) || 0)), inizio: reT.test(ct.inizio ?? '') ? ct.inizio : '', fine: reT.test(ct.fine ?? '') ? ct.fine : '' };
      if (!x.inizio || !x.fine) throw new Err('Indicate gli orari reali del turno ' + (i + 1) + '.');
      turni.push(x);
    });
    d.chiusura = { turni, esito: ['In ordine', 'Da rivedere'].includes(c.esito) ? c.esito : 'In ordine', note: area(c.note, 1500), firma: txt(c.firma, 80), ts: now() };
  } else {
    if (d.data < today || d.stato === 'annullato') throw new Err('Questo ordine non si può più modificare.');
    const [f, errs] = cleanFields(inp, s);
    if (errs.length) throw new Err('Mancano: ' + errs.join(', ') + '.');
    if (f.data < today) throw new Err('La data è già passata.');
    const dopo = d.stato !== 'inviato'; if (dopo) d.modificato = true;
    const cosa = diff(d, f); d = { ...d, ...f };
    evento(d, 'adm', 'modificato', (dopo ? 'Modificato dopo la conferma' : 'Ordine modificato dal direttore') + (cosa ? ' · ' + cosa : ''), coda);
  }
  d.aggiornato = now(); d.ultimoDa = s.nome; await salva(id, d);
  return toArray((await riga(id))!, false);
}

const linkOf = (s: S, app: string) => app + '/s/' + s.token;
async function admGet(uid: string, app: string, ruolo = 'amministratore') {
  const list = (await query(null, 400)).map(r => toArray(r, true));
  const io = must(await sb.from('profili').select('nome').eq('user_id', uid).maybeSingle()) as D | null;
  const base = { ruolo, utente: io?.nome || '', titolare: uid === await titolare(), ordini: list, oggi: oggi(), visto: +((await imp('visto:' + uid)) ?? 0), persone: await rubrica(), giornate: await giornate() };
  if (ruolo !== 'amministratore') return { ...base, strutture: Object.values(await strutture()).map(s => ({ ...publicStruttura(s), sospesa: s.sospesa })) };
  const strs = Object.values(await strutture()).map(s => ({ id: s.id, nome: s.nome, tipo: s.tipo, modulo: s.modulo, token: s.token, sospesa: s.sospesa, visto: s.visto, link: linkOf(s, app) }));
  const tutti = await accessi(['struttura', 'amministratore', 'ordini']);
  const inv = await invitiAperti();
  strs.forEach((s: D) => {
    s.accessi = tutti.filter(a => a.ruolo === 'struttura' && a.struttura_id === s.id).map(({ struttura_id: _x, ...a }) => a);
    s.inviti = inv.filter(i => i.struttura_id === s.id).map(i => ({ id: i.id, scade: i.scade_il }));
  });
  const tit = await titolare();
  const team = tutti.filter(a => a.ruolo !== 'struttura').map(({ struttura_id: _x, ...a }) => ({ ...a, tu: a.user_id === uid, titolare: a.user_id === tit }));
  const teamInviti = inv.filter(i => i.ruolo !== 'struttura').map(i => ({ id: i.id, nome: i.nome, ruolo: i.ruolo, scade: i.scade_il }));
  return { ...base, strutture: strs, email: '', linkAttivi: await linkAttivi(), team, teamInviti, noleggio: await noleggioOggi() };
}
// per la schermata "Oggi": eventi del noleggio da consegnare o ritirare oggi e domani, e quelli rimasti indietro
async function noleggioOggi() {
  try {
    const t = oggi();
    return must(await sb.from('mz_eventi').select('id,nome,luogo,dal,al,stato').in('stato', ['prenotato', 'uscito'])
      .lte('dal', piuGiorni(t, 1)).gte('al', piuGiorni(t, -60)).order('dal').limit(60)) as D[];
  } catch (_e) { return []; } // il magazzino non deve mai bloccare lo Staffing
}
const occ = (inp: D): S => ({ id: 'occ', nome: txt(inp.nomeEvento, 80), luogo: txt(inp.luogo, 120), tipo: 'ristorante', modulo: 'unita', token: '', sospesa: false, visto: 0 });
async function admCreate(inp: D, coda: Avviso[]) {
  const all = await strutture();
  let s: S | null = all[inp.strutturaId ?? ''] ?? null;
  if (inp.strutturaId === 'occ') s = occ(inp);
  if (!s) throw new Err('Scegli la struttura.');
  if (s.id === 'occ' && !s.nome) throw new Err('Scrivi il nome.');
  const [f, errs] = cleanFields(inp, s);
  if (s.id === 'occ') { f.evento = s.luogo; f.occasionale = true; }
  if (errs.length) throw new Err('Mancano: ' + errs.join(', ') + '.');
  return toArray(await nuovo(f, true, coda), true);
}
const TXT_STATO: D = { confermato: 'Ordine confermato', pronto: 'Ordine confermato', nondisp: 'Ordine negato', annullato: 'Ordine annullato da Boffa Eventi', inviato: 'Ordine riportato in attesa' };
async function admUpdate(id: number, inp: D, coda: Avviso[], chi = '') {
  const r = await riga(id); if (!r) throw new Err('Ordine non trovato', 404);
  let d = toArray(r, true); const extra: D = {};
  nonCambiato(d, inp, true);
  if (inp.stato != null && STATI.includes(inp.stato)) {
    if (inp.stato !== d.stato) evento(d, 'dir', inp.stato, TXT_STATO[inp.stato], coda);
    d.stato = inp.stato; d.modificato = false;
  }
  const msgPrima = String(d.messaggio ?? '');
  if (inp.messaggio != null) d.messaggio = area(inp.messaggio, 1500);
  delete d.responsabile; delete d.partenza;
  if (d.messaggio !== '' && d.messaggio !== msgPrima) evento(d, 'dir', 'messaggio', 'Nuovo messaggio da Boffa Eventi', coda);
  let nom: D[] = d.nominativi, rr: D[] | null = d.ruoliRighe;
  if (Array.isArray(inp.nominativi)) {
    nom = inp.nominativi.slice(0, MAX_TURNI).map((l: unknown) => { const righe = (Array.isArray(l) ? l : []).slice(0, 80).map((n: unknown) => txt(n, 80)); while (righe.length && righe[righe.length - 1] === '') righe.pop(); return righe; });
    extra.nominativi = nom;
    await registraNomi(nom);
  }
  if (Array.isArray(inp.ruoli_righe)) { rr = inp.ruoli_righe.slice(0, MAX_TURNI).map((l: unknown) => (Array.isArray(l) ? l : []).slice(0, 80).map((x: unknown) => txt(x, 40))); extra.ruoli_righe = rr; }
  if (inp.invia_squadra) {
    const n = Array.isArray(nom) ? nom : [];
    const tot = n.reduce((t: number, l: D) => t + (Array.isArray(l) ? l.filter((x: string) => String(x).length > 0).length : 0), 0);
    if (tot < 1) throw new Err('Inserisci almeno un nominativo prima di inviare la lista.');
    evento(d, 'dir', 'lista', d.squadraInviata ? 'Lista nominativi aggiornata' : 'Lista nominativi arrivata', coda);
    d.squadra = n; d.squadraRuoli = Array.isArray(rr) ? rr : null; d.squadraInviata = now();
    if (d.stato === 'inviato') d.stato = 'confermato';
  }
  if (inp.interna != null) extra.interna = area(inp.interna, 2000);
  if (inp.campi && typeof inp.campi === 'object' && Object.keys(inp.campi).length) {
    const all = await strutture();
    let s: S = all[d.strutturaId] ?? { id: d.strutturaId, nome: d.struttura, tipo: d.tipo ?? 'banqueting', modulo: d.modulo ?? 'unita', token: '', sospesa: false, visto: 0 };
    if (d.strutturaId === 'occ') { s = occ(inp.campi); if (!s.nome) s.nome = d.struttura; }
    const [f, errs] = cleanFields(inp.campi, s);
    if (errs.length) throw new Err('Mancano: ' + errs.join(', ') + '.');
    if (d.strutturaId === 'occ') { f.evento = s.luogo; f.occasionale = true; }
    d = { ...d, ...f };
    evento(d, 'dir', 'modificato', 'Turni modificati da Boffa Eventi', coda);
  }
  if (inp.riapri) d.chiusura = null;
  d.aggiornato = now(); if (chi) d.ultimoDa = chi; await salva(id, d, extra);
  return toArray((await riga(id))!, true);
}
// eliminare del tutto un ordine: solo il titolare. Se la struttura lo aspettava ancora, riceve l'avviso.
async function admElimina(id: number, uid: string, coda: Avviso[]) {
  if (uid !== await titolare()) throw new Err('Solo il titolare può eliminare un ordine.', 403);
  const r = await riga(id); if (!r) throw new Err('Ordine non trovato', 404);
  const d = toArray(r, true);
  must(await sb.from('ord_ordini').delete().eq('id', id));
  if (!['annullato', 'nondisp'].includes(d.stato) && d.data >= oggi() && d.strutturaId !== 'occ')
    coda.push({ per: 'dir', sid: d.strutturaId ?? '', nome: d.struttura ?? '', testo: 'Ordine eliminato da Boffa Eventi', data: d.data ?? '' });
  return { eliminato: id };
}
// ---------- accessi delle strutture (email e password) ----------
async function accessi(ruoli: string[] = ['struttura']) {
  const pr = must(await sb.from('profili').select('user_id,nome,ruolo,attivo,struttura_id,creato_il').in('ruolo', ruoli).order('creato_il')) as D[];
  if (!pr.length) return [];
  const mail: Record<string, D> = {};
  for (let page = 1; page < 20; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(error.message);
    data.users.forEach(u => mail[u.id] = u);
    if (data.users.length < 200) break;
  }
  return pr.filter(p => mail[p.user_id]).map(p => ({ user_id: p.user_id, nome: p.nome || '', ruolo: p.ruolo, attivo: !!p.attivo, struttura_id: p.struttura_id,
    email: mail[p.user_id].email || '', ultimo: mail[p.user_id].last_sign_in_at || null }));
}
const pwOk = (pw: unknown) => { const p = String(pw ?? ''); if (p.length < 8) throw new Err('La password deve avere almeno 8 caratteri.'); return p; };
async function profiloStruttura(userId: string) {
  const p = must(await sb.from('profili').select('ruolo').eq('user_id', String(userId || '')).maybeSingle()) as D | null;
  if (!p || p.ruolo !== 'struttura') throw new Err('Accesso non trovato', 404);
}
async function admAccessi(inp: D, all: Record<string, S>) {
  const az = inp.azione;
  if (az === 'link_attivi') { await setImp('link_attivi', !!inp.attivi); return; }
  if (az === 'accesso_nuovo') {
    const sid = String(inp.id ?? ''); if (!all[sid]) throw new Err('Struttura non trovata', 404);
    const email = txt(inp.email, 160).toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Err('Scrivi un indirizzo email valido.');
    const password = pwOk(inp.password);
    const { data, error } = await sb.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw new Err(/already|registered|exists/i.test(error.message) ? 'Questa email ha già un accesso al gestionale.' : 'Accesso non creato: ' + error.message);
    const r = await sb.from('profili').insert({ user_id: data.user!.id, nome: txt(inp.nome, 80) || all[sid].nome, ruolo: 'struttura', struttura_id: sid, attivo: true });
    if (r.error) { await sb.auth.admin.deleteUser(data.user!.id); throw new Error(r.error.message); }
    return;
  }
  const userId = String(inp.user_id ?? ''); await profiloStruttura(userId);
  if (az === 'accesso_attivo') {
    const on = !!inp.attivo;
    must(await sb.from('profili').update({ attivo: on }).eq('user_id', userId));
    const { error } = await sb.auth.admin.updateUserById(userId, { ban_duration: on ? 'none' : '876000h' }); if (error) throw new Error(error.message);
  } else if (az === 'accesso_password') {
    const { error } = await sb.auth.admin.updateUserById(userId, { password: pwOk(inp.password) }); if (error) throw new Error(error.message);
  } else if (az === 'accesso_rimuovi') {
    const { error } = await sb.auth.admin.deleteUser(userId); if (error) throw new Error(error.message);
    await sb.from('profili').delete().eq('user_id', userId);
  } else throw new Err('Azione non valida');
}
async function admStrutture(inp: D, uid: string, app: string) {
  const all = await strutture(); const az = inp.azione ?? '';
  if (/^(accesso_|link_attivi$)/.test(az)) { await admAccessi(inp, all); return admGet(uid, app); }
  if (/^(invito_|team_)/.test(az)) { const invito = await admTeam(inp, all, uid, app); return { ...(await admGet(uid, app)), invito }; }
  if (az === 'aggiungi') {
    const nome = txt(inp.nome, 80); if (!nome) throw new Err('Scrivi il nome della struttura.');
    must(await sb.from('ord_strutture').insert({ id: nuovoIdStruttura(), nome, tipo: inp.tipo === 'ristorante' ? 'ristorante' : 'banqueting', modulo: inp.modulo === 'ruoli' ? 'ruoli' : 'unita', token: nuovoToken(), ordine: Object.keys(all).length + 1 }));
  } else if (az !== 'email') {
    const id = String(inp.id ?? ''); if (!all[id]) throw new Err('Struttura non trovata', 404);
    if (az === 'modifica') {
      const u: D = {};
      if (inp.nome != null && String(inp.nome).trim() !== '') u.nome = txt(inp.nome, 80);
      if (inp.tipo != null) u.tipo = inp.tipo === 'ristorante' ? 'ristorante' : 'banqueting';
      if (inp.modulo != null) u.modulo = inp.modulo === 'ruoli' ? 'ruoli' : 'unita';
      if (inp.sospesa != null) u.sospesa = !!inp.sospesa;
      if (Object.keys(u).length) must(await sb.from('ord_strutture').update(u).eq('id', id));
    } else if (az === 'nuovo_link') must(await sb.from('ord_strutture').update({ token: nuovoToken() }).eq('id', id));
    else if (az === 'rimuovi') {
      for (const a of (await accessi()).filter(a => a.struttura_id === id)) { await sb.auth.admin.deleteUser(a.user_id); await sb.from('profili').delete().eq('user_id', a.user_id); }
      must(await sb.from('ord_strutture').delete().eq('id', id));
    }
    else throw new Err('Azione non valida');
  }
  return admGet(uid, app);
}


// ---------- inviti: chi riceve il link sceglie da solo email e password ----------
const GIORNI_INVITO = 14;
async function sha(t: string) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join(''); }
async function invitiAperti() {
  return must(await sb.from('ord_inviti').select('id,ruolo,struttura_id,nome,scade_il').is('usato_il', null).gt('scade_il', new Date().toISOString()).order('creato_il')) as D[];
}
// il titolare è il primo amministratore creato: nessun altro può toglierlo o cambiarlo
async function titolare() {
  const r = must(await sb.from('profili').select('user_id').eq('ruolo', 'amministratore').order('creato_il').limit(1)) as D[];
  return r[0]?.user_id || '';
}
async function amministratoriOccupati() {
  const a = (must(await sb.from('profili').select('user_id').eq('ruolo', 'amministratore').eq('attivo', true)) as D[]).length;
  const i = (await invitiAperti()).filter(x => x.ruolo === 'amministratore').length;
  return a + i;
}
async function nuovoInvito(ruolo: string, app: string, struttura_id: string | null, nome: string) {
  const t = casuale(32);
  const scade = new Date(Date.now() + GIORNI_INVITO * 864e5).toISOString();
  const r = must(await sb.from('ord_inviti').insert({ token_hash: await sha(t), ruolo, struttura_id, nome, scade_il: scade }).select('id').single()) as D;
  return { id: r.id, link: (app || await appUrl()) + '/?invito=' + t, ruolo, struttura_id, nome, scade };
}
async function admTeam(inp: D, all: Record<string, S>, uid: string, app: string) {
  const az = inp.azione;
  if (az === 'invito_struttura') {
    const sid = String(inp.id ?? ''); if (!all[sid]) throw new Err('Struttura non trovata', 404);
    return nuovoInvito('struttura', app, sid, txt(inp.nome, 80));
  }
  if (az === 'team_invito') {
    const ruolo = inp.ruolo === 'amministratore' ? 'amministratore' : 'ordini';
    const nome = txt(inp.nome, 80); if (!nome) throw new Err('Scrivi il nome.');
    if (ruolo === 'amministratore' && await amministratoriOccupati() >= 2) throw new Err('Ci sono già due amministratori: è il massimo.');
    return nuovoInvito(ruolo, app, null, nome);
  }
  if (az === 'invito_annulla') { must(await sb.from('ord_inviti').delete().eq('id', Number(inp.invito_id) || 0).is('usato_il', null)); return null; }
  const userId = String(inp.user_id ?? '');
  const p = must(await sb.from('profili').select('ruolo').eq('user_id', userId).maybeSingle()) as D | null;
  if (!p || !['amministratore', 'ordini'].includes(p.ruolo)) throw new Err('Accesso non trovato', 404);
  if (userId === uid) throw new Err('Il tuo accesso non si cambia da qui.');
  if (userId === await titolare()) throw new Err('L\'accesso del titolare non si cambia.');
  if (az === 'team_ruolo') {
    const ruolo = inp.ruolo === 'amministratore' ? 'amministratore' : 'ordini';
    if (ruolo === 'amministratore' && p.ruolo !== 'amministratore' && await amministratoriOccupati() >= 2) throw new Err('Ci sono già due amministratori: è il massimo.');
    must(await sb.from('profili').update({ ruolo }).eq('user_id', userId));
  } else if (az === 'team_rimuovi') {
    const { error } = await sb.auth.admin.deleteUser(userId); if (error) throw new Error(error.message);
    await sb.from('profili').delete().eq('user_id', userId);
  } else throw new Err('Azione non valida');
  return null;
}
async function invitoDa(t: string) {
  if (!/^[A-Za-z0-9]{32}$/.test(t)) throw new Err('Questo link non è valido.', 404);
  const i = must(await sb.from('ord_inviti').select('*').eq('token_hash', await sha(t)).maybeSingle()) as D | null;
  if (!i) throw new Err('Questo link non è valido.', 404);
  if (i.usato_il) throw new Err('Questo link è già stato usato: entra con la tua email e password.', 410);
  if (new Date(i.scade_il).getTime() < Date.now()) throw new Err('Questo link è scaduto: chiedine uno nuovo a Boffa Eventi.', 410);
  return i;
}
async function invitoInfo(t: string) {
  const i = await invitoDa(t);
  const all = await strutture();
  return { ruolo: i.ruolo, nome: i.nome || '', struttura: i.struttura_id && all[i.struttura_id] ? all[i.struttura_id].nome : '' };
}
async function invitoUsa(inp: D) {
  const i = await invitoDa(String(inp.t || ''));
  const email = txt(inp.email, 160).toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Err('Scrivi un indirizzo email valido.');
  const password = pwOk(inp.password);
  const all = await strutture();
  if (i.ruolo === 'struttura' && (!i.struttura_id || !all[i.struttura_id])) throw new Err('Questa struttura non c\'è più.', 410);
  if (i.ruolo === 'amministratore' && (must(await sb.from('profili').select('user_id').eq('ruolo', 'amministratore').eq('attivo', true)) as D[]).length >= 2) throw new Err('Ci sono già due amministratori.', 409);
  // il link vale una volta sola: si segna come usato prima di creare l'accesso
  const seg = must(await sb.from('ord_inviti').update({ usato_il: new Date().toISOString() }).eq('id', i.id).is('usato_il', null).select('id')) as D[];
  if (!seg.length) throw new Err('Questo link è già stato usato.', 410);
  const { data, error } = await sb.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) {
    await sb.from('ord_inviti').update({ usato_il: null }).eq('id', i.id);
    throw new Err(/already|registered|exists/i.test(error.message) ? 'Questa email ha già un accesso al gestionale: usane un\'altra o entra con la tua password.' : 'Accesso non creato: ' + error.message);
  }
  const nome = i.nome || (i.struttura_id ? all[i.struttura_id].nome : '') || email;
  const r = await sb.from('profili').insert({ user_id: data.user!.id, nome, ruolo: i.ruolo, struttura_id: i.ruolo === 'struttura' ? i.struttura_id : null, attivo: true });
  if (r.error) { await sb.auth.admin.deleteUser(data.user!.id); await sb.from('ord_inviti').update({ usato_il: null }).eq('id', i.id); throw new Error(r.error.message); }
  await sb.from('ord_inviti').update({ user_id: data.user!.id }).eq('id', i.id);
  if (i.ruolo === 'struttura') {
    const coda: Avviso[] = [{ per: 'adm', sid: i.struttura_id, nome: all[i.struttura_id].nome, testo: 'Accesso creato da ' + email, data: '' }];
    const p = inviaPush(coda); const er = (globalThis as any).EdgeRuntime; if (er?.waitUntil) er.waitUntil(p); else await p;
  }
  return { ok: true, ruolo: i.ruolo };
}

// ---------- persone: chi lavora con noi, dalle liste nominativi ----------
const chiave = (n: unknown) => String(n ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
const bello = (n: string) => (n === n.toLowerCase() || n === n.toUpperCase()) ? n.toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (_m, a, b) => a + b.toUpperCase()) : n;
async function registraNomi(liste: unknown) {
  const righe: D = {};
  for (const l of (Array.isArray(liste) ? liste : [])) for (const n of (Array.isArray(l) ? l : [])) {
    const nome = String(n ?? '').replace(/\s+/g, ' ').trim(); const k = chiave(nome);
    if (k.length >= 2 && !righe[k]) righe[k] = { chiave: k, nome: bello(nome) };
  }
  const v = Object.values(righe); if (!v.length) return;
  for (let i = 0; i < v.length; i += 500) must(await sb.from('persone').upsert(v.slice(i, i + 500), { onConflict: 'chiave', ignoreDuplicates: true }));
}
async function admPersone() {
  const rows: D[] = [];
  for (let from = 0; from < 20000; from += 1000) {
    const r = must(await sb.from('ord_ordini').select('id,data,d,nominativi').order('data').range(from, from + 999)) as D[];
    rows.push(...r); if (r.length < 1000) break;
  }
  const tutte: unknown[] = []; const pres: D[] = [];
  for (const r of rows) {
    const n = Array.isArray(r.nominativi) ? r.nominativi : []; if (!n.length) continue;
    tutte.push(...n);
    const d = r.d || {}; if (d.stato === 'annullato') continue;
    const turni = Array.isArray(d.turni) ? d.turni : [];
    n.forEach((lista: unknown, i: number) => {
      const visti: D = {};
      for (const nome of (Array.isArray(lista) ? lista : [])) {
        const k = chiave(nome); if (k.length < 2 || visti[k]) continue; visti[k] = 1;
        const t = turni[i] || {};
        pres.push({ k, o: Number(r.id), d: String(r.data), s: d.strutturaId || '', sn: d.struttura || '', t: i + 1, f: (t.inizio || '') + '–' + (t.fine || '') });
      }
    });
  }
  await registraNomi(tutte);
  const per: D[] = [];
  for (let from = 0; from < 50000; from += 1000) {
    const r = must(await sb.from('persone').select('id,nome,chiave,creato_il').order('nome').range(from, from + 999)) as D[];
    per.push(...r); if (r.length < 1000) break;
  }
  return { persone: per.map(p => ({ k: p.chiave, id: p.id, nome: p.nome, creato: p.creato_il })), presenze: pres };
}

// ---------- copia dei dati ----------
async function exportDati(app: string) {
  const rows = must(await sb.from('ord_ordini').select('*').order('id')) as D[];
  const strs = Object.values(await strutture());
  const ms = (v: unknown) => v ? new Date(Number(v)).toISOString() : null;
  const T: D = { strutture: [], ordini: [], turni: [], turni_ruoli: [], nominativi: [], eventi: [], persone: [] };
  const pers = must(await sb.from('persone').select('id,nome,chiave,creato_il').order('nome').limit(50000)) as D[];
  const pid: D = {}; pers.forEach(p => { pid[p.chiave] = p.id; T.persone.push({ id: p.id, nome: p.nome, chiave: p.chiave, creato_il: p.creato_il }); });
  for (const s of strs) T.strutture.push({ id: s.id, nome: s.nome, tipo: s.tipo, modulo: s.modulo, token: s.token, link: linkOf(s, app), sospesa: !!s.sospesa });
  const grezzo: D[] = [];
  for (const r of rows) {
    const d = toArray(r, true); grezzo.push(d); const oid = d.id;
    T.ordini.push({ id: oid, numero: d.numero, struttura_id: d.strutturaId ?? '', struttura_nome: d.struttura ?? '', occasionale: !!d.occasionale, data: d.data ?? null, tipo: d.tipo ?? '', modulo: d.modulo ?? '',
      evento: d.evento ?? '', note: d.note ?? '', stato: d.stato ?? '', unita: +(d.unita ?? 0), da_agenzia: !!d.daAgenzia, modificato: !!d.modificato, messaggio: d.messaggio ?? '', nota_interna: d.interna ?? '',
      lista_inviata_il: ms(d.squadraInviata), creato_il: ms(d.creato), aggiornato_il: ms(d.aggiornato) });
    (d.turni || []).forEach((t: D, i: number) => {
      T.turni.push({ ordine_id: oid, n: i + 1, pasto: t.pasto ?? '', inizio: t.inizio ?? '', fine: t.fine ?? '', unita: +(t.unita ?? 0) });
      for (const [k, q] of Object.entries(t.ruoli || {})) T.turni_ruoli.push({ ordine_id: oid, turno_n: i + 1, ruolo: k, quantita: +(q as number) });
    });
    const rr = Array.isArray(d.ruoliRighe) ? d.ruoliRighe : [];
    (d.nominativi || []).forEach((l: string[], i: number) => (l || []).forEach((nome, j) => { if (nome !== '') T.nominativi.push({ ordine_id: oid, turno_n: i + 1, posizione: j + 1, nome, persona_id: pid[chiave(nome)] ?? null, ruolo: rr[i]?.[j] ?? '', inviato: !!d.squadraInviata }); }));
    for (const e of d.eventi || []) T.eventi.push({ ordine_id: oid, quando: ms(e.ts), per: e.per ?? '', tipo: e.tipo ?? '', testo: e.testo ?? '' });
  }
  const conteggi: D = {}; for (const k in T) conteggi[k] = T[k].length;
  return { formato: 'boffa-ordini-export', versione: 1, plugin: 'gestionale', esportato_il: new Date().toISOString(), sito: app + '/', conteggi, tabelle: T,
    grezzo: { strutture: strs.map(s => ({ id: s.id, nome: s.nome, tipo: s.tipo, modulo: s.modulo, token: s.token, sospesa: s.sospesa, visto: s.visto })), ordini: grezzo } };
}
function csv(righe: D[]) {
  if (!righe.length) return '';
  const q = (v: unknown) => { const s = typeof v === 'boolean' ? (v ? 'si' : 'no') : String(v ?? ''); return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return '\uFEFF' + [Object.keys(righe[0]).map(q).join(';'), ...righe.map(r => Object.values(r).map(q).join(';'))].join('\n') + '\n';
}
async function admExport(formato: string | null, app: string) {
  const x = await exportDati(app);
  if (formato !== 'csv') return x;
  const ord: D = {}; for (const o of x.tabelle.ordini) ord[o.id] = o;
  const righe = x.tabelle.turni.map((t: D) => {
    const o = ord[t.ordine_id] ?? {};
    const ruoli = x.tabelle.turni_ruoli.filter((r: D) => r.ordine_id === t.ordine_id && r.turno_n === t.n).map((r: D) => r.quantita + ' ' + r.ruolo);
    const nomi = x.tabelle.nominativi.filter((n: D) => n.ordine_id === t.ordine_id && n.turno_n === t.n).map((n: D) => n.nome);
    return { ordine: o.numero ?? '', data: o.data ?? '', struttura: o.struttura_nome ?? '', evento: o.evento ?? '', stato: o.stato ?? '', turno: t.n, pasto: t.pasto, inizio: t.inizio, fine: t.fine, unita: t.unita, ruoli: ruoli.join(', '), nominativi: nomi.join(', '), note: o.note ?? '' };
  });
  return { nome: 'boffa-ordini-' + oggi() + '.csv', csv: csv(righe), conteggi: x.conteggi };
}

async function nomeUtente(uid: string) { const p = must(await sb.from('profili').select('nome').eq('user_id', uid).maybeSingle()) as D | null; return p?.nome || ''; }
// chi guida: un elenco di nomi per giornata
async function giornate() {
  const r = must(await sb.from('ord_giornate').select('data,autisti').gte('data', piuGiorni(oggi(), -60)).lte('data', piuGiorni(oggi(), 120))) as D[];
  const o: D = {}; r.forEach(x => o[x.data] = { autisti: x.autisti || [] }); return o;
}
async function salvaGiornata(inp: D, chi: string) {
  const data = /^\d{4}-\d{2}-\d{2}$/.test(inp.data ?? '') ? inp.data : ''; if (!data) throw new Err('Giornata non valida.');
  const visti: D = {}; const autisti = (Array.isArray(inp.autisti) ? inp.autisti : []).slice(0, 40).map((n: unknown) => txt(n, 80)).filter((n: string) => { const k = n.toLowerCase(); if (!n || visti[k]) return false; visti[k] = 1; return true; });
  must(await sb.from('ord_giornate').upsert({ data, autisti, aggiornato_il: new Date().toISOString(), aggiornato_da: chi || null }));
  return { autisti };
}
// ---------- promemoria automatici (li chiama il database ogni ora) ----------
// alle 19 (ora italiana) al team: liste di domani da inviare e ordini che aspettano conferma da più di un giorno;
// alle 10 alle strutture: servizi degli ultimi giorni ancora da chiudere. Ognuno parte una volta sola al giorno.
const oraRoma = () => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', hour12: false }).format(new Date()));
async function unaVolta(chiave: string) { if (await imp(chiave)) return false; await setImp(chiave, now()); return true; }
async function promemoria(coda: Avviso[], forza = '') {
  const t = oggi(), ora = oraRoma(), fatti: string[] = [];
  const attivo = (d: D) => !['annullato', 'nondisp'].includes(d.stato);
  if (forza === 'sera' || (ora === 19 && await unaVolta('promemoria:sera:' + t))) {
    const dom = piuGiorni(t, 1);
    const rows = (await query(null, 5)).map(r => toArray(r, true));
    const liste = rows.filter(d => d.data === dom && ['confermato', 'pronto'].includes(d.stato) && !d.squadraInviata);
    const attesa = rows.filter(d => d.data >= t && (d.stato === 'inviato' || d.modificato) && now() - Number(d.aggiornato || d.creato || 0) > 864e5);
    if (liste.length) coda.push({ per: 'adm', sid: '', nome: 'Liste di domani', testo: 'Da inviare: ' + liste.map(d => d.struttura).join(', '), data: dom });
    if (attesa.length) coda.push({ per: 'adm', sid: '', nome: 'Ordini in attesa', testo: attesa.length === 1 ? attesa[0].struttura + ' aspetta la conferma da più di un giorno' : attesa.length + ' ordini aspettano la conferma da più di un giorno', data: '' });
    fatti.push('sera');
  }
  if (forza === 'mattina' || (ora === 10 && await unaVolta('promemoria:mattina:' + t))) {
    const rows = (await query(null, 4)).map(r => toArray(r, true));
    const daChiudere = rows.filter(d => d.data < t && d.data >= piuGiorni(t, -3) && attivo(d) && ['confermato', 'pronto'].includes(d.stato) && !d.chiusura && d.strutturaId !== 'occ');
    const perStr: D = {}; daChiudere.forEach(d => { (perStr[d.strutturaId] = perStr[d.strutturaId] || []).push(d); });
    for (const sid in perStr) {
      const l = perStr[sid];
      coda.push({ per: 'dir', sid, nome: l[0].struttura, testo: l.length === 1 ? 'Ricordatevi di chiudere il servizio: presenti e orari reali' : 'Ricordatevi di chiudere ' + l.length + ' servizi: presenti e orari reali', data: l.length === 1 ? l[0].data : '' });
    }
    fatti.push('mattina');
  }
  return { fatti, avvisi: coda.length };
}
async function cronOk(req: Request) {
  const s = await imp('cron_segreto'); const h = req.headers.get('x-cron') || '';
  return typeof s === 'string' && s.length >= 32 && h === s;
}
async function rubrica() { const r = must(await sb.from('persone').select('nome').order('nome').limit(5000)) as D[]; return r.map(x => x.nome); }
// ---------- accesso del titolare ----------
// amministratore (titolare o secondo amministratore) oppure ordini (solo dashboard ordini)
async function utente(req: Request): Promise<{ uid: string; ruolo: string } | null> {
  const h = req.headers.get('authorization') || ''; const t = h.replace(/^Bearer\s+/i, '');
  if (!t) return null;
  const { data, error } = await sb.auth.getUser(t);
  if (error || !data?.user) return null;
  const p = must(await sb.from('profili').select('ruolo,attivo').eq('user_id', data.user.id).maybeSingle()) as D | null;
  return p && p.attivo && ['amministratore', 'ordini'].includes(p.ruolo) ? { uid: data.user.id, ruolo: p.ruolo } : null;
}
// struttura che entra con la sua email e password (profilo con ruolo struttura, attivo, struttura non sospesa)
async function strutturaDaAccesso(req: Request): Promise<S | null> {
  const t = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!t || t.split('.').length !== 3) return null;
  const { data, error } = await sb.auth.getUser(t);
  if (error || !data?.user) return null;
  const p = must(await sb.from('profili').select('ruolo,attivo,struttura_id').eq('user_id', data.user.id).maybeSingle()) as D | null;
  if (!p || !p.attivo || p.ruolo !== 'struttura' || !p.struttura_id) return null;
  const s = must(await sb.from('ord_strutture').select('*').eq('id', p.struttura_id).eq('sospesa', false).maybeSingle()) as S | null;
  return s ? { ...s, visto: Number(s.visto) || 0 } : null;
}
function origine(req: Request) {
  const o = req.headers.get('x-app-origin') || req.headers.get('origin') || '';
  return /^https:\/\/[a-z0-9.-]+$/i.test(o) ? o : '';
}

// ---------- indirizzi ----------
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const url = new URL(req.url);
  const path = url.pathname.replace(/^.*?\/ordini(?=\/|$)/, '') || '/';
  const coda: Avviso[] = [];
  try {
    const body: D = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    let out: unknown;
    const m = path.match(/^\/(dir|admin)(?:\/(ordini|visto|push|strutture|export|persone|copie|giornate)(?:\/(\d+))?)?\/?$/);
    if (path === '/invito') return json(req.method === 'POST' ? await invitoUsa(body) : await invitoInfo(url.searchParams.get('t') || ''));
    if (path === '/manifest') {
      const s = await byToken(url.searchParams.get('k') || ''); const o = /^https:\/\/[a-z0-9.-]+$/i.test(url.searchParams.get('o') || '') ? url.searchParams.get('o')! : await appUrl();
      if (!s) throw new Err('Non trovato', 404);
      const start = o + '/s/' + s.token;
      return new Response(JSON.stringify({ name: s.nome + ' · Boffa Eventi', short_name: s.nome.slice(0, 14), lang: 'it', id: start, start_url: start, scope: o + '/s/', display: 'standalone', background_color: '#111111', theme_color: '#111111',
        icons: [192, 512].map(n => ({ src: `${o}/assets/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any' })).concat([192, 512].map(n => ({ src: `${o}/assets/icon-maskable-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'maskable' }))) }),
        { headers: { ...CORS, 'Content-Type': 'application/manifest+json; charset=utf-8', 'Cache-Control': 'no-store' } });
    }
    if (path === '/promemoria') {
      if (req.method !== 'POST' || !(await cronOk(req))) throw new Err('Non trovato', 404);
      const r = await promemoria(coda, String(body.forza || ''));
      if (coda.length) await inviaPush(coda);
      return json(r);
    }
    if (path === '/config') { return json({ vapid: (await vapid()).pub, oggi: oggi(), eventi: EVENTI, ruoli: RUOLI, maxTurni: MAX_TURNI }); }
    if (!m) throw new Err('Non trovato', 404);
    const [, area_, cosa, idS] = m; const id = idS ? parseInt(idS) : 0;
    if (area_ === 'dir') {
      const k = url.searchParams.get('k') || String(body.k || '');
      const s = k ? await byToken(k) : await strutturaDaAccesso(req);
      if (!s) throw new Err(k ? 'Link non valido' : 'Accesso non abilitato: chiedete a Boffa Eventi.', k ? 403 : 401);
      const app = origine(req) || await appUrl();
      if (!cosa && req.method === 'GET') out = await dirGet(s);
      else if (cosa === 'visto') out = await dirVisto(s);
      else if (cosa === 'push') out = await salvaAbbonamento(s.id, body, app);
      else if (cosa === 'ordini' && !id) out = await dirCreate(s, body, coda);
      else if (cosa === 'ordini' && id) out = await dirUpdate(s, id, body, coda);
      else throw new Err('Non trovato', 404);
    } else {
      const u = await utente(req);
      if (!u) throw new Err('Accesso riservato: entra con il tuo account.', 401);
      const uid = u.uid;
      if (u.ruolo !== 'amministratore' && ['strutture', 'export', 'persone', 'copie'].includes(cosa || '')) throw new Err('Questa sezione è riservata agli amministratori.', 403);
      const o = origine(req); if (o && !cosa && req.method === 'GET' && u.ruolo === 'amministratore') await setImp('app_url', o);
      const app = o || await appUrl();
      if (!cosa && req.method === 'GET') out = await admGet(uid, app, u.ruolo);
      else if (cosa === 'persone') out = await admPersone();
      else if (cosa === 'giornate') out = await salvaGiornata(body, await nomeUtente(uid));
      else if (cosa === 'copie' && !id) out = { copie: must(await sb.rpc('copie_elenco')) };
      else if (cosa === 'copie' && id) out = must(await sb.rpc('copia_dati', { cid: id }));
      else if (cosa === 'visto') { const v = now(); await setImp('visto:' + uid, v); out = { visto: v }; }
      else if (cosa === 'push') out = await salvaAbbonamento('adm', body, app);
      else if (cosa === 'strutture') out = await admStrutture(body, uid, app);
      else if (cosa === 'export') out = await admExport(url.searchParams.get('formato'), app);
      else if (cosa === 'ordini' && !id) out = await admCreate(body, coda);
      else if (cosa === 'ordini' && id && body.elimina === true) out = await admElimina(id, uid, coda);
      else if (cosa === 'ordini' && id) out = await admUpdate(id, body, coda, await nomeUtente(uid));
      else throw new Err('Non trovato', 404);
    }
    if (coda.length) { const p = inviaPush(coda); const er = (globalThis as any).EdgeRuntime; if (er?.waitUntil) er.waitUntil(p); else await p; }
    return json(out);
  } catch (e) {
    if (e instanceof Err) return json({ message: e.message }, e.code);
    console.error(e);
    return json({ message: 'Operazione non riuscita: riprovare tra poco.' }, 500);
  }
});
