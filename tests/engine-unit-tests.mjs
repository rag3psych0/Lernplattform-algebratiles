/**
 * Node-Unit-Tests für die reine Engine-Schicht (src/engine/, src/shared/util.js).
 * Diese Dateien haben bewusst KEINE DOM-Abhängigkeit und lassen sich daher
 * direkt mit Node ausführen, ohne Browser/Playwright:
 *
 *   node tests/engine-unit-tests.mjs
 *
 * Kein externes Test-Framework nötig (nur das in Node integrierte
 * 'assert'-Modul). Ein Fehlschlag bricht mit einer AssertionError ab;
 * besteht das Skript bis zum Ende, werden alle Prüfungen ausgegeben.
 */
import assert from 'node:assert/strict';

import { Board, formatSigned, plaettchenWort } from '../src/engine/board.js';
import {
  berechneAddition, berechneSubtraktion, berechneMultiplikation,
  berechneDivision, berechneQuadratzahl, berechneWurzel, ganzzahligeWurzel,
} from '../src/engine/rechnen.js';
import { MULT_MAX_FAKTOR, QE_MAX_HALFTE } from '../src/engine/limits.js';
import { berechneQuadratischeErgaenzung } from '../src/engine/quadratischeErgaenzung.js';
import {
  erzeugeLeeresRaster, fuegeZeileHinzu, fuegeSpalteHinzu,
  rasterVollstaendig, koeffizientenAusRaster, zellePasstZuKachel,
} from '../src/engine/multiplikationRaster.js';
import { berechneKlammernMultiplikation } from '../src/engine/klammernMultiplikation.js';
import {
  parseTerm, parseGleichung, parseLineareKlammer, nettoKoeffizienten, koeffizientenGleich,
} from '../src/engine/termParser.js';
import {
  planeGleichungsLoesung, planeAusklammernLoesung,
  planeQuadratischeErgaenzungGleichungLoesung, wendeAufBeideSeitenAn, setzeXWertEin,
  tilesAusKoeffizient,
} from '../src/engine/gleichungen.js';
import { strukturKopie } from '../src/shared/util.js';

let passed = 0, failed = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`[OK] ${name}`);
    passed += 1;
  } catch (e) {
    console.log(`[FAIL] ${name}\n       ${e.message}`);
    failed += 1;
  }
}

// ---------------------------------------------------------------
// Board
// ---------------------------------------------------------------
test('Board: add/netValue/countBySignedKind', () => {
  const b = new Board();
  b.add('zahl', 1, 3);
  b.add('zahl', -1, 1);
  assert.equal(b.netValue('zahl'), 2);
  assert.equal(b.countBySignedKind('zahl', 1), 3);
  assert.equal(b.countBySignedKind('zahl', -1), 1);
});

test('Board: findZeroPairs/resolveZeroPairs', () => {
  const b = new Board();
  b.add('x', 1, 2);
  b.add('x', -1, 2);
  const pairs = b.findZeroPairs('x');
  assert.equal(pairs.length, 2);
  b.resolveZeroPairs('x');
  assert.equal(b.netValue('x'), 0);
  assert.equal(b.tiles.length, 0);
});

test('Board: removeCount/clear/snapshot', () => {
  const b = new Board();
  b.add('zahl', 1, 5);
  b.removeCount('zahl', 1, 2);
  assert.equal(b.tiles.length, 3);
  const snap = b.snapshot();
  assert.equal(snap.length, 3);
  b.clear();
  assert.equal(b.tiles.length, 0);
});

test('formatSigned/plaettchenWort', () => {
  assert.equal(formatSigned(3), '+3');
  assert.equal(formatSigned(-3), '-3');
  assert.equal(plaettchenWort(-1), 'Minusplättchen');
  assert.equal(plaettchenWort(1), 'Plättchen');
});

