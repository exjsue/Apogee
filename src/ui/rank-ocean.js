// The Ocean ranks: six creatures, each of which could swallow the one before it. Drawn for this app as flat pieces, like the giants
// (rank-giants.js); a tentacle is a band of facets along a line.
import { blend, both, cut, glow, near, picture, sized, stone, way } from "./rank-giants.js";

const TAU = Math.PI * 2;
// A tapering limb along a curve. at(k): its middle line, k 0 to 1. wide(k): half its width. One side takes the light.
export function limb(at, wide, [light, base, dark, rim], part, n = 9) {
  const spine = Array.from({ length: n + 1 }, (_, j) => {
    const k = j / n, [x, y] = at(k), [a, b] = at(Math.min(1, k + 0.01)), [c, d] = at(Math.max(0, k - 0.01)), l = Math.hypot(a - c, b - d) || 1, w = wide(k);
    return { m: [x, y], l: [x + ((b - d) / l) * w, y - ((a - c) / l) * w], r: [x - ((b - d) / l) * w, y + ((a - c) / l) * w] };
  });
  const out = [], edge = [];
  for (let j = 0; j < n; j += 1) {
    const a = spine[j], b = spine[j + 1], up = (p, q) => Math.max(-1, Math.min(1, (-0.55 * (q[1] - p[1]) + 0.83 * (q[0] - p[0])) / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1)));
    const tone = (v) => (v > 0 ? blend(base, light, v) : blend(base, dark, -v)), v = up(a.l, b.l), own = j % 2 ? 0.1 : -0.06;
    out.push({ part, d: way([a.l, b.l, b.m, a.m]), c: tone(v * 0.8 + own) }, { part, d: way([a.m, b.m, b.r, a.r]), c: tone(-v * 0.8 - 0.15 + own) });
    const [p, q] = v > 0 ? [a.l, b.l] : [a.r, b.r];
    if (rim && Math.abs(v) > 0.25) edge.push(`M${p.map((o) => o.toFixed(2)).join(" ")}L${q.map((o) => o.toFixed(2)).join(" ")}`);
  }
  if (edge.length) out.push({ part, d: edge.join(""), c: rim, w: 0.7 });
  return out;
}
const disc = (part, x, y, r, c, n = 20) => ({ part, d: way(Array.from({ length: n }, (_, j) => [x + r * Math.cos((j * TAU) / n), y + r * Math.sin((j * TAU) / n)])), c });
const curve = (...p) => (k) => { // a smooth line through points
  const f = k * (p.length - 1), j = Math.min(p.length - 2, Math.floor(f)), u = f - j, g = (n) => p[Math.max(0, Math.min(p.length - 1, n))];
  return [0, 1].map((i) => 0.5 * (2 * g(j)[i] + (g(j + 1)[i] - g(j - 1)[i]) * u + (2 * g(j - 1)[i] - 5 * g(j)[i] + 4 * g(j + 1)[i] - g(j + 2)[i]) * u * u + (3 * g(j)[i] - g(j - 1)[i] - 3 * g(j + 1)[i] + g(j + 2)[i]) * u ** 3));
};

// Minnow: one small fish, and the others that it hopes to be mistaken for.
const SCALE = ["#e6fdff", "#4fb7cf", "#0c3a58", "#ffffff"], BELLY = ["#ffffff", "#c3e6ee", "#4d8aa3", null];
const fish = (x, y, s, part) => {
  const at = (points) => points.map(([a, b]) => [x + a * s, y + b * s]);
  return [
    ...stone(at([[26, 0], [46, -15], [41, -2], [47, 13], [32, 5]]), SCALE, part, 0.5),
    ...stone(at([[-8, -11], [4, -21], [15, -17], [14, -9]]), SCALE, part, 0.5), ...stone(at([[-4, 9], [8, 9], [12, 18], [2, 15]]), SCALE, part, 0.5),
    ...stone(at([[-41, 1], [-30, -8], [-12, -13], [8, -11], [24, -4], [30, 1], [6, 2], [-20, 2]]), SCALE, part, 0.6),
    ...stone(at([[-41, 1], [-20, 2], [6, 2], [30, 1], [22, 6], [6, 11], [-14, 12], [-31, 8]]), BELLY, part, 0.6),
    { part, d: way(at([[-19, -9], [-16.5, 0], [-19, 9], [-14, 0]])), c: "#0c3a58" },
    disc(part, x - 28 * s, y - 2.5 * s, 2.7 * s, "#062033", 10), disc(part, x - 28.8 * s, y - 3.4 * s, 0.9 * s, "#ffffff", 6),
  ];
};
const minnow = [
  glow("water", 60, 58, 52, "#27b9d8", 0.45),
  ...fish(84, 30, 0.3, "mate0"), ...fish(34, 88, 0.36, "mate1"), ...fish(88, 87, 0.26, "mate2"),
  ...fish(57, 58, 0.92, "minnow"),
];

