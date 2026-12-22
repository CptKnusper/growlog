// Pflanzencheck: führt Frage für Frage durch alles, was die App erfasst, und speichert am Ende in einem Rutsch.
import { haptic, toast, askSheet, wheel } from './fx.js';
import { ART, LEAF } from './art.js';
import { SYMPTOMS, diagnose } from './diag.js';

const NEXT_PHASE = { none: 'seed', seed: 'germ', germ: 'veg', veg: 'flower', flower: 'harvest', harvest: null };
// Fortschrittsbalken: Hauptabschnitte
const GROUPS = ['Phase', 'Gießen', 'Klima', 'Licht', 'Gesundheit', 'Setup', 'Foto', 'Notiz', 'Fertig'];
const STEPS = {
  plants: 0, phase: 0, water: 1, amount: 1, feed: 1, feedform: 1, measure: 1, measureform: 1,
  climate: 2, climateform: 2, light: 3, lightform: 3, health: 4, healthpick: 4, env: 5, photo: 6, note: 7, summary: 8,
};
// Schadbilder haben einen eigenen Schritt, hier nur Beobachtungen zum Wachstum
const NOTE_CHIPS = ['Neue Triebe', 'Gut gewachsen', 'Erste Blütenansätze', 'Getoppt', 'Umgetopft', 'Blätter entfernt'];

