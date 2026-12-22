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
  await page.reload(); await page.waitForSelector('article.plant .count'); await page.clock.runFor(1500);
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
  await page.reload(); await page.waitForSelector('article.plant .count'); await page.clock.runFor(1500);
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


// ---------- Startseite, Verlauf, Grafik ----------
test('Startseite: Karte ist zusammengefasst, der Pflanzencheck-Knopf liegt im sichtbaren Bereich', async (t) => {
  const { page, errors } = await open(t);
  const rows = await cardRows(page);
  assert.deepEqual(rows.map(r => r.split(' | ')[0]), ['Gießen', 'Klima', 'Licht', 'Umgebung']);
  assert.match(rows[0], /in 2 Tagen \| zuletzt vor 4 Tagen · alle 6 Tage/);
  assert.match(rows[3], /Lampe 40 %, 30 cm \| Topf 0,9 l/);
  const box = await page.locator('[data-check]').first().boundingBox();
  const tabs = await page.locator('#tabs').boundingBox();
  assert.ok(box.y + box.height <= tabs.y, 'Knopf vollständig über der Tab-Leiste');
  assert.equal(await page.locator('.fab.show').count(), 0, 'schwebender Knopf verdeckt nichts');
  await page.click('article.plant [data-new=env]');                       // Zeile „Umgebung“ öffnet das Eingabefenster
  await page.waitForSelector('body.sheet-open');
  assert.deepEqual(errors, []);
});

test('Verlauf: Einträge eines Pflanzenchecks stehen in einer aufklappbaren Zeile', async (t) => {
  const { page, errors } = await open(t);
  await page.click('[data-tab=history]');
  const head = page.locator('.grp-head');
  assert.equal(await head.count(), 1);
  assert.match(await head.innerText(), /Pflanzencheck\s+26,5 °C, 45 % · Foto · Notiz/);
  assert.equal(await head.getAttribute('aria-expanded'), 'false');
  await head.click();
  assert.equal(await head.getAttribute('aria-expanded'), 'true');
  assert.equal(await page.locator('.grp-items .row').count(), 3);
  await page.locator('.grp-items .row', { hasText: 'Gut gewachsen' }).click();   // Eintrag in der Gruppe lässt sich öffnen
  await page.waitForSelector('body.sheet-open');
  await page.click('[data-close]');
  await page.click('[data-ftype=note]');                                          // mit Filter: einzelne Einträge
  assert.equal(await page.locator('.grp-head').count(), 0);
  assert.equal(await page.locator('.feed .row').count(), 1);
  assert.deepEqual(errors, []);
});

test('Grafik: Wochen sind antippbar, Messwerte haben Verläufe mit Zielbereich', async (t) => {
  const { page, errors } = await open(t);
  await page.click('[data-tab=chart]');
  const titles = (await texts(page, '.card .card-t')).map(s => s.split(/\s/)[0]);
  assert.deepEqual(titles, ['Gießmenge', 'VPD', 'Licht']);
  await page.locator('.chart .hit[data-week="11"]').click({ force: true });
  assert.match(await page.locator('.card .readout').first().innerText(), /^Woche ab /);
  assert.match(await page.locator('.card .readout').nth(1).innerText(), /Zuletzt: 1,52 kPa .* zu hoch .*Ziel 0,80–1,00/);
  await page.locator('.chart .hit[data-pt="vpd:0:0"]').click({ force: true });
  assert.match(await page.locator('.card .readout').nth(1).innerText(), /^1,63 kPa/);
  assert.ok(await page.locator('.chart .tband').count() >= 2);
  assert.deepEqual(errors, []);
});

// ---------- Pflanzencheck ----------
const C = '.ck:not(.dx)';
const q = (page) => page.innerText(`${C} .ck-q`);
const checkOpen = (page) => page.evaluate(() => document.body.classList.contains('ck-open'));
// Tippt und wartet, bis die nächste Frage (oder das Ende) da ist
async function tap(page, sel) {
  const before = await checkOpen(page) ? await q(page).catch(() => '') : '';
  await page.click(sel);
  await page.waitForFunction((b) => !document.body.classList.contains('ck-open') || (document.querySelector('.ck:not(.dx) .ck-q')?.innerText ?? '') !== b, before).catch(() => {});
}
const startCheck = async (page) => { await page.evaluate(() => document.querySelector('[data-check]').click()); await page.waitForSelector(`${C}.in .ck-q`); };

