// Reine Funktionen ohne DOM. Alle Zeiten als ISO-Strings in lokaler Zeit.

const DAY = 86400000;
const localMidnight = (d) => { d = new Date(d); d.setHours(0, 0, 0, 0); return d; };
const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const forPlant = (entries, type, plantId) =>
  entries.filter(x => x.type === type && x.plantIds.includes(plantId)).sort((a, b) => a.ts < b.ts ? -1 : 1);

export function dayNumber(startTs, now = new Date()) {
  return Math.round((localMidnight(now) - localMidnight(startTs)) / DAY) + 1;
}

export function milestoneDate(plant, entries, kind) {
  const m = forPlant(entries, 'milestone', plant.id).filter(x => x.data.kind === kind).pop();
  return m ? m.ts : null;
}

export function currentEnv(plant, entries) {
  const env = { ...plant.start };
  for (const x of forPlant(entries, 'env', plant.id)) env[x.data.param] = x.data.to;
  return env;
}

export function plantStatus(plant, entries, now = new Date()) {
  const germ = milestoneDate(plant, entries, 'germ');
  const seed = milestoneDate(plant, entries, 'seed');
  const flower = milestoneDate(plant, entries, 'flower');
  const last = forPlant(entries, 'water', plant.id).pop();
  return {
    stage: germ ? 'germ' : seed ? 'seed' : 'none',
    day: germ || seed ? dayNumber(germ || seed, now) : null,
    flowerDay: flower ? dayNumber(flower, now) : null,
    lastWater: last ? { daysAgo: dayNumber(last.ts, now) - 1, liters: last.data.top + last.data.bottom } : null,
    env: currentEnv(plant, entries),
  };
}

export function weeklyWater(entries, plantId, weeks = 12, now = new Date()) {
  const monday = localMidnight(now);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const out = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const d = new Date(monday); d.setDate(d.getDate() - 7 * i);
    out.push({ weekStart: isoDate(d), top: 0, bottom: 0, _t: d.getTime() });
  }
  for (const x of forPlant(entries, 'water', plantId)) {
    const t = new Date(x.ts).getTime();
    const w = out.find(w => t >= w._t && t < w._t + 7 * DAY);
    if (w) { w.top += x.data.top; w.bottom += x.data.bottom; }
  }
  return out.map(({ _t, ...w }) => w);
}

export function lastWaterAmounts(entries) {
  const last = entries.filter(x => x.type === 'water').sort((a, b) => a.ts < b.ts ? -1 : 1).pop();
  return last ? { top: last.data.top, bottom: last.data.bottom } : null;
}

// Phasen = Meilensteine in zeitlicher Reihenfolge. Die jüngste ist die aktuelle Phase.
export const PHASE_ORDER = ['seed', 'germ', 'veg', 'flower', 'harvest'];

export function phases(plant, entries, now = new Date()) {
  const list = PHASE_ORDER.map(kind => ({ kind, start: milestoneDate(plant, entries, kind) }))
    .filter(p => p.start).sort((a, b) => a.start < b.start ? -1 : 1);
  return list.map((p, i) => {
    const next = list[i + 1];
    return next
      ? { ...p, end: next.start, days: Math.max(1, dayNumber(p.start, new Date(next.start)) - 1), current: false }
      : { ...p, end: null, days: dayNumber(p.start, now), current: true };
  });
}

// Durchschnittlicher Abstand in Kalendertagen zwischen aufeinanderfolgenden Gießvorgängen ab `since`.
export function waterInterval(plant, entries, since = null) {
  // Mehrere Gießvorgänge am selben Tag zählen als einer (sonst entstehen Abstände von 0 Tagen)
  const ts = [...new Map(forPlant(entries, 'water', plant.id).filter(x => !since || x.ts >= since).map(x => [x.ts.slice(0, 10), x.ts])).values()];
  if (ts.length < 2) return { avg: null, count: ts.length };
  const gaps = ts.slice(1).map((t, i) => dayNumber(ts[i], new Date(t)) - 1);
  return { avg: Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length * 10) / 10, count: ts.length };
}

