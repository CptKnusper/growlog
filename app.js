import { haptic, isHapticTarget, toast, askSheet, alertSheet, countTo, collapse, rowGestures, sheetDrag, watchVisible, wheel } from './fx.js';
import { createCheck } from './check.js';
import { createDoctor } from './doctor.js';
import { plantStatus, currentEnv, weeklyWater, lastWaterAmounts, milestoneDate, dayNumber, phases, waterInterval, nextWater, vpd, vpdRating, latestMeasures, dli, dliRating, PHOTOPERIOD, vpdAdvice, dliAdvice, STAGES, stageFor, ecRating, phRating, PH_RANGE } from './logic.js';

// ---------- Icons (Lucide, MIT) ----------
const ICON = {
  droplet: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  flask: '<path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
  sprout: '<path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>',
  home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  list: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
  chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  ruler: '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/><path d="m17.5 15.5 2-2"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
  repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  seed: '<path d="M10.165 6.598C9.954 7.478 9.64 8.36 9 9c-.64.64-1.521.954-2.402 1.165A6 6 0 0 0 8 22c7.732 0 14-6.268 14-14a6 6 0 0 0-11.835-1.402Z"/><path d="M5.341 10.62a4 4 0 1 0 5.279-5.28"/>',
  leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
  flower: '<circle cx="12" cy="12" r="3"/><path d="M12 16.5A4.5 4.5 0 1 1 7.5 12 4.5 4.5 0 1 1 12 7.5a4.5 4.5 0 1 1 4.5 4.5 4.5 4.5 0 1 1-4.5 4.5"/><path d="M12 7.5V9"/><path d="M7.5 12H9"/><path d="M16.5 12H15"/><path d="M12 16.5V15"/><path d="m8 8 1.88 1.88"/><path d="M14.12 9.88 16 8"/><path d="m8 16 1.88-1.88"/><path d="M14.12 14.12 16 16"/>',
  scissors: '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>',
  zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  thermo: '<path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/>',
  tube: '<path d="M14.5 2v17.5c0 1.4-1.1 2.5-2.5 2.5c-1.4 0-2.5-1.1-2.5-2.5V2"/><path d="M8.5 2h7"/><path d="M14.5 16h-5"/>',
  calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
  clipcheck: '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
  alert: '<path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  stethoscope: '<path d="M11 2v2"/><path d="M5 2v2"/><path d="M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1"/><path d="M8 15a6 6 0 0 0 12 0v-3"/><circle cx="20" cy="10" r="2"/>',
  archive: '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
};
const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

// ---------- Fachliche Konstanten ----------
const TYPES = {
  water: { label: 'Gießen', icon: 'droplet' },
  feed: { label: 'Düngen', icon: 'flask' },
  env: { label: 'Umgebung', icon: 'sun' },
  climate: { label: 'Klima', icon: 'thermo' },
  milestone: { label: 'Phase', icon: 'flag' },
  photo: { label: 'Foto', icon: 'camera' },
  note: { label: 'Notiz', icon: 'pencil' },
};
const PARAMS = { light: { label: 'Beleuchtung', unit: '%', icon: 'sun' }, pot: { label: 'Topfgröße', unit: 'l', icon: 'box' }, lamp: { label: 'Lampenabstand', unit: 'cm', icon: 'ruler' }, hours: { label: 'Lichtdauer', unit: 'h', icon: 'clock' } };
// Blatt so viel kühler als die Luft (für den VPD); einstellbar unter Mehr
const leafOffset = () => S.settings?.leafOffset ?? 2;
// Lichtdauer: eingetragener Wert, sonst typischer Lichtzyklus der Phase
const lightHours = (env, phase) => env.hours ?? PHOTOPERIOD[phase] ?? null;
const KINDS = { seed: 'Samen gesetzt', germ: 'Gekeimt', veg: 'Vegetation begonnen', flower: 'Blüte begonnen', harvest: 'Geerntet' };
const PLANT_COLORS = ['var(--p1)', 'var(--p2)'];
// Phase = jüngster Meilenstein. `day(n)` ergibt die Zeile unter der großen Zahl.
const PHASES = {
  seed: { label: 'Aussaat', color: 'var(--ph-seed)', ink: 'var(--ph-seed-ink)', day: 'Tag seit Aussaat', icon: 'seed' },
  germ: { label: 'Keimling', color: 'var(--ph-germ)', ink: 'var(--ph-germ-ink)', day: 'Tag der Keimlingsphase', icon: 'sprout' },
  veg: { label: 'Vegetation', color: 'var(--ph-veg)', ink: 'var(--ph-veg-ink)', day: 'Tag der Vegetationsphase', icon: 'leaf' },
  flower: { label: 'Blüte', color: 'var(--ph-flower)', ink: 'var(--ph-flower-ink)', day: 'Blütetag', icon: 'flower' },
  harvest: { label: 'Ernte', color: 'var(--ph-harvest)', ink: 'var(--ph-harvest-ink)', day: 'Tag seit der Ernte', icon: 'scissors' },
};

// ---------- Hilfen ----------
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const pad = (n) => String(n).padStart(2, '0');
const localIso = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const fmtL = (n) => n.toLocaleString('de-AT', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' l';
const fmtKpa = (n) => n == null ? '–' : n.toLocaleString('de-AT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmt1 = (n) => n.toLocaleString('de-AT', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const fmtNum = (n) => n == null ? '–' : n.toLocaleString('de-AT', { maximumFractionDigits: 1 });
const fmtDay = (ts) => new Date(ts).toLocaleDateString('de-AT', { weekday: 'short', day: 'numeric', month: 'short' });
const fmtTime = (ts) => new Date(ts).toLocaleTimeString('de-AT', { hour: '2-digit', minute: '2-digit' });
const dateKey = (ts) => ts.slice(0, 10);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel, root = document) => root.querySelector(sel);
const byTsDesc = (a, b) => a.ts < b.ts ? 1 : -1;

// ---------- Speicher (IndexedDB, zwei Stores) ----------
let db;
function openDb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('growlog', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('state'); r.result.createObjectStore('photos'); };
    r.onsuccess = () => { const d = r.result; d.onclose = () => { if (db === d) db = null; }; res(d); };
    r.onerror = () => rej(r.error);
  });
}
// Ein Vorgang gilt erst als erledigt, wenn die Datenbank die Transaktion abgeschlossen hat (nicht schon, wenn die
// Anfrage angenommen wurde). Bricht sie ab, z. B. weil der Speicher voll ist, wird das als Fehler gemeldet.
const txOnce = (store, mode, fn) => new Promise((res, rej) => {
  const t = db.transaction(store, mode);
  const req = fn(t.objectStore(store));
  t.oncomplete = () => res(req.result);
  t.onabort = t.onerror = () => rej(t.error ?? req.error ?? new Error('Datenbankfehler'));
});
// iOS trennt die Verbindung zur Datenbank gelegentlich, während die App im Hintergrund liegt. Danach scheitert jeder
// Zugriff, bis die Verbindung neu geöffnet wird. Deshalb: neu öffnen und den Vorgang einmal wiederholen. Ein gescheiterter
// Vorgang hat nichts geschrieben, die Wiederholung kann also nichts verdoppeln. Voller Speicher wird nicht wiederholt.
const lostConnection = (err) => ['InvalidStateError', 'UnknownError', 'TransactionInactiveError'].includes(err?.name) || /connection|closing|closed/i.test(String(err?.message ?? ''));
async function tx(store, mode, fn) {
  if (!db) db = await openDb();
  try { return await txOnce(store, mode, fn); }
  catch (err) {
    if (!lostConnection(err)) throw err;
    try { db?.close(); } catch { /* war schon geschlossen */ }
    db = await openDb();
    return txOnce(store, mode, fn);
  }
}
const dbGet = (store, key) => tx(store, 'readonly', s => s.get(key));
const dbPut = (store, key, val) => tx(store, 'readwrite', s => s.put(val, key));
const dbDel = (store, key) => tx(store, 'readwrite', s => s.delete(key));
const dbClear = (store) => tx(store, 'readwrite', s => s.clear());
const dbKeys = (store) => tx(store, 'readonly', s => s.getAllKeys());

// ---------- Zustand ----------
let S;
const ui = { tab: 'home', sheet: null, runId: null, filterPlant: null, filterType: null, chartWeek: null, flash: null, openChecks: new Set(), trendSel: null };
const shownCounts = new Map(); // zuletzt angezeigte Tageszahl je Pflanze, für die Zähl-Animation
const photoUrls = new Map();

function newRun(names = ['Pflanze 1', 'Pflanze 2'], starts = [{}, {}], twoPlants = true) {
  const run = { id: uid(), startedAt: localIso(), endedAt: null };
  const plants = names.map((name, i) => ({ id: uid(), runId: run.id, name, active: i === 0 || twoPlants, start: { light: null, pot: null, lamp: null, hours: null, ...starts[i] } }));
  return { run, plants };
}
function initialState() {
  const { run, plants } = newRun();
  return { version: 1, currentRunId: run.id, runs: [run], plants, entries: [] };
}
// Speichern. Schlägt es fehl, wird der zuletzt gesicherte Stand wiederhergestellt, damit Anzeige und Speicher
// übereinstimmen (sonst wirken Einträge gespeichert, die nach dem nächsten Start fehlen), und der Fehler gemeldet.
// Der Aufrufer bricht über die Ausnahme ab; die Eingabe im offenen Fenster bleibt für einen zweiten Versuch stehen.
async function save() {
  try { await dbPut('state', 'main', S); }
  catch (err) {
    try {
      const last = await dbGet('state', 'main');
      if (last) {
        S = last;
        if (ui.sheet?.entry) ui.sheet.entry = S.entries.find(e => e.id === ui.sheet.entry.id) ?? ui.sheet.entry;
        render();
      }
    } catch { /* Datenbank nicht lesbar: Stand im Speicher behalten */ }
    reportSaveError(err);
    throw err;
  }
}
function reportSaveError(err, what = 'Die Änderung') {
  if (err && typeof err === 'object') err.reported = true;
  haptic('warning');
  alertSheet('Nicht gespeichert', err?.name === 'QuotaExceededError'
    ? `${what} wurde nicht gesichert, weil der Speicher voll ist. Gib auf dem iPhone Speicher frei und versuch es noch einmal.`
    : `${what} konnte nicht gesichert werden. Versuch es noch einmal. Bleibt der Fehler, exportiere unter „Mehr“ eine Sicherung.`);
}
// Bereits gemeldete Fehler nicht zusätzlich als unbehandelt in die Konsole schreiben
window.addEventListener('unhandledrejection', (ev) => { if (ev.reason?.reported) ev.preventDefault(); });
const runPlants = (runId = ui.runId) => S.plants.filter(p => p.runId === runId);
const activePlants = (runId = ui.runId) => runPlants(runId).filter(p => p.active);
const runEntries = (runId = ui.runId) => S.entries.filter(e => e.runId === runId);
const plantColor = (p) => PLANT_COLORS[runPlants(p.runId).indexOf(p)] || PLANT_COLORS[0];
const plantName = (id) => S.plants.find(p => p.id === id)?.name ?? '?';
const isCurrent = () => ui.runId === S.currentRunId;

// ---------- Rendering ----------
// Die App bleibt auf dem iPhone oft tagelang im Hintergrund offen. Kommt sie an einem neuen Tag zurück, stimmen
// Datum, Tageszahlen und „in x Tagen“ nicht mehr: dann neu zeichnen, sobald kein Fenster offen ist.
let shownDay = null;
const busy = () => !!ui.sheet || !!check?.isOpen() || !!doctor?.isOpen() || !!document.querySelector('.dlg');
function refreshIfStale() {
  if (!S || shownDay === localIso().slice(0, 10) || busy()) return;
  render();
}
// Nach dem Schließen eines Fensters: aufgeschobenes Update nachholen oder veraltete Anzeige auffrischen
let reloadPending = false;
function afterOverlayClose() {
  if (busy()) return;
  if (reloadPending) { reloadPending = false; location.reload(); return; }
  refreshIfStale();
}
function render() {
  shownDay = localIso().slice(0, 10);
  const view = { home, history, chart, more }[ui.tab]();
  $('#view').innerHTML = view;
  $('#navbar').textContent = { home: new Date().toLocaleDateString('de-AT', { weekday: 'short', day: 'numeric', month: 'short' }), history: 'Verlauf', chart: 'Grafik', more: 'Mehr' }[ui.tab];
  $('#tabs').innerHTML = [['home', 'Heute', 'home'], ['history', 'Verlauf', 'list'], ['chart', 'Grafik', 'chart'], ['more', 'Mehr', 'more']]
    .map(([id, label, ic]) => `<button class="tab ${ui.tab === id ? 'on' : ''}" data-tab="${id}">${icon(ic)}${label}</button>`).join('');
  hydratePhotos();
  afterRender();
}

