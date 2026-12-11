/* Bestelsysteem voor afhalen (powered by Mettafel). Alleen de voorkant: de bestelling wordt
   op dit toestel bewaard en nog niet naar de keuken gestuurd (DEMO). Afhaaltijden komen van
   de huidige bestelsite: elke dag 15.30 tot 21.30 uur. Betalen bij het afhalen. */
(function () {
  'use strict';
  var DEMO = true, OPEN = 15 * 60 + 30, DICHT = 21 * 60 + 30, BEREID = 30, TAS = 0.25;
  var mand = document.querySelector('[data-mand]'), lijf = document.querySelector('[data-mand-lijf]');
  var balk = document.querySelector('[data-mandbalk]');
  if (!mand || !lijf) return;

  var items = {};
  document.querySelectorAll('.gerecht').forEach(function (li) {
    items[li.dataset.id] = { id: li.dataset.id, naam: li.dataset.naam, prijs: parseFloat(li.dataset.prijs), alcohol: li.hasAttribute('data-alcohol') };
  });
  function lees(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function schrijf(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var st = { regels: lees('shizen-mand', {}), stap: 1, tas: false, klant: lees('shizen-klant', {}), nr: '', tijd: '' };
  Object.keys(st.regels).forEach(function (id) { if (!items[id]) delete st.regels[id]; });

  function euro(n) { return '€ ' + n.toFixed(2).replace('.', ','); }
  function i(n) { return '<svg class="i" aria-hidden="true"><use href="assets/iconen.svg#i-' + n + '"/></svg>'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function uur(m) { return ('0' + Math.floor(m / 60)).slice(-2) + '.' + ('0' + (m % 60)).slice(-2); }
  function aantal() { return Object.keys(st.regels).reduce(function (n, id) { return n + st.regels[id]; }, 0); }
  function totaal() { return Object.keys(st.regels).reduce(function (n, id) { return n + st.regels[id] * items[id].prijs; }, 0) + (st.tas && aantal() ? TAS : 0); }

  function tijden() {
    var nu = new Date(), m = nu.getHours() * 60 + nu.getMinutes(), uit = [], morgen = false;
    var eerst = Math.max(OPEN, Math.ceil((m + BEREID) / 15) * 15);
    if (eerst > DICHT) { morgen = true; eerst = OPEN; }
    for (var t = eerst; t <= DICHT; t += 15) uit.push(t);
    return { lijst: uit, morgen: morgen };
  }

  function teken() {
    schrijf('shizen-mand', st.regels);
    var n = aantal(), ids = Object.keys(st.regels), html = '';
    document.querySelectorAll('.gerecht').forEach(function (li) {
      var a = st.regels[li.dataset.id] || 0, k = li.querySelector('[data-plus]');
      li.classList.toggle('gekozen', a > 0);
      k.innerHTML = a > 0 ? '<b>' + a + '</b>' : i('plus');
    });
    if (balk) {
      balk.hidden = n === 0 || st.stap === 3;
      balk.querySelector('[data-mandbalk-tekst]').textContent = 'Bekijk je bestelling (' + n + ')';
      balk.querySelector('[data-mandbalk-totaal]').textContent = euro(totaal());
    }
    if (st.stap === 3) {
      html = '<div class="bevestigd"><span class="vink">' + i('check') + '</span><h3>Bedankt, ' + esc(st.klant.naam.split(' ')[0]) + '!</h3>' +
        '<div class="overzicht"><div><span>Bestelnummer</span><b>' + st.nr + '</b></div><div><span>Afhalen</span><b>' + st.tijd + '</b></div>' +
        '<div><span>Totaal</span><b>' + euro(st.bedrag) + '</b></div><div><span>Betalen</span><b>bij het afhalen</b></div></div>' +
        '<p class="klein">Je bestelling staat op de gekozen tijd voor je klaar aan het Kanseliersplein 152. Je krijgt een bevestiging per sms.</p>' +
        (DEMO ? '<p class="klein"><b>Voorbeeld:</b> deze bestelling is op dit toestel bewaard en nog niet naar de keuken gestuurd.</p>' : '') +
        '<a class="knop knop-lijn" href="https://www.google.com/maps/dir/?api=1&destination=Shizen+Asian+Cuisine+Kanseliersplein+152+Den+Bosch" target="_blank" rel="noopener">' + i('route') + ' Plan je route</a>' +
        '<button type="button" class="tekstlink" data-nieuw style="padding:0">Nieuwe bestelling starten</button></div>';
    } else if (!n) {
      html = '<div class="leeg-mand"><span class="icoon">' + i('tas') + '</span><p><b>Nog niets gekozen</b></p><p class="klein">Tik op de plus bij een gerecht. Je bestelling staat klaar op de tijd die jij kiest.</p></div>';
    } else if (st.stap === 1) {
      html = '<ul class="regels">' + ids.map(function (id) {
        var it = items[id], a = st.regels[id];
        return '<li><div><b>' + esc(it.naam) + '</b><span>' + euro(it.prijs * a) + '</span></div><div class="teller klein-teller">' +
          '<button type="button" data-af="' + id + '" aria-label="Een ' + esc(it.naam) + ' minder">' + i('min') + '</button><output>' + a + '</output>' +
          '<button type="button" data-bij="' + id + '" aria-label="Een ' + esc(it.naam) + ' meer">' + i('plus') + '</button></div></li>';
      }).join('') + '</ul>' +
        '<label class="vinkje"><input type="checkbox" data-tas' + (st.tas ? ' checked' : '') + '><span>Plastic tasje erbij (+ ' + euro(TAS) + ')</span></label>' +
        '<div class="totaal"><span>Totaal</span><b data-totaal>' + euro(totaal()) + '</b></div>' +
        '<button type="button" class="knop knop-vol" data-verder>Kies je afhaaltijd ' + i('pijl') + '</button>';
    } else {
      var t = tijden(), alcohol = ids.some(function (id) { return items[id].alcohol; });
      html = '<button type="button" class="tekstlink" data-terug style="justify-self:start;padding:0">' + n + (n === 1 ? ' gerecht' : ' gerechten') + ', ' + euro(totaal()) + ' (wijzig)</button>' +
        '<form data-bestel-form novalidate style="display:grid;gap:1rem">' +
        '<div class="veld"><label for="b-tijd">Afhaaltijd' + (t.morgen ? ' (morgen)' : ' vandaag') + '</label><select id="b-tijd" name="tijd">' +
        t.lijst.map(function (m, k) { return '<option value="' + (t.morgen ? 'morgen ' : 'vandaag ') + uur(m) + ' uur">' + (k === 0 && !t.morgen ? 'Zo snel mogelijk (' + uur(m) + ' uur)' : uur(m) + ' uur') + '</option>'; }).join('') + '</select>' +
        (t.morgen ? '<span class="klein">Vandaag kun je niet meer afhalen. Je bestelt nu voor morgen.</span>' : '') + '</div>' +
        '<div class="veld"><label for="b-naam">Naam</label><input id="b-naam" name="naam" autocomplete="name" required value="' + esc(st.klant.naam || '') + '"><span class="fout" hidden>Vul je naam in, dan weten we van wie de bestelling is.</span></div>' +
        '<div class="veld"><label for="b-tel">Mobiel nummer</label><input id="b-tel" name="tel" type="tel" autocomplete="tel" required value="' + esc(st.klant.tel || '') + '"><span class="fout" hidden>Vul een telefoonnummer in voor de bevestiging.</span></div>' +
        '<div class="veld"><label for="b-wens">Opmerking voor de keuken</label><textarea id="b-wens" name="wens" placeholder="Bijvoorbeeld: zonder wasabi"></textarea></div>' +
        (alcohol ? '<p class="klein">Je bestelt alcohol: neem je legitimatie mee, we verkopen alleen aan 18 jaar en ouder.</p>' : '') +
        '<div class="totaal"><span>Betalen bij afhalen</span><b>' + euro(totaal()) + '</b></div>' +
        '<button type="submit" class="knop knop-vol">Plaats je bestelling ' + i('check') + '</button></form>';
    }
    if (st.stap !== 3) html += '<p class="klein mettafel">Bestellen: <b>powered by Mettafel</b></p>';
    lijf.innerHTML = html;
  }

  document.addEventListener('click', function (e) {
    var plus = e.target.closest('[data-plus]');
    if (plus && plus.closest('.gerecht')) {
      var id = plus.closest('.gerecht').dataset.id;
      st.regels[id] = (st.regels[id] || 0) + 1; if (st.stap === 3) st.stap = 1;
      teken(); plus.classList.remove('pop'); void plus.offsetWidth; plus.classList.add('pop');
      if (balk) { balk.classList.remove('puls'); void balk.offsetWidth; balk.classList.add('puls'); }
      return;
    }
    var k = e.target.closest('button'); if (!k) return;
    if (k.dataset.bij) st.regels[k.dataset.bij]++;
    else if (k.dataset.af) { if (--st.regels[k.dataset.af] <= 0) delete st.regels[k.dataset.af]; }
    else if (k.hasAttribute('data-verder')) st.stap = 2;
    else if (k.hasAttribute('data-terug')) st.stap = 1;
    else if (k.hasAttribute('data-nieuw')) { st.stap = 1; mand.classList.remove('open'); document.body.classList.remove('mand-open'); }
    else if (k.hasAttribute('data-mandbalk')) { mand.classList.add('open'); document.body.classList.add('mand-open'); return; }
    else if (k.hasAttribute('data-mand-sluit')) { mand.classList.remove('open'); document.body.classList.remove('mand-open'); return; }
    else if (k.hasAttribute('data-opnieuw-knop')) { st.regels = lees('shizen-vorige', {}); Object.keys(st.regels).forEach(function (id) { if (!items[id]) delete st.regels[id]; }); st.stap = 1; }
    else return;
    teken();
  });
  lijf.addEventListener('change', function (e) {
    if (e.target.hasAttribute('data-tas')) { st.tas = e.target.checked; teken(); }
  });
  lijf.addEventListener('submit', function (e) {
    var f = e.target.closest('[data-bestel-form]'); if (!f) return;
    e.preventDefault();
    var goed = true;
    [['naam', function (v) { return v.trim().length > 1; }], ['tel', function (v) { return v.replace(/\D/g, '').length >= 8; }]].forEach(function (r) {
      var veld = f.elements[r[0]], ok = r[1](veld.value);
      veld.parentNode.querySelector('.fout').hidden = ok; veld.setAttribute('aria-invalid', String(!ok));
      if (!ok && goed) { veld.focus(); goed = false; }
    });
    if (!goed) return;
    st.klant = { naam: f.elements.naam.value.trim(), tel: f.elements.tel.value.trim() };
    st.tijd = f.elements.tijd.value; st.bedrag = totaal();
    st.nr = 'SZ-' + String(Date.now()).slice(-5);
    schrijf('shizen-klant', st.klant); schrijf('shizen-vorige', st.regels);
    st.regels = {}; st.stap = 3; teken(); lijf.scrollTop = 0;
  });

  /* Bestel opnieuw: de vorige bestelling van dit toestel */
  var vorige = lees('shizen-vorige', null), blok = document.querySelector('[data-opnieuw]');
  if (vorige && blok) {
    var namen = Object.keys(vorige).filter(function (id) { return items[id]; }).map(function (id) { return vorige[id] + 'x ' + items[id].naam; });
    if (namen.length) {
      blok.hidden = false;
      blok.innerHTML = '<div><b>Welkom terug' + (st.klant.naam ? ', ' + esc(st.klant.naam.split(' ')[0]) : '') + '</b><span>' + esc(namen.slice(0, 3).join(', ')) + (namen.length > 3 ? ' en meer' : '') + '</span></div><button type="button" class="knop knop-lijn" data-opnieuw-knop>Bestel opnieuw</button>';
    }
  }

  /* categoriechips: open de gekozen groep */
  document.querySelectorAll('.cat-nav a').forEach(function (a) {
    a.addEventListener('click', function () { var d = document.querySelector(a.getAttribute('href')); if (d) d.open = true; });
  });
  if (location.hash) { var doel = document.querySelector(location.hash); if (doel && doel.tagName === 'DETAILS') doel.open = true; }
  teken();
})();