// Wann wieder gießen: letzter Gießtag + Ø-Intervall (aktuelle Phase, sonst gesamter Verlauf), gerundet auf ganze Tage.
export function nextWater(plant, entries, since = null, now = new Date()) {
  const all = forPlant(entries, 'water', plant.id);
  if (!all.length) return null;
  let iv = waterInterval(plant, entries, since), basis = 'phase';
  if (iv.avg == null) { iv = waterInterval(plant, entries); basis = 'all'; }
  if (iv.avg == null) return null;
  const every = Math.max(1, Math.round(iv.avg));
  const sinceLast = dayNumber(all.at(-1).ts, now) - 1;
  const due = localMidnight(all.at(-1).ts); due.setDate(due.getDate() + every);
  return { daysLeft: every - sinceLast, every, basis, date: isoDate(due) };
}

// ---------- Klima ----------
// Sättigungsdampfdruck in kPa (Tetens). VPD mit Blatt etwas kühler als die Luft (Standard: 2 °C).
const svp = (t) => 0.6108 * Math.exp((17.27 * t) / (t + 237.3));
export function vpd(temp, rh, leafOffset = 2) {
  if (temp == null || rh == null) return null;
  return Math.round(Math.max(0, svp(temp - leafOffset) - svp(temp) * rh / 100) * 100) / 100;
}
// ---------- Unterphasen mit eigenen Zielen ----------
// Ergeben sich automatisch aus den Meilensteinen: Sämling bis „Vegetation begonnen“ (ohne diesen Meilenstein
// 14 Tage nach dem Keimen), dann Vegetationstag 1–28 frühes, ab 29 spätes Wachstum; Blütetag 1–21 Stretch.
// ec: Richtwerte für die Nährlösung in Erde (mS/cm)
export const STAGES = {
  seedling: { label: 'Sämling', phase: 'germ', range: 'vom Keimen bis zum Beginn der Vegetation', vpd: [0.4, 0.8], dli: [10, 19], ec: [0.4, 0.8] },
  earlyveg: { label: 'Frühes Wachstum', phase: 'veg', range: 'Vegetationstag 1–28', vpd: [0.8, 1.0], dli: [19, 29], ec: [0.8, 1.3] },
  lateveg: { label: 'Spätes Wachstum', phase: 'veg', range: 'ab Vegetationstag 29 bis zur Blüte', vpd: [0.8, 1.0], dli: [29, 42], ec: [1.2, 1.6] },
  stretch: { label: 'Stretch', phase: 'flower', range: 'Blütetag 1–21', vpd: [0.9, 1.1], dli: [26, 35], ec: [1.4, 1.8] },
  peak: { label: 'Hochblüte', phase: 'flower', range: 'ab Blütetag 22', vpd: [1.1, 1.3], dli: [35, 41], ec: [1.6, 2.2] },
};
export const PH_RANGE = [6.0, 7.0]; // Erde
const SEEDLING_DAYS = 14, EARLY_VEG_DAYS = 28, STRETCH_DAYS = 21;
const addDays = (ts, n) => { const d = localMidnight(ts); d.setDate(d.getDate() + n); return `${isoDate(d)}T00:00`; };

// override: im Pflanzencheck neu gewählter Meilenstein (gilt ab heute)
export function stageFor(plant, entries, now = new Date(), override = null) {
  const kind = override ?? phases(plant, entries, now).at(-1)?.kind;
  if (!kind || kind === 'seed' || kind === 'harvest') return null;
  const stage = (key, day, nextKey, inDays) => ({ key, ...STAGES[key], day, next: nextKey ? { key: nextKey, ...STAGES[nextKey], inDays } : null });
  if (kind === 'flower') {
    const f = override === 'flower' ? null : milestoneDate(plant, entries, 'flower');
    const day = f ? dayNumber(f, now) : 1;
    return day <= STRETCH_DAYS ? stage('stretch', day, 'peak', STRETCH_DAYS + 1 - day) : stage('peak', day);
  }
  const germ = override === 'germ' ? null : milestoneDate(plant, entries, 'germ');
  const vegSet = override === 'veg' ? `${isoDate(localMidnight(now))}T00:00` : override === 'germ' ? null : milestoneDate(plant, entries, 'veg');
  if (kind === 'germ' && !vegSet) {
    const day = germ ? dayNumber(germ, now) : 1;
    if (day <= SEEDLING_DAYS) return stage('seedling', day, 'earlyveg', SEEDLING_DAYS + 1 - day);
  }
  // Beginn der Vegetation: Meilenstein, sonst 14 Tage nach dem Keimen
  const vegStart = vegSet ?? (germ ? addDays(germ, SEEDLING_DAYS) : null);
  const day = vegStart ? dayNumber(vegStart, now) : 1;
  return day <= EARLY_VEG_DAYS ? stage('earlyveg', day, 'lateveg', EARLY_VEG_DAYS + 1 - day) : stage('lateveg', day);
}

