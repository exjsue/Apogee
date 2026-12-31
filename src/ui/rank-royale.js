// The Battle Royale ranks: medals that grow from a plain shield to something that should not be there. The names are the usual
// ones of ranked play; the medals are drawn for this app and copy no game's. Pieces as in rank-giants.js.
import { blend, both, cut, glow, near, picture, sized, stone, way } from "./rank-giants.js";

export const BRONZE = ["#ffc48f", "#a8622d", "#33150a", "#ffe6c8"], SILVER = ["#ffffff", "#8b9cb4", "#1f2a3d", "#ffffff"], GOLD = ["#fff2a6", "#dc9a1b", "#4f2905", "#fffce0"], ICE = ["#e2fdff", "#3fb4f2", "#0b2a72", "#ffffff"], RED = ["#ffae86", "#d63a2c", "#40081a", "#ffe0c8"], VOID = ["#a98bff", "#2c1670", "#05020f", "#eadcff"];
const grow = (points, k, cx = 60, cy = 58) => points.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);
const dim = ([light, base, dark]) => [blend(light, dark, 0.45), blend(base, dark, 0.55), dark];
const PLATE = [[60, 25], [71, 31], [87, 33], [85, 62], [74, 80], [60, 92], [46, 80], [35, 62], [33, 33], [49, 31]];
const shield = (tones, k, part = "shield") => [...cut(grow(PLATE, k), tones, part, 0.8), ...stone(grow(PLATE, k * 0.74), dim(tones), part, 0.55, 0.3)];
const chevron = (y, w, [light, base, dark, rim], part = "mark") => {
  const arms = [[[60, y], [60, y + 8], [60 - w, y + 8 + w * 0.62], [60 - w, y + w * 0.62]], [[60, y], [60 + w, y + w * 0.62], [60 + w, y + 8 + w * 0.62], [60, y + 8]]], low = (p) => way(p.map(([a, b]) => [a, b + 2.2]));
  return [
    ...arms.map((p) => ({ part, d: low(p), c: dark })), { part, d: way(arms[0]), c: light }, { part, d: way(arms[1]), c: blend(light, base, 0.7) },
    { part, d: way([[60, y + 5], [60, y + 8], [60 - w, y + 8 + w * 0.62], [60 - w, y + 5 + w * 0.62]]), c: base }, { part, d: way([[60, y + 5], [60 + w, y + 5 + w * 0.62], [60 + w, y + 8 + w * 0.62], [60, y + 8]]), c: blend(base, dark, 0.5) },
    { part, d: `M${60 - w} ${y + w * 0.62}L60 ${y}L${60 + w} ${y + w * 0.62}`, c: rim, w: 0.9 },
  ];
};

const bronze = [glow("aura", 60, 60, 40, "#ff9a4d", 0.4), ...shield(BRONZE, 0.94), ...chevron(50, 15, BRONZE)];

// A sword from its grip (x, y), pointing at angle a: 0 is up.
const sword = (x, y, a, long, part) => {
  const at = (u, v) => [x + v * Math.cos(a) + u * Math.sin(a), y - u * Math.cos(a) + v * Math.sin(a)], shape = (c, ...p) => ({ part, c, d: way(p.map(([u, v]) => at(u, v))) });
  return [
    shape("#f4f9ff", [8, -3.6], [long - 9, -3.6], [long, 0], [8, 0]), shape("#6f819c", [8, 0], [long, 0], [long - 9, 3.6], [8, 3.6]), shape("#c4d2e4", [10, -0.9], [long - 14, -0.5], [long - 14, 0.5], [10, 0.9]),
    ...stone([at(5, -10), at(9, -9), at(9, 9), at(5, 10)], SILVER, part, 0.5), ...stone([at(-8, -2.2), at(5, -2.2), at(5, 2.2), at(-8, 2.2)], ["#8a9ab8", "#3a475e", "#141b2a"], part, 0.5), ...stone([at(-12, 0), at(-9, -3.4), at(-6, 0), at(-9, 3.4)], SILVER, part, 0.5),
  ];
};
export const SWORDS = { swordL: [[24, 98], Math.PI / 4.2], swordR: [[96, 98], -Math.PI / 4.2] };
const silver = [
  glow("aura", 60, 56, 52, "#a9c6ff", 0.4),
  ...Object.entries(SWORDS).flatMap(([part, [[x, y], a]]) => sword(x, y, a, 108, part)),
  ...shield(SILVER, 0.98), ...chevron(41, 15, SILVER), ...chevron(56, 15, SILVER),
];

