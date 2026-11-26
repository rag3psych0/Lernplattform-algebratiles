import { mountFunktionModul } from './module.js';

/* ============================================================
   Runde 27 (Punkt 2): "Lineare Funktionen" / "Quadratische Funktionen" –
   bislang deaktivierte Platzhalter-Unterpunkte unter "Funktionen". Beide
   teilen sich dieselbe Struktur (Funktion eingeben/zufällig generieren →
   Term auf die Bearbeitungsfläche → Wertetabelle mit Schieberegler
   ausfüllen → Punkte in ein beschriftetes Koordinatensystem einzeichnen →
   zu einer Geraden/Parabel verbinden), daher ein gemeinsamer Baustein
   `mountFunktionModul`, parametrisiert über `grad` (1=linear, 2=quadratisch).
   ============================================================ */

/** Beschriftetes Koordinatensystem (x/y-Achsen MIT Zahlen) als Inline-SVG –
    im Unterschied zu erzeugeParabelSvgMarkup (Normalform zu Scheitelform,
    ohne Beschriftung) hier mit sichtbaren Achsen-Zahlen, da der Nutzer das
    für die Wertetabelle-Module explizit gefordert hat. `punkte`=[{x,y}];
    wird `funktion` übergeben UND `verbinden` ist true, zeichnet sie
    zusätzlich die Kurve (Gerade bei grad 1, Parabel bei grad 2). */
export function erzeugeBeschrifteteKoordinatenSvg(punkte, { xMin, xMax, yMin, yMax, funktion=null, verbinden=false }){
  const groesse = 260;
  const pad = 22;
  const breiteWert = xMax - xMin;
  const hoeheWert = yMax - yMin;
  const skalaX = (groesse - 2*pad) / breiteWert;
  const skalaY = (groesse - 2*pad) / hoeheWert;
  const svgX = (x) => pad + (x - xMin) * skalaX;
  const svgY = (y) => groesse - pad - (y - yMin) * skalaY;
  const nullX = svgX(Math.min(Math.max(0, xMin), xMax));
  const nullY = svgY(Math.min(Math.max(0, yMin), yMax));

  const tickXMarkup = [];
  for(let x=Math.ceil(xMin); x<=Math.floor(xMax); x+=1){
    if(x===0) continue;
    const px = svgX(x);
    tickXMarkup.push(`<line x1="${px.toFixed(1)}" y1="${(nullY-3).toFixed(1)}" x2="${px.toFixed(1)}" y2="${(nullY+3).toFixed(1)}" class="koordsys-svg__tick" />`);
    tickXMarkup.push(`<text x="${px.toFixed(1)}" y="${(nullY+14).toFixed(1)}" class="koordsys-svg__zahl" text-anchor="middle">${x}</text>`);
  }
  const tickYMarkup = [];
  for(let y=Math.ceil(yMin); y<=Math.floor(yMax); y+=1){
    if(y===0) continue;
    const py = svgY(y);
    tickYMarkup.push(`<line x1="${(nullX-3).toFixed(1)}" y1="${py.toFixed(1)}" x2="${(nullX+3).toFixed(1)}" y2="${py.toFixed(1)}" class="koordsys-svg__tick" />`);
    tickYMarkup.push(`<text x="${(nullX-6).toFixed(1)}" y="${(py+3).toFixed(1)}" class="koordsys-svg__zahl" text-anchor="end">${y}</text>`);
  }

  let kurveMarkup = '';
  if(verbinden && funktion){
    const schritte = 60;
    const kpunkte = [];
    for(let i=0;i<=schritte;i+=1){
      const x = xMin + (i/schritte)*breiteWert;
      const y = funktion(x);
      if(y>=yMin-0.001 && y<=yMax+0.001) kpunkte.push(`${svgX(x).toFixed(1)},${svgY(y).toFixed(1)}`);
    }
    if(kpunkte.length>1) kurveMarkup = `<path d="M ${kpunkte.join(' L ')}" class="koordsys-svg__kurve" />`;
  }

  const punkteMarkup = punkte.map((p) => `<circle cx="${svgX(p.x).toFixed(1)}" cy="${svgY(p.y).toFixed(1)}" r="4" class="koordsys-svg__punkt" />`).join('');

  return `
    <svg class="koordsys-svg" viewBox="0 0 ${groesse} ${groesse}" width="${groesse}" height="${groesse}" role="img" aria-label="Koordinatensystem mit den eingezeichneten Punkten">
      <line x1="${pad}" y1="${nullY.toFixed(1)}" x2="${groesse-pad}" y2="${nullY.toFixed(1)}" class="koordsys-svg__achse" />
      <line x1="${nullX.toFixed(1)}" y1="${pad}" x2="${nullX.toFixed(1)}" y2="${groesse-pad}" class="koordsys-svg__achse" />
      <text x="${groesse-pad}" y="${(nullY-6).toFixed(1)}" class="koordsys-svg__achsenlabel" text-anchor="end">x</text>
      <text x="${(nullX+6).toFixed(1)}" y="${pad+8}" class="koordsys-svg__achsenlabel">y</text>
      ${tickXMarkup.join('')}
      ${tickYMarkup.join('')}
      ${kurveMarkup}
      ${punkteMarkup}
    </svg>
  `;
}

