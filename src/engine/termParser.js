/* ============================================================
   Termeingabe-Parser (entspricht src/engine/termParser.js) und
   Vergleichshilfe (entspricht src/shared/termCheck.js) – verwendet von
   "Plättchen zu Term" und "Term zu Plättchen".
   ============================================================ */
export const MUSTER_X2 = /^(\d+)?x(\^2|²)$/i;
export const MUSTER_X = /^(\d+)?x$/i;
export const MUSTER_ZAHL = /^\d+$/;
// Runde 16 ("Klammern bei Termen müssen erkannt werden"): ein Summand kann
// jetzt auch "Vorfaktor·(linearer Term)" ODER "(linearer Term)·(linearer
// Term)" sein (Gruppe 2/3 = Klammer-Inhalt; Klammer-Inhalt selbst bleibt
// linear – kein x², keine verschachtelten Klammern).
export const MUSTER_KLAMMER_SUMMAND = /^(\d+)?[*·]?\(([^()]*)\)(?:[*·]?\(([^()]*)\))?$/;
/** Parst den Inhalt EINER Klammer als linearen Term (nur x/Zahl). */
export function parseLineareKlammer(inhalt){
  const normiert = inhalt.replace(/\s+/g,'').replace(/−/g,'-');
  // Nur ergänzen, wenn noch KEIN Vorzeichen vorhanden ist – sonst entstünde
  // (z. B. bei bereits signiertem Inhalt wie "+x-4") ein doppeltes Vorzeichen
  // und der Vergleich mit "teile.join('')" würde immer scheitern.
  const mitVz = /^[+-]/.test(normiert) ? normiert : `+${normiert}`;
  const teile = mitVz.match(/[+-][^+-]+/g);
  if(!teile || teile.join('') !== mitVz) return null;
  const erg = { x:0, zahl:0 };
  for(const teil of teile){
    const vz = teil[0]==='-' ? -1 : 1;
    const rest = teil.slice(1);
    if(rest==='') return null;
    let t;
    if((t = rest.match(MUSTER_X))) erg.x += vz * (t[1] ? Number(t[1]) : 1);
    else if(MUSTER_ZAHL.test(rest)) erg.zahl += vz * Number(rest);
    else return null;
  }
  return erg;
}
/** Multipliziert zwei lineare Terme aus (FOIL): (ax+b)(cx+d) = ac·x² + (ad+bc)·x + bd. */
export function multipliziereLinear(a, b){
  return { x2: a.x*b.x, x: a.x*b.zahl + a.zahl*b.x, zahl: a.zahl*b.zahl };
}
/** Parst EINEN additiven Summanden (ohne führendes Vorzeichen): Plättchen-Monom ODER Klammer-Form. */
export function parseSummand(summand){
  let treffer;
  if((treffer = summand.match(MUSTER_X2))) return { x2: treffer[1] ? Number(treffer[1]) : 1, x:0, zahl:0 };
  if((treffer = summand.match(MUSTER_X))) return { x2:0, x: treffer[1] ? Number(treffer[1]) : 1, zahl:0 };
  if(MUSTER_ZAHL.test(summand)) return { x2:0, x:0, zahl: Number(summand) };
  if((treffer = summand.match(MUSTER_KLAMMER_SUMMAND))){
    const vorfaktor = treffer[1] ? Number(treffer[1]) : 1;
    const klammerA = parseLineareKlammer(treffer[2]);
    if(!klammerA) return null;
    if(treffer[3] !== undefined){
      const klammerB = parseLineareKlammer(treffer[3]);
      if(!klammerB) return null;
      const produkt = multipliziereLinear(klammerA, klammerB);
      return { x2: vorfaktor*produkt.x2, x: vorfaktor*produkt.x, zahl: vorfaktor*produkt.zahl };
    }
    return { x2:0, x: vorfaktor*klammerA.x, zahl: vorfaktor*klammerA.zahl };
  }
  return null;
}
/** Zerlegt in additive Summanden, aber KLAMMER-TIEF ("+"/"-" innerhalb "(...)" trennt nicht). */
export function zerlegeInSummanden(bereinigt){
  const summanden = [];
  let start = 0, tiefe = 0;
  for(let i=1;i<bereinigt.length;i+=1){
    const c = bereinigt[i];
    if(c==='(') tiefe += 1;
    else if(c===')') tiefe -= 1;
    else if((c==='+'||c==='-') && tiefe===0){ summanden.push(bereinigt.slice(start,i)); start = i; }
  }
  summanden.push(bereinigt.slice(start));
  if(tiefe!==0) return null;
  return summanden;
}

export function parseTerm(eingabe){
  if(typeof eingabe !== 'string') return null;
  let bereinigt = eingabe.trim();
  if(bereinigt === '') return null;
  bereinigt = bereinigt.replace(/\s+/g, '').replace(/−/g, '-');
  if(!/^[+-]/.test(bereinigt)) bereinigt = `+${bereinigt}`;
  const summanden = zerlegeInSummanden(bereinigt);
  if(!summanden || summanden.join('') !== bereinigt) return null;
  const koeffizienten = { x2:0, x:0, zahl:0 };
  for(const summand of summanden){
    const vorzeichen = summand[0]==='-' ? -1 : 1;
    const rest = summand.slice(1);
    if(rest === '') return null;
    const teilErgebnis = parseSummand(rest);
    if(!teilErgebnis) return null;
    koeffizienten.x2 += vorzeichen * teilErgebnis.x2;
    koeffizienten.x += vorzeichen * teilErgebnis.x;
    koeffizienten.zahl += vorzeichen * teilErgebnis.zahl;
  }
  return koeffizienten;
}
export function nettoKoeffizienten(tiles){
  const ergebnis = { x2:0, x:0, zahl:0 };
  for(const tile of tiles) ergebnis[tile.kind] += tile.sign;
  return ergebnis;
}
export function koeffizientenGleich(a, b){
  return a.x2===b.x2 && a.x===b.x && a.zahl===b.zahl;
}

/** Parst eine Gleichungseingabe ("2x² - x + 3 = -x + 5") in zwei
 *  Koeffizienten-Objekte (links/rechts). Erwartet genau ein "=". */
export function parseGleichung(eingabe){
  if(typeof eingabe !== 'string') return null;
  const teile = eingabe.split('=');
  if(teile.length !== 2) return null;
  const links = parseTerm(teile[0]);
  const rechts = parseTerm(teile[1]);
  if(!links || !rechts) return null;
  return { links, rechts };
}