export function createCheck(A) {
  let st = null; // Zustand des laufenden Checks
  let root = null;

  const plant0 = () => A.S().plants.find(p => p.id === st.plantIds[0]);
  const curPhase = () => A.phases(plant0(), A.runEntries()).at(-1) ?? null;
  // Phase, die für Bewertungen gilt: eine im Check gewählte neue Phase hat Vorrang
  const phaseKind = () => st.milestone ?? curPhase()?.kind;
  // Unterphase (Sämling, Frühes/Spätes Wachstum, Stretch, Hochblüte) mit ihren Zielen
  const stage = () => A.stageFor(plant0(), A.runEntries(), new Date(), st.milestone);
  const envNow = () => A.currentEnv(plant0(), A.runEntries());
  const hoursNow = () => st.env.hours ?? A.lightHours(envNow(), stage()?.phase ?? phaseKind()) ?? 18;
  const wheelHtml = (name, label, val, { min, max, step, dec = 0, unit = '' }) =>
    `<div class="wheel-col">${label ? `<span>${label}</span>` : ''}<div class="wheel" data-min="${min}" data-max="${max}" data-step="${step}" data-dec="${dec}" data-unit="${unit}" aria-label="${label || name}"><input type="hidden" name="${name}" value="${val}"></div></div>`;
  const val = (name) => { const el = root.querySelector(`[name="${name}"]`); return el ? parseFloat(String(el.value).replace(',', '.')) : null; };
  const li = (t) => `<li>${t}</li>`;

  // ---------- Reihenfolge ----------
  function order() {
    const s = [];
    if (A.activePlants().length > 1) s.push('plants');
    if (NEXT_PHASE[curPhase()?.kind ?? 'none']) s.push('phase');
    s.push('water');
    if (st.watered) s.push('amount', 'feed', ...(st.feedOn ? ['feedform'] : []), 'measure', ...(st.measureOn ? ['measureform'] : []));
    s.push('climate', ...(st.climateOn ? ['climateform'] : []));
    s.push('light', ...(st.lightOn ? ['lightform'] : []));
    s.push('health', ...(st.healthOn ? ['healthpick'] : []));
    s.push('env', 'photo', 'note', 'summary');
    return s;
  }
  const nextOf = (id) => { const o = order(); return o[o.indexOf(id) + 1] ?? 'summary'; };

  // ---------- Öffnen / Schließen ----------
  function start() {
    const S = A.S(), entries = A.runEntries();
    const plants = A.activePlants();
    const last = A.lastWaterAmounts(entries) ?? { top: 1, bottom: 0 };
    st = {
      plantIds: plants.map(p => p.id), ts: A.localIso(),
      watered: null, water: { top: last.top, bottom: last.bottom },
      feedOn: false, feed: { product: '', dose: A.lastDose() },
      measureOn: false, measure: { ph: A.lastMeasure('ph', 6.2), ec: A.lastMeasure('ec', 1.2) },
      climateOn: false, climate: lastClimate(entries),
      lightOn: false, ppfd: A.lastPpfd(), healthOn: false, symptoms: [],
      env: {}, milestone: null, photo: null, photoUrl: null, note: '', step: null, hist: [], back: false, toSummary: false,
    };
    if (!root) {
      root = document.createElement('div');
      root.className = 'ck';
      root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Pflanzencheck');
      document.body.append(root);
      root.addEventListener('click', onClick);
      root.addEventListener('input', onInput);
      root.addEventListener('change', onChange);
    }
    document.body.classList.add('ck-open');
    haptic('light');
    go(order()[0], true);
    requestAnimationFrame(() => root.classList.add('in'));
  }
  function lastClimate(entries) {
    const c = [...entries].sort((a, b) => a.ts < b.ts ? 1 : -1).find(e => e.type === 'climate' && e.data.temp != null)?.data;
    return { temp: c?.temp ?? 24, rh: c?.rh ?? 60 };
  }
  function close() {
    root.classList.remove('in');
    document.body.classList.remove('ck-open');
    if (st?.photoUrl) URL.revokeObjectURL(st.photoUrl);
    st = null;
    A.afterClose?.();
  }
  const dirty = () => st && (st.watered || st.climateOn || st.lightOn || st.symptoms.length || Object.keys(st.env).length || st.milestone || st.photo || st.note);
  async function cancel() {
    if (dirty() && !(await askSheet({ title: 'Check abbrechen?', message: 'Deine Angaben aus diesem Check werden verworfen.', actions: [{ label: 'Verwerfen', value: true, role: 'destructive' }], cancel: 'Weiter prüfen' }))) return;
    close();
  }

  // ---------- Schritte ----------
  function go(id, first = false, dir = 1) {
    if (!first && !st.back) st.hist.push(st.step);
    st.back = false;
    st.step = id;
    const v = VIEWS[id]();
    const g = STEPS[id];
    // Bild für Fragen ohne Eingabefeld; Mehrere-Pflanzen-Schritt bekommt es über den Chips
    if (id === 'plants') v.body = `<div class="ck-art small">${ART.plants}</div>` + v.body;
    root.innerHTML = `
      <div class="ck-top">
        <button type="button" class="ck-link" data-ck="cancel">Abbrechen</button>
        <span class="ck-title">Pflanzencheck</span>
        <button type="button" class="ck-link" data-ck="back" ${st.hist.length ? '' : 'hidden'}>Zurück</button>
      </div>
      <div class="ck-prog" aria-label="Schritt ${g + 1} von ${GROUPS.length}: ${GROUPS[g]}">${GROUPS.map((n, i) => `<i class="${i < g ? 'done' : i === g ? 'on' : ''}"></i>`).join('')}</div>
      <div class="ck-body ${first ? '' : dir > 0 ? 'from-right' : 'from-left'}">
        <p class="ck-kicker">${GROUPS[g]}</p>
        <h2 class="ck-q">${v.q}</h2>
        ${v.ctx ? `<p class="ck-ctx">${v.ctx}</p>` : ''}
        ${v.body ? `<div class="ck-area">${v.body}</div>` : ''}
        ${!v.body && ART[id] ? `<div class="ck-art">${ART[id]}</div>` : ''}
      </div>
      <div class="ck-foot">${v.foot}</div>`;
    root.querySelectorAll('.wheel').forEach(wheel);
    root.querySelector('.ck-body').scrollTop = 0;
    v.after?.();
  }
  function next() {
    collect();
    const n = st.toSummary && st.step !== 'summary' && !['water', 'feed', 'measure', 'climate', 'light', 'health'].includes(st.step) ? 'summary' : nextOf(st.step);
    if (n === 'summary') st.toSummary = false;
    go(n);
  }
  function back() {
    collect();
    const prev = st.hist.pop();
    if (!prev) return;
    st.back = true;
    go(prev, false, -1);
  }
  const yesNo = (yes, no) => `<button type="button" class="btn" data-ck-ans="yes">${yes}</button><button type="button" class="btn secondary" data-ck-ans="no">${no}</button>`;
  const nextBtn = (label = 'Weiter') => `<button type="button" class="btn" data-ck="next">${label}</button>`;
  const skipBtn = (label = 'Überspringen') => `<button type="button" class="btn plain" data-ck="next">${label}</button>`;
  const symFoot = () => st.symptoms.length ? nextBtn() : skipBtn('Doch nichts, weiter');

  // Werte des aktuellen Schritts übernehmen
  function collect() {
    if (!st) return;
    switch (st.step) {
      case 'plants': st.plantIds = [...root.querySelectorAll('input[name=ckplant]:checked')].map(i => i.value); if (!st.plantIds.length) st.plantIds = A.activePlants().map(p => p.id); break;
      case 'amount': st.water = { top: val('top'), bottom: val('bottom') }; break;
      case 'feedform': st.feed = { product: root.querySelector('[name=product]').value.trim(), dose: val('dose') }; break;
      case 'measureform': st.measure = { ph: val('ph'), ec: val('ec') }; break;
      case 'climateform': st.climate = { temp: val('temp'), rh: val('rh') }; break;
      case 'lightform': {
        st.ppfd = val('ppfd');
        const w = root.querySelector('#ck-hours .wheel');
        if (w?.dataset.live) setEnv('hours', val('hours'));
        break;
      }
      case 'env':
        root.querySelectorAll('[data-env]').forEach(inp => {
          const k = inp.dataset.env, live = inp.closest('.wheel')?.dataset.live || inp.dataset.touched;
          if (live && inp.value !== '') setEnv(k, parseFloat(String(inp.value).replace(',', '.')));
        });
        break;
      case 'note': st.note = root.querySelector('[name=note]').value.trim(); break;
    }
  }
  function setEnv(k, v) {
    if (A.currentEnv(plant0(), A.runEntries())[k] === v) delete st.env[k]; else st.env[k] = v;
  }

  const VIEWS = {
    plants: () => ({
      q: 'Welche Pflanzen prüfst du?',
      body: `<div class="chips ck-chips">${A.activePlants().map(p => `<label class="chip"><input type="checkbox" name="ckplant" value="${p.id}" ${st.plantIds.includes(p.id) ? 'checked' : ''}><span class="dot" style="--pc:${A.plantColor(p)}"></span>${A.esc(p.name)}</label>`).join('')}</div>`,
      foot: nextBtn(),
    }),
    water: () => {
      const s = A.plantStatus(plant0(), A.runEntries());
      const nw = A.nextWater(plant0(), A.runEntries(), curPhase()?.start);
      const last = s.lastWater ? (s.lastWater.daysAgo === 0 ? 'heute' : s.lastWater.daysAgo === 1 ? 'gestern' : `vor ${s.lastWater.daysAgo} Tagen`) : null;
      const due = nw ? (nw.daysLeft > 1 ? `in ${nw.daysLeft} Tagen` : nw.daysLeft === 1 ? 'morgen' : nw.daysLeft === 0 ? 'heute' : `seit ${-nw.daysLeft} ${nw.daysLeft === -1 ? 'Tag' : 'Tagen'}`) : null;
      return {
        q: 'Hast du gegossen?',
        ctx: [last && `Zuletzt ${last} gegossen.`, due && (nw.daysLeft <= 0 ? `Nach deinem Rhythmus ist es ${due === 'heute' ? 'heute' : due} fällig.` : `Nach deinem Rhythmus wäre es ${due} dran.`)].filter(Boolean).join(' ') || 'Noch kein Gießen eingetragen.',
        foot: yesNo(`${A.icon('droplet')} Ja, gerade gegossen`, 'Nein, heute nicht'),
      };
    },
    amount: () => ({
      q: 'Wie viel hast du gegossen?',
      body: `<div class="ck-card"><div class="wheels">${wheelHtml('top', 'Von oben', st.water.top.toFixed(1), { min: 0, max: Math.max(5, Math.ceil(st.water.top)), step: 0.1, dec: 1, unit: 'l' })}${wheelHtml('bottom', 'Von unten', st.water.bottom.toFixed(1), { min: 0, max: Math.max(5, Math.ceil(st.water.bottom)), step: 0.1, dec: 1, unit: 'l' })}</div>
        <div class="ck-line"><span>Gesamt</span><b class="total" id="ck-total">${A.fmtL(st.water.top + st.water.bottom)}</b></div></div>`,
      foot: nextBtn(),
    }),
    // Meist ohne Dünger gegossen, daher ist „Nein“ die Hauptaktion
    feed: () => ({ q: 'War Dünger im Wasser?', foot: `<button type="button" class="btn" data-ck-ans="no">${A.icon('droplet')} Nein, nur Wasser</button><button type="button" class="btn secondary" data-ck-ans="yes">${A.icon('flask')} Ja, mit Dünger</button>` }),
    feedform: () => ({
      q: 'Welcher Dünger, wie viel?',
      body: `<div class="ck-card"><label class="ck-field"><span>Produkt</span><input name="product" list="ck-products" value="${A.esc(st.feed.product)}" placeholder="Name" autocomplete="off"></label><datalist id="ck-products">${A.products().map(p => `<option value="${A.esc(p)}">`).join('')}</datalist>
        <div class="wheels one">${wheelHtml('dose', 'Dosis', st.feed.dose, { min: 0, max: Math.max(10, Math.ceil(st.feed.dose)), step: 0.5, dec: 1, unit: 'ml/l' })}</div></div>`,
      foot: nextBtn(),
    }),
    measure: () => ({ q: 'Hast du pH und EC gemessen?', ctx: 'Optional. Hilft später, Probleme mit der Nährstoffaufnahme zu erkennen.', foot: yesNo(`${A.icon('tube')} Ja, eintragen`, 'Nein') }),
    measureform: () => ({
      q: 'pH und EC',
      body: `<div class="ck-card"><div class="wheels">${wheelHtml('ph', 'pH', st.measure.ph, { min: 4, max: 8.5, step: 0.1, dec: 1 })}${wheelHtml('ec', 'EC (mS/cm)', st.measure.ec, { min: 0, max: 4, step: 0.1, dec: 1 })}</div></div>`,
      foot: nextBtn(),
    }),
    climate: () => ({ q: 'Hast du Temperatur und Luftfeuchte gemessen?', ctx: 'Daraus berechnet die App den VPD und sagt dir, ob er zur Phase passt.', foot: yesNo(`${A.icon('thermo')} Ja, eintragen`, 'Nein, nicht gemessen') }),
    climateform: () => ({
      q: 'Wie ist das Klima?',
      body: `<div class="ck-card"><div class="wheels">${wheelHtml('temp', 'Temperatur', st.climate.temp, { min: 10, max: 40, step: 0.5, dec: 1, unit: '°C' })}${wheelHtml('rh', 'Luftfeuchte', st.climate.rh, { min: 15, max: 95, step: 1, unit: '%' })}</div>
        <div class="ck-line"><span>VPD</span><b class="total" id="ck-vpd"></b></div></div><div id="ck-vpd-note" class="ck-note"></div>`,
      foot: nextBtn(),
      after: () => vpdLive(st.climate.temp, st.climate.rh),
    }),
    light: () => ({ q: 'Hast du das Licht gemessen (PPFD)?', ctx: 'Mit PPFD und Lichtdauer berechnet die App den DLI, die Lichtmenge pro Tag.', foot: yesNo(`${A.icon('zap')} Ja, eintragen`, 'Nein, nicht gemessen') }),
    lightform: () => ({
      q: 'Wie viel Licht kommt an?',
      body: `<div class="ck-card"><div class="wheels one">${wheelHtml('ppfd', 'PPFD in µmol/m²/s', st.ppfd, { min: 0, max: 1500, step: 25 })}</div>
        <button type="button" class="ck-line pick" data-ck="hours"><span>Lichtdauer</span><b id="ck-hours-v">${A.fmtNum(hoursNow())} h${envNow().hours == null && st.env.hours == null ? '<small>angenommen, tippen zum Ändern</small>' : ''}</b></button>
        <div class="expand" id="ck-hours"><div><div class="wheels one">${wheelHtml('hours', '', hoursNow(), { min: 0, max: 24, step: 1, unit: 'h' })}</div></div></div>
        <div class="ck-line"><span>DLI</span><b class="total" id="ck-dli"></b></div>
        <button type="button" class="ck-line pick" data-ck="lighttable"><span>Richtwerte je Phase</span><b class="go">Tabelle<i class="chev" aria-hidden="true"></i></b></button></div><div id="ck-dli-note" class="ck-note"></div>`,
      foot: nextBtn(),
      after: () => dliLive(st.ppfd, hoursNow()),
    }),
    health: () => ({
      q: 'Sieht die Pflanze gesund aus?',
      ctx: 'Schau dir die Blätter oben und unten an, auch die Unterseiten.',
      foot: `<button type="button" class="btn" data-ck-ans="yes">${A.icon('check')} Ja, alles gut</button><button type="button" class="btn secondary" data-ck-ans="no">${A.icon('stethoscope')} Nein, mir fällt etwas auf</button>`,
    }),
    healthpick: () => ({
      q: 'Was fällt dir auf?',
      ctx: 'Wähle alles, was passt. Die Ursachen siehst du am Ende in der Auswertung.',
      body: `<div class="dx-grid">${SYMPTOMS.map(x => `<button type="button" class="dx-card ${st.symptoms.includes(x.id) ? 'on' : ''}" data-ck="sym" data-id="${x.id}" aria-pressed="${st.symptoms.includes(x.id)}"><span class="dx-tick" aria-hidden="true">${A.icon('check')}</span>${LEAF[x.id]}<b>${x.label}</b><small>${x.sub}</small></button>`).join('')}</div>`,
      foot: symFoot(),
    }),
    env: () => {
      const env = { ...envNow(), ...st.env };
      const rows = Object.entries(A.PARAMS).map(([k, p]) => {
        const w = A.WHEELS[k], v = env[k];
        const shown = v != null ? `${A.fmtNum(v)} ${p.unit}` : '–';
        const editor = w
          ? `<div class="wheels one">${wheelHtml(`env-${k}`, '', v ?? w.start, { min: w.min, max: w.max, step: w.step, unit: p.unit })}</div>`
          : `<label class="ck-field"><span>Neuer Wert in ${p.unit}</span><input type="number" inputmode="decimal" step="any" value="${v ?? ''}" data-env="${k}"></label>`;
        return `<button type="button" class="ck-line pick ${st.env[k] != null ? 'changed' : ''}" data-ck="env" data-k="${k}"><span>${A.icon(p.icon)} ${p.label}</span><b id="ck-env-${k}">${shown}</b></button>
          <div class="expand" id="ck-x-${k}"><div>${editor.replace(`name="env-${k}"`, `name="env-${k}" data-env="${k}"`)}</div></div>`;
      }).join('');
      return { q: 'Hast du am Setup etwas verändert?', ctx: 'Tippe auf einen Wert, um ihn zu ändern. Sonst einfach weiter.', body: `<div class="ck-card list">${rows}</div>`, foot: nextBtn(Object.keys(st.env).length ? 'Weiter' : 'Nichts geändert, weiter') };
    },
    phase: () => {
      const cur = curPhase(), nx = NEXT_PHASE[cur?.kind ?? 'none'];
      const ph = A.PHASES[nx];
      return {
        q: cur ? 'Hat eine neue Phase begonnen?' : 'Wie weit ist die Pflanze?',
        ctx: cur ? `${A.esc(plant0().name)} ist am ${cur.days}. ${A.PHASES[cur.kind].day}.` : 'Noch keine Phase eingetragen. Ab dem ersten Meilenstein zählt die App die Tage.',
        body: st.milestone ? `<p class="ck-note ok">Wird gespeichert: ${A.KINDS[st.milestone]}</p>` : '',
        foot: `<button type="button" class="btn" data-ck-ans="no">${cur ? `Nein, weiter ${A.PHASES[cur.kind].label}` : 'Später'}</button><button type="button" class="btn secondary phase-yes" data-ck-ans="yes" style="--pc:${ph.color}">${A.icon(ph.icon)} Ja: ${A.KINDS[nx]}</button>`,
      };
    },
    photo: () => ({
      q: 'Möchtest du ein Foto machen?',
      ctx: 'Fotos zeigen dir später, wie sich die Pflanze entwickelt hat.',
      body: `<label class="file ck-photo">${st.photoUrl ? `<img src="${st.photoUrl}" alt="">Anderes Foto wählen` : `<span class="ck-art">${ART.photo}</span>Foto aufnehmen oder auswählen`}<input type="file" name="ckphoto" accept="image/*"></label>`,
      foot: st.photo ? nextBtn() : skipBtn(),
    }),
    note: () => ({
      q: 'Möchtest du noch etwas notieren?',
      body: `<div class="chips ck-chips">${NOTE_CHIPS.map(c => `<button type="button" class="chip" data-ck="chip">${c}</button>`).join('')}</div>
        <div class="ck-card"><textarea name="note" rows="4" placeholder="Notiz (optional)">${A.esc(st.note)}</textarea></div>`,
      foot: st.note ? nextBtn() : skipBtn(),
    }),
    summary: () => {
      const items = summaryItems();
      const ev = evaluate();
      const evHtml = (ev.length ? `<p class="ck-sub">Auswertung</p><div class="ck-eval">${ev.map(x => `<div class="ck-ev ${x.level}"><span class="ck-ev-ic">${A.icon(x.level === 'ok' ? 'check' : x.level === 'warn' ? 'alert' : 'info')}</span><div><b>${x.title}</b>${x.text ? `<p>${x.text}</p>` : ''}</div></div>`).join('')}</div>` : '')
        + (st.healthOn && st.symptoms.length ? `<button type="button" class="btn tinted" data-ck="doctor">${A.icon('stethoscope')} Alle Ursachen und Schritte ansehen</button>` : '');
      return {
        q: items.length ? 'Passt alles?' : 'Nichts zu speichern',
        ctx: items.length ? 'Unten siehst du, was gut läuft und was du verbessern kannst. Tippe auf eine Zeile, um sie zu ändern.' : 'Du hast in diesem Check nichts eingetragen.',
        body: (items.length ? `<p class="ck-sub">Deine Angaben</p><div class="ck-card list">${items.map(i => `<button type="button" class="ck-line pick" data-ck="edit" data-to="${i.step}"><span>${A.icon(i.icon)} ${i.label}</span><b>${i.value}</b></button>`).join('')}</div>` : '') + evHtml,
        foot: items.length ? `<button type="button" class="btn" data-ck="save">${A.icon('check')} Check speichern</button>` : `<button type="button" class="btn" data-ck="close">Fertig</button>`,
      };
    },
  };

  function summaryItems() {
    const out = [];
    if (st.watered) {
      const w = st.water;
      out.push({ step: 'amount', icon: 'droplet', label: 'Gegossen', value: `${A.fmtL(w.top + w.bottom)}${st.feedOn && st.feed.product ? `, ${A.esc(st.feed.product)} ${A.fmtNum(st.feed.dose)} ml/l` : ''}` });
      if (st.measureOn) out.push({ step: 'measureform', icon: 'tube', label: 'pH / EC', value: `pH ${A.fmtNum(st.measure.ph)}, EC ${A.fmtNum(st.measure.ec)}` });
    }
    if (st.climateOn) out.push({ step: 'climateform', icon: 'thermo', label: 'Klima', value: `${A.fmtNum(st.climate.temp)} °C, ${A.fmtNum(st.climate.rh)} %` });
    if (st.lightOn) out.push({ step: 'lightform', icon: 'zap', label: 'Licht', value: `PPFD ${A.fmtNum(st.ppfd)}` });
    if (st.healthOn && st.symptoms.length) out.push({ step: 'healthpick', icon: 'stethoscope', label: 'Schadbild', value: A.esc(st.symptoms.length === 1 ? SYMPTOMS.find(x => x.id === st.symptoms[0]).label : `${st.symptoms.length} Auffälligkeiten`) });
    for (const [k, v] of Object.entries(st.env)) out.push({ step: 'env', icon: A.PARAMS[k].icon, label: A.PARAMS[k].label, value: `${A.fmtNum(v)} ${A.PARAMS[k].unit}` });
    if (st.milestone) out.push({ step: 'phase', icon: A.PHASES[st.milestone].icon, label: 'Phase', value: A.KINDS[st.milestone] });
    if (st.photo) out.push({ step: 'photo', icon: 'camera', label: 'Foto', value: '1 Foto' });
    if (st.note) out.push({ step: 'note', icon: 'pencil', label: 'Notiz', value: A.esc(st.note.length > 24 ? st.note.slice(0, 24) + '…' : st.note) });
    return out;
  }

  // Daten für die Diagnose: gespeicherte Werte, ergänzt um das, was in diesem Check eingetragen wurde
  function checkContext() {
    const c = {}, stg = stage();
    c.stage = stg?.key ?? null;
    c.flowerDay = stg?.phase === 'flower' ? stg.day : null;
    if (st.climateOn) Object.assign(c, { temp: st.climate.temp, rh: st.climate.rh, vpd: A.vpd(st.climate.temp, st.climate.rh, A.leafOffset()), climAge: 0 });
    if (st.watered && st.measureOn) Object.assign(c, { ph: st.measure.ph, ec: st.measure.ec, phAge: 0, ecAge: 0 });
    if (st.lightOn) Object.assign(c, { dli: A.dli(st.ppfd, hoursNow()), lightAge: 0 });
    // Gerade gegossen: Das Schadbild war schon vorher da. Für die Ursache zählt deshalb der Abstand zum Gießen davor.
    // Düngen aus diesem Check wird aus demselben Grund nicht als „zuletzt gedüngt“ gewertet.
    if (st.watered) { const saved = A.diagContext(plant0()); Object.assign(c, { wateredNow: true, hoursSinceWater: 0, gapBefore: saved.daysSinceWater, everBefore: saved.everAll, daysSinceWater: 0, overdue: false }); }
    const env = { ...envNow(), ...st.env };
    Object.assign(c, { lamp: env.lamp ?? null, lightPct: env.light ?? null, pot: env.pot ?? null });
    return c;
  }
  const diagResult = () => diagnose(st.symptoms, { ...A.diagContext(plant0()), ...checkContext() });

  // ---------- Auswertung am Ende ----------
  // level: ok (passt), warn (verbessern), info (Hinweis)
  function evaluate() {
    const out = [], entries = A.runEntries(), stg = stage(), p = plant0();
    const where = stg ? ` für „${stg.label}“` : '';
    // Gießen gegen den eigenen Rhythmus
    const nw = A.nextWater(p, entries, curPhase()?.start);
    if (st.watered) {
      if (nw && nw.daysLeft >= 2) out.push({ level: 'info', title: `Früher gegossen als sonst`, text: `Nach deinem Rhythmus (alle ${nw.every} Tage) wäre es erst in ${nw.daysLeft} Tagen dran gewesen. ${st.healthOn && st.symptoms.includes('droop')
        ? 'Hing die Pflanze schlaff und richtet sie sich nach dem Gießen wieder auf, war das richtig. Dann braucht sie jetzt öfter Wasser als bisher.'
        : 'Lass die Erde zwischendurch gut antrocknen, sonst bekommen die Wurzeln zu wenig Luft.'}` });
      else out.push({ level: 'ok', title: 'Gießen passt zu deinem Rhythmus' });
    } else if (nw && nw.daysLeft < 0) {
      out.push({ level: 'warn', title: `Gießen seit ${-nw.daysLeft} ${nw.daysLeft === -1 ? 'Tag' : 'Tagen'} fällig`, text: 'Prüf die Erde: Ist sie in den oberen 2–3 cm trocken oder der Topf deutlich leichter, solltest du heute gießen.' });
    } else if (nw && nw.daysLeft === 0) {
      out.push({ level: 'info', title: 'Heute wäre Gießen dran', text: 'Wenn die Erde oben trocken ist, gieß heute noch. Sonst morgen nochmal prüfen.' });
    }
    // pH und EC
    if (st.watered && st.measureOn) {
      const ph = A.phRating(st.measure.ph);
      if (ph === 'ok') out.push({ level: 'ok', title: `pH ${A.fmtNum(st.measure.ph)} passt` });
      else if (ph) out.push({ level: 'warn', title: `pH ${A.fmtNum(st.measure.ph)} ist zu ${ph === 'low' ? 'niedrig' : 'hoch'}`, text: `In Erde ist ein pH von ${A.PH_RANGE.map(x => x.toFixed(1).replace('.', ',')).join('–')} gut, außerhalb davon kann die Pflanze manche Nährstoffe nicht aufnehmen. Stell das Gießwasser vorher mit pH ${ph === 'low' ? 'Plus' : 'Minus'} auf etwa 6,3–6,5 ein.` });
      const ec = A.ecRating(st.measure.ec, stg?.key);
      if (ec === 'ok') out.push({ level: 'ok', title: `EC ${A.fmtNum(st.measure.ec)} passt${where}` });
      else if (ec) out.push({ level: 'warn', title: `EC ${A.fmtNum(st.measure.ec)} ist${where} eher ${ec === 'low' ? 'niedrig' : 'hoch'}`, text: `Richtwert in Erde: ${A.fmtNum(stg.ec[0])}–${A.fmtNum(stg.ec[1])} mS/cm. ${ec === 'low' ? 'Die Dünger-Dosis langsam erhöhen und auf hellgrüne Blätter achten.' : 'Die Dünger-Dosis reduzieren oder einmal nur mit Wasser gießen. Braune Blattspitzen deuten auf zu viel Dünger.'}` });
    }
    // Klima
    if (st.climateOn && stg) {
      const v = A.vpd(st.climate.temp, st.climate.rh, A.leafOffset()), r = A.vpdRating(v, stg.key);
      if (r === 'ok') out.push({ level: 'ok', title: `VPD ${A.fmtKpa(v)} kPa passt${where}` });
      else if (r) {
        const a = A.vpdAdvice(st.climate.temp, st.climate.rh, stg.key, A.leafOffset());
        out.push({ level: 'warn', title: `VPD ${A.fmtKpa(v)} kPa ist zu ${r === 'high' ? 'hoch' : 'niedrig'}`, text: `Ziel${where}: ${A.fmtKpa(a.target[0])}–${A.fmtKpa(a.target[1])} kPa. Bring die Luftfeuchte bei ${A.fmtNum(st.climate.temp)} °C auf ${a.rh[0]}–${a.rh[1]} %, z. B. ${r === 'high' ? 'mit einem Luftbefeuchter oder weniger Abluft' : 'mit einem Entfeuchter oder mehr Abluft'}.` });
      }
    }
    // Licht
    if (st.lightOn && stg) {
      const h = hoursNow(), d = A.dli(st.ppfd, h), r = A.dliRating(d, stg.key);
      if (r === 'ok') out.push({ level: 'ok', title: `DLI ${A.fmtNum(d)} passt${where}` });
      else if (r) {
        const a = A.dliAdvice(h, stg.key);
        out.push({ level: 'warn', title: `DLI ${A.fmtNum(d)} ist zu ${r === 'high' ? 'hoch' : 'niedrig'}`, text: `Ziel${where}: ${a.target[0]}–${a.target[1]} mol/m²/Tag. Bei ${A.fmtNum(h)} h Licht passt eine PPFD von ${a.ppfd[0]}–${a.ppfd[1]}: ${r === 'high' ? 'etwas herunterdimmen oder die Lampe höher hängen' : 'in kleinen Schritten hochdimmen oder die Lampe tiefer hängen'}.` });
      }
    }
    // Schadbilder: wahrscheinlichste Ursachen nach den Messwerten
    if (st.healthOn && st.symptoms.length) {
      const top = diagResult().causes.filter(c => c.level !== 'unlikely').slice(0, 2);
      const names = st.symptoms.map(id => SYMPTOMS.find(x => x.id === id).label).join(', ');
      if (!top.length) out.push({ level: 'info', title: names, text: 'Deine Messwerte sprechen gegen die typischen Ursachen. Beobachte die Pflanze ein paar Tage und mach Fotos.' });
      for (const c of top) out.push({ level: 'warn', title: `${c.level === 'likely' ? 'Wahrscheinlich' : 'Möglich'}: ${c.title}`, text: `${c.pro[0] ?? c.why} ${c.fix[0]}` });
    }
    // Unterphase und was als Nächstes kommt
    if (stg?.next && stg.next.inDays <= 3 && (stg.next.dli[0] !== stg.dli[0] || stg.next.vpd[0] !== stg.vpd[0])) out.push({ level: 'info', title: `${stg.next.inDays <= 1 ? 'Ab morgen' : `In ${stg.next.inDays} Tagen`}: ${stg.next.label}`, text: `Dann gelten höhere Ziele: DLI ${stg.next.dli[0]}–${stg.next.dli[1]}, VPD ${A.fmtKpa(stg.next.vpd[0])}–${A.fmtKpa(stg.next.vpd[1])} kPa. Steigere das Licht langsam.` });
    if (!st.climateOn && !st.lightOn) out.push({ level: 'info', title: 'Mehr Bewertung möglich', text: 'Wenn du beim nächsten Check Klima oder Licht misst, kann die App VPD und DLI für dich prüfen.' });
    // Warnungen zuerst
    return out.sort((a, b) => ({ warn: 0, info: 1, ok: 2 }[a.level] - { warn: 0, info: 1, ok: 2 }[b.level]));
  }

  // ---------- Live-Bewertung ----------
  function vpdLive(t, h) {
    const v = A.vpd(t, h, A.leafOffset()), stg = stage(), rate = A.vpdRating(v, stg?.key);
    root.querySelector('#ck-vpd').textContent = `${A.fmtKpa(v)} kPa`;
    const note = root.querySelector('#ck-vpd-note');
    if (!rate) { note.innerHTML = ''; return; }
    if (rate === 'ok') { note.className = 'ck-note ok'; note.innerHTML = `${A.icon('check')} Passt zu „${stg.label}“ (Tag ${stg.day}).`; return; }
    const a = A.vpdAdvice(t, h, stg.key, A.leafOffset());
    note.className = 'ck-note warn';
    note.innerHTML = `<b>VPD ${rate === 'high' ? 'zu hoch' : 'zu niedrig'}</b> (Ziel für „${stg.label}“: ${A.fmtKpa(a.target[0])}–${A.fmtKpa(a.target[1])}). Luftfeuchte auf <b>${a.rh[0]}–${a.rh[1]} %</b> ${rate === 'high' ? 'erhöhen' : 'senken'}, dann passt es.`;
  }
  function dliLive(ppfd, hours) {
    const d = A.dli(ppfd, hours), stg = stage(), rate = A.dliRating(d, stg?.key);
    root.querySelector('#ck-dli').textContent = `${A.fmtNum(d)} mol/m²/Tag`;
    const note = root.querySelector('#ck-dli-note');
    if (!rate) { note.innerHTML = ''; return; }
    if (rate === 'ok') { note.className = 'ck-note ok'; note.innerHTML = `${A.icon('check')} Passt zu „${stg.label}“ (Tag ${stg.day}).`; return; }
    const a = A.dliAdvice(hours, stg.key);
    note.className = 'ck-note warn';
    note.innerHTML = `<b>DLI ${rate === 'high' ? 'zu hoch' : 'zu niedrig'}</b> (Ziel für „${stg.label}“: ${a.target[0]}–${a.target[1]}). Bei ${A.fmtNum(hours)} h passt eine PPFD von <b>${a.ppfd[0]}–${a.ppfd[1]}</b>: ${rate === 'high' ? 'dimmen oder Lampe höher' : 'hochdimmen oder Lampe tiefer'}.`;
  }

  // ---------- Ereignisse ----------
  function toggle(id) {
    const box = root.querySelector(id);
    const open = !box.classList.contains('open');
    root.querySelectorAll('.expand.open').forEach(x => x.classList.remove('open'));
    box.classList.toggle('open', open);
  }
  function onClick(e) {
    const ans = e.target.closest('[data-ck-ans]');
    if (ans) {
      haptic('light');
      const yes = ans.dataset.ckAns === 'yes';
      const s = st.step;
      if (s === 'water') st.watered = yes;
      if (s === 'feed') st.feedOn = yes;
      if (s === 'measure') st.measureOn = yes;
      if (s === 'climate') st.climateOn = yes;
      if (s === 'light') st.lightOn = yes;
      if (s === 'health') { st.healthOn = !yes; if (yes) st.symptoms = []; }
      if (s === 'phase') st.milestone = yes ? NEXT_PHASE[curPhase()?.kind ?? 'none'] : null;
      return next();
    }
    const b = e.target.closest('[data-ck]');
    if (!b) return;
    const a = b.dataset.ck;
    if (a === 'cancel') return cancel();
    if (a === 'back') { haptic('light'); return back(); }
    if (a === 'next') { haptic('light'); return next(); }
    if (a === 'close') { const S = A.S(); S.lastCheck = A.localIso(); A.save(); close(); A.render(); toast('Check abgeschlossen'); return; }
    if (a === 'save') return save();
    if (a === 'doctor') return A.openDoctor(st.symptoms, checkContext());
    if (a === 'sym') {
      const id = b.dataset.id, on = !st.symptoms.includes(id);
      st.symptoms = on ? [...st.symptoms, id] : st.symptoms.filter(x => x !== id);
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
      haptic('light');
      root.querySelector('.ck-foot').innerHTML = symFoot();
      return;
    }
    if (a === 'lighttable') { haptic('light'); const w = root.querySelector('#ck-hours .wheel'); return A.lightTableSheet(stage(), w?.dataset.live ? val('hours') : hoursNow()); }
    if (a === 'hours') { haptic('light'); return toggle('#ck-hours'); }
    if (a === 'env') { haptic('light'); return toggle(`#ck-x-${b.dataset.k}`); }
    if (a === 'edit') { haptic('light'); collect(); st.toSummary = true; return go(b.dataset.to, false, -1); }
    if (a === 'chip') {
      const ta = root.querySelector('[name=note]');
      ta.value = ta.value ? `${ta.value.replace(/[\s.,]+$/, '')}, ${b.textContent}` : b.textContent;
      st.note = ta.value; haptic('light');
      root.querySelector('.ck-foot').innerHTML = nextBtn();
    }
  }
  function onInput(e) {
    const t = e.target;
    if (t.name === 'top' || t.name === 'bottom') root.querySelector('#ck-total').textContent = A.fmtL((val('top') || 0) + (val('bottom') || 0));
    if (t.name === 'temp' || t.name === 'rh') vpdLive(val('temp'), val('rh'));
    if (t.name === 'ppfd' || t.name === 'hours') {
      const h = root.querySelector('#ck-hours .wheel')?.dataset.live ? val('hours') : hoursNow();
      if (t.name === 'hours' && t.closest('.wheel')?.dataset.live) root.querySelector('#ck-hours-v').textContent = `${A.fmtNum(h)} h`;
      dliLive(val('ppfd'), h);
    }
    if (t.dataset.env) {
      if (!t.closest('.wheel')) t.dataset.touched = '1';
      const k = t.dataset.env, live = t.closest('.wheel')?.dataset.live || t.dataset.touched;
      if (live) {
        root.querySelector(`#ck-env-${k}`).textContent = `${A.fmtNum(parseFloat(String(t.value).replace(',', '.')))} ${A.PARAMS[k].unit}`;
        root.querySelector(`[data-k="${k}"]`).classList.add('changed');
        root.querySelector('.ck-foot').innerHTML = nextBtn();
      }
    }
    if (t.name === 'note') root.querySelector('.ck-foot').innerHTML = t.value.trim() ? nextBtn() : skipBtn();
  }
  function onChange(e) {
    const t = e.target;
    if (t.name === 'ckphoto' && t.files[0]) {
      if (st.photoUrl) URL.revokeObjectURL(st.photoUrl);
      st.photo = t.files[0]; st.photoUrl = URL.createObjectURL(st.photo);
      st.back = true; go('photo', true);
    }
  }

  // ---------- Speichern ----------
  let saving = false;
  async function save() {
    if (saving) return;
    saving = true;
    root.querySelector('[data-ck=save]')?.setAttribute('aria-busy', 'true');
    try { await doSave(); } finally { saving = false; }
  }
  async function doSave() {
    const S = A.S(), ts = A.localIso(), runId = S.currentRunId, plantIds = st.plantIds, checkId = A.uid();
    const entries = A.runEntries();
    const add = (type, data, note = null) => S.entries.push({ id: A.uid(), runId, ts, plantIds: [...plantIds], type, data, note, checkId });
    let n = 0;
    for (const [k, to] of Object.entries(st.env)) {
      const from = Object.fromEntries(plantIds.map(id => [id, A.currentEnv(S.plants.find(p => p.id === id), entries)[k] ?? null]));
      add('env', { param: k, to, from }); n++;
    }
    if (st.watered) {
      const data = { top: st.water.top || 0, bottom: st.water.bottom || 0, feed: st.feedOn && st.feed.product ? { product: st.feed.product, dose: st.feed.dose || 0 } : null };
      if (st.measureOn) { data.ph = st.measure.ph; data.ec = st.measure.ec; }
      add('water', data); n++;
    }
    if (st.climateOn || st.lightOn) {
      const data = st.climateOn ? { temp: st.climate.temp, rh: st.climate.rh } : {};
      if (st.lightOn) data.ppfd = st.ppfd;
      add('climate', data); n++;
    }
    if (st.milestone) {
      // Gleicher Meilenstein schon vorhanden: für diese Pflanzen durch den neuen ersetzen
      for (const dupe of S.entries.filter(e => e.runId === runId && e.type === 'milestone' && e.data.kind === st.milestone && e.plantIds.some(id => plantIds.includes(id)))) {
        dupe.plantIds = dupe.plantIds.filter(id => !plantIds.includes(id));
        if (!dupe.plantIds.length) S.entries = S.entries.filter(e => e !== dupe);
      }
      add('milestone', { kind: st.milestone }); n++;
    }
    if (st.photo) {
      const photoId = A.uid();
      await A.dbPut('photos', photoId, await A.resizeImage(st.photo));
      add('photo', { photoId }); n++;
    }
    if (st.healthOn && st.symptoms.length) {
      const r = diagResult(), lk = r.causes.filter(c => c.level === 'likely').map(c => c.title), mb = r.causes.filter(c => c.level === 'maybe').map(c => c.title);
      add('note', { diagnosis: [...st.symptoms] }, `Schadbild: ${st.symptoms.map(id => SYMPTOMS.find(x => x.id === id).label).join(', ')}.` + (lk.length ? ` Wahrscheinlich: ${lk.join(', ')}.` : '') + (mb.length ? ` Möglich: ${mb.join(', ')}.` : '')); n++;
    }
    if (st.note) { add('note', {}, st.note); n++; }
    S.lastCheck = ts;
    await A.save();
    haptic('success');
    close();
    A.render();
    toast(n ? `Check gespeichert: ${n} ${n === 1 ? 'Eintrag' : 'Einträge'}` : 'Check gespeichert');
  }

  return { start, isOpen: () => !!st };
}
