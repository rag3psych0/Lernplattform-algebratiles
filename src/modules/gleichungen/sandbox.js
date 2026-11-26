import { erzeugeGleichungsKette } from '../../shared/gleichungsKette.js';

/* ============================================================
   Ansichten "Gleichungen" (entspricht .../gleichungen/*.js): Sandbox (seit
   Runde 19 die "Gleichungs-Kette" mit Äquivalenzumformungen, siehe oben),
   Plättchen zu Gleichung (ablesen + eintragen unter beiden Flächen, mit
   Zufallsgenerator) und Gleichung zu Plättchen (eintragen über beiden
   Flächen, mit Zufallsgenerator), mit denselben typen/opts wie bei "Terme".
   ============================================================ */
export function mountGleichungenSandbox(container, opts={}){
  container.innerHTML = '';
  container.insertAdjacentHTML('beforeend', `
    <p class="modul-intro">Lege auf beiden Seiten Plättchen aus, um eine Gleichung darzustellen – und forme sie mit "Auf beide Seiten anwenden" äquivalent um.</p>
    <div class="gleichungs-kette-host"></div>
  `);
  erzeugeGleichungsKette(container.querySelector('.gleichungs-kette-host'), { typen: opts.typen });
}

/* Runde 22 (Punkte 13+14): nutzt seither dieselbe UI-Mechanik wie die
   Gleichungen-Sandbox (erzeugeGleichungsKette) statt der abgespeckten
   erzeugeGleichungsSeitenPaar – "+ Neue Zeile darunter" und "Auf beide
   Seiten anwenden" (Äquivalenzumformungskasten) stehen seither auch hier zur
   Verfügung. "Zufällig" und "Überprüfen" beziehen sich auf die ZULETZT
   erzeugte Zeile (die aktuelle Bearbeitungsstufe). */
