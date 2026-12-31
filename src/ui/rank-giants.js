// The Giants ranks: six giants made up for this app, each larger than the one before. None has a face. A giant is a list of
// flat pieces, back to front: an outline (d), a colour (c) and the part it moves with. The icon and the rank-ups draw the same ones.
import { svgElement } from "./svg-icon.js";

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const blend = (a, b, k) => { const [p, q] = [hex(a), hex(b)]; return `#${p.map((v, j) => Math.round(v + (q[j] - v) * Math.min(1, Math.max(0, k))).toString(16).padStart(2, "0")).join("")}`; };
const f = (v) => +v.toFixed(2);
export const way = (points) => `M${points.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}Z`;
export const flip = (points) => points.map(([x, y]) => [120 - x, y]).reverse();
const middle = (points) => points.reduce(([a, b], [x, y]) => [a + x / points.length, b + y / points.length], [0, 0]);

// A cut stone: facets that take the light from the upper left. Points run clockwise. fall: how much darker its foot is, for the
// parts of a giant, which stand in light from above. The edges that face the light get a bright line.
export function stone(points, [light, base, dark, rim], part, k = 0.62, fall = 0) {
  const [cx, cy] = middle(points), heart = [cx - 1, cy - 1];
  const inner = points.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);
  const tone = (l, y) => blend(l > 0 ? blend(base, light, l) : blend(base, dark, -l), dark, fall * Math.min(1, Math.max(0, (y - 34) / 62)));
  const out = [{ part, d: way(points), c: tone(0, cy) }], edge = [];
  points.forEach((a, j) => {
    const n = (j + 1) % points.length, b = points[n], [dx, dy] = [b[0] - a[0], b[1] - a[1]], l = (-0.55 * dy + 0.83 * dx) / (Math.hypot(dx, dy) || 1), y = (a[1] + b[1]) / 2;
    out.push({ part, d: way([a, b, inner[n], inner[j]]), c: tone(l * 0.95, y) }, { part, d: way([inner[j], inner[n], heart]), c: tone(l * 0.4 - 0.12, y) });
    if (rim && l > 0.3) edge.push(`M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`);
  });
  if (edge.length) out.push({ part, d: edge.join(""), c: rim, w: 0.8 });
  return out;
}
export const cut = (points, tones, part, k) => stone(points, tones, part, k, 0.6);
export const both = (points, tones, part, k) => [...cut(points, tones, `${part}L`, k), ...cut(flip(points), tones, `${part}R`, k)];
// A soft light: x, y, radius.
export const glow = (part, x, y, r, c, o) => ({ part, glow: [x, y, r], c, o });

// What each giant carries in its chest is where its light comes from.
const SAND = ["#ffdda3", "#b07f4a", "#3a2215", "#fff0cf"], MOSS = ["#cfe67c", "#6f8a3c", "#26351a", "#efffb8"];
const EMBER = way([[60, 49.5], [64.5, 57], [60, 65.5], [55.5, 57]]);
const cairn = [
  ...both([[39, 84], [55, 81], [57, 96], [35, 96]], SAND, "foot"),
  ...cut([[47, 67], [73, 67], [77, 77], [67, 84], [53, 84], [43, 77]], SAND, "body"),
  ...both([[25, 55], [35, 52], [39, 62], [33, 71], [24, 68]], SAND, "arm"),
  ...both([[19, 72], [31, 70], [37, 78], [35, 90], [23, 92], [15, 82]], SAND, "arm"),
  ...cut([[33, 49], [48, 42], [73, 42], [87, 49], [85, 62], [71, 69], [49, 69], [35, 62]], SAND, "chest", 0.7),
  ...cut([[36, 47.5], [48, 42], [56, 42], [52, 47], [44, 48], [40, 53]], MOSS, "chest"),
  ...cut([[51, 38], [57, 31], [66, 31], [71, 38], [68, 47], [54, 47]], SAND, "head"),
  ...cut([[52, 36.5], [57, 31], [66, 31], [69, 35], [62, 36], [58, 39]], MOSS, "head"),
  glow("core", 60, 57, 17, "#ff9a2e", 0.75), { part: "core", d: EMBER, c: "#fff0c4" },
];

