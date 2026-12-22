// The leg demos (squats, presses, lunges, curls, deadlifts, hip work, calves). The same data as exercise-demos.js
// explains: a movement between two poses, the equipment round the body and the written steps. Kept in a file of its own,
// which exercise-demos.js adds to DEMOS. Form and its sources: the Hypertrophy Evidence Reference, "Exercise form".
// Lengths: the body is 2 tall, so 1 is about 90 cm.

const both = (part) => [part, { ...part, at: [-part.at[0], part.at[1], part.at[2]], turn: part.turn === undefined ? undefined : -part.turn }];
// Vertical rails for a bar that only goes up and down, and the frame that holds them, `off` in front of them or behind.
const smithRails = (z, off = -0.12) => [
  ...both({ shape: "tube", radius: 0.014, length: 2.1, at: [0.62, 1.08, z], turn: 90, colour: "steel" }),
  ...both({ shape: "box", size: [0.07, 2.2, 0.07], at: [0.62, 1.1, z + off], colour: "frame" }),
  ...both({ shape: "box", size: [0.07, 0.05, 1.1], at: [0.62, 0.025, z], colour: "frame" }),
  ...both({ shape: "box", size: [0.07, 0.05, 0.2], at: [0.62, 2.15, z + off / 2], colour: "frame" }),
  { shape: "box", size: [1.31, 0.07, 0.07], at: [0, 2.17, z + off], colour: "frame" },
];
// A barbell on the ribcage (placed at rest), with `big` plates each side.
const barOnChest = (at) => [
  { shape: "tube", radius: 0.015, length: 2.1, at, on: "chest", colour: "steel" },
  ...both({ shape: "tube", radius: 0.25, length: 0.05, at: [0.78, at[1], at[2]], on: "chest", colour: "iron" }),
  ...both({ shape: "tube", radius: 0.2, length: 0.04, at: [0.83, at[1], at[2]], on: "chest", colour: "iron" }),
  ...both({ shape: "tube", radius: 0.028, length: 0.3, at: [0.9, at[1], at[2]], on: "chest", colour: "steel" }),
];

export const LEG_DEMOS = {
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
};
