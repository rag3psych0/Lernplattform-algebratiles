import { Board, formatSigned, plaettchenWort } from './board.js';
import { planeGleichungsLoesung } from './gleichungen.js';
import { berechneKlammernMultiplikation } from './klammernMultiplikation.js';
import { MULT_MAX_FAKTOR, QE_MAX_HALFTE } from './limits.js';
import { erzeugeLeeresRaster, fuegeSpalteHinzu, fuegeZeileHinzu } from './multiplikationRaster.js';
import { strukturKopie } from '../shared/util.js';

export function berechneAddition(a, b, kind='zahl'){
  const board = new Board();
  const steps = [];
  const signA = a<0 ? -1 : 1;
  const signB = b<0 ? -1 : 1;

  if(a!==0) board.add(kind, signA, Math.abs(a));
  steps.push({type:'add', label:`Lege ${Math.abs(a)} ${plaettchenWort(signA)}.`, snapshot:board.snapshot()});

  if(b!==0) board.add(kind, signB, Math.abs(b));
  steps.push({type:'add', label:`Lege ${Math.abs(b)} ${plaettchenWort(signB)} dazu.`, snapshot:board.snapshot()});

  const pairs = board.findZeroPairs(kind);
  if(pairs.length>0){
    const cancelIds = pairs.flat();
    const snapshotBefore = board.snapshot();
    board.resolveZeroPairs(kind);
    steps.push({type:'cancel', label:`${pairs.length} Nullpaar(e) heben sich gegenseitig auf (macht zusammen 0).`, snapshotBefore, cancelIds, snapshot:board.snapshot()});
  }

  const result = board.netValue(kind);
  steps.push({type:'result', value:result, label:`Ergebnis: ${formatSigned(a)} ${b>=0?'+':'-'} ${Math.abs(b)} = ${result}`, snapshot:board.snapshot()});
  return {steps, result};
}

export function berechneSubtraktion(a, b, kind='zahl'){
  const board = new Board();
  const steps = [];
  const signA = a<0 ? -1 : 1;
  if(a!==0) board.add(kind, signA, Math.abs(a));
  steps.push({type:'add', label:`Lege ${Math.abs(a)} ${plaettchenWort(signA)}.`, snapshot:board.snapshot()});

  if(b!==0){
    const neededSign = b<0 ? -1 : 1;
    const neededCount = Math.abs(b);
    const available = board.countBySignedKind(kind, neededSign);
    if(available < neededCount){
      const missing = neededCount - available;
      board.add(kind, 1, missing);
      board.add(kind, -1, missing);
      steps.push({type:'zero-pairs', label:`Es liegen nicht genug Plättchen zum Wegnehmen aus – ergänze ${missing} Nullpaar(e) (verändert den Wert nicht).`, snapshot:board.snapshot()});
    }
    board.removeCount(kind, neededSign, neededCount);
    steps.push({type:'remove', label:`Nimm ${neededCount} ${plaettchenWort(neededSign)} weg.`, snapshot:board.snapshot()});
  }

  const result = board.netValue(kind);
  steps.push({type:'result', value:result, label:`Ergebnis: ${formatSigned(a)} - (${formatSigned(b)}) = ${result}`, snapshot:board.snapshot()});
  return {steps, result};
}

/** Schreibweise für Faktoren in der Ergebniszeile: immer geklammert und signiert ("(+3) × (-4)"). Runde 20. */
export function formatFactor(n){ return `(${n>=0?'+':''}${n})`; }

/** Runde 45 (Punkt 5, Nutzer-Rückmeldung: "Große Zahlen bei der Multiplikation
    ... zerschießen mir den ganzen Browser"): Obergrenze für JEDEN einzelnen
    Faktor von berechneMultiplikation – verhindert z. B. 300×400 (120 000
    Plättchen). Nutzer-Entscheidung auf Rückfrage: max. 8 Plättchen je
    Faktor. Greift zentral hier, damit Division, Quadrat und Quadratwurzel
    (alle rufen intern berechneMultiplikation auf) automatisch mitabgedeckt
    sind. */

