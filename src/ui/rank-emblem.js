// The pictures of the ranks: one flat shape each, in a lit and a shaded tone, with an optional ring that shows how far it is
// to the next rank. All drawn for this app from the paths and numbers here; nothing is fetched. The two tones are CSS
// variables chosen by data-rank ("stars-4", see "Rank colours" in app.css); a few top ranks have colours of their own here.
// data-m names the parts that rank-motion.js moves.

import { h } from "./dom.js";
import { svgElement } from "./svg-icon.js";
import { ore } from "./rank-ores.js";
import { giant } from "./rank-giants.js";
import { oceanIcon } from "./rank-ocean.js";
import { royaleIcon } from "./rank-royale.js";
import { piece } from "./rank-blocks.js";
import { FIT, TONES, bust, who } from "./rank-busts.js";
import { RANK_COUNT, rankName as nameFor, rankSet } from "../domain/rank-names.js";

const LIT = "rank-lit";
const SHADE = "rank-shade";
const path = (tone, d, more = {}) => svgElement("path", { class: tone, d, ...more });
const point = (radius, angle) => `${(60 + radius * Math.cos(angle)).toFixed(2)} ${(60 + radius * Math.sin(angle)).toFixed(2)}`;

// Two halves, left lit and right shaded.
const halves = (left, right) => () => [path(LIT, left), path(SHADE, right)];

// A star of n points cut into facets. The radii repeat over the points, so long and short rays can alternate.
export const star = (radii, inner, n) => () => {
  let [lit, shade] = ["", ""];
  for (let i = 0; i < n; i += 1) {
    const at = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const half = Math.PI / n;
    const tip = point(radii[i % radii.length], at);
    lit += `M60 60L${point(inner, at - half)}L${tip}Z`;
    shade += `M60 60L${tip}L${point(inner, at + half)}Z`;
  }
  return [path(LIT, lit), path(SHADE, shade)];
};

// A laurel: four leaves up each side.
const laurel = () => [-1, 1].flatMap((side) => [28, 60, 92, 124].map((degrees) => {
  const turn = 90 - side * degrees;
  const at = point(25, (turn * Math.PI) / 180);
  return path(side === -1 ? LIT : SHADE, "M-9.5 0Q0 -7 9.5 0Q0 7 -9.5 0Z", { transform: `translate(${at}) rotate(${turn - side * 62})` });
}));

// Apogee's own mark, on the larger grid it was drawn on.
export const MARK = "M755.3 706.2L822.1 706.2Q868.7 803.9 914.8 901.7L847.1 901.7Q801.7 803.9 755.3 706.2ZM428 706.2L494.5 706.2Q448.3 803.9 401.6 901.7L334 901.7Q381.2 803.9 428 706.2ZM627.8 324Q719.5 488.6 797.6 653.3L730.4 653.3Q680.1 553.7 627.1 454.1Q570.9 553.7 520 653.3L453 653.3Q530.6 488.6 627.8 324ZM267.8 663.2h22.9v53.8h-22.9zM300.7 622.2h33.5v129.4h-33.5zM344.2 590.6h39.1v184.4h-39.1zM393.3 664.1h467.4v31.4h-467.4zM870.7 590.1h39.1v184.1h-39.1zM920.1 621.8h33.2v129h-33.2zM963.3 663.1h22.8v53.4h-22.8z";
const logo = () => [path(SHADE, MARK, { transform: "translate(8.586 8.234) scale(0.082)" })];

// The size and weight are attributes too, for the canvas that draws the letter while it moves.
const letter = (text, tone, y = 78, size = 51) => {
  const element = svgElement("text", { class: `rank-numeral ${tone}`, x: 60, y, "text-anchor": "middle", "font-size": size, "font-weight": 600 });
  element.textContent = text;
  return element;
};
const numeral = (text, outlined = false) => () => [letter(text, outlined ? "rank-line" : LIT)];

let made = 0; // gradients need names of their own in the page
const next = () => (made += 1);

