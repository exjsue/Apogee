// The Meme ranks: cartoon faces in ink, each made of the numbers here, so that one can turn into the next. All drawn for this
// app; none is a real person. A face is a list of layers, back to front: an outline (d) with a fill and an ink line, each named by
// tone. head: true for what moves with the head. The icon and the rank-up scenes both draw these layers.

// Colours of each rank. p: skin, m: its shade, i: ink, x: hair, y: the light lines in it, e: the edge round it all, w: eyes.
export const TONES = [
  { p: "#e6e7d2", m: "#b9bd9c", i: "#1b1d15", x: "#5d6349", y: "#2a2d20", e: "#8d9778", w: "#ffffff" },
  { p: "#f6e6d4", m: "#dcb894", i: "#22160f", x: "#a9714a", y: "#5a3722", e: "#d9a67c", w: "#ffffff" },
  { p: "#eaf2fc", m: "#b3cbe8", i: "#0f1b2e", x: "#5f8fcb", y: "#25456f", e: "#8fb8ea", w: "#ffffff" },
  { p: "#e9faf3", m: "#aedfcd", i: "#0a211b", x: "#35ab8b", y: "#0f5444", e: "#6fe0bb", w: "#ffffff" },
  { p: "#f4ecff", m: "#cdb6f2", i: "#1a0f33", x: "#8656e0", y: "#3b1d80", e: "#c39bff", w: "#ffffff" },
  { p: "#fff8e6", m: "#e8c985", i: "#120c04", x: "#15100a", y: "#57401a", e: "#ffd667", w: "#ffffff" },
];

