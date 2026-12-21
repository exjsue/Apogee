// How each exercise that has a 3D demo is done: the movement, the equipment around the body, and the written steps.
// Pure data and small pure functions: no DOM, no three.js. src/domain/body-rig.js explains what a pose is;
// src/ui/demo-3d.js draws it. An exercise that is not in DEMOS has no demo, and its menu does not offer one.
//
// A movement goes between two poses. `rest` is where a repetition starts and ends, `far` is the other end of it. `out` is
// the time from rest to far and `back` the way back, with a short stop at each end. `via` bends the path of the hands
// (added in full half way). Everything not named in `far` stays as in `rest`.
//
// Equipment is a list of simple shapes: { shape: "box" | "tube", size, at, colour } where a tube lies along x unless
// `axis` says otherwise. `on` ties it to something that moves: "hands" (the middle between both hands), "hand" (one in
// each hand, along what it holds), "chest" (moves with the ribcage, placed at rest) or "stack" (rises as the hands go
// down). Nothing named: it stands still. { shape: "straps" } is a pair of lifting straps, on the wrists and round the bar:
// John wants them on the back exercises that are held by a bar or handle. Their written step says that they are optional.
//
// Form: each exercise is researched before its demo is built, and shows the best form found, with John's own choice first
// where sources differ. The findings and their sources are in the Hypertrophy Evidence Reference, "Exercise form".
//
// `warning`: one or two short sentences in a box above the steps, only for free-weight lifts where a mistake or a failed
// rep can hurt you (not every exercise, or nobody reads them). Researched like the form.
//
// Lengths: the body is 2 tall, so 1 is about 90 cm.

const dumbbell = [
  { shape: "tube", radius: 0.016, length: 0.17, on: "hand", colour: "steel" },
  { shape: "tube", radius: 0.07, length: 0.085, at: [0.115, 0, 0], on: "hand", colour: "iron" },
  { shape: "tube", radius: 0.07, length: 0.085, at: [-0.115, 0, 0], on: "hand", colour: "iron" },
];
const both = (part) => [part, { ...part, at: [-part.at[0], part.at[1], part.at[2]], turn: part.turn === undefined ? undefined : -part.turn }];