// Nach jedem Rendern: Zahlen hochzählen, neuen Eintrag markieren, schwebenden Gießen-Button steuern
function afterRender() {
  for (const n of document.querySelectorAll('.count .n[data-count]')) {
    const to = +n.dataset.count, key = n.dataset.key, from = shownCounts.get(key) ?? 0;
    shownCounts.set(key, to);
    countTo(n, to, { from, dur: from ? 450 : 800, fmt: (v) => `${Math.max(1, Math.round(v))}.` });
  }
  ui.flash = null;
  const fab = $('.fab');
  watchVisible(fab ? $('.acts .btn') : null, (visible) => fab?.classList.toggle('show', !visible));
}

function header(title, sub = '') {
  return `<header class="hdr">${sub ? `<span>${sub}</span>` : ''}<h1>${title}</h1></header>`;
}
const row = (ic, tint, label, value, sub = '') =>
  `<div class="field"><span class="lbl"><span class="tile" style="--t:${tint}">${icon(ic)}</span>${label}</span><span class="val">${value}${sub ? `<small>${sub}</small>` : ''}</span></div>`;

// Kartenzeile antippbar machen (öffnet eine Erklärung, wie man in den Zielbereich kommt)
const tappable = (html, attr) => html.replace(/^<div class="field">/, `<button type="button" class="field pick-row advice" ${attr}>`).replace(/<\/div>$/, `<span class="chev" aria-hidden="true"></span></button>`);

// Wohlfühltemperatur je Phase als Ausgangspunkt für die Kombi-Empfehlung
const COMFORT_TEMP = { germ: 24, veg: 25, flower: 24 };
// „Ziel für Frühes Wachstum (Tag 8–21 nach dem Keimen): … Ab Tag 22 gilt …“
const stageText = (stg, kind, fmt, unit) => {
  const t = stg[kind];
  const same = stg.next && stg.next[kind][0] === t[0] && stg.next[kind][1] === t[1];
  const next = stg.next && !same ? ` ${stg.next.inDays <= 1 ? 'Ab morgen' : `In ${stg.next.inDays} Tagen`} beginnt „${stg.next.label}“, dann gilt ${fmt(stg.next[kind][0])}–${fmt(stg.next[kind][1])} ${unit}.` : '';
  return `Ziel für „${stg.label}“ (${stg.range}, heute Tag ${stg.day}): ${fmt(t[0])}–${fmt(t[1])} ${unit}.${next}`;
};
// Richtwerte für Licht je Unterphase als Tabelle. Die PPFD hängt von der Lichtdauer ab: Für die laufende Lichtphase
// (Wachstum oder Blüte) gilt die aktuelle Dauer, für die andere der typische Zyklus (18 h bzw. 12 h).
const STAGE_SHORT = { seedling: 'bis zur Vegetation', earlyveg: 'Vegetationstag 1–28', lateveg: 'ab Vegetationstag 29', stretch: 'Blütetag 1–21', peak: 'ab Blütetag 22' };
function lightTable(stg, hoursNow) {
  const flowerNow = stg?.phase === 'flower';
  const rows = Object.entries(STAGES).map(([k, st]) => {
    const h = stg && hoursNow != null && (st.phase === 'flower') === flowerNow ? hoursNow : PHOTOPERIOD[st.phase];
    const a = dliAdvice(h, k), now = stg?.key === k;
    return `<tr class="${now ? 'now' : ''}"><td><b>${st.label}</b><small>${STAGE_SHORT[k]} · ${fmtNum(h)} h</small>${now ? `<small>Du bist hier: Tag ${stg.day}</small>` : ''}</td><td>${st.dli[0]}–${st.dli[1]}</td><td>${a ? `${a.ppfd[0]}–${a.ppfd[1]}` : '–'}</td></tr>`;
  }).join('');
  return `<table class="lt"><thead><tr><th scope="col">Phase</th><th scope="col">DLI<small>mol/m²/Tag</small></th><th scope="col">PPFD<small>µmol/m²/s</small></th></tr></thead><tbody>${rows}</tbody></table>
    <p class="dlg-sub">Die PPFD gilt für die Lichtdauer in der jeweiligen Zeile (DLI = PPFD × Stunden × 0,0036). Gemessen wird auf Höhe der Blattspitzen.</p>`;
}
// Tabelle als eigenes Fenster (aus dem Pflanzencheck und unter „Mehr“)
const lightTableSheet = (stg, hours, message = 'Mit diesen Richtwerten bewertet die App dein Licht. Der DLI ist die Lichtmenge über den ganzen Tag.') =>
  askSheet({ title: 'Licht je Phase', message, html: lightTable(stg, hours), cancel: 'Schließen' });

function showAdvice(key) {
  const [kind, plantId] = key.split(':');
  const p = S.plants.find(x => x.id === plantId);
  const entries = runEntries(p.runId);
  const stg = stageFor(p, entries), stage = stg?.key, phase = stg?.phase;
  const m = latestMeasures(p, entries, leafOffset());
  const li = (t) => `<li>${t}</li>`;
  if (kind === 'vpd') {
    const { temp, rh, vpd: v } = m.climate, a = vpdAdvice(temp, rh, stage, leafOffset());
    const high = v > a.target[1];
    const ct = COMFORT_TEMP[phase] ?? 24, combo = vpdAdvice(ct, rh, stage, leafOffset());
    // Temperatur nur vorschlagen, wenn der nötige Bereich für die Pflanze angenehm ist (20–30 °C)
    const tempOk = a.temp[0] != null && a.temp[1] != null && a.temp[1] >= 20 && a.temp[0] <= 30;
    const steps = [
      li(`<b>Luftfeuchte ${high ? 'erhöhen' : 'senken'} auf ${a.rh[0]}–${a.rh[1]} %</b> (bei deinen ${fmtNum(temp)} °C). Das ist meist der einfachste Hebel.`),
      tempOk ? li(`Oder <b>Temperatur ${high ? 'senken' : 'erhöhen'} auf ${fmtNum(Math.max(20, a.temp[0]))}–${fmtNum(Math.min(30, a.temp[1]))} °C</b> (bei deinen ${fmtNum(rh)} %).`)
        : li(`Nur über die Temperatur geht es nicht sinnvoll, dafür müsste es ${high ? 'deutlich kälter' : 'deutlich wärmer'} werden, als der Pflanze guttut.`),
      li(`Oder beides: z. B. <b>${fmtNum(ct)} °C bei ${combo.rh[0]}–${combo.rh[1]} %</b>.`),
    ].join('');
    const tips = high
      ? ['Luftbefeuchter ins Zelt oder in den Raum', 'Abluft etwas drosseln, damit die Feuchte im Zelt bleibt', 'Schale mit Wasser oder ein feuchtes Tuch ins Zelt', 'Wärme reduzieren: Lampe dimmen oder etwas höher hängen, Raum lüften']
      : ['Luftentfeuchter oder mehr Abluft', 'Umluft-Ventilator für Bewegung zwischen den Blättern', 'Temperatur leicht anheben', 'Nicht zu oft gießen; nasse Erde und Wasserschalen erhöhen die Feuchte'];
    return askSheet({ title: `VPD ${high ? 'zu hoch' : 'zu niedrig'}: ${fmtKpa(v)} kPa`,
      message: `${stageText(stg, 'vpd', fmtKpa, 'kPa')} ${high ? 'Die Luft ist zu trocken bzw. zu warm, die Pflanze verdunstet zu viel.' : 'Die Luft ist zu feucht, die Pflanze verdunstet zu wenig, Schimmelgefahr steigt.'}`,
      html: `<p class="dlg-sub">So kommst du hin</p><ul>${steps}</ul><p class="dlg-sub">Praktisch</p><ul>${tips.map(li).join('')}</ul>`,
      actions: [{ label: 'Neue Messung eintragen', value: 'climate', bold: true }], cancel: 'Schließen' })
      .then(v => v && openSheet('climate'));
  }
  if (kind === 'dli') {
    const env = currentEnv(p, entries), h = lightHours(env, phase ?? phases(p, entries).at(-1)?.kind);
    const d = m.light ? dli(m.light.ppfd, h) : null, rate = dliRating(d, stage);
    const table = `<p class="dlg-sub">Richtwerte je Phase</p>${lightTable(stg, h)}`;
    // Passt alles (oder noch keine Messung): nur die Tabelle zeigen
    if (!rate || rate === 'ok') {
      return lightTableSheet(stg, h, d != null ? `Zuletzt gemessen: PPFD ${fmtNum(m.light.ppfd)} bei ${fmtNum(h)} h Licht, das ergibt einen DLI von ${fmtNum(d)}.${rate === 'ok' ? ` Das passt zu „${stg.label}“.` : ''}` : undefined);
    }
    const a = dliAdvice(h, stage);
    const high = d > a.target[1];
    const steps = [
      li(`<b>PPFD auf ${a.ppfd[0]}–${a.ppfd[1]} µmol/m²/s ${high ? 'senken' : 'erhöhen'}</b> (bei ${fmtNum(h)} h Licht). Dafür ${high ? 'herunterdimmen oder die Lampe höher hängen' : 'hochdimmen oder die Lampe tiefer hängen'} und neu messen.`),
      phase === 'flower' ? li('Die Lichtdauer in der Blüte bei 12 h lassen, sonst kann die Blüte gestört werden.')
        : li(`Oder die <b>Lichtdauer ${high ? 'verkürzen' : 'verlängern'}</b>: Bei gleicher PPFD bräuchtest du ${fmtNum(Math.round(a.target[high ? 1 : 0] / (m.light.ppfd * 0.0036)))} h.`),
    ].join('');
    const tips = high ? ['In kleinen Schritten reduzieren und die Blätter beobachten: helle, gelbliche Spitzen oben deuten auf zu viel Licht', 'Messen auf Höhe der Blattspitzen, in der Mitte und am Rand']
      : ['Langsam steigern, etwa 10–15 % alle paar Tage, damit sich die Pflanze gewöhnt', 'Lampenabstand nach jeder Änderung neu prüfen'];
    return askSheet({ title: `DLI ${high ? 'zu hoch' : 'zu niedrig'}: ${fmtNum(d)} mol/m²/Tag`,
      message: `${stageText(stg, 'dli', fmtNum, 'mol/m²/Tag')} Der DLI ist die Lichtmenge über den ganzen Tag: PPFD × Lichtstunden.`,
      html: `<p class="dlg-sub">So kommst du hin</p><ul>${steps}</ul><p class="dlg-sub">Praktisch</p><ul>${tips.map(li).join('')}</ul>${table}`,
      actions: [{ label: 'Neue Messung eintragen', value: 'climate', bold: true }], cancel: 'Schließen' })
      .then(v => v && openSheet('climate'));
  }
}

function phaseStrip(ph) {
  const total = ph.reduce((a, p) => a + p.days, 0);
  const seg = ph.map(p => `<i class="${p.current ? 'on' : ''}" style="flex:${p.days};--c:${PHASES[p.kind].color}"></i>`).join('');
  const lab = ph.map(p => `<span class="${p.current ? 'on' : ''}" style="flex:${Math.max(p.days, total * .16)};--c:${PHASES[p.kind].color}">${PHASES[p.kind].label}<b>${p.days} ${p.days === 1 ? 'Tag' : 'Tage'}</b></span>`).join('');
  return `<div class="strip" aria-hidden="true">${seg}</div><div class="strip-l">${lab}</div>`;
}

