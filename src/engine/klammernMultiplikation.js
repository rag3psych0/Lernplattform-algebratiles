import { Board } from './board.js';
import { erzeugeLeeresRaster, fuegeSpalteHinzu, fuegeZeileHinzu, koeffizientenAusRaster } from './multiplikationRaster.js';
import { formatiereKoeffizientenAlsTerm } from './termCheck.js';
import { createAndockRasterUI } from '../shared/andockRaster.js';
import { strukturKopie } from '../shared/util.js';

/* ============================================================
   Runde 18 (Punkt 3): Rechenweg für die geführte Erklärung "Multiplikation
   von Klammern/Das Malkreuz" (entspricht berechneKlammernMultiplikation aus
   src/engine/rechnen.js). Zwei lineare Klammern (je {x, zahl}, kein x²)
   werden Schritt für Schritt am Malkreuz aufgebaut: erst Klammer A
   Plättchen für Plättchen an die Zeilen-Kette (unten links), dann Klammer B
   an die Spalten-Kette (oben rechts), anschließend jede Produkt-Zelle
   einzeln (Zeile für Zeile), zuletzt das ausmultiplizierte Ergebnis. Jeder
   Schritt trägt statt eines Board-Snapshots einen Snapshot des Malkreuz-
   `raster` (siehe erzeugeLeeresRaster/fuegeZeileHinzu/fuegeSpalteHinzu
   oben) – die aufrufende UI wandelt das bei Bedarf in den von
   createAndockRasterUI's stelleZustandWieder erwarteten Zustand um.
   ============================================================ */
export const KM_MAX_TEIL_JE_KLAMMER = 6;

/* Zerlegt eine geparste lineare Klammer ({x, zahl}) in einzelne Plättchen –
   erst die x-Plättchen (falls vorhanden), dann die Zahl-Plättchen, jeweils
   mit dem Vorzeichen ihres Koeffizienten. */
export function tilesAusLinearerKlammer({ x, zahl }){
  const tiles = [];
  if(x!==0){ const sign = x<0 ? -1 : 1; for(let i=0;i<Math.abs(x);i+=1) tiles.push({kind:'x', sign}); }
  if(zahl!==0){ const sign = zahl<0 ? -1 : 1; for(let i=0;i<Math.abs(zahl);i+=1) tiles.push({kind:'zahl', sign}); }
  return tiles;
}
export function tileBeschreibungKM({ kind, sign }){
  const vorzeichen = sign>0 ? '+' : '−';
  const symbol = kind==='x2' ? 'x²' : kind==='x' ? 'x' : '1';
  return `${vorzeichen}${symbol}`;
}
export function formatiereKlammerKM(koeffizienten){
  return `(${formatiereKoeffizientenAlsTerm({ x2:0, x:koeffizienten.x, zahl:koeffizienten.zahl })})`;
}

