// Demos whose movement turns the trunk or bends it to the side, and the ones that needed other new support of the figure
// (John's batch 2026-12-22): `twist`, `through`, `alternates`, `headFree`, hands placed on the head or the hips, things held
// in both hands together. exercise-demos.js explains them, passes in its building blocks and adds what this returns to DEMOS.
// The form of each one is researched first: Hypertrophy Evidence Reference, "Exercise form".

import { add, trunkOf, rotate, sub, JOINTS } from "./body-rig.js";

// Where the hand of an arm that hangs straight down is, for the side with x > 0 (`long`: how far below the shoulder).
const hanging = (pose, long, out = 0) => {
  const { chest } = trunkOf(pose);
  return add(add(rotate(chest.turn, sub(JOINTS.shoulder, chest.from)), chest.to), [out, -long, 0.05]);
};
// The ankle of a foot that stays on its toes, wherever it turns and however high its heel is.
const onToes = (toes, turn, pitch) => {
  const [a, b] = [turn * Math.PI / 180, pitch * Math.PI / 180], back = 0.2 * Math.cos(b) - 0.085 * Math.sin(b);
  return { at: [toes[0] - back * Math.sin(a), toes[1] + 0.085 * Math.cos(b) + 0.2 * Math.sin(b), toes[2] - back * Math.cos(a)], turn, pitch };
};
// An open hand resting on the side of the hips.
const ON_HIP = { hand: { at: [0.186, 1.07, 0.03], bar: [0, 0.85, 0.5], palm: [-1, 0, 0], frame: "pelvis" }, elbow: [1, 0.1, -0.7], grip: 0.25 };