// ---- Shinobi: thrown blades, then the leader's hat ----
const kunai = (turn) => {
  const g = { transform: `rotate(${turn} 60 60)` };
  return [
    path(LIT, "M60 24L50 52L60 62Z", g),
    path(SHADE, "M60 24L70 52L60 62Z", g),
    path(LIT, "M57 60H60V80H57Z", g),
    path(SHADE, "M60 60H63V80H60Z", g),
    svgElement("circle", { class: "rank-line", cx: 60, cy: 87, r: 6, ...g }),
  ];
};
const shuriken = (R, v, n) => () => {
  const parts = star(R, v, n)();
  parts.push(svgElement("circle", { class: "rank-hole", cx: 60, cy: 60, r: 6 }));
  return parts;
};
const blade = (len, tone1, tone2, d) => [
  svgElement("path", { class: tone1, d: `M60 60C50 50 50 ${60 - len * 0.6} 60 ${60 - len}L60 60Z`, transform: `rotate(${d} 60 60)` }),
  svgElement("path", {
    class: tone2,
    d: `M60 60L60 ${60 - len}C62 ${60 - len * 0.62} 68 ${60 - len * 0.42} 78 ${60 - len * 0.3}C70 56 66 59 60 60Z`,
    transform: `rotate(${d} 60 60)`,
  }),
];
const hub = (r) => [
  svgElement("circle", { class: LIT, cx: 60, cy: 60, r }),
  svgElement("circle", { class: "rank-hole", cx: 60, cy: 60, r: r - 3.5 }),
  svgElement("circle", { class: SHADE, cx: 60, cy: 60, r: r - 6 }),
];
const windmill = () => [...[0, 90, 180, 270].flatMap((d) => blade(37, LIT, SHADE, d)), ...hub(11)];
const fuma = () => [
  ...[45, 135, 225, 315].flatMap((d) => blade(27, SHADE, SHADE, d)),
  ...[0, 90, 180, 270].flatMap((d) => blade(38, LIT, SHADE, d)),
  svgElement("circle", { cx: 60, cy: 60, r: 17, fill: "none", class: "rank-line" }),
  ...hub(10),
];
const kageHat = () => {
  const f = (d, fill, more = {}) => svgElement("path", { d, fill, ...more });
  const k = svgElement("text", {
    x: 60,
    y: 67,
    "text-anchor": "middle",
    "font-size": 17,
    "font-weight": 800,
    fill: "#fff",
    "font-family": "'Noto Serif CJK JP','Hiragino Mincho ProN','Yu Mincho',serif",
  });
  k.textContent = "影";
  return [
    f("M36 70L31 95Q45 90 60 96Q75 90 89 95L84 70Z", "#d8d3c8"),
    f("M60 70V96Q75 90 89 95L84 70Z", "#b9b3a6"),
    f("M60 27C50 44 36 60 21 71Q40 66 60 66Z", "#fbf8f0"),
    f("M60 27C70 44 84 60 99 71Q80 66 60 66Z", "#dcd6c8"),
    f("M21 71Q40 65 60 65Q80 65 99 71Q80 80 60 80Q40 80 21 71Z", "#e5142c"),
    f("M60 65Q80 65 99 71Q80 80 60 80Z", "#b30d22"),
    svgElement("circle", { cx: 60, cy: 28, r: 5, fill: "#e5142c" }),
    f("M60 45L74 61L60 77L46 61Z", "#c60f26", { stroke: "#fbf8f0", "stroke-width": 2.2 }),
    k,
  ];
};

// ---- Eight Gates: a wheel of eight gates, rank 1 has three open ----
const death = () => {
  const out = [svgElement("circle", { cx: 60, cy: 60, r: 38, fill: "#ff1f3d", "fill-opacity": 0.13 })];
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 4 + 0.05,
      b = a + Math.PI / 4 - 0.1;
    out.push(
      svgElement("path", {
        d: `M${point(17, a)}L${point(36, a)}L${point(36, b)}L${point(17, b)}Z`,
        fill: "#050304",
        stroke: "#ff2340",
        "stroke-width": 2.9,
        "stroke-linejoin": "round",
        "data-m": "seg",
      }),
    );
  }
  out.push(
    svgElement("circle", { cx: 60, cy: 60, r: 11.5, fill: "#050304", stroke: "#ff2340", "stroke-width": 2.6, "data-m": "core" }),
    svgElement("circle", { cx: 60, cy: 60, r: 4, fill: "#ff2340" }),
  );
  return out;
};
const gates = (open) => () => {
  const out = [];
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 4 + 0.05,
      b = a + Math.PI / 4 - 0.1;
    const d = `M${point(17, a)}L${point(36, a)}L${point(36, b)}L${point(17, b)}Z`;
    out.push(path(i < open ? (i % 2 ? SHADE : LIT) : "rank-shut", d, i < open ? { "data-m": "seg" } : {}));
  }
  out.push(svgElement("circle", { class: LIT, cx: 60, cy: 60, r: 4 + open / 2, "data-m": "core" }));
  return out;
};

