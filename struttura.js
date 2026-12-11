/* Boffa Gestionale · area riservata di una struttura: si apre col suo link segreto /s/CODICE */
(function () {
  var REST = 'https://hhsnpawmcvidqcvmjcot.supabase.co/functions/v1/ordini';
  var k = (location.pathname.match(/^\/s\/([A-Za-z0-9]{20,64})\/?$/) || [])[1] || '';
  var m = document.createElement('link'); m.rel = 'manifest';
  m.href = REST + '/manifest?k=' + encodeURIComponent(k) + '&o=' + encodeURIComponent(location.origin);
  document.head.appendChild(m);
  // la B di apertura solo al primo ingresso della sessione
  var t = document.getElementById('splash');
  try { if (t && !sessionStorage.getItem('gx-dentro-s')) { document.body.insertAdjacentHTML('afterbegin', t.innerHTML); document.getElementById('bop-splash').dataset.t0 = performance.now(); sessionStorage.setItem('gx-dentro-s', '1'); } } catch (e) {}
  function avvia(cfg) {
    window.BOP = { mode: 'dir', k: k, rest: REST, eventi: cfg.eventi, ruoli: cfg.ruoli, maxTurni: cfg.maxTurni, oggi: '',
      logo: '/assets/logo-riga-bianco.svg', vapid: cfg.vapid, sw: '/sw.js', struttura: { nome: '' } };
    var s = document.createElement('script'); s.src = '/ordini/app.min.js?v=8cd8069f50'; document.body.appendChild(s);
  }
  // impostazioni: si apre subito con l'ultima copia, intanto si scarica quella nuova
  var CK = 'gx-cache-config', salvata = null;
  try { salvata = JSON.parse(localStorage.getItem(CK) || 'null'); } catch (e) {}
  var fresca = fetch(REST + '/config', { cache: 'no-store' }).then(function (r) { return r.json(); })
    .then(function (c) { try { localStorage.setItem(CK, JSON.stringify(c)); } catch (e) {} return c; });
  if (salvata) { avvia(salvata); fresca.catch(function () {}); }
  else fresca.then(avvia, function () { avvia({ eventi: [], ruoli: [], maxTurni: 12, oggi: '', vapid: '' }); });
})();
