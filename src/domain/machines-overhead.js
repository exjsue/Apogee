// The shoulder press, pulldown, pullover, lateral raise and shrug machines, drawn the way the real ones look, made from the
// makers' photos (looked at, never copied into the repository): Hammer Strength plate-loaded Iso-Lateral Shoulder Press,
// Front and Wide Pulldown, Pullover and Shrug, Hammer Strength Select and Life Fitness Insignia Shoulder Press, Pulldown and
// Lateral Raise. Parts shared with other machines: machine-parts.js. Lengths: the body is 2 tall, so 1 is about 90 cm.
// Lever arms turn about `pivot` [y, z], on the same circle as the hands (`on: "lever"`).

import { pair, cushion, roller, weightStack, footFrame } from "./machine-parts.js";

const bar = (radius, a, b, colour = "shell", extra = {}) => ({ shape: "tube", radius, ends: [a, b], colour, ...extra });
const disc = (radius, x, y, z, width, colour, extra = {}) => bar(radius, [x, y, z], [x + width, y, z], colour, extra);
const hub = (x, y, z) => pair(disc(0.07, x - 0.05, y, z, 0.1, "alloy")).concat(pair(disc(0.03, x + 0.05, y, z, 0.022, "dark")));
const feet = (x, ...zs) => zs.flatMap((z) => pair({ shape: "box", size: [0.14, 0.03, 0.18], at: [x, 0.012, z], round: 0.012, colour: "trim" }));
const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// Two plates on a horn that points outwards, on the x > 0 side (mirror with `pair`).
const loaded = ([x, y, z], on, radius = 0.17) => [
  disc(0.022, x, y, z, 0.17, "steel", on),
  disc(radius, x + 0.03, y, z, 0.042, "iron", on), disc(radius, x + 0.08, y, z, 0.042, "iron", on),
];
const stored = (x, y, z, radius) => [disc(0.022, x, y, z, 0.17, "steel"), ...(radius ? [disc(radius, x + 0.06, y, z, 0.05, "iron")] : [])].flatMap(pair);
// One arm alone: the other arm's handle stays where it starts.
const oneArmOnly = (parts) => parts.map((part) => {
  if (part.on !== "lever" || part.ends[0][0] >= 0) return part;
  const { on, pivot, ...still } = part;
  return still;
});

// Where a part that rides on an upper arm (`on: "upperarm"`) is: `along` the arm from the shoulder and `out` from it, at right
// angles to the arm and to `axis`, the line the machine's arm turns about.
export function onUpperArm({ along, out, axis }, shoulder, elbow) {
  const unit = (v) => v.map((n) => n / Math.hypot(...v));
  const way = unit(elbow.map((n, i) => n - shoulder[i]));
  const side = unit([axis[1] * way[2] - axis[2] * way[1], axis[2] * way[0] - axis[0] * way[2], axis[0] * way[1] - axis[1] * way[0]]);
  return { at: shoulder.map((n, i) => n + way[i] * along + side[i] * out), way, out: side };
}

// ---- shoulder press ----
const pressSeat = (lean, behind) => {
  // `behind`: how far the middle of the pad is behind the line of the spine, so that its face is at the skin of the back
  const tilt = lean * Math.PI / 180;
  const at = [0, 0.72 + 0.4 * Math.cos(tilt) - behind * Math.sin(tilt), -0.04 - 0.4 * Math.sin(tilt) - behind * Math.cos(tilt)];
  return [
    cushion([0.38, 0.09, 0.38], [0, 0.445, -0.03], { round: 0.042, role: "seat" }),
    cushion([0.32, 0.8, 0.09], at, { pitch: -lean, round: 0.04, role: "back" }),
    { shape: "box", size: [0.1, 0.38, 0.11], at: [0, 0.22, -0.03], round: 0.03, colour: "shell" },
    bar(0.022, [0.05, 0.31, -0.03], [0.19, 0.27, 0.03], "trim"),
    bar(0.042, [0, 0.05, -0.3 - 0.5 * Math.sin(tilt)], [0, at[1] + 0.1, at[2] - 0.11]),
  ];
};
// A handle that the hand holds from front to back, with its grip out to the side, at the end of an arm from the hub.
const neutralHandle = ([x, y, z], out, on) => [
  bar(0.017, [x, y, z - 0.08], [x, y, z + 0.08], "trim", on),
  bar(0.02, [x, y, z + 0.085], [x, y, z + 0.115], "alloy", on),
  bar(0.022, [x, y, z - 0.085], [out, y, z - 0.085], "shell", on),
];