// ---- Eyes: after the series' designs, drawn here ----
const disc = (r, more) => svgElement("circle", { cx: 60, cy: 60, r, ...more });
const INK = "#0c0507";
export const turn = (d, n, more = {}) => Array.from({ length: n }, (_, i) => svgElement("path", { d, transform: `rotate(${(i * 360) / n} 60 60)`, ...more }));
const radial = (stops) => {
  const id = "rank-art-" + next(),
    g = svgElement("radialGradient", { id, cx: 60, cy: 60, r: 36, gradientUnits: "userSpaceOnUse" });
  stops.forEach(([o, c]) => g.append(svgElement("stop", { offset: o, "stop-color": c })));
  return [g, `url(#${id})`];
};
export const iris = (stops, inner) => () => {
  const [g, f] = radial(stops);
  return [
    g,
    disc(35, { fill: f, stroke: INK, "stroke-width": 3.5 }),
    disc(36.9, { fill: "none", stroke: "var(--rank)", "stroke-opacity": 0.55, "stroke-width": 1.2 }),
    ...inner(),
    svgElement("ellipse", { cx: 47, cy: 44, rx: 6, ry: 3.4, fill: "#fff", "fill-opacity": 0.38, transform: "rotate(-40 47 44)" }),
  ];
};
export const RED = [
  [0, "#ff5a4f"],
  [0.55, "#e5142c"],
  [1, "#8d0418"],
];
export const TOMOE =
  "M60 35a6.2 6.2 0 1 1 0 12.4a6.2 6.2 0 0 1 0-12.4ZM53.8 41.2C53.6 32 61.5 27.500 73 30.5C66.500 31.5 63.500 34 64.500 37.500C62 35 57 36 53.800 41.2Z";
const tomoe = (n) =>
  iris(RED, () => [
    disc(19, { fill: "none", stroke: INK, "stroke-opacity": 0.6, "stroke-width": 1.6 }),
    disc(7.5, { fill: INK }),
    ...turn(TOMOE, n, { fill: INK, "data-m": "spin" }),
  ]);
export const PIN = "M60 60C50 54 46 40 56 27C58 40 70 44 76 45C72 52 67 58 60 60Z";
const mangekyo = iris(RED, () => [
  disc(27, { fill: "none", stroke: INK, "stroke-width": 2 }),
  ...turn(PIN, 3, { fill: INK, "data-m": "spin" }),
  disc(9, { fill: INK }),
  disc(3.2, { fill: "#e5142c" }),
]);
const eternal = iris(RED, () => [
  ...[0, 60, 120].map((d) =>
    svgElement("ellipse", {
      cx: 60,
      cy: 60,
      rx: 9,
      ry: 31,
      fill: "none",
      stroke: INK,
      "stroke-width": 3.6,
      transform: `rotate(${d} 60 60)`,
      "data-m": "counter",
    }),
  ),
  ...turn(PIN, 3, { fill: INK, "data-m": "spin" }),
  disc(10, { fill: INK }),
  disc(4, { fill: "#ff3347" }),
]);
const rinnegan = iris(
  [
    [0, "#e7defc"],
    [0.6, "#b39ce8"],
    [1, "#7257b8"],
  ],
  () => [...[8.5, 17, 26].map((r) => disc(r, { fill: "none", stroke: "#2a1650", "stroke-width": 2, "data-m": "ripple" })), disc(3.5, { fill: "#1c0d38" })],
);

// ---- Jutsu: a letter on an open scroll ----
const scroll = (s) => () => [
  path(SHADE, "M32 27H88V33H32ZM32 87H88V93H32Z"),
  path(LIT, "M26 25H32V35H26ZM88 25H94V35H88ZM26 85H32V95H26ZM88 85H94V95H88Z"),
  letter(s, LIT, 75, 43),
];

