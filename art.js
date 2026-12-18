// Strichzeichnungen für die Fragen im Pflanzencheck.
// Linien in currentColor (Akzent), Flächen leicht getönt, Wasser blau. Kein Text, rein dekorativ.
const svg = (body, cls = '') => `<svg class="ck-art-svg ${cls}" viewBox="0 0 200 160" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

// Topf mit Pflanze, wiederverwendet
const pot = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path class="f" d="M-26 0 H26 L20 38 H-20 Z"/><path d="M-30 0 H30"/>
  <path d="M0 0 V-34"/>
  <path class="f" d="M0 -14 C-6 -24 -20 -26 -28 -22 C-22 -14 -10 -10 0 -14 Z"/>
  <path class="f" d="M0 -22 C6 -32 20 -34 28 -30 C22 -22 10 -18 0 -22 Z"/>
  <path class="f" d="M0 -34 C-4 -42 -2 -50 0 -54 C2 -50 4 -42 0 -34 Z"/>
</g>`;

export const ART = {
  plants: svg(`${pot(68, 92, .95)}${pot(134, 92, .95)}<path class="soft" d="M30 140 H170"/>`),

  phase: svg(`<path class="soft" d="M24 140 H176"/>
    <g transform="translate(58 104) scale(.62)"><path class="f" d="M-26 0 H26 L20 38 H-20 Z"/><path d="M-30 0 H30"/><path d="M0 0 V-14"/><path class="f" d="M0 -10 C-6 -18 -16 -18 -20 -14 C-14 -8 -6 -8 0 -10 Z"/><path class="f" d="M0 -10 C6 -18 16 -18 20 -14 C14 -8 6 -8 0 -10 Z"/></g>
    <path class="soft dash" d="M86 96 H110"/><path class="soft" d="M104 90 L110 96 L104 102"/>
    ${pot(146, 104, .95)}`),

  water: svg(`<g class="ck-can">
      <path class="f" d="M78 62 H138 L132 120 H84 Z"/>
      <path d="M138 70 C160 70 162 108 136 108"/>
      <path d="M80 78 L40 52"/><path class="f" d="M34 44 L48 58 L40 62 L28 50 Z"/>
      <path d="M92 62 C92 48 124 48 124 62"/>
    </g>
    <g class="w ck-drops"><path d="M30 72 v8"/><path d="M40 80 v10"/><path d="M22 84 v8"/><path d="M34 98 v8"/></g>
    <path class="w soft" d="M10 140 C30 134 50 134 70 140"/>`),

  feed: svg(`<path class="f" d="M50 58 H82 V128 Q82 134 76 134 H56 Q50 134 50 128 Z"/>
    <path d="M58 58 V44 H74 V58"/><path class="f" d="M56 36 H76 V44 H56 Z"/>
    <path class="soft" d="M50 84 H82 M50 108 H82"/>
    <path class="w f" d="M112 50 C112 50 104 60 104 66 A8 8 0 0 0 120 66 C120 60 112 50 112 50 Z"/>
    <path d="M100 86 H154 L148 134 H106 Z"/><path class="w f" d="M103 104 H151 L148 134 H106 Z"/>
    <path class="soft" d="M150 94 H142 M151 104 H143 M149 114 H141"/>`),

  measure: svg(`<g transform="rotate(-14 70 80)"><path class="f" d="M58 24 H86 V112 H58 Z"/><path d="M64 112 V130 Q72 138 80 130 V112"/>
      <path class="d" d="M63 34 H81 V54 H63 Z"/><path d="M66 70 H78 M66 80 H78"/></g>
    <path d="M110 70 H162 L156 136 H116 Z"/><path class="w f" d="M112 96 H160 L156 136 H116 Z"/>
    <path class="w soft" d="M124 112 a2 2 0 1 0 .1 0 M142 122 a2 2 0 1 0 .1 0"/>`),

  climate: svg(`<path class="f" d="M62 30 A12 12 0 0 1 86 30 V96 A20 20 0 1 1 62 96 Z"/>
    <path class="o" d="M74 52 V108"/><circle class="o fo" cx="74" cy="114" r="9"/>
    <path class="soft" d="M90 44 H98 M90 60 H98 M90 76 H98"/>
    <path class="w f" d="M140 46 C140 46 116 76 116 94 A24 24 0 0 0 164 94 C164 76 140 46 140 46 Z"/>
    <path class="w" d="M130 104 L150 84"/><circle class="w" cx="131" cy="88" r="3"/><circle class="w" cx="149" cy="102" r="3"/>`),

  light: svg(`<path class="f" d="M40 26 H160 V40 H40 Z"/><path d="M70 18 V26 M130 18 V26"/>
    <g class="y ck-rays"><path d="M58 50 L48 74"/><path d="M84 50 L80 78"/><path d="M116 50 L120 78"/><path d="M142 50 L152 74"/></g>
    <g transform="translate(100 112) scale(.7)"><path class="f" d="M-26 0 H26 L20 38 H-20 Z"/><path d="M-30 0 H30"/><path d="M0 0 V-30"/><path class="f" d="M0 -14 C-6 -24 -20 -26 -28 -22 C-22 -14 -10 -10 0 -14 Z"/><path class="f" d="M0 -22 C6 -32 20 -34 28 -30 C22 -22 10 -18 0 -22 Z"/></g>`),

  note: svg(`<path class="f" d="M54 30 H128 V134 H54 Z"/><path class="soft" d="M66 54 H116 M66 72 H116 M66 90 H104"/>
    <g transform="rotate(35 140 90)"><path class="f" d="M132 40 H148 V118 H132 Z"/><path d="M132 118 L140 134 L148 118"/><path d="M132 52 H148"/></g>`),

  photo: svg(`<path class="f" d="M40 56 H74 L82 44 H118 L126 56 H160 Q166 56 166 62 V126 Q166 132 160 132 H40 Q34 132 34 126 V62 Q34 56 40 56 Z"/>
    <circle cx="100" cy="94" r="24"/><circle class="f" cx="100" cy="94" r="12"/><path d="M146 70 H152"/>`),
};
