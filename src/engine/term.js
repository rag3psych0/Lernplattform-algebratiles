export const TERM_REIHENFOLGE = ['x2', 'x', 'zahl'];
export const TERM_SYMBOL = { x2:'x²', x:'x', zahl:'' };
export function termAusBoard(tiles){
  const teile = [];
  for(const kind of TERM_REIHENFOLGE){
    const positiv = tiles.filter(t => t.kind===kind && t.sign===1).length;
    const negativ = tiles.filter(t => t.kind===kind && t.sign===-1).length;
    if(positiv>0) teile.push(formatiereTermTeil(1, positiv, kind));
    if(negativ>0) teile.push(formatiereTermTeil(-1, negativ, kind));
  }
  return teile.length>0 ? teile.join(' ') : '0';
}
export function formatiereTermTeil(sign, anzahl, kind){
  const zeichen = sign>0 ? '+' : '−';
  if(kind==='zahl') return `${zeichen}${anzahl}`;
  const koeffizient = anzahl>1 ? String(anzahl) : '';
  return `${zeichen}${koeffizient}${TERM_SYMBOL[kind]}`;
}

/** Geometrie: liegt ein Plättchen nah genug an seinem Gegenstück? */
