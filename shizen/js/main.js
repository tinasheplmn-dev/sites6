/* Shizen: site-eigen gedrag bovenop motion.js. Alles fail-open. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Openingstijden uit het dossier. Dag 0 = zondag. Minuten sinds middernacht. */
  var UREN = {
    0: { open: 12 * 60 + 15, dicht: 22 * 60 + 30, lunch: true },
    1: { open: 16 * 60, dicht: 22 * 60 }, 2: { open: 16 * 60, dicht: 22 * 60 },
    3: { open: 16 * 60, dicht: 22 * 60 }, 4: { open: 16 * 60, dicht: 22 * 60 },
    5: { open: 12 * 60 + 15, dicht: 22 * 60 + 30, lunch: true },
    6: { open: 12 * 60 + 15, dicht: 22 * 60 + 30, lunch: true }
  };
  var DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  function tijd(min) { var u = Math.floor(min / 60), m = min % 60; return u + '.' + (m < 10 ? '0' : '') + m; }
  window.Shizen = { UREN: UREN, DAGEN: DAGEN, tijd: tijd };

  /* ---------- Live openstatus ---------- */
  var nu = new Date(), dag = nu.getDay(), min = nu.getHours() * 60 + nu.getMinutes(), vandaag = UREN[dag];
  document.querySelectorAll('[data-openstatus]').forEach(function (chip) {
    var stip = chip.querySelector('.stip'), tekst = chip.querySelector('span:last-child');
    if (min >= vandaag.open && min < vandaag.dicht) {
      tekst.textContent = 'Nu geopend, tot ' + tijd(vandaag.dicht) + ' uur';
    } else if (min < vandaag.open) {
      tekst.textContent = 'Vandaag geopend vanaf ' + tijd(vandaag.open) + ' uur';
      stip.classList.add('dicht');
    } else {
      var morgen = UREN[(dag + 1) % 7];
      tekst.textContent = 'Nu gesloten, morgen open vanaf ' + tijd(morgen.open) + ' uur';
      stip.classList.add('dicht');
    }
  });
  var rij = document.querySelector('[data-tijden] tr[data-dag="' + dag + '"]');
  if (rij) rij.classList.add('nu');
  document.querySelectorAll('[data-jaar]').forEach(function (el) { el.textContent = nu.getFullYear(); });

  /* ---------- Hero: wisselende foto's met voortgang ---------- */
  var dias = [].slice.call(document.querySelectorAll('.dia'));
  var knoppen = [].slice.call(document.querySelectorAll('[data-dia-nav] button'));
  if (dias.length > 1) {
    var huidig = 0, DUUR = 6000, start = performance.now(), raf;
    var toon = function (i) {
      dias[huidig].classList.remove('aan');
      if (knoppen[huidig]) { knoppen[huidig].classList.remove('aan'); knoppen[huidig].style.setProperty('--p', '0%'); }
      huidig = (i + dias.length) % dias.length;
      var img = dias[huidig].querySelector('img');
      if (img) img.loading = 'eager';
      dias[huidig].classList.add('aan');
      if (knoppen[huidig]) knoppen[huidig].classList.add('aan');
      start = performance.now();
    };
    knoppen.forEach(function (k, i) { k.addEventListener('click', function () { toon(i); }); });
    if (!kalm) {
      var tik = function (t) {
        var p = Math.min(1, (t - start) / DUUR);
        if (knoppen[huidig]) knoppen[huidig].style.setProperty('--p', (p * 100).toFixed(1) + '%');
        if (p >= 1) toon(huidig + 1);
        raf = requestAnimationFrame(tik);
      };
      raf = requestAnimationFrame(tik);
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) cancelAnimationFrame(raf); else { start = performance.now(); raf = requestAnimationFrame(tik); }
      });
    }
  }

  /* ---------- Video's: spelen alleen als ze in beeld zijn ---------- */
  var videos = [].slice.call(document.querySelectorAll('video[data-autoplay]'));
  if (videos.length && 'IntersectionObserver' in window && !kalm) {
    var kijker = new IntersectionObserver(function (items) {
      items.forEach(function (it) {
        var v = it.target;
        if (it.isIntersecting) { v.preload = 'auto'; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.25 });
    videos.forEach(function (v) { v.muted = true; kijker.observe(v); });
  }

  /* ---------- De film: Vimeo pas laden na een klik ---------- */
  document.querySelectorAll('[data-film]').forEach(function (start) {
    start.addEventListener('click', function (e) {
      var kader = start.closest('[data-film-kader]');
      if (!kader) return;
      e.preventDefault();
      var f = document.createElement('iframe');
      f.src = 'https://player.vimeo.com/video/' + start.dataset.film + '?autoplay=1&dnt=1&title=0&byline=0&portrait=0';
      f.title = 'Film van Shizen Asian Cuisine Den Bosch';
      f.allow = 'autoplay; fullscreen; picture-in-picture';
      f.allowFullscreen = true;
      start.hidden = true;
      kader.appendChild(f);
    });
  });

  /* ---------- Panelen (reserveren en chat): rechtsonder, nooit beeldvullend ---------- */
  var panelen = [].slice.call(document.querySelectorAll('.paneel'));
  function sluit() {
    panelen.forEach(function (p) { p.classList.remove('open'); p.setAttribute('aria-hidden', 'true'); });
    document.body.classList.remove('paneel-open');
    var z = document.querySelector('.zweefknoppen'); if (z) z.hidden = false;
  }
  function open(id) {
    sluit();
    var p = document.getElementById(id);
    if (!p) return;
    p.classList.add('open'); p.setAttribute('aria-hidden', 'false');
    document.body.classList.add('paneel-open');
    var z = document.querySelector('.zweefknoppen'); if (z) z.hidden = true;
    var eerste = p.querySelector('input, select, button:not(.sluit)');
    if (eerste && window.matchMedia('(pointer: fine)').matches) setTimeout(function () { eerste.focus({ preventScroll: true }); }, 60);
  }
  window.Shizen.open = open; window.Shizen.sluit = sluit;
  document.querySelectorAll('[data-sluit]').forEach(function (k) { k.addEventListener('click', sluit); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') sluit(); });

  /* de mobiele actiebalk bepaalt waar de chatknop staat */
  var balk = document.querySelector('[data-mobielcta]');
  if (balk && 'MutationObserver' in window) {
    new MutationObserver(function () { document.body.classList.toggle('balk-aan', balk.classList.contains('zichtbaar')); })
      .observe(balk, { attributes: true, attributeFilter: ['class'] });
  }

  /* lange lijsten: op mobiel alleen de eerste groep open (staat al zo in de HTML) */
})();
