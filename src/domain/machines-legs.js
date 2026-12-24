// The leg machines, drawn the way the real ones look: Hammer Strength Select seated and lying leg curls, the linear (45
// degree) leg press and the plate-loaded hack squat, made from the maker's photos (looked at, never copied into the
// repository). Plain demo `equipment` parts; each function is written around the body of the demo that uses it, so it takes the
// numbers that body fixes. Parts shared with other machines: machine-parts.js. Lengths: the body is 2 tall, so 1 is about 90 cm.

import { pair, cushion, leaningPad, roller, weightStack, footFrame } from "./machine-parts.js";

// The selector stack of a curl machine stands behind the back pad (or beyond the head of the bench), in two black uprights
// with a curved head carrying the instruction panel.
const stackTower = ({ at: [x, z], width = 0.5, depth = 0.56, height = 1.55 }) => [
  ...weightStack({ at: [x, z], width, depth, height: height - 0.1 }),
  ...pair({ shape: "box", size: [0.07, height + 0.2, 0.07], at: [x + width / 2 + 0.04, (height + 0.2) / 2, z + depth / 2 - 0.03], round: 0.02, colour: "shell", role: "stack" }),
  { shape: "box", size: [width + 0.1, 0.07, depth + 0.02], at: [x, height + 0.18, z], round: 0.03, colour: "shell", role: "stack" },
  { shape: "box", size: [width - 0.04, 0.2, 0.02], at: [x, height - 0.02, z + depth / 2 + 0.03], colour: "dark", role: "stack" },
  { shape: "box", size: [0.3, 0.1, 0.1], at: [x, height - 0.2, z + depth / 2 - 0.1], round: 0.03, colour: "trim", role: "stack" },
];

// Seated leg curl. Pivot [y, z] of the lever as in the demo, level with the knees; `side` -1 or 1: the side the lever arm
// and its cam are on. The seat slopes up to the knees, so the thighs rest on it.
export function seatedLegCurl({ pivot = [0.61, 0.47], side = -1 } = {}) {
  const LEVER = { on: "lever", by: "foot", pivot };
  const [py, pz] = pivot, x = side * 0.3, end = [0.415, 0.86];
  return [
    ...leaningPad({ sections: [[0.34, -0.5, -0.2], [0.44, -0.16, 0.34], [0.34, 0.38, 0.5]], face: [0, 1.0, -0.23], pitch: 74, role: "back" }),
    cushion([0.46, 0.12, 0.54], [0, 0.41, 0.05], { pitch: -7, round: 0.055, role: "seat" }),
    // the thigh pad hangs on a bridge over the thighs, held by an upright on the lever side, with a grip at each side
    cushion([0.4, 0.09, 0.26], [0, 0.73, 0.28], { pitch: -7 }),
    { shape: "box", size: [0.6, 0.07, 0.08], at: [0, 0.8, 0.36], round: 0.025, colour: "shell" },
    { shape: "box", size: [0.07, 0.64, 0.08], at: [x, 0.5, 0.36], round: 0.025, colour: "shell" },
    ...pair({ shape: "tube", radius: 0.02, ends: [[0.31, 0.83, 0.26], [0.31, 1.05, 0.22]], colour: "trim" }),
    // the seat's support and the frame: rear and front bars on feet joined by a rail
    { shape: "box", size: [0.18, 0.34, 0.36], at: [0, 0.22, 0.02], round: 0.06, colour: "shell" },
    ...footFrame({ back: -0.95, front: 0.62, across: 0.74, colour: "shell" }),
    ...pair({ shape: "box", size: [0.07, 0.07, 0.56], at: [0.32, 0.38, -0.66], round: 0.025, colour: "shell", role: "stack" }),
    ...stackTower({ at: [0, -0.74] }),
    // the lever: a big round cam at the knee on one side, one arm to the shin roller under the lower legs
    { shape: "tube", radius: 0.17, length: 0.03, at: [x + side * 0.03, py, pz], colour: "alloy" },
    { shape: "tube", radius: 0.06, length: 0.05, at: [x + side * 0.065, py, pz], colour: "dark" },
    { shape: "tube", radius: 0.036, ends: [[x, py, pz], [x, end[0], end[1]]], colour: "alloy", ...LEVER },
    { shape: "tube", radius: 0.03, ends: [[x, end[0], end[1]], [side * 0.2, end[0], end[1]]], colour: "alloy", ...LEVER },
    ...roller({ length: 0.42, radius: 0.058, at: [0.0, end[0], end[1]], lever: LEVER }),
    { shape: "box", size: [0.07, 0.48, 0.08], at: [x, py - 0.24, pz - 0.05], round: 0.025, colour: "shell" },
  ];
}