/** a × b als "a Gruppen von b Plättchen" (entspricht src/engine/rechnen.js). */
export function berechneMultiplikation(a, b, kind='zahl'){
  const board = new Board();
  const steps = [];
  if(Math.abs(a)>MULT_MAX_FAKTOR || Math.abs(b)>MULT_MAX_FAKTOR){
    return {steps:[{type:'error', label:`Für diese Zahlen wäre die Darstellung zu groß, um sie Schritt für Schritt zu verfolgen – wähle für a und b jeweils höchstens ${MULT_MAX_FAKTOR}.`, snapshot:[]}], result:null, fehler:'zu-gross'};
  }
  if(a===0 || b===0){
    steps.push({type:'info', label: a===0 ? '0 Gruppen bedeuten: es wird nichts ausgelegt.' : 'Jede Gruppe hat die Größe 0 – es wird nichts ausgelegt.', snapshot:board.snapshot()});
  } else if(a>0){
    const signB = b<0 ? -1 : 1;
    for(let i=1;i<=a;i+=1){
      const neu = board.add(kind, signB, Math.abs(b));
      for(const tile of neu) tile.gruppe = i;
      steps.push({type:'add', label:`Gruppe ${i} von ${a}: lege ${Math.abs(b)} Plättchen für ${formatSigned(b)} dazu.`, snapshot:board.snapshot()});
    }
  } else {
    const groupsCount = Math.abs(a);
    const groupSize = Math.abs(b);
    const groupSign = b<0 ? -1 : 1;
    const zeroPairsNeeded = groupsCount*groupSize;
    for(let i=1;i<=groupsCount;i+=1){
      const pos = board.add(kind, 1, groupSize);
      const neg = board.add(kind, -1, groupSize);
      for(const tile of pos) tile.gruppe = i;
      for(const tile of neg) tile.gruppe = i;
    }
    steps.push({type:'zero-pairs', label:`${a} Gruppen bedeutet: ${groupsCount} Gruppe(n) von ${groupSize} Plättchen (${formatSigned(b)}) wegnehmen. Es liegen noch keine da – ergänze ${zeroPairsNeeded} Nullpaar(e) (verändert den Wert nicht).`, snapshot:board.snapshot()});
    for(let i=1;i<=groupsCount;i+=1){
      const zuEntfernen = board.tiles.filter((t) => t.kind===kind && t.sign===groupSign && t.gruppe===i);
      for(const tile of zuEntfernen) board.removeById(tile.id);
      steps.push({type:'remove', label:`Nimm Gruppe ${i} von ${groupsCount} weg: ${groupSize} Plättchen (${groupSign>0?'+':'−'}).`, snapshot:board.snapshot()});
    }
  }
  const result = board.netValue(kind);
  steps.push({type:'result', value:result, label:`Ergebnis: ${formatFactor(a)} × ${formatFactor(b)} = ${result}`, snapshot:board.snapshot()});
  return {steps, result};
}

/** a ÷ b als Aufteilen von a Plättchen auf b gleich große Gruppen, SCHRITT
    FÜR SCHRITT in Runden ausgeteilt. Runde 44 (Punkt 1) hatte dafür zunächst
    nur berechneMultiplikation(b, quotient) aufgerufen ("b Gruppen von
    quotient Plättchen") – das nennt den Quotienten aber bereits in der
    ersten Zeile jeder Gruppe, obwohl der genau danach gesucht wird
    (Nutzer-Rückmeldung Runde 45, Punkt 1: "Woher weiß ich, dass die Gruppen
    aus 4 Plättchen bestehen? Da hab ich ja schon dividiert."). Runde 45
    ersetzt das durch eine echte RUNDEN-Verteilung: In jeder Runde bekommt
    JEDE der |b| Gruppen genau EIN weiteres Plättchen, bis insgesamt |a|
    Plättchen verteilt sind – wie viele am Ende in jeder Gruppe liegen (=
    der Quotient), ergibt sich erst aus dem Auszählen am Schluss.
    Vorzeichen (Rückfrage, Runde 45): ausgeteilt wird stets auf |b| Gruppen
    (eine negative ANZAHL Gruppen lässt sich nicht enaktiv verteilen). Ist b
    selbst negativ, zeigen die ausgeteilten Plättchen deshalb genau das
    GEGENTEIL des tatsächlichen Ergebnisses – ein Zusatzsatz in der
    Ergebniszeile macht das explizit. */
