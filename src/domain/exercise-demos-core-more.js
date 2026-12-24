// Demos for the rest of the core exercises: crunches, sit-ups, leg and knee raises, planks and other holds, rollouts, twists and
// rotations, side bends, anti-rotation work and neck work (John's batch, 2026-12-22). Each one is a parent demo
// (exercise-demos-torso.js, exercise-demos-twist.js) with what defines the variation changed: the range, the load, where it
// is held, the support. exercise-demos.js hands in the demos built so far (`base`) and its building blocks, and adds what this
// returns to DEMOS. The form is researched first: DECISIONS.md, "core demos". Rules for what a demo is: exercise-demos.js.

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
// A copy of `a` with `b` laid over it, part by part. A function in `b` is given what it replaces; an array or a number replaces it.
const merge = (a, b) => {
  if (typeof b === "function") return b(a);
  if (!isObject(a) || !isObject(b)) return b;
  const out = { ...a };
  for (const [key, value] of Object.entries(b)) out[key] = merge(a[key], value);
  return out;
};

export function coreMoreDemos(base, { both, dumbbell, longBar, tower, levers }) {
  const demos = {};
  const vary = (parent, changes) => merge(parent, changes);
  const steps = (parent, ...changes) => changes.reduce((list, [at, text]) => list.map((line, i) => (i === at ? text : line)), parent.steps);
  const bothEnds = (part) => [part, { ...part, ends: part.ends.map(([x, y, z]) => [-x, y, z]) }];
  const mat = { shape: "box", size: [1.0, 0.02, 2.4], at: [0, 0.01, -0.35], colour: "pad" };

  // ---- crunches and sit-ups on the floor ----
  const CRUNCH = base.Crunches, SITUP = base["Sit-Up"];
  // A plate or a ball held against the chest, flat on it.
  const plate = (radius = 0.11) => [{ shape: "tube", radius, length: 0.04, at: [0, 1.4, 0.2], turn: 90, pitch: 90, on: "chest", colour: "iron" }];

  demos["3_4_Sit-Up"] = vary(SITUP, {
    far: { pelvis: { pitch: -66 } },
    time: { out: 1.5, back: 1.8 },
    steps: steps(SITUP, [2, "Sit up only about three quarters of the way: stop when your chest is halfway to your knees and your lower back is still near the floor."],
      [4, "Because you stop short, your stomach keeps working the whole time and you never rest at the top. Don't swing your arms or throw your body up."]),
  });

  demos["Crunch_-_Hands_Overhead"] = vary(CRUNCH, {
    rest: { hand: { at: [0.12, 2.1, -0.02], bar: [-1, 0, 0], palm: [0, 0, 1], free: true, frame: "chest" }, elbow: [0, 1, 0] },
    steps: steps(CRUNCH, [1, "Reach your arms straight back past your ears, with your hands together or shoulder width apart."],
      [3, "Lower slowly, under control. Your arms stay by your ears and don't swing: the reach makes it harder, so use it only if you can keep your neck relaxed."]),
  });

  demos.Weighted_Crunches = vary(CRUNCH, {
    rest: { hand: { at: [0.1, 1.4, 0.16], bar: [1, 0, 0], palm: [0, 0, 1], free: true, frame: "chest" }, elbow: [0.5, -1, 0.1] },
    equipment: [mat, ...plate(0.1)],
    steps: steps(CRUNCH, [1, "Hold a weight flat against your chest with both hands, close to your body."],
      [3, "Lower slowly, under control. Keep the weight on your chest the whole time and don't pull on your neck."]),
  });

  // ---- a ball: a stability ball, or a small iron one ----
  const ball = (centre, radius = 0.3, extra = {}) => [{ shape: "ball", radius, at: centre, colour: "frame", ...extra }];

  // ---- reverse crunch: the knees come in over the hips and the hips curl up off the floor ----
  const FLOOR_HANDS = { hand: { at: [0.27, 0.056, 0.02], bar: [0, 0, 1], palm: [0, -1, 0], free: true }, elbow: [0.2, 0.2, -1], grip: 0.2 };
  const reverseCrunch = {
    rest: {
      pelvis: { at: [0, 0.14, 0], pitch: -90 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0, ...FLOOR_HANDS,
      foot: { at: [0.1, 0.6, 0.46], turn: 4 }, knee: [0.1, 1, -0.2],
    },
    far: { pelvis: { at: [0, 0.27, -0.02], pitch: -114 }, spine: 18, chest: 8, foot: { at: [0.1, 0.84, 0.16], turn: 4 }, knee: [0.1, 1, -0.5] },
    lowers: false,
    stance: "lying",
    effort: { chest: 0, neck: 0, head: 0 },
    time: { out: 1.5, back: 2.0 },
    view: { yaw: -85, tilt: 10, centre: [0, 0.4, 0.1], width: 2.4, height: 1.5 },
    equipment: [mat],
    steps: [
      "Lie on your back with your arms by your sides, palms down, and your knees bent over your hips so that your shins are level with the floor.",
      "Tighten your stomach and curl your hips up off the floor, bringing your knees towards your chest. The lift is small: your tailbone comes up, and your legs don't swing.",
      "Stop when your lower back is just off the floor. Don't kick your legs up or use momentum.",
      "Lower slowly, taking longer than on the way up, until your hips are down and your knees are back over them.",
      "Your hands stay on the floor and only keep you steady. If you pull on them, the movement is too hard: shorten the lift.",
    ],
  };
  demos.Reverse_Crunch = reverseCrunch;
  demos["Bent-Knee_Hip_Raise"] = vary(reverseCrunch, { steps: steps(reverseCrunch, [0, "Lie on your back with your arms by your sides, palms down, and your knees bent over your hips, so that your shins are level with the floor. Cross your ankles if you like."]) });

  // ---- tuck crunch: the ribs come down and the knees come up, so that they meet ----
  const tuck = {
    rest: {
      ...CRUNCH.rest, hand: { at: [0.1, 1.62, -0.06], bar: [-1, 0, 0], palm: [0, 0, 1], free: true, frame: "chest" }, elbow: [1, 0.1, -0.05],
      foot: { at: [0.1, 0.6, 0.46], turn: 4 }, knee: [0.1, 1, -0.2],
    },
    far: { spine: 14, chest: 22, neck: 12, head: 4, pelvis: { at: [0, 0.2, -0.01], pitch: -100 }, foot: { at: [0.1, 0.8, 0.22], turn: 4 }, knee: [0.1, 1, -0.5] },
    lowers: false,
    stance: "seated",
    effort: { chest: 1, neck: 1, head: 1 },
    time: { out: 1.5, back: 2.0 },
    view: { yaw: -85, tilt: 10, centre: [0, 0.45, 0.1], width: 2.4, height: 1.6 },
    equipment: [mat],
    steps: [
      "Lie on your back with your knees bent over your hips, your shins level with the floor, and your fingertips lightly behind your head.",
      "Tighten your stomach and curl your ribs and your knees towards each other at the same time, lifting your shoulder blades and your hips off the floor.",
      "Stop when your knees are over your chest. Don't pull on your head or neck with your hands.",
      "Lower slowly, under control, until your shoulders are down and your shins are level again.",
    ],
  };
  demos.Tuck_Crunch = tuck;

  // ---- crunch with the legs up on a ball: the hips and knees stay at right angles, the back does the curl ----
  demos["Crunch_-_Legs_On_Exercise_Ball"] = vary(CRUNCH, {
    rest: { foot: { at: [0.1, 0.6, 0.5], turn: 4 }, knee: [0.1, 1, -0.2] },
    equipment: [mat, ...ball([0, 0.26, 0.42], 0.26)],
    steps: [
      "Lie on your back with your calves resting on a stability ball, your hips and knees both bent at right angles. Put your fingertips lightly behind your head, with your elbows wide.",
      "Tighten your stomach and curl your ribs towards your hips, lifting your head and shoulder blades off the floor.",
      "Stop when your shoulder blades are off the floor. Your lower back stays on the floor and your legs stay still on the ball.",
      "Lower slowly, under control. Don't pull on your head or neck with your hands.",
    ],
  });

  // ---- decline crunch: the bench tilts back so that the curl has to lift the ribs against gravity ----
  const DECLINE = base["apogee-decline-sit-up"];
  const declineCrunch = vary(DECLINE, {
    far: { pelvis: { at: [0, 0.78, 0], pitch: -110 }, spine: 14, chest: 26, neck: 14, head: 4 },
    time: { out: 1.5, back: 2.0 },
    steps: [
      "Lie on a decline bench and hook your feet under the pads, with your knees bent. Cross your arms over your chest.",
      "Tighten your stomach and curl your ribs towards your hips, lifting your head and shoulder blades off the bench.",
      "Stop when your shoulder blades are off the bench. Your lower back stays on the bench, and your hips don't lift.",
      "Lower slowly, under control, until your back is on the bench again.",
      "A small decline is enough. Steeper makes it harder, and it should still be your stomach, not your neck or your hip flexors, doing the work.",
    ],
  });
  demos.Decline_Crunch = declineCrunch;
  demos["apogee-decline-weighted-crunch"] = vary(declineCrunch, {
    rest: { hand: { at: [0.1, 1.4, 0.16], bar: [1, 0, 0], palm: [0, 0, 1], free: true, frame: "chest" }, elbow: [0.5, -1, 0.1], grip: undefined, other: undefined },
    equipment: (list) => [...list, ...plate(0.11)],
    steps: steps(declineCrunch, [0, "Lie on a decline bench and hook your feet under the pads, with your knees bent. Hold a weight plate flat against your chest with both hands."],
      [3, "Lower slowly, under control. The plate stays on your chest, and you don't swing it."]),
  });

  // ---- dumbbell crunch: a dumbbell held upright against the chest ----
  demos["apogee-dumbbell-crunch"] = vary(CRUNCH, {
    rest: { hand: { at: [0.06, 1.46, 0.14], bar: [1, 0, 0], palm: [0, 0, 1], free: true, frame: "chest" }, elbow: [0.5, -1, 0.1] },
    equipment: [mat,
      { shape: "tube", radius: 0.016, length: 0.2, at: [0, 1.4, 0.16], turn: 90, pitch: 90, on: "chest", colour: "steel" },
      { shape: "tube", radius: 0.07, length: 0.085, at: [0, 1.4, 0.26], turn: 90, pitch: 90, on: "chest", colour: "iron" }],
    steps: steps(CRUNCH, [1, "Hold one dumbbell upright against your chest with both hands cupped under its top plate, elbows in front."],
      [3, "Lower slowly, under control. Keep the dumbbell on your chest and don't pull on your neck."]),
  });

  // ---- cross-body crunch: one elbow comes towards the opposite knee, which is lifted to meet it ----
  const crossBody = {
    rest: {
      ...CRUNCH.rest, twist: { pelvis: [0, 0], spine: [0, 0], chest: [0, 0], neck: [0, 0] },
      hand: { at: [0.112, 1.86, -0.05], bar: [-0.11, -0.95, -0.17], palm: [-0.85, 0, 0.53], frame: "head" }, elbow: [1, 0, 0.15], grip: 0.25,
      foot: { at: [0.13, 0.105, 0.5], turn: 10 }, knee: [0.1, 1, 0.3],
    },
    far: {
      spine: 10, chest: 18, neck: 10, head: 3, twist: { pelvis: [0, 0], spine: [6, 0], chest: [26, 8], neck: [0, 5] },
      other: { foot: { at: [0.1, 0.5, 0.3], turn: 10 }, knee: [-0.2, 1, 0.3] },
    },
    lowers: false,
    stance: "seated",
    effort: { chest: 1, neck: 1, head: 1 },
    time: { out: 1.5, back: 2.0 },
    view: { yaw: -60, tilt: 16, centre: [0, 0.35, 0.15], width: 2.3, height: 1.5 },
    equipment: [mat],
    steps: [
      "Lie on your back with your knees bent and your feet flat on the floor. Put your fingertips lightly behind your head, with your elbows wide.",
      "Tighten your stomach, and at the same time lift one knee towards your chest and turn your ribs so that the opposite shoulder moves towards it.",
      "Turn from your middle: your elbow doesn't need to touch your knee, and your hands don't pull on your head.",
      "Lower back down under control, then do the other side. Do all your reps on one side first if you prefer.",
      "Keep your lower back on the floor.",
    ],
  };
  demos["Cross-Body_Crunch"] = crossBody;

  // ---- sit-up variations ----
  // Ab mat sit-up: a wedge under the lower back lets the trunk start below the hips' line, so the range is longer.
  demos["apogee-ab-mat-sit-up"] = vary(SITUP, {
    rest: { pelvis: { at: [0, 0.2, 0] }, spine: -4, chest: -4, neck: 4 },
    equipment: [mat, { shape: "box", size: [0.44, 0.05, 0.3], at: [0, 0.04, -0.22], pitch: 12, colour: "frame" }],
    time: { out: 1.9, back: 2.2 },
    steps: [
      "Lie back on an ab mat, with the thick part of the mat under your lower back and your knees bent. Your feet are flat and held down by a partner or tucked under something heavy. Cross your arms over your chest.",
      "Tighten your stomach and curl your head, shoulders and then your back up off the mat, one section at a time.",
      "Sit up until your chest is above your hips, without pulling on your neck.",
      "Lower back down slowly, one section at a time, until you are lying back over the mat again.",
      "The mat lets your back arch over it at the bottom, which makes the sit-up longer and harder. Go only as far back as is comfortable, and don't throw yourself up.",
    ],
  });

  // Frog sit-up: the soles of the feet together and the knees out to the sides.
  demos["Frog_Sit-Ups"] = vary(SITUP, {
    rest: { foot: { at: [0.04, 0.105, 0.4], turn: 60 }, knee: [1, 0.8, 0.1] },
    steps: [
      "Lie on your back with the soles of your feet together and your knees out to the sides, close to your body. Cross your arms over your chest.",
      "Tighten your stomach and curl your head, shoulders and then your back up off the floor, one section at a time.",
      "Sit up until your chest is above your hips, without pulling on your neck.",
      "Lower back down slowly, one section at a time, until your back is on the floor again.",
      "Keep the soles of your feet pressed together the whole time. Don't swing your arms or throw your body up.",
    ],
  });

  // V-up (and jackknife sit-up): the trunk and straight legs come up to meet over the hips, the hands reaching for the toes.
  const vUp = {
    rest: {
      pelvis: { at: [0, 0.14, 0], pitch: -90 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0, grip: 0.3,
      hand: { at: [0.12, 0.12, -1.0], bar: [-1, 0, 0], palm: [0, 1, 0.3], free: true }, elbow: [1, 0.2, 0],
      foot: { at: [0.1, 0.3, 0.86], turn: 4, pitch: 30 }, knee: [0, 1, 0],
    },
    far: {
      pelvis: { at: [0, 0.16, 0.0], pitch: -48 }, spine: 12, chest: 12, neck: 6, head: 2,
      hand: { at: [0.14, 0.64, 0.4], bar: [-1, 0, 0], palm: [0, 1, 0.3], free: true }, elbow: [0.4, 1, 0.2],
      foot: { at: [0.1, 0.78, 0.6], turn: 4, pitch: 30 }, knee: [0, 1, 0],
    },
    arc: { foot: [0.1, 0.14, 0], hand: [0.12, 0.25, -0.3] },
    lowers: false,
    stance: "seated",
    effort: { chest: 1, neck: 0, head: 0 },
    time: { out: 1.6, back: 2.2 },
    view: { yaw: -85, tilt: 8, centre: [0, 0.55, 0], width: 2.8, height: 1.8 },
    equipment: [mat],
    steps: [
      "Lie on your back with your legs straight and your arms stretched overhead along the floor.",
      "Tighten your stomach, then in one smooth movement lift your legs and your arms and chest, so that your hands reach for your toes at the top and your body makes a V.",
      "Keep your legs straight and balance on your tailbone for a moment.",
      "Lower slowly, with your arms and your legs coming down together, until you are lying flat again without letting your lower back arch.",
      "If your legs bend or you have to throw yourself up, do tuck-ups first, with your knees bent, and work towards the straight-leg version.",
    ],
  };
  demos["apogee-v-up"] = vUp;
  demos["Jackknife_Sit-Up"] = vUp;

  // ---- hanging: knee raises, pikes and weighted raises, all from a hang on the bar ----
  const HLR = base.Hanging_Leg_Raise, KR = base.Knee_Hip_Raise_On_Parallel_Bars;
  const hangRig = (d) => ({ ...d, arc: undefined });
  const hangKnee = (foot, extra = {}) => ({
    ...hangRig(HLR),
    far: { pelvis: { at: [0, 1.227, -0.03], pitch: -24 }, spine: 17, chest: 15, neck: 0, head: 0, foot: { at: foot, turn: 4 }, knee: [0, 1, 0.2], ...extra },
  });
  const hangingKneeRaise = {
    ...hangKnee([0.09, 0.8, 0.28]),
    steps: [
      "Hold a pull-up bar with your palms facing away and hang with your arms straight and your shoulders pulled down.",
      "Bend your knees and keep your legs together. Don't swing.",
      "Bring your knees up towards your chest, rolling your hips up and under at the top. This tilt of the hips, not just lifting the knees, is what works your stomach.",
      "Lower them slowly, without swinging, until you hang still again.",
      "Lifting straps are recommended, so your grip doesn't give out before your stomach does.",
    ],
  };
  demos["apogee-hanging-knee-raise"] = hangingKneeRaise;
  demos["apogee-weighted-hanging-leg-raise"] = vary(HLR, {
    equipment: (list) => [...list,
      { shape: "tube", radius: 0.016, length: 0.2, at: [0, 0.57, -0.31], on: "feet", colour: "steel" },
      ...both({ shape: "tube", radius: 0.07, length: 0.085, at: [0.115, 0.57, -0.31], on: "feet", colour: "iron" })],
    steps: steps(HLR, [1, "Hold a dumbbell between your feet, gripping it with your ankles or the inside of your feet. Keep your legs straight and together, and don't swing."],
      [4, "Start with only your bodyweight and add a weight when you can do about 12 raises without swinging. Lifting straps are recommended, so your grip doesn't give out before your stomach does."]),
  });
  demos["apogee-captains-chair-leg-raise"] = vary(KR, {
    far: { pelvis: { at: [0, 0.97, -0.1], pitch: -26 }, spine: 18, chest: 8, foot: { at: [0.1, 1.0, 0.78], turn: 4 }, knee: [0, 1, 0.3] },
    arc: { foot: [0.1, 0.97, -0.1] },
    steps: [
      "Stand on the foot rest of a captain's chair, rest your forearms on the pads and hold the handles, with your back against the back pad.",
      "Let your legs hang straight down, and press your shoulders down away from your ears.",
      "Raise your straight legs in front of you until they are about level with your hips, tilting your hips up slightly at the top.",
      "Lower them slowly and stop swinging. Keep your back against the pad throughout.",
      "If your legs swing or your lower back lifts off the pad, bend your knees and bring them up instead.",
    ],
  });
  demos["apogee-captains-chair-oblique-knee-raise"] = vary(KR, {
    rest: { twist: { pelvis: [0, 0], spine: [0, 0], chest: [0, 0], neck: [0, 0] } },
    far: { pelvis: { pitch: -20 }, twist: { pelvis: [0, -14], spine: [0, -6], chest: [0, -4], neck: [0, 0] }, foot: { at: [0.15, 0.78, 0.2] }, knee: [0.4, 1, 0.5] },
    steps: [
      "Stand on the foot rest of a captain's chair, rest your forearms on the pads and hold the handles, with your back against the back pad.",
      "Let your legs hang, and press your shoulders down away from your ears.",
      "Bring your knees up and a little to one side, towards your elbow, rolling your hips up and under at the top.",
      "Lower them slowly without swinging, and bring them up to the other side next time. Keep your back against the pad throughout.",
      "If your lower back lifts off the pad, bring your knees up less far.",
    ],
  });
  // Hanging alternating knee raises: one knee comes up while the other leg hangs, then they swap.
  const upKnee = { foot: { at: [0.09, 0.8, 0.28], turn: 4 }, knee: [0, 1, 0.2] }, downKnee = { foot: { at: [0.09, 0.55, -0.2], turn: 4 }, knee: [0, 0, 1] };
  demos["Wind_Sprints"] = {
    ...hangRig(HLR),
    rest: { ...HLR.rest, pelvis: { at: [0, 1.22, -0.03], pitch: -14 }, spine: 8, chest: 6, ...upKnee, other: downKnee },
    far: { ...downKnee, other: upKnee },
    time: { out: 1.2, back: 1.2 },
    steps: [
      "Hold a pull-up bar with your palms facing away and hang with your arms straight and your shoulders pulled down.",
      "Bring one knee up towards your chest, rolling your hips up and under, while the other leg hangs.",
      "Lower it and bring the other knee up straight away, as if running in the air. Keep your upper body still: don't let your body swing.",
      "Go at a steady pace you can control. If you swing, slow down.",
      "Lifting straps are recommended, so your grip doesn't give out before your stomach does.",
    ],
  };
  demos["apogee-hanging-oblique-knee-raise"] = {
    ...hangKnee([0.12, 0.8, 0.26], { twist: { pelvis: [-8, 0], spine: [5, 0], chest: [3, 0], neck: [0, 0] }, knee: [0.4, 1, 0.4] }),
    steps: [
      "Hold a pull-up bar with your palms facing away and hang with your arms straight and your shoulders pulled down.",
      "Bend your knees and bring them up and across towards one elbow, rolling your hips up and under and tilting them to that side.",
      "Lower them slowly without swinging, and bring them to the other side next time.",
      "Lifting straps are recommended, so your grip doesn't give out before your stomach does.",
    ],
  };
  demos["apogee-hanging-oblique-knee-raise"].rest = { ...HLR.rest, twist: { pelvis: [0, 0], spine: [0, 0], chest: [0, 0], neck: [0, 0] } };

  // ---- lying and seated leg work ----
  const LLR = base.Flat_Bench_Lying_Leg_Raise;
  const noArc = (d) => ({ ...d, arc: undefined });
  demos["Flat_Bench_Leg_Pull-In"] = {
    ...noArc(LLR),
    rest: { ...LLR.rest, foot: { at: [0.1, 0.72, 0.85], turn: 4 }, knee: [0, 1, 0] },
    far: { pelvis: { at: [0, 0.68, 0.0], pitch: -108 }, spine: 14, chest: 6, foot: { at: [0.1, 1.0, 0.24], turn: 4 }, knee: [0.1, 1, -0.4] },
    steps: [
      "Lie on a flat bench with your hips near the end, your legs out straight and just off the bench. Hold the bench behind your head or beside your hips.",
      "Tighten your stomach and pull your knees in towards your chest, curling your hips up off the bench as they come.",
      "Pause, then straighten your legs again slowly, keeping them off the bench and your lower back flat.",
      "Don't let your legs swing, and don't let your lower back arch when they go out. If it does, don't straighten them as far.",
    ],
  };
  const benchSeat = [
    { shape: "box", size: [0.3, 0.07, 0.9], at: [0, 0.463, -0.35], colour: "pad" },
    { shape: "box", size: [0.07, 0.42, 0.07], at: [0, 0.21, -0.3], colour: "frame" },
    { shape: "box", size: [0.46, 0.04, 0.07], at: [0, 0.02, -0.3], colour: "frame" },
    { shape: "box", size: [0.07, 0.05, 0.8], at: [0, 0.045, -0.5], colour: "frame" },
  ];
  const seatedBody = (pitch, spine) => ({ pelvis: { at: [0, 0.62, 0], pitch }, spine, chest: spine, neck: 0, head: 0, shrug: 0, protract: 0 });
  const pullIn = {
    rest: {
      ...seatedBody(-26, 2),
      hand: { at: [0.17, 0.5, 0.0], bar: [0, 0, 1], palm: [0, -1, 0], free: true }, elbow: [0.2, 0.1, -1], grip: 0.3,
      foot: { at: [0.1, 0.5, 0.88], turn: 4 }, knee: [0, 1, 0],
    },
    far: { ...seatedBody(-38, 6), foot: { at: [0.1, 0.75, 0.3], turn: 4 }, knee: [0.1, 1, -0.2] },
    lowers: false,
    stance: "seated",
    effort: { chest: 0, neck: 0, head: 0 },
    time: { out: 1.5, back: 2.0 },
    view: { yaw: -75, tilt: 10, centre: [0, 0.7, 0.2], width: 2.6, height: 1.9 },
    equipment: benchSeat,
    steps: [
      "Sit at the end of a flat bench and lean back about 30 degrees, holding the sides of the bench by your hips. Stretch your legs out, a little off the ground.",
      "Tighten your stomach and pull your knees in towards your chest as you lean back a little further.",
      "Pause, then straighten your legs again slowly, without letting your feet touch the floor.",
      "Keep your back straight and your chest up, and don't let your legs swing. This is hard on the hip flexors: stop short of fatigue that makes you jerk.",
    ],
  };
  demos["Seated_Flat_Bench_Leg_Pull-In"] = pullIn;
  demos["Seated_Leg_Tucks"] = pullIn;

  // flutter kicks and scissor kicks: the straight legs move a short way up and down (or across), one over the other
  const flutterBody = { pelvis: { at: [0, 0.14, 0], pitch: -90 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0, hand: { at: [0.12, 0.056, 0.1], bar: [-1, 0, 0], palm: [0, -1, 0], free: true }, elbow: [0.2, 0.2, -1], grip: 0.2 };
  const kickUp = { foot: { at: [0.1, 0.46, 0.82], turn: 4, pitch: 30 }, knee: [0, 1, 0] }, kickDown = { foot: { at: [0.1, 0.22, 0.88], turn: 4, pitch: 30 }, knee: [0, 1, 0] };
  const flutter = {
    rest: { ...flutterBody, ...kickUp, other: kickDown },
    far: { ...kickDown, other: kickUp },
    lowers: false,
    stance: "lying",
    effort: { chest: 0, neck: 0, head: 0 },
    time: { out: 0.7, back: 0.7 },
    view: { yaw: -85, tilt: 10, centre: [0, 0.4, 0.2], width: 2.8, height: 1.4 },
    equipment: [mat],
    steps: [
      "Lie on your back with your legs straight and your hands under your hips, palms down, to support your lower back.",
      "Tighten your stomach, press your lower back into the floor and lift both heels a few inches off the ground.",
      "Kick your legs up and down in short, quick steps, one rising as the other falls, like swimming.",
      "Keep your lower back on the floor the whole time. If it arches, lift your legs higher or bend your knees.",
      "Breathe steadily and keep your neck relaxed.",
    ],
  };
  demos.Flutter_Kicks = flutter;
  demos["apogee-flutter-kicks-lying-on-back"] = flutter;
  const scissorA = { foot: { at: [0.1, 0.46, 0.84], turn: 4, pitch: 30 }, knee: [0, 1, 0] }, scissorB = { foot: { at: [-0.12, 0.3, 0.88], turn: 4, pitch: 30 }, knee: [0, 1, 0] };
  demos.Scissor_Kick = {
    ...flutter,
    rest: { ...flutterBody, ...scissorA, other: { foot: { at: [0.12, 0.3, 0.88], turn: 4, pitch: 30 }, knee: [0, 1, 0] } },
    far: { ...scissorB, other: { foot: { at: [-0.1, 0.46, 0.84], turn: 4, pitch: 30 }, knee: [0, 1, 0] } },
    steps: [
      "Lie on your back with your legs straight and your hands under your hips, palms down, to support your lower back.",
      "Tighten your stomach, press your lower back into the floor and lift both legs a few inches off the ground.",
      "Cross your legs over each other like scissors, one on top and then the other, in a short, controlled movement.",
      "Keep your lower back on the floor the whole time. If it arches, lift your legs higher or bend your knees.",
    ],
  };

  // lying windshield wiper: the legs point straight up and the hips roll them from side to side
  const wiper = (side, spread = 0.36) => ({
    pelvis: { at: [0, 0.14, 0], pitch: -90 }, twist: { pelvis: [0, side * 28], spine: [0, -side * 14], chest: [0, -side * 14], neck: [0, 0] },
    foot: { at: [0.092 + side * spread, 0.14 + 0.7, 0], turn: 4 }, knee: [0, 0, 1],
    other: { foot: { at: [0.092 - side * spread, 0.14 + 0.7, 0], turn: 4 }, knee: [0, 0, 1] },
  });
  demos["apogee-lying-windshield-wiper"] = {
    rest: { spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0, hand: { at: [0.68, 0.075, -0.5], bar: [0, 0, 1], palm: [0, -1, 0], free: true }, elbow: [1, 0.2, -0.2], grip: 0.2, ...wiper(1) },
    far: wiper(-1),
    alternates: false,
    lowers: false,
    stance: "lying",
    effort: { chest: 0, neck: 0, head: 0 },
    time: { out: 1.8, back: 1.8 },
    view: { yaw: -170, tilt: 30, centre: [0, 0.5, 0.2], width: 2.6, height: 2.0 },
    equipment: [mat],
    steps: [
      "Lie on your back with your arms straight out to your sides, palms down. Lift your straight legs until they point at the ceiling.",
      "Keeping your legs together and straight, lower them to one side, towards the floor, by turning your hips. Your shoulders stay on the floor.",
      "Stop just short of the floor, then bring them up through the middle and over to the other side.",
      "Keep your legs straight. If that is too hard, bend your knees, or lower them less far.",
      "Take your time. Quick swings use momentum instead of your stomach.",
    ],
  };

  // ---- planks and holds ----
  const PLANK = base.Plank, ROLL = base.Ab_Roller;
  demos["apogee-weighted-plank"] = vary(PLANK, {
    equipment: (list) => [...list, { shape: "tube", radius: 0.2, length: 0.04, at: [0, 1.36, -0.17], turn: 90, pitch: 90, on: "chest", colour: "iron" }],
    steps: [
      "Get into a forearm plank, with your elbows directly under your shoulders and your forearms pointing straight ahead. Have a partner lay a weight plate on your upper back, between your shoulder blades, or use a weighted vest.",
      "Make one straight line from your head to your heels. Tighten your stomach and buttocks, so your hips don't sag or rise.",
      "Push the floor away with your forearms so your shoulder blades spread, and look at a spot on the floor just ahead of your hands.",
      "Breathe normally and hold the position. Stop when your hips start to sag, rather than holding a bad position for longer.",
      "Add weight in small steps, and only once you can hold the plain plank with good form for about a minute.",
    ],
  });
  demos["apogee-long-lever-plank"] = vary(PLANK, {
    rest: { hand: { at: [0.17, 0.02, 1.12] }, elbow: [0.2, -1, -0.3] },
    steps: [
      "Lie face down, then lift your body onto your forearms and toes, with your elbows about a hand's length ahead of your shoulders and your forearms pointing straight ahead.",
      "Make one straight line from your head to your heels. Tighten your stomach and buttocks, so your hips don't sag or rise.",
      "Because your elbows are ahead of your shoulders, your stomach has to work much harder to keep your body from sagging. Push the floor away with your forearms.",
      "Breathe normally and hold. Stop when your hips start to sag, rather than holding a bad position for longer.",
    ],
  });

  // high plank with a shoulder tap: one hand lifts to touch the opposite shoulder, then goes back down
  const HIGH = {
    pelvis: { at: [0, 0.5, 0.045], pitch: 74 }, spine: 0, chest: 0, neck: -6, head: -4, shrug: 0, protract: 10,
    foot: { at: [0.1, 0.242, -0.83], pitch: 60 }, knee: [0, -1, 0.2],
  };
  const DOWN = { grip: 0.01, hand: { at: [0.19, 0.021, 0.56], bar: [-1, 0, 0], palm: [0, -1, 0] }, elbow: [1, -0.1, -0.3] };
  const TAP = { grip: 0.01, hand: { at: [-0.13, 0.6, 0.66], bar: [0, 0.35, 0.9], palm: [-0.7, 0.6, -0.3] }, elbow: [1, -0.6, 0.1] };
  const LIFT = { grip: 0.01, hand: { at: [0.07, 0.3, 0.72], bar: [-0.3, 0.95, 0.2], palm: [-0.72, -0.1, -0.68] }, elbow: [1, -0.4, -0.1] }; // on the way: thumb up, in front of the chest
  demos["apogee-plank-shoulder-tap"] = {
    // one hand taps while the other holds the body up, then they swap over the middle, where both are down
    rest: { ...HIGH, ...TAP, other: DOWN },
    through: [[0.24, { ...LIFT, other: DOWN }], [0.5, { ...DOWN, other: DOWN }], [0.76, { ...DOWN, other: LIFT }]],
    far: { ...HIGH, ...DOWN, other: TAP },
    alternates: true,
    lowers: false,
    stance: "plank",
    effort: { spine: -1, chest: -1, neck: 1, head: 1 },
    time: { out: 1.8, back: 1.8 },
    view: { yaw: -45, tilt: 14, centre: [0, 0.4, 0], width: 2.6, height: 1.4 },
    equipment: [{ shape: "box", size: [0.9, 0.02, 2.6], at: [0, 0.01, -0.15], colour: "pad" }],
    steps: [
      "Start in a high plank: hands directly under your shoulders, arms straight, and your body in one line from your head to your heels. Spread your feet a little wider than your hips to stay steady.",
      "Tighten your stomach and buttocks, then lift one hand and tap the opposite shoulder, while your hips stay level and don't rock.",
      "Put the hand back down under your shoulder and tap with the other hand. Alternate sides.",
      "Keep your hips as still as you can. If they sway from side to side, widen your feet or slow down.",
    ],
  };

  // body saw: forearm plank with the feet on sliders, the body rocking forward and back about the forearms
  const sawPose = (dz) => ({ pelvis: { at: [0, 0.33, 0.085 + dz], pitch: 84 }, foot: { at: [0.1, 0.242, -0.83 + dz], pitch: 60 }, knee: [0, -1, 0.2] });
  demos["apogee-body-saw"] = vary(PLANK, {
    rest: sawPose(-0.06),
    far: sawPose(0.1),
    time: { out: 1.8, back: 1.8 },
    equipment: (list) => [...list, ...both({ shape: "box", size: [0.1, 0.02, 0.24], at: [0.11, 0.03, -0.9], on: "feet", colour: "frame" })],
    steps: [
      "Get into a forearm plank with your feet on furniture sliders, a towel on a smooth floor, or a pair of gliding discs.",
      "Make one straight line from your head to your heels, with your stomach and buttocks tight.",
      "Shift your whole body forward by sliding your feet, so that your shoulders move past your elbows, then pull yourself back again. The movement is small, as if you were being sawed back and forth.",
      "Your forearms and hips stay where they are: only your feet slide. Keep your lower back from sagging as you slide forward.",
      "Start with a short slide and make it longer over time.",
    ],
  });

  // hollow body hold and hollow rock
  const HOLLOW = (rock) => ({
    pelvis: { at: [0, 0.16, 0], pitch: -90 + rock }, spine: 6, chest: 8, neck: 4, head: 0, shrug: 0, protract: 0,
    hand: { at: [0.1, 2.08, -0.02], bar: [-1, 0, 0], palm: [0, 0, 1], free: true, frame: "chest" }, elbow: [0, 1, 0],
    foot: { at: [0.1, 0.3 + rock * 0.02, 0.88], turn: 4, pitch: 30 }, knee: [0, 1, 0],
  });
  const hollowHold = {
    rest: HOLLOW(0),
    far: { spine: 8, chest: 10 },
    stance: "seated",
    effort: { chest: 0, neck: 0, head: 0 },
    time: { out: 2.0, back: 2.5 },
    view: { yaw: -85, tilt: 10, centre: [0, 0.45, 0.1], width: 2.8, height: 1.4 },
    equipment: [mat],
    steps: [
      "Lie on your back with your arms stretched overhead and your legs together and straight.",
      "Press your lower back into the floor and tighten your stomach, then lift your shoulders and your straight legs a few inches off the floor, so that your body makes a shallow curve like a banana.",
      "Keep your arms by your ears and your lower back pressed down. If it lifts, raise your legs a little higher, or bend your knees.",
      "Breathe normally and hold. Stop when your lower back lifts, rather than holding a bad position for longer.",
    ],
  };
  demos["apogee-hollow-body-hold"] = hollowHold;
  demos["apogee-hollow-rock"] = {
    ...hollowHold,
    rest: HOLLOW(-5),
    far: { ...HOLLOW(7), spine: 6, chest: 8, hand: { at: [0.1, 2.08, -0.02], bar: [-1, 0, 0], palm: [0, 0, 1], free: true, frame: "chest" }, foot: { at: [0.1, 0.5, 0.82], turn: 4, pitch: 30 } },
    time: { out: 1.2, back: 1.2 },
    steps: [
      "Lie on your back in a hollow body hold: arms overhead, legs straight, shoulders and legs a few inches off the floor, lower back pressed down.",
      "Keeping that same banana shape, rock back until your shoulders are close to the floor, then rock forward until your legs are close to the floor.",
      "Rock from your lower back and your tailbone, not by bending your knees or swinging your arms. The shape of your body stays the same.",
      "Keep your lower back pressed into the floor. If you lose the curve, make the rock smaller.",
    ],
  };

  // L-sit: hands on parallettes, arms straight, legs straight out in front, held level
  demos["apogee-l-sit"] = {
    rest: {
      pelvis: { at: [0, 0.32, 0], pitch: 0 }, spine: -2, chest: -4, neck: 0, head: 0, shrug: -14, protract: 0, grip: 0.6,
      hand: { at: [0.2, 0.17, 0.0], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.2, 0, -1],
      foot: { at: [0.1, 0.33, 0.9], turn: 4, pitch: 20 }, knee: [0, 1, 0],
    },
    far: { pelvis: { at: [0, 0.335, 0], pitch: 0 }, foot: { at: [0.1, 0.35, 0.9] } },
    stance: "plank",
    effort: { spine: 0, chest: 0, neck: 0, head: 0 },
    time: { out: 2.0, back: 2.5 },
    view: { yaw: -65, tilt: 10, centre: [0, 0.45, 0.35], width: 2.6, height: 1.6 },
    equipment: [mat, ...both({ shape: "box", size: [0.04, 0.17, 0.4], at: [0.2, 0.085, 0.0], colour: "frame" }), ...both({ shape: "tube", radius: 0.015, length: 0.4, at: [0.2, 0.17, 0.0], pitch: 90, colour: "steel" })],
    steps: [
      "Put your hands on the floor or parallettes beside your hips, with your fingers pointing forward and your arms straight.",
      "Push down hard through your hands, so that your shoulders are pushed down away from your ears and your hips lift off the floor.",
      "Lift your straight legs until they are level with your hips, with your toes pointed, and hold your body in an L.",
      "Keep your arms straight and your chest up. Breathe normally and hold. Stop when your legs drop or your shoulders shrug up.",
      "Too hard? Hold with your knees bent, or with one leg out at a time.",
    ],
  };

  // ---- rollouts: kneeling, the hands on a barbell or a ball instead of a wheel ----
  const rollHand = (y, z) => ({ at: [0.2, y, z], bar: [1, 0, 0], palm: [0, 0, -1], free: true });
  const barbellRoll = {
    ...ROLL,
    rest: { ...ROLL.rest, hand: rollHand(0.15, 0.58) },
    far: { ...ROLL.far, hand: rollHand(0.15, 1.52) },
    equipment: [ROLL.equipment[0],
      { shape: "tube", radius: 0.014, length: 1.5, on: "hands", colour: "steel" },
      ...both({ shape: "tube", radius: 0.15, length: 0.04, at: [0.6, 0, 0], on: "hands", colour: "iron" }),
      ...both({ shape: "tube", radius: 0.12, length: 0.04, at: [0.65, 0, 0], on: "hands", colour: "iron" })],
    steps: [
      "Load a barbell with a small round plate on each end, so that it rolls, and kneel on a soft pad behind it. Hold the bar with your hands about shoulder width apart, directly under your shoulders. Round your back slightly and tuck your hips under, so your stomach is tight.",
      "Roll the bar slowly forward, keeping your arms straight, while your hips and shoulders move forward together.",
      "Go only as far as you can with your stomach tight and your lower back flat. Don't let your hips sag or your lower back arch.",
      "Pull the bar back towards your knees by tightening your stomach, tucking your hips under as you come back.",
      "A barbell rolls more heavily than an ab wheel and is harder to control. Start with a short range, for example rolling out only to a wall, and build up.",
    ],
  };
  demos["Barbell_Ab_Rollout_-_On_Knees"] = barbellRoll;

  const ballCentre = (y) => ball([0, y, 0], 0.27, { on: "hands" });
  demos["apogee-stability-ball-rollout"] = {
    ...ROLL,
    rest: { ...ROLL.rest, pelvis: { at: [0, 0.529, 0.1], pitch: 62 }, hand: { at: [0.12, 0.5, 0.46], bar: [1, 0, 0], palm: [0, -1, 0], free: true }, elbow: [0.3, -1, -0.4], grip: 0.2 },
    far: { ...ROLL.far, neck: -34, head: -16, pelvis: { at: [0, 0.34, 0.45], pitch: 80 }, hand: { at: [0.12, 0.5, 1.12], bar: [1, 0, 0], palm: [0, -1, 0], free: true } },
    via: undefined, arc: undefined,
    equipment: [ROLL.equipment[0], ...ballCentre(-0.25)],
    steps: [
      "Kneel on a soft pad in front of a stability ball and rest your forearms on it, with your elbows bent. Round your back slightly and tuck your hips under, so your stomach is tight.",
      "Roll the ball slowly forward by straightening your arms, while your hips and shoulders move forward together.",
      "Stop when your body is in a long, nearly straight line, before your lower back starts to arch. Your hips don't sag.",
      "Pull the ball back towards you by tightening your stomach, tucking your hips under as you come back.",
      "The ball moves around, which makes it harder than a wheel. Start with a short roll.",
    ],
  };

  // ---- dead bug and bird dog: one arm and the opposite leg go out while the trunk stays still ----
  const bugHand = () => ({ at: [0.24, 0.66, -0.5], bar: [1, 0, 0], palm: [0, 0, 1], free: true });
  const bugUp = { hand: bugHand(), elbow: [1, 0.2, 0] }, bugKnees = { foot: { at: [0.1, 0.6, 0.46], turn: 4 }, knee: [0.1, 1, -0.2] };
  demos.Dead_Bug = {
    rest: { pelvis: { at: [0, 0.14, 0], pitch: -90 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0, grip: 0.3, ...bugUp, ...bugKnees, other: { ...bugUp, ...bugKnees } },
    far: {
      hand: { at: [0.24, 0.27, -1.05], bar: [1, 0, 0], palm: [0, 1, 0], free: true }, elbow: [1, 0.2, 0],
      other: { ...bugUp, foot: { at: [0.1, 0.3, 0.88], turn: 4, pitch: 30 }, knee: [0.1, 1, -0.2] },
    },
    lowers: false,
    stance: "lying",
    effort: { chest: 0, neck: 0, head: 0 },
    time: { out: 1.8, back: 2.0 },
    view: { yaw: -70, tilt: 16, centre: [0, 0.4, 0.1], width: 2.6, height: 1.6 },
    equipment: [mat],
    steps: [
      "Lie on your back with your arms straight up above your shoulders and your knees bent over your hips, so that your shins are level with the floor.",
      "Press your lower back into the floor and tighten your stomach. Keep it pressed there for the whole exercise.",
      "Slowly lower one arm back past your ear and straighten the opposite leg, until both are just above the floor.",
      "Bring them back to the start, then do the other side. If your lower back arches, don't go as far.",
      "Move slowly and keep breathing. Your ribs and your hips don't move.",
    ],
  };
  const quad = { pelvis: { at: [0, 0.55, 0], pitch: 88 }, spine: 0, chest: 0, neck: -4, head: -2, shrug: 0, protract: 6, grip: 0.01, knee: [0.1, -1, 0.3] };
  const quadHand = { at: [0.19, 0.075, 0.5], bar: [-1, 0, 0], palm: [0, -1, 0], free: true }, quadFoot = { at: [0.12, 0.2, -0.41], turn: 0, pitch: 80 };
  demos["apogee-bird-dog"] = {
    rest: { ...quad, hand: quadHand, elbow: [1, 0, -0.1], foot: quadFoot, other: { hand: quadHand, elbow: [1, 0, -0.1], foot: quadFoot, knee: [0.1, -1, 0.3] } },
    far: {
      grip: 0.3, hand: { at: [0.19, 0.6, 1.04], bar: [0, 1, 0], palm: [-1, 0, 0], free: true }, elbow: [1, 0, -0.1],
      other: { hand: quadHand, elbow: [1, 0, -0.1], foot: { at: [0.1, 0.56, -0.88], turn: 0, pitch: 40 }, knee: [0.1, -1, 0.3] },
    },
    lowers: false,
    stance: "plank",
    effort: { spine: 0, chest: 0, neck: 0, head: 0 },
    time: { out: 2.0, back: 2.2 },
    view: { yaw: -60, tilt: 14, centre: [0, 0.4, 0.2], width: 2.8, height: 1.5 },
    equipment: [{ shape: "box", size: [0.9, 0.02, 2.6], at: [0, 0.01, -0.15], colour: "pad" }],
    steps: [
      "Start on your hands and knees, with your hands under your shoulders and your knees under your hips. Your back is flat, like a table, and your neck is long.",
      "Tighten your stomach, then slowly reach one arm forward and the opposite leg straight back, until both are level with your body.",
      "Look at the floor, and keep your hips and shoulders level: don't let your hips rotate or your lower back arch.",
      "Hold for a moment, bring them back, then do the other side.",
      "Move slowly. If you wobble, lift only the leg or only the arm.",
    ],
  };

  // ---- twists: the Russian twist with a weight, and the seated twist with a bar ----
  const RT = base.Russian_Twist;
  // A ball or a plate held in front of the chest, in the chest's own frame so that it turns with the ribs. The hands are on its sides.
  const heldWeight = (parts) => ({
    rest: { hand: { at: [0.115, 1.32, 0.36], bar: [0, 1, 0.2], palm: [-1, 0, 0], frame: "chest" } },
    equipment: (list) => [...list, ...parts],
  });
  const ballOnChest = ball([0, 1.32, 0.36], 0.11, { on: "chest", colour: "iron" });
  demos["apogee-weighted-russian-twist"] = vary(RT, {
    ...heldWeight(ballOnChest),
    steps: [
      "Sit on the floor with your knees bent and your heels down. Lean back until you feel your stomach working, with your back long, not slumped.",
      "Hold a weight in front of your chest, a medicine ball or a plate, with both hands on its sides and your elbows bent.",
      "Turn your ribs and shoulders to one side, as far as you can without your hips rolling over. The weight stays in front of your chest: it moves because your chest turns, not because your arms swing it.",
      "Turn back through the middle to the other side, slowly and without swinging.",
      "Keep the same lean the whole time, and keep breathing. Lift your feet only when you can do this with good form on the floor.",
    ],
  });
  demos["Plate_Twist"] = vary(RT, {
    ...heldWeight([{ shape: "tube", radius: 0.15, length: 0.04, at: [0, 1.32, 0.36], turn: 90, pitch: 90, on: "chest", colour: "iron" }]),
    steps: [
      "Sit on a bench or on the floor with your knees bent and your feet flat. Lean back a little, with your back long, not slumped.",
      "Hold a weight plate in front of your chest with both hands on its sides and your elbows bent.",
      "Turn your ribs and shoulders to one side, as far as you can without your hips rolling over. The plate stays in front of your chest: it moves because your chest turns.",
      "Turn back through the middle to the other side, slowly and without swinging.",
      "Keep your back long and keep breathing. Start with a light plate.",
    ],
  });
  demos["Seated_Barbell_Twist"] = {
    rest: {
      pelvis: { at: [0, 0.62, 0], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 4, protract: 0,
      twist: { pelvis: [0, 0], spine: [4, 0], chest: [28, 0], neck: [4, 0] },
      hand: { at: [0.5, 1.56, -0.12], bar: [1, 0, 0], palm: [0, 0, 1], free: true, frame: "chest" }, elbow: [0.3, -1, -0.3],
      foot: { at: [0.17, 0.105, 0.4], turn: 10 }, knee: [0.15, 1, 0.4],
    },
    far: { twist: { pelvis: [0, 0], spine: [-4, 0], chest: [-28, 0], neck: [-4, 0] } },
    alternates: true,
    stance: "seated",
    effort: { chest: 1, neck: 0, head: 0 },
    time: { out: 1.8, back: 1.8 },
    view: { yaw: -30, tilt: 22, centre: [0, 1.1, 0], width: 1.9, height: 2.3 },
    equipment: [
      { shape: "tube", radius: 0.014, length: 1.55, at: [0, 1.56, -0.12], on: "chest", colour: "steel" },
      ...both({ shape: "tube", radius: 0.12, length: 0.04, at: [0.68, 1.56, -0.12], on: "chest", colour: "iron" }),
      ...benchSeat,
    ],
    steps: [
      "Sit on a bench with your feet flat on the floor, hip width apart. Rest a light bar across your upper back, below your neck, and hold it wide with both hands.",
      "Sit tall with your chest up and your hips square to the bench.",
      "Turn your ribs and shoulders to one side as far as you comfortably can, without your hips turning. Your hands stay on the bar.",
      "Turn back through the middle to the other side, slowly and under control.",
      "Use a very light bar: this is a mobility and control exercise for your waist, not a heavy lift.",
    ],
  };
  demos["Seated_Barbell_Twist"].rest.hand.at = [0.5, 1.6, -0.12];

  // ---- cable and band chops ----
  const WC = base.Standing_Cable_Wood_Chop;
  const TOWER = 1.05, DEEP = 0.6;
  const chopRig = (pulley, anchor = "cable") => {
    const PUL = [TOWER - 0.09, pulley, DEEP];
    const rope = anchor === "cable"
      ? { shape: "cable", radius: 0.006, from: PUL, held: true, on: "hands", colour: "steel" }
      : { shape: "cable", radius: 0.01, from: PUL, held: true, on: "hands", colour: "strap" };
    return [
      { shape: "tube", radius: 0.014, length: 0.24, on: "held", colour: "steel" },
      rope,
      { shape: "tube", radius: 0.045, length: 0.03, at: PUL, colour: "steel" },
      { shape: "box", size: [0.08, 2.35, 0.1], at: [TOWER, 1.175, DEEP], colour: "frame" },
      { shape: "box", size: [0.4, 0.05, 0.6], at: [TOWER + 0.1, 0.025, DEEP], colour: "frame" },
      ...(anchor === "cable" ? [
        ...[0.1, 0.32].map((x) => ({ shape: "tube", radius: 0.009, length: 2.25, at: [TOWER + x, 1.15, DEEP], turn: 90, colour: "steel" })),
        { shape: "box", size: [0.34, 0.06, 0.1], at: [TOWER + 0.18, 2.32, DEEP], colour: "frame" },
        ...Array.from({ length: 5 }, (_, i) => ({ shape: "box", size: [0.28, 0.045, 0.12], at: [TOWER + 0.21, 0.3 + i * 0.05, DEEP], on: "stack", colour: "iron" })),
        ...Array.from({ length: 4 }, (_, i) => ({ shape: "box", size: [0.28, 0.045, 0.12], at: [TOWER + 0.21, 0.075 + i * 0.05, DEEP], colour: "iron" })),
      ] : []),
    ];
  };
  const chopSteps = (setup, move, end) => [
    setup,
    "Turn towards the machine and hold the handle with both hands. Your arms are nearly straight and stay that way.",
    move,
    "Let the heel of the foot nearest the machine lift and turn, so that your hips can turn and your lower back doesn't have to.",
    end,
    "Do all your reps on one side, then switch. If your arms do the pulling, use less weight.",
  ];
  const chopGrab = { bar: [-1, 0, 0], palm: [0, -0.4, 1], frame: "chest", free: true };
  demos["apogee-cable-wood-chop-horizontal"] = vary(WC, {
    rest: { hand: { at: [0.05, 1.42, 0.58], ...chopGrab } },
    far: { hand: { at: [0.05, 1.42, 0.5], ...chopGrab, palm: [0, -0.4, 1] }, elbow: [0.6, -1, -0.2], knee: [-0.2, 0, 1], pelvis: { at: [-0.04, 0.98, -0.03], pitch: 4 }, spine: 0, chest: 0, shrug: 4 },
    arc: { hand: [0.05, 1.5, -0.03] },
    equipment: chopRig(1.42),
    steps: chopSteps("Set the pulley at chest height. Stand side on to the machine, a step away, with your feet a little wider than your shoulders and your knees soft.",
      "Pull the handle across your body, at chest height, by turning your hips and your ribs together, until your hands are in front of your far shoulder.",
      "Let the handle go back slowly, turning with it, until you face the pulley again."),
  });
  demos["Standing_Cable_Lift"] = vary(WC, {
    rest: { hand: { at: [0.1, 1.12, 0.38], ...chopGrab } },
    far: { hand: { at: [0.1, 1.7, 0.42], ...chopGrab, bar: [-1, 0.5, 0], palm: [0, -0.2, 1] }, elbow: [0.6, -1, 0], knee: [-0.2, 0, 1], pelvis: { at: [-0.04, 1.0, -0.03], pitch: 2 }, spine: 0, chest: 0, shrug: 8 },
    arc: { hand: [0.05, 1.5, -0.03] },
    equipment: chopRig(0.3),
    steps: chopSteps("Set the pulley low. Stand side on to the machine, a step away, with your feet a little wider than your shoulders and your knees soft.",
      "Pull the handle up and across your body by turning your hips and your ribs together, until your hands are above your far shoulder.",
      "Let the handle go back down slowly, turning with it, until you face the pulley again."),
  });
  demos["apogee-band-wood-chop"] = vary(WC, {
    equipment: chopRig(2.2, "band"),
    steps: chopSteps("Anchor a resistance band high, on a post or a door anchor. Stand side on to it, a step away, with your feet a little wider than your shoulders and your knees soft.",
      "Pull the band down and across your body by turning your hips and your ribs together, until your hands are outside your far hip.",
      "Let the band go back up slowly, turning with it, until you face the anchor again."),
  });

  // ---- band Pallof press: the same anti-rotation press, with a band on a post instead of a cable ----
  const PAL = base.Pallof_Press;
  demos["apogee-band-pallof-press"] = vary(PAL, {
    equipment: [
      { shape: "tube", radius: 0.014, length: 0.14, on: "hands", colour: "steel" },
      { shape: "cable", radius: 0.01, from: [1.0, 1.35, 0.0], on: "hands", colour: "strap" },
      { shape: "box", size: [0.1, 2.3, 0.14], at: [1.0, 1.15, 0.0], colour: "frame" },
      { shape: "box", size: [0.14, 0.05, 0.3], at: [1.0, 0.025, 0.0], colour: "frame" },
    ],
    steps: steps(PAL, [0, "Anchor a resistance band at chest height, on a post or a door anchor, and stand sideways to it, a few steps away, with your feet shoulder width apart and your knees slightly bent. Hold the band with both hands at your chest."],
      [1, "Brace your stomach and stand tall. The band will try to turn you towards the anchor."]),
  });

  // ---- side bends: with a barbell, a ball in the hand, and the side plank with a hip dip ----
  const SB = base.Dumbbell_Side_Bend;
  demos["Weighted_Ball_Side_Bend"] = vary(SB, {
    equipment: ball([0, 0, 0], 0.11, { on: "hand", only: "l", shift: [0, -0.09, 0], colour: "iron" }),
    steps: steps(SB, [0, "Stand tall with your feet about hip width apart, a weighted ball (a medicine ball or a slam ball) in one hand, held at your side, and your other hand on your hip."],
      [4, "Use one ball, not two: a second one balances the first and takes the work away. Do all your reps, then switch sides."]),
  });
  const bentPose = { pelvis: { at: [-0.02, 1.016, -0.03], pitch: 0 }, twist: { pelvis: [0, -2], spine: [0, -15], chest: [0, -17], neck: [0, -3] } };
  demos["Barbell_Side_Bend"] = {
    rest: {
      pelvis: { at: [0, 1.018, -0.03], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      twist: { pelvis: [0, 0], spine: [0, 0], chest: [0, 2], neck: [0, 0] },
      hand: { at: [0.5, 1.6, -0.1], bar: [1, 0, 0], palm: [0, 0, 1], free: true, frame: "chest" }, elbow: [0.4, -1, -0.3],
      foot: { at: [0.15, 0.105, -0.052], turn: 10 }, knee: [0, 0, 1],
    },
    far: bentPose,
    lowers: true,
    stance: "standing",
    effort: { neck: 0, head: 0, shrug: 1 },
    time: { out: 1.9, back: 1.4 },
    view: { yaw: -12, tilt: 6, centre: [0, 1.1, 0], width: 1.9, height: 2.5 },
    equipment: [
      { shape: "tube", radius: 0.014, length: 1.55, at: [0, 1.6, -0.1], on: "chest", colour: "steel" },
      ...both({ shape: "tube", radius: 0.12, length: 0.04, at: [0.68, 1.6, -0.1], on: "chest", colour: "iron" }),
    ],
    steps: [
      "Stand tall with your feet about hip width apart and a light barbell across your upper back, below your neck, held wide with both hands.",
      "Bend straight to one side, as far as you comfortably can, until you feel a stretch along the other side of your waist.",
      "Bend only sideways, as if you stood between two walls. Don't lean forwards or turn, and keep your hips where they are.",
      "Pull yourself back up with the side that was stretched, until you stand tall again, then bend to the other side.",
      "Use a light bar and a short range: a heavy bar over your back loads your spine sideways, with little to gain.",
    ],
  };
  const SP = base.Side_Bridge;
  demos["apogee-side-plank-hip-dip"] = vary(SP, {
    far: { pelvis: { at: [0, 0.29, -0.03] }, twist: { pelvis: [0, 52] } },
    time: { out: 1.5, back: 1.5 },
    steps: [
      "Lie on your side with your legs straight. Put your elbow directly under your shoulder, with your forearm pointing forwards, and your top foot just in front of the lower one.",
      "Lift your hips until your body is one straight line from your head to your feet.",
      "Lower your hips towards the floor, a few inches, until you feel the side of your waist stretch, then raise them again above the start line.",
      "Push the floor away with your forearm, so that you don't sink into your shoulder. Don't roll your hips forwards or back.",
      "Do all your reps on one side, then switch. If it is too hard, bend your knees and use your lower knee as the pivot.",
    ],
  });

  // ---- cable crunches: the same kneeling crunch with a rope, a band, or standing ----
  const CC = base.Cable_Crunch;
  demos["Rope_Crunch"] = CC;
  demos["apogee-band-crunch"] = vary(CC, {
    equipment: (list) => list.map((part) => (part.shape === "cable" ? { ...part, colour: "strap", radius: 0.01 } : part)).filter((part) => !(part.shape === "box" && part.colour === "iron")),
    steps: steps(CC, [0, "Anchor a resistance band high, on a post or a door anchor, and kneel a little behind it on a soft pad, facing the anchor. Hold the band with both hands beside your head."],
      [4, "Don't pull with your arms and don't hinge from your hips. If your hips move, the band is too strong: step back or use a lighter one."]),
  });
  demos["apogee-machine-crunch-chest-pad"] = base.Ab_Crunch_Machine;

  // ---- neck work: plate extension face down, and the isometric holds ----
  const NC = base.Lying_Face_Up_Plate_Neck_Resistance;
  const faceBack = (out) => [0, 1.9, -0.1 - 0.05 * out];
  demos["Lying_Face_Down_Plate_Neck_Resistance"] = {
    rest: {
      pelvis: { at: [0, 0.575, 0], pitch: 90 }, spine: 2, chest: 2, neck: 32, head: 14, shrug: 0, protract: 0,
      hand: { at: [0.13, 1.93, -0.12], bar: [0, 0, 1], palm: [-1, 0, 0], frame: "head" }, elbow: [0.8, -1, -0.3], grip: 0.5,
      foot: { at: [0.1, 0.56, -0.86], turn: 0, pitch: 0 }, knee: [0, 1, 0.2],
    },
    far: { neck: -10, head: -8 },
    stance: "supported", headFree: true,
    effort: { neck: 0, head: 0 },
    time: { out: 1.6, back: 2.4 },
    view: { yaw: -128, tilt: 24, centre: [0, 0.6, 0.3], width: 2.0, height: 1.6 },
    equipment: [
      { shape: "tube", radius: 0.115, ends: [faceBack(0.075), faceBack(0.045)], on: "head", colour: "iron" },
      { shape: "tube", radius: 0.075, ends: [faceBack(0.015), faceBack(0.0)], on: "head", colour: "strap" },
      { shape: "box", size: [0.3, 0.07, 1.6], at: [0, 0.463, -0.33], colour: "pad" },
      { shape: "box", size: [0.07, 0.05, 1.5], at: [0, 0.4, -0.33], colour: "frame" },
      ...[0.38, -1.0].flatMap((z) => [
        { shape: "box", size: [0.06, 0.38, 0.06], at: [0, 0.2, z], colour: "frame" },
        { shape: "box", size: [0.46, 0.04, 0.07], at: [0, 0.02, z], colour: "frame" },
      ]),
    ],
    steps: [
      "Lie face down on a flat bench with your shoulders at its end, so that your head is past it. Let your feet rest on the floor behind you.",
      "Lay a folded towel on the back of your head and hold a light plate on it with both hands. Start with the lightest plate you have, or with none.",
      "Let your head drop slowly until your chin is near your chest and you feel a mild stretch along the back of your neck, and no further.",
      "Lift your head until your neck is in line with your back. Your shoulders stay on the bench: only your neck moves.",
      "Lower your head slowly, taking longer than on the way up. Your hands only keep the plate in place.",
      "Do more reps rather than more weight, and add weight in very small steps. Stop if you feel pain, dizziness or tingling.",
    ],
  };

  // isometric neck holds: a hand on the forehead or the side of the head, and the head pushes into it without moving
  const SIT = { pelvis: { at: [0, 0.6, 0], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0, foot: { at: [0.17, 0.105, 0.4], turn: 10 }, knee: [0.15, 1, 0.4] };
  const isoNeck = (rest, far, steps) => ({
    rest: { ...SIT, ...rest }, far,
    stance: "seated",
    effort: { neck: 1, head: 1 },
    time: { out: 1.2, back: 1.2 },
    view: { yaw: -20, tilt: 8, centre: [0, 1.35, 0], width: 1.3, height: 1.7 },
    equipment: benchSeat,
    steps,
  });
  const ISO_END = "Breathe normally. Take your hand away slowly, and stop if you feel pain, dizziness or tingling in your arm or hand.";
  demos["Isometric_Neck_Exercise_-_Front_And_Back"] = isoNeck(
    { hand: { at: [0.0, 1.94, 0.14], bar: [-1, 0, 0], palm: [0, 0, -1], free: true, frame: "head" }, elbow: [0.5, -1, 0.4], grip: 0.2, other: { hand: { at: [0.17, 0.62, 0.05], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.2, -1, -0.5] } },
    { neck: 2, head: 1 },
    ["Sit or stand tall, looking straight ahead. Put the palm of one hand flat on your forehead.",
      "Press your head forward into your hand, and your hand back against your head with equal force, so that your head doesn't move. Build up to about half of your effort over a second or two.",
      "Hold for 5 to 10 seconds, then relax. Then turn round and do the same with your hand on the back of your head, pressing your head back.",
      "Keep your chin level, your shoulders down, and your neck long. Don't jerk, and don't push as hard as you can.",
      ISO_END]);
  demos["Isometric_Neck_Exercise_-_Sides"] = isoNeck(
    { hand: { at: [0.15, 1.88, 0.0], bar: [0, 0, 1], palm: [-1, 0, 0], free: true, frame: "head" }, elbow: [1, -0.2, -0.3], grip: 0.2, other: { hand: { at: [0.17, 0.62, 0.05], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.2, -1, -0.5] } },
    { twist: { pelvis: [0, 0], spine: [0, 0], chest: [0, 0], neck: [0, 0], head: [0, 2] } },
    ["Sit or stand tall, looking straight ahead. Put the palm of one hand flat on the side of your head, just above your ear.",
      "Press your head sideways into your hand, and your hand against your head with equal force, so that your head doesn't move. Build up to about half of your effort over a second or two.",
      "Hold for 5 to 10 seconds, then relax. Then do the other side.",
      "Keep your head level and your shoulders down, and don't tilt your head towards your shoulder. Don't jerk, and don't push as hard as you can.",
      ISO_END]);
  demos["Isometric_Neck_Exercise_-_Sides"].rest.twist = { pelvis: [0, 0], spine: [0, 0], chest: [0, 0], neck: [0, 0], head: [0, 0] };

  return demos;
}
