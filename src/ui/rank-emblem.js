// The pictures of the ranks: one flat shape each, in a lit and a shaded tone, with an optional ring that shows how far it is
// to the next rank. All drawn for this app from the paths and numbers here; nothing is fetched. The two tones are CSS
// variables chosen by data-rank ("stars-4", see "Rank colours" in app.css); only the top rank's spectrum is given here.

import { svgElement } from "./svg-icon.js";
import { RANK_COUNT, rankSet } from "../domain/rank-names.js";

const LIT = "rank-lit";
const SHADE = "rank-shade";
const path = (tone, d, more = {}) => svgElement("path", { class: tone, d, ...more });
const point = (radius, angle) => `${(60 + radius * Math.cos(angle)).toFixed(2)} ${(60 + radius * Math.sin(angle)).toFixed(2)}`;

// Two halves, left lit and right shaded.
const halves = (left, right) => () => [path(LIT, left), path(SHADE, right)];

// A star of n points cut into facets. The radii repeat over the points, so long and short rays can alternate.
const star = (radii, inner, n) => () => {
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
const MARK = "M755.3 706.2L822.1 706.2Q868.7 803.9 914.8 901.7L847.1 901.7Q801.7 803.9 755.3 706.2ZM428 706.2L494.5 706.2Q448.3 803.9 401.6 901.7L334 901.7Q381.2 803.9 428 706.2ZM627.8 324Q719.5 488.6 797.6 653.3L730.4 653.3Q680.1 553.7 627.1 454.1Q570.9 553.7 520 653.3L453 653.3Q530.6 488.6 627.8 324ZM267.8 663.2h22.9v53.8h-22.9zM300.7 622.2h33.5v129.4h-33.5zM344.2 590.6h39.1v184.4h-39.1zM393.3 664.1h467.4v31.4h-467.4zM870.7 590.1h39.1v184.1h-39.1zM920.1 621.8h33.2v129h-33.2zM963.3 663.1h22.8v53.4h-22.8z";
const logo = () => [path(SHADE, MARK, { transform: "translate(8.586 8.234) scale(0.082)" })];

const numeral = (text, outlined = false) => () => {
  const element = svgElement("text", { class: outlined ? "rank-numeral rank-numeral--line" : `rank-numeral ${LIT}`, x: 60, y: 78, "text-anchor": "middle" });
  element.textContent = text;
  return [element];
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
    logo,
  ],
  grades: [numeral("4"), numeral("3"), numeral("2"), numeral("1", true), numeral("1"), star([36], 19, 4)],
};

// The top rank's shaded tone and ring.
const SPECTRUM = [[0, "#ffd27a"], [0.35, "#ff8fc4"], [0.7, "#a88bff"], [1, "#62d0ff"]];
let made = 0; // each picture's gradients need names of their own in the page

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
  const top = rank === RANK_COUNT;
  const own = `rank-${made += 1}`;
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
      svgElement("circle", { class: "rank-ring", ...ring, stroke: `url(#${own}-ring)`, "stroke-linecap": "round", transform: "rotate(-90 60 60)", "stroke-dasharray": `${(Math.min(1, Math.max(0, progress)) * length).toFixed(1)} ${length.toFixed(1)}` }));
  }
  svg.prepend(defs);
  svg.append(...parts);
  return svg;
}