const JADE = ["#5fd6b3", "#1c6355", "#04171a", "#c8ffec"];
export const SEAM = way([[60, 44], [63.5, 52], [61.5, 62], [65, 72], [62, 82], [63.5, 96], [57, 96], [58.5, 83], [55.5, 73], [58.5, 62], [56.5, 52]]);
const rune = (x, y, s) => way([[x, y - 3.4], [x + 2.2 * s, y], [x, y + 3.4], [x - 1.2 * s, y]]);
const monolith = [
  ...both([[15, 42], [26, 27], [35, 41], [34, 82], [26, 94], [17, 82]], JADE, "arm", 0.6),
  ...both([[37, 45], [50, 40], [59.5, 47], [58, 62], [59, 96], [40, 96], [36, 70]], JADE, "body", 0.66),
  ...cut([[51, 27], [60, 17], [69, 27], [67, 38], [60, 45], [53, 38]], JADE, "head", 0.55),
  glow("seam", 60, 70, 24, "#2fffc0", 0.6), { part: "seam", d: SEAM, c: "#d8fff1" },
  ...[[26, 48], [26, 58], [26, 68]].flatMap(([x, y]) => [{ part: "armL", d: rune(x, y, 1), c: "#8dffd9" }, { part: "armR", d: rune(120 - x, y, -1), c: "#8dffd9" }]),
];

const BRICK = ["#e8744f", "#7d2b22", "#1f080c", "#ffc7a0"], ROOF = ["#ff9468", "#9c3a2a", "#2c0c10", "#ffdcbc"];
// A wall with battlements on top, lit from the left, dark at its foot.
const keep = (x0, x1, y0, y1, n, [light, base, dark, rim], part, lean = 0) => {
  const w = (x1 - x0) / (2 * n - 1), at = (k, y) => { const g = lean * ((y - y0) / (y1 - y0)); return x0 + g + (x1 - x0 - 2 * g) * k; };
  const band = (a, b, ya, yb, c) => ({ part, d: way([[at(a, ya), ya], [at(b, ya), ya], [at(b, yb), yb], [at(a, yb), yb]]), c });
  const low = y0 + 4.5, half = (low + y1) / 2, down = blend(base, dark, 0.45);
  return [
    ...Array.from({ length: n }, (_, j) => band((2 * j) / (2 * n - 1), (2 * j + 1) / (2 * n - 1), y0, low + 0.3, j < n / 2 ? blend(base, light, 0.65) : base)),
    band(0, 1, low, y1, base), band(0, 0.62, half, y1, down), band(0.62, 1, low, half, down), band(0.62, 1, half, y1, blend(base, dark, 0.8)),
    band(0, 0.12, low, half, light), band(0, 0.12, half, y1, blend(light, base, 0.55)),
    band(0, 1, low, low + 2, blend(base, light, 0.45)), band(0, 1, low + 2, low + 3.2, blend(base, dark, 0.7)),
    ...Array.from({ length: n }, (_, j) => ({ part, d: `M${f(x0 + 2 * j * w)} ${y0}h${f(w)}`, c: rim, w: 0.9 })),
  ];
};
export const GATE = "M49.500 96V77C49.500 69 54 64 60 64C66 64 70.500 69 70.500 77V96Z";
const slit = (x, y, part) => ({ part, d: way([[x - 1.3, y], [x, y - 2], [x + 1.3, y], [x + 1.3, y + 6], [x - 1.3, y + 6]]), c: "#ffd27a" });
const bastion = [
  ...keep(25, 39, 56, 80, 2, BRICK, "armL", 1), ...keep(81, 95, 56, 80, 2, BRICK, "armR", 1),
  ...keep(36, 84, 45, 96, 6, BRICK, "body", -3),
  ...both([[17, 78], [36, 78], [40, 86], [37, 96], [20, 97], [14, 88]], ROOF, "arm"),
  ...keep(16, 45, 31, 59, 4, ROOF, "towerL", 5), ...keep(75, 104, 31, 59, 4, ROOF, "towerR", 5),
  ...keep(48, 72, 25, 46, 3, ROOF, "head", 2),
  ...[24.5, 30.5, 36.5].map((x) => slit(x, 42, "towerL")), ...[83.5, 89.5, 95.5].map((x) => slit(x, 42, "towerR")),
  { part: "body", d: "M46.500 96V77C46.500 67 52 60.500 60 60.500C68 60.500 73.500 67 73.500 77V96Z", c: "#1f080c" },
  glow("gate", 60, 82, 27, "#ff7a1f", 0.8), { part: "gate", d: GATE, c: "#ff9c2e" },
  { part: "gate", d: "M53 96V80C53 74 56 70 60 70C64 70 67 74 67 80V96Z", c: "#ffe9a8" },
  { part: "gate", d: "M53.200 65H54.700V96H53.200ZM59.250 63H60.750V96H59.250ZM65.300 65H66.800V96H65.300ZM49.500 75H70.500V76.500H49.500ZM49.500 85.500H70.500V87H49.500Z", c: "#2c0c10" },
];