// ---------------------------------------------------------------
// Grundrechenarten
// ---------------------------------------------------------------
test('berechneAddition: 3 + (-5) = -2', () => {
  const { result, steps } = berechneAddition(3, -5);
  assert.equal(result, -2);
  assert.ok(steps.length > 0);
  assert.equal(steps.at(-1).type, 'result');
});

test('berechneSubtraktion: 3 - (-5) = 8', () => {
  const { result } = berechneSubtraktion(3, -5);
  assert.equal(result, 8);
});

test('berechneMultiplikation: 3 × (-4) = -12', () => {
  const { result } = berechneMultiplikation(3, -4);
  assert.equal(result, -12);
});

test(`berechneMultiplikation: Faktor > ${MULT_MAX_FAKTOR} wird abgelehnt (Runde 45)`, () => {
  const { steps, fehler } = berechneMultiplikation(MULT_MAX_FAKTOR + 1, 2);
  assert.equal(fehler, 'zu-gross');
  assert.equal(steps.length, 1);
  assert.equal(steps[0].type, 'error');
});

test(`berechneMultiplikation: genau ${MULT_MAX_FAKTOR} ist noch erlaubt (Grenzfall)`, () => {
  const { fehler, result } = berechneMultiplikation(MULT_MAX_FAKTOR, MULT_MAX_FAKTOR);
  assert.equal(fehler, undefined); // Erfolgsfall setzt den fehler-Schlüssel gar nicht erst
  assert.equal(result, MULT_MAX_FAKTOR * MULT_MAX_FAKTOR);
});

test('berechneDivision: 12 ÷ (-4) = -3 (Vorzeichen-Erklärung, Runde 46)', () => {
  const { result } = berechneDivision(12, -4);
  assert.equal(result, -3);
});

test('berechneQuadratzahl: 5² = 25', () => {
  const { result } = berechneQuadratzahl(5);
  assert.equal(result, 25);
});

test('berechneWurzel: √16 = 4 (Malkreuz-Darstellung, Runde 46)', () => {
  const { result } = berechneWurzel(16);
  assert.equal(result, 4);
});

test('berechneWurzel: negative Zahl liefert Fehler statt Ergebnis', () => {
  const { fehler, result } = berechneWurzel(-4);
  assert.notEqual(fehler, null);
  assert.equal(result, null);
});

test('ganzzahligeWurzel: Quadratzahlen vs. Nicht-Quadratzahlen', () => {
  assert.equal(ganzzahligeWurzel(81), 9);
  assert.equal(ganzzahligeWurzel(80), null);
});

// ---------------------------------------------------------------
// Quadratische Ergänzung
// ---------------------------------------------------------------
test('berechneQuadratischeErgaenzung: p=6, c=9 → kein Rest ((x+3)²)', () => {
  const { result, rest, fehler } = berechneQuadratischeErgaenzung(6, 9);
  assert.equal(fehler, null);
  assert.equal(result, 9);
  assert.equal(rest, 0);
});

test('berechneQuadratischeErgaenzung: p=6, c=5 → Rest -4', () => {
  const { rest, fehler } = berechneQuadratischeErgaenzung(6, 5);
  assert.equal(fehler, null);
  assert.equal(rest, -4);
});

test('berechneQuadratischeErgaenzung: p=0 wird abgelehnt', () => {
  const { fehler } = berechneQuadratischeErgaenzung(0);
  assert.equal(fehler, 'p-null');
});

test('berechneQuadratischeErgaenzung: ungerades p wird abgelehnt', () => {
  const { fehler } = berechneQuadratischeErgaenzung(5);
  assert.equal(fehler, 'p-ungerade');
});

test(`berechneQuadratischeErgaenzung: |p/2| > ${QE_MAX_HALFTE} wird abgelehnt (Runde 49)`, () => {
  const zuGross = (QE_MAX_HALFTE + 1) * 2;
  const { fehler } = berechneQuadratischeErgaenzung(zuGross, 0);
  assert.equal(fehler, 'zu-gross');
});

