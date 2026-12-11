/* Reserveerpaneel (powered by Mettafel). Alleen de voorkant: de reservering wordt op dit
   toestel bewaard en nog niet naar het restaurant gestuurd (DEMO). Tijden komen uit de
   echte openingstijden; een tafel is 2 uur, dus de laatste zitting start 2 uur voor sluiten. */
(function () {
  'use strict';
  var S = window.Shizen; if (!S) return;
  var DEMO = true;
  var lijf = document.querySelector('[data-res-lijf]');
  var paneel = document.getElementById('reserveren-paneel');
  if (!lijf || !paneel) return;

  var MAAND = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  var KORT = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  var PRIJS = {
    lunch: function () { return 30; },
    diner: function (d) { return weekend(d) ? 40.5 : 38.5; },
    deluxe: function (d) { return weekend(d) ? 47 : 45; }
  };
  var ARR = { lunch: 'Lunch', diner: 'Diner', deluxe: 'Diner deluxe' };
  function weekend(d) { var g = d.getDay(); return g === 0 || g === 5 || g === 6; }
  function euro(n) { return '€ ' + n.toFixed(2).replace('.', ','); }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function i(n) { return '<svg class="i" aria-hidden="true"><use href="assets/iconen.svg#i-' + n + '"/></svg>'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var vandaag = new Date(); vandaag.setHours(0, 0, 0, 0);
  var st = { gasten: 2, datum: new Date(vandaag), tijd: null, arr: 'diner', stap: 1 };
  var bewaard = {}; try { bewaard = JSON.parse(localStorage.getItem('shizen-gast') || '{}'); } catch (e) {}

  function slots(d) {
    var u = S.UREN[d.getDay()], uit = { lunch: [], diner: [] }, nu = new Date();
    var grens = (iso(d) === iso(nu)) ? nu.getHours() * 60 + nu.getMinutes() + 30 : -1;
    if (u.lunch) for (var m = u.open; m <= 16 * 60 - 120; m += 30) if (m > grens) uit.lunch.push(m);
    for (var n = 16 * 60; n <= u.dicht - 120; n += 30) if (n > grens) uit.diner.push(n);
    return uit;
  }
  function dagLabel(d) {
    var verschil = Math.round((d - vandaag) / 864e5);
    if (verschil === 0) return 'Vandaag';
    if (verschil === 1) return 'Morgen';
    return KORT[d.getDay()] + ' ' + d.getDate() + ' ' + MAAND[d.getMonth()];
  }
  function lang(d) { return S.DAGEN[d.getDay()] + ' ' + d.getDate() + ' ' + MAAND[d.getMonth()]; }

  function teken() {
    if (st.stap === 3) return tekenKlaar();
    var s = slots(st.datum);
    var alle = s.lunch.concat(s.diner);
    if (st.tijd !== null && alle.indexOf(st.tijd) === -1) st.tijd = null;
    var isLunch = st.tijd !== null && s.lunch.indexOf(st.tijd) !== -1;
    if (isLunch) st.arr = 'lunch'; else if (st.arr === 'lunch') st.arr = 'diner';

    var dagen = '';
    for (var k = 0; k < 6; k++) {
      var d = new Date(vandaag); d.setDate(d.getDate() + k);
      dagen += '<button type="button" class="keuze" data-dag="' + iso(d) + '" aria-pressed="' + (iso(d) === iso(st.datum)) + '">' + dagLabel(d) + '</button>';
    }
    var max = new Date(vandaag); max.setDate(max.getDate() + 90);
    function rij(lijst) {
      return lijst.map(function (m) { return '<button type="button" class="keuze" data-tijd="' + m + '" aria-pressed="' + (m === st.tijd) + '">' + S.tijd(m) + '</button>'; }).join('');
    }
    var tijden = '';
    if (!alle.length) tijden = '<p class="klein">Voor ' + dagLabel(st.datum).toLowerCase() + ' kun je online niet meer reserveren. Kies een andere dag.</p>';
    else {
      if (s.lunch.length) tijden += '<div class="tijdvak"><small>Lunch, € 30,00 p.p.</small><div class="keuzes">' + rij(s.lunch) + '</div></div>';
      if (s.diner.length) tijden += '<div class="tijdvak"><small>Diner, vanaf ' + euro(PRIJS.diner(st.datum)) + ' p.p.</small><div class="keuzes">' + rij(s.diner) + '</div></div>';
    }
    var html = '';
    if (st.stap === 1) {
      html += '<div class="veld"><span class="lab" id="lab-gasten">Aantal gasten</span><div class="teller" role="group" aria-labelledby="lab-gasten">' +
        '<button type="button" data-min aria-label="Een gast minder">' + i('min') + '</button><output aria-live="polite">' + st.gasten + (st.gasten === 1 ? ' gast' : ' gasten') + '</output>' +
        '<button type="button" data-plus aria-label="Een gast meer">' + i('plus') + '</button></div>' +
        (st.gasten >= 10 ? '<p class="klein">Met meer dan 10 gasten? <a class="tekstlink" style="padding:0" href="mailto:denbosch@shizenrestaurant.nl?subject=Groepsaanvraag%20Shizen%20Den%20Bosch">Vraag een groepstafel aan</a></p>' : '') + '</div>';
      html += '<div class="veld"><span class="lab">Wanneer kom je?</span><div class="keuzes">' + dagen + '</div>' +
        '<label class="klein" for="res-datum">Of kies een andere datum</label><input id="res-datum" type="date" min="' + iso(vandaag) + '" max="' + iso(max) + '" value="' + iso(st.datum) + '"></div>';
      html += '<div class="veld"><span class="lab">Hoe laat? Je tafel is 2 uur van jou</span>' + tijden + '</div>';
      if (st.tijd !== null && !isLunch) {
        html += '<div class="veld"><span class="lab">Welk arrangement?</span><div class="keuzes">' +
          '<button type="button" class="keuze" data-arr="diner" aria-pressed="' + (st.arr === 'diner') + '">Diner ' + euro(PRIJS.diner(st.datum)) + '</button>' +
          '<button type="button" class="keuze" data-arr="deluxe" aria-pressed="' + (st.arr === 'deluxe') + '">Deluxe ' + euro(PRIJS.deluxe(st.datum)) + '</button></div></div>';
      }
      html += '<button type="button" class="knop knop-vol" data-verder' + (st.tijd === null ? ' disabled style="opacity:.55;cursor:not-allowed"' : '') + '>' + (st.tijd === null ? 'Kies eerst een tijd' : 'Verder naar je gegevens ' + i('pijl')) + '</button>';
      html += '<p class="klein">Kinderen van 4 t/m 10 jaar eten voor een kinderprijs. Het terras is niet te reserveren.</p>';
    } else {
      html += '<button type="button" class="tekstlink" data-terug style="justify-self:start;padding:0">' + lang(st.datum) + ', ' + S.tijd(st.tijd) + ' uur, ' + st.gasten + (st.gasten === 1 ? ' gast' : ' gasten') + ' (wijzig)</button>';
      html += '<form data-res-form novalidate style="display:grid;gap:1rem">' +
        '<div class="veld"><label for="res-naam">Naam</label><input id="res-naam" name="naam" autocomplete="name" required value="' + esc(bewaard.naam || '') + '"><span class="fout" hidden>Vul je naam in, dan weten we voor wie de tafel is.</span></div>' +
        '<div class="twee"><div class="veld"><label for="res-tel">Telefoon</label><input id="res-tel" name="tel" type="tel" autocomplete="tel" required value="' + esc(bewaard.tel || '') + '"><span class="fout" hidden>Vul een telefoonnummer in.</span></div>' +
        '<div class="veld"><label for="res-mail">E-mail</label><input id="res-mail" name="mail" type="email" autocomplete="email" required value="' + esc(bewaard.mail || '') + '"><span class="fout" hidden>Vul een geldig e-mailadres in.</span></div></div>' +
        '<div class="veld"><label for="res-wens">Allergie, dieetwens of iets te vieren?</label><textarea id="res-wens" name="wens" placeholder="Bijvoorbeeld: glutenvrij, halal, kinderstoel"></textarea></div>' +
        '<button type="submit" class="knop knop-vol">Bevestig je reservering ' + i('check') + '</button>' +
        '<p class="klein">Je krijgt direct een bevestiging per e-mail. We houden je tafel 20 minuten voor je vrij.</p></form>';
    }
    html += '<p class="klein mettafel">Reserveren: <b>powered by Mettafel</b></p>';
    lijf.innerHTML = html;
  }

  function tekenKlaar() {
    var prijs = PRIJS[st.arr](st.datum);
    lijf.innerHTML = '<div class="bevestigd"><span class="vink">' + i('check') + '</span><h3>Je tafel staat klaar</h3>' +
      '<div class="overzicht"><div><span>Wanneer</span><b>' + lang(st.datum) + ', ' + S.tijd(st.tijd) + ' uur</b></div>' +
      '<div><span>Gasten</span><b>' + st.gasten + '</b></div><div><span>Arrangement</span><b>' + ARR[st.arr] + ', ' + euro(prijs) + ' p.p.</b></div>' +
      '<div><span>Op naam van</span><b>' + esc(bewaard.naam) + '</b></div></div>' +
      '<button type="button" class="knop knop-vol" data-ics>' + i('kalender') + ' Zet in je agenda</button>' +
      '<a class="knop knop-lijn" href="https://www.google.com/maps/dir/?api=1&destination=Shizen+Asian+Cuisine+Kanseliersplein+152+Den+Bosch" target="_blank" rel="noopener">' + i('route') + ' Plan je route</a>' +
      '<p class="klein">Parkeren kan in garage Paleiskwartier (Spiegeltuin 1), op loopafstand. Kom je later? Laat het even weten, we houden je tafel 20 minuten vrij.</p>' +
      (DEMO ? '<p class="klein"><b>Voorbeeld:</b> deze reservering is op dit toestel bewaard en nog niet naar het restaurant gestuurd.</p>' : '') +
      '<button type="button" class="tekstlink" data-nieuw style="padding:0">Nog een reservering maken</button></div>';
  }

  function ics() {
    var d = st.datum, pad = function (n) { return ('0' + n).slice(-2); };
    var dag = '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
    var t = function (m) { return pad(Math.floor(m / 60)) + pad(m % 60) + '00'; };
    var tekst = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Shizen//Reservering//NL', 'BEGIN:VEVENT',
      'UID:' + Date.now() + '@shizenrestaurant.nl', 'DTSTART;TZID=Europe/Amsterdam:' + dag + 'T' + t(st.tijd),
      'DTEND;TZID=Europe/Amsterdam:' + dag + 'T' + t(st.tijd + 120), 'SUMMARY:Shizen Asian Cuisine (' + st.gasten + ' gasten)',
      'LOCATION:Kanseliersplein 152\\, 5223 LR Den Bosch', 'DESCRIPTION:' + ARR[st.arr] + '. Je tafel is 2 uur gereserveerd.', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([tekst], { type: 'text/calendar' }));
    a.download = 'shizen-reservering.ics'; document.body.appendChild(a); a.click(); a.remove();
  }

  lijf.addEventListener('click', function (e) {
    var k = e.target.closest('button'); if (!k) return;
    if (k.hasAttribute('data-min')) st.gasten = Math.max(1, st.gasten - 1);
    else if (k.hasAttribute('data-plus')) st.gasten = Math.min(10, st.gasten + 1);
    else if (k.dataset.dag) { var p = k.dataset.dag.split('-'); st.datum = new Date(+p[0], p[1] - 1, +p[2]); }
    else if (k.dataset.tijd) st.tijd = +k.dataset.tijd;
    else if (k.dataset.arr) st.arr = k.dataset.arr;
    else if (k.hasAttribute('data-verder')) { if (st.tijd === null) return; st.stap = 2; }
    else if (k.hasAttribute('data-terug')) st.stap = 1;
    else if (k.hasAttribute('data-ics')) { ics(); return; }
    else if (k.hasAttribute('data-nieuw')) { st.stap = 1; st.tijd = null; }
    else return;
    teken();
    if (k.hasAttribute('data-verder')) { var n = lijf.querySelector('#res-naam'); if (n) n.focus(); }
  });
  lijf.addEventListener('change', function (e) {
    if (e.target.id === 'res-datum' && e.target.value) {
      var p = e.target.value.split('-'); st.datum = new Date(+p[0], p[1] - 1, +p[2]); teken();
    }
  });
  lijf.addEventListener('submit', function (e) {
    var f = e.target.closest('[data-res-form]'); if (!f) return;
    e.preventDefault();
    var goed = true;
    [['naam', function (v) { return v.trim().length > 1; }], ['tel', function (v) { return v.replace(/\D/g, '').length >= 8; }], ['mail', function (v) { return /^\S+@\S+\.\S+$/.test(v); }]].forEach(function (r) {
      var veld = f.elements[r[0]], ok = r[1](veld.value);
      veld.parentNode.querySelector('.fout').hidden = ok;
      veld.setAttribute('aria-invalid', String(!ok));
      if (!ok && goed) { veld.focus(); goed = false; }
    });
    if (!goed) return;
    bewaard = { naam: f.elements.naam.value.trim(), tel: f.elements.tel.value.trim(), mail: f.elements.mail.value.trim() };
    try {
      localStorage.setItem('shizen-gast', JSON.stringify(bewaard));
      localStorage.setItem('shizen-reservering', JSON.stringify({ datum: iso(st.datum), tijd: st.tijd, gasten: st.gasten, arr: st.arr, wens: f.elements.wens.value }));
    } catch (err) {}
    st.stap = 3; teken(); lijf.scrollTop = 0;
  });

  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-reserveer]'); if (!a) return;
    e.preventDefault();
    if (a.dataset.arr) {
      st.arr = a.dataset.arr; st.stap = 1;
      if (a.dataset.arr === 'lunch' && !S.UREN[st.datum.getDay()].lunch) {
        var d = new Date(vandaag); while (!S.UREN[d.getDay()].lunch) d.setDate(d.getDate() + 1); st.datum = d; st.tijd = null;
      }
    }
    if (st.stap === 3) st.stap = 1;
    teken();
    var menu = document.querySelector('[data-menu].open'); if (menu) document.querySelector('[data-menuknop]').click();
    S.open('reserveren-paneel');
  });
  teken();
})();
