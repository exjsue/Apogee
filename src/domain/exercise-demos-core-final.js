// The last core demos that can be shown (John's batch, 2026-12-22): cable and suspension work, a Bosu ball, neck work on a cable,
// kettlebell windmills, the stability ball pike and pull-in, landmine 180s and the side-lying moves. Like exercise-demos-core-last.js, each is
// made from a parent demo with what defines the variation changed. exercise-demos.js hands in every demo built so far (`base`) and its
// building blocks, and adds what this returns to DEMOS. The form is in DECISIONS.md, "core demos, the final ones".

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
// A copy of `a` with `b` laid over it, part by part. A function in `b` is given what it replaces; an array or a number replaces it.
const merge = (a, b) => {
  if (typeof b === "function") return b(a);
  if (!isObject(a) || !isObject(b)) return b;
  const out = { ...a };
  for (const [key, value] of Object.entries(b)) out[key] = merge(a[key], value);
  return out;
};

export function coreFinalDemos(base, { both, dumbbell, longBar, tower, levers, landmine }) {
  const demos = {};
  const vary = (parent, changes) => merge(parent, changes);
  const mat = { shape: "box", size: [1.0, 0.02, 2.4], at: [0, 0.01, -0.35], colour: "pad" };
  const up = ([x, y, z], dy) => [x, y + dy, z];

  // ---- Bosu ball cable crunch with side bends: the kneeling cable crunch on a Bosu dome, the curl held, the ribs bending side to side ----
  // A Bosu: a flat base and a dome, drawn as a stack of discs that narrow with height.
  const bosu = (top = 0.17, across = 0.33) => {
    const sphere = (across * across + top * top) / (2 * top);
    const discs = [0.02, 0.05, 0.08, 0.11, 0.14, 0.165].map((height) => {
      const r = Math.sqrt(Math.max(1e-4, sphere * sphere - (height - (top - sphere)) ** 2));
      return { shape: "tube", radius: r, length: 0.03, at: [0, height - 0.015, -0.1], turn: 90, colour: "pad" };
    });
    return [{ shape: "tube", radius: across + 0.01, length: 0.03, at: [0, 0.015, -0.1], turn: 90, colour: "frame" }, ...discs];
  };
  const CC = base.Cable_Crunch;
  const atHead = { at: [0.112, 1.86, -0.05], bar: [0, 0, 1], palm: [-1, 0, 0], frame: "head", free: true };
  const heldCable = (list) => list.map((part) => (part.shape === "cable" ? { ...part, held: true } : part.shape === "tube" && part.on === "hands" ? { ...part, on: "held" } : part));
  const DOME = 0.11;
  const bendPose = (lean) => ({
    twist: { pelvis: [0, 0], spine: [0, lean * 0.8], chest: [0, lean], neck: [0, lean * 0.3] },
    spine: 14, chest: 16, neck: 8, head: 4, pelvis: { at: [0, 0.57 + DOME, 0], pitch: 16 }, hand: atHead,
  });
  demos.Bosu_Ball_Cable_Crunch_With_Side_Bends = vary(CC, {
    rest: { ...bendPose(0), foot: { at: [0.12, 0.2 + DOME, -0.41], turn: 0, pitch: 80 }, elbow: [1, 0, 0.15], grip: 0.25 },
    far: bendPose(22),
    arc: undefined,
    time: { out: 1.8, back: 1.8 },
    equipment: [...bosu(), ...heldCable(CC.equipment).filter((part) => !(part.shape === "box" && part.size[1] === 0.06))],
    steps: [
      "Attach a rope to a high pulley and put a Bosu ball, dome side up, on the floor facing the machine. Kneel on the dome, in the middle, and hold the rope at the sides of your head with both hands.",
      "Curl your ribs down towards your hips, as in a normal cable crunch, and stay curled. Your hips stay in the same place on the dome.",
      "From the curl, bend sideways to one side, bringing your elbow towards your hip, then through the middle to the other side.",
      "Move slowly. If you rise up between bends or the ball wobbles hard, the weight is too heavy.",
      "Come back up under control when you have finished. The wobbly dome makes it harder to hold steady, so use less weight than on the floor.",
    ],
  });

  // ---- suspension work: two straps from one anchor overhead, with a handle or a foot cradle at the end of each ----
  // The body is a straight line that pivots about the feet: `leaning` gives its hips for an angle from the vertical.
  const LEG = 0.87;
  const ANCHOR = [-0.12, 2.4];
  // Both hands are placed on the turning ribcage, so the straps follow what both hold (`held`), a handle each side of the middle.
  const HANDLES = [1, -1].map((side) => ({ shape: "tube", radius: 0.014, length: 0.12, turn: 90, on: "held", at: [side * 0.2, 0, 0], colour: "steel" }));
  const straps = (hands = HANDLES) => [
    ...[1, -1].map((side) => ({ shape: "cable", radius: 0.007, from: [side * 0.2, ANCHOR[1], ANCHOR[0]], held: true, on: "hands", offset: [side * 0.2, 0, 0], colour: "strap" })),
    { shape: "tube", radius: 0.02, length: 0.5, at: [0, ANCHOR[1] + 0.02, ANCHOR[0]], turn: 90, colour: "steel" },
    { shape: "box", size: [0.6, 0.04, 0.12], at: [0, ANCHOR[1] + 0.06, ANCHOR[0]], colour: "frame" },
    ...hands,
  ];
  const lean = (angle, zFoot, y = 0.24) => {
    const a = angle * Math.PI / 180;
    return { pelvis: { at: [0, y + LEG * Math.cos(a), zFoot + LEG * Math.sin(a)], pitch: angle + 6 } };
  };
  const GRIP = (at, frame) => ({ at, bar: [0, 1, 0], palm: [-1, 0, 0], free: true, ...(frame ? { frame } : {}) });

  // Suspended fallout (the suspension roll-out): feet on the floor, a handle in each hand, the body leaning on the straps; the arms reach overhead as the body falls forward.
  const ZF = -0.75;
  demos.Suspended_Fallout = {
    rest: {
      ...lean(22, ZF), spine: 0, chest: 0, neck: -4, head: -2, shrug: 0, protract: 4, grip: 0.7,
      hand: GRIP([0.2, 1.2, 0.3], "chest"), elbow: [0.3, -1, -0.1],
      foot: { at: [0.1, 0.24, ZF], turn: 0, pitch: 60 }, knee: [0, -1, 0.1],
    },
    far: {
      ...lean(68, ZF), neck: -6, head: -4, protract: 10,
      hand: GRIP([0.2, 2.1, 0.1], "chest"), elbow: [0.3, -1, 0],
    },
    lowers: false,
    stance: "plank",
    effort: { spine: -1, chest: -1, neck: 1, head: 1 },
    time: { out: 2.4, back: 2.2 },
    view: { yaw: -80, tilt: 8, centre: [0, 1.1, 0.1], width: 2.8, height: 2.8 },
    equipment: [mat, ...straps()],
    steps: [
      "Hang the straps from a strong anchor overhead, at about the length that puts the handles at your lower chest. Stand facing away from the anchor, with the handles in your hands, and lean forward on the straps, on your toes, with your body in one straight line.",
      "Tighten your stomach and buttocks, so that your ribs stay down and your lower back doesn't arch, and keep your elbows slightly bent.",
      "Let your body fall forward as you reach your arms overhead, keeping your body in one straight line. The straps slope away from you as you go.",
      "Go only as far as you can with your stomach tight and your lower back flat. Don't let your hips sag.",
      "Pull your arms back down towards your hips to bring yourself up, with your stomach, not your lower back. The nearer your feet are to the anchor, the harder it is.",
    ],
  };

  // Suspended reverse crunch: on the back, the feet in the cradles of two straps that hang straight down from an anchor over the hips; the legs stay up and the hips curl off the floor.
  const REV = base.Reverse_Crunch;
  const FOOT_UP = (y, z) => ({ at: [0.1, y, z], turn: 4, pitch: 20 });
  demos.Suspended_Reverse_Crunch = vary(REV, {
    rest: { foot: FOOT_UP(1.02, 0.06), knee: [0.1, 0.4, -1] },
    far: { pelvis: { at: [0, 0.25, -0.02], pitch: -112 }, spine: 14, chest: 6, foot: FOOT_UP(1.12, 0.0), knee: [0.1, 0.4, -1] },
    view: { yaw: -85, tilt: 10, centre: [0, 0.9, 0.1], width: 2.8, height: 2.4 },
    equipment: [
      mat,
      ...[1, -1].map((side) => ({ shape: "cable", radius: 0.007, from: [side * 0.1, 2.3, 0.06], by: "foot", on: "hands", side, offset: [0, -0.07, 0], colour: "strap" })),
      ...[1, -1].map((side) => ({ shape: "tube", radius: 0.04, length: 0.1, at: [side * 0.1, 0.92, 0.06], turn: 0, on: "feet", colour: "steel" })),
      { shape: "tube", radius: 0.02, length: 0.4, at: [0, 2.32, 0.08], turn: 90, colour: "steel" },
      { shape: "box", size: [0.5, 0.04, 0.12], at: [0, 2.36, 0.08], colour: "frame" },
    ],
    steps: [
      "Hang the straps from a strong anchor overhead, so that the foot cradles are about a metre above the floor. Lie on your back with your hips under the anchor, put one foot in each cradle, and lay your hands flat beside you.",
      "Lift your legs until the straps hang straight down from the anchor and your legs are almost straight above your hips.",
      "Tighten your stomach and curl your hips up off the floor, pushing your feet towards the ceiling. The lift is small: your tailbone comes up, and your legs don't swing.",
      "Stop when your lower back is just off the floor. The straps hold your legs in place, so the movement comes from your stomach.",
      "Lower slowly, taking longer than on the way up, until your hips are on the floor. Keep the straps straight: if they swing, slow down.",
    ],
  });

  // ---- neck work on a cable: the plate versions with a head strap and a cable from a low pulley beyond the head ----
  // The strap is on the forehead (curl) or the back of the head (extension); the cable pulls it back past the end of the bench.
  const NECK = base.Lying_Face_Up_Plate_Neck_Resistance, NECK_BACK = base.Lying_Face_Down_Plate_Neck_Resistance;
  const noPlate = (list) => list.filter((part) => !(part.shape === "tube" && part.on === "head" && part.colour !== "strap"));
  const lowPulley = (z, y = 0.3) => [
    { shape: "tube", radius: 0.045, length: 0.03, at: [0, y, z], turn: 90, pitch: 90, colour: "steel" },
    { shape: "box", size: [0.08, 0.7, 0.1], at: [0, 0.35, z + (z > 0 ? 0.1 : -0.1)], colour: "frame" },
    { shape: "box", size: [0.4, 0.04, 0.5], at: [0, 0.02, z + (z > 0 ? 0.15 : -0.15)], colour: "frame" },
  ];
  demos["apogee-cable-neck-curl"] = vary(NECK, {
    rest: { hand: () => ({ at: [0.08, 0.72, 0.02], bar: [1, 0, 0], palm: [0, -1, 0], free: true }), elbow: [0.6, -0.4, -0.3], grip: 0.3 },
    equipment: (list) => [...noPlate(list),
      { shape: "cable", radius: 0.006, from: [0, 0.3, -1.9], on: "head", offset: [0, 1.93, 0.12], colour: "steel" },
      ...lowPulley(-1.9)],
    view: { yaw: -128, tilt: 20, centre: [0, 0.6, -0.8], width: 3.4, height: 1.9 },
    steps: [
      "Lie on your back on a flat bench with your shoulders at its end, so that your head is past it, and put your feet flat on the floor. Put a head strap on your forehead, with a towel under it, attached to a low pulley beyond your head.",
      "Lay your hands on your stomach, and start with the lightest weight on the stack, or the strap's own weight.",
      "Let your head go back slowly until you feel a mild stretch along the front of your neck, and no further.",
      "Curl your chin towards your chest against the pull of the cable. Your shoulders stay on the bench: only your neck moves.",
      "Lower your head slowly, taking longer than on the way up. Do more reps rather than more weight, add weight in very small steps, and stop if you feel pain, dizziness or tingling.",
    ],
  });
  demos["apogee-cable-neck-extension"] = vary(NECK_BACK, {
    equipment: (list) => [...noPlate(list),
      { shape: "cable", radius: 0.006, from: [0, 0.3, 1.9], on: "head", offset: [0, 1.9, -0.12], colour: "steel" },
      ...lowPulley(1.9)],
    view: { yaw: -128, tilt: 20, centre: [0, 0.6, 0.8], width: 3.4, height: 1.9 },
    steps: [
      "Lie face down on a flat bench with your shoulders at its end, so that your head is past it, and let your feet rest on the floor behind you. Put a head strap on the back of your head, with a towel under it, attached to a low pulley beyond your head.",
      "Start with the lightest weight on the stack, or the strap's own weight.",
      "Let your head drop slowly until your chin is near your chest and you feel a mild stretch along the back of your neck, and no further.",
      "Lift your head against the pull of the cable until your neck is in line with your back. Your shoulders stay on the bench: only your neck moves.",
      "Lower your head slowly, taking longer than on the way up. Do more reps rather than more weight, add weight in very small steps, and stop if you feel pain, dizziness or tingling.",
    ],
  });

  // ---- Copenhagen side bend: a side plank hip dip with the top leg straight on a bench and the lower leg free beneath it ----
  const HIPDIP = base["apogee-side-plank-hip-dip"];
  demos["apogee-copenhagen-side-bend"] = vary(HIPDIP, {
    rest: {
      pelvis: { at: [0, 0.6, -0.03] },
      foot: { at: [0.82, 0.55, 0.06], turn: 0, lean: -72 },
      other: { foot: { at: [-0.8, 0.3, -0.1], turn: 0, lean: 78 } },
    },
    far: { pelvis: { at: [0, 0.4, -0.03] }, twist: { pelvis: [0, 56] } },
    time: { out: 1.8, back: 1.8 },
    equipment: (list) => [...list,
      { shape: "box", size: [0.5, 0.07, 0.3], at: [0.72, 0.415, 0.06], colour: "pad" },
      ...[0.52, 0.92].map((x) => ({ shape: "box", size: [0.05, 0.38, 0.05], at: [x, 0.19, 0.06], colour: "frame" }))],
    steps: [
      "Set a bench beside you at about knee height. Lie on your side with your top leg straight on the bench, the inside of your ankle resting on it, and your lower leg hanging free under the bench. Put your lower elbow directly under your shoulder, with your forearm on the floor, and your free hand on your hip.",
      "Lift your hips until your body is one straight line from your head to your top foot, pressing your top leg down into the bench.",
      "Lower your hips a few inches towards the floor, until you feel the side of your waist stretch, then raise them back up to the straight line.",
      "Push the floor away with your forearm, and don't roll your hips forwards or back. Your lower leg stays free and doesn't touch the floor.",
      "Do all your reps on one side, then switch. If it is too hard, rest your knee on the bench instead of your ankle, or bend your lower knee.",
    ],
  });

  // ---- 45 degree side bend: lying on one side on a 45 degree back extension bench, the hip on the pad, the body in a straight line rising to the head, bending down and up ----
  const SIDE = base.Side_Bridge;
  const A45 = Math.SQRT1_2;
  const chestHand = { at: [0.06, 1.34, 0.14], bar: [1, 0, 0], palm: [0, 0, -1], free: true, frame: "chest" };
  const lie = (bendLean) => ({
    pelvis: { at: [0, 0.92, -0.03], pitch: 0 },
    twist: { pelvis: [0, 45], spine: [0, bendLean * 0.45], chest: [0, bendLean * 0.4], neck: [0, bendLean * 0.15], head: [0, 0] },
  });
  demos["apogee-45-degree-side-bend"] = vary(SIDE, {
    rest: {
      ...lie(0), spine: 0, chest: 0, neck: 0, head: 0, hand: () => chestHand, elbow: [0.6, -1, 0.1], grip: 0.3, shrug: 0, protract: 0,
      foot: { at: [0.62, 0.3, 0.06], turn: 0, lean: -72 },
      other: { hand: chestHand, elbow: [0.6, -1, 0.1], grip: 0.3, shrug: 0, foot: { at: [-0.62, 0.28, -0.1], turn: 0, lean: 78 }, knee: [0, 0, 1] },
    },
    far: { ...lie(40), other: { hand: chestHand } },
    lowers: false,
    stance: "plank",
    time: { out: 2.0, back: 2.0 },
    view: { yaw: -5, tilt: 6, centre: [0, 0.7, 0], width: 2.6, height: 2.0 },
    equipment: [
      { shape: "box", size: [1.0, 0.02, 1.2], at: [0, 0.01, 0], colour: "pad" },
      { shape: "box", size: [0.46, 0.08, 0.4], at: [-0.13, 0.75, 0], turn: -45, colour: "pad" },
      { shape: "box", size: [0.07, 0.07, 0.4], at: [0.55, 0.5, 0.06], turn: -45, colour: "frame" },
      { shape: "box", size: [0.08, 0.45, 0.4], at: [0.74, 0.225, 0.06], colour: "frame" },
      { shape: "box", size: [0.08, 0.6, 0.08], at: [-0.08, 0.3, 0.06], colour: "frame" },
      { shape: "tube", radius: 0.05, length: 0.4, at: [0.5, 0.42, 0.18], turn: 0, pitch: 90, colour: "pad" },
    ],
    steps: [
      "Set a 45 degree back extension bench so that your hips are on the pad and your ankles are held by the rollers or the foot plate. Lie on your side, with your top leg over the lower one, and cross your arms over your chest.",
      "Start with your body in one straight line from your feet to your head, with your stomach and buttocks tight.",
      "Bend sideways at your waist, lowering your upper body towards the floor, until you feel a stretch along the side that is on top. Keep your hips still and your head in line with your chest.",
      "Use the side of your waist that was stretched to lift your upper body back up to the straight line. Don't go beyond straight, and don't twist.",
      "Do all your reps, then switch sides. Start with your body weight: holding a weight makes a hard exercise very hard on your lower back.",
    ],
  });

  void both; void dumbbell; void longBar; void tower; void levers; void landmine; void mat; void up;
  return demos;
}
