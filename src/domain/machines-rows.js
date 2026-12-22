// The rowing machines, drawn the way the real ones look, made from the maker's photos (looked at, never copied into the
// repository): the plate-loaded Hammer Strength Iso-Lateral Row, Low Row and High Row, and the selectorized Life Fitness
// Insignia Row. Plain demo `equipment` parts; the lever arms themselves come from levers() in exercise-demos.js.
// Lengths: the body is 2 tall, so 1 is about 90 cm.

import { pair, cushion, weightStack, footFrame } from "./machine-parts.js";

const bar = (radius, a, b, colour = "shell") => ({ shape: "tube", radius, ends: [a, b], colour });
const peg = (y, z, x) => pair(bar(0.024, [x, y, z], [x + 0.2, y, z], "steel"));
const storedPlate = (y, z, x) => pair({ shape: "tube", radius: 0.16, length: 0.05, at: [x + 0.09, y, z], colour: "iron" });

// The seat and the tall chest pad, each on its own post, as on all the seated rows.
export function rowPads() {
  return [
    cushion([0.4, 0.1, 0.36], [0, 0.445, -0.04], { round: 0.045, role: "seat" }),
    cushion([0.27, 0.4, 0.09], [0, 1.01, 0.25], { round: 0.04, role: "back" }),
    { shape: "box", size: [0.09, 0.1, 0.09], at: [0, 0.98, 0.315], round: 0.025, colour: "trim" },
    bar(0.042, [0, 0.05, 0.37], [0, 1.1, 0.35]),
    bar(0.042, [0, 0.4, -0.05], [0, 0.05, -0.2]),
  ];
}

// Iso-Lateral Row: a long low base, the arms hinged low in front (`pivot` [y, z]), a brace up to the chest pad's post.
export function isoRowFrame({ pivot: [y, z], side }) {
  const x = side + 0.05;
  return [
    ...rowPads(),
    ...footFrame({ back: -0.55, front: 1.05, across: 2 * x + 0.1, colour: "shell" }),
    ...pair(bar(0.04, [x, 0.05, -0.55], [x, 0.05, 1.05])),
    ...pair(bar(0.045, [x, 0.05, z + 0.16], [x - 0.03, y, z])),
    ...pair(bar(0.045, [x, 0.05, z - 0.18], [x - 0.03, y, z])),
    bar(0.035, [-x, 0.05, z], [x, 0.05, z]),
    bar(0.038, [0, 0.05, 1.0], [0, 0.56, 0.36]),
    ...pair(bar(0.022, [0.02, 0.2, 0.38], [0.3, 0.2, 0.46], "trim")),
  ];
}

// The selectorized row: the weight stack stands in its tall housing in front, the arms hinge low on an A-shaped frame.
export function selectRowFrame({ pivot: [y, z], side }) {
  const x = side + 0.05, back = 1.3;
  return [
    ...rowPads(),
    ...footFrame({ back: -0.55, front: back - 0.2, across: 2 * x + 0.1, colour: "shell" }),
    ...pair(bar(0.045, [x, 0.05, -0.55], [x, 0.05, 1.1])),
    ...pair(bar(0.05, [x, 0.05, z - 0.16], [x - 0.03, y, z])),
    ...pair(bar(0.05, [x - 0.03, y, z], [0.24, 0.75, back - 0.22])),
    bar(0.035, [-x, 0.05, z], [x, 0.05, z]),
    ...weightStack({ at: [0, back], width: 0.5, depth: 0.42, height: 1.55 }),
    ...pair(bar(0.022, [0.02, 0.2, 0.38], [0.3, 0.2, 0.46], "trim")),
  ];
}

// Iso-Lateral Low Row: a tall braced frame in front that the arms hang from at `pivot` [y, z], plate pegs on its uprights.
export function lowRowFrame({ pivot: [y, z] }) {
  return [
    ...rowPads(),
    ...footFrame({ back: -0.45, front: 1.2, across: 1.0, colour: "shell" }),
    ...pair(bar(0.04, [0.44, 0.05, -0.45], [0.44, 0.05, 1.2])),
    ...pair(bar(0.046, [0.34, 0.05, 1.18], [0.34, y + 0.1, z + 0.04])),
    ...pair(bar(0.038, [0.42, 0.05, 0.55], [0.34, y, z])),
    ...pair(bar(0.03, [0.34, y + 0.1, z + 0.04], [0.34, y + 0.1, z - 0.24])),
    bar(0.046, [-0.38, y, z], [0.38, y, z]),
    bar(0.03, [-0.34, 1.0, 0.985], [0.34, 1.0, 0.985]),
    bar(0.03, [-0.34, 0.5, 1.09], [0.34, 0.5, 1.09]),
    ...peg(0.72, 1.05, 0.36), ...peg(0.34, 1.12, 0.36), ...storedPlate(0.34, 1.12, 0.36),
  ];
}

// Iso-Lateral High Row: the same seat with thigh pads, and the tall frame behind the lifter.
export function highRowFrame({ pivot: [y, z] }) {
  return [
    ...rowPads(),
    ...pair(cushion([0.2, 0.1, 0.13], [0.15, 0.72, 0.27], { round: 0.035 })),
    bar(0.025, [-0.22, 0.74, 0.345], [0.22, 0.74, 0.345]),
    ...footFrame({ back: -1.05, front: 0.4, across: 1.04, colour: "shell" }),
    ...pair(bar(0.04, [0.44, 0.05, -1.05], [0.44, 0.05, 0.4])),
    ...pair(bar(0.046, [0.44, 0.05, -1.02], [0.44, y, z - 0.02])),
    ...pair(bar(0.046, [0.44, 0.05, -0.42], [0.44, y, z])),
    ...pair(bar(0.03, [0.44, y * 0.55, -0.75], [0.44, y * 0.55, -0.41])),
    bar(0.046, [-0.54, y, z], [0.54, y, z]),
    bar(0.035, [-0.44, 0.05, -0.42], [0.44, 0.05, -0.42]),
    ...peg(0.75, -0.73, 0.45), ...peg(0.4, -0.86, 0.45), ...storedPlate(0.4, -0.86, 0.45),
  ];
}
