// The dips that hold the whole body up on bars or rings: one movement, used by every one of them (exercise-demos-arms.js,
// exercise-demos-torso.js and exercise-demos-chest-more.js pick theirs from here). Changed 2026-12-22: the body used to ride
// straight down and up like a lift. A real one tips forward as it goes down: the shoulders travel ahead of the hands, the hips stay
// where they are behind them, and all of it comes back on the way up, the head first (John's recording of a weighted dip, for the
// flow; the depth, the lean and the elbows are from the studies in the Hypertrophy Evidence Reference, "Exercise form").
//
// A dip is given by where the shoulders go and how far the trunk leans; where the hips must be for that is worked out here.

import { add, sub, rotate, solvePose, quatAxis, JOINTS, LIMBS } from "./body-rig.js";

const pair = (part) => [part, part.ends === undefined ? { ...part, at: [-part.at[0], part.at[1], part.at[2]] } : { ...part, ends: part.ends.map(([x, y, z]) => [-x, y, z]) }];
export const DIP_BARS = [
  ...pair({ shape: "tube", radius: 0.017, ends: [[0.3, 1.15, -0.35], [0.3, 1.15, 0.35]], colour: "steel" }),
  ...pair({ shape: "box", size: [0.07, 1.2, 0.07], at: [0.3, 0.6, 0.35], colour: "frame" }),
  ...pair({ shape: "box", size: [0.07, 1.2, 0.07], at: [0.3, 0.6, -0.35], colour: "frame" }),
  ...pair({ shape: "box", size: [0.07, 0.05, 1.1], at: [0.3, 0.025, 0], colour: "frame" }),
];

const HAND = { at: [0.3, 1.15, 0], bar: [0, 0, 1], palm: [-1, 0, 0] };
// The trunk with its shoulders at `shoulder` [y, z], and the legs below it: `thigh` degrees forward of straight down,
// `shin` behind it, `toes` how far they point down.
const moment = ({ shoulder: [y, z], pitch, spine, chest, neck, head, shrug, protract, elbow, thigh, shin, toes = 40 }) => {
  const body = { pelvis: { at: [0, 0, 0], pitch }, spine, chest, neck, head, shrug, protract, elbow };
  const { bones } = solvePose({ ...body, hand: HAND, foot: { at: [0.12, -1, 0] }, knee: [0.1, 0, 1] }, { l: 0, r: 0 });
  const [, sy, sz] = bones["armSwing.l"].to, at = [0, y - sy, z - sz];
  const hip = add(rotate(quatAxis([1, 0, 0], pitch), sub(JOINTS.hip, JOINTS.pelvis)), at);
  const down = (long, degrees) => [0, -long * Math.cos(degrees * Math.PI / 180), long * Math.sin(degrees * Math.PI / 180)];
  const [, footY, footZ] = add(hip, add(down(LIMBS.thigh, thigh), down(LIMBS.shin, -shin)));
  return { ...body, pelvis: { at, pitch }, foot: { at: [0.12, footY, footZ], turn: 8, pitch: toes } };
};

// Top, on the way (`at` of it) and bottom. The lean runs ahead of the descent, so that the shoulders are over the hands before the elbows
// bend far; on the way up it is the last to go. `flow` (demo-motion.js) lets the hips follow the shoulders instead of turning with them.
const dip = ({ top, half, bottom, at = 0.5 }) => ({
  rest: { ...moment(top), hand: HAND, knee: [0.1, 0, 1] },
  through: [[at, moment({ ...top, ...half })]],
  far: moment({ ...top, ...bottom }),
  lowers: true,
  stance: "hanging",
  flow: { pelvis: 0.02 },
  effort: { pelvis: { at: [0, 0, 0], pitch: -1 }, spine: -2, chest: -4, neck: -5, head: -7, shrug: 2 },
  time: { out: 1.9, back: 1.4 },
  view: { yaw: -70, tilt: 8, centre: [0, 1.05, -0.05], width: 2.2, height: 2.6 },
});

// For the triceps: elbows back and close to the body, the trunk from nearly upright to about 35 degrees.
const TRICEPS = {
  top: { shoulder: [1.838, -0.02], pitch: 9, spine: 1, chest: 2, neck: 4, head: 6, shrug: -4, protract: 5, elbow: [0.45, 0.1, -1], thigh: 14, shin: 58 },
  half: { shoulder: [1.69, 0.08], pitch: 20, spine: 3, chest: 4, neck: 1, head: 5, shrug: -2, protract: 2, thigh: 17, shin: 56 },
  bottom: { shoulder: [1.495, 0.15], pitch: 26, spine: 4, chest: 6, neck: -2, head: 4, shrug: 1, protract: -4, thigh: 20, shin: 54 },
};
export const TRICEPS_DIP = dip(TRICEPS);
// The same on an assisted machine: kneeling on its pad, so that the thighs hang straight and the shins lie level.
const kneel = { thigh: 6, shin: 86, toes: 70 };
export const ASSISTED_DIP = dip({ top: { ...TRICEPS.top, ...kneel }, half: { ...TRICEPS.half, ...kneel }, bottom: { ...TRICEPS.bottom, ...kneel } });

// Over one straight bar the body can't pass between the hands: it stays behind the bar, so it leans more and the hips go further back.
const behind = { thigh: 8, shin: 62 };
export const STRAIGHT_BAR_DIP = dip({
  top: { ...TRICEPS.top, shoulder: [1.83, -0.055], pitch: 13, ...behind },
  half: { ...TRICEPS.half, shoulder: [1.69, 0.06], pitch: 29, ...behind },
  bottom: { ...TRICEPS.bottom, shoulder: [1.5, 0.105], pitch: 43, ...behind },
});

// For the chest: leaning from the start and more at the bottom, chin tucked, elbows out to the sides.
export const CHEST_DIP = dip({
  top: { shoulder: [1.835, 0.03], pitch: 20, spine: 3, chest: 4, neck: 4, head: 5, shrug: -3, protract: 8, elbow: [0.9, 0.2, -1], thigh: 16, shin: 64 },
  half: { shoulder: [1.68, 0.12], pitch: 32, spine: 5, chest: 6, neck: 0, head: 4, shrug: -1, protract: 2, elbow: [1, 0.25, -0.9], thigh: 18, shin: 62 },
  bottom: { shoulder: [1.49, 0.185], pitch: 37, spine: 5, chest: 8, neck: -4, head: 2, shrug: 1, protract: -4, elbow: [1, 0.3, -0.8], thigh: 20, shin: 60 },
});
