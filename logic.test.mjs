import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayNumber, currentEnv, plantStatus, weeklyWater, lastWaterAmounts, milestoneDate } from './logic.js';

const now = new Date('2026-10-18T20:00:00');
const luna = { id: 'p1', name: 'Luna', start: { light: 10, pot: 3, lamp: 40 } };
const mira = { id: 'p2', name: 'Mira', start: { light: 10, pot: 3, lamp: 40 } };
const e = (ts, type, plantIds, data) => ({ id: ts + type, ts, type, plantIds, data });

test('dayNumber: start day counts as day 1, calendar days not hours', () => {
  assert.equal(dayNumber('2026-10-18T06:00:00', now), 1);
  assert.equal(dayNumber('2026-10-17T23:59:00', now), 2);
  assert.equal(dayNumber('2026-09-08T12:00:00', now), 41);
});

test('currentEnv: start values, overridden by latest env entry for that plant', () => {
  const entries = [
    e('2026-10-15T10:00:00', 'env', ['p1', 'p2'], { param: 'light', to: 20, from: {} }),
    e('2026-10-13T10:00:00', 'env', ['p1'], { param: 'pot', to: 11, from: {} }),
    e('2026-10-16T10:00:00', 'env', ['p2'], { param: 'light', to: 30, from: {} }),
  ];
  assert.deepEqual(currentEnv(luna, entries), { light: 20, pot: 11, lamp: 40 });
  assert.deepEqual(currentEnv(mira, entries), { light: 30, pot: 3, lamp: 40 });
});

test('milestoneDate: returns ts of the milestone for that plant or null', () => {
  const entries = [e('2026-09-08T12:00:00', 'milestone', ['p1'], { kind: 'germ' })];
  assert.equal(milestoneDate(luna, entries, 'germ'), '2026-09-08T12:00:00');
  assert.equal(milestoneDate(mira, entries, 'germ'), null);
});

test('plantStatus: germ day, flower day, last watering with liters per plant', () => {
  const entries = [
    e('2026-09-05T12:00:00', 'milestone', ['p1', 'p2'], { kind: 'seed' }),
    e('2026-09-08T12:00:00', 'milestone', ['p1', 'p2'], { kind: 'germ' }),
    e('2026-10-10T12:00:00', 'milestone', ['p1'], { kind: 'flower' }),
    e('2026-10-16T09:00:00', 'water', ['p1', 'p2'], { top: 1, bottom: 0.5, feed: null }),
    e('2026-10-17T09:00:00', 'water', ['p2'], { top: 0.5, bottom: 0, feed: null }),
  ];
  const s = plantStatus(luna, entries, now);
  assert.equal(s.stage, 'germ');
  assert.equal(s.day, 41);
  assert.equal(s.flowerDay, 9);
  assert.deepEqual(s.lastWater, { daysAgo: 2, liters: 1.5 });
  const m = plantStatus(mira, entries, now);
  assert.equal(m.flowerDay, null);
  assert.deepEqual(m.lastWater, { daysAgo: 1, liters: 0.5 });
});

test('plantStatus: before germination counts from seed, nothing set gives stage none', () => {
  const entries = [e('2026-10-15T12:00:00', 'milestone', ['p1'], { kind: 'seed' })];
  assert.deepEqual(plantStatus(luna, entries, now), {
    stage: 'seed', day: 4, flowerDay: null, lastWater: null, env: luna.start,
  });
  assert.equal(plantStatus(mira, entries, now).stage, 'none');
});

test('weeklyWater: 12 Monday-based weeks oldest first, "both" entries count fully per plant', () => {
  const entries = [
    e('2026-10-16T09:00:00', 'water', ['p1', 'p2'], { top: 1, bottom: 0.5 }),
    e('2026-10-12T09:00:00', 'water', ['p1'], { top: 0.5, bottom: 0 }),
    e('2026-10-11T09:00:00', 'water', ['p1'], { top: 2, bottom: 0 }),
    e('2026-07-01T09:00:00', 'water', ['p1'], { top: 9, bottom: 9 }),
  ];
  const w = weeklyWater(entries, 'p1', 12, now);
  assert.equal(w.length, 12);
  assert.equal(w[0].weekStart, '2026-07-27');
  assert.deepEqual(w[11], { weekStart: '2026-10-12', top: 1.5, bottom: 0.5 });
  assert.deepEqual(w[10], { weekStart: '2026-10-05', top: 2, bottom: 0 });
  assert.deepEqual(weeklyWater(entries, 'p2', 12, now)[11], { weekStart: '2026-10-12', top: 1, bottom: 0.5 });
});

test('lastWaterAmounts: most recent watering by ts, null when none', () => {
  const entries = [
    e('2026-10-10T09:00:00', 'water', ['p1'], { top: 2, bottom: 0 }),
    e('2026-10-16T09:00:00', 'water', ['p1'], { top: 1, bottom: 0.5 }),
  ];
  assert.deepEqual(lastWaterAmounts(entries), { top: 1, bottom: 0.5 });
  assert.equal(lastWaterAmounts([]), null);
});