function plantCard(p, entries) {
  const s = plantStatus(p, entries);
  const ph = phases(p, entries);
  const cur = ph.at(-1);
  const stg = stageFor(p, entries);
  const multi = activePlants(p.runId).length > 1;
  const name = `<div class="name">${multi ? `<span class="dot"></span>` : ''}${esc(p.name)}${cur && s.day ? `<span>${s.day} ${s.day === 1 ? 'Tag' : 'Tage'} alt</span>` : ''}</div>`;
  const hero = !cur
    ? `<div class="hero">${name}<p class="empty">Setze einen Meilenstein wie „Samen gesetzt“ oder „Gekeimt“. Ab dann zählt die App die Tage der aktuellen Phase.</p>
       <button class="btn tinted" data-new="milestone">${icon('flag')} Meilenstein setzen</button></div>`
    : `<div class="hero">${name}
       <div class="count"><span class="n" data-count="${cur.days}" data-key="${p.id}">${cur.days}.</span><span class="what">${PHASES[cur.kind].day}</span></div>
       ${stg ? `<p class="stage-line"><b>${stg.label}</b>${stg.next ? `, ${stg.next.inDays <= 1 ? 'ab morgen' : `in ${stg.next.inDays} Tagen`} ${stg.next.label}` : ''}</p>` : ''}
       ${phaseStrip(ph)}</div>`;
  // Gießen in einer Zeile: nächster Termin groß, darunter letztes Gießen und Rhythmus
  // (Rhythmus der aktuellen Phase, solange dort noch keine zwei Gießvorgänge liegen der des ganzen Durchgangs)
  const iv = waterInterval(p, entries, cur?.start);
  const nw = nextWater(p, entries, cur?.start);
  const dueText = (n) => n > 1 ? `in ${n} Tagen` : n === 1 ? 'morgen' : n === 0 ? '<b class="due">heute</b>' : `<b class="due">seit ${-n} ${n === -1 ? 'Tag' : 'Tagen'} fällig</b>`;
  const ago = (n) => n === 0 ? 'heute' : n === 1 ? 'gestern' : `vor ${n} Tagen`;
  const every = iv.avg ?? nw?.every ?? null;
  const rhythm = every != null ? `alle ${fmtNum(every)} ${every === 1 ? 'Tag' : 'Tage'}` : null;
  const water = !s.lastWater ? row('droplet', 'var(--ph)', 'Gießen', 'noch nie')
    : nw && isCurrent() ? row('droplet', 'var(--ph)', 'Gießen', dueText(nw.daysLeft), `zuletzt ${ago(s.lastWater.daysAgo)} · ${rhythm}`)
    : row('droplet', 'var(--ph)', 'Gießen', `zuletzt ${ago(s.lastWater.daysAgo)}`, rhythm ?? 'Rhythmus ab dem 2. Gießen');
  // Umgebung in einer Zeile: Lampe (Leistung, Abstand), darunter Lichtdauer und Topf. Tipp öffnet „Umgebung“ zum Ändern.
  const e = s.env;
  const lamp = [e.light != null ? `${fmtNum(e.light)} %` : '', e.lamp != null ? `${fmtNum(e.lamp)} cm` : ''].filter(Boolean).join(', ');
  const rest = [e.hours != null ? `${fmtNum(e.hours)} h Licht` : '', e.pot != null ? `Topf ${fmtNum(e.pot)} l` : ''].filter(Boolean);
  const env = !lamp && !rest.length ? ''
    : tappable(lamp ? row('sun', 'var(--ph)', 'Umgebung', `Lampe ${lamp}`, rest.join(' · ')) : row('sun', 'var(--ph)', 'Umgebung', rest[0], rest.slice(1).join(' · ')), 'data-new="env"');
  const m = latestMeasures(p, entries, leafOffset());
  let lightRow = '';
  if (m.light) {
    const h = lightHours(s.env, stg?.phase ?? cur?.kind), d = dli(m.light.ppfd, h), rate = dliRating(d, stg?.key);
    const verdict = !rate ? '' : rate === 'ok' ? ', <b class="good">passt</b>' : `, <b class="warn">${rate === 'low' ? 'zu niedrig' : 'zu hoch'}</b>`;
    lightRow = row('zap', 'var(--ph)', 'Licht', `PPFD ${fmtNum(m.light.ppfd)}`,
      d != null ? `DLI ${fmtNum(d)} bei ${fmtNum(h)} h${verdict}` : 'Lichtdauer unter Umgebung eintragen');
    lightRow = tappable(lightRow, `data-advice="dli:${p.id}"`);
  }
  const one = (n) => n.toLocaleString('de-AT', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const phec = m.water ? row('tube', 'var(--ph)', 'pH / EC', [m.water.ph != null ? `pH ${one(m.water.ph)}` : '', m.water.ec != null ? `EC ${one(m.water.ec)}` : ''].filter(Boolean).join(', '), fmtDay(m.water.ts)) : '';
  let clim = '';
  if (m.climate) {
    const rate = vpdRating(m.climate.vpd, stg?.key);
    const verdict = !rate ? '' : rate === 'ok' ? ', <b class="good">passt</b>' : `, <b class="warn">${rate === 'low' ? 'zu niedrig' : 'zu hoch'}</b>`;
    clim = row('thermo', 'var(--ph)', 'Klima', `${fmtNum(m.climate.temp)} °C, ${fmtNum(m.climate.rh)} %`, `VPD ${fmtKpa(m.climate.vpd)} kPa${verdict}`);
    if (rate && rate !== 'ok') clim = tappable(clim, `data-advice="vpd:${p.id}"`);
  }
  return `<article class="group plant" style="--pc:${plantColor(p)};--ph:${cur ? PHASES[cur.kind].color : 'var(--accent)'};--ph-ink:${cur ? PHASES[cur.kind].ink : 'var(--accent-ink)'}">${hero}${water}${phec}${clim}${lightRow}${env}</article>`;
}

function entryTitle(e) {
  const d = e.data;
  switch (e.type) {
    case 'water': return [`${fmtL(d.top + d.bottom)} gegossen`, `${fmtL(d.top)} oben, ${fmtL(d.bottom)} unten${d.feed ? `, mit ${esc(d.feed.product)} ${fmtNum(d.feed.dose)} ml/l` : ''}${d.ph != null ? `, pH ${fmtNum(d.ph)}` : ''}${d.ec != null ? `, EC ${fmtNum(d.ec)}` : ''}`];
    case 'climate': return d.temp == null
      ? [`PPFD ${fmtNum(d.ppfd)} µmol/m²/s`, 'Licht gemessen']
      : [`${fmtNum(d.temp)} °C, ${fmtNum(d.rh)} % Luftfeuchte`, `VPD ${fmtKpa(vpd(d.temp, d.rh, leafOffset()))} kPa${d.ppfd != null ? `, PPFD ${fmtNum(d.ppfd)}` : ''}`];
    case 'feed': return [`Gedüngt mit ${esc(d.product)}`, `${fmtNum(d.dose)} ml/l`];
    case 'env': {
      const from = [...new Set(e.plantIds.map(id => d.from?.[id]).filter(v => v != null))];
      const u = PARAMS[d.param].unit;
      return [`${PARAMS[d.param].label} ${from.length ? from.map(fmtNum).join('/') + ' → ' : ''}${fmtNum(d.to)} ${u}`, ''];
    }
    case 'milestone': return [KINDS[d.kind], ''];
    case 'photo': return ['Foto', ''];
    case 'note': return [esc(e.note), ''];
  }
}
function entryRow(e) {
  const [title, sub] = entryTitle(e);
  const all = activePlants(e.runId).length;
  const who = all <= 1 ? '' : e.plantIds.length >= all ? 'beide' : e.plantIds.map(plantName).map(esc).join(', ');
  const note = e.type !== 'note' && e.note ? esc(e.note) : '';
  const subline = [sub, who, note].filter(Boolean).join(' · ');
  const ic = e.type === 'photo' ? `<img data-photo="${e.data.photoId}" alt="">` : icon(e.type === 'milestone' ? (PHASES[e.data.kind]?.icon ?? 'flag') : TYPES[e.type].icon);
  const live = e.runId === S.currentRunId;
  return `<div class="swipe ${ui.flash === e.id ? 'new' : ''}" data-id="${e.id}" data-swipe="${live ? 1 : 0}">${live ? `<button class="swipe-del" type="button" data-swipe-del="${e.id}" tabindex="-1">${icon('trash')}<span>Löschen</span></button>` : ''}<button class="row" data-entry="${e.id}"><span class="ic">${ic}</span><span class="body"><span class="t">${title}<small>${subline}</small></span><time>${fmtTime(e.ts)}</time></span></button></div>`;
}
// Einträge eines Pflanzenchecks (gleiche checkId) werden zu einer aufklappbaren Zeile. `entries` ist absteigend sortiert.
// Ergebnis: Liste aus { e } (einzelner Eintrag) und { check, entries } (Gruppe, ab zwei Einträgen).
function groupItems(entries) {
  const out = [], byCheck = new Map();
  for (const e of entries) {
    if (!e.checkId) { out.push({ e }); continue; }
    let g = byCheck.get(e.checkId);
    if (!g) { g = { check: e.checkId, entries: [] }; byCheck.set(e.checkId, g); out.push(g); }
    g.entries.push(e);
  }
  return out.map(x => x.entries?.length === 1 ? { e: x.entries[0] } : x);
}
const CHECK_ORDER = ['milestone', 'env', 'water', 'climate', 'photo', 'note'];
const checkPart = (e) => {
  const d = e.data;
  switch (e.type) {
    case 'water': return `${fmtL(d.top + d.bottom)} gegossen`;
    case 'climate': return d.temp != null ? `${fmtNum(d.temp)} °C, ${fmtNum(d.rh)} %` : `PPFD ${fmtNum(d.ppfd)}`;
    case 'milestone': return KINDS[d.kind];
    case 'env': return 'Umgebung geändert';
    case 'photo': return 'Foto';
    case 'note': return d.diagnosis ? 'Schadbild' : 'Notiz';
    default: return TYPES[e.type]?.label ?? 'Eintrag';
  }
};
function checkRow(g) {
  const list = [...g.entries].sort((a, b) => CHECK_ORDER.indexOf(a.type) - CHECK_ORDER.indexOf(b.type));
  const open = ui.openChecks.has(g.check);
  const photo = list.find(e => e.type === 'photo');
  const ic = photo ? `<img data-photo="${photo.data.photoId}" alt="">` : icon('clipcheck');
  const parts = [...new Set(list.map(checkPart))].join(' · ');
  return `<div class="grp ${open ? 'open' : ''}" data-grp="${g.check}">
    <button class="row grp-head" type="button" data-grp-toggle="${g.check}" aria-expanded="${open}"><span class="ic">${ic}</span><span class="body"><span class="t">Pflanzencheck<small>${parts}</small></span><time>${fmtTime(list[0].ts)}</time><span class="chev" aria-hidden="true"></span></span></button>
    <div class="expand ${open ? 'open' : ''}"><div class="grp-items">${list.map(entryRow).join('')}</div></div></div>`;
}
function feed(items) {
  let out = '', open = '';
  for (const it of items) {
    const ts = (it.e ?? it.entries[0]).ts, k = dateKey(ts);
    if (k !== open) { out += `${open ? '</div>' : ''}<h3 class="sec">${fmtDay(ts)}</h3><div class="group">`; open = k; }
    out += it.e ? entryRow(it.e) : checkRow(it);
  }
  return out + (open ? '</div>' : '');
}

function home() {
  const entries = runEntries();
  const plants = activePlants();
  const last = groupItems([...entries].sort(byTsDesc)).slice(0, 5);
  const now = new Date();
  const lc = S.lastCheck ? dayNumber(S.lastCheck) - 1 : null;
  const lastCheck = draftMeta && isCurrent() ? `Angefangener Check von ${fmtTime(draftMeta.savedAt)} Uhr. Tippe auf Pflanzencheck, um weiterzumachen.`
    : lc == null ? 'Noch kein Check. Er führt dich in einer Minute durch Gießen, Klima, Licht und Phase.' : `Zuletzt geprüft: ${lc === 0 ? 'heute' : lc === 1 ? 'gestern' : `vor ${lc} Tagen`}, ${fmtTime(S.lastCheck)}`;
  return `${header(now.toLocaleDateString('de-AT', { day: 'numeric', month: 'long' }), now.toLocaleDateString('de-AT', { weekday: 'long' })).replace('class="hdr"', 'class="hdr date"')}
    <section class="plants">${plants.map(p => plantCard(p, entries)).join('')}</section>
    <section class="acts">
      <div><button class="btn big" data-check>${icon('clipcheck')}Pflanzencheck</button><p class="btn-note">${lastCheck}</p>
        <button class="btn tinted doc-btn" data-doctor>${icon('stethoscope')}Pflanze sieht nicht gut aus?</button></div>
      <div class="circles">${Object.entries(TYPES).filter(([t]) => t !== 'feed').map(([t, v]) => `<button class="circ" data-new="${t}"><span>${icon(v.icon)}</span>${v.label}</button>`).join('')}</div>
    </section>
    <h2 class="title2">Zuletzt</h2>
    <section class="feed">${last.length ? feed(last) : '<div class="nothing">Noch keine Einträge. Starte oben den Pflanzencheck oder tippe auf eine Aktion.</div>'}</section>
    <button class="fab" data-check aria-label="Pflanzencheck" tabindex="-1">${icon('clipcheck')}</button>`;
}

function history() {
  const runs = [...S.runs].sort((a, b) => a.startedAt < b.startedAt ? 1 : -1);
  const runSel = runs.length > 1 ? `<select data-run="1">${runs.map(r => `<option value="${r.id}" ${r.id === ui.runId ? 'selected' : ''}>${r.endedAt ? `Durchgang ${fmtDay(r.startedAt)} bis ${fmtDay(r.endedAt)}` : 'Aktueller Durchgang'}</option>`).join('')}</select>` : '';
  const plants = runPlants().filter(p => p.active || S.entries.some(e => e.runId === ui.runId && e.plantIds.includes(p.id)));
  const chips = `<div class="chips">
    ${plants.length > 1 ? plants.map(p => `<button class="chip ${ui.filterPlant === p.id ? 'on' : ''}" data-fplant="${p.id}" style="--pc:${plantColor(p)}"><span class="dot"></span>${esc(p.name)}</button>`).join('') : ''}
    ${Object.entries(TYPES).filter(([t]) => t !== 'feed' || runEntries().some(e => e.type === 'feed')).map(([t, v]) => `<button class="chip ${ui.filterType === t ? 'on' : ''}" data-ftype="${t}">${v.label}</button>`).join('')}</div>`;
  let entries = runEntries().sort(byTsDesc);
  if (ui.filterPlant) entries = entries.filter(e => e.plantIds.includes(ui.filterPlant));
  if (ui.filterType) entries = entries.filter(e => e.type === ui.filterType);
  return `${header('Verlauf', `${entries.length} ${entries.length === 1 ? 'Eintrag' : 'Einträge'}`)}${runSel ? `<div class="group"><div class="field"><span class="lbl">Durchgang</span>${runSel}</div></div>` : ''}${chips}
    <section class="feed">${feed(ui.filterType ? entries.map(e => ({ e })) : groupItems(entries)) || '<div class="nothing">Keine Einträge für diese Auswahl.</div>'}</section>`;
}

// ---------- Grafik ----------
// Achsenschritt in „runden“ Zahlen (1, 2, 2,5, 5 mal Zehnerpotenz)
const niceStep = (span, n = 4) => { const raw = span / n, p = 10 ** Math.floor(Math.log10(raw)), f = raw / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; };
const fmtAxis = (v) => (Math.round(v * 100) / 100).toLocaleString('de-AT', { maximumFractionDigits: 2 });
const DAY_MS = 86400000;
const midnight = (ts) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d; };
const endOfDay = (d) => `${localIso(d).slice(0, 10)}T23:59`;

