// Bilder für die Fragen im Pflanzencheck: flach und farbig, ohne Umrisse.
// Farben kommen über Klassen aus style.css, damit Hell- und Dunkelmodus passen. Rein dekorativ.
const svg = (body) => `<svg class="ck-art-svg" viewBox="0 0 200 160" aria-hidden="true">${body}</svg>`;
const ground = `<ellipse class="sh" cx="100" cy="142" rx="72" ry="7"/>`;

// Topf mit Pflanze: x/y = Mitte Topfrand, s = Größe, n = Anzahl Blattpaare
const plant = (x, y, s = 1, n = 2) => {
  const pairs = [[-16, 1], [-30, .85], [-42, .65]].slice(0, n);
  const top = pairs.at(-1)[0] - 10;
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path class="g3" d="M-2 0 V${top} H2 V0 Z"/>
    ${pairs.map(([py, k]) => `<path class="g" d="M0 ${py} C${-8 * k} ${py - 12 * k} ${-26 * k} ${py - 12 * k} ${-32 * k} ${py - 6 * k} C${-24 * k} ${py + 4 * k} ${-10 * k} ${py + 4 * k} 0 ${py} Z"/><path class="g2" d="M0 ${py} C${8 * k} ${py - 12 * k} ${26 * k} ${py - 12 * k} ${32 * k} ${py - 6 * k} C${24 * k} ${py + 4 * k} ${10 * k} ${py + 4 * k} 0 ${py} Z"/>`).join('')}
    <path class="pot" d="M-24 6 H24 L19 40 Q18.5 44 14.5 44 H-14.5 Q-18.5 44 -19 40 Z"/>
    <rect class="pot2" x="-28" y="-2" width="56" height="10" rx="3"/>
  </g>`;
};

export const ART = {
  plants: svg(`${ground}${plant(66, 94, .95, 2)}${plant(136, 94, .95, 3)}`),

  phase: svg(`${ground}${plant(56, 108, .7, 1)}
    <path class="mut" d="M86 100 h18 v-7 l14 11 l-14 11 v-7 h-18 Z"/>
    ${plant(150, 94, .95, 3)}`),

  // Gießkanne: runder Körper, Ausguss von unten vorne schräg nach oben, Brause, Bügelgriff oben
  water: svg(`${ground}
    <g class="ck-can" transform="rotate(-10 112 100)">
      <path class="g2" d="M100 70 C100 40 150 40 150 70 L141 70 C141 52 109 52 109 70 Z"/>
      <path class="g3" d="M92 116 L44 66 L51 60 L100 104 Z"/>
      <path class="g2" d="M35 50 L58 56 Q60 57 59 59 L50 72 Q49 74 47 73 L33 56 Q32 52 35 50 Z"/>
      <ellipse class="g4" cx="45" cy="62" rx="5" ry="11" transform="rotate(40 45 62)"/>
      <path class="g" d="M88 74 Q88 66 96 66 H148 Q156 66 156 74 V128 Q156 138 146 138 H98 Q88 138 88 128 Z"/>
      <path class="g2" d="M88 74 Q88 66 96 66 H148 Q156 66 156 74 V80 H88 Z"/>
      <rect class="hl" x="96" y="88" width="7" height="38" rx="3.5"/>
    </g>
    <g class="b ck-drops"><path d="M30 82 q-4 8 0 10 q4 -2 0 -10z"/><path d="M42 90 q-4 8 0 10 q4 -2 0 -10z"/><path d="M22 96 q-4 8 0 10 q4 -2 0 -10z"/><path d="M36 108 q-4 8 0 10 q4 -2 0 -10z"/></g>`),

  feed: svg(`${ground}
    <path class="o" d="M48 60 Q48 52 56 52 H78 Q86 52 86 60 V130 Q86 136 80 136 H54 Q48 136 48 130 Z"/>
    <rect class="o2" x="58" y="36" width="18" height="18" rx="3"/>
    <rect class="paper" x="52" y="80" width="30" height="30" rx="4"/><path class="g" d="M60 100 c4 -12 14 -13 14 -13 c0 10 -6 15 -14 13z"/>
    <path class="o" d="M112 46 C112 46 103 58 103 64 A9 9 0 0 0 121 64 C121 58 112 46 112 46 Z"/>
    <path class="glass" d="M100 86 H156 L150 132 Q149 136 145 136 H111 Q107 136 106 132 Z"/>
    <path class="b" d="M103 102 H153 L150 132 Q149 136 145 136 H111 Q107 136 106 132 Z"/>
    <path class="b2" d="M103 102 H153 L152 110 H104 Z"/>`),

  measure: svg(`${ground}
    <path class="glass" d="M104 70 H164 L157 132 Q156 136 152 136 H116 Q112 136 111 132 Z"/>
    <path class="b" d="M107 94 H161 L157 132 Q156 136 152 136 H116 Q112 136 111 132 Z"/>
    <path class="b2" d="M107 94 H161 L160 102 H108 Z"/>
    <g transform="rotate(-16 92 80)">
      <rect class="dark" x="74" y="22" width="34" height="96" rx="10"/>
      <rect class="g" x="80" y="32" width="22" height="16" rx="3"/>
      <rect class="mut" x="85" y="58" width="12" height="12" rx="6"/>
      <path class="mut" d="M84 118 H98 V134 Q98 140 91 140 Q84 140 84 134 Z"/>
    </g>`),

  climate: svg(`${ground}
    <path class="tube" d="M60 30 A14 14 0 0 1 88 30 V94 A22 22 0 1 1 60 94 Z"/>
    <rect class="r" x="69" y="50" width="10" height="60" rx="5"/><circle class="r" cx="74" cy="112" r="13"/>
    <path class="tick" d="M92 44 H100 M92 58 H100 M92 72 H100"/>
    <path class="b" d="M142 40 C142 40 114 74 114 94 A28 28 0 0 0 170 94 C170 74 142 40 142 40 Z"/>
    <path class="b2s" d="M126 96 A16 16 0 0 0 138 114"/>
    <path class="ws" d="M134 102 L152 84"/><circle class="w" cx="135" cy="86" r="4"/><circle class="w" cx="151" cy="100" r="4"/>`),

  light: svg(`${ground}
    <g class="ck-rays"><path class="beam" d="M52 38 H148 L176 140 H24 Z"/><path class="beam" d="M70 38 H130 L150 140 H50 Z"/></g>
    <path class="tick" d="M70 12 V24 M130 12 V24"/>
    <rect class="dark" x="40" y="24" width="120" height="16" rx="5"/><rect class="y" x="48" y="36" width="104" height="5" rx="2.5"/>
    ${plant(100, 100, .8, 2)}`),

  health: svg(`${ground}${plant(84, 94, 1, 3)}
    <g transform="rotate(-35 146 70)"><rect class="dark" x="140" y="88" width="12" height="40" rx="6"/></g>
    <circle class="glass" cx="138" cy="60" r="24"/><circle class="lens-ring" cx="138" cy="60" r="24"/>
    <path class="g2" d="M128 60 C128 52 136 48 144 50 C142 58 136 62 128 60 Z"/>`),

  note: svg(`${ground}
    <rect class="paper" x="52" y="28" width="78" height="108" rx="8"/>
    <rect class="o" x="52" y="28" width="78" height="14" rx="7"/><rect class="o" x="52" y="34" width="78" height="8"/>
    <path class="line" d="M64 60 H118 M64 76 H118 M64 92 H118 M64 108 H100"/>
    <g transform="rotate(30 148 86)"><rect class="y" x="140" y="34" width="16" height="78" rx="2"/><rect class="pink" x="140" y="28" width="16" height="10" rx="3"/><path class="wood" d="M140 112 H156 L148 128 Z"/><path class="dark" d="M145 122 H151 L148 128 Z"/></g>`),

  photo: svg(`${ground}
    <path class="dark" d="M40 56 H70 L80 42 H120 L130 56 H160 Q168 56 168 64 V124 Q168 132 160 132 H40 Q32 132 32 124 V64 Q32 56 40 56 Z"/>
    <circle class="mut" cx="100" cy="94" r="28"/><circle class="b" cx="100" cy="94" r="20"/><circle class="b2" cx="93" cy="87" r="6"/>
    <rect class="y" x="142" y="66" width="12" height="7" rx="3"/>`),
};

// ---------- Schadbilder ----------
// Hanfblatt aus 5 oder 7 Fingern. x/y Ansatzpunkt, ang Mittelrichtung (−90 = nach oben), L Länge des Mittelfingers,
// spread Fächerbreite, wide Fingerbreite, bend Spitzen nach unten (px), cls(i) Farbe je Finger, tip Farbe der Spitzen,
// half zweifarbige Hälften (eingerollt), veins Adern betont, marks [[finger, t, s, klasse, r]] Punkte auf dem Blatt,
// web Gespinst zwischen den Spitzen.
const P = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;
function leaf({ x, y, ang = -90, L = 40, spread = 1, wide = 1, bend = 0, cls = () => 'g', tip = null, half = null, veins = null, marks = [], web = false, petiole = 14, n = 7 }) {
  const lens = [1, .88, .66, .42];
  const h = (n - 1) / 2, r = (a) => a * Math.PI / 180;
  let out = '', top = '';
  if (petiole) { const a = r(ang + 180); out += `<path class="stem" d="M${P(x, y)} L${P(x + Math.cos(a) * petiole, y + Math.sin(a) * petiole)}"/>`; }
  const geo = (i) => {
    const a = r(ang + i * 31 * spread), len = L * lens[Math.abs(i)], W = len * .2 * wide;
    const d = [Math.cos(a), Math.sin(a)], nr = [-Math.sin(a), Math.cos(a)], k = bend * len / L;
    return (t, s, dy = 0) => [x + d[0] * len * t + nr[0] * W * s, y + d[1] * len * t + nr[1] * W * s + dy + k * t * t];
  };
  const fingers = [];
  for (let i = -h; i <= h; i++) fingers.push(i);
  fingers.sort((a, b) => Math.abs(b) - Math.abs(a)); // außen zuerst, Mittelfinger oben
  for (const i of fingers) {
    const at = geo(i), T = at(1, 0);
    const a1 = at(.28, 1), a2 = at(.7, .78), b1 = at(.28, -1), b2 = at(.7, -.78);
    out += `<path class="${cls(i)}" d="M${P(x, y)} C${P(...a1)} ${P(...a2)} ${P(...T)} C${P(...b2)} ${P(...b1)} ${P(x, y)} Z"/>`;
    if (half) out += `<path class="${half}" d="M${P(x, y)} C${P(...a1)} ${P(...a2)} ${P(...T)} Q${P(...at(.5, 0))} ${P(x, y)} Z"/>`;
    if (tip) out += `<path class="${tip}" d="M${P(...at(.74, .66))} Q${P(...at(.92, .42))} ${P(...T)} Q${P(...at(.92, -.42))} ${P(...at(.74, -.66))} Z"/>`;
    if (veins) {
      out += `<path class="vein" d="M${P(x, y)} Q${P(...at(.5, 0))} ${P(...T)}"/>`;
      for (const t of [.35, .6]) for (const sg of [1, -1]) out += `<path class="vein thin" d="M${P(...at(t, 0))} L${P(...at(t + .14, .75 * sg))}"/>`;
    } else out += `<path class="rib" d="M${P(...at(.1, 0))} Q${P(...at(.5, 0))} ${P(...at(.88, 0))}"/>`;
  }
  for (const [i, t, sg, c, rr] of marks) { if (Math.abs(i) > h) continue; const [mx, my] = geo(i)(t, sg); top += `<circle class="${c}" cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="${rr}"/>`; }
  if (web) { const tp = [-2, -1, 0, 1, 2].map(i => geo(i)(.82, 0)); top += `<path class="web" d="M${P(...tp[0])} Q${P(x, y - L * .45)} ${P(...tp[2])} Q${P(x, y - L * .45)} ${P(...tp[4])} M${P(...tp[1])} Q${P(x, y - L * .55)} ${P(...tp[3])} M${P(...tp[1])} L${P(...geo(0)(.55, 0))} L${P(...tp[3])}"/>`; }
  return out + top;
}
const lsvg = (body) => `<svg class="dx-art-svg" viewBox="0 0 120 100" aria-hidden="true">${body}</svg>`;
// kleine Pflanze mit drei Blattpaaren, Farbe je Etage (unten → oben, dann Spitze)
const smallPlant = (lv) => `<path class="stem" d="M60 98 V12"/>${[[80, 30, lv[0]], [56, 25, lv[1]], [34, 19, lv[2]]].map(([y, L, c]) => leaf({ x: 60, y, ang: -158, L, spread: .5, cls: () => c, petiole: 0, n: 5 }) + leaf({ x: 60, y, ang: -22, L, spread: .5, cls: () => c, petiole: 0, n: 5 })).join('')}${leaf({ x: 60, y: 16, L: 13, spread: .7, cls: () => lv[3] ?? lv[2], petiole: 0, n: 5 })}`;
// Punkte gleichmäßig über die Finger verteilen
const scatter = (cls, r, ts = [.35, .6], ss = [.45, -.35]) => [-2, -1, 0, 1, 2].flatMap((i, k) => ts.map((t, j) => [i, t + (k % 2) * .06, ss[(j + k) % ss.length], cls, Array.isArray(r) ? r[(k + j) % r.length] : r]));
const BIG = { x: 60, y: 90, L: 58 };

export const LEAF = {
  lowyellow: lsvg(smallPlant(['ly', 'g', 'g'])),
  newyellow: lsvg(smallPlant(['g', 'g', 'g', 'lp'])),
  tips: lsvg(leaf({ ...BIG, tip: 'bt' })),
  claw: lsvg(leaf({ ...BIG, y: 86, L: 62, bend: 30, cls: () => 'dg' })),
  droop: lsvg(leaf({ x: 60, y: 18, ang: 90, L: 52, spread: .7, bend: 6, cls: () => 'g2', petiole: 12 })),
  taco: lsvg(leaf({ ...BIG, wide: .75, half: 'g3' })),
  spots: lsvg(leaf({ ...BIG, marks: scatter('rs', [2.6, 2, 3.1]) })),
  veins: lsvg(leaf({ ...BIG, cls: () => 'ly', veins: true })),
  bleach: lsvg(`<rect class="dark" x="18" y="2" width="84" height="9" rx="3"/><rect class="y" x="24" y="9" width="72" height="3" rx="1.5"/>` + leaf({ ...BIG, y: 94, L: 54, cls: (i) => Math.abs(i) <= 1 ? 'lb' : 'g' })),
  pale: lsvg(leaf({ ...BIG, L: 44, cls: () => 'lp2' })),
  mites: lsvg(leaf({ ...BIG, web: true, marks: scatter('dot', 1.3, [.3, .45, .62], [.4, -.3, 0]) })),
  gnats: lsvg(`<path class="pot" d="M34 62 H86 L80 96 H40 Z"/><rect class="pot2" x="30" y="56" width="60" height="9" rx="3"/><ellipse class="soil" cx="60" cy="58" rx="27" ry="3"/>
    ${[[44, 40], [62, 30], [76, 44], [54, 18], [86, 24]].map(([gx, gy]) => `<g transform="translate(${gx} ${gy})"><ellipse class="wing" cx="-3" cy="-3" rx="4" ry="2.2" transform="rotate(-30)"/><ellipse class="wing" cx="3" cy="-3" rx="4" ry="2.2" transform="rotate(30)"/><ellipse class="gnat" cx="0" cy="0" rx="1.8" ry="3.6"/></g>`).join('')}`),
  mildew: lsvg(leaf({ ...BIG, marks: scatter('mw', [4.5, 3.4, 5.2], [.4, .65], [.2, -.2]) })),
};
