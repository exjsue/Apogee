// The Minecraft ore ranks: blocks seen from a corner, each of 8 by 8 squares a side. All drawn for this app from the patterns
// here; no picture of the game is used. The icon and the rank-up scenes draw the same squares.
import { svgElement } from "./svg-icon.js";

const N = 8; // squares along a side
const HALF = 32, // half the width of a block
  TOP = 18.400, // half the height of its upper side
  TALL = 36.800,
  MID = [60, 60]; // where the three sides meet is a little above the middle
export const CORNER = [MID[0], MID[1] - TALL / 2 + TOP - 0.500]; // the corner nearest to the eye
// Three sides: where each starts and its two directions, one square long.
export const SIDES = {
  top: { o: [CORNER[0], CORNER[1] - 2 * TOP], u: [HALF / N, TOP / N], v: [-HALF / N, TOP / N] },
  left: { o: [CORNER[0] - HALF, CORNER[1] - TOP], u: [HALF / N, TOP / N], v: [0, TALL / N] },
  right: { o: CORNER, u: [HALF / N, -TOP / N], v: [0, TALL / N] },
};
const LIGHT = { top: 0, left: 1, right: 2 };

// Letters name colours, each in three lights: top, left, right.
const STONE = { a: ["#a3a8b0", "#7d828b", "#565a63"], b: ["#8f949d", "#6c717a", "#494d55"] };
const RANKS = [
  { a: ["#dcb377", "#8a6238", "#5f4124"], b: ["#b98a4f", "#70502c", "#4b331b"], c: ["#8a6238", "#59401f", "#3a2814"] },
  { ...STONE, g: ["#3b3f48", "#25282f", "#17191e"], h: ["#5b606b", "#3a3e47", "#25282f"] },
  { ...STONE, g: ["#ff4a3d", "#e01e1e", "#a30f16"], h: ["#ffa08c", "#ff5a4a", "#d8262a"] },
  { ...STONE, g: ["#3fe58a", "#17bd62", "#0c8545"], h: ["#c3ffd9", "#6ff3a8", "#2ecb78"] },
  { a: ["#4a3672", "#2f2150", "#1d1434"], b: ["#3a2a5c", "#241840", "#150e28"], g: ["#8f6be0", "#6a48b8", "#472f82"], h: ["#c9b0ff", "#9a78ec", "#6a48b8"] },
  { a: ["#c6ccd6", "#8c93a0", "#5b616d"], b: ["#8b929e", "#5d636f", "#3a3f49"], c: ["#4d525d", "#2c3038", "#1a1d23"], g: ["#ffffff", "#dfe6f2", "#a9b3c4"] },
];
// Few, large marks: the pattern has to read at the size of a thumb nail.
const ORE = {
  top: ["aaaaabaa", "aahgaaaa", "aagggaba", "aaagaaaa", "abaaahga", "aaaaaggg", "aahgaaga", "aaggaaaa"],
  left: ["aaaaaaba", "ahgaaaaa", "agggaaaa", "aaggaahg", "baaaaagg", "aaahgaaa", "abagggaa", "aaaagaab"],
  right: ["abaaaaaa", "aaaahgaa", "aaaagggb", "ahgaaaga", "agggaaaa", "aagaaaaa", "aaaaahga", "baaaaagg"],
};
const PATTERNS = [
  {
    top: ["cccccccc", "caaaaaac", "cabbbbac", "cabaabac", "cabaabac", "cabbbbac", "caaaaaac", "cccccccc"],
    left: ["abaacaba", "abaacaba", "abcacaba", "abcaaaba", "aacaabaa", "caaaabca", "cabaabca", "cabaacca"],
    right: ["abacaaba", "abacaaba", "aaacabba", "acaaabaa", "acabaaca", "ababaaca", "abaacaba", "abaacaba"],
  },
  ORE, ORE, ORE,
  {
    top: ["aabbaaaa", "abbaagha", "aaaabaaa", "bbaaabba", "aghaaaab", "aabbaaaa", "aaaabbaa", "baaaaaab"],
    left: ["aaabbaaa", "ghaaabba", "abbaaaaa", "aaaaghaa", "bbaaabba", "aabbaaaa", "aaaaaagh", "abbaaaab"],
    right: ["abbaaaaa", "aaaabbaa", "aghaaaab", "aaabbaaa", "baaaagha", "abbaaaaa", "aaaabbaa", "ghaaaaab"],
  },
  {
    top: ["aabbbaac", "aagbbaaa", "bbaaaabb", "bccaaabg", "aaaabbaa", "abbaccaa", "agbaaaab", "aaaabbaa"],
    left: ["bbaaabbb", "bbaaacca", "aaccbbga", "gacbbbaa", "bbaaaacc", "bbbaabcc", "acccabba", "aaccaagb"],
    right: ["bbbaaccc", "agbbaacc", "aabbccaa", "ccaabbba", "ccbaagba", "aabbaacc", "bbbbccca", "aacccaab"],
  },
];

// All squares of a block: side, i and j on it, x, y of the middle, its colour, and whether it is part of what the ore holds.
export const cells = (rank) => Object.keys(SIDES).flatMap((side) => PATTERNS[rank][side].flatMap((row, j) => [...row].map((c, i) => {
  const { o, u, v } = SIDES[side];
  return { side, i, j, x: o[0] + u[0] * (i + 0.5) + v[0] * (j + 0.5), y: o[1] + u[1] * (i + 0.5) + v[1] * (j + 0.5), c: RANKS[rank][c][LIGHT[side]], gem: c === "g" || c === "h" };
})));
const n = (v) => +v.toFixed(2);
// One square as an outline, a hair larger than its place so that no line shows between two.
export const square = ({ side, x, y }, z = 1) => {
  const { u, v } = SIDES[side], k = z / 2 + (z === 1 ? 0.03 : 0);
  return `M${[[-k, -k], [k, -k], [k, k], [-k, k]].map(([p, q]) => `${n(x + u[0] * p + v[0] * q)} ${n(y + u[1] * p + v[1] * q)}`).join("L")}Z`;
};
export const hexagon = `M${[[0, -2 * TOP], [HALF, -TOP], [HALF, TALL - TOP], [0, TALL], [-HALF, TALL - TOP], [-HALF, -TOP]].map(([x, y]) => `${CORNER[0] + x} ${n(CORNER[1] + y)}`).join("L")}Z`;

// The picture of a rank: one path for each colour.
export const ore = (rank) => () => {
  const colours = new Map();
  for (const cell of cells(rank)) colours.set(cell.c, (colours.get(cell.c) ?? "") + square(cell));
  return [...colours].map(([fill, d]) => svgElement("path", { d, fill }));
};