const sScroll = () => [
  svgElement("path", { d: "M32 26H88V34H32ZM32 86H88V94H32Z", fill: "#d31f33" }),
  svgElement("path", { d: "M25 24H32V36H25ZM88 24H95V36H88ZM25 84H32V96H25ZM88 84H95V96H88Z", fill: "#ffd34d" }),
  (() => {
    const t = letter("S", "", 77, 48);
    t.removeAttribute("class");
    t.setAttribute("fill", "#ffd34d");
    t.setAttribute("font-weight", 800);
    return t;
  })(),
];
// ---- Tailed Beasts: that many tails ----
// One tail as a tapered curve. a: where it leaves the core, in degrees from straight up. grow: 0 to 1. amp, phase: the wave that runs along it.
export function tailPath(a, w, grow = 1, amp = 0, phase = 0, side = a < 0 ? -1 : 1) {
  const N = 16,
    len = 61 * grow * (1 - 0.0012 * Math.abs(a)),
    L = [],
    R = [];
  let x = 60,
    y = 86;
  for (let j = 0; j <= N; j++) {
    const s = j / N,
      h =
        ((a * Math.PI) / 180) * (1.32 - 1.05 * s) +
        side * (2 * s ** 2.4 - 0.55 * Math.sin(s * 3.1416)) * (0.75 + 0.25 * Math.min(1, Math.abs(a) / 40)) +
        amp * (0.15 + s) * Math.sin(phase - s * 3.6);
    const r = w * (0.3 * (1 - s) + 1.95 * s ** 1.25 * (1 - s) ** 0.8);
    L.push([x - Math.cos(h) * r, y - Math.sin(h) * r]);
    R.push([x + Math.cos(h) * r, y + Math.sin(h) * r]);
    x += (Math.sin(h) * len) / N;
    y -= (Math.cos(h) * len) / N;
  }
  const pts = [...L, ...R.reverse()],
    f = (v) => v.toFixed(2);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let j = 1; j < pts.length - 1; j++) {
    const [p, q] = [pts[j], pts[j + 1]];
    d += j === N ? `L${f(p[0])} ${f(p[1])}` : `Q${f(p[0])} ${f(p[1])} ${f((p[0] + q[0]) / 2)} ${f((p[1] + q[1]) / 2)}`;
  }
  return d + "Z";
}
const grad = (cx, cy, r, stops) => {
  const id = "rank-art-" + next(),
    g = svgElement("radialGradient", { id, cx, cy, r, gradientUnits: "userSpaceOnUse" });
  stops.forEach(([o, c]) => g.append(svgElement("stop", { offset: o, "stop-color": c })));
  return [g, `url(#${id})`];
};
const tails = (n, dark) => () => {
  const spread = n === 1 ? 0 : Math.min(150, 48 + n * 12.5),
    w = n === 1 ? 9.5 : n < 4 ? 8.8 : n < 6 ? 8 : n < 8 ? 7 : 6.3;
  const L = "var(--rank)",
    D = "var(--rank-deep)",
    [g1, f1] = dark
      ? grad(60, 86, 64, [
          [0, "#1a040a"],
          [0.35, "#5e0a18"],
          [0.68, "#f0263a"],
          [1, "#ffd0b4"],
        ])
      : grad(60, 86, 62, [
          [0, D],
          [0.3, D],
          [0.85, L],
          [1, "#fff"],
        ]),
    [g2, f2] = dark
      ? grad(60, 86, 64, [
          [0, "#0a0307"],
          [0.5, "#33060f"],
          [1, "#b3142c"],
        ])
      : grad(60, 86, 66, [
          [0, D],
          [0.75, D],
          [1, L],
        ]);
  // the back row first, then the front row over it; the middle ones on top
  const all = Array.from({ length: n }, (_, i) => ({ i, a: n === 1 ? 14 : -spread / 2 + (i * spread) / (n - 1) })),
    back = n > 4 ? all.filter((x) => x.i % 2) : [],
    front = all.filter((x) => !back.includes(x)).sort((p, q) => Math.abs(q.a) - Math.abs(p.a));
  const one = (x, f) =>
    svgElement("path", {
      d: tailPath(x.a, w),
      fill: f,
      stroke: dark ? "#ff3b50" : "#0b0b0c",
      "stroke-width": dark ? 0.8 : 0.9,
      "stroke-opacity": dark ? 0.9 : 0.5,
      "stroke-linejoin": "round",
      "data-m": "tail",
      "data-a": x.a,
      "data-w": w,
    });
  const [g3, f3] = grad(
    58,
    83,
    9,
    dark
      ? [
          [0, "#ffd9cf"],
          [0.3, "#ff3b50"],
          [1, "#5a0714"],
        ]
      : [
          [0, "#fff"],
          [0.35, L],
          [1, D],
        ],
  );
  const [g4, f4] = grad(60, 62, 36, [
    [0, "#ff2340"],
    [1, "#ff2340"],
  ]);
  g4.lastChild.setAttribute("stop-opacity", 0);
  g4.firstChild.setAttribute("stop-opacity", 0.42);
  return [
    g1,
    g2,
    g3,
    ...(dark ? [g4, svgElement("circle", { cx: 60, cy: 62, r: 36, fill: f4 })] : []),
    ...back.map((x) => one(x, f2)),
    ...front.map((x) => one(x, f1)),
    svgElement("circle", { cx: 60, cy: 86, r: dark ? 7.5 : 5.5, fill: f3, "data-m": "core" }),
    ...(dark
      ? [
          svgElement("circle", { cx: 60, cy: 86, r: 4.6, fill: "none", stroke: "#1b0208", "stroke-width": 1 }),
          svgElement("circle", { cx: 60, cy: 86, r: 1.9, fill: "#1b0208" }),
        ]
      : []),
  ];
};