test('Pflanzencheck an einem Tag ohne Eintrag: 6 Tipps, nichts gespeichert außer dem Datum', async (t) => {
  const { page, errors } = await open(t);
  const n0 = (await readState(page)).entries.length;
  await startCheck(page);                                             // 1
  assert.equal(await q(page), 'Hat sich etwas geändert?');
  await tap(page, `${C} [data-ck=next]`);                             // 2
  assert.equal(await q(page), 'Hast du gegossen?');
  await tap(page, `${C} [data-ck-ans=no]`);                           // 3
  assert.equal(await q(page), 'Hast du etwas gemessen?');
  await tap(page, `${C} [data-ck=next]`);                             // 4
  assert.equal(await q(page), 'Sieht die Pflanze gesund aus?');
  await tap(page, `${C} [data-ck-ans=yes]`);                          // 5
  assert.equal(await q(page), 'Möchtest du ein Foto machen?');
  await tap(page, `${C} [data-ck=next]`);                             // 6: nichts eingetragen, nichts zu melden -> fertig
  assert.equal(await checkOpen(page), false);
  const S = await readState(page);
  assert.equal(S.entries.length, n0);
  assert.equal(S.lastCheck.slice(0, 10), await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }));
  assert.deepEqual(errors, []);
});

test('Pflanzencheck mit Gießen und Klima: 10 Tipps, Einträge gehören zusammen', async (t) => {
  const { page, errors } = await open(t);
  const n0 = (await readState(page)).entries.length;
  await startCheck(page);                                             // 1
  await tap(page, `${C} [data-ck=next]`);                             // 2 nichts geändert
  await tap(page, `${C} [data-ck-ans=yes]`);                          // 3 gegossen
  assert.equal(await q(page), 'Wie viel hast du gegossen?');
  await tap(page, `${C} [data-ck=next]`);                             // 4 Menge wie zuletzt
  await page.click(`${C} [data-ck=sense][data-k=climateOn]`);         // 5 Klima gemessen
  await tap(page, `${C} [data-ck=next]`);                             // 6
  assert.equal(await q(page), 'Wie ist das Klima?');
  await tap(page, `${C} [data-ck=next]`);                             // 7
  await tap(page, `${C} [data-ck-ans=yes]`);                          // 8 gesund
  await tap(page, `${C} [data-ck=next]`);                             // 9 kein Foto, keine Notiz
  assert.equal(await q(page), 'Passt alles?');
  await tap(page, `${C} [data-ck=save]`);                             // 10
  assert.equal(await checkOpen(page), false);
  const added = (await readState(page)).entries.slice(n0);
  assert.deepEqual(added.map(e => e.type).sort(), ['climate', 'water']);
  assert.equal(new Set(added.map(e => e.checkId)).size, 1);
  await page.click('[data-tab=history]');
  assert.match(await page.locator('.grp-head').first().innerText(), /Pflanzencheck\s+0,2 l gegossen · 26,5 °C, 45 %/);
  assert.deepEqual(errors, []);
});

