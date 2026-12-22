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
const dumbbells = [
  { shape: "tube", radius: 0.016, length: 0.17, on: "hand", colour: "steel" },
  ...both({ shape: "tube", radius: 0.07, length: 0.085, at: [0.115, 0, 0], on: "hand", colour: "iron" }),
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
      foot: { at: [0.12, 0.095, 0.41], turn: 8, pitch: -20 }, knee: [0.1, 0.3, 1],
    },
    far: { foot: { at: [0.12, 0.52, 0.88], turn: 8, pitch: -20 } },
    arc: { foot: [0.12, 0.53, 0.47] },
    lowers: false,
    stance: "seated",
    effort: { neck: 0, head: 0 },
    time: { out: 1.5, back: 1.9 },
    view: { yaw: -80, tilt: 6, centre: [0, 0.75, 0.2], width: 2.1, height: 1.8 },
    equipment: [
      { shape: "box", size: [0.45, 0.07, 0.9], at: [0, 1.0, -0.2], pitch: 78, colour: "pad" },
      { shape: "box", size: [0.4, 0.08, 0.5], at: [0, 0.43, 0.1], colour: "pad" },
      { shape: "box", size: [0.07, 0.4, 0.07], at: [0, 0.2, 0.0], colour: "frame" },
      { shape: "box", size: [0.08, 0.06, 1.0], at: [0, 0.03, 0.15], colour: "frame" },
      { shape: "box", size: [0.5, 0.06, 0.08], at: [0, 0.03, 0.6], colour: "frame" },
      ...bothEnds({ shape: "tube", radius: 0.022, ends: [[0.22, 0.53, 0.47], [0.22, 0.16, 0.5]], on: "lever", by: "foot", pivot: [0.53, 0.47], colour: "frame" }),
      { shape: "tube", radius: 0.045, length: 0.3, at: [0, 0.16, 0.5], on: "lever", by: "foot", pivot: [0.53, 0.47], colour: "pad" },
      { shape: "tube", radius: 0.035, length: 0.5, at: [0, 0.53, 0.47], colour: "steel" },
      ...Array.from({ length: 4 }, (_, i) => ({ shape: "box", size: [0.3, 0.045, 0.12], at: [0, 0.2 + i * 0.05, -0.55], colour: "iron" })),
      { shape: "box", size: [0.07, 0.5, 0.07], at: [0.17, 0.3, -0.55], colour: "frame" },
    ],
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
};