// A feather from the shoulder of a wing.
const ROOT = [40, 62];
const feather = (j) => { const a = -0.42 - j * 0.36, l = [51, 50, 43, 33][j], w = [6.6, 6.4, 5.8, 5][j], at = (u, v) => [ROOT[0] + v * Math.cos(a) + u * Math.sin(a), ROOT[1] - u * Math.cos(a) + v * Math.sin(a)]; return [at(0, -2), at(l * 0.45, -w), at(l * 0.86, -w * 0.72), at(l, 0.6), at(l * 0.72, w * 0.9), at(l * 0.3, w * 0.8), at(0, 2)]; };
const gold = [
  glow("aura", 60, 54, 60, "#ffc53d", 0.45),
  ...[3, 2, 1, 0].flatMap((j) => both(feather(j), GOLD, `feather${j}`, 0.5)),
  ...shield(GOLD, 0.84), ...stone([[60, 40], [70, 55], [60, 74], [50, 55]], ["#ffffff", "#ffd95e", "#b06a0c", "#ffffff"], "mark", 0.5), glow("mark", 60, 56, 20, "#fff0a8", 0.6),
];

// A stone cut to hold light: table, crown and the long facets to its point.
const face = (c, ...points) => ({ part: "gem", c, d: way(points) });
const T = [[34, 26], [60, 26], [86, 26]], G = [[12, 50], [36, 50], [60, 54], [84, 50], [108, 50]], M = [[48, 38], [72, 38]], TIP = [60, 106], LOW = [[37, 68], [60, 74], [83, 68]];
const diamond = [
  glow("aura", 60, 56, 64, "#4cc4ff", 0.6),
  face("#8fe4ff", G[0], T[0], G[1]), face("#e9feff", T[0], M[0], G[1]), face("#bdf3ff", T[0], T[1], M[0]), face("#ffffff", T[1], M[1], M[0]), face("#7fd8ff", T[1], T[2], M[1]), face("#58bdf6", M[0], M[1], G[2]), face("#2e8fe0", M[0], G[2], G[1]), face("#a8ecff", M[1], G[3], G[2]), face("#3a9cec", T[2], G[3], M[1]), face("#1c62bd", T[2], G[4], G[3]),
  face("#5cc6fa", G[0], G[1], LOW[0]), face("#d6faff", G[1], G[2], LOW[0]), face("#2a84d8", G[2], LOW[1], LOW[0]), face("#124a9e", G[2], LOW[2], LOW[1]), face("#6fd2ff", G[2], G[3], LOW[2]), face("#0f3f92", G[3], G[4], LOW[2]),
  face("#2f8fe2", G[0], LOW[0], TIP), face("#96e6ff", LOW[0], LOW[1], TIP), face("#1a5cb4", LOW[1], LOW[2], TIP), face("#0a2c70", LOW[2], G[4], TIP),
  { part: "gem", d: `M${G[0].join(" ")}L${T[0].join(" ")}L${T[2].join(" ")}L${G[4].join(" ")}`, c: "#ffffff", w: 1.3 }, { part: "gem", d: `M${G[0].join(" ")}L${TIP.join(" ")}`, c: "#c9f6ff", w: 1 },
  glow("glint", 44, 34, 15, "#ffffff", 0.9),
];