test('Pflanzencheck: Dünger und pH/EC als Zusatz beim Gießen', async (t) => {
  const { page } = await open(t);
  await startCheck(page);
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck-ans=yes]`);
  await page.click(`${C} [data-ck=toggle][data-k=feedOn]`);
  await page.click(`${C} [data-ck=toggle][data-k=measureOn]`);
  await tap(page, `${C} [data-ck=next]`);
  assert.equal(await q(page), 'Welcher Dünger, wie viel?');
  await page.fill(`${C} [name=product]`, 'Bio Grow');
  await tap(page, `${C} [data-ck=next]`);
  assert.equal(await q(page), 'pH und EC');
  await wheelTo(page, C, 'ph', '6,5');
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck=next]`);                             // nichts gemessen (Klima/Licht)
  await tap(page, `${C} [data-ck-ans=yes]`);
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck=save]`);
  const w = (await readState(page)).entries.at(-1);
  assert.equal(w.type, 'water');
  assert.equal(w.data.feed.product, 'Bio Grow');
  assert.equal(w.data.ph, 6.5);
});

test('Pflanzencheck: neue Phase im Schritt „Änderungen“', async (t) => {
  const { page } = await open(t);
  await startCheck(page);
  await page.click(`${C} [data-ck=phase]`);
  await page.waitForSelector('.dlg.in');
  assert.match(await page.innerText('.dlg-head'), /Hat eine neue Phase begonnen\?/);
  await page.click('.dlg .dlg-btn.bold');
  await page.waitForFunction(() => /Neu: Blüte begonnen/.test(document.querySelector('.ck [data-ck=phase]')?.innerText ?? ''));
  assert.equal((await page.innerText(`${C} .ck-foot`)).trim(), 'Weiter');
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck-ans=no]`);
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck-ans=yes]`);
  await tap(page, `${C} [data-ck=next]`);
  assert.match(await page.innerText(`${C} .ck-card.list`), /Phase\s+Blüte begonnen/);
  await tap(page, `${C} [data-ck=save]`);
  const S = await readState(page);
  assert.equal(S.entries.at(-1).data.kind, 'flower');
  await page.waitForFunction(() => /Blütetag/.test(document.querySelector('article.plant .hero')?.innerText ?? ''));
});

test('Pflanzencheck: schlaff und gerade gegossen ergibt in Auswertung und gespeicherter Notiz „Zu trocken“, nicht „Zu viel Wasser“', async (t) => {
  const { page } = await open(t);
  await startCheck(page);
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck-ans=yes]`);
  await tap(page, `${C} [data-ck=next]`);
  await page.click(`${C} [data-ck=sense][data-k=climateOn]`);
  await tap(page, `${C} [data-ck=next]`);
  await wheelTo(page, C, 'temp', '27,5'); await wheelTo(page, C, 'rh', '50');
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck-ans=no]`);
  await page.click(`${C} [data-ck=sym][data-id=droop]`);
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck=next]`);
  const ev = await page.innerText(`${C} .ck-eval`);
  assert.match(ev, /Wahrscheinlich: Zu trocken/);
  assert.doesNotMatch(ev, /Zu viel Wasser/);
  await tap(page, `${C} [data-ck=save]`);
  const note = (await readState(page)).entries.find(e => e.data?.diagnosis)?.note;
  assert.match(note, /Wahrscheinlich: Zu trocken/);
  assert.doesNotMatch(note, /(Wahrscheinlich|Möglich): [^.]*Zu viel Wasser/);
});

test('Pflanzencheck: Zwischenstand übersteht einen Neustart der App', async (t) => {
  const { page } = await open(t);
  await startCheck(page);
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck-ans=yes]`);
  await wheelTo(page, C, 'top', '0,3');
  await tap(page, `${C} [data-ck=next]`);
  assert.equal(await q(page), 'Hast du etwas gemessen?');
  await page.waitForTimeout(300);
  await page.reload();                                                 // App wird beendet und neu gestartet
  await page.waitForSelector(`${C}.in .ck-q`);
  assert.equal(await q(page), 'Hast du etwas gemessen?', 'geht am selben Schritt weiter');
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck-ans=yes]`);
  await tap(page, `${C} [data-ck=next]`);
  assert.match(await page.innerText(`${C} .ck-card.list`), /Gegossen\s+0,4 l/);
  await tap(page, `${C} [data-ck=save]`);
  const S = await readState(page);
  assert.equal(S.entries.at(-1).data.top, 0.3);
  await page.reload(); await page.waitForSelector('article.plant .count');
  assert.equal(await checkOpen(page), false, 'nach dem Speichern ist kein Zwischenstand mehr da');
});

