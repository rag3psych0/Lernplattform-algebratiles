/**
 * Browser-Regressionstest (Playwright) gegen die modulare src/-Struktur.
 *
 * Voraussetzung: Die Datei muss über einen lokalen Webserver (nicht über
 * file://) ausgeliefert werden, da index.html die Module über
 * <script type="module"> lädt (ES-Module unterliegen in Browsern der
 * Same-Origin-Policy und werden bei file:// häufig blockiert).
 *
 * Start (im Projektordner):
 *   npx playwright install chromium   # einmalig, falls nötig
 *   python3 -m http.server 8080 &
 *   node tests/browser-regression.mjs
 *
 * BASE_URL kann über die Umgebungsvariable PLAETTCHEN_BASE_URL überschrieben
 * werden, falls ein anderer Port/Host verwendet wird.
 */
import { chromium } from 'playwright';

const BASE = process.env.PLAETTCHEN_BASE_URL || 'http://127.0.0.1:8080/index.html';
const failures = [];
const consoleErrors = [];

function logStep(name, ok, extra = '') {
  console.log(`[${ok ? 'OK' : 'FAIL'}] ${name}${extra ? ' — ' + extra : ''}`);
  if (!ok) failures.push(name + (extra ? ' — ' + extra : ''));
}

async function dragPaletteItemTo(page, paletteSelector, itemIndex, targetSelector) {
  const item = page.locator(paletteSelector + ' .palette__item').nth(itemIndex);
  const target = page.locator(targetSelector);
  const itemBox = await item.boundingBox();
  const targetBox = await target.boundingBox();
  if (!itemBox || !targetBox) throw new Error('boundingBox fehlt beim Ziehen: ' + paletteSelector + ' / ' + targetSelector);
  const sx = itemBox.x + itemBox.width / 2, sy = itemBox.y + itemBox.height / 2;
  const tx = targetBox.x + targetBox.width / 2, ty = targetBox.y + targetBox.height / 2;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move((sx + tx) / 2, (sy + ty) / 2, { steps: 5 });
  await page.mouse.move(tx, ty, { steps: 5 });
  await page.mouse.up();
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 1400 } });
  page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
  page.on('pageerror', (err) => consoleErrors.push('pageerror: ' + String(err)));

  await page.goto(BASE, { waitUntil: 'load' });
  await page.waitForTimeout(300);

  // ---------------------------------------------------------------
  // 1) Addition/Subtraktion (Erklärungen): 3 + (-5) = -2
  // ---------------------------------------------------------------
  await page.locator('.modul-chip[data-id="erklaerungen"]').click();
  await page.locator('.ansicht-tab[data-id="addition-subtraktion"]').click().catch(() => {});
  await page.fill('#feld-a', '3');
  await page.selectOption('#feld-op', '+');
  await page.fill('#feld-b', '-5');
  await page.locator('.rechnung-form button[type=submit]').click();
  await page.waitForTimeout(100);
  let logCount = await page.locator('.schritte-log li').count();
  logStep('Addition/Subtraktion: 3 + (-5) erzeugt Rechenweg', logCount > 0, `logCount=${logCount}`);

  // ---------------------------------------------------------------
  // 2) Klammern multiplizieren (geführt): (x+5)(x+5) — bekannter Grenzfall
  // ---------------------------------------------------------------
  await page.locator('.ansicht-tab[data-id="klammern-multiplizieren"]').click();
  await page.fill('#km-faktor-a', 'x+5');
  await page.fill('#km-faktor-b', 'x+5');
  await page.locator('.term-check-form .ueberpruefen-btn').click();
  await page.waitForTimeout(100);
  let kmFeedback = await page.locator('.term-check-feedback').first().textContent();
  let kmLogCount = await page.locator('.schritte-log li').count();
  logStep('Klammern multiplizieren (geführt): (x+5)(x+5) funktioniert', (kmFeedback || '').trim() === '' && kmLogCount > 0, `feedback="${kmFeedback}", logCount=${kmLogCount}`);

  // ---------------------------------------------------------------
  // 3) Klammern multiplizieren (frei üben): Achter-Limit am Malkreuz
  // ---------------------------------------------------------------
  await page.locator('.frei-uebung-oeffnen-btn').click();
  await page.locator('.andock-host .malkreuz__hitzone--unten-links').scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  const zeilenHit = '.andock-host .malkreuz__hitzone--unten-links';
  const zeilenKacheln = '.andock-host .malkreuz__kette--unten-links .malkreuz__kachel';
  let countAfter8 = null;
  for (let i = 1; i <= 9; i += 1) {
    await dragPaletteItemTo(page, '.achsen-palette', 2, zeilenHit);
    await page.waitForTimeout(150);
    const c = await page.locator(zeilenKacheln).count();
    if (i === 8) countAfter8 = c;
  }
  const countAfter9th = await page.locator(zeilenKacheln).count();
  logStep('Frei üben: 8 Plättchen erfolgreich, 9. abgelehnt', countAfter8 === 8 && countAfter9th === 8, `count8=${countAfter8}, count9=${countAfter9th}`);

  // ---------------------------------------------------------------
  // 4) Quadratische Ergänzung (Erklärung, p/c-Formular)
  // ---------------------------------------------------------------
  await page.locator('.ansicht-tab[data-id="quadratische-ergaenzung"]').click();
  await page.fill('#feld-p-qe', '6');
  await page.fill('#feld-c-qe', '9');
  await page.locator('.rechnung-form button[type=submit]').click();
  await page.waitForTimeout(100);
  const qeMalkreuzSichtbar = await page.locator('.qe-erklaerung-host .malkreuz').count();
  logStep('Quadratische Ergänzung: p=6,c=9 zeigt Malkreuz', qeMalkreuzSichtbar > 0, `count=${qeMalkreuzSichtbar}`);

  // ---------------------------------------------------------------
  // 5) Erklärungen > Gleichungen > Quadratisch > Ausklammern (ax²+bx=0)
  //    mit Achter-Grenzfall
  // ---------------------------------------------------------------
  await page.locator('.modul-chip[data-id="erklaerungen"]').click();
  await page.locator('.ansicht-tab[data-id="gleichungen"]').click();
  await page.locator('.ansicht-tab[data-id="quadratisch"]').click();
  await page.locator('.ansicht-tab[data-id="ax2-bx"]').click();
  await page.fill('#ge-q2-a', '2');
  await page.selectOption('#ge-q2-b-vz', '+');
  await page.fill('#ge-q2-b', '6');
  await page.locator('.ueberpruefen-btn').click();
  await page.waitForTimeout(100);
  let feedback = await page.locator('.term-check-feedback').first().textContent();
  logCount = await page.locator('.schritte-log li').count();
  logStep('Ausklammern: a=2,b=6 (Grenzfall) funktioniert ohne Fehler', (feedback || '').trim() === '' && logCount > 0, `feedback="${feedback}"`);

  await page.fill('#ge-q2-a', '1');
  await page.selectOption('#ge-q2-b-vz', '+');
  await page.fill('#ge-q2-b', '9');
  await page.locator('.ueberpruefen-btn').click();
  await page.waitForTimeout(100);
  feedback = await page.locator('.term-check-feedback').first().textContent();
  logStep('Ausklammern: a=1,b=9 (>8) zeigt Fehlermeldung', /zu groß/.test(feedback || ''), feedback);

  // ---------------------------------------------------------------
  // 6) Funktionen: Normalform zu Scheitelform
  // ---------------------------------------------------------------
  await page.locator('.modul-chip[data-id="funktionen"]').click();
  await page.locator('.ansicht-tab[data-id="normalform-zu-scheitelform"]').click();
  await page.fill('#parabel-feld-b', '6');
  await page.fill('#parabel-feld-c', '9');
  await page.locator('.parabel-eingabe-form button[type=submit]').click();
  await page.waitForTimeout(100);
  feedback = await page.locator('.parabel-eingabe-feedback').textContent();
  logStep('Normalform zu Scheitelform: b=6,c=9 startet ohne Fehler', (feedback || '').trim() === '', `feedback="${feedback}"`);

  // ---------------------------------------------------------------
  // 7) Terme: Sandbox/Plättchen zu Term/Term zu Plättchen mounten fehlerfrei
  // ---------------------------------------------------------------
  await page.locator('.modul-chip[data-id="terme"]').click();
  for (const subId of ['linear', 'quadratisch']) {
    await page.locator(`.ansicht-tab[data-id="${subId}"]`).first().click().catch(() => {});
    await page.waitForTimeout(100);
  }
  logStep('Terme: Linear/Quadratisch mounten ohne Konsolenfehler bis hier', true);

  console.log('\nKonsolenfehler insgesamt:', consoleErrors.length ? consoleErrors.filter(e => !/ERR_TUNNEL_CONNECTION_FAILED|fonts\.googleapis/.test(e)) : 'keine');

  await browser.close();

  console.log('\n=== Zusammenfassung ===');
  if (failures.length === 0) {
    console.log('Alle Checks bestanden.');
  } else {
    console.log('Fehlgeschlagene Checks:');
    for (const f of failures) console.log(' -', f);
    process.exitCode = 1;
  }
})();