export const DEMOS = Object.freeze({
  Dumbbell_Bench_Press: {
    rest: {
      pelvis: { at: [0, 0.625, 0], pitch: -90 }, spine: -5, chest: -5, neck: 10, head: 4, shrug: -4, protract: -8,
      hand: { at: [0.215, 1.228, -0.5], bar: [-1, 0, 0.12], palm: [0.12, 0, 1] }, elbow: [0.9, -0.25, 0.45],
      foot: { at: [0.23, 0.105, 0.4], turn: 14 }, knee: [0.25, 1, 0.3],
    },
    far: {
      protract: -16,
      hand: { at: [0.475, 0.885, -0.32], bar: [-1, 0.05, 0.4], palm: [0.4, 0, 1] }, elbow: [0.6, -1, 0.5],
    },
    via: [0.05, 0, 0],
    time: { out: 1.9, back: 1.2 },
    view: { yaw: -52, tilt: 16, centre: [0, 0.62, -0.12], width: 1.9, height: 1.75 },
    equipment: [
      ...dumbbell,
      { shape: "box", size: [0.3, 0.07, 1.22], at: [0, 0.463, -0.4], colour: "pad" },
      { shape: "box", size: [0.07, 0.05, 1.1], at: [0, 0.4, -0.4], colour: "frame" },
      ...[0.08, -0.88].flatMap((z) => [
        { shape: "box", size: [0.06, 0.38, 0.06], at: [0, 0.2, z], colour: "frame" },
        { shape: "box", size: [0.46, 0.04, 0.07], at: [0, 0.02, z], colour: "frame" },
      ]),
    ],
    steps: [
      "Lie on a flat bench with your feet flat on the floor and a dumbbell in each hand, held over your shoulders.",
      "Pull your shoulder blades back and down, and keep them there for the whole set.",
      "Lower the dumbbells slowly until they are level with your chest and you feel a stretch across it. Keep your elbows at about 45 to 60 degrees from your body, not straight out.",
      "Keep your forearms upright, so that each dumbbell stays over its elbow.",
      "Press up and slightly in until your arms are straight, without knocking the dumbbells together.",
    ],
  },
  "seed-barbell-squat": {
    rest: {
      pelvis: { at: [0, 1.015, 0.055], pitch: 4 }, spine: 0, chest: 0, neck: -2, head: -2, shrug: 3, protract: -14,
      hand: { at: [0.45, 1.58, -0.163], bar: [-1, 0, 0], palm: [0, -0.25, 1], frame: "chest" }, elbow: [0.15, -1, -0.5],
      foot: { at: [0.19, 0.105, -0.05], turn: 18 }, knee: [0.3, 0, 1],
    },
    far: { pelvis: { at: [0, 0.42, -0.27], pitch: 42 }, spine: 3, chest: 0, neck: -18, head: -12, knee: [0.42, 0, 1] },
    time: { out: 1.9, back: 1.3 },
    view: { yaw: -38, tilt: 8, centre: [0, 0.98, -0.02], width: 2.1, height: 2.3 },
    equipment: [
      { shape: "tube", radius: 0.015, length: 2.1, at: [0, 1.58, -0.163], on: "chest", colour: "steel" },
      ...both({ shape: "tube", radius: 0.25, length: 0.05, at: [0.78, 1.58, -0.163], on: "chest", colour: "iron" }),
      ...both({ shape: "tube", radius: 0.2, length: 0.04, at: [0.83, 1.58, -0.163], on: "chest", colour: "iron" }),
      ...both({ shape: "tube", radius: 0.028, length: 0.3, at: [0.9, 1.58, -0.163], on: "chest", colour: "steel" }),
    ],
    steps: [
      "Use a rack, with its safety bars just below your lowest point. If you can't get back up, lower the bar onto them.",
      "Rest the bar on your upper back, not on your neck. Hold it just outside your shoulders.",
      "Stand with your feet about shoulder width apart and your toes turned out a little.",
      "Take a breath and tighten your middle, then sit down and back, bending your hips and knees together.",
      "Keep your whole foot on the floor and your knees in line with your toes.",
      "Go only as deep as you can with your heels down and your back flat, and stop before either one gives. The goal is hips just below your knees.",
      "Drive up through the middle of your feet until you stand tall.",
    ],
    warning: "Stop before your heels lift or your back rounds. Start with an empty bar.",
  },
  "seed-lat-pulldown": {
    rest: {
      pelvis: { at: [0, 0.6, 0], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 24, protract: 4,
      hand: { at: [0.42, 1.855, 0.17], bar: [-1, 0, 0], palm: [0, 0.1, 1] }, elbow: [1, -0.4, 0.25],
      foot: { at: [0.17, 0.105, 0.42], turn: 10 }, knee: [0.15, 1, 0.4],
    },
    far: {
      shrug: -6, protract: -6,
      hand: { at: [0.42, 1.335, 0.19], bar: [-1, 0, 0], palm: [0, 0.1, 1] }, elbow: [0.35, -1, 0.1],
    },
    time: { out: 1.2, back: 1.9 },
    view: { yaw: 148, tilt: 10, centre: [0, 1.13, 0.12], width: 1.7, height: 2.5 },
    equipment: [
      { shape: "tube", radius: 0.014, length: 0.84, on: "hands", colour: "steel" },
      ...both({ shape: "tube", radius: 0.014, length: 0.2, at: [0.51, -0.035, 0], turn: -20, on: "hands", colour: "steel" }),
      { shape: "straps", colour: "strap" },
      { shape: "cable", radius: 0.006, from: [0, 2.24, 0.18], on: "hands", colour: "steel" },
      { shape: "box", size: [0.36, 0.07, 0.36], at: [0, 0.455, -0.03], colour: "pad" },
      { shape: "box", size: [0.07, 0.42, 0.07], at: [0, 0.21, -0.03], colour: "frame" },
      { shape: "box", size: [0.07, 0.05, 0.9], at: [0, 0.025, 0.4], colour: "frame" },
      { shape: "box", size: [0.5, 0.05, 0.07], at: [0, 0.025, -0.05], colour: "frame" },
      { shape: "tube", radius: 0.055, length: 0.52, at: [0, 0.715, 0.3], colour: "pad" },
      { shape: "box", size: [0.05, 0.62, 0.05], at: [0, 0.41, 0.36], colour: "frame" },
      ...both({ shape: "box", size: [0.06, 2.3, 0.08], at: [0.27, 1.15, 0.86], colour: "frame" }),
      { shape: "box", size: [0.6, 0.07, 0.08], at: [0, 2.3, 0.86], colour: "frame" },
      { shape: "box", size: [0.07, 0.06, 0.82], at: [0, 2.3, 0.49], colour: "frame" },
      { shape: "tube", radius: 0.05, length: 0.03, at: [0, 2.24, 0.23], colour: "steel" },
      { shape: "box", size: [0.6, 0.05, 0.1], at: [0, 0.025, 0.86], colour: "frame" },
      ...both({ shape: "tube", radius: 0.009, length: 2.25, at: [0.1, 1.15, 0.86], turn: 90, colour: "steel" }),
      ...Array.from({ length: 5 }, (_, i) => ({ shape: "box", size: [0.3, 0.045, 0.12], at: [0, 0.3 + i * 0.05, 0.86], on: "stack", colour: "iron" })),
      ...Array.from({ length: 4 }, (_, i) => ({ shape: "box", size: [0.3, 0.045, 0.12], at: [0, 0.075 + i * 0.05, 0.86], colour: "iron" })),
    ],
    steps: [
      "Sit with your thighs under the pads and hold the bar a little wider than your shoulders, palms facing away.",
      "Sit fully upright with your arms straight. Stay upright for the whole set, without leaning back.",
      "Pull your elbows down towards your sides, keeping them under your hands.",
      "Stop when the bar is level with your chin, or your neck at the lowest. Always bring it down in front of you, never behind your neck.",
      "Let the bar rise slowly until your arms are straight and you feel the stretch along your sides.",
      "Lifting straps, as shown, are optional. Use them if your grip gives out before your back does.",
    ],
  },
});

export const hasDemo = (exerciseId) => Object.hasOwn(DEMOS, exerciseId);

const HOLD = { far: 0.2, rest: 0.4 }; // seconds stopped at each end
export const demoSeconds = ({ time }) => time.out + HOLD.far + time.back + HOLD.rest;

// How far the movement is from rest (0) to far (1), `seconds` after a repetition began. Repeats.
export function demoPhase(demo, seconds) {
  const { out, back } = demo.time;
  const ease = (x) => x * x * (3 - 2 * x);
  const t = ((seconds % demoSeconds(demo)) + demoSeconds(demo)) % demoSeconds(demo);
  if (t < out) return ease(t / out);
  if (t < out + HOLD.far) return 1;
  if (t < out + HOLD.far + back) return 1 - ease((t - out - HOLD.far) / back);
  return 0;
}

const between = (a, b, k) => {
  if (b === undefined) return a;
  if (typeof a === "number") return a + (b - a) * k;
  if (Array.isArray(a)) return a.map((x, i) => x + (b[i] - x) * k);
  if (typeof a === "object") return Object.fromEntries(Object.entries(a).map(([key, value]) => [key, between(value, b[key], k)]));
  return a;
};

// The pose `k` of the way from rest to far, for solvePose.
export function demoPose(demo, k) {
  const pose = between(demo.rest, demo.far, k);
  if (demo.via !== undefined) pose.hand.at = pose.hand.at.map((x, i) => x + 4 * k * (1 - k) * demo.via[i]);
  return pose;
}