// ---- Threat Level ----
const human = () => [
  svgElement("circle", { class: LIT, cx: 60, cy: 43, r: 12 }),
  path(LIT, "M60 60C45 60 36 72 36 90H60Z"),
  path(SHADE, "M60 60C75 60 84 72 84 90H60Z"),
];
const wolf = halves("M34 27L50 45L60 44V93L49 81L33 61L39 50ZM44 58L54 63L52 68Z", "M86 27L70 45L60 44V93L71 81L87 61L81 50ZM76 58L66 63L68 68Z");
const claws = () => [
  path(LIT, "M39 27C47 46 46 70 31 89C37 67 38 49 39 27Z"),
  path(SHADE, "M62 25C72 48 69 73 52 95C60 71 61 49 62 25Z"),
  path(LIT, "M85 29C92 47 90 68 77 85C83 66 85 49 85 29Z"),
];
const horns = halves("M26 27C27 50 37 58 52 60C42 51 36 42 26 27ZM60 57L44 72L60 94Z", "M94 27C93 50 83 58 68 60C78 51 84 42 94 27ZM60 57L76 72L60 94Z");
const wings = halves(
  "M56 40L24 28L31 52L42 49L39 66L49 62L51 77L56 70ZM60 34L55 46V84L60 94Z",
  "M64 40L96 28L89 52L78 49L81 66L71 62L69 77L64 70ZM60 34L65 46V84L60 94Z",
);
const god = () => [
  ...star([38, 23], 15, 12)().map((p, i) => {
    p.removeAttribute("class");
    p.setAttribute("fill", i ? "#d99a12" : "#ffe79a");
    return p;
  }),
  svgElement("circle", { class: "rank-hole", cx: 60, cy: 60, r: 11 }),
  svgElement("circle", { cx: 60, cy: 60, r: 6, fill: "#fff6d0" }),
];

