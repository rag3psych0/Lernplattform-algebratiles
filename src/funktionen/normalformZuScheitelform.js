import { QE_MAX_HALFTE } from '../engine/limits.js';
import { berechneQuadratischeErgaenzung } from '../engine/quadratischeErgaenzung.js';
import { zufaelligeGanzzahl } from '../engine/termCheck.js';
import { erzeugeFreieFlaeche } from '../shared/freieFlaeche.js';
import { ALLE_TYPEN } from '../shared/palette.js';

export function mountNormalformZuScheitelform(container){
  container.innerHTML = '';
  container.insertAdjacentHTML('beforeend', `
    <p class="modul-intro">Bringe die Parabel x² + bx + c mittels quadratischer Ergänzung in die Scheitelform (x − d)² + e. Übe die Ergänzung zuerst selbst auf der Bearbeitungsfläche, trage danach d, e sowie den Scheitelpunkt ein und wähle zuletzt den passenden Graphen aus.</p>
    <form class="parabel-eingabe-form rechnung-form" novalidate>
      <span class="qe-form__symbol">x² +</span>
      <div class="feld"><label for="parabel-feld-b">b</label><input id="parabel-feld-b" type="number" name="b" step="1" required></div>
      <span class="qe-form__symbol">x +</span>
      <div class="feld"><label for="parabel-feld-c">c</label><input id="parabel-feld-c" type="number" name="c" step="1" required></div>
      <button type="submit">Eigene Parabel übernehmen</button>
    </form>
    <p class="parabel-eingabe-feedback term-check-feedback" role="status" aria-live="polite"></p>
    <p class="oder-trenner">oder</p>
    <button type="button" class="zufall-btn">Zufällige Parabel generieren</button>
    <p class="parabel-aufgabe">x² <span class="parabel-b"></span>x <span class="parabel-c"></span></p>

    <section class="scheitelform-arbeitsflaeche">
      <h3 class="rechen-beispiel__titel">Schritt 1: Quadratische Ergänzung selbst durchführen</h3>
      <div class="freie-flaeche"></div>
      <button type="button" class="scheitelform-weiter-btn">Weiter: Scheitelform eintragen</button>
    </section>

    <section class="scheitelform-formular-bereich" hidden>
      <h3 class="rechen-beispiel__titel">Schritt 2: Scheitelform und Scheitelpunkt eintragen</h3>
      <form class="scheitelform-form rechnung-form" novalidate>
        <span class="qe-form__symbol">(x</span>
        <div class="feld"><label for="scheitelform-feld-d-vz">Zeichen</label><select id="scheitelform-feld-d-vz" name="d-vz" aria-label="Rechenzeichen vor d"><option value="+">+</option><option value="-">−</option></select></div>
        <div class="feld"><label for="scheitelform-feld-d">d</label><input id="scheitelform-feld-d" type="number" name="d" step="1" min="0" required></div>
        <span class="qe-form__symbol">)²</span>
        <div class="feld"><label for="scheitelform-feld-e-vz">Zeichen</label><select id="scheitelform-feld-e-vz" name="e-vz" aria-label="Rechenzeichen vor e"><option value="+">+</option><option value="-">−</option></select></div>
        <div class="feld"><label for="scheitelform-feld-e">e</label><input id="scheitelform-feld-e" type="number" name="e" step="1" min="0" required></div>
        <span class="qe-form__symbol qe-form__symbol--scheitel">Scheitelpunkt S(</span>
        <div class="feld"><label for="scheitelform-feld-sx">x</label><input id="scheitelform-feld-sx" type="number" name="sx" step="1" required></div>
        <span class="qe-form__symbol">|</span>
        <div class="feld"><label for="scheitelform-feld-sy">y</label><input id="scheitelform-feld-sy" type="number" name="sy" step="1" required></div>
        <span class="qe-form__symbol">)</span>
        <button type="submit" class="ueberpruefen-btn">Überprüfen</button>
      </form>
      <p class="term-check-feedback" role="status" aria-live="polite"></p>
    </section>

    <section class="scheitelform-graph-bereich" hidden>
      <h3 class="rechen-beispiel__titel">Schritt 3: Welcher Graph zeigt diese Parabel richtig?</h3>
      <div class="scheitelform-graph-auswahl">
        <button type="button" class="scheitelform-graph-option" data-option="a">
          <span class="scheitelform-graph-option__host"></span>
          <span class="scheitelform-graph-option__label">Graph A</span>
        </button>
        <button type="button" class="scheitelform-graph-option" data-option="b">
          <span class="scheitelform-graph-option__host"></span>
          <span class="scheitelform-graph-option__label">Graph B</span>
        </button>
      </div>
      <p class="scheitelform-graph-feedback term-check-feedback" role="status" aria-live="polite"></p>
    </section>
  `);

  const bEl = container.querySelector('.parabel-b');
  const cEl = container.querySelector('.parabel-c');
  // Runde 48 (Nutzer-Rückmeldung: Term oben muss in der Lupe sichtbar
  // bleiben): .parabel-aufgabe zeigt "x² + bx + c" mit den aktuellen Werten.
  const parabelAufgabeEl = container.querySelector('.parabel-aufgabe');
  const eingabeForm = container.querySelector('.parabel-eingabe-form');
  const eingabeBInput = container.querySelector('#parabel-feld-b');
  const eingabeCInput = container.querySelector('#parabel-feld-c');
  const eingabeFeedbackEl = container.querySelector('.parabel-eingabe-feedback');

  const flaecheHostEl = container.querySelector('.scheitelform-arbeitsflaeche .freie-flaeche');
  const weiterBtn = container.querySelector('.scheitelform-weiter-btn');

  const formularBereichEl = container.querySelector('.scheitelform-formular-bereich');
  const form = container.querySelector('.scheitelform-form');
  const dVzSelect = container.querySelector('#scheitelform-feld-d-vz');
  const eVzSelect = container.querySelector('#scheitelform-feld-e-vz');
  const dInput = container.querySelector('#scheitelform-feld-d');
  const eInput = container.querySelector('#scheitelform-feld-e');
  const sxInput = container.querySelector('#scheitelform-feld-sx');
  const syInput = container.querySelector('#scheitelform-feld-sy');
  const feedbackEl = container.querySelector('.scheitelform-formular-bereich .term-check-feedback');

  const graphBereichEl = container.querySelector('.scheitelform-graph-bereich');
  const graphOptionBtns = [...container.querySelectorAll('.scheitelform-graph-option')];
  const graphFeedbackEl = container.querySelector('.scheitelform-graph-feedback');

  const zufallBtn = container.querySelector('.zufall-btn');

  let aktuellesB = 0, aktuellesC = 0;
  let erwartetD = 0, erwartetE = 0, erwartetDFormel = 0;
  let korrekteGraphOption = null;

  function zufaelligeGanzzahl(min, max){ return Math.floor(Math.random()*(max-min+1))+min; }
  /* Gerade Zahl ungleich 0 (Bereich −10 bis 10) – Pflicht für berechneQuadratischeErgaenzung. */
  function zufaelligesB(){ let b = 0; while(b===0) b = 2*zufaelligeGanzzahl(-5,5); return b; }
  function formatiereKoeffizient(wert){ return `${wert>=0 ? '+' : '−'} ${Math.abs(wert)}`; }
  function setzeFeedback(el, text, klasse){
    el.textContent = text;
    el.classList.remove('term-check-feedback--richtig', 'term-check-feedback--falsch', 'term-check-feedback--fehler');
    if(klasse) el.classList.add(klasse);
  }

  /** Baut die Plättchen für x² + bx + c (ein x²-Plättchen, |b| x-Plättchen, |c| Zahl-Plättchen). */
  function baueTilesFuerParabel(b, c){
    const tiles = [{ kind:'x2', sign:1 }];
    const bVorzeichen = b>0 ? 1 : -1;
    for(let i=0;i<Math.abs(b);i+=1) tiles.push({ kind:'x', sign:bVorzeichen });
    if(c!==0){
      const cVorzeichen = c>0 ? 1 : -1;
      for(let i=0;i<Math.abs(c);i+=1) tiles.push({ kind:'zahl', sign:cVorzeichen });
    }
    return tiles;
  }

  function versteckeSchritte23(){
    formularBereichEl.hidden = true;
    graphBereichEl.hidden = true;
    dInput.value = ''; eInput.value = ''; sxInput.value = ''; syInput.value = '';
    dVzSelect.value = '+'; eVzSelect.value = '+';
    setzeFeedback(feedbackEl, '', null);
    setzeFeedback(graphFeedbackEl, '', null);
    for(const btn of graphOptionBtns){
      btn.querySelector('.scheitelform-graph-option__host').innerHTML = '';
      btn.disabled = true;
      btn.classList.remove('scheitelform-graph-option--richtig', 'scheitelform-graph-option--falsch');
    }
  }

  /* Runde 45 (Punkt 9, Nutzer-Rückmeldung: "Wieso darf ich ... keine Formel
     selbst eingeben?"): der gemeinsame Kern von "Zufällige Parabel
     generieren" und dem neuen Eingabeformular – übernimmt ein gegebenes
     (b, c) als neue Aufgabe, unabhängig davon, ob es gewürfelt oder selbst
     eingetippt wurde. */
  function starteMitParabel(b, c){
    aktuellesB = b;
    aktuellesC = c;
    bEl.textContent = formatiereKoeffizient(aktuellesB);
    cEl.textContent = formatiereKoeffizient(aktuellesC);

    const { rest } = berechneQuadratischeErgaenzung(aktuellesB, aktuellesC);
    // Runde 37 (Punkt 6, Nutzer-Rückmeldung mit Gegenbeispiel: x² + 2x − 7
    // wurde als (x−1)²−8 fälschlich bestätigt, richtig ist (x+1)²−8):
    // erwartetD ist der SCHEITELPUNKT (x−Koordinate) der Parabel – für
    // x² + bx + c = (x + b/2)² + rest liegt der Scheitelpunkt bei x = −b/2,
    // das bleibt für den Scheitelpunkt-Check (scheitelRichtig) und das
    // Zeichnen des Graphen weiterhin korrekt. Seit Runde 27 (Punkt 1) wird
    // das Rechenzeichen vor d im FORMULAR aber selbst ausgewählt (dVzSelect)
    // statt fest auf "−" vorgegeben zu sein – die eingegebene Formel ergibt
    // dadurch den WERT "x [gewähltes Zeichen] d" = x + dWert, und dieser muss
    // mit dem tatsächlichen +b/2 übereinstimmen, NICHT mit dem (vorzeichen-
    // verkehrten) Scheitelpunkt −b/2. Bislang wurde fälschlich derselbe Wert
    // erwartetD für beide Vergleiche benutzt, wodurch genau die Lösung mit
    // dem jeweils VERTAUSCHTEN Vorzeichen als richtig durchging.
    erwartetDFormel = aktuellesB/2;
    erwartetD = -(aktuellesB/2);
    erwartetE = rest;

    // Schritt 1: Bearbeitungsfläche komplett neu aufbauen, vorbefüllt mit den
    // zur aktuellen Parabel passenden Plättchen.
    flaecheHostEl.innerHTML = '';
    erzeugeFreieFlaeche(flaecheHostEl, {
      flaechenTitel: 'x² + bx + c',
      typen: ALLE_TYPEN,
      initialTiles: baueTilesFuerParabel(aktuellesB, aktuellesC),
      lupeTermEl: parabelAufgabeEl,
    });

    versteckeSchritte23();
  }

  function neueAufgabe(){
    starteMitParabel(zufaelligesB(), zufaelligeGanzzahl(-10, 10));
    setzeFeedback(eingabeFeedbackEl, '', null);
    eingabeForm.reset();
  }

  eingabeForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(eingabeForm);
    const b = Number(data.get('b')), c = Number(data.get('c'));
    if(!Number.isFinite(b) || !Number.isFinite(c)){
      setzeFeedback(eingabeFeedbackEl, 'Bitte für b und c eine Zahl eintragen.', 'term-check-feedback--fehler');
      return;
    }
    if(!Number.isInteger(b) || !Number.isInteger(c)){
      setzeFeedback(eingabeFeedbackEl, 'Bitte nur ganze Zahlen eingeben (keine Kommazahlen).', 'term-check-feedback--fehler');
      return;
    }
    if(b===0){
      setzeFeedback(eingabeFeedbackEl, 'Wähle b ≠ 0, denn bei b = 0 ist x² bereits ein vollständiges Quadrat, es gibt nichts zu ergänzen.', 'term-check-feedback--fehler');
      return;
    }
    if(b%2 !== 0){
      setzeFeedback(eingabeFeedbackEl, `b ist ungerade. Wähle für b eine gerade Zahl, damit b/2 als ganze Anzahl von Plättchen dargestellt werden kann (z. B. ${b>0?b+1:b-1}).`, 'term-check-feedback--fehler');
      return;
    }
    // Runde 49 (Nutzer-Rückmeldung: "Auch wenn ich einen Term eingebe der das
    // Malkreuz benötigt und dabei die Faktoren zu groß werden soll eine
    // Fehlermeldung kommen"): starteMitParabel ruft berechneQuadratischeErgaenzung
    // nur auf, um `rest` zu lesen, und ignorierte bislang ein mögliches
    // `fehler:'zu-gross'` komplett – ein zu groß gewähltes, selbst
    // eingetragenes b führte dadurch zu einem stillschweigend falschen
    // erwartetE (null) statt einer Fehlermeldung. Dieselbe Prüfung (also
    // derselbe Grenzwert QE_MAX_HALFTE) wird hier jetzt vorab genutzt.
    const { fehler: qeFehler } = berechneQuadratischeErgaenzung(b, c);
    if(qeFehler==='zu-gross'){
      setzeFeedback(eingabeFeedbackEl, `Für dieses b wäre das Malkreuz zur quadratischen Ergänzung zu groß, um es darzustellen – wähle b zwischen -${QE_MAX_HALFTE*2} und +${QE_MAX_HALFTE*2}.`, 'term-check-feedback--fehler');
      return;
    }
    setzeFeedback(eingabeFeedbackEl, '', null);
    starteMitParabel(b, c);
  });

  weiterBtn.addEventListener('click', () => { formularBereichEl.hidden = false; });

  /** Zufällig erzeugte Koordinatensystem-Darstellung EINER Parabel y=(x−vx)²+vy als Inline-SVG. */
  function erzeugeParabelSvgMarkup(vx, vy){
    const groesse = 180;
    const xMin = Math.min(0, vx) - 4;
    const xMax = Math.max(0, vx) + 4;
    const yMin = Math.min(0, vy) - 2;
    const yMax = Math.max(0, vy) + 9;
    const breiteWert = xMax - xMin;
    const hoeheWert = yMax - yMin;
    const skalaX = groesse / breiteWert;
    const skalaY = groesse / hoeheWert;
    const svgX = (x) => (x - xMin) * skalaX;
    const svgY = (y) => groesse - (y - yMin) * skalaY;

    const schritte = 60;
    const punkte = [];
    for(let i=0;i<=schritte;i+=1){
      const x = xMin + (i/schritte)*breiteWert;
      const y = (x - vx)**2 + vy;
      if(y <= yMax+1) punkte.push(`${svgX(x).toFixed(1)},${svgY(Math.min(y, yMax+1)).toFixed(1)}`);
    }
    const pfad = punkte.length>1 ? `M ${punkte.join(' L ')}` : '';

    return `
      <svg class="parabel-svg" viewBox="0 0 ${groesse} ${groesse}" width="${groesse}" height="${groesse}" role="img" aria-label="Koordinatensystem mit einer Parabel">
        <line x1="0" y1="${svgY(0).toFixed(1)}" x2="${groesse}" y2="${svgY(0).toFixed(1)}" class="parabel-svg__achse" />
        <line x1="${svgX(0).toFixed(1)}" y1="0" x2="${svgX(0).toFixed(1)}" y2="${groesse}" class="parabel-svg__achse" />
        <path d="${pfad}" class="parabel-svg__kurve" />
        <circle cx="${svgX(vx).toFixed(1)}" cy="${svgY(vy).toFixed(1)}" r="4" class="parabel-svg__scheitel" />
      </svg>
    `;
  }

  function zeigeGraphAuswahl(){
    graphBereichEl.hidden = false;
    korrekteGraphOption = Math.random()<0.5 ? 'a' : 'b';
    for(const btn of graphOptionBtns){
      const istKorrekt = btn.dataset.option===korrekteGraphOption;
      // Distraktor: klassischer Vorzeichenfehler, Scheitelpunkt bei (−d|e)
      // statt (d|e) – entspricht der Formel (x+d)²+e statt (x−d)²+e.
      const vx = istKorrekt ? erwartetD : -erwartetD;
      btn.querySelector('.scheitelform-graph-option__host').innerHTML = erzeugeParabelSvgMarkup(vx, erwartetE);
      btn.disabled = false;
      btn.classList.remove('scheitelform-graph-option--richtig', 'scheitelform-graph-option--falsch');
    }
    setzeFeedback(graphFeedbackEl, '', null);
  }

  for(const btn of graphOptionBtns){
    btn.addEventListener('click', () => {
      if(btn.disabled) return;
      for(const b of graphOptionBtns) b.disabled = true;
      const richtig = btn.dataset.option===korrekteGraphOption;
      btn.classList.add(richtig ? 'scheitelform-graph-option--richtig' : 'scheitelform-graph-option--falsch');
      if(!richtig){
        const korrekterBtn = graphOptionBtns.find((b) => b.dataset.option===korrekteGraphOption);
        korrekterBtn.classList.add('scheitelform-graph-option--richtig');
      }
      setzeFeedback(
        graphFeedbackEl,
        richtig ? 'Richtig! Das ist der passende Graph.' : 'Leider falsch – der richtige Graph ist jetzt markiert.',
        richtig ? 'term-check-feedback--richtig' : 'term-check-feedback--falsch',
      );
    });
  }

  zufallBtn.addEventListener('click', neueAufgabe);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if([dInput, eInput, sxInput, syInput].some((el) => el.value.trim()==='')){
      setzeFeedback(feedbackEl, 'Bitte d, e und den Scheitelpunkt S(x|y) vollständig eintragen.', 'term-check-feedback--fehler');
      return;
    }
    const dVorzeichen = dVzSelect.value==='-' ? -1 : 1;
    const eVorzeichen = eVzSelect.value==='-' ? -1 : 1;
    const dBetrag = Number(dInput.value), eBetrag = Number(eInput.value);
    const sxWert = Number(sxInput.value), syWert = Number(syInput.value);
    if([dBetrag, eBetrag, sxWert, syWert].some((w) => !Number.isFinite(w))){
      setzeFeedback(feedbackEl, 'Bitte für alle Felder eine Zahl eintragen.', 'term-check-feedback--fehler');
      return;
    }
    // Runde 44 (Punkt 4, "Dezimaleingaben bei Funktionen weg"): zusätzlich
    // explizit auf Ganzzahligkeit geprüft.
    if([dBetrag, eBetrag, sxWert, syWert].some((w) => !Number.isInteger(w))){
      setzeFeedback(feedbackEl, 'Bitte nur ganze Zahlen eingeben (keine Kommazahlen).', 'term-check-feedback--fehler');
      return;
    }
    // Runde 27 (Punkt 1): Das Rechenzeichen vor d/e wird jetzt selbst ausgewählt
    // (statt im Formular-Text fest vorgegeben) – d/e-Eingabefelder sind reine
    // Beträge, das gewählte Vorzeichen wird hier mit dem Betrag verrechnet.
    const dWert = dVorzeichen * Math.abs(dBetrag), eWert = eVorzeichen * Math.abs(eBetrag);

    const formelRichtig = dWert===erwartetDFormel && eWert===erwartetE;
    // Runde 37 (Punkt 6): Der Scheitelpunkt liegt dort, wo die Klammer null
    // wird – bei "(x [gewähltes Zeichen] d)²" also bei x = −(gewähltes
    // Zeichen · d), NICHT bei denselben Werten wie d/e (das galt nur, als
    // das Rechenzeichen vor Runde 27 noch fest auf "−" stand). sy bleibt
    // weiterhin exakt gleich e, da e ganz normal addiert wird.
    const scheitelRichtig = sxWert===erwartetD && syWert===erwartetE;

    if(formelRichtig && scheitelRichtig){
      setzeFeedback(feedbackEl, 'Richtig!', 'term-check-feedback--richtig');
      zeigeGraphAuswahl();
    } else if(!formelRichtig){
      setzeFeedback(feedbackEl, 'Die Scheitelform (x … d)² … e stimmt noch nicht – versuch es noch einmal.', 'term-check-feedback--falsch');
    } else {
      setzeFeedback(feedbackEl, 'Die Scheitelform stimmt schon, aber der Scheitelpunkt S(x|y) noch nicht – sein x-Wert hat das ENTGEGENGESETZTE Vorzeichen von dem, was du vor d gewählt hast (die Klammer wird ja genau dort null), sein y-Wert ist wie e.', 'term-check-feedback--falsch');
    }
  });

  neueAufgabe();
}