// Jellyfish: it makes its own light.
const JELLY = ["#d6dcff", "#6a6cf0", "#1c1466", "#f4f2ff"];
const bell = () => {
  const rows = [[0.12, 14], [0.5, 20], [0.8, 31], [0.97, 44], [1, 56]], n = 10, out = [], at = (r, j) => { const [w, y] = rows[r], a = (j / n) * Math.PI; return [60 - 35 * w * Math.cos(a), y + 6 * w * Math.sin(a)]; };
  for (let r = 0; r < rows.length - 1; r += 1) for (let j = 0; j < n; j += 1) {
    const side = 1 - Math.abs((j + 0.5) / n - 0.36) * 1.7, v = 0.12 + 0.5 * side - r * 0.1 + ((j + r) % 2) * 0.12, c = v < 0.4 ? blend("#1c1466", "#6a6cf0", Math.max(0, v) / 0.4) : blend("#6a6cf0", "#dfe4ff", (v - 0.4) / 0.6);
    out.push({ part: "bell", d: way([at(r, j), at(r, j + 1), at(r + 1, j + 1), at(r + 1, j)]), c });
  }
  for (let j = 0; j < n; j += 1) { const a = at(4, j), b = at(4, j + 1); out.push({ part: "bell", d: way([a, b, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 5]]), c: j % 2 ? "#8f92ff" : "#5a50d8" }); }
  out.push({ part: "bell", d: "M25 56C25 34 38 14 60 13C82 14 95 34 95 56", c: "#eef0ff", w: 1 });
  return out;
};
const jellyfish = [
  glow("light", 60, 48, 58, "#5a6bff", 0.65),
  ...[[33, -5, 0], [42, 4, 1], [78, -4, 2], [87, 5, 3]].flatMap(([x, s, j]) => limb((k) => [x + s * Math.sin(k * 7 + j), 58 + 42 * k], (k) => 1.3 * (1 - k * 0.7), JELLY, `thread${j}`, 9)),
  ...[[52, 5, 4], [60, -6, 5], [68, 5, 6]].flatMap(([x, s, j]) => limb((k) => [x + s * Math.sin(k * 6 + j) * (0.3 + k), 57 + 38 * k], (k) => 3.8 * (1 - k * 0.85), ["#ffd8fb", "#c065f0", "#3a1280", "#ffeaff"], `thread${j}`, 9)),
  ...bell(),
  glow("heart", 60, 42, 24, "#ff9cf2", 0.8),
  ...[-1.5, -0.5, 0.5, 1.5].flatMap((s) => limb((k) => [60 + s * 8.5 + 3.4 * Math.sin(k * TAU * 0.5) * Math.sign(s), 32 + Math.abs(s) * 3 + 15 * k], (k) => 0.6 + 2.6 * Math.sin(Math.PI * k), ["#fff4ff", "#ffa8f4", "#b04fe6", null], "heart", 6)),
];

// Anglerfish: the only light down here belongs to something with teeth.
const NIGHT = ["#4fb9b4", "#12454f", "#030d16", "#a9fff0"], TOOTH = ["#ffffff", "#c9f5e6", "#3f8a86", "#ffffff"];
const LURE_AT_FULL = [24, 37];
const fang = (x, y, w, tall, part) => stone(tall > 0 ? [[x - w, y], [x + w, y], [x + w * 0.1, y + tall]] : [[x - w, y], [x + w * 0.1, y + tall], [x + w, y]], TOOTH, part, 0.5);
const anglerfish = [
  ...cut([[98, 52], [114, 36], [109, 58], [114, 80], [98, 70]], NIGHT, "body", 0.55),
  ...cut([[62, 30], [76, 17], [88, 24], [92, 40]], NIGHT, "body", 0.55),
  { part: "mouth", d: way([[30, 54], [70, 50], [78, 64], [66, 82], [26, 80]]), c: "#02060c" }, glow("mouth", 40, 66, 24, "#1fd6b8", 0.35),
  ...stone([[24, 55], [36, 38], [56, 28], [80, 30], [98, 44], [103, 60], [94, 78], [80, 84], [73, 68], [58, 57], [40, 56]], NIGHT, "body", 0.6, 0.7),
  ...stone([[19, 74], [30, 80], [52, 82], [70, 72], [80, 82], [70, 96], [48, 99], [28, 92]], NIGHT, "jaw", 0.6, 0.6),
  ...[[29, 55, 2.2, 15], [37, 56, 2.4, 19], [46, 56.5, 2.2, 13], [54, 57, 2.2, 16], [62, 60, 2, 10]].flatMap(([x, y, w, l]) => fang(x, y, w, l, "body")),
  ...[[25, 78, 2.1, -14], [33, 81, 2.4, -17], [42, 82, 2.1, -11], [51, 82, 2.2, -14], [60, 79, 1.9, -9]].flatMap(([x, y, w, l]) => fang(x, y, w, l, "jaw")),
  ...cut([[80, 58], [94, 62], [99, 76], [88, 72]], NIGHT, "body", 0.55),
  ...limb(curve([56, 30], [48, 16], [34, 13], [26, 22], LURE_AT_FULL), (k) => 1.7 * (1 - 0.6 * k), NIGHT, "rod", 10),
  glow("lure", ...LURE_AT_FULL, 34, "#4dffd8", 0.85), disc("lure", ...LURE_AT_FULL, 4.6, "#baffee", 8), disc("lure", ...LURE_AT_FULL, 2.6, "#ffffff", 8),
];

