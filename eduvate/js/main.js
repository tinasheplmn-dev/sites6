/* main.js: site-eigen laag bovenop motion.js (winkelmandje, galerij, signatuur, reels, formulieren). */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var euro = function (n) { return '€ ' + n.toFixed(2).replace('.', ','); };

  /* ---------- toast ---------- */
  var toastEl = $('.toast');
  var toastTimer;
  function toast(tekst) {
    if (!toastEl) return;
    toastEl.querySelector('span').textContent = tekst;
    toastEl.classList.add('aan');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('aan'); }, 2600);
  }

  /* ---------- winkelmandje (localStorage) ---------- */
  var SLEUTEL = 'eduvate-mand';
  var catalogus = window.EDUVATE_PRODUCTEN || {};
  var GRATIS_VANAF = 0; /* gratis verzending altijd */
  function leesMand() { try { return JSON.parse(localStorage.getItem(SLEUTEL) || '[]'); } catch (e) { return []; } }
  function schrijfMand(m) { try { localStorage.setItem(SLEUTEL, JSON.stringify(m)); } catch (e) {} }
  function aantalInMand(m) { return m.reduce(function (s, r) { return s + r.aantal; }, 0); }
  function totaal(m) { return m.reduce(function (s, r) { var p = catalogus[r.slug]; return s + (p ? p.prijs * r.aantal : 0); }, 0); }

  var lade = $('[data-mand-lade]');
  var achter = $('[data-mand-achter]');
  var tellers = $$('[data-mand-teller]');

  function renderTeller(pop) {
    var n = aantalInMand(leesMand());
    tellers.forEach(function (t) {
      t.textContent = n;
      t.classList.toggle('aan', n > 0);
      if (pop) { t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop'); }
    });
  }

  function renderLade() {
    if (!lade) return;
    var m = leesMand();
    var regels = $('[data-mand-regels]', lade);
    var voet = $('[data-mand-voet]', lade);
    if (!m.length) {
      regels.innerHTML = '<div class="mand-leeg"><svg viewBox="0 0 140 100" aria-hidden="true"><use href="#bean-blauw"/></svg><p>Je mandje is nog leeg. Kies een leertoren, dan staat hij binnen 1 tot 2 werkdagen in je keuken.</p><a class="knop knop-goud" href="leertorens.html">Bekijk de leertorens</a></div>';
      voet.hidden = true;
      return;
    }
    voet.hidden = false;
    regels.innerHTML = m.map(function (r) {
      var p = catalogus[r.slug]; if (!p) return '';
      return '<div class="mand-regel" data-slug="' + r.slug + '">' +
        '<img src="assets/img/' + p.beeld + '-400.webp" alt="' + p.naam + '" width="84" height="84">' +
        '<div><h3>' + p.naam + '</h3><div class="sub">' + p.kort + '</div>' +
        '<div class="aantal"><button type="button" data-min aria-label="Een minder">&minus;</button><span>' + r.aantal + '</span><button type="button" data-plus aria-label="Een meer">+</button></div>' +
        '<button type="button" class="verwijder" data-verwijder>Verwijder</button></div>' +
        '<div class="prijs">' + euro(p.prijs * r.aantal) + '</div></div>';
    }).join('');
    $('[data-mand-totaal]', lade).textContent = euro(totaal(m));
  }

  function voegToe(slug, aantal) {
    var m = leesMand();
    var r = m.find(function (x) { return x.slug === slug; });
    if (r) r.aantal += aantal; else m.push({ slug: slug, aantal: aantal });
    schrijfMand(m); renderTeller(true); renderLade();
    var p = catalogus[slug];
    toast((p ? p.naam : 'Product') + ' zit in je mandje');
    openLade();
  }
  function wijzig(slug, delta) {
    var m = leesMand();
    var r = m.find(function (x) { return x.slug === slug; });
    if (!r) return;
    r.aantal += delta;
    if (r.aantal <= 0) m = m.filter(function (x) { return x.slug !== slug; });
    schrijfMand(m); renderTeller(false); renderLade(); renderAfrekenen();
  }
  function verwijder(slug) {
    schrijfMand(leesMand().filter(function (x) { return x.slug !== slug; }));
    renderTeller(false); renderLade(); renderAfrekenen();
  }
  function openLade() { if (!lade) return; lade.classList.add('open'); achter && achter.classList.add('open'); document.body.style.overflow = 'hidden'; }
  function sluitLade() { if (!lade) return; lade.classList.remove('open'); achter && achter.classList.remove('open'); document.body.style.overflow = ''; }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-voeg-toe]');
    if (t) {
      e.preventDefault();
      var slug = t.getAttribute('data-voeg-toe');
      var aantalEl = $('[data-aantal-waarde]');
      voegToe(slug, aantalEl ? parseInt(aantalEl.textContent, 10) || 1 : 1);
      return;
    }
    if (e.target.closest('[data-mand-open]')) { e.preventDefault(); renderLade(); openLade(); return; }
    if (e.target.closest('[data-mand-sluit]') || e.target === achter) { sluitLade(); return; }
    var regel = e.target.closest('.mand-regel');
    if (regel) {
      var slug2 = regel.getAttribute('data-slug');
      if (e.target.closest('[data-plus]')) wijzig(slug2, 1);
      else if (e.target.closest('[data-min]')) wijzig(slug2, -1);
      else if (e.target.closest('[data-verwijder]')) verwijder(slug2);
    }
    if (e.target.closest('[data-aantal-plus]')) { var w = $('[data-aantal-waarde]'); w.textContent = Math.min(9, (parseInt(w.textContent, 10) || 1) + 1); }
    if (e.target.closest('[data-aantal-min]')) { var w2 = $('[data-aantal-waarde]'); w2.textContent = Math.max(1, (parseInt(w2.textContent, 10) || 1) - 1); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') sluitLade(); });
  renderTeller(false); renderLade();

  /* afrekenpagina en winkelwagenpagina */
  function renderAfrekenen() {
    var blok = $('[data-overzicht]');
    if (!blok) return;
    var m = leesMand();
    var lijst = $('[data-overzicht-regels]', blok);
    if (!m.length) { lijst.innerHTML = '<p class="dim">Je mandje is leeg.</p>'; $('[data-overzicht-totaal]', blok).textContent = euro(0); return; }
    lijst.innerHTML = m.map(function (r) {
      var p = catalogus[r.slug]; if (!p) return '';
      return '<div class="regel"><span>' + r.aantal + ' x ' + p.naam + '</span><strong>' + euro(p.prijs * r.aantal) + '</strong></div>';
    }).join('');
    $('[data-overzicht-totaal]', blok).textContent = euro(totaal(m));
  }
  renderAfrekenen();
  var mandPagina = $('[data-mand-pagina]');
  if (mandPagina) {
    var renderPagina = function () {
      var m = leesMand();
      if (!m.length) { mandPagina.innerHTML = '<div class="mand-leeg"><svg viewBox="0 0 140 100" aria-hidden="true"><use href="#bean-blauw"/></svg><p>Je mandje is nog leeg.</p><a class="knop knop-goud" href="leertorens.html">Bekijk de leertorens</a></div>'; return; }
      mandPagina.innerHTML = m.map(function (r) {
        var p = catalogus[r.slug]; if (!p) return '';
        return '<div class="mand-regel" data-slug="' + r.slug + '"><img src="assets/img/' + p.beeld + '-400.webp" alt="' + p.naam + '" width="84" height="84"><div><h3>' + p.naam + '</h3><div class="sub">' + p.kort + '</div><div class="aantal"><button type="button" data-min aria-label="Een minder">&minus;</button><span>' + r.aantal + '</span><button type="button" data-plus aria-label="Een meer">+</button></div><button type="button" class="verwijder" data-verwijder>Verwijder</button></div><div class="prijs">' + euro(p.prijs * r.aantal) + '</div></div>';
      }).join('');
    };
    renderPagina();
    mandPagina.addEventListener('click', function () { setTimeout(renderPagina, 0); });
  }

  /* ---------- productgalerij ---------- */
  var galerij = $('[data-galerij]');
  if (galerij) {
    var groot = $('[data-galerij-groot]', galerij);
    $$('[data-thumb]', galerij).forEach(function (b) {
      b.addEventListener('click', function () {
        $$('[data-thumb]', galerij).forEach(function (x) { x.setAttribute('aria-current', 'false'); });
        b.setAttribute('aria-current', 'true');
        var video = b.getAttribute('data-video');
        if (video) {
          groot.innerHTML = '<video src="assets/video/' + video + '.mp4" poster="assets/video/' + video + '-poster.webp" autoplay muted loop playsinline></video>';
        } else {
          var src = b.getAttribute('data-thumb');
          groot.innerHTML = '<img src="assets/img/' + src + '-1600.webp" srcset="assets/img/' + src + '-800.webp 800w, assets/img/' + src + '-1600.webp 1600w" sizes="(max-width: 1020px) 100vw, 640px" alt="' + b.getAttribute('data-alt') + '" width="1600" height="1600">';
        }
      });
    });
  }

  /* ---------- varianten (stand-knoppen op productpagina) ---------- */
  $$('[data-optiegroep]').forEach(function (groep) {
    $$('.optie', groep).forEach(function (o) {
      o.addEventListener('click', function () {
        $$('.optie', groep).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        o.setAttribute('aria-pressed', 'true');
      });
    });
  });

  /* ---------- signatuur: van toren naar tafel (scroll-gekoppeld) ---------- */
  var kantel = $('[data-kantel-scene]');
  if (kantel) {
    var sectie = kantel.closest('[data-sectie-p]');
    var boven = $('[data-bovenbouw]', kantel);
    var kind = $('[data-kind]', kantel);
    var kindToren = $('[data-kind-toren]', kantel);
    var bord = $('[data-bord]', kantel);
    var stappen = $$('.kantel .stap');
    var vorige = -1;
    var zet = function () {
      var p = parseFloat(getComputedStyle(sectie).getPropertyValue('--sectie-p')) || 0;
      /* 0,2 tot 0,7 van de doorgang: omklappen; daarna het kind erbij */
      var k = Math.max(0, Math.min(1, (p - 0.22) / 0.42));
      var hoek = -k * 90;
      if (boven) boven.setAttribute('transform', 'rotate(' + hoek.toFixed(2) + ' 150 300)');
      if (bord) bord.style.opacity = k > .85 ? 1 : 0;
      if (kindToren) kindToren.style.opacity = Math.max(0, 1 - k * 4);
      if (kind) { var kk = Math.max(0, Math.min(1, (p - 0.62) / 0.18)); kind.style.opacity = kk; kind.setAttribute('transform', 'translate(0 ' + ((1 - kk) * 30).toFixed(1) + ')'); }
      var stap = k < 0.08 ? 0 : (k < 0.98 ? 1 : 2);
      if (stap !== vorige) { vorige = stap; stappen.forEach(function (s, i) { s.classList.toggle('actief', i === stap); }); }
    };
    if (kalm || window.matchMedia('(max-width: 860px)').matches) {
      /* zonder beweging: toon de eindstand (tafel) als tweede beeld, stappen allemaal actief */
      stappen.forEach(function (s) { s.classList.add('actief'); });
      var auto = 0;
      setInterval(function () {
        auto = (auto + 1) % 2;
        var hoek = auto ? -90 : 0;
        if (boven) boven.style.transition = 'transform 1.2s cubic-bezier(.22,1,.36,1)';
        if (boven) boven.setAttribute('transform', 'rotate(' + hoek + ' 150 300)');
        if (bord) bord.style.opacity = auto;
        if (kind) kind.style.opacity = auto;
        if (kindToren) kindToren.style.opacity = 1 - auto;
      }, 3000);
    } else {
      window.addEventListener('scroll', function () { requestAnimationFrame(zet); }, { passive: true });
      window.addEventListener('resize', zet);
      zet();
    }
  }

  /* ---------- dagstrook: schuift mee bij scrollen ---------- */
  var strook = $('[data-dagstrook]');
  if (strook && !kalm) {
    var dagSectie = strook.closest('[data-sectie-p]');
    var schuif = function () {
      var p = parseFloat(getComputedStyle(dagSectie).getPropertyValue('--sectie-p')) || 0;
      var max = Math.max(0, strook.scrollWidth - window.innerWidth + 40);
      strook.style.transform = 'translate3d(' + (-p * max).toFixed(1) + 'px,0,0)';
    };
    window.addEventListener('scroll', function () { requestAnimationFrame(schuif); }, { passive: true });
    window.addEventListener('resize', schuif);
    schuif();
  }

  /* ---------- hotspots en speclijst ---------- */
  var hotspots = $$('[data-hotspot]');
  if (hotspots.length) {
    var zetActief = function (id) {
      hotspots.forEach(function (h) { h.classList.toggle('actief', h.getAttribute('data-hotspot') === id); });
      $$('[data-spec]').forEach(function (s) { s.classList.toggle('actief', s.getAttribute('data-spec') === id); });
    };
    hotspots.forEach(function (h) {
      h.addEventListener('mouseenter', function () { zetActief(h.getAttribute('data-hotspot')); });
      h.addEventListener('click', function () { zetActief(h.getAttribute('data-hotspot')); var s = $('[data-spec="' + h.getAttribute('data-hotspot') + '"]'); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
    });
    $$('[data-spec]').forEach(function (s) { s.addEventListener('mouseenter', function () { zetActief(s.getAttribute('data-spec')); }); });
    zetActief('1');
  }

  /* ---------- reels: spelen in beeld, geluid op tik ---------- */
  var reels = $$('.reel video, .ig-tegel video');
  if (reels.length && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (items) {
      items.forEach(function (it) {
        var v = it.target;
        if (it.isIntersecting) { v.play().catch(function () {}); } else { v.pause(); }
      });
    }, { threshold: 0.35 });
    reels.forEach(function (v) { io.observe(v); });
  }
  $$('[data-geluid]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.parentElement.querySelector('video');
      v.muted = !v.muted;
      b.innerHTML = '<svg aria-hidden="true"><use href="#' + (v.muted ? 'i-geluid-uit' : 'i-geluid') + '"/></svg>';
      b.setAttribute('aria-label', v.muted ? 'Geluid aan' : 'Geluid uit');
      if (!v.muted) v.play().catch(function () {});
    });
  });

  /* ---------- hero: markeerstreep en loopje tekenen ---------- */
  var heroEl = $('[data-hero]');
  if (heroEl) {
    setTimeout(function () { $$('.markeer', heroEl).forEach(function (m) { m.classList.add('aan'); }); }, 350);
  }
  $$('[data-teken]').forEach(function (pad) {
    var lengte = pad.getTotalLength ? pad.getTotalLength() : 1000;
    pad.style.strokeDasharray = lengte;
    pad.style.strokeDashoffset = kalm ? 0 : lengte;
    if (!kalm) {
      pad.style.transition = 'stroke-dashoffset 2.4s cubic-bezier(.22,1,.36,1) .3s';
      requestAnimationFrame(function () { requestAnimationFrame(function () { pad.style.strokeDashoffset = 0; }); });
    }
  });

  /* ---------- formulieren: bericht opbouwen, mail openen, bevestiging tonen ---------- */
  $$('form[data-formulier]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      $$('.veld', form).forEach(function (veld) {
        var input = veld.querySelector('input, textarea, select');
        if (!input) return;
        var leeg = input.required && !input.value.trim();
        var mailFout = input.type === 'email' && input.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.value);
        veld.classList.toggle('heeft-fout', leeg || mailFout);
        if (leeg || mailFout) ok = false;
      });
      if (!ok) return;
      var data = new FormData(form);
      var regels = [];
      data.forEach(function (v, k) { if (v) regels.push(k + ': ' + v); });
      var onderwerp = form.getAttribute('data-onderwerp') || 'Vraag via eduvate.nl';
      var naar = form.getAttribute('data-naar') || 'contact@eduvate.nl';
      var mailto = 'mailto:' + naar + '?subject=' + encodeURIComponent(onderwerp) + '&body=' + encodeURIComponent(regels.join('\n'));
      var bevestiging = $('[data-bevestiging]', form.parentElement) || $('[data-bevestiging]');
      form.hidden = true;
      if (bevestiging) { bevestiging.hidden = false; bevestiging.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      var opener = bevestiging && bevestiging.querySelector('[data-mail-opener]');
      if (opener) opener.href = mailto;
      if (form.hasAttribute('data-open-mail')) window.location.href = mailto;
      if (form.hasAttribute('data-leeg-mand')) { schrijfMand([]); renderTeller(false); }
    });
  });

  /* ---------- actieve navigatie ---------- */
  var hier = location.pathname.split('/').pop() || 'index.html';
  $$('.hoofdnav a, .mobiel-menu nav a').forEach(function (a) {
    var doel = a.getAttribute('href');
    if (doel === hier || (hier.indexOf('leertoren-') === 0 && doel === 'leertorens.html') || (hier.indexOf('blog-') === 0 && doel === 'blog.html')) a.setAttribute('aria-current', 'page');
  });

  /* ---------- jaartal ---------- */
  $$('[data-jaar]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- lange lijsten op mobiel dichtklappen ---------- */
  if (window.matchMedia('(max-width: 640px)').matches) {
    $$('details[data-mobiel-dicht]').forEach(function (d, i) { if (i > 0) d.removeAttribute('open'); });
  }

  /* ---------- mobiele actiebalk: body-padding ---------- */
  if ($('[data-mobielcta]')) document.body.classList.add('heeft-actiebalk');

  window.EduvateMand = { voegToe: voegToe, lees: leesMand };
})();
