import test from 'node:test';
import assert from 'node:assert/strict';
import { diagnose, SYMPTOMS, CAUSES } from './diag.js';

const base = { stage: 'earlyveg', every: 7, daysSinceWater: 3, overdue: false, everFed: true, daysSinceFeed: 10 };

test('jede Ursache eines Schadbilds ist definiert', () => {
  for (const s of SYMPTOMS) for (const k of Object.keys(s.causes)) assert.ok(CAUSES[k], `${s.id} -> ${k}`);
});
test('hoher pH macht pH zur wahrscheinlichsten Ursache für gelbe Blätter', () => {
  const r = diagnose(['lowyellow'], { ...base, ph: 7.4, phAge: 1, ec: 1.0, ecAge: 1 });
  assert.equal(r.causes[0].key, 'ph');
  assert.equal(r.causes[0].level, 'likely');
  assert.match(r.causes[0].pro[0], /7,4/);
});
test('hohe EC führt bei braunen Spitzen zu Überdüngung', () => {
  const r = diagnose(['tips'], { ...base, ph: 6.4, phAge: 1, ec: 2.2, ecAge: 1 });
  assert.equal(r.causes[0].key, 'overfeed');
});
test('hängende Blätter: überfällig = Durst, gerade gegossen = zu viel Wasser', () => {
  assert.equal(diagnose(['droop'], { ...base, every: 7, daysSinceWater: 10, overdue: true }).causes[0].key, 'thirst');
  assert.equal(diagnose(['droop'], { ...base, every: 2, daysSinceWater: 0 }).causes[0].key, 'overwater');
});
test('alte Messwerte zählen nicht und werden als fehlend gemeldet', () => {
  const r = diagnose(['lowyellow'], { ...base, ph: 7.4, phAge: 30 });
  assert.notEqual(r.causes.find(c => c.key === 'ph').level, 'likely');
  assert.ok(r.missing.includes('pH'));
});
test('Taco bei Hitze', () => {
  const r = diagnose(['taco'], { ...base, temp: 31, rh: 40, vpd: 2.4, climAge: 0 });
  assert.equal(r.causes[0].key, 'heat');
});

// Gemeldeter Fall: Pflanze hängt schlaff, im selben Check gegossen. Das frische Gießen darf nicht als Ursache zählen.
const limp = { stage: 'earlyveg', every: 6, wateredNow: true, hoursSinceWater: 0, daysSinceWater: 0, gapBefore: 4, overdue: false, everFed: false, temp: 27.5, rh: 49, vpd: 1.43, climAge: 0, dli: 25.9, lightAge: 0, pot: 0.9 };
test('schlaff und gerade gegossen: nicht „zu viel Wasser“, sondern eher Durst', () => {
  const r = diagnose(['droop'], limp);
  const by = Object.fromEntries(r.causes.map(c => [c.key, c]));
  assert.equal(by.overwater.level, 'unlikely');
  assert.ok(!by.overwater.pro.some(t => /heute gegossen/.test(t)), 'frisches Gießen ist kein Beleg');
  assert.match(by.overwater.con[0], /4 Tage/);
  assert.equal(by.thirst.level, 'likely');
  assert.match(by.thirst.fix[0], /gerade gegossen/);
  assert.equal(r.causes[0].key, 'thirst');
});
test('gestern gegossen und heute wieder: spricht für zu viel Wasser, gegen Durst', () => {
  const r = diagnose(['droop'], { ...limp, every: 5, gapBefore: 1, vpd: 0.9, temp: 24 });
  const by = Object.fromEntries(r.causes.map(c => [c.key, c]));
  assert.equal(r.causes[0].key, 'overwater');
  assert.match(by.overwater.pro[0], /gestern schon gegossen und jetzt wieder/);
  assert.equal(by.thirst.level, 'unlikely');
});
test('vor 8 Stunden gegossen und immer noch schlaff: Durst unwahrscheinlich', () => {
  const r = diagnose(['droop'], { stage: 'earlyveg', every: 6, hoursSinceWater: 8, daysSinceWater: 0, gapBefore: 6, overdue: false });
  const by = Object.fromEntries(r.causes.map(c => [c.key, c]));
  assert.match(by.thirst.con[0], /vor 8 Stunden/);
  assert.notEqual(by.thirst.level, 'likely');
});