// Gießmenge je Woche. Die Achse richtet sich nach den eigenen Mengen (0,2 l füllen die Höhe genauso wie 5 l).
function waterCard(plants, entries) {
  const weeks = plants.map(p => weeklyWater(entries, p.id, 12));
  const top = Math.max(0, ...weeks.flat().map(w => w.top + w.bottom));
  const step = niceStep(top || 1, 4), max = Math.max(step, Math.ceil((top - 1e-9) / step) * step);
  const W = 360, H = 190, L = 30, B = 24, T = 10;
  const slot = (W - L) / 12, bw = Math.min(14, (slot - 6) / plants.length);
  const y = (v) => T + (H - B - T) * (1 - v / max);
  let grid = '';
  for (let v = 0; v <= max + 1e-9; v += step) grid += `<line class="grid" x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${fmtAxis(v)}</text>`;
  // Ausgewählte Woche: helles Band dahinter. Oben: volle Farbe. Unten: helle Füllung mit Rand in derselben Farbe.
  let bars = ui.chartWeek != null ? `<rect class="band" x="${L + ui.chartWeek * slot + 1}" y="${T - 4}" width="${slot - 2}" height="${H - B - T + 4}" rx="6"/>` : '';
  weeks.forEach((ws, pi) => ws.forEach((w, wi) => {
    const x = L + wi * slot + (slot - bw * plants.length - 2 * (plants.length - 1)) / 2 + pi * (bw + 2);
    const c = plantColor(plants[pi]);
    if (w.bottom) bars += `<rect x="${x + .75}" y="${y(w.bottom) + .75}" width="${bw - 1.5}" height="${Math.max(0, y(0) - y(w.bottom) - 1.5)}" rx="2" fill="${c}" fill-opacity=".28" stroke="${c}" stroke-width="1.5"/>`;
    if (w.top) bars += `<rect x="${x}" y="${y(w.top + w.bottom)}" width="${bw}" height="${Math.max(0, y(w.bottom) - y(w.top + w.bottom) - (w.bottom ? 2 : 0))}" rx="3" fill="${c}"/>`;
    if (pi === 0 && wi % 2 === 1) bars += `<text x="${L + wi * slot + slot / 2}" y="${H - 6}" text-anchor="middle">${w.weekStart.slice(8)}.${w.weekStart.slice(5, 7)}.</text>`;
  }));
  // Antippbar ist die ganze Spalte der Woche, nicht nur der schmale Balken
  const hits = weeks[0].map((w, wi) => `<rect class="hit" data-week="${wi}" x="${L + wi * slot}" y="0" width="${slot}" height="${H}"/>`).join('');
  const wi = ui.chartWeek;
  const readout = wi == null ? 'Tippe auf eine Woche für die Zahlen.' :
    `Woche ab ${fmtDay(weeks[0][wi].weekStart)}: ` + plants.map((p, pi) => `${plants.length > 1 ? esc(p.name) + ' ' : ''}${fmtL(weeks[pi][wi].top + weeks[pi][wi].bottom)} (${fmtL(weeks[pi][wi].top)} oben, ${fmtL(weeks[pi][wi].bottom)} unten)`).join(', ');
  const legend = `<div class="legend">${plants.length > 1 ? plants.map(p => `<span style="--pc:${plantColor(p)}"><i></i>${esc(p.name)}</span>`).join('') : ''}<span style="--pc:${plants.length > 1 ? 'var(--label)' : plantColor(plants[0])}"><i></i>von oben</span><span style="--pc:${plants.length > 1 ? 'var(--label)' : plantColor(plants[0])}"><i class="lo"></i>von unten</span></div>`;
  return `<div class="card"><h3 class="card-t">Gießmenge<small>Liter pro Woche</small></h3><svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gießmenge pro Woche">${grid}${bars}${hits}</svg>${legend}<div class="readout">${readout}</div></div>`;
}

// Messwerte über die Zeit: je Größe eine Reihe pro Pflanze und der Zielbereich der Phase, die an dem Tag galt
function trendCharts(plants, entries) {
  const stageAt = (p, ts) => stageFor(p, entries.filter(e => e.ts <= ts), new Date(ts));
  const hoursAt = (p, ts) => { const before = entries.filter(e => e.ts <= ts); return lightHours(currentEnv(p, before), phases(p, before, new Date(ts)).at(-1)?.kind); };
  const of = (p, type, has) => entries.filter(e => e.type === type && e.plantIds.includes(p.id) && has(e.data)).sort((a, b) => a.ts < b.ts ? -1 : 1);
  const defs = [
    { id: 'vpd', title: 'VPD', unit: 'kPa', fmt: fmtKpa, band: (st) => st?.vpd,
      pts: (p) => of(p, 'climate', d => d.temp != null && d.rh != null).map(e => { const v = vpd(e.data.temp, e.data.rh, leafOffset()); return { ts: e.ts, v, rate: vpdRating(v, stageAt(p, e.ts)?.key), extra: `${fmtNum(e.data.temp)} °C, ${fmtNum(e.data.rh)} %` }; }) },
    { id: 'dli', title: 'Licht (DLI)', unit: 'mol/m²/Tag', fmt: fmtNum, band: (st) => st?.dli,
      pts: (p) => of(p, 'climate', d => d.ppfd != null).map(e => { const h = hoursAt(p, e.ts), v = dli(e.data.ppfd, h); return v == null ? null : { ts: e.ts, v, rate: dliRating(v, stageAt(p, e.ts)?.key), extra: `PPFD ${fmtNum(e.data.ppfd)} bei ${fmtNum(h)} h` }; }).filter(Boolean) },
    { id: 'ph', title: 'pH', unit: '', fmt: (v) => v.toLocaleString('de-AT', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), band: () => PH_RANGE,
      pts: (p) => of(p, 'water', d => d.ph != null).map(e => ({ ts: e.ts, v: e.data.ph, rate: phRating(e.data.ph) })) },
    { id: 'ec', title: 'EC', unit: 'mS/cm', fmt: (v) => v.toLocaleString('de-AT', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), band: (st) => st?.ec,
      pts: (p) => of(p, 'water', d => d.ec != null).map(e => ({ ts: e.ts, v: e.data.ec, rate: ecRating(e.data.ec, stageAt(p, e.ts)?.key) })) },
  ];
  return defs.map(def => ({ ...def, series: plants.map(p => ({ p, pts: def.pts(p) })).filter(s => s.pts.length), stageAt })).filter(c => c.series.length);
}
function trendCard(c, plants) {
  const W = 360, H = 150, L = 34, R = 10, T = 10, B = 22;
  const all = c.series.flatMap(s => s.pts);
  // Zeitachse: von der ersten Messung (mindestens eine Woche zurück) bis heute
  const today = midnight(new Date()).getTime();
  const x0 = Math.min(midnight(all.reduce((a, p) => p.ts < a ? p.ts : a, all[0].ts)).getTime(), today - 6 * DAY_MS), x1 = today + DAY_MS;
  const days = Math.round((x1 - x0) / DAY_MS);
  // Zielbereich je Tag (Phase der ersten Pflanze); gleiche Bereiche hintereinander ergeben ein Band
  const bands = [];
  for (let i = 0; i < days; i++) {
    const day = new Date(x0 + i * DAY_MS + DAY_MS / 2), b = c.band(c.stageAt(c.series[0].p, endOfDay(day)));
    const last = bands.at(-1);
    if (!b) continue;
    if (last && last.to === i && last.b[0] === b[0] && last.b[1] === b[1]) last.to = i + 1; else bands.push({ from: i, to: i + 1, b });
  }
  const vals = [...all.map(p => p.v), ...bands.flatMap(b => b.b)];
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi - lo < 1e-9) { lo -= .5; hi += .5; }
  const step = niceStep(hi - lo, 3);
  lo = Math.floor((lo + 1e-9) / step) * step; hi = Math.ceil((hi - 1e-9) / step) * step;
  const x = (t) => L + (W - L - R) * (t - x0) / (x1 - x0);
  const y = (v) => T + (H - B - T) * (1 - (v - lo) / (hi - lo));
  let g = '';
  for (let v = lo; v <= hi + 1e-9; v += step) g += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${fmtAxis(v)}</text>`;
  g += bands.map(b => `<rect class="tband" x="${x(x0 + b.from * DAY_MS)}" y="${y(b.b[1])}" width="${x(x0 + b.to * DAY_MS) - x(x0 + b.from * DAY_MS)}" height="${y(b.b[0]) - y(b.b[1])}"/>`).join('');
  const day = (t) => { const d = new Date(t); return `${d.getDate()}.${d.getMonth() + 1}.`; };
  g += `<text x="${L}" y="${H - 6}">${day(x0)}</text>${days > 12 ? `<text x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle">${day(x0 + Math.round(days / 2) * DAY_MS)}</text>` : ''}<text x="${W - R}" y="${H - 6}" text-anchor="end">heute</text>`;
  const sel = ui.trendSel?.startsWith(c.id + ':') ? ui.trendSel : null;
  let dots = '', hits = '', picked = null;
  c.series.forEach((s, si) => {
    const P = s.pts.map(p => [x(new Date(p.ts).getTime()), y(p.v)]);
    if (P.length > 1) g += `<polyline class="tline" ${plants.length > 1 ? `style="stroke:${plantColor(s.p)}"` : ''} points="${P.map(q => q.map(n => n.toFixed(1)).join(',')).join(' ')}"/>`;
    s.pts.forEach((p, i) => {
      const key = `${c.id}:${si}:${i}`, on = sel === key;
      if (on) picked = { p, s };
      dots += `<circle class="tdot ${p.rate ?? 'none'} ${on ? 'on' : ''}" cx="${P[i][0].toFixed(1)}" cy="${P[i][1].toFixed(1)}" r="${on ? 5.5 : 3.6}"/>`;
      hits += `<circle class="hit" data-pt="${key}" cx="${P[i][0].toFixed(1)}" cy="${P[i][1].toFixed(1)}" r="15"/>`;
    });
  });
  // Ablesung: gewählter Punkt, sonst die letzte Messung
  const shown = picked ?? (() => { const s = c.series.reduce((a, b) => b.pts.at(-1).ts > a.pts.at(-1).ts ? b : a); return { p: s.pts.at(-1), s }; })();
  const target = c.band(c.stageAt(shown.s.p, shown.p.ts));
  const verdict = shown.p.rate === 'ok' ? '<b class="good">passt</b>' : shown.p.rate ? `<b class="warn">${shown.p.rate === 'low' ? 'zu niedrig' : 'zu hoch'}</b>` : '';
  const readout = `${picked ? '' : 'Zuletzt: '}${plants.length > 1 ? esc(shown.s.p.name) + ' ' : ''}<b>${c.fmt(shown.p.v)}${c.unit ? ' ' + c.unit : ''}</b> am ${fmtDay(shown.p.ts)}${verdict ? ', ' + verdict : ''}${shown.p.extra ? ` (${shown.p.extra})` : ''}${target ? `. Ziel ${c.fmt(target[0])}–${c.fmt(target[1])}` : ''}`;
  return `<div class="card"><h3 class="card-t">${c.title}${c.unit ? `<small>${c.unit}</small>` : ''}</h3>
    <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Verlauf ${c.title}">${g}${dots}${hits}</svg><div class="readout">${readout}</div></div>`;
}

