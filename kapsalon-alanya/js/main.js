/* Heren Kapsalon Alanya — interactie
   - cinematische opening "de eerste haal" (1x per sessie)
   - lichtkegel-canvas met dwarrelend stof in het hero-portret
   - live "vandaag open tot …"-badge
   - reveals als kappershaal (IntersectionObserver + vangnet)
   - tellers in de cijferstrook
   - reviewcarrousel met alle Google-reviews
   - reserveringssysteem in drie stappen (respecteert openingstijden) */

(function () {
  'use strict';

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------
     Openingstijden (0 = zondag): [open, dicht] in uren, null = gesloten
     --------------------------------------------------------- */
  var UREN = {
    0: null,
    1: [9, 19],
    2: [9, 19],
    3: [9, 19],
    4: [9, 19],
    5: [9, 21],
    6: [9, 19]
  };
  var DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var DAGEN_KORT = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  var MAANDEN_KORT = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];

  function tijdStr(uur) {
    var h = Math.floor(uur), m = Math.round((uur - h) * 60);
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  function openStatus() {
    var nu = new Date();
    var dag = nu.getDay();
    var uur = nu.getHours() + nu.getMinutes() / 60;
    var vandaag = UREN[dag];

    if (vandaag && uur >= vandaag[0] && uur < vandaag[1]) {
      return { open: true, tekst: 'Nu open — vandaag tot ' + tijdStr(vandaag[1]) + ' · loop gewoon binnen' };
    }
    if (vandaag && uur < vandaag[0]) {
      return { open: false, tekst: 'Vandaag open vanaf ' + tijdStr(vandaag[0]) };
    }
    for (var i = 1; i <= 7; i++) {
      var d = (dag + i) % 7;
      if (UREN[d]) {
        var wanneer = i === 1 ? 'morgen' : DAGEN[d];
        return { open: false, tekst: 'Nu gesloten — ' + wanneer + ' weer open vanaf ' + tijdStr(UREN[d][0]) };
      }
    }
    return { open: false, tekst: 'Gesloten' };
  }

  var status = openStatus();
  document.querySelectorAll('[data-open-badge]').forEach(function (el) {
    el.textContent = status.tekst;
    el.classList.toggle('dicht', !status.open);
  });

  var vandaagRij = document.querySelector('.uren tr[data-dag="' + new Date().getDay() + '"]');
  if (vandaagRij) vandaagRij.classList.add('vandaag');

  document.querySelectorAll('[data-jaar]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* ---------------------------------------------------------
     Intro — 1x per sessie
     --------------------------------------------------------- */
  var intro = document.querySelector('.intro');
  var introGezien = false;
  try { introGezien = sessionStorage.getItem('alanya-intro') === '1'; } catch (e) {}

  function startPagina() {
    document.body.classList.add('klaar');
    document.body.classList.remove('intro-actief');
  }

  if (intro && !introGezien && !reducedMotion) {
    document.body.classList.add('intro-actief');
    try { sessionStorage.setItem('alanya-intro', '1'); } catch (e) {}
    var introWeg = function () {
      intro.classList.add('weg');
      startPagina();
      setTimeout(function () { intro.classList.add('uit'); }, 900);
    };
    setTimeout(introWeg, 2050);
    intro.addEventListener('click', introWeg);
  } else {
    if (intro) intro.classList.add('uit');
    startPagina();
  }

  /* ---------------------------------------------------------
     Header + mobiel menu
     --------------------------------------------------------- */
  var header = document.querySelector('.site-header');
  var onScrollHeader = function () {
    header.classList.toggle('vast', window.scrollY > 24);
  };
  onScrollHeader();
  window.addEventListener('scroll', onScrollHeader, { passive: true });

  var burger = document.querySelector('.burger');
  var menu = document.querySelector('.mobiel-menu');
  function sluitMenu() {
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Menu openen');
    menu.classList.remove('open');
    document.body.classList.remove('menu-open');
  }
  burger.addEventListener('click', function () {
    var open = burger.getAttribute('aria-expanded') === 'true';
    if (open) { sluitMenu(); return; }
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Menu sluiten');
    menu.classList.add('open');
    document.body.classList.add('menu-open');
  });
  menu.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', sluitMenu);
  });

  /* ---------------------------------------------------------
     Reveals — "de haal"
     --------------------------------------------------------- */
  var revealEls = document.querySelectorAll('.rv');
  if (!reducedMotion && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('zichtbaar');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });

    // vangnet: als er na 1,5s niets zichtbaar is gemarkeerd, toon alles alsnog
    setTimeout(function () {
      var eenZichtbaar = document.querySelector('.rv.zichtbaar');
      if (!eenZichtbaar) {
        revealEls.forEach(function (el) { el.classList.add('zichtbaar'); });
      }
    }, 1500);
  } else {
    revealEls.forEach(function (el) { el.classList.add('zichtbaar'); });
  }

  /* ---------------------------------------------------------
     Tellers in de cijferstrook
     --------------------------------------------------------- */
  var tellers = document.querySelectorAll('[data-tel]');
  function startTeller(el) {
    var doel = parseFloat(el.getAttribute('data-tel'));
    var decimalen = parseInt(el.getAttribute('data-komma') || '0', 10);
    var plus = el.getAttribute('data-plus') || '';
    var duur = 1400;
    var start = null;
    function stap(t) {
      if (!start) start = t;
      var voortgang = Math.min((t - start) / duur, 1);
      var eased = 1 - Math.pow(1 - voortgang, 3);
      var waarde = (doel * eased).toFixed(decimalen);
      el.textContent = decimalen ? waarde.replace('.', ',') : Math.round(doel * eased) + plus;
      if (voortgang < 1) requestAnimationFrame(stap);
      else el.textContent = (decimalen ? String(doel).replace('.', ',') : doel) + plus;
    }
    requestAnimationFrame(stap);
  }
  if (tellers.length) {
    if (!reducedMotion && 'IntersectionObserver' in window) {
      var telIo = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            startTeller(entry.target);
            telIo.unobserve(entry.target);
          }
        });
      }, { threshold: 0.6 });
      tellers.forEach(function (el) { telIo.observe(el); });
      // vangnet
      setTimeout(function () {
        tellers.forEach(function (el) {
          if (el.textContent === '0') {
            var doel = el.getAttribute('data-tel');
            var plus = el.getAttribute('data-plus') || '';
            el.textContent = doel.replace('.', ',') + plus;
          }
        });
      }, 3000);
    } else {
      tellers.forEach(function (el) {
        el.textContent = el.getAttribute('data-tel').replace('.', ',') + (el.getAttribute('data-plus') || '');
      });
    }
  }

  /* ---------------------------------------------------------
     Hero-canvas — lichtkegel + dwarrelend stof in het portret
     --------------------------------------------------------- */
  var canvas = document.querySelector('.hero-licht');
  if (canvas && !reducedMotion) {
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var mobiel = window.matchMedia('(max-width: 640px)').matches;
    var deeltjes = [];
    var AANTAL = mobiel ? 26 : 54;
    var muis = { x: 0.5, y: 0.35, doelX: 0.5, doelY: 0.35 };

    function maat() {
      var r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    maat();
    window.addEventListener('resize', maat);

    for (var i = 0; i < AANTAL; i++) {
      deeltjes.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.5 + Math.random() * 1.6,
        vy: 0.00012 + Math.random() * 0.00035,
        vx: (Math.random() - 0.5) * 0.00012,
        zwaai: Math.random() * Math.PI * 2,
        tempo: 0.004 + Math.random() * 0.01
      });
    }

    if (!mobiel) {
      window.addEventListener('mousemove', function (e) {
        muis.doelX = e.clientX / window.innerWidth;
        muis.doelY = e.clientY / window.innerHeight;
      }, { passive: true });
    }

    var canvasZichtbaar = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        canvasZichtbaar = entries[0].isIntersecting;
      }).observe(canvas);
    }

    function teken() {
      requestAnimationFrame(teken);
      if (!canvasZichtbaar || !W) return;

      muis.x += (muis.doelX - muis.x) * 0.04;
      muis.y += (muis.doelY - muis.y) * 0.04;

      ctx.clearRect(0, 0, W, H);

      // lichtkegel vanaf de lamp, subtiel muisvolgend
      var lx = W * (0.5 + (muis.x - 0.5) * 0.06);
      var kegel = ctx.createRadialGradient(lx, -H * 0.2, 30, lx, H * 0.25, H * 0.95);
      kegel.addColorStop(0, 'rgba(221, 184, 119, 0.2)');
      kegel.addColorStop(0.45, 'rgba(196, 154, 88, 0.06)');
      kegel.addColorStop(1, 'rgba(196, 154, 88, 0)');
      ctx.fillStyle = kegel;
      ctx.fillRect(0, 0, W, H);

      for (var i = 0; i < deeltjes.length; i++) {
        var p = deeltjes[i];
        p.zwaai += p.tempo;
        p.y += p.vy;
        p.x += p.vx + Math.sin(p.zwaai) * 0.00008 + (muis.x - 0.5) * 0.0002;
        if (p.y > 1.05) { p.y = -0.05; p.x = Math.random(); }
        if (p.x > 1.05) p.x = -0.05;
        if (p.x < -0.05) p.x = 1.05;

        var px = p.x * W, py = p.y * H;
        var afstand = Math.abs(px - lx) / (W * 0.45);
        var glans = Math.max(0, 1 - afstand) * (0.3 + 0.2 * Math.sin(p.zwaai * 2));
        if (glans <= 0.01) continue;
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(226, 197, 143, ' + glans.toFixed(3) + ')';
        ctx.fill();
      }
    }
    teken();
  }

  /* ---------------------------------------------------------
     Reviews — alle aangeleverde Google-reviews
     --------------------------------------------------------- */
  var REVIEWS = [
    ['Robbie K.', 'Topzaak. Ik kom hier al vanaf het begin, nog op het oude adres, en inmiddels gaan mijn kinderen er ook naartoe. Eerlijke prijzen, vriendelijke service en altijd een kop koffie of thee.'],
    ['Melvin S.', 'Al meer dan 12 jaar mijn vaste kapper. Het personeel is altijd vriendelijk, vakkundig en neemt de tijd voor je. Door de jaren heen zijn er zelfs mooie vriendschappen ontstaan. Zeker een aanrader.'],
    ['Lars V.', 'Al ruim vijf jaar vaste klant. Altijd vriendelijke service, kwalitatief goede knipbeurten en scherpe prijzen. Een kapsalon waar je graag terugkomt.'],
    ['Bart vH.', 'Je wordt altijd gastvrij ontvangen met koffie of thee. Er wordt zeer secuur geknipt en pas gestopt als jij tevreden bent met het resultaat. Echt een aanrader.'],
    ['Jason W.', 'Geweldige ervaring. Een echte klassieke barbershop waar kwaliteit voorop staat. De koffie was een leuke extra en de knipbeurt was precies zoals ik wilde.'],
    ['Kurdish G.', 'Shero is zonder twijfel de beste kapper van Den Bosch. Altijd een strak resultaat en fijne service.'],
    ['Danny V.', 'Supervriendelijke kappers die hun vak verstaan. Altijd tevreden met het resultaat.'],
    ['Vincent P.', 'Ik kom hier al meer dan tien jaar. Ontzettend vriendelijke mensen die goed werk leveren. Voor mij geen andere kapper meer.'],
    ['Ad V.', 'Wij komen hier al jaren met het hele gezin, zelfs mijn zoontje wordt hier geknipt. Altijd vriendelijk geholpen en iedere keer tevreden. Echt een aanrader.'],
    ['Jort', 'Al anderhalf jaar vaste klant. Je wordt altijd vriendelijk ontvangen, krijgt iets te drinken aangeboden en ik ben iedere keer tevreden over de knipbeurt.'],
    ['Gertjan B.', 'Je wordt goed geknipt en netjes opgeschoren voor een eerlijke prijs. Goede kwaliteit zonder de hoge prijzen die je elders vaak ziet.'],
    ['Ruben H.', 'Zeer goede kapper. Vriendelijke service, een lekker bakje koffie erbij en veel aandacht voor de afwerking. Echt een topper.'],
    ['Erwin B.', 'Topkapper. Altijd vriendelijk geholpen en vakkundig geknipt. Een fijne zaak waar kwaliteit voorop staat.'],
    ['Jéan B.', 'Goede kapper met vriendelijk personeel. Je wordt altijd prettig ontvangen en netjes geholpen.'],
    ['Goof C.', 'Een hele goede kapsalon. Ze knippen uitstekend en het personeel is altijd vriendelijk en behulpzaam.'],
    ['Maurice S.', 'Goede kapper waar ik al jarenlang kom. Fijne mensen, goede service en altijd tevreden met het resultaat.'],
    ['Daffy D.', 'Supervriendelijke mensen en ik ben altijd tevreden over het eindresultaat. Ik raad deze kapsalon zeker aan.'],
    ['Wijnand v. O.', 'Altijd netjes geholpen en vriendelijk te woord gestaan. Precies zoals goede service hoort te zijn.'],
    ['Henry S.', 'Goede en gezellige mensen. Ik kom hier al jaren met veel plezier en ben altijd tevreden.'],
    ['Erol O. M.', 'Goede prijzen, uitstekende service, vriendelijk personeel en de koffie staat altijd klaar. Een fijne plek om geknipt te worden.'],
    ['Dennis K.', 'Snel, goed en betaalbaar. Voor mij de beste kapper van Den Bosch.'],
    ['Jack M.', 'Ik kom hier al vanaf het begin. Altijd goed behandeld, uitstekende service en een fijne sfeer.'],
    ['Erol S.', 'Ik kon direct terecht, werd vriendelijk ontvangen en kreeg een kopje thee aangeboden. De knipbeurt werd snel en vakkundig uitgevoerd.'],
    ['Brim', 'Zeer tevreden met de knipbeurt. Je merkt dat er met passie en aandacht wordt gewerkt.'],
    ['Filipe R.', 'Goede kapper waar ik erg tevreden over ben. Fijne service en altijd een goed resultaat.'],
    ['Peter v. O.', 'Fijne kapperszaak waar ik al heel lang kom. Altijd vriendelijk, professioneel en betrouwbaar.'],
    ['Najah E. H.', 'Echt een goede kapper. Vriendelijk, vakkundig en altijd een mooi resultaat.'],
    ['Kees v. E.', 'Heel goede kapsalon met vriendelijk personeel en uitstekend knipwerk. Zeker een aanrader.'],
    ['P.B.', 'Zeer vriendelijk personeel en bovendien nog steeds betaalbaar. Goede service en een fijne sfeer.'],
    ['Melvin M.', 'Ik kom hier al jaren. Altijd vriendelijke mensen, goede service en een prettige sfeer.'],
    ['Ken K.', 'Perfect. Iedereen is altijd vriendelijk, ontspannen en zorgt ervoor dat je met een goed gevoel de deur uitgaat.'],
    ['Wil M.', 'Vakkundig, vriendelijk, schoon en prettig geprijsd. Alles wat je zoekt in een goede kapsalon.'],
    ['Albert d. S.', 'Gezellige sfeer, nette zaak en uitstekende kappers. Ik kom hier altijd met plezier.']
  ];

  var baan = document.querySelector('[data-carrousel-baan]');
  if (baan) {
    var frag = document.createDocumentFragment();
    REVIEWS.forEach(function (r) {
      var kaart = document.createElement('article');
      kaart.className = 'review-kaart';
      var tekst = document.createElement('p');
      tekst.className = 'review-tekst';
      tekst.textContent = r[1];
      var naam = document.createElement('p');
      naam.className = 'review-naam';
      naam.textContent = r[0];
      kaart.appendChild(tekst);
      kaart.appendChild(naam);
      frag.appendChild(kaart);
    });
    baan.appendChild(frag);

    var teller = document.querySelector('[data-teller]');
    var kaarten = baan.children;

    function kaartBreedte() {
      if (!kaarten.length) return 1;
      var stijl = getComputedStyle(baan);
      return kaarten[0].getBoundingClientRect().width + parseFloat(stijl.gap || 0);
    }
    function huidigeIndex() {
      return Math.round(baan.scrollLeft / kaartBreedte());
    }
    function updateTeller() {
      if (teller) teller.textContent = (huidigeIndex() + 1) + ' / ' + kaarten.length;
    }
    function scrollNaar(index) {
      var max = kaarten.length - 1;
      if (index < 0) index = max;
      if (index > max) index = 0;
      baan.scrollTo({ left: index * kaartBreedte(), behavior: reducedMotion ? 'auto' : 'smooth' });
    }

    document.querySelector('[data-vorige]').addEventListener('click', function () {
      stopAuto(); scrollNaar(huidigeIndex() - 1);
    });
    document.querySelector('[data-volgende]').addEventListener('click', function () {
      stopAuto(); scrollNaar(huidigeIndex() + 1);
    });
    baan.addEventListener('scroll', updateTeller, { passive: true });
    updateTeller();

    var autoTimer = null;
    function stopAuto() {
      if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
    }
    if (!reducedMotion) {
      autoTimer = setInterval(function () {
        if (document.hidden) return;
        scrollNaar(huidigeIndex() + 1);
      }, 5500);
      ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach(function (ev) {
        baan.addEventListener(ev, stopAuto, { passive: true });
      });
    }
  }

  /* ---------------------------------------------------------
     Reserveringssysteem — drie stappen
     --------------------------------------------------------- */
  var form = document.getElementById('boeking-form');
  if (form) {
    var stappenEls = form.querySelectorAll('.boeking-stap');
    var punten = document.querySelectorAll('.stap-punt');
    var dagenHouder = form.querySelector('[data-dagen]');
    var tijdenHouder = form.querySelector('[data-tijden]');
    var tijdenLabel = form.querySelector('[data-tijden-label]');
    var overzicht = form.querySelector('[data-overzicht]');
    var keuze = { dienst: null, prijs: null, datum: null, tijd: null };

    var toonStap = function (n) {
      stappenEls.forEach(function (s) {
        s.classList.toggle('actief', s.getAttribute('data-stap') === String(n));
      });
      punten.forEach(function (p) {
        var nr = parseInt(p.getAttribute('data-stap'), 10);
        p.classList.toggle('actief', nr === n);
        p.classList.toggle('klaar', nr < n || n === 4);
      });
      var kaart = document.getElementById('boeking');
      var r = kaart.getBoundingClientRect();
      if (r.top < -40 || r.top > 220) {
        kaart.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      }
    };

    var meldFout = function (stapEl, tekst) {
      var oud = stapEl.querySelector('.boeking-fout');
      if (oud) oud.remove();
      if (!tekst) return;
      var p = document.createElement('p');
      p.className = 'boeking-fout';
      p.textContent = tekst;
      stapEl.querySelector('.boeking-acties').before(p);
    };

    var datumTekst = function (d) {
      return DAGEN[d.getDay()] + ' ' + d.getDate() + ' ' + MAANDEN_KORT[d.getMonth()];
    };

    /* dagen: vandaag + 13 dagen vooruit, zondag geblokkeerd */
    var bouwTijden = function (datum) {
      tijdenHouder.innerHTML = '';
      var uren = UREN[datum.getDay()];
      if (!uren) return;

      var nu = new Date();
      var isVandaag = datum.toDateString() === nu.toDateString();
      var minU = isVandaag ? nu.getHours() + nu.getMinutes() / 60 + 0.5 : 0;
      var laatste = uren[1] - 0.5; // laatste stoel een half uur voor sluiting
      var aantal = 0;

      for (var u = uren[0]; u <= laatste; u += 0.5) {
        if (u < minU) continue;
        var knop = document.createElement('button');
        knop.type = 'button';
        knop.className = 'tijd';
        knop.textContent = tijdStr(u);
        (function (tijd, el) {
          el.addEventListener('click', function () {
            tijdenHouder.querySelectorAll('.tijd').forEach(function (x) { x.classList.remove('actief'); });
            el.classList.add('actief');
            keuze.tijd = tijd;
          });
        })(tijdStr(u), knop);
        tijdenHouder.appendChild(knop);
        aantal++;
      }

      tijdenLabel.textContent = aantal
        ? 'Beschikbare tijden op ' + datumTekst(datum)
        : 'Vandaag zijn er geen tijden meer — kies een andere dag of loop gewoon binnen.';
    };

    (function bouwDagen() {
      var nu = new Date();
      for (var i = 0; i < 14; i++) {
        var d = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() + i);
        var open = !!UREN[d.getDay()];
        var knop = document.createElement('button');
        knop.type = 'button';
        knop.className = 'dag' + (open ? '' : ' dicht');
        var label = i === 0 ? 'vandaag' : (i === 1 ? 'morgen' : DAGEN_KORT[d.getDay()]);
        var klein = document.createElement('small'); klein.textContent = label;
        var groot = document.createElement('strong'); groot.textContent = d.getDate();
        var maand = document.createElement('em'); maand.textContent = MAANDEN_KORT[d.getMonth()];
        knop.appendChild(klein); knop.appendChild(groot); knop.appendChild(maand);
        if (open) {
          (function (datum, el) {
            el.addEventListener('click', function () {
              dagenHouder.querySelectorAll('.dag').forEach(function (x) { x.classList.remove('actief'); });
              el.classList.add('actief');
              keuze.datum = datum;
              keuze.tijd = null;
              bouwTijden(datum);
            });
          })(d, knop);
        } else {
          knop.disabled = true;
          knop.title = 'Zondag gesloten';
        }
        dagenHouder.appendChild(knop);
      }
    })();

    form.addEventListener('click', function (e) {
      var stapEl = e.target.closest('.boeking-stap');
      if (!stapEl) return;

      if (e.target.hasAttribute('data-volgende')) {
        var nr = parseInt(stapEl.getAttribute('data-stap'), 10);
        if (nr === 1) {
          var gekozen = form.querySelector('input[name="dienst"]:checked');
          if (!gekozen) { meldFout(stapEl, 'Kies eerst een behandeling.'); return; }
          keuze.dienst = gekozen.value;
          keuze.prijs = gekozen.getAttribute('data-prijs');
          meldFout(stapEl, null);
          toonStap(2);
        } else if (nr === 2) {
          if (!keuze.datum) { meldFout(stapEl, 'Kies eerst een dag.'); return; }
          if (!keuze.tijd) { meldFout(stapEl, 'Kies ook een tijd.'); return; }
          meldFout(stapEl, null);
          overzicht.innerHTML = '';
          var s1 = document.createElement('span');
          s1.innerHTML = 'Je reserveert: <strong></strong> op <strong></strong> om <strong></strong> uur · € ' + keuze.prijs + ',–';
          var sterk = s1.querySelectorAll('strong');
          sterk[0].textContent = keuze.dienst;
          sterk[1].textContent = datumTekst(keuze.datum);
          sterk[2].textContent = keuze.tijd;
          overzicht.appendChild(s1);
          toonStap(3);
        }
      }

      if (e.target.hasAttribute('data-terug')) {
        toonStap(parseInt(stapEl.getAttribute('data-stap'), 10) - 1);
      }

      if (e.target.hasAttribute('data-opnieuw')) {
        form.reset();
        keuze = { dienst: null, prijs: null, datum: null, tijd: null };
        dagenHouder.querySelectorAll('.dag').forEach(function (x) { x.classList.remove('actief'); });
        tijdenHouder.innerHTML = '';
        tijdenLabel.textContent = 'Kies eerst een dag';
        toonStap(1);
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var stapEl = form.querySelector('.boeking-stap[data-stap="3"]');
      var naam = document.getElementById('naam');
      var telefoon = document.getElementById('telefoon');
      var ok = true;

      [naam, telefoon].forEach(function (veld) {
        var leeg = !veld.value.trim();
        veld.classList.toggle('fout', leeg);
        if (leeg) ok = false;
      });
      if (!ok) {
        meldFout(stapEl, 'Vul je naam en telefoonnummer in — dan weten we voor wie de stoel klaarstaat.');
        return;
      }
      meldFout(stapEl, null);

      // reservering lokaal bewaren (koppeling met de zaak volgt zodra
      // telefoonnummer/e-mailadres bekend is)
      var d = keuze.datum;
      var reservering = {
        dienst: keuze.dienst,
        prijs: keuze.prijs,
        datum: d.getFullYear() + '-' +
          ('0' + (d.getMonth() + 1)).slice(-2) + '-' +
          ('0' + d.getDate()).slice(-2),
        tijd: keuze.tijd,
        naam: naam.value.trim(),
        telefoon: telefoon.value.trim(),
        opmerking: document.getElementById('opmerking').value.trim(),
        geplaatst: new Date().toISOString()
      };
      try {
        var lijst = JSON.parse(localStorage.getItem('alanya-reserveringen') || '[]');
        lijst.push(reservering);
        localStorage.setItem('alanya-reserveringen', JSON.stringify(lijst));
      } catch (fout) { /* opslag niet beschikbaar */ }

      var voornaam = reservering.naam.split(' ')[0];
      form.querySelector('[data-klaar-tekst]').textContent =
        'Bedankt ' + voornaam + '! We verwachten je op ' + datumTekst(d) +
        ' om ' + keuze.tijd + ' uur voor ' +
        (keuze.dienst === 'Knippen' ? 'een knipbeurt' : 'knippen + baard') + '.';
      toonStap(4);
    });
  }
})();
