// Rückmeldung, Dialoge und Gesten – unabhängig von den Growlog-Daten.

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });
const escHtml = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Haptik ----------
// iOS (ab 18) gibt beim Umschalten eines <input switch> einen Taptic-Impuls; andere Geräte nutzen navigator.vibrate.
let hapticEl;
const PATTERNS = { light: [8], success: [8, 90, 10], warning: [12, 70, 12, 70, 12] };
export function haptic(kind = 'light') {
  if (reduced()) return;
  const p = PATTERNS[kind] ?? PATTERNS.light;
  if (navigator.vibrate) { navigator.vibrate(p); return; }
  if (!hapticEl) {
    hapticEl = el('label', 'haptic', '<input type="checkbox" switch tabindex="-1">');
    hapticEl.setAttribute('aria-hidden', 'true');
    document.body.append(hapticEl);
  }
  const pulses = Math.ceil(p.length / 2);
  for (let i = 0; i < pulses; i++) setTimeout(() => hapticEl.click(), i * (p[1] ?? 0) + i * (p[0] ?? 0));
}
export const isHapticTarget = (t) => !!t.closest?.('.haptic');

// iOS zeigt :active nur, wenn es einen Touch-Listener gibt
document.addEventListener('touchstart', () => {}, { passive: true });

// ---------- Toast mit optionaler Aktion (z. B. Rückgängig) ----------
let toastDone = null;
export function toast(msg, { action, duration = 2600 } = {}) {
  document.querySelector('.toast')?.remove();
  toastDone?.(false);
  const t = el('div', 'toast');
  t.setAttribute('role', 'status');
  t.style.setProperty('--dur', `${duration}ms`);
  t.append(msg);
  return new Promise(res => {
    let timer;
    const done = (v) => { clearTimeout(timer); if (toastDone === done) toastDone = null; t.classList.add('out'); setTimeout(() => t.remove(), 250); res(v); };
    toastDone = done;
    if (action) {
      const b = el('button', 'toast-act', escHtml(action));
      b.type = 'button';
      b.addEventListener('click', (e) => { e.stopPropagation(); haptic('light'); done(true); });
      t.append(b);
    }
    document.body.append(t);
    timer = setTimeout(() => done(false), duration);
  });
}

// ---------- Action Sheet statt confirm()/alert() ----------
// actions: [{ label, value, role: 'destructive' | 'default' }]; cancel: Text oder null. Ergebnis: value oder null.
// html: vertrauenswürdiger, von der App erzeugter Inhalt (z. B. eine Erklärung mit Liste)
export function askSheet({ title = '', message = '', html = '', actions = [], cancel = 'Abbrechen' }) {
  document.querySelector('.dlg')?.remove();
  const root = el('div', 'dlg');
  const head = (title || message ? `<div class="dlg-head">${title ? `<b>${escHtml(title)}</b>` : ''}${message ? `<p>${escHtml(message)}</p>` : ''}</div>` : '') + (html ? `<div class="dlg-body">${html}</div>` : '');
  root.innerHTML = `<div class="dlg-scrim"></div><div class="dlg-panel" role="alertdialog" aria-modal="true" ${title ? 'aria-label="' + escHtml(title) + '"' : ''}>
    <div class="dlg-group">${head}${actions.map((a, i) => `<button type="button" class="dlg-btn ${a.role === 'destructive' ? 'destructive' : ''} ${a.bold ? 'bold' : ''}" data-i="${i}">${escHtml(a.label)}</button>`).join('')}</div>
    ${cancel ? `<button type="button" class="dlg-btn dlg-cancel" data-i="-1">${escHtml(cancel)}</button>` : ''}</div>`;
  document.body.append(root);
  const prevFocus = document.activeElement;
  requestAnimationFrame(() => { root.classList.add('in'); root.querySelector('.dlg-btn')?.focus({ preventScroll: true }); });
  if (actions.some(a => a.role === 'destructive')) haptic('warning');
  return new Promise(res => {
    const close = (v) => {
      document.removeEventListener('keydown', onKey, true);
      root.classList.remove('in'); root.classList.add('out');
      setTimeout(() => root.remove(), reduced() ? 0 : 320);
      prevFocus?.focus?.({ preventScroll: true });
      res(v);
    };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(null); } };
    document.addEventListener('keydown', onKey, true);
    root.addEventListener('click', (e) => {
      e.stopPropagation();
      const b = e.target.closest('.dlg-btn');
      if (b) { const i = +b.dataset.i; haptic('light'); close(i < 0 ? null : actions[i].value ?? true); }
      else if (e.target.classList.contains('dlg-scrim') && cancel) close(null);
    });
  });
}
export const alertSheet = (title, message) => askSheet({ title, message, actions: [{ label: 'OK', value: true, bold: true }], cancel: null });

