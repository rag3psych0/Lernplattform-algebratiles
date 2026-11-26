/* ============================================================
   Kern-Engine (entspricht 1:1 src/engine/ im ausgelieferten Code)
   ============================================================ */
export let idCounter = 0;
export function createPlaettchen(kind, sign) {
  idCounter += 1;
  return { id: `p${idCounter}`, kind, sign };
}

export class Board {
  constructor(){ this.tiles = []; }
  add(kind, sign, count = 1){
    const added = [];
    for(let i=0;i<count;i+=1){
      const tile = createPlaettchen(kind, sign);
      this.tiles.push(tile);
      added.push(tile);
    }
    return added;
  }
  countBySignedKind(kind, sign){
    return this.tiles.filter(t => t.kind===kind && t.sign===sign).length;
  }
  netValue(kind){
    return this.countBySignedKind(kind,1) - this.countBySignedKind(kind,-1);
  }
  findZeroPairs(kind){
    const positives = this.tiles.filter(t => t.kind===kind && t.sign===1);
    const negatives = this.tiles.filter(t => t.kind===kind && t.sign===-1);
    const n = Math.min(positives.length, negatives.length);
    const pairs = [];
    for(let i=0;i<n;i+=1) pairs.push([positives[i].id, negatives[i].id]);
    return pairs;
  }
  removeById(id){ this.tiles = this.tiles.filter(t => t.id!==id); }
  resolveZeroPairs(kind){
    const pairs = this.findZeroPairs(kind);
    for(const [posId, negId] of pairs){ this.removeById(posId); this.removeById(negId); }
    return pairs;
  }
  removeCount(kind, sign, count){
    const matching = this.tiles.filter(t => t.kind===kind && t.sign===sign).slice(0, count);
    for(const t of matching) this.removeById(t.id);
    return matching;
  }
  clear(){ this.tiles = []; }
  snapshot(){ return this.tiles.map(t => ({...t})); }
}

export function formatSigned(n){ return n>=0 ? `+${n}` : `${n}`; }

/** Runde 23 (Nutzer-Rückmeldung, Erklärungen zu Addition/Subtraktion): statt der abstrakten "+X"/"-X"-Formelsprache in den Schritt-Texten heißen negative Plättchen dort konkret "Minusplättchen" ("Lege 5 Minusplättchen dazu."), positive bleiben schlicht "Plättchen". */
export function plaettchenWort(sign){ return sign<0 ? 'Minusplättchen' : 'Plättchen'; }