// A storm with shoulders. turn: how far it has spun, 0 at rest. wide: 0 to 1, how much of it is there, from the foot up.
const RINGS = [[26, 40], [37, 46], [35, 53], [27, 61], [19, 69], [13, 78], [8, 87], [2, 97]], SIDES = 16;
const STREAK = [0, 0.9, 0.2, 0.1, 0.55, 0, 0.3, 1, 0.15, 0, 0.6, 0.1, 0.85, 0.2, 0, 0.45];
export function storm(turn = 0, wide = 1) {
  const step = (2 * Math.PI) / SIDES, out = [];
  const ring = RINGS.map(([r, y], j) => {
    const own = r * Math.min(1, Math.max(0, wide * 1.7 - (1 - j / 7) * 0.7)), a0 = turn + j * 0.46, sway = 1.8 * Math.sin(turn * 0.8 + j * 0.9);
    return Array.from({ length: SIDES }, (_, n) => { const a = a0 + n * step; return [60 + sway + own * Math.cos(a), y + own * 0.2 * Math.sin(a), a]; });
  });
  for (let j = RINGS.length - 2; j >= 0; j -= 1) for (let n = 0; n < SIDES; n += 1) {
    const m = (n + 1) % SIDES, a = ring[j][n][2] + step / 2 + 0.23;
    if (Math.sin(a) < -0.12) continue; // the far side
    const k = 0.08 + 0.36 * (0.5 - 0.5 * Math.cos(a)) + 0.56 * STREAK[n] * (0.6 + 0.4 * Math.sin(j * 1.7 + n)) - 0.02 * j;
    const c = k < 0.45 ? blend("#050d2b", "#2a62d8", k / 0.45) : blend("#2a62d8", "#d3f1ff", (k - 0.45) / 0.5);
    out.push({ part: "storm", d: way([ring[j][n], ring[j][m], ring[j + 1][m], ring[j + 1][n]]), c });
  }
  out.push({ part: "storm", d: way(ring[0]), c: "#0a1a4d" });
  return out;
}
const GALE = ["#8fd0ff", "#2352bd", "#060f33", "#eaf8ff"];
const CORE = way([[60, 47], [66, 57], [60, 71], [54, 57]]);
const maelstrom = [
  ...both([[14, 72], [21, 74], [21, 83], [29, 95], [17, 88], [10, 78]], GALE, "arm", 0.6),
  ...both([[11, 51], [19, 54], [22, 64], [21, 76], [13, 78], [7, 66]], GALE, "arm", 0.6),
  ...both([[21, 38], [33, 38], [38, 48], [29, 56], [17, 60], [10, 52]], GALE, "arm", 0.6),
  ...storm(),
  ...cut([[49, 38], [51, 28], [58, 20], [71, 13], [68, 23], [72, 31], [70, 40], [60, 46]], GALE, "head", 0.55),
  glow("core", 60, 58, 22, "#58c8ff", 0.85), { part: "core", d: CORE, c: "#f2fcff" },
];