test('Pflanzencheck: „Später fortsetzen“ bietet den Check beim nächsten Mal wieder an', async (t) => {
  const { page } = await open(t);
  await startCheck(page);
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck-ans=yes]`);
  await page.click(`${C} [data-ck=cancel]`);
  await page.waitForSelector('.dlg.in');
  await page.locator('.dlg .dlg-btn', { hasText: 'Später fortsetzen' }).click();
  await page.waitForFunction(() => !document.body.classList.contains('ck-open'));
  assert.match(await page.innerText('.btn-note'), /Angefangener Check/);
  await page.reload(); await page.waitForSelector('article.plant .count');
  assert.equal(await checkOpen(page), false, 'öffnet sich nicht von selbst');
  await page.evaluate(() => document.querySelector('[data-check]').click());
  await page.waitForSelector('.dlg.in');
  assert.match(await page.innerText('.dlg-head'), /Angefangenen Check fortsetzen\?/);
  await page.locator('.dlg .dlg-btn', { hasText: 'Fortsetzen' }).click();
  await page.waitForSelector(`${C}.in .ck-q`);
  assert.equal(await q(page), 'Wie viel hast du gegossen?');
});

test('Pflanzencheck: Speichern scheitert (Speicher voll), danach genau einmal gespeichert', async (t) => {
  const { page } = await open(t);
  const n0 = (await readState(page)).entries.length;
  await startCheck(page);
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck-ans=yes]`);
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck-ans=yes]`);
  await tap(page, `${C} [data-ck=next]`);
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put; window.__full = true;
    IDBObjectStore.prototype.put = function (...a) { if (window.__full && this.name === 'state' && a[1] === 'main') throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); return put.apply(this, a); };
  });
  await page.click(`${C} [data-ck=save]`);
  await page.waitForSelector('.dlg.in');
  assert.match(await page.innerText('.dlg-head'), /Nicht gespeichert/);
  await page.click('.dlg .dlg-btn');
  await page.waitForSelector('.dlg', { state: 'detached' });
  assert.equal(await checkOpen(page), true, 'Check bleibt offen');
  assert.equal(await page.getAttribute(`${C} [data-ck=save]`, 'aria-busy'), null, 'Knopf wieder benutzbar');
  await page.evaluate(() => { window.__full = false; });
  await tap(page, `${C} [data-ck=save]`);
  assert.equal(await checkOpen(page), false);
  assert.equal((await readState(page)).entries.length, n0 + 1, 'genau ein Gieß-Eintrag');
});

test('Pflanzencheck: unlesbares Foto wird gemeldet, nach dem Entfernen ohne Duplikate gespeichert', async (t) => {
  const { page } = await open(t);
  const n0 = (await readState(page)).entries.length;
  await startCheck(page);
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck-ans=yes]`);
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck-ans=yes]`);
  await page.setInputFiles(`${C} input[name=ckphoto]`, { name: 'kaputt.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('kein bild') });
  await page.waitForSelector(`${C} [data-ck=nophoto]`);
  await tap(page, `${C} [data-ck=next]`);
  await page.click(`${C} [data-ck=save]`);
  await page.waitForSelector('.dlg.in');
  assert.match(await page.innerText('.dlg-head'), /Foto nicht lesbar/);
  await page.click('.dlg .dlg-btn');
  await page.waitForFunction(() => document.querySelector('.ck:not(.dx) .ck-q')?.innerText === 'Möchtest du ein Foto machen?');
  await page.click(`${C} [data-ck=nophoto]`);
  await page.waitForSelector(`${C} [data-ck=nophoto]`, { state: 'detached' });
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck=save]`);
  assert.equal(await checkOpen(page), false);
  assert.equal((await readState(page)).entries.length, n0 + 1);
});

