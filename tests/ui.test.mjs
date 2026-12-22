// Oberflächentests im echten Browser (Chromium über Playwright), iPhone-Größe.
// Lokal: npm install && npx playwright install chromium && npm run test:ui
import { test as nodeTest, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { ROOT, startServer, launch, openApp, readState, wheelTo } from './helpers.mjs';

const test = (name, fn) => nodeTest(name, { timeout: 90_000 }, fn);
let browser, server;
before(async () => { browser = await launch(); server = await startServer(); });
after(async () => { await browser?.close(); await server?.close(); });

// Öffnet die App; der Browser-Kontext wird nach dem Test geschlossen, auch wenn er fehlschlägt
async function open(t, opts = {}, url = server.url) {
  const app = await openApp(browser, url, opts);
  t.after(() => app.context.close());
  return app;
}
const cardRows = (page) => page.$$eval('article.plant .field', els => els.map(e => e.innerText.replace(/\s*\n\s*/g, ' | ')));
const texts = (page, sel) => page.$$eval(sel, els => els.map(e => e.innerText.trim()));
// Tageszahl der Karte (Zielwert, unabhängig von der Zähl-Animation)
const dayCount = (page) => page.getAttribute('.count .n', 'data-count');
// Langer Druck mit der Maus (wie ein Finger, der liegen bleibt)
async function longPress(page, locator) {
  await locator.scrollIntoViewIfNeeded();
  const b = await locator.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down(); await page.waitForTimeout(650); await page.mouse.up();
}

// ---------- Start ----------
test('leere App startet ohne Fehler und zeigt den Einstieg', async (t) => {
  const { page, errors } = await open(t, { seed: false });
  await page.waitForSelector('article.plant');
  assert.match(await page.innerText('article.plant'), /Meilenstein/);
  assert.deepEqual(errors, []);
});

test('Startseite mit Daten: Tageszahl, Status und keine Fehler', async (t) => {
  const { page, errors } = await open(t);
  assert.equal(await dayCount(page), '10');
  assert.match(await page.innerText('.stage-line'), /Frühes Wachstum/);
  assert.deepEqual(errors, []);
});

// ---------- Fehler und Risiken ----------
test('nächster Tag: Anzeige frischt sich beim Zurückkehren auf', async (t) => {
  const { page } = await open(t);
  await page.clock.install({ time: new Date() });
  await page.reload(); await page.clock.runFor(1500);
  assert.equal(await dayCount(page), '10');
  await page.clock.fastForward('26:00:00');               // App bleibt über Nacht offen
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.clock.runFor(1500);
  assert.equal(await dayCount(page), '11', 'Tageszahl zählt weiter');
  const today = await page.evaluate(() => new Date().toLocaleDateString('de-AT', { day: 'numeric', month: 'long' }));
  assert.equal(await page.innerText('.hdr h1'), today, 'Datum stimmt');
});

test('nächster Tag bei offenem Eingabefenster: aufgefrischt wird erst nach dem Schließen', async (t) => {
  const { page } = await open(t);
  await page.clock.install({ time: new Date() });
  await page.reload(); await page.clock.runFor(1500);
  await page.evaluate(() => document.querySelector('[data-new=note]').click()); await page.clock.runFor(600);
  await page.fill('#sheet textarea[name=note]', 'angefangen');
  await page.clock.fastForward('26:00:00');
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await page.clock.runFor(500);
  assert.equal(await page.inputValue('#sheet textarea[name=note]'), 'angefangen', 'Eingabe bleibt stehen');
  await page.evaluate(() => document.querySelector('[data-close]').click()); await page.clock.runFor(1500);
  assert.equal(await dayCount(page), '11');
});

test('Speichern schlägt fehl (Speicher voll): Meldung, kein Scheineintrag, kein Duplikat beim zweiten Versuch', async (t) => {
  const { page } = await open(t);
  const n0 = (await readState(page)).entries.length;
  // Schreiben in die Datenbank scheitert wie bei vollem Speicher
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put; window.__full = true;
    IDBObjectStore.prototype.put = function (...a) { if (window.__full && this.name === 'state') throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); return put.apply(this, a); };
  });
  await page.evaluate(() => document.querySelector('[data-new=note]').click());
  await page.fill('#sheet textarea[name=note]', 'Heute umgetopft');
  await page.click('#sheet .save');
  await page.waitForSelector('.dlg.in');
  assert.match(await page.innerText('.dlg-head'), /Nicht gespeichert/);
  assert.match(await page.innerText('.dlg-head'), /Speicher voll/);
  await page.click('.dlg .dlg-btn');
  assert.ok(await page.evaluate(() => document.body.classList.contains('sheet-open')), 'Fenster bleibt offen, Eingabe steht noch da');
  assert.equal(await page.inputValue('#sheet textarea[name=note]'), 'Heute umgetopft');
  assert.equal((await readState(page)).entries.length, n0);
  // Speicher wieder frei: zweiter Versuch speichert genau einmal
  await page.evaluate(() => { window.__full = false; });
  await page.waitForSelector('.dlg', { state: 'detached' });
  await page.click('#sheet .save');
  await page.waitForSelector('.toast');
  const S = await readState(page);
  assert.equal(S.entries.filter(e => e.note === 'Heute umgetopft').length, 1);
  await page.click('[data-tab=history]');
  assert.equal(await page.locator('.feed .row', { hasText: 'Heute umgetopft' }).count(), 1);
});