const S = { l: "#9a8cf0", m: "#5a4bb4", d: "#2f2670", k: "#150f3c", s: "#ffffff", t: "#b9b4f0", b: "#6fe6ff" };
const p = (part, c, ...points) => ({ part, c: S[c], d: way(points) });
const RIFT = way([[60, 53], [63, 60], [61, 67], [64, 75], [60, 88], [57.5, 76], [59, 67], [57, 60]]);
const summit = [
  glow("moon", 60, 37, 46, "#a9a2ff", 0.75), { part: "moon", d: way(Array.from({ length: 28 }, (_, j) => [60 + 23 * Math.cos((j * Math.PI) / 14), 37 + 23 * Math.sin((j * Math.PI) / 14)])), c: "#8b80dd" },
  p("rock", "k", [24, 54], [96, 54], [100, 96], [20, 96]),
  p("rock", "m", [49, 42], [51, 31], [60, 22], [58, 45]), p("rock", "k", [60, 22], [69, 30], [72, 42], [58, 45]),
  p("rock", "m", [47, 42], [59, 44], [57, 78], [41, 63], [22, 56], [29, 43]), p("rock", "d", [59, 44], [73, 42], [91, 43], [98, 56], [79, 63], [57, 78]),
  p("rock", "l", [29, 43], [47, 42], [41, 55], [30, 60]), p("rock", "l", [59, 44], [52, 50], [57, 78], [60, 60]),
  p("rock", "l", [22, 56], [30, 60], [27, 96], [12, 96], [15, 74]), p("rock", "m", [30, 60], [41, 63], [38, 96], [27, 96]),
  p("rock", "d", [98, 56], [90, 60], [93, 96], [108, 96], [105, 74]), p("rock", "k", [90, 60], [79, 63], [82, 96], [93, 96]),
  p("rock", "l", [44, 68], [45, 96], [25, 96]), p("rock", "d", [44, 68], [61, 96], [45, 96]),
  p("rock", "m", [77, 68], [76, 96], [59, 96]), p("rock", "k", [77, 68], [95, 96], [76, 96]),
  glow("rift", 60, 68, 17, "#45d8ff", 0.6), { part: "rift", d: RIFT, c: "#d6faff" },
  p("snow", "s", [50.2, 35], [51, 31], [60, 22], [60, 35], [57, 31.5], [53.5, 38]), p("snow", "t", [60, 22], [69, 30], [70.5, 36], [66, 32.5], [63, 37], [60, 35]),
  p("snow", "s", [29, 43], [47, 42], [49, 50], [43, 47.5], [38, 56], [34, 51], [27, 61], [22, 56]), p("snow", "t", [91, 43], [73, 42], [71, 50], [77, 47.5], [82, 56], [86, 51], [93, 61], [98, 56]),
  p("snow", "s", [44, 68], [44.4, 81], [41, 77], [36, 81.5]), p("snow", "t", [44, 68], [52.4, 82], [48, 78], [44.4, 81]),
  p("snow", "s", [77, 68], [76.6, 81], [73, 77], [69, 81.5]), p("snow", "t", [77, 68], [85.4, 82], [81, 78], [76.6, 81]),
];