function chart() {
  const plants = activePlants();
  const entries = runEntries();
  const trends = trendCharts(plants, entries);
  const trendHtml = trends.length
    ? `<h2 class="title2">Messwerte</h2><div class="legend out"><span class="k-ok"><i></i>im Ziel</span><span class="k-off"><i></i>außerhalb</span><span class="k-band"><i></i>Zielbereich der Phase</span></div>${trends.map(c => trendCard(c, plants)).join('')}`
    : `<p class="hint flat">Verläufe für VPD, Licht, pH und EC erscheinen hier, sobald du sie im Pflanzencheck misst.</p>`;

  // Meilensteine je Pflanze
  const rows = plants.map(p => ({ p, ph: phases(p, entries) })).filter(r => r.ph.length);
  const tl = rows.map(({ p, ph }) => `<h3 class="sec">${esc(p.name)}</h3><div class="group">
    <div class="hero slim">${phaseStrip(ph)}</div>
    ${ph.map(x => `<div class="field"><span class="lbl"><span class="tile" style="--t:${PHASES[x.kind].color}">${icon(PHASES[x.kind].icon)}</span>${KINDS[x.kind]}</span><span class="val">${fmtDay(x.start)}<small>${x.current ? `seit ${x.days} ${x.days === 1 ? 'Tag' : 'Tagen'}` : `${x.days} ${x.days === 1 ? 'Tag' : 'Tage'} lang`}</small></span></div>`).join('')}</div>`).join('');

  return `${header('Grafik')}
    ${waterCard(plants, entries)}
    ${trendHtml}
    ${tl ? `<h2 class="title2">Phasen</h2>${tl}` : ''}`;
}

function more() {
  const plants = runPlants(S.currentRunId);
  const p2 = plants[1];
  // Beleuchtung und Lampenabstand: Tipp auf die Zeile klappt ein Zahlenrad auf (wie in den iOS-Einstellungen)
  const startFields = (p) => Object.entries(PARAMS).map(([k, v]) => {
    const w = WHEELS[k];
    if (!w) return `<div class="field"><label class="lbl" for="s-${k}-${p.id}">${v.label}</label><span class="unit"><input id="s-${k}-${p.id}" type="number" inputmode="decimal" step="any" data-start="${k}" data-plant="${p.id}" value="${p.start[k] ?? ''}" placeholder="–">${v.unit}</span></div>`;
    const id = `${k}-${p.id}`;
    return `<button type="button" class="field pick-row" data-expand="${id}" aria-expanded="false" aria-controls="x-${id}"><span class="lbl">${v.label}</span><span class="val" id="v-${id}">${p.start[k] != null ? `${fmtNum(p.start[k])} ${v.unit}` : '–'}</span></button>
      <div class="expand" id="x-${id}"><div><div class="wheel" data-min="${w.min}" data-max="${w.max}" data-step="${w.step}" data-unit="${v.unit}" aria-label="${v.label}"><input type="hidden" data-start-wheel="${k}" data-plant="${p.id}" value="${p.start[k] ?? w.start}"></div></div></div>`;
  }).join('');
  const plantCard = (p) => `<div class="group" style="--pc:${plantColor(p)}">
      <div class="field"><label class="lbl" for="n-${p.id}">Name</label><input id="n-${p.id}" data-name="${p.id}" value="${esc(p.name)}" maxlength="24"></div>${startFields(p)}</div>`;
  return `${header('Mehr')}
    <h3 class="sec">Pflanzen</h3>
    ${plantCard(plants[0])}
    <div class="group"><div class="field"><span class="lbl">Zweite Pflanze</span><label class="switch"><input type="checkbox" data-toggle2 ${p2?.active ? 'checked' : ''} aria-label="Zweite Pflanze"></label></div></div>
    ${p2?.active ? plantCard(p2) : ''}
    <p class="hint">Das sind die Startwerte. Spätere Änderungen hältst du mit der Aktion „Umgebung“ fest.</p>
    <h3 class="sec">Messwerte</h3>
    <div class="group">
      <button type="button" class="field pick-row" data-expand="set-leaf" aria-expanded="false" aria-controls="x-set-leaf"><span class="lbl">Blatt kühler als Luft</span><span class="val" id="v-set-leafOffset">${fmtNum(leafOffset())} °C</span></button>
      <div class="expand" id="x-set-leaf"><div><div class="wheel" data-min="0" data-max="5" data-step="0.5" data-dec="1" data-unit="°C" aria-label="Blatt kühler als Luft"><input type="hidden" data-setting-wheel="leafOffset" value="${leafOffset()}"></div></div></div>
      <button type="button" class="field pick-row advice" data-advice="dli:${plants[0].id}"><span class="lbl">Licht je Phase</span><span class="val">PPFD und DLI</span><span class="chev" aria-hidden="true"></span></button>
    </div>
    <p class="hint">Für den VPD. Unter LED ist das Blatt meist 0–1 °C kühler als die Luft, unter HPS eher 2–3 °C. Mit einem Infrarot-Thermometer kannst du es nachmessen. Alle VPD-Werte rechnen mit dieser Einstellung, auch die bisherigen.</p>
    <h3 class="sec">Durchgang</h3>
    <div class="group"><button class="link" data-finish>${icon('archive')} Durchgang abschließen</button></div>
    <p class="hint">Archiviert alle Einträge und beginnt einen neuen Durchgang mit denselben Pflanzen. Alte Durchgänge bleiben im Verlauf lesbar.</p>
    <h3 class="sec">Sicherung</h3>
    <div class="group">
      <div class="field"><span class="lbl">Letzte Sicherung</span><span class="val">${S.lastBackup ? (b => b === 0 ? 'heute' : b === 1 ? 'gestern' : `vor ${b} Tagen`)(dayNumber(S.lastBackup) - 1) : 'noch nie'}</span></div>
      <button class="link" data-export>${icon('share')} Sicherung exportieren</button>
      <label class="link pick">${icon('upload')} Sicherung importieren<input type="file" accept=".json,application/json" data-import></label>
    </div>
    <p class="hint">Der Export enthält alle Durchgänge, Einträge und Fotos als eine Datei. Lege sie in iCloud Drive ab. Ein Import ersetzt alle Daten in der App. ${persisted === true ? 'Das iPhone hat der App dauerhaften Speicher zugesagt: Die Daten werden auch bei knappem Speicher nicht automatisch gelöscht.' : persisted === false ? 'Das iPhone hat der App keinen dauerhaften Speicher zugesagt. Bei sehr knappem Speicher kann es die Daten löschen, sichere deshalb regelmäßig.' : 'Die Daten liegen nur auf diesem Gerät, sichere deshalb regelmäßig.'}</p>
    <h3 class="sec">Installation</h3>
    <p class="hint">In Safari auf <b>Teilen</b> und dann <b>Zum Home-Bildschirm</b> tippen. Die App läuft danach auch offline.</p>`;
}

// Fotos nach dem Rendern nachladen
async function hydratePhotos() {
  for (const img of document.querySelectorAll('img[data-photo]:not([src])')) {
    const id = img.dataset.photo;
    if (!photoUrls.has(id)) {
      const blob = await dbGet('photos', id);
      if (!blob) continue;
      photoUrls.set(id, URL.createObjectURL(blob));
    }
    img.onload = () => img.classList.add('ok');
    img.src = photoUrls.get(id);
    if (img.complete) img.classList.add('ok');
  }
}

