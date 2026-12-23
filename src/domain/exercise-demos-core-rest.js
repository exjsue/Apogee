// The last core demos that can be shown: sit-ups and crunches on a ball, a bench or a GHD, cable and landmine work, kettlebell windmills,
// suspension work, and neck work with a harness (John's batch, 2026-12-22). Like exercise-demos-core-more.js, each one is made from a
// parent demo with what defines the variation changed. exercise-demos.js hands in every demo built so far (`base`) and its building
// blocks, and adds what this returns to DEMOS. The form is in DECISIONS.md, "core demos, the rest".

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
// A copy of `a` with `b` laid over it, part by part. A function in `b` is given what it replaces; an array or a number replaces it.
const merge = (a, b) => {
  if (typeof b === "function") return b(a);
  if (!isObject(a) || !isObject(b)) return b;
  const out = { ...a };
  for (const [key, value] of Object.entries(b)) out[key] = merge(a[key], value);
  return out;
};

export function coreRestDemos(base, { both, dumbbell, longBar, tower, levers, landmine }) {
  const demos = {};
  const vary = (parent, changes) => merge(parent, changes);
  const steps = (parent, ...changes) => changes.reduce((list, [at, text]) => list.map((line, i) => (i === at ? text : line)), parent.steps);
  const mat = { shape: "box", size: [1.0, 0.02, 2.4], at: [0, 0.01, -0.35], colour: "pad" };
  // A stability ball: a barrel of five discs along x, so that it reads as a drum from the front.
  const ball = (centre, radius = 0.3, extra = {}) => {
    const [x, y, z] = centre, k = radius / 0.3;
    return [[0, 0.3], [0.17, 0.12], [-0.17, 0.12], [0.26, 0.06], [-0.26, 0.06]].map(([dx, long]) => ({
      shape: "tube", radius: Math.sqrt(Math.max(1e-4, radius * radius - (Math.abs(dx) * k) ** 2)) * 0.98, length: long * k, at: [x + dx * k, y, z], colour: "frame", ...extra }));
  };
  const CRUNCH = base.Crunches, SITUP = base["Sit-Up"], DECLINE = base["apogee-decline-sit-up"];

  // ---- crunch on a stability ball: the back is draped over the ball, so the curl starts from an arch and has a longer range ----
  demos.Exercise_Ball_Crunch = vary(CRUNCH, {
    rest: { pelvis: { at: [0, 0.31, -0.02], pitch: -78 }, spine: -8, chest: -8, neck: -4, head: -2, foot: { at: [0.2, 0.105, 0.5], turn: 10 }, knee: [0.1, 1, 0.3] },
    far: { pelvis: { at: [0, 0.31, -0.02], pitch: -78 }, spine: 10, chest: 14, neck: 12, head: 4 },
    time: { out: 1.6, back: 2.0 },
    equipment: [mat, ...ball([0, 0.26, -0.12], 0.26)],
    steps: [
      "Sit on a stability ball, walk your feet forward and lie back until the ball is under your lower back. Your feet are flat and hip width apart or wider. Put your fingertips lightly behind your head, with your elbows wide.",
      "Tighten your stomach and curl your ribs towards your hips, lifting your head and shoulder blades.",
      "Stop when your stomach is fully tight. Your hips and feet stay still, and the ball doesn't roll.",
      "Lower slowly, under control, and let your back arch back over the ball.",
      "The ball lets you go further back than the floor does. Go only as far as your stomach, not your lower back, can control. A wider stance makes it steadier.",
    ],
  });

  // ---- decline oblique crunch: the decline crunch with a turn of the ribs ----
  const crossBody = base["Cross-Body_Crunch"];
  demos.Decline_Oblique_Crunch = vary(base.Decline_Crunch, {
    rest: { twist: { pelvis: [0, 0], spine: [0, 0], chest: [0, 0], neck: [0, 0] } },
    far: { twist: { pelvis: [0, 0], spine: [6, 0], chest: [28, 8], neck: [0, 5] } },
    steps: [
      "Lie on a decline bench and hook your feet under the pads, with your knees bent. Put your fingertips lightly behind your head, with your elbows wide.",
      "Tighten your stomach, curl your ribs up and turn so that one shoulder moves towards the opposite knee.",
      "Turn from your middle: your elbow doesn't have to reach your knee, and your hands don't pull on your head.",
      "Lower slowly, under control, then do the other side. Do all your reps on one side first if you prefer.",
      "Keep your lower back on the bench and your hips still.",
    ],
  });
  Object.assign(demos.Decline_Oblique_Crunch.rest, { hand: { ...crossBody.rest.hand }, elbow: [...crossBody.rest.elbow], grip: crossBody.rest.grip });

  // ---- cable crunches: the same cable and tower as the kneeling Cable Crunch ----
  const CC = base.Cable_Crunch;
  const standingCrunch = vary(CC, {
    rest: { foot: { at: [0.14, 0.105, -0.1], turn: 6, pitch: 0 }, knee: [0, 0, 1], pelvis: { at: [0, 0.98, -0.1], pitch: 16 }, spine: 6, chest: 6, neck: -2, head: 0,
      hand: { at: [0.17, 1.675, 0.1], bar: [0, 1, 0], palm: [-1, 0, 0], free: true }, elbow: [0.6, -1, 0.3] },
    far: { pelvis: { at: [0, 0.98, -0.12], pitch: 20 }, spine: 24, chest: 24, neck: 12, head: 6, hand: { at: [0.17, 1.19, 0.37], bar: [0, 1, 0], palm: [-1, 0, 0], free: true } },
    arc: { hand: [0.17, 1.4, -0.1] },
    equipment: (list) => list.filter((part) => !(part.shape === "box" && part.size[1] === 0.06 && part.at[1] === 0.03)),
    steps: [
      "Attach a rope to a high pulley. Stand facing the machine, a step or two back, with your feet hip width apart and your knees slightly bent, and hold the rope against your forehead with both hands.",
      "Lean forward a little from the hips, so that the cable has a line to pull along, and keep your hips in the same place from now on.",
      "Tighten your stomach and curl your ribs down towards your hips, bringing the rope down in front of you. The curl comes from your spine, not from your arms or your hips swinging back.",
      "Pause when your stomach is fully tight, then let your ribs rise slowly, under control, until you are back at the start.",
      "Your hands stay beside your head the whole time. If they move, or your hips go back, use less weight.",
    ],
  });
  demos.Standing_Rope_Crunch = standingCrunch;

  // Hands at the sides of the head, in the head's frame, so that they turn with it.
  const atHead = { at: [0.112, 1.86, -0.05], bar: [0, 0, 1], palm: [-1, 0, 0], frame: "head", free: true };
  // The hands turn with the head, so the cable and its bar follow what both hands hold instead of the pose's hand positions.
  const heldCable = (list) => list.map((part) => (part.shape === "cable" ? { ...part, held: true } : part.shape === "tube" && part.on === "hands" ? { ...part, on: "held" } : part));
  const obliqueTwist = {
    rest: { twist: { pelvis: [0, 0], spine: [0, 0], chest: [0, 0], neck: [0, 0] }, hand: atHead, elbow: [1, 0, 0.15], grip: 0.25 },
    far: { twist: { pelvis: [0, 0], spine: [4, 0], chest: [22, 6], neck: [0, 4] }, hand: atHead },
    equipment: heldCable(CC.equipment),
  };
  demos["apogee-cable-oblique-crunch"] = vary(CC, {
    ...obliqueTwist,
    steps: [
      "Attach a rope to a high pulley. Kneel facing the machine, a step or two back, sit your hips back over your heels and hold the rope at the sides of your head with both hands.",
      "Tighten your stomach and curl your ribs down towards your hips, and as you go turn so that one elbow moves towards the opposite knee.",
      "Turn from your middle: your hips stay square and still, and your hands stay beside your head.",
      "Come back up slowly, under control, then do the other side. Do all your reps on one side first if you prefer.",
      "Keep the weight light enough that your arms never pull the cable down for you.",
    ],
  });
  demos.Kneeling_Cable_Crunch_With_Alternating_Oblique_Twists = vary(CC, {
    rest: { twist: { pelvis: [0, 0], spine: [-4, 0], chest: [-30, 0], neck: [0, 0] }, spine: 24, chest: 26, neck: 12, head: 6, pelvis: { at: [0, 0.57, 0], pitch: 22 }, hand: atHead, elbow: [1, 0, 0.15], grip: 0.25 },
    far: { twist: { pelvis: [0, 0], spine: [4, 0], chest: [30, 0], neck: [0, 0] }, spine: 24, chest: 26, neck: 12, head: 6, pelvis: { at: [0, 0.57, 0], pitch: 22 }, hand: atHead },
    arc: undefined,
    equipment: heldCable(CC.equipment),
    alternates: true,
    steps: [
      "Attach a rope to a high pulley. Kneel facing the machine, a step or two back, sit your hips back over your heels and hold the rope at the sides of your head with both hands.",
      "Curl your ribs down towards your hips, in front of you, as in a normal cable crunch, and stay there.",
      "From there, turn your ribs to one side, so that one elbow moves towards the opposite knee, then through the middle to the other side. Your hips stay square.",
      "Turn slowly and keep your ribs curled down the whole time. If you rise up between turns, the weight is too heavy.",
      "Come back up under control when you have finished all your turns.",
    ],
  });

  // ---- a stability ball: the pull-in and the pike, hands on the floor and shins on the ball ----
  // ---- a cable machine at the side, chest high or higher ----
  const TOWER = 1.05, DEEP = 0.6;
  const sideRig = (pulley, z = DEEP) => {
    const PUL = [TOWER - 0.09, pulley, z];
    return [
      { shape: "tube", radius: 0.014, length: 0.24, on: "held", colour: "steel" },
      { shape: "cable", radius: 0.006, from: PUL, held: true, on: "hands", colour: "steel" },
      { shape: "tube", radius: 0.045, length: 0.03, at: PUL, colour: "steel" },
      { shape: "box", size: [0.08, 2.35, 0.1], at: [TOWER, 1.175, z], colour: "frame" },
      { shape: "box", size: [0.4, 0.05, 0.6], at: [TOWER + 0.1, 0.025, z], colour: "frame" },
      ...[0.1, 0.32].map((x) => ({ shape: "tube", radius: 0.009, length: 2.25, at: [TOWER + x, 1.15, z], turn: 90, colour: "steel" })),
      { shape: "box", size: [0.34, 0.06, 0.1], at: [TOWER + 0.18, 2.32, z], colour: "frame" },
      ...Array.from({ length: 5 }, (_, i) => ({ shape: "box", size: [0.28, 0.045, 0.12], at: [TOWER + 0.21, 0.3 + i * 0.05, z], on: "stack", colour: "iron" })),
      ...Array.from({ length: 4 }, (_, i) => ({ shape: "box", size: [0.28, 0.045, 0.12], at: [TOWER + 0.21, 0.075 + i * 0.05, z], colour: "iron" })),
    ];
  };

  // Cable Russian twist: sitting, leaning back, a handle in both hands and a cable at the side. The ribs turn from the machine to away from it.
  const RT = base.Russian_Twist;
  demos.Cable_Russian_Twists = vary(RT, {
    rest: { twist: { pelvis: [-4, 0], spine: [-6, 0], chest: [-30, 0], neck: [-4, 0] }, hand: { at: [0.035, 1.32, 0.36], bar: [0, 1, 0.2], palm: [-1, 0, 0], frame: "chest" } },
    far: { twist: { pelvis: [4, 0], spine: [6, 0], chest: [30, 0], neck: [4, 0] } },
    alternates: false,
    time: { out: 2.0, back: 2.0 },
    equipment: (list) => [...list, ...sideRig(0.75, 0.3).filter((part) => part.on !== "held" || true)],
    steps: [
      "Set a cable at the height of your lower ribs. Sit on the floor side on to the machine, with your knees bent and your heels on the floor, and lean back until your stomach is working. Hold the handle in both hands in front of your chest.",
      "Keep your arms in front of you and turn your ribs and shoulders towards the machine until the handle is over your near knee.",
      "Turn through the middle to the other side, as far as you can without your hips moving. The cable pulls you back, and your arms don't pull on it.",
      "Take your time on the way back towards the machine: the pull is strongest there.",
      "Do all your reps one way, then switch sides. Keep your chest up and your back straight, not rounded.",
    ],
  });
  // The cable runs from `far` to the hands in `sideRig`, so the part of `sideRig` that was already in `list` is not repeated.

  // Pallof press with rotation: the press, and then a turn of the ribs away from the machine, with the arms out.
  const PAL = base.Pallof_Press;
  const palHand = { bar: [0, 1, 0], palm: [-1, 0, 0], free: true, frame: "chest" };
  demos.Pallof_Press_With_Rotation = vary(PAL, {
    rest: { hand: { at: [0.04, 1.4, 0.52], ...palHand }, elbow: [0.4, -1, 0], twist: { pelvis: [0, 0], spine: [0, 0], chest: [0, 0], neck: [0, 0] } },
    far: { hand: { at: [0.04, 1.4, 0.52], ...palHand }, elbow: [0.4, -1, 0], twist: { pelvis: [-8, 0], spine: [-6, 0], chest: [-26, 0], neck: [-4, 0] } },
    time: { out: 1.8, back: 1.8 },
    steps: [
      "Set a cable at chest height and stand side on to the machine, a few steps away, with your feet hip width apart and your knees slightly bent. Hold the handle at your chest with both hands.",
      "Press the handle straight out in front of you, until your arms are straight, and stand tall: the cable tries to turn you towards the machine.",
      "Keeping your arms out, turn your ribs slowly away from the machine, as far as you can without your hips going with them.",
      "Turn back through the middle, under control, then bring your hands back to your chest.",
      "Do all your reps on one side, then switch. Use less weight than a plain Pallof press.",
    ],
  });
  demos.Pallof_Press_With_Rotation.equipment = [{ shape: "tube", radius: 0.014, length: 0.14, on: "hands", colour: "steel" }, ...PAL.equipment.filter((part) => part.shape !== "tube" || part.on !== "hands")];

  // ---- high-pulley side bend: the cable pulls the hand up, the body bends away from the machine ----
  const SB = base.Dumbbell_Side_Bend;
  demos["One-Arm_High-Pulley_Cable_Side_Bends"] = vary(SB, {
    rest: SB.far, far: SB.rest,
    lowers: false,
    equipment: [
      { shape: "tube", radius: 0.016, length: 0.12, on: "hand", colour: "steel", only: "l" },
      { shape: "cable", radius: 0.006, from: [0.75, 2.2, 0], on: "hands", side: 1, colour: "steel" },
      { shape: "tube", radius: 0.045, length: 0.03, at: [0.75, 2.2, 0], turn: 90, colour: "steel" },
      { shape: "box", size: [0.08, 2.35, 0.1], at: [0.95, 1.175, 0], colour: "frame" },
      { shape: "box", size: [0.5, 0.05, 0.4], at: [0.9, 0.025, 0], colour: "frame" },
      { shape: "box", size: [0.4, 0.07, 0.1], at: [0.8, 2.3, 0], colour: "frame" },
    ],
    steps: [
      "Set the cable at its highest point and stand side on to the machine, a step away, with your feet hip width apart. Hold the handle in the hand nearest the machine, with your arm at your side.",
      "Start with your body bent a little towards the machine, so that the weight is lifted a little.",
      "Bend sideways away from the machine, keeping your hips still, until your body is straight or slightly past it.",
      "Come back slowly, under control, until you are bent towards the machine again.",
      "Don't lean forward or back, and don't twist. Keep your free hand on your hip.",
    ],
  });

  // ---- oblique crunch on the floor: the cross-body crunch with the feet flat and still ----
  demos["Oblique_Crunches_-_On_The_Floor"] = vary(crossBody, {
    rest: { foot: { at: [0.13, 0.105, 0.5], turn: 10 }, knee: [0.1, 1, 0.3] },
    far: { other: { foot: { at: [0.13, 0.105, 0.5], turn: 10 }, knee: [0.1, 1, 0.3] } },
    steps: [
      "Lie on your back with your knees bent and your feet flat on the floor. Put your fingertips lightly behind your head, with your elbows wide.",
      "Tighten your stomach, curl your ribs up and turn so that one shoulder moves towards the opposite hip.",
      "Your feet stay on the floor, and you turn from your middle, not by pulling on your head. Your elbow doesn't have to touch anything.",
      "Lower slowly, under control, then do the other side. Do all your reps on one side first if you prefer.",
      "Keep your lower back on the floor.",
    ],
  });

  // ---- decline reverse crunch: head up the slope, hands on the top of the bench, the hips curl up the way the knees come in ----
  const RC = base.Reverse_Crunch;
  const slope = 20;
  demos.Decline_Reverse_Crunch = vary(RC, {
    rest: {
      pelvis: { at: [0, 0.59, 0], pitch: -68 }, hand: { at: [0.2, 0.96, -0.92], bar: [-1, 0, 0], palm: [0, 1, 0], free: true }, elbow: [0.5, 0.6, -0.4], grip: 0.4,
      foot: { at: [0.1, 0.98, 0.5], turn: 4 }, knee: [0.1, 1, -0.2],
    },
    far: { pelvis: { at: [0, 0.71, -0.02], pitch: -90 }, spine: 18, chest: 8, foot: { at: [0.1, 1.2, 0.14], turn: 4 }, knee: [0.1, 1, -0.5] },
    stance: "lying",
    equipment: [
      { shape: "box", size: [0.3, 0.07, 1.4], at: [0, 0.59, -0.35], pitch: slope, colour: "pad" },
      { shape: "box", size: [0.07, 0.05, 1.5], at: [0, 0.53, -0.35], pitch: slope, colour: "frame" },
      { shape: "box", size: [0.06, 0.3, 0.06], at: [0, 0.15, 0.34], colour: "frame" },
      { shape: "box", size: [0.06, 0.7, 0.06], at: [0, 0.35, -1.0], colour: "frame" },
      { shape: "box", size: [0.46, 0.04, 0.07], at: [0, 0.02, 0.34], colour: "frame" },
      { shape: "box", size: [0.46, 0.04, 0.07], at: [0, 0.02, -1.0], colour: "frame" },
      { shape: "tube", radius: 0.014, ends: [[0.2, 0.9, -1.0], [0.2, 1.0, -1.0]], colour: "steel" },
      { shape: "tube", radius: 0.014, ends: [[-0.2, 0.9, -1.0], [-0.2, 1.0, -1.0]], colour: "steel" },
    ],
    steps: [
      "Lie on a decline bench with your head at the high end, and hold the top of the bench or the handles behind your head. Bring your knees up over your hips.",
      "Tighten your stomach and curl your hips up off the bench, bringing your knees towards your chest. The lift is small: your tailbone comes up, and your legs don't swing.",
      "Stop when your lower back is just off the bench. Don't kick your legs up.",
      "Lower slowly, taking longer than on the way up, until your hips are down and your knees are back over them.",
      "A small decline is enough. If you pull hard on the handles, make the slope smaller.",
    ],
  });

  // ---- sit-ups with something in the hands ----
  const handsAtChest = { at: [0.12, 1.4, 0.3], bar: [1, 0, 0], palm: [0, 0, 1], free: true, frame: "chest" };
  demos["Press_Sit-Up"] = vary(SITUP, {
    rest: { hand: handsAtChest, elbow: [0.5, -1, 0.1] },
    far: { hand: { at: [0.1, 2.0, 0.17], bar: [1, 0, 0], palm: [0, 0, 1], free: true, frame: "chest" }, elbow: [0.6, -0.4, 0.1] },
    via: [0, 0.1, 0.22],
    equipment: [mat, { shape: "tube", radius: 0.11, length: 0.06, on: "held", colour: "iron" }],
    time: { out: 2.0, back: 2.2 },
    steps: [
      "Lie on your back with your knees bent and your feet flat, held down by a partner or tucked under something heavy. Hold a light weight, such as a plate or a medicine ball, against your chest with both hands.",
      "Tighten your stomach and sit up, curling your head, shoulders and then your back off the floor, one section at a time.",
      "As you come up, press the weight straight up above your shoulders. Your arms are straight by the time you are sitting tall.",
      "Lower the weight to your chest first, then lie back down slowly, one section at a time.",
      "Use a light weight: your lower back and neck shouldn't strain. Don't throw the weight to get up.",
    ],
  });

  // A resistance band from a post behind the head to the hands, which hold it at the chest.
  demos["Weighted_Sit-Ups_-_With_Bands"] = vary(SITUP, {
    rest: { hand: handsAtChest, elbow: [0.5, -1, 0.1] },
    equipment: [
      mat,
      // a band from each hand over the shoulder, past the side of the head
      ...[1, -1].flatMap((side) => [
        { shape: "tube", radius: 0.012, ends: [[side * 0.08, 1.45, 0.15], [side * 0.15, 1.63, 0.03]], on: "chest", colour: "strap" },
        { shape: "cable", radius: 0.012, from: [side * 0.17, 0.3, -1.3], offset: [side * 0.15, 1.63, 0.03], on: "chest", colour: "strap" },
      ]),
      { shape: "box", size: [0.1, 0.6, 0.14], at: [0, 0.3, -1.4], colour: "frame" },
    ],
    steps: [
      "Anchor a resistance band low, on a post or heavy furniture behind your head. Lie on your back with your knees bent and your feet flat, held down by a partner or tucked under something heavy, and hold the band against your chest with both hands.",
      "Tighten your stomach and curl your head, shoulders and then your back up off the floor, one section at a time. The band pulls you back down.",
      "Sit up until your chest is above your hips, with your hands still at your chest. Don't pull on your neck.",
      "Lower back down slowly, one section at a time, until your back is on the floor again.",
      "The band is hardest at the top, where the sit-up is easiest. Pick one that you can control the whole way down.",
    ],
  });

  // ---- GHD sit-up: the hips on a pad, the feet hooked under rollers, the trunk going from below the hips to upright ----
  // After the Hammer Strength glute-ham bench photo (2026-12-22): a long thigh pad in two humps, a pair of ankle rollers above the feet and a foot plate below.
  const ghd = (padPitch = 0) => [
    { shape: "box", size: [0.4, 0.1, 0.24], at: [0, 0.78, 0.12], pitch: padPitch, colour: "pad" },
    { shape: "box", size: [0.4, 0.1, 0.24], at: [0, 0.78, 0.38], pitch: padPitch, colour: "pad" },
    { shape: "tube", radius: 0.05, length: 0.46, at: [0, 0.8, 0.96], turn: 90, colour: "pad" },
    { shape: "tube", radius: 0.05, length: 0.46, at: [0, 0.8, 1.06], turn: 90, colour: "pad" },
    { shape: "box", size: [0.46, 0.03, 0.3], at: [0, 0.6, 0.98], colour: "frame" },
    { shape: "box", size: [0.07, 0.8, 0.07], at: [0, 0.4, 0.25], colour: "frame" },
    { shape: "box", size: [0.07, 0.8, 0.07], at: [0, 0.4, 1.1], colour: "frame" },
    { shape: "box", size: [0.5, 0.05, 1.5], at: [0, 0.025, 0.55], colour: "frame" },
  ];
  const GHD_REST = { pelvis: { at: [0, 0.96, 0.05], pitch: -100 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
    hand: { at: [0.12, 1.4, 0.3], bar: [1, 0, 0], palm: [0, 0, 1], free: true, frame: "chest" }, elbow: [0.5, -1, 0.1], foot: { at: [0.12, 0.74, 0.9], turn: 0, pitch: 70 }, knee: [0.1, 1, 0] };
  const ghdSitUp = (angle) => ({
    rest: GHD_REST,
    far: { pelvis: { at: [0, 0.96, 0.05], pitch: -30 }, spine: 14, chest: 14, neck: 6, head: 2 },
    lowers: false,
    stance: "seated",
    effort: { chest: 1, neck: 1, head: 1 },
    time: { out: 1.8, back: 2.4 },
    view: { yaw: -85, tilt: 8, centre: [0, 0.9, 0.2], width: 2.8, height: 2.0 },
    equipment: ghd(angle),
    steps: [
      "Set the machine so that your hips are just off the end of the pad, and hook your feet under the foot rollers with your legs slightly bent. Cross your arms over your chest.",
      "Lean back until your trunk is level with your hips, no further, keeping your stomach tight and your lower back from sagging. Going below level is for later.",
      "Tighten your stomach and curl your head, shoulders and then your back up, one section at a time, until your chest is over your hips.",
      "Lower back down slowly, under control, to the same point, and no further.",
      "This is a long range, and your hip flexors work hard, especially on the way up. Start with your body weight, with a spotter if you are new to it, and build up with an ab mat sit-up first.",
    ],
  });
  demos["apogee-ghd-sit-up"] = ghdSitUp(0);

  // ---- lying cable crunch: the crunch with a rope from a low pulley behind the head, held at the forehead ----
  demos["apogee-lying-cable-crunch"] = vary(CRUNCH, {
    rest: { hand: { at: [0.112, 1.86, -0.05], bar: [0, 0, 1], palm: [-1, 0, 0], frame: "head", free: true }, elbow: [1, 0, 0.15], grip: 0.25 },
    equipment: [
      mat,
      { shape: "tube", radius: 0.016, length: 0.1, on: "hand", colour: "pad", rope: true },
      { shape: "cable", radius: 0.006, from: [0, 0.3, -1.2], over: [0, 2.16, -0.04], on: "hands", colour: "steel" },
      { shape: "tube", radius: 0.045, length: 0.03, at: [0, 0.3, -1.2], turn: 90, colour: "steel" },
      { shape: "box", size: [0.1, 0.6, 0.14], at: [0, 0.3, -1.3], colour: "frame" },
    ],
    steps: [
      "Set a rope on the low pulley of a cable machine. Lie on your back with your head towards the machine, your knees bent and your feet flat, and hold the rope against your forehead with both hands.",
      "Tighten your stomach and curl your ribs towards your hips, lifting your head and shoulder blades off the floor.",
      "Stop when your shoulder blades are off the floor and your lower back is still down. Your hands stay at your head and don't pull.",
      "Lower slowly, under control: the cable pulls you back, so don't let it drag you down.",
      "Use a weight that lets you keep your neck relaxed.",
    ],
  });

  return demos;
}