// Plate-loaded Iso-Lateral Shoulder Press: a tall cage with a reclined seat in it, two arms hung from the top front that
// swing up and back over the head, their plates on horns at the sides.
export function plateShoulderPress({ lean, pivot: [py, pz], hand }) {
  const on = { on: "lever", pivot: [py, pz] }, x = 0.52, wide = 0.78, back = -0.85, top = py + 0.16;
  const end = [x, hand[1], hand[2] - 0.085], mid = between([x, py, pz], end, 0.45);
  const arm = [
    bar(0.036, [x, py, pz], end, "shell", on),
    ...neutralHandle(hand, x, on),
    ...loaded(mid, { ...on, role: "weights" }, 0.19),
  ];
  return [
    ...pressSeat(lean, 0.235),
    ...arm.flatMap(pair),
    ...hub(x + 0.03, py, pz),
    ...pair(bar(0.032, [x + 0.08, py, pz], [wide, py, pz])),
    // each side: a bowed front upright, an upright at the back, and the beam on top
    ...pair(bar(0.045, [wide, 0.05, pz + 0.22], [wide, 0.75, pz - 0.14])),
    ...pair(bar(0.045, [wide, 0.75, pz - 0.14], [wide, top, pz])),
    ...pair(bar(0.045, [wide, 0.05, back], [wide, top, back + 0.12])),
    ...pair(bar(0.042, [wide, top, back + 0.12], [wide, top, pz + 0.05])),
    ...pair(bar(0.03, [wide, 0.46, back + 0.04], [wide, 0.62, pz - 0.1])),
    bar(0.042, [-wide, top, back + 0.12], [wide, top, back + 0.12]),
    bar(0.042, [-wide, top, pz], [wide, top, pz]),
    ...pair(bar(0.045, [wide, 0.05, back - 0.08], [wide, 0.05, pz + 0.3])),
    bar(0.045, [-wide, 0.05, back], [wide, 0.05, back]),
    bar(0.045, [-wide, 0.05, -0.12 - 0.5 * Math.sin(lean * Math.PI / 180)], [wide, 0.05, -0.12 - 0.5 * Math.sin(lean * Math.PI / 180)]),
    ...feet(wide, pz + 0.28, back - 0.06),
    ...stored(wide, 0.32, back + 0.03, 0.17), ...stored(wide, 0.82, back + 0.07, 0.14),
  ];
}

// Selectorized shoulder press: the weight stack in its tower behind, and two arms that reach forward past the shoulders
// from hubs behind the back pad.
export function selectShoulderPress({ lean, pivot: [py, pz], hand, one = false }) {
  const on = { on: "lever", pivot: [py, pz] }, x = 0.54;
  const end = [x, hand[1], hand[2] - 0.085];
  const arm = [bar(0.036, [x, py, pz], end, "shell", on), ...neutralHandle(hand, x, on)];
  const moving = arm.flatMap(pair);
  return [
    ...pressSeat(lean, 0.198),
    ...(one ? oneArmOnly(moving) : moving),
    ...hub(x + 0.02, py, pz),
    ...pair(bar(0.045, [x + 0.1, 0.05, pz - 0.02], [x + 0.1, py, pz])),
    bar(0.04, [-x - 0.1, py - 0.14, pz - 0.02], [x + 0.1, py - 0.14, pz - 0.02]),
    ...pair(bar(0.045, [x + 0.1, 0.05, -1.05], [x + 0.1, 0.05, 0.16])),
    bar(0.045, [-x - 0.1, 0.05, pz], [x + 0.1, 0.05, pz]),
    bar(0.045, [0, 0.05, pz], [0, 0.05, -0.12]),
    ...feet(x + 0.1, 0.14, -1.02),
    ...weightStack({ at: [0, -1.02], width: 0.48, depth: 0.28, height: 1.5 }),
    bar(0.035, [0, py - 0.14, pz - 0.02], [0, 1.45, -0.9]),
  ];
}

