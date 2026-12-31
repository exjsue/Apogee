// The Meme ranks are busts without faces, each made of the numbers here, so that one can turn into the next. All drawn for this
// app; none is a real person. A bust is a list of layers, back to front, each an outline (d) and a tone: h light, l lit, s shaded,
// k dark, d darkest. The icon and the rank-up scenes both draw these layers.

// Colours of each rank, by tone.
export const TONES = [
  { h: "#aab39a", l: "#8b9579", s: "#5f6852", k: "#454d3b", d: "#30372a" },
  { h: "#e3b98f", l: "#c4926a", s: "#8d6145", k: "#704a37", d: "#4b3025" },
  { h: "#b4d3f5", l: "#7fa9dc", s: "#4c73ab", k: "#325285", d: "#20385f" },
  { h: "#b5f2dc", l: "#62d3ae", s: "#2c937a", k: "#1b665a", d: "#11473f" },
  { h: "#ead6ff", l: "#b98cff", s: "#7549cf", k: "#4c2b98", d: "#301a69" },
  { h: "#fff6d6", l: "#ffd667", s: "#d8952a", k: "#99600f", d: "#66390b" },
];

// The numbers of one bust. top, chin: the ends of the head. temple, cheek, jaw, tip: half its width at four heights; jawY is where
// the jaw turns. soft: how round its corners are. neck, sw, sy, trap: neck, shoulders and the slope between them. dx, dy: how the head hangs.
const base = { top: 31, chin: 67, temple: 14, cheek: 15, jaw: 11.5, tip: 5, jawY: 58, soft: 5, neck: 6.5, sw: 25, sy: 82, trap: 77, dy: 0, hollow: 0 };
const MEN = [
  { ...base, temple: 13, cheek: 14, jaw: 9.5, tip: 3.6, chin: 65, jawY: 56, soft: 6, neck: 5, sw: 19, sy: 88, trap: 82, dy: 7 },
  { ...base, temple: 13.5, cheek: 15, jaw: 11, tip: 5, chin: 66, jawY: 57.5, soft: 6, neck: 5.6, sw: 22, sy: 85, trap: 79, dy: 3 },
  { ...base, neck: 6.8, sw: 25.5, sy: 82, trap: 77 },
  { ...base, jaw: 12.6, tip: 6, jawY: 58.5, soft: 3.4, neck: 8, sw: 29, sy: 80, trap: 75, hollow: 0.35 },
  { ...base, cheek: 15.2, jaw: 12.9, tip: 5.8, jawY: 60, chin: 69.5, soft: 2, neck: 9.8, sw: 33, sy: 78.5, trap: 73, hollow: 0.75, dy: -1 },
  { ...base, cheek: 15.6, jaw: 13.4, tip: 6, jawY: 61, chin: 71.5, soft: 1, neck: 11.4, sw: 36, sy: 77, trap: 71.5, hollow: 1, dy: -1.5 },
];
const lady = { ...base, temple: 13, cheek: 13.8, jaw: 10.4, tip: 3.6, jawY: 57.5, neck: 4.8, sw: 21, sy: 83, trap: 79 };
const WOMEN = [
  { ...lady, jaw: 9, chin: 65, jawY: 56, soft: 6, neck: 4.4, sw: 17.5, sy: 89, trap: 84, dy: 7 },
  { ...lady, jaw: 9.8, chin: 66, soft: 6, sw: 19, sy: 86, trap: 81, dy: 3 },
  { ...lady },
  { ...lady, soft: 4, sw: 22, sy: 82, trap: 78, hollow: 0.3 },
  { ...lady, cheek: 14.2, jaw: 10.8, tip: 3.4, soft: 3, sw: 23, sy: 81, trap: 77.5, hollow: 0.6, dy: -1 },
  { ...lady, cheek: 14.6, jaw: 11.2, tip: 3.4, chin: 69, soft: 2, sw: 24, sy: 80, trap: 77, hollow: 0.9, dy: -1.5 },
];
export const BUSTS = { men: MEN, women: WOMEN };

