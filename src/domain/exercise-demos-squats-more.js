// Demos for the rest of the squat family: back-squat variations, front and goblet squats, Smith machine and machine squats,
// leg presses, hack squats, lunges, split squats, step-ups, single-leg squats and leg extensions (John's batch, 2026-12-22).
// Each one is a parent demo (exercise-demos.js, exercise-demos-legs.js) with what defines the variation changed: the stance, the
// bar's place, the depth, what holds the weight back, or what the weight hangs from. exercise-demos.js hands in the demos built
// so far (`base`) and its building blocks, and adds what this returns to DEMOS. The form was researched with the squats and
// lunges: DECISIONS.md, "squat demos". Rules for what a demo is: exercise-demos.js.

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
// A copy of `a` with `b` laid over it, part by part. A function in `b` is given what it replaces; an array or a number replaces it.
const merge = (a, b) => {
  if (typeof b === "function") return b(a);
  if (!isObject(a) || !isObject(b)) return b;
  const out = { ...a };
  for (const [key, value] of Object.entries(b)) out[key] = merge(a[key], value);
  return out;
};

import { shoulderCarriage, seatedLegPress, verticalLegPress } from "./machines-legs.js";
import { roller, leaningPad } from "./machine-parts.js";
import { hingedBar } from "./exercise-demos-lunges.js";

