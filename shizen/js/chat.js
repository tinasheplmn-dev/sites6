/* Shizen-assistent (powered by Mettafel): een digitale assistent die vragen beantwoordt
   met de gegevens van de site zelf. Geen mens en doet zich ook niet zo voor (AI kenbaar).
   Antwoorden staan hieronder in gewone taal; pas ze aan als prijzen of tijden wijzigen. */
(function () {
  'use strict';
  var S = window.Shizen; if (!S) return;
  var log = document.querySelector('[data-chat-log]'), chips = document.querySelector('[data-chat-chips]'), form = document.querySelector('[data-chat-form]');
  if (!log || !form) return;

  var RES = '<a class="knop knop-vol" href="index.html#bezoek" data-reserveer>Reserveer een tafel</a>';
  var BESTEL = '<a class="knop knop-vol" href="bestellen.html">Bestel online</a>';
  var KENNIS = [
    { chip: 'Openingstijden', woorden: ['open', 'tijd', 'laat', 'gesloten', 'dicht', 'wanneer', 'vandaag', 'zondag', 'maandag', 'lunch'],
      antwoord: function () { var u = S.UREN[new Date().getDay()]; return 'Vandaag zijn we open van ' + S.tijd(u.open) + ' tot ' + S.tijd(u.dicht) + ' uur.<br>Maandag t/m donderdag: diner van 16.00 tot 22.00 uur.<br>Vrijdag t/m zondag: lunch vanaf 12.15 uur en diner tot 22.30 uur.'; } },
    { chip: 'Prijzen', woorden: ['prijs', 'prijzen', 'kost', 'kosten', 'euro', 'duur', 'betalen', 'tarief', 'deluxe', 'arrangement'],
      antwoord: 'Je betaalt één vaste prijs per persoon voor 2 uur onbeperkt bestellen:<br>Lunch: € 30,00<br>Diner: € 38,50 (ma t/m do) of € 40,50 (vr t/m zo)<br>Diner deluxe met sashimi: € 45,00 of € 47,00<br>Op feestdagen gelden de weekendprijzen.' + RES },
    { chip: 'Kinderen', woorden: ['kind', 'kinderen', 'kids', 'baby', 'kinderstoel', 'jaar'],
      antwoord: 'Kinderen van 4 t/m 10 jaar eten voor een kinderprijs: € 17,50 bij de lunch, € 20,50 bij het diner en € 22,50 bij het deluxe-arrangement. Een kinderstoel nodig? Zet het bij je reservering.' },
    { chip: 'Allergie of dieet', woorden: ['allerg', 'gluten', 'halal', 'vega', 'vegan', 'dieet', 'noten', 'lactose', 'zwanger'],
      antwoord: 'Zet je allergie of dieetwens in het opmerkingenveld van je reservering, dan weet de keuken het vooraf. Aan tafel helpt de bediening je met wat je wel en niet kunt kiezen. Bij een ernstige allergie bel je ons het liefst even: 073 303 75 90.' + RES },
    { chip: 'Parkeren', woorden: ['parkeer', 'parkeren', 'auto', 'garage', 'route', 'adres', 'waar', 'trein', 'station', 'fiets'],
      antwoord: 'Je vindt ons op Kanseliersplein 152 in het Paleiskwartier (navigeren naar Vijverlaan 2 werkt ook). Parkeren doe je het makkelijkst in garage Paleiskwartier, Spiegeltuin 1, op loopafstand. Bij Jumbo Hofvijver krijg je een gratis uitrijkaart vanaf € 25 aan boodschappen.<br><a href="https://www.google.com/maps/dir/?api=1&destination=Shizen+Asian+Cuisine+Kanseliersplein+152+Den+Bosch" target="_blank" rel="noopener">Plan je route</a>' },
    { chip: 'Hoe werkt het?', woorden: ['werkt', 'concept', 'tablet', 'ronde', 'onbeperkt', 'all you can eat', 'bestellen aan tafel', 'hoeveel', 'gerechten', 'uur'],
      antwoord: 'Je reserveert een tafel voor 2 uur. Aan tafel bestel je per ronde op de tablet uit ruim 90 gerechten: sushi, grill, wok en fusion. Alles wordt vers voor je bereid en aan tafel gebracht.' + RES },
    { chip: 'Take-away', woorden: ['afhaal', 'afhalen', 'take', 'thuis', 'bezorg', 'eten meenemen', 'bestel online'],
      antwoord: 'Je bestelt online en haalt je bestelling af aan het Kanseliersplein, elke dag tussen 15.30 en 21.30 uur. Je kiest zelf je afhaaltijd en betaalt bij het afhalen.' + BESTEL },
    { chip: 'Groepen', woorden: ['groep', 'bedrijf', 'zakelijk', 'feest', 'verjaardag', 'uitje', 'personen', 'vergader'],
      antwoord: 'Tot 10 gasten reserveer je gewoon online. Kom je met een grotere groep of zakelijk? Mail je wensen naar <a href="mailto:denbosch@shizenrestaurant.nl?subject=Groepsaanvraag%20Shizen%20Den%20Bosch">denbosch@shizenrestaurant.nl</a>, dan regelen we een passende tafel.' },
    { chip: 'Reserveren', woorden: ['reserv', 'tafel', 'boek', 'plek', 'annuleer', 'wijzig', 'terras'],
      antwoord: 'Reserveren kan hier direct. Goed om te weten: je tafel is 2 uur van jou, we houden hem 20 minuten voor je vrij, en het terras is niet te reserveren (daar loop je in de zomer gewoon binnen).' + RES },
    { woorden: ['kerst', 'feestdag', 'oud en nieuw', 'pasen'],
      antwoord: 'Op feestdagen gelden de weekendprijzen. Eerste en tweede kerstdag 2026: kerstlunch € 35,00, kerstdiner € 49,50 en kerstdiner deluxe € 56,00 per persoon.' + RES },
    { woorden: ['vacature', 'werk', 'baan', 'sollicit', 'bijbaan'],
      antwoord: 'Leuk dat je bij ons wilt werken! We zoeken regelmatig parttime medewerkers voor de bediening (vanaf 16 jaar) en koks. Mail je cv naar <a href="mailto:denbosch@shizenrestaurant.nl?subject=Vacature%20bij%20Shizen">denbosch@shizenrestaurant.nl</a>.' },
    { woorden: ['drank', 'cocktail', 'wijn', 'sake', 'bier', 'drinken'],
      antwoord: 'Aan de bar maken we cocktails op de klassieke manier, zonder premix. Daarnaast schenken we wijn, sake en Japans bier zoals Sapporo en Asahi.' },
    { woorden: ['wifi', 'internet'], antwoord: 'Ja, er is gratis wifi voor alle gasten.' },
    { woorden: ['hallo', 'hoi', 'hey', 'goedemiddag', 'goedenavond', 'dag'], antwoord: 'Hoi! Waar kan ik je mee helpen? Kies een onderwerp hieronder of typ je vraag.' },
    { woorden: ['dank', 'bedankt', 'thanks', 'top', 'super'], antwoord: 'Graag gedaan. Tot snel bij Shizen!' },
    { woorden: ['mens', 'medewerker', 'bellen', 'telefoon', 'contact', 'mail'],
      antwoord: 'Je bereikt het team op <a href="tel:+31733037590">073 303 75 90</a> (vanaf 12.00 uur) of via <a href="mailto:denbosch@shizenrestaurant.nl">denbosch@shizenrestaurant.nl</a>.' }
  ];

  function bel(html, ik) {
    var b = document.createElement('div');
    b.className = 'bel' + (ik ? ' ik' : '');
    if (ik) b.textContent = html; else b.innerHTML = html;
    log.appendChild(b); log.scrollTop = log.scrollHeight;
  }
  function zoek(vraag) {
    var v = ' ' + vraag.toLowerCase() + ' ', beste = null, score = 0;
    KENNIS.forEach(function (k) {
      var s = 0; k.woorden.forEach(function (w) { if (v.indexOf(w) !== -1) s += w.length; });
      if (s > score) { score = s; beste = k; }
    });
    return beste;
  }
  function antwoord(k) {
    var a = k ? (typeof k.antwoord === 'function' ? k.antwoord() : k.antwoord)
      : 'Dat weet ik niet zeker, en ik wil je niets verkeerds vertellen. Het team helpt je graag: bel <a href="tel:+31733037590">073 303 75 90</a> (vanaf 12.00 uur) of mail <a href="mailto:denbosch@shizenrestaurant.nl">denbosch@shizenrestaurant.nl</a>.';
    setTimeout(function () { bel(a); }, 380);
  }

  KENNIS.forEach(function (k) {
    if (!k.chip) return;
    var c = document.createElement('button'); c.type = 'button'; c.textContent = k.chip;
    c.addEventListener('click', function () { bel(k.chip, true); antwoord(k); });
    chips.appendChild(c);
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var inp = form.querySelector('input'), v = inp.value.trim(); if (!v) return;
    bel(v, true); inp.value = ''; antwoord(zoek(v));
  });

  var gestart = false;
  document.querySelectorAll('[data-chat-open]').forEach(function (k) {
    k.addEventListener('click', function () {
      S.open('chat');
      if (!gestart) { gestart = true; bel('Hoi, ik ben de digitale assistent van Shizen. Ik beantwoord je vragen over prijzen, tijden, parkeren en reserveren. Waar kan ik je mee helpen?'); }
    });
  });
})();
