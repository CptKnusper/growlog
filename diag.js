// Schadbilder und ihre Ursachen. Reine Daten und Bewertung, ohne DOM (getestet in diag.test.mjs).
// Bewertung: Jede Ursache startet mit einem Grundwert je Schadbild (2 = häufigste Ursache, 1 = möglich).
// Die eigenen Messwerte (pH, EC, Klima, Licht, Gießrhythmus) heben oder senken den Wert und liefern die Begründung.
import { STAGES, PH_RANGE, vpdRating, dliRating, ecRating, phRating } from './logic.js';

const n1 = (x) => x.toLocaleString('de-AT', { maximumFractionDigits: 1 });
const ph1 = (x) => x.toLocaleString('de-AT', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const n2 = (x) => x.toLocaleString('de-AT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const tage = (d) => d === 0 ? 'heute' : d === 1 ? 'gestern' : `vor ${d} Tagen`;

// art: Schlüssel der Zeichnung in art.js (LEAF)
export const SYMPTOMS = [
  { id: 'lowyellow', label: 'Untere Blätter gelb', sub: 'von unten nach oben', causes: { nmangel: 2, ph: 2, overwater: 1, natural: 1 } },
  { id: 'tips', label: 'Braune Blattspitzen', sub: 'Spitzen trocken, verbrannt', causes: { overfeed: 2, ph: 1, dryair: 1 } },
  { id: 'claw', label: 'Blätter krallen sich', sub: 'dunkelgrün, nach unten gebogen', causes: { overfeed: 2, overwater: 1, heat: 1 } },
  { id: 'droop', label: 'Blätter hängen schlaff', sub: 'ganze Pflanze wirkt müde', causes: { overwater: 2, thirst: 2, heat: 1 } },
  { id: 'taco', label: 'Blattränder rollen hoch', sub: 'wie ein Taco', causes: { heat: 2, lightstress: 2, dryair: 1 } },
  { id: 'spots', label: 'Rostbraune Flecken', sub: 'auf mittleren Blättern', causes: { calmag: 2, ph: 2 } },
  { id: 'veins', label: 'Gelb zwischen den Adern', sub: 'Adern bleiben grün', causes: { calmag: 2, ph: 2 } },
  { id: 'newyellow', label: 'Neue Blätter hellgelb', sub: 'oben, junge Triebe', causes: { ph: 2, lightstress: 1, overwater: 1, cold: 1 } },
  { id: 'bleach', label: 'Oben ausgebleicht', sub: 'weißlich, nah an der Lampe', causes: { lightstress: 3, heat: 1 } },
  { id: 'pale', label: 'Hellgrün, wächst langsam', sub: 'kaum neue Blätter', causes: { lowlight: 2, nmangel: 2, cold: 1, potbound: 1, overwater: 1 } },
  { id: 'mites', label: 'Helle Pünktchen, Gespinste', sub: 'Blattunterseite ansehen', causes: { mites: 3, thrips: 2 } },
  { id: 'gnats', label: 'Kleine Fliegen an der Erde', sub: 'schwirren beim Gießen auf', causes: { gnats: 3, overwater: 1 } },
  { id: 'mildew', label: 'Weißer, mehliger Belag', sub: 'lässt sich abwischen', causes: { mildew: 3 } },
];

// signals(c) liefert [Gewicht, Begründung]; positive Gewichte sprechen dafür, negative dagegen.
export const CAUSES = {
  overwater: {
    title: 'Zu viel Wasser',
    why: 'Nasse Erde nimmt den Wurzeln die Luft. Die Pflanze kann dann trotz Wasser kaum etwas aufnehmen.',
    fix: ['Erde 2–3 cm tief fühlen: Ist sie feucht, noch nicht gießen.', 'Erst gießen, wenn der Topf deutlich leichter ist.', 'Wasser im Untersetzer nach 15 Minuten wegschütten.'],
    signals: (c) => [
      c.every != null && c.every <= 2 && [2, `Du gießt im Schnitt alle ${c.every} ${c.every === 1 ? 'Tag' : 'Tage'}. Das ist für Erde oft zu häufig.`],
      // Zweimal kurz hintereinander gegossen (das eine, gerade erfolgte Gießen allein kann das Schadbild nicht ausgelöst haben)
      !(c.every != null && c.every <= 2) && c.recent && c.gapBefore != null && c.gapBefore <= 1 && [1, c.wateredNow ? `Du hast ${tage(c.gapBefore)} schon gegossen und jetzt wieder.` : 'Du hast zweimal kurz hintereinander gegossen.'],
      !c.recent && c.overdue && [-2, `Das letzte Gießen ist ${c.daysSinceWater} Tage her, nach deinem Rhythmus überfällig.`],
      !(!c.recent && c.overdue) && c.dry != null && c.dry >= 3 && [-1, c.recent ? `Vor dem ${c.wateredNow ? 'heutigen' : 'letzten'} Gießen lagen ${c.dry} Tage ohne Wasser, die Erde konnte abtrocknen.` : `Das letzte Gießen ist ${c.dry} Tage her, die Erde konnte abtrocknen.`],
      c.vpdR === 'low' && [1, `Der VPD ist niedrig (${n2(c.vpd)} kPa), die Erde trocknet langsam ab.`],
    ],
  },
  thirst: {
    title: 'Zu trocken',
    why: 'Fehlt Wasser, verliert die Pflanze den Druck in den Blättern. Nach dem Gießen richtet sie sich meist innerhalb weniger Stunden wieder auf.',
    // Frisch gegossen: nicht nochmal gießen, sondern beobachten, ob sie sich aufrichtet
    fix: (c) => c.recent && c.hoursSinceWater < 6
      ? [`Du hast ${c.wateredNow ? 'gerade' : 'vor Kurzem'} gegossen. Richtet sie sich in den nächsten Stunden wieder auf, war es Durst.`, 'Dann künftig etwas früher gießen: den Topf anheben und gießen, sobald er deutlich leichter ist.']
      : ['Langsam gießen, bis unten etwas Wasser herauskommt.', 'Den Topf anheben: So merkst du dir, wie schwer er nass und trocken ist.'],
    signals: (c) => [
      !c.recent && c.overdue && [3, `Das letzte Gießen ist ${c.daysSinceWater} Tage her, dein Rhythmus sind ${c.every} Tage.`],
      !c.recent && !c.overdue && c.every != null && c.daysSinceWater >= c.every && [1, `Heute wäre nach deinem Rhythmus Gießen dran.`],
      // Frisch gegossen: Es zählt, wie lange die Erde davor trocken war
      c.recent && c.gapBefore != null && c.usual != null && c.gapBefore >= c.usual && [2, `Vor dem ${c.wateredNow ? 'heutigen' : 'letzten'} Gießen lagen ${c.gapBefore} Tage, so lang wie dein üblicher Abstand (${c.usual} Tage) oder länger.`],
      c.recent && c.gapBefore != null && c.gapBefore <= 1 && [-2, 'Die Erde hatte zwischen den letzten beiden Gießvorgängen kaum Zeit auszutrocknen.'],
      c.hoursSinceWater != null && c.hoursSinceWater >= 6 && c.hoursSinceWater < 48 && [-2, `Du hast ${c.hoursSinceWater < 24 ? `vor ${Math.round(c.hoursSinceWater)} Stunden` : 'gestern'} gegossen. Bei Durst hätte sie sich inzwischen wieder aufgerichtet.`],
      c.dry != null && c.dry >= 2 && c.vpdR === 'high' && [1, `Bei hohem VPD (${n2(c.vpd)} kPa) verdunstet die Pflanze mehr und braucht früher Wasser.`],
      c.dry != null && c.dry >= 2 && c.pot != null && c.pot <= 3 && c.stage !== 'seedling' && [1, `In einem Topf mit ${n1(c.pot)} l ist das Wasser schnell verbraucht.`],
    ],
  },
  overfeed: {
    title: 'Zu viel Dünger',
    why: 'Zu viel Salz in der Erde zieht Wasser aus den Wurzeln. Zuerst verbrennen die Blattspitzen, bei zu viel Stickstoff werden die Blätter dunkel und krallen sich.',
    fix: ['Die Dosis beim nächsten Mal halbieren.', 'Ein- bis zweimal nur mit Wasser gießen.', 'Bei starkem Schaden mit viel Wasser durchspülen (etwa die dreifache Topfmenge, pH 6,3–6,5).'],
    signals: (c) => [
      c.ecR === 'high' && [3, `Deine EC von ${n1(c.ec)} liegt über dem Richtwert für „${c.stageLabel}“ (${n1(c.ecRange[0])}–${n1(c.ecRange[1])}).`],
      c.ecR === 'ok' && [-1, `Deine EC von ${n1(c.ec)} passt zur Phase.`],
      c.ecR === 'low' && [-2, `Deine EC von ${n1(c.ec)} ist eher niedrig.`],
      c.daysSinceFeed != null && c.daysSinceFeed <= 7 && [1, `Zuletzt ${tage(c.daysSinceFeed)} gedüngt.`],
      c.stage === 'seedling' && c.daysSinceFeed != null && [1, 'Sämlinge brauchen in frischer Erde meist noch gar keinen Dünger.'],
      c.everFed === false && [-2, 'Du hast bisher nicht gedüngt.'],
    ],
  },
  nmangel: {
    title: 'Stickstoffmangel',
    why: 'Fehlt Stickstoff, holt ihn sich die Pflanze aus den alten Blättern. Deshalb werden die unteren Blätter zuerst gelb.',
    fix: ['Mit einem Wachstumsdünger (betont Stickstoff) düngen, mit halber Dosis anfangen.', 'In großen Töpfen mit vorgedüngter Erde reicht das meist erst ab der 3.–5. Woche.'],
    signals: (c) => [
      c.ecR === 'low' && [2, `Deine EC von ${n1(c.ec)} liegt unter dem Richtwert (${n1(c.ecRange[0])}–${n1(c.ecRange[1])}).`],
      c.ecR === 'high' && [-2, `Deine EC von ${n1(c.ec)} ist hoch, an Nährstoffen fehlt es eher nicht.`],
      c.everFed === false && ['lateveg', 'stretch', 'peak'].includes(c.stage) && [2, `Du hast noch nicht gedüngt und bist schon bei „${c.stageLabel}“.`],
      c.daysSinceFeed != null && c.daysSinceFeed >= 21 && [1, `Zuletzt vor ${c.daysSinceFeed} Tagen gedüngt.`],
      c.stage === 'seedling' && [-1, 'Bei Sämlingen werden die ersten Keimblätter auch ohne Mangel gelb.'],
    ],
  },
  ph: {
    title: 'pH nicht im Bereich',
    why: 'Bei falschem pH sind Nährstoffe in der Erde blockiert, obwohl genug da wäre. Das sieht dann wie ein Mangel aus.',
    fix: ['Gießwasser vor dem Gießen auf pH 6,3–6,5 einstellen.', 'Erst den pH korrigieren und ein paar Tage beobachten, bevor du mehr düngst.'],
    signals: (c) => [
      c.phR === 'low' && [3, `Dein pH von ${ph1(c.ph)} ist zu niedrig (gut in Erde: ${ph1(PH_RANGE[0])}–${ph1(PH_RANGE[1])}).`],
      c.phR === 'high' && [3, `Dein pH von ${ph1(c.ph)} ist zu hoch (gut in Erde: ${ph1(PH_RANGE[0])}–${ph1(PH_RANGE[1])}).`],
      c.phR === 'ok' && [-2, `Dein pH von ${ph1(c.ph)} passt.`],
      c.ph == null && [0, 'Du hast noch keinen pH gemessen. Miss ihn beim nächsten Gießen, das klärt viel.'],
    ],
  },
  calmag: {
    title: 'Calcium- oder Magnesiummangel',
    why: 'Calcium und Magnesium werden bei LED-Licht und weichem Wasser oft knapp. Häufig steckt aber ein falscher pH dahinter.',
    fix: ['Zuerst den pH prüfen und auf 6,3–6,5 bringen.', 'Ein Cal-Mag-Präparat mit halber Dosis zugeben.'],
    signals: (c) => [
      (c.phR === 'low' || c.phR === 'high') && [2, `Dein pH von ${ph1(c.ph)} erschwert die Aufnahme.`],
      c.ecR === 'low' && [1, `Deine EC von ${n1(c.ec)} ist eher niedrig.`],
      c.stage === 'seedling' && [-1, 'Bei Sämlingen in frischer Erde ist das selten.'],
    ],
  },
  heat: {
    title: 'Zu warm',
    why: 'Über etwa 28 °C schützt sich die Pflanze: Sie rollt die Blätter ein und verdunstet mehr, als die Wurzeln nachliefern.',
    fix: (c) => c.vpdR === 'high'
      ? ['Lampe 10 % dimmen oder etwas höher hängen. Das senkt die Temperatur, ohne die Luft weiter auszutrocknen.', 'Mehr Abluft kühlt zwar, macht die Luft aber noch trockener. Deshalb zuerst die Luftfeuchte anheben.', 'Ziel: 22–28 °C, wenn das Licht an ist.']
      : ['Abluft stärker stellen oder die Zelttür kurz öffnen.', 'Lampe etwas höher hängen oder 10 % dimmen.', 'Ziel: 22–28 °C, wenn das Licht an ist.'],
    signals: (c) => [
      c.temp != null && c.temp >= 29 && [3, `${n1(c.temp)} °C ist zu warm.`],
      c.temp != null && c.temp >= 27 && c.temp < 29 && [1, `${n1(c.temp)} °C ist an der oberen Grenze.`],
      c.temp != null && c.temp < 26 && [-2, `${n1(c.temp)} °C ist nicht zu warm.`],
      c.vpdR === 'high' && [1, `Der VPD ist hoch (${n2(c.vpd)} kPa).`],
    ],
  },
  lightstress: {
    title: 'Zu viel Licht',
    why: 'Bekommen die obersten Blätter mehr Licht, als sie verarbeiten können, bleichen sie aus oder stellen sich hochkant.',
    fix: ['Um 10 % dimmen oder die Lampe 5–10 cm höher hängen.', 'Danach PPFD an der höchsten Spitze neu messen.'],
    signals: (c) => [
      c.dliR === 'high' && [3, `Dein DLI von ${n1(c.dli)} liegt über dem Ziel für „${c.stageLabel}“ (${c.dliRange[0]}–${c.dliRange[1]}).`],
      c.dliR === 'ok' && [-1, `Dein DLI von ${n1(c.dli)} passt zur Phase.`],
      c.dliR === 'low' && [-3, `Dein DLI von ${n1(c.dli)} ist eher niedrig.`],
      c.lamp != null && c.lamp <= 25 && [1, `Die Lampe hängt nur ${c.lamp} cm über der Pflanze.`],
      c.lightPct != null && c.lightPct >= 90 && [1, `Die Lampe läuft mit ${c.lightPct} %.`],
    ],
  },
  lowlight: {
    title: 'Zu wenig Licht',
    why: 'Mit zu wenig Licht wächst die Pflanze langsam, wird hell und streckt sich zur Lampe.',
    fix: ['In 10-%-Schritten hochdimmen oder die Lampe tiefer hängen.', 'Alle paar Tage die PPFD messen, bis der DLI im Ziel liegt.'],
    signals: (c) => [
      c.dliR === 'low' && [3, `Dein DLI von ${n1(c.dli)} liegt unter dem Ziel für „${c.stageLabel}“ (${c.dliRange[0]}–${c.dliRange[1]}).`],
      c.dliR === 'ok' && [-2, `Dein DLI von ${n1(c.dli)} passt zur Phase.`],
      c.dliR === 'high' && [-3, `Dein DLI von ${n1(c.dli)} ist hoch.`],
      c.lamp != null && c.lamp >= 60 && [1, `Die Lampe hängt ${c.lamp} cm hoch.`],
      c.dli == null && [0, 'Du hast die PPFD noch nicht gemessen. Eine Messung klärt das schnell.'],
    ],
  },
  dryair: {
    title: 'Zu trockene Luft',
    why: 'Bei trockener Luft verdunstet die Pflanze mehr Wasser, als die Wurzeln nachliefern. Die Blattränder und Spitzen trocknen zuerst.',
    fix: ['Luftfeuchte mit einem Luftbefeuchter erhöhen.', 'Abluft etwas zurückdrehen.'],
    signals: (c) => [
      c.vpdR === 'high' && [2, `Dein VPD von ${n2(c.vpd)} kPa ist zu hoch für „${c.stageLabel}“.`],
      c.rh != null && c.rh < 45 && [1, `${c.rh} % Luftfeuchte ist trocken.`],
      c.vpdR === 'ok' && [-1, 'Dein VPD passt zur Phase.'],
    ],
  },
  cold: {
    title: 'Zu kalt',
    why: 'Unter etwa 20 °C wachsen die Wurzeln langsam und nehmen weniger Nährstoffe auf.',
    fix: ['Ziel: 22–28 °C bei Licht, nachts nicht unter 18 °C.', 'Topf nicht direkt auf einen kalten Boden stellen.'],
    signals: (c) => [
      c.temp != null && c.temp < 20 && [3, `${n1(c.temp)} °C ist zu kalt.`],
      c.temp != null && c.temp >= 20 && c.temp < 22 && [1, `${n1(c.temp)} °C ist eher kühl.`],
      c.temp != null && c.temp >= 22 && [-2, `${n1(c.temp)} °C ist nicht zu kalt.`],
    ],
  },
  natural: {
    title: 'Natürliches Vergilben',
    why: 'Gegen Ende der Blüte holt die Pflanze Nährstoffe aus den alten Blättern. Bei Sämlingen werden die runden Keimblätter gelb. Beides ist normal.',
    fix: ['Nichts tun, solange nur die untersten, alten Blätter betroffen sind.', 'Ganz gelbe Blätter kannst du vorsichtig abzupfen.'],
    signals: (c) => [
      c.stage === 'peak' && c.flowerDay >= 42 && [3, `Du bist am ${c.flowerDay}. Blütetag, da ist das normal.`],
      c.stage === 'seedling' && [1, 'Bei Sämlingen werden die Keimblätter von selbst gelb.'],
      ['earlyveg', 'lateveg', 'stretch'].includes(c.stage) && [-2, `In „${c.stageLabel}“ ist das noch nicht normal.`],
    ],
  },
  potbound: {
    title: 'Topf zu klein',
    why: 'Sind die Wurzeln eingeengt, bremst das Wachstum, und die Erde trocknet sehr schnell aus.',
    fix: ['Umtopfen in einen 2–3-mal größeren Topf, am besten in der Vegetation.', 'Für die Blüte sind 11 l oder mehr üblich.'],
    signals: (c) => [
      c.pot != null && c.pot <= 3 && ['lateveg', 'stretch', 'peak'].includes(c.stage) && [2, `${n1(c.pot)} l sind für „${c.stageLabel}“ knapp.`],
      c.pot != null && c.pot >= 11 && [-2, `${n1(c.pot)} l sind genug Platz.`],
      c.every != null && c.every <= 1 && [1, 'Die Erde trocknet jeden Tag aus.'],
    ],
  },
  mites: {
    title: 'Spinnmilben',
    why: 'Winzige Milben saugen an der Blattunterseite und hinterlassen helle Pünktchen. Bei starkem Befall siehst du feine Gespinste. Sie mögen warme, trockene Luft.',
    fix: ['Blattunterseiten mit einer Lupe ansehen.', 'Raubmilben (z. B. Phytoseiulus) einsetzen, das wirkt auch in der Blüte.', 'Luftfeuchte erhöhen, starke Befälle abbrausen.'],
    signals: (c) => [
      c.vpdR === 'high' && [1, `Trockene Luft (VPD ${n2(c.vpd)} kPa) begünstigt Spinnmilben.`],
      c.rh != null && c.rh < 45 && [1, `${c.rh} % Luftfeuchte begünstigt Spinnmilben.`],
    ],
  },
  thrips: {
    title: 'Thripse',
    why: 'Kleine, längliche Insekten hinterlassen silbrige Flecken mit schwarzen Pünktchen auf der Blattoberseite.',
    fix: ['Blaue Leimtafeln aufhängen, sie zeigen den Befall.', 'Raubmilben (z. B. Amblyseius) einsetzen.'],
    signals: () => [],
  },
  gnats: {
    title: 'Trauermücken',
    why: 'Ihre Larven leben in dauerhaft feuchter Erde und fressen an feinen Wurzeln. Für große Pflanzen eher lästig, für Sämlinge gefährlich.',
    fix: ['Die Erde oben gut antrocknen lassen, eher von unten gießen.', 'Gelbtafeln aufstellen.', 'Bei starkem Befall Nematoden (SF) ins Gießwasser geben.'],
    signals: (c) => [
      c.every != null && c.every <= 2 && [1, `Du gießt alle ${c.every} ${c.every === 1 ? 'Tag' : 'Tage'}, die Erde bleibt dauerhaft feucht.`],
      c.bottomShare >= 0.5 && [1, 'Du gießt viel von unten. Das ist gut, wenn die Erde oben trocken bleibt.'],
    ],
  },
  mildew: {
    title: 'Echter Mehltau',
    why: 'Ein Pilz, der sich bei feuchter, stehender Luft ausbreitet. In der Blüte kann er die Ernte verderben.',
    fix: ['Befallene Blätter vorsichtig entfernen und entsorgen.', 'Luftfeuchte senken und für Luftbewegung sorgen (Umluftventilator).', 'In der Vegetation hilft verdünnte Milch (1:9) als Spray, nicht mehr in der Blüte.'],
    signals: (c) => [
      c.rh != null && c.rh >= 65 && [2, `${c.rh} % Luftfeuchte begünstigt Pilze.`],
      c.vpdR === 'low' && [1, `Der VPD ist niedrig (${n2(c.vpd)} kPa).`],
      c.rh != null && c.rh < 50 && [-1, `${c.rh} % Luftfeuchte ist eher trocken.`],
    ],
  },
};

// Rohdaten (aus app.js) um Bewertungen ergänzen. Messwerte, die älter als 14 Tage sind, zählen nicht.
const FRESH = 14;
export function enrich(raw) {
  const c = { ...raw };
  const st = STAGES[c.stage];
  c.stageLabel = st?.label ?? 'diese Phase';
  if (c.phAge > FRESH) c.ph = null;
  if (c.ecAge > FRESH) c.ec = null;
  if (c.climAge > FRESH) { c.temp = c.rh = c.vpd = null; }
  if (c.lightAge > FRESH) c.dli = null;
  // Gießen: „frisch“ = in den letzten 24 Stunden. Dann zählt für die Ursache die Trockenzeit davor (gapBefore),
  // sonst die Zeit seit dem letzten Gießen. Ohne Stundenangabe wird aus den Tagen geschätzt.
  c.hoursSinceWater ??= c.daysSinceWater != null ? c.daysSinceWater * 24 : null;
  c.recent = c.hoursSinceWater != null && c.hoursSinceWater < 24;
  c.dry = c.recent ? (c.gapBefore ?? null) : (c.daysSinceWater ?? null);
  c.usual = c.everBefore ?? c.every ?? null; // üblicher Abstand vor dem letzten Gießen
  c.phR = phRating(c.ph);
  c.ecR = c.ec != null && st ? ecRating(c.ec, c.stage) : null;
  c.ecRange = st?.ec;
  c.vpdR = c.vpd != null && st ? vpdRating(c.vpd, c.stage) : null;
  c.dliR = c.dli != null && st ? dliRating(c.dli, c.stage) : null;
  c.dliRange = st?.dli;
  return c;
}

// Ergebnis: Ursachen sortiert nach Punkten, mit Belegen aus den eigenen Daten
export function diagnose(symptomIds, raw) {
  const c = enrich(raw);
  const base = {};
  for (const id of symptomIds) {
    const s = SYMPTOMS.find(x => x.id === id);
    if (!s) continue;
    for (const [k, w] of Object.entries(s.causes)) base[k] = (base[k] ?? 0) + w;
  }
  const out = Object.entries(base).map(([k, b]) => {
    const def = CAUSES[k];
    const sig = def.signals(c).filter(Boolean);
    const score = b + sig.reduce((a, [w]) => a + w, 0);
    return {
      key: k, title: def.title, why: def.why, fix: typeof def.fix === 'function' ? def.fix(c) : def.fix, score,
      pro: sig.filter(([w]) => w > 0).map(([, m]) => m),
      con: sig.filter(([w]) => w < 0).map(([, m]) => m),
      hint: sig.filter(([w]) => w === 0).map(([, m]) => m),
      by: symptomIds.filter(id => SYMPTOMS.find(x => x.id === id)?.causes[k]),
    };
  });
  out.sort((a, b) => b.score - a.score || b.pro.length - a.pro.length);
  for (const r of out) r.level = r.score >= 4 || (r.pro.length && r.score >= 3) ? 'likely' : r.score >= 2 ? 'maybe' : 'unlikely';
  // Fehlende Messungen, die die Diagnose schärfen würden
  const keys = new Set(out.map(r => r.key));
  const missing = [];
  if (c.ph == null && ['ph', 'calmag', 'nmangel'].some(k => keys.has(k))) missing.push('pH');
  if (c.ec == null && ['overfeed', 'nmangel', 'calmag'].some(k => keys.has(k))) missing.push('EC');
  if (c.temp == null && ['heat', 'cold', 'dryair', 'mites', 'mildew'].some(k => keys.has(k))) missing.push('Temperatur und Luftfeuchte');
  if (c.dli == null && ['lightstress', 'lowlight'].some(k => keys.has(k))) missing.push('PPFD');
  return { causes: out, missing };
}
