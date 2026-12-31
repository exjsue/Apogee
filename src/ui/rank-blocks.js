// The Minecraft set: a suit of armor collected piece by piece, drawn for this app out of square blocks (no game picture is
// used). Only the left half of each piece is written down; the right half is its mirror, one tone darker.
import { svgElement } from "./svg-icon.js";

// h light, l lit, s shaded, k dark, e and f glowing, . nothing.
export const PIECES = [
  ["..hhhhh.", "..lllls.", "...llls.", "...llls.", "...hlls.", "..hllls.", ".hlllls.", "hllllls.", "lllllls.", "kkkkkkk."],
  ["hhhhhh", "kkkkke", "hlllll", "hlllls", "hllls.", "hllls.", "hhhhs.", "llkks.", "hllls.", "hllls.", "hllls.", "kkkkk."],
  ["..hhhh", ".hllll", "hhllll", "hlllll", "hlllll", "hlllll", "llssss", "lls...", "lls...", "lls...", "kkk..."],
  [".hhh...", "hhhll..", "hhlllhh", "hllshll", "lllshll", "kkkshll", "...hlll", "...hlll", "...skkk", "...hlll", "...hlll", "....kkk"],
  ["..hhhh", ".hllll", "hlllll", "hlllll", "hlllll", "hl....", "hllll.", "hllll.", "hllll.", "lllll.", "kkkk.."],
  ["....hhhh", "...hllll", "...hllll", "...hl...", "...hlll.", "...klll.", "hhhh....", "hlllfeee", "hlllshll", "lllkshll", "kkk.hlll", "....llll", "....feee", "...hllls", "...hlll.", "...llll.", "...kkkk.", "...feee.", "..hllll.", ".hlllll.", ".kkkkkk."],
];
// Their colours in the order h l s k e f.
export const TONES = [
  ["#e0a06c", "#b5733f", "#7d4825", "#4e2b15", "#e0b060"],
  ["#ffc2a0", "#f08a5f", "#b8512f", "#6f2c18", "#6fe0bd"],
  ["#fff3a0", "#ffd23e", "#dc9400", "#8d5600", "#fff3a0"],
  ["#ffffff", "#d9e1e8", "#93a0ae", "#525d69", "#ffffff"],
  ["#d8fffb", "#62ece0", "#1ba3b5", "#0a5566", "#ffffff"],
  ["#a08fa6", "#5f5166", "#3b303f", "#1a141d", "#ffb04a", "#ff6a1a"],
];
const MIRROR = { h: "l", l: "s", s: "k", k: "k", e: "e", f: "f" };
const ORDER = "hlskef";

// The blocks of a piece: x, y the middle of each in icon units, s its size, c its colour, tone its letter.
export function blocks(i, map = PIECES[i], tones = TONES[i], box = 74, mirrored = true) {
  const wide = map[0].length * (mirrored ? 2 : 1);
  const s = Math.min(box / map.length, box / wide, 5.4);
  const [x0, y0] = [60 - (wide * s) / 2, 60 - (map.length * s) / 2];
  const out = [];
  map.forEach((row, r) => [...row].forEach((tone, k) => {
    if (tone === ".") return;
    const add = (col, letter) => out.push({ x: x0 + (col + 0.5) * s, y: y0 + (r + 0.5) * s, s, c: tones[ORDER.indexOf(letter)], tone: letter, col, row: r });
    add(k, tone);
    if (mirrored) add(wide - 1 - k, MIRROR[tone]);
  }));
  return out;
}

// A little larger than its place, or the page would show through between two of them.
const square = ({ x, y, s }) => `M${(x - s / 2).toFixed(2)} ${(y - s / 2).toFixed(2)}h${(s + 0.14).toFixed(3)}v${(s + 0.14).toFixed(3)}h${(-s - 0.14).toFixed(3)}z`;
export const silhouette = (list) => list.map(square).join("");

// The light behind the last piece.
let made = 0;
const embers = () => {
  const id = `rank-embers-${(made += 1)}`,
    g = svgElement("radialGradient", { id, cx: 60, cy: 60, r: 38, gradientUnits: "userSpaceOnUse" });
  g.append(svgElement("stop", { offset: 0, "stop-color": "#ff6a1a", "stop-opacity": 0.55 }), svgElement("stop", { offset: 1, "stop-color": "#ff6a1a", "stop-opacity": 0 }));
  return [g, svgElement("circle", { cx: 60, cy: 60, r: 38, fill: `url(#${id})`, "data-m": "embers" })];
};

// One path for each colour, so that no lines show between the blocks.
export const piece = (i) => () => {
  const byColour = new Map();
  for (const b of blocks(i)) byColour.set(b.c, [...(byColour.get(b.c) ?? []), b]);
  const parts = [...byColour].map(([fill, list]) => svgElement("path", { d: silhouette(list), fill }));
  return i === 5 ? [...embers(), ...parts] : parts;
};