// ---- pulldowns: the seat with its rollers over the thighs ----
const pulldownSeat = () => [
  cushion([0.38, 0.09, 0.36], [0, 0.445, -0.03], { round: 0.042, role: "seat" }),
  { shape: "box", size: [0.1, 0.4, 0.11], at: [0, 0.21, -0.03], round: 0.03, colour: "shell" },
  ...pair(roller({ radius: 0.072, length: 0.17, at: [0.17, 0.732, 0.3] })[0]),
  ...pair(roller({ radius: 0.072, length: 0.17, at: [0.17, 0.732, 0.3] })[2]),
  bar(0.028, [-0.27, 0.732, 0.3], [0.27, 0.732, 0.3], "trim"),
  bar(0.04, [0, 0.05, 0.42], [0, 0.732, 0.32]),
  bar(0.04, [0, 0.05, -0.2], [0, 0.05, 0.6]),
];
// The handle at the end of a pulldown arm: across, a little bent down, held overhand or underhand.
const acrossHandle = ([x, y, z], out, on) => [
  bar(0.017, [x - 0.085, y, z], [x + 0.085, y, z], "trim", on),
  bar(0.02, [x - 0.115, y, z], [x - 0.085, y, z], "alloy", on),
  bar(0.022, [x + 0.085, y, z], [out, y, z], "shell", on),
];

// Front pulldown (plate-loaded Iso-Lateral, or selectorized with `stack`): the arms hang from a frame behind the back and
// reach up and forward over the head.
export function frontPulldown({ pivot: [py, pz], hand, stack = false }) {
  const on = { on: "lever", pivot: [py, pz] }, x = Math.max(hand[0] + 0.12, 0.55), post = x + 0.12, back = pz - 0.5;
  const end = [x, hand[1], hand[2]];
  const horn = [x + 0.03, py - 0.2, pz - 0.34];
  const arm = [
    bar(0.036, [x, py, pz], end, "shell", on),
    ...acrossHandle(hand, x, on),
    ...(stack ? [] : [bar(0.034, [x, py, pz], horn, "shell", { ...on, role: "weights" }), ...loaded(horn, { ...on, role: "weights" })]),
  ];
  return [
    ...pulldownSeat(),
    // the pad in front of the chest that keeps the trunk upright (the plate-loaded one)
    ...(stack ? [] : [cushion([0.17, 0.26, 0.07], [0, 0.99, 0.22], { round: 0.033, role: "pad" }), bar(0.03, [0, 0.73, 0.32], [0, 0.98, 0.28])]),
    ...arm.flatMap(pair),
    ...hub(x + 0.02, py, pz),
    ...pair(bar(0.045, [post, 0.05, pz + 0.06], [post, py + 0.08, pz])),
    ...pair(disc(0.035, x + 0.07, py, pz, post - x - 0.07, "shell")),
    ...pair(bar(0.035, [post, 0.05, back - 0.2], [post, py - 0.3, pz - 0.02])),
    bar(0.042, [-post, py + 0.08, pz], [post, py + 0.08, pz]),
    bar(0.035, [-post, 0.6, pz + 0.04], [post, 0.6, pz + 0.04]),
    ...pair(bar(0.045, [post, 0.05, back - 0.2], [post, 0.05, 0.6])),
    bar(0.045, [-post, 0.05, -0.2], [post, 0.05, -0.2]),
    ...feet(post, 0.56, back - 0.16),
    ...(stack ? [...weightStack({ at: [0, back - 0.1], width: 0.48, depth: 0.28, height: 1.55 }), bar(0.035, [0, 1.5, back - 0.1], [0, py + 0.08, pz])]
      : stored(post, 0.42, pz - 0.12, 0.17)),
  ];
}