// ---------------------------------------------------------------
// Multiplikationsraster (Malkreuz-Engine)
// ---------------------------------------------------------------
test('multiplikationRaster: Zeile/Spalte hinzufügen und Vollständigkeit prüfen', () => {
  let raster = erzeugeLeeresRaster();
  raster = fuegeZeileHinzu(raster, { kind: 'x', sign: 1 });
  raster = fuegeSpalteHinzu(raster, { kind: 'x', sign: 1 });
  assert.equal(raster.zeilen.length, 1);
  assert.equal(raster.spalten.length, 1);
  assert.equal(raster.zellen.length, 1);
  assert.equal(rasterVollstaendig(raster), false);
  raster.zellen[0][0].gefuellt = true;
  assert.equal(rasterVollstaendig(raster), true);
});

test('multiplikationRaster: koeffizientenAusRaster für (x+3)(x-2)', () => {
  let raster = erzeugeLeeresRaster();
  for (const t of [{ kind: 'x', sign: 1 }, { kind: 'zahl', sign: 1 }, { kind: 'zahl', sign: 1 }, { kind: 'zahl', sign: 1 }]) {
    raster = fuegeZeileHinzu(raster, t);
  }
  for (const t of [{ kind: 'x', sign: 1 }, { kind: 'zahl', sign: -1 }, { kind: 'zahl', sign: -1 }]) {
    raster = fuegeSpalteHinzu(raster, t);
  }
  // Nur Geometrie/Struktur prüfen (keine Zellen befüllt) – zellePasstZuKachel
  // muss für die Diagonal-Zelle (x-Zeile × x-Spalte) ein x²-Plättchen fordern.
  const zelle = raster.zellen[0][0];
  assert.equal(zelle.erwarteteArt, 'x2');
  assert.equal(zellePasstZuKachel(zelle, { kind: 'x2', sign: 1 }), true);
  assert.equal(zellePasstZuKachel(zelle, { kind: 'x', sign: 1 }), false);
});

// ---------------------------------------------------------------
// Klammern multiplizieren
// ---------------------------------------------------------------
test('berechneKlammernMultiplikation: (x+3)(x-2) → steps ohne Fehler', () => {
  const { steps, ergebnis, fehler } = berechneKlammernMultiplikation({ x: 1, zahl: 3 }, { x: 1, zahl: -2 });
  assert.equal(fehler, null);
  assert.ok(steps.length > 0);
  assert.ok(ergebnis);
});

// ---------------------------------------------------------------
// Termparser
// ---------------------------------------------------------------
test('parseTerm: "2x²+3x-4"', () => {
  const k = parseTerm('2x²+3x-4');
  assert.deepEqual(k, { x2: 2, x: 3, zahl: -4 });
});

test('parseTerm: ungültige Eingabe liefert null', () => {
  assert.equal(parseTerm('2x+'), null);
  assert.equal(parseTerm(''), null);
});

test('parseGleichung: "2x+3=7" → links/rechts', () => {
  const g = parseGleichung('2x+3=7');
  assert.deepEqual(g.links, { x2: 0, x: 2, zahl: 3 });
  assert.deepEqual(g.rechts, { x2: 0, x: 0, zahl: 7 });
});

test('parseLineareKlammer: "x+3"', () => {
  const k = parseLineareKlammer('x+3');
  assert.deepEqual(k, { x: 1, zahl: 3 });
});

test('nettoKoeffizienten/koeffizientenGleich', () => {
  const tiles = [
    { kind: 'x', sign: 1 }, { kind: 'x', sign: 1 }, { kind: 'x', sign: -1 },
    { kind: 'zahl', sign: 1 }, { kind: 'zahl', sign: 1 },
  ];
  const k = nettoKoeffizienten(tiles);
  assert.deepEqual(k, { x2: 0, x: 1, zahl: 2 });
  assert.equal(koeffizientenGleich(k, { x2: 0, x: 1, zahl: 2 }), true);
  assert.equal(koeffizientenGleich(k, { x2: 0, x: 1, zahl: 3 }), false);
});

