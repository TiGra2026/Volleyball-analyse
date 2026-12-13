import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { startServer } from './server.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright'); }

const shots = process.env.SHOTS;
const srv = await startServer(8099);
const browser = await pw.chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, acceptDownloads: true });
const page = await ctx.newPage();
page.on('dialog', (d) => d.accept());
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const shot = (n) => shots && page.screenshot({ path: `${shots}/${n}.png`, fullPage: true });
const step = (s) => console.log('·', s);

try {
  await page.goto('http://localhost:8099/');
  await page.waitForURL(/#\/kader/);
  for (const [nr, name] of [[7, 'Lena'], [5, 'Tom']]) {
    await page.getByLabel('Rückennummer').fill(String(nr));
    await page.getByLabel('Name', { exact: true }).fill(name);
    await page.getByRole('button', { name: 'Hinzufügen' }).click();
  }
  await shot('1-kader');
  step('Kader angelegt');

  await page.getByRole('link', { name: 'Neues Spiel' }).click();
  await page.getByLabel('Gegner').fill('TSV Test');
  await page.getByRole('button', { name: 'Spiel starten' }).click();
  await page.waitForURL(/#\/live\//);

  const lena = () => page.getByRole('button', { name: /Lena/ });
  for (let i = 0; i < 25; i++) {
    await lena().click();
    await page.getByRole('button', { name: /^\+ Punkt/ }).click();
  }
  await shot('2-live-satzende');
  await page.getByRole('button', { name: 'Satz beenden' }).click();
  step('Satz 1 beendet');

  await lena().click();
  await page.getByRole('button', { name: /^– Fehler/ }).click();
  await page.getByRole('button', { name: 'Aufschlag', exact: true }).click();
  await page.getByRole('button', { name: /Gegnerfehler/ }).click();
  assert.match(await page.locator('.score').innerText(), /1 : 1/);
  await shot('3-live');

  await page.reload();
  assert.match(await page.locator('.score').innerText(), /1 : 1/, 'Stand nach Reload');
  assert.match(await page.locator('.scorebar').innerText(), /SATZ 2/);
  step('Reload mitten im Spiel: Stand erhalten');

  // Rückgängig über Satzgrenze
  await page.getByRole('button', { name: /Rückgängig/ }).click();
  await page.getByRole('button', { name: /Rückgängig/ }).click();
  await page.getByRole('button', { name: /Rückgängig/ }).click();
  assert.match(await page.locator('.score').innerText(), /25 : 0/);
  step('Undo über Satzgrenze ok');
  // wieder herstellen: Satz beenden, Fehler, Gegnerfehler
  await page.getByRole('button', { name: 'Satz beenden' }).click();
  await lena().click();
  await page.getByRole('button', { name: /^– Fehler/ }).click();
  await page.getByRole('button', { name: 'Aufschlag', exact: true }).click();
  await page.getByRole('button', { name: /Gegnerfehler/ }).click();

  await page.getByRole('button', { name: /Menü/ }).click();
  await page.getByRole('button', { name: 'Spiel beenden' }).click();
  await page.waitForURL(/#\/auswertung\//);
  await page.getByRole('table').first().waitFor();
  const row = await page.locator('tbody tr').first().innerText();
  assert.match(row, /Lena/);
  assert.match(row.replace(/\s+/g, ' '), /25 1 \+24/);
  await shot('4-auswertung');
  step('Auswertung: Lena 25 / 1 / +24');

  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Bericht (Bild)' }).first().click()]);
  assert.match(dl.suggestedFilename(), /^Bericht_Lena.*\.png$/);
  step('Spieler-Bericht als PNG: ' + dl.suggestedFilename());

  await page.getByRole('link', { name: 'Saison' }).click();
  await page.getByRole('button', { name: /Lena/ }).click();
  await shot('5-saison');

  await page.getByRole('link', { name: 'Sicherung' }).click();
  const [bk] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Sicherung erstellen' }).click()]);
  assert.match(bk.suggestedFilename(), /^volleyball-sicherung-.*\.json$/);
  step('Sicherung erstellt');

  await page.evaluate(() => navigator.serviceWorker.ready);
  await ctx.setOffline(true);
  await page.goto('http://localhost:8099/#/saison');
  await page.reload();
  await page.getByRole('heading', { name: 'Saison', exact: true }).waitFor();
  await page.getByText('TSV Test').first().waitFor();
  step('Offline neu geladen: App und Daten da');

  assert.deepEqual(errors, [], 'JS-Fehler im Browser');
  console.log('E2E OK');
} catch (e) {
  await shot('fehler');
  console.error('E2E FEHLER:', e.message, errors);
  process.exitCode = 1;
} finally {
  await browser.close();
  srv.close();
}
