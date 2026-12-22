// Gemeinsame Helfer für die Oberflächentests: kleiner Dateiserver, Browser-Start, Testdaten.
import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };

// Liefert die App aus `root`. `opts.delay` (ms) verzögert jede Antwort und simuliert schlechten Empfang.
export async function startServer(root = ROOT) {
  const opts = { delay: 0, root };
  const server = http.createServer(async (req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(opts.root, p);
    if (!file.startsWith(opts.root)) { res.writeHead(403).end(); return; }
    try {
      const body = await readFile(file);
      if (opts.delay) await new Promise(r => setTimeout(r, opts.delay));
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'max-age=600' }).end(body);
    } catch { res.writeHead(404).end('nicht gefunden'); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${server.address().port}/`, opts, close: () => new Promise(r => { server.closeAllConnections?.(); server.close(r); }) };
}

export const launch = () => chromium.launch();

// Realistischer Stand: eine Pflanze am 10. Tag der Vegetation, Gießen alle 6 Tage (zuletzt vor 4 Tagen),
// ein Klima-Eintrag und ein kompletter Pflanzencheck mit Foto vor 2 Tagen. Läuft im Browser.
export const SEED = async () => {
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const ago = (days, h = 18, m = 30) => { const d = new Date(); d.setDate(d.getDate() - days); d.setHours(h, m, 0, 0); return iso(d); };
  const run = { id: 'r1', startedAt: ago(36), endedAt: null };
  const plants = [
    { id: 'p1', runId: 'r1', name: 'Testpflanze', active: true, start: { light: 30, pot: 0.9, lamp: 30, hours: null } },
    { id: 'p2', runId: 'r1', name: 'Pflanze 2', active: false, start: { light: null, pot: null, lamp: null, hours: null } },
  ];
  const E = []; let i = 0;
  const add = (ts, type, data, note = null, checkId) => E.push({ id: `e${i++}`, runId: 'r1', ts, plantIds: ['p1'], type, data, note, ...(checkId ? { checkId } : {}) });
  add(ago(36, 10), 'milestone', { kind: 'seed' });
  add(ago(33, 9), 'milestone', { kind: 'germ' });
  add(ago(9, 9), 'milestone', { kind: 'veg' });
  for (const d of [22, 16, 10, 4]) add(ago(d, 19, 0), 'water', { top: 0.1, bottom: 0.1, feed: null });
  add(ago(12, 20), 'env', { param: 'light', to: 40, from: { p1: 30 } });
  add(ago(6, 18), 'climate', { temp: 27, rh: 43, ppfd: 400 });
  const photo = await new Promise(res => {
    const c = document.createElement('canvas'); c.width = 600; c.height = 800;
    const x = c.getContext('2d'); x.fillStyle = '#1d2a20'; x.fillRect(0, 0, 600, 800); x.fillStyle = '#3fae5a'; x.fillRect(200, 200, 200, 400);
    c.toBlob(res, 'image/jpeg', .8);
  });
  const t = ago(2, 17, 45);
  add(t, 'climate', { temp: 26.5, rh: 45, ppfd: 400 }, null, 'c2');
  add(t, 'photo', { photoId: 'ph1' }, null, 'c2');
  add(t, 'note', {}, 'Gut gewachsen', 'c2');
  const S = { version: 1, currentRunId: 'r1', runs: [run], plants, entries: E, lastCheck: t, settings: { leafOffset: 2 } };
  await new Promise(res => {
    const r = indexedDB.open('growlog', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('state'); r.result.createObjectStore('photos'); };
    r.onsuccess = () => {
      const tx = r.result.transaction(['state', 'photos'], 'readwrite');
      tx.objectStore('state').put(S, 'main'); tx.objectStore('photos').put(photo, 'ph1');
      tx.oncomplete = () => { r.result.close(); res(); };
    };
  });
};

// Gespeicherten Stand direkt aus der Datenbank lesen (unabhängig von der App)
export const readState = (page) => page.evaluate(() => new Promise(res => {
  const q = indexedDB.open('growlog');
  q.onsuccess = () => { const g = q.result.transaction('state').objectStore('state').get('main'); g.onsuccess = () => { q.result.close(); res(g.result); }; };
}));

// App in frischem Browser-Kontext öffnen (iPhone-Größe). Sammelt Fehler der Seite in `errors`.
export async function openApp(browser, url, { seed = true, scheme = 'light', sw = 'block', init = null, viewport = { width: 393, height: 852 } } = {}) {
  const context = await browser.newContext({ viewport, colorScheme: scheme, serviceWorkers: sw, locale: 'de-AT' });
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message ?? e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url);
  await page.waitForSelector('#tabs .tab');
  if (sw === 'allow') await waitControlled(page);   // erst wenn der Service Worker die Seite steuert, sonst lädt die App mitten im Test neu
  if (seed) { await page.evaluate(SEED); await page.reload(); await page.waitForSelector('article.plant .count'); }
  return { context, page, errors };
}

// Wartet, bis der Service Worker installiert ist und die Seite steuert. Beim ersten Start lädt die App dafür einmal
// von selbst neu; hat der Service Worker die Seite verpasst (sie wurde gerade geladen), hilft ein weiterer Aufruf.
export async function waitControlled(page) {
  const deadline = Date.now() + 25_000;
  for (let i = 1; Date.now() < deadline; i++) {
    try {
      await page.evaluate(() => navigator.serviceWorker.ready.then(() => null));
      if (await page.evaluate(() => !!navigator.serviceWorker.controller)) break;
      if (i % 6 === 0) await page.reload(); else await page.waitForTimeout(250);
    } catch { await page.waitForLoadState('load').catch(() => {}); }   // die App hat gerade selbst neu geladen
  }
  await page.waitForSelector('#tabs .tab');
  if (!(await page.evaluate(() => !!navigator.serviceWorker.controller))) throw new Error('Service Worker steuert die Seite nicht');
}

// Zahlenrad auf einen Wert stellen (durch Antippen der Zahl)
export async function wheelTo(page, scope, name, text) {
  await page.locator(`${scope} .wheel:has([name="${name}"]) .wheel-item`, { hasText: new RegExp(`^${text.replace('.', '\\.')}$`) }).first().click();
  await page.waitForFunction(([s, n, t]) => { const el = document.querySelector(`${s} [name="${n}"]`); return el && Math.abs(parseFloat(el.value) - parseFloat(t.replace(',', '.'))) < 1e-6; }, [scope, name, text]);
}