// ---------- Sheets ----------
function openSheet(type, entry = null) {
  ui.sheet = { type, entry };
  const plants = activePlants();
  const sel = entry ? entry.plantIds : plants.map(p => p.id);
  const chips = plants.length > 1 ? `<div class="chips">${plants.map(p => `<label class="chip" style="--pc:${plantColor(p)}"><input type="checkbox" name="plant" value="${p.id}" ${sel.includes(p.id) ? 'checked' : ''}><span class="dot"></span>${esc(p.name)}</label>`).join('')}</div>` : '';
  const d = entry?.data ?? {};
  let body = '';
  if (type === 'water') {
    const last = entry ? d : (lastWaterAmounts(runEntries()) ?? { top: 1, bottom: 0 });
    const products = [...new Set(S.entries.flatMap(e => [e.data.feed?.product, e.type === 'feed' ? e.data.product : null]).filter(Boolean))];
    const wcol = (name, label, val) => `<div class="wheel-col"><span>${label}</span><div class="wheel" data-min="0" data-max="${Math.max(5, Math.ceil(+val || 0))}" data-step="0.1" data-dec="1" data-unit="l" aria-label="${label}"><input type="hidden" name="${name}" value="${(+val).toFixed(1)}"></div></div>`;
    body = `<div class="group"><div class="field col wheel-field"><div class="wheels">${wcol('top', 'Von oben', last.top)}${wcol('bottom', 'Von unten', last.bottom)}</div></div>
      <div class="field"><span class="lbl">Gesamt</span><span class="total" id="total">${fmtL(last.top + last.bottom)}</span></div></div>
      <details class="group" ${d.feed ? 'open' : ''}><summary>Mit Dünger</summary>
        <div class="field"><label class="lbl">Produkt</label><input name="product" list="products" value="${esc(d.feed?.product ?? '')}" placeholder="Name"><datalist id="products">${products.map(p => `<option value="${esc(p)}">`).join('')}</datalist></div>
        ${doseField(d.feed?.dose)}
      </details>
      <details class="group" data-measure ${d.ph != null || d.ec != null ? 'open' : ''}><summary>Messwerte (pH, EC)</summary>
        <div class="field col wheel-field"><div class="wheels">${wheelCol('ph', 'pH', d.ph ?? lastMeasure('ph', 6.2), { min: 4, max: 8.5, step: 0.1, dec: 1, unit: '' })}${wheelCol('ec', 'EC (mS/cm)', d.ec ?? lastMeasure('ec', 1.2), { min: 0, max: 4, step: 0.1, dec: 1, unit: '' })}</div></div>
      </details>`;
  } else if (type === 'feed') {
    const products = [...new Set(S.entries.flatMap(e => [e.data.feed?.product, e.type === 'feed' ? e.data.product : null]).filter(Boolean))];
    body = `<div class="group"><div class="field"><label class="lbl">Produkt</label><input name="product" list="products" value="${esc(d.product ?? '')}" placeholder="Name" required><datalist id="products">${products.map(p => `<option value="${esc(p)}">`).join('')}</datalist></div>
      ${doseField(d.dose)}</div>`;
  } else if (type === 'env') {
    body = `<div class="group"><div class="field"><label class="lbl">Was</label><select name="param">${Object.entries(PARAMS).map(([k, v]) => `<option value="${k}" ${d.param === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>
      <div class="field"><span class="lbl">Bisher</span><span class="from" id="from"></span></div>
      <div id="to-field">${toField(d.param ?? 'light', d.to)}</div></div>`;
  } else if (type === 'climate') {
    const lc = [...runEntries()].sort(byTsDesc).find(e => e.type === 'climate')?.data;
    const t = d.temp ?? lc?.temp ?? 24, h = d.rh ?? lc?.rh ?? 60;
    body = `<div class="group"><div class="field col wheel-field"><div class="wheels">${wheelCol('temp', 'Temperatur', t, { min: 10, max: 40, step: 0.5, dec: 1, unit: '°C' })}${wheelCol('rh', 'Luftfeuchte', h, { min: 15, max: 95, step: 1, dec: 0, unit: '%' })}</div></div>
      <div class="field"><span class="lbl">VPD</span><span class="val" id="vpd-live">${vpdLiveHtml(t, h, sheetStage(null, entry))}</span></div></div>
      <p class="hint sheet-hint">Berechnet mit einem Blatt ${fmtNum(leafOffset())} °C kühler als die Luft (einstellbar unter Mehr). Ziele je Phase: <span id="vpd-targets">${vpdTargets(sheetStage(null, entry)?.key)}</span>.</p>
      <details class="group" data-ppfd ${d.ppfd != null ? 'open' : ''}><summary>Licht gemessen (PPFD)</summary>
        <div class="field col wheel-field"><span class="lbl">PPFD in µmol/m²/s</span><div class="wheel" data-min="0" data-max="1500" data-step="25" data-unit="" aria-label="PPFD"><input type="hidden" name="ppfd" value="${d.ppfd ?? lastPpfd()}"></div></div>
        <button type="button" class="field pick-row" data-expand="sheet-hours" aria-expanded="false" aria-controls="x-sheet-hours"><span class="lbl">Lichtdauer</span><span class="val" id="v-sheet-hours">${fmtNum(sheetHours())} h${sheetHoursSet() ? '' : '<small>angenommen, tippen zum Ändern</small>'}</span></button>
        <div class="expand" id="x-sheet-hours"><div><div class="wheel" data-min="0" data-max="24" data-step="1" data-unit="h" aria-label="Lichtdauer"><input type="hidden" name="hours_set" value="${sheetHours()}"></div></div></div>
        <div class="field"><span class="lbl">DLI</span><span class="val" id="dli-live">${dliLiveHtml(d.ppfd ?? lastPpfd(), sheetHours(), sheetStage(null, entry))}</span></div>
      </details>
      <p class="hint sheet-hint">PPFD in Höhe der Blattspitzen messen, z. B. mit einem PAR-Messgerät oder einer Licht-App. Änderst du hier die Lichtdauer, wird das auch als Umgebung-Eintrag gespeichert und gilt ab dann überall.</p>`;
  } else if (type === 'milestone') {
    body = `<div class="group checks">${Object.entries(KINDS).map(([k, v]) => `<label class="field"><span class="lbl"><span class="tile" style="--t:${PHASES[k].color}">${icon(PHASES[k].icon)}</span>${v}</span><input type="radio" name="kind" value="${k}" ${d.kind === k ? 'checked' : ''} required><span class="tick">${icon('check')}</span></label>`).join('')}</div>`;
  } else if (type === 'photo') {
    body = entry ? `<img data-photo="${d.photoId}" alt="" class="shot">`
      : `<label class="file" id="filebox">${icon('camera')}<br>Foto aufnehmen oder auswählen<input type="file" name="photo" accept="image/*" required></label>`;
  }
  const noteField = `<div class="field col"><label class="lbl">${type === 'note' ? 'Notiz' : 'Notiz (optional)'}</label><textarea name="note" rows="${type === 'note' ? 4 : 2}" ${type === 'note' ? 'required' : ''}>${esc(entry?.note ?? '')}</textarea></div>`;
  $('#sheet').innerHTML = `<div class="grip"></div>
    <div class="nav"><button type="button" data-close>Abbrechen</button><h2>${TYPES[type].label}</h2><button type="submit" form="form" class="save">${entry ? 'Speichern' : 'Hinzufügen'}</button></div>
    <form id="form">${chips}${body}<div class="group">${noteField}
      <div class="field"><label class="lbl">Zeitpunkt</label><input type="datetime-local" name="ts" value="${entry?.ts ?? localIso()}" max="${localIso().slice(0, 10)}T23:59" required></div></div>
      ${entry ? `<div class="group"><button class="link danger" type="button" data-delete>${icon('trash')} Eintrag löschen</button></div>` : ''}
    </form>`;
  document.body.classList.add('sheet-open');
  refreshEnvFrom();
  document.querySelectorAll('#sheet .wheel').forEach(wheel);
  hydratePhotos();
}
function closeSheet() { ui.sheet = null; document.body.classList.remove('sheet-open'); afterOverlayClose(); }

function selectedPlantIds(form) {
  const ids = [...form.querySelectorAll('input[name=plant]:checked')].map(i => i.value);
  return ids.length ? ids : activePlants().map(p => p.id);
}
// Klima-Fenster: Unterphase der ersten gewählten Pflanze zum eingetragenen Zeitpunkt (für die Bewertung der Live-Werte)
function sheetStage(form, entry) {
  const id = form ? selectedPlantIds(form)[0] : (entry?.plantIds[0] ?? activePlants()[0]?.id);
  const p = S.plants.find(p => p.id === id);
  if (!p) return null;
  const ts = form?.ts.value || entry?.ts || localIso();
  return stageFor(p, runEntries().filter(e => e.ts <= ts), new Date(ts));
}
// Zahl in der Farbe der Bewertung, darunter Urteil und Ziel der Unterphase
const ratedHtml = (text, rate, target) => !rate ? `<b class="total">${text}</b>`
  : `<b class="total${rate === 'ok' ? '' : ' warn'}">${text}</b><small>${rate === 'ok' ? 'passt' : rate === 'low' ? 'zu niedrig' : 'zu hoch'}, Ziel ${target}</small>`;
const vpdLiveHtml = (t, h, stg) => { const v = vpd(t, h, leafOffset()); return ratedHtml(`${fmtKpa(v)} kPa`, vpdRating(v, stg?.key), stg && `${fmtKpa(stg.vpd[0])}–${fmtKpa(stg.vpd[1])}`); };
const dliLiveHtml = (ppfd, h, stg) => { const d = dli(ppfd, h); return ratedHtml(`${fmtNum(d)} mol/m²/Tag`, dliRating(d, stg?.key), stg && `${stg.dli[0]}–${stg.dli[1]} für „${stg.label}“`); };
// VPD-Ziele aller Unterphasen als Text, direkt aus den Werten, mit denen die App bewertet. Aufeinanderfolgende Unterphasen
// mit gleichem Ziel stehen zusammen, die aktuelle ist hervorgehoben.
function vpdTargets(current) {
  const groups = [];
  for (const [key, s] of Object.entries(STAGES)) {
    const last = groups.at(-1);
    if (last && last.vpd[0] === s.vpd[0] && last.vpd[1] === s.vpd[1]) { last.labels.push(s.label); last.keys.push(key); }
    else groups.push({ vpd: s.vpd, labels: [s.label], keys: [key] });
  }
  return groups.map(g => {
    const words = g.labels.map(l => l.split(' '));
    // „Frühes Wachstum“ + „Spätes Wachstum“ -> „Frühes/Spätes Wachstum“
    const name = g.labels.length > 1 && words.every(w => w.length === 2 && w[1] === words[0][1]) ? `${words.map(w => w[0]).join('/')} ${words[0][1]}` : g.labels.join('/');
    const text = `${name} ${fmt1(g.vpd[0])}–${fmt1(g.vpd[1])}`;
    return g.keys.includes(current) ? `<b>${text}</b>` : text;
  }).join(', ') + ' kPa';
}
// Für das Klima-Fenster: letzte PPFD-Messung und Lichtdauer der ersten aktiven Pflanze
const lastPpfd = () => [...runEntries()].sort(byTsDesc).find(e => e.type === 'climate' && e.data.ppfd != null)?.data.ppfd ?? 400;
// Ist die Lichtdauer für die erste aktive Pflanze eingetragen (oder nur angenommen)?
function sheetHoursSet() {
  const p = activePlants()[0];
  return p ? currentEnv(p, runEntries()).hours != null : false;
}
function sheetHours() {
  const p = activePlants()[0];
  if (!p) return 18;
  const entries = runEntries();
  return lightHours(currentEnv(p, entries), phases(p, entries).at(-1)?.kind) ?? 18;
}

// Ein Rad in einer Spalte (für zwei Räder nebeneinander)
const wheelCol = (name, label, val, { min, max, step, dec, unit }) =>
  `<div class="wheel-col"><span>${label}</span><div class="wheel" data-min="${min}" data-max="${max}" data-step="${step}" data-dec="${dec}" data-unit="${unit}" aria-label="${label}"><input type="hidden" name="${name}" value="${val}"></div></div>`;
// Letzter gemessener pH bzw. EC beim Gießen, sonst Standardwert
const lastMeasure = (k, fallback) => [...S.entries].sort(byTsDesc).find(e => e.type === 'water' && e.data[k] != null)?.data[k] ?? fallback;

// Dünger-Dosis als Zahlenrad (0–10 ml/l in 0,5er-Schritten); Startwert: zuletzt verwendete Dosis
function lastDose() {
  const e = [...S.entries].sort(byTsDesc).find(e => e.type === 'feed' || e.data?.feed);
  return e ? (e.type === 'feed' ? e.data.dose : e.data.feed.dose) : 2;
}
const doseField = (value) => `<div class="field col wheel-field"><span class="lbl">Dosis</span><div class="wheel" data-min="0" data-max="${Math.max(10, Math.ceil(+value || 0))}" data-step="0.5" data-dec="1" data-unit="ml/l" aria-label="Dosis"><input type="hidden" name="dose" value="${value ?? lastDose()}"></div></div>`;

// Neuer Wert: Beleuchtung und Lampenabstand über ein Zahlenrad, Topfgröße als Zahl
const WHEELS = { light: { min: 0, max: 100, step: 10, start: 50 }, lamp: { min: 10, max: 100, step: 5, start: 40 }, hours: { min: 0, max: 24, step: 1, start: 18 } };
function toField(param, value) {
  const w = WHEELS[param];
  if (w) {
    const form = $('#form');
    const cur = value ?? (form ? currentEnv(S.plants.find(p => p.id === selectedPlantIds(form)[0]), runEntries())[param] : activePlants().map(p => currentEnv(p, runEntries())[param]).find(v => v != null));
    return `<div class="field col wheel-field"><span class="lbl">Neu</span><div class="wheel" data-min="${w.min}" data-max="${w.max}" data-step="${w.step}" data-unit="${PARAMS[param].unit}"><input type="hidden" name="to" value="${cur ?? w.start}"></div></div>`;
  }
  return `<div class="field"><label class="lbl" for="to-in">Neu</label><input id="to-in" name="to" type="number" step="any" inputmode="decimal" value="${value ?? ''}" placeholder="${PARAMS[param].unit}" required></div>`;
}
function swapToField() {
  const box = $('#to-field');
  if (!box) return;
  box.innerHTML = toField($('#form').param.value);
  wheel(box.querySelector('.wheel'));
}

function refreshEnvFrom() {
  const form = $('#form'); const el = $('#from');
  if (!form || !el) return;
  const param = form.param.value;
  const stored = ui.sheet.entry?.data.from;
  const vals = selectedPlantIds(form).map(id => {
    const p = S.plants.find(p => p.id === id);
    const v = stored ? stored[id] : currentEnv(p, runEntries())[param];
    return `${activePlants().length > 1 ? esc(p.name) + ' ' : ''}${fmtNum(v)} ${PARAMS[param].unit}`;
  });
  el.textContent = vals.join(', ');
}

async function resizeImage(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(res => c.toBlob(res, 'image/jpeg', 0.82));
}

async function submitSheet(form) {
  const { type, entry } = ui.sheet;
  const f = new FormData(form);
  const num = (k) => parseFloat(String(f.get(k)).replace(',', '.'));
  const plantIds = selectedPlantIds(form);
  let data = {};
  if (type === 'water') {
    const product = String(f.get('product') ?? '').trim();
    data = { top: num('top') || 0, bottom: num('bottom') || 0, feed: product ? { product, dose: num('dose') || 0 } : null };
    if (form.querySelector('details[data-measure]')?.open) { data.ph = num('ph'); data.ec = num('ec'); }
  } else if (type === 'feed') data = { product: String(f.get('product')).trim(), dose: num('dose') };
  else if (type === 'env') {
    const param = f.get('param');
    const from = entry?.data.from ?? Object.fromEntries(plantIds.map(id => [id, currentEnv(S.plants.find(p => p.id === id), runEntries())[param]]));
    data = { param, to: num('to'), from };
  } else if (type === 'milestone') {
    const kind = f.get('kind');
    const dupes = runEntries().filter(e => e.type === 'milestone' && e.data.kind === kind && e.id !== entry?.id && e.plantIds.some(id => plantIds.includes(id)));
    if (dupes.length && !(await askSheet({ title: `„${KINDS[kind]}“ ist schon eingetragen`, message: 'Der bisherige Eintrag wird durch dieses Datum ersetzt.', actions: [{ label: 'Datum ersetzen', value: true, bold: true }] }))) return;
    for (const dupe of dupes) {
      dupe.plantIds = dupe.plantIds.filter(id => !plantIds.includes(id));
      if (!dupe.plantIds.length) S.entries = S.entries.filter(e => e !== dupe);
    }
    data = { kind };
  } else if (type === 'climate') {
    data = { temp: num('temp'), rh: num('rh') };
    if (form.querySelector('details[data-ppfd]')?.open) data.ppfd = num('ppfd');
  } else if (type === 'photo') {
    if (entry) data = entry.data;
    else {
      const file = f.get('photo');
      if (!file?.size) return;
      let blob;
      try { blob = await resizeImage(file); }
      catch { haptic('warning'); alertSheet('Foto nicht lesbar', 'Dieses Bild konnte nicht verarbeitet werden. Wähle ein anderes Foto.'); return; }
      data = { photoId: uid() };
      try { await dbPut('photos', data.photoId, blob); } catch (err) { reportSaveError(err, 'Das Foto'); return; }
    }
  }
  const note = String(f.get('note') ?? '').trim() || null;
  const ts = String(f.get('ts')).slice(0, 16);
  if (type === 'climate' && form.querySelector('#x-sheet-hours .wheel')?.dataset.live) {
    const to = num('hours_set');
    const changed = plantIds.filter(id => currentEnv(S.plants.find(p => p.id === id), runEntries()).hours !== to);
    if (changed.length) S.entries.push({ id: uid(), runId: S.currentRunId, ts, plantIds: changed, type: 'env',
      data: { param: 'hours', to, from: Object.fromEntries(changed.map(id => [id, currentEnv(S.plants.find(p => p.id === id), runEntries()).hours ?? null])) }, note: null });
  }
  if (entry) Object.assign(entry, { ts, plantIds, data, note });
  else { const id = uid(); S.entries.push({ id, runId: S.currentRunId, ts, plantIds, type, data, note }); ui.flash = id; }
  // Speichern fehlgeschlagen: ein schon abgelegtes neues Foto wieder entfernen
  try { await save(); } catch (err) { if (type === 'photo' && !entry) dbDel('photos', data.photoId).catch(() => {}); throw err; }
  haptic('success');
  closeSheet();
  render();
  toast(entry ? 'Gespeichert' : `${TYPES[type].label} hinzugefügt`);
}

// entryTitle liefert HTML (Sonderzeichen kodiert). Für Meldungen und Menüs wird daraus wieder reiner Text.
const plain = (html) => Object.assign(document.createElement('div'), { innerHTML: html }).textContent;
const shortTitle = (e) => e.type === 'note' ? 'Notiz' : plain(entryTitle(e)[0]);

// Löschen ohne Nachfrage, dafür mit „Rückgängig“. Ein Foto wird erst entfernt, wenn die Frist abgelaufen ist.
async function deleteEntry(entry, wrap = null) {
  const idx = S.entries.indexOf(entry);
  if (idx < 0) return;
  haptic('warning');
  if (ui.sheet) closeSheet();
  await collapse(wrap ?? document.querySelector(`.swipe[data-id="${entry.id}"]`));
  S.entries.splice(idx, 1);
  await save(); render();
  const undo = await toast(`${shortTitle(entry)} gelöscht`, { action: 'Rückgängig', duration: 5000 });
  if (undo) {
    S.entries.splice(Math.min(idx, S.entries.length), 0, entry);
    ui.flash = entry.id;
    await save(); render();
  } else if (entry.type === 'photo' && !S.entries.some(e => e.data?.photoId === entry.data.photoId)) {
    await dbDel('photos', entry.data.photoId);
  }
}

// Lange drücken auf einen Eintrag
async function entryMenu(id) {
  const entry = S.entries.find(e => e.id === id);
  if (!entry) return;
  const live = entry.runId === S.currentRunId;
  const canCopy = live && !['photo', 'milestone', 'env'].includes(entry.type);
  const actions = live ? [{ label: 'Bearbeiten', value: 'edit' }, ...(canCopy ? [{ label: 'Mit heutigem Datum wiederholen', value: 'copy' }] : []), { label: 'Löschen', value: 'delete', role: 'destructive' }]
    : [{ label: 'Ansehen', value: 'edit' }];
  const [title, sub] = entryTitle(entry);
  const pick = await askSheet({ title: plain(title), message: `${fmtDay(entry.ts)}, ${fmtTime(entry.ts)}${sub ? ` · ${plain(sub)}` : ''}`, actions });
  if (pick === 'edit') { if (!live) return toast('Archivierte Durchgänge sind nur lesbar'); openSheet(entry.type, entry); }
  else if (pick === 'copy') {
    const copy = { ...structuredClone(entry), id: uid(), ts: localIso() };
    delete copy.checkId;
    S.entries.push(copy); ui.flash = copy.id;
    await save(); haptic('success'); render(); toast(`${TYPES[entry.type].label} wiederholt`);
  }
  else if (pick === 'delete') deleteEntry(entry);
}

// ---------- Mehr: Durchgang, Export, Import ----------
async function finishRun() {
  if (!(await askSheet({ title: 'Durchgang abschließen?', message: 'Alle Einträge werden archiviert und ein neuer Durchgang mit denselben Pflanzen beginnt. Alte Durchgänge bleiben im Verlauf lesbar.', actions: [{ label: 'Durchgang abschließen', value: true, bold: true }] }))) return;
  const old = runPlants(S.currentRunId);
  const entries = runEntries(S.currentRunId);
  S.runs.find(r => r.id === S.currentRunId).endedAt = localIso();
  const { run, plants } = newRun(old.map(p => p.name), old.map(p => currentEnv(p, entries)), old[1]?.active ?? false);
  S.runs.push(run); S.plants.push(...plants); S.currentRunId = run.id; ui.runId = run.id;
  await save(); haptic('success'); render(); toast('Neuer Durchgang gestartet');
}

const blobToDataUrl = (blob) => new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });
async function exportBackup() {
  const photos = {};
  for (const id of await dbKeys('photos')) photos[id] = await blobToDataUrl(await dbGet('photos', id));
  const json = JSON.stringify({ app: 'growlog', version: 1, exportedAt: localIso(), state: S, photos });
  const name = `growlog-${localIso().slice(0, 10)}.json`;
  const file = new File([json], name, { type: 'application/json' });
  const done = async () => { S.lastBackup = localIso(); await save(); if (ui.tab === 'more') render(); };
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Growlog-Sicherung' }); return done(); } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return done();
}
async function importBackup(file) {
  let data;
  const bad = () => { haptic('warning'); return alertSheet('Keine Growlog-Sicherung', 'Wähle die JSON-Datei, die du unter „Sicherung exportieren“ gespeichert hast.'); };
  try { data = JSON.parse(await file.text()); } catch { return bad(); }
  if (data?.app !== 'growlog' || !Array.isArray(data.state?.entries) || !Array.isArray(data.state?.plants)) return bad();
  if (!(await askSheet({ title: `Sicherung vom ${fmtDay(data.exportedAt)} importieren?`, message: 'Alle Daten, die jetzt in der App sind, werden durch die Sicherung ersetzt.', actions: [{ label: 'Importieren und ersetzen', value: true, role: 'destructive' }] }))) return;
  await dbClear('photos');
  for (const [id, url] of Object.entries(data.photos ?? {})) await dbPut('photos', id, await (await fetch(url)).blob());
  S = data.state; await save();
  await draft.clear(); // ein angefangener Check gehörte zu den alten Daten
  location.reload();
}

// ---------- Ereignisse (eine Delegation für alles) ----------
document.addEventListener('click', async (ev) => {
  if (isHapticTarget(ev.target)) return;
  const t = ev.target.closest('[data-grp-toggle],[data-doctor],[data-check],[data-advice],[data-expand],[data-tab],[data-new],[data-entry],[data-close],[data-delete],[data-swipe-del],[data-fplant],[data-ftype],[data-week],[data-pt],[data-finish],[data-export],.scrim,.lightbox,img[data-photo]');
  if (!t) return;
  const d = t.dataset;
  if (d.tab || d.new || d.fplant || d.ftype || d.expand || d.advice) haptic();
  if (d.grpToggle) {
    // Pflanzencheck im Verlauf auf- oder zuklappen (ohne neu zu zeichnen, damit die Bewegung sichtbar bleibt)
    const open = !ui.openChecks.has(d.grpToggle), g = t.closest('.grp');
    if (open) ui.openChecks.add(d.grpToggle); else ui.openChecks.delete(d.grpToggle);
    haptic();
    g.classList.toggle('open', open); g.querySelector('.expand').classList.toggle('open', open); t.setAttribute('aria-expanded', String(open));
    return;
  }
  if (d.advice) { showAdvice(d.advice); return; }
  if (d.doctor != null) { if (!isCurrent()) { ui.runId = S.currentRunId; render(); } getDoctor().open(); return; }
  if (d.check != null) { if (!isCurrent()) { ui.runId = S.currentRunId; render(); } getCheck().start(); return; }
  if (d.expand) {
    const box = $(`#x-${d.expand}`), open = !box.classList.contains('open');
    document.querySelectorAll('.expand.open').forEach(x => { x.classList.remove('open'); document.querySelector(`[data-expand="${x.id.slice(2)}"]`)?.setAttribute('aria-expanded', 'false'); });
    box.classList.toggle('open', open); t.setAttribute('aria-expanded', String(open));
    wheel(box.querySelector('.wheel'));
    return;
  }
  if (d.tab) { const same = ui.tab === d.tab; ui.tab = d.tab; ui.chartWeek = null; ui.trendSel = null; if (d.tab === 'home' || d.tab === 'more') ui.runId = S.currentRunId; render(); window.scrollTo({ top: 0, behavior: same ? 'smooth' : 'instant' }); $(`.tab[data-tab="${d.tab}"]`)?.classList.add('pop'); }
  else if (d.new) { if (!isCurrent()) { ui.runId = S.currentRunId; render(); } openSheet(d.new); }
  else if (d.entry) { if (!isCurrent()) return toast('Archivierte Durchgänge sind nur lesbar'); const e = S.entries.find(e => e.id === d.entry); openSheet(e.type, e); }
  else if (t.matches('[data-close],.scrim')) closeSheet();
  else if (d.delete != null) deleteEntry(ui.sheet.entry);
  else if (d.swipeDel) { const e = S.entries.find(e => e.id === d.swipeDel); if (e) deleteEntry(e, t.closest('.swipe')); }
  else if (d.fplant) { ui.filterPlant = ui.filterPlant === d.fplant ? null : d.fplant; render(); }
  else if (d.ftype) { ui.filterType = ui.filterType === d.ftype ? null : d.ftype; render(); }
  else if (d.week) { haptic(); ui.chartWeek = ui.chartWeek === +d.week ? null : +d.week; render(); }
  else if (d.pt) { haptic(); ui.trendSel = ui.trendSel === d.pt ? null : d.pt; render(); }
  else if (d.finish != null) finishRun();
  else if (d.export != null) exportBackup();
  else if (t.matches('.lightbox')) t.remove();
});
document.addEventListener('dblclick', (ev) => {
  const img = ev.target.closest('.sheet img[data-photo]');
  if (img) document.body.insertAdjacentHTML('beforeend', `<div class="lightbox"><img src="${img.src}" alt=""></div>`);
});
// Doppeltes Antippen verhindern: Speichern kann (z. B. beim Verkleinern eines Fotos) einen Moment dauern
let saving = false;
document.addEventListener('submit', async (ev) => {
  if (ev.target.id !== 'form') return;
  ev.preventDefault();
  if (saving) return;
  saving = true;
  const btn = $('#sheet .save'); btn?.setAttribute('aria-busy', 'true');
  try { await submitSheet(ev.target); } finally { saving = false; btn?.removeAttribute('aria-busy'); }
});
let startSaveTimer;
document.addEventListener('input', (ev) => {
  const t = ev.target, form = $('#form');
  if (t.closest('.ck')) return;
  if (t.dataset.startWheel && t.closest('.wheel')?.dataset.live) {
    const k = t.dataset.startWheel, p = S.plants.find(p => p.id === t.dataset.plant);
    p.start[k] = parseFloat(t.value);
    $(`#v-${k}-${p.id}`).textContent = `${fmtNum(p.start[k])} ${PARAMS[k].unit}`;
    clearTimeout(startSaveTimer); startSaveTimer = setTimeout(save, 400);
    return;
  }
  // Klima-Fenster: Live-Werte neu bewerten (auch wenn Pflanze oder Zeitpunkt geändert werden, denn davon hängt die Unterphase ab)
  const climate = form && ui.sheet?.type === 'climate', who = t.name === 'plant' || t.name === 'ts';
  if (climate && (t.name === 'temp' || t.name === 'rh' || who)) $('#vpd-live').innerHTML = vpdLiveHtml(+form.temp.value, +form.rh.value, sheetStage(form));
  if (climate && who) $('#vpd-targets').innerHTML = vpdTargets(sheetStage(form)?.key);
  if (climate && (t.name === 'ppfd' || t.name === 'hours_set' || who)) {
    const h = +form.hours_set.value;
    $('#dli-live').innerHTML = dliLiveHtml(+form.ppfd.value, h, sheetStage(form));
    if (t.name === 'hours_set' && t.closest('.wheel')?.dataset.live) $('#v-sheet-hours').textContent = `${fmtNum(h)} h`;
  }
  if (t.dataset.settingWheel && t.closest('.wheel')?.dataset.live) {
    S.settings = { ...(S.settings ?? {}), [t.dataset.settingWheel]: parseFloat(t.value) };
    $(`#v-set-${t.dataset.settingWheel}`).textContent = `${fmtNum(parseFloat(t.value))} °C`;
    clearTimeout(startSaveTimer); startSaveTimer = setTimeout(save, 400);
    return;
  }
  if (form && (t.name === 'top' || t.name === 'bottom')) $('#total').textContent = fmtL((+form.top.value || 0) + (+form.bottom.value || 0));
});
document.addEventListener('change', async (ev) => {
  const t = ev.target, d = t.dataset;
  if (t.closest('.ck')) return;
  if (t.name === 'param') { refreshEnvFrom(); swapToField(); }
  else if (t.name === 'plant') refreshEnvFrom();
  else if (t.name === 'photo' && t.files[0]) { const box = $('#filebox'); box.insertAdjacentHTML('afterbegin', `<img src="${URL.createObjectURL(t.files[0])}" alt="">`); box.querySelector('svg')?.remove(); }
  else if (d.run) { ui.runId = t.value; ui.filterPlant = null; render(); }
  else if (d.name) { S.plants.find(p => p.id === d.name).name = t.value.trim() || 'Pflanze'; await save(); }
  else if (d.start) { const p = S.plants.find(p => p.id === d.plant); p.start[d.start] = t.value === '' ? null : parseFloat(t.value); await save(); }
  else if (d.toggle2 != null) { runPlants(S.currentRunId)[1].active = t.checked; await save(); render(); }
  else if (d.import != null && t.files[0]) { const f = t.files[0]; t.value = ''; importBackup(f); }
});
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && check?.isOpen()) return; if (ev.key === 'Escape') { closeSheet(); document.querySelector('.lightbox')?.remove(); } });
// Foto im Verlauf: Tipp auf das Vorschaubild öffnet Vollbild statt des Bearbeiten-Sheets
document.addEventListener('click', (ev) => {
  const img = ev.target.closest('.row img[data-photo]');
  if (img) { ev.stopImmediatePropagation(); document.body.insertAdjacentHTML('beforeend', `<div class="lightbox"><img src="${img.src}" alt=""></div>`); }
}, true);