export function berechneDivision(a, b, kind='zahl'){
  if(b===0){
    return {steps:[{type:'error', label:'Division durch 0 ist nicht möglich.', snapshot:[]}], result:null, fehler:'durch-null'};
  }
  if(a%b !== 0){
    return {steps:[{type:'error', label:`${a} lässt sich nicht ohne Rest durch ${b} teilen. Wähle andere Zahlen (z. B. ${b*Math.round(a/b)} ÷ ${b}).`, snapshot:[]}], result:null, fehler:'nicht-teilbar'};
  }
  const quotient = a/b;
  const gruppenAnzahl = Math.abs(b);
  const probenGroesse = Math.abs(quotient);
  if(gruppenAnzahl>MULT_MAX_FAKTOR || probenGroesse>MULT_MAX_FAKTOR){
    return {steps:[{type:'error', label:`Für diese Zahlen wäre die Darstellung zu groß, um sie Schritt für Schritt zu verfolgen – wähle Zahlen, bei denen sowohl die Gruppenanzahl als auch das Ergebnis höchstens ${MULT_MAX_FAKTOR} sind.`, snapshot:[]}], result:null, fehler:'zu-gross'};
  }
  const board = new Board();
  const steps = [];
  // Runde 46 (Punkt 1, Nutzer-Rückmeldung: "Kannst du bei der Division mit -
  // dann auch direkt -Plättchen legen und erklären dass man ... negativ
  // Plättchen rausbekommt weil man mit negativplättchen dividiert."): das
  // Vorzeichen der ausgeteilten Plättchen folgt jetzt direkt dem TATSÄCHLICHEN
  // Ergebnis (statt nur dem Dividenden a) – die Begründung dafür steht VOR der
  // Verteilung in der Einleitung, nicht mehr als nachträglicher
  // Vorzeichen-Hinweis in der Ergebniszeile.
  const tileSign = quotient<0 ? -1 : 1;
  let introLabel = `Um ${a} ÷ ${b} zu bestimmen, teilen wir ${Math.abs(a)} ${plaettchenWort(tileSign)} gleichmäßig auf ${gruppenAnzahl} Gruppen auf.`;
  if(b<0 && a!==0){
    introLabel = a>0
      ? `Weil wir durch eine negative Zahl teilen (also mit Minusplättchen dividieren), bekommen wir ein negatives Ergebnis – wir verteilen deshalb direkt Minusplättchen. ${introLabel}`
      : `Weil sowohl der Dividend als auch der Divisor negativ sind, heben sich beide Minuszeichen auf – wir verteilen deshalb direkt Plättchen (ohne Minus). ${introLabel}`;
  }
  steps.push({type:'info', label:introLabel, snapshot:board.snapshot()});
  if(quotient===0){
    steps.push({type:'info', label:'0 Plättchen zu verteilen bedeutet: jede Gruppe bleibt leer.', snapshot:board.snapshot()});
  } else {
    for(let runde=1; runde<=probenGroesse; runde+=1){
      for(let gruppe=1; gruppe<=gruppenAnzahl; gruppe+=1){
        const [tile] = board.add(kind, tileSign, 1);
        tile.gruppe = gruppe;
      }
      const verteiltBisher = runde*gruppenAnzahl;
      steps.push({type:'add', label:`Runde ${runde}: lege 1 ${plaettchenWort(tileSign)} in jede der ${gruppenAnzahl} Gruppen (insgesamt ${verteiltBisher} von ${Math.abs(a)} verteilt).`, snapshot:board.snapshot()});
    }
  }
  const ergebnisLabel = `Ergebnis: ${a} ÷ ${b} = ${quotient} (jede Gruppe enthält ${probenGroesse} Plättchen)`;
  steps.push({type:'result', value:quotient, label:ergebnisLabel, snapshot:board.snapshot()});
  return {steps, result:quotient, fehler:null};
}

