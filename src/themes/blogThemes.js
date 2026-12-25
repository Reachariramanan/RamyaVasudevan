// Ten traditional border themes for blog posts. Every border is vector art drawn here in code
// (our own designs, no stock files): a 144x144 SVG made of 4 corner pieces and 4 edge pieces that
// CSS `border-image` repeats around the post. Palettes are proposals drawn from each tradition and
// should be reviewed by Ramya before launch.
//
// Each theme:  id, name, tamil  - labels
//              paper, ink, accent - colours inside the frame (ink/paper >= 7:1, accent/paper >= 4.5:1; unit-tested)
//              band, rule - frame background and the thin line where the frame meets the page
//              edge(c), corner(c) - SVG fragments in a 48x48 cell, drawn for the TOP edge / TOP-LEFT corner

const dots = (pts, r, fill) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');
const rot = (n, fn) => Array.from({ length: n }, (_, i) => fn((360 / n) * i)).join('');
const star = (cx, cy, outer, inner, points, fill) => {
  const pts = Array.from({ length: points * 2 }, (_, i) => {
    const a = (Math.PI * i) / points - Math.PI / 2;
    const r = i % 2 ? inner : outer;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  });
  return `<polygon points="${pts.join(' ')}" fill="${fill}"/>`;
};
const petals = (fill, stroke, n = 8) =>
  rot(n, (a) => `<ellipse cx="24" cy="12.5" rx="4.2" ry="8.5" fill="${fill}" stroke="${stroke}" stroke-width=".8" transform="rotate(${a} 24 24)"/>`);

