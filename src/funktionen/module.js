import { berechneQuadratischeErgaenzung } from '../engine/quadratischeErgaenzung.js';
import { formatiereKoeffizientenAlsTerm, istKachelnVollstaendigGekuerzt, zufaelligeGanzzahl } from '../engine/termCheck.js';
import { koeffizientenGleich, nettoKoeffizienten } from '../engine/termParser.js';
import { erzeugeBeschrifteteKoordinatenSvg } from './koordinatensystem.js';
import { mountNormalformZuScheitelform } from './normalformZuScheitelform.js';
import { erzeugeBereichsTabs } from '../shared/bereichsTabs.js';
import { erzeugeFreieFlaeche } from '../shared/freieFlaeche.js';
import { ALLE_TYPEN, TYPEN_OHNE_QUADRAT } from '../shared/palette.js';

/* ============================================================
   Bereich "Funktionen" (entspricht .../funktionen/module.js) – "Lineare
   Funktionen"/"Quadratische Funktionen" fachlich noch nicht umgesetzt, war
   nicht Teil des ursprünglichen Ablaufplans. Runde 21 (Punkt 10, Nutzer-
   Vorgabe: "Erstelle einen Reiter unter Funktionen: Parabeln") fügt
   "Parabeln" als dritten, bereits funktionsfähigen Unterpunkt hinzu –
   erzeugeBereichsTabs wählt automatisch den ersten Unterpunkt MIT
   mount-Funktion als Vorauswahl, das ist also "Parabeln".
   ============================================================ */
export function mountFunktionenBereich(container){
  erzeugeBereichsTabs(container, {
    titel: 'Funktionen',
    eintraege: [
      {id:'lineare-funktionen', titel:'Lineare Funktionen', mount:mountLineareFunktionen},
      {id:'quadratische-funktionen', titel:'Quadratische Funktionen', mount:mountQuadratischeFunktionen},
      // Runde 28 (Punkt 4): der bisherige Zwischen-Reiter "Parabeln" (ein
      // Tab-Umschalter mit nur einem einzigen Eintrag) entfällt ersatzlos –
      // "Normalform zu Scheitelform" steht seither direkt als dritter
      // Unterpunkt von "Funktionen", vgl. ehemalige Funktion mountParabeln.
      {id:'normalform-zu-scheitelform', titel:'Normalform zu Scheitelform', mount:mountNormalformZuScheitelform},
    ],
  });
}

/* Runde 21 (Punkt 10, Nutzer-Vorgabe: "Darunter mache einen Reiter
   'Normalform zu Scheitelform'. Hier soll eine Parabel der Form x²+bx+c in
   die Form (x-d)²+e gebracht werden durch quadratische Ergänzung."). Runde
   22 (Punkt 9) baut das zu einer Übung in DREI SCHRITTEN je zufällig
   generierter Parabel x² + bx + c aus:
   1. Eine BEARBEITUNGSFLÄCHE (dieselbe Komponente wie überall sonst,
      erzeugeFreieFlaeche) startet vorbefüllt mit genau den Plättchen, die
      x² + bx + c darstellen – hier darf selbst die quadratische Ergänzung
      durchgeführt werden (Nullpaare hinzufügen, umsortieren, …), bevor
      überhaupt eine Zahl abgefragt wird.
   2. Erst nach Klick auf "Weiter: Scheitelform eintragen" erscheint das
      Formular: d und e der Scheitelform (x − d)² + e, PLUS ein eigenes,
      dediziertes SCHEITELPUNKT-Eingabefeld S(x|y) – beide rechnerisch
      identisch zu d/e, aber bewusst getrennt abgefragt, weil Lernende
      erfahrungsgemäß genau HIER das Vorzeichen verwechseln (sie lesen aus
      "x − d" fälschlich den Scheitelpunkt "(−d | e)" ab).
   3. Erst nach vollständig richtiger Eingabe (Schritt 2) erscheint eine
      Transfer-Aufgabe: ein Koordinatensystem mit ZWEI Graphen zur Auswahl –
      der korrekte (Scheitelpunkt (d|e)) und ein Distraktor mit dem
      klassischen Vorzeichenfehler (Scheitelpunkt (−d|e)), Zuordnung zu
      Knopf A/B bei jeder Aufgabe neu ausgewürfelt.
   Rechnerisch reicht weiterhin berechneQuadratischeErgaenzung vollständig
   aus: x² + bx + c = (x + b/2)² + rest, mit d = −b/2 und e = rest. */