/** Runde 21 (Punkt 2/3): bildet die Quadratzahl a² als Spezialfall von berechneMultiplikation mit b=a ("a Gruppen von a Plättchen") – nur Start-/Ergebniszeile umformuliert. */
export function berechneQuadratzahl(a){
  const { steps, result } = berechneMultiplikation(a, a);
  // Runde 45 (Punkt 5): berechneMultiplikation kann jetzt selbst einen
  // Fehler-Schritt liefern (Zahl zu groß) – dieser darf NICHT wie ein
  // normaler erster/letzter Schritt umbeschriftet werden.
  if(steps.length===1 && steps[0].type==='error') return { steps, result };
  const ergebnisIndex = steps.length-1;
  const neueSteps = steps.map((step, i) => {
    if(i===0) return {...step, label:`${formatFactor(a)}² bedeutet ${formatFactor(a)} × ${formatFactor(a)} – also ${Math.abs(a)} Gruppen von ${Math.abs(a)} Plättchen. ${step.label}`};
    if(i===ergebnisIndex) return {...step, label:`Ergebnis: ${formatFactor(a)}² = ${result}`};
    return step;
  });
  return { steps: neueSteps, result };
}

/** Runde 46 (Punkt 2, Nutzer-Rückmeldung: "Bei der Erklärung von
    Quadratwurzeln: Benutze das Malkreuz, bei dem zuerst die Produktplättchen
    als Quadrat gelegt werden sollen und darauf die Faktoren abgelesen was zur
    Lösung führt"): komplett umgestellt von der vorherigen Gruppen-Darstellung
    ("a Gruppen von a", über berechneQuadratzahl/berechneMultiplikation) auf
    dieselbe Malkreuz-Mechanik wie die quadratische Ergänzung (Runde 43,
    `achsenSichtbar`): die n Plättchen stehen von Anfang an VOLLSTÄNDIG als
    Quadrat (Produktfeld) – die Seitenlänge/der gesuchte Faktor ist zunächst
    unbekannt. Erst im zweiten (letzten) Schritt werden die Achsen-Plättchen
    sichtbar gemacht, aus denen sich die Seitenlänge (= Ergebnis) ablesen
    lässt. Ruft deshalb NICHT mehr berechneMultiplikation/berechneQuadratzahl
    auf, sondern baut das Raster direkt über erzeugeLeeresRaster/
    fuegeZeileHinzu/fuegeSpalteHinzu (wie beim Malkreuz für Multiplikation/
    Division/Klammern). Fehler-Schritte liefern seit dieser Runde ein leeres
    `raster` statt eines `snapshot`, da die Darstellung komplett auf das
    Malkreuz umgestellt ist. */
export function berechneWurzel(n){
  // Runde 45 (Punkt 8, Nutzer-Rückmeldung: auch mit anteiligen/halben
  // Plättchen ließe sich keine Wurzel aus einer negativen Zahl darstellen –
  // das eigentliche Problem ist die NEGATIVE Zahl, nicht die Ganzzahligkeit.
  // Beide Fälle bekommen deshalb seit dieser Runde eigene Meldungen.
  if(n<0){
    return {
      steps: [{ type:'error', label:'Mit Plättchen lässt sich keine Quadratwurzel aus einer negativen Zahl darstellen. Wähle eine nicht-negative ganze Zahl.', raster: erzeugeLeeresRaster() }],
      result: null, fehler: 'negativ',
    };
  }
  if(!Number.isInteger(n)){
    return {
      steps: [{ type:'error', label:'Bitte eine ganze Zahl eingeben (keine Kommazahl).', raster: erzeugeLeeresRaster() }],
      result: null, fehler: 'ungueltig',
    };
  }
  const wurzel = Math.round(Math.sqrt(n));
  if(wurzel*wurzel !== n){
    return {
      steps: [{ type:'error', label:`${n} ist keine Quadratzahl – die Wurzel lässt sich nicht als ganze Zahl (mit ganzen Plättchen) darstellen. Wähle eine Quadratzahl (z. B. ${wurzel*wurzel} oder ${(wurzel+1)**2}).`, raster: erzeugeLeeresRaster() }],
      result: null, fehler: 'keine-quadratzahl',
    };
  }
  if(wurzel > MULT_MAX_FAKTOR){
    return {
      steps: [{ type:'error', label:`Für diese Zahl wäre das Malkreuz zu groß, um es Schritt für Schritt zu verfolgen – wähle eine Quadratzahl, deren Wurzel höchstens ${MULT_MAX_FAKTOR} ist.`, raster: erzeugeLeeresRaster() }],
      result: null, fehler: 'zu-gross',
    };
  }

  let raster = erzeugeLeeresRaster();
  for(let i=0;i<wurzel;i+=1) raster = fuegeZeileHinzu(strukturKopie(raster), {kind:'zahl', sign:1});
  for(let j=0;j<wurzel;j+=1) raster = fuegeSpalteHinzu(strukturKopie(raster), {kind:'zahl', sign:1});
  raster.zellen.forEach((reihe) => reihe.forEach((zelle) => { zelle.gefuellt = true; }));

  const steps = [
    { type:'start', achsenSichtbar:false, raster,
      label:`Um √${n} zu bestimmen, legen wir ${n} Plättchen als vollständiges Quadrat (Produktfeld) – die Seitenlänge ist noch unbekannt.` },
    { type:'result', achsenSichtbar:true, raster, value:wurzel,
      label:`Jetzt lässt sich die Seitenlänge ablesen: An jeder Achse liegen ${wurzel} Plättchen. Ergebnis: √${n} = ${wurzel} (denn ${wurzel} × ${wurzel} = ${n}).` },
  ];
  return { steps, result: wurzel, fehler: null };
}