import { phases, waterInterval } from './logic.js';

test('phases: milestones in time order, last one is current with day number', () => {
  const entries = [
    e('2026-09-08T12:00:00', 'milestone', ['p1'], { kind: 'germ' }),
    e('2026-10-04T09:00:00', 'milestone', ['p1'], { kind: 'veg' }),
    e('2026-09-05T12:00:00', 'milestone', ['p1'], { kind: 'seed' }),
  ];
  const ph = phases(luna, entries, now);
  assert.deepEqual(ph.map(p => p.kind), ['seed', 'germ', 'veg']);
  assert.deepEqual(ph.map(p => p.days), [3, 26, 15]);
  assert.equal(ph[2].current, true);
  assert.deepEqual(phases(mira, entries, now), []);
});

test('waterInterval: average calendar-day gap within the phase, null below two waterings', () => {
  const w = (ts) => e(ts, 'water', ['p1'], { top: 0.1, bottom: 0.1 });
  const entries = [w('2026-09-30T10:00:00'), w('2026-10-04T19:00:00'), w('2026-10-08T08:00:00'), w('2026-10-13T22:00:00')];
  assert.deepEqual(waterInterval(luna, entries, '2026-10-04T09:00:00'), { avg: 4.5, count: 3 });
  assert.deepEqual(waterInterval(luna, entries), { avg: 4.3, count: 4 });
  assert.deepEqual(waterInterval(luna, entries, '2026-10-10T00:00:00'), { avg: null, count: 1 });
});

import { nextWater } from './logic.js';

test('nextWater: last watering + rounded phase interval, falls back to whole history', () => {
  const w = (ts) => e(ts, 'water', ['p1'], { top: 0.1, bottom: 0.1 });
  const entries = [w('2026-10-04T19:00:00'), w('2026-10-08T08:00:00'), w('2026-10-13T22:00:00')];
  // Ø 4,5 → alle 5 Tage, zuletzt am 13.10., heute 18.10. → heute fällig
  assert.deepEqual(nextWater(luna, entries, null, now), { daysLeft: 0, every: 5, basis: 'phase', date: '2026-10-18' });
  assert.equal(nextWater(luna, entries, null, new Date('2026-10-15T09:00:00')).daysLeft, 3);
  assert.equal(nextWater(luna, entries, null, new Date('2026-10-20T09:00:00')).daysLeft, -2);
  // Phase erst ab 10.10. → nur ein Gießen darin, also Ø aus dem ganzen Verlauf
  assert.equal(nextWater(luna, entries, '2026-10-10T00:00:00', now).basis, 'all');
  assert.equal(nextWater(mira, entries, null, now), null);
});

import { vpd, vpdRating, latestMeasures } from './logic.js';

test('vpd: plausible kPa with leaf 2 °C cooler, rating against phase range', () => {
  assert.equal(vpd(25, 60), 0.91); // Luft-VPD wäre 1,27; Blatt 2 °C kühler
  assert.equal(vpd(26, 50), 1.3);
  assert.equal(vpd(22, 80), 0.22);
  assert.equal(vpd(null, 50), null);
  assert.equal(vpdRating(0.88, 'earlyveg'), 'ok');
  assert.equal(vpdRating(0.6, 'lateveg'), 'low');
  assert.equal(vpdRating(1.3, 'earlyveg'), 'high');
  assert.equal(vpdRating(1.2, 'peak'), 'ok');
  assert.equal(vpdRating(1, null), null);
});

test('latestMeasures: last climate entry and last watering that has pH/EC', () => {
  const entries = [
    e('2026-10-10T10:00:00', 'climate', ['p1'], { temp: 24, rh: 55 }),
    e('2026-10-12T10:00:00', 'climate', ['p1'], { temp: 25, rh: 60 }),
    e('2026-10-11T10:00:00', 'water', ['p1'], { top: 0.2, bottom: 0, ph: 6.2, ec: 1.4 }),
    e('2026-10-13T10:00:00', 'water', ['p1'], { top: 0.2, bottom: 0 }),
  ];
  const m = latestMeasures(luna, entries);
  assert.deepEqual(m.climate, { ts: '2026-10-12T10:00:00', temp: 25, rh: 60, vpd: 0.91 });
  assert.deepEqual(m.water, { ts: '2026-10-11T10:00:00', ph: 6.2, ec: 1.4 });
  assert.deepEqual(latestMeasures(mira, entries), { climate: null, light: null, water: null });
  assert.equal(latestMeasures(luna, entries, 0).climate.vpd, vpd(25, 60, 0));
});

import { dli, dliRating } from './logic.js';