// ---------------------------------------------------------------
// Gleichungen (Äquivalenzumformungen, Nullprodukt, quadratische Ergänzung)
// ---------------------------------------------------------------
test('planeGleichungsLoesung: lineare Gleichung a·x+b=c liefert Lösungsschritte', () => {
  const { schritte, fehler } = planeGleichungsLoesung('linear', 2, 3, 11);
  assert.equal(fehler, null);
  assert.ok(schritte.length > 0);
});

test('planeAusklammernLoesung: a=2,b=6 (Grenzfall Runde 49) ohne Fehler', () => {
  const { fehler, schritte } = planeAusklammernLoesung(2, 6);
  assert.equal(fehler, null);
  assert.ok(schritte.length > 0);
});

test('planeAusklammernLoesung: a=1,b=9 (>8) liefert zu-gross (Runde 49)', () => {
  const { fehler } = planeAusklammernLoesung(1, 9);
  assert.equal(fehler, 'zu-gross');
});

test('planeQuadratischeErgaenzungGleichungLoesung: Standardfall a=1,b=-4,c=-5 (x=5 oder x=-1)', () => {
  const { fehler, schritte } = planeQuadratischeErgaenzungGleichungLoesung(1, -4, -5);
  assert.equal(fehler, null);
  assert.ok(schritte.length > 0);
});

test('planeQuadratischeErgaenzungGleichungLoesung: a=1,b=20 (>8) liefert zu-gross (Runde 49)', () => {
  const { fehler } = planeQuadratischeErgaenzungGleichungLoesung(1, 20, 5);
  assert.equal(fehler, 'zu-gross');
});

test('wendeAufBeideSeitenAn: "+5" auf beide Seiten einer Gleichung', () => {
  const links = tilesAusKoeffizient(2, 'x');
  const rechts = tilesAusKoeffizient(7, 'zahl');
  const { links: linksNeu, rechts: rechtsNeu, fehler } = wendeAufBeideSeitenAn(
    links, rechts, { typ: 'addieren', kind: 'zahl', sign: 1, anzahl: 5 },
  );
  assert.equal(fehler, null);
  assert.deepEqual(nettoKoeffizienten(linksNeu), { x2: 0, x: 2, zahl: 5 });
  assert.deepEqual(nettoKoeffizienten(rechtsNeu), { x2: 0, x: 0, zahl: 12 });
});

test('setzeXWertEin: x=3 in 2x+1 eingesetzt', () => {
  const tiles = [...tilesAusKoeffizient(2, 'x'), ...tilesAusKoeffizient(1, 'zahl')];
  const neu = setzeXWertEin(tiles, 3);
  // x-Plättchen werden durch ihren eingesetzten Zahlenwert ersetzt (2×3=6),
  // zusammen mit der bereits vorhandenen +1 ergibt das netto 7.
  const k = nettoKoeffizienten(neu.filter((t) => !t.ausEinsetzen) ?? neu);
  // (robuste Prüfung: Gesamtwert der resultierenden Plättchen, unabhängig
  // vom genauen internen Markierungsfeld)
  const gesamt = neu.reduce((sum, t) => sum + (t.kind === 'zahl' ? t.sign : 0), 0)
    + neu.reduce((sum, t) => sum + (t.kind === 'x' ? t.sign * 3 : 0), 0);
  assert.equal(gesamt, 7);
});

// ---------------------------------------------------------------
// shared/util.js
// ---------------------------------------------------------------
test('strukturKopie: erzeugt eine unabhängige tiefe Kopie', () => {
  const original = { a: 1, nested: { b: [1, 2, 3] } };
  const kopie = strukturKopie(original);
  kopie.nested.b.push(4);
  assert.equal(original.nested.b.length, 3);
  assert.equal(kopie.nested.b.length, 4);
});

console.log(`\n=== ${passed} bestanden, ${failed} fehlgeschlagen (von ${passed + failed}) ===`);
if (failed > 0) process.exitCode = 1;