// Wide pulldown (plate-loaded Iso-Lateral): the user faces the frame, and the long arms run from low in front up to the hands.
export function widePulldown({ pivot: [py, pz], hand }) {
  const on = { on: "lever", pivot: [py, pz] }, x = Math.max(hand[0] + 0.12, 0.6), post = x + 0.12;
  const horn = [x + 0.03, py + 0.02, pz + 0.3];
  const arm = [
    bar(0.036, [x, py, pz], [x, hand[1], hand[2]], "shell", on),
    ...acrossHandle(hand, x, on),
    bar(0.034, [x, py, pz], horn, "shell", { ...on, role: "weights" }),
    ...loaded(horn, { ...on, role: "weights" }),
  ];
  return [
    ...pulldownSeat(),
    ...arm.flatMap(pair),
    ...hub(x + 0.02, py, pz),
    ...pair(disc(0.035, x + 0.07, py, pz, post - x - 0.07, "shell")),
    ...pair(bar(0.045, [post, 0.05, pz], [post, py + 0.08, pz])),
    ...pair(bar(0.035, [post, 0.05, pz + 0.55], [post, py - 0.2, pz + 0.02])),
    ...pair(bar(0.035, [post, 0.05, 0.45], [post, 0.95, pz - 0.02])),
    bar(0.042, [-post, py + 0.08, pz], [post, py + 0.08, pz]),
    bar(0.035, [-post, 0.6, pz], [post, 0.6, pz]),
    ...pair(bar(0.045, [post, 0.05, -0.3], [post, 0.05, pz + 0.6])),
    bar(0.045, [-post, 0.05, -0.2], [post, 0.05, -0.2]),
    bar(0.045, [0, 0.05, 0.5], [0, 0.05, pz]), bar(0.045, [-post, 0.05, pz], [post, 0.05, pz]),
    ...feet(post, -0.27, pz + 0.57),
    ...stored(post, 0.42, pz + 0.12, 0.17),
  ];
}

// ---- pullover: A-shaped sides, the hubs level with the shoulders, pads under the upper arms and one bar across the hands ----
export function pulloverMachine({ pivot: [py, pz], hand: [hx, hy, hz], stack = false }) {
  const on = { on: "lever", pivot: [py, pz] }, x = 0.58, wide = 0.8, back = pz - 0.55, top = 1.85;
  const horn = [x + 0.04, py - 0.18, pz - 0.36];
  const elbow = (side) => [
    { shape: "tube", radius: 0.05, length: 0.15, along: 0.33, out: 0.1, axis: [1, 0, 0], across: true, side, on: "upperarm", colour: "cushion" },
    // the pad's arm, round the outside of the upper arm to the hub
    { shape: "cable", radius: 0.026, from: [side * x, py, pz], along: 0.33, out: 0.1, shift: 0.09, axis: [1, 0, 0], side, on: "upperarm", colour: "shell" },
  ];
  return [
    ...pressSeat(8, 0.167),
    ...pair(bar(0.032, [x, py, pz], [x, hy, hz], "shell", on)),
    bar(0.017, [-x, hy, hz], [x, hy, hz], "steel", on),
    ...pair(bar(0.022, [hx - 0.08, hy, hz], [hx + 0.08, hy, hz], "trim", on)),
    ...elbow(1), ...elbow(-1),
    ...(stack ? [] : pair(bar(0.034, [x, py, pz], horn, "shell", { ...on, role: "weights" })).concat(loaded(horn, { ...on, role: "weights" }).flatMap(pair))),
    ...hub(x + 0.04, py, pz),
    ...pair(disc(0.035, x + 0.09, py, pz, wide - x - 0.09, "shell")),
    ...pair(bar(0.045, [wide, 0.05, pz + 0.75], [wide, top, pz - 0.14])),
    ...pair(bar(0.045, [wide, 0.05, back - 0.1], [wide, top, pz - 0.3])),
    ...pair(bar(0.04, [wide, top, pz - 0.3], [wide, top, pz - 0.14])),
    bar(0.04, [-wide, top, pz - 0.3], [wide, top, pz - 0.3]),
    bar(0.04, [-wide, 0.7, back + 0.02], [wide, 0.7, back + 0.02]),
    ...pair(bar(0.045, [wide, 0.05, back - 0.1], [wide, 0.05, pz + 0.8])),
    bar(0.045, [-wide, 0.05, -0.45], [wide, 0.05, -0.45]),
    bar(0.045, [0, 0.05, -0.45], [0, 0.05, -0.03]),
    ...feet(wide, pz + 0.77, back - 0.08),
    ...(stack ? weightStack({ at: [0, -0.95], width: 0.48, depth: 0.28, height: 1.5 }) : stored(wide, 0.45, back + 0.14, 0.17)),
  ];
}

