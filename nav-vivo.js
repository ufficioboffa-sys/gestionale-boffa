/* Boffa Gestionale · menu laterale "vivo" sul computer.
   Una pillola luminosa scorre sotto la voce attiva e segue il mouse; il menu si può ridurre alle sole icone.
   Funziona da solo su Staffing e Magazzino: osserva il menu e si riaggancia ogni volta che viene ridisegnato. */
(function () {
  var MQ = window.matchMedia('(min-width:1024px)');
  var FERMO = window.matchMedia('(prefers-reduced-motion: reduce)');
  var KEY = 'gx-nav-mini';
  var ultimo = null; // dove stava la pillola prima del ridisegno: da lì riparte, così si vede scorrere
  var app = document.getElementById('bop-app');
  if (!app) return;
  try { if (localStorage.getItem(KEY) === '1') app.classList.add('nav-mini'); } catch (e) {}

  function attiva(inn) { return inn.querySelector(':scope > button.on') || inn.querySelector('.nav-mod .mod-it.on'); }
  function rett(inn, el) {
    var a = inn.getBoundingClientRect(), b = el.getBoundingClientRect();
    return { x: b.left - a.left, y: b.top - a.top + inn.scrollTop, w: b.width, h: b.height };
  }
  function metti(pill, r, subito) {
    if (!r) { pill.style.opacity = '0'; return; }
    if (subito) pill.classList.add('no-anim');
    pill.style.opacity = '1';
    pill.style.transform = 'translate(' + r.x + 'px,' + r.y + 'px)';
    pill.style.width = r.w + 'px'; pill.style.height = r.h + 'px';
    if (subito) { void pill.offsetWidth; pill.classList.remove('no-anim'); }
  }
  function aggancia(inn) {
    salva();
    if (!MQ.matches) return;
    var pill = inn.querySelector(':scope > .nav-pill');
    if (!pill) {
      pill = document.createElement('i'); pill.className = 'nav-pill'; pill.setAttribute('aria-hidden', 'true');
      inn.insertBefore(pill, inn.firstChild);
      if (ultimo) metti(pill, ultimo, true);
    }
    if (!inn.querySelector(':scope > .nav-mini-btn')) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'nav-mini-btn';
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span>Riduci menu</span>';
      b.addEventListener('click', function () {
        var on = app.classList.toggle('nav-mini');
        try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
        titoli(inn);
        setTimeout(function () { torna(inn); }, FERMO.matches ? 0 : 320);
      });
      inn.appendChild(b);
    }
    titoli(inn);
    // entrata a cascata delle voci, solo la prima volta
    // entrata a cascata solo al primo ingresso: passando da una sezione all'altra il menu resta fermo
    var giaVisto = false; try { giaVisto = sessionStorage.getItem('gx-nav-in') === '1'; sessionStorage.setItem('gx-nav-in', '1'); } catch (e) {}
    if (!app.dataset.navIn && !giaVisto) {
      app.dataset.navIn = '1';
      [].forEach.call(inn.querySelectorAll(':scope > button, .nav-mod .mod-it, .nav-mod .mod-lab'), function (el, i) { el.style.setProperty('--i', i); el.classList.add('nav-in'); });
    }
    requestAnimationFrame(function () { torna(inn); });
  }
  // ricorda il menu com'è adesso: al prossimo caricamento compare già uguale (vale anche sul telefono)
  function salva() {
    try {
      var w = app.querySelector('.who'), m = app.querySelector('.nav-mod');
      if (!w || !m || /Gestionale/.test((w.querySelector('b') || {}).textContent || '')) return;
      var mm = m.cloneNode(true); [].forEach.call(mm.querySelectorAll('.nav-in'), function (x) { x.classList.remove('nav-in'); x.style.removeProperty('--i'); });
      [].forEach.call(mm.querySelectorAll('[title]'), function (x) { x.removeAttribute('title'); });
      localStorage.setItem('gx-cache-shell' + location.pathname + (location.hash === '#persone' ? '#persone' : ''), JSON.stringify({ who: w.innerHTML, mod: mm.outerHTML }));
    } catch (e) {}
  }
  // con il menu ridotto il nome della voce compare passandoci sopra
  function titoli(inn) {
    var mini = app.classList.contains('nav-mini');
    [].forEach.call(inn.querySelectorAll(':scope > button, .nav-mod .mod-it'), function (el) {
      var t = (el.querySelector('b') || el).textContent.trim();
      if (mini) { el.title = t; el.setAttribute('aria-label', t); } else if (el.title) { el.removeAttribute('title'); if (!el.classList.contains('fab')) el.removeAttribute('aria-label'); }
    });
    var mb = inn.querySelector('.nav-mini-btn'); if (mb) { mb.querySelector('span').textContent = mini ? 'Allarga menu' : 'Riduci menu'; mb.setAttribute('aria-label', mini ? 'Allarga menu' : 'Riduci menu'); mb.setAttribute('aria-expanded', mini ? 'false' : 'true'); }
  }
  function torna(inn) {
    var pill = inn.querySelector(':scope > .nav-pill'); if (!pill) return;
    var a = attiva(inn); var r = a ? rett(inn, a) : null;
    pill.classList.remove('hover');
    metti(pill, r); if (r) ultimo = r;
  }
  function segui(e) {
    if (!MQ.matches) return;
    var inn = e.currentTarget, el = e.target.closest && e.target.closest('.bop-nav-in > button:not(.fab):not(.nav-mini-btn), .nav-mod .mod-it');
    var pill = inn.querySelector(':scope > .nav-pill'); if (!pill || !el || !inn.contains(el)) return;
    pill.classList.toggle('hover', !el.classList.contains('on'));
    metti(pill, rett(inn, el));
  }
  var visti = new WeakSet();
  function guarda() {
    var inn = app.querySelector('.bop-nav-in'); if (!inn) return;
    if (!visti.has(inn)) {
      visti.add(inn);
      inn.addEventListener('mouseover', segui);
      inn.addEventListener('focusin', segui);
      inn.addEventListener('mouseleave', function () { torna(inn); });
      inn.addEventListener('focusout', function () { setTimeout(function () { if (!inn.contains(document.activeElement)) torna(inn); }, 0); });
      // ogni ridisegno del menu: si riaggancia (la pillola riparte da dove era e scivola sulla nuova voce)
      new MutationObserver(function (ms) {
        if (ms.some(function (m) { return [].some.call(m.removedNodes, function (n) { return n.classList && n.classList.contains('nav-pill'); }) || [].some.call(m.addedNodes, function (n) { return n.tagName === 'BUTTON' || (n.classList && n.classList.contains('nav-mod')); }); })) aggancia(inn);
      }).observe(inn, { childList: true });
    }
    aggancia(inn);
  }
  new MutationObserver(guarda).observe(app, { childList: true });
  guarda();
  setTimeout(salva, 4000);
  // l'altra sezione si prepara in silenzio quando questa è già pronta: il passaggio Staffing ⇄ Magazzino è immediato
  setTimeout(function () {
    try {
      if (!(HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules'))) return;
      var altra = /^\/magazzino/.test(location.pathname) ? '/' : '/magazzino/';
      var s = document.createElement('script'); s.type = 'speculationrules';
      s.textContent = JSON.stringify({ prerender: [{ urls: [altra], eagerness: 'eager' }] });
      document.head.appendChild(s);
    } catch (e) {}
  }, 3000);
  MQ.addEventListener && MQ.addEventListener('change', guarda);
  window.addEventListener('resize', function () { var inn = app.querySelector('.bop-nav-in'); if (inn) torna(inn); });
})();