const RIM = "#f1f6ff";
export const WORLD = { x: 60, y: 72, r: 18 };
const OUTLINE = [[14, 97], [9, 78], [12, 57], [24, 43], [43, 39], [50, 34], [51, 25], [56, 19], [64, 19], [69, 25], [70, 34], [77, 39], [96, 43], [108, 57], [111, 78], [106, 97]];
// The world it holds: a ball of flat faces in three belts, lit from above by what shines behind the giant.
export function world({ x, y, r } = WORLD) {
  const n = 14, t = (2 * Math.PI) / n, at = (q, a) => [x + r * q * Math.cos(a), y + r * q * Math.sin(a)];
  const out = [{ part: "world", d: way(Array.from({ length: 2 * n }, (_, j) => at(1, (j * t) / 2))), c: "#0f4452" }];
  const face = (points, q, a, own) => {
    const up = 0.5 - 0.5 * q * Math.sin(a + 0.5) + (own % 3) * 0.05;
    out.push({ part: "world", d: way(points), c: up < 0.5 ? blend("#03141f", "#14697a", up * 2) : blend("#14697a", "#a8fff0", (up - 0.5) * 1.7) });
  };
  for (let j = 0; j < n; j += 1) {
    const a = j * t, h = a + t / 2;
    face([at(1, a), at(1, h), at(1, a + t), at(0.74, h)], 1, h, j);
    face([at(1, a), at(0.74, h), at(0.42, a), at(0.74, a - t / 2)], 0.75, a, j + 1);
    face([at(0.74, a - t / 2), at(0.42, a), at(0, 0), at(0.42, a - t)], 0.35, a, j + 2);
  }
  return out;
}
const crack = [[60, 54], [57, 60], [62.5, 66], [56.5, 72], [63.5, 78], [59, 83], [61, 90]];
const thin = (points, w) => { const own = (j) => (j && j < points.length - 1 ? w : 0); return way([...points.map(([x, y], j) => [x - own(j), y]), ...points.map(([x, y], j) => [x + own(j), y]).reverse()]); };
export const CRACKS = [thin(crack, 1.3), thin([[56.5, 72], [51, 69], [47, 73], [42.5, 70]], 0.8), thin([[63.5, 78], [69, 75], [71, 80], [75.5, 78]], 0.8), thin([[62.5, 66], [68, 64], [70, 59]], 0.7)].join("");
const HAND = ["#7d8fd6", "#232b52", "#05060f", "#dfe8ff"];
// Forearm, palm and thumb of the left side; the right is its mirror image.
const reach = [[[11, 74], [25, 68], [36, 84], [40, 97], [15, 97]], [[27, 76], [38, 77], [45, 87], [58.5, 92], [58, 98], [34, 98], [27, 88]], [[30, 65], [36, 60], [41, 65], [41.5, 79], [32, 78]]];
const giantPart = (c, ...points) => ({ part: "giant", c, d: way(points) });
const NIGHT = [[24, 52, 0.7], [33, 47, 1], [30, 58, 0.5], [41, 46, 0.6], [44, 53, 0.9], [19, 63, 0.6], [55, 29, 0.6], [62, 25, 0.8], [58, 40, 0.7], [66, 35, 0.5], [76, 47, 0.8], [85, 50, 0.6], [92, 48, 1], [97, 59, 0.7], [82, 58, 0.5], [102, 68, 0.6]];
const spark = ([x, y, r]) => way([[x, y - 1.7 * r], [x + 0.4 * r, y - 0.4 * r], [x + 1.7 * r, y], [x + 0.4 * r, y + 0.4 * r], [x, y + 1.7 * r], [x - 0.4 * r, y + 0.4 * r], [x - 1.7 * r, y], [x - 0.4 * r, y - 0.4 * r]]);
const worldender = [
  glow("dawn", 60, 36, 44, "#7f9dff", 0.8), glow("dawn", 60, 27, 25, "#ffffff", 0.7),
  { part: "giant", d: way(OUTLINE), c: "#080a18" },
  giantPart("#222a5c", [24, 43], [43, 39], [47, 52], [28, 60], [12, 57]), giantPart("#131939", [12, 57], [28, 60], [25, 72], [9, 78]),
  giantPart("#181f45", [43, 39], [50, 34], [60, 52], [47, 52]), giantPart("#2f3a78", [50, 34], [51, 25], [56, 19], [60, 52]), giantPart("#1a214a", [56, 19], [64, 19], [60, 52]), giantPart("#0f1330", [64, 19], [69, 25], [70, 34], [60, 52]),
  giantPart("#111636", [70, 34], [77, 39], [73, 52], [60, 52]), giantPart("#181e44", [77, 39], [96, 43], [108, 57], [92, 60], [73, 52]), giantPart("#0d1129", [108, 57], [92, 60], [95, 72], [111, 78]),
  ...NIGHT.map((one) => ({ part: "giant", d: spark(one), c: "#dbe5ff" })),
  { part: "rim", d: `M${OUTLINE.map(([x, y]) => `${x} ${y}`).join("L")}`, c: "#6f8cff", w: 3.2, o: 0.45 },
  { part: "rim", d: `M${OUTLINE.map(([x, y]) => `${x} ${y}`).join("L")}`, c: RIM, w: 1.5 },
  glow("crack", 60, 72, 34, "#ff2450", 0.75),
  ...world(),
  { part: "crack", d: CRACKS, c: "#ff3d62", w: 1.6, o: 0.75 }, { part: "crack", d: CRACKS, c: "#ffe3e0" },
  ...reach.flatMap((one, j) => both(one, j === 1 ? HAND.slice(0, 3) : HAND, "hand", 0.62)),
];

