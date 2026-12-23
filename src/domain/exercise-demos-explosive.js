// Demos for the exercises that fit no other family and for the fast lifts the figure can show honestly: kettlebell and
// dumbbell swings, the pulls and shrugs of the Olympic lifts (the bar is pulled to the chest and never caught), thrusters,
// and a few odd ones (John's batch, 2026-12-22). What the figure can't do (leave the floor, catch or let go of a weight,
// walk) is not here: DECISIONS.md, "explosive demos", lists each group with its count. Same data as exercise-demos.js.
// Lengths: the body is 2 tall, so 1 is about 90 cm.

import { add, sub, rotate, solvePose } from "./body-rig.js";

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
// A copy of `a` with `b` laid over it, part by part. A function in `b` is given what it replaces; an array or a number replaces it.
const merge = (a, b) => {
  if (typeof b === "function") return b(a);
  if (!isObject(a) || !isObject(b)) return b;
  const out = { ...a };
  for (const [key, value] of Object.entries(b)) out[key] = merge(a[key], value);
  return out;
};

export function explosiveDemos(base, { both, longBar }) {
  const demos = {};
  const vary = (parent, changes) => merge(parent, changes);

  // ---- swings: the two-arm kettlebell swing with one hand, or with a dumbbell held by its end ----
  const SW = base["apogee-two-arm-kettlebell-swing"];
  const SWING_WARNING = SW.warning;
  const oneHand = () => [
    { shape: "tube", radius: 0.016, length: 0.17, on: "hand", only: "l", colour: "steel" },
    { shape: "tube", radius: 0.1, length: 0.2, turn: 90, on: "hand", only: "l", shift: [0, -0.2, 0], colour: "iron" },
  ];
  demos["One-Arm_Kettlebell_Swings"] = vary(SW, {
    rest: {
      hand: { at: [0.04, 1.42, 0.55] },
      other: { hand: { at: [0.5, 1.12, 0.1], bar: [1, 0, 0], palm: [0, -1, 0], free: true }, elbow: [0.5, 0, -0.2], foot: { at: [0.22, 0.105, -0.05], turn: 18 }, knee: [0.3, 0, 1] },
    },
    far: { hand: { at: [0.04, 0.66, -0.02] }, other: { hand: { at: [0.46, 0.62, 0.12] }, elbow: [0.5, -1, 0] } },
    equipment: oneHand,
    steps: [
      "Stand with your feet a little wider than your shoulders and the kettlebell on the floor a foot or so in front of you. Bend your hips back, take the handle with one hand, and hike it back between your legs.",
      "Drive your hips forward hard, standing up fast. The power comes from your hips and buttocks, not from your arm: the bell swings up to about chest height by itself.",
      "At the top, your body is in a straight line, with your buttocks squeezed and your arm loose and straight. Keep your other arm out to the side for balance and keep your shoulders level.",
      "Let the bell fall and swing back between your legs, pushing your hips back to meet it, with your back flat. Don't squat it down.",
      "Do all the swings with one hand, then swap. Put the bell down if your back starts to round or your grip slips.",
    ],
    warning: SWING_WARNING,
  });
  demos.Vertical_Swing = vary(SW, {
    equipment: () => [
      { shape: "tube", radius: 0.07, length: 0.085, at: [0, 0, 0], turn: 90, on: "hands", colour: "iron" },
      { shape: "tube", radius: 0.016, length: 0.17, at: [0, -0.12, 0], turn: 90, on: "hands", colour: "steel" },
      { shape: "tube", radius: 0.07, length: 0.085, at: [0, -0.22, 0], turn: 90, on: "hands", colour: "iron" },
    ],
  });

  // ---- pulls and shrugs of the Olympic lifts: from the floor (or the hang) to full extension; the bar is never caught ----
  const PULL_WARNING = "Pull the bar hard but keep it close to you, and start with a light bar. Let it down under control; never let go of it at the top.";
  const pull = ({ x, top, elbow, steps, warning = PULL_WARNING, time = { out: 0.9, back: 1.8 } }) => ({
    rest: {
      pelvis: { at: [0, 0.58, -0.49], pitch: 60 }, spine: 0, chest: 0, neck: -12, head: -6, shrug: 0, protract: 0,
      hand: { at: [x, 0.24, 0.0], bar: [-1, 0, 0], palm: [0, 0, -1] }, elbow: [0.3, -1, -0.3],
      foot: { at: [0.12, 0.105, -0.05], turn: 8 }, knee: [0.1, 0, 1],
    },
    through: [
      [0.35, { pelvis: { at: [0, 0.78, -0.34], pitch: 50 }, hand: { at: [x, 0.5, 0.03] } }],
      [0.62, { pelvis: { at: [0, 0.98, -0.12], pitch: 30 }, neck: -4, head: -2, hand: { at: [x, 0.85, 0.12] }, shrug: 2 }],
    ],
    far: {
      pelvis: { at: [0, 1.07, -0.03], pitch: -3 }, spine: 0, neck: 0, head: 0, shrug: 22,
      hand: { at: [x, top[0], top[1]], bar: [-1, 0, 0], palm: [0, 0, -1] }, elbow,
      foot: { at: [0.12, 0.15, -0.05], turn: 8, pitch: -22 }, knee: [0, 0, 1],
    },
    lowers: false,
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0.004, 0.012], pitch: 3 }, spine: 2, chest: 3, neck: -5, head: -3, shrug: 2 },
    time,
    view: { yaw: -112, tilt: 8, centre: [0, 0.85, 0], width: 1.9, height: 2.4 },
    equipment: [...longBar],
    steps,
    warning,
  });
  const PULL_FIRST = [
    "Stand with your feet about hip width apart and the bar over the middle of your feet. Bend down and take the bar with a hook grip: your thumbs under your first two fingers.",
    "Set your back flat and your chest up, with your shoulders just in front of the bar and your arms straight.",
    "First pull: push the floor away with your legs. Keep the bar against your shins and thighs, and let your hips and shoulders rise together.",
    "When the bar reaches the middle of your thighs, jump the bar: drive your hips forward and extend your knees and ankles together, rising up onto your toes.",
  ];
  demos.Clean_Pull = pull({
    x: 0.31, top: [1.4, 0.22], elbow: [1, 0.7, 0.2],
    steps: [...PULL_FIRST,
      "As your legs finish, shrug your shoulders up and then bend your elbows, pulling them high and out to the sides so the bar rises close to your lower chest.",
      "Stop there. This is a pull, so the bar isn't caught: lower it under control back down your thighs to the floor.",
    ],
  });
  demos.Snatch_Pull = pull({
    x: 0.5, top: [1.46, 0.22], elbow: [1, 0.7, 0.1],
    steps: [
      "Stand with your feet about hip width apart and the bar over the middle of your feet. Take a wide grip, wide enough that the bar sits in the crease of your hips when you stand. Use a hook grip.",
      ...PULL_FIRST.slice(1),
      "As your legs finish, shrug your shoulders up and then bend your elbows, pulling them high and out to the sides so the bar rises to the height of your lower ribs or chest.",
      "Stop there. This is a pull, so the bar isn't caught: lower it under control back down your thighs to the floor.",
    ],
  });
  // The shrug versions: from the hang, the bar at mid-thigh, the arms stay straight and only the legs and shoulders do the work.
  const shrug = ({ x, farY = 1.0, steps }) => ({
    rest: {
      pelvis: { at: [0, 0.98, -0.12], pitch: 30 }, spine: 0, chest: 0, neck: -4, head: -2, shrug: 2, protract: 0,
      hand: { at: [x, 0.85, 0.12], bar: [-1, 0, 0], palm: [0, 0, -1] }, elbow: [0.3, -1, -0.3],
      foot: { at: [0.12, 0.105, -0.05], turn: 8 }, knee: [0.1, 0, 1],
    },
    far: {
      pelvis: { at: [0, 1.07, -0.03], pitch: -3 }, neck: 0, head: 0, shrug: 22,
      hand: { at: [x, farY, 0.1], bar: [-1, 0, 0], palm: [0, 0, -1] },
      foot: { at: [0.12, 0.15, -0.05], turn: 8, pitch: -22 }, knee: [0, 0, 1],
    },
    lowers: false,
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0.004, 0.012], pitch: 3 }, spine: 2, chest: 3, neck: -5, head: -3, shrug: 2 },
    time: { out: 0.7, back: 1.6 },
    view: { yaw: -112, tilt: 8, centre: [0, 0.85, 0], width: 1.9, height: 2.4 },
    equipment: [...longBar],
    steps,
    warning: PULL_WARNING,
  });
  demos.Clean_Shrug = shrug({
    x: 0.31,
    steps: [
      "Stand with your feet about hip width apart and hold the bar in front of your thighs with a hook grip, your hands just outside your legs.",
      "Lower the bar to just above your knees by pushing your hips back, with your back flat and your arms straight.",
      "Stand up fast: drive your hips forward and extend your knees and ankles, rising up onto your toes.",
      "As you reach full height, shrug your shoulders up towards your ears. Keep your arms straight: they only hold the bar, so the bar rises only a little.",
      "Lower the bar back to your thighs under control and repeat.",
    ],
  });
  demos.Snatch_Shrug = shrug({
    x: 0.5, farY: 1.1,
    steps: [
      "Stand with your feet about hip width apart and hold the bar in a wide snatch grip, so that it sits in the crease of your hips. Use a hook grip.",
      "Lower the bar to just above your knees by pushing your hips back, with your back flat and your arms straight.",
      "Stand up fast: drive your hips forward and extend your knees and ankles, rising up onto your toes.",
      "As you reach full height, shrug your shoulders up towards your ears. Keep your arms straight: they only hold the bar, so the bar rises only a little.",
      "Lower the bar back to your hips under control and repeat.",
    ],
  });

  // ---- thrusters: a front squat that goes straight into a press (the legs drive the weight up, no jump) ----
  const FS = base.Front_Barbell_Squat;
  // The hands are given in the world (what a held bar follows), so where they are in the bottom of the squat is worked out
  // from where the chest is there: the same place on the chest as at the top.
  const thruster = ({ rack, top, bar, palm, farPalm = palm, equipment, steps, warning, time = { out: 2.6, back: 1.6 } }) => {
    const rest = { ...FS.rest, pelvis: { at: [0, 1.015, -0.03], pitch: 0 }, shrug: 4, protract: 0, neck: 0, head: 0, hand: { at: rack, bar, palm, free: true }, upright: 1, elbow: [0.6, -0.4, 1] };
    const where = (pose) => { const { chest } = solvePose({ ...rest, ...pose, shrug: 3 }).bones; return add(rotate(chest.turn, sub(rack, chest.from)), chest.to); };
    const LOW = { ...FS.far, pelvis: { at: [0, 0.5, -0.17], pitch: 32 }, knee: [0.4, 0, 1] };
    const bottom = where(LOW);
    const half = { pelvis: { at: [0, 0.765, -0.1], pitch: 16 }, spine: 1, neck: -7, head: -5, knee: [0.15, 0, 1] };
    return {
    rest: {
      ...rest,
    },
    through: [
      [0.45, { ...LOW, shrug: 3, hand: { at: bottom }, elbow: [0.6, -0.4, 1] }],
      [0.535, { ...half, shrug: 3, hand: { at: where(half) }, elbow: [0.6, -0.4, 1] }],
      [0.62, { pelvis: { at: [0, 1.015, -0.03], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, knee: [0, 0, 1], shrug: 8, hand: { at: [rack[0], rack[1] + 0.1, rack[2]] }, elbow: [0.6, -0.4, 1] }],
      [0.82, { shrug: 12, hand: { at: [(rack[0] + top[0]) / 2, (rack[1] + top[1]) / 2 + 0.05, rack[2] * 0.4] } }],
      [0.95, { shrug: 20, hand: { at: [top[0], top[1] - 0.06, top[2] + 0.02] } }],
    ],
    far: {
      pelvis: { at: [0, 1.015, -0.03], pitch: 0 }, spine: 0, chest: 0, neck: -4, head: -3, shrug: 22, knee: [0, 0, 1],
      foot: { at: [0.19, 0.105, -0.05], turn: 18 },
      hand: { at: top, bar, palm: farPalm }, elbow: [1, -0.4, 0.5],
    },
    lowers: false,
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0.012, -0.012], pitch: 5 }, spine: 2, chest: 2, neck: -5, head: -4 },
    time,
    view: { yaw: -38, tilt: 8, centre: [0, 1.15, -0.02], width: 2.1, height: 3.0 },
    equipment,
    steps,
    warning,
    };
  };
  const THRUSTER_WARNING = "Don't start without a weight you can front squat and press on its own, and keep your elbows up in the squat so the weight doesn't pull you forward. If a rep stalls, lower the weight to your shoulders.";
  demos["apogee-barbell-thruster"] = thruster({
    rack: [0.39, 1.58, 0.16], top: [0.39, 2.285, -0.05], bar: [-1, 0, 0], palm: [0, 0.2, 1],
    equipment: [...longBar],
    steps: [
      "Take the bar from a rack, resting it on the front of your shoulders with your hands just outside them and your elbows pointing forward. Stand with your feet about shoulder width apart, toes turned out a little.",
      "Squat down by bending your hips and knees together, with your elbows high and your whole foot on the floor, until your thighs are about level with the floor.",
      "Stand up fast, driving through the middle of your feet, and as the bar leaves your shoulders keep going: press it straight up until your arms are straight and it is over the middle of your feet.",
      "Lower the bar to your shoulders and let your knees bend to take it in the next squat, so that the reps flow together.",
      "Keep your forearms upright and move your head back a little so the bar passes your face.",
    ],
    warning: THRUSTER_WARNING,
  });
  demos["apogee-dumbbell-thruster"] = thruster({
    rack: [0.39, 1.58, 0.1], top: [0.34, 2.3, -0.05], bar: [-1, 0, 0], palm: [0, 0.2, 1],
    equipment: [
      { shape: "tube", radius: 0.016, length: 0.17, on: "hand", colour: "steel" },
      ...both({ shape: "tube", radius: 0.07, length: 0.085, at: [0.115, 0, 0], on: "hand", colour: "iron" }),
    ],
    steps: [
      "Stand with your feet about shoulder width apart, toes turned out a little, with the dumbbells at your shoulders and your palms facing forward.",
      "Squat down by bending your hips and knees together, keeping the dumbbells on your shoulders and your elbows in front, until your thighs are about level with the floor.",
      "Stand up fast, driving through the middle of your feet, and as the dumbbells leave your shoulders keep going: press them straight up until your arms are almost straight.",
      "Lower them to your shoulders and let your knees bend to take them in the next squat, so that the reps flow together.",
      "Keep your forearms upright and your middle braced throughout.",
    ],
    warning: THRUSTER_WARNING,
  });

  // ---- cable wood chop, low to high: the high-to-low chop run the other way, from a low pulley on the far side ----
  const CHOP = base.Standing_Cable_Wood_Chop;
  const flip = ([x, y, z]) => [-x, y, z];
  demos.Standing_Cable_Lift = {
    ...CHOP,
    rest: merge(CHOP.rest, CHOP.far),
    far: CHOP.rest,
    equipment: CHOP.equipment.map((part) => {
      const out = { ...part };
      if (part.at !== undefined) out.at = flip(part.at);
      if (part.from !== undefined) out.from = flip(part.from);
      if (part.turn !== undefined && part.shape === "tube") out.turn = part.turn; // the rails are vertical either way
      if (part.shape === "cable" || (part.shape === "tube" && part.radius === 0.045)) {
        if (part.from !== undefined) out.from = [-0.96, 0.3, 0.6];
        if (part.at !== undefined) out.at = [-0.96, 0.3, 0.6];
      }
      return out;
    }),
    steps: [
      "Set the cable at its lowest hole and stand side-on to the machine, with your feet a little wider than your shoulders and the cable on the side that you start from. Hold the handle with both hands.",
      "Start with your hands low beside your front hip, your arms straight and your hips and shoulders turned a little towards the machine.",
      "Pull the handle up and across your body, as if lifting a bucket onto a shelf, turning your whole body with it: your back foot pivots, your hips turn, then your chest.",
      "Your arms stay straight and do not do the work: the turn of your hips and trunk moves the handle. Finish with your hands above your opposite shoulder, looking ahead.",
      "Return along the same path, slowly, turning your hips back first. Do all your reps on one side, then change sides.",
    ],
  };

  // ---- chest-supported dumbbell row with the elbows flared: the incline row, palms facing back, elbows out to the sides ----
  demos.Incline_Bench_Pull = vary(base.Dumbbell_Incline_Row, {
    rest: { hand: { at: [0.34, 0.437, 0.218], bar: [-1, 0, 0], palm: [0, 0, -1] }, elbow: [1, 0.4, -0.2] },
    far: { hand: { at: [0.36, 0.865, -0.02], bar: [-1, 0, 0], palm: [0, 0, -1] }, elbow: [1, 0.5, -0.1] },
    steps: [
      "Set a bench to about 35 to 45 degrees and lie face down on it, with your chest near the top edge and your toes on the floor.",
      "Let the dumbbells hang straight down with your palms facing your feet, and let your shoulder blades spread apart.",
      "Pull your elbows up and out to the sides, to about shoulder height, until the dumbbells are beside your chest. Your upper arms end up at roughly a right angle to your body.",
      "Squeeze your shoulder blades together at the top. Keep your chest on the pad, so that only your arms and shoulder blades move.",
      "Lower the dumbbells under control until your arms are straight. Flared elbows work the upper back and rear shoulders more and the lats less than close elbows, so use a lighter weight.",
      "Lifting straps, as shown, are recommended here, so that your grip doesn't give out before your back does. You can do it without them.",
    ],
  });

  // ---- kettlebell cleans and snatches: from the hinge, the hips drive the weight up close to the body, to the rack or overhead ----
  // The bell hangs below the handle, as in the presses (exercise-demos-shoulders-more.js); the flip of the bell round the wrist
  // is not shown, only the path of the hand and the body.
  const BELL = (only) => [
    { shape: "tube", radius: 0.014, length: 0.13, on: "hand", colour: "steel", ...(only ? { only: "l" } : {}) },
    { shape: "tube", radius: 0.095, length: 0.11, on: "hand", shift: [0.03, -0.14, -0.04], colour: "iron", ...(only ? { only: "l" } : {}) },
  ];
  const BELL_UP = (only) => [
    { shape: "tube", radius: 0.014, length: 0.13, on: "hand", colour: "steel", ...(only ? { only: "l" } : {}) },
    { shape: "tube", radius: 0.095, length: 0.11, on: "hand", shift: [0, 0.15, 0], colour: "iron", ...(only ? { only: "l" } : {}) },
  ];
  const DUMBBELL_ONE = [
    { shape: "tube", radius: 0.016, length: 0.17, on: "hand", only: "l", colour: "steel" },
    ...[0.115, -0.115].map((x) => ({ shape: "tube", radius: 0.07, length: 0.085, at: [x, 0, 0], on: "hand", only: "l", colour: "iron" })),
  ];
  const ballistic = ({ to, two = false, floor = false, equipment, steps, warning, time = { out: 1.2, back: 1.9 } }) => {
    const x = two ? 0.12 : 0.06;
    const low = floor ? [x, 0.24, 0.08] : [x, 0.66, -0.02];
    const hinge = floor
      ? { pelvis: { at: [0, 0.6, -0.45], pitch: 58 }, spine: 0, chest: 0, neck: -12, head: -6, knee: [0.4, 0, 1] }
      : { pelvis: { at: [0, 0.85, -0.32], pitch: 62 }, spine: 2, chest: 0, neck: -12, head: -8, knee: [0.4, 0, 1] };
    const rack = two ? [0.32, 1.5, 0.22] : [0.3, 1.5, 0.22], over = two ? [0.26, 2.0, 0.0] : [0.29, 2.0, 0.0];
    const end = to === "rack" ? rack : over;
    const idle = { hand: { at: [0.46, floor ? 0.5 : 0.62, 0.12], bar: [1, 0, 0], palm: [0, -1, 0] }, elbow: [0.5, -1, 0], foot: { at: [0.22, 0.105, -0.05], turn: 18 }, knee: [0.3, 0, 1] };
    return {
      rest: {
        ...hinge, shrug: 0, protract: 0,
        hand: { at: low, bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [0.1, -1, 0],
        foot: { at: [0.22, 0.105, -0.05], turn: 18 },
        ...(two ? {} : { other: idle }),
      },
      through: [
        [0.4, { pelvis: { at: [0, 0.96, -0.14], pitch: 30 }, spine: 0, neck: -4, head: -2, knee: [0.3, 0, 1], shrug: 4, hand: { at: [x + 0.06, 0.98, 0.14] }, elbow: [0.9, -0.3, -0.4], ...(two ? {} : { other: { hand: { at: [0.5, 0.86, 0.14] } } }) }],
        [0.66, { pelvis: { at: [0, 1.015, -0.03], pitch: 0 }, spine: 0, neck: 0, head: 0, knee: [0.2, 0, 1], shrug: 8, hand: { at: [x + 0.12, 1.32, 0.16] }, elbow: [0.9, 0, -0.1], ...(two ? {} : { other: { hand: { at: [0.54, 1.12, 0.1] } } }) }],
      ],
      far: {
        pelvis: { at: [0, 1.015, -0.03], pitch: 0 }, spine: 0, chest: 0, neck: to === "rack" ? 0 : -4, head: 0, shrug: to === "rack" ? 4 : 22, knee: [0.2, 0, 1],
        hand: { at: end, bar: [0, 0, 1], palm: [-1, 0, 0], ...(to === "rack" ? {} : { free: true }) }, elbow: to === "rack" ? [0.5, -0.8, 0.3] : [1, -0.4, 0.6],
        ...(two ? {} : { other: { ...idle, hand: { ...idle.hand, at: to === "rack" ? [0.55, 1.2, 0.08] : [0.56, 1.25, 0.08] } } }),
      },
      lowers: false,
      stance: "standing", rides: true,
      effort: { pelvis: { at: [0, 0.004, 0.012], pitch: 3 }, spine: 2, chest: 2, neck: -4, head: -3 },
      time,
      view: { yaw: -80, tilt: 8, centre: [0, 1.1, 0.1], width: 2.2, height: 3.0 },
      equipment,
      steps,
      warning,
    };
  };
  const KB_WARN = "Keep the bell close to your body and your wrist straight when it lands, and start light. Let a drifting bell go rather than chase it.";
  const cleanSteps = ({ start, two, bottomsUp }) => [
    start,
    "Hinge your hips back and let the " + (two ? "bells swing" : "bell swing") + " back between your thighs, with your back flat and your arm" + (two ? "s" : "") + " straight.",
    "Drive your hips forward hard and stand up fast. The legs and hips make the power; your arm" + (two ? "s only guide" : " only guides") + " the bell.",
    "As the hips come through, pull your elbow back and in, close to your ribs, so the bell travels up close to your body and never swings out in front.",
    bottomsUp ? "Turn your hand over so the bell is held upside down above your fist, your wrist straight and your forearm upright, with your elbow against your ribs."
      : "Turn your hand over and let the bell settle on your forearm at the rack: your elbow against your ribs, your fist by your chest, your wrist straight.",
    "Lower the bell the same way: let it drop back to the hinge, with your hips going back to meet it, and repeat. Finish all your reps on one side, then swap.".replace("one side, then swap", two ? "your set" : "one side, then swap"),
  ];
  demos["One-Arm_Kettlebell_Clean"] = ballistic({ to: "rack", equipment: BELL(true), steps: cleanSteps({ start: "Stand with your feet a little wider than your shoulders with the kettlebell on the floor a foot in front of you. Hinge back and take the handle with one hand.", two: false }), warning: KB_WARN });
  demos["Kettlebell_Hang_Clean"] = ballistic({ to: "rack", equipment: BELL(true), steps: cleanSteps({ start: "Stand with your feet a little wider than your shoulders and hold the kettlebell hanging in front of your thighs.", two: false }), warning: KB_WARN });
  demos["Kettlebell_Dead_Clean"] = ballistic({ to: "rack", floor: true, equipment: BELL(true), time: { out: 1.3, back: 2.0 },
    steps: cleanSteps({ start: "Stand with your feet about shoulder width apart and the kettlebell on the floor between your feet. Bend your knees and hinge down, and take the handle with one hand, your back flat. Start each rep from a dead stop on the floor.", two: false }), warning: KB_WARN });
  demos["Two-Arm_Kettlebell_Clean"] = ballistic({ to: "rack", two: true, equipment: BELL(false), steps: cleanSteps({ start: "Stand with your feet a little wider than your shoulders and a kettlebell in each hand, hanging in front of your thighs.", two: true }), warning: KB_WARN });
  demos["Bottoms-Up_Clean_From_The_Hang_Position"] = ballistic({ to: "rack", equipment: BELL_UP(true), steps: cleanSteps({ start: "Stand with your feet a little wider than your shoulders. Hold the kettlebell by its handle with the bell upside down, hanging in front of your thighs.", two: false, bottomsUp: true }),
    warning: "Use a light bell. A bottoms-up bell tips over the moment your wrist bends or your forearm leans." });
  const snatchSteps = ({ start, what, two = false }) => [
    start,
    "Hinge your hips back and let " + what + " swing back between your thighs, with your back flat and your arm" + (two ? "s" : "") + " straight.",
    "Drive your hips forward hard and stand up fast. The power comes from your hips; your arm" + (two ? "s" : "") + " only guide" + (two ? "" : "s") + " the weight up.",
    "Keep your elbow close to your body as the weight rises past your ribs, then punch your hand through and up, so that you finish with your arm straight overhead and your bicep near your ear.",
    "Stand tall at the top with your buttocks squeezed and your wrist straight, with the weight over your shoulder.",
    "Lower it the same way, back past your chest and to the hinge, with your hips going back to meet it. Finish all your reps on one side, then swap.".replace("one side, then swap", two ? "your set" : "one side, then swap"),
  ];
  demos["One-Arm_Kettlebell_Snatch"] = ballistic({ to: "overhead", equipment: BELL(true), time: { out: 1.3, back: 2.0 }, steps: snatchSteps({ start: "Stand with your feet a little wider than your shoulders with the kettlebell on the floor a foot in front of you. Hinge back and take the handle with one hand.", what: "the bell" }),
    warning: "Use a light bell until you can swing and clean it well. Keep the bell close to your body so it doesn't slam your forearm." });
  demos["Double_Kettlebell_Snatch"] = ballistic({ to: "overhead", two: true, equipment: BELL(false), time: { out: 1.3, back: 2.0 }, steps: snatchSteps({ start: "Stand with your feet a little wider than your shoulders and a kettlebell on the floor in front of each foot. Hinge back and take a handle in each hand.", what: "the bells", two: true }),
    warning: "Use light bells until you can snatch one well. Keep the bells close to your body so they don't slam your forearms." });
  demos["apogee-dumbbell-snatch"] = ballistic({ to: "overhead", equipment: DUMBBELL_ONE, time: { out: 1.3, back: 2.0 }, steps: snatchSteps({ start: "Stand with your feet a little wider than your shoulders and a dumbbell on the floor between your feet. Hinge back and take its middle with one hand.", what: "the dumbbell" }),
    warning: "Use a light dumbbell and keep it close to your body on the way up." });

  // ---- kettlebell sumo high pull: a wide stance, the bell from the floor to the chin with the elbows high ----
  const SD = base.Sumo_Deadlift;
  demos.Kettlebell_Sumo_High_Pull = {
    rest: {
      ...SD.rest, ...SD.far, shrug: 0, protract: 0, spine: 2,
      hand: { at: [0.07, 0.3, 0.05], bar: [1, 0, 0], palm: [0, -1, 0] }, elbow: [0.1, -1, 0],
      foot: SD.rest.foot, knee: SD.rest.knee,
    },
    through: [
      [0.45, { pelvis: { at: [0, 0.85, -0.1], pitch: 22 }, spine: 0, neck: -4, head: -2, shrug: 4, hand: { at: [0.08, 0.86, 0.12] }, elbow: [0.5, -0.8, -0.1] }],
    ],
    far: {
      pelvis: { at: [0, 0.99, -0.02], pitch: 0 }, spine: 0, neck: 0, head: 0, shrug: 16,
      hand: { at: [0.1, 1.5, 0.2], bar: [1, 0, 0], palm: [0, -1, 0] }, elbow: [1, 0.6, 0],
    },
    lowers: false,
    stance: "standing", rides: true,
    effort: SD.effort,
    time: { out: 1.2, back: 1.9 },
    view: { yaw: -112, tilt: 8, centre: [0, 0.9, 0.05], width: 1.9, height: 2.4 },
    equipment: [
      { shape: "tube", radius: 0.016, length: 0.17, on: "hands", colour: "steel" },
      { shape: "tube", radius: 0.1, length: 0.2, at: [0, -0.2, 0], turn: 90, on: "hands", colour: "iron" },
    ],
    steps: [
      "Stand with your feet wide apart, toes turned out, with the kettlebell on the floor between your feet. Squat down and take the handle with both hands, your back flat and your chest up.",
      "Drive up through your feet and straighten your hips and knees fast, keeping the bell close to your body.",
      "As you reach standing, shrug your shoulders and pull your elbows up and out to the sides, so that the bell rises to your chin with your elbows above your hands.",
      "Stop with your hands at chin height. Don't lean back and don't let the bell swing out in front of you.",
      "Lower it the same way, letting your elbows straighten first and your hips and knees bend as the bell comes down to the floor between your feet.",
    ],
    warning: "Keep the bell close to your body and start light. Stop if your back rounds when it is on the floor.",
  };

  // ---- svend press: a plate squeezed between the palms, pushed out in front of the chest and back ----
  demos.Svend_Press = {
    rest: {
      pelvis: { at: [0, 1.015, -0.03], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.09, 1.42, 0.22], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.4, -1, 0.1],
      foot: { at: [0.13, 0.105, -0.052], turn: 8 }, knee: [0, 0, 1],
    },
    far: { hand: { at: [0.09, 1.42, 0.5], bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [0.4, -1, 0.1] },
    lowers: false,
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0.004, 0.012], pitch: 1 }, neck: -1 },
    time: { out: 1.5, back: 1.8 },
    view: { yaw: -80, tilt: 6, centre: [0, 1.3, 0.2], width: 1.9, height: 2.3 },
    equipment: [
      { shape: "tube", radius: 0.2, length: 0.04, at: [0, 0.02, 0.0], on: "hands", colour: "iron" },
    ],
    steps: [
      "Stand with your feet about hip width apart and squeeze a weight plate between your palms, with your fingers pointing forward and the plate held at your chest.",
      "Keep squeezing the plate hard the whole time. That squeeze is what works your chest.",
      "Press the plate straight out in front of you until your arms are almost straight, keeping it at chest height.",
      "Bring it back to your chest under control, without letting up on the squeeze.",
      "Use a light plate: it is the squeeze, not the weight, that does the work.",
    ],
  };

  return demos;
}
