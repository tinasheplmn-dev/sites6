/* WPO Sportscars: de golf, de collectie, de galerij en de formulieren.
   Alles fail-open: zonder dit script staat alle inhoud er gewoon. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var html = document.documentElement;

  /* ---------- De golf: Quiet. Until it roars. ----------
     Elke .golf krijgt balken met een vaste vorm (--h). Het volume (--vol)
     ligt stil laag, springt op bij binnenkomst, en reageert op de
     scrollsnelheid: hoe harder je scrollt, hoe harder hij brult. */
  var golven = [].slice.call(document.querySelectorAll('[data-golf]'));
  function vorm(n, zaad) {
    var uit = [], s = zaad || 7;
    for (var i = 0; i < n; i++) {
      s = (s * 9301 + 49297) % 233280;
      var r = s / 233280;
      var omhulling = Math.pow(Math.sin(Math.PI * (i + .5) / n), .55);
      uit.push((.18 + r * .82) * (.35 + .65 * omhulling));
    }
    return uit;
  }
  golven.forEach(function (g, gi) {
    var n = parseInt(g.getAttribute('data-golf'), 10) || 64;
    if (window.innerWidth < 640) n = Math.max(18, Math.round(n * .5));
    var h = vorm(n, 11 + gi * 17);
    var frag = document.createDocumentFragment();
    h.forEach(function (v, i) {
      var b = document.createElement('i');
      b.style.setProperty('--h', v.toFixed(3));
      b.style.transitionDelay = (Math.abs(i - n / 2) * 6) + 'ms';
      frag.appendChild(b);
    });
    g.appendChild(frag);
  });
  if (golven.length) {
    var basis = kalm ? .55 : .3;
    golven.forEach(function (g) { g.style.setProperty('--vol', basis); });
    if (!kalm) {
      /* het openingsbrul: stil, dan op, dan terug naar stationair */
      setTimeout(function () { golven.forEach(function (g) { g.style.setProperty('--vol', 1); }); }, 450);
      setTimeout(function () { golven.forEach(function (g) { g.style.setProperty('--vol', basis); }); }, 1500);
      var vorigeY = window.scrollY, vol = basis, doel = basis, bezig = false;
      var stap = function () {
        vol += (doel - vol) * .18;
        doel += (basis - doel) * .06;
        golven.forEach(function (g) {
          var r = g.getBoundingClientRect();
          if (r.bottom > -50 && r.top < window.innerHeight + 50) g.style.setProperty('--vol', vol.toFixed(3));
        });
        if (Math.abs(doel - basis) > .004 || Math.abs(vol - doel) > .004) requestAnimationFrame(stap);
        else bezig = false;
      };
      window.addEventListener('scroll', function () {
        var y = window.scrollY, v = Math.abs(y - vorigeY);
        vorigeY = y;
        doel = Math.min(1, Math.max(doel, basis + v / 70));
        if (!bezig) { bezig = true; requestAnimationFrame(stap); }
      }, { passive: true });
    }
  }

  /* ---------- Hero-video: alleen spelen als dat mag en zin heeft ---------- */
  document.querySelectorAll('video[data-sfeer]').forEach(function (v) {
    if (kalm) { v.removeAttribute('autoplay'); v.pause(); return; }
    var zichtbaar = function () { return getComputedStyle(v).display !== 'none'; };
    if (!zichtbaar()) { v.removeAttribute('autoplay'); v.preload = 'none'; }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) {
        e.forEach(function (x) {
          if (!zichtbaar()) return;
          if (x.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
        });
      }).observe(v);
    }
  });

  /* ---------- Openstatus ---------- */
  var tijden = { 1: [9, 17], 2: [9, 17], 3: [9, 17], 4: [9, 17], 5: [9, 17], 6: [10, 16] };
  var dagen = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  document.querySelectorAll('[data-open]').forEach(function (el) {
    var nu = new Date(), d = nu.getDay(), u = nu.getHours() + nu.getMinutes() / 60, t = tijden[d];
    var stip = '<span class="stip %"></span>', tekst;
    if (t && u >= t[0] && u < t[1]) {
      tekst = stip.replace('%', 'open') + 'Nu geopend, tot ' + t[1] + '.00 uur' + (d === 6 ? ' (showroom)' : '');
    } else if (t && u < t[0]) {
      tekst = stip.replace('%', 'dicht') + 'Vandaag open vanaf ' + (t[0] < 10 ? '0' : '') + t[0] + '.00 uur';
    } else {
      var n = (d + 1) % 7; while (!tijden[n]) n = (n + 1) % 7;
      tekst = stip.replace('%', 'dicht') + 'Nu gesloten, ' + (n === (d + 1) % 7 ? 'morgen' : dagen[n]) + ' weer open vanaf ' + (tijden[n][0] < 10 ? '0' : '') + tijden[n][0] + '.00 uur';
    }
    el.innerHTML = tekst;
  });
  var vandaag = document.querySelector('[data-dag="' + new Date().getDay() + '"]');
  if (vandaag) { vandaag.classList.add('vandaag'); if (vandaag.nextElementSibling) vandaag.nextElementSibling.classList.add('vandaag'); }

  /* ---------- Collectie: filteren en sorteren ---------- */
  var collectie = document.querySelector('[data-collectie]');
  if (collectie) {
    var kaarten = [].slice.call(collectie.children);
    var filterKnoppen = [].slice.call(document.querySelectorAll('[data-filter]'));
    var sorteer = document.querySelector('[data-sorteer]');
    var teller = document.querySelector('[data-aantal]');
    var leeg = document.querySelector('[data-leeg]');
    var actief = { merk: 'alle', brandstof: 'alle' };
    var pasToe = function () {
      var n = 0;
      kaarten.forEach(function (k) {
        var ok = (actief.merk === 'alle' || k.dataset.merk === actief.merk) && (actief.brandstof === 'alle' || k.dataset.brandstof === actief.brandstof);
        k.hidden = !ok; if (ok) n++;
      });
      if (teller) teller.textContent = n === 1 ? '1 auto' : n + " auto's";
      if (leeg) leeg.hidden = n > 0;
      try { history.replaceState(null, '', actief.merk === 'alle' ? location.pathname : '?merk=' + encodeURIComponent(actief.merk)); } catch (e) {}
    };
    filterKnoppen.forEach(function (b) {
      b.addEventListener('click', function () {
        var soort = b.dataset.filter;
        actief[soort] = b.dataset.waarde;
        filterKnoppen.filter(function (x) { return x.dataset.filter === soort; }).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        pasToe();
      });
    });
    if (sorteer) sorteer.addEventListener('change', function () {
      var w = sorteer.value;
      var getal = function (k, a) { var v = parseFloat(k.dataset[a]); return isNaN(v) ? null : v; };
      kaarten.sort(function (a, b) {
        if (w === 'nieuw') return a.dataset.volgorde - b.dataset.volgorde;
        if (w === 'prijs-op' || w === 'prijs-af') {
          var pa = getal(a, 'prijs'), pb = getal(b, 'prijs');
          if (pa === null && pb === null) return 0; if (pa === null) return 1; if (pb === null) return -1;
          return w === 'prijs-op' ? pa - pb : pb - pa;
        }
        if (w === 'km') return getal(a, 'km') - getal(b, 'km');
        if (w === 'jaar') return getal(b, 'jaar') - getal(a, 'jaar');
        return 0;
      });
      kaarten.forEach(function (k) { collectie.appendChild(k); });
    });
    var start = new URLSearchParams(location.search).get('merk');
    if (start) { var kn = filterKnoppen.filter(function (x) { return x.dataset.filter === 'merk' && x.dataset.waarde === start; })[0]; if (kn) kn.click(); }
  }

  /* ---------- Galerij en lichtbak ---------- */
  var lichtbak = document.querySelector('[data-lichtbak]');
  var lbBeeld = lichtbak && lichtbak.querySelector('img');
  var lbTeller = lichtbak && lichtbak.querySelector('[data-lb-teller]');
  var lbLijst = [], lbI = 0, lbTerug = null;
  function lbToon(i) {
    lbI = (i + lbLijst.length) % lbLijst.length;
    lbBeeld.src = lbLijst[lbI].src; lbBeeld.alt = lbLijst[lbI].alt;
    if (lbTeller) lbTeller.textContent = (lbI + 1) + ' / ' + lbLijst.length;
    var buur = new Image(); buur.src = lbLijst[(lbI + 1) % lbLijst.length].src;
  }
  function lbOpen(lijst, i, terug) {
    if (!lichtbak) return;
    lbLijst = lijst; lbTerug = terug; lichtbak.hidden = false; document.body.style.overflow = 'hidden';
    lbToon(i); lichtbak.querySelector('[data-lb-sluit]').focus();
  }
  function lbSluit() { lichtbak.hidden = true; document.body.style.overflow = ''; if (lbTerug) lbTerug.focus(); }
  if (lichtbak) {
    lichtbak.querySelector('[data-lb-sluit]').addEventListener('click', lbSluit);
    lichtbak.querySelector('[data-lb-vorige]').addEventListener('click', function () { lbToon(lbI - 1); });
    lichtbak.querySelector('[data-lb-volgende]').addEventListener('click', function () { lbToon(lbI + 1); });
    document.addEventListener('keydown', function (e) {
      if (lichtbak.hidden) return;
      if (e.key === 'Escape') lbSluit();
      if (e.key === 'ArrowLeft') lbToon(lbI - 1);
      if (e.key === 'ArrowRight') lbToon(lbI + 1);
    });
    var sx = null;
    lichtbak.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lichtbak.addEventListener('touchend', function (e) {
      if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 40) lbToon(lbI + (dx < 0 ? 1 : -1));
    });
  }

  var galerij = document.querySelector('[data-galerij]');
  if (galerij) {
    var duimen = [].slice.call(galerij.querySelectorAll('[data-duim]'));
    var hoofd = galerij.querySelector('[data-hoofdbeeld]');
    var badge = galerij.querySelector('[data-foto-teller]');
    var gi = 0;
    var lijst = duimen.map(function (d) { return { src: d.dataset.groot, alt: d.querySelector('img').alt }; });
    var zet = function (i) {
      gi = (i + duimen.length) % duimen.length;
      hoofd.src = duimen[gi].dataset.groot; hoofd.alt = lijst[gi].alt;
      duimen.forEach(function (d, k) { d.setAttribute('aria-current', String(k === gi)); });
      if (badge) badge.textContent = (gi + 1) + ' / ' + duimen.length;
      var rij = duimen[gi].parentNode, d = duimen[gi];
      rij.scrollTo({ left: d.offsetLeft - rij.clientWidth / 2 + d.clientWidth / 2, behavior: kalm ? 'auto' : 'smooth' });
    };
    duimen.forEach(function (d, i) { d.addEventListener('click', function () { zet(i); }); });
    galerij.querySelector('[data-vorige]').addEventListener('click', function () { zet(gi - 1); });
    galerij.querySelector('[data-volgende]').addEventListener('click', function () { zet(gi + 1); });
    var groot = galerij.querySelector('[data-vergroot]');
    if (groot) groot.addEventListener('click', function () { lbOpen(lijst, gi, groot); });
    var tx = null;
    hoofd.parentNode.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
    hoofd.parentNode.addEventListener('touchend', function (e) {
      if (tx === null) return; var dx = e.changedTouches[0].clientX - tx; tx = null;
      if (Math.abs(dx) > 40) zet(gi + (dx < 0 ? 1 : -1));
    });
  }
  document.querySelectorAll('[data-fotoraster]').forEach(function (raster) {
    var knoppen = [].slice.call(raster.querySelectorAll('button[data-groot]'));
    var l = knoppen.map(function (b) { return { src: b.dataset.groot, alt: b.querySelector('img').alt }; });
    knoppen.forEach(function (b, i) { b.addEventListener('click', function () { lbOpen(l, i, b); }); });
  });

  /* ---------- Carrousel-pijlen (reviews op mobiel) ---------- */
  document.querySelectorAll('[data-carrousel]').forEach(function (wrap) {
    var rij = document.getElementById(wrap.getAttribute('data-carrousel'));
    if (!rij) return;
    wrap.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        var kaart = rij.firstElementChild; var w = kaart ? kaart.getBoundingClientRect().width + 14 : 300;
        rij.scrollBy({ left: b.dataset.richting === 'terug' ? -w : w, behavior: kalm ? 'auto' : 'smooth' });
      });
    });
  });

  /* ---------- Reviews: de wissel met toerenlampjes ----------
     Elke 7 seconden de volgende review, stil bij hover, focus of
     verminderde beweging. Zonder script staat de eerste review er. */
  document.querySelectorAll('[data-wissel]').forEach(function (w) {
    var items = [].slice.call(w.querySelectorAll('.wissel-review'));
    var knoppen = [].slice.call(w.querySelectorAll('.toeren button'));
    var toeren = w.querySelector('.toeren');
    var nu = 0, klok = null, duur = 7000;
    toeren.style.setProperty('--wissel-duur', duur + 'ms');
    function toon(i) {
      nu = (i + items.length) % items.length;
      items.forEach(function (it, j) { it.classList.toggle('aan', j === nu); });
      knoppen.forEach(function (b, j) { if (j === nu) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      /* lampje opnieuw laten vollopen */
      var actief = knoppen[nu] && knoppen[nu].querySelector('i');
      if (actief) { actief.style.animation = 'none'; void actief.offsetWidth; actief.style.animation = ''; }
    }
    function start() { if (kalm || klok) return; toeren.classList.add('loopt'); klok = setInterval(function () { toon(nu + 1); }, duur); toon(nu); }
    function stop() { clearInterval(klok); klok = null; toeren.classList.remove('loopt'); }
    knoppen.forEach(function (b, i) { b.addEventListener('click', function () { stop(); toon(i); }); });
    w.addEventListener('mouseenter', stop);
    w.addEventListener('mouseleave', start);
    w.addEventListener('focusin', stop);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { if (e[0].isIntersecting) start(); else stop(); }, { threshold: .35 }).observe(w);
    } else { start(); }
  });

  /* ---------- Opties: op mobiel dicht behalve de eerste ---------- */
  if (window.matchMedia('(max-width: 640px)').matches) {
    document.querySelectorAll('[data-mobiel-dicht] details').forEach(function (d, i) { if (i > 0) d.open = false; });
  }

  /* ---------- Formulieren (powered by Mettafel) ---------- */
  document.querySelectorAll('form[data-soort]').forEach(function (f) {
    var soort = f.dataset.soort;
    var bevestiging = document.getElementById(f.dataset.bevestiging || '');
    var minDatum = f.querySelector('input[type="date"]');
    if (minDatum) { var m = new Date(); m.setDate(m.getDate() + 1); minDatum.min = m.toISOString().slice(0, 10); }
    f.setAttribute('novalidate', '');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var goed = true, eerste = null;
      f.querySelectorAll('.veld').forEach(function (v) { v.classList.remove('mis'); var o = v.querySelector('.fout'); if (o) o.remove(); });
      f.querySelectorAll('[required]').forEach(function (inp) {
        var leegVeld = inp.type === 'radio' ? !f.querySelector('input[name="' + inp.name + '"]:checked') : !inp.value.trim();
        var fout = '';
        if (leegVeld) fout = inp.dataset.melding || 'Vul dit veld in.';
        else if (inp.type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(inp.value)) fout = 'Dit e-mailadres klopt nog niet helemaal.';
        else if (inp.type === 'tel' && inp.value.replace(/\D/g, '').length < 9) fout = 'Vul een telefoonnummer in waarop we je kunnen bereiken.';
        if (fout) {
          goed = false;
          var veld = inp.closest('.veld');
          if (veld && !veld.querySelector('.fout')) { veld.classList.add('mis'); var p = document.createElement('p'); p.className = 'fout'; p.textContent = fout; veld.appendChild(p); }
          if (!eerste) eerste = inp;
        }
      });
      if (!goed) { eerste.focus(); return; }
      var knop = f.querySelector('button[type="submit"]');
      var oud = knop.innerHTML; knop.disabled = true; knop.textContent = 'Even geduld...';
      var heeftBestand = f.querySelector('input[type="file"]');
      var verzoek;
      if (heeftBestand && heeftBestand.files.length) {
        verzoek = fetch('/api/' + soort, { method: 'POST', body: new FormData(f) });
      } else {
        var data = {};
        new FormData(f).forEach(function (v, k) { if (typeof v === 'string') data[k] = data[k] ? data[k] + ', ' + v : v; });
        verzoek = fetch('/api/' + soort, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      }
      verzoek.then(function (r) { return r.json(); }).then(function (j) {
        if (!j.ok) throw new Error(j.fout || 'mislukt');
        if (bevestiging) {
          var nr = bevestiging.querySelector('[data-nummer]'); if (nr && j.id) nr.textContent = j.id;
          f.hidden = true; bevestiging.hidden = false; bevestiging.focus();
        }
      }).catch(function () {
        knop.disabled = false; knop.innerHTML = oud;
        var p = f.querySelector('.verzendfout') || document.createElement('p');
        p.className = 'verzendfout fout'; p.setAttribute('role', 'alert');
        p.innerHTML = 'Versturen lukte niet. Bel ons op <a href="tel:+31407920911">040-7920 911</a> of app via <a href="https://wa.me/31407920911">WhatsApp</a>.';
        f.appendChild(p);
      });
    });
  });
})();