// A black hole: light bent round it, the thin ring at its edge, and the disk in front.
const across = (stops) => {
  const id = "rank-art-" + next(),
    g = svgElement("linearGradient", { id, x1: 20, y1: 0, x2: 100, y2: 0, gradientUnits: "userSpaceOnUse" });
  stops.forEach(([o, c, a = 1]) => g.append(svgElement("stop", { offset: o, "stop-color": c, "stop-opacity": a })));
  return [g, `url(#${id})`];
};
const hole = () => {
  const [g1, f1] = grad(60, 60, 33, [
      [0.6, "#fff2d8"],
      [0.68, "#ffc27a"],
      [0.82, "#f0752a"],
      [1, "#f0752a"],
    ]),
    [g2, f2] = across([
      [0, "#ffb35c"],
      [0.12, "#fff6e4"],
      [0.4, "#ffd08a"],
      [0.72, "#ff8f3a"],
      [1, "#c2410f"],
    ]),
    [g3, f3] = across([
      [0, "#ff9a48"],
      [0.5, "#d4591c"],
      [1, "#8f2b0c"],
    ]);
  g1.lastChild.setAttribute("stop-opacity", 0);
  g1.children[2].setAttribute("stop-opacity", 0.55);
  const tilt = { transform: "rotate(-15 60 60)" },
    arc = (rx, ry, o, w) =>
      svgElement("path", {
        d: `M${60 - rx} 60A${rx} ${ry} 0 0 0 ${60 + rx} 60`,
        fill: "none",
        stroke: "#8a2f0c",
        "stroke-opacity": o,
        "stroke-width": w,
        ...tilt,
        "data-m": "disk",
      });
  return [
    g1,
    g2,
    g3,
    svgElement("path", { d: "M19 60A41 11 0 0 1 101 60A41 3 0 0 0 19 60Z", fill: f3, ...tilt, "data-m": "disk" }),
    svgElement("circle", { cx: 60, cy: 60, r: 33, fill: f1, "data-m": "halo" }),
    svgElement("circle", { cx: 60, cy: 60, r: 20, fill: "#040204", "data-m": "void" }),
    svgElement("circle", { cx: 60, cy: 60, r: 19.8, fill: "none", stroke: "#fff2d8", "stroke-width": 1.5, "data-m": "ring" }),
    svgElement("path", { d: "M19 60A41 13.5 0 0 0 101 60A41 3.6 0 0 1 19 60Z", fill: f2, ...tilt, "data-m": "disk" }),
    arc(37, 10.6, 0.4, 0.8),
    arc(33.5, 8, 0.3, 0.7),
  ];
};

// ---- Meme: a bust without a face ----
const person = (i) => () => {
  const g = svgElement("g", { transform: `translate(${FIT.x} ${FIT.y}) scale(${FIT.s})`, "data-m": "bust" });
  g.append(...bust(i).map(({ d, tone, line, o = 1, dy = 0 }) => svgElement("path", { d, transform: `translate(0 ${dy})`, opacity: o, ...(line ? { fill: "none", stroke: TONES[i][tone], "stroke-width": line } : { fill: TONES[i][tone] }) })));
  return [g];
};

const PICTURES = {
  ascension: [
    halves("M60 60L41 34H60ZM60 60L41 86H60Z", "M60 60L79 34H60ZM60 60L79 86H60Z"),
    halves("M60 26L53.5 38V74H60ZM47 76H60V80H47ZM57.5 82H60V94H57.5Z", "M60 26L66.5 38V74H60ZM73 76H60V80H73ZM62.5 82H60V94H62.5Z"),
    laurel,
    halves("M68 27L42 64H58Z", "M78 55L52 93L62 55Z"),
    halves("M60 30L28 86H60Z", "M60 30L92 86H60Z"),
    logo,
  ],
  stars: [
    star([15], 4, 4),
    halves("M64 24C61 38 52 42 50 53C47 51 46 47 46 43C41 51 39 60 39 70A21 21 0 0 0 60 91Z", "M64 24C66 42 81 51 81 70A21 21 0 0 1 60 91Z"),
    star([33], 13.5, 5),
    star([36, 21], 10, 8),
    star([38, 24, 31, 24], 16, 16),
    hole,
  ],
  giants: [0, 1, 2, 3, 4, 5].map(giant),
  ocean: [0, 1, 2, 3, 4, 5].map(oceanIcon),
  royale: [0, 1, 2, 3, 4, 5].map(royaleIcon),
  grades: [numeral("4"), numeral("3"), numeral("2"), numeral("1", true), numeral("1"), star([36], 19, 4)],
  threat: [human, wolf, claws, horns, wings, god],
  shinobi: [() => kunai(0), () => [...kunai(-40), ...kunai(40)], shuriken([38], 11, 3), windmill, fuma, kageHat],
  gates: [...[3, 4, 5, 6, 7].map(gates), death],
  eyes: [tomoe(1), tomoe(2), tomoe(3), mangekyo, eternal, rinnegan],
  jutsu: [...["E", "D", "C", "B", "A"].map(scroll), sScroll],
  beasts: [...[1, 3, 5, 7, 9].map((n) => tails(n)), tails(10, true)],
  minecraft: [0, 1, 2, 3, 4, 5].map(piece),
  ores: [0, 1, 2, 3, 4, 5].map(ore),
  meme: [0, 1, 2, 3, 4, 5].map(person),
};