test('dli: PPFD × hours × 0.0036, rated against the phase', () => {
  assert.equal(dli(500, 18), 32.4);
  assert.equal(dli(750, 12), 32.4);
  assert.equal(dli(null, 18), null);
  assert.equal(dliRating(32.4, 'lateveg'), 'ok');
  assert.equal(dliRating(32.4, 'earlyveg'), 'high');
  assert.equal(dliRating(45, 'peak'), 'high');
  assert.equal(dliRating(8, 'seedling'), 'low');
});

test('latestMeasures: PPFD comes from the latest climate entry that has it', () => {
  const entries = [
    e('2026-10-10T10:00:00', 'climate', ['p1'], { temp: 24, rh: 55, ppfd: 400 }),
    e('2026-10-12T10:00:00', 'climate', ['p1'], { temp: 25, rh: 60 }),
  ];
  assert.deepEqual(latestMeasures(luna, entries).light, { ts: '2026-10-10T10:00:00', ppfd: 400 });
});

import { rhForVpd, tempForVpd, vpdAdvice, dliAdvice } from './logic.js';

test('vpdAdvice: humidity and temperature that bring VPD into the phase range', () => {
  // Rechenprobe: die gefundenen Werte ergeben wieder den Ziel-VPD
  assert.ok(Math.abs(vpd(27, rhForVpd(27, 1.2)) - 1.2) < 0.01);
  assert.ok(Math.abs(vpd(tempForVpd(43, 0.8), 43) - 0.8) < 0.01);
  const a = vpdAdvice(27, 43, 'earlyveg');
  assert.deepEqual(a.target, [0.8, 1.0]);
  assert.ok(a.rh[0] > 43 && a.rh[1] > a.rh[0]);          // Luftfeuchte muss rauf
  assert.ok(a.temp[1] < 27 && a.temp[0] < a.temp[1]);    // oder Temperatur runter
  assert.equal(vpdAdvice(27, 43, null), null);
});

test('dliAdvice: PPFD range for the DLI target at the given hours', () => {
  assert.deepEqual(dliAdvice(18, 'earlyveg'), { target: [19, 29], ppfd: [300, 450] });
  assert.deepEqual(dliAdvice(12, 'peak'), { target: [35, 41], ppfd: [800, 950] });
});

import { stageFor } from './logic.js';

test('stageFor: sub-stage from milestones, with next stage', () => {
  const ms = (ts, kind) => e(ts, 'milestone', ['p1'], { kind });
  // heute = 18.10.
  const germ = [ms('2026-10-12T10:00:00', 'germ')];                       // Keimtag 7, noch keine Vegetation
  assert.equal(stageFor(luna, germ, now).key, 'seedling');
  assert.deepEqual([stageFor(luna, germ, now).next.key, stageFor(luna, germ, now).next.inDays], ['earlyveg', 8]);
  // Wie bei Marcus: gekeimt 18.11., Vegetation 23.11., heute 17.12. → Vegetationstag 25 = frühes Wachstum
  const real = [ms('2026-11-15T10:00:00', 'seed'), ms('2026-11-18T10:00:00', 'germ'), ms('2026-11-23T10:00:00', 'veg')];
  const dec17 = new Date('2026-12-17T21:00:00');
  assert.deepEqual([stageFor(luna, real, dec17).key, stageFor(luna, real, dec17).day, stageFor(luna, real, dec17).next.inDays], ['earlyveg', 25, 4]);
  assert.equal(stageFor(luna, real, new Date('2026-12-21T10:00:00')).key, 'lateveg');
  // Ohne Vegetations-Meilenstein: 14 Tage Sämling, dann Vegetation
  assert.equal(stageFor(luna, [ms('2026-09-20T10:00:00', 'germ')], now).key, 'earlyveg');
  const fl = [ms('2026-09-01T10:00:00', 'germ'), ms('2026-10-01T10:00:00', 'flower')];  // Blütetag 18
  assert.equal(stageFor(luna, fl, now).key, 'stretch');
  assert.equal(stageFor(luna, [ms('2026-09-01T10:00:00', 'germ'), ms('2026-09-20T10:00:00', 'flower')], now).key, 'peak');
  // Im Check neu gewählte Phase gilt ab heute
  assert.deepEqual([stageFor(luna, real, dec17, 'flower').key, stageFor(luna, real, dec17, 'flower').day], ['stretch', 1]);
  assert.deepEqual([stageFor(luna, germ, now, 'veg').key, stageFor(luna, germ, now, 'veg').day], ['earlyveg', 1]);
  assert.equal(stageFor(luna, [ms('2026-10-10T10:00:00', 'seed')], now), null);
  assert.equal(stageFor(luna, [], now), null);
});

test('waterInterval: several waterings on one day count as one', () => {
  const w = (ts) => e(ts, 'water', ['p1'], { top: 0.1, bottom: 0.1 });
  const entries = [w('2026-10-04T09:00:00'), w('2026-10-04T19:00:00'), w('2026-10-08T08:00:00'), w('2026-10-08T21:00:00')];
  assert.deepEqual(waterInterval(luna, entries), { avg: 4, count: 2 });
  assert.equal(nextWater(luna, entries, null, now).every, 4);
});