/** Runde 21 (Punkt 1/2/3): ganzzahlige Quadratwurzel einer nicht-negativen Ganzzahl, sofern sie exakt aufgeht (sonst null) – Hilfsfunktion für das Wurzelziehen bei quadratischen Gleichungen (planeGleichungsLoesung) und für berechneWurzel oben. */
export function ganzzahligeWurzel(wert){
  if(!Number.isInteger(wert) || wert<0) return null;
  const wurzel = Math.round(Math.sqrt(wert));
  return wurzel*wurzel===wert ? wurzel : null;
}

/** Quadratische Ergänzung: x² + px + c = (x ± p/2)² [+/- Rest] (entspricht src/engine/rechnen.js).
    p muss gerade und ungleich 0 sein (sonst eigener Fehler-Schritt). `c` ist
    die Konstante der Startgleichung x²+px+c; weicht sie von der für die Ecke
    benötigten (p/2)² ab, bleibt rechnerisch ein Rest übrig. */
/* Runde 23 (Punkt 5, Nutzer-Rückmeldung: "Erkläre die Quadratische Ergänzung
   nur mithilfe des Malkreuzes"): komplett umgestellt von der vorherigen
   Quadrat-Geometrie (Board-Snapshots mit Bereichen 'quadrat'/'seite-a'/
   'seite-b'/'ecke'/Nebenspalten, siehe das inzwischen entfernte
   renderQuadratTafel) auf dieselbe Malkreuz-Mechanik wie
   berechneKlammernMultiplikation oben: x² + px wird zu einem vollständigen
   Quadrat ergänzt, indem die Klammer (x ± p/2) mit sich SELBST am Malkreuz
   multipliziert wird – Zeile und Spalte sind dieselbe Plättchenkette. Das
   Malkreuz liefert x² ± px + (p/2)², die Ecke (p/2)² wird dabei sichtbar als
   genau jene Produkt-Zellen, die aus (±1)·(±1) entstehen. Der Vergleich mit
   der tatsächlich vorgegebenen Konstante c (und ein ggf. verbleibender Rest)
   wird danach als reiner Rechenweg-Text ergänzt, ohne eigene Darstellung. */
// Runde 49 (Nutzer-Rückmeldung: "Die Begrenzung soll überall gelten"): bisher
// eigenständiger, lockerer Wert (12) – jetzt an MULT_MAX_FAKTOR gekoppelt.
// Die Malkreuz-Achse besteht aus 1 x-Plättchen + QE_MAX_HALFTE Zahl-
// Plättchen, darf also insgesamt nicht mehr als MULT_MAX_FAKTOR Plättchen
// umfassen – daher "-1".