// Orca: what the teeth are afraid of.
const COAT = ["#3d5f92", "#0e1a30", "#020409", "#c4e2ff"], WHITE = ["#ffffff", "#dfeaf6", "#7d9cc0", null];
const orca = [
  glow("aura", 56, 54, 60, "#2f86ff", 0.55),
  ...stone([[98, 70], [117, 70], [109, 80], [112, 99], [96, 85]], COAT, "coat", 0.5),
  ...stone([[53, 34], [61, 22], [74, 9], [74, 26], [79, 45]], COAT, "coat", 0.55),
  ...stone([[13, 50], [19, 40], [32, 33], [48, 30], [64, 33], [80, 43], [93, 57], [101, 72], [98, 82], [84, 75], [66, 66], [46, 65], [26, 60], [15, 55]], COAT, "coat", 0.62),
  ...stone([[15, 55.5], [32, 54], [48, 56], [62, 55], [80, 58], [87, 66], [72, 64], [78, 72], [64, 67.5], [46, 67], [26, 62]], WHITE, "white", 0.55),
  ...stone([[25, 46], [31, 40.5], [40, 40], [42, 44], [34, 48.5]], WHITE, "white", 0.55),
  ...stone([[70, 38.5], [80, 44], [86, 51], [77, 48.5]], ["#b9cbe0", "#7f97b4", "#3d5472", null], "white", 0.55),
  ...stone([[34, 61], [48, 63], [52, 80], [45, 91], [36, 80]], COAT, "coat", 0.55),
  disc("coat", 24.5, 48.5, 1.3, "#bfe0ff", 8),
];

// Kraken: arms that come up out of the dark, more than can be counted.
const KRAKEN = ["#ff9fd0", "#a3266f", "#24062c", "#ffd4ea"], UNDER = ["#ffd9ee", "#e0609f", "#5a1248", null];
const ARMS = [
  [[55, 66], [42, 74], [26, 72], [15, 58], [19, 42], [30, 40], [31, 49]], [[57, 70], [48, 84], [32, 92], [17, 88], [10, 76]],
  [[59, 72], [55, 88], [44, 100], [33, 105]], [[52, 62], [38, 60], [31, 52], [38, 36], [31, 24], [22, 26]],
];
const suckers = (at, part) => Array.from({ length: 8 }, (_, j) => { const k = 0.24 + j * 0.09, [x, y] = at(k); return disc(part, x, y, 1.75 * (1.15 - k), "#ffe3f1", 6); });
const arm = (points, j) => ["L", "R"].flatMap((side) => {
  const at = curve(...points.map(([x, y]) => [side === "L" ? x : 120 - x, y])), part = `arm${side}${j}`;
  return [...limb(at, (k) => 6 * (1 - k) ** 0.75 + 0.7, j % 2 ? KRAKEN : UNDER.map((c, n) => c ?? KRAKEN[n]), part, 13), ...suckers(at, part)];
});
const kraken = [
  glow("deep", 60, 58, 60, "#d02a8f", 0.5),
  ...[3, 1].flatMap((j) => arm(ARMS[j], j)),
  ...both([[46, 26], [59, 12], [48, 40], [33, 38]], KRAKEN, "head", 0.55),
  ...stone([[60, 8], [71, 24], [77, 44], [74, 60], [66, 70], [54, 70], [46, 60], [43, 44], [49, 24]], KRAKEN, "head", 0.58, 0.55),
  ...[2, 0].flatMap((j) => arm(ARMS[j], j)),
  glow("heart", 60, 60, 20, "#ff5fb0", 0.8), ...stone([[60, 52], [66, 60], [60, 69], [54, 60]], ["#ffffff", "#ff9fd6", "#c2307f"], "heart", 0.5),
];

