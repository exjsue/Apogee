// The leg demos (squats, presses, lunges, curls, deadlifts, hip work, calves). The same data as exercise-demos.js
// explains: a movement between two poses, the equipment round the body and the written steps. Kept in a file of its own,
// which exercise-demos.js adds to DEMOS. Form and its sources: the Hypertrophy Evidence Reference, "Exercise form".
// Lengths: the body is 2 tall, so 1 is about 90 cm.

import { pair, leaningPad, roller, weightStack, footFrame } from "./machine-parts.js";

const both = (part) => [part, { ...part, at: [-part.at[0], part.at[1], part.at[2]], turn: part.turn === undefined ? undefined : -part.turn }];
// Vertical rails for a bar that only goes up and down, and the frame that holds them, `off` in front of them or behind.
const smithRails = (z, off = -0.12) => [
  ...both({ shape: "tube", radius: 0.014, length: 2.1, at: [0.62, 1.08, z], turn: 90, colour: "steel" }),
  ...both({ shape: "box", size: [0.07, 2.2, 0.07], at: [0.62, 1.1, z + off], colour: "frame" }),
  ...both({ shape: "box", size: [0.07, 0.05, 1.1], at: [0.62, 0.025, z], colour: "frame" }),
  ...both({ shape: "box", size: [0.07, 0.05, 0.2], at: [0.62, 2.15, z + off / 2], colour: "frame" }),
  { shape: "box", size: [1.31, 0.07, 0.07], at: [0, 2.17, z + off], colour: "frame" },
];
const dumbbells = [
  { shape: "tube", radius: 0.016, length: 0.17, on: "hand", colour: "steel" },
  ...both({ shape: "tube", radius: 0.07, length: 0.085, at: [0.115, 0, 0], on: "hand", colour: "iron" }),
];
// The Nordic curl: the hips swing about the knees on the floor, the body in one line.
const NORDIC = { pelvis: (pitch) => ({ at: [0, 0.57, 0.0], pitch }) };
const longBar = [
  { shape: "tube", radius: 0.015, length: 2.2, on: "hands", colour: "steel" },
  ...both({ shape: "tube", radius: 0.22, length: 0.05, at: [0.8, 0, 0], on: "hands", colour: "iron" }),
  ...both({ shape: "tube", radius: 0.17, length: 0.04, at: [0.85, 0, 0], on: "hands", colour: "iron" }),
];
const bothEnds = (part) => [part, { ...part, ends: part.ends.map(([x, y, z]) => [-x, y, z]) }];
// A barbell on the ribcage (placed at rest), with `big` plates each side.
const barOnChest = (at) => [
  { shape: "tube", radius: 0.015, length: 2.1, at, on: "chest", colour: "steel" },
  ...both({ shape: "tube", radius: 0.25, length: 0.05, at: [0.78, at[1], at[2]], on: "chest", colour: "iron" }),
  ...both({ shape: "tube", radius: 0.2, length: 0.04, at: [0.83, at[1], at[2]], on: "chest", colour: "iron" }),
  ...both({ shape: "tube", radius: 0.028, length: 0.3, at: [0.9, at[1], at[2]], on: "chest", colour: "steel" }),
];

// The 45 degree leg press: the sled runs up a slope that points `up` forward, the seat back leans against its own slope.
const PRESS = (() => {
  const angle = Math.PI / 4, u = [0, Math.sin(angle), Math.cos(angle)], down = [0, -Math.sin(angle), Math.cos(angle)];
  const hip = [0.09, 0.36, -0.6], on = (s, side = 0, off = 0) => [side, hip[1] + s * u[1] + off * down[1], hip[2] + s * u[2] + off * down[2]];
  const back = 40 * Math.PI / 180, torso = [0, Math.sin(back), -Math.cos(back)], facing = [0, Math.cos(back), Math.sin(back)];
  const along = (s, off) => [0, hip[1] + s * torso[1] + off * facing[1], hip[2] + s * torso[2] + off * facing[2]];
  const near = 0.68, far = 0.85, sled = 0.125; // ankle distance from the hip, and the sole's plate beyond the ankle
  const ankle = (s, side) => on(s, side);
  return { u, hip, near, far, ankle, along, on, sled, facing, torso };
})();

// Machines where the back rides a pad up and down a slope while the feet stay on a plate. `top` and `bottom` are where the
// hip joint is, `ankle` the feet; the pad lies along the line between the two hips (up and back).
const slope = ({ ankle, top, bottom, plateTilt }) => {
  const line = [0, top[1] - bottom[1], top[2] - bottom[2]], size = Math.hypot(line[1], line[2]);
  const t = [0, line[1] / size, line[2] / size], face = [0, -t[2], t[1]]; // along the back, and out of the chest
  const lean = -(90 - Math.atan2(t[1], -t[2]) * 180 / Math.PI);
  const at = (hip, s, off, side = 0) => [side, hip[1] + s * t[1] + off * face[1], hip[2] + s * t[2] + off * face[2]];
  const pelvis = (hip) => ({ at: [0, hip[1] + 0.02, hip[2]], pitch: lean });
  const tilt = plateTilt * Math.PI / 180, sole = [0, ankle[1] - 0.105 * Math.cos(tilt), ankle[2] + 0.105 * Math.sin(tilt)];
  return { t, face, lean, at, pelvis, sole, ankle, top, bottom };
};
const V = slope({ ankle: [0.2, 0.27, 0], top: [0.09, 0.95, -0.46], bottom: [0.09, 0.6, -0.4], plateTilt: 15 });
const PEND = slope({ ankle: [0.2, 0.27, 0], top: [0.09, 0.95, -0.5], bottom: [0.09, 0.6, -0.36], plateTilt: 15 });
const HACK = slope({ ankle: [0.2, 0.27, 0], top: [0.09, 0.93, -0.55], bottom: [0.09, 0.64, -0.29], plateTilt: 35 });

// The leg extension machine, made from photos of the real one: a padded back and seat with thickness on a frame with feet,
// a housed weight stack behind, a lever with a hub at each knee and a thick shin roller. The lever pivot is [y, z] = [0.61, 0.47], at the knee: the
// seat slopes up to it under the thighs, which stay on it through the whole rep.
const LEVER = { on: "lever", by: "foot", pivot: [0.61, 0.47] };
const LEG_EXTENSION_MACHINE = [
  ...leaningPad({ sections: [[0.48, -0.46, -0.04], [0.42, -0.05, 0.2], [0.34, 0.19, 0.46]], face: [0, 0.98, -0.2], pitch: 78, role: "back" }),
  { shape: "box", size: [0.44, 0.13, 0.52], at: [0, 0.405, 0.06], pitch: -7, round: 0.055, colour: "cushion", role: "seat" },
  ...footFrame({ back: -0.45, front: 0.22, across: 0.7, colour: "alloy" }),
  // The frame sits behind the roller, which is out in front of it: on the stack side (x < 0) a thick upright rises from the
  // feet to the pivot hub, carrying the lever. On the near side the leg only holds up the seat.
  { shape: "tube", radius: 0.055, ends: [[-0.33, 0.07, 0.22], [-0.33, 0.61, 0.46]], colour: "alloy" },
  { shape: "tube", radius: 0.045, ends: [[-0.33, 0.61, 0.46], [-0.3, 0.33, -0.12]], colour: "alloy" },
  { shape: "tube", radius: 0.045, ends: [[0.3, 0.36, 0.34], [0.3, 0.33, -0.12]], colour: "alloy" },
  { shape: "tube", radius: 0.05, ends: [[0.33, 0.07, 0.22], [0.3, 0.36, 0.34]], colour: "alloy" },
  ...pair({ shape: "tube", radius: 0.045, ends: [[0.3, 0.33, -0.12], [0.3, 0.07, -0.42]], colour: "alloy" }),
  { shape: "tube", radius: 0.04, length: 0.6, at: [0, 0.3, -0.1], colour: "alloy" },
  ...pair({ shape: "tube", radius: 0.022, ends: [[0.3, 0.36, 0.0], [0.3, 0.62, 0.0]], colour: "alloy" }),
  ...pair({ shape: "tube", radius: 0.02, ends: [[0.3, 0.62, -0.09], [0.3, 0.62, 0.09]], colour: "trim" }),
  // the seat adjuster behind the back pad: a cross bar and a linkage down to the frame
  { shape: "box", size: [0.34, 0.06, 0.06], at: [0, 0.5, -0.36], round: 0.02, colour: "alloy" },
  ...pair({ shape: "tube", radius: 0.022, ends: [[0.17, 0.5, -0.36], [0.3, 0.33, -0.12]], colour: "alloy" }),
  // the lever: one big round hub at the knee on the stack side, one solid wide arm down to the roller, which reaches out
  // across both shins and ends in a free capped end on the near side; a bracket joins the hub to the weight stack
  { shape: "tube", radius: 0.09, length: 0.07, at: [-0.34, 0.61, 0.47], colour: "shell" },
  { shape: "tube", radius: 0.06, length: 0.04, at: [-0.37, 0.61, 0.47], colour: "dark" },
  { shape: "box", size: [0.07, 0.42, 0.075], at: [-0.225, 0.425, 0.485], pitch: 5, round: 0.025, colour: "shell", ...LEVER },
  { shape: "box", size: [0.07, 0.11, 0.11], at: [-0.225, 0.25, 0.5], round: 0.03, colour: "shell", ...LEVER },
  ...roller({ length: 0.4, radius: 0.062, at: [0, 0.24, 0.5], lever: LEVER }),
  { shape: "tube", radius: 0.045, ends: [[-0.33, 0.61, 0.46], [-0.5, 0.66, 0.3]], colour: "shell", role: "stack" },
  ...weightStack({ at: [-0.64, 0.02] }),
];

