import { mountErklaerung } from './additionSubtraktion.js';
import { mountGleichungenErklaerungenBereich } from './gleichungen.js';
import { mountKlammernMultiplizierenErklaerung } from './klammernMultiplizieren.js';
import { mountMultiplikationDivisionErklaerung } from './multiplikationDivision.js';
import { mountQuadratischeErgaenzungErklaerung } from './quadratischeErgaenzung.js';
import { erzeugeBereichsTabs } from '../shared/bereichsTabs.js';

export function mountErklaerungenBereich(container){
  erzeugeBereichsTabs(container, {
    titel: 'Erklärungen',
    eintraege: [
      {id:'addition-subtraktion', titel:'Addition & Subtraktion', mount:mountErklaerung},
      {id:'multiplikation-division', titel:'Multiplikation & Division', mount:mountMultiplikationDivisionErklaerung},
      {id:'klammern-multiplizieren', titel:'Multiplikation von Klammern/Das Malkreuz', mount:mountKlammernMultiplizierenErklaerung},
      {id:'quadratische-ergaenzung', titel:'Quadratische Ergänzung', mount:mountQuadratischeErgaenzungErklaerung},
      {id:'gleichungen', titel:'Gleichungen', mount:mountGleichungenErklaerungenBereich},
    ],
  });
}

