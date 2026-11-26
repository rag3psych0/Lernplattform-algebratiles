import { tilesAusKoeffizienten } from '../../engine/gleichungen.js';
import { erzeugeZufaelligeGleichungKoeffizienten, erzeugeZufaelligeKachelsammlung, pruefeGleichungEingabe } from '../../engine/termCheck.js';
import { nettoKoeffizienten } from '../../engine/termParser.js';
import { erzeugeGleichungsKette } from '../../shared/gleichungsKette.js';
import { ALLE_TYPEN } from '../../shared/palette.js';

export function mountPlaettchenZuGleichung(container, opts={}){
  container.innerHTML = '';
  container.insertAdjacentHTML('beforeend', `
    <p class="modul-intro">Lege auf beiden Seiten Plättchen aus (frei oder per Zufallsgenerator), lies die entstandene Gleichung ab, trage sie unten ein und überprüfe deine Antwort (bezogen auf die zuletzt bearbeitete Zeile).</p>
    <button type="button" class="zufall-btn">Zufällige Plättchensammlung generieren</button>
    <div class="gleichungs-kette-host"></div>
    <form class="term-check-form" novalidate>
      <div class="feld feld--term">
        <label for="gleichung-eingabe-lesen">Deine abgelesene Gleichung</label>
        <input id="gleichung-eingabe-lesen" type="text" name="gleichung" placeholder="z. B. 2x² − x + 3 = −x + 5" autocomplete="off">
      </div>
      <button type="submit" class="ueberpruefen-btn">Überprüfen</button>
    </form>
    <p class="term-check-feedback" role="status" aria-live="polite"></p>
  `);

  const kette = erzeugeGleichungsKette(container.querySelector('.gleichungs-kette-host'), { typen: opts.typen });
  function letzteZeile(){ const zeilen = kette.getZeilen(); return zeilen[zeilen.length-1]; }

  const form = container.querySelector('.term-check-form');
  const input = container.querySelector('#gleichung-eingabe-lesen');
  const feedbackEl = container.querySelector('.term-check-feedback');
  const zufallBtn = container.querySelector('.zufall-btn');
  const mitX2 = (opts.typen ?? ALLE_TYPEN).some((t) => t.kind==='x2');

  zufallBtn.addEventListener('click', () => {
    // Runde 30 (Punkt 1): beide Seiten wurden bis dahin VOLLSTÄNDIG
    // unabhängig voneinander per erzeugeZufaelligeKachelsammlung erzeugt –
    // die resultierende Gleichung hatte dadurch im Allgemeinen keine
    // ganzzahlige Lösung. Seither bestimmt erzeugeZufaelligeGleichungKoeffizienten
    // zuerst eine ganzzahlige Lösung x und beide Seiten passend dazu.
    const zeile = letzteZeile();
    const { links, rechts } = erzeugeZufaelligeGleichungKoeffizienten({ mitX2 });
    zeile.links.clear();
    zeile.links.addTiles(tilesAusKoeffizienten(links));
    zeile.rechts.clear();
    zeile.rechts.addTiles(tilesAusKoeffizienten(rechts));
    input.value = '';
    feedbackEl.textContent = '';
    feedbackEl.classList.remove('term-check-feedback--richtig', 'term-check-feedback--falsch', 'term-check-feedback--fehler');
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const zeile = letzteZeile();
    const erwartetLinks = nettoKoeffizienten(zeile.links.board.tiles);
    const erwartetRechts = nettoKoeffizienten(zeile.rechts.board.tiles);
    // Runde 21 (Punkt 6): nur die vollständig vereinfachte Gleichung zählt
    // als Lösung, nicht nur eine wertgleiche.
    pruefeGleichungEingabe(input.value, erwartetLinks, erwartetRechts, feedbackEl, { erfordertVereinfachteForm: true });
  });
}

/* Runde 22 (siehe mountPlaettchenZuGleichung für die volle Begründung):
   nutzt seither ebenfalls erzeugeGleichungsKette. Die Gleichung oben bleibt
   fest, "Überprüfen" bezieht sich auf die ZULETZT erzeugte Zeile. */