// A crown with the diamond in it, in a wreath of red leaves.
const leaf = (j) => { const a = 2.7 - j * 0.37, r = 45, x = 60 - r * Math.sin(a), y = 58 - r * Math.cos(a), h = a - 1.3, l = 18 - j * 0.9, at = (u, v) => [x - u * Math.sin(h) + v * Math.cos(h), y - u * Math.cos(h) - v * Math.sin(h)]; return [at(-6, 0), at(3, -5.6), at(l, 0.6), at(3, 5.2)]; };
export const LEAVES = 7;
const SEAT = [60, 54];
const champion = [
  glow("aura", 60, 58, 64, "#ff5a35", 0.5),
  ...Array.from({ length: LEAVES }, (_, j) => both(leaf(j), RED, `leaf${j}`, 0.5)).flat(),
  { part: "band", d: way([[34, 76], [60, 66], [86, 76], [60, 86]]), c: "#4a0716" },
  ...both([[37, 80], [30, 45], [46, 64], [49, 82]], GOLD, "spikeA", 0.55), ...both([[46, 82], [44, 38], [57, 62], [59, 82]], GOLD, "spikeB", 0.55),
  ...cut([[50, 82], [50, 58], [60, 27], [70, 58], [70, 82]], GOLD, "spikeC", 0.6),
  ...cut([[35, 76], [47, 80], [60, 81], [73, 80], [85, 76], [84, 88], [72, 92.5], [60, 94], [48, 92.5], [36, 88]], GOLD, "band", 0.72),
  ...[[30, 43, 3.2], [44, 36, 3.4], [60, 25, 4], [76, 36, 3.4], [90, 43, 3.2]].flatMap(([x, y, r]) => stone(Array.from({ length: 8 }, (_, n) => [x + r * Math.cos((n * Math.PI) / 4), y + r * Math.sin((n * Math.PI) / 4)]), GOLD, "ball", 0.5)),
  ...[-16, 16].flatMap((x) => stone([[60 + x, 81.500], [63.5 + x, 86], [60 + x, 90.500], [56.5 + x, 86]], RED, "band", 0.5)),
  glow("jewel", ...SEAT, 22, "#5fd0ff", 0.8), ...stone([[60, 43], [68, 53], [60, 67], [52, 53]], ICE, "jewel", 0.5),
];

// What is left when the picture itself breaks: a black splinter, and pieces of the sky standing round the hole.
const shards = Array.from({ length: 15 }, (_, j) => {
  const a = (j / 15) * Math.PI * 2 + 0.1, half = 0.13 + (j % 3) * 0.03, r = 40 + (j % 2) * 3, tall = [15, 8, 12, 6, 16][j % 5], at = (q, t) => [60 + q * Math.cos(t), 58 + q * Math.sin(t)];
  return { a, points: [at(r, a - half), at(r + tall * 0.6, a - half * 0.8), at(r + tall, a + half * 0.3), at(r + tall * 0.35, a + half), at(r - 4, a + half * 0.3)] };
});
export const SHARDS = shards.map(({ a }) => a);
const N = [60, 6], S = [60, 112], W = [44, 56], E = [76, 56];
const RENT_AT_FULL = [[60, 12], [62.6, 40], [66, 57], [61.8, 76], [60, 106], [58.6, 78], [54.5, 59], [58, 41]];
const unreal = [
  glow("aura", 60, 58, 66, "#8a3dff", 0.7), glow("aura", 60, 58, 40, "#ff4fd8", 0.45),
  ...shards.flatMap(({ points }, j) => stone(points, j % 4 === 1 ? ["#9ff4ff", "#2a5fc0", "#070a2c", "#eaffff"] : VOID, `shard${j}`, 0.5)),
  ...both([[27, 56], [46, 50], [52, 58], [46, 65]], VOID, "wing", 0.5),
  { part: "splinter", d: way([N, E, S, W]), c: "#07031a" },
  ...[["#6d49d8", N, [53, 48], W], ["#24115f", N, [60, 60], [53, 48]], ["#160a42", W, [53, 48], [60, 60], [52, 70]], ["#3b1f96", W, [52, 70], S], ["#0c0528", [52, 70], [60, 60], S], ["#120838", N, [67, 48], [60, 60]], ["#2c1674", N, E, [67, 48]], ["#0a0424", [67, 48], E, [68, 70], [60, 60]], ["#050212", E, S, [68, 70]], ["#1b0c50", [68, 70], S, [60, 60]]].map(([c, ...p]) => ({ part: "splinter", c, d: way(p) })),
  { part: "splinter", d: "M60 6L44 56L60 112M60 6L76 56", c: "#e6d6ff", w: 1.2 },
  glow("rent", 60, 58, 34, "#d78bff", 0.95), { part: "rent", d: way(RENT_AT_FULL), c: "#ffffff" },
];

// Drawn as they came, then all brought to a size that fits the ring and the small icons.
const SIZE = [1, 0.98, 0.8, 0.94, 0.84, 0.84];
export const ROYALE = [bronze, silver, gold, diamond, champion, unreal].map((list, j) => sized(list, SIZE[j]));
export const WING = near(ROOT, SIZE[2]);
export const GEM = way([[34, 26], [86, 26], [108, 50], [60, 106], [12, 50]].map((p) => near(p, SIZE[3])));
export const JEWEL = near(SEAT, SIZE[4]);
export const RENT = way(RENT_AT_FULL.map((p) => near(p, SIZE[5])));
export const royaleIcon = (rank) => picture(ROYALE[rank]);