export function squatsMoreDemos(base, { both, smithRails, landmine, tower }) {
  const demos = {};
  const vary = (parent, changes) => merge(parent, changes);
  const bothEnds = (part) => [part, { ...part, ends: part.ends.map(([x, y, z]) => [-x, y, z]) }];

  // A barbell on the ribcage (placed at rest), with big plates each side.
  const barOn = (y, z) => [
    { shape: "tube", radius: 0.015, length: 2.1, at: [0, y, z], on: "chest", colour: "steel" },
    ...both({ shape: "tube", radius: 0.25, length: 0.05, at: [0.78, y, z], on: "chest", colour: "iron" }),
    ...both({ shape: "tube", radius: 0.2, length: 0.04, at: [0.83, y, z], on: "chest", colour: "iron" }),
    ...both({ shape: "tube", radius: 0.028, length: 0.3, at: [0.9, y, z], on: "chest", colour: "steel" }),
  ];
  const boxOf = (z, height = 0.34) => ({ shape: "box", size: [0.5, height, 0.34], at: [0, height / 2, z], colour: "pad" });
  // Plates under the heels.
  const heelPlates = [0.19, -0.19].map((x) => ({ shape: "box", size: [0.12, 0.04, 0.16], at: [x, 0.02, -0.12], colour: "iron" }));

  // ---- barbell on the back (parent: the back squat) ----
  const BS = base["seed-barbell-squat"];
  const SQUAT_SAFETY = "Use a rack, with its safety bars just below your lowest point. If you can't get back up, lower the bar onto them.";
  const barSteps = ({ stance, depth, extra = [] }) => [
    SQUAT_SAFETY,
    "Rest the bar on your upper back, not on your neck. Hold it just outside your shoulders.",
    stance,
    "Take a breath and tighten your middle, then sit down and back, bending your hips and knees together. Keep your whole foot on the floor and your knees in line with your toes.",
    depth,
    "Drive up through the middle of your feet until you stand tall.",
    ...extra,
  ];
  const BAR_WARNING = "Stop before your heels lift or your back rounds. Start with an empty bar.";
  const squat = (changes) => vary(BS, changes);

  demos.Barbell_Full_Squat = squat({
    far: { pelvis: { at: [0, 0.36, -0.27], pitch: 50 }, neck: -20, head: -13, knee: [0.46, 0, 1] },
    steps: barSteps({
      stance: "Stand with your feet about shoulder width apart and your toes turned out a little.",
      depth: "Go all the way down, until your hips are well below your knees, as long as your heels stay down and your back stays flat. Deep squats work the thighs and buttocks as well as shallow ones, and often better, but stop where your back starts to round.",
    }),
    warning: BAR_WARNING,
  });
  demos.Narrow_Stance_Squats = squat({
    rest: { foot: { at: [0.1, 0.105, -0.05], turn: 8 }, knee: [0.14, 0, 1] },
    far: { pelvis: { at: [0, 0.44, -0.22], pitch: 36 }, knee: [0.2, 0, 1] },
    steps: barSteps({
      stance: "Stand with your feet about hip width apart or a little closer, with your toes turned out only slightly.",
      depth: "Go as deep as you can with your heels down and your back flat. A narrow stance keeps your knees travelling forward and your torso more upright, which loads the front of your thighs a little more.",
    }),
    warning: BAR_WARNING,
  });
  demos.Wide_Stance_Barbell_Squat = squat({
    rest: { pelvis: { at: [0, 0.995, 0.055], pitch: 4 }, foot: { at: [0.3, 0.105, -0.05], turn: 32 }, knee: [0.5, 0, 1] },
    far: { pelvis: { at: [0, 0.44, -0.2], pitch: 36 }, knee: [0.62, 0, 1] },
    steps: barSteps({
      stance: "Stand with your feet clearly wider than your shoulders and your toes turned out about 30 degrees.",
      depth: "Push your knees out over your toes as you go down, and go as deep as you can with your heels down and your back flat. A wide stance may use your buttocks a little more.",
    }),
    warning: BAR_WARNING,
  });
  demos.Olympic_Squat = squat({
    rest: { foot: { at: [0.17, 0.105, -0.05], turn: 12 }, knee: [0.26, 0, 1], hand: { at: [0.42, 1.62, -0.163] } },
    far: { pelvis: { at: [0, 0.4, -0.17], pitch: 30 }, neck: -10, head: -8, knee: [0.4, 0, 1] },
    equipment: barOn(1.62, -0.163),
    steps: barSteps({
      stance: "Rest the bar high, on the muscles at the top of your back, and stand with your feet about hip to shoulder width apart.",
      depth: "Keep your torso as upright as you can and let your knees travel well forward over your toes. Go all the way down, as long as your heels stay down and your back flat.",
    }),
    warning: BAR_WARNING,
  });
  demos["apogee-low-bar-back-squat"] = squat({
    rest: { hand: { at: [0.5, 1.5, -0.2] }, protract: -16, foot: { at: [0.2, 0.105, -0.05], turn: 24 }, knee: [0.32, 0, 1] },
    far: { pelvis: { at: [0, 0.43, -0.34], pitch: 54 }, neck: -22, head: -14, knee: [0.4, 0, 1] },
    equipment: barOn(1.5, -0.2),
    steps: barSteps({
      stance: "Rest the bar low, across your rear shoulder muscles and below the bony bump at the base of your neck, and stand with your feet about shoulder width apart.",
      depth: "Lean forward from the hips more than in a high-bar squat, so that the bar stays over the middle of your feet, and go as deep as you can with your heels down and your back flat. The low bar lets you lift a little more, and works the buttocks and lower back harder.",
    }),
    warning: BAR_WARNING,
  });
  demos["apogee-paused-squat"] = squat({
    time: { out: 1.9, back: 1.3 },
    steps: barSteps({
      stance: "Stand with your feet about shoulder width apart and your toes turned out a little.",
      depth: "Go as deep as you can with your heels down and your back flat, then stay there for a full count of two or three, without relaxing your back or bouncing out of the bottom. The demo only holds for a moment, hold for longer yourself.",
    }),
    warning: BAR_WARNING,
  });
  demos["apogee-tempo-squat"] = squat({
    time: { out: 3.4, back: 1.3 },
    steps: barSteps({
      stance: "Stand with your feet about shoulder width apart and your toes turned out a little.",
      depth: "Take about three seconds to lower yourself, keeping your whole foot on the floor, and go as deep as you can with your heels down and your back flat.",
    }),
    warning: BAR_WARNING,
  });
  demos.Speed_Squats = squat({
    time: { out: 1.6, back: 0.8 },
    steps: barSteps({
      stance: "Use a light load, about half of what you can squat once, and stand with your feet about shoulder width apart.",
      depth: "Lower yourself under control to a depth that you can keep your heels down at, then drive up as fast as you can without leaving the floor. Stop the set when you slow down.",
    }),
    warning: BAR_WARNING,
  });
  demos.Speed_Box_Squat = vary(base.Box_Squat, {
    time: { out: 1.8, back: 0.9 },
    steps: [
      "Use a light load and a box or bench behind you that is about as high as your knees.",
      "Rest the bar on your upper back, not on your neck, and stand with your feet wider than your shoulders. Use a rack, with its safety bars just below the box.",
      "Push your hips back first and sit down onto the box under control, with your shins close to upright.",
      "Stay tight on the box for a moment, without relaxing your back.",
      "Drive up as fast as you can without leaving the floor. Stop the set when you slow down.",
    ],
  });

  // heels raised
  demos["apogee-heel-elevated-squat"] = squat({
    rest: { foot: { at: [0.19, 0.131, -0.05], turn: 18, pitch: 12 } },
    far: { pelvis: { at: [0, 0.43, -0.22], pitch: 36 }, knee: [0.46, 0, 1] },
    equipment: (equipment) => [...equipment, ...heelPlates.map((plate) => ({ ...plate, at: [plate.at[0], 0.025, -0.1], size: [0.14, 0.05, 0.22] }))],
    steps: barSteps({
      stance: "Stand with your heels on two small plates or a wedge, about 2 to 3 centimetres high, and your feet about shoulder width apart.",
      depth: "Raising your heels lets your knees travel further forward and keeps your torso more upright. Go as deep as you can with your whole foot on the floor and your back flat.",
    }),
    warning: BAR_WARNING,
  });

  // bands or chains from the floor to each end of the bar (placed at rest on the ribcage, so they follow the bar)
  const fromFloor = ({ colour, radius, y = 1.58, z = -0.163, x = 0.97, floor = [0.97, 0.03, -0.16] }) => [1, -1].map((side) => (
    { shape: "cable", radius, from: [side * floor[0], floor[1], floor[2]], on: "chest", offset: [side * x, y, z], colour }));
  const withBands = (steps) => squat({
    equipment: (equipment) => [...equipment, ...fromFloor({ colour: "strap", radius: 0.012 })],
    steps,
  });
  const bandSteps = barSteps({
    stance: "Anchor a heavy band to each side of the rack's base, loop each one over an end of the bar, and step under the bar. Stand with your feet about shoulder width apart and your toes turned out a little.",
    depth: "The bands stretch as you stand up, so the bar gets heavier the higher it goes. Go as deep as you can with your heels down and your back flat, and keep the bar steady on your back.",
  });
  demos.Squat_with_Bands = withBands(bandSteps);
  demos["Squats_-_With_Bands"] = withBands(bandSteps);
  demos["Box_Squat_with_Bands"] = vary(demos.Squat_with_Bands, {
    equipment: (equipment) => [...equipment, boxOf(-0.44)],
    far: { pelvis: { at: [0, 0.44, -0.4], pitch: 52 }, spine: 3, neck: -18, head: -12, knee: [0.4, 0, 1] },
    rest: { foot: { at: [0.24, 0.105, 0.0], turn: 20 }, knee: [0.35, 0, 1] },
    steps: [
      "Set a box or bench behind you so that, at your lowest, your thighs are about level with the floor or a little below. Anchor a heavy band to each side of the rack's base, loop each one over an end of the bar, and use safety bars just below the box.",
      "Rest the bar on your upper back, not on your neck, and stand with your feet wider than your shoulders.",
      "Push your hips back first and sit down onto the box under control, with your shins close to upright. Pause on the box without relaxing your back.",
      "Drive your feet into the floor and your hips up to stand tall. The bands pull harder the higher the bar gets.",
    ],
  });
  demos.Squat_with_Chains = squat({
    equipment: (equipment) => [...equipment, ...fromFloor({ colour: "steel", radius: 0.014, floor: [0.97, 0.03, -0.1] })],
    steps: barSteps({
      stance: "Hang a chain from each end of the bar, long enough that its links lie on the floor when you are at the bottom. Stand with your feet about shoulder width apart and your toes turned out a little.",
      depth: "As you stand, the chains lift off the floor and the bar gets heavier. Go as deep as you can with your heels down and your back flat.",
    }),
    warning: BAR_WARNING,
  });
  demos.Box_Squat_with_Chains = vary(base.Box_Squat, {
    equipment: (equipment) => [...equipment, ...fromFloor({ colour: "steel", radius: 0.014, y: 1.58, z: -0.163, floor: [0.97, 0.03, -0.16] })],
    steps: [
      "Set a box or bench behind you so that, at your lowest, your thighs are about level with the floor or a little below. Hang a chain from each end of the bar, long enough that its links lie on the floor when you are sitting on the box. Use a rack, with its safety bars just below the box.",
      "Rest the bar on your upper back, not on your neck, and stand with your feet wider than your shoulders.",
      "Push your hips back first and sit down onto the box under control, with your shins close to upright. Pause on the box without relaxing your back.",
      "Drive your feet into the floor and your hips up to stand tall. The chains lift off the floor as you rise, so the bar gets heavier.",
    ],
  });
  // reverse bands: from the top of the rack to the bar, they take weight off the bar at the bottom
  const overhead = (steps, changes = {}) => squat({
    equipment: (equipment) => [...equipment, ...fromFloor({ colour: "strap", radius: 0.012, floor: [0.8, 2.15, -0.3], z: -0.163 }),
      ...both({ shape: "box", size: [0.06, 2.2, 0.06], at: [0.8, 1.1, -0.3], colour: "frame" }), { shape: "box", size: [1.66, 0.06, 0.06], at: [0, 2.2, -0.3], colour: "frame" },
      ...(changes.equipment ?? [])],
    ...(changes.rest === undefined ? {} : { rest: changes.rest }),
    ...(changes.far === undefined ? {} : { far: changes.far }),
    steps,
  });
  demos.Reverse_Band_Power_Squat = overhead([
    SQUAT_SAFETY,
    "Hang a heavy band from the top of the rack on each side and loop it over the bar's ends, so that the bands lift the bar a little at the bottom.",
    "Rest the bar on your upper back, not on your neck, and stand with your feet about shoulder width apart, toes turned out a little.",
    "Sit down and back, bending your hips and knees together. The bands help you most at the bottom and least at the top, so the bar feels heavier as you stand.",
    "Go as deep as you can with your heels down and your back flat, then drive up through the middle of your feet.",
  ]);
  demos.Reverse_Band_Box_Squat = vary(overhead([
    "Set a box or bench behind you so that, at your lowest, your thighs are about level with the floor or a little below. Hang a heavy band from the top of the rack on each side and loop it over the bar's ends. Use safety bars just below the box.",
    "Rest the bar on your upper back, not on your neck, and stand with your feet wider than your shoulders.",
    "Push your hips back first and sit down onto the box under control. The bands take some weight off the bar at the bottom.",
    "Drive your feet into the floor and your hips up to stand tall. The bar feels heavier as you rise, because the bands let go.",
  ]), {
    equipment: (equipment) => [...equipment, boxOf(-0.44)],
    far: { pelvis: { at: [0, 0.44, -0.4], pitch: 52 }, knee: [0.4, 0, 1] },
    rest: { foot: { at: [0.24, 0.105, 0.0], turn: 20 }, knee: [0.35, 0, 1] },
  });
  demos["apogee-anderson-squat"] = squat({
    equipment: (equipment) => [...equipment, ...both({ shape: "box", size: [0.06, 0.9, 0.06], at: [0.6, 0.445, 0.015], colour: "frame" }),
      ...both({ shape: "box", size: [0.1, 0.03, 0.06], at: [0.6, 0.905, 0.015], colour: "frame" })],
    steps: [
      "Set the pins of a rack at the height of the bar at the bottom of your squat, with the safety bars below them.",
      "Rest the bar on the pins and duck under it, with the bar on your upper back. Stand with your feet about shoulder width apart, and start from the bottom position, with your thighs about level with the floor.",
      "Tighten your middle and drive up through the middle of your feet until you stand tall. There is no downward phase to bounce out of.",
      "Lower the bar slowly back onto the pins, rest on them for a second, and start the next rep from dead still.",
    ],
    warning: BAR_WARNING,
  });

  // ---- safety bar (handles reach forward) ----
  const safetyBar = [
    { shape: "tube", radius: 0.02, length: 0.5, at: [0, 1.58, -0.163], on: "chest", colour: "steel" },
    ...bothEnds({ shape: "tube", radius: 0.02, ends: [[0.22, 1.58, -0.17], [0.4, 1.5, -0.1]], on: "chest", colour: "steel" }),
    ...bothEnds({ shape: "tube", radius: 0.02, ends: [[0.4, 1.5, -0.1], [0.525, 1.375, 0.3]], on: "chest", colour: "steel" }),
    ...both({ shape: "tube", radius: 0.2, length: 0.04, at: [0.55, 1.5, -0.1], on: "chest", colour: "iron" }),
    ...both({ shape: "tube", radius: 0.25, length: 0.05, at: [0.62, 1.5, -0.1], on: "chest", colour: "iron" }),
    ...both({ shape: "box", size: [0.12, 0.05, 0.06], at: [0.2, 1.56, -0.14], on: "chest", colour: "pad" }),
    ...bothEnds({ shape: "tube", radius: 0.022, ends: [[0.469, 1.431, 0.12], [0.523, 1.377, 0.295]], on: "chest", colour: "pad" }), // the sleeve the hand holds
  ];
  const safetySteps = (extra = []) => [
    "Use a rack, with its safety bars just below your lowest point. Set the safety squat bar so that its yoke rests on your upper back and shoulders, with the padding on both sides of your neck.",
    "Hold the handles in front of you. Your hands are only there to steady the bar, and your elbows can hang down.",
    "Stand with your feet about shoulder width apart and your toes turned out a little. Sit down and back, bending your hips and knees together.",
    "The bar's weight hangs a little forward, which keeps your torso more upright and your upper back from rounding. Go as deep as you can with your heels down and your back flat.",
    "Drive up through the middle of your feet until you stand tall.",
    ...extra,
  ];
  demos["apogee-safety-bar-squat"] = squat({
    rest: { hand: { at: [0.5, 1.4, 0.22], bar: [0.286, -0.286, 0.915], palm: [0, -1, 0], frame: "chest" }, elbow: [0.4, -1, 0.1] },
    far: { pelvis: { at: [0, 0.42, -0.24], pitch: 36 } },
    equipment: safetyBar,
    steps: safetySteps(),
    warning: BAR_WARNING,
  });
  demos["apogee-safety-bar-box-squat"] = vary(demos["apogee-safety-bar-squat"], {
    rest: { foot: { at: [0.24, 0.105, 0.0], turn: 20 }, knee: [0.35, 0, 1] },
    far: { pelvis: { at: [0, 0.44, -0.4], pitch: 46 } },
    equipment: (equipment) => [...equipment, boxOf(-0.44)],
    steps: [
      "Set a box or bench behind you so that, at your lowest, your thighs are about level with the floor or a little below. Use a rack, with its safety bars just below the box, and set the safety squat bar on your upper back and shoulders.",
      "Hold the handles in front of you, only to steady the bar, and stand with your feet wider than your shoulders.",
      "Push your hips back first and sit down onto the box under control, with your shins close to upright. Pause on the box without relaxing your back.",
      "Drive your feet into the floor and your hips up to stand tall.",
    ],
  });
  demos["apogee-hatfield-squat"] = vary(demos["apogee-safety-bar-squat"], {
    rest: { hand: { at: [0.33, 1.3, 0.35], bar: [1, 0, 0], palm: [0, 0, 1], frame: undefined, free: true } },
    far: { pelvis: { at: [0, 0.43, -0.2], pitch: 28 }, hand: { at: [0.33, 1.0, 0.35] } },
    equipment: (equipment) => [...equipment.slice(0, 6), ...both({ shape: "box", size: [0.05, 1.5, 0.05], at: [0.33, 0.75, 0.35], colour: "frame" })],
    steps: [
      "Set up inside a rack with its safety bars just below your lowest point, and a pair of handles or the rack's uprights in front of you at about waist to chest height.",
      "Set the safety squat bar on your upper back and shoulders, with the padding on both sides of your neck, and take hold of the supports in front of you.",
      "Stand with your feet about shoulder width apart, and sit down and back, bending your hips and knees together. Pull a little on the supports to keep your torso upright, but don't pull yourself up with them.",
      "Go as deep as you can with your heels down and your back flat, then drive up through the middle of your feet until you stand tall.",
    ],
    warning: BAR_WARNING,
  });

  // ---- front squats (parent: the front squat) ----
  const FS = base.Front_Barbell_Squat;
  const frontSteps = ({ grip, extra = [] }) => [
    "Use a rack, with its safety bars just below your lowest point.",
    grip,
    "Stand with your feet about shoulder width apart and your toes turned out a little.",
    "Sit down and back, bending your hips and knees together, and keep your elbows high so that your chest stays tall.",
    "Keep your whole foot on the floor and go as deep as you can with your heels down and your back flat.",
    "Drive up through the middle of your feet until you stand tall.",
    ...extra,
  ];
  const FRONT_WARNING = "If your elbows drop, the bar rolls forward. Lower it onto the safety bars and start with an empty bar.";
  demos.Front_Squat_Clean_Grip = vary(FS, {
    steps: frontSteps({ grip: "Rest the bar on the front of your shoulders, with your fingers under it and your elbows high and pointing forward, so that the bar can't roll. This is the clean grip; the bar sits on your shoulders, not in your hands." }),
    warning: FRONT_WARNING,
  });
  demos["apogee-paused-front-squat"] = vary(FS, {
    steps: frontSteps({
      grip: "Rest the bar on the front of your shoulders, with your elbows high and pointing forward, so that the bar can't roll.",
      extra: ["At the bottom, stay for a full count of two or three without relaxing your back or bouncing out of the bottom. The demo only holds for a moment, hold for longer yourself."],
    }),
    warning: FRONT_WARNING,
  });
  demos.Front_Barbell_Squat_To_A_Bench = vary(FS, {
    far: { pelvis: { at: [0, 0.46, -0.26], pitch: 40 } },
    equipment: (equipment) => [...equipment, boxOf(-0.36)],
    steps: [
      "Set a box or bench behind you so that, at your lowest, your thighs are about level with the floor or a little below. Use a rack, with its safety bars just below the box.",
      "Rest the bar on the front of your shoulders, with your elbows high and pointing forward, so that the bar can't roll, and stand with your feet about shoulder width apart.",
      "Sit down and back onto the box under control, with your chest tall and your elbows high.",
      "Pause on the box without relaxing your back or letting your weight rock back.",
      "Drive your feet into the floor and your hips up to stand tall.",
    ],
    warning: FRONT_WARNING,
  });
  demos.Frankenstein_Squat = vary(FS, {
    rest: { hand: { at: [0.28, 1.6, 0.55], bar: [1, 0, 0], palm: [0, -1, 0], frame: "chest", free: true }, elbow: [0.2, 0, 1] },
    steps: [
      "Use a rack, with its safety bars just below your lowest point.",
      "Rest the bar across the front of your shoulders, against your throat muscles, not your neck itself, and stretch your arms straight out in front of you, so that the bar can't roll forward.",
      "Stand with your feet about shoulder width apart and your toes turned out a little.",
      "Sit down and back, bending your hips and knees together, and keep your chest tall so that the bar stays in place.",
      "Go as deep as you can with your heels down and your back flat, then drive up through the middle of your feet.",
    ],
    warning: "The bar is held only by your shoulders. If it starts to roll, lean forward and lower it onto the safety bars. Start with an empty bar.",
  });

  demos.Front_Squats_With_Two_Kettlebells = vary(FS, {
    // the rack: hands under the chin, palms in, elbows down by the ribs, the bells on the outside of the forearms
    rest: { hand: { at: [0.09, 1.5, 0.2], bar: [0.35, 0, -1], palm: [-1, 0, -0.35], frame: "chest", free: true }, elbow: [0.35, -1, 0.15] },
    equipment: [{ shape: "kettlebell", on: "hand", colour: "iron" }],
    steps: [
      "Clean two kettlebells to the rack position: the handles in your fists at chest height, your elbows against your ribs and the bells resting on the front of your shoulders and forearms.",
      "Stand with your feet about shoulder width apart and your toes turned out a little.",
      "Sit down and back, bending your hips and knees together, and keep your elbows close and your chest tall.",
      "Go as deep as you can with your heels down and your back flat, then drive up through the middle of your feet until you stand tall.",
    ],
    warning: undefined,
  });
  const dbOnShoulder = (x) => [{ shape: "tube", radius: 0.016, length: 0.17, at: [x, 1.52, 0.12], turn: 0, on: "chest", colour: "steel" },
    { shape: "tube", radius: 0.06, length: 0.07, at: [x + 0.09, 1.52, 0.12], on: "chest", colour: "iron" }];
  demos["apogee-dumbbell-front-squat"] = vary(FS, {
    rest: { hand: { at: [0.2, 1.52, 0.1], bar: [0, 0, 1], palm: [-1, 0, 0], frame: "chest" }, elbow: [0.1, -0.4, 1] },
    equipment: [
      ...both({ shape: "tube", radius: 0.016, length: 0.17, at: [0.2, 1.52, 0.1], turn: 90, on: "chest", colour: "steel" }),
      ...both({ shape: "tube", radius: 0.07, length: 0.085, at: [0.2, 1.52, 0.2], turn: 90, on: "chest", colour: "iron" }),
      ...both({ shape: "tube", radius: 0.07, length: 0.085, at: [0.2, 1.52, 0.0], turn: 90, on: "chest", colour: "iron" }),
    ],
    steps: [
      "Hold a dumbbell in each hand at your shoulders, with the dumbbells resting on the front of your shoulders and your elbows pointing forward and held up.",
      "Stand with your feet about shoulder width apart and your toes turned out a little.",
      "Sit down and back, bending your hips and knees together, and keep your elbows high so that your chest stays tall.",
      "Go as deep as you can with your heels down and your back flat, then drive up through the middle of your feet until you stand tall.",
    ],
    warning: undefined,
  });

  // ---- goblet squat (parent) ----
  const GS = base.Goblet_Squat;
  const upright = [
    { shape: "tube", radius: 0.016, length: 0.17, at: [0, 1.28, 0.2], turn: 90, on: "chest", colour: "steel" },
    { shape: "tube", radius: 0.07, length: 0.085, at: [0, 1.4, 0.2], turn: 90, on: "chest", colour: "iron" },
    { shape: "tube", radius: 0.07, length: 0.085, at: [0, 1.17, 0.2], turn: 90, on: "chest", colour: "iron" },
  ];
  demos["apogee-dumbbell-goblet-squat"] = vary(GS, {
    rest: { hand: { at: [0.06, 1.36, 0.2], bar: [0, 0, 1], palm: [-1, 0, 0], frame: "chest" }, elbow: [0.4, -1, 0.1] },
    equipment: upright,
    steps: [
      "Stand a dumbbell on its end, hold it by the top head with both hands cupped under it, and bring it against the middle of your chest, with your elbows pointing down.",
      "Stand with your feet a little wider than your shoulders and your toes turned out a little.",
      "Sit straight down between your knees, with your chest tall and the weight kept against it. Your elbows can go inside your knees.",
      "Go as deep as you can with your heels down and your back flat.",
      "Drive up through the middle of your feet until you stand tall.",
    ],
  });
  demos["apogee-heel-elevated-goblet-squat"] = vary(demos["apogee-dumbbell-goblet-squat"], {
    rest: { foot: { at: [0.2, 0.131, -0.05], turn: 20, pitch: 12 } },
    far: { pelvis: { at: [0, 0.42, -0.14], pitch: 30 } },
    equipment: (equipment) => [...equipment, ...heelPlates.map((plate) => ({ ...plate, at: [plate.at[0] * 1.05, 0.025, -0.1], size: [0.14, 0.05, 0.22] }))],
    steps: [
      "Stand with your heels on two small plates or a wedge, about 2 to 3 centimetres high, and your feet a little wider than your shoulders. Hold a dumbbell upright against the middle of your chest.",
      "Raising your heels lets your knees travel further forward and keeps your torso more upright, which loads the front of your thighs more.",
      "Sit straight down between your knees, with your chest tall and the weight kept against it.",
      "Go as deep as you can with your whole foot on the floor, then drive up through the middle of your feet.",
    ],
  });
  demos["apogee-goblet-box-squat"] = vary(GS, {
    far: { pelvis: { at: [0, 0.44, -0.3], pitch: 40 } },
    equipment: (equipment) => [...equipment, boxOf(-0.3, 0.36)],
    steps: [
      "Set a box or bench behind you so that, at your lowest, your thighs are about level with the floor. Hold a kettlebell or dumbbell against the middle of your chest, with your elbows pointing down.",
      "Stand with your feet a little wider than your shoulders and your toes turned out a little.",
      "Sit back and down onto the box under control, with your chest tall and the weight kept against it.",
      "Pause on the box without relaxing your back or letting your weight rock back, then drive your feet into the floor to stand tall.",
    ],
  });

  // ---- weights at the sides or between the legs ----
  const BW = base.Bodyweight_Squat;
  const hung = (x, restY, farY, farZ) => ({ rest: { hand: { at: [x, restY, 0.07], bar: [0, 0, 1], palm: [-1, 0, 0], free: undefined, frame: undefined }, elbow: [0.5, -1, -0.3] },
    far: { hand: { at: [x, farY, farZ], bar: [0, 0, 1], palm: [-1, 0, 0] } } });
  demos.Dumbbell_Squat = vary(BW, {
    ...hung(0.3, 0.84, 0.36, -0.03),
    equipment: [
      { shape: "tube", radius: 0.016, length: 0.17, on: "hand", colour: "steel" },
      ...both({ shape: "tube", radius: 0.07, length: 0.085, at: [0.115, 0, 0], on: "hand", colour: "iron" }),
    ],
    steps: [
      "Stand with a dumbbell in each hand at your sides, with your arms straight, and your feet a little wider than your shoulders and your toes turned out a little.",
      "Sit down and back, bending your hips and knees together, and let the dumbbells hang beside your legs.",
      "Keep your whole foot on the floor and your knees in line with your toes.",
      "Go as deep as you can with your heels down and your back flat, then drive up through the middle of your feet until you stand tall.",
    ],
  });
  demos.Dumbbell_Squat_To_A_Bench = vary(demos.Dumbbell_Squat, {
    far: { pelvis: { at: [0, 0.44, -0.3], pitch: 40 } },
    equipment: (equipment) => [...equipment, boxOf(-0.34)],
    steps: [
      "Set a box or bench behind you so that, at your lowest, your thighs are about level with the floor. Stand with a dumbbell in each hand at your sides and your feet a little wider than your shoulders.",
      "Sit back and down onto the box under control, with your chest tall and the dumbbells hanging beside your legs.",
      "Pause on the box without relaxing your back or letting your weight rock back.",
      "Drive your feet into the floor and your hips up to stand tall.",
    ],
  });
  demos.Plie_Dumbbell_Squat = vary(BW, {
    rest: {
      pelvis: { at: [0, 0.97, 0.055], pitch: 3 },
      hand: { at: [0.06, 0.95, 0.12], bar: [0, 1, 0], palm: [-1, 0, 0], frame: undefined, free: undefined }, elbow: [0.1, -1, 0.2],
      foot: { at: [0.34, 0.105, -0.05], turn: 45 }, knee: [0.55, 0, 1],
    },
    far: { pelvis: { at: [0, 0.46, -0.08], pitch: 14 }, neck: -8, head: -6, knee: [0.7, 0, 1], hand: { at: [0.06, 0.56, 0.1], bar: [0, 1, 0], palm: [-1, 0, 0] } },
    equipment: [
      { shape: "tube", radius: 0.016, length: 0.17, at: [0, 0, 0], turn: 90, on: "hands", colour: "steel" },
      { shape: "tube", radius: 0.07, length: 0.085, at: [0, 0.1, 0], turn: 90, on: "hands", colour: "iron" },
      { shape: "tube", radius: 0.07, length: 0.085, at: [0, -0.1, 0], turn: 90, on: "hands", colour: "iron" },
    ],
    steps: [
      "Stand with your feet wide, much wider than your shoulders, and your toes turned out about 45 degrees. Hold one dumbbell upright by its top end between your legs, with your arms straight.",
      "Bend your knees and sit straight down, with your torso upright and your knees pushed out over your toes.",
      "Go as deep as you can with your heels down and your back flat, with the dumbbell hanging between your legs.",
      "Drive up through the middle of your feet until you stand tall.",
    ],
  });

  // ---- the bar in the crook of the elbows, or held overhead ----
  demos.Zercher_Squats = vary(FS, {
    rest: { hand: { at: [0.13, 1.4, 0.34], bar: [1, 0, 0], palm: [0, -1, 0], frame: "chest", free: true }, elbow: [0.2, -1, 0.2] },
    equipment: [
      { shape: "tube", radius: 0.015, length: 2.1, at: [0, 1.17, 0.22], on: "chest", colour: "steel" },
      ...both({ shape: "tube", radius: 0.25, length: 0.05, at: [0.78, 1.17, 0.22], on: "chest", colour: "iron" }),
      ...both({ shape: "tube", radius: 0.2, length: 0.04, at: [0.83, 1.17, 0.22], on: "chest", colour: "iron" }),
    ],
    steps: [
      "Set the bar in a rack at about the height of your belly button, with the safety bars just below your lowest point. Stand close to it and bend your elbows so that the bar sits in the crook of both of them.",
      "Pull your elbows in towards your ribs, fold your arms in front of you and lift the bar out of the rack. Keep your chest tall.",
      "Stand with your feet about shoulder width apart and your toes turned out a little. Sit down and back, bending your hips and knees together, with your elbows kept tight to your body so that the bar stays put.",
      "Go as deep as you can with your heels down and your back flat, or until your elbows touch your thighs.",
      "Drive up through the middle of your feet until you stand tall.",
    ],
    warning: "The bar presses into your elbows, so wrap it in a thick pad or use a light one to start. If you lose your balance, lean forward and put the bar down on the safety bars.",
  });
  demos.Overhead_Squat = squat({
    view: { yaw: -38, tilt: 8, centre: [0, 1.12, 0], width: 2.3, height: 2.6 },
    rest: {
      pelvis: { at: [0, 1.0, 0.0], pitch: 3 }, shrug: 0, protract: 0,
      hand: { at: [0.5, 2.05, 0.0], bar: [-1, 0, 0], palm: [0, 0, 1], frame: undefined, free: undefined }, elbow: [0.5, 1, 0],
      foot: { at: [0.24, 0.105, 0.0], turn: 24 }, knee: [0.36, 0, 1],
    },
    far: {
      pelvis: { at: [0, 0.38, -0.3], pitch: 36 }, spine: 0, neck: -6, head: -4, knee: [0.5, 0, 1],
      hand: { at: [0.5, 1.4, 0.0], bar: [-1, 0, 0], palm: [0, 0, 1] },
    },
    rides: true,
    equipment: [
      { shape: "tube", radius: 0.015, length: 2.2, on: "hands", colour: "steel" },
      ...both({ shape: "tube", radius: 0.22, length: 0.05, at: [0.8, 0, 0], on: "hands", colour: "iron" }),
      ...both({ shape: "tube", radius: 0.17, length: 0.04, at: [0.85, 0, 0], on: "hands", colour: "iron" }),
    ],
    steps: [
      "Take the bar from a rack with a wide snatch grip, about as wide as the rings, and press it overhead with your arms locked out. Use a light bar to start.",
      "Stand with your feet about shoulder width apart or a little wider and your toes turned out. Pull the bar slightly back, so that it is over the back of your head, and keep your arms locked out for the whole set.",
      "Sit straight down, bending your hips and knees together, with your chest tall and the bar kept over the middle of your feet.",
      "Go as deep as you can with your heels down, your back flat and your arms still locked out above you.",
      "Drive up through the middle of your feet until you stand tall.",
    ],
    warning: "The bar is over your head the whole time. If you lose balance, let it fall behind you and step away. Start with an empty bar, and don't go deeper than you can control.",
  });
  const smallBell = [{ shape: "kettlebell", on: "hand", only: "l", colour: "iron" }];
  demos["One-Arm_Overhead_Kettlebell_Squats"] = vary(BW, {
    rest: {
      hand: { at: [0.26, 2.22, 0.04], bar: [0.5, 0, 1], palm: [-1, 0, 0.5], frame: undefined, free: true }, elbow: [0.3, 1, 0],
      other: { hand: { at: [-0.3, 1.4, 0.45], bar: [0, 0, 1], palm: [1, 0, 0], free: true }, elbow: [-0.5, -1, 0] },
    },
    far: { hand: { at: [0.26, 1.51, 0.08] }, other: { hand: { at: [-0.34, 1.0, 0.4], bar: [0, 0, 1], palm: [1, 0, 0], free: true }, elbow: [-0.5, -1, 0] } },
    rides: true,
    equipment: smallBell,
    steps: [
      "Press a kettlebell overhead with one arm, with your arm straight and your biceps by your ear. Hold your other arm out to the side for balance.",
      "Stand with your feet a little wider than your shoulders and your toes turned out a little.",
      "Sit straight down, bending your hips and knees together, and keep the arm overhead locked out and the kettlebell above your shoulder.",
      "Go as deep as you can with your heels down and your back flat, then drive up through the middle of your feet until you stand tall. Finish one side before you swap.",
    ],
    warning: "Keep your eyes forward and the kettlebell directly over your shoulder, and start light. If you lose balance, let the kettlebell fall to the side, away from you.",
  });

  // ---- Smith machine squats (parent: the Smith machine squat) ----
  const SM = base.Smith_Machine_Squat;
  const smithBar = SM.equipment.slice(0, 3);
  const smithSteps = ({ stance, extra }) => [
    "Set the bar a little below shoulder height, and step under it so that it rests on your upper back, not on your neck. Hold it just outside your shoulders.",
    stance,
    "Turn your hands to unhook the bar. Take a breath and tighten your middle, then sit down, bending your hips and knees together.",
    "Keep your whole foot on the floor and your knees in line with your toes. Go as deep as you can with your heels down and your back flat.",
    "Drive up through the middle of your feet until you stand tall, then hook the bar back on its pegs when the set is done.",
    ...extra ?? [],
  ];
  const SMITH_WARNING = "Know where the hooks and safety stops are before you start, and set them just below your lowest point.";
  const smith = (changes) => vary(SM, { ...changes, warning: SMITH_WARNING });
  demos["apogee-smith-machine-squat-feet-forward"] = smith({
    rest: { pelvis: { at: [0, 0.985, 0.0], pitch: 6 }, foot: { at: [0.19, 0.105, 0.22], turn: 18 }, knee: [0.3, 0, 1] },
    far: { pelvis: { at: [0, 0.44, -0.3], pitch: 20 }, knee: [0.42, 0, 1] },
    view: { yaw: -60, tilt: 8, centre: [0, 0.98, 0.0], width: 2.5, height: 2.4 },
    steps: smithSteps({
      stance: "Place your feet well in front of the bar, about 30 centimetres ahead of it, about shoulder width apart, with your toes turned out a little. The fixed path lets you lean back into the bar.",
      extra: ["With your feet forward, your knees stay over your ankles and your thighs and buttocks do more of the work than your knees."],
    }),
  });
  demos["apogee-smith-machine-squat-narrow-stance"] = smith({
    rest: { foot: { at: [0.1, 0.105, 0.1], turn: 8 }, knee: [0.14, 0, 1] },
    far: { knee: [0.2, 0, 1] },
    steps: smithSteps({ stance: "Place your feet about hip width apart or a little closer, a little in front of the bar, with your toes turned out only slightly." }),
  });
  demos["apogee-smith-machine-sumo-squat"] = smith({
    rest: { pelvis: { at: [0, 0.98, -0.07], pitch: 4 }, foot: { at: [0.32, 0.105, 0.1], turn: 40 }, knee: [0.6, 0, 1] },
    far: { pelvis: { at: [0, 0.44, -0.2], pitch: 24 }, knee: [0.7, 0, 1] },
    steps: smithSteps({ stance: "Place your feet much wider than your shoulders, a little in front of the bar, with your toes turned out about 40 degrees. Push your knees out over your toes as you go down." }),
  });
  const smithBox = (changes, steps) => smith({
    rest: { pelvis: { at: [0, 0.995, -0.07], pitch: 4 }, foot: { at: [0.19, 0.105, 0.12], turn: 18 } },
    far: { pelvis: { at: [0, 0.46, -0.4], pitch: 34 }, knee: [0.42, 0, 1] },
    equipment: (equipment) => [...equipment, boxOf(-0.45, 0.4)],
    ...changes,
    steps,
  });
  demos["apogee-smith-machine-box-squat"] = smithBox({}, [
    "Set a box or bench behind you so that, at your lowest, your thighs are about level with the floor. Set the bar a little below shoulder height and step under it, with the bar on your upper back.",
    "Place your feet a little in front of the bar, about shoulder width apart or wider, with your toes turned out a little.",
    "Turn your hands to unhook the bar, then push your hips back first and sit down onto the box under control, with your shins close to upright.",
    "Pause on the box without relaxing your back, then drive your feet into the floor and your hips up to stand tall. Hook the bar back when the set is done.",
  ]);
  demos.Chair_Squat = smithBox({}, [
    "Set a chair or bench behind you so that, at your lowest, your thighs are about level with the floor. Set the bar a little below shoulder height and step under it, with the bar on your upper back.",
    "Place your feet a little in front of the bar, about shoulder width apart, with your toes turned out a little.",
    "Turn your hands to unhook the bar, then sit back and down onto the chair under control. Touch it lightly and don't relax.",
    "Drive your feet into the floor and stand tall. Hook the bar back on its pegs when the set is done.",
  ]);
  demos["apogee-smith-machine-front-squat"] = vary(FS, {
    rest: {
      pelvis: { at: [0, 1.015, 0.0], pitch: 3 },
      hand: { at: [0.22, 1.55, 0.1], bar: [-1, 0, 0], palm: [0, 0.7, 0.4], frame: undefined }, elbow: [0.1, 0.1, 1],
    },
    far: { hand: { at: [0.22, 0.93, 0.1], bar: [-1, 0, 0], palm: [0, 0.7, 0.4] } },
    rides: true,
    equipment: [...smithBar, ...smithRails(0.1, -0.12)],
    steps: [
      "Set the bar at about the height of the front of your shoulders. Step under it and rest it on the front of your shoulders, with your fingers under it and your elbows high and pointing forward.",
      "Place your feet a little behind the bar's line, about shoulder width apart, with your toes turned out a little.",
      "Turn your hands to unhook the bar, then sit down, bending your hips and knees together, and keep your elbows high so that your chest stays tall.",
      "Go as deep as you can with your heels down and your back flat, then drive up through the middle of your feet until you stand tall. Hook the bar back on its pegs when the set is done.",
    ],
    warning: SMITH_WARNING,
  });

  // ---- leg presses (parent: the 45 degree leg press) ----
  const LP = base["seed-leg-press"];
  // The slope of the sled: a point `s` along it and `off` down the plate from the hip, `side` to the side.
  const SL = (() => {
    const angle = Math.PI / 4, u = [0, Math.sin(angle), Math.cos(angle)], down = [0, -Math.sin(angle), Math.cos(angle)], hip = [0.09, 0.36, -0.6];
    return { on: (s, side = 0, off = 0) => [side, hip[1] + s * u[1] + off * down[1], hip[2] + s * u[2] + off * down[2]], hip };
  })();
  const pressFeet = ({ x, off = 0, near = 0.68, far = 0.85, turn = 12, knee = [0.3, 0.6, -0.5] }) => ({
    rest: { foot: { at: SL.on(far, x, off), turn, pitch: -135 }, knee },
    far: { foot: { at: SL.on(near, x, off), turn, pitch: -135 } },
  });
  const pressSteps = (feet, extra = []) => [
    "Set the seat so that your knees are bent to about a right angle, or a little more, when the sled is at its lowest and your hips stay on the seat.",
    feet,
    "Hold the handles at the sides of the seat and keep your head and back on the pad.",
    "Push the plate away until your legs are almost straight, without locking your knees. Push through the whole foot, keeping your knees in line with your toes.",
    "Let the plate come back slowly until your knees are bent as far as they go without your hips lifting off the seat or your lower back rounding.",
    ...extra,
  ];
  const PRESS_WARNING = "Stop lowering before your hips lift off the seat. Never lock your knees at the top, and put the safety stops in place before you start.";
  const pressVariant = (changes, steps) => vary(LP, { ...changes, steps, warning: PRESS_WARNING });
  demos.Narrow_Stance_Leg_Press = pressVariant(pressFeet({ x: 0.09, turn: 4, knee: [0.1, 0.6, -0.5], near: 0.68, far: 0.85 }),
    pressSteps("Put your feet flat on the plate, close together, about hip width or a little less, with your toes pointing nearly straight ahead.",
      ["A narrow stance lets your knees travel further forward and works the front of your thighs more."]));
  demos["apogee-leg-press-high-and-wide-feet"] = pressVariant(pressFeet({ x: 0.3, off: -0.13, turn: 30, near: 0.64, far: 0.83, knee: [0.5, 0.6, -0.5] }),
    pressSteps("Put your feet high and wide on the plate, clearly wider than your shoulders, with your toes turned out about 30 degrees.",
      ["Feet placed high bend your hips more and shift some of the work from the front of your thighs to your buttocks. Keep your lower back flat on the pad."]));
  demos["apogee-leg-press-low-feet"] = pressVariant(pressFeet({ x: 0.17, off: 0.11, near: 0.72, far: 0.86, knee: [0.25, 0.6, -0.5] }),
    pressSteps("Put your feet low on the plate, about shoulder width apart, with your heels near its lower edge.",
      ["Feet placed low make your knees travel further forward and work the fronts of your thighs more. Keep your heels down."]));
  demos["apogee-one-leg-leg-press"] = pressVariant({
    ...pressFeet({ x: 0.09, turn: 8, knee: [0.2, 0.6, -0.5] }),
    rest: { foot: { at: SL.on(0.85, 0.09, 0), turn: 8, pitch: -135 }, knee: [0.2, 0.6, -0.5], other: { foot: { at: [-0.4, 0.105, 0.0], turn: 0, pitch: 0 }, knee: [-0.5, 0.2, 1] } },
  }, pressSteps("Put one foot flat on the middle of the plate, with your toes turned out a little. Rest the other foot on the floor beside the machine, or hold it off the plate.",
    ["Use much less weight than with two legs, and keep your hips square and on the seat. Finish one side before you swap."]));
  demos["apogee-iso-lateral-leg-press"] = pressVariant({}, pressSteps(
    "Put your feet flat on the two plates, about shoulder width apart, with your toes turned out a little. Each plate moves on its own.",
    ["Push both plates together, or work one leg at a time. Because each side moves on its own, a stronger leg can't take over."]));
  demos["apogee-linear-leg-press"] = pressVariant({}, pressSteps(
    "Put your feet flat on the plate, about shoulder width apart, with your toes turned out a little. The sled runs straight along its rails."));
  demos["apogee-pendulum-leg-press"] = pressVariant({}, pressSteps(
    "Put your feet flat on the plate, about shoulder width apart, with your toes turned out a little. The plate swings on an arm, so it moves in a slight arc.",
    ["The arc keeps the load on your thighs through the whole range, so keep pushing through your whole foot."]));
  demos["apogee-pivot-leg-press"] = pressVariant({}, pressSteps(
    "Put your feet flat on the plate, about shoulder width apart, with your toes turned out a little. The plate is on a lever that pivots, so it swings in an arc.",
    ["Keep your hips down on the seat and push through your whole foot."]));
  demos["apogee-glute-squat-machine"] = pressVariant(pressFeet({ x: 0.2, off: -0.1, near: 0.66, far: 0.84, turn: 20, knee: [0.35, 0.6, -0.5] }),
    pressSteps("Put your feet flat on the plate, high and about shoulder width apart, with your toes turned out a little.",
      ["Feet placed high bend your hips more and work the buttocks harder. Keep your hips down on the seat."]));
  demos.Lying_Machine_Squat = pressVariant({
    equipment: (equipment) => [...equipment, ...both({ shape: "box", size: [0.14, 0.07, 0.3], at: [0.22, 0.85, -0.85], pitch: 40, colour: "pad" })],
  }, [
    "Lie back on the machine with your shoulders under the shoulder pads. Set the seat so that your knees are bent to about a right angle, or a little more, when the sled is at its lowest.",
    "Put your feet flat on the plate, about shoulder width apart, with your toes turned out a little. Hold the handles at your sides.",
    "Release the safety stops, then bend your knees and let the sled down slowly, keeping your hips and back on the pad.",
    "Push through the whole foot until your legs are almost straight, without locking your knees.",
  ]);

  // ---- the same movement lying flat with the plate overhead, or on a Smith machine ----
  const verticalPress = ({ bar, rails, steps, machine }) => {
    const hip = [0.09, 0.5, -0.4], on = (s, side = 0) => [side, hip[1] + s, hip[2]];
    const pad = [
      { shape: "box", size: [0.5, 0.07, 1.2], at: [0, 0.4, -0.6], colour: "pad" },
      ...both({ shape: "box", size: [0.05, 0.38, 0.05], at: [0.3, 0.2, -0.3], colour: "frame" }),
      ...both({ shape: "box", size: [0.05, 0.38, 0.05], at: [0.3, 0.2, -1.1], colour: "frame" }),
    ];
    return {
      rest: {
        pelvis: { at: [0, 0.5, -0.4], pitch: -90 }, spine: 0, chest: 0, neck: 8, head: 0, shrug: 0, protract: 0,
        hand: { at: [0.33, 0.57, -0.5], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.5, -1, -0.3],
        foot: { at: on(0.9, 0.19), turn: 12, pitch: 180 }, knee: [0.3, 0, -1],
      },
      far: { foot: { at: on(0.5, 0.19), turn: 12, pitch: 180 } },
      lowers: true,
      stance: "lying",
      effort: { neck: 0, head: 0 },
      time: { out: 2.0, back: 1.4 },
      view: { yaw: -85, tilt: 8, centre: [0, 0.95, -0.2], width: 2.4, height: 2.2 },
      equipment: [
        ...(machine ? machine(on) : [...pad, ...bar(on), ...(rails ?? [])]),
      ],
      steps,
      warning: PRESS_WARNING,
    };
  };
  demos["apogee-vertical-leg-press"] = verticalPress({
    machine: verticalLegPress,
    steps: [
      "Lie on your back on the pad with your hips right under the plate and your feet flat on it, about shoulder width apart, with your toes turned out a little.",
      "Hold the handles at your sides, and release the safety stops by turning them out.",
      "Lower the plate slowly until your knees are bent to about a right angle or a little more, with your hips and lower back staying on the pad.",
      "Push through the whole foot until your legs are almost straight, without locking your knees.",
    ],
  });
  demos.Smith_Machine_Leg_Press = verticalPress({
    bar: (on) => [
      { shape: "tube", radius: 0.015, length: 2.1, at: on(1.04, 0), on: "feet", colour: "steel" },
      ...both({ shape: "tube", radius: 0.22, length: 0.05, at: [0.78, ...on(1.04, 0).slice(1)], on: "feet", colour: "iron" }),
      ...both({ shape: "tube", radius: 0.17, length: 0.04, at: [0.83, ...on(1.04, 0).slice(1)], on: "feet", colour: "iron" }),
    ],
    rails: smithRails(-0.4, -0.12),
    steps: [
      "Lie on your back on a bench or the floor under the bar, with your hips under it and your feet flat on the bar, about shoulder width apart, with your toes turned out a little.",
      "Push the bar up and turn your wrists to unhook it. Hold the bench or floor beside you, or a rack leg.",
      "Lower the bar slowly until your knees are bent to about a right angle or a little more, with your hips and lower back staying down.",
      "Push through the whole foot until your legs are almost straight, without locking your knees. Hook the bar back on its pegs when the set is done.",
    ],
  });
  // seated, with the plate straight ahead
  demos["apogee-horizontal-leg-press"] = (() => {
    const hip = [0.09, 0.52, -0.55], on = (s, side = 0, up = 0.08) => [side, hip[1] + up, hip[2] + s];
    return {
      rest: {
        pelvis: { at: [0, hip[1] + 0.02, hip[2]], pitch: -15 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
        hand: { at: [0.33, 0.5, -0.5], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.5, -1, -0.3],
        foot: { at: on(0.9, 0.19), turn: 12, pitch: -90 }, knee: [0.3, 0.6, 0],
      },
      far: { foot: { at: on(0.55, 0.19), turn: 12, pitch: -90 } },
      lowers: true,
      stance: "seated",
      effort: { neck: 0, head: 0 },
      time: { out: 2.0, back: 1.4 },
      view: { yaw: -85, tilt: 6, centre: [0, 0.75, 0.0], width: 2.4, height: 1.9 },
      equipment: seatedLegPress({ hip, plate: on(0.995, 0, 0.09) }),
      steps: [
        "Set the seat so that your knees are bent to about a right angle, or a little more, when the plate is at its closest and your hips stay on the seat. Put your feet flat on the plate, about shoulder width apart, with your toes turned out a little.",
        "Hold the handles at the sides of the seat and keep your head and back on the pad.",
        "Push the plate away until your legs are almost straight, without locking your knees.",
        "Let the plate come back slowly until your knees are bent as far as they go without your hips lifting off the seat or your lower back rounding.",
      ],
      warning: "Stop lowering before your hips lift off the seat. Never lock your knees at the top, and put the safety stops in place before you start.",
    };
  })();

  // ---- hack squat and other machines that carry you on a slope (parent: the hack squat) ----
  const HK = base.Hack_Squat;
  const HACK_STEPS = (stance, extra = []) => [
    stance,
    "Release the safety handles and hold the handles beside your shoulders.",
    "Bend your knees and let the sled down until your thighs are about level with the floor or a little below, with your heels flat and your knees in line with your toes.",
    "Keep your back and hips against the pad, so that your lower back doesn't round.",
    "Push through the whole foot until your legs are almost straight, without locking your knees.",
    ...extra,
  ];
  const HACK_WARNING = "Lock the safety handles back on before you let go of the sled, and never lock your knees at the top.";
  const hackFeet = (x, turn, knee) => ({ rest: { foot: { at: [x, 0.27, 0], turn, pitch: -35 }, knee } });
  demos.Narrow_Stance_Hack_Squats = vary(HK, {
    ...hackFeet(0.09, 6, [0.12, 0.3, 1]),
    steps: HACK_STEPS("Stand on the plate with your back and shoulders against the pads. Put your feet close together, about hip width or a little less, with your toes pointing nearly straight ahead.",
      ["A narrow stance keeps your knees travelling forward and works the front of your thighs more."]),
    warning: HACK_WARNING,
  });
  demos["apogee-hack-squat-wide-stance"] = vary(HK, {
    ...hackFeet(0.32, 32, [0.55, 0.3, 1]),
    steps: HACK_STEPS("Stand on the plate with your back and shoulders against the pads. Put your feet wider than your shoulders, with your toes turned out about 30 degrees.",
      ["A wide stance may use your buttocks a little more. Push your knees out over your toes."]),
    warning: HACK_WARNING,
  });
  const oneLeg = (parent, feet, other, steps, warning) => vary(parent, {
    rest: { ...feet, other },
    steps,
    warning,
  });
  const heldUp = { foot: { at: [-0.22, 0.75, 0.12], turn: 0, pitch: 0 }, knee: [-0.3, 0, 1] };
  demos["apogee-one-leg-hack-squat"] = oneLeg(HK, { foot: { at: [0.09, 0.27, 0], turn: 8, pitch: -35 }, knee: [0.15, 0.3, 1] }, heldUp,
    HACK_STEPS("Stand on the plate with your back and shoulders against the pads. Put one foot in the middle of the plate, with your toes turned out a little, and hold the other foot off the plate, bent in front of you.",
      ["Use much less weight than with two legs, and keep your hips square. Finish one side before you swap."]), HACK_WARNING);
  demos["apogee-one-leg-pendulum-squat"] = oneLeg(base["apogee-pendulum-squat"], { foot: { at: [0.09, 0.27, 0], turn: 8, pitch: -15 }, knee: [0.15, 0.3, 1] }, heldUp,
    [
      "Step onto the plate and put your shoulders under the pads, with your back against the back pad. Put one foot in the middle of the plate, with your toes turned out a little, and hold the other foot off the plate, bent in front of you.",
      "Release the safety handles and hold the handles beside your shoulders.",
      "Bend your knee and let the arm swing you down until your thigh is about level with the floor or a little below, with your heel flat and your knee in line with your toes. The arm swings about a pivot behind you, so your hips travel back as well as down.",
      "Keep your back against the pad, then push through the whole foot until your leg is almost straight, without locking your knee. Finish one side before you swap.",
    ], base["apogee-pendulum-squat"].warning);
  // a squat machine with a straight, vertical path: the shoulder pads ride up and down
  const VERT = (() => {
    const ankle = [0.2, 0.27, 0.0], top = [0.09, 0.95, -0.44], bottom = [0.09, 0.57, -0.5];
    const lean = (hip) => ({ at: [0, hip[1] + 0.02, hip[2]], pitch: 8 });
    return { ankle, top, bottom, lean };
  })();
  const machineSquat = (steps) => vary(base["apogee-v-squat"], {
    rest: { pelvis: VERT.lean(VERT.top), foot: { at: VERT.ankle, turn: 14, pitch: 0 }, knee: [0.3, 0.3, 1] },
    far: { pelvis: VERT.lean(VERT.bottom) },
    equipment: [
      ...shoulderCarriage(),
      { shape: "box", size: [0.66, 0.05, 0.72], at: [0, 0.02, 0.05], round: 0.018, colour: "shell" },
      ...bothEnds({ shape: "tube", radius: 0.028, ends: [[0.4, 0.03, -0.62], [0.4, 2.15, -0.62]], colour: "steel" }),
      ...bothEnds({ shape: "tube", radius: 0.03, ends: [[0.4, 0.05, -1.05], [0.4, 2.15, -0.62]], colour: "shell" }),
      { shape: "tube", radius: 0.035, ends: [[-0.4, 2.15, -0.62], [0.4, 2.15, -0.62]], colour: "shell" },
      { shape: "tube", radius: 0.035, ends: [[-0.4, 1.33, -0.29], [0.4, 1.33, -0.29]], on: "chest", colour: "shell" },
      ...bothEnds({ shape: "tube", radius: 0.04, ends: [[0.4, 1.33, -0.29], [0.4, 1.33, -0.62]], on: "chest", colour: "shell" }),
      ...both({ shape: "tube", radius: 0.17, length: 0.05, at: [0.56, 1.2, -0.5], on: "chest", colour: "iron" }),
      ...both({ shape: "box", size: [0.06, 0.06, 1.7], at: [0.4, 0.035, -0.45], round: 0.02, colour: "shell" }),
    ],
    steps,
  });
  demos["apogee-machine-squat"] = machineSquat([
    "Step onto the platform and put your shoulders under the pads, with your back against the back pad. Put your feet about shoulder width apart, a little forward, with your toes turned out a little.",
    "Release the safety handles and hold the handles beside your shoulders.",
    "Bend your knees and let the pads come down until your thighs are about level with the floor or a little below, with your heels flat and your knees in line with your toes.",
    "Keep your back against the pad, then push through the whole foot until your legs are almost straight, without locking your knees.",
  ]);
  demos["apogee-multi-squat-machine"] = machineSquat([
    "Set the safety stops, then step under the pads or the bar with your back against it and your feet about shoulder width apart, a little forward, with your toes turned out a little.",
    "Release the safety handles and hold the handles beside your shoulders.",
    "Bend your knees and let the carriage down until your thighs are about level with the floor or a little below, with your heels flat and your knees in line with your toes.",
    "Keep your back against the pad, then push through the whole foot until your legs are almost straight, without locking your knees.",
  ]);
  demos["apogee-one-leg-belt-squat"] = vary(base["apogee-belt-squat"], {
    rest: { foot: { at: [0.1, 0.405, -0.05], turn: 8 }, knee: [0.15, 0, 1], other: { foot: { at: [-0.22, 0.85, 0.05], turn: 0, pitch: 0 }, knee: [-0.3, 0, 1] } },
    steps: [
      "Fasten the belt snugly round your hips, and stand with one foot on a platform, toes turned out a little. Hold the other foot off the platform, bent in front of you. The weight hangs from the belt.",
      "Hold the handles in front of you for balance. Stand tall.",
      "Sit down and back on your standing leg, until your thigh is about level with the floor or a little below. Keep your whole foot on the floor and your knee in line with your toes.",
      "Drive up through the middle of your foot until you stand tall. Finish one side before you swap.",
    ],
  });
  demos["apogee-belt-squat-split-squat"] = vary(base["apogee-belt-squat"], {
    rest: { pelvis: { at: [0, 1.27, -0.08], pitch: 3 }, foot: { at: [0.12, 0.405, 0.2], turn: 8 }, knee: [0.2, 0, 1],
      other: { foot: { at: [0.12, 0.7, -0.5], turn: 8, pitch: 55 }, knee: [0.1, -1, 0.3] } },
    far: { pelvis: { at: [0, 0.82, -0.08], pitch: 10 } },
    steps: [
      "Fasten the belt snugly round your hips. Stand with one foot well forward on the platform and the toes of the other foot on a low step behind you. The weight hangs from the belt.",
      "Hold the handles in front of you for balance, with your torso upright.",
      "Lower straight down until your front thigh is about level with the floor, with your front knee in line with your toes and your front heel down.",
      "Push through the middle of your front foot to stand back up. Finish one side before you swap.",
    ],
  });

  // ---- hack squat with the bar behind the legs ----
  const behindBar = [
    { shape: "tube", radius: 0.015, length: 2.1, on: "hands", colour: "steel" },
    ...both({ shape: "tube", radius: 0.22, length: 0.05, at: [0.78, 0, 0], on: "hands", colour: "iron" }),
    ...both({ shape: "tube", radius: 0.17, length: 0.04, at: [0.83, 0, 0], on: "hands", colour: "iron" }),
  ];
  const hackBar = (equipment, steps, warning) => vary(BW, {
    rest: {
      pelvis: { at: [0, 1.0, 0.0], pitch: 3 }, shrug: 0,
      hand: { at: [0.22, 0.95, -0.2], bar: [-1, 0, 0], palm: [0, 0, -1], frame: undefined, free: undefined }, elbow: [0.2, -1, -0.8],
      foot: { at: [0.1, 0.105, 0.04], turn: 12 }, knee: [0.14, 0, 1],
    },
    far: { pelvis: { at: [0, 0.46, -0.3], pitch: 22 }, neck: -8, head: -6, knee: [0.2, 0, 1], hand: { at: [0.22, 0.45, -0.3], bar: [-1, 0, 0], palm: [0, 0, -1] } },
    rides: true,
    equipment,
    steps,
    warning,
  });
  demos.Barbell_Hack_Squat = hackBar(behindBar, [
    "Load a barbell on the floor behind your heels. Stand with your back to it, with your feet close together or about hip width apart, and reach back to take the bar with an overhand grip, just outside your legs.",
    "Stand up with the bar, with your arms straight, your chest tall and the bar against the backs of your legs.",
    "Bend your knees and sit straight down, keeping the bar against the backs of your legs and your heels down.",
    "Go down as far as you can with your back flat, then drive up through the middle of your feet until you stand tall.",
  ], "Keep your back flat and your arms straight. If the bar drags, wear long socks or trousers to protect your legs, and start with a light weight.");
  demos["apogee-smith-machine-hack-squat"] = hackBar([...behindBar, ...smithRails(-0.25, -0.12)], [
    "Set the bar at about the height of your hips, with the safety stops just below your lowest point. Stand with your back to it, with your feet slightly in front of it and close together or about hip width apart, and reach back to take the bar with an overhand grip.",
    "Stand up and turn your wrists to unhook the bar, with your arms straight and the bar against the backs of your legs.",
    "Bend your knees and sit straight down, keeping your arms straight, your chest tall and your heels down.",
    "Go down as far as you can with your back flat, then drive up through the middle of your feet until you stand tall. Hook the bar back on its pegs when the set is done.",
  ], "Know where the hooks and safety stops are before you start, and set them just below your lowest point.");

  // ---- landmine squat: hold the end of the bar at your chest, the bar hinges on the floor behind you ----
  const PIVOT = [0.03, -1.6];
  // a landmine bar, hinged on the floor, whose loaded end is held at `height` and `z` (the hands of the rest pose)
  const chestMine = (height, z) => {
    const r = Math.hypot(height - PIVOT[0], z - PIVOT[1]), dir = [(height - PIVOT[0]) / r, (z - PIVOT[1]) / r];
    const at = (s, x = 0) => [x, PIVOT[0] + s * dir[0], PIVOT[1] + s * dir[1]], on = { on: "lever", pivot: PIVOT };
    return [
      { shape: "tube", radius: 0.015, ends: [at(0.03), at(r + 0.12)], colour: "steel", ...on },
      { shape: "tube", radius: 0.17, ends: [at(r - 0.22), at(r - 0.17)], colour: "iron", ...on },
      { shape: "tube", radius: 0.17, ends: [at(r - 0.16), at(r - 0.11)], colour: "iron", ...on },
      { shape: "box", size: [0.3, 0.03, 0.3], at: [0, 0.015, PIVOT[1]], colour: "frame" },
      { shape: "tube", radius: 0.035, ends: [[-0.05, 0.05, PIVOT[1]], [0.05, 0.05, PIVOT[1]]], colour: "frame" },
    ];
  };
  // The squat's own bar is hinged in front, like the landmine lunges' (exercise-demos-lunges.js). The hands follow its circle.
  const FRONT = [0.03, 2.1], TOP = [1.34, 0.42], LOW = 0.78;
  const long = Math.hypot(TOP[0] - FRONT[0], TOP[1] - FRONT[1]);
  demos["apogee-landmine-squat"] = vary(GS, {
    rest: { hand: { at: [0.05, ...TOP], bar: [1, 0, 0], palm: [0, 1, 0], frame: undefined, free: undefined }, elbow: [0.4, -1, 0.1] },
    far: { hand: { at: [0.05, LOW, FRONT[1] - Math.sqrt(long ** 2 - (LOW - FRONT[0]) ** 2)], bar: [1, 0, 0], palm: [0, 1, 0] } },
    arc: { hand: [0, ...FRONT] },
    equipment: hingedBar([0, ...TOP]),
    view: { ...GS.view, centre: [GS.view.centre[0], GS.view.centre[1], GS.view.centre[2] + 0.55], width: GS.view.width * 1.35 },
    steps: [
      "Put one end of a barbell in a landmine holder or a corner, and load the other end. Stand facing it, and lift the loaded end to your chest with both hands cupped under it.",
      "Stand with your feet a little wider than your shoulders and your toes turned out a little.",
      "Sit straight down between your knees, with your chest tall and the weight kept against your chest. The bar swings on its hinge, so it comes back towards you a little as you go down.",
      "Go as deep as you can with your heels down and your back flat, then drive up through the middle of your feet until you stand tall.",
    ],
  });

  // ---- lunges: a stepping pattern (forward, backward, sideways, across) times what is carried ----
  const ON_HIP = { hand: { at: [0.186, 1.07, 0.03], bar: [0, 0.85, 0.5], palm: [-1, 0, 0], frame: "pelvis" }, elbow: [1, 0.1, -0.7], grip: 0.25 };
  const noHand = ({ hand, ...rest }) => rest;
  const dumbbellPair = [
    { shape: "tube", radius: 0.016, length: 0.17, on: "hand", colour: "steel" },
    ...both({ shape: "tube", radius: 0.07, length: 0.085, at: [0.115, 0, 0], on: "hand", colour: "iron" }),
  ];
  const DL = base.Dumbbell_Lunges, RL = base.Dumbbell_Rear_Lunge, BL = base.Barbell_Lunge, WL = base["apogee-dumbbell-walking-lunge"];
  const GSR = { hand: GS.rest.hand, elbow: GS.rest.elbow };
  const FSR = { hand: FS.rest.hand, elbow: FS.rest.elbow };
  const BSR = { hand: BS.rest.hand, elbow: BS.rest.elbow, shrug: BS.rest.shrug, protract: BS.rest.protract };
  const BAR_LOSS = "If you lose your balance, let the bar go back and drop it behind you onto the safety bars. Start with an empty bar.";
  const platePair = () => [{ shape: "tube", radius: 0.225, ends: [[0, 0, -0.02], [0, 0, 0.02]], on: "hands", colour: "iron" }];
  // what is carried: `rest` is laid over the kind's rest pose; `follow` when the hands hang from the body and go down with it
  const LOADS = {
    bodyweight: { rest: { ...ON_HIP, other: { ...ON_HIP } }, equipment: [], text: "Put your hands on your hips and stand tall with your feet about hip width apart." },
    dumbbell: { rest: { hand: { at: [0.3, 0.84, 0.05], bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [0.5, -1, -0.3] }, equipment: dumbbellPair, rides: true, follow: true,
      text: "Stand tall with a dumbbell in each hand at your sides and your feet about hip width apart." },
    bar: { rest: BSR, equipment: barOn(1.58, -0.163), warning: BAR_LOSS,
      text: "Use a rack, with its safety bars just below your lowest point. Rest the bar on your upper back, not on your neck, hold it just outside your shoulders and stand tall with your feet about hip width apart." },
    goblet: { rest: GSR, equipment: GS.equipment,
      text: "Hold one end of a kettlebell, or a dumbbell upright by its top end, against the middle of your chest, with your elbows pointing down, and stand tall with your feet about hip width apart." },
    rack: { rest: FSR, equipment: barOn(1.55, 0.02), warning: "If your elbows drop, the bar rolls forward. Let it go in front of you, and start with an empty bar.",
      text: "Use a rack, with its safety bars just below your lowest point. Rest the bar on the front of your shoulders, with your elbows high and pointing forward, so that the bar can't roll, and stand tall with your feet about hip width apart." },
    overhead: { rest: { hand: { at: [0.2, 2.15, 0.02], bar: [0, 1, 0], palm: [-1, 0, 0] }, elbow: [0.4, 1, 0] }, equipment: platePair(), rides: true, follow: true,
      text: "Hold a weight plate with both hands overhead and your arms straight. Stand tall with your feet about hip width apart.", warning: "If you lose your balance, let the plate fall forward or to the side, away from you." },
  };
  const MOVES = {
    forward: { from: DL, down: [0, -0.34, 0.22], steps: DL.steps.slice(1) },
    walking: { from: WL, down: [0, -0.34, 0.22], steps: WL.steps.slice(1) },
    reverse: { from: RL, down: [0, -0.32, -0.055], steps: RL.steps.slice(1) },
  };
  const compose = (move, load, { steps, warning, view, time, rest: extraRest, far: extraFar, equipment: extra = [] } = {}) => {
    const { from, down } = move;
    const rest = merge(merge(noHand(from.rest), { elbow: undefined }), load.rest);
    const far = noHand(from.far);
    if (load.follow) far.hand = { ...rest.hand, at: rest.hand.at.map((v, i) => v + down[i]) };
    const demo = {
      rest: extraRest === undefined ? rest : merge(rest, extraRest),
      far: extraFar === undefined ? far : merge(far, extraFar),
      step: from.step,
      lowers: true,
      stance: "standing",
      effort: from.effort,
      time: time ?? from.time,
      view: view ?? from.view,
      equipment: [...load.equipment, ...extra],
      steps: steps ?? [load.text, ...move.steps],
    };
    if (load.rides) demo.rides = true;
    if (warning ?? load.warning) demo.warning = warning ?? load.warning;
    return demo;
  };
  demos.Barbell_Walking_Lunge = compose(MOVES.walking, LOADS.bar);
  demos.Bodyweight_Walking_Lunge = compose(MOVES.walking, LOADS.bodyweight);
  demos["apogee-kettlebell-walking-lunge"] = compose(MOVES.walking, LOADS.goblet);
  demos["apogee-overhead-walking-lunge"] = compose(MOVES.walking, LOADS.overhead);
  demos["apogee-front-rack-barbell-lunge"] = compose(MOVES.forward, LOADS.rack);
  demos["apogee-barbell-reverse-lunge"] = compose(MOVES.reverse, LOADS.bar);
  demos["apogee-bodyweight-reverse-lunge"] = compose(MOVES.reverse, LOADS.bodyweight);
  demos["apogee-goblet-reverse-lunge"] = compose(MOVES.reverse, LOADS.goblet);

  const up = (at, by) => [at[0], at[1] + by, at[2]];
  // both feet start on a low platform, and the back foot steps down off it, so that the front hip goes lower
  const deficitLunge = (load, text) => {
    const demo = compose(MOVES.reverse, load, { steps: [text, ...MOVES.reverse.steps] });
    const by = 0.08, rest = demo.rest;
    demo.rest = { ...rest, pelvis: { ...rest.pelvis, at: up(rest.pelvis.at, by) }, foot: { ...rest.foot, at: up(rest.foot.at, by) },
      other: { ...rest.other, foot: { ...rest.other.foot, at: up(rest.other.foot.at, by) } }, ...(load.follow ? { hand: { ...rest.hand, at: up(rest.hand.at, by) } } : {}) };
    demo.far = { ...demo.far, other: { ...demo.far.other, foot: { ...demo.far.other.foot, at: [0.12, 0.2, -0.5] } }, pelvis: { ...demo.far.pelvis, at: up(demo.far.pelvis.at, by) }, ...(load.follow ? { hand: { ...demo.far.hand, at: up(demo.far.hand.at, by) } } : {}) };
    demo.equipment = [...demo.equipment, { shape: "box", size: [0.5, by, 0.45], at: [0, by / 2, -0.1], colour: "pad" }];
    return demo;
  };
  demos.Elevated_Back_Lunge = deficitLunge(LOADS.bar, "Use a rack with its safety bars just below your lowest point. Stand on a low platform, about 5 to 10 centimetres high, with the bar on your upper back and your feet about hip width apart.");
  demos["apogee-deficit-reverse-lunge"] = deficitLunge(LOADS.dumbbell, "Stand on a low platform, about 5 to 10 centimetres high, with a dumbbell in each hand at your sides and your feet about hip width apart.");

  // low pulley in front: the handle is held at the hips
  const CABLE_HOLD = {
    rest: { hand: { at: [0.075, 1.0, 0.2], bar: [0, 1, 0], palm: [-1, 0, 0] }, elbow: [0.6, -1, -0.2] },
    follow: true, rides: true,
    equipment: [
      { shape: "tube", radius: 0.013, length: 0.13, on: "hand", colour: "steel" },
      { shape: "tube", radius: 0.012, length: 0.15, at: [0, 0.07, 0], on: "hands", colour: "steel" },
      { shape: "cable", radius: 0.006, from: [0, 0.35, 1.25], on: "hands", colour: "steel" },
      ...tower({ z: 1.55, height: 1.5, pulley: 0.35, reach: 0.3 }),
    ],
    text: "Set a low pulley in front of you and hold its handle in both hands at your hips, with your arms straight, and stand tall with your feet about hip width apart.",
  };
  demos["apogee-cable-reverse-lunge"] = compose(MOVES.reverse, CABLE_HOLD, { view: { yaw: -80, tilt: 8, centre: [0, 0.75, 0.4], width: 3.2, height: 2.0 } });

  // ---- sideways and across ----
  const SIDE = {
    rest: { pelvis: { at: [0, 1.015, 0.055], pitch: 3 }, spine: 0, chest: 0, neck: -2, head: -2, shrug: 0, protract: 0,
      foot: { at: [0.12, 0.105, -0.05], turn: 8 }, knee: [0.2, 0, 1], other: { foot: { at: [0.12, 0.105, -0.05], turn: 8 }, knee: [0.2, 0, 1] } },
    far: { pelvis: { at: [0.46, 0.64, 0.02], pitch: 22 }, neck: -4, head: -2, foot: { at: [0.58, 0.105, 0.0], turn: 24 }, knee: [0.7, 0, 1], other: { knee: [0.05, 0, 1] } },
    step: { side: "l", at: 0.55, lift: 0.1 },
    effort: DL.effort, time: { out: 2.0, back: 1.3 }, view: { yaw: -15, tilt: 8, centre: [0.2, 0.85, 0.0], width: 2.4, height: 2.2 },
  };
  const ACROSS = {
    rest: SIDE.rest,
    far: { pelvis: { at: [0.04, 0.7, 0.0], pitch: 8 }, neck: -4, head: -2, other: { foot: { at: [-0.2, 0.2, -0.5], turn: 8, pitch: 50 }, knee: [-0.15, -1, 0.3] } },
    step: { side: "r", at: 0.55, lift: 0.12 },
    effort: DL.effort, time: { out: 2.0, back: 1.3 }, view: { yaw: -40, tilt: 8, centre: [0, 0.8, 0.0], width: 2.4, height: 2.2 },
  };
  const LATERAL = { from: SIDE, down: [0.46, -0.375, -0.03], steps: [
    "Take a big step out to the side with one foot and plant it flat, with your toes turned out a little. Keep your other foot flat and that leg straight.",
    "Push your hips back and to the side and bend the knee of the stepping leg, until your thigh is about level with the floor. Keep your chest tall, your heel down and your knee in line with your toes.",
    "Push through the whole foot of the bent leg to step back to where you started. Alternate sides, or finish one side before you swap.",
  ] };
  const CURTSY = { from: ACROSS, down: [0.04, -0.315, -0.02], steps: [
    "Step one foot back and across behind the other leg, as if you were curtsying, and land on the ball of it.",
    "Lower straight down until your front thigh is about level with the floor and your back knee is just above it. Keep your torso upright, your front heel down and your front knee in line with your toes.",
    "Push through the middle of your front foot to bring your back foot forward again. Alternate sides, or finish one side before you swap.",
  ] };
  const gobletDb = { rest: { hand: { at: [0.06, 1.36, 0.2], bar: [0, 0, 1], palm: [-1, 0, 0], frame: "chest" }, elbow: [0.4, -1, 0.1] }, equipment: upright,
    text: "Hold a dumbbell upright by its top head with both hands cupped under it, against the middle of your chest, with your elbows pointing down. Stand tall with your feet about hip width apart." };
  const armsOut = { rest: { hand: BW.rest.hand, elbow: BW.rest.elbow }, equipment: [],
    text: "Stand tall with your feet about hip width apart and your arms out in front of you." };
  demos["apogee-lateral-lunge"] = compose(LATERAL, gobletDb);
  demos["apogee-barbell-lateral-lunge"] = compose(LATERAL, LOADS.bar);
  demos["apogee-bodyweight-lateral-lunge"] = compose(LATERAL, armsOut);
  demos["apogee-curtsy-lunge"] = compose(CURTSY, LOADS.dumbbell);
  demos["apogee-cable-curtsy-lunge"] = compose(CURTSY, CABLE_HOLD, { view: { yaw: -60, tilt: 8, centre: [0, 0.8, 0.4], width: 3.2, height: 2.0 } });
  demos["apogee-cossack-squat"] = {
    rest: { pelvis: { at: [0, 0.955, 0.0], pitch: 3 }, spine: 0, chest: 0, neck: -2, head: -2, shrug: 0, protract: 0,
      hand: BW.rest.hand, elbow: BW.rest.elbow, foot: { at: [0.42, 0.105, 0.0], turn: 22 }, knee: [0.58, 0, 1], other: { foot: { at: [0.42, 0.105, 0.0], turn: 22 }, knee: [0.58, 0, 1] } },
    far: { pelvis: { at: [0.4, 0.42, 0.0], pitch: 30 }, neck: -10, head: -6, knee: [0.7, 0, 1], other: { foot: { at: [0.44, 0.2, 0.0], turn: 0, pitch: 22 }, knee: [0.0, 0, 1] } },
    lowers: true, stance: "standing",
    effort: { pelvis: { at: [0, 0.01, -0.01], pitch: 4 }, spine: 1, neck: -4, head: -3 },
    time: { out: 2.2, back: 1.6 }, view: { yaw: -10, tilt: 8, centre: [0.2, 0.85, 0.0], width: 2.6, height: 2.2 },
    equipment: [],
    steps: [
      "Stand with your feet much wider than your shoulders and your toes turned out a little. Hold your arms out in front of you for balance.",
      "Shift your weight onto one leg and sit down and back on it, bending that knee and keeping the other leg straight, with its foot flat or its toes pulled up.",
      "Keep the heel of the bent leg down and its knee in line with your toes. Go as deep as you can with your chest tall.",
      "Push through the whole foot of the bent leg to come back to the middle, then do the other side.",
    ],
  };

  // ---- split squats: the stance stays put and the hips go straight down ----
  const SPLIT = base.Split_Squat_with_Dumbbells;
  const SPLIT_BODY = { from: { rest: SPLIT.rest, far: SPLIT.far, step: undefined, effort: SPLIT.effort, time: SPLIT.time, view: SPLIT.view }, down: [0, -0.32, 0.06] };
  const benchBehind = SPLIT.equipment.slice(3);
  const dumbbellSplit = { rest: { hand: { at: [0.33, 0.684, 0.0], bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [0.5, -1, -0.3] }, equipment: dumbbellPair, rides: true, follow: true,
    text: "Stand about one leg length in front of a low bench, with a dumbbell in each hand at your sides." };
  const CABLE_SPLIT = { ...CABLE_HOLD, rest: { hand: { at: [0.075, 0.95, 0.25], bar: [0, 1, 0], palm: [-1, 0, 0] }, elbow: [0.6, -1, -0.2] } };
  const splitSquat = (load, { rear = "bench", front = 0, text, steps, warning, time } = {}) => {
    const demo = compose(SPLIT_BODY, load, { steps: [], time });
    const rearAt = rear === "bench" ? [0.12, 0.66, -0.66] : rear === "floor" ? [0.12, 0.21, front > 0 ? -0.6 : -0.66] : [0.12, 0.62, -0.66];
    demo.rest = merge(demo.rest, { other: { foot: { at: rearAt, pitch: 65 }, knee: [0, -1, 0] } });
    if (front > 0) {
      const raise = (pose) => ({ ...pose, pelvis: { ...pose.pelvis, at: up(pose.pelvis.at, front) } });
      demo.rest = { ...raise(demo.rest), foot: { ...demo.rest.foot, at: up(demo.rest.foot.at, front) } };
      demo.far = raise(demo.far);
      if (load.follow) { demo.rest.hand = { ...demo.rest.hand, at: up(demo.rest.hand.at, front) }; demo.far.hand = { ...demo.far.hand, at: up(demo.far.hand.at, front) }; }
    }
    const equipment = [...demo.equipment];
    if (rear === "bench") equipment.push(...benchBehind);
    if (front > 0) equipment.push({ shape: "box", size: [0.5, front, 0.5], at: [0, front / 2, 0.36], colour: "pad" });
    demo.equipment = equipment;
    demo.steps = steps ?? [
      text ?? load.text,
      rear === "bench" ? "Stand about one leg length in front of a low bench, and put the toes of one foot on it behind you." : "Take a long stride and put your feet about one leg length apart, with the toes of your back foot on the floor and your back heel up.",
      "Keep your front foot flat, with your weight on its whole sole and your torso upright, leaning a little forward at most.",
      "Lower straight down until your front thigh is about level with the floor, with your front knee in line with your toes. Your back knee goes towards the floor, but doesn't need to touch it.",
      "Keep your front heel down and push through the middle of your front foot to stand back up. Finish one side before you swap.",
    ];
    if (warning ?? load.warning) demo.warning = warning ?? load.warning;
    return demo;
  };
  const BAR_ONLY = (text) => `Use a rack, with its safety bars just below your lowest point. Rest the bar on your upper back, not on your neck, and hold it just outside your shoulders. ${text}`;
  demos["apogee-dumbbell-split-squat"] = splitSquat(dumbbellSplit, { rear: "floor", text: "Stand tall with a dumbbell in each hand at your sides." });
  demos["apogee-barbell-split-squat"] = splitSquat(LOADS.bar, { rear: "floor", text: BAR_ONLY("Stand tall.") });
  demos["apogee-bodyweight-split-squat"] = splitSquat(LOADS.bodyweight, { rear: "floor", text: "Put your hands on your hips and stand tall." });
  demos["apogee-barbell-bulgarian-split-squat"] = splitSquat(LOADS.bar, { text: BAR_ONLY("Stand about one leg length in front of a low bench.") });
  demos["apogee-bodyweight-bulgarian-split-squat"] = splitSquat(LOADS.bodyweight, { text: "Put your hands on your hips and stand tall." });
  demos["apogee-kettlebell-bulgarian-split-squat"] = splitSquat(LOADS.goblet);
  demos["apogee-cable-bulgarian-split-squat"] = splitSquat(CABLE_SPLIT, { text: "Set a low pulley in front of you and hold its handle in both hands at your hips, with your arms straight." });
  demos["apogee-safety-bar-bulgarian-split-squat"] = splitSquat({ rest: demos["apogee-safety-bar-squat"].rest, equipment: safetyBar, warning: BAR_WARNING }, {
    text: "Set the safety squat bar on your upper back and shoulders, with the padding on both sides of your neck, and hold the handles in front of you." });
  demos["apogee-front-foot-elevated-split-squat"] = splitSquat(dumbbellSplit, { rear: "floor", front: 0.1, text: "Stand with your front foot on a low platform, about 10 centimetres high, with a dumbbell in each hand at your sides." });
  demos["apogee-deficit-bulgarian-split-squat"] = splitSquat(dumbbellSplit, { front: 0.1, text: "Stand with your front foot on a low platform, about 10 centimetres high, with a dumbbell in each hand at your sides, and a low bench behind you." });
  demos.Suspended_Split_Squat = (() => {
    const demo = splitSquat(LOADS.bodyweight, { rear: "air", steps: [
      "Hang two straps from a beam or suspension trainer, and put the top of one foot in both handles or the foot cradle behind you.",
      "Put your hands on your hips and take a long stride forward with the other foot, with your torso upright.",
      "Lower straight down until your front thigh is about level with the floor, with your front knee in line with your toes and your front heel down. The straps keep your back foot up, so don't push off it.",
      "Push through the middle of your front foot to stand back up. Finish one side before you swap.",
    ] });
    demo.equipment = [...demo.equipment, ...[0.1, 0.14].map((x) => ({ shape: "tube", radius: 0.008, ends: [[x, 2.2, -0.66], [x, 0.62, -0.66]], colour: "strap" })), { shape: "tube", radius: 0.012, ends: [[0.07, 0.6, -0.66], [0.17, 0.6, -0.66]], colour: "steel" }, { shape: "box", size: [0.5, 0.04, 0.04], at: [0, 2.2, -0.66], colour: "frame" }];
    return demo;
  })();
  demos["apogee-smith-machine-split-squat"] = (() => {
    const parent = base["Smith_Single-Leg_Split_Squat"];
    return vary(parent, {
      rest: { other: { foot: { at: [0.12, 0.21, -0.66], pitch: 65 }, knee: [0, -1, 0] } },
      equipment: (equipment) => equipment.slice(0, 14),
      steps: [
        "Set the bar a little below shoulder height. Step under it so that it rests on your upper back, not on your neck, and hold it just outside your shoulders.",
        "Put one foot far enough in front of the bar that your front shin stays about upright at the bottom, and the toes of the other foot on the floor behind you, with your back heel up.",
        "Turn your hands to unhook the bar. Lower straight down until your front thigh is about level with the floor, with your front knee in line with your toes and your front heel down.",
        "Push through the middle of your front foot to stand back up. Finish one side before you swap, and hook the bar back on when you are done.",
      ],
    });
  })();
  const trapBar = [
    { shape: "tube", radius: 0.016, length: 0.17, on: "hand", colour: "steel" },
    ...bothEnds({ shape: "tube", radius: 0.014, ends: [[0.3, 0, -0.22], [0.3, 0, 0.22]], on: "hands", colour: "steel" }),
    { shape: "tube", radius: 0.014, ends: [[-0.3, 0, 0.22], [0.3, 0, 0.22]], on: "hands", colour: "steel" },
    { shape: "tube", radius: 0.014, ends: [[-0.3, 0, -0.22], [0.3, 0, -0.22]], on: "hands", colour: "steel" },
  ];
  demos["apogee-trap-bar-split-squat"] = splitSquat({
    rest: { hand: { at: [0.3, 0.684, 0.0], bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [0.5, -1, -0.3] }, follow: true, rides: true,
    equipment: trapBar, text: "Stand inside an open trap bar, with its open side behind you so that your back leg has room, and hold its two handles at your sides, with your arms straight.",
  }, { rear: "floor" });
  demos.Barbell_Side_Split_Squat = compose(LATERAL, LOADS.bar, { steps: [BAR_ONLY("Stand tall with your feet about hip width apart."), ...LATERAL.steps] });

  // ---- step-ups and step-downs (parent: the dumbbell step-up) ----
  const SU = base.Dumbbell_Step_Ups;
  const boxAt = (height, z = 0.43) => ({ shape: "box", size: [0.6, height, 0.6], at: [0, height / 2, z], colour: "pad" });
  const STEPUP = { from: { ...SU, rest: SU.rest, far: SU.far, step: undefined }, down: [0, 0.44, 0.25], steps: [
    "Put one foot flat on the box, fully on it.",
    "Lean forward until your weight is over the foot on the box. Press through that whole foot, not by pushing off the other one, and stand up tall on the box.",
    "Bring the other foot up only to tap the box or hang beside it, then control the way down.",
    "Lower slowly with the leg on the box until your other foot touches the floor, then repeat. Finish one side before you swap.",
  ] };
  const BOX_TEXT = "Stand in front of a box or bench that is about knee height.";
  const stepUp = (load, text, extra = {}) => {
    const demo = compose(STEPUP, load, { steps: [`${BOX_TEXT} ${text}`, ...STEPUP.steps], ...extra });
    demo.equipment = [...demo.equipment, boxAt(0.45)];
    demo.lowers = false;
    return demo;
  };
  demos.Barbell_Step_Ups = stepUp(LOADS.bar, "Use a rack to take the bar from, and rest it on your upper back, not on your neck.");
  demos["apogee-bodyweight-step-up"] = stepUp(LOADS.bodyweight, "Put your hands on your hips.");
  demos["apogee-cable-step-up"] = stepUp(CABLE_HOLD, "Set a low pulley in front of you and hold its handle in both hands at your hips.", { view: { yaw: -75, tilt: 8, centre: [0, 0.85, 0.6], width: 3.4, height: 2.1 } });
  demos["Step-up_with_Knee_Raise"] = (() => {
    const demo = stepUp(LOADS.bodyweight, "Put your hands on your hips.");
    demo.far = merge(demo.far, { other: { foot: { at: [0.12, 1.12, 0.42], turn: 6, pitch: 0 }, knee: [0.1, 0, 1] } });
    demo.steps = [
      `${BOX_TEXT} Put your hands on your hips and one foot flat on the box, fully on it.`,
      "Lean forward until your weight is over the foot on the box, then press through that whole foot and stand up tall on it.",
      "Drive the other knee up in front of you until your thigh is about level with the floor, and stay balanced on the leg on the box.",
      "Lower the knee, then lower slowly with the leg on the box until your other foot touches the floor. Finish one side before you swap.",
    ];
    return demo;
  })();
  demos["apogee-poliquin-step-up"] = (() => {
    const h = 0.15, demo = stepUp(LOADS.bodyweight, "Put your hands on your hips.");
    demo.equipment = [...LOADS.bodyweight.equipment, boxAt(h)];
    demo.rest = merge(demo.rest, { foot: { at: [0.12, 0.105 + h, 0.35] } });
    demo.far = merge(demo.far, { pelvis: { at: [0, 0.98 + h, 0.3] }, other: { foot: { at: [0.12, 0.3, 0.18], turn: 6, pitch: 20 }, knee: [0.1, 0, 1] } });
    demo.steps = [
      "Stand in front of a low step or plate stack, about 10 to 15 centimetres high, with your hands on your hips. Put the foot of your working leg on it, fully on it.",
      "Press through the whole foot, keeping your torso upright and letting your knee travel forward over your toes, and stand up tall on the step.",
      "Bring the other foot up only to tap, then lower slowly with the working leg until your other foot touches the floor. Finish one side before you swap.",
      "The low step and the forward knee put the load on the lower part of the front of your thigh. Keep your whole foot down.",
    ];
    return demo;
  })();
  demos["apogee-step-down"] = (() => {
    const down = stepUp(LOADS.bodyweight, "");
    return {
      ...down,
      rest: merge(down.rest, { pelvis: { at: [0, 1.43, 0.3], pitch: 0 }, neck: 0, head: 0, other: { foot: { at: [0.12, 0.78, 0.2], turn: 6, pitch: 0 }, knee: [0.1, 0, 1] } }),
      far: { pelvis: down.rest.pelvis, other: { foot: { at: [0.12, 0.13, 0.12], turn: 6, pitch: 0 }, knee: [0.1, 0, 1] } },
      lowers: true,
      steps: [
        "Stand on a box or step about knee height, with your hands on your hips and the foot of your working leg fully on it. The other foot hangs off the edge.",
        "Bend the knee of your working leg and lower the other heel slowly towards the floor, sitting your hips back a little.",
        "Touch the floor with your heel, without putting your weight on it.",
        "Push through the whole foot of your working leg to stand back up tall. Finish one side before you swap.",
      ],
    };
  })();
  demos["apogee-smith-machine-step-up"] = (() => {
    const demo = stepUp({ rest: { hand: { at: [0.45, 1.55, -0.05], bar: [-1, 0, 0], palm: [0, -0.25, 1] }, elbow: [0.15, -1, -0.5], shrug: 3, protract: -14 }, equipment: [...smithBar, ...smithRails(-0.05, -0.12)], rides: true, follow: true,
      warning: SMITH_WARNING }, "Set the bar a little below shoulder height and step under it, with the bar on your upper back. Place the box in line with the bar.");
    demo.far = { ...demo.far, pelvis: { ...demo.far.pelvis, at: [0, 1.43, 0.05] }, hand: { ...demo.far.hand, at: [0.45, 1.99, -0.05] } };
    demo.rest = { ...demo.rest, pelvis: { ...demo.rest.pelvis, at: [0, 0.99, 0.05] } };
    return demo;
  })();
  demos["apogee-lateral-step-up"] = (() => {
    const demo = stepUp(LOADS.dumbbell, "");
    demo.rest = merge(demo.rest, { pelvis: { at: [0.18, 0.99, 0.0], pitch: 4 }, foot: { at: [0.42, 0.555, 0.0], turn: 8 }, knee: [0.5, 0.3, 1], other: { foot: { at: [0.1, 0.105, 0.0], turn: 8, pitch: 0 }, knee: [0.1, 0, 1] },
      hand: { at: [0.48, 0.85, 0.0] } });
    demo.far = { ...merge(demo.far, { pelvis: { at: [0.4, 1.43, 0.0], pitch: 0 }, other: { foot: { at: [-0.05, 0.75, 0.0], turn: 6, pitch: 20 }, knee: [0.1, 0, 1] } }), hand: { ...demo.rest.hand, at: [0.7, 1.29, 0.0] } };
    demo.rest.other = merge(demo.rest.other, { hand: { at: [0.12, 0.85, 0.0], bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [0.5, -1, -0.3] });
    demo.far.other = merge(demo.far.other, { hand: { at: [-0.1, 1.29, 0.0], bar: [0, 0, 1], palm: [-1, 0, 0] } });
    demo.equipment = [...dumbbellPair, { shape: "box", size: [0.6, 0.45, 0.6], at: [0.45, 0.225, 0], colour: "pad" }];
    demo.view = { yaw: -15, tilt: 8, centre: [0.25, 1.05, 0.0], width: 2.6, height: 2.5 };
    demo.steps = [
      "Stand sideways beside a box or bench that is about knee height, with a dumbbell in each hand at your sides. Put your inner foot flat on the box, fully on it.",
      "Lean forward until your weight is over the foot on the box. Press through that whole foot, not by pushing off the other one, and stand up tall on the box.",
      "Bring the other foot up only to tap the box or hang beside it, then control the way down.",
      "Lower slowly with the leg on the box until your other foot touches the floor, then repeat. Finish one side before you swap.",
    ];
    return demo;
  })();

  // ---- single-leg squats ----
  const PI = base["apogee-pistol-squat"];
  demos.Kettlebell_Pistol_Squat = vary(PI, {
    rest: { hand: { ...GSR.hand }, elbow: GSR.elbow },
    equipment: GS.equipment,
    steps: [
      "Hold a kettlebell against your chest with both hands, elbows pointing down, and stand on one leg with the other leg held straight out in front of you.",
      "Sit down and back on your standing leg, keeping the free leg straight and off the floor. The kettlebell helps you stay balanced.",
      "Keep your whole standing foot on the floor and your knee in line with your toes. Go as deep as you can with your heel down.",
      "Drive up through the middle of your standing foot until you stand tall. Finish one side before you swap.",
    ],
  });
  demos.One_Leg_Barbell_Squat = vary(PI, {
    rest: { hand: { ...BSR.hand }, elbow: BSR.elbow, shrug: 3, protract: -14 },
    far: { pelvis: { at: [0.1, 0.5, -0.22], pitch: 44 } },
    equipment: barOn(1.58, -0.163),
    steps: [
      "Use a rack, with its safety bars just below your lowest point, and a light bar. Rest the bar on your upper back, not on your neck.",
      "Stand on one leg with the other leg held out in front of you, or behind you on a bench.",
      "Sit down and back on your standing leg as far as you can control, with your whole foot on the floor and your knee in line with your toes.",
      "Drive up through the middle of your standing foot until you stand tall. Finish one side before you swap.",
    ],
    warning: BAR_WARNING,
  });
  demos["Single-Leg_High_Box_Squat"] = vary(PI, {
    far: { pelvis: { at: [0.1, 0.6, -0.24], pitch: 40 } },
    equipment: (equipment) => [...equipment, { shape: "box", size: [0.5, 0.52, 0.4], at: [0.1, 0.26, -0.36], colour: "pad" }],
    steps: [
      "Stand in front of a high box or bench, about knee height or a little more, with your back to it, on one leg with the other leg held out in front of you.",
      "Sit down and back on your standing leg until you touch the box lightly, with your arms out in front for balance.",
      "Pause for a moment without relaxing, then drive up through the middle of your standing foot until you stand tall. Finish one side before you swap.",
    ],
    warning: undefined,
  });
  demos["apogee-skater-squat"] = {
    rest: { pelvis: { at: [0.08, 1.0, 0.0], pitch: 3 }, spine: 0, chest: 0, neck: -2, head: -2, shrug: 0, protract: 0,
      hand: { at: [0.1, 1.62, 0.53], bar: [0, 0, 1], palm: [-1, 0, 0], frame: "chest", free: true }, elbow: [0.3, -0.3, 0.2],
      foot: { at: [0.12, 0.105, -0.05], turn: 8 }, knee: [0.2, 0, 1],
      other: { foot: { at: [0.1, 0.45, -0.5], turn: 0, pitch: 70 }, knee: [0, -1, 0.2] } },
    far: { pelvis: { at: [0.08, 0.5, -0.22], pitch: 36 }, neck: -10, head: -6, knee: [0.25, 0, 1], other: { foot: { at: [0.1, 0.25, -0.5], turn: 0, pitch: 70 }, knee: [0, -1, 0.2] } },
    lowers: true, stance: "standing",
    effort: { pelvis: { at: [0, 0.01, -0.01], pitch: 5 }, spine: 2, neck: -4, head: -3 },
    time: { out: 2.4, back: 1.8 }, view: { yaw: -70, tilt: 8, centre: [0, 0.8, -0.1], width: 2.4, height: 2.1 },
    equipment: [],
    steps: [
      "Stand on one leg with the other knee bent and held behind you, and your arms out in front of you for balance.",
      "Sit your hips back and lower yourself on your standing leg, until the knee of your back leg is just above the floor. Your torso leans forward a little.",
      "Keep your whole standing foot on the floor and your knee in line with your toes.",
      "Drive up through the middle of your standing foot until you stand tall. Finish one side before you swap.",
    ],
    warning: "Hold on to a post or rack if you are not sure of your balance, and go only as low as you can control.",
  };
  demos.Smith_Machine_Pistol_Squat = vary(PI, {
    rest: { hand: { at: [0.45, 1.573, -0.1], bar: [-1, 0, 0], palm: [0, -0.25, 1], frame: undefined, free: undefined }, elbow: [0.15, -1, -0.5], shrug: 3, protract: -14,
      pelvis: { at: [0.1, 1.02, -0.05], pitch: 4 } },
    far: { pelvis: { at: [0.1, 0.5, -0.2], pitch: 36 }, hand: { at: [0.45, 1.0, -0.1], bar: [-1, 0, 0], palm: [0, -0.25, 1] } },
    rides: true,
    equipment: [...smithBar, ...smithRails(-0.1, -0.12)],
    steps: [
      "Set the bar a little below shoulder height, with a bench or box behind you and the safety stops just below your lowest point. Step under the bar so that it rests on your upper back, not on your neck.",
      "Stand on one leg, in line with the bar, with the other leg held straight out in front of you, and turn your hands to unhook the bar.",
      "Sit down and back on your standing leg as far as you can control, with your whole foot on the floor and your knee in line with your toes.",
      "Drive up through the middle of your standing foot until you stand tall. Finish one side before you swap, and hook the bar back on when you are done.",
    ],
    warning: SMITH_WARNING,
  });
  demos.Sit_Squats = vary(BW, {
    far: { pelvis: { at: [0, 0.62, -0.1], pitch: 22 }, spine: 1, neck: -8, head: -6, knee: [0.4, 0, 1] },
    steps: [
      "Stand with your feet about shoulder width apart and your toes turned out a little. Hold your arms out in front of you.",
      "Sit down and back about halfway, until your thighs are at about 45 degrees, bending your hips and knees together.",
      "Keep your whole foot on the floor and your knees in line with your toes.",
      "Drive up through the middle of your feet until you stand tall. Go deeper as your mobility and strength allow.",
    ],
  });
  demos.Weighted_Squat = vary(base["apogee-belt-squat"], {
    equipment: () => [
    { shape: "tube", radius: 0.17, length: 0.12, at: [0, 0.99, 0.0], turn: 90, on: "pelvis", colour: "pad" },
    { shape: "tube", radius: 0.012, ends: [[0, 0.99, 0.0], [0, 0.35, 0.0]], on: "pelvis", colour: "steel" },
    { shape: "tube", radius: 0.14, length: 0.05, at: [0, 0.3, 0.0], turn: 90, on: "pelvis", colour: "iron" },
    { shape: "tube", radius: 0.12, length: 0.04, at: [0, 0.25, 0.0], turn: 90, on: "pelvis", colour: "iron" },
    ...bothEnds({ shape: "tube", radius: 0.014, ends: [[0.27, 1.4, 0.19], [0.27, 1.4, 0.39]], colour: "steel" }),
    ...bothEnds({ shape: "tube", radius: 0.025, ends: [[0.3, 0.05, 0.4], [0.3, 1.4, 0.4]], colour: "frame" }),
    ...both({ shape: "box", size: [0.4, 0.3, 0.8], at: [0.32, 0.15, -0.05], colour: "frame" }),
  ],
    steps: [
      "Fasten a dip belt snugly round your hips and hang a weight plate from its chain between your legs. Stand on two boxes or benches, a little wider than your shoulders, so that the plate hangs clear of the floor.",
      "Hold something steady in front of you for balance. Stand tall.",
      "Sit down and back, bending your hips and knees together, until your thighs are about level with the floor or a little below. Keep your whole foot down and your knees in line with your toes.",
      "Your back carries no weight, so you can stay upright. Drive up through the middle of your feet until you stand tall.",
    ],
  });
  demos["apogee-cable-squat"] = vary(GS, {
    rest: { hand: { at: [0.06, 1.3, 0.22], bar: [0, 1, 0], palm: [-1, 0, 0], frame: undefined } },
    equipment: [
      { shape: "tube", radius: 0.013, length: 0.13, on: "hand", colour: "steel" },
      { shape: "tube", radius: 0.012, length: 0.15, at: [0, 0.07, 0], on: "hands", colour: "steel" },
      { shape: "cable", radius: 0.006, from: [0, 0.35, 1.25], on: "hands", colour: "steel" },
      ...tower({ z: 1.55, height: 1.5, pulley: 0.35, reach: 0.3 }),
    ],
    far: { hand: { at: [0.06, 0.78, 0.22], bar: [0, 1, 0], palm: [-1, 0, 0] } },
    rides: true,
    view: { yaw: -80, tilt: 8, centre: [0, 0.9, 0.5], width: 3.2, height: 2.3 },
    steps: [
      "Set a low pulley in front of you and hold its handle in both hands against your chest, with your elbows pointing down.",
      "Stand with your feet a little wider than your shoulders and your toes turned out a little.",
      "Sit straight down between your knees, with your chest tall and the handle kept against it.",
      "Go as deep as you can with your heels down and your back flat, then drive up through the middle of your feet until you stand tall.",
    ],
  });

  // ---- leg extensions (parent: the leg extension machine) ----
  const LE = base.Leg_Extensions;
  const LEG_STEPS = (setup, extra = []) => [
    setup,
    "Straighten your legs until your knees are fully extended, squeezing your thighs at the top.",
    "Lower slowly, under control, until your knees are bent to about a right angle. Keep your hips on the seat.",
    ...extra,
  ];
  demos["Single-Leg_Leg_Extension"] = vary(LE, {
    rest: { other: { foot: { at: [0.12, 0.175, 0.41], turn: 8, pitch: -20 }, knee: [0.1, 0.3, 1] } },
    steps: LEG_STEPS("Set the seat so that your knees line up with the machine's pivot, and the pad sits on your lower shin, just above your ankle, on one leg only. Let your other leg hang relaxed and hold the handles at the sides of the seat.",
      ["Finish one side before you swap. A single leg lets you check that both thighs are equally strong."]),
  });
  demos["apogee-iso-lateral-leg-extension"] = vary(LE, {
    equipment: (equipment) => equipment.filter((part) => part.role !== "roller").concat(
      [0.12, -0.12].flatMap((x) => roller({ length: 0.14, at: [x, 0.24, 0.5], lever: { on: "lever", by: "foot", pivot: [0.61, 0.47] } }))),
    steps: LEG_STEPS("Set the seat so that your knees line up with the machine's pivot, and the pads sit on your lower shins, just above your ankles. Each leg moves its own lever. Hold the handles at the sides of the seat.",
      ["Lift with both legs, or work one leg at a time, so that a stronger leg can't take over."]),
  });
  demos["apogee-plate-loaded-leg-extension"] = vary(LE, {
    // the plates ride on a peg low on the lever, outside the frame, where the stack would be
    equipment: (equipment) => [
      ...equipment.filter((part) => part.role !== "stack"),
      { shape: "tube", radius: 0.022, ends: [[-0.22, 0.38, 0.49], [-0.54, 0.38, 0.49]], on: "lever", by: "foot", pivot: [0.61, 0.47], colour: "steel" },
      ...[-0.43, -0.48].map((x) => ({ shape: "tube", radius: 0.17, length: 0.04, at: [x, 0.38, 0.49], on: "lever", by: "foot", pivot: [0.61, 0.47], colour: "iron" })),
    ],
    steps: LEG_STEPS("Load plates on the machine's pegs. Set the seat so that your knees line up with the machine's pivot, and the pad sits on your lower shins, just above your ankles. Hold the handles at the sides of the seat."),
  });
  demos["apogee-reclined-leg-extension"] = vary(LE, {
    rest: { pelvis: { at: [0, 0.57, 0.0], pitch: -35 } },
    equipment: (equipment) => [...equipment.filter((part) => part.role !== "back"), ...leaningPad({ sections: [[0.48, -0.46, -0.04], [0.42, -0.05, 0.2], [0.34, 0.19, 0.46]], face: [0, 0.84, -0.29], pitch: 55, role: "back" })],
    steps: LEG_STEPS("Lean back against the reclined back pad and set the seat so that your knees line up with the machine's pivot, and the pad sits on your lower shins, just above your ankles. Hold the handles at the sides of the seat.",
      ["The reclined back stretches the rectus femoris, the part of your thigh that also crosses the hip, so it works the front of your thighs through a longer range."]),
  });

  // ---- the last few ----
  demos.Barbell_Squat_To_A_Bench = vary(base.Box_Squat, {});
  demos["apogee-trap-bar-squat"] = vary(demos.Dumbbell_Squat, {
    equipment: [ // wide enough for the thighs to pass between the handles, and with the plates it was missing
      { shape: "tube", radius: 0.016, length: 0.17, on: "hand", colour: "steel" },
      ...bothEnds({ shape: "tube", radius: 0.016, ends: [[0.38, 0, -0.3], [0.38, 0, 0.3]], on: "hands", colour: "steel" }),
      ...[-0.3, 0.3].map((z) => ({ shape: "tube", radius: 0.016, ends: [[-0.38, 0, z], [0.38, 0, z]], on: "hands", colour: "steel" })),
      ...both({ shape: "tube", radius: 0.02, length: 0.45, at: [0.6, 0, 0], on: "hands", colour: "steel" }),
      ...both({ shape: "tube", radius: 0.22, length: 0.05, at: [0.7, 0, 0], on: "hands", colour: "iron" }),
      ...both({ shape: "tube", radius: 0.17, length: 0.04, at: [0.75, 0, 0], on: "hands", colour: "iron" }),
    ],
    steps: [
      "Stand inside a trap bar with your feet about shoulder width apart and your toes turned out a little. Hold the two handles at your sides, with your arms straight.",
      "Stand up with the bar, then sit down and back, bending your hips and knees together, with the bar hanging beside you.",
      "Keep your whole foot on the floor and your knees in line with your toes. Go as deep as you can with your heels down and your back flat.",
      "Drive up through the middle of your feet until you stand tall.",
    ],
  });
  demos.Weighted_Sissy_Squat = vary(base["apogee-sissy-squat"], {
    rest: { other: { hand: { at: [0.1, 1.36, 0.22], bar: [0, 0, 1], palm: [-1, 0, 0], frame: "chest", free: true }, elbow: [0.3, -1, 0.1] } },
    equipment: (equipment) => [...equipment, { shape: "tube", radius: 0.2, ends: [[0, 1.36, 0.2], [0, 1.36, 0.24]], on: "chest", colour: "iron" }],
    steps: [
      "Stand on the balls of your feet, with your feet about hip width apart. Hold a post or rack with one hand and a weight plate against your chest with the other.",
      "Lean back and push your knees forward, so that your knees, hips and shoulders stay in one line, down to your knees.",
      "Go down as far as you can control, with your heels lifted and your hips pushed forward, not sitting back.",
      "Squeeze your thighs to bring your knees back and stand up.",
    ],
    warning: "This puts a lot of load on the knees for a short time. Start with no weight, a small range, and only as far as you can control it with your hand on the post.",
  });
  // landmine: the loaded end is held at the chest
  const landmineLoad = (z, y, farY) => {
    const r = Math.hypot(y - PIVOT[0], z - PIVOT[1]);
    return { rest: { hand: { at: [0.05, y, z], bar: [1, 0, 0], palm: [0, 1, 0] }, elbow: [0.4, -1, 0.1] }, equipment: chestMine(y, z),
      far: { hand: { at: [0.05, farY, -1.6 + Math.sqrt(r * r - (farY - PIVOT[0]) ** 2)], bar: [1, 0, 0], palm: [0, 1, 0] } },
      arc: { hand: [0, PIVOT[0], PIVOT[1]] }, text: "Put one end of a barbell in a landmine holder or a corner, and load the other end. Lift the loaded end to your chest with both hands cupped under it, and stand tall." };
  };
  const withLandmine = (demo, load) => { demo.arc = load.arc; demo.far = { ...demo.far, hand: load.far.hand }; return demo; };
  const LM_REVERSE = landmineLoad(0.28, 1.34, 1.015);
  demos["apogee-landmine-reverse-lunge"] = withLandmine(compose(MOVES.reverse, LM_REVERSE), LM_REVERSE);
  const LM_SPLIT = landmineLoad(0.28, 1.19, 0.88);
  demos["apogee-landmine-bulgarian-split-squat"] = withLandmine(splitSquat(LM_SPLIT), LM_SPLIT);
  // Smith machine: the bar can only go up and down
  const SMITH_BACK = { rest: { hand: { at: [0.45, 1.573, -0.163], bar: [-1, 0, 0], palm: [0, -0.25, 1] }, elbow: [0.15, -1, -0.5], shrug: 3, protract: -14 },
    equipment: [...smithBar, ...smithRails(-0.163, -0.12)], rides: true, warning: SMITH_WARNING,
    text: "Set the bar a little below shoulder height, and step under it so that it rests on your upper back, not on your neck. Hold it just outside your shoulders, and turn your hands to unhook it." };
  const smithStep = (move, steps) => {
    const demo = compose(move, SMITH_BACK, { steps });
    demo.far = { ...demo.far, hand: { at: [0.45, 1.573 - 0.325, -0.163], bar: [-1, 0, 0], palm: [0, -0.25, 1] } };
    return demo;
  };
  demos["apogee-smith-machine-reverse-lunge"] = smithStep(MOVES.reverse, [
    SMITH_BACK.text,
    "Stand with your front foot in line with, or a little ahead of, the bar. Step one foot back, landing on the ball of it, and lower straight down until your front thigh is about level with the floor.",
    "Keep your torso upright, your front heel down and your front knee in line with your toes.",
    "Push through the middle of your front foot and bring your back foot forward to stand. Alternate legs, or finish one side before you swap, and hook the bar back on when the set is done.",
  ]);
  demos["apogee-smith-machine-curtsy-lunge"] = smithStep(CURTSY, [
    SMITH_BACK.text,
    "Stand with your feet about hip width apart. Step one foot back and across behind the other leg, as if you were curtsying, landing on the ball of it.",
    "Lower straight down until your front thigh is about level with the floor and your back knee is just above it, with your front heel down and your front knee in line with your toes.",
    "Push through the middle of your front foot to bring your back foot forward again. Alternate sides, or finish one side before you swap, and hook the bar back on when the set is done.",
  ]);

  return demos;
}