// Leviathan: you are the small light, and it has seen you.
const HIDE = ["#5c9fc6", "#123753", "#01050c", null], BONE = ["#ffffff", "#c8dfe9", "#3f6780", "#ffffff"], FAR = ["#6f97ae", "#28506a", "#081c2e", null];
const LAMP_AT_FULL = [60, 7];
const SNOUT = [[60, 19], [50, 22], [40, 31], [31, 44], [24, 60]], GUM = [[60, 41], [50, 42], [41, 47], [34, 54], [30, 63]], LIP = [[30, 63], [35, 77], [46, 87], [60, 90]];
const mirror = (points) => [...points].reverse().concat(points.slice(1).map(([x, y]) => [120 - x, y]));
// Teeth along a jaw, each one leaning to the middle of the mouth.
const teeth = (jaw, n, long, w, k, tones) => {
  const at = limbLine(jaw);
  return Array.from({ length: n }, (_, j) => {
    const [x0, y0] = at((j + 0.5) / n), x = 60 + (x0 - 60) * k, y = 66 + (y0 - 66) * k, l = Math.hypot(60 - x, 1.9 * (66 - y)), [dx, dy] = [(60 - x) / l, (1.9 * (66 - y)) / l], tall = long * [1, 0.68, 0.86][Math.abs(j - (n - 1) / 2) % 3 | 0];
    return stone([[x - dy * w, y + dx * w], [x + dx * tall, y + dy * tall], [x + dy * w, y - dx * w]], tones, "beast", 0.45);
  }).flat();
};
const limbLine = (points) => { const line = curve(...mirror(points)); return (k) => line(k); };
const fall = (points, k = 0.66) => [...stone(points, HIDE, "beast", k, 0.85), ...stone(points.map(([x, y]) => [120 - x, y]).reverse(), HIDE, "beast", k, 0.85)];
const leviathan = [
  glow("aura", 60, 48, 66, "#2f8fd8", 0.6),
  ...fall([[22, 72], [8, 97], [11, 105], [23, 98]], 0.5), ...fall([[60, 90], [60, 116], [40, 112], [27, 104], [46, 87]]),
  { part: "beast", d: way([...mirror(GUM), ...[...mirror(LIP)].reverse()].map(([x, y]) => [60 + (x - 60) * 1.04, 66 + (y - 66) * 1.04])), c: "#040d1c" }, glow("beast", 60, 70, 24, "#2b7fe0", 0.7),
  ...teeth(GUM, 9, 9, 1.9, 0.76, FAR), ...teeth([...LIP].reverse(), 9, 8, 1.8, 0.76, FAR),
  ...SNOUT.slice(1).flatMap((_, j) => fall([SNOUT[j], GUM[j], GUM[j + 1], SNOUT[j + 1]])),
  ...fall([[24, 60], [30, 63], [35, 77], [18, 80]]), ...fall([[18, 80], [35, 77], [46, 87], [27, 104], [13, 98]]),
  ...teeth(GUM, 12, 14, 2.7, 1, BONE), ...teeth([...LIP].reverse(), 11, 12, 2.5, 1, BONE),
  ...[[23, 78], [20.5, 86], [19, 94]].flatMap(([x, y]) => [x, 120 - x].map((v, side) => ({ part: "beast", d: way([[v, y], [v + (side ? -9 : 9), y + 3.4], [v, y + 1.8]]), c: "#58c4ff" }))),
  { part: "beast", d: `M${mirror([...SNOUT, [18, 80], [8, 97]]).map((p) => p.join(" ")).join("L")}`, c: "#bdeaff", w: 1.2 },
  glow("beast", 60, 22, 15, "#ffc46b", 0.5), glow("lamp", ...LAMP_AT_FULL, 15, "#ffc46b", 0.95),
  ...stone([[54.5, 7], [57, 4], [62.5, 4], [65.5, 7], [62.5, 10], [57, 10]], ["#fff2cf", "#f0a63c", "#6a3410", "#ffffff"], "lamp", 0.5), disc("lamp", 62.5, 7, 1.4, "#ffffff", 8),
];

// Drawn as they came, then all brought to a size that fits the ring and the small icons.
const SIZE = [0.96, 0.98, 0.93, 0.9, 0.9, 0.9];
export const OCEAN = [minnow, jellyfish, anglerfish, orca, kraken, leviathan].map((list, j) => sized(list, SIZE[j]));
export const LURE = near(LURE_AT_FULL, SIZE[2]);
export const LAMP = near(LAMP_AT_FULL, SIZE[5]);
export const oceanIcon = (rank) => picture(OCEAN[rank]);
