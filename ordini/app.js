/* Boffa Gestionale · Staffing: area del titolare e aree riservate delle strutture (dal plugin Boffa Ordini v2.8) */
(function () {
	'use strict';
	var C = window.BOP;
	var root = document.getElementById('bop-app');
	if (!C || !root) return;
	var OWNER = C.mode === 'owner';
	// nel gestionale del team si dà del tu; alle strutture del voi
	var V = function (tu, voi) { return OWNER ? tu : voi; };
	var FULL = root.classList.contains('bop-full');
	if (OWNER) root.classList.add('bop-owner');

	/* ---------- utilità ---------- */

	function h(tag, props) {
		var el = document.createElement(tag);
		if (props) for (var k in props) {
			var v = props[k];
			if (v == null || v === false) continue;
			if (k === 'class') el.className = v;
			else if (k === 'text') el.textContent = v;
			else if (k === 'html') el.innerHTML = v; // solo icone statiche
			else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
			else if (k === 'value') el.value = v;
			else if (k === 'disabled' || k === 'hidden' || k === 'selected' || k === 'checked') el[k] = !!v;
			else el.setAttribute(k, v === true ? '' : v);
		}
		for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
		return el;
	}
	function add(el, c) {
		if (c == null || c === false) return;
		if (Array.isArray(c)) { c.forEach(function (x) { add(el, x); }); return; }
		el.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
	}
	var P = {
		users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0M16 4.6a3.5 3.5 0 010 6.8M18 14.5a6.5 6.5 0 013.5 5.5"/>',
		lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>', out: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>',
		search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>', link: '<path d="M10 14a4 4 0 005.66 0l3-3a4 4 0 00-5.66-5.66l-1 1M14 10a4 4 0 00-5.66 0l-3 3a4 4 0 005.66 5.66l1-1"/>',
		plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
		back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>',
		home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
		chart: '<path d="M5 20V11M12 20V4M19 20v-6"/>', build: '<path d="M4 21V6l8-3 8 3v15M3 21h18M10 21v-4h4v4M8.5 9h.01M12 9h.01M15.5 9h.01M8.5 13h.01M12 13h.01M15.5 13h.01"/>',
		edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/>', copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a1 1 0 011-1h9"/>',
		trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
		clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>', alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/>',
		ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/>', grid: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
		msg: '<path d="M4 5h16v11H9l-5 4z"/>', refresh: '<path d="M20 12a8 8 0 11-2.34-5.66M20 4v5h-5"/>', grip: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="3"/>', bell: '<path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 004 0"/>', cal: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'
	};
	function ico(n) {
		return h('span', { class: 'ico', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + P[n] + '</svg>' }).firstChild;
	}

	var GG = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
	var GS = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
	var MM = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
	function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
	function dt(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
	function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
	function addDays(s, n) { var d = dt(s); d.setDate(d.getDate() + n); return iso(d); }
	function giornoSett(s) { return cap(GG[dt(s).getDay()]); }
	function giornoMese(s) { var d = dt(s); return d.getDate() + ' ' + MM[d.getMonth()]; }
	function dayLong(s) { var d = dt(s); return cap(GG[d.getDay()]) + ' ' + d.getDate() + ' ' + MM[d.getMonth()]; }
	function dayShort(s) { var d = dt(s); return GS[d.getDay()] + ' ' + d.getDate() + ' ' + MM[d.getMonth()].slice(0, 3); }
	function monthLabel(ym) { var p = ym.split('-'); return cap(MM[+p[1] - 1]) + ' ' + p[0]; }
	function relDay(s) {
		var diff = Math.round((dt(s) - dt(today())) / 864e5);
		return diff === 0 ? 'Oggi' : diff === 1 ? 'Domani' : diff === -1 ? 'Ieri' : null;
	}
	function today() { return (S.data && S.data.oggi) || C.oggi || iso(new Date()); }

	var ORE = (function () {
		var r = [];
		for (var m = 6 * 60; m <= 26 * 60; m += 30) { var x = m % 1440; r.push(('0' + Math.floor(x / 60)).slice(-2) + ':' + ('0' + x % 60).slice(-2)); }
		return r;
	})();
	function mins(t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; }
	function durata(a, b) { if (!a || !b) return 0; var d = mins(b) - mins(a); if (d <= 0) d += 1440; return d / 60; }
	function fmtOre(x) { var r = Math.round(x * 10) / 10; return String(r).replace('.', ','); }
	function plur(n, a, b) { return n + ' ' + (n === 1 ? a : b); }

	var STATI = { inviato: OWNER ? 'Da confermare' : 'Inviato', confermato: 'Confermato', pronto: 'Confermato', nondisp: 'Negato', annullato: 'Annullato' };

	/* ---------- stato ---------- */

	var S = { data: null, view: OWNER ? (location.hash === '#persone' ? 'persone' : 'regia') : 'home', filtro: OWNER ? 'giorni' : 'prossimi', fStr: '', mese: null, rStr: '',
		wiz: null, sheet: null, confirm: null, busy: false };

	function api(path, body) {
		var url = C.rest + path;
		var opt = { method: body ? 'POST' : 'GET', headers: { 'x-app-origin': location.origin }, cache: 'no-store' };
		if (!OWNER && C.k) url += (url.indexOf('?') >= 0 ? '&' : '?') + 'k=' + encodeURIComponent(C.k);
		// modifica di un ordine: si manda la versione che si sta guardando, così non si sovrascrive il lavoro di un altro
		var mo = body && path.match(/\/ordini\/(\d+)$/);
		if (mo && body.base == null && !body.elimina) { var vo = find(+mo[1]); if (vo && vo.aggiornato) body = Object.assign({ base: vo.aggiornato }, body); }
		if (body) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
		var chiave = C.token ? C.token() : Promise.resolve(null);
		return chiave.then(function (t) { if (t) opt.headers.Authorization = 'Bearer ' + t; return fetch(url, opt); }).then(function (r) {
			return r.json().catch(function () { return null; }).then(function (j) {
				if (r.status === 409) load(true); // cambiato da un altro: si ricaricano i dati, la scheda aperta resta com'è
				if (!r.ok) throw new Error((j && j.message) || V('Connessione non riuscita. Riprova tra poco.', 'Connessione non riuscita. Riprovate tra poco.'));
				return j;
			});
		}, function () { throw new Error(V('Connessione assente. Controlla la rete e riprova.', 'Connessione assente. Controllate la rete e riprovate.')); });
	}

	/* copia dell'ultima lettura su questo telefono: se manca la rete l'app si apre lo stesso, in sola lettura */
	var CKEY = 'bop-c-' + (OWNER ? 'regia' : C.k ? String(C.k).slice(0, 10) : 'area');
	function offline(on) {
		var el = document.querySelector('.bop-offline');
		if (on && !el) document.body.appendChild(h('div', { class: 'bop-offline', role: 'status', text: 'Senza rete · ultimi dati' }));
		if (!on && el) el.remove();
	}
	/* la B di apertura resta il tempo di comporsi (almeno 1,5 secondi) e poi si apre sull'app */
	function splashOut() {
		var sp = document.getElementById('bop-splash'); if (!sp || sp.dataset.out) return;
		sp.dataset.out = '1';
		var resta = (+sp.dataset.t0 || 0) + 3100 - performance.now(); // la B si apre solo a disegno finito, dopo un giro intero della barretta sotto
		setTimeout(function () { sp.classList.add('out'); setTimeout(function () { sp.remove(); }, 600); }, Math.max(0, resta));
	}
	function load(quiet) {
		if (!S.data && !quiet) {
			// si apre subito con l'ultima copia salvata su questo dispositivo, poi si aggiorna da sola
			var cc = null; try { cc = JSON.parse(localStorage.getItem(CKEY) || 'null'); } catch (x) {}
			if (cc && cc.ordini) { S.data = cc; S.lastJ = JSON.stringify(cc); if (!S.mese) S.mese = today().slice(0, 7); if (!OWNER) C.struttura = cc.struttura; render(); splashOut(); quiet = true; }
			else { scheletro(); setTimeout(splashOut, 3200); }
		}
		return api(OWNER ? '/admin' : '/dir').then(function (d) {
			offline(false);
			var js = JSON.stringify(d);
			if (quiet && S.data && js === S.lastJ) return; // niente di nuovo: non ridisegno, nessuno sfarfallio
			S.lastJ = js;
			try { localStorage.setItem(CKEY, js); } catch (e) {}
			var prima = S.data ? nonLetti().map(function (x) { return x.e.ts; }) : null;
			S.data = d;
			if (prima) { var nuovi = nonLetti().filter(function (x) { return prima.indexOf(x.e.ts) < 0; }); if (nuovi.length) { S.ring = true; toast(nuovi[0].e.testo + ' · ' + nomeAvviso(nuovi[0].o)); } }
			(d.ordini || []).sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : a.id - b.id; });
			if (!S.mese) S.mese = today().slice(0, 7);
			if (!OWNER) C.struttura = d.struttura;
			if (!S.wiz && !S.sheet) render();
			splashOut();
			if (!quiet && !lsGet(guidaKey())) setTimeout(guida, document.getElementById('bop-splash') ? Math.max(400, (+document.getElementById('bop-splash').dataset.t0 || 0) + 3700 - performance.now()) : 0);
			else if (S.sheet && S.sheet.type === 'ordine' && !S.sheet.dirty) { var o = find(S.sheet.id); if (o) { S.sheet.o = o; renderSheet(); } }
		}).catch(function (e) {
			if (!S.data && !OWNER) { var c = null; try { c = JSON.parse(localStorage.getItem(CKEY) || 'null'); } catch (x) {} if (c && c.ordini) { S.data = c; if (!S.mese) S.mese = today().slice(0, 7); render(); splashOut(); offline(true); return; } }
			else if (/assente/.test(e.message)) { offline(true); return; }
			splashOut();
			if (!quiet) { root.innerHTML = ''; SH = null; add(root, h('div', { class: 'bop-gate' }, h('img', { src: C.logo, alt: 'Boffa Eventi' }), h('h1', { text: 'Non disponibile' }), h('p', { text: e.message }), h('div', { style: 'margin-top:24px' }, h('button', { class: 'btn ghost', onclick: function () { load(); } }, 'Riprova')))); }
		});
	}
	function find(id) { return (S.data.ordini || []).filter(function (o) { return o.id === id; })[0]; }
	function upsert(o) {
		var l = S.data.ordini, i = l.findIndex(function (x) { return x.id === o.id; });
		if (i >= 0) l[i] = o; else l.push(o);
		l.sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : a.id - b.id; });
	}

	var toastT;
	function toast(msg, err) {
		var old = document.querySelector('.bop-toast'); if (old) old.remove();
		var t = h('div', { class: 'bop-toast' + (err ? ' err' : ''), role: 'status' });
		if (!err) t.innerHTML = '<svg class="tk" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M7 12.5l3.2 3.2L17 9"/></svg>';
		add(t, h('span', { text: msg }));
		root.appendChild(t); clearTimeout(toastT); toastT = setTimeout(function () { t.remove(); }, 3200);
	}
	function copy(text, msg) {
		var done = function () { toast(msg || 'Copiato'); };
		if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
		function fallback() { var ta = h('textarea', { style: 'position:fixed;opacity:0' }); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { toast('Copia non riuscita', true); } ta.remove(); }
	}

	/* ---------- ordini: calcoli ---------- */

	function attivo(o) { return o.stato !== 'annullato' && o.stato !== 'nondisp'; }
	function daChiudere(o) { return false; } // chiusura servizio tolta dall'interfaccia
	function ritardo(o) { return daChiudere(o) && o.data < today(); }
	function oreOrdine(o) { return (o.turni || []).reduce(function (s, t) { return s + durata(t.inizio, t.fine) * t.unita; }, 0); }
	function presenti(o) { return o.chiusura ? o.chiusura.turni.reduce(function (s, t) { return s + t.presenti; }, 0) : 0; }
	function oreReali(o) { return o.chiusura ? o.chiusura.turni.reduce(function (s, t) { return s + durata(t.inizio, t.fine) * t.presenti; }, 0) : 0; }
	function sigla(n) {
		var w = n.replace(/[^A-Za-zÀ-ÿ0-9 ]/g, ' ').split(/\s+/).filter(function (x) { return x && !/^(di|del|della|dei|da|la|il|lo|le|e|ristorante|villa|hotel)$/i.test(x); });
		if (!w.length) w = n.split(/\s+/);
		return (w.length > 1 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).toUpperCase();
	}
	function sig() { return null; }
	function hc(x) { var p = x.split(':'); return String(+p[0]) + (p[1] === '00' ? '' : ':' + p[1]); }
	function turnoCorto(t) { return t.pasto ? t.pasto + ' ' + hc(t.inizio) : t.fine ? hc(t.inizio) + '/' + hc(t.fine) : 'dalle ' + hc(t.inizio); }
	function nomi(o, i) { return (o.nominativi && o.nominativi[i]) || []; }
	/* ruolo di ogni riga: segue la persona quando viene spostata (ruoliRighe per la regia, squadraRuoli per la struttura) */
	function ruoliDi(o, lista) { return lista === o.squadra ? o.squadraRuoli : o.ruoliRighe; }
	function ruoloRiga(R, sl, i, q) { return R && R[i] && q < R[i].length ? (R[i][q] || '') : (sl[q] || ''); }
	function squadraBox(o, lista) {
		var nb = h('div', { class: 'bop-nomi' }), k = 0;
		o.turni.forEach(function (t, i) {
			add(nb, h('b', { text: turnoCorto(t) }));
			var l = (lista && lista[i]) || [], sl = slots(o, t), R = ruoliDi(o, lista), n = Math.max(sl.length, l.length);
			for (var q = 0; q < n; q++) {
				k++; var ru = ruoloRiga(R, sl, i, q);
				add(nb, h('p', { class: l[q] ? '' : 'dim' }, h('span', { text: k + '.' }), l[q] || '—', ru ? h('em', { text: ru }) : null));
			}
		});
		return nb;
	}
	function dataTitolo(d) { var D = dt(d); return cap(GG[D.getDay()]) + ' ' + D.getDate() + ' ' + cap(MM[D.getMonth()]) + ' ' + D.getFullYear(); }
	function testoLista(o, lista, conData) {
		var txt = conData ? [dataTitolo(o.data), ''] : [], k = 0;
		txt.push(o.struttura);
		o.turni.forEach(function (t, i) {
			var l = (lista && lista[i]) || [], sl = slots(o, t);
			txt.push(turnoCorto(t));
			for (var q = 0; q < Math.max(sl.length, l.length); q++) { k++; txt.push(k + '.' + (l[q] || '')); }
		});
		return txt.join('\n');
	}
	function quando(ts) { return new Date(ts).toLocaleString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
	/* puntino "lista nuova": la struttura vede un punto vicino alla data finché non apre l'ordine (ricordato su questo telefono) */
	function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
	function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
	function listaNuova(o) { return !OWNER && o.squadraInviata && o.stato !== 'annullato' && +(lsGet('bop-lv-' + o.id) || 0) < o.squadraInviata; }
	function listaVista(o) {
		if (OWNER || !o || !o.squadraInviata) return;
		lsSet('bop-lv-' + o.id, String(o.squadraInviata));
		if (!(o.squadraVista >= o.squadraInviata)) api('/dir/ordini/' + o.id, { azione: 'vista' }).then(function (n) { if (n && n.id) { o.squadraVista = n.squadraVista; o.eventi = n.eventi; } }).catch(function () {});
	}
	function giornoNuovo(d) { return !OWNER && S.data.ordini.some(function (o) { return o.data === d && listaNuova(o); }); }
	function dotNew(on) { return on ? h('i', { class: 'dot-new', 'aria-label': 'Lista nuova' }) : null; }
	/* preavviso: ore tra l'invio dell'ordine e l'inizio del primo turno (solo ordini dei direttori) */
	function oreAnticipo(o) {
		if (o.daAgenzia || !o.creato || !o.turni || !o.turni[0]) return null;
		var t0 = new Date(o.data + 'T' + (o.turni[0].inizio || '12:00') + ':00').getTime();
		return isNaN(t0) ? null : (t0 - o.creato) / 36e5;
	}
	function tardivo(o) { var x = oreAnticipo(o); return x !== null && x < 48 && o.stato !== 'annullato'; }
	function testoPreavviso(o) { var x = Math.max(0, oreAnticipo(o)); return 'Preavviso breve · ' + (x < 1 ? 'meno di un\'ora' : x < 24 ? plur(Math.round(x), 'ora', 'ore') : plur(Math.round(x), 'ora', 'ore')) + ' prima'; }
	function tagTardi(o) { return OWNER && tardivo(o) ? h('span', { class: 'bop-late', text: testoPreavviso(o) }) : null; }
	function vistaTxt(o) { return o.squadraInviata && !listaCambiata(o) ? (o.squadraVista >= o.squadraInviata ? 'vista ' + quando(o.squadraVista) : 'non ancora vista') : ''; }
	function aS(n) { return (/^[aA]/.test(n) ? 'ad ' : 'a ') + n; }
	function listaCambiata(o) { return o.squadraInviata && (JSON.stringify(o.squadra || []) !== JSON.stringify(o.nominativi || []) || (o.ruoliRighe && JSON.stringify(o.squadraRuoli || null) !== JSON.stringify(o.ruoliRighe))); }
	function nNomi(o) { return (o.turni || []).reduce(function (a, t, i) { return a + nomi(o, i).filter(function (x) { return x; }).length; }, 0); }
	function slots(o, t) {
		if (o.modulo === 'ruoli') { var r = []; C.ruoli.forEach(function (k) { for (var q = 0; q < ((t.ruoli || {})[k] || 0); q++) r.push(k); }); return r; }
		var a = []; for (var q = 0; q < t.unita; q++) a.push(''); return a;
	}
	function oraTurno(t) { return t.pasto ? t.pasto + ' · arrivo ' + t.inizio : t.fine ? t.inizio + '–' + t.fine : 'dalle ' + t.inizio; }
	function detTurno(o, t) {
		if (o.modulo === 'ruoli') return Object.keys(t.ruoli || {}).map(function (r) { return t.ruoli[r] + ' ' + r; }).join(' · ');
		return plur(t.unita, 'persona', 'persone');
	}
	function fascia(o) {
		var t = o.turni || []; if (!t.length) return '';
		if (t.length === 1) return oraTurno(t[0]);
		if (t[0].pasto) return t.map(function (x) { return x.pasto + ' ' + x.inizio; }).join(' · ');
		var last = t.reduce(function (m, x) { return x.fine && (!m || durata(t[0].inizio, x.fine) > durata(t[0].inizio, m)) ? x.fine : m; }, '');
		return t[0].inizio + (last ? '–' + last : '');
	}
	function titoloOrdine(o) {
		if (o.tipo === 'banqueting') return o.evento || 'Banqueting';
		return 'Servizio';
	}
	function badge(o) {
				if (ritardo(o)) return h('span', { class: 'badge s-dachiudere', text: 'Da chiudere' });
		return h('span', { class: 'badge s-' + (o.stato === 'pronto' ? 'confermato' : o.stato), text: STATI[o.stato] || o.stato });
	}
	function testoOrdine(o) {
		var r = [o.struttura.toUpperCase() + ' · ' + dayLong(o.data)];
		if (o.evento) r.push(o.evento);
		o.turni.forEach(function (t, i) { r.push(oraTurno(t) + ' · ' + detTurno(o, t)); });
		r.push('Totale ' + plur(o.unita, 'persona', 'persone'));
		if (o.note) r.push('Note: ' + o.note);
		return r.join('\n');
	}

	/* ---------- struttura della pagina ---------- */

	/* ruolo: amministratore (al massimo due) oppure ordini (vede solo ordini e calendario) */
	function ROLE() { return (S.data && S.data.ruolo) || C.ruolo || 'amministratore'; }
	function isAdm() { return !OWNER || ROLE() === 'amministratore'; }
	function navList() {
		if (!OWNER) return [['home', 'Home', 'home'], ['cal', 'Calendario', 'cal'], ['ordini', 'Ordini', 'list'], ['riepilogo', 'Riepilogo', 'chart']];
		var n = [['regia', 'Ordini', 'list'], ['cal', 'Calendario', 'cal'], ['riepilogo', 'Riepilogo', 'chart'], ['strutture', 'Strutture', 'build']];
		return isAdm() ? n : n.slice(0, 2);
	}
	var SOLO_ADM = ['riepilogo', 'strutture', 'tabella'];

	/* sezioni del gestionale: si aggiungono qui */
	var MODULI = [
		{ id: 'staffing', nome: 'Staffing', sub: 'Ordini delle strutture', ico: 'list', attivo: true },
		{ id: 'persone', nome: 'Persone', sub: 'Chi lavora con noi', ico: 'users', attivo: true },
		{ id: 'magazzino', nome: 'Magazzino', sub: 'Noleggio attrezzature', ico: 'grid', attivo: true, adm: true, url: '/magazzino/' }
	];
	function moduli() { return MODULI.filter(function (m) { return !m.adm || isAdm(); }); }
	function modAttivo() { var id = S.view === 'persone' ? 'persone' : 'staffing'; return MODULI.filter(function (m) { return m.id === id; })[0]; }
	function voceModulo(m, chiudi) {
		var cur = m === modAttivo();
		return h('button', { class: 'mod-it' + (cur ? ' on' : '') + (m.attivo ? '' : ' off'), role: 'menuitem', disabled: !m.attivo && !cur,
			onclick: function () { if (chiudi) chiudi(); if (cur) return; if (m.url) { root.classList.add('gx-esce'); location.href = m.url; return; } if (!m.attivo) { toast(m.nome + ' è in arrivo'); return; } go(m.id === 'persone' ? 'persone' : 'regia'); } },
			ico(m.ico), h('span', null, h('b', { text: m.nome }), h('small', { text: m.sub })), cur ? ico('check') : null);
	}
	function voceEsci() {
		if (!C.esci) return null;
		return h('button', { class: 'mod-it mod-out', role: 'menuitem', onclick: C.esci }, ico('out'), h('span', null, h('b', { text: 'Esci' }), h('small', { text: (S.data && S.data.utente) || C.utente || '' })));
	}
	function menuModuli(btn) {
		var old = document.querySelector('.bop-mod-menu'); if (old) { old.remove(); return; }
		var r = btn.getBoundingClientRect();
		var m = h('div', { class: 'bop-mod-menu', role: 'menu', style: 'top:' + Math.round(r.bottom + 10) + 'px;right:' + Math.max(12, Math.round(window.innerWidth - r.right)) + 'px' },
			h('div', { class: 'mod-lab', text: 'Gestionale Boffa Eventi' }), moduli().map(function (x) { return voceModulo(x, chiudi); }), voceEsci());
		function chiudi() { m.remove(); document.removeEventListener('click', fuori, true); }
		function fuori(e) { if (!m.contains(e.target) && !btn.contains(e.target)) chiudi(); }
		root.appendChild(m); setTimeout(function () { document.addEventListener('click', fuori, true); }, 0);
	}
	function navModuli() {
		return h('div', { class: 'nav-mod' }, h('div', { class: 'mod-lab', text: 'Gestionale' }), moduli().map(function (x) { return voceModulo(x); }), voceEsci());
	}

	function go(v) { if (OWNER && !isAdm() && SOLO_ADM.indexOf(v) >= 0) v = 'regia'; if (v === 'persone') S.persFetch = true; S.view = v; S.confirm = null; S.anim = true; render(); window.scrollTo(0, 0); }

	function scheletro() {
		if (S.data || root.querySelector('.bop-skel')) return;
		var r = function (c) { return h('i', { class: 'sk ' + c }); };
		var sh = shell();
		var sk = h('main', { class: 'bop-main bop-skel', 'aria-busy': 'true', 'aria-label': 'Caricamento' },
			r('l1'), r('t1'), r('hero'), h('div', { class: 'sk-row' }, r('k'), r('k')), r('l1'), r('row'), r('row'), r('row'));
		root.replaceChild(sk, sh.main); sh.main = sk;
	}
	/* la cornice (barra in alto e menu) resta ferma: a ogni cambio si sostituisce solo il contenuto */
	var SH = null;
	function shell() {
		if (SH && SH.top.parentNode === root) return SH;
		var top = root.querySelector(':scope > .bop-top'), r = top && top.querySelector('.top-r'), main = root.querySelector(':scope > .bop-main');
		if (top && r && main) { SH = { top: top, r: r, main: main, nav: root.querySelector(':scope > .bop-nav') }; return SH; } // cornice già nella pagina
		root.innerHTML = '';
		SH = { r: h('div', { class: 'top-r' }) };
		SH.top = h('header', { class: 'bop-top' }, h('div', { class: 'bop-top-in' }, h('img', { src: C.logo, alt: 'Boffa Eventi' }), SH.r));
		SH.main = h('main', { class: 'bop-main' });
		add(root, SH.top); add(root, SH.main);
		return SH;
	}
	function swapKids(el, kids) { el.textContent = ''; add(el, kids); }
	function render() {
		if (!S.data) return;
		var NAV = navList();
		if (OWNER && !isAdm() && SOLO_ADM.indexOf(S.view) >= 0) S.view = 'regia';
		var sh = shell();
		var mm = root.querySelector('.bop-mod-menu'); if (mm) mm.remove();
		var who = OWNER ? h('button', { class: 'who mod-btn', 'aria-haspopup': 'menu', 'aria-label': 'Cambia sezione', onclick: function (e) { e.stopPropagation(); menuModuli(e.currentTarget); } }, h('b', { text: S.data.utente || C.utente || 'Gestionale' }), h('span', null, modAttivo().nome, ico('next')))
			: h('div', { class: 'who' }, h('b', { text: S.data.struttura.nome }), h('span', { text: 'Area riservata' }));
		var nu = nonLetti().length;
		var bell = h('button', { class: 'bop-bell' + (nu ? ' has' : '') + (S.ring ? ' ring' : ''), 'aria-label': nu ? plur(nu, 'avviso nuovo', 'avvisi nuovi') : 'Avvisi', onclick: openAvvisi },
			ico('bell'), nu ? h('i', { text: nu > 9 ? '9+' : nu }) : null);
		S.ring = false;
		swapKids(sh.r, [who, bell]);
		var main = h('main', { class: 'bop-main' });
		var showTabs = OWNER && !FULL;
		if (showTabs) {
			add(main, h('nav', { class: 'bop-tabs' }, NAV.map(function (n) { return h('button', { class: S.view === n[0] ? 'on' : '', onclick: function () { go(n[0]); } }, n[1]); }),
				C.full ? h('a', { href: C.full, target: '_blank', rel: 'noopener', class: '', style: 'margin-left:auto;padding:12px 4px;font:500 11px/1 var(--text);letter-spacing:.24em;text-transform:uppercase;color:var(--soft);text-decoration:none;white-space:nowrap' }, 'Schermo intero ↗') : null));
		}
		var v = { home: vHome, cal: vCal, ordini: vOrdini, riepilogo: vRiepilogo, regia: vRegia, strutture: vStrutture, persone: vPersone, tabella: vTabella }[S.view] || (OWNER ? vRegia : vHome);
		add(main, v());
		if (S.anim !== false) { main.classList.add('enter'); contaSu(main); }
		S.anim = false;
		if (S.swap) { [].forEach.call(main.querySelectorAll('.bop-hero'), function (x) { x.classList.add('swap'); }); S.swap = false; }
		root.replaceChild(main, sh.main); sh.main = main;
		if (!showTabs) {
			if (!sh.nav || sh.nav.parentNode !== root) { sh.nav = h('nav', { class: 'bop-nav' }, h('div', { class: 'bop-nav-in' })); main.after(sh.nav); }
			var meta = Math.ceil(NAV.length / 2);
			sh.nav.firstChild.className = 'bop-nav-in' + (NAV.length < 4 ? ' n3' : '');
			swapKids(sh.nav.firstChild, [
				OWNER ? navModuli() : null,
				NAV.slice(0, meta).map(navBtn),
				h('button', { class: 'fab', 'aria-label': 'Nuovo ordine', onclick: function () { openWiz(); } }, h('i', null, ico('plus')), 'Nuovo'),
				NAV.slice(meta).map(navBtn)
			]);
		}
		renderSheet();
		renderWiz();
	}
	/* numeri che salgono quando si entra in una schermata */
	function contaSu(el) {
		if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		[].forEach.call(el.querySelectorAll('.t-num, .rh-u b, .bop-hero .row b'), function (n) {
			var fin = n.textContent.trim(); if (!/^\d{1,4}$/.test(fin)) return;
			var to = +fin; if (to < 2) return;
			var t0 = null; n.textContent = '0';
			function step(ts) { if (!t0) t0 = ts; var k = Math.min(1, (ts - t0) / 650), e = 1 - Math.pow(1 - k, 3); n.textContent = Math.round(to * e); if (k < 1) requestAnimationFrame(step); else n.textContent = fin; }
			requestAnimationFrame(step);
		});
	}
	/* guida per il direttore: compare solo al primo accesso con questo link (su questo telefono); si riapre da "Rivedi la guida" */
	/* riconosce il telefono per spiegare l'aggiunta alla schermata Home nel modo giusto */
	var installEv = null;
	window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEv = e; if (S.data && !S.sheet && !S.wiz) render(); });
	function device() {
		var ua = navigator.userAgent || '';
		var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
		var app = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
		return { ios: ios, android: /Android/.test(ua), app: app, safari: ios && !/CriOS|FxiOS|EdgiOS|GSA/.test(ua), ipad: /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), samsung: /SamsungBrowser/.test(ua) };
	}
	function testoHome() {
		var d = device();
		if (d.app) return V('La stai già usando come app: perfetto.', 'La state già usando come app: perfetto.');
		if (d.ios) return V('Tocca', 'Toccate') + (d.safari ? ' il tasto Condividi (il quadrato con la freccia ' + (d.ipad ? 'in alto' : 'in basso') + '), poi «Aggiungi alla schermata Home».' : ' il tasto Condividi in alto a destra, poi «Aggiungi alla schermata Home».');
		if (d.android) return installEv ? V('Tocca «Installa» qui sotto: l\'icona comparirà tra le tue app.', 'Toccate «Installa» qui sotto: l\'icona comparirà tra le vostre app.') : V('Tocca', 'Toccate') + (d.samsung ? ' il menu ≡ in basso, poi «Aggiungi pagina a» e «Schermata Home».' : ' i tre puntini ⋮ in alto a destra, poi «Installa app» o «Aggiungi a schermata Home».');
		if (desk()) {
			var ua = navigator.userAgent || '';
			if (/Firefox\//.test(ua)) return V('Firefox non installa app: aprila con Chrome, Edge o Safari e installala da lì.', 'Firefox non installa app: apritela con Chrome, Edge o Safari e installatela da lì.');
			if (/Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome|Chromium|Edg\//.test(ua)) return V('In Safari apri il menu File e scegli', 'In Safari aprite il menu File e scegliete') + ' «Aggiungi al Dock»: si apre in una finestra sua, come un programma.';
			return installEv ? V('Premi', 'Premete') + ' «Installa»: si apre in una finestra sua, come un programma, con l\'icona nel Dock o nella barra delle applicazioni.' : V('Nella barra degli indirizzi premi l\'icona Installa, oppure dal menu ⋮ del browser scegli «Installa…».', 'Nella barra degli indirizzi premete l\'icona Installa, oppure dal menu ⋮ del browser scegliete «Installa…».');
		}
		return V('Dal menu del browser scegli', 'Dal menu del browser scegliete') + ' «Installa app» o «Aggiungi a schermata Home».';
	}
	function desk() { return !!(window.matchMedia && matchMedia('(min-width: 1024px) and (pointer: fine)').matches); }
	function suDisp() { return desk() ? 'su questo computer' : 'su questo telefono'; }
	function btnInstalla(after) {
		if (!installEv || device().app) return null;
		return h('button', { class: 'btn sm', onclick: function () { var e = installEv; installEv = null; e.prompt(); e.userChoice.then(function (r) { if (r && r.outcome === 'accepted') { lsSet('bop-home-ok', '1'); toast('App installata'); } if (after) after(); }); } }, ico('plus'), 'Installa');
	}
	/* ---------- notifiche dell'app ---------- */
	var NOT = { stato: '' }; // '' sconosciuto, 'on', 'off', 'negate', 'nonsupp', 'home' (iPhone: prima aggiungere alla Home)
	function notSupp() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && !!C.vapid && !!C.sw; }
	function chiaveVapid() { var b = C.vapid.replace(/-/g, '+').replace(/_/g, '/'); b += '===='.slice((b.length % 4) || 4); var r = atob(b), u = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); return u; }
	function notAggiorna(cb) {
		var d = device();
		if (!notSupp()) { NOT.stato = d.ios && !d.app ? 'home' : 'nonsupp'; if (cb) setTimeout(cb, 0); return; }
		if (Notification.permission === 'denied') { NOT.stato = 'negate'; if (cb) setTimeout(cb, 0); return; }
		navigator.serviceWorker.getRegistration('/').then(function (reg) { return reg ? reg.pushManager.getSubscription() : null; }).then(function (sub) {
			NOT.stato = sub && Notification.permission === 'granted' ? 'on' : 'off';
			if (sub && !NOT.rinnovata) { NOT.rinnovata = true; api(OWNER ? '/admin/push' : '/dir/push', { sub: sub.toJSON() }).catch(function () {}); }
			if (cb) cb();
		}).catch(function () { NOT.stato = 'off'; if (cb) cb(); });
	}
	function notAttiva(btn) {
		if (!notSupp()) return;
		var perm = Notification.requestPermission(); // subito, dentro il tocco
		if (btn) btn.disabled = true;
		Promise.resolve(perm).then(function (p) {
			if (p !== 'granted') throw new Error(p === 'denied' ? V('Notifiche bloccate: riattivale dalle impostazioni del telefono.', 'Notifiche bloccate: riattivatele dalle impostazioni del telefono.') : 'Notifiche non attivate.');
			return navigator.serviceWorker.register(C.sw, { scope: '/' });
		}).then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
			return reg.pushManager.getSubscription().then(function (s) { return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chiaveVapid() }); });
		}).then(function (sub) { return api(OWNER ? '/admin/push' : '/dir/push', { sub: sub.toJSON(), prova: true }); })
		.then(function (r) { NOT.stato = 'on'; NOT.rinnovata = true; esitoProva(r); render(); })
		.catch(function (e) { if (btn) btn.disabled = false; toast(e.message || 'Notifiche non attivate', true); notAggiorna(render); });
	}
	function esitoProva(r) {
		var p = r && r.prova;
		if (!p || p === 'ok') toast('Notifiche attive: vi arriva una prova');
		else toast('Notifica di prova non partita (' + p + '). ' + V('Riprova tra poco.', 'Riprovate tra poco.'), true);
	}
	function notProva(btn) {
		btn.disabled = true;
		navigator.serviceWorker.getRegistration('/').then(function (reg) { return reg ? reg.pushManager.getSubscription() : null; }).then(function (sub) {
			if (!sub) { NOT.stato = 'off'; render(); return; }
			return api(OWNER ? '/admin/push' : '/dir/push', { sub: sub.toJSON(), prova: true }).then(function (r) { btn.disabled = false; esitoProva(r); });
		}).catch(function (e) { btn.disabled = false; toast(e.message, true); });
	}
	function notDisattiva(btn) {
		btn.disabled = true;
		navigator.serviceWorker.getRegistration('/').then(function (reg) { return reg ? reg.pushManager.getSubscription() : null; }).then(function (sub) {
			if (!sub) return;
			return api(OWNER ? '/admin/push' : '/dir/push', { sub: sub.toJSON(), off: true }).then(function () { return sub.unsubscribe(); });
		}).then(function () { NOT.stato = 'off'; toast('Notifiche disattivate'); render(); }).catch(function (e) { btn.disabled = false; toast(e.message, true); });
	}
	function cardNotifiche(sempre) {
		if (!NOT.stato) { notAggiorna(function () { if (NOT.stato !== 'nonsupp') render(); }); return null; }
		if (NOT.stato === 'nonsupp' || (NOT.stato === 'on' && !sempre)) return null;
		var txt = {
			off: (OWNER ? 'Ricevi ogni nuovo ordine, modifica e annullamento ' : 'Ricevete conferme, liste nominativi e messaggi ') + suDisp() + '.',
			on: 'Attive ' + suDisp() + '. Per riceverle anche su un altro dispositivo, ' + V('attivale lì.', 'attivatele lì.'),
			negate: V('Le hai bloccate: riattivale', 'Le avete bloccate: riattivatele') + (desk() ? ' dal lucchetto accanto all\'indirizzo, alla voce Notifiche.' : ' dalle impostazioni del telefono, alla voce notifiche del browser.'),
			home: V('Su iPhone prima aggiungi l\'app alla schermata Home, poi aprila da lì e attiva le notifiche.', 'Su iPhone prima aggiungete l\'app alla schermata Home, poi apritela da lì e attivate le notifiche.')
		}[NOT.stato];
		return h('div', { class: 'bop-hlist bop-notif' + (NOT.stato === 'on' ? ' on' : '') },
			h('div', null, h('b', { text: NOT.stato === 'on' ? 'Notifiche attive' : 'Notifiche' }), h('span', { text: txt })),
			NOT.stato === 'off' ? h('button', { class: 'btn sm', onclick: function (e) { notAttiva(e.currentTarget); } }, ico('bell'), 'Attiva') :
			NOT.stato === 'on' && sempre ? h('div', { class: 'not-az' }, h('button', { class: 'btn sm', onclick: function (e) { notProva(e.currentTarget); } }, ico('bell'), 'Prova'), h('button', { class: 'btn sm quiet', onclick: function (e) { notDisattiva(e.currentTarget); } }, 'Disattiva')) : null);
	}
	function guidaKey() { return OWNER ? 'bop-guida-regia' : 'bop-guida-' + (C.k ? String(C.k).slice(0, 10) : 'area'); }
	function guida() {
		if (document.querySelector('.bop-guida')) return;
		var st = S.data.struttura || {}, banq = st.tipo === 'banqueting';
		var P2 = OWNER ? [
			['home', 'Benvenuto', 'Qui arrivano gli ordini di tutte le strutture. Quest\'area è visibile solo al team, con il tuo accesso al gestionale.'],
			['list', 'Gli ordini', 'In alto il prossimo servizio con le unità totali, sotto i giorni in arrivo. I filtri mostrano cosa è da confermare e quali liste sono da inviare.'],
			['check', 'Confermare', 'Apri un ordine e confermalo, oppure segnala che non siamo disponibili: la struttura lo vede subito. Il bollino rosso 48H indica un ordine arrivato con meno di 48 ore di anticipo.'],
			['grip', 'Liste nominativi', 'Compila i nomi per ogni ordine. Da «Liste della giornata» li sposti tra le strutture trascinandoli. Dopo l\'invio vedi quando la struttura ha aperto la lista.'],
			['build', 'Strutture e link', 'Ogni struttura ha un link segreto, valido solo per lei. Da Strutture lo copi, lo rigeneri o lo sospendi: il vecchio link smette subito di funzionare.'],
			['grid', 'Come un\'app', testoHome()]
		] : [
			['home', 'Benvenuti', 'Questa è l\'area riservata di ' + st.nome + ' per ordinare il nostro staff. Il link è solo vostro: tenetelo per voi.'],
			['plus', 'Nuovo ordine', 'Toccate + in basso, scegliete il giorno e aggiungete ' + (banq ? 'pranzo o cena, l\'orario di arrivo e le persone.' : st.modulo === 'ruoli' ? 'i turni con orari e ruoli.' : 'i turni con orari e persone.') + ' Controllate il riepilogo e inviate.'],
			['bell', 'Conferme e avvisi', 'Ogni ordine vi viene confermato da noi. La campanella in alto vi avvisa di conferme, messaggi e modifiche: attivate le notifiche per riceverle anche sul telefono.'],
			['list', 'Lista nominativi', 'Prima del servizio vi mandiamo i nomi. Un puntino bianco vicino alla data vi dice che la lista è arrivata: potete copiarla come testo.'],
			['edit', 'Modifiche', 'Potete modificare o annullare un ordine fino al giorno del servizio. Con meno di 48 ore di anticipo, chiamateci.'],
			['grid', 'Come un\'app', testoHome()]
		];
		var i = 0, track = h('div', { class: 'gd-track' }), dots = h('div', { class: 'gd-dots' });
		P2.forEach(function (x, k) {
			add(track, h('section', { class: 'gd-slide', 'aria-label': (k + 1) + ' di ' + P2.length },
				h('div', { class: 'gd-ico' }, ico(x[0])), h('span', { class: 't-label', text: (k + 1) + ' · ' + P2.length }), h('h2', { class: 't-title', text: x[1] }), h('p', { text: x[2] }),
				k === P2.length - 1 ? h('div', { style: 'margin-top:24px' }, btnInstalla()) : null));
			add(dots, h('i'));
		});
		var next = h('button', { class: 'btn wide' }), skip = h('button', { class: 'gd-skip', text: 'Salta' });
		function fine() { lsSet(guidaKey(), '1'); el.classList.add('out'); setTimeout(function () { el.remove(); document.documentElement.style.overflow = ''; }, 260); }
		function upd() { [].forEach.call(dots.children, function (d, k) { d.className = k === i ? 'on' : ''; }); next.textContent = i === P2.length - 1 ? 'Inizia' : 'Avanti'; skip.style.visibility = i === P2.length - 1 ? 'hidden' : ''; }
		function vai(k) { i = Math.max(0, Math.min(P2.length - 1, k)); track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' }); upd(); }
		next.onclick = function () { if (i === P2.length - 1) fine(); else vai(i + 1); };
		skip.onclick = fine;
		var tm; track.addEventListener('scroll', function () { clearTimeout(tm); tm = setTimeout(function () { var k = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); if (k !== i) { i = k; upd(); } }, 60); }, { passive: true });
		var el = h('div', { class: 'bop-guida bop', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Guida' },
			h('div', { class: 'gd-top' }, h('img', { src: C.logo, alt: 'Boffa Eventi' }), skip), track, h('div', { class: 'gd-foot' }, dots, next));
		el.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') vai(i + 1); else if (e.key === 'ArrowLeft') vai(i - 1); else if (e.key === 'Escape') fine(); });
		document.body.appendChild(el); document.documentElement.style.overflow = 'hidden'; upd(); next.focus();
	}
	function navBtn(n) { return h('button', { class: S.view === n[0] || (n[0] === 'riepilogo' && S.view === 'tabella') ? 'on' : '', onclick: function () { go(n[0]); } }, ico(n[2]), n[1]); }

	function head(label, title, right) {
		return h('div', { class: 'bop-head', style: right ? 'display:flex;justify-content:space-between;align-items:flex-end;gap:12px' : null },
			h('div', null, h('span', { class: 't-label', text: label }), h('h1', { class: 't-title', text: title })), right || null);
	}
	function sec(label, btn) {
		return h('div', { class: 'bop-sec' }, h('span', { class: 't-label', text: label }), btn || null);
	}
	function kpi(label, num, small, alert, onclick) {
		return h(onclick ? 'button' : 'div', { class: 'bop-kpi' + (alert ? ' alert' : ''), style: onclick ? 'text-align:left' : null, onclick: onclick },
			h('span', { class: 't-label', text: label }), h('span', { class: 't-num', text: num }), small ? h('small', { text: small }) : null);
	}
	function empty(title, text, btn) {
		return h('div', { class: 'bop-empty' }, h('b', { text: title }), h('p', { text: text }), btn ? h('div', { style: 'margin-top:16px' }, btn) : null);
	}

	function rowOrdine(o, owner) {
		var d = dt(o.data), multi = o.turni.length > 1;
		var cls = 'bop-row' + (owner && tardivo(o) && o.data >= today() ? ' late' : '') + (attivo(o) ? '' : ' dimmed') + (owner && (o.stato === 'inviato' || o.modificato) && o.data >= today() ? ' flag' : '') + (!owner && ritardo(o) ? ' flag' : '');
		return h('button', { class: cls, onclick: function () { openOrdine(o.id); } },
			h('div', { class: 'bop-date' }, dotNew(!owner && listaNuova(o)), h('span', { text: GS[d.getDay()] }), h('b', { text: d.getDate() }), h('span', { text: MM[d.getMonth()].slice(0, 3) })),
			h('div', { class: 'body' },
				h('div', { class: 'top' }, h('span', { class: 'name' }, owner ? sig(o.struttura) : null, owner ? o.struttura : titoloOrdine(o)), badge(o)),
				h('div', { class: 'sub', text: (owner && o.evento ? o.evento + ' · ' : '') + (multi ? plur(o.turni.length, 'turno', 'turni') + ' · ' + fascia(o) : oraTurno(o.turni[0]) + (o.modulo === 'ruoli' ? '' : ' · ' + detTurno(o, o.turni[0]))) }),
				h('div', { class: 'sub2', text: [o.modulo === 'ruoli' && !multi ? detTurno(o, o.turni[0]) : null, multi || o.modulo === 'ruoli' ? 'Totale ' + plur(o.unita, 'persona', 'persone') : null, o.modificato ? (ultimaModifica(o) ? 'Modificato ' + quando(ultimaModifica(o).ts) : 'Modificato dal direttore') : null, owner && tardivo(o) ? testoPreavviso(o) : null, !owner && o.squadraInviata ? (listaNuova(o) ? 'Lista nuova' : 'Lista arrivata') : null].filter(Boolean).join(' · ') || ' ' })
			));
	}
	function listByDay(list, owner) {
		var out = [], cur = null;
		list.forEach(function (o) {
			if (o.data !== cur) { cur = o.data; var r = relDay(o.data); out.push(h('div', { class: 'bop-day' }, h('span', { class: 't-label', text: (r ? r + ' · ' : '') + dayLong(o.data) }))); }
			out.push(rowOrdine(o, owner));
		});
		return h('div', { class: 'bop-list' }, out);
	}

	/* ---------- direttore: panoramica ---------- */

	function vHome() {
		var L = S.data.ordini, t = today(), ym = t.slice(0, 7);
		var next = L.filter(function (o) { return o.data >= t && attivo(o); });
		var late = L.filter(ritardo);
		var mese = L.filter(function (o) { return o.data.slice(0, 7) === ym && attivo(o); });
		var wrap = h('div');
		add(wrap, head('Oggi · ' + dayLong(t), 'Panoramica'));
		late.forEach(function (o) {
			add(wrap, h('button', { class: 'bop-banner', onclick: function () { openChiusura(o.id); } }, ico('clock'),
				h('div', null, h('b', { text: 'Servizio da chiudere' }), h('span', { text: dayLong(o.data) + ' · indicate presenti e orari reali' })), ico('next')));
		});
		var sel = S.homeSel && S.homeSel.slice(0, 7) >= ym.slice(0, 7) ? S.homeSel : null;
		var n = sel ? (L.filter(function (o) { return o.data === sel && attivo(o); })[0] || L.filter(function (o) { return o.data === sel; })[0]) : next[0];
		var lab = sel ? (sel === t ? 'Oggi' : sel < t ? 'Servizio svolto' : 'Servizio del giorno') : 'Prossimo servizio';
		function labG(d) { var r0 = relDay(d); return (d === t ? 'Oggi' : d < t ? 'Servizio svolto' : (r0 || lab)) + ' · ' + giornoSett(d); }
		if (n) {
			var r = relDay(n.data);
			add(wrap, h('button', { class: 'bop-hero', style: 'width:100%;text-align:left', onclick: function () { openOrdine(n.id); } },
				h('span', { class: 't-label', text: labG(n.data) }), badge(n),
				h('p', { class: 't-big', text: giornoMese(n.data) }),
				h('p', { class: 'meta', text: titoloOrdine(n) + ' · ' + fascia(n) }),
				h('div', { class: 'row' },
					h('div', null, h('b', { text: n.unita }), h('span', { text: 'Persone' })),
					h('div', null, h('b', { text: n.turni.length }), h('span', { text: n.turni.length === 1 ? 'Turno' : 'Turni' })),
					h('div', null, h('b', { text: n.turni[0].inizio }), h('span', { text: n.turni[0].pasto ? 'Arrivo' : 'Inizio' })))));
			if (n.squadraInviata && n.squadra) add(wrap, h('div', { class: 'bop-hlist' + (listaNuova(n) ? ' new' : '') },
				h('div', null, h('b', null, 'Lista nominativi', dotNew(listaNuova(n))), h('span', { text: (listaNuova(n) ? 'Nuova · ' : 'Arrivata · ') + (n.squadra || []).reduce(function (a, l) { return a + l.filter(function (x) { return (x || '').trim(); }).length; }, 0) + ' nomi · ' + quando(n.squadraInviata) })),
				h('button', { class: 'btn sm', onclick: function () { copy(testoLista(n, n.squadra, true), 'Lista copiata: incollatela dove volete'); listaVista(n); render(); } }, ico('copy'), 'Copia lista'),
				h('button', { class: 'btn sm quiet', onclick: function () { openOrdine(n.id); } }, 'Apri')));
		} else {
			var canNew = !sel || sel >= t;
			add(wrap, h('div', { class: 'bop-hero empty' }, h('span', { class: 't-label', text: sel ? (sel < t ? 'Giorno passato · ' + giornoSett(sel) : labG(sel)) : lab }), h('p', { class: 't-big', text: sel ? giornoMese(sel) : 'Nessun servizio' }),
				h('p', { class: 'meta', text: sel ? 'Nessun ordine per questo giorno.' : 'Non ci sono ordini in programma.' }),
				canNew ? h('div', { style: 'margin-top:16px' }, h('button', { class: 'btn', onclick: function () { openWiz(null, sel ? { giorni: [sel] } : undefined); } }, ico('plus'), 'Nuovo ordine')) : null));
		}
		add(wrap, weekScroller(t, sel, function (d) { S.homeSel = (S.homeSel === d) ? null : d; S.swap = true; render(); }));
		add(wrap, sec(monthLabel(ym)));
		add(wrap, h('div', { class: 'bop-kpis', style: 'margin-top:0' },
			kpi('In attesa', L.filter(function (o) { return o.stato === 'inviato' && o.data >= t; }).length, 'da confermare'),
			kpi('Persone', mese.reduce(function (s, o) { return s + o.unita; }, 0), 'ordinate nel mese'),
			kpi('Ordini', mese.length, plur(mese.reduce(function (s, o) { return s + o.turni.length; }, 0), 'turno', 'turni')),
			kpi('Confermati', L.filter(function (o) { return o.data >= t && (o.stato === 'confermato' || o.stato === 'pronto'); }).length, 'in programma', false, function () { S.filtro = 'prossimi'; go('ordini'); })));
		var rest = next.slice(1, 6);
		add(wrap, sec('In programma', next.length > 1 ? h('button', { onclick: function () { S.filtro = 'prossimi'; go('ordini'); }, text: 'Tutti' }) : null));
		add(wrap, rest.length ? h('div', { class: 'bop-list' }, rest.map(function (o) { return rowOrdine(o, false); }))
			: empty('Nient\'altro in programma', next.length ? 'Il prossimo servizio è quello in alto.' : 'Create un ordine: lo riceviamo subito.'));
		var app = device().app;
		var cn = cardNotifiche(false); if (cn) { cn.style.marginTop = '24px'; add(wrap, cn); }
		add(wrap, h('button', { class: 'gd-again', onclick: guida }, 'Rivedi la guida'));
		if (C.esci) add(wrap, h('button', { class: 'gd-again', onclick: C.esci }, 'Esci'));
		if (!app && !lsGet('bop-home-ok')) {
			add(wrap, h('div', { class: 'bop-hlist', style: 'margin-top:24px' },
				h('div', null, h('b', { text: V('Usala come app', 'Usatela come app') }), h('span', { text: testoHome() })),
				btnInstalla(function () { render(); }),
				h('button', { class: 'btn sm quiet', onclick: function (e) { lsSet('bop-home-ok', '1'); e.currentTarget.parentNode.remove(); } }, 'Fatto')));
		}
		return wrap;
	}

	/* ---------- direttore: ordini ---------- */

	function vOrdini() {
		var L = S.data.ordini, t = today(), f = S.filtro;
		var list = f === 'prossimi' ? L.filter(function (o) { return o.data >= t && o.stato !== 'annullato'; })
			: f === 'passati' ? L.filter(function (o) { return o.data < t && o.stato !== 'annullato'; }).reverse()
			: L.filter(function (o) { return o.stato === 'annullato'; }).reverse();
		var wrap = h('div');
		add(wrap, head(S.data.struttura.nome, 'Ordini'));
		add(wrap, h('div', { class: 'bop-seg' }, [['prossimi', 'Prossimi'], ['passati', 'Passati'], ['annullati', 'Annullati']].map(function (x) {
			return h('button', { class: f === x[0] ? 'on' : '', onclick: function () { S.filtro = x[0]; render(); } }, x[1]);
		})));
		add(wrap, list.length ? listByDay(list, false) : empty('Nessun ordine', f === 'prossimi' ? 'Non ci sono ordini in programma.' : 'Qui compariranno gli ordini ' + (f === 'passati' ? 'già svolti.' : 'annullati.'),
			f === 'prossimi' ? h('button', { class: 'btn', onclick: function () { openWiz(); } }, ico('plus'), 'Nuovo ordine') : null));
		return wrap;
	}

	/* ---------- calendario ---------- */

	function lunedi(s) { var d = dt(s), g = (d.getDay() + 6) % 7; return addDays(s, -g); }
	function delGiorno(d) {
		return S.data.ordini.filter(function (o) { return o.data === d && o.stato !== 'annullato' && (!OWNER || !S.fStr || o.strutturaId === S.fStr); });
	}
	function cellInfo(d) {
		var l = delGiorno(d), act = l.filter(attivo);
		return { n: l.length, pers: act.reduce(function (a, o) { return a + o.unita; }, 0), wait: l.some(function (o) { return o.stato === 'inviato' || o.modificato; }), late: l.some(ritardo) };
	}
	/* riquadro bianco della regia: il giorno scelto (domani di default) con unità, strutture e cosa manca */
	function regiaHero(t, dom) {
		var d = S.regSel || dom, r = relDay(d);
		var l = delGiorno(d).filter(function (o) { return o.stato !== 'annullato'; }).sort(function (a, b) { return a.struttura.localeCompare(b.struttura); });
		var act = l.filter(attivo), tot = act.reduce(function (a, o) { return a + o.unita; }, 0);
		var daConf = l.filter(function (o) { return o.stato === 'inviato' || o.modificato; }).length;
		var liste = act.filter(function (o) { return (o.stato === 'confermato' || o.stato === 'pronto') && (!o.squadraInviata || listaCambiata(o)); }).length;
		var lab = d === t ? 'Oggi' : d < t ? 'Giorno passato' : (r || 'Giorno selezionato');
		if (!l.length) {
			return h('div', { class: 'bop-hero empty' }, h('span', { class: 't-label', text: lab + ' · ' + giornoSett(d) }), h('p', { class: 't-big', text: giornoMese(d) }),
				h('p', { class: 'meta', text: 'Nessun ordine per questo giorno.' }),
				d >= t ? h('div', { style: 'margin-top:16px' }, h('button', { class: 'btn', onclick: function () { openWiz(null, { giorni: [d] }); } }, ico('plus'), 'Nuovo ordine')) : null);
		}
		function st(o) {
			if (o.stato === 'nondisp') return 'Negato';
			if (o.stato === 'inviato') return 'Da confermare';
			if (o.modificato) return 'Modificato';
			if (o.squadraInviata && !listaCambiata(o)) return o.squadraVista >= o.squadraInviata ? 'Lista vista' : 'Lista inviata';
			return 'Lista da fare';
		}
		var todo = [daConf ? plur(daConf, 'da confermare', 'da confermare') : null, liste ? plur(liste, 'lista da inviare', 'liste da inviare') : null].filter(Boolean);
		return h('button', { class: 'bop-hero rh', style: 'width:100%;text-align:left', onclick: function () { openGiorno(d); } },
			h('span', { class: 't-label', text: lab + ' · ' + giornoSett(d) }),
			h('div', { class: 'rh-top' }, h('p', { class: 't-big', text: giornoMese(d) }), h('div', { class: 'rh-u' }, h('b', { text: tot }), h('span', { text: 'unità' }))),
			h('p', { class: 'meta', text: todo.length ? todo.join(' · ') : 'Tutto pronto: confermato e liste inviate' }),
			h('div', { class: 'rh-list' }, l.map(function (o) {
				return h('div', { class: 'rh-row' + (o.stato === 'inviato' || o.modificato ? ' warn' : '') + (tardivo(o) ? ' late' : '') }, h('span', { class: 'nm' }, o.struttura, tardivo(o) ? h('i', { class: 'rh-late', title: testoPreavviso(o), text: '48h' }) : null), h('span', { class: 'st' + (/^(Da confermare|Modificato|Lista da fare)$/.test(st(o)) ? ' tu' : ''), text: st(o) }), h('b', { text: o.stato === 'nondisp' ? '–' : o.unita }));
			})),
			h('span', { class: 'rh-go' }, 'Apri giornata', ico('next')));
	}
	/* fila dei giorni scorrevole: settimane a pagine, swipe o frecce */
	function weekScroller(t, sel, pick) {
		var PRIMA = 2, DOPO = 10, base = lunedi(t);
		if (S.homeWk == null) S.homeWk = PRIMA;
		var lab = h('span', { class: 't-label' });
		function rng(i) { var m = addDays(base, (i - PRIMA) * 7), e = addDays(m, 6), a = dt(m), b = dt(e);
			var g = dt(addDays(m, 3)); // il mese del giovedì è il mese della settimana
			return cap(MM[g.getMonth()]) + (g.getFullYear() !== dt(t).getFullYear() ? ' ' + g.getFullYear() : ''); }
		var track = h('div', { class: 'bop-wscroll', tabindex: '0', 'aria-label': V('Giorni, scorri per cambiare settimana', 'Giorni, scorrete per cambiare settimana') });
		for (var i = 0; i < PRIMA + DOPO + 1; i++) {
			var pg = weekStrip(t, sel, pick, addDays(base, (i - PRIMA) * 7)); pg.classList.add('pg'); add(track, pg);
		}
		var prev = h('button', { class: 'wk-arr', 'aria-label': 'Settimana precedente', onclick: function () { go2(S.homeWk - 1); } }, ico('back'));
		var next = h('button', { class: 'wk-arr', 'aria-label': 'Settimana successiva', onclick: function () { go2(S.homeWk + 1); } }, ico('next'));
		function upd() { lab.textContent = rng(S.homeWk); prev.disabled = S.homeWk <= 0; next.disabled = S.homeWk >= PRIMA + DOPO; }
		function go2(i, inst) { i = Math.max(0, Math.min(PRIMA + DOPO, i)); S.homeWk = i; upd(); track.scrollTo({ left: i * track.clientWidth, behavior: inst ? 'auto' : 'smooth' }); }
		var tm; track.addEventListener('scroll', function () { clearTimeout(tm); tm = setTimeout(function () { var i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); if (i !== S.homeWk) { S.homeWk = i; upd(); } }, 80); }, { passive: true });
		track.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') { e.preventDefault(); go2(S.homeWk - 1); } else if (e.key === 'ArrowRight') { e.preventDefault(); go2(S.homeWk + 1); } });
		upd();
		requestAnimationFrame(function () { go2(S.homeWk, true); });
		if (window.ResizeObserver) new ResizeObserver(function () { track.scrollLeft = S.homeWk * track.clientWidth; }).observe(track);
		var box = h('div', { class: 'bop-wbox' },
			h('div', { class: 'bop-sec' }, lab, h('div', { class: 'wk-nav' }, prev, next)),
			track);
		return box;
	}
	function weekStrip(t, sel, pick, from) {
		var m = from || lunedi(t);
		return h('div', { class: 'bop-week' }, [0, 1, 2, 3, 4, 5, 6].map(function (i) {
			var d = addDays(m, i), D = dt(d), c = cellInfo(d);
			return h('button', { class: 'wd' + (d === t ? ' today' : '') + (c.n ? ' has' : '') + (d < t ? ' past' : '') + (sel === d ? ' sel' : ''), 'aria-pressed': sel === d ? 'true' : 'false', onclick: function () { if (pick) pick(d); else { S.calSel = d; S.calM = d.slice(0, 7); go('cal'); } } },
				dotNew(giornoNuovo(d)), h('span', { text: GS[D.getDay()] }), h('b', { text: D.getDate() }), h('small', null, c.n ? c.pers : '–', c.n ? h('em', { text: OWNER ? ' unità' : ' pers.' }) : null));
		}));
	}
	function vCal() {
		var t = today();
		if (!S.calSel) S.calSel = t;
		if (!S.calM) S.calM = S.calSel.slice(0, 7);
		var p = S.calM.split('-').map(Number);
		function shift(n) { var d = new Date(p[0], p[1] - 1 + n, 1); S.calM = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); render(); }
		var wrap = h('div');
		add(wrap, head(OWNER ? 'Tutte le strutture' : S.data.struttura.nome, 'Calendario'));
		if (OWNER && strTutte().length > 1) {
			add(wrap, h('select', { class: 'inp', style: 'margin:0 0 14px', onchange: function (e) { S.fStr = e.target.value; render(); } },
				h('option', { value: '', text: 'Tutte le strutture' }), strTutte().map(function (s) { return h('option', { value: s.id, selected: S.fStr === s.id, text: s.nome }); })));
		}
		add(wrap, h('div', { class: 'bop-month' }, h('button', { 'aria-label': 'Mese precedente', onclick: function () { shift(-1); } }, ico('back')),
			h('b', { text: monthLabel(S.calM) }), h('button', { 'aria-label': 'Mese successivo', onclick: function () { shift(1); } }, ico('next'))));
		var first = S.calM + '-01', start = lunedi(first);
		var grid = h('div', { class: 'bop-cal' }, ['L', 'M', 'M', 'G', 'V', 'S', 'D'].map(function (x) { return h('span', { class: 'wh', text: x }); }));
		for (var i = 0; i < 42; i++) {
			var d = addDays(start, i);
			if (i >= 35 && d.slice(0, 7) !== S.calM) break;
			(function (d) {
				var c = cellInfo(d), out = d.slice(0, 7) !== S.calM;
				add(grid, h('button', { class: 'cd' + (out ? ' out' : '') + (d === t ? ' today' : '') + (d === S.calSel ? ' sel' : '') + (c.n ? ' has' : '') + (d < t ? ' past' : '') + (c.wait && OWNER ? ' wait' : '') + (c.late ? ' late' : ''),
					'aria-label': dayLong(d) + (c.n ? ', ' + c.pers + ' persone' : ''), onclick: function () { S.calSel = d; if (out) S.calM = d.slice(0, 7); render(); if (OWNER && c.n) openGiorno(d); } },
					dotNew(giornoNuovo(d)), h('b', { text: dt(d).getDate() }), c.n ? h('small', { text: c.pers }) : h('small', { text: '\u00a0' })));
			})(d);
		}
		add(wrap, grid);
		add(wrap, h('p', { class: 'dim', style: 'font-size:12.5px;margin:10px 0 0', text: 'Il numero sotto il giorno indica le persone ordinate.' + (OWNER ? ' Bordo tratteggiato: ordini da confermare.' : '') }));
		var sel = S.calSel, L = delGiorno(sel);
		var r = relDay(sel);
		add(wrap, sec((r ? r + ' · ' : '') + dayLong(sel)));
		if (L.length) add(wrap, h('div', { class: 'bop-list' }, L.map(function (o) { return rowOrdine(o, OWNER); })));
		else add(wrap, h('div', { class: 'bop-empty', style: 'padding:22px 16px' }, h('p', { text: 'Nessun ordine per questo giorno.' })));
		if (sel >= t || OWNER) add(wrap, h('button', { class: 'bop-add', onclick: function () { openWiz(null, { giorni: [sel] }); } }, ico('plus'), L.length ? 'Altro ordine per questo giorno' : 'Ordina per questo giorno'));
		return wrap;
	}

	/* ---------- riepilogo mensile (direttore e regia) ---------- */

	function monthNav() {
		var p = S.mese.split('-').map(Number);
		function shift(n) { var d = new Date(p[0], p[1] - 1 + n, 1); S.mese = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); render(); }
		return h('div', { class: 'bop-month' }, h('button', { 'aria-label': 'Mese precedente', onclick: function () { shift(-1); } }, ico('back')), h('b', { text: monthLabel(S.mese) }), h('button', { 'aria-label': 'Mese successivo', onclick: function () { shift(1); } }, ico('next')));
	}
	function vRiepilogo() {
		var all = S.data.ordini.filter(function (o) { return o.data.slice(0, 7) === S.mese && attivo(o); });
		var strs = strTutte();
		var L = OWNER && S.rStr ? all.filter(function (o) { return o.strutturaId === S.rStr; }) : all;
		var tot = { ord: L.length, turni: 0, pers: 0, pres: 0, ore: 0, oreR: 0, chiusi: 0 };
		L.forEach(function (o) { tot.turni += o.turni.length; tot.pers += o.unita; tot.ore += oreOrdine(o); if (o.chiusura) { tot.chiusi++; tot.pres += presenti(o); tot.oreR += oreReali(o); } });
		var wrap = h('div');
		add(wrap, head(OWNER ? 'Tutte le strutture' : S.data.struttura.nome, 'Riepilogo', OWNER && isAdm() ? h('button', { class: 'btn sm quiet', onclick: function () { go('tabella'); } }, ico('grid'), 'Tabella') : null));
		add(wrap, monthNav());
		if (OWNER && strs.length > 1) {
			add(wrap, h('div', { class: 'bop-chips wrap' }, h('button', { class: 'bop-chip' + (!S.rStr ? ' on' : ''), onclick: function () { S.rStr = ''; render(); } }, 'Tutte'),
				strs.map(function (s) { return h('button', { class: 'bop-chip' + (S.rStr === s.id ? ' on' : ''), onclick: function () { S.rStr = s.id; render(); } }, s.nome); })));
		}
		add(wrap, h('div', { class: 'bop-kpis k3', style: 'margin-top:0' },
			kpi('Ordini', tot.ord, plur(tot.turni, 'turno', 'turni')),
			kpi('Persone', tot.pers, 'ordinate'),
			kpi('Giorni', giorniDi(L).length, 'con ordini')));
		if (!L.length) { add(wrap, h('div', { style: 'margin-top:16px' }, empty('Nessun servizio', 'Nessun ordine in ' + monthLabel(S.mese).toLowerCase() + '.'))); return wrap; }

		if (OWNER && !S.rStr) {
			/* per la fattura: per ogni struttura servizi, unità, presenti e ore (quelle reali se il servizio è chiuso, altrimenti le previste) */
			var fx = fatturaMese(all, strs);
			add(wrap, sec('Per la fattura', isAdm() ? h('button', { onclick: function () { scaricaFattura(fx); } }, 'Excel') : null));
			add(wrap, h('div', { class: 'bop-card bop-scroll' }, table(['Struttura', 'Servizi', 'Unità', 'Presenti', 'Ore'], fx.righe.map(function (r) { return [r.nome, r.servizi, r.unita, r.presenti || '–', r.ore ? fmtOre(r.ore) : '–']; }),
				['Totale', fx.tot.servizi, fx.tot.unita, fx.tot.presenti || '–', fx.tot.ore ? fmtOre(fx.tot.ore) : '–'])));
			if (fx.aperti) add(wrap, h('p', { class: 'soft', style: 'font-size:13.5px;margin:-6px 0 18px', text: plur(fx.aperti, 'servizio non ancora chiuso', 'servizi non ancora chiusi') + ': per questi contano le ore previste, dove ci sono.' }));
		}
		add(wrap, sec('Per giorno'));
		var drows = L.map(function (o) {
			return [dayShort(o.data) + (OWNER && !S.rStr ? ' · ' + o.struttura : ''), o.turni.length, o.unita];
		});
		add(wrap, h('div', { class: 'bop-card bop-scroll' }, table(['Giorno', 'Turni', 'Unità'], drows, null)));
		add(wrap, h('div', { class: 'bop-actions' }, h('button', { class: 'btn ghost', onclick: function () {
			var txt = ['Riepilogo ' + monthLabel(S.mese) + (OWNER ? (S.rStr ? ' · ' + L[0].struttura : '') : ' · ' + S.data.struttura.nome),
				'Ordini: ' + tot.ord + ' · Turni: ' + tot.turni + ' · Unità: ' + tot.pers,
				''].concat(drows.map(function (r) { return r[0] + ': ' + r[2] + ' unità'; })).join('\n');
			copy(txt, 'Riepilogo copiato');
		} }, ico('copy'), 'Copia riepilogo')));
		return wrap;
	}
	function oreFattura(o) { return o.chiusura ? oreReali(o) : oreOrdine(o); }
	function fatturaMese(all, strs) {
		var tot = { servizi: 0, unita: 0, presenti: 0, ore: 0 }, aperti = 0;
		var nomi = {}; strs.forEach(function (s) { nomi[s.id] = s.nome; });
		var gruppi = {};
		all.forEach(function (o) { var k = o.strutturaId === 'occ' ? 'occ:' + o.struttura : o.strutturaId; (gruppi[k] = gruppi[k] || { nome: nomi[o.strutturaId] || o.struttura, ordini: [] }).ordini.push(o); });
		var righe = Object.keys(gruppi).map(function (k) {
			var g = gruppi[k], r = { nome: g.nome, servizi: g.ordini.length, unita: 0, presenti: 0, ore: 0, ordini: g.ordini };
			g.ordini.forEach(function (o) { r.unita += o.unita; r.presenti += presenti(o); r.ore += oreFattura(o); if (!o.chiusura) aperti++; });
			tot.servizi += r.servizi; tot.unita += r.unita; tot.presenti += r.presenti; tot.ore += r.ore;
			return r;
		}).sort(function (a, b) { return a.nome.localeCompare(b.nome); });
		return { righe: righe, tot: tot, aperti: aperti };
	}
	function scaricaFattura(fx) {
		var q = function (v) { var x = String(v == null ? '' : v); return /[;"\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
		var n = function (x) { return String(Math.round(x * 100) / 100).replace('.', ','); };
		var L = [['Riepilogo per la fattura', monthLabel(S.mese)], [], ['Struttura', 'Servizi', 'Unità ordinate', 'Presenti', 'Ore']];
		fx.righe.forEach(function (r) { L.push([r.nome, r.servizi, r.unita, r.presenti, n(r.ore)]); });
		L.push(['Totale', fx.tot.servizi, fx.tot.unita, fx.tot.presenti, n(fx.tot.ore)], [], ['Dettaglio servizi'],
			['Data', 'Struttura', 'Evento', 'Turni', 'Unità ordinate', 'Presenti', 'Ore previste', 'Ore reali', 'Chiuso', 'N. ordine']);
		fx.righe.forEach(function (r) { r.ordini.forEach(function (o) {
			L.push([o.data, r.nome, o.evento || '', o.turni.map(turnoCorto).join(' / '), o.unita, o.chiusura ? presenti(o) : '', n(oreOrdine(o)), o.chiusura ? n(oreReali(o)) : '', o.chiusura ? 'sì' : 'no', o.numero]);
		}); });
		var blob = new Blob(['\ufeff' + L.map(function (r) { return r.map(q).join(';'); }).join('\n') + '\n'], { type: 'text/csv;charset=utf-8' });
		var a = h('a', { href: URL.createObjectURL(blob), download: 'boffa-fattura-' + S.mese + '.csv' });
		document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
		toast('Riepilogo per la fattura scaricato');
	}
	function table(hd, rows, foot) {
		return h('table', { class: 'bop-table' }, h('thead', null, h('tr', null, hd.map(function (x) { return h('th', { text: x }); }))),
			h('tbody', null, rows.map(function (r) { return h('tr', null, r.map(function (x) { return h('td', { text: x }); })); })),
			foot ? h('tfoot', null, h('tr', null, foot.map(function (x) { return h('td', { text: x }); }))) : null);
	}

	/* ---------- regia ---------- */

	function giorniDi(list) {
		var m = {}, out = [];
		list.forEach(function (o) { if (!m[o.data]) { m[o.data] = []; out.push(o.data); } m[o.data].push(o); });
		return out.map(function (d) { return { data: d, ordini: m[d].sort(function (a, b) { return a.struttura.localeCompare(b.struttura); }) }; });
	}
	function statoLista(o) {
		if (!(o.stato === 'confermato' || o.stato === 'pronto')) return o.stato === 'inviato' ? 'Lista dopo la conferma' : '';
		var n = nNomi(o);
		return 'Lista ' + n + ' di ' + o.unita + (o.squadraInviata ? (listaCambiata(o) ? ' · da reinviare' : ' · inviata, ' + vistaTxt(o)) : n ? ' · non inviata' : '');
	}
	function dayCard(g) {
		var act = g.ordini.filter(attivo), r = relDay(g.data);
		var tot = act.reduce(function (a, o) { return a + o.unita; }, 0);
		var wait = g.ordini.filter(function (o) { return o.stato === 'inviato' || o.modificato; }).length;
		var ready = false;
		var liste = act.filter(function (o) { return o.squadraInviata && !listaCambiata(o); }).length;
		S.openDays = S.openDays || {};
		var wrap = h('div', { class: 'bop-tl-day' + (S.openDays[g.data] ? ' open' : '') + (act.length ? '' : ' dimmed') });
		var state = wait ? h('span', { class: 'st wait', text: wait === 1 ? '1 da confermare' : wait + ' da confermare' })
			: ready ? h('span', { class: 'st ok', text: 'Tutto pronto' })
			: act.length ? h('span', { class: 'st', text: liste ? 'Liste inviate ' + liste + ' di ' + act.length : 'Confermato' }) : h('span', { class: 'st', text: 'Annullato' });
		var hd = h('button', { class: 'tl-hd', 'aria-expanded': S.openDays[g.data] ? 'true' : 'false', onclick: function () {
			var o = !wrap.classList.contains('open');
			wrap.classList.toggle('open', o); hd.setAttribute('aria-expanded', o ? 'true' : 'false'); S.openDays[g.data] = o;
		} },
			h('span', { class: 'tl-n' }, h('b', { text: tot }), h('small', { text: 'unità' })),
			h('span', { class: 'tl-main' },
				h('span', { class: 'tl-date' }, dayLong(g.data), r ? h('em', { text: r }) : null),
				h('span', { class: 'tl-sub' }, state, h('span', { class: 'tl-strs', text: g.ordini.map(function (o) { return o.struttura; }).join(' · ') }))),
			h('span', { class: 'chev' }, ico('next')));
		add(wrap, hd);
		var inner = h('div', { class: 'tl-inner' });
		g.ordini.forEach(function (o) {
			var canList = o.stato === 'confermato' || o.stato === 'pronto';
			add(inner, h('div', { class: 'bop-sc' + (attivo(o) ? '' : ' dimmed') },
				h('div', { class: 'sc-top' }, h('span', { class: 'sc-name', text: o.struttura }), h('span', { class: 'sc-u' }, h('b', { text: o.unita }), ' unità')),
				h('div', { class: 'sc-turni' }, o.turni.map(function (t) { return h('span', null, h('b', { text: turnoCorto(t) }), ' ' + (o.modulo === 'ruoli' ? detTurno(o, t) : plur(t.unita, 'unità', 'unità'))); })),
				h('div', { class: 'sc-state' }, badge(o), canList ? h('span', { class: 'sc-list', text: statoLista(o) }) : null),
				tagTardi(o),
				o.modificato && ultimaModifica(o) ? h('p', { class: 'sc-mod' }, ico('edit'), h('span', { text: ultimaModifica(o).testo + ' · ' + quando(ultimaModifica(o).ts) })) : null,
				h('div', { class: 'sc-act' },
					canList ? h('button', { class: 'btn sm', onclick: function () { openLista(o.id); } }, nNomi(o) ? 'Modifica lista' : 'Compila lista') : null,
					h('button', { class: 'btn sm ' + (canList ? 'ghost' : ''), onclick: function () { openOrdine(o.id); } }, o.stato === 'inviato' || o.modificato ? 'Conferma ordine' : 'Ordine'),
					nNomi(o) ? h('button', { class: 'btn sm quiet', 'aria-label': 'Copia lista di ' + o.struttura, onclick: function () { copy(testoLista(o, o.nominativi, true), 'Lista di ' + o.struttura + ' copiata'); } }, ico('copy'), 'Copia') : null)));
		});
		add(inner, h('button', { class: 'tl-more', onclick: function () { openGiorno(g.data); } }, 'Giornata completa', ico('next')));
		add(wrap, h('div', { class: 'tl-body' }, inner));
		return wrap;
	}
	function perMese(gg, desc) {
		var out = [], cur = null;
		gg.forEach(function (g) {
			var ym = g.data.slice(0, 7);
			if (ym !== cur) {
				cur = ym;
				var mm = gg.filter(function (x) { return x.data.slice(0, 7) === ym; });
				var u = mm.reduce(function (a, x) { return a + x.ordini.filter(attivo).reduce(function (b, o) { return b + o.unita; }, 0); }, 0);
				out.push(h('div', { class: 'bop-mese' }, h('b', { text: monthLabel(ym) }), h('span', { text: plur(mm.length, 'giorno', 'giorni') + ' · ' + u + ' unità' })));
			}
			out.push(dayCard(g));
		});
		return h('div', { class: 'bop-tl' }, out);
	}

	/* ---------- Oggi: tutto quello che aspetta te, in un posto solo ---------- */
	function oggiDaFare(t, dom, gest, chi) {
		var voci = [];
		var riga = function (icona, titolo, sotto, fn, forte) {
			voci.push(h('button', { class: 'bop-row od-it' + (forte ? ' flag' : ''), onclick: fn }, h('span', { class: 'od-ico' }, ico(icona)), h('div', { class: 'body' }, h('span', { class: 'name', text: titolo }), sotto ? h('span', { class: 'sub2', text: sotto }) : null), ico('next')));
		};
		if (gest.length) riga('bell', plur(gest.length, 'ordine da confermare', 'ordini da confermare'), gest.slice(0, 3).map(function (o) { return o.struttura; }).join(' · '), function () { S.filtro = 'gestire'; render(); }, true);
		if (chi.length) riga('list', plur(chi.length, 'lista da inviare', 'liste da inviare'), chi.slice(0, 3).map(function (o) { return o.struttura + ' ' + giornoBreve(o.data); }).join(' · '), function () { S.filtro = 'chiusure'; render(); }, false);
		var domani = S.data.ordini.filter(function (o) { return o.data === dom && attivo(o); });
		var au = (S.data.giornate || {})[dom];
		if (domani.length && !(au && au.autisti && au.autisti.length)) riga('cal', 'Chi guida domani', 'Non l\'hai ancora segnato nella giornata', function () { openGiorno(dom); }, false);
		var nol = S.data.noleggio || [];
		var mz = function (id) { return function () { location.href = '/magazzino/?ev=' + encodeURIComponent(id); }; };
		nol.forEach(function (e) {
			var dove = e.luogo ? ' · ' + e.luogo : '';
			if (e.stato === 'prenotato' && (e.dal === t || e.dal === dom)) riga('grid', 'Consegna ' + (e.dal === t ? 'oggi' : 'domani') + ': ' + e.nome, 'Noleggio' + dove, mz(e.id), e.dal === t);
			else if (e.stato === 'prenotato' && e.dal < t) riga('grid', e.nome + ': segna se è uscito', 'Consegna prevista ' + giornoBreve(e.dal) + dove, mz(e.id), true);
			if (e.al === t || e.al === dom) riga('grid', 'Ritiro ' + (e.al === t ? 'oggi' : 'domani') + ': ' + e.nome, 'Noleggio' + dove, mz(e.id), false);
			else if (e.stato === 'uscito' && e.al < t) riga('grid', e.nome + ': rientro da segnare', 'Ritiro previsto ' + giornoBreve(e.al) + dove, mz(e.id), true);
		});
		var box = h('section', { class: 'bop-oggi' }, h('div', { class: 'bop-sec' }, h('span', { class: 't-label', text: voci.length ? 'Da fare' : 'Da fare · tutto in ordine' })));
		if (voci.length) add(box, h('div', { class: 'bop-list' }, voci));
		return box;
	}
	function giornoBreve(d) { var x = dt(d); return x.getDate() + ' ' + MM[x.getMonth()].slice(0, 3); }

	function vRegia() {
		var L = S.data.ordini, t = today(), dom = addDays(t, 1), w7 = addDays(t, 8), f = S.filtro;
		var strs = S.data.strutture;
		if (['giorni', 'gestire', 'chiusure', 'passati', 'annullati'].indexOf(f) < 0) f = S.filtro = 'giorni';
		var byStr = function (o) { return !S.fStr || o.strutturaId === S.fStr; };
		var fut = L.filter(function (o) { return o.data >= dom && o.stato !== 'annullato' && byStr(o); });
		var gest = L.filter(function (o) { return o.data >= t && (o.stato === 'inviato' || o.modificato) && byStr(o); });
		var sett = fut.filter(function (o) { return o.data < w7 && attivo(o); });
		var chi = L.filter(function (o) { return o.data >= dom && (o.stato === 'confermato' || o.stato === 'pronto') && (!o.squadraInviata || listaCambiata(o)) && byStr(o); });
		var wrap = h('div');
		add(wrap, head('Oggi · ' + dayLong(t), 'Ordini', !FULL ? h('button', { class: 'btn sm', onclick: function () { openWiz(); } }, ico('plus'), 'Nuovo ordine') : null));
		if (!strs.length) {
			add(wrap, h('button', { class: 'bop-banner', onclick: function () { go('strutture'); } }, ico('build'), h('div', null, h('b', { text: 'Aggiungi le strutture' }), h('span', { text: 'Ogni struttura riceve il suo link riservato.' })), ico('next')));
		}
		// la settimana in cima: si sceglie subito il giorno
		var wk = weekScroller(t, S.regSel || dom, function (d) { S.regSel = (S.regSel === d) ? null : d; S.swap = true; render(); }); wk.classList.add('rg-week'); add(wrap, wk);
		// sotto la settimana: a sinistra la giornata e i giorni, a destra (sul telefono subito dopo la giornata) le cose da fare e i numeri
		var grid = h('div', { class: 'rg-grid' }), main = h('div', { class: 'rg-main' }), side = h('aside', { class: 'rg-side' });
		add(wrap, grid); add(grid, regiaHero(t, dom)); add(grid, side); add(grid, main);
		add(side, oggiDaFare(t, dom, gest, chi));
		add(side, h('div', { class: 'bop-kpis rg-num' },
			kpi(cap(MM[dt(t).getMonth()]), L.filter(function (o) { return o.data.slice(0, 7) === t.slice(0, 7) && attivo(o) && byStr(o); }).reduce(function (a, o) { return a + o.unita; }, 0), 'unità nel mese', false, function () { go('riepilogo'); }),
			kpi('7 giorni', sett.reduce(function (a, o) { return a + o.unita; }, 0), 'unità in ' + plur(giorniDi(sett).length, 'giorno', 'giorni'), false, function () { S.filtro = 'giorni'; render(); })));
		var cn3 = cardNotifiche(false); if (cn3) add(side, cn3);
		wrap = main;
		var F = [['giorni', 'Prossimi giorni'], ['gestire', 'Da confermare'], ['chiusure', 'Liste da inviare'], ['annullati', 'Annullati'], ['passati', 'Storico']];
		add(wrap, h('div', { class: 'bop-chips' }, F.map(function (x) { return h('button', { class: 'bop-chip' + (f === x[0] ? ' on' : ''), onclick: function () { S.filtro = x[0]; render(); } }, x[1]); })));
		if (strs.length > 1) {
			add(wrap, h('select', { class: 'inp', style: 'margin:-4px 0 16px', onchange: function (e) { S.fStr = e.target.value; render(); } },
				h('option', { value: '', text: 'Tutte le strutture' }), strTutte().map(function (s) { return h('option', { value: s.id, selected: S.fStr === s.id, text: s.nome }); })));
		}
		if (f === 'giorni' || f === 'passati') {
			var src = f === 'giorni' ? fut : L.filter(function (o) { return o.data < t && o.stato !== 'annullato' && byStr(o); });
			var gg = giorniDi(src).reverse(); // cronologico dal basso verso l'alto
			add(wrap, gg.length ? perMese(gg) : empty('Nessun giorno', f === 'giorni' ? 'Non ci sono ordini da domani in poi.' : 'Lo storico si riempie con i giorni già svolti.'));
			if (f === 'giorni') add(wrap, h('p', { class: 'dim', style: 'font-size:12.5px;margin-top:12px', text: 'Da domani in poi, in ordine cronologico dal basso verso l\'alto: domani è in fondo. Tocca un giorno per aprirlo.' }));
		} else {
			var list = { gestire: gest.slice().reverse(), chiusure: chi.slice().reverse(), annullati: L.filter(function (o) { return o.stato === 'annullato' && byStr(o); }).reverse() }[f];
			add(wrap, list.length ? listByDay(list, true) : empty(f === 'gestire' ? 'Tutto confermato' : 'Nessun ordine', f === 'gestire' ? 'Non ci sono ordini da confermare.' : 'Nessun ordine in questa vista.'));
		}
		return grid.parentNode;
	}

	/* ---------- regia: giornata ---------- */

	function openGiorno(d) { S.sheet = { type: 'giorno', d: d }; renderSheet(); }
	/* chi guida: si sceglie tra i nomi nelle liste della giornata, un tocco per segnare o togliere */
	function autistiDi(d) { var g = (S.data.giornate || {})[d]; return (g && g.autisti) || []; }
	function boxAutisti(d, act) {
		var visti = {}, nomi = [];
		act.forEach(function (o) { (o.nominativi || []).forEach(function (l) { (l || []).forEach(function (n) { var x = String(n || '').trim(), k = x.toLowerCase(); if (x && !visti[k]) { visti[k] = 1; nomi.push(x); } }); }); });
		var sel = autistiDi(d).slice();
		sel.forEach(function (n) { if (!visti[n.toLowerCase()]) { visti[n.toLowerCase()] = 1; nomi.push(n); } }); // chi guida resta visibile anche se tolto dalle liste
		var box = h('div', { class: 'bop-autisti' }, h('div', { class: 'au-hd' }, h('span', { class: 't-label', text: 'Chi guida' }),
			h('span', { class: 'au-n', text: sel.length ? plur(sel.length, 'auto', 'auto') : 'Nessuna auto segnata' })));
		if (!nomi.length) { add(box, h('p', { class: 'soft', style: 'font-size:14px;margin:6px 0 0', text: 'Compila le liste: poi qui scegli chi guida.' })); return box; }
		add(box, h('div', { class: 'au-chips' }, nomi.sort(function (a, b) { return a.localeCompare(b); }).map(function (n) {
			var on = sel.some(function (x) { return x.toLowerCase() === n.toLowerCase(); });
			return h('button', { type: 'button', class: 'au-chip' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: function (e) {
				var b2 = e.currentTarget; b2.disabled = true;
				var nuovi = on ? sel.filter(function (x) { return x.toLowerCase() !== n.toLowerCase(); }) : sel.concat([n]);
				api('/admin/giornate', { data: d, autisti: nuovi }).then(function (r) {
					S.data.giornate = S.data.giornate || {}; S.data.giornate[d] = r; renderSheet();
				}).catch(function (er) { b2.disabled = false; toast(er.message, true); });
			} }, on ? ico('check') : null, n);
		})));
		return box;
	}
	function sGiorno() {
		var d = S.sheet.d, all = S.data.ordini.filter(function (o) { return o.data === d && o.stato !== 'annullato'; }).sort(function (a, b) { return a.struttura.localeCompare(b.struttura); });
		var act = all.filter(attivo), tot = act.reduce(function (a, o) { return a + o.unita; }, 0), r = relDay(d);
		var top = h('div', null, h('span', { class: 't-label', text: (r ? r + ' · ' : '') + plur(act.length, 'struttura', 'strutture') }), h('h2', { class: 't-title', style: 'margin-top:8px', text: dayLong(d) }));
		var b = h('div');
		add(b, h('div', { class: 'bop-recap', style: 'margin-bottom:14px' }, h('div', { class: 'total' }, h('span', { text: 'Unità della giornata' }), h('b', { text: tot }))));
		var ruoli = {};
		act.forEach(function (o) { if (o.modulo === 'ruoli') o.turni.forEach(function (t) { Object.keys(t.ruoli || {}).forEach(function (k) { ruoli[k] = (ruoli[k] || 0) + t.ruoli[k]; }); }); });
		if (Object.keys(ruoli).length) add(b, h('p', { class: 'soft', style: 'font-size:13.5px;margin:-4px 0 14px', text: 'Ruoli: ' + C.ruoli.filter(function (k) { return ruoli[k]; }).map(function (k) { return ruoli[k] + ' ' + k; }).join(' · ') }));
		if (!all.length) add(b, empty('Nessun ordine', 'Per questo giorno non ci sono ordini.'));
		all.forEach(function (o) {
			var det = h('details', { class: 'bop-det' });
			var box = h('div', { class: 'bop-recap bop-strday' + (attivo(o) ? '' : ' dimmed') });
			add(det, h('summary', null, h('span', { class: 'nm', text: o.struttura }), h('span', { class: 'sub2', text: statoLista(o) }), h('b', { text: o.unita }), ico('next')));
			add(det, box);
			add(box, h('button', { class: 'hd inv', onclick: function () { openOrdine(o.id); } },
				h('div', { class: 'top' }, h('b', null, sig(o.struttura), o.struttura), h('span', { class: 'u', text: o.unita + ' unità' })),
				h('div', { style: 'margin-top:8px' }, badge(o)),
				h('p', { class: 'soft', style: 'font-size:13.5px;margin-top:4px', text: [o.evento, plur(o.turni.length, 'turno', 'turni')].filter(Boolean).join(' · ') })));
			var inner = recap(Object.assign({}, o, { evento: '' }));
			while (inner.firstChild) box.appendChild(inner.firstChild);
			var lastTot = box.querySelector('.total'); if (lastTot) { lastTot.querySelector('span').textContent = 'Unità ' + o.struttura; }
			if (nNomi(o)) {
				add(box, squadraBox(o, o.nominativi));
				add(box, h('div', { class: 'bop-sent' + (o.squadraInviata && !listaCambiata(o) ? ' ok' : '') }, ico(o.squadraInviata && !listaCambiata(o) ? 'check' : 'clock'),
					o.squadraInviata ? (listaCambiata(o) ? 'Lista modificata dopo l\'invio: da reinviare' : 'Lista inviata ' + quando(o.squadraInviata) + ' · ' + vistaTxt(o)) : 'Lista non ancora inviata · ' + nNomi(o) + ' di ' + o.unita));
			}
			if (nNomi(o)) add(box, h('button', { class: 'more', onclick: function () { copy(testoLista(o, o.nominativi, true), 'Lista di ' + o.struttura + ' copiata'); } }, 'Copia lista di ' + o.struttura, ico('copy')));
			if (o.stato === 'confermato' || o.stato === 'pronto') add(box, h('button', { class: 'more', onclick: function () { openLista(o.id, d); } }, nNomi(o) ? 'Modifica lista nominativi · ' + nNomi(o) + ' di ' + o.unita : 'Compila lista nominativi', ico('next')));
			add(box, h('button', { class: 'more', onclick: function () { openOrdine(o.id); } }, 'Gestisci ordine', ico('next')));
			add(b, det);
		});
		var conf = act.filter(function (o) { return o.stato === 'confermato' || o.stato === 'pronto'; });
		if (conf.length > 1) add(b, h('button', { class: 'bop-banner', style: 'margin:16px 0 0', onclick: function () { openListaGiorno(d); } }, ico('list'),
			h('div', null, h('b', { text: 'Liste della giornata' }), h('span', { text: 'Tutte le strutture in un\'unica nota: sposta i nomi trascinandoli' })), ico('next')));
		add(b, boxAutisti(d, act));
		var daInv = act.filter(function (o) { return nNomi(o) && (!o.squadraInviata || listaCambiata(o)); });
		if (daInv.length) {
			var inc = daInv.filter(function (o) { return nNomi(o) < o.unita; });
			if (S.sheet.confirm === 'invia') {
				add(b, h('div', { class: 'bop-confirm', style: 'margin-top:18px' },
					h('p', { text: 'Ogni struttura riceve solo la propria lista: ' + daInv.map(function (o) { return o.struttura; }).join(', ') + '.' + (inc.length ? ' Attenzione: ' + inc.map(function (o) { return o.struttura + ' ha ' + nNomi(o) + ' nominativi su ' + o.unita; }).join(', ') + '.' : '') }),
					h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: function (e) {
						e.currentTarget.disabled = true; var n = 0;
						(function next(i) {
							if (i >= daInv.length) { S.sheet.confirm = null; renderSheet(); render(); toast(plur(n, 'lista inviata', 'liste inviate')); return; }
							api('/admin/ordini/' + daInv[i].id, { invia_squadra: true }).then(function (x) { upsert(x); n++; next(i + 1); }, function (er) { toast(daInv[i].struttura + ': ' + er.message, true); next(i + 1); });
						})(0);
					} }, 'Invia'), h('button', { class: 'btn sm ghost', onclick: function () { S.sheet.confirm = null; renderSheet(); } }, 'Annulla'))));
			} else {
				add(b, h('button', { class: 'btn wide', style: 'margin-top:18px', onclick: function () { S.sheet.confirm = 'invia'; renderSheet(); } }, ico('check'),
					daInv.length === 1 ? 'Invia la lista ' + aS(daInv[0].struttura) : 'Invia le liste alle ' + daInv.length + ' strutture'));
			}
		}
		if (all.length) add(b, h('div', { class: 'bop-actions' }, h('button', { class: 'btn ghost', onclick: function () {
			var txt = [dataTitolo(d)];
			act.forEach(function (o) { txt.push('', nNomi(o) ? testoLista(o, o.nominativi, false) : o.struttura + '\n' + o.turni.map(function (t) { return turnoCorto(t) + ' · ' + detTurno(o, t); }).join('\n')); });
			var gu = autistiDi(d); if (gu.length) txt.push('', 'Guidano: ' + gu.join(', '));
			copy(txt.join('\n'), 'Giornata copiata');
		} }, ico('copy'), 'Copia giornata'), h('button', { class: 'btn ghost', onclick: function () { closeSheet(); openWiz(null, { giorni: [d] }); } }, ico('plus'), 'Aggiungi ordine')));
		return sheetFrame(top, b);
	}

	/* ---------- regia: strutture ---------- */

	function vStrutture() {
		var wrap = h('div'), strs = S.data.strutture;
		add(wrap, head('Accessi delle strutture', 'Strutture'));
		var nf = { nome: '', tipo: 'banqueting', modulo: 'unita' };
		var nome = h('input', { class: 'inp', placeholder: 'Nome della struttura', maxlength: '80' });
		function seg(opts, key) {
			var box = h('div', { class: 'bop-seg', style: 'margin:0' });
			function draw() { box.innerHTML = ''; opts.forEach(function (o) { add(box, h('button', { type: 'button', class: nf[key] === o[0] ? 'on' : '', onclick: function () { nf[key] = o[0]; draw(); } }, o[1])); }); }
			draw(); return box;
		}
		add(wrap, sec(plur(strs.length, 'struttura', 'strutture')));
		if (!strs.length) add(wrap, empty('Nessuna struttura', 'Aggiungi la prima struttura qui sotto.'));
		strs.forEach(function (s) { add(wrap, strCard(s)); });
		var nuova = h('details', { class: 'bop-newstr', open: strs.length ? null : '' }, h('summary', null, ico('plus'), 'Nuova struttura'));
		add(wrap, nuova);
		add(nuova, h('div', { class: 'bop-card' },
			h('label', { class: 'bop-field' }, nome),
			h('div', { class: 'bop-field' }, h('span', { class: 't-label', text: 'Tipo' }), seg([['banqueting', 'Banqueting'], ['ristorante', 'Ristorante']], 'tipo')),
			h('div', { class: 'bop-field' }, h('span', { class: 't-label', text: 'Come ordinano' }), seg([['unita', 'Numero di persone'], ['ruoli', 'Per ruoli']], 'modulo')),
			h('button', { class: 'btn wide', onclick: function (e) {
				if (!nome.value.trim()) { toast('Scrivi il nome della struttura', true); nome.focus(); return; }
				strAct({ azione: 'aggiungi', nome: nome.value.trim(), tipo: nf.tipo, modulo: nf.modulo }, e.currentTarget, S.data.linkAttivi ? 'Struttura aggiunta. Copia il link e mandalo al direttore.' : 'Struttura aggiunta. Ora crea il suo accesso.');
			} }, ico('plus'), 'Aggiungi struttura')));
		add(wrap, sezTeam());
		add(wrap, sec('Link segreti'));
		add(wrap, h('div', { class: 'bop-hlist bop-notif' + (S.data.linkAttivi ? ' on' : '') },
			h('div', null, h('b', { text: S.data.linkAttivi ? 'Accesi' : 'Spenti' }), h('span', { text: S.data.linkAttivi ? 'Oltre che con email e password, ogni struttura può entrare anche dal suo link.' : 'Le strutture entrano solo con email e password. I vecchi link non si aprono.' })),
			h('button', { class: 'btn sm ' + (S.data.linkAttivi ? 'ghost' : 'quiet'), onclick: function (e) { strAct({ azione: 'link_attivi', attivi: !S.data.linkAttivi }, e.currentTarget, S.data.linkAttivi ? 'Link spenti' : 'Link accesi'); } }, S.data.linkAttivi ? 'Spegni' : 'Riaccendi')));
		var cn2 = cardNotifiche(true);
		if (cn2) { add(wrap, sec('Notifiche')); add(wrap, cn2); }
		add(wrap, sec('Copia dei dati'));
		add(wrap, h('div', { class: 'bop-hlist bop-notif bop-export' },
			h('div', null, h('b', { text: 'Tutti i dati' }), h('span', { text: 'Strutture, ordini, turni, liste e storico in un file da conservare o da trasferire in un nuovo sistema.' })),
			h('div', { class: 'not-az' },
				h('button', { class: 'btn sm', onclick: function (e) { esporta(e.currentTarget, 'json'); } }, ico('copy'), 'Completo'),
				h('button', { class: 'btn sm quiet', onclick: function (e) { esporta(e.currentTarget, 'csv'); } }, 'Excel'))));
		add(wrap, copieAuto());
		if (!device().app) {
			add(wrap, sec(desk() ? 'App sul computer' : 'App sul telefono'));
			add(wrap, h('div', { class: 'bop-hlist bop-notif' },
				h('div', null, h('b', { text: V('Usala come app', 'Usatela come app') }), h('span', { text: testoHome() })),
				btnInstalla(function () { render(); })));
		}
		add(wrap, h('button', { class: 'gd-again', onclick: guida }, 'Rivedi la guida'));
		return wrap;
	}
	/* copie di sicurezza automatiche: ogni domenica il database salva una copia di tutto, si tengono le ultime 8 */
	function copieAuto() {
		var box = h('div', { class: 'bop-hlist bop-notif bop-export' },
			h('div', null, h('b', { text: 'Copie automatiche' }), h('span', { text: 'Ogni domenica notte il gestionale salva da solo una copia di tutti i dati (Staffing e Magazzino). Qui trovi le ultime 8.' })));
		var lista = h('div', { class: 'cp-list' }, h('span', { class: 'soft', text: 'Caricamento…' }));
		add(box, lista);
		api('/admin/copie').then(function (r) {
			lista.innerHTML = '';
			var c = (r && r.copie) || [];
			if (!c.length) { add(lista, h('span', { class: 'soft', text: 'La prima copia arriva domenica notte.' })); return; }
			c.forEach(function (x) {
				var d = new Date(x.fatta_il);
				add(lista, h('button', { class: 'btn sm ghost', onclick: function (e) {
					var b2 = e.currentTarget; b2.disabled = true;
					api('/admin/copie/' + x.id).then(function (dati) {
						var a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(dati, null, 1)], { type: 'application/json' })), download: 'boffa-copia-' + x.fatta_il.slice(0, 10) + '.json' });
						document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000); b2.disabled = false; toast('Copia scaricata');
					}).catch(function (er) { b2.disabled = false; toast(er.message, true); });
				} }, ico('copy'), d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })));
			});
		}).catch(function () { lista.innerHTML = ''; add(lista, h('span', { class: 'soft', text: 'Elenco non disponibile ora.' })); });
		return box;
	}
	function esporta(btn, fmt) {
		btn.disabled = true;
		api('/admin/export' + (fmt === 'csv' ? '?formato=csv' : '')).then(function (x) {
			var oggi = new Date().toISOString().slice(0, 10);
			var blob = fmt === 'csv' ? new Blob([x.csv], { type: 'text/csv;charset=utf-8' }) : new Blob([JSON.stringify(x, null, 2)], { type: 'application/json' });
			var a = h('a', { href: URL.createObjectURL(blob), download: fmt === 'csv' ? x.nome : 'boffa-ordini-' + oggi + '.json' });
			document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
			btn.disabled = false;
			toast('File pronto: ' + plur(x.conteggi.ordini, 'ordine', 'ordini'));
		}).catch(function (e) { btn.disabled = false; toast(e.message, true); });
	}
	function strCard(s) {
		var ck = S.confirm && S.confirm.id === s.id ? S.confirm.what : null;
		var editing = ck === 'edit';
		var card = h('div', { class: 'bop-str' + (s.sospesa ? ' sosp' : '') });
		add(card, h('div', { class: 'hd' }, h('b', null, sig(s.nome), s.nome), h('span', { class: 'badge' + (s.sospesa ? ' s-annullato' : ' s-confermato'), text: s.sospesa ? 'Sospesa' : 'Attiva' })));
		add(card, h('p', { class: 'soft', style: 'font-size:14px', text: (s.tipo === 'ristorante' ? 'Ristorante · più turni al giorno' : 'Banqueting · con tipo di evento') + ' · ' + (s.modulo === 'ruoli' ? 'ordine per ruoli' : 'numero di persone') }));
		if (editing) {
			var en = h('input', { class: 'inp', value: s.nome });
			var et = h('select', { class: 'inp' }, h('option', { value: 'banqueting', text: 'Banqueting', selected: s.tipo === 'banqueting' }), h('option', { value: 'ristorante', text: 'Ristorante', selected: s.tipo === 'ristorante' }));
			var emo = h('select', { class: 'inp' }, h('option', { value: 'unita', text: 'Numero di persone', selected: s.modulo !== 'ruoli' }), h('option', { value: 'ruoli', text: 'Per ruoli', selected: s.modulo === 'ruoli' }));
			add(card, h('div', { style: 'margin-top:14px' }, h('label', { class: 'bop-field' }, h('span', { class: 't-label', text: 'Nome' }), en),
				h('div', { class: 'bop-two', style: 'margin-bottom:14px' }, h('label', { class: 'bop-field' }, h('span', { class: 't-label', text: 'Tipo' }), et), h('label', { class: 'bop-field' }, h('span', { class: 't-label', text: 'Ordine' }), emo)),
				h('div', { class: 'btns' }, h('button', { class: 'btn sm', onclick: function (e) { strAct({ azione: 'modifica', id: s.id, nome: en.value, tipo: et.value, modulo: emo.value }, e.currentTarget, 'Struttura aggiornata'); } }, 'Salva'),
					h('button', { class: 'btn sm quiet', onclick: function () { S.confirm = null; render(); } }, 'Annulla'))));
			return card;
		}
		add(card, accessiStruttura(s));
		if (S.data.linkAttivi) {
			add(card, h('div', { class: 'link' }, ico('ext'), h('span', { text: s.link })));
			add(card, h('div', { class: 'btns', style: 'margin-bottom:8px' },
				h('button', { class: 'btn sm ghost', onclick: function () { copy(s.link, 'Link copiato: mandalo al direttore'); } }, ico('copy'), 'Copia link'),
				h('button', { class: 'btn sm ghost', onclick: function () { S.confirm = { id: s.id, what: 'link' }; render(); } }, 'Nuovo link')));
		}
		add(card, h('div', { class: 'btns', style: 'grid-template-columns:repeat(3,minmax(0,1fr))' },
			h('button', { class: 'btn sm ghost', onclick: function () { S.confirm = { id: s.id, what: 'edit' }; render(); } }, 'Modifica'),
			h('button', { class: 'btn sm ghost', onclick: function (e) { strAct({ azione: 'modifica', id: s.id, sospesa: !s.sospesa }, e.currentTarget, s.sospesa ? 'Struttura riattivata' : 'Struttura sospesa: non può più entrare'); } }, s.sospesa ? 'Riattiva' : 'Sospendi'),
			h('button', { class: 'btn sm quiet', onclick: function () { S.confirm = { id: s.id, what: 'del' }; render(); } }, 'Rimuovi')));
		if (ck === 'link' || ck === 'del') {
			add(card, h('div', { class: 'bop-confirm' }, h('p', { text: ck === 'link' ? 'Il link attuale smetterà di funzionare subito. Dovrai mandare quello nuovo al direttore.' : 'La struttura verrà rimossa e i suoi accessi smetteranno di funzionare. Gli ordini già fatti restano nel riepilogo.' }),
				h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: function (e) { strAct(ck === 'link' ? { azione: 'nuovo_link', id: s.id } : { azione: 'rimuovi', id: s.id }, e.currentTarget, ck === 'link' ? 'Nuovo link creato' : 'Struttura rimossa'); } }, ck === 'link' ? 'Crea nuovo link' : 'Rimuovi'),
					h('button', { class: 'btn sm ghost', onclick: function () { S.confirm = null; render(); } }, 'Annulla'))));
		}
		return card;
	}
	/* accessi con email e password: li crea e li gestisce solo il titolare */
	function pwCasuale() { var c = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = crypto.getRandomValues(new Uint8Array(12)), o = ''; for (var i = 0; i < 12; i++) o += c[b[i] % c.length]; return o; }
	function testoAccesso(email, pw) { return 'Gestionale Boffa Eventi\n' + location.origin + '\nEmail: ' + email + '\nPassword: ' + pw; }
	function quando(t) { if (!t) return 'Non è ancora entrato'; var d = new Date(t); return 'Ultimo accesso ' + d.getDate() + ' ' + MM[d.getMonth()].slice(0, 3) + ' alle ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
	function campoPw(inp) {
		return h('div', { class: 'acc-pw' }, inp, h('button', { type: 'button', class: 'btn sm ghost', onclick: function () { inp.value = pwCasuale(); inp.focus(); } }, 'Genera'));
	}
	function accessiStruttura(s) {
		var box = h('div', { class: 'acc' }), acc = s.accessi || [], ck = S.confirm;
		add(box, h('span', { class: 't-label', text: acc.length ? plur(acc.length, 'accesso', 'accessi') : 'Accessi' }));
		if (S.cred && S.cred.id === s.id) {
			add(box, h('div', { class: 'acc-ok' }, h('b', { text: 'Accesso pronto' }), h('pre', { text: S.cred.testo }),
				h('div', { class: 'btns' }, h('button', { class: 'btn sm', onclick: function () { copy(S.cred.testo, 'Dati copiati: mandali al direttore'); } }, ico('copy'), 'Copia i dati'),
					h('button', { class: 'btn sm quiet', onclick: function () { S.cred = null; render(); } }, 'Fatto'))));
		}
		acc.forEach(function (a) {
			var row = h('div', { class: 'acc-row' + (a.attivo ? '' : ' off') },
				h('div', { class: 'acc-who' }, h('b', { text: a.email }), h('span', { text: (a.attivo ? '' : 'Sospeso · ') + quando(a.ultimo) })));
			var mio = ck && ck.id === a.user_id ? ck.what : null;
			if (mio === 'pw') {
				var pi = h('input', { class: 'inp', type: 'text', autocomplete: 'new-password', placeholder: 'Nuova password (almeno 8 caratteri)', spellcheck: 'false' });
				add(row, h('div', { class: 'acc-form' }, campoPw(pi), h('div', { class: 'btns' },
					h('button', { class: 'btn sm', onclick: function (e) { var pw = pi.value.trim(); if (pw.length < 8) { toast('La password deve avere almeno 8 caratteri', true); return; }
						strAct({ azione: 'accesso_password', user_id: a.user_id, password: pw }, e.currentTarget, 'Password cambiata', function () { S.cred = { id: s.id, testo: testoAccesso(a.email, pw) }; }); } }, 'Salva password'),
					h('button', { class: 'btn sm quiet', onclick: function () { S.confirm = null; render(); } }, 'Annulla'))));
				setTimeout(function () { pi.focus(); }, 0);
			} else if (mio === 'delacc') {
				add(row, h('div', { class: 'bop-confirm' }, h('p', { text: 'Questo accesso verrà eliminato: con questa email non si potrà più entrare.' }),
					h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: function (e) { strAct({ azione: 'accesso_rimuovi', user_id: a.user_id }, e.currentTarget, 'Accesso eliminato'); } }, 'Elimina'),
						h('button', { class: 'btn sm ghost', onclick: function () { S.confirm = null; render(); } }, 'Annulla'))));
			} else {
				add(row, h('div', { class: 'acc-az' },
					h('button', { onclick: function () { S.confirm = { id: a.user_id, what: 'pw' }; render(); } }, 'Nuova password'),
					h('button', { onclick: function (e) { strAct({ azione: 'accesso_attivo', user_id: a.user_id, attivo: !a.attivo }, e.currentTarget, a.attivo ? 'Accesso sospeso' : 'Accesso riattivato'); } }, a.attivo ? 'Sospendi' : 'Riattiva'),
					h('button', { onclick: function () { S.confirm = { id: a.user_id, what: 'delacc' }; render(); } }, 'Elimina')));
			}
			add(box, row);
		});
		if (ck && ck.id === s.id && ck.what === 'acc') {
			var em = h('input', { class: 'inp', type: 'email', autocomplete: 'off', placeholder: 'Email del direttore o del responsabile', spellcheck: 'false' });
			var pw = h('input', { class: 'inp', type: 'text', autocomplete: 'new-password', placeholder: 'Password (almeno 8 caratteri)', spellcheck: 'false', value: pwCasuale() });
			add(box, h('div', { class: 'acc-form' }, em, campoPw(pw),
				h('p', { class: 'soft', style: 'font-size:13px;margin:2px 0 4px', text: 'Dopo la creazione potrai copiare email, password e indirizzo da mandare alla struttura.' }),
				h('div', { class: 'btns' },
					h('button', { class: 'btn sm', onclick: function (e) { var mail = em.value.trim(), p = pw.value.trim();
						if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { toast('Scrivi un indirizzo email valido', true); em.focus(); return; }
						if (p.length < 8) { toast('La password deve avere almeno 8 caratteri', true); pw.focus(); return; }
						strAct({ azione: 'accesso_nuovo', id: s.id, email: mail, password: p }, e.currentTarget, 'Accesso creato', function () { S.cred = { id: s.id, testo: testoAccesso(mail.toLowerCase(), p) }; }); } }, ico('plus'), 'Crea accesso'),
					h('button', { class: 'btn sm quiet', onclick: function () { S.confirm = null; render(); } }, 'Annulla'))));
			setTimeout(function () { em.focus(); }, 0);
		} else {
			var iv = S.invito && S.invito.struttura_id === s.id ? S.invito : null;
			if (iv) add(box, cardInvito(iv, testoInvitoStr(s, iv.link)));
			else add(box, h('button', { class: 'acc-add acc-inv', onclick: function (e) { strAct({ azione: 'invito_struttura', id: s.id }, e.currentTarget, 'Link d\'iscrizione pronto: copialo e mandalo'); } }, ico('link'), 'Link d\'iscrizione: scelgono loro email e password'));
			(s.inviti || []).forEach(function (x) {
				if (iv && iv.id === x.id) return;
				add(box, h('div', { class: 'acc-row inv' }, h('div', { class: 'acc-who' }, h('b', { text: 'Link d\'iscrizione in attesa' }), h('span', { text: 'Non ancora usato · vale fino al ' + dayShort(x.scade.slice(0, 10)) })),
					h('div', { class: 'acc-az' }, h('button', { onclick: function (e) { strAct({ azione: 'invito_annulla', invito_id: x.id }, e.currentTarget, 'Link annullato'); } }, 'Annulla link'))));
			});
			add(box, h('button', { class: 'acc-add', onclick: function () { S.confirm = { id: s.id, what: 'acc' }; S.cred = null; render(); } }, ico('plus'), acc.length ? 'Oppure crea tu un altro accesso' : 'Oppure crea tu email e password'));
		}
		return box;
	}
	function strAct(body, btn, msg, dopo) {
		if (btn) btn.disabled = true;
		api('/admin/strutture', body).then(function (d) { var iv = d.invito; delete d.invito; S.data = d; S.confirm = null; S.invito = iv || null; if (dopo) dopo(); render(); toast(msg); }).catch(function (e) { if (btn) btn.disabled = false; toast(e.message, true); });
	}

	/* ---------- link d'iscrizione e accessi al gestionale (solo amministratori) ---------- */

	function testoInvitoStr(s, link) { return 'Area riservata ' + s.nome + ' · Boffa Eventi\nAprite questo link e scegliete la vostra email e password (vale una volta sola, entro 14 giorni):\n' + link + '\nPoi entrerete sempre da ' + location.host + ' con email e password.'; }
	function testoInvitoTeam(nome, ruolo, link) { return 'Ciao ' + nome + ', ecco il tuo accesso al gestionale Boffa Eventi (' + (ruolo === 'amministratore' ? 'amministratore' : 'solo ordini') + '):\n' + link + '\nApri il link e scegli la tua email e password. Vale una volta sola, entro 14 giorni.'; }
	function cardInvito(iv, testo) {
		return h('div', { class: 'acc-ok' }, h('b', { text: 'Link d\'iscrizione pronto' }), h('div', { class: 'link' }, ico('link'), h('span', { text: iv.link })),
			h('div', { class: 'btns' }, h('button', { class: 'btn sm', onclick: function () { copy(testo, 'Messaggio copiato: incollalo su WhatsApp o in una email'); } }, ico('copy'), 'Copia messaggio'),
				h('button', { class: 'btn sm quiet', onclick: function () { S.invito = null; render(); } }, 'Fatto')));
	}
	var NOMI_RUOLO = { amministratore: 'Amministratore', ordini: 'Solo ordini' };
	function sezTeam() {
		var box = h('div'), T = S.data.team || [], I = S.data.teamInviti || [], ck = S.confirm;
		var adm = T.filter(function (a) { return a.ruolo === 'amministratore' && a.attivo; }).length + I.filter(function (x) { return x.ruolo === 'amministratore'; }).length;
		add(box, sec('Accessi al gestionale'));
		add(box, h('p', { class: 'soft acc-info', text: 'Amministratori: vedono e gestiscono tutto, al massimo due. Solo ordini: vedono ordini e calendario, non riepilogo, persone, strutture e magazzino.' }));
		var card = h('div', { class: 'bop-str team' });
		T.forEach(function (a) {
			var mio = ck && ck.id === a.user_id ? ck.what : null;
			var row = h('div', { class: 'acc-row' + (a.attivo ? '' : ' off') },
				h('div', { class: 'acc-who' }, h('b', null, (a.nome || a.email) + (a.tu ? ' (tu)' : ''), h('span', { class: 'badge ' + (a.ruolo === 'amministratore' ? 's-confermato' : 's-inviato'), text: NOMI_RUOLO[a.ruolo] || a.ruolo })), h('span', { text: a.email + ' · ' + (a.titolare ? 'titolare · ' : '') + quando(a.ultimo) })));
			if (a.tu || a.titolare) { add(card, row); return; }
			if (mio === 'delteam') {
				add(row, h('div', { class: 'bop-confirm' }, h('p', { text: (a.nome || a.email) + ' non potrà più entrare nel gestionale.' }),
					h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: function (e) { strAct({ azione: 'team_rimuovi', user_id: a.user_id }, e.currentTarget, 'Accesso rimosso'); } }, 'Rimuovi'),
						h('button', { class: 'btn sm ghost', onclick: function () { S.confirm = null; render(); } }, 'Annulla'))));
			} else {
				var verso = a.ruolo === 'amministratore' ? 'ordini' : 'amministratore';
				add(row, h('div', { class: 'acc-az' },
					h('button', { disabled: verso === 'amministratore' && adm >= 2, onclick: function (e) { strAct({ azione: 'team_ruolo', user_id: a.user_id, ruolo: verso }, e.currentTarget, 'Accesso aggiornato'); } }, verso === 'amministratore' ? 'Rendi amministratore' : 'Rendi solo ordini'),
					h('button', { onclick: function () { S.confirm = { id: a.user_id, what: 'delteam' }; render(); } }, 'Rimuovi')));
			}
			add(card, row);
		});
		var iv = S.invito && !S.invito.struttura_id ? S.invito : null;
		I.forEach(function (x) {
			if (iv && iv.id === x.id) return;
			add(card, h('div', { class: 'acc-row inv' }, h('div', { class: 'acc-who' }, h('b', null, x.nome, h('span', { class: 'badge s-inviato', text: NOMI_RUOLO[x.ruolo] })), h('span', { text: 'Invito non ancora usato · vale fino al ' + dayShort(x.scade.slice(0, 10)) })),
				h('div', { class: 'acc-az' }, h('button', { onclick: function (e) { strAct({ azione: 'invito_annulla', invito_id: x.id }, e.currentTarget, 'Invito annullato'); } }, 'Annulla invito'))));
		});
		if (iv) add(card, cardInvito(iv, testoInvitoTeam(iv.nome, iv.ruolo, iv.link)));
		if (ck && ck.id === 'team' && ck.what === 'nuovo') {
			var nf = S.teamNf || (S.teamNf = { ruolo: 'ordini' }); if (adm >= 2) nf.ruolo = 'ordini';
			var nome = h('input', { class: 'inp', placeholder: 'Nome e cognome', maxlength: '60', autocomplete: 'off' });
			var seg = h('div', { class: 'bop-seg', style: 'margin:0' });
			(function draw() { seg.innerHTML = ''; [['ordini', 'Solo ordini'], ['amministratore', 'Amministratore']].forEach(function (o) { add(seg, h('button', { type: 'button', class: nf.ruolo === o[0] ? 'on' : '', disabled: o[0] === 'amministratore' && adm >= 2, onclick: function () { nf.ruolo = o[0]; draw(); } }, o[1])); }); })();
			add(card, h('div', { class: 'acc-form' }, nome, seg,
				adm >= 2 ? h('p', { class: 'soft', style: 'font-size:13px;margin:0', text: 'Ci sono già due amministratori: è il massimo.' }) : null,
				h('div', { class: 'btns' },
					h('button', { class: 'btn sm', onclick: function (e) { if (!nome.value.trim()) { toast('Scrivi il nome', true); nome.focus(); return; }
						strAct({ azione: 'team_invito', nome: nome.value.trim(), ruolo: nf.ruolo }, e.currentTarget, 'Invito pronto: copialo e mandalo'); } }, ico('link'), 'Crea link d\'invito'),
					h('button', { class: 'btn sm quiet', onclick: function () { S.confirm = null; render(); } }, 'Annulla'))));
			setTimeout(function () { nome.focus(); }, 0);
		} else add(card, h('button', { class: 'acc-add', onclick: function () { S.confirm = { id: 'team', what: 'nuovo' }; S.invito = null; render(); } }, ico('plus'), 'Aggiungi una persona'));
		add(box, card);
		return box;
	}

	/* quando l'app torna in primo piano si vede il logo, mai una schermata vecchia */
	var COVER = (function () { var t = document.getElementById('splash'), g = t && t.content && t.content.querySelector('svg'); return g ? g.cloneNode(true) : null; })();
	function copri() {
		if (!COVER || !device().app || document.getElementById('bop-splash') || document.querySelector('.bop-cover')) return;
		var c = h('div', { class: 'bop-cover', 'aria-hidden': 'true' }); c.appendChild(COVER.cloneNode(true)); document.body.appendChild(c);
	}
	function scopri() {
		var c = document.querySelector('.bop-cover'); if (!c || c.dataset.out) return;
		c.dataset.out = '1'; setTimeout(function () { c.classList.add('out'); setTimeout(function () { c.remove(); }, 450); }, 300);
	}
	document.addEventListener('visibilitychange', function () { if (document.hidden) copri(); else scopri(); });
	window.addEventListener('pagehide', copri);
	window.addEventListener('pageshow', function (e) { if (e.persisted) scopri(); });

	/* ---------- tabella: tutti i turni come un database, con filtri ---------- */

	var TB_COL = [['data', 'Data'], ['str', 'Struttura'], ['ev', 'Evento'], ['t', 'Turno'], ['ora', 'Orario'], ['u', 'Unità'], ['ruoli', 'Ruoli'], ['nom', 'Nomi'], ['stato', 'Stato']];
	function righeTabella() {
		var R = [];
		S.data.ordini.forEach(function (o) {
			(o.turni || []).forEach(function (t, i) {
				var nn = nomi(o, i).filter(function (x) { return x; });
				R.push({ o: o, i: i, data: o.data, str: o.struttura, sid: o.strutturaId, ev: o.evento || '', t: i + 1,
					ora: t.pasto ? t.pasto + ' ' + t.inizio : (t.inizio || '') + (t.fine ? '–' + t.fine : ''), ini: t.inizio || '',
					u: +t.unita || 0, ruoli: o.modulo === 'ruoli' ? Object.keys(t.ruoli || {}).map(function (r) { return t.ruoli[r] + ' ' + r; }).join(', ') : '',
					nom: nn.length, nomi: nn, stato: o.stato === 'pronto' ? 'confermato' : o.stato });
			});
		});
		return R;
	}
	function vTabella() {
		var wrap = h('div'), t = today();
		var F = S.tf || (S.tf = { per: t.slice(0, 7), str: '', stato: 'validi', ev: '', q: '', sort: 'data', dir: 1 });
		add(wrap, head('Staffing · tutti i turni', 'Tabella', h('button', { class: 'btn sm quiet', onclick: function () { go('riepilogo'); } }, ico('back'), 'Riepilogo')));
		var ALL = righeTabella();
		var mesi = {}, anni = {}, strs = {}, evs = {};
		ALL.forEach(function (r) { mesi[r.data.slice(0, 7)] = 1; anni[r.data.slice(0, 4)] = 1; strs[r.sid === 'occ' ? 'occ' : r.sid] = r.sid === 'occ' ? 'Personalizzati' : r.str; if (r.ev) evs[r.ev.replace(/^Altro.*/, 'Altro')] = 1; });
		mesi[t.slice(0, 7)] = 1;
		function sel(lab, key, opts) {
			return h('label', { class: 'tb-f' }, h('span', { class: 't-label', text: lab }), h('select', { class: 'inp', onchange: function (e) { F[key] = e.target.value; render(); } },
				opts.map(function (o) { return h('option', { value: o[0], selected: F[key] === o[0], text: o[1] }); })));
		}
		var oggiStr = h('label', { class: 'tb-f' }, h('span', { class: 't-label', text: 'Cerca' }),
			h('input', { class: 'inp', type: 'search', placeholder: 'Nome, struttura, note…', value: F.q, autocomplete: 'off', oninput: function (e) { F.q = e.target.value; disegna(); } }));
		add(wrap, h('div', { class: 'tb-filtri' },
			sel('Periodo', 'per', [['futuri', 'Da oggi in poi']].concat(Object.keys(mesi).sort().reverse().map(function (m) { return [m, monthLabel(m)]; }),
				Object.keys(anni).sort().reverse().map(function (a) { return [a, 'Anno ' + a]; }), [['tutto', 'Tutto']])),
			sel('Struttura', 'str', [['', 'Tutte']].concat(Object.keys(strs).sort(function (a, b) { return strs[a].localeCompare(strs[b]); }).map(function (k) { return [k, strs[k]]; }))),
			sel('Stato', 'stato', [['validi', 'Attivi'], ['', 'Tutti'], ['inviato', 'Da confermare'], ['confermato', 'Confermati'], ['nondisp', 'Negati'], ['annullato', 'Annullati'], ['senzalista', 'Lista incompleta']]),
			sel('Evento', 'ev', [['', 'Tutti']].concat(Object.keys(evs).sort().map(function (e) { return [e, e]; }))),
			oggiStr));
		var kp = h('div', { class: 'bop-kpis k4', style: 'margin:0 0 18px' });
		add(wrap, kp);
		var box = h('div', { class: 'tb-wrap' });
		add(wrap, box);
		var xl = h('button', { class: 'btn sm quiet', onclick: function () { excelTabella(); } }, ico('copy'), 'Excel');
		add(wrap, h('div', { class: 'tb-foot' }, h('span', { class: 'dim', id: 'tb-n' }), xl));
		function filtra() {
			var q = (F.q || '').trim().toLowerCase();
			return ALL.filter(function (r) {
				if (F.per === 'futuri') { if (r.data < t) return false; }
				else if (F.per !== 'tutto' && r.data.slice(0, F.per.length) !== F.per) return false;
				if (F.str && (F.str === 'occ' ? r.sid !== 'occ' : r.sid !== F.str)) return false;
				if (F.stato === 'validi' && (r.stato === 'annullato' || r.stato === 'nondisp')) return false;
				if (F.stato === 'senzalista' && (r.stato !== 'confermato' || r.nom >= r.u)) return false;
				if (F.stato && ['validi', 'senzalista'].indexOf(F.stato) < 0 && r.stato !== F.stato) return false;
				if (F.ev && r.ev.replace(/^Altro.*/, 'Altro') !== F.ev) return false;
				if (q && (r.str + ' ' + r.ev + ' ' + (r.o.note || '') + ' ' + (r.o.interna || '') + ' ' + r.ruoli + ' ' + r.nomi.join(' ')).toLowerCase().indexOf(q) < 0) return false;
				return true;
			}).sort(function (a, b) {
				var k = F.sort, x = a[k], y = b[k];
				var c = typeof x === 'number' ? x - y : String(x).localeCompare(String(y));
				if (!c) c = a.data < b.data ? -1 : a.data > b.data ? 1 : a.ini < b.ini ? -1 : a.ini > b.ini ? 1 : a.str.localeCompare(b.str) || a.t - b.t;
				return c * F.dir;
			});
		}
		function disegna() {
			var L = filtra(); S.tbRighe = L;
			var u = 0, n = 0, ord = {}, gg = {};
			L.forEach(function (r) { u += r.u; n += r.nom; ord[r.o.id] = 1; gg[r.data] = 1; });
			kp.innerHTML = '';
			add(kp, [kpi('Turni', L.length, plur(Object.keys(ord).length, 'ordine', 'ordini')), kpi('Unità', u, 'ordinate'), kpi('Nomi', n, u ? Math.round(n / u * 100) + '% delle unità' : 'in lista'), kpi('Giorni', Object.keys(gg).length, 'con servizio')]);
			box.innerHTML = '';
			if (!L.length) { add(box, empty('Nessun turno', 'Cambia i filtri per vedere altri turni.')); document.getElementById('tb-n') && (document.getElementById('tb-n').textContent = ''); return; }
			var th = TB_COL.map(function (c) {
				return h('th', { class: (F.sort === c[0] ? 'on' : '') + (c[0] === 'u' || c[0] === 'nom' || c[0] === 't' ? ' n' : ''), onclick: function () { if (F.sort === c[0]) F.dir = -F.dir; else { F.sort = c[0]; F.dir = 1; } disegna(); } },
					c[1], F.sort === c[0] ? h('i', { text: F.dir > 0 ? ' ↑' : ' ↓' }) : null);
			});
			var rows = L.slice(0, 1500).map(function (r) {
				var d = dt(r.data);
				return h('tr', { class: r.stato === 'annullato' || r.stato === 'nondisp' ? 'off' : '', onclick: function () { if (find(r.o.id)) openOrdine(r.o.id); } },
					h('td', { class: 'd' }, h('b', { text: d.getDate() + ' ' + MM[d.getMonth()].slice(0, 3) }), h('small', { text: GS[d.getDay()] + ' ' + d.getFullYear() })),
					h('td', { class: 's', text: r.str }), h('td', { text: r.ev || '–' }), h('td', { class: 'n', text: r.t }), h('td', { class: 'o', text: r.ora + (r.o.turni.length > 1 ? ' · turno ' + r.t : '') }),
					h('td', { class: 'n', text: r.u }), h('td', { class: 'r', text: r.ruoli || '–' }),
					h('td', { class: 'n' + (r.stato === 'confermato' && r.nom < r.u ? ' warn' : '') }, r.nom + '/' + r.u),
					h('td', null, h('span', { class: 'badge s-' + r.stato, text: STATI[r.stato] || r.stato })));
			});
			add(box, h('div', { class: 'bop-scroll tb-scroll' }, h('table', { class: 'bop-table tb-db' }, h('thead', null, h('tr', null, th)), h('tbody', null, rows),
				h('tfoot', null, h('tr', null, h('td', { text: 'Totale' }), h('td', { text: plur(Object.keys(ord).length, 'ordine', 'ordini') }), h('td'), h('td', { class: 'n', text: L.length }), h('td'), h('td', { class: 'n', text: u }), h('td'), h('td', { class: 'n', text: n + '/' + u }), h('td'))))));
			var tn = document.getElementById('tb-n'); if (tn) tn.textContent = L.length > 1500 ? 'Mostrati i primi 1500 turni: l\'Excel li contiene tutti.' : plur(L.length, 'turno', 'turni') + ' · tocca una riga per aprire l\'ordine';
		}
		setTimeout(disegna, 0); disegna();
		return wrap;
	}
	function excelTabella() {
		var L = S.tbRighe || []; if (!L.length) { toast('Nessun turno da esportare', true); return; }
		var q = function (v) { v = String(v == null ? '' : v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
		var righe = [['Data', 'Struttura', 'Evento', 'Turno', 'Orario', 'Unità', 'Ruoli', 'Nomi in lista', 'Nominativi', 'Stato', 'Note', 'Nota interna']].concat(L.map(function (r) {
			return [r.data, r.str, r.ev, r.t, r.ora, r.u, r.ruoli, r.nom, r.nomi.join(', '), STATI[r.stato] || r.stato, r.o.note || '', r.o.interna || ''];
		}));
		var csv = '﻿' + righe.map(function (r) { return r.map(q).join(';'); }).join('\r\n');
		var a = h('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })), download: 'turni-' + (S.tf ? S.tf.per : 'tutti') + '.csv' });
		document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
		toast('File pronto: si apre con Excel');
	}

	/* ---------- persone: chi lavora con noi, conta dei turni dalle liste nominativi ---------- */

	// stesse informazioni di /admin/persone, calcolate dagli ordini dell'ultimo anno e dalla rubrica
	function persLocale() {
		var ch = function (n) { return String(n == null ? '' : n).replace(/\s+/g, ' ').trim().toLowerCase(); };
		var per = {}, pres = [];
		(S.data.persone || []).forEach(function (n) { var k = ch(n); if (k.length >= 2) per[k] = { k: k, nome: n }; });
		S.data.ordini.forEach(function (o) {
			if (o.stato === 'annullato') return;
			(o.nominativi || []).forEach(function (l, i) {
				var visti = {}, t = (o.turni || [])[i] || {};
				(l || []).forEach(function (n) {
					var k = ch(n); if (k.length < 2 || visti[k]) return; visti[k] = 1;
					if (!per[k]) per[k] = { k: k, nome: String(n).trim() };
					pres.push({ k: k, o: o.id, d: o.data, s: o.strutturaId || '', sn: o.struttura || '', t: i + 1, f: (t.inizio || '') + '–' + (t.fine || '') });
				});
			});
		});
		return { persone: Object.keys(per).map(function (k) { return per[k]; }).sort(function (a, b) { return a.nome.localeCompare(b.nome); }), presenze: pres };
	}
	function vPersone() {
		var wrap = h('div'), t = today();
		var F = S.pf || (S.pf = { per: t.slice(0, 7), str: '', q: '', vista: 'persone' });
		// l'ultima copia salvata sul telefono si mostra subito, poi si aggiorna
		if (!S.pers) { try { var cp = JSON.parse(localStorage.getItem('bop-c-persone') || 'null'); if (cp && cp.persone) { S.pers = cp; S.persLen = JSON.stringify(cp).length; } } catch (e) { } }
		if (!isAdm()) S.pers = persLocale(); // chi vede solo gli ordini: le persone si ricavano dagli ordini già caricati
		else if (!S.pers || S.persFetch) {
			S.persFetch = false;
			api('/admin/persone').then(function (r) { var prima = !S.pers; S.pers = r; if (S.view === 'persone' && !S.sheet && !S.wiz && (prima || JSON.stringify(r).length !== S.persLen)) { S.anim = prima; render(); } S.persLen = JSON.stringify(r).length; try { localStorage.setItem('bop-c-persone', JSON.stringify(r)); } catch (e) { } },
				function (e) { toast(e.message, true); });
		}
		var xl = h('button', { class: 'btn sm quiet', onclick: function () { excelPersone(); } }, ico('copy'), 'Excel');
		add(wrap, head('Chi lavora con noi', 'Persone', S.pers ? xl : null));
		if (!S.pers) { add(wrap, h('div', { class: 'bop-list' }, [1, 2, 3, 4].map(function () { return h('i', { class: 'sk row' }); }))); return wrap; }
		var P = S.pers, nomi = {};
		P.persone.forEach(function (p) { nomi[p.k] = p.nome; });
		var mesi = {}, anni = {}, strs = {};
		P.presenze.forEach(function (x) { mesi[x.d.slice(0, 7)] = 1; anni[x.d.slice(0, 4)] = 1; strs[x.s] = x.s === 'occ' ? 'Personalizzati' : x.sn; });
		mesi[t.slice(0, 7)] = 1;
		var selPer = h('select', { class: 'inp', 'aria-label': 'Periodo', onchange: function (e) { F.per = e.target.value; render(); } },
			Object.keys(mesi).sort().reverse().map(function (m) { return h('option', { value: m, selected: F.per === m, text: monthLabel(m) }); }),
			Object.keys(anni).sort().reverse().map(function (a) { return h('option', { value: a, selected: F.per === a, text: 'Anno ' + a }); }),
			h('option', { value: 'tutto', selected: F.per === 'tutto', text: 'Da sempre' }));
		var selStr = h('select', { class: 'inp', 'aria-label': 'Struttura', onchange: function (e) { F.str = e.target.value; render(); } },
			h('option', { value: '', text: 'Tutte le strutture' }),
			Object.keys(strs).sort(function (a, b) { return strs[a].localeCompare(strs[b]); }).map(function (k) { return h('option', { value: k, selected: F.str === k, text: strs[k] }); }));
		var q = h('input', { class: 'inp', type: 'search', placeholder: 'Cerca un nome', value: F.q, autocomplete: 'off', oninput: function (e) { F.q = e.target.value; disegna(); } });
		add(wrap, h('div', { class: 'pr-filtri' }, selPer, selStr));
		var pres = P.presenze.filter(function (x) { return (F.per === 'tutto' || (F.per.length === 4 ? x.d.slice(0, 4) === F.per : x.d.slice(0, 7) === F.per)) && (!F.str || x.s === F.str); });
		// aggregati
		var per = {}, turni = {}, primo = {};
		P.presenze.forEach(function (x) { if (!primo[x.k] || x.d < primo[x.k]) primo[x.k] = x.d; });
		pres.forEach(function (x) {
			var p = per[x.k] || (per[x.k] = { k: x.k, n: 0, by: {}, last: '' });
			p.n++; var sn = x.s === 'occ' ? x.sn : strs[x.s]; p.by[sn] = (p.by[sn] || 0) + 1; if (x.d > p.last) p.last = x.d;
			var tk = x.o + '-' + x.t; (turni[tk] || (turni[tk] = { d: x.d, sn: x.sn, f: x.f, t: x.t, o: x.o, k: [] })).k.push(x.k);
		});
		var nuove = Object.keys(per).filter(function (k) { var d = primo[k]; return F.per === 'tutto' || (F.per.length === 4 ? d.slice(0, 4) === F.per : d.slice(0, 7) === F.per); }).length;
		add(wrap, h('div', { class: 'bop-kpis k4', style: 'margin:4px 0 22px' },
			kpi('Persone', Object.keys(per).length, 'al lavoro'), kpi('Turni', Object.keys(turni).length, 'con lista'),
			kpi('Presenze', pres.length, 'nomi nei turni'), kpi('Nuove', nuove, F.per === 'tutto' ? 'nell\'elenco' : 'prima volta')));
		var vis = h('div', { class: 'bop-seg pr-seg' });
		[['persone', 'Per persona'], ['turni', 'Per turno']].forEach(function (o) { add(vis, h('button', { type: 'button', class: F.vista === o[0] ? 'on' : '', onclick: function () { F.vista = o[0]; render(); } }, o[1])); });
		add(wrap, h('div', { class: 'pr-bar' }, vis, h('label', { class: 'pr-q' }, ico('search'), q)));
		var lista = h('div');
		add(wrap, lista);
		var tutti = Object.keys(per).map(function (k) { return per[k]; });
		if (F.per === 'tutto' && !F.str) P.persone.forEach(function (p) { if (!per[p.k]) tutti.push({ k: p.k, n: 0, by: {}, last: '' }); });
		tutti.sort(function (a, b) { return b.n - a.n || (nomi[a.k] || a.k).localeCompare(nomi[b.k] || b.k); });
		var TT = Object.keys(turni).map(function (k) { return turni[k]; }).sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : a.sn.localeCompare(b.sn) || a.t - b.t; });
		S.prExp = { tutti: tutti, turni: TT, nomi: nomi, strs: Object.keys(strs).map(function (k) { return strs[k]; }).sort() };
		function disegna() {
			lista.innerHTML = '';
			var s = (F.q || '').trim().toLowerCase();
			if (F.vista === 'turni') {
				var T = s ? TT.filter(function (x) { return x.k.some(function (k) { return (nomi[k] || k).toLowerCase().indexOf(s) >= 0; }); }) : TT;
				if (!T.length) { add(lista, empty('Nessun turno', 'In questo periodo non ci sono liste nominativi salvate.')); return; }
				add(lista, h('div', { class: 'bop-list' }, T.slice(0, 300).map(function (x) {
					var d = dt(x.d);
					return h('button', { class: 'bop-row pr-turno', onclick: function () { if (find(x.o)) openOrdine(x.o); } },
						h('div', { class: 'bop-date' }, h('span', { text: GS[d.getDay()] }), h('b', { text: d.getDate() }), h('span', { text: MM[d.getMonth()].slice(0, 3) })),
						h('div', { class: 'body' }, h('div', { class: 'top' }, h('span', { class: 'name', text: x.sn })), h('div', { class: 'sub', text: 'Turno ' + x.t + orPr(x.f) + ' · ' + plur(x.k.length, 'persona', 'persone') }),
							h('div', { class: 'sub2', text: x.k.map(function (k) { return nomi[k] || k; }).join(', ') })));
				})));
				return;
			}
			var L = s ? tutti.filter(function (p) { return (nomi[p.k] || p.k).toLowerCase().indexOf(s) >= 0; }) : tutti;
			if (!L.length) { add(lista, empty(s ? 'Nessun nome trovato' : 'Nessuna persona', s ? 'Prova con un altro nome.' : 'I nomi arrivano da soli dalle liste nominativi che salvi negli ordini.')); return; }
			add(lista, h('div', { class: 'pr-list' }, L.slice(0, 400).map(function (p) {
				var nm = nomi[p.k] || p.k, by = Object.keys(p.by).sort(function (a, b) { return p.by[b] - p.by[a]; });
				return h('button', { class: 'pr-row' + (p.n ? '' : ' zero'), onclick: function () { S.sheet = { type: 'persona', k: p.k }; renderSheet(); } },
					h('span', { class: 'pr-av', text: sigla(nm) }),
					h('span', { class: 'pr-t' }, h('b', { text: nm }), h('small', { text: p.n ? by.map(function (b) { return b + ' ' + p.by[b]; }).join(' · ') : 'Nessun turno nel periodo' })),
					h('span', { class: 'pr-n' }, h('b', { text: p.n }), h('small', { text: p.n === 1 ? 'turno' : 'turni' })));
			})));
		}
		disegna();
		add(wrap, h('p', { class: 'dim', style: 'font-size:12.5px;margin-top:14px', text: 'Ogni nome scritto in una lista nominativi entra da solo nell\'elenco. Un turno conta una volta per persona.' }));
		return wrap;
	}
	function sPersona() {
		var k = S.sheet.k, P = S.pers, nm = k;
		P.persone.forEach(function (p) { if (p.k === k) nm = p.nome; });
		var L = P.presenze.filter(function (x) { return x.k === k; }).sort(function (a, b) { return a.d < b.d ? 1 : -1; });
		var by = {}; L.forEach(function (x) { var sn = x.sn; by[sn] = (by[sn] || 0) + 1; });
		var top = h('div', null, h('span', { class: 't-label', text: plur(L.length, 'turno', 'turni') + (L.length ? ' · dal ' + dayShort(L[L.length - 1].d) : '') }), h('h2', { class: 't-title', style: 'margin-top:8px', text: nm }));
		var b = h('div');
		if (Object.keys(by).length) add(b, h('div', { class: 'pr-by' }, Object.keys(by).sort(function (x, y) { return by[y] - by[x]; }).map(function (s) { return h('span', null, h('b', { text: by[s] }), s); })));
		if (!L.length) add(b, empty('Nessun turno', 'Questo nome non compare in liste di ordini attivi.'));
		else add(b, h('div', { class: 'bop-avvisi' }, L.map(function (x) {
			return h('button', { class: 'av', onclick: function () { if (find(x.o)) { closeSheet(); openOrdine(x.o); } } },
				h('span', { class: 'av-i' }, ico('cal')), h('span', { class: 'av-t' }, h('b', { text: dayLong(x.d) }), h('span', { text: x.sn + ' · turno ' + x.t + orPr(x.f) })));
		})));
		return sheetFrame(top, b);
	}
	function orPr(f) { f = String(f || '').replace(/^–|–$/g, ''); return f ? ' · ' + f : ''; }
	function excelPersone() {
		var X = S.prExp; if (!X) return;
		var F = S.pf, q = function (v) { v = String(v == null ? '' : v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
		var righe;
		if (F.vista === 'turni') righe = [['Data', 'Struttura', 'Turno', 'Orario', 'Persone', 'Nomi']].concat(X.turni.map(function (x) { return [x.d, x.sn, x.t, orPr(x.f).slice(3), x.k.length, x.k.map(function (k) { return X.nomi[k] || k; }).join(', ')]; }));
		else righe = [['Nome', 'Turni'].concat(X.strs)].concat(X.tutti.map(function (p) { return [X.nomi[p.k] || p.k, p.n].concat(X.strs.map(function (s) { return p.by[s] || 0; })); }));
		var csv = '﻿' + righe.map(function (r) { return r.map(q).join(';'); }).join('\r\n');
		var a = h('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })), download: 'persone-' + (F.per === 'tutto' ? 'da-sempre' : F.per) + (F.vista === 'turni' ? '-turni' : '') + '.csv' });
		document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
		toast('File pronto: si apre con Excel');
	}


	/* ---------- schede dal basso ---------- */

	/* chiudere una scheda con modifiche non salvate: prima si chiede */
	function tentaChiudi(dopo) {
		if (S.sheet && S.sheet.dirty) { S.sheet.esci = true; renderSheet(); var bd = document.querySelector('.bop-sheet .sh-body'); if (bd) bd.scrollTop = 0; return; }
		closeSheet(); if (dopo) dopo();
	}
	function closeSheet() { S.sheet = null; var b = document.querySelector('.bop-sheet-bg'); if (b) b.remove(); document.documentElement.style.overflow = ''; }
	function sheetFrame(top, body) {
		var bg = h('div', { class: 'bop-sheet-bg', onclick: function (e) { if (e.target === bg) tentaChiudi(function () { if (S.wiz) renderWiz(); }); } },
			h('div', { class: 'bop-sheet', role: 'dialog', 'aria-modal': 'true' }, h('div', { class: 'grab' }),
				h('div', { class: 'sh-top' }, h('div', { style: 'min-width:0' }, top), h('button', { class: 'x', 'aria-label': S.sheet && S.sheet.back ? 'Torna alla giornata' : 'Chiudi', onclick: function () { var bk = S.sheet && S.sheet.back; tentaChiudi(function () { if (bk) openGiorno(bk); }); } }, ico(S.sheet && S.sheet.back ? 'back' : 'x'))),
				S.sheet && S.sheet.esci ? h('div', { class: 'bop-confirm sh-ask' }, h('p', { text: 'Ci sono modifiche non salvate. Uscendo andranno perse.' }),
					h('div', { class: 'row' }, h('button', { class: 'btn sm ghost', onclick: function () { S.sheet.esci = false; renderSheet(); } }, 'Resta e salva'),
						h('button', { class: 'btn sm quiet', onclick: function () { var bk = S.sheet.back; S.sheet.dirty = false; closeSheet(); if (bk) openGiorno(bk); else if (S.wiz) renderWiz(); } }, 'Esci senza salvare'))) : null,
				h('div', { class: 'sh-body' }, body)));
		return bg;
	}
	function renderSheet() {
		var old = document.querySelector('.bop-sheet-bg'), keep = old ? old.querySelector('.sh-body').scrollTop : 0;
		if (old) old.remove();
		if (!S.sheet) { if (old) document.documentElement.style.overflow = ''; return; }
		var f = { ordine: sOrdine, chiusura: sChiusura, turno: sTurno, giorno: sGiorno, lista: sLista, avvisi: sAvvisi, persona: sPersona }[S.sheet.type];
		var el = f(); if (old) el.classList.add('still'); root.appendChild(el);
		el.querySelector('.sh-body').scrollTop = keep;
		document.documentElement.style.overflow = 'hidden';
	}

	/* ---------- avvisi (campanella) ---------- */
	function avvisi() {
		var per = OWNER ? 'adm' : 'dir', out = [];
		(S.data && S.data.ordini || []).forEach(function (o) { (o.eventi || []).forEach(function (e) { if (e.per === per) out.push({ e: e, o: o }); }); });
		return out.sort(function (a, b) { return b.e.ts - a.e.ts; }).slice(0, 40);
	}
	function ultimaModifica(o) { var m = (o.eventi || []).filter(function (e) { return e.per === 'adm' && e.tipo === 'modificato'; }); return m.length ? m[m.length - 1] : null; }
	function nonLetti() { var v = (S.data && S.data.visto) || 0; return avvisi().filter(function (x) { return x.e.ts > v; }); }
	function nomeAvviso(o) { return (OWNER ? o.struttura + ' · ' : '') + dayLong(o.data); }
	var ICO_AVV = { lista: 'list', confermato: 'check', pronto: 'check', nondisp: 'alert', annullato: 'trash', messaggio: 'msg', modificato: 'edit', nuovo: 'plus', inviato: 'clock' };
	function openAvvisi() {
		var v = S.data.visto || 0;
		S.sheet = { type: 'avvisi', visto: v }; renderSheet();
		S.data.visto = Date.now(); render();
		api(OWNER ? '/admin/visto' : '/dir/visto', {}).then(function (r) { if (r && r.visto) S.data.visto = Math.max(S.data.visto, r.visto); }).catch(function () {});
	}
	function fa(ts) {
		var m = Math.round((Date.now() - ts) / 60000);
		if (m < 1) return 'adesso'; if (m < 60) return m + ' min fa';
		var hh = Math.round(m / 60); if (hh < 24) return hh + (hh === 1 ? ' ora fa' : ' ore fa');
		return quando(ts);
	}
	function sAvvisi() {
		var L = avvisi(), v = S.sheet.visto, nuovi = L.filter(function (x) { return x.e.ts > v; }).length;
		var top = h('div', null, h('span', { class: 't-label', text: nuovi ? plur(nuovi, 'nuovo', 'nuovi') : 'Tutto letto' }), h('h2', { class: 't-title', style: 'margin-top:8px', text: 'Avvisi' }));
		var b = h('div');
		if (!L.length) add(b, empty('Nessun avviso', OWNER ? 'Qui arrivano nuovi ordini, modifiche e annullamenti.' : 'Qui arrivano conferme, liste nominativi e messaggi da Boffa Eventi.'));
		else add(b, h('div', { class: 'bop-avvisi' }, L.map(function (x) {
			var nv = x.e.ts > v;
			return h('button', { class: 'av' + (nv ? ' nuovo' : '') + (x.e.tipo === 'lista' ? ' lista' : ''), onclick: function () { closeSheet(); openOrdine(x.o.id); } },
				h('span', { class: 'av-i' }, ico(ICO_AVV[x.e.tipo] || 'bell')),
				h('span', { class: 'av-t' }, h('b', { text: x.e.testo }), h('span', { text: nomeAvviso(x.o) }), h('small', { text: fa(x.e.ts) })),
				nv ? h('i', { class: 'av-dot', 'aria-label': 'nuovo' }) : null);
		})));
		return sheetFrame(top, b);
	}

	function openOrdine(id) { listaVista(find(id)); var back = S.sheet && S.sheet.type === 'giorno' ? S.sheet.d : null; S.sheet = { type: 'ordine', id: id, o: find(id), confirm: null, back: back }; renderSheet(); }

	function recap(o) {
		var box = h('div', { class: 'bop-recap' });
		if (o.evento) add(box, h('div', { class: 'ln' }, h('span', { class: 'k', text: o.strutturaId === 'occ' ? 'Luogo' : 'Evento' }), h('span', { class: 'v', text: o.evento })));
		o.turni.forEach(function (t, i) {
			add(box, h('div', { class: 'tr' }, h('span', { class: 'ora', text: oraTurno(t) }),
				h('span', { class: 'det', text: o.modulo === 'ruoli' || t.pasto ? detTurno(o, t) : (t.fine ? fmtOre(durata(t.inizio, t.fine)) + ' ore' : 'Fine da definire') }),
				h('span', { class: 'q', text: t.unita })));
		});
		add(box, h('div', { class: 'total' }, h('span', { text: o.perGiorno ? 'Persone al giorno' : OWNER ? 'Totale unità' : 'Totale persone' }), h('b', { text: o.unita })));
		return box;
	}
	function track(o) {
		if (o.stato === 'annullato' || o.stato === 'nondisp') return null;
		var i = o.stato === 'pronto' || o.stato === 'confermato' ? 1 : 0;
		return h('div', { class: 'bop-track' }, ['Inviato', 'Confermato'].map(function (l, k) { return h('div', { class: k <= i ? 'on' : '' }, h('span', { text: l })); }));
	}
	function chiusuraBox(o) {
		var c = o.chiusura;
		var box = h('div', { class: 'bop-recap' });
		c.turni.forEach(function (t, i) {
			add(box, h('div', { class: 'tr' }, h('span', { class: 'ora', text: t.inizio + '–' + t.fine }),
				h('span', { class: 'det', text: fmtOre(durata(t.inizio, t.fine)) + ' ore · ordinati ' + (o.turni[i] ? o.turni[i].unita : '–') }), h('span', { class: 'q', text: t.presenti })));
		});
		add(box, h('div', { class: 'ln' }, h('span', { class: 'k', text: 'Esito' }), h('span', { class: 'v', text: c.esito })));
		if (c.firma) add(box, h('div', { class: 'ln' }, h('span', { class: 'k', text: 'Direttore di turno' }), h('span', { class: 'v', text: c.firma })));
		add(box, h('div', { class: 'total' }, h('span', { text: 'Presenti · ' + fmtOre(oreReali(o)) + ' ore-persona' }), h('b', { text: presenti(o) })));
		return h('div', null, box, c.note ? h('div', { class: 'bop-note', style: 'margin-top:10px', text: c.note }) : null);
	}

	function sOrdine() {
		var o = S.sheet.o, sh = S.sheet;
		if (!o) { closeSheet(); return h('div'); }
		var t = today(), editable = o.data >= t && o.stato !== 'annullato';
		var top = h('div', null, OWNER ? h('div', { class: 'bop-strhead' }, sig(o.struttura), o.struttura) : null, h('span', { class: 't-label', text: 'Ordine n. ' + o.numero }),
			h('h2', { class: 't-title', style: 'margin:8px 0 10px', text: dayLong(o.data) }), badge(o));
		var b = h('div');
		var tr = track(o); if (tr) add(b, h('div', { style: 'margin-bottom:22px' }, tr));
		if (o.stato === 'nondisp') add(b, h('div', { class: 'bop-note', style: 'margin-bottom:18px', text: 'Ordine negato: per questo giorno non riusciamo a coprire la richiesta. ' + (o.messaggio ? '' : 'Vi contattiamo noi.') }));

		if (!OWNER && o.messaggio) {
			add(b, sec('Da Boffa Eventi'));
			var rg = h('div', { class: 'bop-recap' });
			if (o.messaggio) add(rg, h('div', { class: 'ln', style: 'display:block' }, h('p', { class: 'bop-msg', style: 'margin:0', text: o.messaggio })));
			add(b, rg);
		}
		if (!OWNER && o.squadraInviata && o.squadra) {
			add(b, sec('Lista nominativi', h('span', { class: 'dim', style: 'font-size:12px', text: quando(o.squadraInviata) })));
			add(b, h('div', { class: 'bop-recap' }, squadraBox(o, o.squadra), h('button', { class: 'more-copy', onclick: function () { copy(testoLista(o, o.squadra, true), 'Lista copiata'); } }, ico('copy'), 'Copia lista come testo')));
		}
		add(b, sec(o.turni.length > 1 ? plur(o.turni.length, 'turno', 'turni') : 'Turno'));
		add(b, recap(o));
		if (o.note) { add(b, sec('Raccomandazioni')); add(b, h('div', { class: 'bop-note', text: o.note })); }

		if (OWNER) add(b, ownerPanel(o));
		if (OWNER) {
			if ((o.eventi || []).length) add(b, sec('Cronologia'));
			if ((o.eventi || []).length)
			add(b, h('ol', { class: 'bop-crono' }, (o.eventi || []).slice().reverse().map(function (e) {
				return h('li', { class: e.tipo === 'modificato' && e.per === 'adm' ? 'mod' : '' }, h('time', { text: quando(e.ts) }), h('span', { text: e.testo }));
			})));
		}
		else {
			var acts = h('div', { class: 'bop-actions' });
			if (daChiudere(o)) add(acts, h('button', { class: 'btn', onclick: function () { openChiusura(o.id); } }, ico('check'), 'Chiudi servizio'));
			if (o.stato !== 'annullato') add(acts, h('button', { class: 'btn ghost', onclick: function () { closeSheet(); openWiz(null, { copia: o }); } }, ico('copy'), 'Duplica su un altro giorno'));
			if (editable) {
				add(acts, h('button', { class: 'btn ghost', onclick: function () { closeSheet(); openWiz(o); } }, ico('edit'), 'Modifica'));
				add(acts, h('button', { class: 'btn quiet', onclick: function () { sh.confirm = 'annulla'; renderSheet(); } }, 'Annulla ordine'));
			}
			add(b, acts);
			if (sh.confirm === 'annulla') {
				add(b, h('div', { class: 'bop-confirm' }, h('p', { text: 'Annullare l\'ordine di ' + dayLong(o.data).toLowerCase() + '? Ci arriva subito un avviso.' }),
					h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: function (e) { e.currentTarget.disabled = true; dirAct(o, { azione: 'annulla' }, 'Ordine annullato'); } }, 'Sì, annulla'),
						h('button', { class: 'btn sm ghost', onclick: function () { sh.confirm = null; renderSheet(); } }, 'No'))));
			}
			if (o.stato === 'inviato' && editable) add(b, h('p', { class: 'soft', style: 'font-size:13.5px;margin-top:16px;text-align:center', text: 'Potete modificare l\'ordine fino al giorno del servizio. Per cambi dell\'ultimo momento chiamateci.' }));
		}
		return sheetFrame(top, b);
	}
	function dirAct(o, body, msg) {
		api('/dir/ordini/' + o.id, body).then(function (n) { upsert(n); closeSheet(); render(); toast(msg); }).catch(function (e) { toast(e.message, true); renderSheet(); });
	}

	function ownerPanel(o) {
		var sh = S.sheet;
		if (!sh.draft) sh.draft = { messaggio: o.messaggio || '', interna: o.interna || '' };
		var d = sh.draft;
		function mark() { sh.dirty = true; }
		var wrap = h('div');
		if (tardivo(o)) add(wrap, h('p', { class: 'bop-late block', text: testoPreavviso(o) + ': ordine arrivato ' + quando(o.creato) }));
		add(wrap, sec('Gestione'));
		var cur = o.stato === 'pronto' ? 'confermato' : o.stato;
		function setStato(k, btn, msg) {
			btn.disabled = true;
			api('/admin/ordini/' + o.id, Object.assign({ stato: k }, d)).then(function (n) { upsert(n); sh.o = n; sh.draft = null; sh.dirty = false; renderSheet(); render(); toast(msg); })
				.catch(function (er) { btn.disabled = false; toast(er.message, true); });
		}
		add(wrap, h('div', { class: 'bop-decide' },
			h('button', { class: 'ok' + (cur === 'confermato' ? ' on' : ''), onclick: function (e) { setStato('confermato', e.currentTarget, 'Ordine confermato'); } }, ico('check'), cur === 'confermato' ? 'Confermato' : 'Conferma'),
			h('button', { class: cur === 'nondisp' ? 'on' : '', onclick: function () { if (cur === 'nondisp') return; sh.confirm = 'stato:nondisp'; renderSheet(); } }, ico('x'), cur === 'nondisp' ? 'Negato' : 'Nega'),
			h('button', { class: cur === 'annullato' ? 'on' : '', onclick: function () { if (cur === 'annullato') return; sh.confirm = 'stato:annullato'; renderSheet(); } }, ico('trash'), cur === 'annullato' ? 'Annullato' : 'Annulla')));
		if (sh.confirm === 'stato:nondisp' || sh.confirm === 'stato:annullato') {
			var kk = sh.confirm.slice(6), avv = o.strutturaId !== 'occ' ? ' ' + o.struttura + ' riceve subito l\'avviso.' : '';
			add(wrap, h('div', { class: 'bop-confirm', style: 'margin:-6px 0 18px' }, h('p', { text: (kk === 'annullato' ? 'Annullare questo ordine?' : 'Negare questo ordine? Vuol dire che non riuscite a coprirlo.') + avv }),
				h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: function (e) { sh.confirm = null; setStato(kk, e.currentTarget, kk === 'annullato' ? 'Ordine annullato' : 'Ordine negato'); } }, kk === 'annullato' ? 'Sì, annulla' : 'Sì, nega'),
					h('button', { class: 'btn sm ghost', onclick: function () { sh.confirm = null; renderSheet(); } }, 'No'))));
		}
		function inp(key, label, ph, area, hint) {
			var el = h(area ? 'textarea' : 'input', { class: 'inp', placeholder: ph, oninput: function (e) { d[key] = e.target.value; mark(); } });
			el.value = d[key];
			return h('label', { class: 'bop-field' }, h('span', { class: 't-label' }, label, hint ? h('span', { class: 'opt', text: '  ' + hint }) : null), el);
		}
		if (o.stato === 'confermato' || o.stato === 'pronto') {
			add(wrap, h('button', { class: 'bop-banner', style: 'margin:0 0 18px', onclick: function () { openLista(o.id, sh.back); } }, ico('list'),
				h('div', null, h('b', { text: 'Lista nominativi' }), h('span', { text: nNomi(o) + ' di ' + o.unita + (o.squadraInviata ? (listaCambiata(o) ? ' · da reinviare' : ' · inviata') : ' · da compilare') })), ico('next')));
		}
		add(wrap, inp('messaggio', 'Messaggio al direttore', 'Lo legge il direttore nell\'ordine', true));
		add(wrap, inp('interna', 'Nota interna', 'Solo per il team', true, 'non visibile'));
		if (o.squadraInviata) add(wrap, h('div', { class: 'bop-sent' + (listaCambiata(o) ? '' : ' ok'), style: 'margin:-4px 0 14px;border:1px solid var(--line);border-radius:12px' }, ico(listaCambiata(o) ? 'clock' : 'check'),
			listaCambiata(o) ? 'Nominativi cambiati dopo l\'invio: reinvia la lista' : 'Lista inviata ' + aS(o.struttura) + ' ' + quando(o.squadraInviata) + ' · ' + vistaTxt(o)));
		add(wrap, h('div', { class: 'bop-actions', style: 'margin-top:4px' },
			h('button', { class: 'btn', onclick: function (e) {
				var btn = e.currentTarget; btn.disabled = true;
				api('/admin/ordini/' + o.id, d).then(function (n) { upsert(n); sh.o = n; sh.draft = null; sh.dirty = false; renderSheet(); render(); toast('Ordine aggiornato'); })
					.catch(function (er) { btn.disabled = false; toast(er.message, true); });
			} }, ico('check'), 'Salva'),
			h('button', { class: 'btn ghost', onclick: function () { copy(testoOrdine(Object.assign({}, o, d)), 'Testo copiato per WhatsApp'); } }, ico('msg'), 'Copia per WhatsApp')));
		var more = h('div', { class: 'bop-actions', style: 'margin-top:8px' });
		add(more, h('button', { class: 'btn quiet', onclick: function () { closeSheet(); openWiz(null, { copia: o }); } }, ico('copy'), 'Duplica su un altro giorno'));
		add(more, h('button', { class: 'btn quiet', onclick: function () { closeSheet(); openWiz(o); } }, ico('edit'), 'Modifica turni'));
		if (S.data.titolare) add(more, h('button', { class: 'btn quiet', onclick: function () { sh.confirm = 'elimina'; renderSheet(); } }, ico('trash'), 'Elimina ordine'));
		add(wrap, more);
		if (sh.confirm === 'elimina') add(wrap, h('div', { class: 'bop-confirm' },
			h('p', { text: 'L\'ordine verrà cancellato del tutto, con turni e lista nominativi, e non si potrà recuperare.' + (attivo(o) && o.data >= today() && o.strutturaId !== 'occ' ? ' ' + o.struttura + ' riceverà un avviso.' : '') }),
			h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: function (e) {
				var btn = e.currentTarget; btn.disabled = true;
				api('/admin/ordini/' + o.id, { elimina: true }).then(function () {
					S.data.ordini = S.data.ordini.filter(function (x) { return x.id !== o.id; }); S.lastJ = '';
					try { localStorage.setItem(CKEY, JSON.stringify(S.data)); } catch (x) {}
					closeSheet(); render(); toast('Ordine eliminato');
				}).catch(function (er) { btn.disabled = false; toast(er.message, true); });
			} }, 'Sì, elimina'), h('button', { class: 'btn sm ghost', onclick: function () { sh.confirm = null; renderSheet(); } }, 'Annulla'))));
		add(wrap, h('p', { class: 'dim', style: 'font-size:12.5px;margin-top:14px;text-align:center', text: (o.daAgenzia ? 'Inserito da Boffa Eventi' : 'Inviato dal direttore') + ' · ' + new Date(o.creato).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) }));
		return wrap;
	}

	/* ---------- lista nominativi ---------- */

	/* lista nominativi: una struttura (openLista) o tutta la giornata (openListaGiorno), con spostamenti tra turni e tra strutture */
	function valsDi(o) { return o.turni.map(function (t, i) { var sl = slots(o, t), l = nomi(o, i).slice(); while (l.length < sl.length) l.push(''); return l; }); }
	function rolesDi(o, vals) { return o.turni.map(function (t, i) { var sl = slots(o, t), r = []; for (var q = 0; q < vals[i].length; q++) r.push(ruoloRiga(o.ruoliRighe, sl, i, q)); return r; }); }
	function openLista(id, back) {
		var o = find(id);
		S.sheet = { type: 'lista', os: [o], back: back || null, vals: [valsDi(o)] }; S.sheet.roles = [rolesDi(o, S.sheet.vals[0])];
		renderSheet();
	}
	function openListaGiorno(d) {
		var os = S.data.ordini.filter(function (o) { return o.data === d && (o.stato === 'confermato' || o.stato === 'pronto'); }).sort(function (a, b) { return a.struttura.localeCompare(b.struttura); });
		if (!os.length) { toast('Nessun ordine confermato in questo giorno', true); return; }
		S.sheet = { type: 'lista', os: os, back: d, giorno: d, vals: os.map(valsDi) }; S.sheet.roles = os.map(function (o, oi) { return rolesDi(o, S.sheet.vals[oi]); });
		renderSheet();
	}
	function sLista() {
		var sh = S.sheet, os = sh.os, multi = os.length > 1;
		var totU = os.reduce(function (a, o) { return a + o.unita; }, 0);
		var cnt = h('span', { class: 'cnt' });
		var top = h('div', null, h('span', { class: 't-label', text: multi ? 'Liste della giornata' : 'Lista nominativi' }), h('div', { style: 'margin-top:8px' }, cnt));
		var b = h('div'), k = 0;
		var kn = function (x) { return String(x || '').replace(/\s+/g, ' ').trim().toLowerCase(); };
		var fuori = {}; // nomi già in liste di altri ordini dello stesso giorno
		S.data.ordini.forEach(function (x) { if (x.data !== os[0].data || !attivo(x) || os.some(function (y) { return y.id === x.id; })) return; (x.nominativi || []).forEach(function (l) { (l || []).forEach(function (nm) { var k2 = kn(nm); if (k2) fuori[k2] = x.struttura; }); }); });
		var dupBox = h('p', { class: 'np-dup', hidden: true });
		function count() {
			var n = 0, c = {};
			sh.vals.forEach(function (ov) { ov.forEach(function (l) { l.forEach(function (x) { var k2 = kn(x); if (k2) { n++; c[k2] = (c[k2] || 0) + 1; } }); }); });
			cnt.textContent = n + ' di ' + totU + ' inseriti'; cnt.classList.toggle('full', n >= totU);
			var rip = 0, alt = [];
			[].forEach.call(b.querySelectorAll('.np-line input.inp'), function (el) {
				var k2 = kn(el.value), d2 = k2 && (c[k2] > 1 || fuori[k2]);
				el.parentNode.classList.toggle('dup', !!d2); el.title = d2 ? (fuori[k2] ? 'Già in lista da ' + fuori[k2] : 'Nome ripetuto') : '';
			});
			Object.keys(c).forEach(function (k2) { if (c[k2] > 1) rip++; if (fuori[k2]) alt.push(fuori[k2]); });
			var tx = [rip ? plur(rip, 'nome scritto due volte', 'nomi scritti due volte') : '', alt.length ? plur(alt.length, 'nome è', 'nomi sono') .replace(/^(\d+) /, '$1 ') + ' già in lista per ' + alt.filter(function (v, i, a) { return a.indexOf(v) === i; }).join(', ') + ' lo stesso giorno' : ''].filter(Boolean).join(' · ');
			dupBox.hidden = !tx; dupBox.textContent = tx ? 'Attenzione: ' + tx + '.' : '';
		}
		/* suggerimenti dalla rubrica Persone mentre si scrive: niente refusi né doppioni */
		var RUB = (S.data.persone || []).slice();
		var sugEl = null;
		function togliSug() { if (sugEl) { sugEl.remove(); sugEl = null; } }
		function suggerisci(el, l, q) {
			togliSug();
			var v = kn(el.value); if (v.length < 2) return;
			var usati = {}; sh.vals.forEach(function (ov) { ov.forEach(function (ll) { ll.forEach(function (x) { usati[kn(x)] = 1; }); }); });
			var parole = v.split(' ');
			var trovati = RUB.filter(function (n) {
				var k2 = kn(n); if (k2 === v || usati[k2] || fuori[k2]) return false;
				var w = k2.split(' ');
				return parole.every(function (p) { return w.some(function (x) { return x.indexOf(p) === 0; }); });
			}).slice(0, 4);
			if (!trovati.length) return;
			sugEl = h('div', { class: 'np-sug', role: 'listbox', 'aria-label': 'Nomi dalla rubrica' }, trovati.map(function (n) {
				return h('button', { type: 'button', role: 'option', text: n,
					onpointerdown: function (e) { e.preventDefault(); },
					onclick: function () {
						el.value = n; l[q] = n; sh.dirty = true; el.parentNode.classList.add('filled'); togliSug(); count();
						var all = Array.prototype.slice.call(b.querySelectorAll('input.inp')), x = all.indexOf(el); if (all[x + 1]) all[x + 1].focus();
					} });
			}));
			el.parentNode.after(sugEl);
		}
		var note = h('div', { class: 'bop-notepad' });
		add(note, h('h3', { class: 'np-date', text: dataTitolo(os[0].data) }));
		add(note, dupBox);
		if (multi) add(note, h('p', { class: 'np-hint', text: 'Tieni premuto ⋮⋮ e trascina un nome in un altro turno o in un\'altra struttura. I numeri si rimettono in ordine da soli.' }));
		add(b, note);
		os.forEach(function (o, oi) {
			var sec2 = h('div', { class: 'np-str-box' + (multi ? ' multi' : '') }, h('p', { class: 'np-str', text: o.struttura }));
			if (multi) k = 0; // la numerazione riparte per ogni struttura
			o.turni.forEach(function (t, i) {
				var sl = slots(o, t), l = sh.vals[oi][i], rr = sh.roles[oi][i];
				var box = h('div', { class: 'np-turno', 'data-o': oi, 'data-t': i }, h('p', { class: 'np-t', text: turnoCorto(t) }));
				l.forEach(function (v, q) {
					k++;
					var inp = h('input', { class: 'inp', id: 'nome-' + o.id + '-' + i + '-' + q, placeholder: 'Posto libero', autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'next', 'aria-label': 'Nominativo ' + k + (rr[q] ? ', ' + rr[q] : '') + ', ' + o.struttura + ', turno ' + turnoCorto(t),
						oninput: function (e) { l[q] = e.target.value; sh.dirty = true; e.target.parentNode.classList.toggle('filled', !!e.target.value.trim()); count(); suggerisci(e.target, l, q); },
						onfocus: function (e) { suggerisci(e.target, l, q); }, onblur: function () { setTimeout(togliSug, 150); },
						onkeydown: function (e) { if (e.key === 'Enter') { e.preventDefault(); var all = Array.prototype.slice.call(b.querySelectorAll('input.inp')), x = all.indexOf(e.target); if (all[x + 1]) all[x + 1].focus(); } } });
					inp.value = v;
					var extra = q >= sl.length;
					var grip = h('button', { type: 'button', class: 'np-drag', 'aria-label': 'Sposta riga ' + k + ' (trascina, oppure frecce su e giù)',
						onpointerdown: function (e) { dragStart(e, oi, i, q); },
						onkeydown: function (e) { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); passo(oi, i, q, e.key === 'ArrowUp' ? -1 : 1); } } }, ico('grip'));
					add(box, h('div', { class: 'np-line' + (v ? ' filled' : '') + (extra ? ' extra' : ''), 'data-o': oi, 'data-t': i, 'data-q': q },
						h('span', { class: 'n', text: k + '.' }), inp, rr[q] ? h('em', { text: rr[q] }) : null,
						extra && !v ? h('button', { type: 'button', class: 'np-x', 'aria-label': 'Togli riga vuota', onclick: function () { l.splice(q, 1); rr.splice(q, 1); renderSheet(); } }, ico('x')) : null,
						grip));
				});
				add(box, h('button', { type: 'button', class: 'np-add', onclick: function () { l.push(''); rr.push(''); sh.dirty = true; renderSheet(); setTimeout(function () { var el = document.getElementById('nome-' + o.id + '-' + i + '-' + (l.length - 1)); if (el) el.focus(); }, 30); } }, ico('plus'), 'Aggiungi riga'));
				add(sec2, box);
			});
			add(note, sec2);
		});
		count();
		/* spostare: nella riga d'arrivo vuota il nome si sposta; se è piena, i due si scambiano */
		function sposta(fo, fi, fq, to, ti, tq) {
			if (fo === to && fi === ti && fq === tq) return;
			var src = sh.vals[fo][fi], dst = sh.vals[to][ti], v = src[fq];
			var rs = sh.roles[fo][fi], rd = sh.roles[to][ti];
			var pushed = tq >= dst.length;
			if (pushed) { dst.push(''); rd.push(''); }
			var vuota = !(dst[tq] || '').trim(), ruolo = rs[fq];
			src[fq] = dst[tq]; dst[tq] = v;
			/* il ruolo viaggia con la persona; se l'arrivo era vuoto, il posto lasciato conserva il suo ruolo (si vede cosa manca) */
			if (vuota) rd[tq] = ruolo; else { rs[fq] = rd[tq]; rd[tq] = ruolo; }
			sh.dirty = true;
			function riga(a, c, r) { return document.querySelector('.np-line[data-o="' + a + '"][data-t="' + c + '"][data-q="' + r + '"]'); }
			var A = riga(fo, fi, fq), B = pushed ? null : riga(to, ti, tq);
			if (A && B && !A.classList.contains('extra') && !B.classList.contains('extra')) {
				/* scambio sul posto: nessun ricaricamento del foglio */
				[[A, src[fq], rs[fq]], [B, dst[tq], rd[tq]]].forEach(function (p) {
					var inp = p[0].querySelector('input'), em = p[0].querySelector('em'); inp.value = p[1]; p[0].classList.toggle('filled', !!(p[1] || '').trim());
					if (p[2]) { if (!em) { em = h('em'); inp.parentNode.insertBefore(em, inp.nextSibling); } em.textContent = p[2]; } else if (em) em.remove();
					p[0].classList.remove('moved-in', 'moved-out'); void p[0].offsetWidth; });
			} else renderSheet();
			[[to, ti, tq, 'moved-in'], [fo, fi, fq, 'moved-out']].forEach(function (p) { var el = document.querySelector('.np-line[data-o="' + p[0] + '"][data-t="' + p[1] + '"][data-q="' + p[2] + '"]'); if (el) el.classList.add(p[3]); });
			var name = (v || '').trim();
			if (name && (fo !== to || fi !== ti)) toast(name + ' → ' + (fo !== to ? os[to].struttura + ', ' : '') + turnoCorto(os[to].turni[ti]));
			setTimeout(function () { var g = document.querySelector('.np-line[data-o="' + to + '"][data-t="' + ti + '"][data-q="' + tq + '"] .np-drag'); if (g) g.focus({ preventScroll: true }); }, 20);
		}
		function passo(oi, i, q, d) {
			var flat = []; sh.vals.forEach(function (ov, a) { ov.forEach(function (l, c) { l.forEach(function (x, r) { flat.push([a, c, r]); }); }); });
			var x = flat.findIndex(function (p) { return p[0] === oi && p[1] === i && p[2] === q; }), y = flat[x + d];
			if (y) sposta(oi, i, q, y[0], y[1], y[2]);
		}
		function dragStart(e, oi, i, q) {
			if (e.button && e.button !== 0) return;
			e.preventDefault();
			var line = e.currentTarget.closest('.np-line'), body = line.closest('.sh-body'), sheetEl = line.closest('.bop-sheet');
			var val = (sh.vals[oi][i][q] || '').trim() || 'Posto libero';
			var dest = h('small', { text: 'Trascinate su una riga' });
			var ghost = h('div', { class: 'np-ghost' }, h('span', { class: 'gi' }, ico('grip')), h('div', null, h('b', { text: val }), dest));
			document.body.appendChild(ghost);
			var r0 = line.getBoundingClientRect(), offY = e.clientY - r0.top;
			ghost.style.width = r0.width + 'px';
			line.classList.add('dragging'); sheetEl.classList.add('np-dragmode');
			if (navigator.vibrate) try { navigator.vibrate(12); } catch (x) {}
			var tgt = null, raf = 0, px = e.clientX, py = e.clientY, sx = e.clientX, gx = r0.left, gy = r0.top;
			function hit() {
				ghost.style.visibility = 'hidden';
				var el = document.elementFromPoint(px, py);
				ghost.style.visibility = '';
				var ln = el && el.closest ? el.closest('.np-line') : null;
				var tb = !ln && el && el.closest ? el.closest('.np-turno') : null;
				var nt = ln || tb; if (nt === line) nt = null;
				if (nt !== tgt) {
					if (tgt) tgt.classList.remove('drop', 'swap', 'into');
					tgt = nt;
					if (tgt) {
						var to = +tgt.getAttribute('data-o'), ti = +tgt.getAttribute('data-t'), where = (to !== oi ? os[to].struttura + ' · ' : '') + turnoCorto(os[to].turni[ti]);
						if (tgt.classList.contains('np-line')) {
							var other = (sh.vals[to][ti][+tgt.getAttribute('data-q')] || '').trim();
							tgt.classList.add('drop', other ? 'swap' : 'into');
							dest.textContent = other ? '⇄ Scambia con ' + other + ' · ' + where : '↓ Qui · ' + where;
						} else { tgt.classList.add('drop', 'into'); dest.textContent = '↓ Primo posto libero · ' + where; }
						if (navigator.vibrate) try { navigator.vibrate(5); } catch (x) {}
					} else dest.textContent = 'Trascinate su una riga';
				}
			}
			function frame() {
				gx += (r0.left + Math.max(-12, Math.min(12, (px - sx) * 0.1)) - gx) * 0.5; gy += (py - offY - gy) * 0.5;
				ghost.style.transform = 'translate3d(' + gx + 'px,' + gy + 'px,0) scale(1.02)';
				var r = body.getBoundingClientRect(), edge = 90;
				if (py < r.top + edge) body.scrollTop -= Math.ceil((r.top + edge - py) / 6);
				else if (py > r.bottom - edge) body.scrollTop += Math.ceil((py - (r.bottom - edge)) / 6);
				hit();
				raf = requestAnimationFrame(frame);
			}
			raf = requestAnimationFrame(frame);
			function mv(ev) { px = ev.clientX; py = ev.clientY; }
			function up() {
				document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
				cancelAnimationFrame(raf); line.classList.remove('dragging'); sheetEl.classList.remove('np-dragmode');
				if (!tgt) { ghost.classList.add('back'); var rb = line.getBoundingClientRect(); ghost.style.transform = 'translate3d(' + rb.left + 'px,' + rb.top + 'px,0)'; setTimeout(function () { ghost.remove(); }, 180); return; }
				ghost.remove();
				tgt.classList.remove('drop', 'swap', 'into');
				if (navigator.vibrate) try { navigator.vibrate(15); } catch (x) {}
				var to = +tgt.getAttribute('data-o'), ti = +tgt.getAttribute('data-t');
				if (tgt.classList.contains('np-line')) sposta(oi, i, q, to, ti, +tgt.getAttribute('data-q'));
				else { var l = sh.vals[to][ti], free = l.findIndex(function (x) { return !x.trim(); }); sposta(oi, i, q, to, ti, free >= 0 ? free : l.length); }
			}
			document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
		}
		function pulite(oi) { return sh.vals[oi].map(function (l) { return l.map(function (x) { return x.trim(); }); }); }
		function save(send, btn) {
			btn.disabled = true;
			var done = 0, sent = 0, err = null;
			(function next(oi) {
				if (oi >= os.length) {
					sh.dirty = false; render();
					if (err) { btn.disabled = false; toast(err, true); return; }
					toast(send ? (multi ? plur(sent, 'lista inviata', 'liste inviate') : 'Lista inviata ' + aS(os[0].struttura)) : (multi ? 'Liste salvate' : 'Lista salvata'));
					var bk = sh.back, one = os[0].id; closeSheet(); if (bk) openGiorno(bk); else openOrdine(one);
					return;
				}
				var nom = pulite(oi), has = nom.some(function (l) { return l.some(function (x) { return x; }); });
				var body = { nominativi: nom, ruoli_righe: sh.roles[oi].map(function (r, c) { return r.slice(0, sh.vals[oi][c].length); }) }; if (send && has) body.invia_squadra = true;
				api('/admin/ordini/' + os[oi].id, body).then(function (n) { upsert(n); os[oi] = n; done++; if (body.invia_squadra) sent++; next(oi + 1); }, function (er) { err = os[oi].struttura + ': ' + er.message; next(oi + 1); });
			})(0);
		}
		add(b, h('div', { class: 'bop-actions' },
			h('button', { class: 'btn', onclick: function (e) { save(false, e.currentTarget); } }, ico('check'), multi ? 'Salva le liste' : 'Salva lista'),
			h('button', { class: 'btn ghost', onclick: function (e) { save(true, e.currentTarget); } }, multi ? 'Salva e invia a ogni struttura' : (os[0].squadraInviata ? 'Salva e reinvia' : 'Salva e invia ' + aS(os[0].struttura)))),
			h('button', { class: 'btn quiet wide', style: 'margin-top:8px', onclick: function () {
				var txt = [dataTitolo(os[0].data)]; os.forEach(function (o, oi) { txt.push('', testoLista(o, pulite(oi), false)); });
				copy(multi ? txt.join('\n') : testoLista(os[0], pulite(0), true), multi ? 'Liste copiate' : 'Lista copiata: incollala dove vuoi');
			} }, ico('copy'), multi ? 'Copia tutte le liste' : 'Copia lista come testo'));
		add(b, h('p', { class: 'dim', style: 'font-size:12.5px;margin-top:12px;text-align:center', text: multi ? 'Ogni struttura riceve solo la propria lista, e solo quando la invii.' : 'Puoi salvare anche una lista incompleta e finirla dopo. La struttura la vede solo quando la invii.' }));
		return sheetFrame(top, b);
	}

	/* ---------- chiusura servizio ---------- */

	function openChiusura(id) {
		var o = find(id);
		S.sheet = { type: 'chiusura', id: id, o: o, c: { esito: 'In ordine', note: '', firma: '', turni: o.turni.map(function (t) { return { presenti: t.unita, inizio: t.inizio, fine: t.fine || '' }; }) } };
		renderSheet();
	}
	function timeSel(val, onch, ph) {
		var s = h('select', { class: 'inp', onchange: function (e) { onch(e.target.value); } }, h('option', { value: '', text: ph || '––:––' }));
		ORE.forEach(function (x) { add(s, h('option', { value: x, text: x, selected: x === val })); });
		return s;
	}
	function stepper(val, onch, big, min, max) {
		min = min || 0; max = max || 99;
		return h('div', { class: 'ctl' },
			h('button', { type: 'button', 'aria-label': 'Meno', disabled: val <= min, onclick: function () { onch(Math.max(min, val - 1)); } }, ico('minus')),
			h('b', { text: val, 'aria-live': 'polite' }),
			h('button', { type: 'button', 'aria-label': 'Più', disabled: val >= max, onclick: function () { onch(Math.min(max, val + 1)); } }, ico('plus')));
	}
	function sChiusura() {
		var sh = S.sheet, o = sh.o, c = sh.c;
		var top = h('div', null, h('span', { class: 't-label', text: 'Chiusura servizio' }), h('h2', { class: 't-title', style: 'margin-top:8px', text: dayLong(o.data) }));
		var b = h('div');
		add(b, h('p', { class: 'muted', style: 'margin-bottom:18px', text: 'Indicate quante persone erano presenti e gli orari reali. Il riepilogo ci arriva subito.' }));
		o.turni.forEach(function (t, i) {
			var ct = c.turni[i];
			add(b, h('div', { class: 'bop-ct' },
				h('div', { class: 'hd' }, h('b', { text: oraTurno(t) }), h('span', { class: 'soft', style: 'font-size:13px', text: 'ordinati ' + t.unita })),
				h('div', { class: 'bop-step' }, h('span', { class: 'lab', text: 'Presenti' }), stepper(ct.presenti, function (v) { ct.presenti = v; renderSheet(); })),
				h('div', { class: 'bop-two', style: 'margin-top:12px' },
					h('label', { class: 'bop-field' }, h('span', { class: 't-label', text: 'Inizio reale' }), timeSel(ct.inizio, function (v) { ct.inizio = v; })),
					h('label', { class: 'bop-field' }, h('span', { class: 't-label', text: 'Fine reale' }), timeSel(ct.fine, function (v) { ct.fine = v; })))));
		});
		var seg = h('div', { class: 'bop-seg' }, ['In ordine', 'Da rivedere'].map(function (x) { return h('button', { class: c.esito === x ? 'on' : '', onclick: function () { c.esito = x; renderSheet(); } }, x); }));
		add(b, h('div', { class: 'bop-field', style: 'margin-top:20px' }, h('span', { class: 't-label', text: 'Esito del servizio' }), seg));
		var nt = h('textarea', { class: 'inp', placeholder: c.esito === 'Da rivedere' ? 'Cosa non è andato come previsto?' : 'Ritardi, assenze, segnalazioni', oninput: function (e) { c.note = e.target.value; } }); nt.value = c.note;
		add(b, h('label', { class: 'bop-field' }, h('span', { class: 't-label' }, 'Note', h('span', { class: 'opt', text: '  facoltative' })), nt));
		var fi = h('input', { class: 'inp', placeholder: 'Nome e cognome', oninput: function (e) { c.firma = e.target.value; } }); fi.value = c.firma;
		add(b, h('label', { class: 'bop-field' }, h('span', { class: 't-label' }, 'Direttore di turno', h('span', { class: 'opt', text: '  facoltativo' })), fi));
		add(b, h('button', { class: 'btn wide', onclick: function (e) {
			for (var i = 0; i < c.turni.length; i++) if (!c.turni[i].inizio || !c.turni[i].fine) { toast('Indicate gli orari reali' + (c.turni.length > 1 ? ' del turno ' + (i + 1) : ''), true); return; }
			e.currentTarget.disabled = true;
			dirAct(o, { azione: 'chiudi', chiusura: c }, 'Servizio chiuso. Grazie');
		} }, ico('check'), 'Invia chiusura'));
		return sheetFrame(top, b);
	}

	/* ---------- nuovo ordine / modifica ---------- */

	/* ordini personalizzati (nome scritto a mano): inseriti solo da noi, senza struttura fissa e senza link */
	var OCC = { id: 'occ', nome: 'Personalizzati', tipo: 'ristorante', modulo: 'unita', occ: true };
	function strTutte() { return OWNER ? S.data.strutture.concat([OCC]) : []; }
	function strOf(w) {
		if (!OWNER) return S.data.struttura;
		if (w.strutturaId === 'occ') return Object.assign({}, OCC, { nome: (w.nomeEvento || '').trim() || 'Personalizzato' });
		return strTutte().filter(function (s) { return s.id === w.strutturaId; })[0] || null;
	}
	function nuovoTurno(prev) {
		return prev ? { inizio: prev.inizio, fine: prev.fine, unita: prev.unita, ruoli: Object.assign({}, prev.ruoli) } : { inizio: '', fine: '', unita: 0, ruoli: {} };
	}
	function totTurno(s, t) { return s && s.modulo === 'ruoli' ? Object.keys(t.ruoli).reduce(function (a, r) { return a + (t.ruoli[r] || 0); }, 0) : t.unita; }
	function turnoErr(s, t) {
		if (s.tipo === 'banqueting' && !t.pasto) return V('Scegli', V('Scegli', 'Scegliete')) + ' pranzo o cena';
		if (!t.inizio) return V('Scegli', V('Scegli', 'Scegliete')) + (s.tipo === 'banqueting' ? ' l\'orario di arrivo in struttura' : ' l\'orario di inizio');
		if (s.tipo === 'ristorante' && !t.fine) return V('Scegli', V('Scegli', 'Scegliete')) + ' l\'orario di fine';
		if (t.fine && t.fine === t.inizio) return 'Inizio e fine coincidono';
		if (totTurno(s, t) < 1) return V('Indica', 'Indicate') + (s.modulo === 'ruoli' ? ' almeno un ruolo' : ' quante persone servono');
		return '';
	}

	function openWiz(o, preset) {
		preset = preset || {};
		var w = { step: 1, id: null, strutturaId: OWNER ? (S.fStr || (S.data.strutture.length === 1 ? S.data.strutture[0].id : !S.data.strutture.length ? 'occ' : '')) : '', giorni: (preset.giorni || []).slice(), evento: '', altro: '', turni: [], note: '', done: null, nomeEvento: '', luogo: '' };
		var src = o || preset.copia;
		if (src) copiaDa(w, src);
		if (o) { w.id = o.id; w.giorni = [o.data]; w.step = 3; }
		S.wiz = w; fixBanq(); renderWiz();
	}
	// prende struttura, evento, turni e note da un ordine già fatto
	function copiaDa(w, src) {
		w.strutturaId = src.strutturaId; w.note = src.note || ''; w.copiaDi = src.id;
		if (src.strutturaId === 'occ') { w.nomeEvento = src.struttura || ''; w.luogo = src.evento || ''; }
		if (src.evento && src.strutturaId !== 'occ') { if (src.evento.indexOf('Altro') === 0) { w.evento = 'Altro'; w.altro = src.evento.replace(/^Altro:?\s*/, ''); } else w.evento = src.evento; }
		w.turni = src.turni.map(function (t) { return { inizio: t.inizio, fine: t.fine, unita: t.unita, ruoli: Object.assign({}, t.ruoli) }; });
	}
	// l'ultimo ordine valido di una struttura, per ripeterlo con un tocco
	function ultimoDi(sid) {
		var l = S.data.ordini.filter(function (o) { return o.strutturaId === sid && o.stato !== 'annullato' && o.stato !== 'nondisp'; });
		return l.length ? l.reduce(function (a, b) { return b.data > a.data || (b.data === a.data && b.id > a.id) ? b : a; }) : null;
	}
	function wData(w) { return w.giorni[0] || ''; }
	function fixBanq() {
		var w = S.wiz, s = strOf(w);
		if (s && s.tipo === 'banqueting') { if (!w.turni.length) w.turni = [nuovoTurno()]; w.turni = w.turni.slice(0, 1); }
	}
	function closeWiz() { S.wiz = null; var el = document.querySelector('.bop-wiz'); if (el) el.remove(); document.documentElement.style.overflow = ''; render(); }

	function wizCan(step) {
		var w = S.wiz, s = strOf(w);
		if (!s) return false;
		if (step >= 1 && s.occ && !(w.nomeEvento || '').trim()) return false;
		if (step >= 1 && (!w.giorni.length || (s.tipo === 'banqueting' && (!w.evento || (w.evento === 'Altro' && !w.altro.trim()))))) return false;
		if (step >= 2 && (!w.turni.length || w.turni.some(function (t) { return turnoErr(s, t); }))) return false;
		return true;
	}

	function renderWiz() {
		var old = document.querySelector('.bop-wiz'), keep = old ? old.querySelector('.bop-wiz-body').scrollTop : 0;
		var w = S.wiz; if (!w) { if (old) old.remove(); return; }
		var s = strOf(w);
		var el = h('div', { class: 'bop bop-wiz', role: 'dialog', 'aria-modal': 'true' });
		if (w.done) {
			var o = w.done[0], nd = w.done.length;
			add(el, h('div', { class: 'bop-wiz-body' }, h('div', { class: 'in' }, h('div', { class: 'bop-done' },
				h('div', { class: 'ok' }, ico('check')),
				h('h2', { class: 't-big', text: w.id ? 'Ordine aggiornato' : nd > 1 ? nd + ' ordini inviati' : 'Ordine inviato' }),
				h('p', { text: nd > 1 ? w.done.map(function (x) { return dayShort(x.data); }).join(' · ') + '.' : 'N. ' + o.numero + ' · ' + dayLong(o.data) + ' · ' + plur(o.unita, 'persona', 'persone') + '.' }),
				w.failed && w.failed.length ? h('p', { style: 'color:var(--fg)', text: 'Non inviati: ' + w.failed.map(function (f) { return dayShort(f.d) + ' (' + f.m + ')'; }).join(' · ') }) : null,
				h('p', { text: OWNER ? 'L\'ordine è stato registrato.' : 'Lo abbiamo ricevuto. Vi confermiamo la squadra appena possibile.' }),
				h('div', { class: 'bop-actions', style: 'max-width:360px;margin:30px auto 0' },
					nd > 1 ? h('button', { class: 'btn', onclick: function () { S.calSel = o.data; S.calM = o.data.slice(0, 7); closeWiz(); go('cal'); } }, 'Vedi calendario')
						: h('button', { class: 'btn', onclick: function () { closeWiz(); openOrdine(o.id); } }, 'Vedi ordine'),
					h('button', { class: 'btn ghost', onclick: function () { closeWiz(); } }, OWNER ? 'Torna agli ordini' : 'Panoramica'))))));
			swap(); return;
		}
		var steps = ['Giorno', s && s.tipo === 'ristorante' ? 'Turni' : 'Turno', 'Riepilogo'];
		add(el, h('div', { class: 'bop-wiz-top' }, h('div', { class: 'in' },
			h('div', { class: 'bar' },
				h('button', { 'aria-label': w.step > 1 ? 'Indietro' : 'Chiudi', onclick: function () { if (w.step > 1 && !(w.id && w.step === 3)) { w.step--; renderWiz(); } else if ((w.avanti || w.id || (w.note || '').trim()) && !w.chiedi) { w.chiedi = true; renderWiz(); } else closeWiz(); } }, ico(w.step > 1 && !(w.id && w.step === 3) ? 'back' : 'x')),
				h('span', { class: 't-label', style: 'color:var(--fg)', text: w.id ? 'Modifica ordine' : 'Nuovo ordine' }),
				h('span', { style: 'width:24px' })),
			h('div', { class: 'bop-prog' }, steps.map(function (l, i) {
				return h('div', { class: i < w.step ? 'on' : '', style: w.id ? 'cursor:pointer' : null, onclick: w.id || i + 1 < w.step ? function () { if (i + 1 === 1 || wizCan(i)) { w.step = i + 1; renderWiz(); } } : null }, h('i'), h('span', { text: l }));
			})))));
		var body = h('div', { class: 'in' });
		if (w.chiedi) add(body, h('div', { class: 'bop-confirm', style: 'margin-bottom:18px' }, h('p', { text: w.id ? 'Uscire senza salvare le modifiche?' : 'Uscire? L\'ordine non è ancora stato inviato e andrà perso.' }),
			h('div', { class: 'row' }, h('button', { class: 'btn sm ghost', onclick: function () { w.chiedi = false; renderWiz(); } }, 'Continua'), h('button', { class: 'btn sm quiet', onclick: closeWiz }, 'Esci'))));
		add(body, [null, wStep1, wStep2, wStep3][w.step](s));
		add(el, h('div', { class: 'bop-wiz-body' }, body));

		var tot = w.turni.reduce(function (a, t) { return a + totTurno(s, t); }, 0);
		var foot = h('div', { class: 'in' },
			h('div', { class: 'tot' }, h('b', { text: w.step === 1 ? (w.giorni.length > 1 ? plur(w.giorni.length, 'giorno', 'giorni') : w.giorni.length ? dayShort(w.giorni[0]) : '—') : plur(tot, 'persona', 'persone') }),
				h('span', { text: w.step === 1 ? (s ? s.nome : 'Scegli la struttura') : plur(w.turni.length, 'turno', 'turni') + (w.giorni.length > 1 ? ' al giorno' : '') })));
		if (w.step < 3) add(foot, h('button', { class: 'btn', disabled: !wizCan(w.step), onclick: function () { w.step++; w.avanti = true; w.chiedi = false; renderWiz(); } }, 'Avanti', ico('next')));
		else add(foot, h('button', { class: 'btn', disabled: !wizCan(2) || w.sending, onclick: sendWiz }, w.sending ? 'Invio…' : (w.id ? 'Salva modifiche' : w.giorni.length > 1 ? 'Invia ' + w.giorni.length + ' ordini' : 'Invia ordine')));
		add(el, h('div', { class: 'bop-wiz-foot' }, foot));
		swap();
		function swap() {
			if (old) old.replaceWith(el); else root.appendChild(el);
			var bd = el.querySelector('.bop-wiz-body'); if (bd && old && old.dataset.step === String(w.step)) bd.scrollTop = keep;
			el.dataset.step = String(w.step);
			document.documentElement.style.overflow = 'hidden';
		}
	}

	function wStep1(s) {
		var w = S.wiz, t = today(), wrap = h('div');
		add(wrap, h('div', { class: 'bop-head' }, h('span', { class: 't-label', text: '01 · Giorno' }), h('h2', { class: 't-title', text: 'Per quale giorno?' })));
		if (OWNER && !w.id) {
			add(wrap, h('label', { class: 'bop-field' }, h('span', { class: 't-label', text: 'Struttura' }),
				h('select', { class: 'inp', onchange: function (e) { w.strutturaId = e.target.value; w.turni = []; w.evento = ''; fixBanq(); renderWiz(); } },
					h('option', { value: '', text: 'Scegli la struttura' }), S.data.strutture.map(function (x) { return h('option', { value: x.id, selected: x.id === w.strutturaId, text: x.nome + (x.sospesa ? ' (sospesa)' : '') }); }),
					h('option', { value: 'occ', selected: w.strutturaId === 'occ', text: '+ Personalizza' }))));
		}
		var ult = OWNER && !w.id && w.strutturaId && w.strutturaId !== 'occ' ? ultimoDi(w.strutturaId) : null;
		if (ult) {
			var giaCopiato = w.copiaDi === ult.id;
			add(wrap, h('button', { class: 'bop-ripeti' + (giaCopiato ? ' on' : ''), type: 'button', onclick: function () { if (giaCopiato) return; copiaDa(w, ult); fixBanq(); renderWiz(); toast('Turni copiati: scegli il giorno'); } },
				ico(giaCopiato ? 'check' : 'copy'), h('span', null, h('b', { text: giaCopiato ? 'Copiato dall\'ultimo ordine' : 'Ripeti l\'ultimo ordine' }),
					h('small', { text: dayShort(ult.data) + ' · ' + plur(ult.unita, 'unità', 'unità') + (ult.evento ? ' · ' + ult.evento : '') + ' · ' + plur(ult.turni.length, 'turno', 'turni') }))));
		}
		if (OWNER && w.strutturaId === 'occ') {
			var upd = function () { var b = document.querySelector('.bop-wiz-foot .btn'); if (b) b.disabled = !wizCan(1); };
			var ne = h('input', { class: 'inp', maxlength: '80', placeholder: 'Es. Villa Rosa', oninput: function (e) { w.nomeEvento = e.target.value; upd(); } }); ne.value = w.nomeEvento;
			var lu = h('input', { class: 'inp', maxlength: '120', placeholder: 'Es. Alba', oninput: function (e) { w.luogo = e.target.value; } }); lu.value = w.luogo;
			add(wrap, h('div', { class: 'bop-two', style: 'margin-bottom:18px' },
				h('label', { class: 'bop-field' }, h('span', { class: 't-label', text: 'Nome' }), ne),
				h('label', { class: 'bop-field' }, h('span', { class: 't-label' }, 'Luogo', h('span', { class: 'opt', text: '  facoltativo' })), lu)));
		}
		var multi = false; // un giorno alla volta
		function toggle(d) {
			var i = w.giorni.indexOf(d);
			if (!multi) w.giorni = [d];
			else if (i >= 0) w.giorni.splice(i, 1);
			else { w.giorni.push(d); w.giorni.sort(); }
			renderWiz();
		}
		var chips = h('div', { class: 'bop-chips' });
		for (var i = 0; i < 28; i++) (function (d) {
			var D = dt(d), c = cellInfo(d);
			add(chips, h('button', { class: 'bop-chip day' + (w.giorni.indexOf(d) >= 0 ? ' on' : ''), 'aria-pressed': w.giorni.indexOf(d) >= 0 ? 'true' : 'false', onclick: function () { toggle(d); } },
				h('span', { text: i === 0 ? 'Oggi' : i === 1 ? 'Domani' : GS[D.getDay()] }), h('b', { text: D.getDate() }), h('small', { text: c.n ? '● ' + MM[D.getMonth()].slice(0, 3) : MM[D.getMonth()].slice(0, 3) })));
		})(addDays(t, i));
		var other = h('input', { class: 'inp', type: 'date', min: OWNER ? null : t, onchange: function (e) { if (e.target.value && w.giorni.indexOf(e.target.value) < 0) toggle(e.target.value); }, 'aria-label': 'Altra data' });
		add(wrap, h('div', { class: 'bop-field' }, h('span', { class: 't-label' }, multi ? 'Giorni del servizio' : 'Data del servizio', multi ? h('span', { class: 'opt', text: V('  puoi sceglierne più di uno', '  potete sceglierne più di uno') }) : null), chips,
			h('div', { style: 'display:flex;align-items:center;gap:10px' }, h('span', { class: 'soft', style: 'font-size:14px;flex:0 0 auto', text: 'Altra data' }), other)));
		if (w.giorni.length === 1) add(wrap, h('p', { class: 'muted', style: 'margin:-6px 0 22px', text: dayLong(w.giorni[0]) + (relDay(w.giorni[0]) ? ' · ' + relDay(w.giorni[0]).toLowerCase() : '') }));
		if (!OWNER && !w.id && w.giorni.some(function (d) { return new Date(d + 'T12:00:00').getTime() - Date.now() < 48 * 36e5; }))
			add(wrap, h('div', { class: 'bop-late block' }, h('b', { text: 'Preavviso breve' }), h('span', { text: 'Mancano meno di 48 ore: confermiamo appena possibile. Per le urgenze chiamateci.' })));
		if (w.giorni.length > 1) {
			add(wrap, h('div', { class: 'bop-picked' }, w.giorni.map(function (d) {
				return h('span', null, dayShort(d), multi ? h('button', { 'aria-label': 'Togli ' + dayLong(d), onclick: function () { toggle(d); } }, ico('x')) : null);
			})));
			if (w.giorni.length > 1) add(wrap, h('p', { class: 'muted', style: 'margin:-8px 0 22px;font-size:14.5px', text: plur(w.giorni.length, 'giorno', 'giorni') + ': stessi turni per ogni giorno. Partono come ordini separati, uno per giorno.' }));
		}
		if (s && s.tipo === 'banqueting') {
			var grid = h('div', { class: 'bop-grid-ev' }, C.eventi.map(function (ev) { return h('button', { class: w.evento === ev ? 'on' : '', onclick: function () { w.evento = ev; renderWiz(); } }, ev); }));
			add(wrap, h('div', { class: 'bop-field' }, h('span', { class: 't-label', text: 'Tipo di evento' }), grid));
			if (w.evento === 'Altro') {
				var a = h('input', { class: 'inp', placeholder: 'Che evento è?', maxlength: '60', oninput: function (e) { w.altro = e.target.value; var b = document.querySelector('.bop-wiz-foot .btn'); if (b) b.disabled = !wizCan(1); } });
				a.value = w.altro; add(wrap, h('label', { class: 'bop-field' }, a));
			}
		}
		return wrap;
	}

	function personale(s, t, onchange) {
		if (s.modulo === 'ruoli') {
			return h('div', { class: 'bop-card', style: 'padding:4px 16px' }, C.ruoli.map(function (r) {
				var q = t.ruoli[r] || 0;
				return h('div', { class: 'bop-step' + (q ? ' on' : '') }, h('span', { class: 'lab', text: r }), stepper(q, function (v) { if (v) t.ruoli[r] = v; else delete t.ruoli[r]; onchange(); }, false, 0, 50));
			}));
		}
		return h('div', { class: 'bop-card' }, h('div', { class: 'bop-step big' }, stepper(t.unita, function (v) { t.unita = v; onchange(); }, true, 0, 99)),
			h('p', { class: 'soft', style: 'text-align:center;font-size:13px;margin-top:-4px', text: t.unita === 1 ? 'persona' : 'persone' }));
	}

	function wStep2(s) {
		var w = S.wiz, wrap = h('div');
		if (s.tipo === 'banqueting') {
			var t = w.turni[0];
			add(wrap, h('div', { class: 'bop-head' }, h('span', { class: 't-label', text: '02 · Turno' }), h('h2', { class: 't-title', text: 'Turno e persone' })));
			t.fine = '';
			add(wrap, h('div', { class: 'bop-field' }, h('span', { class: 't-label', text: 'Servizio' }),
				h('div', { class: 'bop-pasto', role: 'radiogroup', 'aria-label': 'Pranzo o cena' }, ['Pranzo', 'Cena'].map(function (x) {
					return h('button', { type: 'button', role: 'radio', 'aria-checked': t.pasto === x ? 'true' : 'false', class: t.pasto === x ? 'on' : '', onclick: function () { t.pasto = x; renderWiz(); } }, x);
				}))));
			add(wrap, h('label', { class: 'bop-field', style: 'margin-bottom:22px' }, h('span', { class: 't-label', text: 'Arrivo in struttura' }), timeSel(t.inizio, function (v) { t.inizio = v; renderWiz(); }, V('Scegli', 'Scegliete'))));
			add(wrap, h('div', { class: 'bop-field' }, h('span', { class: 't-label', text: s.modulo === 'ruoli' ? 'Ruoli e quantità' : 'Persone' }), personale(s, t, renderWiz)));
			return wrap;
		}
		add(wrap, h('div', { class: 'bop-head' }, h('span', { class: 't-label', text: '02 · Turni' }), h('h2', { class: 't-title', text: 'Turni del giorno' }),
			h('p', { class: 'muted', style: 'margin-top:8px', text: w.giorni.length > 1 ? V('Aggiungi', 'Aggiungete') + ' tutti i turni: valgono per ognuno dei ' + w.giorni.length + ' giorni scelti, un ordine per giorno.' : V('Aggiungi', 'Aggiungete') + ' tutti i turni di ' + dayLong(wData(w)).toLowerCase() + ': partono in un unico ordine.' })));
		if (!w.turni.length) add(wrap, empty('Nessun turno', V('Aggiungi', 'Aggiungete') + ' il primo turno con orari e persone.'));
		w.turni.forEach(function (t, i) {
			add(wrap, h('div', { class: 'bop-turno no-n' },
				h('div', { class: 'info' }, h('div', { class: 'ora', text: oraTurno(t) }), h('div', { class: 'det', text: detTurno(s, t) + (t.fine ? ' · ' + fmtOre(durata(t.inizio, t.fine)) + ' ore' : '') })),
				h('div', { class: 'act' },
					h('button', { 'aria-label': 'Modifica turno', onclick: function () { openTurno(i); } }, ico('edit')),
					h('button', { 'aria-label': 'Duplica turno', disabled: w.turni.length >= C.maxTurni, onclick: function () { w.turni.splice(i + 1, 0, nuovoTurno(t)); renderWiz(); toast(V('Turno duplicato: cambia gli orari', 'Turno duplicato: cambiate gli orari')); openTurno(i + 1); } }, ico('copy')),
					h('button', { 'aria-label': 'Elimina turno', onclick: function () { w.turni.splice(i, 1); renderWiz(); } }, ico('trash')))));
		});
		add(wrap, h('button', { class: 'bop-add', disabled: w.turni.length >= C.maxTurni, onclick: function () { openTurno(-1); } }, ico('plus'), w.turni.length ? 'Aggiungi un altro turno' : 'Aggiungi turno'));
		if (w.turni.length >= C.maxTurni) add(wrap, h('p', { class: 'soft', style: 'font-size:13px;margin-top:8px;text-align:center', text: 'Massimo ' + C.maxTurni + ' turni per ordine.' }));
		return wrap;
	}

	function openTurno(i) {
		var w = S.wiz, last = w.turni[w.turni.length - 1];
		var t = i >= 0 ? JSON.parse(JSON.stringify(w.turni[i])) : { inizio: last ? last.fine || '' : '', fine: '', unita: 0, ruoli: {} };
		S.sheet = { type: 'turno', i: i, t: t, tried: false };
		renderSheet();
	}
	function sTurno() {
		var sh = S.sheet, t = sh.t, w = S.wiz, s = strOf(w), n = sh.i >= 0 ? sh.i + 1 : w.turni.length + 1;
		var top = h('div', null, h('span', { class: 't-label', text: w.giorni.length > 1 ? plur(w.giorni.length, 'giorno', 'giorni') : dayLong(wData(w)) }), h('h2', { class: 't-title', style: 'margin-top:8px', text: t.inizio && t.fine ? turnoCorto(t) : (sh.i >= 0 ? 'Modifica turno' : 'Nuovo turno') }));
		var b = h('div');
		add(b, h('div', { class: 'bop-two', style: 'margin-bottom:8px' },
			h('label', { class: 'bop-field' }, h('span', { class: 't-label', text: 'Inizio' }), timeSel(t.inizio, function (v) { t.inizio = v; renderSheet(); }, V('Scegli', 'Scegliete'))),
			h('label', { class: 'bop-field' }, h('span', { class: 't-label', text: 'Fine' }), timeSel(t.fine, function (v) { t.fine = v; renderSheet(); }, V('Scegli', 'Scegliete')))));
		add(b, h('p', { class: 'soft', style: 'font-size:13.5px;margin:0 0 20px', text: t.inizio && t.fine && t.inizio !== t.fine ? fmtOre(durata(t.inizio, t.fine)) + ' ore' + (mins(t.fine) <= mins(t.inizio) ? ' · finisce dopo mezzanotte' : '') : 'Orari a mezz\'ora.' }));
		add(b, h('div', { class: 'bop-field' }, h('span', { class: 't-label', text: s.modulo === 'ruoli' ? 'Ruoli e quantità' : 'Persone' }), personale(s, t, renderSheet)));
		var err = turnoErr(s, t);
		if (sh.tried && err) add(b, h('p', { style: 'margin:-4px 0 14px;color:var(--fg)', text: err }));
		add(b, h('button', { class: 'btn wide', onclick: function () {
			if (err) { sh.tried = true; renderSheet(); return; }
			if (s.modulo === 'ruoli') t.unita = totTurno(s, t);
			if (sh.i >= 0) w.turni[sh.i] = t; else w.turni.push(t);
			w.turni.sort(function (a, b2) { return mins(a.inizio) - mins(b2.inizio); });
			closeSheet(); renderWiz();
		} }, ico('check'), sh.i >= 0 ? 'Salva turno' : 'Aggiungi turno'));
		return sheetFrame(top, b);
	}

	function wStep3(s) {
		var w = S.wiz, wrap = h('div');
		w.turni.forEach(function (t) { if (s.modulo === 'ruoli') t.unita = totTurno(s, t); });
		var o = { evento: w.evento === 'Altro' ? 'Altro: ' + w.altro.trim() : w.evento, turni: w.turni, modulo: s.modulo, unita: w.turni.reduce(function (a, t) { return a + t.unita; }, 0), perGiorno: w.giorni.length > 1 };
		add(wrap, h('div', { class: 'bop-head' }, h('span', { class: 't-label', text: '03 · Riepilogo' }), h('h2', { class: 't-title', text: V('Controlla e invia', 'Controllate e inviate') })));
		var gia = s.occ ? [] : S.data.ordini.filter(function (x) { return x.strutturaId === s.id && w.giorni.indexOf(x.data) >= 0 && attivo(x) && x.id !== w.id; });
		if (gia.length) add(wrap, h('div', { class: 'bop-warn' }, ico('alert'), h('div', null, h('b', { text: gia.length > 1 ? 'Ci sono già ' + gia.length + ' ordini per questi giorni' : 'C\'è già un ordine per questo giorno' }),
			h('span', { text: gia.map(function (x) { return dayShort(x.data) + ' · n. ' + x.numero + ' · ' + plur(x.unita, 'persona', 'persone') + ' · ' + (STATI[x.stato] || x.stato); }).join('\n') + V('\nControlla di non inviarlo due volte: se serve cambiare quello, apri l\'ordine e modificalo.', '\nControllate di non inviarlo due volte: se serve cambiare quello, aprite l\'ordine e modificatelo.') }))));
		var box = h('div', { class: 'bop-recap' });
		var many = w.giorni.length > 1;
		add(box, h('div', { class: 'hd' }, h('span', { class: 't-label', text: s.nome + (many ? '' : ' · ' + giornoSett(wData(w))) }), h('p', { class: 't-big', text: many ? plur(w.giorni.length, 'giorno', 'giorni') : giornoMese(wData(w)) }),
			h('p', { class: 'soft', text: (s.occ ? (w.luogo.trim() || 'Personalizzato') : s.tipo === 'ristorante' ? 'Ristorante' : 'Banqueting') + ' · ' + plur(w.turni.length, 'turno', 'turni') + (many ? ' al giorno' : '') + (w.turni.length > 1 ? ' · ' + fascia(o) : '') }),
			many ? h('div', { class: 'bop-picked', style: 'margin:14px 0 0' }, w.giorni.map(function (d) { return h('span', { text: dayShort(d) }); })) : null));
		var inner = recap(o);
		while (inner.firstChild) box.appendChild(inner.firstChild);
		add(wrap, box);
		add(wrap, h('div', { style: 'display:flex;gap:8px;margin:10px 0 24px' },
			h('button', { class: 'btn sm ghost', style: 'flex:1', onclick: function () { w.step = 1; renderWiz(); } }, 'Cambia giorno'),
			h('button', { class: 'btn sm ghost', style: 'flex:1', onclick: function () { w.step = 2; renderWiz(); } }, s.tipo === 'ristorante' ? 'Cambia turni' : 'Cambia turno')));
		var nt = h('textarea', { class: 'inp', maxlength: '1500', placeholder: 'Es. due persone con esperienza di sala, arrivo dal retro', oninput: function (e) { w.note = e.target.value; } });
		nt.value = w.note;
		add(wrap, h('label', { class: 'bop-field' }, h('span', { class: 't-label' }, 'Raccomandazioni', h('span', { class: 'opt', text: '  facoltative' })), nt));
		return wrap;
	}

	function sendWiz() {
		var w = S.wiz, s = strOf(w);
		function one(d) {
			var body = { data: d, evento: w.evento === 'Altro' ? 'Altro: ' + w.altro.trim() : w.evento, note: w.note, turni: w.turni };
			if (s.occ) { body.nomeEvento = w.nomeEvento.trim(); body.luogo = w.luogo.trim(); }
			if (OWNER) return w.id ? api('/admin/ordini/' + w.id, { campi: body }) : api('/admin/ordini', Object.assign({ strutturaId: s.id }, body));
			return w.id ? api('/dir/ordini/' + w.id, Object.assign({ azione: 'modifica' }, body)) : api('/dir/ordini', body);
		}
		w.sending = true; renderWiz();
		var ok = [], ko = [], days = w.giorni.slice();
		(function next(i) {
			if (i >= days.length) {
				w.sending = false;
				if (!ok.length) { renderWiz(); toast(ko[0] ? ko[0].m : 'Invio non riuscito', true); return; }
				w.done = ok; w.failed = ko; renderWiz(); return;
			}
			one(days[i]).then(function (o) { upsert(o); ok.push(o); next(i + 1); }, function (e) { ko.push({ d: days[i], m: e.message }); next(i + 1); });
		})(0);
	}

	/* ---------- avvio ---------- */

	document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (S.sheet) tentaChiudi(function () { if (S.wiz) renderWiz(); }); } });
	setInterval(function () { if (!document.hidden && !S.wiz && !S.sheet) load(true); }, 60000);
	document.addEventListener('visibilitychange', function () { if (!document.hidden && !S.wiz && !S.sheet) load(true); });
	/* trascinare in giù dall'alto per aggiornare: nell'app a schermo intero non c'è il tasto ricarica */
	(function () {
		var y0 = null, dy = 0, pill = null, busy = false;
		function pillEl() { if (!pill) { pill = h('div', { class: 'bop-ptr' }, ico('refresh')); document.body.appendChild(pill); } return pill; }
		document.addEventListener('touchstart', function (e) { if (busy || S.sheet || S.wiz || window.scrollY > 0 || e.touches.length !== 1) { y0 = null; return; } y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
		document.addEventListener('touchmove', function (e) {
			if (y0 === null) return; dy = e.touches[0].clientY - y0; if (dy <= 0) return;
			var p = pillEl(), k = Math.min(1, dy / 90); p.style.opacity = k; p.style.transform = 'translate(-50%,' + Math.min(dy * .5, 56) + 'px) rotate(' + dy * 3 + 'deg)'; p.classList.toggle('go', k >= 1);
		}, { passive: true });
		document.addEventListener('touchend', function () {
			if (y0 === null || !pill) { y0 = null; return; } var ok = dy >= 90; y0 = null;
			if (!ok) { pill.style.opacity = 0; pill.style.transform = 'translate(-50%,0)'; return; }
			busy = true; pill.classList.add('spin'); if (navigator.vibrate) navigator.vibrate(8);
			load(true).then(function () { busy = false; pill.classList.remove('spin', 'go'); pill.style.opacity = 0; pill.style.transform = 'translate(-50%,0)'; toast('Aggiornato'); });
		});
	})();
	window.addEventListener('online', function () { load(true); });
	window.addEventListener('offline', function () { offline(true); });
	load();
})();
