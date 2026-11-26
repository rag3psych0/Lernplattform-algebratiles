import { erzeugeZufaelligeGleichung, istKachelnVollstaendigGekuerzt, pruefeGleichungEingabe } from '../../engine/termCheck.js';
import { koeffizientenGleich, nettoKoeffizienten, parseGleichung } from '../../engine/termParser.js';
import { mountUebungsAnsichten } from '../terme/module.js';
import { erzeugeGleichungsKette } from '../../shared/gleichungsKette.js';
import { ALLE_TYPEN } from '../../shared/palette.js';

export function mountGleichungZuPlaettchen(container, opts={}){
  container.innerHTML = '';
  container.insertAdjacentHTML('beforeend', `
    <p class="modul-intro">Trage oben eine Gleichung ein (von Hand oder per Zufallsgenerator) und lege dann auf beiden Seiten die passenden Plättchen aus. Mit "Überprüfen" kontrollierst du dein Ergebnis (bezogen auf die zuletzt bearbeitete Zeile).</p>
    <form class="term-check-form term-check-form--vorher" novalidate>
      <div class="feld feld--term">
        <label for="gleichung-eingabe-vorgabe">Deine Gleichung</label>
        <div class="term-eingabe-zeile">
          <input id="gleichung-eingabe-vorgabe" type="text" name="gleichung" placeholder="z. B. 2x² − x + 3 = −x + 5" autocomplete="off">
          <button type="button" class="zufall-btn">Zufällig</button>
        </div>
      </div>
      <button type="submit" class="ueberpruefen-btn">Überprüfen</button>
    </form>
    <p class="term-check-feedback" role="status" aria-live="polite"></p>
    <div class="gleichungs-kette-host"></div>
  `);

  // Runde 48 (Nutzer-Rückmeldung: Term/Gleichung muss in der Lupe sichtbar
  // bleiben): .feld--term zeigt die vorgegebene Gleichung.
  const kette = erzeugeGleichungsKette(container.querySelector('.gleichungs-kette-host'), { typen: opts.typen, lupeTermEl: container.querySelector('.feld--term') });
  function letzteZeile(){ const zeilen = kette.getZeilen(); return zeilen[zeilen.length-1]; }

  const form = container.querySelector('.term-check-form');
  const input = container.querySelector('#gleichung-eingabe-vorgabe');
  const feedbackEl = container.querySelector('.term-check-feedback');
  const zufallBtn = container.querySelector('.zufall-btn');
  const mitX2 = (opts.typen ?? ALLE_TYPEN).some((t) => t.kind==='x2');

  zufallBtn.addEventListener('click', () => {
    input.value = erzeugeZufaelligeGleichung({ mitX2 });
    feedbackEl.textContent = '';
    feedbackEl.classList.remove('term-check-feedback--richtig', 'term-check-feedback--falsch', 'term-check-feedback--fehler');
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const zeile = letzteZeile();
    const linksTiles = zeile.links.board.tiles;
    const rechtsTiles = zeile.rechts.board.tiles;
    const erwartetLinks = nettoKoeffizienten(linksTiles);
    const erwartetRechts = nettoKoeffizienten(rechtsTiles);

    // Runde 21 (Punkt 7): nur beidseitig vollständig GEKÜRZTE Flächen zählen
    // als Lösung – stimmt zwar schon der Netto-Wert, liegen aber auf einer
    // der beiden Seiten noch unaufgelöste Nullpaare aus, ist das noch keine
    // fertige Antwort.
    const geparst = parseGleichung(input.value);
    const wertRichtig = geparst && koeffizientenGleich(geparst.links, erwartetLinks) && koeffizientenGleich(geparst.rechts, erwartetRechts);
    const vollstaendigGekuerzt = istKachelnVollstaendigGekuerzt(linksTiles) && istKachelnVollstaendigGekuerzt(rechtsTiles);
    if(wertRichtig && !vollstaendigGekuerzt){
      feedbackEl.classList.remove('term-check-feedback--richtig', 'term-check-feedback--falsch', 'term-check-feedback--fehler');
      feedbackEl.textContent = 'Der Wert stimmt schon, aber löse zuerst noch alle Nullpaare auf – erst zwei vollständig gekürzte Flächen zählen als Lösung.';
      feedbackEl.classList.add('term-check-feedback--falsch');
      return;
    }

    pruefeGleichungEingabe(input.value, erwartetLinks, erwartetRechts, feedbackEl);
  });
}

/* Innerer Umschalter für "Gleichungen", spiegelt mountUebungsAnsichten. */