// Großer Titel wird beim Scrollen zur kompakten Leiste
const onScroll = () => document.body.classList.toggle('scrolled', window.scrollY > 44);
window.addEventListener('scroll', onScroll, { passive: true });

// ---------- Pflanzencheck ----------
// Zwischenstand eines laufenden Checks: eigener Schlüssel neben dem Hauptstand, damit er einen Neustart der App übersteht.
let draftMeta = null; // { savedAt }, solange ein angefangener Check gesichert ist (für den Hinweis auf der Startseite)
// Der Stand wird bei jedem Schritt geschrieben, das (große) Foto getrennt und nur, wenn es sich ändert.
// Alles hier ist Komfort: Scheitert das Sichern, läuft der Check trotzdem weiter.
const draft = {
  load: async () => {
    try {
      const d = await dbGet('state', 'checkDraft');
      if (!d) return null;
      d.st.photo = await dbGet('state', 'checkDraftPhoto').catch(() => null) ?? null;
      return d;
    } catch { return null; }
  },
  save: (d) => { draftMeta = { savedAt: d.savedAt }; return dbPut('state', 'checkDraft', d).catch(() => {}); },
  photo: (file) => (file ? dbPut('state', 'checkDraftPhoto', file) : dbDel('state', 'checkDraftPhoto')).catch(() => {}),
  clear: () => { draftMeta = null; return Promise.all([dbDel('state', 'checkDraft'), dbDel('state', 'checkDraftPhoto')]).catch(() => {}); },
};
const products = () => [...new Set(S.entries.flatMap(e => [e.data.feed?.product, e.type === 'feed' ? e.data.product : null]).filter(Boolean))];
let check;
const getCheck = () => check ??= createCheck({
  S: () => S, save, render, icon, esc, fmtL, fmtNum, fmtKpa, fmtDay, localIso, uid, plantColor,
  PHASES, KINDS, PARAMS, WHEELS, activePlants: () => activePlants(S.currentRunId), runEntries: () => runEntries(S.currentRunId),
  currentEnv, phases, plantStatus, nextWater, lastWaterAmounts, vpd, vpdRating, vpdAdvice, dli, dliRating, dliAdvice,
  lightHours, leafOffset, stageFor, ecRating, phRating, PH_RANGE, lastDose, lastMeasure, lastPpfd, products, resizeImage, dbPut,
  openDoctor: (pre, extra) => getDoctor().open(pre, extra), diagContext, lightTableSheet,
  afterClose: () => afterOverlayClose(), reportSaveError, dbDel, draft,
});

