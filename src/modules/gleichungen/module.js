import { mountGleichungZuPlaettchen } from './gleichungZuPlaettchen.js';
import { mountPlaettchenZuGleichung } from './plaettchenZuGleichung.js';
import { mountGleichungenSandbox } from './sandbox.js';
import { erzeugeBereichsTabs } from '../../shared/bereichsTabs.js';
import { TYPEN_OHNE_QUADRAT } from '../../shared/palette.js';

export function mountGleichungenUebungsAnsichten(container, opts={}){
  container.innerHTML = '';
  container.insertAdjacentHTML('beforeend', `
    <div class="ansicht-tabs" role="tablist"></div>
    <div class="ansicht-inhalt"></div>
  `);
  const ANSICHTEN = [
    {id:'sandbox', titel:'Sandbox', mount:(el)=>mountGleichungenSandbox(el, opts)},
    {id:'plaettchen-zu-gleichung', titel:'Plättchen zu Gleichung', mount:(el)=>mountPlaettchenZuGleichung(el, opts)},
    {id:'gleichung-zu-plaettchen', titel:'Gleichung zu Plättchen', mount:(el)=>mountGleichungZuPlaettchen(el, opts)},
  ];
  const tabsEl = container.querySelector('.ansicht-tabs');
  const inhaltEl = container.querySelector('.ansicht-inhalt');
  function zeigeAnsicht(ansicht){
    tabsEl.querySelectorAll('.ansicht-tab').forEach(btn => {
      const aktiv = btn.dataset.id===ansicht.id;
      btn.classList.toggle('ansicht-tab--aktiv', aktiv);
      btn.setAttribute('aria-selected', String(aktiv));
    });
    ansicht.mount(inhaltEl);
  }
  for(const ansicht of ANSICHTEN){
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ansicht-tab';
    btn.dataset.id = ansicht.id;
    btn.setAttribute('role','tab');
    btn.textContent = ansicht.titel;
    btn.addEventListener('click', () => zeigeAnsicht(ansicht));
    tabsEl.appendChild(btn);
  }
  zeigeAnsicht(ANSICHTEN[0]);
}

/* ============================================================
   Bereich "Gleichungen" (entspricht .../gleichungen/module.js): dieselbe
   Struktur wie "Terme" (Linear/Quadratisch → Sandbox/Plättchen zu
   Gleichung/Gleichung zu Plättchen), aber mit zwei Seiten statt einer.
   ============================================================ */
export function mountGleichungenBereich(container){
  erzeugeBereichsTabs(container, {
    titel: 'Gleichungen',
    eintraege: [
      {id:'linear', titel:'Linear', mount:(el)=>mountGleichungenUebungsAnsichten(el, {typen:TYPEN_OHNE_QUADRAT})},
      {id:'quadratisch', titel:'Quadratisch', mount:(el)=>mountGleichungenUebungsAnsichten(el, {})},
    ],
  });
}

