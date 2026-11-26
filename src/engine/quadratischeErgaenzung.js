import { formatSigned } from './board.js';
import { tilesAusKoeffizient } from './gleichungen.js';
import { QE_MAX_HALFTE } from './limits.js';
import { erzeugeLeeresRaster, fuegeSpalteHinzu, fuegeZeileHinzu } from './multiplikationRaster.js';
import { mountQuadratischeErgaenzungErklaerung } from '../erklaerungen/quadratischeErgaenzung.js';
import { createAndockRasterUI } from '../shared/andockRaster.js';
import { strukturKopie } from '../shared/util.js';

export function berechneQuadratischeErgaenzung(p, c = Number.isInteger(p/2) ? (p/2)**2 : NaN){
  if(p===0){
    // Runde 45 (Punkt 2): einheitliche "≠"/"="-Schreibweise statt "ungleich"/"ist".
    return {steps:[{type:'error', label:'Wähle ein p ≠ 0, denn bei p = 0 ist x² bereits ein vollständiges Quadrat, es gibt nichts zu ergänzen.', raster:erzeugeLeeresRaster()}], result:null, rest:null, fehler:'p-null'};
  }
  if(p%2 !== 0){
    // Runde 45 (Punkt 3): Begründung direkt über p/2 statt über "die Hälfte".
    return {steps:[{type:'error', label:`${p} ist ungerade. Wähle für p eine gerade Zahl, damit p/2 als ganze Anzahl von Plättchen dargestellt werden kann (z. B. ${p>0?p+1:p-1}).`, raster:erzeugeLeeresRaster()}], result:null, rest:null, fehler:'p-ungerade'};
  }
  if(!Number.isInteger(c)){
    return {steps:[{type:'error', label:'Bitte für c eine ganze Zahl eingeben.', raster:erzeugeLeeresRaster()}], result:null, rest:null, fehler:'c-ungueltig'};
  }
  const half = p/2;
  const n = Math.abs(half);
  if(n > QE_MAX_HALFTE){
    return {steps:[{type:'error', label:`Für dieses p wäre das Malkreuz zu groß, um es Schritt für Schritt zu verfolgen – wähle ein p zwischen -${QE_MAX_HALFTE*2} und +${QE_MAX_HALFTE*2}.`, raster:erzeugeLeeresRaster()}], result:null, rest:null, fehler:'zu-gross'};
  }

  const steps = [];
  const signHalf = half<0 ? -1 : 1;
  const vorzeichenP = p>=0 ? '+' : '-';
  const vorzeichenC = c>=0 ? '+' : '-';
  const vorzeichenHalf = half>=0 ? '+' : '-';
  const klammerText = `(x ${vorzeichenHalf} ${n})`;

  let raster = erzeugeLeeresRaster();
  // Runde 38 (Nutzer-Rückmeldung, konkrete 3-Schritt-Vorgabe für die
  // Erklärung "Quadratische Ergänzung"): bisher (Runde 37, Punkt 5) wurden
  // die Achsen zwar in einem Zug aufgebaut, aber die bereits GEGEBENEN
  // Zellen (x² und alle p·x) noch in eigenen Schritten einzeln gefüllt
  // (start → dock-zeile → dock-spalte → fill x² → fill x) – fünf Klicks nur
  // für das, was aus der Startgleichung bereits feststeht. Der Nutzer gibt
  // jetzt genau drei Schritte vor: (1) Malkreuz zeigen MIT x² oben links und
  // allen p x-Plättchen bereits eingesetzt – alles auf einmal; (2) die Ecke
  // mit +1-Plättchen zum vollständigen Quadrat ergänzen; (3) die Faktoren
  // aus dem fertigen Produktfeld ablesen/einsetzen. Achsenaufbau UND das
  // Füllen von x²/x passieren deshalb jetzt VOR dem ersten steps.push,
  // komplett ohne Zwischenschritt.
  for(const tile of [{kind:'x', sign:1}, ...Array.from({length:n}, () => ({kind:'zahl', sign:signHalf}))]){
    raster = fuegeZeileHinzu(strukturKopie(raster), tile);
  }
  for(const tile of [{kind:'x', sign:1}, ...Array.from({length:n}, () => ({kind:'zahl', sign:signHalf}))]){
    raster = fuegeSpalteHinzu(strukturKopie(raster), tile);
  }

  function fuelleZellenDerKlasseOhneSchritt(art){
    const positionen = [];
    raster.zellen.forEach((reihe, i) => reihe.forEach((zelle, j) => {
      if(!zelle.gefuellt && zelle.erwarteteArt===art) positionen.push({ i, j });
    }));
    if(positionen.length===0) return;
    const naechstesRaster = strukturKopie(raster);
    for(const { i, j } of positionen) naechstesRaster.zellen[i][j].gefuellt = true;
    raster = naechstesRaster;
  }
  fuelleZellenDerKlasseOhneSchritt('x2');
  fuelleZellenDerKlasseOhneSchritt('x');

  // Runde 43 (Nutzer-Rückmeldung: "Lasse die Faktordarstellung weg z.B.
  // (x+3). Die Faktorplättchen (x-Plättchen und 3x +1-Plättchen z.B.) sollen
  // erst dann platziert werden, wenn das Produkt als Quadrat gelegt
  // wurde."): Die bisherige TEXT-Beschriftung der Achsen ("?" → abgeleitete
  // Klammer, seit Runde 36/39 über `faktorText`) entfällt vollständig – an
  // ihre Stelle tritt eine neue, pro Schritt mitgeführte Markierung
  // `achsenSichtbar`, die steuert, ob die Achsen-PLÄTTCHEN selbst (das
  // x-Plättchen und die n Eins-Plättchen je Achse, die zusammen den Faktor
  // (x ± n) bilden) in `createAndockRasterUI` überhaupt gerendert werden
  // (siehe neue Option `achsenPlaettchenSichtbar` in
  // src/shared/andockRaster.js). Die Achsen-Arrays (`raster.zeilen`/
  // `raster.spalten`) selbst werden weiterhin wie seit Runde 23 VOLLSTÄNDIG
  // vor dem ersten Schritt aufgebaut, da die Geometrie des Produktfelds
  // (Zellenzahl, -größe, -position) zwingend von ihnen abhängt – nur ihre
  // SICHTBARKEIT wird jetzt pro Schritt gesteuert, nicht ihr Aufbau. Die
  // Schritt-Texte der beiden ersten Schritte verzichten deshalb bewusst auf
  // jede Nennung der Klammer (x ± n) oder eines Malkreuz-Bezugs für die
  // Achsen, solange `achsenSichtbar:false` gilt.
  steps.push({type:'start', achsenSichtbar:false, label:`Wir gehen von x² ${vorzeichenP} ${Math.abs(p)}x ${vorzeichenC} ${Math.abs(c)} aus. Das x²-Plättchen und die ${Math.abs(p)} x-Plättchen werden in das Produktfeld eingesetzt.`, raster});

  // Schritt 2: die Ecke (n² Eins-Plättchen) wird ergänzt – das Produktfeld
  // ist damit als vollständiges Quadrat gelegt. Die Achsen bleiben hier
  // weiterhin unsichtbar (`achsenSichtbar:false`); der Schritt-Text nennt
  // bewusst nur die Flächen-Gleichheit (x² ± px + Ergänzung), nicht die
  // daraus ableitbare Klammer – diese folgt erst im nächsten Schritt, als
  // tatsächlich PLATZIERTE Faktor-Plättchen statt als Text.
  fuelleZellenDerKlasseOhneSchritt('zahl');
  const ergaenzung = n*n;
  steps.push({type:'quadrat-komplett', achsenSichtbar:false, label:`Das Quadrat wird jetzt mit ${ergaenzung} Eins-Plättchen (+1) fertiggestellt und ist damit vollständig: x² ${vorzeichenP} ${Math.abs(p)}x + ${ergaenzung}.`, raster});

  // Schritt 3 (genau einen Schritt nach dem fertigen Produktfeld, vgl. Runde
  // 42): Jetzt – und erst jetzt – werden die Faktor-Plättchen tatsächlich an
  // beide Achsen gelegt (`achsenSichtbar:true`, wirkt rückwirkend auf diesen
  // und alle folgenden Schritte). Der Text beschreibt die PLATZIERUNG (ein
  // x-Plättchen und n Eins-Plättchen je Achse), nicht das Ergebnis als
  // Klammer-Term – die Lernperson liest die Klammer (x ± n) selbst von den
  // nun sichtbaren Achsen-Plättchen ab, statt sie als Text vorgesetzt zu
  // bekommen.
  steps.push({type:'quadrat-fertig', achsenSichtbar:true, label:`Jetzt werden die Faktor-Plättchen an beide Achsen gelegt: ein x-Plättchen und ${n} Eins-Plättchen (${vorzeichenHalf}1) je Achse.`, raster});

  // Vergleich mit der tatsächlich vorgegebenen Konstante c: nur noch
  // Rechenweg-Text, keine eigene Darstellung (das Malkreuz zeigt bereits
  // alles, was es zeigen kann). Die Achsen-Plättchen bleiben ab hier für
  // alle folgenden Schritte sichtbar.
  const rest = c - ergaenzung;
  // Runde 24 (Punkt 2, Nutzer-Rückmeldung: "vorallem wenn c einen Rest hat
  // --> Rest im Malkreuz anzeigen"): der Rest bleibt NICHT mehr reiner
  // Rechenweg-Text, sondern wird zusätzlich als konkrete Zahl-Plättchen
  // direkt am Malkreuz angezeigt (siehe restTiles/.qe-rest-anzeige in
  // mountQuadratischeErgaenzungErklaerung) – bleibt (wie der
  // Malkreuz-Beleg bei der Gleichung, Punkt 5) ab hier für alle
  // nachfolgenden Schritte sichtbar stehen.
  const restTiles = rest!==0 ? tilesAusKoeffizient(rest, 'zahl') : [];
  if(rest !== 0){
    steps.push({type:'rest-legen', achsenSichtbar:true, label:`Die Startgleichung hatte aber c = ${formatSigned(c)}, nicht + ${ergaenzung}. Der Unterschied bleibt als Rest stehen: ${formatSigned(c)} − ${ergaenzung} = ${formatSigned(rest)}.`, raster, restTiles});
  } else {
    steps.push({type:'rest-keine', achsenSichtbar:true, label:`Die Startgleichung hatte genau c = ${ergaenzung} – das trifft die Ecke exakt, es bleibt kein Rest übrig.`, raster});
  }

  // Letzter Schritt (Achsen-Plättchen bereits seit Schritt 3 sichtbar,
  // Faktor also bereits von der Lernperson selbst ablesbar): erst hier
  // benennt der Rechenweg-Text die daraus abgeleitete Klammer (x ± n)
  // zusammenfassend als Ergebnis – nicht mehr vorab.
  const restText = rest!==0 ? ` ${rest>0?'+':'−'} ${Math.abs(rest)}` : '';
  steps.push({type:'result', achsenSichtbar:true, label:`x² ${vorzeichenP} ${Math.abs(p)}x ${vorzeichenC} ${Math.abs(c)} = ${klammerText}²${restText}`, raster, restTiles});

  return {steps, result:ergaenzung, rest, fehler:null};
}