export function berechneKlammernMultiplikation(faktorA, faktorB){
  const tilesA = tilesAusLinearerKlammer(faktorA);
  const tilesB = tilesAusLinearerKlammer(faktorB);

  if(tilesA.length===0 || tilesB.length===0){
    return {
      steps: [{ type:'error', label:'Beide Klammern brauchen mindestens einen Koeffizienten ungleich 0.', raster: erzeugeLeeresRaster() }],
      ergebnis: null, fehler: 'leer',
    };
  }
  if(tilesA.length>KM_MAX_TEIL_JE_KLAMMER || tilesB.length>KM_MAX_TEIL_JE_KLAMMER){
    return {
      steps: [{ type:'error', label:`Für diese Klammern wäre das Malkreuz zu groß, um es Schritt für Schritt zu verfolgen – wähle kleinere Zahlen (höchstens ${KM_MAX_TEIL_JE_KLAMMER} Plättchen je Klammer).`, raster: erzeugeLeeresRaster() }],
      ergebnis: null, fehler: 'zu-gross',
    };
  }

  const steps = [];
  const klammerAText = formatiereKlammerKM(faktorA);
  const klammerBText = formatiereKlammerKM(faktorB);

  let raster = erzeugeLeeresRaster();
  steps.push({ type:'start', label:`Wir multiplizieren die Klammern ${klammerAText} und ${klammerBText} mit dem Malkreuz: Klammer A steht unten links, Klammer B liegt oben rechts.`, raster });

  // Runde 22 Punkt 2: jede Klammer kommt VOLLSTÄNDIG auf einmal ans Malkreuz
  // (nicht mehr Plättchen für Plättchen) – "Nächster Schritt" zeigt direkt
  // die ganze Klammer A, dann die ganze Klammer B.
  for(const tile of tilesA){ raster = fuegeZeileHinzu(strukturKopie(raster), tile); }
  steps.push({ type:'dock-zeile', label:`Klammer A (${klammerAText}) kommt vollständig stehend ans Malkreuz (unten links).`, raster });
  for(const tile of tilesB){ raster = fuegeSpalteHinzu(strukturKopie(raster), tile); }
  steps.push({ type:'dock-spalte', label:`Klammer B (${klammerBText}) kommt vollständig liegend ans Malkreuz (oben rechts).`, raster });

  // Runde 23 (Punkt 4, Nutzer-Rückmeldung): Produkte DERSELBEN Klasse (z. B.
  // alle Zellen, die ein −x-Plättchen ergeben, oder alle, die ein
  // +1-Plättchen ergeben) werden auf einmal gefüllt und als EIN
  // Rechenweg-Schritt dargestellt, statt – wie zuvor – jede Zelle einzeln
  // nacheinander. Die Gruppen-Reihenfolge richtet sich danach, in welcher
  // Zelle (Zeile für Zeile, Spalte für Spalte) die jeweilige Klasse zuerst
  // auftritt – das entspricht dem bisherigen Lese-Fortschritt übers Raster.
  const klassenReihenfolge = [];
  const klassenZellen = new Map();
  raster.zellen.forEach((reihe, i) => {
    reihe.forEach((zelle, j) => {
      const klasse = `${zelle.erwarteteArt}|${zelle.erwartetesVorzeichen}`;
      if(!klassenZellen.has(klasse)){ klassenZellen.set(klasse, []); klassenReihenfolge.push(klasse); }
      klassenZellen.get(klasse).push({ i, j });
    });
  });

  for(const klasse of klassenReihenfolge){
    const positionen = klassenZellen.get(klasse);
    const naechstesRaster = strukturKopie(raster);
    for(const { i, j } of positionen) naechstesRaster.zellen[i][j].gefuellt = true;
    raster = naechstesRaster;

    const [art, vorzeichenText] = klasse.split('|');
    const vorzeichen = Number(vorzeichenText);
    const produktBeschreibung = tileBeschreibungKM({ kind: art, sign: vorzeichen });
    const paarBeschreibungen = positionen.map(({ i, j }) => {
      const zeileBeschreibung = tileBeschreibungKM(raster.zeilen[i]);
      const spalteBeschreibung = tileBeschreibungKM(raster.spalten[j]);
      return `Zeile ${i+1} mal Spalte ${j+1} (${zeileBeschreibung} mal ${spalteBeschreibung})`;
    });

    const label = positionen.length>1
      ? `Alle Zellen, die ein ${produktBeschreibung}-Plättchen ergeben, werden jetzt auf einmal gefüllt: ${paarBeschreibungen.join('; ')} – das ergibt jeweils ein ${produktBeschreibung}-Plättchen im Produkt-Raster.`
      : `${paarBeschreibungen[0]} ergibt ein ${produktBeschreibung}-Plättchen im Produkt-Raster.`;
    steps.push({ type:'fill-cell', label, raster });
  }

  const ergebnis = koeffizientenAusRaster(raster);
  steps.push({ type:'result', label:`Ergebnis: ${klammerAText} · ${klammerBText} = ${formatiereKoeffizientenAlsTerm(ergebnis)}`, raster });

  return { steps, ergebnis, fehler: null };
}

/* Runde 16 ("Rückgängig button"): einfacher, mehrstufiger Undo-Speicher pro
   Bearbeitungsfläche – entspricht 1:1 src/shared/undo.js. */