// Lying leg curl. The bench is flat in two pieces, the roller sits at the end of one arm on one side.
export function lyingLegCurl({ pivot = [0.62, -0.46], side = -1, stackZ = 1.36 } = {}) {
  const LEVER = { on: "lever", by: "foot", pivot };
  const [py, pz] = pivot, x = side * 0.3;
  return [
    cushion([0.4, 0.11, 0.7], [0, 0.465, 0.55], { round: 0.05, role: "seat" }),
    cushion([0.4, 0.11, 0.36], [0, 0.465, -0.02], { round: 0.05, role: "seat" }),
    cushion([0.4, 0.11, 0.16], [0, 0.46, -0.27], { round: 0.05, pitch: -6, role: "seat" }),
    ...pair({ shape: "box", size: [0.07, 0.44, 0.07], at: [0.16, 0.26, 0.7], round: 0.02, colour: "shell" }),
    { shape: "box", size: [0.18, 0.4, 0.3], at: [0, 0.24, -0.1], round: 0.06, colour: "shell" },
    ...footFrame({ back: -0.7, front: stackZ - 0.4, across: 0.74, colour: "shell" }),
    ...stackTower({ at: [0, stackZ] }),
    ...pair({ shape: "tube", radius: 0.02, ends: [[0.25, 0.6, 0.55], [0.25, 0.6, 0.8]], colour: "steel" }),
    ...pair({ shape: "tube", radius: 0.02, ends: [[0.25, 0.6, 0.8], [0.25, 0.3, 0.95]], colour: "trim" }),
    { shape: "tube", radius: 0.2, length: 0.03, at: [x + side * 0.03, py, pz], colour: "alloy" },
    { shape: "tube", radius: 0.06, length: 0.05, at: [x + side * 0.065, py, pz], colour: "dark" },
    { shape: "tube", radius: 0.036, ends: [[x, py, pz], [x, 0.845, -0.82]], colour: "alloy", ...LEVER },
    { shape: "tube", radius: 0.03, ends: [[x, 0.845, -0.82], [side * 0.2, 0.845, -0.82]], colour: "alloy", ...LEVER },
    ...roller({ length: 0.42, radius: 0.058, at: [0.0, 0.845, -0.82], lever: LEVER }),
    { shape: "box", size: [0.07, 0.62, 0.08], at: [x, py / 2, pz + 0.02], round: 0.025, colour: "shell" },
  ];
}

// The 45 degree plate-loaded leg press (Hammer Strength Linear Leg Press): a long frame on rails that point up and forward, a
// reclined back pad and seat low at the bottom, a carriage that slides up the rails with a foot plate and plate horns at each
// side. `g` is the demo's slope: `on(s, side, off)` a point s along the rails, `off` below them; `along(s, off)` along the back
// pad; `hip`; `far` and `sled`: how far the foot plate is at the rest pose (ankle, and the plate beyond it).
// `calf`: set up for a calf press. The plate's lower edge is at the balls of the feet, so the heels hang off it.
export function linearLegPress(g, { calf = false } = {}) {
  const { on, along, hip, far, sled } = g, S = far + sled, feet = { on: "feet" };
  const railX = 0.37, railOff = 0.24, top = 1.4;
  const up = (s, x, off, y) => [x, y, on(s, x, off)[2]]; // straight down to the floor from a point on the slope
  return [
    // seat and back pad
    ...leaningPad({ sections: [[0.46, -0.1, 0.2], [0.46, 0.24, 0.6], [0.36, 0.64, 0.92]], face: along(0, -0.085), pitch: 40, thick: 0.1, role: "back" }),
    cushion([0.46, 0.09, 0.5], [0, hip[1] - 0.15, hip[2] + 0.02], { round: 0.04, role: "seat" }),
    // the frame: two rails, the posts that hold them up, and a base on the floor
    ...pair({ shape: "tube", radius: 0.04, ends: [on(-0.15, railX, railOff), on(top, railX, railOff)], colour: "shell" }),
    ...pair({ shape: "tube", radius: 0.045, ends: [on(top, railX, railOff), up(top, railX, railOff, 0.04)], colour: "shell" }),
    ...pair({ shape: "tube", radius: 0.04, ends: [on(0.55, railX, railOff), up(0.55, railX, railOff, 0.04)], colour: "shell" }),
    ...pair({ shape: "box", size: [0.08, 0.07, 1.75], at: [0.39, 0.04, (on(top, 0, railOff)[2] + hip[2] - 0.3) / 2 - 0.05], round: 0.025, colour: "shell" }),
    { shape: "box", size: [0.95, 0.07, 0.1], at: [0, 0.04, on(top, 0, railOff)[2]], round: 0.03, colour: "shell" },
    { shape: "box", size: [0.95, 0.07, 0.1], at: [0, 0.04, hip[2] - 0.32], round: 0.03, colour: "shell" },
    ...pair({ shape: "box", size: [0.13, 0.03, 0.17], at: [0.46, 0.015, on(top, 0, railOff)[2]], round: 0.014, colour: "trim" }),
    ...pair({ shape: "box", size: [0.13, 0.03, 0.17], at: [0.46, 0.015, hip[2] - 0.32], round: 0.014, colour: "trim" }),
    // the back pad is held by two struts to the rails
    ...pair({ shape: "tube", radius: 0.035, ends: [on(0.45, 0.37, railOff), along(0.55, -0.17).map((v, i) => (i === 0 ? 0.2 : v))], colour: "shell" }),
    // grips at the side of the seat
    ...pair({ shape: "tube", radius: 0.02, ends: [[0.31, hip[1] + 0.12, hip[2] + 0.2], [0.31, hip[1] + 0.12, hip[2] + 0.42]], colour: "steel" }),
    ...pair({ shape: "tube", radius: 0.02, ends: [[0.31, hip[1] + 0.12, hip[2] + 0.2], [0.3, hip[1] - 0.04, hip[2] + 0.1]], colour: "trim" }),
    // the carriage: the foot plate with its lip, two beams down the rails, the cross bar between them, and a horn each side
    { shape: "box", size: [0.78, calf ? 0.4 : 0.8, 0.05], at: on(S, 0, calf ? -0.29 : 0.1), pitch: -45, round: calf ? 0.015 : 0.03, colour: "shell", ...feet },
    // the lip under the heels (none for a calf press)
    ...(calf ? [] : [{ shape: "box", size: [0.7, 0.05, 0.05], at: on(S, 0, 0.1 - 0.0).map((v, i) => (i === 1 ? v - 0.34 : i === 2 ? v + 0.0 : v)), pitch: -45, round: 0.02, colour: "trim", ...feet }]),
    ...pair({ shape: "tube", radius: 0.04, ends: [on(S + 0.05, 0.33, railOff - 0.02), on(S + 0.62, 0.33, railOff - 0.02)], colour: "alloy", ...feet }),
    ...pair({ shape: "tube", radius: 0.03, ends: [on(S, 0.3, calf ? -0.14 : 0.1), on(S + 0.05, 0.33, railOff - 0.02)], colour: "alloy", ...feet }),
    { shape: "box", size: [0.8, 0.08, 0.08], at: on(S + 0.4, 0, railOff - 0.02), pitch: -45, round: 0.025, colour: "alloy", ...feet },
    ...pair({ shape: "tube", radius: 0.03, length: 0.34, at: [0.5, ...on(S + 0.4, 0, railOff - 0.02).slice(1)], colour: "steel", ...feet }),
    ...pair({ shape: "tube", radius: 0.025, length: 0.34, at: [0.5, ...on(S + 0.12, 0, 0.18).slice(1)], colour: "steel", ...feet }),
    ...pair({ shape: "tube", radius: 0.22, length: 0.045, at: [0.54, ...on(S + 0.4, 0, railOff - 0.02).slice(1)], colour: "iron", ...feet }),
    ...pair({ shape: "tube", radius: 0.22, length: 0.045, at: [0.6, ...on(S + 0.4, 0, railOff - 0.02).slice(1)], colour: "iron", ...feet }),
    ...pair({ shape: "tube", radius: 0.18, length: 0.045, at: [0.54, ...on(S + 0.12, 0, 0.18).slice(1)], colour: "iron", ...feet }),
  ];
}

