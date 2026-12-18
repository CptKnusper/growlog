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