// The shaded tone and ring of the top rank in these sets. In the others it keeps its own colours.
const SPECTRAL = ["ascension", "grades"];
const SPECTRUM = [[0, "#ffd27a"], [0.35, "#ff8fc4"], [0.7, "#a88bff"], [1, "#62d0ff"]];

function gradient(id, box, stops) {
  const element = svgElement("linearGradient", { id, gradientUnits: "userSpaceOnUse", ...box });
  element.append(...stops);
  return element;
}
const spectrum = () => SPECTRUM.map(([offset, color]) => svgElement("stop", { offset, "stop-color": color }));

// setId: a rank name set. rank: 1 to RANK_COUNT. progress: 0 to 1 draws the ring, null leaves it out. Decoration: the
// rank's name always stands beside it as text.
export function rankEmblem(setId, rank, { progress = null, className = "" } = {}) {
  const { id: set } = rankSet(setId);
  const top = rank === RANK_COUNT && SPECTRAL.includes(set);
  const own = `rank-${next()}`;
  const svg = svgElement("svg", { class: `rank-emblem ${className}`.trim(), "data-rank": `${set}-${rank}`, viewBox: progress === null ? "22 22 76 76" : "0 0 120 120", "aria-hidden": "true", focusable: "false" });
  const parts = PICTURES[set][rank - 1]();
  const defs = svgElement("defs", {});
  if (top) {
    const box = PICTURES[set][rank - 1] === logo ? { x1: 300, y1: 330, x2: 950, y2: 900 } : { x1: 30, y1: 30, x2: 90, y2: 90 };
    defs.append(gradient(own, box, spectrum()));
    for (const part of parts) if (part.classList.contains(SHADE)) { part.classList.remove(SHADE); part.setAttribute("fill", `url(#${own})`); }
  }
  if (progress !== null) {
    const length = 2 * Math.PI * 54;
    defs.append(gradient(`${own}-ring`, { x1: 6, y1: 6, x2: 114, y2: 114 }, top ? spectrum() : [svgElement("stop", { class: "rank-stop-shade", offset: 0 }), svgElement("stop", { class: "rank-stop-lit", offset: 1 })]));
    const ring = { cx: 60, cy: 60, r: 54, fill: "none", "stroke-width": 4 };
    svg.append(svgElement("circle", { class: "rank-track", ...ring }),
      svgElement("circle", { class: "rank-ring", ...ring, stroke: `url(#${own}-ring)`, "stroke-linecap": "round", transform: "rotate(-90 60 60)", "stroke-dasharray": `${(Math.min(1, Math.max(0, progress)) * length).toFixed(1)} ${length.toFixed(1)}`, opacity: progress > 0 ? 1 : 0 }));
  }
  svg.prepend(defs);
  const art = svgElement("g", { class: "rank-art" });
  art.append(...parts);
  svg.append(art);
  return svg;
}

// A rank's name, by the same standards as its picture.
export const rankName = (setId, rank) => nameFor(setId, rank, who());

// A rank's two colours, lit and deep, as app.css has them. host: an element on the page.
export function rankColours(host, setId, rank) {
  const probe = h("i", { hidden: true, "data-rank": `${setId}-${rank}` });
  host.append(probe);
  const style = getComputedStyle(probe);
  const colours = ["--rank", "--rank-deep"].map((name) => style.getPropertyValue(name).trim());
  probe.remove();
  return colours;
}

// The same picture with its ring in a box that rank-motion.js can play on: it lays its light over and under the picture.
export const rankStage = (setId, rank, progress) => h("div", { class: "rank-stage" }, rankEmblem(setId, rank, { progress }));