// The numbers of one face. top, chin: the ends of the head. temple, cheek, jaw, tip: half its width at four heights; jawY is where
// the jaw turns. soft: how round its corners are. neck, sw, sy: neck and shoulders. Eyes: x from the middle, y, half width, height, how
// far the lid hangs (0 to 1), tilt, pupil, and where it looks. off: how much lower the right eye is. Brows: y, tilt, weight. frown: how the mouth bends;
// gape: how far it is open. bags, folds, hollow: lines under the eyes, round the mouth, and sunken cheeks, 0 to 1.
const base = { top: 28, chin: 80, temple: 19, cheek: 20.5, jaw: 16.5, tip: 6, jawY: 68, soft: 7, neck: 9, sw: 27, sy: 92, ear: 5.6, eyeX: 9, eyeY: 54, eyeW: 5, eyeH: 3.5, lid: 0.12, tilt: 0, pupil: 2.3, off: 0, browY: 47, browTilt: 0.6, brow: 1.3, noseY: 65, noseW: 3.8, mouthY: 72.500, mouthW: 5, frown: 0, gape: 0, lips: 0, bags: 0, folds: 0, hollow: 0, dy: 0, lash: 0, teeth: 0, lookX: 0, lookY: 0 };
const MEN = [
  { ...base, chin: 79, temple: 19.500, cheek: 23, jaw: 21.500, tip: 11, jawY: 70, soft: 9, neck: 8, sw: 22, sy: 94, ear: 7.500, eyeX: 9.800, eyeY: 53, eyeW: 5.200, eyeH: 3.600, lid: 0.42, tilt: 1.300, pupil: 1.900, off: 2.200, browY: 45.500, browTilt: 3, brow: 1.500, noseY: 64, noseW: 6, mouthY: 71.500, mouthW: 7.500, frown: 2.600, gape: 1.900, bags: 1, folds: 1, dy: 2, teeth: 1 },
  { ...base, chin: 79, temple: 20, cheek: 22.500, jaw: 19, tip: 9, jawY: 70, soft: 9, neck: 8.500, sw: 24, sy: 93, ear: 7, eyeX: 10.300, eyeW: 4.600, eyeH: 4.300, lid: 0, pupil: 2.500, browY: 46, browTilt: 1.800, brow: 1.100, noseY: 63.500, noseW: 5.200, mouthY: 71, mouthW: 5, frown: 2.200, bags: 0.45, folds: 0.4, dy: 1 },
  { ...base, ear: 6.200 },
  { ...base, cheek: 20, jaw: 16.800, tip: 6.800, soft: 5, chin: 81, neck: 10, sw: 28, eyeH: 3.300, lid: 0.22, ear: 5, brow: 1.600, browTilt: 0, noseW: 3.500 },
  { ...base, cheek: 19.500, jaw: 17, tip: 7.600, jawY: 69.500, soft: 3.500, chin: 82, neck: 12, sw: 29.500, sy: 91, eyeH: 3, lid: 0.42, tilt: -0.8, ear: 4.600, browY: 48, browTilt: -1.200, brow: 2.200, noseW: 3.200, mouthW: 5.800, frown: -0.3, hollow: 0.45, dy: -0.5 },
  { ...base, cheek: 20, jaw: 16.800, tip: 6.800, jawY: 71.500, soft: 3, chin: 85, neck: 13.500, sw: 31, sy: 91, eyeH: 2.800, eyeW: 5.800, lid: 0.5, tilt: -1.500, ear: 3, eyeY: 57, browY: 51.500, browTilt: -2.400, brow: 2.600, noseY: 66, noseW: 3, mouthY: 75, mouthW: 6.600, frown: -0.5, hollow: 1, dy: -1 },
];
const lady = { ...base, jaw: 14.500, tip: 4.600, neck: 6.500, sw: 22, sy: 94, eyeH: 4, lid: 0.1, noseW: 2.800, mouthW: 4.200, brow: 1, ear: 4.500, lash: 0.5, lips: 0.4 };
const WOMEN = [
  { ...lady, chin: 78, cheek: 22.500, jaw: 20.500, tip: 10, jawY: 70, soft: 9, neck: 6.500, sw: 19, sy: 95, ear: 7, eyeX: 9.800, eyeY: 53, eyeH: 3.600, lid: 0.4, tilt: 1.300, pupil: 1.900, off: 2.200, browY: 45.500, browTilt: 2.800, brow: 1.700, noseY: 63.500, noseW: 5.400, mouthY: 71, mouthW: 6.500, frown: 2.600, gape: 1.800, bags: 1, folds: 0.8, dy: 2, lash: 0, lips: 0, teeth: 1 },
  { ...lady, chin: 79, cheek: 21.500, jaw: 18, tip: 8, jawY: 69, soft: 9, sw: 20, ear: 6.200, eyeX: 10, eyeH: 4.500, lid: 0, pupil: 2.500, browTilt: 1.800, noseW: 4.400, mouthY: 71, frown: 2, bags: 0.4, dy: 1, lash: 0.2, lips: 0 },
  { ...lady, eyeH: 4.200 },
  { ...lady, cheek: 19.800, jaw: 14, chin: 80.500, soft: 5, lid: 0.18, tilt: -0.5, lash: 0.7, lips: 0.6, browTilt: -0.3 },
  { ...lady, cheek: 19.500, jaw: 13.800, tip: 4.400, chin: 81, soft: 4, lid: 0.3, tilt: -1.200, lash: 0.9, lips: 0.85, browTilt: -1.400, brow: 1.300, hollow: 0.35, frown: -0.5, noseW: 2.500 },
  { ...lady, cheek: 19.500, jaw: 13.800, tip: 4.200, chin: 82.500, soft: 3, eyeW: 5.800, lid: 0.42, tilt: -1.900, lash: 1, lips: 1, browY: 47.500, browTilt: -2.200, brow: 1.500, hollow: 0.8, frown: -0.8, mouthY: 73.500, mouthW: 5, noseW: 2.300, dy: -1 },
];
export const BUSTS = { men: MEN, women: WOMEN };

const f = (v) => (Math.round(v * 100) / 100).toString();
const P = (x, y) => `${f(x)} ${f(y)}`;
const rnd = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

// A closed outline through these points, its corners rounded by r.
export function rounded(points, r) {
  const n = points.length;
  let d = "";
  points.forEach(([x, y, own = r], j) => {
    const [a, b] = [points[(j + n - 1) % n], points[(j + 1) % n]].map(([px, py]) => {
      const l = Math.hypot(px - x, py - y) || 1, k = Math.min(own, l / 2) / l;
      return P(x + (px - x) * k, y + (py - y) * k);
    });
    d += `${j ? "L" : "M"}${a}Q${P(x, y)} ${b}`;
  });
  return `${d}Z`;
}