export function twistDemos({ both, dumbbell }) {
  const mat = { shape: "box", size: [1.0, 0.02, 2.4], at: [0, 0.01, -0.1], colour: "pad" };

  // ---- Russian twist: seated, leaning back, the ribcage turns from side to side and the arms go with it ----
  const twisted = (way) => ({ pelvis: [6 * way, 0], spine: [6 * way, 0], chest: [34 * way, 0], neck: [4 * way, 0] });
  const russianTwist = {
    rest: {
      pelvis: { at: [0, 0.135, 0], pitch: -38 }, spine: 6, chest: 6, neck: 8, head: 4, shrug: 0, protract: 6, twist: twisted(1),
      hand: { at: [0.035, 1.32, 0.36], bar: [0, 1, 0.2], palm: [-1, 0, 0], frame: "chest" }, elbow: [0.7, -1, 0], grip: 0.6,
      foot: { at: [0.11, 0.125, 0.62], turn: 6 }, knee: [0.1, 1, 0.3],
    },
    far: { twist: twisted(-1) },
    alternates: true,
    stance: "seated",
    effort: { chest: 1, neck: 0, head: 0 },
    time: { out: 1.6, back: 1.6 },
    view: { yaw: -35, tilt: 14, centre: [0, 0.5, 0.1], width: 1.9, height: 1.5 },
    equipment: [mat],
    steps: [
      "Sit on the floor with your knees bent and your heels down. Lean back until you feel your stomach working, with your back long, not slumped.",
      "Clasp your hands in front of your chest, with your elbows bent.",
      "Turn your ribs and shoulders to one side, as far as you can without your hips rolling over. Your hands stay in front of your chest: they move because your chest turns.",
      "Turn back through the middle to the other side, slowly and without swinging.",
      "Keep the same lean the whole time, and keep breathing.",
      "To make it harder, hold a weight against your chest or lift your feet. If you lift them, don't let your legs swing.",
    ],
  };

  // ---- wood chop: side on to a high cable, the hips and the ribs turn away from it and take the arms along ----
  const TOWER = 1.05, DEEP = 0.6, PULLEY = [TOWER - 0.09, 2.2, DEEP];
  const grab = { bar: [-1, 0, 0], palm: [0, -0.4, 1], frame: "chest", free: true };
  const woodChop = {
    rest: {
      pelvis: { at: [0.03, 1.0, -0.02], pitch: 2 }, spine: 0, chest: -2, neck: -4, head: 0, shrug: 10, protract: 8,
      twist: { pelvis: [22, 0], spine: [4, 0], chest: [26, 0], neck: [6, 0] },
      hand: { at: [0.05, 1.7, 0.58], ...grab }, elbow: [0.6, -1, 0],
      foot: { at: [0.23, 0.105, -0.04], turn: 16, pitch: 0 }, knee: [0.2, 0, 1],
      other: { foot: { at: [0.23, 0.105, -0.04], turn: 8, pitch: 0 }, knee: [0.1, 0, 1] },
    },
    far: {
      pelvis: { at: [-0.05, 0.94, -0.04], pitch: 12 }, spine: 6, chest: 8, neck: -4, shrug: 0, protract: 10,
      twist: { pelvis: [-26, 0], spine: [-4, 0], chest: [-20, 0], neck: [0, 0] },
      hand: { at: [0.05, 1.05, 0.42], ...grab, palm: [0, -1, 0.3] }, elbow: [1, -0.2, -0.5],
      foot: onToes([0.289, 0.02, 0.133], -30, 26), knee: [-0.3, 0, 1],
      other: { knee: [0.35, 0, 1] },
    },
    arc: { hand: [0.05, 1.5, -0.03] }, // about the shoulders, on the ribcage: the arms stay long
    stance: "standing",
    effort: { spine: 1, chest: 1, neck: 0, head: 0, shrug: 0 },
    time: { out: 1.4, back: 2.0 },
    view: { yaw: -20, tilt: 8, centre: [0.3, 1.1, 0.15], width: 2.4, height: 2.8 },
    equipment: [
      { shape: "tube", radius: 0.014, length: 0.24, on: "held", colour: "steel" },
      { shape: "cable", radius: 0.006, from: PULLEY, held: true, on: "hands", colour: "steel" },
      { shape: "tube", radius: 0.045, length: 0.03, at: PULLEY, colour: "steel" },
      { shape: "box", size: [0.08, 2.35, 0.1], at: [TOWER, 1.175, DEEP], colour: "frame" },
      { shape: "box", size: [0.4, 0.05, 0.6], at: [TOWER + 0.1, 0.025, DEEP], colour: "frame" },
      ...[0.1, 0.32].map((x) => ({ shape: "tube", radius: 0.009, length: 2.25, at: [TOWER + x, 1.15, DEEP], turn: 90, colour: "steel" })),
      { shape: "box", size: [0.34, 0.06, 0.1], at: [TOWER + 0.18, 2.32, DEEP], colour: "frame" },
      ...Array.from({ length: 5 }, (_, i) => ({ shape: "box", size: [0.28, 0.045, 0.12], at: [TOWER + 0.21, 0.3 + i * 0.05, DEEP], on: "stack", colour: "iron" })),
      ...Array.from({ length: 4 }, (_, i) => ({ shape: "box", size: [0.28, 0.045, 0.12], at: [TOWER + 0.21, 0.075 + i * 0.05, DEEP], colour: "iron" })),
    ],
    steps: [
      "Set the pulley high. Stand side on to the machine, a step away, with your feet a little wider than your shoulders and your knees soft.",
      "Turn towards the pulley and hold the handle with both hands. Your arms are nearly straight and stay that way.",
      "Pull the handle down and across your body by turning your hips and your ribs together, until your hands are outside your far hip.",
      "Let the heel of the foot nearest the machine lift and turn, so that your hips can turn and your lower back doesn't have to.",
      "Let the handle go back up slowly, turning with it, until you face the pulley again.",
      "Do all your reps on one side, then switch. If your arms do the pulling, use less weight.",
    ],
  };

  // ---- side plank: on one forearm, the body in one line on its side ----
  const sidePlank = {
    rest: {
      pelvis: { at: [0, 0.44, -0.03], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0, twist: { pelvis: [0, 68], spine: [0, 0], chest: [0, 0], neck: [0, 0] },
      ...ON_HIP,
      foot: { at: [0.8, 0.115, 0.06], turn: 0, lean: -72 }, knee: [0, 0, 1],
      other: {
        hand: { at: [0.567, 0.02, 0.32], bar: [-1, 0, 0], palm: [0, -1, 0] }, elbow: [0.1, -1, -0.6], grip: 0, shrug: -4,
        foot: { at: [-0.8, 0.095, -0.1], turn: 0, lean: 78 }, knee: [0, 0, 1],
      },
    },
    far: { pelvis: { at: [0, 0.448, -0.03], pitch: 0 } },
    stance: "plank",
    effort: { spine: 0, chest: 0, neck: 0, head: 0 },
    time: { out: 2.0, back: 2.5 },
    view: { yaw: -14, tilt: 10, centre: [-0.05, 0.4, 0.05], width: 2.3, height: 1.3 },
    equipment: [{ shape: "box", size: [2.4, 0.02, 1.0], at: [0, 0.01, 0.05], colour: "pad" }],
    steps: [
      "Lie on your side with your legs straight. Put your elbow directly under your shoulder, with your forearm pointing forwards.",
      "Put your top foot on the floor just in front of the lower one, and your free hand on your hip.",
      "Lift your hips until your body is one straight line from your head to your feet.",
      "Push the floor away with your forearm, so that you don't sink into your shoulder. Your hips stay stacked, not rolling forwards or back.",
      "Breathe normally and hold. Stop when your hips start to sag, then do the other side.",
      "Too hard? Bend your knees and hold yourself up on your lower knee instead of your feet.",
    ],
  };

  // ---- side bend: one dumbbell, the trunk bends towards it and comes back up ----
  const STAND = { pelvis: { at: [0, 1.018, -0.03], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0 };
  const bent = { ...STAND, pelvis: { at: [-0.02, 1.016, -0.03], pitch: 0 }, twist: { pelvis: [0, -2], spine: [0, -15], chest: [0, -17], neck: [0, -3] } };
  const sideBend = {
    rest: {
      ...STAND, twist: { pelvis: [0, 0], spine: [0, 0], chest: [0, 2], neck: [0, 0] },
      hand: { at: hanging(STAND, 0.67, 0.09), bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [0.3, -0.2, -1],
      foot: { at: [0.15, 0.105, -0.052], turn: 10 }, knee: [0, 0, 1],
      other: { ...ON_HIP },
    },
    far: { pelvis: bent.pelvis, twist: bent.twist, hand: { at: hanging(bent, 0.68, 0.01) } },
    lowers: true,
    stance: "standing",
    effort: { neck: 0, head: 0, shrug: 1 },
    time: { out: 1.9, back: 1.4 },
    view: { yaw: -12, tilt: 6, centre: [0, 1.02, 0], width: 1.7, height: 2.3 },
    equipment: dumbbell.map((part) => ({ ...part, only: "l" })),
    steps: [
      "Stand tall with your feet about hip width apart, a dumbbell in one hand and your other hand on your hip.",
      "Bend straight to the side of the dumbbell, letting it travel straight down beside your leg, until you feel a stretch along the other side of your waist.",
      "Bend only sideways, as if you stood between two walls. Don't lean forwards or turn, and keep your hips where they are.",
      "Pull yourself back up with the side that was stretched, until you stand tall again.",
      "Use one dumbbell, not two: a second one balances the first and takes the work away. Do all your reps, then switch sides.",
    ],
  };

  // ---- bicycle crunch: one elbow towards the opposite knee, then the other ----
  const long = { foot: { at: [0.1, 0.31, 0.88], turn: 0, pitch: 40 }, knee: [0.05, 1, -0.2] };
  const drawn = { foot: { at: [0.1, 0.48, 0.17], turn: 0, pitch: 20 }, knee: [0.05, 1, -0.2] };
  const bicycleCrunch = {
    rest: {
      pelvis: { at: [0, 0.147, 0], pitch: -90 }, spine: 14, chest: 24, neck: 14, head: 6, shrug: 0, protract: 0, twist: { spine: [-6, 0], chest: [-32, -10], neck: [0, -7] }, // the lean keeps the head over the middle
      hand: { at: [0.112, 1.86, -0.05], bar: [-0.11, -0.95, -0.17], palm: [-0.85, 0, 0.53], frame: "head" }, elbow: [1, 0, 0.15], grip: 0.25,
      ...long, other: drawn,
    },
    far: { twist: { spine: [6, 0], chest: [32, 10], neck: [0, 7] }, ...drawn, other: long },
    alternates: true,
    stance: "lying",
    effort: { neck: 0, head: 0 },
    time: { out: 1.4, back: 1.4 },
    view: { yaw: -62, tilt: 16, centre: [0, 0.35, 0.1], width: 2.3, height: 1.4 },
    equipment: [mat],
    steps: [
      "Lie on your back with your lower back on the floor and your fingertips lightly beside your head. Lift your shoulder blades and both feet off the floor.",
      "Bring one knee in towards your chest while you straighten the other leg, held just off the floor.",
      "At the same time, turn your ribs so that your opposite shoulder moves towards that knee. Turn from your middle: your elbow stays wide and doesn't need to touch.",
      "Switch sides smoothly, as if you were pedalling slowly.",
      "Keep your lower back on the floor. If it lifts, hold your straight leg higher.",
      "Don't pull on your head, and don't rush: slow reps are harder and work better.",
    ],
  };

  // ---- neck curl: on a bench with the head past its end, a plate on the forehead ----
  const face = (out, up = 0) => add([0, 1.91 + up, 0.1], [0, 0.35 * out, 0.94 * out]);
  const neckCurl = {
    rest: {
      pelvis: { at: [0, 0.625, 0], pitch: -90 }, spine: -4, chest: -4, neck: -14, head: -10, shrug: -2, protract: 0,
      hand: { at: [0.13, 1.93, 0.16], bar: [0, 0, -1], palm: [-1, 0, 0], frame: "head" }, elbow: [0.8, -1, 0.3], grip: 0.5,
      foot: { at: [0.23, 0.105, 0.4], turn: 14 }, knee: [0.25, 1, 0.3],
    },
    far: { neck: 36, head: 16 },
    stance: "lying", headFree: true,
    effort: { neck: 0, head: 0 },
    time: { out: 1.6, back: 2.4 },
    view: { yaw: -128, tilt: 24, centre: [0, 0.6, -0.3], width: 2.0, height: 1.6 },
    equipment: [
      { shape: "tube", radius: 0.115, ends: [face(0.045), face(0.075)], on: "head", colour: "iron" },
      { shape: "tube", radius: 0.02, ends: [face(0.044), face(0.077)], on: "head", colour: "steel" },
      { shape: "tube", radius: 0.075, ends: [face(0.015), face(0.045)], on: "head", colour: "strap" },
      { shape: "box", size: [0.3, 0.07, 0.8], at: [0, 0.463, -0.17], colour: "pad" },
      { shape: "box", size: [0.07, 0.05, 0.7], at: [0, 0.4, -0.17], colour: "frame" },
      ...[0.1, -0.44].flatMap((z) => [
        { shape: "box", size: [0.06, 0.38, 0.06], at: [0, 0.2, z], colour: "frame" },
        { shape: "box", size: [0.46, 0.04, 0.07], at: [0, 0.02, z], colour: "frame" },
      ]),
    ],
    steps: [
      "Lie on your back on a flat bench with your shoulders at its end, so that your head is past it. Put your feet flat on the floor.",
      "Lay a folded towel on your forehead and hold a light plate on it with both hands. Start with the lightest plate you have, or with none.",
      "Let your head go back slowly until you feel a mild stretch along the front of your neck, and no further.",
      "Curl your chin towards your chest. Your shoulders stay on the bench: only your neck moves.",
      "Lower your head slowly, taking longer than on the way up. Your hands only keep the plate in place.",
      "Do more reps rather than more weight, and add weight in very small steps. Stop if you feel pain, dizziness or tingling.",
    ],
  };

  // ---- muscle-up: a pull-up that goes on over the bar and ends in a dip ----
  const BAR = 2.3;
  const muscleUp = {
    rest: {
      pelvis: { at: [0, BAR - 1.215, -0.05], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 12, protract: 0,
      hand: { at: [0.34, BAR, 0], bar: [-1, 0, 0], palm: [0, -0.35, 1] }, elbow: [0.6, -0.6, 0.2],
      foot: { at: [0.07, 0.3, -0.36], turn: 4, pitch: 25 }, knee: [0, 0, 1],
    },
    through: [
      [0.2, { pelvis: { at: [0, BAR - 0.92, -0.24], pitch: -10 }, elbow: [0.6, -1, 0], foot: { at: [0.07, BAR - 1.73, -0.36], turn: 4, pitch: 25 } }],
      [0.5, {
        pelvis: { at: [0, BAR - 0.4, -0.29], pitch: -10 }, spine: -2, chest: -5, neck: 8, head: 6, shrug: -6, protract: -4,
        hand: { at: [0.34, BAR, 0], bar: [-1, 0, 0], palm: [0, -0.55, 0.84] }, elbow: [0.45, -1, -0.5],
        foot: { at: [0.07, BAR - 1.22, -0.12], turn: 4, pitch: 25 },
      }],
      [0.78, {
        pelvis: { at: [0, BAR - 0.2, -0.38], pitch: 26 }, spine: 6, chest: 10, neck: -12, head: -8, shrug: 4, protract: 6,
        hand: { at: [0.34, BAR, 0], bar: [-1, 0, 0], palm: [0, -0.95, 0.3] }, elbow: [0.45, 0.4, -1],
        foot: { at: [0.07, BAR - 1.1, -0.5], turn: 4, pitch: 25 },
      }],
    ],
    far: {
      pelvis: { at: [0, BAR + 0.1, -0.17], pitch: 12 }, neck: -6, head: -2, shrug: -6,
      hand: { at: [0.34, BAR, 0], bar: [-1, 0, 0], palm: [0, -1, 0.05] }, elbow: [0.5, 0, -1],
      foot: { at: [0.07, BAR - 0.75, -0.32], turn: 4, pitch: 25 },
    },
    stance: "hanging",
    effort: { neck: 0, head: 0 },
    time: { out: 2.1, back: 3.0 },
    view: { yaw: -36, tilt: 4, centre: [0, 1.72, 0], width: 2.0, height: 3.7 },
    equipment: [
      { shape: "tube", radius: 0.017, length: 1.3, at: [0, BAR, 0], colour: "steel" },
      ...both({ shape: "box", size: [0.07, BAR + 0.05, 0.07], at: [0.68, BAR / 2 + 0.025, 0], colour: "frame" }),
      ...both({ shape: "box", size: [0.1, 0.04, 0.8], at: [0.68, 0.02, 0], colour: "frame" }),
    ],
    steps: [
      "Hold the bar a little wider than your shoulders, palms facing away, with the heels of your hands as far over the bar as you can (a false grip). Hang with your arms straight.",
      "Lean back a little and pull hard and fast, aiming the bar at your lower chest instead of your chin. The speed carries you over.",
      "As the bar reaches your chest, bring your chest forwards over it and turn your elbows up behind you. Both elbows go over together, never one at a time.",
      "Press down until your arms are straight and your hips are at the bar.",
      "Lower yourself slowly the same way: down to your chest, back under the bar, and to a full hang.",
      "Learn it once you can do about 12 clean pull-ups and deep dips. Until then, use a band, or do only the slow way down.",
    ],
  };

  // ---- Jefferson curl: standing on a box, the spine rolls down from the neck and back up, with a light bar ----
  const BOX = 0.3;
  const curled = (pitch, z, spine, chest, neck, head, down = 0) => ({ pelvis: { at: [0, 1.018 + BOX + down, z], pitch }, spine, chest, neck, head });
  const LEGS = 0.14; // the bar stays this far in front
  const rolled = (pose) => ({ ...pose, hand: { at: [0.24, 0, 0].map((x, i) => (i === 0 ? x : i === 1 ? hanging(pose, 0.66)[1] : LEGS)) } });
  const jeffersonCurl = {
    rest: {
      ...STAND, pelvis: { at: [0, 1.018 + BOX, -0.03], pitch: 0 },
      hand: { at: [0.24, 0.865 + BOX, 0.125], bar: [-1, 0, 0], palm: [0, 0, -1], free: true }, elbow: [0.3, -1, -0.3],
      foot: { at: [0.12, 0.105 + BOX, -0.052], turn: 6 }, knee: [0, 0, 1],
    },
    through: [
      [0.3, rolled(curled(2, -0.035, 6, 20, 26, 10))],
      [0.62, rolled(curled(24, -0.08, 22, 32, 30, 12))],
    ],
    far: rolled(curled(62, -0.12, 28, 34, 30, 12, -0.02)),
    lowers: true,
    stance: "standing", rides: true,
    effort: { neck: 0, head: 0 },
    time: { out: 3.2, back: 3.0 },
    view: { yaw: -80, tilt: 6, centre: [0, 1.15, 0.05], width: 2.1, height: 2.6 },
    equipment: [
      { shape: "tube", radius: 0.012, length: 1.3, on: "hands", colour: "steel" },
      ...both({ shape: "tube", radius: 0.1, length: 0.035, at: [0.55, 0, 0], on: "hands", colour: "iron" }),
      { shape: "box", size: [0.8, BOX, 0.42], at: [0, BOX / 2, 0], colour: "frame" },
    ],
    steps: [
      "Stand on a low, steady box with your feet hip width apart and your knees straight but not locked. Hold a very light bar in front of your thighs, or nothing at all.",
      "Tuck your chin and roll down slowly, one part of your spine at a time: your neck first, then your upper back, then your lower back. Your hips tip forwards last.",
      "Let your arms hang, with the bar close to your legs. Go only as far as is comfortable.",
      "Pause, then roll back up in the opposite order: your hips first, then your back from the bottom up, and your head last.",
      "Take about three seconds each way. Treat it as slow practice at moving your back, not as a lift to go heavy on.",
      "Start without weight. If that feels easy for a few weeks, add a little at a time.",
    ],
    warning: "This rounds your back under load on purpose. Start with no weight and stay very light. Skip it if you have back pain or a disc injury.",
  };

  return {
    Russian_Twist: russianTwist,
    Standing_Cable_Wood_Chop: woodChop,
    Side_Bridge: sidePlank,
    Dumbbell_Side_Bend: sideBend,
    Air_Bike: bicycleCrunch,
    Lying_Face_Up_Plate_Neck_Resistance: neckCurl,
    Muscle_Up: muscleUp,
    "apogee-jefferson-curl": jeffersonCurl,
  };
}