// The plate-loaded hack squat (Hammer Strength Hack Squat): a rounded foot platform on a pedestal at the front, a long floor
// beam, an A-frame carrying two guide rails at the slope of the back, and a carriage with the back pad, two shoulder pads,
// handles and a plate horn each side at its lower rear. `h` is the demo's slope (`at`, `top`, `bottom`, `sole`); the carriage
// parts ride `on: "chest"`, so they keep the numbers of the old demo.
export function hackSquat(h) {
  const { at, top, bottom, sole } = h, carry = { on: "chest" };
  const lowEnd = (side, off) => at(bottom, -0.6, off, side), highEnd = (side, off) => at(top, 1.15, off, side);
  const chestCushion = (size, where, extra = {}) => cushion(size, where, { ...carry, ...extra });
  return [
    // the foot platform, with a heel lip, on a pedestal
    { shape: "box", size: [0.8, 0.07, 0.86], at: [0, sole[1] - 0.04, sole[2] + 0.03], pitch: -35, round: 0.035, colour: "shell" },
    { shape: "box", size: [0.8, 0.06, 0.05], at: [0, sole[1] - 0.2, sole[2] + 0.4], pitch: -35, round: 0.02, colour: "trim" },
    ...pair({ shape: "box", size: [0.08, 0.26, 0.14], at: [0.3, 0.14, sole[2] + 0.2], round: 0.03, colour: "shell" }),
    // the base: a long beam on each side, joined by a bar at each end
    ...pair({ shape: "box", size: [0.08, 0.08, 1.9], at: [0.34, 0.04, -0.45], round: 0.025, colour: "shell" }),
    { shape: "box", size: [0.76, 0.08, 0.1], at: [0, 0.04, 0.5], round: 0.03, colour: "shell" },
    { shape: "box", size: [0.76, 0.08, 0.1], at: [0, 0.04, -1.38], round: 0.03, colour: "shell" },
    ...pair({ shape: "box", size: [0.13, 0.03, 0.17], at: [0.4, 0.015, 0.5], round: 0.014, colour: "trim" }),
    ...pair({ shape: "box", size: [0.13, 0.03, 0.17], at: [0.4, 0.015, -1.38], round: 0.014, colour: "trim" }),
    // the A-frame: a rail beam and a guide rod each side, and a brace down to the rear of the base
    ...pair({ shape: "tube", radius: 0.045, ends: [lowEnd(0.38, -0.34), highEnd(0.38, -0.34)], colour: "shell" }),
    ...pair({ shape: "tube", radius: 0.017, ends: [lowEnd(0.24, -0.28), highEnd(0.24, -0.28)], colour: "steel" }),
    ...pair({ shape: "tube", radius: 0.04, ends: [highEnd(0.38, -0.34), [0.38, 0.05, -1.38]], colour: "shell" }),
    { shape: "tube", radius: 0.04, length: 0.76, at: [0, ...highEnd(0, -0.34).slice(1)], colour: "shell" },
    // the carriage: back pad, shoulder pads, handles, the plate it hangs from and the horns with their plates
    chestCushion([0.5, 0.95, 0.09], [0, 1.2, -0.17], { round: 0.04 }),
    ...pair(chestCushion([0.17, 0.09, 0.26], [0.19, 1.65, -0.04], { round: 0.035 })),
    ...pair({ shape: "tube", radius: 0.017, ends: [[0.32, 1.42, 0.0], [0.32, 1.42, 0.2]], ...carry, colour: "steel" }),
    { shape: "box", size: [0.62, 0.8, 0.07], at: [0, 1.05, -0.26], round: 0.03, colour: "shell", ...carry },
    ...pair({ shape: "tube", radius: 0.03, length: 0.3, at: [0.4, 0.95, -0.34], colour: "steel", ...carry }),
    ...pair({ shape: "tube", radius: 0.21, length: 0.045, at: [0.45, 0.95, -0.34], colour: "iron", ...carry }),
    ...pair({ shape: "tube", radius: 0.21, length: 0.045, at: [0.51, 0.95, -0.34], colour: "iron", ...carry }),
  ];
}

