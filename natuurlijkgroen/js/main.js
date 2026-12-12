/* Natuurlijk Groen Tuinen: site-eigen gedrag bovenop motion.js. Alles fail-open. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- header: vaste achtergrond zodra je van de top af bent ---------- */
  var kop = document.querySelector('.kop');
  function kopStand() { if (kop) kop.classList.toggle('vast', window.scrollY > 40); }
  window.addEventListener('scroll', kopStand, { passive: true });
  kopStand();

  /* ---------- openstatus: werkdagen 8.00-18.00 ---------- */
  var nu = new Date();
  var dag = nu.getDay();
  var min = nu.getHours() * 60 + nu.getMinutes();
  var werkdag = dag >= 1 && dag <= 5;
  var open = werkdag && min >= 480 && min < 1080;
  var engels = document.documentElement.lang === 'en';
  var teksten = engels
    ? ['Available now, until 18:00', 'Available today from 8:00', 'Available tomorrow from 8:00', 'Back on Monday, email any time']
    : ['Nu bereikbaar, tot 18.00 uur', 'Vandaag bereikbaar vanaf 8.00 uur', 'Morgen bereikbaar vanaf 8.00 uur', 'Maandag weer bereikbaar, mail kan altijd'];
  var tekst;
  if (open) tekst = teksten[0];
  else if (werkdag && min < 480) tekst = teksten[1];
  else if (dag >= 1 && dag <= 4) tekst = teksten[2];
  else tekst = teksten[3];
  document.querySelectorAll('[data-openstatus]').forEach(function (el) {
    var s = el.querySelector('span'); if (s) s.textContent = tekst;
    var stip = el.querySelector('.stip'); if (stip && !open) stip.classList.add('uit');
  });

  /* ---------- hero: bijschrift en streepjes volgen de wisselende foto ---------- */
  var dias = [].slice.call(document.querySelectorAll('[data-hero-dia]'));
  var streepjes = [].slice.call(document.querySelectorAll('.dia-streepjes button'));
  var bijschrift = document.querySelector('[data-bijschrift-doel]');
  function toon(i) {
    dias.forEach(function (d, j) { d.classList.toggle('aan', j === i); });
    streepjes.forEach(function (s, j) {
      s.classList.remove('aan');
      if (j === i) { void s.offsetWidth; s.classList.add('aan'); }
    });
    if (bijschrift && dias[i]) bijschrift.textContent = dias[i].getAttribute('data-bijschrift');
  }
  if (dias.length && 'MutationObserver' in window) {
    var mo = new MutationObserver(function () {
      var i = dias.findIndex(function (d) { return d.classList.contains('aan'); });
      if (i > -1) {
        streepjes.forEach(function (s, j) { if (j !== i) s.classList.remove('aan'); });
        if (streepjes[i] && !streepjes[i].classList.contains('aan')) { void streepjes[i].offsetWidth; streepjes[i].classList.add('aan'); }
        if (bijschrift) bijschrift.textContent = dias[i].getAttribute('data-bijschrift');
      }
    });
    dias.forEach(function (d) { mo.observe(d, { attributes: true, attributeFilter: ['class'] }); });
  }
  streepjes.forEach(function (s, i) { s.addEventListener('click', function () { toon(i); }); });

  /* ---------- van tekening tot tuin: het beeld volgt de scroll traploos ----------
     Tussen twee stappen schuift de volgende foto van onder over de vorige heen,
     de tekst van de stap in het midden licht op en de voortgangsbalk loopt mee. */
  var traject = document.querySelector('.traject');
  var stappen = [].slice.call(document.querySelectorAll('[data-stap]'));
  var figuren = [].slice.call(document.querySelectorAll('.tekentafel figure'));
  var balkjes = [].slice.call(document.querySelectorAll('.voortgang span'));
  function klem(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function zacht(x) { x = klem(x); return x * x * (3 - 2 * x); }
  var kader = document.querySelector('.traject-kader');
  function vloei() {
    if (!kader || kader.offsetParent === null) return; /* mobiel: elke stap heeft zijn eigen foto */
    var midden = window.innerHeight * 0.55;
    var c = stappen.map(function (s) { var r = s.getBoundingClientRect(); return r.top + r.height / 2; });
    var p = 0;
    if (midden >= c[c.length - 1]) p = c.length - 1;
    else for (var i = 0; i < c.length - 1; i++) {
      if (midden < c[i + 1]) { p = i + klem((midden - c[i]) / (c[i + 1] - c[i])); break; }
    }
    stappen.forEach(function (s, j) {
      var nabij = 1 - klem(Math.abs(p - j));
      s.style.setProperty('--nabij', nabij.toFixed(3));
      s.classList.toggle('actief', Math.round(p) === j);
    });
    figuren.forEach(function (f, j) {
      var r = j === 0 ? 1 : zacht((p - (j - 1)) * 1.15 - 0.075);
      var weg = j < figuren.length - 1 ? zacht((p - j) * 1.15 - 0.075) : 0;
      f.style.setProperty('--in', r.toFixed(4));
      f.style.setProperty('--weg', weg.toFixed(4));
    });
    balkjes.forEach(function (b, j) { b.style.setProperty('--vul', klem(p - j + 1).toFixed(3)); });
  }
  if (traject && stappen.length && figuren.length) {
    traject.setAttribute('data-vloei', '');
    var wacht = false;
    function plan() { if (wacht) return; wacht = true; requestAnimationFrame(function () { vloei(); wacht = false; }); }
    window.addEventListener('scroll', plan, { passive: true });
    window.addEventListener('resize', plan);
    vloei();
  }

  /* ---------- voor en na ---------- */
  document.querySelectorAll('[data-voorna]').forEach(function (vak) {
    var invoer = vak.querySelector('input');
    function zet(v) { vak.style.setProperty('--pos', v + '%'); }
    invoer.addEventListener('input', function () { zet(invoer.value); });
    /* kleine hint als hij in beeld komt: de greep schuift heen en terug */
    if (!kalm && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (e) {
        if (!e[0].isIntersecting) return;
        io.disconnect();
        var t0 = null;
        function stap(t) {
          if (!t0) t0 = t;
          var p = (t - t0) / 1600;
          if (p >= 1) { zet(50); invoer.value = 50; return; }
          zet(50 + Math.sin(p * Math.PI * 2) * 18);
          requestAnimationFrame(stap);
        }
        setTimeout(function () { requestAnimationFrame(stap); }, 500);
      }, { threshold: 0.6 });
      io.observe(vak);
    }
  });

  /* ---------- reviews: pijlen voor de mobiele carrousel ---------- */
  var rij = document.querySelector('[data-reviewrij]');
  document.querySelectorAll('[data-schuif]').forEach(function (k) {
    k.addEventListener('click', function () {
      if (!rij) return;
      var kaart = rij.firstElementChild;
      var breedte = kaart ? kaart.getBoundingClientRect().width + 16 : 300;
      rij.scrollBy({ left: breedte * Number(k.getAttribute('data-schuif')), behavior: kalm ? 'auto' : 'smooth' });
    });
  });

  /* ---------- taalkeuze: blijf op dezelfde plek op de pagina ---------- */
  document.querySelectorAll('[data-taal] a:not([aria-current])').forEach(function (a) {
    a.addEventListener('click', function () {
      if (location.hash) a.setAttribute('href', a.getAttribute('href').split('#')[0] + location.hash);
    });
  });

  /* ---------- WhatsApp-widget ---------- */
  var waOpen = document.querySelector('[data-wa-open]');
  var waKaart = document.getElementById('wa-kaart');
  var waSluit = document.querySelector('[data-wa-sluit]');
  function waZet(open) {
    if (!waKaart) return;
    waKaart.hidden = !open;
    waOpen.setAttribute('aria-expanded', String(open));
  }
  if (waOpen) waOpen.addEventListener('click', function () { waZet(waKaart.hidden); });
  if (waSluit) waSluit.addEventListener('click', function () { waZet(false); waOpen.focus(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') waZet(false); });
})();