// ---- Hair ----
// The front: a dome from ear to ear, then a fringe of locks that end at the heights in `ends`, from left to right.
function fringe({ w, top, side, ends, gap = 5, puff = 0, seed = 7, lines = 1, crown = 0, dome = 0.62 }) {
  const q = rnd(seed), n = ends.length, [L, R] = [60 - w, 60 + w];
  const x = (j) => L + (2 * w * j) / n;
  let d = `M${P(L, side)}C${P(L - 2 - puff, side - (side - top) * dome)} ${P(60 - w * 0.52 - puff, top)} ${P(60 + crown, top)}C${P(60 + w * 0.52 + puff, top)} ${P(R + 2 + puff, side - (side - top) * dome)} ${P(R, side)}`;
  let strands = "";
  for (let j = n - 1; j >= 0; j -= 1) {
    const end = ends[j], tip = x(j + 0.5) + (q() - 0.5) * 1.6, up = j === 0 ? side : Math.min(end, ends[j - 1]) - gap * (0.7 + q() * 0.6);
    d += `Q${P(x(j + 0.85), end - 2.5)} ${P(tip, end)}Q${P(x(j + 0.25), end - 2.5)} ${P(x(j), up)}`;
    for (let m = 0; m < lines; m += 1) {
      const at = (j + (m + 0.7) / (lines + 0.4)) / n, sx = 60 + crown + (at - 0.5) * w * 0.9, ex = L + 2 * w * at, bow = (at - 0.5) * w * 1.1, y0 = top + 3 + 7 * (2 * at - 1) ** 2 + q() * 5;
      strands += `M${P(sx, y0)}Q${P(ex + bow * 0.25, (y0 + end) / 2 - 3)} ${P(ex, end - 4 - q() * 5)}`;
    }
  }
  return { d: `${d}Z`, strands };
}
// The back: a mane from the crown down to `end`, with ragged sides.
function mane({ w, top, end, flare = 0, spikes = 7, jag = 3, seed = 3 }) {
  const q = rnd(seed), sideOf = (s) => Array.from({ length: spikes }, (_, j) => {
    const k = (j + 1) / spikes, y = top + 16 + (end - top - 16) * k, x = w + flare * k ** 1.6;
    return [[60 + s * (x + jag * (0.6 + q() * 0.7)), y], [60 + s * (x - 0.6), y - (jag > 0.5 ? 1.2 : 0) + 0.4]];
  });
  const [l, r] = [sideOf(-1), sideOf(1)];
  let d = `M60 ${top}C${P(60 - w * 0.7, top)} ${P(60 - w - 1, top + 6)} ${P(60 - w, top + 17)}`;
  for (const [a, b] of l) d += `L${P(...a)}L${P(...b)}`;
  if (end >= 97) return `${d}L${P(60 - w - flare, end)}L${P(60 + w + flare, end)}${r.reverse().map(([a, b]) => `L${P(...b)}L${P(...a)}`).join("")}L${P(60 + w, top + 17)}C${P(60 + w + 1, top + 6)} ${P(60 + w * 0.7, top)} 60 ${top}Z`;
  const foot = 7, [x0, x1] = [60 - w - flare, 60 + w + flare];
  for (let j = 1; j < foot; j += 1) d += `L${P(x0 + ((x1 - x0) * (j - 0.5)) / foot, end + (jag > 0.5 ? 2 + q() * 2.5 : 0.8))}L${P(x0 + ((x1 - x0) * j) / foot, end - (jag > 0.5 ? 1.5 : 0))}`;
  for (const [a, b] of r.reverse()) d += `L${P(...b)}L${P(...a)}`;
  return `${d}L${P(60 + w, top + 17)}C${P(60 + w + 1, top + 6)} ${P(60 + w * 0.7, top)} 60 ${top}Z`;
}
const many = (n, y, wave = 0, seed = 5) => { const q = rnd(seed); return Array.from({ length: n }, () => y + (q() - 0.5) * wave); };
const HAIR = {
  men: [
    { front: fringe({ w: 20.500, top: 25, side: 45, ends: [39, 35, 37, 42, 36, 38, 35, 40], gap: 3, lines: 2, seed: 11 }), wild: "M48 28Q45 22 40 21M53 26Q52 20 48 17M66 26Q69 20 74 19M70 27Q75 23 80 24M61 25Q62 20 60 16", spots: [[48, 42], [51, 60], [73, 44], [70, 76], [54, 77]], stubble: true },
    { front: fringe({ w: 21.500, top: 22, side: 50, ends: [48, 43, 41, 45, 50, 43, 40, 44, 48], gap: 6, lines: 2, puff: 1, seed: 23 }), wild: "M50 24Q47 19 43 18M68 23Q72 18 76 19", spots: [[74, 66], [47, 67]] },
    { front: fringe({ w: 23, top: 21, side: 56, ends: many(13, 48.500, 1.2), gap: 2.4, lines: 2, puff: 2, dome: 0.8, seed: 31 }) },
    { front: fringe({ w: 24.500, top: 18.500, side: 57, ends: [53, ...many(9, 50, 3, 9), 53], gap: 4, lines: 2, puff: 2.500, dome: 0.8, seed: 41 }) },
    { front: fringe({ w: 25, top: 17, side: 58, ends: [60, 56, 52, 48, 42, 38, 44, 49, 53, 57, 60], gap: 5, lines: 2, puff: 7, dome: 0.75, seed: 53 }) },
    { back: mane({ w: 25, top: 15, end: 98, flare: 7, spikes: 13, jag: 3.2, seed: 19 }), front: fringe({ w: 24, top: 15, side: 72, ends: [79, 70, 62, 55, 53.500, 50, 39, 51, 54, 55.500, 62, 71, 79], gap: 7, lines: 1, puff: 3, dome: 0.8, seed: 61 }), wisps: "M49 50Q47 56 44 60M52 50Q52 56 50 61M55 49Q56 54 55 59M71 50Q73 56 76 60M68 50Q68 56 70 61M65 49Q64 54 65 58" },
  ],
  women: [
    { back: mane({ w: 22, top: 24, end: 84, flare: 4, spikes: 8, jag: 3.6, seed: 5 }), front: fringe({ w: 21.500, top: 24, side: 60, ends: [58, 44, 38, 42, 36, 40, 45, 60], gap: 5, lines: 2, seed: 13 }), wild: "M48 27Q45 20 40 19M54 25Q53 19 49 16M66 25Q69 19 74 18M71 27Q77 22 82 24", spots: [[51, 61], [72, 45], [70, 75]] },
    { bun: "M60 11C67 11 70 14 70 18C70 23 66 26 60 26C54 26 50 23 50 18C50 14 53 11 60 11Z", front: fringe({ w: 21.500, top: 22, side: 56, ends: [54, 46, 43, 46, 42, 47, 44, 55], gap: 5, lines: 2, puff: 1, seed: 29 }), wild: "M52 13Q47 11 45 7M68 12Q73 10 74 6M50 24Q46 20 43 21", spots: [[73, 65]] },
    { back: mane({ w: 24, top: 21, end: 82, flare: 1, spikes: 5, jag: 0.2, seed: 7 }), front: fringe({ w: 23.500, top: 21, side: 66, ends: [70, ...many(9, 47.500, 1.2, 4), 70], gap: 3, lines: 2, puff: 2, dome: 0.8, seed: 37 }) },
    { back: mane({ w: 25, top: 19, end: 98, flare: 1, spikes: 6, jag: 0.9, seed: 9 }), front: fringe({ w: 24.500, top: 19, side: 68, ends: [74, 63, 54, 49, 45, 41, 38, 46, 56, 66, 75], gap: 6, lines: 2, puff: 2.500, dome: 0.8, crown: 5, seed: 43 }) },
    { back: mane({ w: 26, top: 17, end: 98, flare: 6, spikes: 6, jag: 1.8, seed: 15 }), front: fringe({ w: 25, top: 17, side: 70, ends: [78, 66, 57, 50, 44, 38, 44, 50, 57, 66, 78], gap: 7, lines: 2, puff: 5, dome: 0.8, seed: 47 }) },
    { back: mane({ w: 27, top: 15, end: 98, flare: 8, spikes: 7, jag: 1.8, seed: 25 }), front: fringe({ w: 26, top: 15, side: 74, ends: [84, 73, 60, 51, 47, 43, 38, 40, 52, 69, 84], gap: 8, lines: 2, puff: 6, dome: 0.8, crown: 6, seed: 59 }) },
  ],
};
export const hair = (i, side) => HAIR[side][i];