// Hip abduction and adduction (Hammer Strength Select): a reclined seat and back pad, a round thigh pad each side of the knees
// on an arm that swings from the base, foot rests that move with the pads, handles at the sides of the seat, and the stack
// in front. `pads`: the x of the pad centres at rest (outside the knees to push them apart, between them to squeeze them);
// `pivotZ` where they sit along the legs.
export function hipMachine({ pads, padY = 0.62, padZ = 0.3, footX, footY = 0.05, footZ = 0.45 }) {
  const feet = { on: "feet" };
  const rider = (part, side) => ({ ...part, at: [side * part.at[0], part.at[1], part.at[2]], ...(side < 0 ? { mirror: true } : {}), ...feet });
  const both = (part) => [rider(part, 1), rider(part, -1)];
  return [
    ...leaningPad({ sections: [[0.46, -0.45, -0.02], [0.46, 0.02, 0.3], [0.36, 0.34, 0.48]], face: [0, 1.0085, -0.31], pitch: 76, thick: 0.1, role: "back" }),
    cushion([0.44, 0.12, 0.52], [0, 0.385, -0.04], { round: 0.05, pitch: -4, role: "seat" }),
    { shape: "box", size: [0.18, 0.36, 0.34], at: [0, 0.22, -0.1], round: 0.06, colour: "shell" },
    { shape: "box", size: [0.13, 0.1, 2.0], at: [0, 0.06, 0.35], round: 0.03, colour: "shell" },
    { shape: "box", size: [0.8, 0.07, 0.1], at: [0, 0.04, -0.62], round: 0.03, colour: "shell" },
    { shape: "box", size: [0.8, 0.07, 0.1], at: [0, 0.04, 1.3], round: 0.03, colour: "shell" },
    ...pair({ shape: "box", size: [0.13, 0.03, 0.17], at: [0.34, 0.015, -0.62], round: 0.014, colour: "trim" }),
    ...pair({ shape: "box", size: [0.13, 0.03, 0.17], at: [0.34, 0.015, 1.3], round: 0.014, colour: "trim" }),
    ...pair({ shape: "tube", radius: 0.04, ends: [[0.14, 0.4, -0.2], [0.14, 0.85, -0.62]], colour: "shell" }),
    // handles at the sides of the seat
    ...pair({ shape: "tube", radius: 0.02, ends: [[0.3, 0.64, -0.12], [0.3, 0.64, 0.1]], colour: "steel" }),
    ...pair({ shape: "tube", radius: 0.025, ends: [[0.3, 0.64, -0.12], [0.26, 0.45, -0.12]], colour: "shell" }),
    // the pads, their arms and the foot rests move with the feet
    ...both(cushion([0.09, 0.36, 0.28], [pads, padY, padZ], { round: 0.04, colour: "cushion" })),
    ...both({ shape: "box", size: [0.07, 0.5, 0.08], at: [pads + 0.03, 0.3, padZ + 0.02], round: 0.025, colour: "shell" }),
    ...both({ shape: "box", size: [0.16, 0.04, 0.3], at: [footX, footY, footZ], round: 0.02, colour: "trim" }),
    ...stackTower({ at: [0, 1.15] }),
  ];
}

// Standing calf raise (Hammer Strength Select Standing Calf): a foot platform low at the front, the weight stack behind, and
// a yoke of two shoulder pads on an arm back to the stack, which rises as you do. Grips on two uprights beside you.
export function standingCalf() {
  const carry = { on: "chest" };
  return [
    // the platform's top is where the balls of the feet are, and its near edge just behind them: the heels hang off it
    { shape: "box", size: [0.7, 0.112, 0.18], at: [0, 0.056, 0.16], round: 0.015, colour: "shell" },
    { shape: "box", size: [0.7, 0.05, 0.05], at: [0, 0.11, 0.24], round: 0.02, colour: "trim" },
    ...footFrame({ back: -1.0, front: 0.3, across: 0.8, colour: "shell" }),
    ...stackTower({ at: [0, -1.05] }),
    ...pair({ shape: "tube", radius: 0.03, ends: [[0.3, 0.1, 0.36], [0.3, 1.22, 0.36]], colour: "shell" }),
    ...pair({ shape: "tube", radius: 0.017, ends: [[0.26, 1.2, 0.35], [0.26, 1.5, 0.35]], colour: "steel" }),
    // the yoke
    ...pair(cushion([0.14, 0.08, 0.34], [0.2, 1.52, -0.05], { ...carry, round: 0.03 })),
    ...pair({ shape: "tube", radius: 0.035, ends: [[0.2, 1.46, -0.15], [0.2, 1.5, -0.62]], colour: "shell", ...carry }),
    { shape: "box", size: [0.46, 0.08, 0.08], at: [0, 1.5, -0.62], round: 0.025, colour: "shell", ...carry },
  ];
}