export const LEG_DEMOS = {
  "seed-leg-press": {
    rest: {
      pelvis: { at: [0, PRESS.hip[1] + 0.02, PRESS.hip[2]], pitch: -50 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.33, 0.44, -0.68], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.5, -1, -0.3],
      foot: { at: PRESS.ankle(PRESS.far, 0.19), turn: 12, pitch: -135 }, knee: [0.3, 0.6, -0.5],
    },
    far: { foot: { at: PRESS.ankle(PRESS.near, 0.19), turn: 12, pitch: -135 } },
    lowers: true,
    stance: "lying",
    effort: { neck: 0, head: 0 },
    time: { out: 2.0, back: 1.4 },
    view: { yaw: -85, tilt: 6, centre: [0, 0.68, -0.15], width: 2.1, height: 1.6 },
    equipment: [
      { shape: "box", size: [0.5, 0.07, 0.95], at: PRESS.along(0.4, -0.12), pitch: 40, colour: "pad" },
      { shape: "box", size: [0.4, 0.08, 0.5], at: [0, PRESS.hip[1] - 0.15, PRESS.hip[2] + 0.02], colour: "pad" },
      ...both({ shape: "box", size: [0.05, 0.4, 0.05], at: [0.3, 0.2, PRESS.hip[2] + 0.02], colour: "frame" }),
      ...bothEnds({ shape: "tube", radius: 0.025, ends: [PRESS.on(-0.3, 0.42, 0.3), PRESS.on(1.4, 0.42, 0.3)], colour: "frame" }),
      { shape: "box", size: [0.9, 0.05, 0.06], at: [0, 0.03, PRESS.hip[2] - 0.2], colour: "frame" },
      // the sled: its plate, the arms behind it that carry the weights, and the weights
      { shape: "box", size: [0.72, 0.78, 0.04], at: PRESS.on(PRESS.far + PRESS.sled, 0, 0.1), pitch: -45, on: "feet", colour: "frame" },
      ...bothEnds({ shape: "tube", radius: 0.025, ends: [PRESS.on(PRESS.far + PRESS.sled, 0.4, 0.28), PRESS.on(PRESS.far + PRESS.sled, 0.4, -0.2)], on: "feet", colour: "steel" }),
      ...both({ shape: "tube", radius: 0.14, length: 0.04, at: [0.52, ...PRESS.on(PRESS.far + PRESS.sled, 0, 0.3).slice(1)], turn: 0, on: "feet", colour: "iron" }),
      ...both({ shape: "tube", radius: 0.12, length: 0.04, at: [0.57, ...PRESS.on(PRESS.far + PRESS.sled, 0, 0.3).slice(1)], turn: 0, on: "feet", colour: "iron" }),
    ],
    steps: [
      "Set the seat so that your knees are bent to about a right angle, or a little more, when the sled is at its lowest and your hips stay on the seat. Put your feet flat on the plate, about shoulder width apart, with your toes turned out a little.",
      "Hold the handles at the sides of the seat and keep your head and back on the pad.",
      "Push the plate away until your legs are almost straight, without locking your knees.",
      "Let the plate come back slowly until your knees are bent as far as they go without your hips lifting off the seat or your lower back rounding.",
      "Push through the whole foot, keeping your knees in line with your toes.",
    ],
    warning: "Stop lowering before your hips lift off the seat. Never lock your knees at the top, and put the safety stops in place before you start.",
  },
  "Front_Barbell_Squat": {
    rest: {
      pelvis: { at: [0, 1.015, 0.055], pitch: 3 }, spine: 0, chest: 0, neck: -2, head: -2, shrug: 3, protract: -10,
      hand: { at: [0.22, 1.55, 0.02], bar: [-1, 0, 0], palm: [0, 0.7, 0.4], frame: "chest" }, elbow: [0.1, 0.1, 1],
      foot: { at: [0.19, 0.105, -0.05], turn: 18 }, knee: [0.3, 0, 1],
    },
    far: { pelvis: { at: [0, 0.42, -0.2], pitch: 34 }, spine: 2, chest: 0, neck: -14, head: -10, knee: [0.42, 0, 1] },
    lowers: true,
    stance: "standing",
    effort: { pelvis: { at: [0, 0.012, -0.012], pitch: 5 }, spine: 2, chest: 2, neck: -5, head: -4 },
    time: { out: 1.9, back: 1.3 },
    view: { yaw: -38, tilt: 8, centre: [0, 0.98, -0.02], width: 2.1, height: 2.3 },
    equipment: barOnChest([0, 1.55, 0.02]),
    steps: [
      "Use a rack, with its safety bars just below your lowest point.",
      "Rest the bar on the front of your shoulders, with your elbows up and pointing forward, so that the bar can't roll.",
      "Stand with your feet about shoulder width apart and your toes turned out a little.",
      "Sit down and back, bending your hips and knees together, and keep your elbows high so that your chest stays tall.",
      "Keep your whole foot on the floor and go as deep as you can with your heels down and your back flat. If you can't hold the bar on your fingers, you can cross your arms over it instead.",
      "Drive up through the middle of your feet until you stand tall.",
    ],
    warning: "If your elbows drop, the bar rolls forward. Lower it onto the safety bars and start with an empty bar.",
  },
  Goblet_Squat: {
    rest: {
      pelvis: { at: [0, 1.015, 0.055], pitch: 3 }, spine: 0, chest: 0, neck: -2, head: -2, shrug: 0, protract: 0,
      hand: { at: [0.085, 1.36, 0.2], bar: [0, 1, 0], palm: [-1, 0, 0], frame: "chest" }, elbow: [0.4, -1, 0.1],
      foot: { at: [0.2, 0.105, -0.05], turn: 20 }, knee: [0.3, 0, 1],
    },
    far: { pelvis: { at: [0, 0.4, -0.2], pitch: 36 }, spine: 2, chest: 0, neck: -14, head: -10, knee: [0.45, 0, 1] },
    lowers: true,
    stance: "standing",
    effort: { pelvis: { at: [0, 0.01, -0.01], pitch: 4 }, spine: 1, chest: 1, neck: -4, head: -3 },
    time: { out: 1.9, back: 1.3 },
    view: { yaw: -38, tilt: 8, centre: [0, 0.98, 0.0], width: 2.0, height: 2.3 },
    equipment: [
      { shape: "tube", radius: 0.09, length: 0.17, at: [0, 1.22, 0.2], turn: 90, on: "chest", colour: "iron" },
      { shape: "tube", radius: 0.06, length: 0.04, at: [0, 1.325, 0.2], turn: 90, on: "chest", colour: "iron" },
      ...both({ shape: "tube", radius: 0.012, length: 0.13, at: [0.085, 1.4, 0.2], turn: 90, on: "chest", colour: "steel" }),
      { shape: "tube", radius: 0.012, length: 0.17, at: [0, 1.465, 0.2], on: "chest", colour: "steel" },
    ],
    steps: [
      "Hold one end of a kettlebell, or a dumbbell upright by its top end, against the middle of your chest, with your elbows pointing down.",
      "Stand with your feet a little wider than your shoulders and your toes turned out a little.",
      "Sit straight down between your knees, with your chest tall and the weight kept against it. Your elbows can go inside your knees.",
      "Go as deep as you can with your heels down and your back flat.",
      "Drive up through the middle of your feet until you stand tall.",
    ],
  },
  Bodyweight_Squat: {
    rest: {
      pelvis: { at: [0, 1.015, 0.055], pitch: 3 }, spine: 0, chest: 0, neck: -2, head: -2, shrug: 0, protract: 0,
      hand: { at: [0.1, 1.62, 0.53], bar: [0, 0, 1], palm: [-1, 0, 0], frame: "chest", free: true }, elbow: [0.3, -0.3, 0.2],
      foot: { at: [0.2, 0.105, -0.05], turn: 20 }, knee: [0.3, 0, 1],
    },
    far: { pelvis: { at: [0, 0.4, -0.2], pitch: 36 }, spine: 2, chest: 0, neck: -14, head: -10, knee: [0.45, 0, 1] },
    lowers: true,
    stance: "standing",
    effort: { pelvis: { at: [0, 0.01, -0.01], pitch: 4 }, spine: 1, chest: 1, neck: -4, head: -3 },
    time: { out: 1.9, back: 1.3 },
    view: { yaw: -38, tilt: 8, centre: [0, 0.98, 0.0], width: 2.0, height: 2.3 },
    equipment: [],
    steps: [
      "Stand with your feet a little wider than your shoulders and your toes turned out a little. Hold your arms out in front of you.",
      "Sit down and back, bending your hips and knees together. The arms out in front help you stay balanced.",
      "Keep your whole foot on the floor and your knees in line with your toes.",
      "Go as deep as you can with your heels down and your back flat.",
      "Drive up through the middle of your feet until you stand tall.",
    ],
  },
  Box_Squat: {
    rest: {
      pelvis: { at: [0, 1.015, 0.0], pitch: 4 }, spine: 0, chest: 0, neck: -2, head: -2, shrug: 3, protract: -14,
      hand: { at: [0.45, 1.58, -0.163], bar: [-1, 0, 0], palm: [0, -0.25, 1], frame: "chest" }, elbow: [0.15, -1, -0.5],
      foot: { at: [0.24, 0.105, 0.0], turn: 20 }, knee: [0.35, 0, 1],
    },
    far: { pelvis: { at: [0, 0.44, -0.4], pitch: 52 }, spine: 3, chest: 0, neck: -18, head: -12, knee: [0.4, 0, 1] },
    lowers: true,
    stance: "standing",
    effort: { pelvis: { at: [0, 0.012, -0.012], pitch: 6 }, spine: 2, chest: 2, neck: -5, head: -4 },
    time: { out: 2.1, back: 1.4 },
    view: { yaw: -60, tilt: 8, centre: [0, 0.98, -0.15], width: 2.3, height: 2.3 },
    equipment: [
      ...barOnChest([0, 1.58, -0.163]),
      { shape: "box", size: [0.5, 0.34, 0.34], at: [0, 0.17, -0.44], colour: "pad" },
    ],
    steps: [
      "Set a box or bench behind you so that, at your lowest, your thighs are about level with the floor or a little below. Use a rack, with its safety bars just below the box.",
      "Rest the bar on your upper back, not on your neck, and stand with your feet wider than your shoulders.",
      "Push your hips back first and sit down onto the box under control, with your shins close to upright.",
      "Pause on the box without relaxing your back or letting your weight rock back.",
      "Drive your feet into the floor and your hips up to stand tall.",
    ],
    warning: "Sit down under control and keep your back flat. Don't drop onto the box. Start with an empty bar.",
  },
  Smith_Machine_Squat: {
    rest: {
      pelvis: { at: [0, 1.015, -0.07], pitch: 4 }, spine: 0, chest: 0, neck: -2, head: -2, shrug: 3, protract: -14,
      hand: { at: [0.45, 1.573, -0.163], bar: [-1, 0, 0], palm: [0, -0.25, 1] }, elbow: [0.15, -1, -0.5],
      foot: { at: [0.19, 0.105, 0.08], turn: 18 }, knee: [0.3, 0, 1],
    },
    far: {
      pelvis: { at: [0, 0.42, -0.34], pitch: 30 }, spine: 2, chest: 0, neck: -14, head: -10, knee: [0.42, 0, 1],
      hand: { at: [0.45, 0.958, -0.163], bar: [-1, 0, 0], palm: [0, -0.25, 1] },
    },
    lowers: true,
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0.012, -0.012], pitch: 5 }, spine: 2, chest: 2, neck: -5, head: -4 },
    time: { out: 1.9, back: 1.3 },
    view: { yaw: -48, tilt: 8, centre: [0, 0.98, -0.1], width: 2.3, height: 2.4 },
    equipment: [
      { shape: "tube", radius: 0.015, length: 2.1, on: "hands", colour: "steel" },
      ...both({ shape: "tube", radius: 0.25, length: 0.05, at: [0.78, 0, 0], on: "hands", colour: "iron" }),
      ...both({ shape: "tube", radius: 0.2, length: 0.04, at: [0.83, 0, 0], on: "hands", colour: "iron" }),
      ...smithRails(-0.163, -0.12),
    ],
    steps: [
      "Set the bar a little below shoulder height, and step under it so that it rests on your upper back, not on your neck. Hold it just outside your shoulders.",
      "Place your feet a little in front of the bar, about shoulder width apart, with your toes turned out a little. The fixed path lets you stand further forward than with a free bar.",
      "Turn your hands to unhook the bar. Take a breath and tighten your middle, then sit down, bending your hips and knees together.",
      "Keep your whole foot on the floor and your knees in line with your toes. Go as deep as you can with your heels down and your back flat.",
      "Drive up through the middle of your feet until you stand tall, then hook the bar back on its pegs when the set is done.",
    ],
    warning: "Know where the hooks and safety stops are before you start, and set them just below your lowest point.",
  },
  Hack_Squat: {
    rest: {
      pelvis: HACK.pelvis(HACK.top), spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.3, 1.42, 0.1], bar: [0, 0, 1], palm: [-1, 0, 0], frame: "chest", free: true }, elbow: [0.5, -1, -0.3],
      foot: { at: HACK.ankle, turn: 18, pitch: -35 }, knee: [0.3, 0.3, 1],
    },
    far: { pelvis: HACK.pelvis(HACK.bottom) },
    lowers: true,
    stance: "lying",
    effort: { neck: 0, head: 0 },
    time: { out: 2.0, back: 1.4 },
    view: { yaw: -80, tilt: 6, centre: [0, 0.85, -0.2], width: 2.2, height: 2.1 },
    equipment: [
      { shape: "box", size: [0.5, 0.95, 0.07], at: [0, 1.2, -0.17], on: "chest", colour: "pad" },
      ...both({ shape: "box", size: [0.17, 0.07, 0.24], at: [0.19, 1.63, -0.04], on: "chest", colour: "pad" }),
      ...bothEnds({ shape: "tube", radius: 0.014, ends: [[0.32, 1.42, 0.0], [0.32, 1.42, 0.2]], on: "chest", colour: "steel" }),
      ...both({ shape: "tube", radius: 0.16, length: 0.05, at: [0.34, 1.0, -0.34], on: "chest", colour: "iron" }),
      { shape: "box", size: [0.7, 0.04, 0.8], at: [0, HACK.sole[1] - 0.033, HACK.sole[2] + 0.023], pitch: -35, colour: "frame" },
      ...both({ shape: "box", size: [0.05, 0.25, 0.05], at: [0.28, 0.12, 0.05], colour: "frame" }),
      ...bothEnds({ shape: "tube", radius: 0.025, ends: [HACK.at(HACK.bottom, -0.6, -0.3, 0.34), HACK.at(HACK.top, 1.1, -0.3, 0.34)], colour: "frame" }),
      ...bothEnds({ shape: "tube", radius: 0.02, ends: [HACK.at(HACK.bottom, -0.6, -0.3, 0.34), [0.34, 0.02, -0.9]], colour: "frame" }),
    ],
    steps: [
      "Stand on the plate with your back and shoulders against the pads. Put your feet about shoulder width apart, with your toes turned out a little.",
      "Release the safety handles and hold the handles beside your shoulders.",
      "Bend your knees and let the sled down until your thighs are about level with the floor or a little below, with your heels flat and your knees in line with your toes.",
      "Keep your back and hips against the pad, so that your lower back doesn't round.",
      "Push through the whole foot until your legs are almost straight, without locking your knees.",
    ],
    warning: "Lock the safety handles back on before you let go of the sled, and never lock your knees at the top.",
  },
  "apogee-v-squat": {
    rest: {
      pelvis: V.pelvis(V.top), spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.3, 1.42, 0.1], bar: [0, 0, 1], palm: [-1, 0, 0], frame: "chest", free: true }, elbow: [0.5, -1, -0.3],
      foot: { at: V.ankle, turn: 18, pitch: -15 }, knee: [0.3, 0.3, 1],
    },
    far: { pelvis: V.pelvis(V.bottom) },
    lowers: true,
    stance: "lying",
    effort: { neck: 0, head: 0 },
    time: { out: 2.0, back: 1.4 },
    view: { yaw: -80, tilt: 6, centre: [0, 0.85, -0.2], width: 2.2, height: 2.1 },
    equipment: [
      { shape: "box", size: [0.5, 0.95, 0.07], at: [0, 1.2, -0.17], on: "chest", colour: "pad" },
      ...both({ shape: "box", size: [0.17, 0.07, 0.24], at: [0.19, 1.63, -0.04], on: "chest", colour: "pad" }),
      ...bothEnds({ shape: "tube", radius: 0.014, ends: [[0.32, 1.42, 0.0], [0.32, 1.42, 0.2]], on: "chest", colour: "steel" }),
      ...both({ shape: "tube", radius: 0.16, length: 0.05, at: [0.34, 1.0, -0.34], on: "chest", colour: "iron" }),
      { shape: "box", size: [0.62, 0.04, 0.7], at: [0, V.sole[1] - 0.019, V.sole[2] + 0.007], pitch: -15, colour: "frame" },
      ...both({ shape: "box", size: [0.05, 0.25, 0.05], at: [0.28, 0.12, 0.05], colour: "frame" }),
      ...bothEnds({ shape: "tube", radius: 0.025, ends: [V.at(V.bottom, -0.6, -0.3, 0.34), V.at(V.top, 1.1, -0.3, 0.34)], colour: "frame" }),
      ...bothEnds({ shape: "tube", radius: 0.02, ends: [V.at(V.bottom, -0.6, -0.3, 0.34), [0.34, 0.02, -0.9]], colour: "frame" }),
    ],
    steps: [
      "Step onto the plate and put your shoulders under the pads, with your back against the back pad. Put your feet about shoulder width apart, a little forward, with your toes turned out a little.",
      "Release the safety handles and hold the handles beside your shoulders.",
      "Bend your knees and let the pads come down until your thighs are about level with the floor or a little below, with your heels flat and your knees in line with your toes.",
      "Keep your back against the pad, so that your lower back doesn't round.",
      "Push through the whole foot until your legs are almost straight, without locking your knees.",
    ],
    warning: "Lock the safety handles back on before you let go of the pads, and never lock your knees at the top.",
  },
  "apogee-pendulum-squat": {
    rest: {
      pelvis: PEND.pelvis(PEND.top), spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.3, 1.42, 0.1], bar: [0, 0, 1], palm: [-1, 0, 0], frame: "chest", free: true }, elbow: [0.5, -1, -0.3],
      foot: { at: PEND.ankle, turn: 18, pitch: -15 }, knee: [0.3, 0.3, 1],
    },
    far: { pelvis: PEND.pelvis(PEND.bottom) },
    arc: { pelvis: [0, 0.1, -1.9] },
    lowers: true,
    stance: "lying",
    effort: { neck: 0, head: 0 },
    time: { out: 2.0, back: 1.4 },
    view: { yaw: -80, tilt: 6, centre: [0, 0.85, -0.45], width: 2.8, height: 2.2 },
    equipment: [
      { shape: "box", size: [0.5, 0.95, 0.07], at: [0, 1.2, -0.17], on: "chest", colour: "pad" },
      ...both({ shape: "box", size: [0.17, 0.07, 0.24], at: [0.19, 1.63, -0.04], on: "chest", colour: "pad" }),
      ...bothEnds({ shape: "tube", radius: 0.014, ends: [[0.32, 1.42, 0.0], [0.32, 1.42, 0.2]], on: "chest", colour: "steel" }),
      ...both({ shape: "tube", radius: 0.16, length: 0.05, at: [0.34, 0.95, -0.34], on: "chest", colour: "iron" }),
      { shape: "box", size: [0.62, 0.04, 0.7], at: [0, PEND.sole[1] - 0.019, PEND.sole[2] + 0.007], pitch: -15, colour: "frame" },
      ...both({ shape: "box", size: [0.05, 0.25, 0.05], at: [0.28, 0.12, 0.05], colour: "frame" }),
      ...both({ shape: "tube", radius: 0.045, length: 0.14, at: [0.3, 0.1, -1.9], colour: "steel" }),
      ...both({ shape: "box", size: [0.05, 0.3, 0.05], at: [0.3, 0.12, -1.9], colour: "frame" }),
      { shape: "box", size: [0.7, 0.05, 2.3], at: [0, 0.025, -1.0], colour: "frame" },
    ],
    steps: [
      "Step onto the plate and put your shoulders under the pads, with your back against the back pad. Put your feet about shoulder width apart, with your toes turned out a little.",
      "Release the safety handles and hold the handles beside your shoulders.",
      "Bend your knees and let the arm swing you down until your thighs are about level with the floor or a little below, with your heels flat and your knees in line with your toes. The arm swings about a pivot behind you, so your hips travel back as well as down.",
      "Keep your back against the pad.",
      "Push through the whole foot until your legs are almost straight, without locking your knees.",
    ],
    warning: "Lock the safety handles back on before you let go of the pads, and never lock your knees at the top.",
  },
  "apogee-belt-squat": {
    rest: {
      pelvis: { at: [0, 1.315, 0.055], pitch: 3 }, spine: 0, chest: 0, neck: -2, head: -2, shrug: 0, protract: 0,
      hand: { at: [0.27, 1.4, 0.27], bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [0.6, -0.5, 0.1],
      foot: { at: [0.2, 0.405, -0.05], turn: 20 }, knee: [0.3, 0, 1],
    },
    far: { pelvis: { at: [0, 0.7, -0.2], pitch: 30 }, spine: 2, chest: 0, neck: -12, head: -9, knee: [0.45, 0, 1] },
    lowers: true,
    stance: "standing",
    effort: { pelvis: { at: [0, 0.01, -0.01], pitch: 4 }, spine: 1, chest: 1, neck: -4, head: -3 },
    time: { out: 1.9, back: 1.3 },
    view: { yaw: -45, tilt: 8, centre: [0, 0.95, 0.0], width: 2.2, height: 2.3 },
    equipment: [
      { shape: "tube", radius: 0.17, length: 0.12, at: [0, 0.99, 0.0], turn: 90, on: "pelvis", colour: "pad" },
      { shape: "tube", radius: 0.012, ends: [[0, 0.99, 0.0], [0, 0.35, 0.0]], on: "pelvis", colour: "steel" },
      { shape: "tube", radius: 0.14, length: 0.05, at: [0, 0.3, 0.0], turn: 90, on: "pelvis", colour: "iron" },
      { shape: "tube", radius: 0.12, length: 0.04, at: [0, 0.25, 0.0], turn: 90, on: "pelvis", colour: "iron" },
      ...bothEnds({ shape: "tube", radius: 0.014, ends: [[0.27, 1.4, 0.19], [0.27, 1.4, 0.39]], colour: "steel" }),
      ...bothEnds({ shape: "tube", radius: 0.025, ends: [[0.3, 0.05, 0.4], [0.3, 1.4, 0.4]], colour: "frame" }),
      ...both({ shape: "box", size: [0.4, 0.3, 0.8], at: [0.32, 0.15, -0.05], colour: "frame" }),
    ],
    steps: [
      "Fasten the belt snugly round your hips, and stand with a foot on each platform, a little wider than your shoulders, toes turned out a little. The weight hangs from the belt between the platforms.",
      "Hold the handles in front of you for balance. Stand tall.",
      "Sit down and back, bending your hips and knees together, until your thighs are about level with the floor or a little below. Keep your whole foot on the floor and your knees in line with your toes.",
      "Your back carries no weight, so you can stay upright and go as deep as your heels allow.",
      "Drive up through the middle of your feet until you stand tall.",
    ],
  },
  "apogee-sissy-squat": {
    rest: {
      pelvis: { at: [0, 1.1, 0.0], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.3, 1.5, 0.45], bar: [0, 1, 0], palm: [-1, 0, 0], free: true }, elbow: [0.5, -1, -0.3],
      foot: { at: [0.15, 0.19, 0.0], turn: 10, pitch: 30 }, knee: [0.1, 0, 1],
      other: { hand: { at: [0.12, 1.62, 0.52], bar: [0, 0, 1], palm: [-1, 0, 0], free: true } },
    },
    far: { pelvis: { at: [0, 0.95, 0.16], pitch: -22 }, spine: 0, chest: 0, neck: 12, head: 8 },
    lowers: true,
    stance: "standing",
    effort: { pelvis: { at: [0, 0.01, -0.01], pitch: 3 }, neck: 0, head: 0 },
    time: { out: 2.2, back: 1.6 },
    view: { yaw: -85, tilt: 8, centre: [0, 0.95, 0.1], width: 2.1, height: 2.2 },
    equipment: [
      { shape: "tube", radius: 0.02, length: 1.55, at: [0.3, 0.775, 0.45], turn: 90, colour: "steel" },
      { shape: "box", size: [0.4, 0.04, 0.4], at: [0.3, 0.02, 0.45], colour: "frame" },
    ],
    steps: [
      "Stand on the balls of your feet, with your feet about hip width apart. Hold a post or rack with one hand and keep the other arm out in front of you for balance.",
      "Lean back and push your knees forward, so that your knees, hips and shoulders stay in one line, down to your knees.",
      "Go down as far as you can control, with your heels lifted and your hips pushed forward, not sitting back.",
      "Squeeze your thighs to bring your knees back and stand up.",
    ],
    warning: "This puts a lot of load on the knees for a short time. Start with a small range, and only as far as you can control it with your hands on the post.",
  },
  Leg_Extensions: {
    rest: {
      pelvis: { at: [0, 0.57, 0.0], pitch: -12 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.3, 0.62, 0.0], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.5, -1, -0.3],
      foot: { at: [0.12, 0.175, 0.41], turn: 8, pitch: -20 }, knee: [0.1, 0.3, 1],
    },
    far: { foot: { at: [0.12, 0.55, 0.91], turn: 8, pitch: -20 }, knee: [0.1, 0.3, 1] },
    arc: { foot: [0.12, 0.61, 0.47] },
    lowers: false,
    stance: "seated",
    effort: { neck: 0, head: 0 },
    time: { out: 1.5, back: 1.9 },
    view: { yaw: -80, tilt: 6, centre: [0, 0.75, 0.2], width: 2.1, height: 1.8 },
    equipment: LEG_EXTENSION_MACHINE,
    steps: [
      "Set the seat so that your knees line up with the machine's pivot, and the pad sits on your lower shins, just above your ankles. Hold the handles at the sides of the seat.",
      "Straighten your legs until your knees are fully extended, squeezing your thighs at the top.",
      "Lower slowly, under control, until your knees are bent to about a right angle. Keep your hips on the seat.",
    ],
  },
  Dumbbell_Lunges: {
    rest: {
      pelvis: { at: [0, 1.015, 0.055], pitch: 3 }, spine: 0, chest: 0, neck: -2, head: -2, shrug: 0, protract: 0,
      hand: { at: [0.3, 0.84, 0.05], bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [0.5, -1, -0.3],
      foot: { at: [0.12, 0.105, -0.05], turn: 8 }, knee: [0.2, 0, 1],
      other: { foot: { at: [0.12, 0.105, -0.05], turn: 8, pitch: 0 }, knee: [0.2, 0, 1] },
    },
    far: {
      pelvis: { at: [0, 0.68, 0.27], pitch: 6 }, neck: -4, head: -2,
      hand: { at: [0.3, 0.5, 0.27], bar: [0, 0, 1], palm: [-1, 0, 0] },
      foot: { at: [0.12, 0.105, 0.66], turn: 8 },
      other: { foot: { at: [0.12, 0.2, -0.3], turn: 8, pitch: 50 }, knee: [0.1, -1, 0.3] },
    },
    step: { side: "l", at: 0.55, lift: 0.12 },
    lowers: true,
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0, 0.012], pitch: 4 }, spine: 2, neck: -4, head: -3 },
    time: { out: 2.0, back: 1.3 },
    view: { yaw: -80, tilt: 8, centre: [0, 0.75, 0.15], width: 2.6, height: 2.0 },
    equipment: dumbbells,
    steps: [
      "Stand tall with a dumbbell in each hand at your sides and your feet about hip width apart.",
      "Take a long step forward with one foot and plant it flat, with your torso upright, leaning a little forward at most.",
      "Lower straight down until your front thigh is about level with the floor and your back knee is just above the floor. Keep your front knee in line with your toes and your front heel down.",
      "Push through the middle of your front foot to step back to where you started.",
      "Alternate legs, or finish one side before you swap.",
    ],
  },
  Dumbbell_Rear_Lunge: {
    rest: {
      pelvis: { at: [0, 1.015, 0.055], pitch: 3 }, spine: 0, chest: 0, neck: -2, head: -2, shrug: 0, protract: 0,
      hand: { at: [0.3, 0.84, 0.05], bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [0.5, -1, -0.3],
      foot: { at: [0.12, 0.105, -0.05], turn: 8 }, knee: [0.2, 0, 1],
      other: { foot: { at: [0.12, 0.105, -0.05], turn: 8, pitch: 0 }, knee: [0.2, 0, 1] },
    },
    far: {
      pelvis: { at: [0, 0.69, 0.0], pitch: 6 }, neck: -4, head: -2,
      hand: { at: [0.3, 0.52, 0.0], bar: [0, 0, 1], palm: [-1, 0, 0] },
      other: { foot: { at: [0.12, 0.2, -0.6], turn: 8, pitch: 55 }, knee: [0.1, -1, 0.3] },
    },
    step: { side: "r", at: 0.55, lift: 0.12 },
    lowers: true,
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0, 0.012], pitch: 4 }, spine: 2, neck: -4, head: -3 },
    time: { out: 2.0, back: 1.3 },
    view: { yaw: -80, tilt: 8, centre: [0, 0.75, -0.2], width: 2.6, height: 2.0 },
    equipment: dumbbells,
    steps: [
      "Stand tall with a dumbbell in each hand at your sides and your feet about hip width apart.",
      "Take a long step back with one foot and land on the ball of it, with your torso upright, leaning a little forward at most.",
      "Lower straight down until your front thigh is about level with the floor and your back knee is just above the floor. Keep your front heel down and your front knee in line with your toes.",
      "Push through the middle of your front foot and bring your back foot forward to stand.",
      "Alternate legs, or finish one side before you swap.",
    ],
  },
  "apogee-dumbbell-walking-lunge": {
    rest: {
      pelvis: { at: [0, 1.015, 0.055], pitch: 3 }, spine: 0, chest: 0, neck: -2, head: -2, shrug: 0, protract: 0,
      hand: { at: [0.3, 0.84, 0.05], bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [0.5, -1, -0.3],
      foot: { at: [0.12, 0.105, -0.05], turn: 8 }, knee: [0.2, 0, 1],
      other: { foot: { at: [0.12, 0.105, -0.05], turn: 8, pitch: 0 }, knee: [0.2, 0, 1] },
    },
    far: {
      pelvis: { at: [0, 0.68, 0.27], pitch: 6 }, neck: -4, head: -2,
      hand: { at: [0.3, 0.5, 0.27], bar: [0, 0, 1], palm: [-1, 0, 0] },
      foot: { at: [0.12, 0.105, 0.66], turn: 8 },
      other: { foot: { at: [0.12, 0.2, -0.3], turn: 8, pitch: 50 }, knee: [0.1, -1, 0.3] },
    },
    step: { side: "l", at: 0.55, lift: 0.14 },
    lowers: true,
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0, 0.012], pitch: 4 }, spine: 2, neck: -4, head: -3 },
    time: { out: 2.0, back: 1.3 },
    view: { yaw: -80, tilt: 8, centre: [0, 0.75, 0.15], width: 2.6, height: 2.0 },
    equipment: dumbbells,
    steps: [
      "Stand tall with a dumbbell in each hand at your sides.",
      "Take a long step forward, plant the foot flat and lower straight down until your front thigh is about level with the floor and your back knee is just above it.",
      "Keep your torso upright, your front heel down and your front knee in line with your toes.",
      "Push through the middle of your front foot and bring your back foot through to take the next step forward with the other leg. The demo shows one step and the return; to walk, keep stepping forward in the same way.",
    ],
  },
  Barbell_Lunge: {
    rest: {
      pelvis: { at: [0, 1.015, 0.055], pitch: 3 }, spine: 0, chest: 0, neck: -2, head: -2, shrug: 3, protract: -14,
      hand: { at: [0.45, 1.58, -0.163], bar: [-1, 0, 0], palm: [0, -0.25, 1], frame: "chest" }, elbow: [0.15, -1, -0.5],
      foot: { at: [0.12, 0.105, -0.05], turn: 8 }, knee: [0.2, 0, 1],
      other: { foot: { at: [0.12, 0.105, -0.05], turn: 8, pitch: 0 }, knee: [0.2, 0, 1] },
    },
    far: {
      pelvis: { at: [0, 0.68, 0.27], pitch: 8 }, neck: -6, head: -4,
      foot: { at: [0.12, 0.105, 0.66], turn: 8 },
      other: { foot: { at: [0.12, 0.2, -0.3], turn: 8, pitch: 50 }, knee: [0.1, -1, 0.3] },
    },
    step: { side: "l", at: 0.55, lift: 0.12 },
    lowers: true,
    stance: "standing",
    effort: { pelvis: { at: [0, 0, 0.012], pitch: 4 }, spine: 2, chest: 2, neck: -4, head: -3 },
    time: { out: 2.0, back: 1.3 },
    view: { yaw: -80, tilt: 8, centre: [0, 0.9, 0.1], width: 2.6, height: 2.3 },
    equipment: barOnChest([0, 1.58, -0.163]),
    steps: [
      "Use a rack, with its safety bars just below your lowest point. Rest the bar on your upper back, not on your neck, and hold it just outside your shoulders.",
      "Take a long step forward with one foot and plant it flat, with your torso upright, leaning a little forward at most.",
      "Lower straight down until your front thigh is about level with the floor and your back knee is just above the floor. Keep your front heel down and your front knee in line with your toes.",
      "Push through the middle of your front foot to step back to where you started.",
      "Alternate legs, or finish one side before you swap.",
    ],
    warning: "If you lose your balance, let the bar go back and drop it behind you onto the safety bars. Start with an empty bar.",
  },
  Dumbbell_Step_Ups: {
    rest: {
      pelvis: { at: [0, 0.99, 0.05], pitch: 6 }, spine: 0, chest: 0, neck: -3, head: -2, shrug: 0, protract: 0,
      hand: { at: [0.3, 0.85, 0.05], bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [0.5, -1, -0.3],
      foot: { at: [0.12, 0.555, 0.35], turn: 6 }, knee: [0.1, 0.3, 1],
      other: { foot: { at: [0.12, 0.105, -0.1], turn: 6, pitch: 0 }, knee: [0.1, 0, 1] },
    },
    far: {
      pelvis: { at: [0, 1.43, 0.3], pitch: 0 }, neck: 0, head: 0,
      hand: { at: [0.3, 1.29, 0.3], bar: [0, 0, 1], palm: [-1, 0, 0] },
      other: { foot: { at: [0.12, 0.75, 0.18], turn: 6, pitch: 20 }, knee: [0.1, 0, 1] },
    },
    lowers: false,
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0.006, 0.01], pitch: 2 }, spine: 1, neck: -2, head: -2 },
    time: { out: 1.6, back: 1.6 },
    view: { yaw: -75, tilt: 8, centre: [0, 0.85, 0.2], width: 2.4, height: 2.1 },
    equipment: [
      ...dumbbells,
      { shape: "box", size: [0.6, 0.45, 0.6], at: [0, 0.225, 0.43], colour: "pad" },
    ],
    steps: [
      "Stand in front of a box or bench that is about knee height, with a dumbbell in each hand. Put one foot flat on the box, fully on it.",
      "Press through the whole foot of the leg on the box, not by pushing off the other foot, and stand up tall on the box.",
      "Bring the other foot up only to tap the box or hang beside it, then control the way down.",
      "Lower slowly with the leg on the box until your other foot touches the floor, then repeat. Finish one side before you swap.",
    ],
  },
  "apogee-pistol-squat": {
    rest: {
      pelvis: { at: [0.1, 1.02, 0.0], pitch: 0 }, spine: 0, chest: 0, neck: -2, head: -2, shrug: 0, protract: 0,
      hand: { at: [0.1, 1.62, 0.53], bar: [0, 0, 1], palm: [-1, 0, 0], frame: "chest", free: true }, elbow: [0.3, -0.3, 0.2],
      foot: { at: [0.12, 0.105, -0.05], turn: 8 }, knee: [0.2, 0, 1],
      other: { foot: { at: [0.1, 0.5, 0.6], turn: 0, pitch: 0 }, knee: [0, 0, 1] },
    },
    far: {
      pelvis: { at: [0.1, 0.42, -0.25], pitch: 52 }, neck: -14, head: -10, knee: [0.3, 0, 1],
      other: { foot: { at: [0.1, 0.45, 0.62], turn: 0, pitch: 0 }, knee: [0, 0, 1] },
    },
    lowers: true,
    stance: "standing",
    effort: { pelvis: { at: [0, 0.01, -0.01], pitch: 5 }, spine: 2, neck: -4, head: -3 },
    time: { out: 2.4, back: 1.8 },
    view: { yaw: -70, tilt: 8, centre: [0, 0.85, 0.2], width: 2.4, height: 2.1 },
    equipment: [],
    steps: [
      "Stand on one leg with the other leg held straight out in front of you, and your arms out in front for balance.",
      "Sit down and back on your standing leg, keeping the free leg straight and off the floor.",
      "Keep your whole standing foot on the floor and your knee in line with your toes. Go as deep as you can with your heel down.",
      "Drive up through the middle of your standing foot until you stand tall. Finish one side before you swap.",
    ],
    warning: "Hold on to a post or rack if you are not sure of your balance, and work down to full depth over several weeks.",
  },
  "Smith_Single-Leg_Split_Squat": {
    rest: {
      pelvis: { at: [0, 0.86, -0.08], pitch: 8 }, spine: 0, chest: 0, neck: -2, head: -2, shrug: 3, protract: -14,
      hand: { at: [0.45, 1.423, -0.09], bar: [-1, 0, 0], palm: [0, -0.25, 1] }, elbow: [0.15, -1, -0.5],
      foot: { at: [0.12, 0.105, 0.36], turn: 8 }, knee: [0.2, 0, 1],
      other: { foot: { at: [0.12, 0.66, -0.66], pitch: 65 }, knee: [0, -1, 0] },
    },
    far: {
      pelvis: { at: [0, 0.55, -0.05], pitch: 14 },
      hand: { at: [0.45, 1.116, -0.09], bar: [-1, 0, 0], palm: [0, -0.25, 1] },
    },
    lowers: true,
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0, 0.012], pitch: 4 }, spine: 2, neck: -4, head: -3 },
    time: { out: 1.9, back: 1.2 },
    view: { yaw: -80, tilt: 8, centre: [0, 0.9, -0.3], width: 2.8, height: 2.4 },
    equipment: [
      { shape: "tube", radius: 0.015, length: 2.1, on: "hands", colour: "steel" },
      ...both({ shape: "tube", radius: 0.25, length: 0.05, at: [0.78, 0, 0], on: "hands", colour: "iron" }),
      ...both({ shape: "tube", radius: 0.2, length: 0.04, at: [0.83, 0, 0], on: "hands", colour: "iron" }),
      ...smithRails(-0.09, -0.12),
      { shape: "box", size: [0.3, 0.06, 0.9], at: [0, 0.42, -1.03], colour: "pad" },
      ...[-0.7, -1.36].flatMap((z) => [
        { shape: "box", size: [0.06, 0.4, 0.06], at: [0, 0.2, z], colour: "frame" },
        { shape: "box", size: [0.4, 0.04, 0.07], at: [0, 0.02, z], colour: "frame" },
      ]),
    ],
    steps: [
      "Set a low bench behind the machine, and the bar a little below shoulder height. Step under the bar so that it rests on your upper back, and hold it just outside your shoulders.",
      "Put the toes of one foot on the bench behind you and the other foot far enough in front of the bar that your front shin stays about upright at the bottom.",
      "Turn your hands to unhook the bar. Lower straight down until your front thigh is about level with the floor, with your front knee in line with your toes and your front heel down.",
      "Push through the middle of your front foot to stand back up. Finish one side before you swap, and hook the bar back on when you are done.",
    ],
    warning: "Know where the hooks and safety stops are before you start, and set them just below your lowest point.",
  },
  "seed-seated-leg-curl": {
    rest: {
      pelvis: { at: [0, 0.57, 0.0], pitch: -16 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.3, 0.62, 0.0], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.5, -1, -0.3],
      foot: { at: [0.12, 0.52, 0.88], turn: 8, pitch: -20 }, knee: [0.1, 0.3, 1],
    },
    far: { foot: { at: [0.12, 0.095, 0.41], turn: 8, pitch: -20 } },
    arc: { foot: [0.12, 0.53, 0.47] },
    lowers: false,
    stance: "seated",
    effort: { neck: 0, head: 0 },
    time: { out: 1.6, back: 2.0 },
    view: { yaw: -80, tilt: 6, centre: [0, 0.75, 0.2], width: 2.1, height: 1.8 },
    equipment: [
      { shape: "box", size: [0.45, 0.07, 0.9], at: [0, 1.0, -0.22], pitch: 74, colour: "pad" },
      { shape: "box", size: [0.4, 0.08, 0.5], at: [0, 0.43, 0.1], colour: "pad" },
      { shape: "box", size: [0.07, 0.4, 0.07], at: [0, 0.2, 0.0], colour: "frame" },
      { shape: "box", size: [0.08, 0.06, 1.0], at: [0, 0.03, 0.15], colour: "frame" },
      { shape: "box", size: [0.5, 0.06, 0.08], at: [0, 0.03, 0.6], colour: "frame" },
      { shape: "box", size: [0.36, 0.08, 0.34], at: [0, 0.69, 0.3], colour: "pad" },
      { shape: "box", size: [0.07, 0.3, 0.07], at: [0, 0.8, 0.42], colour: "frame" },
      ...bothEnds({ shape: "tube", radius: 0.022, ends: [[0.22, 0.53, 0.47], [0.22, 0.5, 0.97]], on: "lever", by: "foot", pivot: [0.53, 0.47], colour: "frame" }),
      { shape: "tube", radius: 0.045, length: 0.3, at: [0, 0.49, 0.95], on: "lever", by: "foot", pivot: [0.53, 0.47], colour: "pad" },
      { shape: "tube", radius: 0.035, length: 0.5, at: [0, 0.53, 0.47], colour: "steel" },
      ...Array.from({ length: 4 }, (_, i) => ({ shape: "box", size: [0.3, 0.045, 0.12], at: [0, 0.2 + i * 0.05, -0.55], colour: "iron" })),
    ],
    steps: [
      "Set the seat and the thigh pad so that your knees line up with the machine's pivot, your thighs are held down and the pad sits on the back of your lower legs, just above your heels. Hold the handles at the sides of the seat.",
      "Bend your knees and pull your heels down and back as far as they go, squeezing the back of your thighs.",
      "Let the pad come back up slowly, under control, until your legs are almost straight and you feel the stretch behind your thighs. Keep your hips on the seat.",
    ],
  },
  Lying_Leg_Curls: {
    rest: {
      pelvis: { at: [0, 0.66, 0.0], pitch: 84 }, spine: 0, chest: 0, neck: 12, head: 8, shrug: 0, protract: 0,
      hand: { at: [0.25, 0.6, 0.62], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.5, -1, 0.3],
      foot: { at: [0.12, 0.6, -0.88], turn: 8, pitch: -10 }, knee: [0.1, -1, -0.3],
    },
    far: { foot: { at: [0.12, 1.04, -0.39], turn: 8, pitch: 10 } },
    arc: { foot: [0.12, 0.62, -0.46] },
    lowers: false,
    stance: "lying",
    effort: { neck: 0, head: 0 },
    time: { out: 1.6, back: 2.0 },
    view: { yaw: 80, tilt: 8, centre: [0, 0.7, -0.15], width: 2.4, height: 1.8 },
    equipment: [
      { shape: "box", size: [0.4, 0.12, 1.05], at: [0, 0.5, 0.35], pitch: 0, colour: "pad" },
      ...both({ shape: "box", size: [0.06, 0.5, 0.06], at: [0.16, 0.25, 0.7], colour: "frame" }),
      ...both({ shape: "box", size: [0.06, 0.5, 0.06], at: [0.16, 0.25, -0.1], colour: "frame" }),
      { shape: "box", size: [0.45, 0.06, 1.3], at: [0, 0.03, 0.3], colour: "frame" },
      ...bothEnds({ shape: "tube", radius: 0.022, ends: [[0.22, 0.62, -0.46], [0.22, 0.6, -0.92]], on: "lever", by: "foot", pivot: [0.62, -0.46], colour: "frame" }),
      { shape: "tube", radius: 0.045, length: 0.3, at: [0, 0.65, -0.9], on: "lever", by: "foot", pivot: [0.62, -0.46], colour: "pad" },
      { shape: "tube", radius: 0.035, length: 0.5, at: [0, 0.62, -0.46], colour: "steel" },
      { shape: "box", size: [0.3, 0.5, 0.12], at: [0, 0.3, -0.7], colour: "iron" },
      ...bothEnds({ shape: "tube", radius: 0.014, ends: [[0.25, 0.6, 0.55], [0.25, 0.6, 0.75]], colour: "steel" }),
    ],
    steps: [
      "Lie face down with your knees just past the edge of the bench, lined up with the machine's pivot, and the pad on the back of your lower legs, just above your heels. Hold the handles.",
      "Bend your knees and pull your heels up towards your buttocks as far as they go, keeping your hips pressed to the bench.",
      "Lower slowly, under control, until your legs are almost straight and you feel the stretch behind your thighs.",
    ],
  },
  "Stiff-Legged_Barbell_Deadlift": {
    rest: {
      pelvis: { at: [0, 1.015, -0.04], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.3, 0.86, 0.11], bar: [-1, 0, 0], palm: [0, 0, -1], free: true }, elbow: [0.3, -1, -0.3],
      foot: { at: [0.12, 0.105, -0.05], turn: 8 }, knee: [0, 0, 1],
    },
    far: {
      pelvis: { at: [0, 0.95, -0.3], pitch: 80 }, neck: -16, head: -9,
      spine: 2, hand: { at: [0.3, 0.4, 0.06], bar: [-1, 0, 0], palm: [0, 0, -1] },
    },
    via: [0, 0.06, 0],
    lowers: true,
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0.004, 0.012], pitch: 3 }, spine: 2, chest: 3, neck: -5, head: -3, shrug: 2 },
    time: { out: 2.0, back: 1.6 },
    view: { yaw: -112, tilt: 8, centre: [0, 0.95, 0], width: 1.9, height: 2.3 },
    equipment: [...longBar, { shape: "straps", colour: "strap" }],
    strapsRecommended: true,
    steps: [
      "Stand with your feet about hip width apart, holding the bar in front of your thighs, just outside them, with your legs almost straight.",
      "Keep your back flat and your shoulders down, and push your hips back as if closing a door behind you with them.",
      "Let the bar slide down your thighs and shins, staying close to your legs, until you feel a strong stretch in the back of your thighs. Keep your knees at the same slight bend; the legs stay straighter than in a Romanian deadlift, so you go down less far.",
      "Drive your hips forward and stand tall, squeezing your buttocks at the top.",
      "Lifting straps, as shown, are recommended here, because your grip usually gives out before your hamstrings do. You can do it without them.",
    ],
    warning: "Stop before your back rounds, even if the bar is still high. Start light.",
  },
  Good_Morning: {
    rest: {
      pelvis: { at: [0, 1.015, -0.04], pitch: 4 }, spine: 0, chest: 0, neck: -2, head: -2, shrug: 3, protract: -14,
      hand: { at: [0.45, 1.58, -0.163], bar: [-1, 0, 0], palm: [0, -0.25, 1], frame: "chest" }, elbow: [0.15, -1, -0.5],
      foot: { at: [0.17, 0.105, -0.05], turn: 12 }, knee: [0.1, 0, 1],
    },
    far: { pelvis: { at: [0, 0.93, -0.4], pitch: 72 }, spine: 2, neck: -14, head: -8, knee: [0.1, 0, 1] },
    lowers: true,
    stance: "standing",
    effort: { pelvis: { at: [0, 0.004, 0.012], pitch: 3 }, spine: 2, chest: 3, neck: -5, head: -3 },
    time: { out: 2.0, back: 1.6 },
    view: { yaw: -90, tilt: 8, centre: [0, 1.0, -0.15], width: 2.3, height: 2.3 },
    equipment: barOnChest([0, 1.58, -0.163]),
    steps: [
      "Use a rack, with its safety bars at about hip height. Rest the bar on your upper back, not on your neck, and stand with your feet about shoulder width apart and your knees slightly bent.",
      "Keep your back flat and push your hips straight back, letting your torso tip forward as one piece.",
      "Go down until your torso is about level with the floor, or as far as your back stays flat and your hamstrings allow.",
      "Drive your hips forward and stand tall.",
    ],
    warning: "Stop before your back rounds. Start with an empty bar: the bar is far from your hips, so a light weight is already hard on your lower back.",
  },
  "Floor_Glute-Ham_Raise": {
    rest: {
      pelvis: NORDIC.pelvis(0), spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.2, 1.35, 0.3], bar: [1, 0, 0], palm: [0, 0, 1], free: true, frame: "chest" }, elbow: [0.5, -1, 0],
      foot: { at: [0.12, 0.12, -0.41], turn: 0, pitch: 80 }, knee: [0.1, -1, 0.3],
    },
    far: { pelvis: NORDIC.pelvis(72) },
    arc: { pelvis: [0, 0.09, 0.0] },
    lowers: true,
    stance: "standing",
    effort: { pelvis: { at: [0, 0, 0.01], pitch: 3 }, neck: 0, head: 0 },
    time: { out: 2.8, back: 1.6 },
    view: { yaw: -85, tilt: 8, centre: [0, 0.5, 0.1], width: 2.4, height: 1.7 },
    equipment: [
      { shape: "box", size: [0.45, 0.06, 0.5], at: [0, 0.03, 0.0], colour: "pad" },
      { shape: "tube", radius: 0.04, length: 0.55, at: [0, 0.17, -0.44], colour: "pad" },
      ...both({ shape: "box", size: [0.06, 0.2, 0.06], at: [0.26, 0.1, -0.44], colour: "frame" }),
    ],
    steps: [
      "Kneel on a soft pad with your ankles held down firmly, by a partner or under a bar or low rail. Stand tall on your knees with your arms bent in front of you.",
      "Lower your body forward as slowly as you can, keeping your body in one line from knees to head. Your hamstrings hold you back.",
      "When you can no longer hold on, catch yourself with your hands, as in a push-up, and let your chest touch the floor.",
      "Push off the floor with your hands only as much as you need to, and pull yourself back up with your hamstrings.",
    ],
    warning: "This is hard on the hamstrings. Start by lowering for only part of the range and catch yourself early.",
  },
  Glute_Ham_Raise: {
    rest: {
      pelvis: { at: [0, 0.9, -0.12], pitch: 150 }, spine: 0, chest: 0, neck: -20, head: -10, shrug: 0, protract: 0,
      hand: { at: [0.12, 1.4, 0.3], bar: [1, 0, 0], palm: [0, 0, 1], free: true, frame: "chest" }, elbow: [0.5, -1, 0.1],
      foot: { at: [0.12, 0.86, -0.93], turn: 0, pitch: 80 }, knee: [0.1, 0.5, 1],
    },
    far: { pelvis: { at: [0, 0.9, -0.05], pitch: 95 }, neck: 10, head: 6, foot: { at: [0.12, 0.86, -0.93], turn: 0, pitch: 80 } },
    lowers: false,
    stance: "supported",
    effort: { neck: 0, head: 0 },
    time: { out: 2.0, back: 1.8 },
    view: { yaw: -85, tilt: 8, centre: [0, 0.8, -0.2], width: 2.4, height: 1.9 },
    equipment: [
      { shape: "box", size: [0.4, 0.1, 0.4], at: [0, 0.78, -0.4], colour: "pad" },
      { shape: "box", size: [0.5, 0.1, 0.08], at: [0, 0.86, -1.02], colour: "pad" },
      { shape: "box", size: [0.07, 0.8, 0.07], at: [0, 0.4, -0.4], colour: "frame" },
      { shape: "box", size: [0.07, 0.9, 0.07], at: [0, 0.45, -1.1], colour: "frame" },
      { shape: "box", size: [0.5, 0.05, 1.3], at: [0, 0.025, -0.5], colour: "frame" },
    ],
    steps: [
      "Set the foot plate so that your knees are just past the front edge of the thigh pad and your hips are free, with your feet flat against the plate.",
      "Start with your body hanging forward from the hips, your legs straight and your back flat.",
      "Squeeze your hamstrings and glutes to bring your torso up until your body is in one straight line, or a little above it.",
      "Lower slowly, under control, back to the hanging position.",
    ],
  },
  "seed-conventional-deadlift": {
    rest: {
      pelvis: { at: [0, 1.015, -0.04], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.3, 0.86, 0.11], bar: [-1, 0, 0], palm: [0, 0, -1], free: true }, elbow: [0.3, -1, -0.3],
      foot: { at: [0.12, 0.105, -0.05], turn: 8 }, knee: [0, 0, 1],
    },
    far: {
      pelvis: { at: [0, 0.54, -0.5], pitch: 62 }, neck: -14, head: -8, spine: 2,
      hand: { at: [0.3, 0.23, 0.0], bar: [-1, 0, 0], palm: [0, 0, -1] },
    },
    lowers: true,
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0.004, 0.012], pitch: 3 }, spine: 2, chest: 3, neck: -5, head: -3, shrug: 2 },
    time: { out: 1.8, back: 1.6 },
    view: { yaw: -112, tilt: 8, centre: [0, 0.8, 0], width: 1.9, height: 2.3 },
    equipment: [...longBar, { shape: "straps", colour: "strap" }],
    steps: [
      "Stand with the bar over the middle of your feet, feet about hip width apart. Bend down and take the bar just outside your legs.",
      "Bend your knees until your shins touch the bar, then lift your chest and pull your shoulders down and back, so that your back is flat and your arms are straight.",
      "Push the floor away with your legs, keeping the bar against your legs, and bring your hips forward at the same pace as your shoulders rise.",
      "Stand tall at the top, squeezing your buttocks. Don't lean back.",
      "Lower the same way: push your hips back first, then bend your knees once the bar is past them, and put the bar down under control.",
      "Lifting straps, as shown, are optional: they help if your grip gives out before your legs and back do.",
    ],
    warning: "Stop before your back rounds. Start light and add weight slowly.",
  },
  Sumo_Deadlift: {
    rest: {
      pelvis: { at: [0, 0.99, -0.02], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.17, 0.82, 0.04], bar: [-1, 0, 0], palm: [0, 0, -1], free: true }, elbow: [0.1, -1, -0.3],
      foot: { at: [0.36, 0.105, -0.02], turn: 40 }, knee: [0.6, 0, 1],
    },
    far: {
      pelvis: { at: [0, 0.5, -0.2], pitch: 40 }, neck: -10, head: -6, spine: 2,
      hand: { at: [0.17, 0.23, 0.0], bar: [-1, 0, 0], palm: [0, 0, -1] },
    },
    lowers: true,
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0.004, 0.012], pitch: 3 }, spine: 2, chest: 3, neck: -5, head: -3, shrug: 2 },
    time: { out: 1.8, back: 1.6 },
    view: { yaw: -112, tilt: 8, centre: [0, 0.8, 0], width: 1.9, height: 2.3 },
    equipment: [...longBar, { shape: "straps", colour: "strap" }],
    steps: [
      "Stand with your feet wide, toes turned out about 30 to 45 degrees, and the bar over the middle of your feet. Bend down and take the bar with your hands inside your knees.",
      "Push your knees out in line with your toes, lift your chest and pull your shoulders down so that your back is flat and your arms are straight.",
      "Push the floor apart with your feet and stand up, keeping the bar against your legs. Your torso stays more upright than in a conventional deadlift.",
      "Stand tall at the top, squeezing your buttocks. Lower the same way, under control.",
      "Lifting straps, as shown, are optional: they help if your grip gives out first.",
    ],
    warning: "Stop before your back rounds. Start light, and keep your knees in line with your toes.",
  },
  Trap_Bar_Deadlift: {
    rest: {
      pelvis: { at: [0, 1.015, -0.04], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.3, 0.86, -0.02], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.3, -1, -0.3],
      foot: { at: [0.12, 0.105, -0.05], turn: 8 }, knee: [0, 0, 1],
    },
    far: {
      pelvis: { at: [0, 0.6, -0.36], pitch: 48 }, neck: -12, head: -6, spine: 2,
      hand: { at: [0.3, 0.32, -0.02], bar: [0, 0, 1], palm: [-1, 0, 0] },
    },
    lowers: true,
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0.004, 0.012], pitch: 3 }, spine: 2, chest: 3, neck: -5, head: -3 },
    time: { out: 1.8, back: 1.6 },
    view: { yaw: -112, tilt: 8, centre: [0, 0.8, 0], width: 1.9, height: 2.3 },
    equipment: [
      { shape: "tube", radius: 0.017, length: 0.17, on: "hand", colour: "steel" },
      ...both({ shape: "tube", radius: 0.02, length: 0.8, at: [0.3, 0, 0], turn: 90, on: "hands", colour: "steel" }),
      ...both({ shape: "tube", radius: 0.02, length: 0.5, at: [0.55, 0, 0], on: "hands", colour: "steel" }),
      ...both({ shape: "tube", radius: 0.22, length: 0.05, at: [0.7, 0, 0], on: "hands", colour: "iron" }),
      ...both({ shape: "tube", radius: 0.17, length: 0.04, at: [0.75, 0, 0], on: "hands", colour: "iron" }),
    ],
    steps: [
      "Stand inside the trap bar, with your feet about hip width apart and the handles level with your hips. Bend down and take the handles.",
      "Lift your chest and pull your shoulders down so that your back is flat and your arms are straight.",
      "Push the floor away with your legs and stand up, bringing your hips forward at the same pace as your shoulders rise.",
      "Stand tall at the top, squeezing your buttocks. Lower under control, hips back and knees bending.",
      "Because the weight is beside you and not in front of you, this is easier on your back than a conventional deadlift. The neutral handles don't need straps.",
    ],
    warning: "Stop before your back rounds. Start light.",
  },
  "seed-hip-thrust": {
    rest: {
      pelvis: { at: [0, 0.2, -0.05], pitch: -50 }, spine: 0, chest: 0, neck: 6, head: 4, shrug: 0, protract: 0,
      hand: { at: [0.3, 0.99, 0.12], bar: [-1, 0, 0], palm: [0, -1, 0], frame: "pelvis", free: true }, elbow: [0.4, -1, -0.2],
      foot: { at: [0.17, 0.105, 0.48], turn: 12 }, knee: [0.1, 1, 0.3],
    },
    far: {
      pelvis: { at: [0, 0.52, 0.0], pitch: -90 }, neck: -6, head: -4,
    },
    arc: { pelvis: [0, 0.55, -0.52] },
    lowers: false,
    stance: "supported",
    effort: { pelvis: { at: [0, 0.004, 0.0], pitch: 2 }, neck: 0, head: 0 },
    time: { out: 1.2, back: 1.8 },
    view: { yaw: -80, tilt: 8, centre: [0, 0.55, -0.1], width: 2.0, height: 1.8 },
    equipment: [
      { shape: "box", size: [0.45, 0.45, 0.55], at: [0, 0.225, -0.8], colour: "pad" },
      { shape: "tube", radius: 0.015, length: 2.1, at: [0, 0.99, 0.12], on: "pelvis", colour: "steel" },
      ...both({ shape: "tube", radius: 0.16, length: 0.05, at: [0.78, 0.99, 0.12], on: "pelvis", colour: "iron" }),
      ...both({ shape: "tube", radius: 0.12, length: 0.04, at: [0.83, 0.99, 0.12], on: "pelvis", colour: "iron" }),
      { shape: "tube", radius: 0.05, length: 0.4, at: [0, 0.99, 0.12], on: "pelvis", colour: "pad" },
    ],
    steps: [
      "Sit on the floor with your shoulder blades against the edge of a bench, about as high as your knees would be if you stood. Roll the bar over your hips, with a pad under it.",
      "Put your feet flat on the floor, about hip width apart, so that your shins are upright at the top. Hold the bar with both hands.",
      "Tuck your chin a little, and drive through your heels to lift your hips until your torso is level with the floor.",
      "Squeeze your buttocks at the top, with your ribs down so that your lower back doesn't arch. Lower your hips slowly, until they almost touch the floor.",
    ],
  },
  Barbell_Glute_Bridge: {
    rest: {
      pelvis: { at: [0, 0.14, -0.02], pitch: -90 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.3, 0.99, 0.12], bar: [-1, 0, 0], palm: [0, -1, 0], frame: "pelvis", free: true }, elbow: [0.4, -1, -0.2],
      foot: { at: [0.17, 0.105, 0.38], turn: 12 }, knee: [0.1, 1, 0.3],
    },
    far: { pelvis: { at: [0, 0.5, -0.14], pitch: -136 }, neck: 24, head: 8 },
    arc: { pelvis: [0, 0.14, -0.52] },
    lowers: false,
    stance: "supported",
    effort: { pelvis: { at: [0, 0.004, 0.0], pitch: 2 }, neck: 0, head: 0 },
    time: { out: 1.2, back: 1.8 },
    view: { yaw: -80, tilt: 8, centre: [0, 0.4, -0.1], width: 2.0, height: 1.6 },
    equipment: [
      { shape: "tube", radius: 0.015, length: 2.1, at: [0, 0.99, 0.12], on: "pelvis", colour: "steel" },
      ...both({ shape: "tube", radius: 0.16, length: 0.05, at: [0.78, 0.99, 0.12], on: "pelvis", colour: "iron" }),
      ...both({ shape: "tube", radius: 0.12, length: 0.04, at: [0.83, 0.99, 0.12], on: "pelvis", colour: "iron" }),
      { shape: "tube", radius: 0.05, length: 0.4, at: [0, 0.99, 0.12], on: "pelvis", colour: "pad" },
    ],
    steps: [
      "Lie on your back on the floor with your knees bent and your feet flat, about hip width apart. Roll the bar, with a pad under it, over your hips and hold it with both hands.",
      "Drive through your heels to lift your hips until your body makes a straight line from your shoulders to your knees.",
      "Squeeze your buttocks at the top, with your ribs down so that your lower back doesn't arch. Lower slowly, and stop just above the floor.",
    ],
  },
  "Butt_Lift_Bridge": {
    rest: {
      pelvis: { at: [0, 0.14, -0.02], pitch: -90 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.28, 0.03, -0.1], bar: [0, 0, 1], palm: [0, -1, 0], free: true }, elbow: [0.4, -1, -0.2],
      foot: { at: [0.17, 0.105, 0.38], turn: 12 }, knee: [0.1, 1, 0.3],
    },
    far: { pelvis: { at: [0, 0.5, -0.14], pitch: -136 }, neck: 24, head: 8 },
    arc: { pelvis: [0, 0.14, -0.52] },
    lowers: false,
    stance: "supported",
    effort: { pelvis: { at: [0, 0.004, 0.0], pitch: 2 }, neck: 0, head: 0 },
    time: { out: 1.2, back: 1.8 },
    view: { yaw: -80, tilt: 8, centre: [0, 0.4, -0.1], width: 2.0, height: 1.6 },
    equipment: [],
    steps: [
      "Lie on your back on the floor with your knees bent and your feet flat, about hip width apart, with your arms at your sides.",
      "Drive through your heels to lift your hips until your body makes a straight line from your shoulders to your knees.",
      "Squeeze your buttocks at the top, with your ribs down so that your lower back doesn't arch. Lower slowly, and stop just above the floor.",
      "When this gets easy, move to the barbell version, or lift one foot off the floor.",
    ],
  },
  "seed-standing-calf-raise": {
    rest: {
      pelvis: { at: [0, 1.08, -0.04], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.26, 1.2, 0.35], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.4, -1, 0],
      foot: { at: [0.12, 0.17, -0.05], turn: 8, pitch: 15 }, knee: [0, 0, 1],
    },
    far: { pelvis: { at: [0, 1.18, -0.04], pitch: 0 }, foot: { at: [0.12, 0.27, -0.05], turn: 8, pitch: -22 } },
    lowers: false,
    stance: "standing", rides: true,
    effort: { neck: 0, head: 0 },
    time: { out: 1.2, back: 1.8 },
    view: { yaw: -80, tilt: 6, centre: [0, 1.0, 0], width: 1.9, height: 2.4 },
    equipment: [
      { shape: "box", size: [0.6, 0.12, 0.3], at: [0, 0.06, 0.08], colour: "frame" },
      ...both({ shape: "box", size: [0.14, 0.08, 0.34], at: [0.2, 1.52, -0.05], on: "chest", colour: "pad" }),
      ...both({ shape: "box", size: [0.06, 1.1, 0.06], at: [0.4, 0.8, -0.05], on: "chest", colour: "frame" }),
      { shape: "box", size: [0.9, 0.06, 0.06], at: [0, 1.38, -0.05], on: "chest", colour: "frame" },
      ...bothEnds({ shape: "tube", radius: 0.014, ends: [[0.26, 1.2, 0.35], [0.26, 1.5, 0.35]], colour: "steel" }),
    ],
    steps: [
      "Stand with the balls of your feet on the platform and your heels hanging off it, with the shoulder pads on your shoulders and your knees straight, but not locked.",
      "Lower your heels as far as they go, until you feel a stretch in your calves.",
      "Push up through the balls of your feet as high as you can, and pause at the top.",
      "Lower slowly and go back down into the stretch, with your knees staying straight.",
    ],
  },
  Seated_Calf_Raise: {
    rest: {
      pelvis: { at: [0, 0.58, -0.3], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.17, 0.68, 0.0], bar: [-1, 0, 0], palm: [0, -1, 0], free: true }, elbow: [0.3, -1, 0],
      foot: { at: [0.12, 0.17, 0.4], turn: 8, pitch: 15 }, knee: [0, 1, 0.3],
    },
    far: { pelvis: { at: [0, 0.68, -0.3], pitch: 0 }, foot: { at: [0.12, 0.27, 0.4], turn: 8, pitch: -22 } },
    lowers: false,
    stance: "seated", rides: true,
    effort: { neck: 0, head: 0 },
    time: { out: 1.2, back: 1.8 },
    view: { yaw: -80, tilt: 6, centre: [0, 0.6, 0.1], width: 2.0, height: 1.8 },
    equipment: [
      { shape: "box", size: [0.5, 0.06, 0.4], at: [0, 0.46, -0.3], colour: "pad" },
      { shape: "box", size: [0.5, 0.12, 0.3], at: [0, 0.06, 0.45], colour: "frame" },
      { shape: "box", size: [0.4, 0.14, 0.4], at: [0, 0.75, 0.2], pitch: 0, colour: "pad" },
      ...both({ shape: "box", size: [0.06, 0.5, 0.06], at: [0.22, 0.5, 0.35], colour: "frame" }),
      { shape: "box", size: [0.5, 0.05, 1.0], at: [0, 0.025, 0.1], colour: "frame" },
    ],
    steps: [
      "Sit with the balls of your feet on the platform, your heels hanging off, and the pad on your lower thighs just above your knees.",
      "Lower your heels as far as they go, until you feel a stretch in your calves.",
      "Push up through the balls of your feet as high as you can, and pause at the top.",
      "Lower slowly and go back down into the stretch. Your knees are bent, so this works the calf muscle under the big calf muscle more than the standing version does.",
    ],
  },
  Thigh_Abductor: {
    rest: {
      pelvis: { at: [0, 0.55, -0.1], pitch: -12 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.3, 0.62, 0.0], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.5, -1, -0.3],
      foot: { at: [0.14, 0.15, 0.45], turn: 8 }, knee: [0.1, 0.5, 1],
    },
    far: { foot: { at: [0.5, 0.15, 0.4], turn: 8 }, knee: [0.8, 0.5, 1] },
    lowers: false,
    stance: "seated",
    effort: { neck: 0, head: 0 },
    time: { out: 1.4, back: 2.0 },
    view: { yaw: -35, tilt: 14, centre: [0, 0.6, 0.1], width: 2.2, height: 1.9 },
    equipment: [
      { shape: "box", size: [0.45, 0.07, 0.9], at: [0, 1.0, -0.4], pitch: 76, colour: "pad" },
      { shape: "box", size: [0.4, 0.08, 0.5], at: [0, 0.46, -0.05], colour: "pad" },
      { shape: "box", size: [0.7, 0.05, 1.1], at: [0, 0.025, 0.1], colour: "frame" },
      ...both({ shape: "box", size: [0.07, 0.14, 0.2], at: [0.3, 0.64, 0.3], on: "feet", colour: "pad" }),
      ...both({ shape: "box", size: [0.05, 0.4, 0.05], at: [0.22, 0.25, -0.05], colour: "frame" }),
    ],
    steps: [
      "Sit with your back against the pad and your feet on the footrests, with the pads against the outsides of your knees. Hold the handles at your sides.",
      "Push your knees apart as far as is comfortable, squeezing the muscles at the sides of your hips and buttocks.",
      "Bring them back together slowly, under control, without letting the weights touch down. Keep your back on the pad.",
    ],
  },
  Thigh_Adductor: {
    rest: {
      pelvis: { at: [0, 0.55, -0.1], pitch: -12 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.3, 0.62, 0.0], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.5, -1, -0.3],
      foot: { at: [0.5, 0.15, 0.4], turn: 8 }, knee: [0.8, 0.5, 1],
    },
    far: { foot: { at: [0.14, 0.15, 0.45], turn: 8 }, knee: [0.1, 0.5, 1] },
    lowers: false,
    stance: "seated",
    effort: { neck: 0, head: 0 },
    time: { out: 1.4, back: 2.0 },
    view: { yaw: -35, tilt: 14, centre: [0, 0.6, 0.1], width: 2.2, height: 1.9 },
    equipment: [
      { shape: "box", size: [0.45, 0.07, 0.9], at: [0, 1.0, -0.4], pitch: 76, colour: "pad" },
      { shape: "box", size: [0.4, 0.08, 0.5], at: [0, 0.46, -0.05], colour: "pad" },
      { shape: "box", size: [0.7, 0.05, 1.1], at: [0, 0.025, 0.1], colour: "frame" },
      ...both({ shape: "box", size: [0.07, 0.14, 0.2], at: [-0.1, 0.64, 0.3], on: "feet", colour: "pad" }),
      ...both({ shape: "box", size: [0.05, 0.4, 0.05], at: [0.22, 0.25, -0.05], colour: "frame" }),
    ],
    steps: [
      "Sit with your back against the pad and set the start so that your legs are comfortably apart, with the pads against the insides of your knees. Hold the handles at your sides.",
      "Squeeze your knees together, working the inner thighs.",
      "Let them open slowly, under control, until you feel a stretch on the inside of your thighs. Stop before it is uncomfortable, and keep your back on the pad.",
    ],
  },
  Pull_Through: {
    rest: {
      pelvis: { at: [0, 1.015, -0.04], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.12, 0.88, 0.1], bar: [1, 0, 0], palm: [0, 0, -1], free: true }, elbow: [0.3, -1, -0.3],
      foot: { at: [0.19, 0.105, -0.05], turn: 14 }, knee: [0.1, 0, 1],
    },
    far: {
      pelvis: { at: [0, 0.95, -0.3], pitch: 76 }, neck: -14, head: -8, spine: 2,
      hand: { at: [0.12, 0.55, 0.0], bar: [1, 0, 0], palm: [0, 0, -1] },
    },
    lowers: true,
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0.004, 0.012], pitch: 3 }, spine: 2, chest: 3, neck: -5, head: -3 },
    time: { out: 1.8, back: 1.4 },
    view: { yaw: -100, tilt: 8, centre: [0, 0.8, -0.3], width: 2.6, height: 2.3 },
    equipment: [
      { shape: "tube", radius: 0.018, length: 0.2, on: "hands", colour: "steel" },
      { shape: "cable", radius: 0.006, from: [0, 0.18, -1.1], on: "hands", colour: "steel" },
      { shape: "box", size: [0.5, 0.05, 0.1], at: [0, 0.025, -1.2], colour: "frame" },
      { shape: "box", size: [0.07, 1.6, 0.07], at: [0, 0.8, -1.25], colour: "frame" },
    ],
    steps: [
      "Set a cable to its lowest position, with a rope on it. Stand with your back to the machine, a few steps out so the cable is tight, and hold the rope between your legs.",
      "With your knees slightly bent and your back flat, push your hips back and let the rope pull through between your legs.",
      "Go back until you feel a stretch in the back of your thighs, then drive your hips forward and stand tall, squeezing your buttocks.",
      "Keep your arms straight: they just hold the rope, and the hips do the work.",
    ],
  },
  Reverse_Hyperextension: {
    rest: {
      pelvis: { at: [0, 1.02, 0.0], pitch: 88 }, spine: 0, chest: 0, neck: 8, head: 4, shrug: 0, protract: 0,
      hand: { at: [0.2, 0.8, 0.5], bar: [1, 0, 0], palm: [0, 0, -1], free: true }, elbow: [0.5, -1, 0.3],
      foot: { at: [0.1, 0.14, -0.05], turn: 4 }, knee: [0.1, 0, -1],
    },
    far: { foot: { at: [0.1, 0.96, -0.86], turn: 4 }, knee: [0.1, 0.5, -1] },
    arc: { foot: [0.1, 1.0, 0.0] },
    lowers: false,
    stance: "supported",
    effort: { neck: 0, head: 0 },
    time: { out: 1.2, back: 2.2 },
    view: { yaw: -85, tilt: 8, centre: [0, 0.8, -0.1], width: 2.6, height: 2.3 },
    equipment: [
      { shape: "box", size: [0.45, 0.14, 0.9], at: [0, 0.86, 0.45], colour: "pad" },
      ...both({ shape: "box", size: [0.07, 0.8, 0.07], at: [0.2, 0.4, 0.8], colour: "frame" }),
      { shape: "box", size: [0.5, 0.05, 1.2], at: [0, 0.025, 0.4], colour: "frame" },
      ...both({ shape: "box", size: [0.05, 0.05, 0.5], at: [0.26, 0.56, 0.88], colour: "frame" }),
      // the roller behind the ankles, on the swing arm, as on the Hammer Strength Glute Ham Reverse Hyper
      { shape: "tube", radius: 0.045, length: 0.45, at: [0, 0.22, -0.2], on: "feet", colour: "pad" },
    ],
    steps: [
      "Lie face down on the pad, with your hips at the end of it and your legs hanging down, with the roller of the swing arm behind your ankles, and hold the handles in front of you.",
      "Keeping your legs straight, squeeze your buttocks and swing your legs up and back until they are in line with your body.",
      "Pause, then lower them slowly, letting them swing under the pad only as far as your lower back stays flat. Don't swing them with momentum.",
    ],
  },
  "One-Legged_Cable_Kickback": {
    rest: {
      pelvis: { at: [0, 1.0, -0.05], pitch: 22 }, spine: 0, chest: 0, neck: -4, head: -2, shrug: 0, protract: 0,
      hand: { at: [0.2, 1.1, 0.45], bar: [1, 0, 0], palm: [0, 0, 1], free: true }, elbow: [0.5, -1, 0],
      foot: { at: [0.12, 0.42, 0.15], turn: 4 }, knee: [0.1, -0.3, 1],
      other: { foot: { at: [0.12, 0.105, -0.05], turn: 4 }, knee: [0.1, 0, 1] },
    },
    far: { foot: { at: [0.12, 0.62, -0.62], turn: 4 }, knee: [0.1, 0, 1] },
    lowers: false,
    stance: "standing", rides: true,
    effort: { neck: 0, head: 0 },
    time: { out: 1.2, back: 1.8 },
    view: { yaw: -100, tilt: 8, centre: [0, 0.8, 0.1], width: 2.4, height: 2.3 },
    equipment: [
      { shape: "box", size: [0.5, 0.05, 0.4], at: [0, 0.025, 0.55], colour: "frame" },
      { shape: "box", size: [0.5, 0.07, 0.07], at: [0, 1.1, 0.55], colour: "frame" },
      ...both({ shape: "box", size: [0.06, 1.2, 0.06], at: [0.25, 0.6, 0.55], colour: "frame" }),
    ],
    steps: [
      "Fasten the ankle cuff to your working leg and set the cable low. Face the machine, hold it for balance and lean forward a little from your hips.",
      "Keeping your back flat, kick the working leg straight back and up, squeezing the buttock, without arching your lower back.",
      "Bring the leg back under control, and finish all the reps on this side before you swap.",
    ],
  },
  "apogee-tibialis-raise": {
    rest: {
      pelvis: { at: [0, 0.88, -0.42], pitch: -20 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.28, 0.8, -0.2], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.4, -1, -0.3],
      foot: { at: [0.12, 0.105, 0.02], turn: 6, pitch: 0 }, knee: [0.1, 0, 1],
    },
    far: { foot: { at: [0.12, 0.105, 0.02], turn: 6, pitch: 30 } },
    lowers: false,
    stance: "standing", rides: true,
    effort: { neck: 0, head: 0 },
    time: { out: 1.2, back: 1.6 },
    view: { yaw: -80, tilt: 6, centre: [0, 0.9, -0.1], width: 1.9, height: 2.3 },
    equipment: [
      { shape: "box", size: [0.9, 2.0, 0.08], at: [0, 1.0, -0.72], colour: "frame" },
    ],
    steps: [
      "Stand with your back against a wall and walk your feet forward about a foot, with your knees slightly bent.",
      "Keep your heels on the floor and pull your toes up towards your shins as high as you can, feeling the muscle at the front of your lower leg.",
      "Lower your toes slowly to the floor and repeat.",
    ],
  },
};