export function vpdRating(value, stage) {
  const r = STAGES[stage]?.vpd;
  if (value == null || !r) return null;
  return value < r[0] ? 'low' : value > r[1] ? 'high' : 'ok';
}

// ---------- Licht ----------
// DLI (mol/m²/Tag) = PPFD (µmol/m²/s) × Stunden × 3600 / 1.000.000
export function dli(ppfd, hours) {
  if (ppfd == null || hours == null) return null;
  return Math.round(ppfd * hours * 0.0036 * 10) / 10;
}
// Ohne eingetragene Lichtdauer gilt der typische Lichtzyklus der Phase
export const PHOTOPERIOD = { seed: 18, germ: 18, veg: 18, flower: 12, harvest: null };
export function ecRating(value, stage) {
  const r = STAGES[stage]?.ec;
  if (value == null || !r) return null;
  return value < r[0] ? 'low' : value > r[1] ? 'high' : 'ok';
}
export const phRating = (value) => value == null ? null : value < PH_RANGE[0] ? 'low' : value > PH_RANGE[1] ? 'high' : 'ok';

export function dliRating(value, stage) {
  const r = STAGES[stage]?.dli;
  if (value == null || !r) return null;
  return value < r[0] ? 'low' : value > r[1] ? 'high' : 'ok';
}

// Letzte Messwerte einer Pflanze: Klima-Eintrag, letzte PPFD-Messung und pH/EC aus dem Gießen
export function latestMeasures(plant, entries, leafOffset = 2) {
  const clims = forPlant(entries, 'climate', plant.id);
  const clim = clims.filter(x => x.data.temp != null).pop();
  const light = clims.filter(x => x.data.ppfd != null).pop();
  const water = forPlant(entries, 'water', plant.id).filter(x => x.data.ph != null || x.data.ec != null).pop();
  return {
    climate: clim ? { ts: clim.ts, temp: clim.data.temp, rh: clim.data.rh, vpd: vpd(clim.data.temp, clim.data.rh, leafOffset) } : null,
    light: light ? { ts: light.ts, ppfd: light.data.ppfd } : null,
    water: water ? { ts: water.ts, ph: water.data.ph ?? null, ec: water.data.ec ?? null } : null,
  };
}

// ---------- Wege in den Zielbereich ----------
// Welche Luftfeuchte ergibt bei Temperatur t den VPD v?  (RH = (SVP(Blatt) − VPD) / SVP(Luft))
export function rhForVpd(t, v, leafOffset = 2) {
  return Math.max(0, Math.min(100, (svp(t - leafOffset) - v) / svp(t) * 100));
}
// Welche Temperatur ergibt bei Luftfeuchte rh den VPD v? (VPD steigt mit der Temperatur → Bisektion)
export function tempForVpd(rh, v, leafOffset = 2) {
  let lo = 0, hi = 45;
  if (vpd(hi, rh, leafOffset) < v || vpd(lo, rh, leafOffset) > v) return null;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (svp(m - leafOffset) - svp(m) * rh / 100 < v) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
// Konkrete Zielwerte für Luftfeuchte bzw. Temperatur, damit der VPD in den Bereich der Phase kommt
export function vpdAdvice(temp, rh, stage, leafOffset = 2) {
  const r = STAGES[stage]?.vpd;
  if (!r) return null;
  const rhRange = [rhForVpd(temp, r[1], leafOffset), rhForVpd(temp, r[0], leafOffset)].map(Math.round);
  const tLo = tempForVpd(rh, r[0], leafOffset), tHi = tempForVpd(rh, r[1], leafOffset);
  const round = (x) => x == null ? null : Math.round(x * 2) / 2;
  return { target: r, rh: rhRange, temp: [round(tLo), round(tHi)] };
}
// PPFD, die bei gegebener Lichtdauer den DLI-Zielbereich trifft
export function dliAdvice(hours, stage) {
  const r = STAGES[stage]?.dli;
  if (!r || !hours) return null;
  const ppfd = r.map(d => Math.round(d / (hours * 0.0036) / 25) * 25);
  return { target: r, ppfd };
}