// Seated calf raise (Hammer Strength plate-loaded Seated Calf Raise): a seat, a foot platform in front, a big round knee pad
// on a yoke that comes up from behind and rises with the knees, and plate horns at the sides.
export function seatedCalf() {
  const carry = { on: "feet" }; // the knees rise as far as the heels do
  return [
    cushion([0.46, 0.12, 0.46], [0, 0.4, -0.3], { round: 0.05, role: "seat" }),
    { shape: "box", size: [0.18, 0.34, 0.3], at: [0, 0.24, -0.3], round: 0.06, colour: "shell" },
    { shape: "box", size: [0.6, 0.112, 0.18], at: [0, 0.056, 0.61], round: 0.015, colour: "shell" }, // under the balls of the feet only
    { shape: "box", size: [0.6, 0.05, 0.05], at: [0, 0.11, 0.71], round: 0.02, colour: "trim" },
    ...footFrame({ back: -0.8, front: 0.62, across: 0.8, colour: "shell" }),
    ...pair({ shape: "box", size: [0.08, 0.08, 1.42], at: [0.34, 0.04, -0.09], round: 0.025, colour: "shell" }),
    ...pair({ shape: "tube", radius: 0.04, ends: [[0.3, 0.06, -0.3], [0.3, 0.46, -0.3]], colour: "shell" }),
    ...pair({ shape: "tube", radius: 0.05, ends: [[0.3, 0.06, -0.8], [0.3, 1.25, -0.62]], colour: "shell" }),
    { shape: "box", size: [0.7, 0.08, 0.08], at: [0, 1.25, -0.62], round: 0.025, colour: "shell" },
    // the knee yoke and its pad, rising with the hips
    cushion([0.42, 0.14, 0.42], [0, 0.75, 0.2], { ...carry, round: 0.06 }),
    { shape: "box", size: [0.12, 0.1, 0.9], at: [0, 0.86, -0.3], round: 0.03, colour: "shell", ...carry },
    ...pair({ shape: "tube", radius: 0.03, length: 0.4, at: [0.5, 0.86, -0.6], colour: "steel", ...carry }),
    ...pair({ shape: "tube", radius: 0.19, length: 0.045, at: [0.52, 0.86, -0.6], colour: "iron", ...carry }),
    ...pair({ shape: "tube", radius: 0.19, length: 0.045, at: [0.58, 0.86, -0.6], colour: "iron", ...carry }),
  ];
}

// Parts for the machines below.
const bar = (radius, a, b, extra = {}) => ({ shape: "tube", radius, ends: [a, b], colour: "shell", ...extra });
// A weight plate on its peg, at each side: the peg runs out from `inner` to beyond the plate. `plate: false`: the bare peg.
const horns = ({ y, z, inner, at = inner + 0.16, plate = true, radius = 0.17, ...extra }) => pair({ shape: "tube", radius: 0.025, ends: [[inner, y, z], [at + 0.1, y, z]], colour: "steel", ...extra })
  .concat(plate ? pair({ shape: "tube", radius, length: 0.055, at: [at, y, z], colour: "iron", ...extra }) : []);

// The back pad, shoulder pads and grips that ride with the body on a standing squat machine, as on the Hammer Strength
// V-Squat: two upright pads and a shoulder pad over each shoulder. In default standing coordinates (`on: "chest"`).
export function shoulderCarriage() {
  const on = { on: "chest" };
  return [
    cushion([0.36, 0.38, 0.1], [0, 1.1, -0.19], on),
    cushion([0.32, 0.44, 0.09], [0, 1.53, -0.182], on),
    ...pair(cushion([0.15, 0.09, 0.27], [0.2, 1.673, -0.045], on)),
    { shape: "box", size: [0.1, 0.82, 0.06], at: [0, 1.33, -0.255], round: 0.02, colour: "shell", ...on },
    { shape: "box", size: [0.56, 0.06, 0.08], at: [0, 1.66, -0.21], round: 0.025, colour: "shell", ...on },
    ...pair(bar(0.022, [0.27, 1.66, -0.2], [0.32, 1.42, 0.0], on)),
    ...pair(bar(0.014, [0.32, 1.42, 0.0], [0.32, 1.42, 0.2], { ...on, colour: "trim" })),
  ];
}

// The angled foot platform of a squat machine, on its own wedge of frame. `sole`: the point under the feet, leaning 15 degrees.
const footWedge = (sole) => [
  { shape: "box", size: [0.66, 0.05, 0.72], at: [0, sole[1] - 0.024, sole[2] + 0.007], pitch: -15, round: 0.02, colour: "shell" },
  { shape: "box", size: [0.56, 0.012, 0.6], at: [0, sole[1] - 0.001, sole[2] + 0.008], pitch: -15, colour: "dark" },
  ...pair(bar(0.03, [0.3, 0.05, sole[2] + 0.33], [0.3, sole[1] + 0.05, sole[2] + 0.31])),
  ...pair(bar(0.025, [0.3, 0.05, sole[2] - 0.3], [0.3, sole[1] - 0.12, sole[2] - 0.3])),
];

