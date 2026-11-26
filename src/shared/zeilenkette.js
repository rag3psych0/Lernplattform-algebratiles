export const ZEILENKETTE_KOMPAKT_FAKTOR = 0.55;
export function erzeugeZeilenkette(container, opts={}){
  const { mountZeile, neueZeileLabel = '+ Neue Zeile darunter' } = opts;
  container.innerHTML = '';
  container.classList.add('zeilenkette');
  const zeilen = [];

  function kompaktSchalten(eintrag){
    if(eintrag.kompakt) return;
    eintrag.kompakt = true;
    const rect = eintrag.inhaltEl.getBoundingClientRect();
    eintrag.inhaltEl.style.width = `${rect.width}px`;
    eintrag.inhaltEl.style.height = `${rect.height}px`;
    eintrag.rahmenEl.style.width = `${rect.width * ZEILENKETTE_KOMPAKT_FAKTOR}px`;
    eintrag.rahmenEl.style.height = `${rect.height * ZEILENKETTE_KOMPAKT_FAKTOR}px`;
    eintrag.el.classList.add('zeilenkette__zeile--kompakt');
  }

  function baueZeile(vorherigerZustand, istErste){
    const zeileEl = document.createElement('div');
    zeileEl.className = 'zeilenkette__zeile';
    if(!istErste){
      const gleichEl = document.createElement('span');
      gleichEl.className = 'zeilenkette__gleich';
      gleichEl.textContent = '=';
      gleichEl.setAttribute('aria-hidden', 'true');
      zeileEl.appendChild(gleichEl);
    }
    const rahmenEl = document.createElement('div');
    rahmenEl.className = 'zeilenkette__inhalt-rahmen';
    const inhaltEl = document.createElement('div');
    inhaltEl.className = 'zeilenkette__inhalt';
    rahmenEl.appendChild(inhaltEl);
    zeileEl.appendChild(rahmenEl);

    const toolbarEl = document.createElement('div');
    toolbarEl.className = 'zeilenkette__toolbar';
    const neueZeileBtn = document.createElement('button');
    neueZeileBtn.type = 'button';
    neueZeileBtn.className = 'zeilenkette__neue-zeile-btn';
    neueZeileBtn.textContent = neueZeileLabel;
    toolbarEl.appendChild(neueZeileBtn);
    zeileEl.appendChild(toolbarEl);

    container.appendChild(zeileEl);
    const api = mountZeile(inhaltEl, { istErste, vorherigerZustand: vorherigerZustand ?? null }) ?? {};
    const eintrag = { el: zeileEl, rahmenEl, inhaltEl, api, kompakt: false };

    neueZeileBtn.addEventListener('click', () => {
      kompaktSchalten(eintrag);
      const zustand = typeof api.kopiereZustand === 'function' ? api.kopiereZustand() : null;
      const neuerEintrag = baueZeile(zustand, false);
      zeileEl.after(neuerEintrag.el);
      const idx = zeilen.indexOf(eintrag);
      zeilen.splice(idx + 1, 0, neuerEintrag);
    });
    return eintrag;
  }

  const erste = baueZeile(null, true);
  zeilen.push(erste);
  return { getZeilen: () => zeilen.map((z) => z.api) };
}