export const GIANTS = [cairn, monolith, bastion, maelstrom, summit, worldender];
export const BODY = way(OUTLINE);

// The same pieces, k times as large about the middle, and a point that goes with them.
export const near = ([x, y], k) => [60 + (x - 60) * k, 58 + (y - 58) * k];
const nearWay = (d, k) => d.replace(/(-?[\d.]+) +(-?[\d.]+)/g, (_, x, y) => near([+x, +y], k).map(f).join(" "));
export const sized = (list, k) => list.map((one) => ({ ...one, ...(one.d && { d: nearWay(one.d, k) }), ...(one.w && { w: one.w * k }), ...(one.glow && { glow: [...near(one.glow, k), one.glow[2] * k] }) }));

// The picture of a rank. Pieces lie edge to edge, so each has a hairline of its own colour that closes the gaps.
let made = 0; // gradients need names of their own in the page
function halo([cx, cy, r], c, o) {
  const id = `giant-light-${(made += 1)}`, g = svgElement("radialGradient", { id, cx, cy, r, gradientUnits: "userSpaceOnUse" });
  for (const [offset, part] of [[0, 1], [0.3, 0.5], [0.62, 0.14], [1, 0]]) g.append(svgElement("stop", { offset, "stop-color": c, "stop-opacity": part * o }));
  return [g, svgElement("circle", { cx, cy, r, fill: `url(#${id})` })];
}
// Giants are drawn on a wider grid than an icon has room for. This puts all of them inside the ring, by the same measure, so
// that each stays larger than the one before.
export const FIT = [0.76, 0, 0, 0.76, 60 * 0.24, 60 - 58 * 0.76];
export const picture = (list) => () => {
  const whole = svgElement("g", { transform: `matrix(${FIT.join(" ")})` });
  whole.append(...drawn(list));
  return [whole];
};
export const giant = (rank) => picture(GIANTS[rank]);
const drawn = (list) => list.flatMap(({ d, c, w, o = 1, glow: light }) => {
  if (light) return halo(light, c, o);
  return [svgElement("path", w ? { d, fill: "none", stroke: c, "stroke-width": w, "stroke-opacity": o, "stroke-linejoin": "round", "stroke-linecap": "round" } : { d, fill: c, stroke: c, "stroke-width": 0.25 })];
});