// Hammer Strength V-Squat: the foot wedge in front, and behind the lifter an A-shaped frame with the lever that carries the pads.
export function vSquat(sole) {
  return [
    ...shoulderCarriage(),
    ...footWedge(sole),
    ...footFrame({ back: -1.5, front: sole[2] + 0.34, across: 0.82, colour: "shell" }),
    ...pair(bar(0.04, [0.33, 0.06, -1.45], [0.3, 1.05, -1.02])),
    ...pair(bar(0.035, [0.33, 0.06, -0.72], [0.3, 1.05, -1.02])),
    bar(0.03, [-0.3, 1.05, -1.02], [0.3, 1.05, -1.02]),
    ...[-1, 1].map((side) => ({ shape: "cable", radius: 0.035, from: [side * 0.27, 1.05, -1.02], on: "chest", offset: [side * 0.14, 1.2, -0.26], colour: "alloy" })),
    ...horns({ y: 0.55, z: -1.22, inner: 0.34, at: 0.47 }),
    ...horns({ y: 1.05, z: -0.3, inner: 0.08, at: 0.38, on: "chest" }),
  ];
}

// Hammer Strength Pendulum-X Squat: a tall looped frame at each side, the pads on a long arm that swings about `pivot`
// behind the lifter.
export function pendulumSquat(sole, pivot = [0.1, -1.9]) {
  const [py, pz] = pivot, x = 0.56;
  const loop = [[x, 0.06, sole[2] + 0.2], [x, 1.25, sole[2] + 0.12], [x, 1.85, -0.55], [x, 1.85, -1.15], [x, 0.06, -1.7]];
  return [
    ...shoulderCarriage(),
    ...footWedge(sole),
    ...loop.slice(1).flatMap((end, i) => pair(bar(0.04, loop[i], end, { colour: "alloy" }))),
    ...pair(bar(0.04, [x, 0.06, -2.05], [x, 0.06, sole[2] + 0.36], { colour: "alloy" })),
    bar(0.035, [-x, 1.85, -1.15], [x, 1.85, -1.15], { colour: "alloy" }),
    bar(0.04, [-x, 0.06, -2.0], [x, 0.06, -2.0], { colour: "alloy" }),
    bar(0.04, [-x, 0.06, sole[2] + 0.36], [x, 0.06, sole[2] + 0.36], { colour: "alloy" }),
    bar(0.05, [-0.4, py, pz], [0.4, py, pz]),
    ...pair(bar(0.035, [0.4, 0.04, pz], [0.4, py + 0.05, pz])),
    ...[-1, 1].map((side) => ({ shape: "cable", radius: 0.042, from: [side * 0.3, py, pz], on: "chest", offset: [side * 0.12, 1.12, -0.27], colour: "shell" })),
    ...horns({ y: 1.0, z: -0.34, inner: 0.08, at: 0.4, on: "chest" }),
    ...horns({ y: 0.5, z: -1.55, inner: 0.58, at: 0.66 }),
  ];
}

// Hammer Strength Belt Squat: two raised platforms, the belt's chain running down between them, and in front the frame with
// two tall handles and the plate-loaded lever.
export function beltSquat() {
  return [
    ...pair({ shape: "box", size: [0.34, 0.05, 0.76], at: [0.26, 0.275, -0.05], round: 0.018, colour: "shell" }),
    ...pair({ shape: "box", size: [0.3, 0.012, 0.7], at: [0.26, 0.299, -0.05], colour: "dark" }),
    ...pair(bar(0.03, [0.38, 0.03, -0.36], [0.38, 0.26, -0.36])),
    ...pair(bar(0.03, [0.38, 0.03, 0.26], [0.38, 0.26, 0.26])),
    ...footFrame({ back: -0.42, front: 1.15, across: 0.9, colour: "shell" }),
    ...pair(bar(0.035, [0.4, 0.05, -0.36], [0.4, 0.05, 1.15])),
    // the handles: tall uprights with a grip towards the lifter
    ...pair(bar(0.028, [0.32, 0.06, 0.44], [0.32, 1.75, 0.44])),
    ...pair(bar(0.016, [0.27, 1.4, 0.19], [0.27, 1.4, 0.39], { colour: "trim" })),
    ...pair(bar(0.016, [0.27, 1.4, 0.39], [0.32, 1.4, 0.44])),
    ...pair(bar(0.04, [0.38, 0.05, 1.1], [0.34, 0.9, 0.95])),
    bar(0.03, [-0.34, 0.9, 0.95], [0.34, 0.9, 0.95]),
    // the lever under the platforms' level, and the chain from it up to the belt
    ...pair(bar(0.035, [0.3, 0.42, 1.02], [0.06, 0.14, 0.03], { colour: "alloy" })),
    bar(0.028, [-0.07, 0.14, 0.02], [0.07, 0.14, 0.02], { colour: "alloy" }),
    ...horns({ y: 0.34, z: 0.73, inner: 0.19, at: 0.62 }),
    { shape: "cable", radius: 0.012, from: [0, 0.14, 0.02], on: "pelvis", offset: [0, 0.9, 0.0], colour: "steel" },
    { shape: "tube", radius: 0.17, length: 0.12, at: [0, 0.99, 0.0], turn: 90, on: "pelvis", colour: "pad" },
  ];
}