// ---------- Diagnose ----------
// Durchschnittlicher Abstand in Tagen zwischen Gießtagen (mehrere am selben Tag zählen einmal), mindestens zwei Gießtage nötig
function rhythm(waters) {
  const days = [...new Set(waters.map(w => w.ts.slice(0, 10)))];
  if (days.length < 2) return null;
  const gaps = days.slice(1).map((d, i) => dayNumber(`${days[i]}T12:00`, new Date(`${d}T12:00`)) - 1);
  return Math.max(1, Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length));
}
// Rohdaten für diag.js: letzte Messwerte mit Alter in Tagen, Gießrhythmus, Düngen, Umgebung
function diagContext(plant) {
  const entries = runEntries(S.currentRunId);
  const stg = stageFor(plant, entries);
  const m = latestMeasures(plant, entries, leafOffset());
  const env = currentEnv(plant, entries);
  const age = (ts) => ts ? dayNumber(ts) - 1 : null;
  const ph = phases(plant, entries).at(-1);
  const nw = nextWater(plant, entries, ph?.start);
  const waters = entries.filter(e => e.type === 'water' && e.plantIds.includes(plant.id)).sort((a, b) => a.ts < b.ts ? -1 : 1);
  const lastW = waters.at(-1);
  const fed = entries.filter(e => e.plantIds.includes(plant.id) && (e.type === 'feed' || e.data?.feed)).sort(byTsDesc)[0];
  const hours = lightHours(env, stg?.phase ?? ph?.kind) ?? 18;
  const tot = lastW ? (lastW.data.top || 0) + (lastW.data.bottom || 0) : 0;
  return {
    stage: stg?.key ?? null, flowerDay: stg?.phase === 'flower' ? stg.day : null,
    ph: m.water?.ph ?? null, phAge: age(m.water?.ts), ec: m.water?.ec ?? null, ecAge: age(m.water?.ts),
    temp: m.climate?.temp ?? null, rh: m.climate?.rh ?? null, vpd: m.climate?.vpd ?? null, climAge: age(m.climate?.ts),
    dli: m.light ? dli(m.light.ppfd, hours) : null, lightAge: age(m.light?.ts),
    lamp: env.lamp ?? null, lightPct: env.light ?? null, pot: env.pot ?? null,
    every: nw?.every ?? null, daysSinceWater: age(lastW?.ts), overdue: nw ? nw.daysLeft < 0 : false,
    // Stunden seit dem letzten Gießen und Abstand (Tage) zum Gießen davor: ein frisches Gießen erklärt kein Schadbild
    hoursSinceWater: lastW ? Math.max(0, (Date.now() - new Date(lastW.ts).getTime()) / 36e5) : null,
    gapBefore: waters.length > 1 ? dayNumber(waters.at(-2).ts, new Date(lastW.ts)) - 1 : null,
    // Üblicher Abstand über den ganzen Durchgang: mit allen Gießvorgängen bzw. ohne den letzten (als Vergleich für gapBefore)
    everAll: rhythm(waters), everBefore: rhythm(waters.slice(0, -1)),
    everFed: !!fed, daysSinceFeed: age(fed?.ts), bottomShare: tot ? (lastW.data.bottom || 0) / tot : 0,
  };
}
let doctor;
const getDoctor = () => doctor ??= createDoctor({
  S: () => S, save, render, icon, esc, uid, localIso, plantColor, STAGES, diagContext,
  activePlants: () => activePlants(S.currentRunId), setFlash: (id) => { ui.flash = id; },
  afterClose: () => afterOverlayClose(),
});

// ---------- Start ----------
(async () => {
  db = await openDb();
  S = (await dbGet('state', 'main')) ?? initialState();
  if (!(await dbGet('state', 'main'))) await save();
  ui.runId = S.currentRunId;
  render();
  rowGestures({ onDelete: (id, wrap) => { const e = S.entries.find(e => e.id === id); if (e) deleteEntry(e, wrap); }, onLongPress: entryMenu });
  sheetDrag($('#sheet'), { onClose: closeSheet, scrim: $('#scrim') });
  // Fotos ohne Eintrag (z. B. App geschlossen, bevor „Rückgängig“ abgelaufen war) aufräumen
  const used = new Set(S.entries.filter(e => e.type === 'photo').map(e => e.data.photoId));
  for (const id of await dbKeys('photos')) if (!used.has(id)) await dbDel('photos', id);
  // Angefangener Pflanzencheck: wurde die App mittendrin beendet (jünger als 30 Minuten), geht es direkt weiter.
  // Ältere oder bewusst zurückgestellte Checks werden beim nächsten Start des Checks angeboten.
  const d = await draft.load();
  if (d) {
    const age = Date.now() - d.savedAt;
    if (age > 12 * 3600e3 || d.runId !== S.currentRunId) draft.clear();
    else { draftMeta = { savedAt: d.savedAt }; if (age < 30 * 60e3 && !d.later) getCheck().start({ resume: d }); else render(); }
  }
  // Zurück aus dem Hintergrund oder Tageswechsel bei offener App: Anzeige auffrischen
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshIfStale(); });
  window.addEventListener('pageshow', refreshIfStale);
  setInterval(refreshIfStale, 60000);
  requestPersistence();
  if ('serviceWorker' in navigator) {
    // Neue Version: sobald der neue Service Worker übernimmt, einmal neu laden. Ist gerade ein Fenster offen
    // (Eingabe, Pflanzencheck, Diagnose), wartet das Neuladen, bis es geschlossen ist, damit keine Eingaben verloren gehen.
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloaded) return;
      if (busy()) { reloadPending = true; return; }
      reloaded = true; location.reload();
    });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
      // iOS hält Home-Screen-Apps im Hintergrund: beim Zurückkehren nach Updates sehen.
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(() => {});
  }
})();

// iOS darf Daten von Web-Apps löschen, wenn der Speicher knapp wird. Der dauerhafte Modus nimmt die App davon aus;
// ob er gewährt wird, entscheidet das System (bei Apps vom Home-Bildschirm in der Regel ja).
let persisted = null; // true/false, null = unbekannt
async function requestPersistence() {
  try {
    if (!navigator.storage?.persist) return;
    persisted = await navigator.storage.persist();
    if (!persisted && navigator.storage.persisted) persisted = await navigator.storage.persisted();
    if (ui.tab === 'more' && !busy() && !document.activeElement?.matches('input, textarea, select')) render();
  } catch { persisted = null; }
}