// ---------- Zahlen hochzählen ----------
export function countTo(node, to, { from = 0, dur = 700, fmt = (n) => String(Math.round(n)) } = {}) {
  if (!node) return;
  if (reduced() || from === to) { node.textContent = fmt(to); return; }
  const t0 = performance.now();
  const ease = (x) => 1 - Math.pow(1 - x, 3);
  const step = (now) => {
    const k = Math.min(1, (now - t0) / dur);
    node.textContent = fmt(from + (to - from) * ease(k));
    if (k < 1 && node.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---------- Zeile zuklappen (vor dem Entfernen) ----------
export function collapse(node) {
  return new Promise(res => {
    if (!node || reduced()) return res();
    node.style.height = node.offsetHeight + 'px';
    node.offsetHeight; // Layout erzwingen, damit die Höhe als Startwert gilt
    node.classList.add('collapsing');
    node.style.height = '0px';
    setTimeout(res, 280);
  });
}

// ---------- Listenzeilen: nach links wischen zum Löschen, lange drücken für Menü ----------
// Erwartet: <div class="swipe" data-id data-swipe="1"><button class="swipe-del">…</button><button class="row">…</button></div>
const OPEN = 88;
// Nach einer Geste wird der unmittelbar folgende Klick verschluckt – aber nur kurz, sonst trifft es den nächsten echten Tipp.
let suppressUntil = 0;
const suppress = () => { suppressUntil = performance.now() + 400; };
// Der künstliche Klick des Haptik-Schalters zählt nicht: Er würde die Sperre aufbrauchen und selbst unterdrückt werden.
document.addEventListener('click', (e) => {
  if (e.target.closest?.('.haptic')) return;
  if (performance.now() < suppressUntil) { suppressUntil = 0; e.stopImmediatePropagation(); e.preventDefault(); }
}, true);

export function rowGestures({ onDelete, onLongPress }) {
  let g = null, open = null;
  const setX = (wrap, x, animate) => {
    const row = wrap.querySelector('.row');
    row.style.transition = animate ? '' : 'none';
    row.style.transform = x ? `translateX(${x}px)` : '';
    wrap.style.setProperty('--x', `${-x}px`);
  };
  const close = (wrap) => { if (!wrap) return; wrap.classList.remove('open', 'armed'); setX(wrap, 0, true); if (open === wrap) open = null; };
  const end = () => { if (g) { clearTimeout(g.timer); g.row.classList.remove('pressing'); } g = null; };

  document.addEventListener('pointerdown', (e) => {
    if (open && !open.contains(e.target)) { close(open); suppress(); return; }
    const row = e.target.closest('.swipe > .row');
    if (!row || e.button > 0) return;
    const wrap = row.parentElement;
    g = { row, wrap, x0: e.clientX, y0: e.clientY, base: wrap.classList.contains('open') ? -OPEN : 0, mode: null, pid: e.pointerId, swipe: wrap.dataset.swipe === '1', width: wrap.offsetWidth };
    row.classList.add('pressing');
    g.timer = setTimeout(() => {
      if (!g || g.mode) return;
      g.mode = 'long'; suppress();
      row.classList.remove('pressing'); row.classList.add('lifted');
      haptic('light');
      Promise.resolve(onLongPress?.(wrap.dataset.id, wrap)).finally(() => row.classList.remove('lifted'));
      end();
    }, 480);
  });
  document.addEventListener('pointermove', (e) => {
    if (!g || e.pointerId !== g.pid) return;
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    if (!g.mode) {
      if (Math.hypot(dx, dy) < 8) return;
      clearTimeout(g.timer); g.row.classList.remove('pressing');
      if (g.swipe && Math.abs(dx) > Math.abs(dy)) { g.mode = 'swipe'; try { g.row.setPointerCapture(g.pid); } catch {} if (open && open !== g.wrap) close(open); }
      else { end(); return; }
    }
    let x = g.base + dx;
    if (x > 0) x = x / 4; // Gummiband nach rechts
    setX(g.wrap, x, false);
    const armed = x < -g.width * 0.55;
    if (armed !== g.wrap.classList.contains('armed')) { g.wrap.classList.toggle('armed', armed); haptic('light'); }
  });
  const release = (e, cancelled) => {
    if (!g || e.pointerId !== g.pid) return;
    if (g.mode === 'swipe') {
      if (!cancelled) suppress();
      const wrap = g.wrap;
      const x = parseFloat(wrap.style.getPropertyValue('--x')) * -1 || 0;
      if (!cancelled && wrap.classList.contains('armed')) { setX(wrap, -g.width, true); open = null; onDelete?.(wrap.dataset.id, wrap); }
      else if (!cancelled && x < -OPEN / 2) { wrap.classList.add('open'); setX(wrap, -OPEN, true); open = wrap; }
      else close(wrap);
    }
    end();
  };
  document.addEventListener('pointerup', (e) => release(e, false));
  document.addEventListener('pointercancel', (e) => release(e, true));
  return { closeOpen: () => close(open) };
}

// ---------- Sheet nach unten wegwischen ----------
export function sheetDrag(sheet, { onClose, scrim }) {
  let s = null;
  const reset = (animate) => {
    sheet.style.transition = animate ? 'transform .5s cubic-bezier(.34, 1.25, .64, 1)' : '';
    sheet.style.transform = '';
    if (scrim) { scrim.style.transition = animate ? 'opacity .4s' : ''; scrim.style.opacity = ''; }
    if (animate) setTimeout(() => { sheet.style.transition = ''; if (scrim) scrim.style.transition = ''; }, 520);
  };
  sheet.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || e.target.closest('.wheel')) { s = null; return; }
    const t = e.touches[0];
    s = { y0: t.clientY, last: [[performance.now(), t.clientY]], active: false, top: sheet.scrollTop, h: sheet.offsetHeight, ta: e.target.closest('textarea') };
  }, { passive: true });
  sheet.addEventListener('touchmove', (e) => {
    if (!s) return;
    const y = e.touches[0].clientY, dy = y - s.y0;
    if (!s.active) {
      if (dy < 6) { if (dy < -6) s = null; return; }
      if (sheet.scrollTop > 0 || s.top > 0 || (s.ta && s.ta.scrollTop > 0)) { s = null; return; }
      s.active = true; s.y0 = y; sheet.style.transition = 'none'; if (scrim) scrim.style.transition = 'none';
      document.activeElement?.blur?.();
    }
    e.preventDefault();
    const d = y - s.y0, off = d > 0 ? d : d / 5;
    sheet.style.transform = `translateY(${off}px)`;
    if (scrim) scrim.style.opacity = String(Math.max(0, 1 - Math.max(0, d) / s.h));
    s.last.push([performance.now(), y]); if (s.last.length > 5) s.last.shift();
  }, { passive: false });
  const end = () => {
    if (!s?.active) { s = null; return; }
    const [t0, y0] = s.last[0], [t1, y1] = s.last.at(-1);
    const v = (y1 - y0) / Math.max(1, t1 - t0); // px/ms
    const d = y1 - s.y0;
    s = null;
    if (d > sheet.offsetHeight * 0.25 || (v > 0.55 && d > 30)) {
      sheet.style.transition = ''; sheet.style.transform = '';
      if (scrim) { scrim.style.transition = ''; scrim.style.opacity = ''; }
      haptic('light'); onClose();
    } else reset(true);
  };
  sheet.addEventListener('touchend', end);
  sheet.addEventListener('touchcancel', end);
}