// Hair and what is worn, as outlines round a head whose top is at 31. back: behind the head; front: over it; shine: its lit part.
const HAIR = {
  men: [
    { back: "M60 22C42 22 36 36 36 50C36 64 41 72 46 78H74C79 72 84 64 84 50C84 36 78 22 60 22Z", front: "M46 44C47 34 53 30 60 30C67 30 73 34 74 44C71 41 70 45 67 42C65 46 62 41 59 45C56 41 54 46 51 42C49 45 48 42 46 44Z", hood: true },
    { front: "M44 55C41 45 42 37 46 31L43.500 25.500L51 28C54 26.500 57 26 60 26L64.500 21L66.500 26.500L75 25L74 31C78 37 78.500 46 76 55L73.500 52L73 45L69.500 49L66 42.500L61.500 48.500L57.500 42L52.500 49L49 43.500L46.500 53Z", shine: "M47 43C47 35 51 31 58 30C53 33 51 37 50.500 43Z", glasses: true },
    { front: "M42.500 51.500C39 36 46 26 60 26C74 26 81 36 77.500 51.500H73.500L73 45.500H47L46.500 51.500Z", shine: "M46.500 41.500C47 34 51 30 58 29C53 32 51 36 50.500 41.500Z" },
    { front: "M45.500 50C43 41 43 34 47 30C49 26 54 25 58 25.500C63 23 70 25 73 29C77 33 77 42 74.500 50L72.700 43L70 39L67 42L64 38L60.500 42L57 38L53.500 42L50 39L47.500 43Z", shine: "M47 38C47 31 52 28 58 28C53 30 51 34 51 37.500Z" },
    { front: "M45.500 50C44 44 43.500 38 45 33C46 26 53 20.500 62 20.500C72 20 78 26 77 34C77 40 76 45 74.500 50L72.800 42C71 37 68 35 63 35.500C57 36 51 36 48.500 40Z", shine: "M47.500 35C49 28 55 24 64 24C57 26 53 29 52 35.500Z" },
    { back: "M60 17L48 19L39 26L34.500 37L37 43L31.500 50L34.500 54L29 62L33 66L27 74L31 77L25 86L34 85L33 91L60 88L87 91L86 85L95 86L89 77L93 74L87 66L91 62L85.500 54L88.500 50L83 43L85.500 37L81 26L72 19Z", front: "M43 70L41.500 46L45 31L52 24L60 22L68 24L75 31L78.500 46L77 70L74.500 54L71.500 47L73 53L67 44.500L55 33.500L52 40L48.500 45.500L46.300 50L45.300 58Z", shine: "M46.500 42L49 32L55 26.500L52 34L50.500 45Z" },
  ],
  women: [
    { back: "M60 22C42 22 36 36 36 50C36 64 41 72 46 78H74C79 72 84 64 84 50C84 36 78 22 60 22Z", front: "M44 66C44 40 48 30 60 30C72 30 76 40 76 66L72 62C72 50 70 42 62 36C54 41 49 48 48 63Z", hood: true },
    { back: "M60 13C66 13 69 17 69 21C69 26 65 29 60 29C55 29 51 26 51 21C51 17 54 13 60 13Z", front: "M45 55C43 36 49 27 60 27C71 27 77 36 75 55L72.500 47C70 45 68 41 66 38C61 43 52 43 48 46Z", shine: "M48 41C49 34 53 31 59 30C55 33 53 37 52.500 41.500Z", glasses: true },
    { back: "M60 26C45 26 42 37 42 50V74H78V50C78 37 75 26 60 26Z", front: "M44.500 60C42 37 47 27 60 27C73 27 78 37 75.500 60C74 50 71 42 60 34C49 42 46 50 44.500 60Z", shine: "M47 43C48 35 52 31 58 30C53 34 51 38 50.500 42Z" },
    { back: "M60 25C44 25 40 37 41 50C41 62 38 72 39 82H81C82 72 79 62 79 50C80 37 76 25 60 25Z", front: "M44.500 58C41 36 47 25.500 61 25.500C74 25.500 79 37 75.500 58C74 48 70 41 54 33C50 41 46 48 44.500 58Z", shine: "M46.500 42C47 34 50 31 54 29.500C51 33 50 37 49.500 41Z" },
    { back: "M60 23C44 22 38 35 40 48C41 58 34 64 36 74C37 81 33 89 35 97H85C87 89 83 81 84 74C86 64 79 58 80 48C82 35 76 22 60 23Z", front: "M44.500 60C39 36 46 23.500 62 24C76 24.500 80 38 75.500 60C75 48 70 42 52 32.500C49 41 47 48 44.500 60Z", shine: "M45.500 43C45 34 48 30 52 28C49.500 33 49 38 48.500 42Z" },
    { back: "M60 20C42 18 34 32 37 46C39 56 30 61 32 72C33 80 27 89 30 97.500H90C93 89 87 80 88 72C90 61 81 56 83 46C86 32 78 18 60 20Z", front: "M44.500 62C36 38 43 20 63 21C79 21.500 83 38 75.500 62C76 48 71 41 50 32C48 41 47 50 44.500 62Z", shine: "M43.500 44C42 34 46 28 52 25.500C48 32 47.500 38 47 44Z" },
  ],
};
export const hair = (i, who) => HAIR[who][i];
export const GLASSES = "M46.500 47.500h11v5.500a3 3 0 0 1 -3 3h-5a3 3 0 0 1 -3 -3zM62.500 47.500h11v5.500a3 3 0 0 1 -3 3h-5a3 3 0 0 1 -3 -3zM57.500 49h5";
export const HOOD = "M60 21C41 21 35 35 35 50C35 65 41 73 47 80L52 75C46 68 43 60 43.500 50C44 38 50 30 60 30C70 30 76 38 76.500 50C77 60 74 68 68 75L73 80C79 73 85 65 85 50C85 35 79 21 60 21Z";