// ---- lateral raise: back pad, a pad on the outside of each arm by the elbow, their hubs behind the shoulders, the stack behind ----
export function lateralRaiseMachine({ shoulder: [sx, sy, sz], one = false }) {
  const z = sz - 0.34;
  const arm = (side) => {
    const still = one && side === -1;
    return [
      { shape: "box", size: [0.2, 0.07, 0.14], along: 0.28, out: 0.094, axis: [0, 0, side], side, on: "upperarm", round: 0.033, colour: "cushion" },
      { shape: "cable", radius: 0.028, from: [side * sx, sy, z], along: 0.28, out: 0.11, shift: -0.07, axis: [0, 0, side], side, on: "upperarm", colour: "shell" },
    ].map((part) => (still ? { ...part, still: true } : part));
  };
  return [
    cushion([0.38, 0.09, 0.36], [0, 0.445, sz - 0.06], { round: 0.042, role: "seat" }),
    cushion([0.24, 0.6, 0.09], [0, 0.96, sz - 0.165], { round: 0.04, role: "back" }),
    { shape: "box", size: [0.1, 0.4, 0.11], at: [0, 0.21, sz - 0.06], round: 0.03, colour: "shell" },
    bar(0.042, [0, 0.05, z - 0.02], [0, sy + 0.1, z - 0.02]),
    bar(0.03, [0, 0.95, z], [0, 0.95, sz - 0.21]),
    ...arm(1), ...arm(-1),
    // the handles in the hands
    { shape: "tube", radius: 0.016, length: 0.13, on: "hand", colour: "trim", ...(one ? { only: "l" } : {}) },
    ...pair(bar(0.065, [sx, sy, z - 0.05], [sx, sy, z + 0.03], "alloy")),
    bar(0.04, [-sx, sy, z - 0.04], [sx, sy, z - 0.04]),
    ...weightStack({ at: [0, -0.85], width: 0.46, depth: 0.28, height: 1.5 }),
    ...footFrame({ back: -0.9, front: 0.25, across: 0.8, colour: "shell" }),
    bar(0.035, [0, sy, z - 0.04], [0, 1.45, -0.75]),
  ];
}

// ---- shrug (plate-loaded, standing or seated): a low base, a tall back pad and seat in the middle, and two long arms from
// hubs behind, with their handles at the sides and the plates just outside them ----
export function shrugMachine({ pivot: [py, pz], hand: [hx, hy, hz] }) {
  const on = { on: "lever", pivot: [py, pz] }, x = hx + 0.21;
  const horn = [x + 0.02, hy - 0.11, hz - 0.14];
  const arm = [
    bar(0.036, [x, py, pz], [x, hy - 0.04, hz - 0.11], "shell", on),
    bar(0.026, [x, hy - 0.04, hz - 0.11], [x, hy, hz - 0.09], "shell", on),
    ...neutralHandle([hx, hy, hz], x, on),
    ...loaded(horn, { ...on, role: "weights" }, 0.19),
  ];
  return [
    ...arm.flatMap(pair),
    ...hub(x + 0.02, py, pz),
    cushion([0.3, 0.55, 0.09], [0, 1.16, -0.28], { round: 0.04, role: "back" }),
    cushion([0.3, 0.07, 0.2], [0, 0.55, -0.37], { round: 0.032, role: "seat" }),
    bar(0.042, [0, 0.05, -0.42], [0, 1.2, -0.34]),
    ...pair(bar(0.045, [x, 0.05, pz], [x, py, pz])),
    ...pair(bar(0.035, [x, 0.05, pz + 0.3], [x, py - 0.06, pz + 0.03])),
    bar(0.035, [-x, py - 0.12, pz], [x, py - 0.12, pz]),
    ...pair(bar(0.045, [x, 0.05, pz - 0.14], [x, 0.05, 0.3])),
    bar(0.045, [-x, 0.05, -0.42], [x, 0.05, -0.42]),
    bar(0.045, [-x, 0.05, pz], [x, 0.05, pz]),
    ...feet(x, pz - 0.1, 0.27),
    ...stored(x + 0.06, 0.3, pz + 0.02, 0.17),
  ];
}