// Hammer Strength Glute Drive: a low bench behind the shoulders, a rounded pad across the hips on two arms that hinge behind,
// plate pegs at the pad, grips beside it and an angled rest for the feet.
export function gluteDrive({ plates = true } = {}) {
  const hips = { on: "pelvis" };
  return [
    cushion([0.66, 0.13, 0.42], [0, 0.36, -0.81], { round: 0.05, role: "seat" }),
    ...pair(bar(0.035, [0.27, 0.03, -0.93], [0.27, 0.34, -0.9])),
    ...pair(bar(0.035, [0.27, 0.03, -0.62], [0.27, 0.34, -0.66])),
    ...footFrame({ back: -0.96, front: 0.74, across: 0.86, colour: "shell" }),
    ...pair(bar(0.035, [0.42, 0.05, -0.96], [0.42, 0.05, 0.74])),
    ...pair(bar(0.04, [0.42, 0.05, -0.45], [0.42, 0.32, -0.45])),
    ...[-1, 1].map((side) => ({ shape: "cable", radius: 0.035, from: [side * 0.42, 0.32, -0.45], on: "pelvis", offset: [side * 0.33, 1.03, 0.16], colour: "alloy" })),
    { shape: "tube", radius: 0.075, length: 0.44, at: [0, 1.03, 0.17], colour: "cushion", ...hips },
    ...pair(bar(0.03, [0.21, 1.03, 0.17], [0.36, 1.03, 0.17], hips)),
    ...pair(bar(0.018, [0.34, 1.03, 0.17], [0.34, 1.24, 0.22], { colour: "trim", ...hips })),
    ...horns({ y: 1.03, z: 0.17, inner: 0.34, at: 0.52, plate: plates, radius: 0.18, ...hips }),
  ];
}

// Hammer Strength Select Hip and Glute: a platform between two looped rails, the stack in front with a grip bar, and beside
// the working hip the round cam whose arm carries the roller behind the leg. `pivot` [y, z] is level with the hip.
export function hipAndGlute({ pivot = [1.0, -0.05] } = {}) {
  const [py, pz] = pivot, x = 0.34; // the arm is drawn from the cam to the foot, not as a lever: the leg does not swing on a true circle
  return [
    { shape: "box", size: [0.66, 0.06, 0.62], at: [0, 0.03, 0.02], round: 0.02, colour: "shell" },
    { shape: "box", size: [0.56, 0.012, 0.54], at: [0, 0.062, 0.02], colour: "dark" },
    ...[[-0.4, -0.22, 0.3], [-0.4, 0.3, 0.3]].flatMap(([side, a, b]) => [bar(0.022, [side, 0.03, a], [side, 0.66, a]), bar(0.022, [side, 0.03, b], [side, 0.66, b])]),
    bar(0.022, [-0.4, 0.66, -0.22], [-0.4, 0.66, 0.3]),
    ...footFrame({ back: -0.35, front: 1.2, across: 0.9, colour: "shell" }),
    ...stackTower({ at: [0, 0.98], width: 0.44, depth: 0.4, height: 1.6 }),
    ...pair(bar(0.03, [0.22, 1.5, 0.8], [0.22, 1.5, 0.45])),
    { shape: "tube", radius: 0.017, length: 0.5, at: [0, 1.5, 0.45], colour: "trim" },
    // the cam at the hip, on an upright from the base, and the arm down to the roller
    bar(0.05, [x + 0.12, 0.05, pz + 0.22], [x + 0.1, py, pz]),
    { shape: "tube", radius: 0.15, length: 0.03, at: [x + 0.06, py, pz], colour: "alloy" },
    { shape: "tube", radius: 0.05, length: 0.06, at: [x + 0.09, py, pz], colour: "dark" },
    { shape: "cable", radius: 0.03, from: [x, py, pz], by: "foot", side: 1, offset: [x - 0.12, 0.11, -0.05], colour: "alloy" },
    bar(0.025, [x, 0.44, pz + 0.07], [0.24, 0.44, pz + 0.07], { colour: "alloy", on: "feet" }),
    ...roller({ length: 0.2, radius: 0.058, at: [0.13, 0.44, pz + 0.07], on: "feet" }),
  ];
}

// A standing leg curl with the parts of the Hammer Strength Kneeling Leg Curl (no photo of a standing one was found): a pad
// for the thighs and one for the forearms, the lever hinged level with the working knee, and its roller behind the ankle.
export function standingLegCurl({ plates = false } = {}) {
  const [py, pz] = [0.56, -0.1], x = 0.3; // the hub is level with the knee; the arm is drawn from it to the foot
  return [
    cushion([0.46, 0.34, 0.1], [0, 0.82, 0.155], { pitch: 8, role: "back" }),
    cushion([0.52, 0.09, 0.2], [0, 1.0, 0.27], { pitch: 10 }),
    ...pair(bar(0.016, [0.28, 1.1, 0.22], [0.28, 1.1, 0.4], { colour: "trim" })),
    ...pair(bar(0.022, [0.28, 1.1, 0.38], [0.22, 0.95, 0.3])),
    { shape: "box", size: [0.12, 1.0, 0.12], at: [0, 0.52, 0.3], round: 0.04, colour: "shell" },
    bar(0.035, [0, 0.82, 0.3], [0, 0.82, 0.14]),
    { shape: "box", size: [0.5, 0.04, 0.5], at: [0, 0.03, -0.1], round: 0.015, colour: "dark" },
    ...footFrame({ back: -0.35, front: plates ? 0.7 : 1.0, across: 0.8, colour: "shell" }),
    bar(0.04, [0.38, 0.05, 0.3], [x + 0.06, py, pz]),
    bar(0.03, [0.38, 0.05, 0.3], [0, 0.45, 0.3]),
    { shape: "tube", radius: 0.12, length: 0.03, at: [x + 0.04, py, pz], colour: "alloy" },
    { shape: "tube", radius: 0.045, length: 0.06, at: [x + 0.07, py, pz], colour: "dark" },
    { shape: "cable", radius: 0.03, from: [x, py, pz], by: "foot", side: 1, offset: [x - 0.12, 0.095, -0.135], colour: "alloy" },
    bar(0.025, [x, 0.2, -0.235], [0.2, 0.2, -0.235], { colour: "alloy", on: "feet" }),
    ...roller({ length: 0.18, radius: 0.052, at: [0.12, 0.2, -0.235], on: "feet" }),
    ...(plates
      ? [bar(0.022, [0.36, 0.34, 0.3], [0.62, 0.34, 0.3], { colour: "steel" }), { shape: "tube", radius: 0.17, length: 0.05, at: [0.5, 0.34, 0.3], colour: "iron" }]
      : stackTower({ at: [0, 0.74], width: 0.4, depth: 0.4, height: 1.2 })),
  ];
}