// Whose faces are drawn: "men" or "women", the standards that Rankings already uses.
let whose = "men";
export const standFor = (side) => { whose = BUSTS[side] ? side : "men"; };
export const who = () => whose;
// A face is drawn on a taller grid than an icon has room for. This puts it in.
export const FIT = { s: 0.8, x: 12, y: 15 };

const INK = 1.5;
export const headShape = (p) => {
  const side = [[60 + p.temple, 40, 8], [60 + p.cheek, 56, 7], [60 + p.jaw, p.jawY], [60 + p.tip, p.chin, Math.max(2, p.soft)]];
  return rounded([[60 + p.temple * 0.7, p.top, 9], ...side, ...side.map(([x, ...rest]) => [120 - x, ...rest]).reverse(), [60 - p.temple * 0.7, p.top, 9]], p.soft);
};
export function bodyOf(p) {
  const y = p.chin + p.dy, side = (s) => `${P(60 + s * p.neck, y - 9)}L${P(60 + s * p.neck, p.sy - 5)}Q${P(60 + s * (p.neck + 1), p.sy - 1.5)} ${P(60 + s * (p.neck + 6), p.sy)}L${P(60 + s * p.sw, p.sy + 3)}Q${P(60 + s * (p.sw + 2.5), p.sy + 4)} ${P(60 + s * (p.sw + 3), 99)}`;
  const [l, r] = [side(-1), side(1)];
  const turn = `M60 ${f(y - 9)}L${l}L60 99ZM60 ${f(y - 9)}L${r}L60 99Z`;
  return [
    { d: turn, fill: "p", solid: true },
    { d: `M${P(60 - p.neck, y - 9)}L${P(60 + p.neck, y - 9)}L${P(60 + p.neck, y - 1)}Q${P(62, y + 6)} ${P(60 - p.neck, y - 2)}Z`, fill: "m" },
    { d: `M${l}M${r}`, line: "i", w: INK },
    { d: `M${P(60 - 3, p.sy - 1)}Q${P(60, p.sy + 2.5)} ${P(60 + 3, p.sy - 1)}`, line: "i", w: 1 },
  ];
}
const eye = (p, s) => {
  const [x, y, w] = [60 + s * p.eyeX, p.eyeY + (s > 0 ? p.off : 0), p.eyeW];
  const up = p.eyeH * (1 - p.lid) * 1.35, low = p.eyeH * 0.95, [inn, out] = [[x - s * w, y - p.tilt * 0.4], [x + s * w, y + p.tilt]];
  const top = `Q${P(x + s * 0.6, y - up * 1.5)} ${P(...out)}`;
  const seen = (up + low) / 2, r = Math.min(p.pupil, seen * 0.98), px = x + p.lookX, py = y + (low - up) * 0.36 + p.lookY;
  const out2 = [
    { d: `M${P(...inn)}${top}Q${P(x, y + low * 1.5)} ${P(...inn)}Z`, fill: "w", line: "i", w: 0.8 },
    { d: `M${P(px - p.pupil, py)}A${f(p.pupil)} ${f(Math.max(0.3, r))} 0 1 1 ${P(px + p.pupil, py)}A${f(p.pupil)} ${f(Math.max(0.3, r))} 0 1 1 ${P(px - p.pupil, py)}Z`, fill: "i" },
    { d: `M${P(...inn)}${top}`, line: "i", w: 1.5 + 0.8 * p.lash },
  ];
  if (p.lash > 0.05) out2.push({ d: `M${P(...out)}l${P(s * 3 * p.lash, -2.4 * p.lash)}M${P(x + s * w * 0.62, y - up * 0.55 + p.tilt * 0.4)}l${P(s * 2 * p.lash, -2.6 * p.lash)}`, line: "i", w: 1.1 });
  if (p.bags > 0.05) out2.push({ d: `M${P(x - s * w * 0.7, y + low + 2)}Q${P(x, y + low + 4.6)} ${P(x + s * w * 0.9, y + low + 1.6)}`, line: "i", w: 0.9, o: p.bags }, { d: `M${P(x - w * 0.8, y + low + 0.8)}Q${P(x, y + low + 5.5)} ${P(x + w * 0.8, y + low + 0.8)}Z`, fill: "m", o: p.bags * 0.8 });
  out2.push({ d: `M${P(x - s * w * 0.95, p.browY + (s > 0 ? p.off * 0.5 : 0) - p.browTilt * 0.8)}Q${P(x + s * w * 0.3, p.browY - 1.7 - p.browTilt * 0.1)} ${P(x + s * (w + 1.6), p.browY + p.browTilt)}`, line: "i", w: p.brow });
  return out2;
};
// The head on its own axis; the caller moves it by dy.
export function headOf(p, { spots = [], stubble = false } = {}, rough = 1) {
  const out = [], [my, mw] = [p.mouthY, p.mouthW];
  for (const s of [-1, 1]) {
    const x = 60 + s * (p.cheek - 0.5), e = p.ear;
    out.push({ d: `M${P(x, 52)}C${P(x + s * e * 0.8, 47)} ${P(x + s * e * 1.5, 52)} ${P(x + s * e * 0.95, 60)}C${P(x + s * e * 0.7, 64)} ${P(x, 66)} ${P(x - s, 63)}Z`, fill: "p", line: "i", w: INK }, { d: `M${P(x + s * e * 0.25, 54)}Q${P(x + s * e * 0.95, 53)} ${P(x + s * e * 0.45, 60.500)}`, line: "i", w: 0.9 });
  }
  for (const one of out) one.solid = true;
  out.push({ d: headShape(p), fill: "p", line: "i", w: INK, solid: true });
  if (p.hollow > 0.03) for (const s of [-1, 1]) {
    out.push({ d: `M${P(60 + s * (p.cheek - 1.2), 59)}L${P(60 + s * (p.jaw - 5.5), p.jawY - 0.5)}L${P(60 + s * (p.jaw - 3.6), p.jawY + 3)}L${P(60 + s * (p.jaw - 0.6), p.jawY - 0.6)}Z`, fill: "m", o: p.hollow }, { d: `M${P(60 + s * (p.cheek - 2), 60.500)}L${P(60 + s * (p.jaw - 5.500), p.jawY)}`, line: "i", w: 0.8, o: p.hollow });
  }
  if (p.folds > 0.05) out.push({ d: [-1, 1].map((s) => `M${P(60 + s * (p.noseW + 2), p.noseY + 0.5)}Q${P(60 + s * (mw + 5), p.noseY + 4)} ${P(60 + s * (mw + 3.5), my + 3.5)}`).join(""), line: "i", w: 0.9, o: p.folds }, { d: "M50 41.500Q60 39.500 70 41.500M53 38.500Q60 37 67 38.500", line: "i", w: 0.7, o: p.folds * 0.8 });
  out.push(...eye(p, -1), ...eye(p, 1));
  // Nose: two nostrils and its foot.
  out.push({ d: `M${P(60 - p.noseW, p.noseY - 1.6)}Q${P(60 - p.noseW - 0.8, p.noseY + 1)} ${P(60 - p.noseW * 0.45, p.noseY + 0.4)}Q${P(60, p.noseY + 2.2)} ${P(60 + p.noseW * 0.45, p.noseY + 0.4)}Q${P(60 + p.noseW + 0.8, p.noseY + 1)} ${P(60 + p.noseW, p.noseY - 1.6)}M${P(61.500, p.noseY - 8)}L${P(62.300, p.noseY - 4.5)}`, line: "i", w: 1.1 });
  // Mouth.
  const lip = `M${P(60 - mw, my + p.frown * 0.8)}Q${P(60, my - p.frown - p.gape * 0.8)} ${P(60 + mw, my + p.frown * 0.8)}`;
  if (p.gape > 0.1) out.push({ d: `${lip}Q${P(60, my + p.gape * 2.4 - p.frown * 0.2)} ${P(60 - mw, my + p.frown * 0.8)}Z`, fill: "i", line: "i", w: 1 }, { d: `M${P(59.500, my - p.frown * 0.1 - p.gape * 0.1)}h2.300v${f(1.7 * p.teeth)}h-2.300Z`, fill: "w", o: p.teeth });
  if (p.lips > 0.05) out.push({ d: `${lip}Q${P(60 + mw * 0.4, my + 3.4 * p.lips + p.frown * 0.3)} ${P(60, my + 3.4 * p.lips)}Q${P(60 - mw * 0.4, my + 3.4 * p.lips + p.frown * 0.3)} ${P(60 - mw, my + p.frown * 0.8)}Z`, fill: "m" }, { d: `M${P(60 - mw, my + p.frown * 0.8)}Q${P(60 - mw * 0.3, my - 3 * p.lips - p.frown)} ${P(60, my - 1.2 * p.lips - p.frown * 0.5)}Q${P(60 + mw * 0.3, my - 3 * p.lips - p.frown)} ${P(60 + mw, my + p.frown * 0.8)}Q${P(60, my - p.frown)} ${P(60 - mw, my + p.frown * 0.8)}Z`, fill: "m" });
  out.push({ d: lip, line: "i", w: 1.4 }, { d: `M${P(58, my + 3.6 + p.gape * 1.2 + p.lips * 0.8)}Q${P(60, my + 4.5 + p.gape * 1.2 + p.lips * 0.8)} ${P(62, my + 3.6 + p.gape * 1.2 + p.lips * 0.8)}`, line: "i", w: 0.8 });
  if (rough > 0.02) {
    if (spots.length) out.push({ d: spots.map(([x, y]) => `M${P(x - 1.1, y)}a1.1 1.1 0 1 0 2.200 0a1.1 1.1 0 1 0 -2.200 0Z`).join(""), fill: "m", line: "i", w: 0.6, o: rough });
    if (stubble) { const q = rnd(77); out.push({ d: Array.from({ length: 26 }, () => { const a = Math.PI * (0.08 + 0.84 * q()), r = 0.78 + 0.16 * q(); return `M${P(60 + Math.cos(a) * p.jaw * r, 66 + Math.sin(a) * (p.chin - 66) * r)}l${P(0.4, 1.3)}`; }).join(""), line: "i", w: 0.7, o: rough }); }
  }
  return out;
}
// What goes over and behind the head: the hair of one look. o: how much of it shows.
export const locks = ({ back, front, bun, wild, wisps }, o = 1) => {
  const ink = { line: "i", w: INK, o };
  return {
    behind: [back, bun].filter(Boolean).map((d) => ({ d, fill: "x", ...ink, solid: true })),
    over: [...(wild ? [{ d: wild, line: "x", w: 1.3, o }] : []), { d: front.d, fill: "x", ...ink, solid: true }, { d: front.strands, line: "y", w: 0.9, o }, ...(wisps ? [{ d: wisps, line: "i", w: 1, o }] : [])],
  };
};
// The coloured edge round all of it, as on a sticker: every filled layer again, wider and behind the rest.
export const edged = (layers) => [...layers.filter(({ solid }) => solid).map((one) => ({ ...one, fill: "e", line: "e", w: 5 })), ...layers];
export function bust(i, p = BUSTS[whose][i]) {
  const look = hair(i, whose), { behind, over } = locks(look), head = (all) => all.map((one) => ({ ...one, dy: p.dy }));
  return edged([...head(behind), ...bodyOf(p), ...head([...headOf(p, look), ...over])]);
}
