/* Boffa Gestionale · area riservata di una struttura: si apre col suo link segreto /s/CODICE */
(function () {
  var REST = 'https://hhsnpawmcvidqcvmjcot.supabase.co/functions/v1/ordini';
  var k = (location.pathname.match(/^\/s\/([A-Za-z0-9]{20,64})\/?$/) || [])[1] || '';
  var m = document.createElement('link'); m.rel = 'manifest';
  m.href = REST + '/manifest?k=' + encodeURIComponent(k) + '&o=' + encodeURIComponent(location.origin);
  document.head.appendChild(m);
  function avvia(cfg) {
    window.BOP = { mode: 'dir', k: k, rest: REST, eventi: cfg.eventi, ruoli: cfg.ruoli, maxTurni: cfg.maxTurni, oggi: cfg.oggi,
      logo: '/assets/logo-riga-bianco.svg', vapid: cfg.vapid, sw: '/sw.js', struttura: { nome: '' } };
    var s = document.createElement('script'); s.src = '/ordini/app.js'; document.body.appendChild(s);
  }
  fetch(REST + '/config', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(avvia, function () {
    avvia({ eventi: [], ruoli: [], maxTurni: 12, oggi: '', vapid: '' });
  });
})();