// The fast lifts: the figure shows the controlled positions of each, with timing that suits a quick movement.
LEG_DEMOS["apogee-two-arm-kettlebell-swing"] = {
  rest: {
    pelvis: { at: [0, 1.015, -0.04], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
    hand: { at: [0.06, 1.42, 0.55], bar: [1, 0, 0], palm: [0, -1, 0], free: true }, elbow: [0.1, -1, 0],
    foot: { at: [0.22, 0.105, -0.05], turn: 18 }, knee: [0.3, 0, 1],
  },
  far: {
    pelvis: { at: [0, 0.85, -0.32], pitch: 62 }, neck: -12, head: -8, spine: 2,
    hand: { at: [0.06, 0.66, -0.02], bar: [1, 0, 0], palm: [0, -1, 0] }, knee: [0.4, 0, 1],
  },
  lowers: false,
  stance: "standing", rides: true,
  effort: { pelvis: { at: [0, 0.004, 0.012], pitch: 3 }, spine: 2, chest: 2, neck: -4, head: -3 },
  time: { out: 0.7, back: 0.7 },
  view: { yaw: -100, tilt: 8, centre: [0, 0.9, 0.2], width: 2.2, height: 2.3 },
  equipment: [
    { shape: "tube", radius: 0.016, length: 0.17, on: "hands", colour: "steel" },
    { shape: "tube", radius: 0.1, length: 0.2, at: [0, -0.2, 0.0], turn: 90, on: "hands", colour: "iron" },
  ],
  steps: [
    "Stand with your feet a little wider than your shoulders and the kettlebell on the floor a foot or so in front of you. Bend your hips back and take it with both hands, then hike it back between your legs like a football snap.",
    "Drive your hips forward hard, standing up fast. The power comes from your hips and buttocks, not from your arms: the bell swings up to about chest height by itself.",
    "At the top, your body is in a straight line, with your buttocks squeezed and your arms loose and straight.",
    "Let the bell fall and swing back between your legs, pushing your hips back to meet it, with your back flat. Don't squat it down.",
    "Keep each swing the same, and put the bell down if your back starts to round.",
  ],
  warning: "Hinge from your hips, not your back, and put the bell down if your back rounds. Start with a light bell.",
};

// The calf press: the leg press with the legs almost straight and only the ankles moving.
{
  const press = LEG_DEMOS["seed-leg-press"];
  LEG_DEMOS.Calf_Press_On_The_Leg_Press_Machine = {
    ...press,
    rest: { ...press.rest, foot: { at: PRESS.ankle(0.8, 0.19), turn: 12, pitch: -115 }, knee: [0.1, 0.6, -0.3] },
    far: { foot: { at: PRESS.ankle(0.84, 0.19), turn: 12, pitch: -155 } },
    lowers: false,
    time: { out: 1.2, back: 1.8 },
    steps: [
      "Sit as for a leg press and push the sled out until your legs are almost straight, then put the safety stops in place. Put the balls of your feet low on the plate, with your heels hanging off it.",
      "Let your toes come back towards you as far as they go, until you feel a stretch in your calves.",
      "Push the plate away with the balls of your feet as far as you can, and pause. Keep your knees almost straight, without locking them, the whole time.",
      "Lower slowly into the stretch and repeat.",
    ],
    warning: "Keep your knees slightly bent and never lock them. Put the safety stops in place before you start.",
  };
}

// Hip variations built on the demos above.
{
  const kick = LEG_DEMOS["One-Legged_Cable_Kickback"], thrust = LEG_DEMOS["seed-hip-thrust"];
  // After the Hammer Strength Select Hip and Glute: you stand upright on its platform, hold the handle at the top and push
  // the lever pad with the back of one leg.
  LEG_DEMOS["apogee-machine-glute-kickback"] = {
    ...kick,
    rest: {
      ...kick.rest,
      pelvis: { at: [0, 1.01, -0.05], pitch: 6 },
      hand: { at: [0.2, 1.5, 0.4], bar: [1, 0, 0], palm: [0, 0, 1], free: true }, elbow: [0.5, -1, 0],
      foot: { at: [0.12, 0.33, 0.12], turn: 4 }, knee: [0.1, -0.3, 1],
    },
    far: { foot: { at: [0.12, 0.5, -0.5], turn: 4 }, knee: [0.1, 0, 1] },
    view: { yaw: -100, tilt: 8, centre: [0, 0.85, 0.1], width: 2.4, height: 2.3 },
    equipment: [
      { shape: "box", size: [0.6, 0.06, 0.6], at: [0, 0.03, 0.05], colour: "frame" },
      { shape: "box", size: [0.1, 1.5, 0.1], at: [0, 0.78, 0.6], colour: "frame" },
      { shape: "tube", radius: 0.017, length: 0.5, at: [0, 1.5, 0.45], colour: "steel" },
    ],
    steps: [
      "Stand on the platform facing the machine, upright, holding the handle at the top, and put the back of your working leg against the lever pad, with your knee slightly bent.",
      "Push the pad back with your heel, squeezing your buttock, and keep your torso upright without arching your lower back.",
      "Bring it back slowly, under control. Finish all the reps on this side before you swap.",
    ],
  };
  LEG_DEMOS["apogee-cable-hip-flexion"] = {
    ...kick,
    rest: { ...kick.rest, pelvis: { at: [0, 1.015, -0.05], pitch: 0 }, hand: { at: [0.22, 1.05, 0.45], bar: [1, 0, 0], palm: [0, 0, 1], free: true }, foot: { at: [0.12, 0.62, -0.5], turn: 4 }, knee: [0.1, 0, 1] },
    far: { foot: { at: [0.12, 0.62, 0.5], turn: 4 }, knee: [0.1, 0.3, 1] },
    steps: [
      "Fasten the ankle cuff to your working leg and set the cable low, behind you. Face away from the machine, hold on to a support for balance and stand tall.",
      "Lift your working leg forward, with your knee straight or slightly bent, until your thigh is about level with the floor, without leaning back.",
      "Lower it slowly, under control, and finish all the reps on this side before you swap.",
    ],
  };
  LEG_DEMOS["apogee-machine-hip-thrust"] = {
    ...thrust,
    equipment: [
      { shape: "box", size: [0.45, 0.45, 0.55], at: [0, 0.225, -0.8], colour: "pad" },
      { shape: "tube", radius: 0.07, length: 0.45, at: [0, 0.99, 0.1], on: "pelvis", colour: "pad" },
      ...both({ shape: "box", size: [0.05, 0.05, 0.25], at: [0.24, 0.99, 0.0], on: "pelvis", colour: "frame" }),
    ],
    steps: [
      "Sit on the floor with your shoulder blades against the edge of the bench and the belt or pad of the machine across your hips. Hold the handles.",
      "Put your feet flat on the floor, about hip width apart, so that your shins are upright at the top.",
      "Tuck your chin a little, and drive through your heels to lift your hips until your torso is level with the floor. Squeeze your buttocks at the top, with your ribs down.",
      "Lower slowly, until your hips almost touch the floor.",
    ],
  };
}