// ---------- Element erscheint/verschwindet aus dem Bild ----------
let io;
export function watchVisible(node, cb) {
  io?.disconnect();
  if (!node || !('IntersectionObserver' in window)) return;
  io = new IntersectionObserver(([e]) => cb(e.isIntersecting), { rootMargin: '-110px 0px -90px 0px' });
  io.observe(node);
}

// ---------- Zahlenrad (wie der iOS-Picker) ----------
// Markup: <div class="wheel" data-min data-max data-step data-unit><input type="hidden" name=… value=…></div>
const ITEM = 36;
export function wheel(root) {
  if (!root || root.dataset.ready) return;
  root.dataset.ready = '1';
  const min = +root.dataset.min, max = +root.dataset.max, step = +root.dataset.step || 1, unit = root.dataset.unit || '';
  const input = root.querySelector('input');
  const values = []; for (let v = min; v <= max + 1e-9; v += step) values.push(Math.round(v * 100) / 100);
  const dec = +root.dataset.dec || 0;
  const fmt = (v) => v.toLocaleString('de-AT', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  // Einheit rechts neben die längste Zahl setzen (22px-Ziffern ≈ 12,5px breit)
  const longest = Math.max(...values.map(v => fmt(v).length));
  root.insertAdjacentHTML('beforeend', `<div class="wheel-band"></div><div class="wheel-list">${values.map(v => `<div class="wheel-item">${fmt(v)}</div>`).join('')}</div>${unit ? `<span class="wheel-unit" style="left: calc(50% + ${Math.round(longest * 6.3 + 6)}px)">${unit}</span>` : ''}`);
  const list = root.querySelector('.wheel-list'), items = [...list.children];
  Object.assign(root, { tabIndex: 0 });
  root.setAttribute('role', 'slider');
  root.setAttribute('aria-valuemin', min); root.setAttribute('aria-valuemax', max);
  let idx = -1, lastTick = 0, raf = 0;
  const nearest = (v) => values.reduce((b, x, i) => Math.abs(x - v) < Math.abs(values[b] - v) ? i : b, 0);
  const paint = () => {
    raf = 0;
    const top = list.scrollTop, i = Math.max(0, Math.min(values.length - 1, Math.round(top / ITEM)));
    const from = Math.max(0, i - 4), to = Math.min(items.length - 1, i + 4);
    for (let k = from; k <= to; k++) {
      const d = (k * ITEM - top) / ITEM; // Abstand zur Mitte in Zeilen
      const a = Math.max(-1, Math.min(1, d / 3));
      items[k].style.transform = `rotateX(${-a * 62}deg) translateZ(${-Math.abs(a) * 12}px)`;
      items[k].style.opacity = String(1 - Math.min(.75, Math.abs(d) * .28));
    }
    if (i !== idx) {
      idx = i; input.value = values[i];
      root.setAttribute('aria-valuenow', values[i]); root.setAttribute('aria-valuetext', `${fmt(values[i])} ${unit}`);
      items.forEach((n, k) => n.classList.toggle('on', k === i));
      const now = performance.now();
      if (now - lastTick > 45 && root.dataset.live) { haptic('light'); lastTick = now; }
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  };
  let initAt = Infinity;
  list.addEventListener('scroll', () => {
    if (!raf) raf = requestAnimationFrame(paint);
    if (performance.now() - initAt > 150) root.dataset.live = '1'; // erst echte Bewegung zählt als Eingabe
  }, { passive: true });
  items.forEach((n, k) => n.addEventListener('click', () => list.scrollTo({ top: k * ITEM, behavior: reduced() ? 'auto' : 'smooth' })));
  root.addEventListener('keydown', (e) => {
    const d = { ArrowUp: -1, ArrowDown: 1, PageUp: -10, PageDown: 10 }[e.key];
    if (!d) return;
    e.preventDefault();
    list.scrollTo({ top: Math.max(0, Math.min(values.length - 1, idx + d)) * ITEM, behavior: 'auto' });
  });
  const start = nearest(input.value === '' ? values[Math.floor(values.length / 2)] : +input.value);
  // Startposition setzen, sobald das Rad sichtbar ist (z. B. erst nach dem Aufklappen eines Abschnitts)
  const place = () => { initAt = performance.now(); list.scrollTop = start * ITEM; paint(); };
  if (list.clientHeight) requestAnimationFrame(place);
  else { const ro = new ResizeObserver(() => { if (list.clientHeight) { ro.disconnect(); place(); } }); ro.observe(list); }
}
