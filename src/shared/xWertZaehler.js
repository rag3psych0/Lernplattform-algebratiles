/* Runde 24 (Punkt 13): fortlaufender, gemeinsamer Zähler für eindeutige
   id/for-Paare des x-Wert-Einsetzen-UI – ausgelagert, da auf derselben
   Seite mehrere erzeugeFreieFlaeche-/erzeugeGleichungsKette-Instanzen
   gleichzeitig existieren können und sich denselben Zähler teilen müssen. */
let xWertUiZaehler = 0;
export function naechsteXWertUiId(){
  xWertUiZaehler += 1;
  return xWertUiZaehler;
}