test('Update während eines offenen Pflanzenchecks: Eingaben bleiben, neu geladen wird nach dem Speichern', async (t) => {
  const { dir, srv } = await ownCopy(t);
  const { page } = await open(t, { sw: 'allow' }, srv.url);
  let loads = 0; page.on('load', () => loads++);
  await startCheck(page);
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck-ans=yes]`);
  await bumpVersion(dir);
  const v0 = await page.evaluate(() => caches.keys());
  await page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
  await page.waitForFunction((old) => caches.keys().then(k => k.length === 1 && k[0] !== old), v0[0]);
  await page.waitForTimeout(800);
  assert.equal(loads, 0);
  assert.equal(await q(page), 'Wie viel hast du gegossen?');
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck-ans=yes]`);
  await tap(page, `${C} [data-ck=next]`);
  const loaded = page.waitForEvent('load');
  await page.click(`${C} [data-ck=save]`);
  await loaded;
  await page.waitForSelector('article.plant .count');
  assert.equal((await readState(page)).entries.at(-1).type, 'water');
});

// ---------- Klima-Fenster ----------
test('Klima-Fenster bewertet VPD und DLI gleich wie Startseite und Check', async (t) => {
  const { page, errors } = await open(t);
  await page.evaluate(() => document.querySelector('[data-new=climate]').click());
  await page.waitForSelector('body.sheet-open');
  assert.match(await page.innerText('#vpd-live'), /1,52 kPa\s+zu hoch, Ziel 0,80–1,00/);
  assert.equal(await page.locator('#vpd-live .total.warn').count(), 1, 'Wert außerhalb des Ziels ist nicht grün');
  assert.match(await page.innerText('#sheet .sheet-hint'), /Sämling 0,4–0,8, Frühes\/Spätes Wachstum 0,8–1,0, Stretch 0,9–1,1, Hochblüte 1,1–1,3 kPa/);
  assert.equal(await page.innerText('#vpd-targets b'), 'Frühes/Spätes Wachstum 0,8–1,0', 'aktuelle Phase hervorgehoben');
  await wheelTo(page, '#sheet', 'rh', '62');
  assert.match(await page.innerText('#vpd-live'), /0,93 kPa\s+passt, Ziel 0,80–1,00/);
  assert.equal(await page.locator('#vpd-live .total.warn').count(), 0);
  await page.click('#sheet details[data-ppfd] summary');
  assert.match(await page.innerText('#dli-live'), /25,9 mol\/m²\/Tag\s+passt, Ziel 19–29 für „Frühes Wachstum“/);
  assert.deepEqual(errors, []);
});

test('Pflanzencheck: nicht eingetragene Lichtdauer wird als angenommener Wert gezeigt und lässt sich setzen', async (t) => {
  const { page } = await open(t);
  await startCheck(page);
  assert.match(await page.innerText(`${C} [data-ck=env][data-k=hours]`), /Lichtdauer\s+18 h \(angenommen\)/);
  await page.click(`${C} [data-ck=env][data-k=hours]`);
  await wheelTo(page, C, 'env-hours', '20');
  assert.match(await page.innerText(`${C} [data-ck=env][data-k=hours]`), /Lichtdauer\s+20 h$/);
  assert.equal((await page.innerText(`${C} .ck-foot`)).trim(), 'Weiter');
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck-ans=no]`);
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck-ans=yes]`);
  await tap(page, `${C} [data-ck=next]`);
  assert.match(await page.innerText(`${C} .ck-card.list`), /Lichtdauer\s+20 h/);
  await tap(page, `${C} [data-ck=save]`);
  const e = (await readState(page)).entries.at(-1);
  assert.deepEqual([e.type, e.data.param, e.data.to], ['env', 'hours', 20]);
});