// Whose busts are drawn: "men" or "women", the standards that Rankings already uses.
let whose = "men";
export const standFor = (who) => { whose = BUSTS[who] ? who : "men"; };
export const who = () => whose;
// A bust is drawn on a taller grid than an icon has room for. This puts it in.
export const FIT = { s: 0.87, x: 7.8, y: 12.7 };

const f = (v) => v.toFixed(2);
// A closed outline through these points, its corners rounded by r.
export function rounded(points, r) {
  const n = points.length;
  let d = "";
  points.forEach(([x, y, own = r], j) => {
    const [a, b] = [points[(j + n - 1) % n], points[(j + 1) % n]].map(([px, py]) => {
      const l = Math.hypot(px - x, py - y) || 1, k = Math.min(own, l / 2) / l;
      return `${f(x + (px - x) * k)} ${f(y + (py - y) * k)}`;
    });
    d += `${j ? "L" : "M"}${a}Q${f(x)} ${f(y)} ${b}`;
  });
  return `${d}Z`;
}

const right = (p) => [[60 + p.temple, 38, 6], [60 + p.cheek, 49, 4], [60 + p.jaw, p.jawY], [60 + p.tip, p.chin]];
// Where the light ends on a face: down the forehead, out along the nose, back in at the mouth.
const ridge = (p) => [[60, p.chin, 0], [60.500, 62, 0], [59, 60, 0], [60.500, 57.500, 0], [56.800, 55.500, 0], [59.500, 46, 0], [61.500, 43, 0], [60, p.top, 0]];

// The head on its own axis; the caller moves it by dy.
export function headOf(p) {
  const side = right(p), left = side.map(([x, ...rest]) => [120 - x, ...rest]).reverse();
  const out = [
    { part: "face", tone: "l", d: rounded([[60 + p.temple * 0.8, p.top, 6], ...side, ...left, [60 - p.temple * 0.8, p.top, 6]], p.soft) },
    { part: "face", tone: "s", d: rounded([[60 + p.temple * 0.8, p.top, 6], ...side, ...ridge(p)], p.soft) },
  ];
  if (p.hollow > 0) out.push({ part: "face", tone: "s", o: p.hollow * 0.55, d: rounded([[60 - p.cheek + 0.6, 51.500, 0], [60 - p.tip - 1.5, 58.500, 0], [60 - p.tip, p.chin - 1, 0], [60 - p.jaw + 0.3, p.jawY, 0]], 0) });
  return out;
}
export function bodyOf(p) {
  const at = p.trap - 6;
  const outer = (s) => [[60 + s * p.neck, at - 6, 0], [60 + s * p.neck, at, 3], [60 + s * (p.neck + 3.500), p.trap - 1, 3], [60 + s * p.sw * 0.8, p.sy - 2.500, 5], [60 + s * p.sw, p.sy + 3, 5], [60 + s * (p.sw + 0.6), 96, 2]];
  const shirt = (s) => [[60, p.trap + 7, 0], [60 + s * (p.neck + 3), p.trap - 1.4, 0], [60 + s * p.sw * 0.8, p.sy - 2.500, 5], [60 + s * p.sw, p.sy + 3, 5], [60 + s * (p.sw + 0.6), 96, 2], [60, 96, 0]];
  return [
    { part: "neck", tone: "s", d: rounded([...outer(1), ...outer(-1).reverse()], 2) },
    { part: "neck", tone: "k", d: rounded([[60 - p.neck, at - 6, 0], [60 + p.neck, at - 6, 0], [60 + p.neck, at + 3, 0], [60, at + 7, 0], [60 - p.neck, at - 1, 0]], 0) },
    { part: "shirt", tone: "k", d: rounded(shirt(-1), 1) },
    { part: "shirt", tone: "d", d: rounded(shirt(1), 1) },
  ];
}
export function bust(i, p = BUSTS[whose][i]) {
  const { back, front, shine, hood, glasses, tone = "d", lit = "k" } = hair(i, whose);
  const move = (all) => all.map((one) => ({ ...one, dy: p.dy }));
  return [
    ...(back ? move([{ part: "back", tone: hood ? "k" : tone, d: back }]) : []),
    ...bodyOf(p),
    ...move([
      ...headOf(p),
      ...(glasses ? [{ part: "glasses", tone: "d", line: 1.9, d: GLASSES }] : []),
      { part: "hair", tone, d: front },
      ...(shine ? [{ part: "hair", tone: lit, d: shine }] : []),
      ...(hood ? [{ part: "hood", tone: "s", d: HOOD }] : []),
    ]),
  ];
}