export const FUNKTION_X_WERTE = [-3, -2, -1, 0, 1, 2, 3];

export function mountFunktionModul(container, { grad }){
  container.innerHTML = '';
  const istLinear = grad===1;
  container.insertAdjacentHTML('beforeend', `
    <p class="modul-intro">${istLinear
      ? 'Gib eine lineare Funktion y = mx + b selbst ein oder lass dir eine zufällig erzeugen. Bilde ihren Term anschließend selbst mit Plättchen auf der (leeren) Bearbeitungsfläche ab, überprüfe dein Ergebnis, fülle danach die Wertetabelle aus und verbinde die Punkte zu einer Geraden.'
      : 'Gib eine quadratische Funktion y = ax² + bx + c selbst ein oder lass dir eine zufällig erzeugen. Bilde ihren Term anschließend selbst mit Plättchen auf der (leeren) Bearbeitungsfläche ab, überprüfe dein Ergebnis, fülle danach die Wertetabelle aus und verbinde die Punkte zu einer Parabel.'}</p>

    <form class="funktion-eingabe-form rechnung-form" novalidate>
      <div class="funktion-term-formular" role="group" aria-label="Funktionsgleichung eingeben">
        <span class="funktion-term-formular__text">y =</span>
        ${istLinear ? `
          <input id="funktion-feld-m" class="funktion-blank" type="number" name="m" step="1" aria-label="Koeffizient vor x" required>
          <span class="funktion-term-formular__text">x +</span>
          <input id="funktion-feld-b" class="funktion-blank" type="number" name="b" step="1" aria-label="Absolutglied" required>
        ` : `
          <input id="funktion-feld-a" class="funktion-blank" type="number" name="a" step="1" aria-label="Koeffizient vor x²" required>
          <span class="funktion-term-formular__text">x² +</span>
          <input id="funktion-feld-b" class="funktion-blank" type="number" name="b" step="1" aria-label="Koeffizient vor x" required>
          <span class="funktion-term-formular__text">x +</span>
          <input id="funktion-feld-c" class="funktion-blank" type="number" name="c" step="1" aria-label="Absolutglied" required>
        `}
      </div>
      <button type="submit">Übernehmen</button>
    </form>
    <button type="button" class="zufall-btn">Zufällige Funktion generieren</button>
    <p class="funktion-term-anzeige">y = <span class="funktion-term-wert">–</span></p>
    <p class="term-check-feedback funktion-eingabe-feedback" role="status" aria-live="polite"></p>

    <section class="funktion-bereich-abschnitt funktion-bearbeitungsflaeche-bereich" hidden>
      <h3 class="rechen-beispiel__titel">Term auf der Bearbeitungsfläche abbilden</h3>
      <div class="freie-flaeche"></div>
      <button type="button" class="ueberpruefen-btn funktion-abbildung-ueberpruefen-btn">Überprüfen</button>
      <p class="term-check-feedback funktion-abbildung-feedback" role="status" aria-live="polite"></p>
    </section>

    <section class="funktion-bereich-abschnitt funktion-wertetabelle-bereich" hidden>
      <h3 class="rechen-beispiel__titel">Wertetabelle ausfüllen</h3>
      <table class="wertetabelle">
        <thead>
          <tr><th>x</th>${FUNKTION_X_WERTE.map((x) => `<th>${x}</th>`).join('')}</tr>
        </thead>
        <tbody>
          <tr>
            <th>y</th>
            ${FUNKTION_X_WERTE.map((x) => `<td><input type="number" step="1" class="wertetabelle-eingabe" data-x="${x}" aria-label="Funktionswert bei x=${x}"></td>`).join('')}
          </tr>
        </tbody>
      </table>
      <p class="term-check-feedback wertetabelle-feedback" role="status" aria-live="polite"></p>
      <button type="button" class="punkte-einzeichnen-btn" disabled>Punkte einzeichnen</button>
    </section>

    <section class="funktion-bereich-abschnitt funktion-graph-bereich" hidden>
      <h3 class="rechen-beispiel__titel">Koordinatensystem</h3>
      <div class="funktion-graph-host"></div>
      <button type="button" class="verbinden-btn">${istLinear ? 'Zu einer Geraden verbinden' : 'Zu einer Parabel verbinden'}</button>
    </section>
  `);

  const form = container.querySelector('.funktion-eingabe-form');
  const eingabeFeedbackEl = container.querySelector('.funktion-eingabe-feedback');
  const zufallBtn = container.querySelector('.zufall-btn');
  const termWertEl = container.querySelector('.funktion-term-wert');
  // Runde 48 (Nutzer-Rückmeldung: Term oben muss in der Lupe sichtbar
  // bleiben): .funktion-term-anzeige zeigt "y = ..." mit dem aktuellen Wert.
  const funktionTermAnzeigeEl = container.querySelector('.funktion-term-anzeige');
  const flaechenAbschnittEl = container.querySelector('.funktion-bearbeitungsflaeche-bereich');
  const flaecheHostEl = container.querySelector('.funktion-bearbeitungsflaeche-bereich .freie-flaeche');
  const ueberpruefenBtn = container.querySelector('.funktion-abbildung-ueberpruefen-btn');
  const abbildungFeedbackEl = container.querySelector('.funktion-abbildung-feedback');

  const wertetabelleAbschnittEl = container.querySelector('.funktion-wertetabelle-bereich');
  const tabellenFeedbackEl = container.querySelector('.wertetabelle-feedback');
  const tabellenEingaben = [...container.querySelectorAll('.wertetabelle-eingabe')];
  const punkteBtn = container.querySelector('.punkte-einzeichnen-btn');

  const graphBereichEl = container.querySelector('.funktion-graph-bereich');
  const graphHostEl = container.querySelector('.funktion-graph-host');
  const verbindenBtn = container.querySelector('.verbinden-btn');

  // Runde 44 (Nutzer-Rückmeldung Punkt 5, "Bearbeitungsfläche bei Funktionen
  // muss am Anfang leer sein"): vor der ersten Eingabe/Zufallsgenerierung
  // existiert noch keine Funktion – `koeffizienten` bleibt bewusst null.
  let koeffizienten = null;
  // Referenz auf die zuletzt erzeugte freie Fläche, für den Plättchen-Zugriff
  // beim Überprüfen.
  let flaeche = null;

  function setzeFeedback(el, text, klasse){
    el.textContent = text;
    el.classList.remove('term-check-feedback--richtig', 'term-check-feedback--falsch', 'term-check-feedback--fehler');
    if(klasse) el.classList.add(klasse);
  }

  function berechneWert(x){
    return istLinear ? koeffizienten.m*x + koeffizienten.b : koeffizienten.a*x*x + koeffizienten.b*x + koeffizienten.c;
  }

  function koeffizientenAlsTermObjekt(){
    return istLinear
      ? { x2:0, x:koeffizienten.m, zahl:koeffizienten.b }
      : { x2:koeffizienten.a, x:koeffizienten.b, zahl:koeffizienten.c };
  }

  /* Setzt Wertetabelle, Schieberegler, Graph-Bereich zurück – immer wenn
     eine (neue oder geänderte) Funktion übernommen wird. Seit Runde 44
     zusätzlich: Wertetabelle-Abschnitt bleibt verborgen, bis die Lernperson
     den Term unten selbst korrekt mit Plättchen abgebildet hat. */
  function setzeUebungZurueck(){
    for(const input of tabellenEingaben){
      input.value = '';
      input.classList.remove('wertetabelle-eingabe--richtig', 'wertetabelle-eingabe--falsch');
    }
    setzeFeedback(tabellenFeedbackEl, '', null);
    punkteBtn.disabled = true;
    wertetabelleAbschnittEl.hidden = true;
    graphBereichEl.hidden = true;
    verbindenBtn.disabled = false;
  }

  /* Runde 44 (Nutzer-Rückmeldung Punkte 2/5): Die Bearbeitungsfläche startet
     leer – NICHT mehr vorbefüllt. Die Lernperson bildet den Funktionsterm
     selbst mit Plättchen ab (Button "Überprüfen" kontrolliert das
     Ergebnis), bevor die Wertetabelle freigeschaltet wird. */
  function uebernehmeFunktion(){
    termWertEl.textContent = formatiereKoeffizientenAlsTerm(koeffizientenAlsTermObjekt());
    flaecheHostEl.innerHTML = '';
    flaeche = erzeugeFreieFlaeche(flaecheHostEl, {
      flaechenTitel: 'y',
      typen: istLinear ? TYPEN_OHNE_QUADRAT : ALLE_TYPEN,
      lupeTermEl: funktionTermAnzeigeEl,
    });
    flaechenAbschnittEl.hidden = false;
    setzeFeedback(abbildungFeedbackEl, '', null);
    setzeUebungZurueck();
  }

  ueberpruefenBtn.addEventListener('click', () => {
    if(!koeffizienten || !flaeche) return;
    const tiles = flaeche.tafel.board.tiles;
    if(tiles.length===0){
      setzeFeedback(abbildungFeedbackEl, 'Lege zuerst Plättchen für den Term auf die Fläche.', 'term-check-feedback--fehler');
      return;
    }
    const erwartet = koeffizientenAlsTermObjekt();
    if(!koeffizientenGleich(nettoKoeffizienten(tiles), erwartet)){
      setzeFeedback(abbildungFeedbackEl, 'Noch nicht richtig – versuch es noch einmal.', 'term-check-feedback--falsch');
      wertetabelleAbschnittEl.hidden = true;
      return;
    }
    if(!istKachelnVollstaendigGekuerzt(tiles)){
      setzeFeedback(abbildungFeedbackEl, 'Der Wert stimmt schon, aber löse zuerst noch alle Nullpaare auf der Fläche auf – erst die vollständig gekürzte Fläche zählt als Lösung.', 'term-check-feedback--falsch');
      wertetabelleAbschnittEl.hidden = true;
      return;
    }
    setzeFeedback(abbildungFeedbackEl, 'Richtig! Du kannst jetzt die Wertetabelle ausfüllen.', 'term-check-feedback--richtig');
    wertetabelleAbschnittEl.hidden = false;
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if(istLinear){
      const m = Number(container.querySelector('#funktion-feld-m').value);
      const b = Number(container.querySelector('#funktion-feld-b').value);
      if(![m,b].every(Number.isFinite)){
        setzeFeedback(eingabeFeedbackEl, 'Bitte für m und b jeweils eine Zahl eintragen.', 'term-check-feedback--fehler');
        return;
      }
      if(![m,b].every(Number.isInteger)){
        setzeFeedback(eingabeFeedbackEl, 'Bitte nur ganze Zahlen eingeben (keine Kommazahlen).', 'term-check-feedback--fehler');
        return;
      }
      if(m===0){
        setzeFeedback(eingabeFeedbackEl, 'm darf nicht 0 sein (sonst ist die Funktion nicht linear).', 'term-check-feedback--fehler');
        return;
      }
      koeffizienten = { m, b };
    } else {
      const a = Number(container.querySelector('#funktion-feld-a').value);
      const b = Number(container.querySelector('#funktion-feld-b').value);
      const c = Number(container.querySelector('#funktion-feld-c').value);
      if(![a,b,c].every(Number.isFinite)){
        setzeFeedback(eingabeFeedbackEl, 'Bitte für a, b und c jeweils eine Zahl eintragen.', 'term-check-feedback--fehler');
        return;
      }
      if(![a,b,c].every(Number.isInteger)){
        setzeFeedback(eingabeFeedbackEl, 'Bitte nur ganze Zahlen eingeben (keine Kommazahlen).', 'term-check-feedback--fehler');
        return;
      }
      if(a===0){
        setzeFeedback(eingabeFeedbackEl, 'a darf nicht 0 sein (sonst ist die Funktion nicht quadratisch).', 'term-check-feedback--fehler');
        return;
      }
      koeffizienten = { a, b, c };
    }
    setzeFeedback(eingabeFeedbackEl, '', null);
    uebernehmeFunktion();
  });

  zufallBtn.addEventListener('click', () => {
    if(istLinear){
      let m = 0; while(m===0) m = zufaelligeGanzzahl(-5,5);
      const b = zufaelligeGanzzahl(-5,5);
      koeffizienten = { m, b };
      container.querySelector('#funktion-feld-m').value = String(m);
      container.querySelector('#funktion-feld-b').value = String(b);
    } else {
      let a = 0; while(a===0) a = zufaelligeGanzzahl(-3,3);
      const b = zufaelligeGanzzahl(-5,5);
      const c = zufaelligeGanzzahl(-5,5);
      koeffizienten = { a, b, c };
      container.querySelector('#funktion-feld-a').value = String(a);
      container.querySelector('#funktion-feld-b').value = String(b);
      container.querySelector('#funktion-feld-c').value = String(c);
    }
    setzeFeedback(eingabeFeedbackEl, '', null);
    uebernehmeFunktion();
  });

  function aktualisiereTabellenStatus(){
    let alleAusgefuellt = true;
    let alleRichtig = true;
    for(const input of tabellenEingaben){
      const x = Number(input.dataset.x);
      if(input.value.trim()===''){
        alleAusgefuellt = false;
        input.classList.remove('wertetabelle-eingabe--richtig', 'wertetabelle-eingabe--falsch');
        continue;
      }
      const eingabeWert = Number(input.value);
      // Runde 44 (Punkt 4): auch in der Wertetabelle gilt nur eine ganze
      // Zahl als gültige Eingabe.
      const richtig = Number.isFinite(eingabeWert) && Number.isInteger(eingabeWert) && eingabeWert===berechneWert(x);
      input.classList.toggle('wertetabelle-eingabe--richtig', richtig);
      input.classList.toggle('wertetabelle-eingabe--falsch', !richtig);
      if(!richtig) alleRichtig = false;
    }
    if(!alleAusgefuellt){
      setzeFeedback(tabellenFeedbackEl, '', null);
      punkteBtn.disabled = true;
    } else if(alleRichtig){
      setzeFeedback(tabellenFeedbackEl, 'Alle Funktionswerte sind richtig! Du kannst die Punkte jetzt einzeichnen.', 'term-check-feedback--richtig');
      punkteBtn.disabled = false;
    } else {
      setzeFeedback(tabellenFeedbackEl, 'Noch nicht alle Werte sind richtig – die markierten Felder stimmen noch nicht.', 'term-check-feedback--falsch');
      punkteBtn.disabled = true;
    }
  }
  for(const input of tabellenEingaben) input.addEventListener('input', aktualisiereTabellenStatus);

  function graphGrenzen(){
    const xMin = FUNKTION_X_WERTE[0]-1, xMax = FUNKTION_X_WERTE[FUNKTION_X_WERTE.length-1]+1;
    const werte = [];
    for(let x=xMin; x<=xMax; x+=1) werte.push(berechneWert(x));
    let yMin = Math.min(0, ...werte) - 1;
    let yMax = Math.max(0, ...werte) + 1;
    return { xMin, xMax, yMin, yMax };
  }

  punkteBtn.addEventListener('click', () => {
    const punkte = FUNKTION_X_WERTE.map((x) => ({ x, y: berechneWert(x) }));
    graphBereichEl.hidden = false;
    verbindenBtn.disabled = false;
    graphHostEl.innerHTML = erzeugeBeschrifteteKoordinatenSvg(punkte, { ...graphGrenzen(), verbinden:false });
  });

  verbindenBtn.addEventListener('click', () => {
    const punkte = FUNKTION_X_WERTE.map((x) => ({ x, y: berechneWert(x) }));
    verbindenBtn.disabled = true;
    graphHostEl.innerHTML = erzeugeBeschrifteteKoordinatenSvg(punkte, { ...graphGrenzen(), funktion:berechneWert, verbinden:true });
  });

  // Runde 44 (Punkt 5): kein automatischer uebernehmeFunktion()-Aufruf mehr
  // beim Mounten – die Bearbeitungsfläche bleibt verborgen/leer, bis die
  // Lernperson selbst eine Funktion eingibt oder zufällig erzeugen lässt.
}

export function mountLineareFunktionen(container){ mountFunktionModul(container, { grad:1 }); }
export function mountQuadratischeFunktionen(container){ mountFunktionModul(container, { grad:2 }); }


