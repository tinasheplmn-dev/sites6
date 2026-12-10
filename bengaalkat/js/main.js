/* Bengaalkat: de catterygids (tabs per provincie) en de zoeker in de hero. */
(function () {
  'use strict';

  var tabs = [].slice.call(document.querySelectorAll('[data-tabs] .tab'));

  function kies(sleutel, focus) {
    tabs.forEach(function (tab) {
      var aan = tab.getAttribute('data-provincie') === sleutel;
      tab.setAttribute('aria-selected', aan ? 'true' : 'false');
      tab.tabIndex = aan ? 0 : -1;
      var paneel = document.getElementById(tab.getAttribute('aria-controls'));
      if (paneel) paneel.hidden = !aan;
      if (aan) {
        if (focus) tab.focus();
        /* op mobiel staat de gekozen tab in een scrollrij: haal hem in beeld */
        var rij = tab.parentElement;
        if (rij.scrollWidth > rij.clientWidth) {
          rij.scrollTo({ left: tab.offsetLeft - 20, behavior: 'smooth' });
        }
      }
    });
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { kies(tab.getAttribute('data-provincie')); });
    tab.addEventListener('keydown', function (e) {
      var richting = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!richting) return;
      e.preventDefault();
      var volgende = tabs[(i + richting + tabs.length) % tabs.length];
      kies(volgende.getAttribute('data-provincie'), true);
    });
  });

  /* Zoeker: provincie kiezen, gids openen op die provincie en ernaartoe scrollen */
  var zoeker = document.querySelector('[data-zoeker]');
  if (zoeker) {
    zoeker.addEventListener('submit', function (e) {
      e.preventDefault();
      var keuze = zoeker.querySelector('select').value;
      if (keuze) kies(keuze);
      var doel = document.getElementById('catteries');
      if (doel) doel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
})();