test('Pflanzencheck: Ändern aus der Übersicht zeigt nur neu Eingeschaltetes und kehrt zur Übersicht zurück', async (t) => {
  const { page, errors } = await open(t);
  await startCheck(page);
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck-ans=yes]`);
  await tap(page, `${C} [data-ck=next]`);
  await page.click(`${C} [data-ck=sense][data-k=climateOn]`);
  await page.click(`${C} [data-ck=sense][data-k=lightOn]`);
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck=next]`);
  assert.equal(await q(page), 'Wie viel Licht kommt an?');
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck-ans=yes]`);
  await tap(page, `${C} [data-ck=next]`);
  assert.equal(await q(page), 'Passt alles?');
  // Klima ändern: direkt zurück zur Übersicht, nicht noch einmal durch das Licht
  await tap(page, `${C} [data-ck=edit][data-to=climateform]`);
  await wheelTo(page, C, 'rh', '62');
  await tap(page, `${C} [data-ck=next]`);
  assert.equal(await q(page), 'Passt alles?');
  assert.match(await page.innerText(`${C} .ck-card.list`), /Klima\s+26,5 °C, 62 %/);
  // Gießen ändern und Dünger einschalten: das Dünger-Formular kommt, danach wieder die Übersicht
  await tap(page, `${C} [data-ck=edit][data-to=amount]`);
  await page.click(`${C} [data-ck=toggle][data-k=feedOn]`);
  await tap(page, `${C} [data-ck=next]`);
  assert.equal(await q(page), 'Welcher Dünger, wie viel?');
  await tap(page, `${C} [data-ck=next]`);                                  // ohne Produktnamen
  assert.equal(await q(page), 'Passt alles?');
  assert.match(await page.innerText(`${C} .ck-card.list`), /Gegossen\s+0,2 l, Dünger 2 ml\/l/);
  // Dünger wieder ausschalten, dann zurück: der entfallene Schritt wird übersprungen
  await tap(page, `${C} [data-ck=edit][data-to=amount]`);
  await page.click(`${C} [data-ck=toggle][data-k=feedOn]`);
  await tap(page, `${C} [data-ck=next]`);
  assert.equal(await q(page), 'Passt alles?');
  await tap(page, `${C} [data-ck=back]`);
  assert.equal(await q(page), 'Wie viel hast du gegossen?');
  await tap(page, `${C} [data-ck=back]`);
  assert.equal(await q(page), 'Passt alles?');
  await tap(page, `${C} [data-ck=back]`);
  assert.equal(await q(page), 'Wie viel hast du gegossen?', 'das Dünger-Formular gibt es nicht mehr');
  await tap(page, `${C} [data-ck=next]`);
  // Doch etwas aufgefallen: von der Übersicht zurück zur Gesundheit, Auswahl kommt, danach Übersicht
  for (let i = 0; i < 12 && await q(page) !== 'Sieht die Pflanze gesund aus?'; i++) await tap(page, `${C} [data-ck=back]`);
  assert.equal(await q(page), 'Sieht die Pflanze gesund aus?');
  await tap(page, `${C} [data-ck-ans=no]`);
  assert.equal(await q(page), 'Was fällt dir auf?');
  await page.click(`${C} [data-ck=sym][data-id=droop]`);
  await tap(page, `${C} [data-ck=next]`);
  assert.equal(await q(page), 'Passt alles?');
  await tap(page, `${C} [data-ck=save]`);
  const S = await readState(page);
  const w = S.entries.findLast(e => e.type === 'water');
  assert.equal(w.data.feed, null);
  assert.equal(S.entries.findLast(e => e.type === 'climate').data.rh, 62);
  assert.deepEqual(errors, []);
});

test('Pflanzencheck: doppelter Tipp auf den Knopf startet nur einen Check', async (t) => {
  const { page, errors } = await open(t);
  await page.evaluate(() => { const b = document.querySelector('[data-check]'); b.click(); b.click(); });
  await page.waitForSelector(`${C}.in .ck-q`);
  assert.equal(await page.locator('.ck:not(.dx)').count(), 1);
  assert.equal(await q(page), 'Hat sich etwas geändert?');
  assert.deepEqual(errors, []);
});

test('Pflanzencheck: auch das gewählte Foto übersteht einen Neustart und wird mitgespeichert', async (t) => {
  const { page, errors } = await open(t);
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  await startCheck(page);
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck-ans=no]`);
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck-ans=yes]`);
  await page.setInputFiles(`${C} input[name=ckphoto]`, { name: 'pflanze.png', mimeType: 'image/png', buffer: png });
  await page.waitForSelector(`${C} .ck-shot img`);
  await page.waitForTimeout(300);
  await page.reload();
  await page.waitForSelector(`${C}.in .ck-q`);
  assert.equal(await q(page), 'Möchtest du ein Foto machen?');
  assert.equal(await page.locator(`${C} .ck-shot img`).count(), 1, 'Vorschau ist wieder da');
  await tap(page, `${C} [data-ck=next]`);
  assert.match(await page.innerText(`${C} .ck-card.list`), /Foto\s+1 Foto/);
  await tap(page, `${C} [data-ck=save]`);
  const e = (await readState(page)).entries.at(-1);
  assert.equal(e.type, 'photo');
  const stored = await page.evaluate((id) => new Promise(res => {
    const o = indexedDB.open('growlog');
    o.onsuccess = () => {
      const tx = o.result.transaction(['photos', 'state']);
      const out = {};
      tx.objectStore('photos').get(id).onsuccess = (ev) => { out.photo = ev.target.result?.size > 0; };
      tx.objectStore('state').getAllKeys().onsuccess = (ev) => { out.keys = ev.target.result; };
      tx.oncomplete = () => { o.result.close(); res(out); };
    };
  }), e.data.photoId);
  assert.equal(stored.photo, true, 'Foto liegt in der Datenbank');
  assert.deepEqual(stored.keys, ['main'], 'Zwischenstand und sein Foto sind aufgeräumt');
  assert.deepEqual(errors, []);
});

test('Pflanzencheck: Werte des offenen Schritts werden gesichert, wenn die App in den Hintergrund geht', async (t) => {
  const { page } = await open(t);
  await startCheck(page);
  await tap(page, `${C} [data-ck=next]`);
  await tap(page, `${C} [data-ck-ans=yes]`);
  await wheelTo(page, C, 'top', '0,4');                                  // Rad gedreht, noch nicht „Weiter“ getippt
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(300);
  await page.reload();                                                   // iOS hat die App im Hintergrund beendet
  await page.waitForSelector(`${C}.in .ck-q`);
  assert.equal(await q(page), 'Wie viel hast du gegossen?');
  assert.equal(await page.inputValue(`${C} [name=top]`), '0.4');
});

test('Verbindung zur Datenbank verloren (iOS im Hintergrund): wird neu geöffnet, Speichern klappt ohne Meldung', async (t) => {
  const { page, errors } = await open(t);
  const n0 = (await readState(page)).entries.length;
  // Die Verbindung der App verhält sich ab jetzt wie eine getrennte: jeder Zugriff darüber scheitert
  await page.evaluate(() => {
    const orig = IDBDatabase.prototype.transaction; let dead = null; window.__lost = 0;
    IDBDatabase.prototype.transaction = function (...a) {
      dead ??= this;
      if (this === dead) { window.__lost++; throw new DOMException('The database connection is closing.', 'InvalidStateError'); }
      return orig.apply(this, a);
    };
  });
  await page.evaluate(() => document.querySelector('[data-new=note]').click());
  await page.fill('#sheet textarea[name=note]', 'nach dem Hintergrund');
  await page.click('#sheet .save');
  await page.waitForFunction(() => /Notiz hinzugefügt/.test(document.querySelector('.toast')?.textContent ?? ''));
  assert.equal(await page.locator('.dlg').count(), 0, 'keine Fehlermeldung');
  assert.ok(await page.evaluate(() => window.__lost) >= 1, 'der erste Versuch lief über die getrennte Verbindung');
  const S = await page.evaluate(() => new Promise(res => {          // unabhängig von der App nachlesen
    const o = indexedDB.open('growlog');
    o.onsuccess = () => { const g = o.result.transaction('state').objectStore('state').get('main'); g.onsuccess = () => { o.result.close(); res(g.result); }; };
  }));
  assert.equal(S.entries.length, n0 + 1);
  assert.equal(S.entries.filter(e => e.note === 'nach dem Hintergrund').length, 1, 'genau einmal gespeichert');
  assert.deepEqual(errors, []);
});