export const THEMES = [
  {
    id: 'pulli-kolam', name: 'Pulli Kolam', tamil: 'புள்ளிக் கோலம்',
    paper: '#fff9ee', ink: '#3a1f12', accent: '#9c3d1d', band: '#9c3d1d', rule: '#fff6e3',
    c: { m: '#fff6e3' },
    edge: (c) =>
      `<path d="M12 14 L24 24 L36 14 M12 34 L24 24 L36 34" fill="none" stroke="${c.m}" stroke-width="1.2" stroke-linecap="round"/>` +
      dots([[12, 14], [36, 14], [12, 34], [36, 34]], 2.6, c.m) + dots([[24, 24]], 3.4, c.m) + dots([[0, 24], [48, 24]], 2, c.m),
    corner: (c) =>
      dots([12, 24, 36].flatMap((x) => [12, 24, 36].map((y) => [x, y])), 2.8, c.m) +
      `<path d="M24 6 L42 24 L24 42 L6 24Z" fill="none" stroke="${c.m}" stroke-width="1.2"/>`,
  },
  {
    id: 'sikku-kolam', name: 'Sikku Kolam', tamil: 'சிக்குக் கோலம்',
    paper: '#fdf3e4', ink: '#35121a', accent: '#7a1b2e', band: '#5e1424', rule: '#e0a526',
    c: { m: '#fbeede', g: '#e0a526' },
    edge: (c) =>
      `<path d="M0 24 C12 3 36 3 48 24 C36 45 12 45 0 24Z" fill="none" stroke="${c.m}" stroke-width="1.8"/>` +
      `<path d="M0 24 C14 14 34 34 48 24" fill="none" stroke="${c.g}" stroke-width="1.4"/>` + dots([[24, 24]], 2.6, c.g),
    corner: (c) =>
      `<circle cx="24" cy="24" r="15" fill="none" stroke="${c.m}" stroke-width="1.8"/>` +
      `<path d="M24 5 C34 14 34 34 24 43 C14 34 14 14 24 5Z M5 24 C14 14 34 14 43 24 C34 34 14 34 5 24Z" fill="none" stroke="${c.g}" stroke-width="1.4"/>` +
      dots([[24, 24]], 3, c.m),
  },
  {
    id: 'kanchipuram-zari', name: 'Kanchipuram Zari', tamil: 'காஞ்சிபுரம் ஜரிகை',
    paper: '#fff4e0', ink: '#2f1218', accent: '#9b1b30', band: '#9b1b30', rule: '#e0b13a',
    c: { g: '#e0b13a', d: '#6e0f20' },
    edge: (c) =>
      `<rect x="0" y="5" width="48" height="2" fill="${c.g}"/>` +
      `<path d="M0 40 L12 12 L24 40 L36 12 L48 40Z" fill="${c.g}"/><path d="M6 40 L12 24 L18 40Z M30 40 L36 24 L42 40Z" fill="${c.d}"/>`,
    corner: (c) => star(24, 24, 19, 9, 8, c.g) + `<circle cx="24" cy="24" r="5" fill="${c.d}"/>`,
  },
  {
    id: 'maavilai-thoranam', name: 'Maavilai Thoranam', tamil: 'மாவிலைத் தோரணம்',
    paper: '#fffdf5', ink: '#1f2e1c', accent: '#2a7038', band: '#fff4d6', rule: '#2a7038',
    c: { l: '#2f7a3d', v: '#e8f3d6', f: '#f29f05', s: '#8a5a12' },
    edge: (c) =>
      `<path d="M0 7 H48" stroke="${c.s}" stroke-width="1.6"/>` +
      `<path d="M24 9 C35 18 35 34 24 45 C13 34 13 18 24 9Z" fill="${c.l}"/><path d="M24 11 V42" stroke="${c.v}" stroke-width="1"/>` +
      dots([[0, 7], [48, 7]], 4.6, c.f) + dots([[0, 7], [48, 7]], 1.6, c.s),
    corner: (c) =>
      dots([[24, 24]], 9, c.f) + dots([[24, 24]], 3.4, c.s) +
      rot(6, (a) => `<ellipse cx="24" cy="9" rx="3.4" ry="6" fill="${c.l}" transform="rotate(${a} 24 24)"/>`),
  },
  {
    id: 'padma', name: 'Padma (Lotus)', tamil: 'பத்மம் (தாமரை)',
    paper: '#fffaf2', ink: '#3b1f2b', accent: '#b02358', band: '#f3e2c7', rule: '#b02358',
    c: { p: '#d6336c', q: '#f6a5c0', s: '#3f7d4e' },
    edge: (c) =>
      `<path d="M0 44 Q12 38 24 44 T48 44" fill="none" stroke="${c.s}" stroke-width="1.6"/>` +
      [-34, 34, 0].map((a) => `<path d="M24 42 C16 32 16 18 24 8 C32 18 32 32 24 42Z" fill="${a ? c.q : c.p}" stroke="${c.p}" stroke-width=".8" transform="rotate(${a} 24 42)"/>`).join(''),
    corner: (c) => petals(c.q, c.p, 8) + dots([[24, 24]], 5, '#e8a400'),
  },
  {
    id: 'mayil', name: 'Mayil (Peacock)', tamil: 'மயில்',
    paper: '#f2faf8', ink: '#0f2f36', accent: '#0b6e7a', band: '#0b4f5c', rule: '#e3b341',
    c: { t: '#1aa6a0', g: '#e3b341', n: '#102a5c' },
    edge: (c) =>
      `<path d="M24 4 V44 M24 14 L12 8 M24 14 L36 8 M24 24 L10 18 M24 24 L38 18" stroke="${c.t}" stroke-width="1" fill="none"/>` +
      `<ellipse cx="24" cy="26" rx="11" ry="16" fill="${c.t}"/><ellipse cx="24" cy="26" rx="7.5" ry="11.5" fill="${c.g}"/>` +
      `<ellipse cx="24" cy="26" rx="4.4" ry="7" fill="${c.n}"/><circle cx="24" cy="25" r="1.8" fill="${c.t}"/>`,
    corner: (c) =>
      rot(8, (a) => `<ellipse cx="24" cy="11" rx="5" ry="9" fill="${c.t}" transform="rotate(${a} 24 24)"/><ellipse cx="24" cy="11" rx="2.6" ry="5" fill="${c.g}" transform="rotate(${a} 24 24)"/>`) +
      dots([[24, 24]], 5.5, c.n),
  },
  {
    id: 'thanjavur-gold', name: 'Thanjavur Gold', tamil: 'தஞ்சாவூர் தங்கம்',
    paper: '#fdf6e3', ink: '#14214d', accent: '#1b3a8a', band: '#1b3a8a', rule: '#e2b33c',
    c: { g: '#e2b33c', r: '#b3201f', w: '#fdf6e3' },
    edge: (c) =>
      `<rect x="0" y="6" width="48" height="1.6" fill="${c.g}"/><rect x="0" y="40.4" width="48" height="1.6" fill="${c.g}"/>` +
      dots([[24, 24]], 10, c.g) + dots([[24, 24]], 6.4, c.r) + dots([[24, 24]], 2.6, c.w) + dots([[0, 24], [48, 24]], 4, c.g),
    corner: (c) =>
      `<rect x="8" y="8" width="32" height="32" rx="4" fill="${c.g}" transform="rotate(45 24 24)"/>` +
      `<rect x="14" y="14" width="20" height="20" rx="3" fill="${c.r}" transform="rotate(45 24 24)"/>` + dots([[24, 24]], 4.6, c.w),
  },
  {
    id: 'athangudi-tiles', name: 'Athangudi Tiles', tamil: 'ஆத்தங்குடி ஓடு',
    paper: '#fffaf0', ink: '#2a2420', accent: '#b3412c', band: '#f4e6cf', rule: '#b3412c',
    c: { a: '#b3412c', b: '#1f5f74', y: '#e0a526', w: '#fffaf0' },
    edge: (c) =>
      `<rect x="3" y="3" width="42" height="42" fill="${c.y}"/><path d="M24 3 L45 24 L24 45 L3 24Z" fill="${c.a}"/>` +
      `<path d="M24 12 L36 24 L24 36 L12 24Z" fill="${c.b}"/><circle cx="24" cy="24" r="4" fill="${c.w}"/>`,
    corner: (c) =>
      `<rect x="3" y="3" width="42" height="42" fill="${c.b}"/>` + star(24, 24, 20, 10, 4, c.y) + star(24, 24, 11, 5, 4, c.a) + dots([[24, 24]], 3, c.w),
  },
  {
    id: 'deepam', name: 'Deepam (Lamp)', tamil: 'தீபம்',
    paper: '#fff6e6', ink: '#35111a', accent: '#a3321f', band: '#4a0e1a', rule: '#ffb627',
    c: { f: '#ffb627', l: '#d98324', h: '#ffe9a8' },
    edge: (c) =>
      dots([[24, 20]], 14, `${c.h}33`) +
      `<path d="M24 8 C30 16 30 24 24 29 C18 24 18 16 24 8Z" fill="${c.f}"/><path d="M24 15 C27 19 27 23 24 26 C21 23 21 19 24 15Z" fill="${c.h}"/>` +
      `<path d="M11 31 H37 Q35 42 24 42 Q13 42 11 31Z" fill="${c.l}"/><rect x="21" y="42" width="6" height="2" fill="${c.l}"/>`,
    corner: (c) =>
      rot(12, (a) => `<path d="M24 3 L26 11 L22 11Z" fill="${c.f}" transform="rotate(${a} 24 24)"/>`) +
      dots([[24, 24]], 11, c.l) + dots([[24, 24]], 6, c.f) + dots([[24, 24]], 2.8, c.h),
  },
  {
    id: 'kalamkari-vine', name: 'Kalamkari Vine', tamil: 'கலம்காரி கொடி',
    paper: '#fffbf0', ink: '#1c2a44', accent: '#b5342b', band: '#f6ecd6', rule: '#1d3a6b',
    c: { i: '#1d3a6b', m: '#b5342b', g: '#7b8f3a' },
    edge: (c) =>
      `<path d="M0 26 C12 8 36 44 48 26" fill="none" stroke="${c.i}" stroke-width="1.8"/>` +
      `<path d="M12 17 C6 8 14 4 18 10 C16 14 14 16 12 17Z" fill="${c.g}"/><path d="M36 35 C42 44 34 46 30 40 C32 36 34 34 36 35Z" fill="${c.g}"/>` +
      dots([[24, 26]], 5.2, c.m) + dots([[24, 26]], 2, '#fffbf0') + dots([[0, 26], [48, 26]], 2.4, c.i),
    corner: (c) =>
      petals(c.m, c.i, 6) + dots([[24, 24]], 5, c.i) + dots([[24, 24]], 2, '#fffbf0'),
  },
];