test('unlesbares Foto im Eingabefenster: Meldung statt stillem Abbruch', async (t) => {
  const { page } = await open(t);
  await page.evaluate(() => document.querySelector('[data-new=photo]').click());
  await page.setInputFiles('#sheet input[name=photo]', { name: 'kaputt.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('kein bild') });
  await page.click('#sheet .save');
  await page.waitForSelector('.dlg.in');
  assert.match(await page.innerText('.dlg-head'), /Foto nicht lesbar/);
});

test('dauerhafter Speicher wird beim Start angefordert', async (t) => {
  const { page } = await open(t, { init: () => { window.__persist = 0; const s = navigator.storage; if (s) { const orig = s.persist?.bind(s); s.persist = async () => { window.__persist++; return orig ? orig() : false; }; } } });
  await page.waitForFunction(() => window.__persist > 0);
});

test('Sicherung: Export merkt sich das Datum', async (t) => {
  const { page } = await open(t);
  await page.click('[data-tab=more]');
  assert.match(await page.innerText('#view'), /Letzte Sicherung\s*noch nie/);
  const dl = page.waitForEvent('download');
  await page.click('[data-export]');
  await dl;
  await page.waitForFunction(() => /Letzte Sicherung\s*heute/.test(document.querySelector('#view').innerText));
  assert.ok((await readState(page)).lastBackup);
});

// ---------- Update und Start über den Service Worker (eigene Kopie der App, damit die Version geändert werden kann) ----------
async function ownCopy(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'growlog-'));
  await cp(ROOT, dir, { recursive: true, filter: (src) => !/node_modules|\.git|tests|test-results/.test(path.relative(ROOT, src)) });
  const srv = await startServer(dir);
  t.after(async () => { await srv.close(); await rm(dir, { recursive: true, force: true }); });
  return { dir, srv };
}
const bumpVersion = async (dir) => { const f = path.join(dir, 'sw.js'); const s = await readFile(f, 'utf8'); await writeFile(f, s.replace(/growlog-v(\d+)/, (_, n) => `growlog-v${+n + 1}`)); };

test('Update während eines offenen Eingabefensters: neu geladen wird erst nach dem Schließen', async (t) => {
  const { dir, srv } = await ownCopy(t);
  const { page } = await open(t, { sw: 'allow' }, srv.url);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  let loads = 0; page.on('load', () => loads++);
  await page.evaluate(() => document.querySelector('[data-new=note]').click());
  await page.fill('#sheet textarea[name=note]', 'nicht verlieren');
  await bumpVersion(dir);
  const v0 = await page.evaluate(() => caches.keys());
  await page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));   // wie beim Zurückkehren aus dem Hintergrund
  await page.waitForFunction((old) => caches.keys().then(k => k.length === 1 && k[0] !== old), v0[0]);
  await page.waitForTimeout(800);
  assert.equal(loads, 0, 'kein Neuladen, solange das Fenster offen ist');
  assert.equal(await page.inputValue('#sheet textarea[name=note]'), 'nicht verlieren');
  await page.click('#sheet .save');
  await page.waitForEvent('load');                                                     // jetzt wird das Update nachgeholt
  await page.waitForSelector('article.plant .count');
  assert.equal((await readState(page)).entries.filter(e => e.note === 'nicht verlieren').length, 1);
});

test('schlechter Empfang: die App startet trotzdem schnell aus dem Cache', async (t) => {
  const { srv } = await ownCopy(t);
  const { page } = await open(t, { sw: 'allow' }, srv.url);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await page.goto('about:blank');
  srv.opts.delay = 8000;                                                               // jede Netzantwort braucht 8 s
  const t0 = Date.now();
  await page.goto(srv.url, { waitUntil: 'commit' });
  await page.waitForSelector('article.plant .count');
  const secs = (Date.now() - t0) / 1000;
  assert.ok(secs < 4.5, `Start dauerte ${secs.toFixed(1)} s`);
  srv.opts.delay = 0;
});

// ---------- Kleinigkeiten ----------
test('Tipp auf eine Zahl im Rad stellt den Wert und wirft keinen Fehler', async (t) => {
  const { page, errors } = await open(t);
  await page.evaluate(() => document.querySelector('[data-new=climate]').click());
  await wheelTo(page, '#sheet', 'temp', '27,0');
  assert.equal(await page.inputValue('#sheet [name=temp]'), '27');
  assert.deepEqual(errors, []);
});

test('Sonderzeichen in Notizen erscheinen in Menü und Meldung unverändert', async (t) => {
  const { page } = await open(t);
  await page.evaluate(() => document.querySelector('[data-new=water]').click());
  await page.fill('#sheet textarea[name=note]', 'pH & EC "ok"');
  await page.click('#sheet .save'); await page.waitForSelector('.toast');
  await page.evaluate(() => document.querySelector('[data-new=note]').click());
  await page.fill('#sheet textarea[name=note]', 'Tom\'s Dünger & <neu>');
  await page.click('#sheet .save');
  await page.waitForFunction(() => /Notiz hinzugefügt/.test(document.querySelector('.toast')?.textContent ?? ''));
  await page.click('[data-tab=history]');
  const row = page.locator('.feed .row', { hasText: 'Tom\'s Dünger' }).first();
  await longPress(page, row);
  await page.waitForSelector('.dlg.in');
  assert.equal(await page.innerText('.dlg-head b'), 'Tom\'s Dünger & <neu>');
  await page.click('.dlg-btn.destructive');
  await page.waitForFunction(() => /gelöscht/.test(document.querySelector('.toast')?.textContent ?? ''));
  assert.match(await page.innerText('.toast'), /^Notiz gelöscht/);
});

test('Zeitpunkt lässt sich nicht in die Zukunft legen', async (t) => {
  const { page } = await open(t);
  await page.evaluate(() => document.querySelector('[data-new=note]').click());
  const max = await page.getAttribute('#sheet input[name=ts]', 'max');
  assert.match(max, /^\d{4}-\d{2}-\d{2}T23:59$/);
});

