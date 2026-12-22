// Diagnose: Schadbilder auswählen, Ursachen nach den eigenen Messwerten sortiert anzeigen, als Notiz speichern.
// Nutzt das Layout des Pflanzenchecks (.ck), liegt aber darüber (.dx), damit es auch aus dem Check heraus aufgeht.
import { haptic, toast } from './fx.js';
import { LEAF } from './art.js';
import { SYMPTOMS, diagnose } from './diag.js';

const LEVEL = { likely: 'Wahrscheinlich', maybe: 'Möglich', unlikely: 'Eher nicht' };

export function createDoctor(A) {
  let root = null, st = null;

  function open(preselect = [], extra = null) {
    const plants = A.activePlants();
    if (!plants.length) return toast('Keine aktive Pflanze');
    // extra: Werte aus einem laufenden Pflanzencheck, die noch nicht gespeichert sind
    st = { plantId: plants[0].id, picked: new Set(preselect), step: 'pick', result: null, extra };
    if (!root) {
      root = document.createElement('div');
      root.className = 'ck dx';
      root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Diagnose');
      document.body.append(root);
      root.addEventListener('click', onClick);
    }
    document.body.classList.add('ck-open', 'dx-open');
    haptic('light');
    if (extra && st.picked.size) { st.step = 'result'; run(true); } else show('pick', true);
    requestAnimationFrame(() => root.classList.add('in'));
  }
  function close() {
    root.classList.remove('in');
    document.body.classList.remove('dx-open');
    if (!document.querySelector('.ck:not(.dx).in')) document.body.classList.remove('ck-open');
    st = null;
    A.afterClose?.();
  }

  const plant = () => A.S().plants.find(p => p.id === st.plantId);

  function show(step, first = false, dir = 1) {
    st.step = step;
    const v = step === 'pick' ? pickView() : resultView();
    root.innerHTML = `
      <div class="ck-top">
        <button type="button" class="ck-link" data-dx="close">${step === 'pick' ? 'Abbrechen' : 'Fertig'}</button>
        <span class="ck-title">Diagnose</span>
        <button type="button" class="ck-link" data-dx="back" ${step === 'result' ? '' : 'hidden'}>Zurück</button>
      </div>
      <div class="ck-body ${first ? '' : dir > 0 ? 'from-right' : 'from-left'}">
        <p class="ck-kicker">${v.kicker}</p>
        <h2 class="ck-q">${v.q}</h2>
        ${v.ctx ? `<p class="ck-ctx">${v.ctx}</p>` : ''}
        <div class="ck-area">${v.body}</div>
      </div>
      <div class="ck-foot">${v.foot}</div>`;
    root.querySelector('.ck-body').scrollTop = 0;
  }

  function pickView() {
    const plants = A.activePlants();
    const chips = plants.length > 1 ? `<div class="chips ck-chips">${plants.map(p => `<button type="button" class="chip ${p.id === st.plantId ? 'on' : ''}" data-dx="plant" data-id="${p.id}" aria-pressed="${p.id === st.plantId}"><span class="dot" style="--pc:${A.plantColor(p)}"></span>${A.esc(p.name)}</button>`).join('')}</div>` : '';
    const n = st.picked.size;
    return {
      kicker: 'Schadbilder',
      q: 'Was fällt dir auf?',
      ctx: 'Wähle alles, was passt. Die App gleicht es mit deinen Messwerten ab.',
      body: chips + `<div class="dx-grid">${SYMPTOMS.map(s => `<button type="button" class="dx-card ${st.picked.has(s.id) ? 'on' : ''}" data-dx="sym" data-id="${s.id}" aria-pressed="${st.picked.has(s.id)}">
          <span class="dx-tick" aria-hidden="true">${A.icon('check')}</span>${LEAF[s.id]}<b>${s.label}</b><small>${s.sub}</small></button>`).join('')}</div>`,
      foot: `<button type="button" class="btn" data-dx="run" ${n ? '' : 'disabled'}>${n ? `Ursachen anzeigen` : 'Mindestens ein Schadbild wählen'}</button>`,
    };
  }

  function resultView() {
    const { causes, missing, ctx } = st.result;
    const top = causes.filter(c => c.level !== 'unlikely'), rest = causes.filter(c => c.level === 'unlikely');
    const card = (c, i) => `<article class="dx-cause ${c.level}">
        <header><span class="dx-badge">${LEVEL[c.level]}</span><h3>${c.title}</h3></header>
        <p class="dx-why">${c.why}</p>
        ${c.pro.length ? `<p class="dx-h">Spricht dafür</p><ul class="dx-ev pro">${c.pro.map(m => `<li>${A.icon('plus')}${m}</li>`).join('')}</ul>` : ''}
        ${c.con.length ? `<p class="dx-h">Spricht dagegen</p><ul class="dx-ev con">${c.con.map(m => `<li>${A.icon('minus')}${m}</li>`).join('')}</ul>` : ''}
        ${c.hint.length ? `<p class="ck-note">${c.hint.join(' ')}</p>` : ''}
        <p class="dx-h">Was du tun kannst</p><ol class="dx-fix">${c.fix.map(f => `<li>${f}</li>`).join('')}</ol>
      </article>`;
    const names = [...st.picked].map(id => SYMPTOMS.find(s => s.id === id).label);
    return {
      kicker: names.join(', '),
      q: causes.some(c => c.level === 'likely') ? 'Das steckt wahrscheinlich dahinter' : top.length ? 'Das kommt in Frage' : 'Keine klare Ursache',
      ctx: `${A.esc(plant().name)}${ctx.stageLabel ? `, ${ctx.stageLabel}` : ''}. Sortiert nach deinen letzten Messwerten${ctx.measuredAny ? '' : '. Du hast noch kaum gemessen, daher zählen vor allem die Schadbilder'}.`,
      body: (missing.length ? `<p class="ck-note info">${A.icon('info')} Genauer wird es mit einer Messung von <b>${missing.join(', ')}</b>. Trag sie im nächsten Pflanzencheck ein.</p>` : '')
        + (top.length ? top.map(card).join('') : '<p class="ck-note">Deine Messwerte sprechen gegen alle typischen Ursachen. Beobachte die Pflanze ein paar Tage und mach Fotos, um Veränderungen zu sehen.</p>')
        + (rest.length ? `<details class="dx-more"><summary>Weniger wahrscheinlich (${rest.length})</summary>${rest.map(card).join('')}</details>` : ''),
      // Aus dem Pflanzencheck heraus speichert der Check selbst, hier also nur zurück
      foot: st.extra ? `<button type="button" class="btn" data-dx="close">Zurück zum Check</button>` : `<button type="button" class="btn" data-dx="save">${A.icon('pencil')} Als Notiz speichern</button>`,
    };
  }

  function run(first = false) {
    const raw = { ...A.diagContext(plant()), ...(st.extra ?? {}) };
    const r = diagnose([...st.picked], raw);
    r.ctx = { stageLabel: A.STAGES[raw.stage]?.label, measuredAny: [raw.ph, raw.ec, raw.temp, raw.dli].some(v => v != null) };
    st.result = r;
    if (!first) haptic('medium');
    show('result', first);
  }

  async function saveNote() {
    const { causes } = st.result;
    const names = [...st.picked].map(id => SYMPTOMS.find(s => s.id === id).label);
    const likely = causes.filter(c => c.level === 'likely').map(c => c.title);
    const maybe = causes.filter(c => c.level === 'maybe').map(c => c.title);
    const note = `Schadbild: ${names.join(', ')}.` + (likely.length ? ` Wahrscheinlich: ${likely.join(', ')}.` : '') + (maybe.length ? ` Möglich: ${maybe.join(', ')}.` : '');
    const S = A.S(), id = A.uid();
    S.entries.push({ id, runId: S.currentRunId, ts: A.localIso(), plantIds: [st.plantId], type: 'note', data: { diagnosis: [...st.picked] }, note });
    A.setFlash(id);
    await A.save();
    haptic('success');
    close();
    A.render();
    toast('Diagnose als Notiz gespeichert');
  }

  function onClick(ev) {
    const t = ev.target.closest('[data-dx]');
    if (!t) return;
    const a = t.dataset.dx;
    if (a === 'close') { close(); return; }
    if (a === 'back') { haptic(); show('pick', false, -1); return; }
    if (a === 'sym') {
      const id = t.dataset.id, on = !st.picked.has(id);
      on ? st.picked.add(id) : st.picked.delete(id);
      t.classList.toggle('on', on); t.setAttribute('aria-pressed', String(on));
      haptic('light');
      const btn = root.querySelector('[data-dx=run]');
      btn.disabled = !st.picked.size;
      btn.textContent = st.picked.size ? 'Ursachen anzeigen' : 'Mindestens ein Schadbild wählen';
      return;
    }
    if (a === 'plant') { st.plantId = t.dataset.id; haptic('light'); root.querySelectorAll('[data-dx=plant]').forEach(c => { const on = c.dataset.id === st.plantId; c.classList.toggle('on', on); c.setAttribute('aria-pressed', String(on)); }); return; }
    if (a === 'run') { if (st.picked.size) run(); return; }
    if (a === 'save') saveNote();
  }

  return { open, isOpen: () => !!st };
}