export const DEFAULT_THEME = 'pulli-kolam';
export const themeById = (id) => THEMES.find((t) => t.id === id) || THEMES.find((t) => t.id === DEFAULT_THEME);

const TILE = 48;

/** The full 144x144 border SVG for a theme. */
export function borderSvg(theme) {
  const { band, rule, c } = theme;
  const cell = (x, y, a, inner) =>
    `<g transform="translate(${x} ${y})"><rect width="${TILE}" height="${TILE}" fill="${band}"/>` +
    `<g transform="rotate(${a} 24 24)">${inner}</g></g>`;
  // The thin inner rule is part of the edge art so rotation keeps it on the side facing the text.
  const edge = theme.edge(c) + `<rect x="0" y="44.5" width="48" height="1.5" fill="${rule}"/>`;
  const corner = theme.corner(c);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144">` +
    cell(0, 0, 0, corner) + cell(48, 0, 0, edge) + cell(96, 0, 90, corner) +
    cell(0, 48, 270, edge) + cell(96, 48, 90, edge) +
    cell(0, 96, 270, corner) + cell(48, 96, 180, edge) + cell(96, 96, 180, corner) +
    `</svg>`
  );
}

export const borderDataUri = (theme) => `url("data:image/svg+xml,${encodeURIComponent(borderSvg(theme))}")`;

/** Inline style that frames a post in this theme (optionally with her own paper colour). */
export function frameStyle(theme, paperOverride) {
  return {
    '--post-paper': paperOverride || theme.paper,
    '--post-ink': theme.ink,
    '--post-accent': theme.accent,
    borderImageSource: borderDataUri(theme),
  };
}