// The seated leg press, after the Life Fitness Axiom Leg Press: a low base, a bench seat with a reclined back, the stack
// in its tall housing beside them, and two textured foot pads on arms that swing out from the frame. `hip` [x, y, z] of the
// lifter; `plate`: the point the foot pads are drawn at in the rest pose; the pads and arms go with the feet.
export function seatedLegPress({ hip, plate }) {
  const [, y, z] = hip, feet = { on: "feet" }, [, py, pz] = plate;
  return [
    cushion([0.44, 0.1, 0.52], [0, y - 0.12, z - 0.02], { round: 0.045, role: "seat" }),
    ...leaningPad({ sections: [[0.44, -0.3, 0.18], [0.36, 0.22, 0.5]], face: [0, y + 0.36, z - 0.2], pitch: 75, thick: 0.11, role: "back" }),
    ...footFrame({ back: z - 0.4, front: pz + 0.3, across: 0.86, colour: "shell" }),
    ...pair(bar(0.045, [0.24, 0.1, z - 0.32], [0.24, y - 0.12, z - 0.12])),
    ...pair(bar(0.045, [0.24, 0.1, z + 0.3], [0.24, y - 0.12, z + 0.12])),
    ...pair(bar(0.03, [0.24, y - 0.12, z - 0.22], [0.24, y - 0.12, z + 0.22])),
    bar(0.045, [0, y - 0.12, z], [0, y - 0.12, z + 0.2]),
    ...pair(bar(0.022, [0.33, y - 0.02, z - 0.02], [0.33, y - 0.02, z + 0.14], { colour: "trim" })),
    ...pair(bar(0.02, [0.33, y - 0.02, z - 0.02], [0.24, y - 0.12, z - 0.02])),
    ...stackTower({ at: [-0.78, z + 0.45], width: 0.4, depth: 0.5, height: 1.6 }),
    ...pair(cushion([0.3, 0.34, 0.07], [0.19, py, pz], { colour: "dark", round: 0.028, ...feet })),
    bar(0.035, [-0.34, py - 0.05, pz + 0.07], [0.34, py - 0.05, pz + 0.07], feet),
    ...[-1, 1].map((side) => ({ shape: "cable", radius: 0.045, from: [side * 0.34, 0.1, pz - 0.2], by: "foot", side, offset: [side * 0.15, -0.09, 0.2], colour: "shell" })),
  ];
}

// A vertical leg press. No photo of one was found, so its shape is the common one: a pad on the floor, the foot plate
// overhead on two upright guide rails, plate pegs at the sides. `on(s)`: a point s above the hips.
export function verticalLegPress(on) {
  const feet = { on: "feet" }, [, y, z] = on(1.04);
  return [
    cushion([0.5, 0.1, 1.2], [0, 0.355, -0.6], { round: 0.045, role: "seat" }),
    ...footFrame({ back: -1.25, front: 0.25, across: 1.3, colour: "shell" }),
    ...pair(bar(0.03, [0.2, 0.05, -1.1], [0.2, 0.34, -1.05])),
    ...pair(bar(0.03, [0.2, 0.05, -0.25], [0.2, 0.34, -0.3])),
    ...pair(bar(0.028, [0.52, 0.05, z], [0.52, 2.25, z], { colour: "steel" })),
    ...pair(bar(0.04, [0.6, 0.05, z - 0.45], [0.55, 2.25, z])),
    bar(0.04, [-0.55, 2.25, z], [0.55, 2.25, z]),
    ...pair(bar(0.022, [0.33, 0.57, -0.6], [0.33, 0.57, -0.4], { colour: "trim" })),
    ...pair(bar(0.022, [0.33, 0.57, -0.5], [0.24, 0.4, -0.5])),
    { shape: "box", size: [0.7, 0.05, 0.6], at: [0, y, z], round: 0.018, colour: "shell", ...feet },
    { shape: "box", size: [0.6, 0.012, 0.52], at: [0, y - 0.029, z], colour: "dark", ...feet },
    ...pair(bar(0.04, [0.34, y + 0.03, z], [0.58, y + 0.03, z], feet)),
    ...horns({ y: y + 0.2, z, inner: 0.55, at: 0.69, ...feet }),
    ...pair(bar(0.03, [0.55, y, z], [0.55, y + 0.22, z], feet)),
  ];
}
