import { isoRowFrame, selectRowFrame } from "./machines-rows.js";
// Demos for the rest of the back exercises: variations of pull-ups, pulldowns, shrugs, back extensions and rows (John's batch,
// 2026-12-22). Each one is a parent demo (exercise-demos.js, exercise-demos-torso.js) with what defines the variation changed:
// the grip width and direction, the handle, the bench, the load. exercise-demos.js hands in the demos built so far (`base`) and
// its building blocks, and adds what this returns to DEMOS. The form is researched first: DECISIONS.md, "back demos".
// Rules for what a demo is: exercise-demos.js.

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
// A copy of `a` with `b` laid over it, part by part. A function in `b` is given what it replaces; an array or a number replaces it.
const merge = (a, b) => {
  if (typeof b === "function") return b(a);
  if (!isObject(a) || !isObject(b)) return b;
  const out = { ...a };
  for (const [key, value] of Object.entries(b)) out[key] = merge(a[key], value);
  return out;
};

const STRAPS_RECOMMENDED = "Lifting straps, as shown, are recommended here, so that your grip doesn't give out before your back does. You can do it without them.";
const STRAPS_OPTIONAL = "Lifting straps, as shown, are optional. Use them if your grip gives out before your back does.";

export function backMoreDemos(base, { both, dumbbell, longBar, inclineBench, smithRails, levers, tower, rowSeat }) {
  const demos = {};
  const vary = (parent, changes) => merge(parent, changes);
  const bothEnds = (part) => [part, { ...part, ends: part.ends.map(([x, y, z]) => [-x, y, z]) }];

  // ---- pull-ups and chin-ups: the bar is fixed, the body goes up to it ----
  const PU = base["seed-pull-up"], CU = base["Chin-Up"];
  const barOf = (parent) => parent.equipment[0]; // the bar
  const frames = (parent) => parent.equipment.slice(1); // straps, uprights and feet of the rig
  // What hangs from the middle of the body, from `top` (where it starts, at rest) to the centre of the plate.
  const beltPlate = (y) => [
    { shape: "tube", radius: 0.006, ends: [[0, 1.12, 0.1], [0, y + 0.1, 0.22]], on: "pelvis", colour: "steel" },
    { shape: "tube", radius: 0.14, ends: [[0, y, 0.22], [0, y, 0.25]], on: "pelvis", colour: "iron" },
  ];
  const hangSteps = (grip, extra = []) => [
    `Hold the bar ${grip}. Hang with your arms fully straight.`,
    "Pull your shoulder blades down, then pull your elbows down towards your ribs.",
    "Keep going until your chin is over the bar. Don't kick or swing.",
    "Lower yourself under control until your arms are completely straight again.",
    ...extra,
    STRAPS_OPTIONAL,
  ];
  const WIDE = "Studies find the lats work about as hard with a wide grip as with a shoulder-width one, and a wide grip shortens the range and loads the shoulders more, so go wider than shoulder width only if it feels better.";

  demos["apogee-wide-grip-pull-up"] = vary(PU, {
    rest: { pelvis: { at: [0, 1.27, -0.03] }, hand: { at: [0.52, 2.45, -0.04] }, foot: { at: [0.07, 0.52, -0.3] }, elbow: [1, -0.4, 0.3] },
    far: { elbow: [0.9, -1, -0.1] },
    equipment: (equipment) => [{ ...equipment[0], length: 1.5 }, ...equipment.slice(1)],
    steps: hangSteps("with your palms facing away, clearly wider than your shoulders", [WIDE]),
  });
  demos["apogee-close-grip-pull-up"] = vary(PU, {
    rest: { hand: { at: [0.16, 2.45, -0.04] }, upright: undefined, elbow: [0.5, -0.6, 0.5] },
    far: { elbow: [0.3, -1, 0.4] },
    steps: hangSteps("with your palms facing away and your hands about 20 centimetres apart, closer than your shoulders", [
      "A close grip lets your elbows stay in front of you and works your biceps and lats a little differently, but studies find no clear difference for your lats.",
    ]),
  });
  // handles that run front to back, hung from the bar: neutral grips
  const neutralHandles = (x, drop = 0) => [
    { shape: "tube", radius: 0.017, length: 1.3, at: [0, 2.58, 0], colour: "steel" },
    ...bothEnds({ shape: "tube", radius: 0.017, ends: [[x, 2.45 - drop, -0.12], [x, 2.45 - drop, 0.12]], colour: "steel" }),
    ...bothEnds({ shape: "tube", radius: 0.012, ends: [[x, 2.45 - drop, -0.1], [x, 2.58, -0.02]], colour: "steel" }),
    ...bothEnds({ shape: "tube", radius: 0.012, ends: [[x, 2.45 - drop, 0.1], [x, 2.58, 0.02]], colour: "steel" }),
  ];
  const neutralHand = (x, y = 2.45) => ({ at: [x, y, 0], bar: [0, 0, 1], palm: [-1, 0, 0], free: true });
  const neutral = (x, equipmentX = x, steps = undefined, parent = PU) => vary(parent, {
    rest: { hand: neutralHand(x), upright: undefined, elbow: [0.5, -0.6, 0.5] },
    far: { elbow: [0.3, -1, 0.4] },
    equipment: () => [...neutralHandles(equipmentX), ...frames(parent)],
    steps,
  });
  demos["apogee-neutral-grip-pull-up"] = neutral(0.2, 0.2, hangSteps("with parallel handles, palms facing each other, about shoulder width apart", [
    "The neutral grip is the easiest on your shoulders and elbows, and your lats work about as hard as with other grips. Use it if the other grips hurt.",
  ]));
  demos["V-Bar_Pullup"] = neutral(0.075, 0.075, hangSteps("with a V-handle hung from the bar, palms facing each other, your hands close together", [
    "Pull your chest up to the handle: with a close neutral grip your elbows stay in front of you and go down by your ribs.",
  ]));

  // weighted: a belt with a plate on a chain between the knees
  const weighted = (parent, steps) => vary(parent, {
    equipment: (equipment) => [...equipment, ...beltPlate(0.72)],
    steps,
    warning: "Add weight slowly, and keep the plate still: a swinging plate pulls you off the bar. Come down under control.",
  });
  const addWeight = "Add weight only when you can do 10 or more clean, full repetitions without it. Hang the plate from a dip belt, so that it sits between your knees.";
  demos.Weighted_Pull_Ups = weighted(PU, hangSteps("with your palms facing away, a little wider than your shoulders", [addWeight]));
  demos["apogee-weighted-chin-up"] = weighted(CU, [
    "Put on a dip belt with a plate hanging from its chain between your knees. Hold the bar with your palms facing you, about shoulder width apart, and hang with your arms fully straight.",
    "Pull your shoulder blades down, then pull your elbows down and slightly forward towards your ribs.",
    "Keep going until your chin is over the bar. Don't kick or swing.",
    "Lower yourself under control until your arms are completely straight again.",
    addWeight,
    STRAPS_OPTIONAL,
  ]);
  demos["apogee-weighted-neutral-grip-pull-up"] = vary(demos["apogee-neutral-grip-pull-up"], {
    equipment: (equipment) => [...equipment, ...beltPlate(0.72)],
    steps: hangSteps("with parallel handles, palms facing each other, about shoulder width apart", [addWeight]),
    warning: "Add weight slowly, and keep the plate still: a swinging plate pulls you off the bar. Come down under control.",
  });

  // the chin-up with one hand turned the other way
  demos.Mixed_Grip_Chin = vary(CU, {
    rest: { other: { hand: { at: [0.26, 2.45, 0.05], bar: [-1, 0, 0], palm: [0, 0, 1], free: true }, elbow: [0.8, -0.4, 0.4], upright: 1 } },
    far: { other: { elbow: [0.4, -1, -0.1] } },
    steps: [
      "Hold the bar about shoulder width apart, one palm facing you and the other facing away. Hang with your arms fully straight.",
      "Pull your shoulder blades down, then pull your elbows down towards your ribs.",
      "Keep going until your chin is over the bar. Don't kick or swing, and don't let your body turn.",
      "Lower yourself under control until your arms are completely straight again.",
      "Swap which hand is turned each set, so that both sides get the same work. Studies find little difference in how hard the muscles work with either grip.",
      STRAPS_OPTIONAL,
    ],
  });

  // the chin-up leaning back: the bar goes to the chest
  demos.Gironda_Sternum_Chins = vary(CU, {
    far: { pelvis: { at: [0, 1.88, -0.2], pitch: -20 }, spine: -4, chest: -8, neck: 6, head: 6, elbow: [0.4, -1, -0.4] },
    steps: [
      "Hold the bar with your palms facing you, about shoulder width apart. Hang with your arms fully straight.",
      "Pull your shoulder blades down, then lean your whole body back as you pull your elbows down and back, behind your ribs.",
      "Keep pulling until the bar touches your upper chest, with your chest leaning towards the bar and your body still in one line.",
      "Lower yourself under control until your arms are completely straight again.",
      "This variation puts more work on your upper back and lats than a regular chin-up, and less on your arms. It is hard on the shoulders and elbows, so build up to it.",
      STRAPS_OPTIONAL,
    ],
  });
  demos["apogee-chest-to-bar-pull-up"] = vary(PU, {
    far: { pelvis: { at: [0, 1.94, -0.06], pitch: -5 }, spine: -4, chest: -6, neck: 6, head: 5, elbow: [0.4, -1, -0.4] },
    steps: [
      "Hold the bar with your palms facing away, a little wider than your shoulders. Hang with your arms fully straight.",
      "Pull your shoulder blades down, then pull your elbows down and back, leaning back a little as you rise.",
      "Keep going until your chest touches the bar, not only your chin. Don't kick or swing.",
      "Lower yourself under control until your arms are completely straight again.",
      "The range is longer than for a chin-over-bar pull-up, so you need more pulling strength before you start. Use the full range only if your shoulders are comfortable there.",
      STRAPS_OPTIONAL,
    ],
  });

  demos["Scapular_Pull-Up"] = vary(PU, {
    rest: { shrug: 26, girdle: "own" },
    far: { pelvis: { at: [0, 1.31, -0.04], pitch: 0 }, foot: { at: [0.07, 0.56, -0.3] }, spine: 0, chest: 0, neck: 0, head: 0, shrug: -10, protract: 0, elbow: [0.8, -0.4, 0.4] },
    time: { out: 1.1, back: 1.8 },
    steps: [
      "Hold the bar with your palms facing away, a little wider than your shoulders. Hang with your arms fully straight and relaxed, so that your shoulders are up by your ears.",
      "Without bending your elbows, pull your shoulder blades down, so that your body rises a few centimetres.",
      "Hold for a moment. Your arms stay straight the whole time: only your shoulders move.",
      "Let your shoulders rise again slowly, back to the full hang.",
      "This teaches the first part of a pull-up. Use it to get your shoulder blades moving before you add the pull, or when a full pull-up is too hard yet.",
      STRAPS_OPTIONAL,
    ],
  });

  // a towel in each hand: a thick neutral grip, hung lower
  demos["apogee-towel-pull-up"] = vary(PU, {
    rest: { pelvis: { at: [0, 1.057, -0.03] }, hand: neutralHand(0.2, 2.3), foot: { at: [0.07, 0.31, -0.3] }, elbow: [0.5, -0.4, 0.4] },
    far: { pelvis: { at: [0, 1.61, -0.12] }, foot: { at: [0.07, 0.94, -0.38] }, elbow: [0.2, -1, -0.1] },
    equipment: () => [
      { shape: "tube", radius: 0.017, length: 1.3, at: [0, 2.5, 0], colour: "steel" },
      ...both({ shape: "box", size: [0.12, 0.7, 0.02], at: [0.2, 2.14, 0], colour: "pad" }),
      ...frames(PU).slice(0, 4),
    ],
    steps: [
      "Hang two towels over a pull-up bar, side by side, and hold one in each hand, palms facing each other. Hang with your arms fully straight.",
      "Pull your shoulder blades down, then pull your elbows down towards your ribs.",
      "Keep going until your hands are by your chest and your chin is level with the bar. Don't kick or swing.",
      "Lower yourself under control until your arms are completely straight again.",
      "A towel is thicker and softer than a bar, so your grip works much harder. Do fewer repetitions than you would on a bar.",
    ],
  });

  // gymnastic rings: a circle in the plane of y and z, hung from straps
  const ringParts = (x, height, top = 2.95) => {
    const r = 0.128, centre = [x, height + r, 0], n = 14;
    const points = Array.from({ length: n + 1 }, (_, i) => [x, centre[1] - r * Math.cos(2 * Math.PI * i / n), -r * Math.sin(2 * Math.PI * i / n)]);
    return [
      ...points.slice(0, n).map((from, i) => ({ shape: "tube", radius: 0.012, ends: [from, points[i + 1]], colour: "steel" })),
      { shape: "tube", radius: 0.01, ends: [[x, centre[1] + r, 0], [x, top, 0]], colour: "strap" },
    ];
  };
  demos["apogee-ring-pull-up"] = vary(PU, {
    rest: { hand: neutralHand(0.2, 2.45), elbow: [0.5, -0.4, 0.4] },
    far: { elbow: [0.1, -1, -0.1], hand: { at: [0.2, 2.45, 0] } },
    equipment: () => [
      { shape: "tube", radius: 0.017, length: 1.3, at: [0, 2.95, 0], colour: "steel" },
      ...[0.2, -0.2].flatMap((x) => ringParts(x, 2.45)),
      ...both({ shape: "box", size: [0.07, 3.0, 0.07], at: [0.68, 1.5, -0.04], colour: "frame" }),
      ...both({ shape: "box", size: [0.1, 0.04, 0.8], at: [0.68, 0.02, -0.04], colour: "frame" }),
    ],
    steps: hangSteps("two gymnastic rings, hung at a height where you can hang with your arms straight, palms facing each other", [
      "The rings move as you pull, so your shoulders have to hold them steady. Keep them close to your body and turn your palms a little towards you as you reach the top, if that is more comfortable.",
    ]),
  });

  // the legs held out in front: the same pull, with the abs working hard
  demos["apogee-l-sit-pull-up"] = vary(PU, {
    rest: { foot: { at: [0.07, 1.14, 0.8], turn: 0, pitch: -90 }, knee: [0, 1, 0] },
    far: { foot: { at: [0.07, 1.68, 0.7] } },
    steps: [
      "Hold the bar with your palms facing away, a little wider than your shoulders. Hang with your arms fully straight.",
      "Raise your legs straight out in front of you, level with your hips, and keep them there for the whole set.",
      "Pull your shoulder blades down, then pull your elbows down towards your ribs until your chin is over the bar.",
      "Lower yourself under control until your arms are completely straight again, with your legs still held out.",
      "This is much harder than a normal pull-up: your abs and hip flexors hold the legs up as well. Start with bent knees if you cannot hold straight legs.",
      STRAPS_OPTIONAL,
    ],
  });

  // ---- cable pulldowns: the seat, the thigh pads and the tower are the parent's; the handle and the hands change ----
  const PD = base["seed-lat-pulldown"];
  const rig = PD.equipment.slice(3); // straps, the cable, the seat and the tower
  const cable = (extra = {}) => ({ ...PD.equipment[4], ...extra });
  const straightBar = (x) => [
    { shape: "tube", radius: 0.014, length: 2 * x, on: "hands", colour: "steel" },
    ...both({ shape: "tube", radius: 0.014, length: 0.2, at: [x + 0.09, -0.035, 0], turn: -20, on: "hands", colour: "steel" }),
  ];
  const PULL = {
    seat: "Sit with your thighs under the pads, so that your body can't lift off the seat.",
    upright: "Sit fully upright with your arms straight. Stay upright for the whole set, without leaning back.",
    chin: "Stop when the bar is level with your chin, or your neck at the lowest. Always bring it down in front of you, never behind your neck.",
    up: "Let the bar rise slowly until your arms are straight and you feel the stretch along your sides.",
  };
  const pulldownSteps = (grip, elbows, bar = "bar") => [
    PULL.seat + ` Hold the ${bar} ${grip}.`,
    PULL.upright,
    `Pull your elbows down ${elbows}.`,
    PULL.chin.replace("bar", bar),
    PULL.up.replace("bar", bar),
    STRAPS_RECOMMENDED,
  ];
  const pulldown = ({ hand, restElbow, farElbow, upright, farHand, equipment, steps, time }) => vary(PD, {
    rest: { hand: { ...hand, at: hand.at }, upright, elbow: restElbow },
    far: { hand: { at: farHand ?? [hand.at[0], 1.335, 0.19] }, elbow: farElbow },
    equipment: () => equipment,
    steps,
    ...(time === undefined ? {} : { time }),
  });
  const overhand = (x, y = 1.855) => ({ at: [x, y, 0.17], bar: [-1, 0, 0], palm: [0, 0.1, 1], free: true });
  const hammerHand = (x) => ({ at: [x, 1.855, 0.17], bar: [0, 0, 1], palm: [-1, 0, 0], free: true });
  const noteGrip = "Studies find that the lats work about as hard with each of these grips, so the width is a choice of comfort.";

  demos["Wide-Grip_Lat_Pulldown"] = pulldown({
    hand: overhand(0.52, 1.76), restElbow: [1, -0.4, 0.4], farElbow: [0.8, -1, 0.1], upright: 1,
    equipment: [...straightBar(0.52), ...rig],
    steps: [
      ...pulldownSteps("a good deal wider than your shoulders, palms facing away", "and slightly back, out to your sides").slice(0, 5),
      "A wider grip shortens the range and loads your shoulders more. " + noteGrip,
      STRAPS_RECOMMENDED,
    ],
  });
  demos["apogee-lat-pulldown-wide-mag-pronated"] = pulldown({
    hand: overhand(0.48, 1.8), restElbow: [1, -0.4, 0.4], farElbow: [0.7, -1, 0.1], upright: 1,
    equipment: [...straightBar(0.48), ...rig],
    steps: pulldownSteps("with the wide handle, palms facing away and your hands wider than your shoulders", "and slightly back, out to your sides", "handle"),
  });
  demos["Close-Grip_Front_Lat_Pulldown"] = pulldown({
    hand: overhand(0.2), restElbow: [0.5, -0.6, 0.5], farElbow: [0.3, -1, 0.3], upright: undefined,
    equipment: [...straightBar(0.2), ...rig],
    steps: pulldownSteps("with your hands about shoulder width or a little closer, palms facing away", "towards your sides, in front of you"),
  });
  demos.Underhand_Cable_Pulldowns = pulldown({
    hand: { at: [0.23, 1.855, 0.17], bar: [-1, 0, 0], palm: [0, -0.1, -1], free: true }, restElbow: [0.6, -0.5, 0.5], farElbow: [0.2, -1, 0.3], upright: 1,
    equipment: [...straightBar(0.23), ...rig],
    steps: pulldownSteps("palms facing you, about shoulder width apart", "towards your sides, close to your body"),
  });
  // the V-bar and other neutral handles: both hands hold a handle that runs from front to back
  const neutralBars = (x, joined = true) => [
    { shape: "tube", radius: 0.014, length: 0.2, on: "hand", colour: "steel" },
    ...(joined ? [{ shape: "tube", radius: 0.012, length: 2 * x, at: [0, 0, 0.1], on: "hands", colour: "steel" }] : []),
  ];
  demos["V-Bar_Pulldown"] = pulldown({
    hand: hammerHand(0.075), restElbow: [0.5, -0.6, 0.5], farElbow: [0.3, -1, 0.4], upright: undefined,
    equipment: [...neutralBars(0.075), ...rig],
    steps: pulldownSteps("with a V-bar, palms facing each other, your hands close together", "down by your ribs, close to your body", "handle"),
  });
  demos["apogee-lat-pulldown-neutral-mag-grip"] = pulldown({
    hand: hammerHand(0.075), restElbow: [0.5, -0.6, 0.5], farElbow: [0.3, -1, 0.4], upright: undefined,
    equipment: [...neutralBars(0.075), ...rig],
    steps: pulldownSteps("with the narrow neutral handle, palms facing each other", "down by your ribs, close to your body", "handle"),
  });
  demos["apogee-lat-pulldown-wide-neutral-grip"] = pulldown({
    hand: hammerHand(0.35), restElbow: [1, -0.4, 0.4], farElbow: [0.6, -1, 0.1], upright: 1,
    equipment: [...neutralBars(0.35), { shape: "tube", radius: 0.012, length: 0.7, at: [0, 0.04, 0.12], on: "hands", colour: "steel" }, ...rig],
    steps: pulldownSteps("with a wide handle that has parallel grips, palms facing each other, hands wider than your shoulders", "down and slightly out to your sides", "handle"),
  });
  demos["apogee-lat-pulldown-rope"] = pulldown({
    hand: hammerHand(0.07), restElbow: [0.5, -0.6, 0.5], farElbow: [0.4, -1, 0.3], upright: undefined,
    farHand: [0.15, 1.335, 0.19],
    equipment: [
      { shape: "tube", radius: 0.02, length: 0.13, on: "hand", colour: "pad", rope: true },
      ...rig,
    ],
    steps: [
      PULL.seat + " Hold the ends of the rope, palms facing each other, with your arms straight.",
      PULL.upright,
      "Pull your elbows down by your sides, and let your hands move apart as the rope comes past your face.",
      "Stop when your hands are by your chin or upper chest.",
      PULL.up.replace("bar", "rope"),
      STRAPS_RECOMMENDED,
    ],
  });

  // ---- shrugs: the shoulders go straight up with the arms straight, so only the hands' height changes ----
  const BS = base.Barbell_Shrug, DS = base.Dumbbell_Shrug;
  const shrugSteps = (hold, extra = []) => [
    hold,
    "Stand tall, with your head level and your ribs down.",
    "Lift your shoulders straight up towards your ears, as high as you can, and pause for a moment.",
    "Keep your arms straight and your elbows still: the movement comes from your shoulders, not from bending your arms.",
    "Lower your shoulders slowly all the way down, until you feel a stretch along the top of your shoulders.",
    ...extra,
    "Don't roll your shoulders. Lifting straps, as shown, are optional: use them if your grip gives out before your traps do.",
  ];
  const SHRUG_NOTE = "A heavy weight and a pause at the top matter more than the exact grip.";
  const bar = (length = 0.75) => ({ shape: "tube", radius: 0.014, length, on: "hands", colour: "steel" });
  const lowCable = [
    { shape: "cable", radius: 0.006, from: [0, 0.18, 0.7], on: "hands", colour: "steel" },
    ...tower({ z: 1.06, height: 2.3, pulley: 0.18, reach: 0.36 }),
  ];

  demos.Barbell_Shrug_Behind_The_Back = vary(BS, {
    rest: { hand: { at: [0.3, 0.86, -0.14], bar: [-1, 0, 0], palm: [0, 0, 1] }, elbow: [0.3, -1, 0.3] },
    far: { hand: { at: [0.3, 0.945, -0.14], bar: [-1, 0, 0], palm: [0, 0, 1] } },
    view: { yaw: -145 },
    steps: shrugSteps("Stand with your feet about hip width apart, holding the bar behind your thighs with your arms straight and your hands just outside your legs, palms facing forward.", [
      "Holding it behind you pulls your shoulders back a little, so keep your chest up. Studies find no extra trap work from this position over holding the bar in front: " + SHRUG_NOTE,
    ]),
  });
  demos["apogee-smith-machine-shrug"] = vary(BS, {
    equipment: () => [bar(0.9), ...smithRails(0.11), { shape: "straps", colour: "strap" }],
    steps: shrugSteps("Set the bar at about thigh height on a Smith machine, stand facing it and hold it just outside your legs. Turn it to unhook it, with your arms straight.", [SHRUG_NOTE]),
  });
  demos["Smith_Machine_Behind_the_Back_Shrug"] = vary(demos.Barbell_Shrug_Behind_The_Back, {
    equipment: () => [bar(0.9), ...smithRails(-0.14, 0.12), { shape: "straps", colour: "strap" }],
    steps: shrugSteps("Stand in front of the Smith machine with your back to the bar, set at about thigh height. Hold it behind your thighs, palms facing forward, and turn it to unhook it.", [
      "The rails keep the bar straight, but holding it behind you pulls your shoulders back a little: keep your chest up. " + SHRUG_NOTE,
    ]),
  });
  demos.Cable_Shrugs = vary(BS, {
    equipment: () => [bar(0.5), ...lowCable, { shape: "straps", colour: "strap" }],
    steps: shrugSteps("Stand facing a low cable, about a step back, with a straight bar in front of your thighs, held just outside your legs, with your arms straight.", [
      "The cable keeps pulling at the bottom, where a dumbbell stops, so the stretch is a little harder.",
    ]),
  });
  demos["apogee-band-shrug"] = vary(DS, {
    equipment: () => [
      { shape: "tube", radius: 0.014, length: 0.17, on: "hand", colour: "steel" },
      { shape: "cable", radius: 0.006, from: [0, 0.03, -0.05], on: "hands", colour: "pad" },
    ],
    steps: shrugSteps("Stand on the middle of a long resistance band with your feet about hip width apart, holding an end in each hand at your sides, palms facing your legs.", [
      "A band pulls harder the further it stretches, so the top of the shrug is the hardest part. Choose a band you can still lift 10 to 15 times.",
    ]),
  });
  demos["apogee-trap-bar-shrug"] = vary(DS, {
    equipment: () => base.Trap_Bar_Deadlift.equipment,
    steps: shrugSteps("Stand inside a trap bar, with your feet about hip width apart, holding the handles at your sides with your arms straight, palms facing in.", [
      SHRUG_NOTE + " The handles are neutral and at your sides, so you can hold heavy weights comfortably.",
    ]),
  });
  demos["apogee-kettlebell-shrug"] = vary(DS, {
    equipment: () => [
      { shape: "tube", radius: 0.014, length: 0.13, on: "hand", colour: "steel" },
      { shape: "tube", radius: 0.085, length: 0.12, at: [0, 0.0, 0], on: "hand", colour: "iron" },
    ],
    steps: shrugSteps("Stand with your feet about hip width apart and a kettlebell in each hand at your sides, held by the handles, palms facing your legs.", [SHRUG_NOTE]),
  });
  demos["apogee-seated-dumbbell-shrug"] = vary(DS, {
    rest: {
      pelvis: { at: [0, 0.6, 0], pitch: 0 }, hand: { at: [0.33, 0.43, 0.0] }, foot: { at: [0.17, 0.105, 0.42], turn: 10 }, knee: [0.15, 1, 0.4],
    },
    far: { hand: { at: [0.33, 0.515, 0.0] } },
    stance: "seated",
    effort: { pelvis: { at: [0, 0.004, 0], pitch: 0 }, neck: -1, head: 1, shrug: 3 },
    view: { centre: [0, 0.75, 0.05], height: 2.0 },
    equipment: (equipment) => [
      ...equipment,
      { shape: "box", size: [0.36, 0.07, 0.36], at: [0, 0.455, -0.03], colour: "pad" },
      { shape: "box", size: [0.07, 0.42, 0.07], at: [0, 0.21, -0.03], colour: "frame" },
      { shape: "box", size: [0.5, 0.05, 0.07], at: [0, 0.025, -0.03], colour: "frame" },
    ],
    steps: shrugSteps("Sit tall on a flat bench with your feet flat on the floor and a dumbbell in each hand at your sides, palms facing your legs.", [
      "Sitting takes your legs out of the lift, so your traps do all the work, and it stops you from bouncing the weight up with your knees.",
    ]),
  });
  demos["apogee-one-arm-cable-shrug"] = vary(DS, {
    rest: { hand: { at: [0.33, 0.85, -0.01] }, other: { hand: { at: [0.33, 0.85, -0.01], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.3, -1, -0.2], grip: 0.4 } },
    far: { other: { hand: { at: [0.33, 0.935, -0.01] } } },
    equipment: () => [
      { shape: "tube", radius: 0.014, length: 0.14, on: "hand", only: "l", colour: "steel" },
      { shape: "cable", radius: 0.006, from: [0.33, 0.18, 0.7], on: "hands", side: 1, colour: "steel" },
      ...tower({ z: 1.06, height: 2.3, pulley: 0.18, reach: 0.36 }),
    ],
    steps: shrugSteps("Stand next to a low cable, about a step away, holding the handle in the hand next to it at your side, with your arm straight. Let your other arm hang loose.", [
      "Do all your repetitions on one side, then turn round and do the other. Don't lean away from the cable to help.",
    ]),
  });

  // chest-supported: the Kelso shrug pulls the shoulder blades together with straight arms, the incline shrug lifts them
  const IR = base.Dumbbell_Incline_Row;
  const proneSteps = (move, extra = []) => [
    "Set a bench to about 30 to 45 degrees and lie face down on it, with your chest near the top edge, your toes on the floor and a dumbbell in each hand.",
    "Let the dumbbells hang straight down with your palms facing each other. Keep your arms straight for the whole set.",
    ...move,
    "Lower the dumbbells under control until your shoulder blades have moved back to where they started.",
    ...extra,
    "Lifting straps, as shown, are optional: use them if your grip gives out before your upper back does.",
  ];
  demos.Middle_Back_Shrug = vary(IR, {
    rest: { protract: 14 },
    far: { hand: { at: [0.27, 0.5, 0.14] }, protract: -14, shrug: -4 },
    strapsRecommended: undefined,
    steps: proneSteps([
      "Squeeze your shoulder blades together and back, without bending your elbows, so that the dumbbells come up a little behind you.",
      "Pause for a moment. The movement is small: it comes from your shoulder blades, not your arms.",
    ], ["This is the Kelso shrug. It works the muscles between your shoulder blades; the chest pad takes your lower back out of it."]),
  });
  demos["apogee-incline-dumbbell-shrug"] = vary(IR, {
    rest: { protract: 2, shrug: 0, hand: { at: [0.27, 0.48, 0.2] } },
    far: { hand: { at: [0.27, 0.55, 0.29] }, protract: 2, shrug: 24 },
    strapsRecommended: undefined,
    steps: proneSteps([
      "Lift your shoulders up towards your ears, as high as you can, and pause for a moment. The dumbbells come up a little with them.",
      "Don't bend your elbows or roll your shoulders: the movement is only your shoulders going up.",
    ], ["Lying on the bench stops you from using your legs or swinging, so the traps do all the work."]),
  });
  demos["apogee-overhead-shrug"] = vary(base["seed-overhead-press"], {
    rest: { shrug: 6, hand: { at: [0.45, 2.2, -0.05] }, elbow: [1, -0.4, 0.5], neck: -4 },
    far: { shrug: 24, hand: { at: [0.45, 2.29, -0.05] }, neck: -4 },
    via: [0, 0, 0],
    sway: { pelvis: { at: [0, 0, 0] }, chest: 0, neck: 0, head: 0 },
    time: { out: 1.2, back: 2.0 },
    steps: [
      "Stand with your feet about hip width apart, the bar held over your head with your arms locked straight, hands a little wider than your shoulders. Take it from a rack or press it up.",
      "Squeeze your buttocks and brace your middle, so that your ribs stay down. Keep the bar over the middle of your feet.",
      "Without bending your elbows, shrug your shoulders up towards your ears, so that the bar rises a few centimetres.",
      "Pause, then lower your shoulders slowly until you feel the stretch along the top of your shoulders.",
      "Use a light weight. This works the traps in the position that the shoulder press ends in, and it trains the stability to hold weight overhead.",
    ],
    warning: "Use a light weight and a rack with safety bars. If your arms bend or the bar drifts forward, lower it to your shoulders.",
  });

  // ---- back extensions: the hips are the hinge, the trunk goes from hanging forward to a straight line with the legs ----
  const BE = base.Hyperextensions_Back_Extensions;
  const toesOut = (degrees) => ({ foot: { turn: degrees } });
  demos["apogee-45-degree-hip-extension"] = vary(BE, {
    rest: toesOut(28), far: toesOut(28),
    steps: [
      "Set the pad so it sits just below your hip bones, with your hips free to bend, and hook your heels under the rollers. Turn your toes out a little and let your knees follow them.",
      "Cross your arms over your chest and hang forward from your hips, with your back flat and your head in line with your spine.",
      "Squeeze your buttocks and push your hips into the pad to bring your trunk up, until your body is in one straight line from your heels to your head.",
      "Stop there: going higher adds nothing and strains your lower back. Squeeze your buttocks hard at the top.",
      "Lower slowly, with your back flat, back to the hanging position. Turning your toes out and thinking of your hips, not your back, moves more of the work to your buttocks.",
    ],
  });
  demos["apogee-single-leg-45-degree-hip-extension"] = vary(BE, {
    rest: { other: { foot: { at: [0.12, 1.55, -0.55], turn: 0, pitch: 45 }, knee: [0.1, 0.5, 1] } },
    far: { other: { foot: { at: [0.12, 1.55, -0.55] } } },
    steps: [
      "Set the pad so it sits just below your hip bones, with your hips free to bend. Hook the heel of one foot under the rollers and hold the other leg straight out behind you, off the rollers.",
      "Cross your arms over your chest and hang forward from your hips, with your back flat and your head in line with your spine.",
      "Squeeze the buttock of the leg on the roller and push your hips into the pad to bring your trunk up, until your body is in one straight line.",
      "Keep your hips level: don't let the free leg pull you round. Lower slowly, with your back flat.",
      "Do all your repetitions on one leg, then swap. This is harder than the two-leg version, so you need less weight.",
    ],
  });
  demos["apogee-ghd-hip-extension"] = vary(base.Glute_Ham_Raise, {
    rest: { foot: { turn: 0 } },
    steps: [
      "Set the foot plate so that your hips are just past the front edge of the thigh pad and free to bend, with your feet flat against the plate and your legs straight.",
      "Cross your arms over your chest and hang forward from your hips, with your back flat and your legs straight.",
      "Squeeze your buttocks and the back of your legs to bring your trunk up until your body is in one straight line, or a little above it.",
      "Lower slowly, under control, back to the hanging position.",
      "Because your legs are straight and your hips are the hinge, this is a back extension with a longer range than the 45 degree one. Keep your back flat all the way.",
    ],
  });

  // one hand at a time: the other rests on the thigh
  demos.One_Arm_Lat_Pulldown = vary(PD, {
    rest: {
      hand: hammerHand(0.17), upright: undefined, elbow: [0.5, -0.6, 0.5],
      other: { hand: { at: [0.2, 0.72, 0.28], bar: [-1, 0, 0], palm: [0, -1, 0], free: true }, elbow: [0.4, -1, 0.2], grip: 0.4, upright: undefined },
    },
    far: { hand: { at: [0.17, 1.335, 0.19] }, elbow: [0.3, -1, 0.4] },
    equipment: () => [
      { shape: "tube", radius: 0.014, length: 0.14, on: "hand", only: "l", colour: "steel" },
      { ...PD.equipment[4], side: 1 },
      PD.equipment[3] === undefined ? undefined : { ...PD.equipment[3], only: "l" },
      ...rig.slice(2),
    ].filter(Boolean),
    steps: [
      PULL.seat + " Hold a single handle in one hand, palm facing in, with your arm straight. Rest your other hand on your thigh.",
      "Sit fully upright, without leaning back or twisting. Keep your shoulders level.",
      "Pull your elbow down by your side, in front of you, until your hand is by your chin or upper chest.",
      "Let the handle rise slowly until your arm is straight and you feel the stretch along your side.",
      "Do all your repetitions on one side, then swap. Working one arm at a time lets you pull as far as your shoulder allows and shows any difference between the two sides.",
      STRAPS_RECOMMENDED,
    ],
  });
  // a band pulled down from a hook above: the same movement, with no machine
  demos["apogee-banded-lat-pulldown"] = vary(PD, {
    equipment: () => [
      ...straightBar(0.42),
      PD.equipment[3],
      { shape: "cable", radius: 0.007, from: [0, 2.3, 0.18], on: "hands", colour: "pad" },
      { shape: "box", size: [0.07, 0.07, 0.5], at: [0, 2.3, 0.2], colour: "frame" },
      ...both({ shape: "box", size: [0.06, 2.3, 0.06], at: [0.2, 1.15, 0.45], colour: "frame" }),
      { shape: "box", size: [0.36, 0.07, 0.36], at: [0, 0.455, -0.03], colour: "pad" },
      { shape: "box", size: [0.07, 0.42, 0.07], at: [0, 0.21, -0.03], colour: "frame" },
      { shape: "box", size: [0.5, 0.05, 0.07], at: [0, 0.025, -0.03], colour: "frame" },
    ],
    steps: [
      "Fix a resistance band to a high anchor, such as a pull-up bar or a door anchor. Sit on a bench or the floor below it, and hold the band's bar or handles a little wider than your shoulders, palms facing away.",
      PULL.upright,
      "Pull your elbows down towards your sides, keeping them under your hands.",
      "Stop when your hands are level with your chin. The band pulls harder the lower you go, so the last part is the hardest.",
      "Let your hands rise slowly until your arms are straight and you feel the stretch along your sides.",
      STRAPS_RECOMMENDED,
    ],
  });

  // ---- lever pulldown machines: two arms that swing down from behind the head. Laid out after the maker's photo of the Hammer
  // Strength Iso-Lateral Front Pulldown (arms pivot at the rear columns, handles above and in front of the head); the
  // selectorized and plate-loaded versions of other makers are the same general shape, not matched to a photo. ----
  const MACHINE_PIVOT = [1.6, -0.3];
  const pulldownMachine = ({ x, y = 1.855, palm, grip = "level", steps, restElbow = [1, -0.4, 0.4], farElbow = [0.5, -1, 0.1], upright = 1 }) => {
    const reach = Math.hypot(y - MACHINE_PIVOT[0], 0.17 - MACHINE_PIVOT[1]);
    const farZ = MACHINE_PIVOT[1] + Math.sqrt(reach * reach - (1.335 - MACHINE_PIVOT[0]) ** 2);
    return vary(PD, {
      rest: { hand: { at: [x, y, 0.17], palm }, upright, elbow: restElbow },
      far: { hand: { at: [x, 1.335, farZ], palm }, elbow: farElbow },
      arc: { hand: [x, ...MACHINE_PIVOT] },
      equipment: () => [
        ...levers({ pivot: MACHINE_PIVOT, hand: [x, y, 0.17], grip, plates: [-0.1, -0.5] }),
        ...PD.equipment.slice(5, 11),
        ...both({ shape: "box", size: [0.06, 1.65, 0.08], at: [0.46, 0.83, -0.3], colour: "frame" }),
        ...both({ shape: "box", size: [0.06, 0.05, 1.6], at: [0.46, 0.025, -0.1], colour: "frame" }),
        { shape: "straps", colour: "strap" },
      ],
      steps,
    });
  };
  const machineSteps = (grip, elbows) => [
    "Set the seat so that your thighs are held down by the pads and you can reach the handles with your arms straight. Hold the handles " + grip + ".",
    PULL.upright,
    `Pull your elbows down ${elbows}. The two arms move separately, so you can also do one arm at a time.`,
    "Stop when your hands are level with your chin or your upper chest.",
    "Let the handles rise slowly until your arms are straight and you feel the stretch along your sides.",
    STRAPS_RECOMMENDED,
  ];
  demos["apogee-machine-lat-pulldown"] = pulldownMachine({ x: 0.42, palm: [0, 0.1, 1], steps: machineSteps("a little wider than your shoulders, palms facing away", "and slightly back, close to your sides") });
  demos["apogee-iso-lateral-wide-pulldown"] = pulldownMachine({ x: 0.5, y: 1.78, palm: [0, 0.1, 1], farElbow: [0.7, -1, 0.1], steps: machineSteps("wider than your shoulders, palms facing away", "and slightly back, out to your sides") });
  demos["apogee-machine-lat-pulldown-underhand"] = pulldownMachine({
    x: 0.23, palm: [0, -0.1, -1], restElbow: [0.6, -0.5, 0.5], farElbow: [0.2, -1, 0.3],
    steps: machineSteps("about shoulder width apart, palms facing you", "towards your sides, close to your body"),
  });
  demos["apogee-iso-lateral-lat-pulldown"] = pulldownMachine({
    x: 0.27, palm: [0, -0.1, -1], restElbow: [0.6, -0.5, 0.5], farElbow: [0.3, -1, 0.3],
    steps: machineSteps("with your palms facing you, or turned in to face each other if the handles allow it", "towards your sides, close to your body"),
  });
  demos["apogee-plate-loaded-lat-pulldown"] = pulldownMachine({ x: 0.42, palm: [0, 0.1, 1], steps: machineSteps("a little wider than your shoulders, palms facing away", "and slightly back, close to your sides").map((step) => step.replace("The two arms move separately, so you can also do one arm at a time.", "Load the plates on the arms, starting light.")) });

  demos.Hyperextensions_With_No_Hyperextension_Bench = vary(BE, {
    rest: {
      pelvis: { at: [0, 1.07, -0.05], pitch: 135 }, foot: { at: [0.12, 1.05, -0.95], pitch: 0, turn: 0 }, knee: [0.1, 0.5, 1],
    },
    far: { pelvis: { at: [0, 1.07, -0.05], pitch: 92 }, foot: { at: [0.12, 1.05, -0.95], pitch: 0, turn: 0 } },
    view: { yaw: -85, tilt: 8, centre: [0, 0.8, -0.3], width: 2.6, height: 2.2 },
    equipment: () => [
      { shape: "box", size: [0.4, 0.1, 1.2], at: [0, 0.95, -0.67], colour: "pad" },
      ...[0.18, -0.18].flatMap((x) => [-0.2, -1.1].map((z) => ({ shape: "box", size: [0.06, 0.9, 0.06], at: [x, 0.45, z], colour: "frame" }))),
      { shape: "box", size: [0.5, 0.05, 0.07], at: [0, 0.025, -0.2], colour: "frame" },
      { shape: "box", size: [0.5, 0.05, 0.07], at: [0, 0.025, -1.1], colour: "frame" },
      { shape: "box", size: [0.4, 0.04, 0.12], at: [0, 1.1, -0.95], colour: "strap" },
    ],
    steps: [
      "Lie face down on a sturdy bench or table, with the front of your hips at its edge so that your upper body can hang forward. Have a partner hold your ankles down, or hook them under something heavy.",
      "Cross your arms over your chest and let your upper body hang forward from your hips, with your back flat and your head in line with your spine.",
      "Squeeze your buttocks and lower back to raise your upper body until your body is in one straight line from your head to your heels.",
      "Stop there. Leaning back past a straight line adds nothing and strains your lower back.",
      "Lower slowly, under control, keeping your back flat. A bench this high is not a hyperextension bench: stop hanging lower than you can lift back from.",
    ],
  });
  // on a stability ball: the ball under the hips, the feet wide on the floor behind. It is drawn as slices of a sphere.
  const ball = (z, radius) => Array.from({ length: 7 }, (_, i) => {
    const x = (i - 3) * 0.1, r = Math.sqrt(Math.max(radius * radius - x * x, 0.001));
    return { shape: "tube", radius: r, length: 0.1, at: [x, radius, z], colour: "pad" };
  });
  demos.Weighted_Ball_Hyperextension = vary(BE, {
    rest: {
      pelvis: { at: [0, 0.76, 0.02], pitch: 125 }, neck: -14, head: -8,
      hand: { at: [0.12, 1.4, 0.3], bar: [1, 0, 0], palm: [0, 0, 1], free: true, frame: "chest" },
      foot: { at: [0.2, 0.105, -0.6], turn: 12, pitch: 0 }, knee: [0.2, 0.3, 1],
    },
    far: { pelvis: { at: [0, 0.76, 0.02], pitch: 45 }, neck: 2, head: 1, foot: { at: [0.2, 0.105, -0.6], turn: 12, pitch: 0 } },
    view: { yaw: -85, tilt: 8, centre: [0, 0.6, 0], width: 2.4, height: 1.9 },
    equipment: () => [
      ...ball(0.02, 0.32),
      { shape: "tube", radius: 0.17, ends: [[0, 1.25, 0.2], [0, 1.25, 0.23]], on: "chest", colour: "iron" },
    ],
    steps: [
      "Lie face down over a stability ball, with the ball under your hips and your feet wide on the floor behind you for balance. Hold a weight plate against your chest, or cross your arms over it.",
      "Let your upper body curl forward over the ball, with your back flat and your head in line with your spine.",
      "Squeeze your buttocks and lower back to raise your trunk until your body is in one straight line from your head to your heels.",
      "Stop there. Don't lean back past the line.",
      "Lower slowly, under control. The ball moves, so go slowly and keep your feet wide. Start without the weight.",
    ],
  });

  // ---- machine back extension: seated, the hips held, the trunk pushes a back pad from leaning forward to upright ----
  demos["apogee-machine-back-extension"] = {
    rest: {
      pelvis: { at: [0, 0.6, -0.1], pitch: 25 }, spine: 0, chest: 0, neck: -4, head: -2, shrug: 0, protract: 0,
      hand: { at: [0.12, 1.1, 0.3], bar: [1, 0, 0], palm: [0, 0, 1], free: true, frame: "chest" }, elbow: [0.5, -1, 0.1],
      foot: { at: [0.17, 0.12, 0.45], turn: 10 }, knee: [0.15, 1, 0.4],
    },
    far: { pelvis: { pitch: -2 }, neck: 0, head: 0 },
    stance: "seated",
    lowers: false,
    effort: { pelvis: { at: [0, 0.003, 0], pitch: 0 }, neck: 0, head: 0 },
    time: { out: 1.6, back: 2.2 },
    view: { yaw: -85, tilt: 8, centre: [0, 0.8, 0], width: 2.4, height: 2.0 },
    equipment: [
      { shape: "box", size: [0.36, 0.07, 0.36], at: [0, 0.455, -0.1], colour: "pad" },
      { shape: "box", size: [0.07, 0.42, 0.07], at: [0, 0.21, -0.1], colour: "frame" },
      { shape: "box", size: [0.5, 0.05, 1.4], at: [0, 0.025, 0.2], colour: "frame" },
      { shape: "box", size: [0.3, 0.3, 0.07], at: [0, 1.03, -0.09], on: "chest", colour: "pad" },
      { shape: "box", size: [0.4, 0.06, 0.14], at: [0, 0.6, 0.02], colour: "pad" },
      { shape: "box", size: [0.07, 1.4, 0.07], at: [0, 0.7, -0.55], colour: "frame" },
      { shape: "box", size: [0.44, 0.05, 0.3], at: [0, 0.2, 0.55], pitch: -30, colour: "frame" },
    ],
    steps: [
      "Set the seat so that the machine's pivot is level with your hips, and the belt or pad so that your hips are held back. Put your feet on the platform.",
      "Cross your arms over your chest and lean forward from your hips with your back flat, until your upper back is against the back pad.",
      "Push back against the pad by squeezing your buttocks and lower back, until your trunk is upright or a little behind it.",
      "Stop there. Leaning back past the line adds nothing and strains your lower back.",
      "Return slowly, under control, keeping your back flat rather than rounded.",
    ],
  };

  // ---- plate-loaded shrug machine: two levers pivot far in front of the hands, so the hands go almost straight up ----
  const SHRUG_PIVOT = [0.85, 1.0];
  const shrugFar = SHRUG_PIVOT[1] - Math.sqrt(1 - 0.085 * 0.085);
  demos.Leverage_Shrug = vary(DS, {
    rest: { hand: { at: [0.33, 0.85, 0.0] } },
    far: { hand: { at: [0.33, 0.935, shrugFar] } },
    arc: { hand: [0.33, ...SHRUG_PIVOT] },
    rides: undefined,
    equipment: () => [
      ...levers({ pivot: SHRUG_PIVOT, hand: [0.33, 0.85, 0.0], grip: "upright", plates: [-0.1, 0.3] }),
      { shape: "box", size: [0.9, 0.05, 0.4], at: [0, 0.025, 0.0], colour: "frame" },
      { shape: "box", size: [0.5, 0.05, 1.3], at: [0.5, 0.025, 0.5], colour: "frame" },
      { shape: "box", size: [0.5, 0.05, 1.3], at: [-0.5, 0.025, 0.5], colour: "frame" },
      ...both({ shape: "box", size: [0.06, 0.9, 0.08], at: [0.5, 0.45, 1.0], colour: "frame" }),
      { shape: "straps", colour: "strap" },
    ],
    steps: shrugSteps("Stand between the two levers of the machine, with your feet about hip width apart, holding one handle in each hand at your sides, palms facing in.", [
      "The levers swing in an arc, so the handles move a little forward as they rise. Let them. " + SHRUG_NOTE,
    ]),
  });

  // ======== rows ========
  const ROW_END = "Lower the weight under control until your arms are straight, and let your shoulder blades spread apart.";
  const BENT_WARNING = "Stop before your back rounds. A bent-over row loads your lower back more than a row with a chest pad, so start light.";
  const bentSteps = (grip, pull, extra = [], hold = "Stand with your feet about hip width apart and") => [
    `${hold} ${grip}.`,
    "Bend your knees slightly and push your hips back until your upper body is leaning well forward. Let the weight hang under your shoulders, with your back flat.",
    pull,
    "Squeeze your shoulder blades together at the top. Keep your upper body where it is, without jerking the weight up.",
    ROW_END,
    ...extra,
    STRAPS_RECOMMENDED,
  ];

  // ---- barbell and Smith machine, bent over ----
  const RB = base["seed-barbell-row"], SMR = base.Smith_Machine_Bent_Over_Row;
  const withHands = (parent, { x, y = 0.387, z = 0.09, palm, restElbow, farElbow, pitch, farY = 0.84, farZ = -0.01, pelvisY }) => vary(parent, {
    rest: {
      ...(pitch === undefined ? {} : { pelvis: { pitch, ...(pelvisY === undefined ? {} : { at: [0, pelvisY, -0.36] }) } }),
      hand: { at: [x, y, z], palm }, elbow: restElbow ?? parent.rest.elbow,
    },
    far: { hand: { at: [x, farY, farZ], palm }, ...(farElbow === undefined ? {} : { elbow: farElbow }) },
  });
  demos["Reverse_Grip_Bent-Over_Rows"] = vary(withHands(RB, { x: 0.3, y: 0.43, z: 0.14, palm: [0, 0, 1], restElbow: [0.6, 0.6, -0.5], pitch: 62, pelvisY: 0.88, farZ: 0.05 }), {
    steps: bentSteps("the bar just inside your shoulders, palms facing forward", "Pull the bar to your lower stomach, with your elbows going back past your body and staying close to your sides.", [
      "Underhand puts a little more work on your biceps and keeps your elbows close, and studies find about the same lat work as overhand: use whichever you can hold with a flat back.",
    ]),
    warning: BENT_WARNING,
  });
  demos["apogee-snatch-grip-barbell-row"] = vary(withHands(RB, { x: 0.62, y: 0.52, z: 0.09, palm: [0, 0, -1], restElbow: [1, 0.3, -0.3] }), {
    steps: bentSteps("the bar with a very wide overhand grip, about twice shoulder width", "Pull the bar to your upper stomach or lower chest, with your elbows going out and up to the sides.", [
      "The wide grip moves the work towards your upper back and rear shoulders, and shortens the range. Use less weight than for a normal row.",
    ]),
    warning: BENT_WARNING,
  });
  demos.Barbell_Rear_Delt_Row = vary(withHands(RB, { x: 0.5, y: 0.5, z: 0.09, palm: [0, 0, -1], restElbow: [1, 0.2, -0.2], farElbow: [1, 0.3, 0], pitch: 78, farY: 0.92 }), {
    steps: bentSteps("the bar with an overhand grip, a good deal wider than your shoulders", "Pull the bar towards your upper chest, with your elbows going straight out to the sides, level with your back.", [
      "With your elbows out, your rear shoulders and upper back do more of the work than your lats. Use a lighter weight than for a normal row.",
    ]),
    warning: BENT_WARNING,
  });
  demos["apogee-trap-bar-row"] = vary(RB, {
    rest: { hand: { at: [0.3, 0.387, 0.0], bar: [0, 0, 1], palm: [-1, 0, 0] } },
    far: { hand: { at: [0.3, 0.84, -0.04], bar: [0, 0, 1], palm: [-1, 0, 0] } },
    equipment: () => [...base.Trap_Bar_Deadlift.equipment, { shape: "straps", colour: "strap" }],
    steps: bentSteps("the neutral handles of a trap bar, palms facing each other", "Pull the handles to your lower ribs, with your elbows close to your sides and going back.", [
      "The weight is beside your body, not in front of it, so a trap bar row is easier on your back and your wrists than a barbell row.",
    ], "Stand inside a trap bar with your feet about hip width apart and hold"),
    warning: BENT_WARNING,
  });
  demos["apogee-smith-machine-underhand-row"] = vary(withHands(SMR, { x: 0.3, y: 0.46, z: 0.04, palm: [0, 0, 1], restElbow: [0.6, 0.7, -0.7], farY: 0.875, farZ: 0.02 }), {
    steps: [
      "Stand with your feet about hip width apart and the bar over the middle of your feet. Hold it just inside your shoulders, palms facing forward.",
      "Bend your knees slightly and push your hips back until your upper body is leaning well forward, with your back flat. Turn the bar to unhook it.",
      "Pull the bar straight up to your lower stomach, with your elbows going back past your body.",
      "Squeeze your shoulder blades together at the top, without lifting your upper body to help.",
      ROW_END,
      STRAPS_RECOMMENDED,
    ],
    warning: "Stop before your back rounds. Your lower back still holds you up here, so start light.",
  });
  demos["apogee-smith-machine-rear-delt-row"] = vary(withHands(SMR, { x: 0.5, y: 0.52, z: 0.04, palm: [0, 0, -1], restElbow: [1, 0.2, -0.2], farElbow: [1, 0.3, 0], pitch: 74, farY: 0.93, farZ: 0.02 }), {
    steps: [
      "Stand with your feet about hip width apart and the bar over the middle of your feet. Hold it with an overhand grip, a good deal wider than your shoulders.",
      "Bend your knees slightly and push your hips back until your upper body is leaning well forward, with your back flat. Turn the bar to unhook it.",
      "Pull the bar towards your upper chest, with your elbows going straight out to the sides.",
      "Squeeze your shoulder blades together at the top. Your rear shoulders and upper back do more of the work than in a normal row, so use a lighter weight.",
      ROW_END,
      STRAPS_RECOMMENDED,
    ],
    warning: "Stop before your back rounds. Your lower back still holds you up here, so start light.",
  });

  // ---- dumbbells and kettlebells, bent over with both hands ----
  const DB_EQUIP = [...dumbbell, { shape: "straps", colour: "strap" }];
  const KB_EQUIP = [
    { shape: "tube", radius: 0.014, length: 0.13, on: "hand", colour: "steel" },
    { shape: "tube", radius: 0.085, length: 0.12, on: "hand", colour: "iron" },
    { shape: "straps", colour: "strap" },
  ];
  const twoHand = ({ x = 0.27, y = 0.39, z = 0.09, bar, palm, restElbow = [0.6, 0.6, -0.7], farElbow, equipment = DB_EQUIP, pitch, farY = 0.84, farZ = -0.01, steps, warning = BENT_WARNING }) => vary(RB, {
    rest: { ...(pitch === undefined ? {} : { pelvis: { pitch } }), hand: { at: [x, y, z], bar, palm }, elbow: restElbow },
    far: { hand: { at: [x, farY, farZ], bar, palm }, ...(farElbow === undefined ? {} : { elbow: farElbow }) },
    equipment: () => equipment,
    steps, warning,
  });
  const NEUTRAL_Z = { bar: [0, 0, 1], palm: [-1, 0, 0] }, OVER_X = { bar: [-1, 0, 0], palm: [0, 0, -1] }, UNDER_X = { bar: [-1, 0, 0], palm: [0, 0, 1] };
  demos["Bent_Over_Two-Dumbbell_Row"] = twoHand({ ...OVER_X, steps: bentSteps("a dumbbell in each hand, palms facing back", "Pull the dumbbells to your lower ribs, with your elbows going up and back, close to your body.", [], "Stand with your feet about hip width apart and hold") });
  demos["Bent_Over_Two-Dumbbell_Row_With_Palms_In"] = twoHand({ ...NEUTRAL_Z, steps: bentSteps("a dumbbell in each hand, palms facing each other", "Pull the dumbbells to your lower ribs, with your elbows going up and back, close to your body.", [], "Stand with your feet about hip width apart and hold") });
  demos["apogee-underhand-dumbbell-row"] = twoHand({ ...UNDER_X, x: 0.25, y: 0.42, z: 0.14, restElbow: [0.5, 0.6, -0.6], pitch: 64, farZ: 0.04, steps: bentSteps("a dumbbell in each hand, palms facing forward", "Pull the dumbbells to your lower stomach, with your elbows going back past your body and staying close to your sides.", [
    "Underhand puts a little more work on your biceps and keeps your elbows close. Your lats work about as hard as with palms facing in.",
  ], "Stand with your feet about hip width apart and hold") });
  demos["apogee-dumbbell-rear-delt-row"] = twoHand({ ...OVER_X, x: 0.4, y: 0.47, z: 0.09, restElbow: [1, 0.2, -0.2], farElbow: [1, 0.3, 0], pitch: 78, farY: 0.9, steps: bentSteps("a dumbbell in each hand, palms facing back", "Pull the dumbbells up and out, with your elbows going straight out to the sides, level with your back.", [
    "With your elbows out, your rear shoulders and upper back do more of the work than your lats. Use a lighter weight than for a normal row.",
  ], "Stand with your feet about hip width apart and hold") });
  demos["Two-Arm_Kettlebell_Row"] = twoHand({ ...NEUTRAL_Z, equipment: KB_EQUIP, steps: bentSteps("a kettlebell in each hand by its handle, palms facing each other", "Pull the kettlebells to your lower ribs, with your elbows going up and back, close to your body.", [], "Stand with your feet about hip width apart and hold") });
  demos["One-Arm_Kettlebell_Row"] = vary(base["One-Arm_Dumbbell_Row"], {
    equipment: (equipment) => [...KB_EQUIP.map((part) => ({ ...part, only: "l" })), ...equipment.filter((part) => part.colour === "pad" || part.colour === "frame")],
    steps: [
      "Put one hand and the knee on the same side on a flat bench, with your other foot flat on the floor beside it. Standing with both feet on the floor and one hand on the bench works just as well.",
      "Keep your back flat, with your shoulders only a little higher than your hips.",
      "Let the kettlebell hang straight down from its handle, with your palm facing in, until you feel a stretch along your side.",
      "Pull your elbow up and back towards your hip, close to your body, until the kettlebell is beside your lower ribs.",
      "Don't twist your body to get the weight up. Your hips and shoulders stay level.",
      "Lower the kettlebell under control until your arm is straight. Finish one side before you swap.",
      STRAPS_RECOMMENDED,
    ],
  });

  // ---- pendlay: from a dead stop on the floor, with the upper body level ----
  const PENDLAY_STEPS = [
    "Stand with the bar over the middle of your feet, feet about hip width apart. Bend your knees and hips until your upper body is almost level with the floor, with your back flat, and hold the bar just outside your shoulders, palms facing back.",
    "Start with the bar resting on the floor and your arms straight. Take a breath and brace your middle.",
    "Pull the bar from the floor to your lower chest in one quick, controlled motion, with your elbows going up and back. Your upper body stays level.",
    "Lower the bar all the way back to the floor and let it stop there. Reset your back and breathe before every repetition.",
    "The dead stop removes the bounce, so each repetition starts from your back, not from the stretch. Use less weight than for a normal row.",
    STRAPS_RECOMMENDED,
  ];
  demos["apogee-pendlay-row"] = vary(RB, {
    rest: { pelvis: { at: [0, 0.8, -0.45], pitch: 84 }, hand: { at: [0.41, 0.23, 0.0] }, foot: { at: [0.14, 0.105, -0.1] }, knee: [0.15, 0.2, 1] },
    far: { hand: { at: [0.41, 0.8, -0.05] } },
    time: { out: 1.0, back: 1.6 },
    steps: PENDLAY_STEPS,
    warning: BENT_WARNING,
  });
  demos["apogee-smith-machine-pendlay-row"] = vary(SMR, {
    rest: { pelvis: { at: [0, 0.8, -0.45], pitch: 84 }, hand: { at: [0.4, 0.3, 0.0] }, foot: { at: [0.14, 0.105, -0.1] }, knee: [0.15, 0.2, 1] },
    far: { hand: { at: [0.4, 0.82, -0.03] } },
    time: { out: 1.0, back: 1.6 },
    steps: PENDLAY_STEPS.map((step, i) => i === 0 ? "Stand with the Smith machine bar over the middle of your feet, set low, feet about hip width apart. Bend your knees and hips until your upper body is almost level with the floor, with your back flat, and hold the bar just outside your shoulders, palms facing back." : step.replace("on the floor", "on its low stops").replace("back to the floor", "back to the low stops")),
    warning: BENT_WARNING,
  });

  // ---- seal rows: face down on a high flat bench, so the weight hangs free and your lower back is out of it ----
  const SEAL_BENCH = [
    { shape: "box", size: [0.3, 0.07, 1.9], at: [0, 0.835, -0.25], colour: "pad" },
    { shape: "box", size: [0.07, 0.05, 1.8], at: [0, 0.78, -0.25], colour: "frame" },
    ...[0.6, -1.1].flatMap((z) => [
      { shape: "box", size: [0.06, 0.78, 0.06], at: [0, 0.39, z], colour: "frame" },
      { shape: "box", size: [0.5, 0.04, 0.07], at: [0, 0.02, z], colour: "frame" },
    ]),
  ];
  const sealRow = ({ x = 0.3, bar, palm, equipment, steps, restElbow = [0.3, 0.5, -1] }) => ({
    rest: {
      pelvis: { at: [0, 0.97, -0.3], pitch: 88 }, spine: 0, chest: -3, neck: -4, head: -2, shrug: 2, protract: 12,
      hand: { at: [x, 0.34, 0.3], bar, palm, free: true }, elbow: restElbow,
      foot: { at: [0.12, 0.98, -1.2], turn: 0, pitch: 0 }, knee: [0.1, 0.5, 1],
    },
    far: { protract: -12, shrug: -4, hand: { at: [x, 0.8, 0.22], bar, palm } },
    stance: "supported", rides: true,
    effort: { chest: -1.5, neck: -1, head: 2, shrug: 1 },
    time: { out: 1.4, back: 1.9 },
    view: { yaw: -112, tilt: 12, centre: [0, 0.7, -0.1], width: 2.6, height: 1.9 },
    equipment: [...equipment, ...SEAL_BENCH],
    strapsRecommended: true,
    steps,
  });
  const sealSteps = (what, grip, pull) => [
    "Lie face down on a high flat bench, with your chest at its front end and your arms hanging down beside it. The bench must be high enough for the weight to hang free above the floor.",
    `Let ${what} hang straight down${grip}, and let your shoulder blades spread apart.`,
    pull,
    "Squeeze your shoulder blades together at the top. Keep your chest and hips on the bench, so that only your arms and shoulder blades move.",
    "Lower the weight under control until your arms are straight. It never touches the floor.",
    "Because the bench holds you up, your lower back is out of the exercise, and you cannot swing the weight.",
    STRAPS_RECOMMENDED,
  ];
  demos["apogee-barbell-seal-row"] = sealRow({
    ...OVER_X, equipment: [...longBar, { shape: "straps", colour: "strap" }],
    steps: sealSteps("the bar", ", held just outside your shoulders with an overhand grip", "Pull the bar up to the underside of the bench, with your elbows going up and back, at about 60 to 70 degrees from your body."),
  });
  demos.Lying_Cambered_Barbell_Row = sealRow({
    ...NEUTRAL_Z, x: 0.28, equipment: [
      { shape: "tube", radius: 0.015, length: 0.8, on: "hands", colour: "steel" },
      { shape: "tube", radius: 0.017, length: 0.16, on: "hand", colour: "steel" },
      ...both({ shape: "tube", radius: 0.22, length: 0.05, at: [0.45, 0, 0], on: "hands", colour: "iron" }),
      { shape: "straps", colour: "strap" },
    ],
    steps: sealSteps("the cambered bar", ", held by its neutral handles, palms facing each other", "Pull the handles up to the underside of the bench, with your elbows going up and back, close to your body."),
  });
  demos["apogee-dumbbell-seal-row"] = sealRow({
    ...NEUTRAL_Z, x: 0.28, equipment: DB_EQUIP,
    steps: sealSteps("a dumbbell in each hand", ", palms facing each other", "Pull the dumbbells up to the underside of the bench, with your elbows going up and back, close to your body."),
  });

  // ---- chest-supported: face down on an incline bench, the weight hangs from your arms ----
  const IR_BENCH = IR.equipment.filter((part) => part.colour === "pad" || part.colour === "frame");
  const proneRow = (steps, extra = {}) => vary(IR, steps === undefined ? extra : { steps, ...extra });
  const CS_STEPS = (what, grip, pull) => [
    "Set a bench to about 35 to 45 degrees and lie face down on it, with your chest near the top edge and your toes on the floor.",
    `Let ${what} hang straight down${grip}, and let your shoulder blades spread apart.`,
    pull,
    "Squeeze your shoulder blades together at the top. Keep your chest on the pad, so that only your arms and shoulder blades move.",
    "Lower the weight under control until your arms are straight.",
    STRAPS_RECOMMENDED,
  ];
  demos["apogee-chest-supported-barbell-row"] = proneRow(CS_STEPS("the bar", ", held a little wider than your shoulders with an overhand grip", "Pull the bar to your lower chest, with your elbows going up and back, at about 60 to 70 degrees from your body."), {
    rest: { hand: { at: [0.35, 0.5, 0.218], bar: [-1, 0, 0], palm: [0, 0, -1] } },
    far: { hand: { at: [0.35, 0.865, -0.02], bar: [-1, 0, 0], palm: [0, 0, -1] } },
    equipment: () => [...longBar, { shape: "straps", colour: "strap" }, ...IR_BENCH],
  });
  demos["apogee-one-arm-chest-supported-dumbbell-row"] = proneRow(undefined, {
    rest: { other: { hand: { at: [0.27, 0.45, 0.2], bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [0.3, 0.5, -1], grip: 0.4, protract: 12 } },
    equipment: (equipment) => equipment.map((part) => part.colour === "strap" || part.on === "hand" ? { ...part, only: "l" } : part),
    steps: [
      "Set a bench to about 35 to 45 degrees and lie face down on it, with your chest near the top edge and your toes on the floor. Hold a dumbbell in one hand and let your other arm hang loose.",
      "Let the dumbbell hang straight down with your palm facing in, and let your shoulder blade spread apart.",
      "Pull your elbow up and back, close to your body, until the dumbbell is beside your lower ribs.",
      "Squeeze your shoulder blade towards your spine at the top. Keep your chest on the pad and your hips level.",
      "Lower the dumbbell under control until your arm is straight. Finish one side before you swap.",
      STRAPS_RECOMMENDED,
    ],
  });
  // plate-loaded T-bar and incline rows: the levers pivot behind you on the floor and swing up over the pad
  const TBAR_PIVOT = [0.03, -0.9];
  const tbarRow = ({ x = 0.2, y = 0.437, bar = [0, 0, 1], palm = [-1, 0, 0], grip = "upright", steps }) => vary(IR, {
    rest: { hand: { at: [x, y, 0.218], bar, palm } },
    far: { hand: { at: [x, 0.865, TBAR_PIVOT[1] + Math.sqrt(Math.hypot(y - TBAR_PIVOT[0], 0.218 - TBAR_PIVOT[1]) ** 2 - (0.865 - TBAR_PIVOT[0]) ** 2)], bar, palm } },
    arc: { hand: [x, ...TBAR_PIVOT] },
    rides: undefined,
    equipment: () => [
      ...levers({ pivot: TBAR_PIVOT, hand: [x, y, 0.218], grip, plates: [0.12, 0.3] }),
      { shape: "straps", colour: "strap" },
      ...IR_BENCH,
    ],
    steps,
  });
  const tbarSteps = (grip, pull) => [
    "Set the chest pad so that your chest rests on it with your arms hanging free, and put your toes on the floor. Hold the handles " + grip + ".",
    "Let your arms hang straight, so that your shoulder blades spread apart.",
    pull,
    "Squeeze your shoulder blades together at the top. Keep your chest on the pad.",
    "Lower the handles under control until your arms are straight.",
    STRAPS_RECOMMENDED,
  ];
  demos["Lying_T-Bar_Row"] = tbarRow({ x: 0.14, steps: tbarSteps("with your palms facing each other", "Pull the handles to your lower ribs, with your elbows going up and back, close to your body.") });
  demos["apogee-chest-supported-t-bar-row-wide-grip"] = tbarRow({ x: 0.4, y: 0.5, steps: tbarSteps("with the wide handles, palms facing each other", "Pull the handles to your upper stomach, with your elbows going out and back, at about 60 to 70 degrees from your body.") });
  demos["apogee-underhand-t-bar-row"] = tbarRow({ x: 0.2, bar: [-1, 0, 0], palm: [0, 1, 0], grip: "level", steps: tbarSteps("with your palms facing up, about shoulder width apart", "Pull the handles to your lower stomach, with your elbows going back past your body and close to your sides.") });
  demos["apogee-iso-lateral-t-bar-row"] = tbarRow({ x: 0.27, steps: tbarSteps("with your palms facing each other. The two arms move separately, so you can also do one arm at a time", "Pull the handles to your lower ribs, with your elbows going up and back, close to your body.") });
  demos["apogee-plate-loaded-incline-row"] = tbarRow({ x: 0.27, steps: tbarSteps("with your palms facing each other", "Pull your elbows up and back until your hands are beside your lower ribs.") });

  // ---- landmine ----
  const LMR = base["Bent_Over_Two-Arm_Long_Bar_Row"];
  demos["T-Bar_Row_with_Handle"] = vary(LMR, {
    steps: [
      "Put one end of the bar in a landmine holder or a corner, and load the other end. Stand over the bar with your back to the fixed end, and hook a T-bar handle under it, just behind the plates.",
      "Bend your knees slightly and push your hips back until your upper body leans forward about 45 degrees or a little more. Keep your back flat.",
      "Let your arms hang straight, so that your shoulder blades spread apart.",
      "Pull the handle to your upper stomach, with your elbows close to your body and going back behind you.",
      "Squeeze your shoulder blades together, then lower the bar under control until your arms are straight. Keep your upper body where it is.",
      STRAPS_RECOMMENDED,
    ],
  });
  demos["Bent_Over_One-Arm_Long_Bar_Row"] = vary(LMR, {
    rest: { other: { hand: { at: [0.32, 0.64, 0.0], bar: [-1, 0, 0], palm: [0, -1, 0], free: true }, elbow: [0.6, -0.2, -1], grip: 0.4 } },
    steps: [
      "Put one end of the bar in a landmine holder or a corner, and load the other end. Stand beside the bar, and hold the handle just behind the plates with one hand.",
      "Bend your knees slightly and push your hips back until your upper body leans forward about 45 degrees. Rest your other hand on your thigh, and keep your back flat.",
      "Let your arm hang straight, so that your shoulder blade spreads apart.",
      "Pull the handle to your lower ribs, with your elbow close to your body and going back behind you. Don't twist.",
      "Lower the bar under control until your arm is straight. Finish one side before you swap.",
      STRAPS_RECOMMENDED,
    ],
  });

  // ======== cable rows ========
  const SR = base.Seated_Cable_Rows;
  const SR_REST = SR.equipment.slice(2); // straps, cable, tower, seat and footplate
  const vHandle = [
    { shape: "tube", radius: 0.013, length: 0.13, on: "hand", colour: "steel" },
  ];
  const connect = (x) => ({ shape: "tube", radius: 0.012, length: 2 * x, at: [0, 0.07, 0], on: "hands", colour: "steel" });
  const cableRow = ({ rest, far, equipment, steps, upright, elbows, tail }) => vary(SR, {
    rest: { hand: rest, ...(upright === undefined ? {} : { upright }), ...(elbows === undefined ? {} : { elbow: elbows[0] }) },
    far: { hand: far, ...(elbows === undefined ? {} : { elbow: elbows[1] }) },
    equipment: () => equipment,
    steps,
    ...(tail ?? {}),
  });
  const vertical = (x, y, z) => ({ at: [x, y, z], bar: [0, 1, 0], palm: [-1, 0, 0], free: true });
  const crossBar = (x, y, z, palm) => ({ at: [x, y, z], bar: [-1, 0, 0], palm, free: true });
  const seatedSteps = (grip, pull, extra = []) => [
    `Sit with your feet on the plate and your knees slightly bent, holding ${grip} with your arms straight in front of you.`,
    "Start with your shoulder blades spread and your chest tall. A slight lean forward at the stretch is fine.",
    pull,
    "Keep your torso still, without rocking back. Your back should do the work, not your swing.",
    "Let your arms straighten slowly until you feel the stretch in your back, then repeat.",
    ...extra,
    STRAPS_RECOMMENDED,
  ];
  demos["apogee-seated-cable-row-neutral-bar"] = cableRow({
    rest: vertical(0.13, 0.9, 0.503), far: { at: [0.15, 0.8, -0.08], bar: [0, 1, 0], palm: [-1, 0, 0] },
    equipment: [...vHandle, connect(0.13), ...SR_REST],
    steps: seatedSteps("a bar with parallel handles, palms facing each other", "Pull the handles to your lower ribs, moving your elbows past your body and squeezing your shoulder blades together."),
  });
  demos["apogee-seated-cable-row-rope"] = cableRow({
    rest: vertical(0.05, 0.9, 0.503), far: { at: [0.2, 0.85, -0.08], bar: [0, 1, 0], palm: [-1, 0, 0] },
    equipment: [{ shape: "tube", radius: 0.02, length: 0.13, on: "hand", colour: "pad", rope: true }, ...SR_REST],
    elbows: [[1, -0.5, 0], [1, 0, -1]],
    steps: seatedSteps("the ends of a rope, palms facing each other", "Pull the rope to your lower ribs, and let your hands move apart as they pass your sides, with your elbows going past your body.", ["The rope lets your hands move apart, so your elbows can flare a little. This works the middle of your back."]),
  });
  demos["apogee-seated-cable-row-underhand"] = cableRow({
    rest: crossBar(0.13, 0.9, 0.503, [0, 1, 0]), far: { at: [0.14, 0.8, -0.08], bar: [-1, 0, 0], palm: [0, 1, 0] }, upright: undefined,
    equipment: [{ shape: "tube", radius: 0.013, length: 0.5, on: "hands", colour: "steel" }, ...SR_REST],
    elbows: [[0.4, -0.5, 0], [0.3, 0, -1]],
    steps: seatedSteps("a straight bar with your palms facing up, about shoulder width apart", "Pull the bar to your lower stomach, with your elbows close to your sides and going back past your body.", ["Underhand puts a little more work on your biceps and keeps your elbows in. Your lats work about as hard as with other grips."]),
  });
  demos["apogee-seated-cable-row-wide-grip"] = cableRow({
    rest: crossBar(0.4, 0.95, 0.503, [0, -1, 0]), far: { at: [0.4, 0.98, -0.02], bar: [-1, 0, 0], palm: [0, -1, 0] }, upright: undefined,
    equipment: [{ shape: "tube", radius: 0.013, length: 0.9, on: "hands", colour: "steel" }, ...SR_REST],
    elbows: [[1, 0.3, 0], [1, 0.4, -0.4]],
    steps: seatedSteps("a long bar with an overhand grip, a good deal wider than your shoulders", "Pull the bar to your lower chest, with your elbows going out and back, at about 60 to 70 degrees from your body.", ["The wide grip puts more of the work on your upper back and rear shoulders, and shortens the range."]),
  });
  demos["apogee-seated-cable-row-wide-mag-grip"] = vary(demos["apogee-seated-cable-row-wide-grip"], {
    steps: seatedSteps("the wide handle, palms facing down or turned in a little to follow the grips", "Pull the handle to your lower chest, with your elbows going out and back, at about 60 to 70 degrees from your body.", ["The wide grip puts more of the work on your upper back and rear shoulders, and shortens the range."]),
  });
  // a cable that comes from above: the hands start higher and finish lower than at a low pulley
  const HIGH_TOWER = tower({ z: 1.6, height: 2.2, pulley: 1.5, reach: 0.25 });
  const highRest = [SR.equipment[2], { ...SR.equipment[3], from: [0, 1.5, 1.35] }, ...HIGH_TOWER, ...SR.equipment.slice(4 + tower({ z: 1.6, height: 1.5, pulley: 0.8, reach: 0.25 }).length)];
  for (const [id, label] of [["apogee-seated-high-cable-row", "Set the pulley above your head"], ["Elevated_Cable_Rows", "Set the pulley high, above your head"]]) {
    demos[id] = cableRow({
      rest: vertical(0.1, 1.05, 0.5), far: { at: [0.12, 0.92, -0.06], bar: [0, 1, 0], palm: [-1, 0, 0] },
      equipment: [...vHandle, connect(0.1), ...highRest],
      steps: seatedSteps("the handle, with a pulley above your head", "Pull the handle down and back to your lower chest, with your elbows going past your body and your shoulder blades squeezing together.", [label + ". The pull is slightly downwards, which puts more of the work on your lower lats and mid back."]),
    });
  }
  // from a band instead of a machine
  demos["apogee-band-row"] = cableRow({
    rest: vertical(0.075, 0.9, 0.503), far: { at: [0.1, 0.8, -0.08], bar: [0, 1, 0], palm: [-1, 0, 0] },
    equipment: [
      ...vHandle, connect(0.075), { shape: "straps", colour: "strap" },
      { shape: "cable", radius: 0.008, from: [0, 0.8, 1.35], on: "hands", colour: "pad" },
      { shape: "box", size: [0.3, 0.3, 0.1], at: [0, 0.5, 1.4], colour: "frame" },
      ...SR_REST.filter((part) => part.shape === "box" && part.at[2] < 0.8 && part.colour !== "iron"),
    ],
    steps: seatedSteps("the handles of a resistance band that is anchored in front of you at about chest height, or looped round your feet", "Pull the handles to your lower ribs, moving your elbows past your body and squeezing your shoulder blades together.", ["A band pulls harder the further it stretches, so the end of the row is the hardest part."]),
  });

  // one hand at a time: a single handle, the other hand rests on the thigh
  const IDLE = { hand: { at: [0.22, 0.72, 0.28], bar: [-1, 0, 0], palm: [0, -1, 0], free: true }, elbow: [0.4, -1, 0.2], grip: 0.4, upright: undefined };
  const oneArm = ({ rest, far, from, steps, equipment = SR_REST, elbows, tail }) => vary(SR, {
    rest: { hand: rest, other: IDLE, ...(elbows === undefined ? {} : { elbow: elbows[0] }) },
    far: { hand: far, ...(elbows === undefined ? {} : { elbow: elbows[1] }) },
    equipment: () => [
      { shape: "tube", radius: 0.013, length: 0.13, on: "hand", only: "l", colour: "steel" },
      { ...SR.equipment[2], only: "l" },
      { ...SR.equipment[3], side: 1, from },
      ...equipment.slice(2),
    ],
    steps,
    ...(tail ?? {}),
  });
  const oneArmSteps = (grip, pull, extra = []) => [
    `Sit with your feet on the plate and your knees slightly bent, holding ${grip} in one hand with your arm straight in front of you. Rest your other hand on your thigh.`,
    "Start with your shoulder blade spread and your chest tall. Keep your shoulders level, without twisting.",
    pull,
    "Keep your torso still, without rocking back or turning.",
    "Let your arm straighten slowly until you feel the stretch in your back. Finish one side before you swap.",
    ...extra,
    STRAPS_RECOMMENDED,
  ];
  demos["Seated_One-arm_Cable_Pulley_Rows"] = oneArm({
    rest: vertical(0.1, 0.9, 0.503), far: { at: [0.12, 0.8, -0.08], bar: [0, 1, 0], palm: [-1, 0, 0] }, from: [0.1, 0.8, 1.35],
    steps: oneArmSteps("a single handle", "Pull the handle to your lower ribs, moving your elbow past your body and squeezing your shoulder blade towards your spine."),
  });
  demos["apogee-one-arm-high-cable-row"] = oneArm({
    rest: vertical(0.1, 1.05, 0.5), far: { at: [0.12, 0.92, -0.06], bar: [0, 1, 0], palm: [-1, 0, 0] }, from: [0.1, 1.5, 1.35],
    equipment: highRest,
    steps: oneArmSteps("a single handle, with the pulley above your head", "Pull the handle down and back to your lower chest, with your elbow going past your body.", ["The pull is slightly downwards, which puts more of the work on your lower lats and mid back."]),
  });
  demos["apogee-one-arm-cable-lat-row"] = oneArm({
    rest: vertical(0.1, 1.05, 0.5), far: { at: [0.14, 0.78, -0.1], bar: [0, 1, 0], palm: [-1, 0, 0] }, from: [0.1, 1.5, 1.35],
    equipment: highRest,
    steps: oneArmSteps("a single handle, with the pulley above your head", "Pull the handle down towards your hip, with your elbow close to your side and travelling down and back, as if you were putting your elbow in your back pocket.", ["Driving the elbow to the hip puts more of the work on your lats."]),
  });
  demos["apogee-one-arm-cable-rear-delt-row"] = oneArm({
    rest: vertical(0.12, 0.95, 0.5), far: { at: [0.3, 1.12, 0.1], bar: [0, 1, 0], palm: [-1, 0, 0] }, from: [0.1, 0.95, 1.35], elbows: [[1, -0.5, 0], [1, 0.5, -0.2]],
    steps: oneArmSteps("a single handle", "Pull the handle towards your shoulder, with your elbow going out to the side, level with your shoulder.", ["With your elbow out, your rear shoulder and upper back do more of the work than your lats. Use a lighter weight."]),
  });
  // both hands, rope, elbows out to the sides: the rear shoulders and the upper back
  const rearDeltRope = (steps) => cableRow({
    rest: vertical(0.05, 0.95, 0.5), far: { at: [0.26, 1.15, 0.08], bar: [0, 1, 0], palm: [-1, 0, 0] },
    equipment: [{ shape: "tube", radius: 0.02, length: 0.13, on: "hand", colour: "pad", rope: true }, ...SR_REST], elbows: [[1, -0.5, 0], [1, 0.5, -0.2]],
    steps,
  });
  demos["Cable_Rope_Rear-Delt_Rows"] = rearDeltRope(seatedSteps("the ends of a rope, palms facing down or in", "Pull the rope towards your face, spreading your hands apart, with your elbows going out to the sides, level with your shoulders.", ["With your elbows out, your rear shoulders and upper back do more of the work than your lats. Use a lighter weight than for a normal row."]));
  demos["Low_Pulley_Row_To_Neck"] = rearDeltRope(seatedSteps("the ends of a rope, palms facing down or in", "Pull the rope towards your neck, spreading your hands apart, with your elbows going out to the sides, level with your shoulders.", ["With your elbows out, your rear shoulders and upper back do more of the work than your lats. Use a lighter weight than for a normal row."]));

  // standing, facing a cable at chest height
  const standRow = (one) => vary(SR, {
    rest: {
      pelvis: { at: [0, 1.0, -0.12], pitch: 14 }, spine: 0, chest: 0, neck: -6, head: -3, shrug: 2, protract: 10,
      hand: vertical(0.1, 1.2, 0.5), upright: undefined, elbow: [1, -0.5, 0],
      foot: { at: [0.14, 0.105, 0.0], turn: 8 }, knee: [0, 0, 1],
      ...(one ? { other: IDLE_STAND } : {}),
    },
    far: { pelvis: { pitch: 8 }, protract: -12, hand: { at: [0.12, 1.1, -0.05], bar: [0, 1, 0], palm: [-1, 0, 0] } },
    stance: "standing",
    view: { yaw: -122, tilt: 10, centre: [0, 0.95, 0.6], width: 2.8, height: 2.3 },
    equipment: () => [
      { shape: "tube", radius: 0.013, length: 0.13, on: "hand", ...(one ? { only: "l" } : {}), colour: "steel" },
      ...(one ? [] : [connect(0.1)]),
      { ...SR.equipment[2], ...(one ? { only: "l" } : {}) },
      { ...SR.equipment[3], from: [0.1, 1.2, 1.35], ...(one ? { side: 1 } : {}) },
      ...tower({ z: 1.6, height: 2.0, pulley: 1.2, reach: 0.25 }),
    ],
    steps: [
      `Stand facing a cable set at about chest height, a few steps back, with your feet about hip width apart and ${one ? "the handle in one hand" : "the handles in both hands"}, arms straight in front of you.`,
      "Brace your middle and keep your back flat. Lean forward a little, so that the cable doesn't pull you over.",
      "Pull the handle to your lower ribs, moving your elbow past your body and squeezing your shoulder blade towards your spine.",
      "Keep your torso still. Don't lean back or rock to move the weight.",
      one ? "Let your arm straighten slowly. Finish one side before you swap." : "Let your arms straighten slowly until you feel the stretch in your back.",
      STRAPS_RECOMMENDED,
    ],
  });
  const IDLE_STAND = { hand: { at: [0.3, 0.98, 0.0], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.4, -1, -0.2], grip: 0.4, upright: undefined };
  demos["apogee-standing-cable-row"] = standRow(false);
  demos["apogee-standing-one-arm-cable-row"] = standRow(true);

  // ======== machine rows: copies of the machines already built (laid out after the maker's photos), and two new hand heights ========
  const M_VERT = base.Leverage_Iso_Row, M_HORIZ = base["apogee-machine-row-horizontal-grip"];
  const M_LOW = base["apogee-iso-lateral-low-row-vertical-grip"], M_HIGH = base.Leverage_High_Row;
  // "machine row" is the selectorized one (weight stack); "iso-lateral" is the plate-loaded one
  demos["apogee-machine-row-vertical-grip"] = vary(M_VERT, {
    view: M_HORIZ.view,
    equipment: () => [
      ...levers({ pivot: [0.15, 0.399], hand: [0.26, 0.9, 0.72], grip: "upright", plates: null }),
      ...selectRowFrame({ pivot: [0.15, 0.399], side: 0.4 }),
      { shape: "straps", colour: "strap" },
    ],
    steps: [
      "Set the seat so that the handles are level with your chest, and the chest pad so that you can just reach them with straight arms.",
      "Sit tall with your chest on the pad and your feet flat on the floor. Hold the upright handles, palms facing each other.",
      "Pull your elbows straight back, close to your body, until your hands are beside your ribs.",
      "Squeeze your shoulder blades together, and keep your chest on the pad.",
      "Let the handles go forward slowly until your arms are straight and your shoulder blades spread apart.",
      STRAPS_RECOMMENDED,
    ],
  });
  demos["apogee-iso-lateral-row-horizontal-grip"] = vary(M_HORIZ, {
    equipment: () => [
      ...levers({ pivot: [0.2, 0.41], hand: [0.44, 0.985, 0.7], grip: "level", plates: [0.1, 0.42] }),
      ...isoRowFrame({ pivot: [0.2, 0.41], side: 0.61 }),
      { shape: "straps", colour: "strap" },
    ],
    steps: [
      ...M_HORIZ.steps.slice(0, 4),
      "Let the handles go forward slowly until your arms are straight and your shoulder blades spread apart. The two sides move separately, so you can also do one arm at a time.",
      STRAPS_RECOMMENDED,
    ],
  });
  demos["apogee-machine-low-row"] = vary(M_LOW, {});
  demos["apogee-machine-high-row"] = vary(M_HIGH, {});
  const machineRowH = ({ x = 0.44, y = 0.985, z = 0.7, farZ = 0.2, elbows, steps, other }) => {
    const pivot = [0.2, 0.41], radius = Math.hypot(y - pivot[0], z - pivot[1]);
    const farY = pivot[0] + Math.sqrt(radius * radius - (farZ - pivot[1]) ** 2);
    return vary(M_HORIZ, {
      rest: { hand: { at: [x, y, z] }, ...(elbows === undefined ? {} : { elbow: elbows[0] }), ...(other === undefined ? {} : { other }) },
      far: { hand: { at: [x, farY, farZ] }, ...(elbows === undefined ? {} : { elbow: elbows[1] }) },
      arc: { hand: [x, ...pivot] },
      equipment: () => [
        ...levers({ pivot, hand: [x, y, z], grip: "level", plates: null }),
        ...selectRowFrame({ pivot, side: 0.61 }),
        { shape: "straps", colour: "strap" },
      ],
      steps,
    });
  };
  demos["apogee-machine-upper-back-row"] = machineRowH({
    y: 1.04, farZ: 0.2, elbows: [[1, 0, 0], [1, 0.2, -0.4]],
    steps: [
      "Set the seat so that the handles are level with your upper chest, and the chest pad so that you can just reach them with straight arms.",
      "Sit tall with your chest on the pad and your feet flat on the floor. Hold the level handles with your palms facing down.",
      "Pull your elbows out and back, almost level with your shoulders, until your hands are beside your upper chest.",
      "Squeeze your shoulder blades together, and keep your chest on the pad. The high, wide elbows put the work on your upper back.",
      "Let the handles go forward slowly until your arms are straight and your shoulder blades spread apart.",
      STRAPS_RECOMMENDED,
    ],
  });
  demos["apogee-machine-rear-delt-row"] = machineRowH({
    y: 1.1, x: 0.5, farZ: 0.22, elbows: [[1, 0.1, 0], [1, 0.4, -0.2]],
    steps: [
      "Set the seat so that the handles are level with your shoulders, and the chest pad so that you can just reach them with straight arms.",
      "Sit tall with your chest on the pad and your feet flat on the floor. Hold the level handles with your palms facing down.",
      "Pull your elbows straight out and back, level with your shoulders, until your hands are beside your shoulders.",
      "Squeeze your shoulder blades together, and keep your chest on the pad. Your rear shoulders and upper back do the work, so use a lighter weight than for a normal row.",
      "Let the handles go forward slowly until your arms are straight.",
      STRAPS_RECOMMENDED,
    ],
  });
  demos["apogee-one-arm-machine-row"] = machineRowH({
    other: { hand: { at: [0.22, 0.72, 0.28], bar: [-1, 0, 0], palm: [0, -1, 0], free: true }, elbow: [0.4, -1, 0.2], grip: 0.4, upright: undefined },
    steps: [
      "Set the seat so that the handles are level with your chest, and the chest pad so that you can just reach them with straight arms.",
      "Sit tall with your chest on the pad and your feet flat on the floor. Hold one handle with a palms-down grip, and rest your other hand on your thigh.",
      "Pull your elbow back past your body until your hand is beside your chest. Don't twist: your shoulders stay level.",
      "Squeeze your shoulder blade towards your spine, and keep your chest on the pad.",
      "Let the handle go forward slowly until your arm is straight. Finish one side before you swap.",
      STRAPS_RECOMMENDED,
    ],
  });

  // ======== inverted rows: the body hangs under a bar, feet on the floor or a bench ========
  const INV = base.Inverted_Row;
  const INV_FRAME = INV.equipment.slice(2); // straps are [1]; the bar [0]; uprights follow
  const invSteps = (grip, extra = [], legs = "Put your heels on the floor with your legs straight, and tighten your buttocks and middle, so that your body is one straight line from head to heels.") => [
    `Set a bar at about waist height in a rack. Lie under it with your chest below the bar, and hold it ${grip}.`,
    legs,
    "Start with your arms straight. Pull your chest up to the bar, with your elbows at about 45 to 60 degrees from your body.",
    "Squeeze your shoulder blades together at the top. Don't let your hips sag or push up.",
    "Lower yourself under control until your arms are straight again.",
    "To make it easier, set the bar higher or bend your knees with your feet flat.",
    ...extra,
    STRAPS_RECOMMENDED,
  ];
  demos["apogee-underhand-inverted-row"] = vary(INV, {
    rest: { hand: { at: [0.27, 0.913, -0.168], palm: [0, 0, -1] }, elbow: [0.5, -0.9, 0.3] },
    far: {},
    steps: invSteps("with your palms facing you, about shoulder width apart", ["Underhand puts a little more work on your biceps and keeps your elbows in."]),
  });
  // hands in handles that hang from straps or rings: neutral grip, from a beam above
  const hangers = (x, y, beam) => [
    { shape: "tube", radius: 0.017, length: 1.3, at: [0, beam, -0.168], colour: "steel" },
    ...bothEnds({ shape: "tube", radius: 0.017, ends: [[x, y, -0.268], [x, y, -0.068]], colour: "steel" }),
    ...bothEnds({ shape: "tube", radius: 0.008, ends: [[x, y, -0.168], [x, beam, -0.168]], colour: "strap" }),
    { shape: "straps", colour: "strap" },
    ...both({ shape: "box", size: [0.07, beam + 0.05, 0.07], at: [0.66, (beam + 0.05) / 2, -0.168], colour: "frame" }),
    ...both({ shape: "box", size: [0.1, 0.04, 0.8], at: [0.66, 0.02, -0.168], colour: "frame" }),
  ];
  const NEUTRAL_HANG = { bar: [0, 0, 1], palm: [-1, 0, 0] };
  const strapRow = (equipment, steps) => vary(INV, {
    rest: { hand: { at: [0.22, 0.913, -0.168], ...NEUTRAL_HANG }, elbow: [0.5, -0.9, 0.3] },
    far: { hand: { at: [0.22, 0.913, -0.168], ...NEUTRAL_HANG } },
    equipment: () => equipment, steps,
  });
  demos.Inverted_Row_with_Straps = strapRow(hangers(0.22, 0.913, 1.45), invSteps("the two handles of a pair of suspension straps, palms facing each other", ["The straps move, so your shoulders and middle have to hold you steady. Keep the handles the same distance apart."]));
  demos.Suspended_Row = strapRow(hangers(0.22, 0.913, 1.45), invSteps("the two handles of a pair of suspension straps, palms facing each other", ["The straps move, so your shoulders and middle have to hold you steady. Walk your feet forward to make it harder, back to make it easier."]));
  demos["apogee-ring-row"] = strapRow([
    { shape: "tube", radius: 0.017, length: 1.3, at: [0, 1.7, -0.168], colour: "steel" },
    ...[0.22, -0.22].flatMap((x) => ringParts(x, 0.913, 1.7).map((part) => part.ends ? { ...part, ends: part.ends.map(([a, b, c]) => [a, b, c - 0.168]) } : part)),
    { shape: "straps", colour: "strap" },
    ...both({ shape: "box", size: [0.07, 1.75, 0.07], at: [0.66, 0.875, -0.168], colour: "frame" }),
    ...both({ shape: "box", size: [0.1, 0.04, 0.8], at: [0.66, 0.02, -0.168], colour: "frame" }),
  ], invSteps("two gymnastic rings, hung at about waist height, palms facing each other", ["The rings move as you pull, so your shoulders have to hold them steady. Turn your palms to face your feet as you reach the top, if that is more comfortable."]));
  demos["apogee-smith-machine-inverted-row"] = vary(INV, {
    equipment: () => [INV.equipment[0], INV.equipment[1], ...smithRails(-0.168, 0.12)],
    steps: invSteps("just outside your shoulders, with the bar of a Smith machine set at about waist height, palms facing your feet", ["Turn the bar to unhook it. The rails keep the bar straight, so only your body moves."], "Put your heels on the floor with your legs straight, and tighten your buttocks and middle, so that your body is one straight line from head to heels."),
  });
  // feet on a bench: the bar is higher and the body is level
  demos["apogee-feet-elevated-inverted-row"] = vary(INV, {
    rest: { pelvis: { at: [0, 0.47, 0.0], pitch: -86 }, hand: { at: [0.38, 1.05, -0.168] }, foot: { at: [0.09, 0.5, 0.9], pitch: -70 } },
    far: { pelvis: { at: [0, 0.81, 0.055], pitch: -62 }, hand: { at: [0.38, 1.05, -0.168] } },
    arc: { pelvis: [0, 0.5, 0.9] },
    equipment: () => [
      { shape: "tube", radius: 0.017, length: 1.3, at: [0, 1.05, -0.168], colour: "steel" },
      { shape: "straps", colour: "strap" },
      ...both({ shape: "box", size: [0.07, 1.5, 0.07], at: [0.66, 0.75, -0.168], colour: "frame" }),
      ...both({ shape: "box", size: [0.1, 0.04, 0.8], at: [0.66, 0.02, -0.168], colour: "frame" }),
      { shape: "box", size: [0.4, 0.07, 0.4], at: [0, 0.385, 0.95], colour: "pad" },
      { shape: "box", size: [0.07, 0.35, 0.07], at: [0, 0.17, 0.95], colour: "frame" },
    ],
    steps: invSteps("a little wider than your shoulders, palms facing your feet, with the bar at about chest height", ["Raising your feet puts more of your weight on your arms, so this is harder than the normal inverted row."], "Put your heels on a bench or box with your legs straight, and tighten your buttocks and middle, so that your body is one straight line from head to heels."),
  });
  // feet flat, knees bent: the easy version
  demos.Bodyweight_Mid_Row = vary(INV, {
    rest: { pelvis: { at: [0, 0.3, 0.0], pitch: -84 }, foot: { at: [0.12, 0.105, 0.5], pitch: 0, turn: 6 }, knee: [0, 1, 0] },
    far: { pelvis: { at: [0, 0.6, 0.1], pitch: -62 } },
    arc: { pelvis: [0, 0.105, 0.5] },
    steps: invSteps("a little wider than your shoulders, palms facing your feet, with the bar at about waist height", ["Bending your knees makes your legs lighter to hold, so this is easier than the straight-leg version. Walk your feet forward to make it harder."], "Put your feet flat on the floor with your knees bent, and lift your hips until your body is one straight line from head to knees."),
  });
  // ---- Kelso shrug on a cable: the same prone shrug, with a low pulley under the hands in place of dumbbells ----
  demos["apogee-cable-kelso-shrug"] = vary(demos.Middle_Back_Shrug, {
    equipment: (equipment) => [
      ...equipment.filter((part) => part.on !== "hand"),
      ...[1, -1].map((side) => ({ shape: "cable", radius: 0.006, side, from: [0.1 * side, 0.1, 0.25], on: "hands", colour: "steel" })),
      { shape: "tube", radius: 0.014, length: 0.13, on: "hand", colour: "steel" },
      ...tower({ z: 0.62, height: 2.3, pulley: 0.1, reach: 0.37 }),
    ],
    steps: proneSteps([
      "Squeeze your shoulder blades together and back, without bending your elbows, so that your hands come up a little behind you.",
      "Pause for a moment. The movement is small: it comes from your shoulder blades, not your arms.",
    ], ["This is the Kelso shrug on a cable. The cable keeps pulling at the top, where a dumbbell gets easier, and the chest pad takes your lower back out of it."]).map((step, i) => i === 0 ? "Set a bench to about 30 to 45 degrees and lie face down on it, with your chest near the top edge and your toes on the floor. Put a low pulley under your hands, with a handle on each cable, and hold the handles." : step.replace("dumbbells", "handles")),
  });

  // ---- kneeling high cable row: the seated high row, on both knees on a pad, elbows out ----
  demos["Kneeling_High_Pulley_Row"] = vary(demos["apogee-seated-high-cable-row"], {
    rest: {
      pelvis: { at: [0, 0.6, -0.25], pitch: 10 }, protract: 6, shrug: 0, neck: -6, head: -3,
      hand: { at: [0.2, 1.14, 0.5], bar: [0, 1, 0], palm: [-1, 0, 0], free: true }, elbow: [1, 0, -0.4],
      foot: { at: [0.12, 0.2, -0.66], turn: 0, pitch: 80 }, knee: [0.1, -1, 0.3],
    },
    far: { pelvis: { pitch: 6 }, hand: { at: [0.25, 1.1, -0.03] }, elbow: [1, 0.15, -0.8], protract: -10, shrug: -2, chest: -2, neck: -4 },
    stance: "standing",
    equipment: (equipment) => [...equipment.filter((part) => part.shape !== "box" || part.at[2] > 1.2), { shape: "box", size: [0.5, 0.06, 0.9], at: [0, 0.03, -0.4], colour: "pad" }],
    view: { yaw: -122, tilt: 10, centre: [0, 0.8, 0.5], width: 2.6, height: 1.9 },
    steps: [
      "Set a cable pulley above your head. Kneel on a pad facing the tower, about an arm's length away, with your hips over your knees and a handle in each hand, palms facing in. Sit tall.",
      "Pull your shoulder blades back and pull the handles towards your upper chest, with your elbows going out and back, level with your shoulders.",
      "Squeeze your shoulder blades together at the end, without leaning back.",
      "Let the handles go forward under control, and let your shoulder blades spread apart.",
      "Kneeling takes your legs out of it, so you can't swing. With your elbows out, your rear shoulders and upper back do more of the work than your lats. " + STRAPS_RECOMMENDED,
    ],
  });

  // ---- iso-lateral low row with the horizontal handles (palms down), and one arm at a time ----
  {
    const LOW = base["apogee-iso-lateral-low-row-vertical-grip"];
    const LOW_LEVERS = levers({ pivot: [1.78, 0.8], hand: [0.27, 0.72, 0.6], grip: "below", plates: [-0.12, -0.48] }).length;
    const over = { bar: [-1, 0, 0], palm: [0, -1, 0] };
    const lowHorizontal = (extra) => vary(LOW, {
      rest: { hand: { ...over }, elbow: [1, -0.5, -0.1], ...(extra.rest ?? {}) },
      far: { hand: { ...over }, elbow: [1, -0.3, -0.8] },
      equipment: (equipment) => [...levers({ pivot: [1.78, 0.8], hand: [0.27, 0.72, 0.6], grip: "level", plates: [-0.12, -0.48] }), ...equipment.slice(LOW_LEVERS)],
      steps: extra.steps,
    });
    const lowSteps = (hold, pull, last) => [
      "Set the seat so that the handles are just above the height of your hips, and the chest pad so that you can just reach them with straight arms.",
      `Sit tall with your chest on the pad and your feet flat on the floor. ${hold}`,
      pull,
      "Keep your shoulders down and your chest on the pad.",
      "Let the handles go forward slowly until your arms are straight and you feel a stretch along your sides.",
      last,
      STRAPS_RECOMMENDED,
    ];
    demos["apogee-iso-lateral-low-row-horizontal-grip"] = lowHorizontal({ steps: lowSteps(
      "Hold the horizontal handles, palms facing down.",
      "Pull your elbows back and a little out, until your hands are beside your lower chest. With palms down, your upper back and rear shoulders do a little more of the work.",
      "The two sides move separately, so you can also do one arm at a time.") });
  }

  // ======== what the first batches left out (2026-12-22, second pass) ========
  // ---- alternating kettlebell row: both kettlebells in hand, one pulls while the other hangs, then they swap ----
  {
    const pulled = (x, y, z) => ({ at: [x, y, z], ...NEUTRAL_Z });
    const rowing = { hand: pulled(0.27, 0.84, -0.01), elbow: [0.65, 1, -0.6] }, hanging = { hand: pulled(0.27, 0.39, 0.09), elbow: [0.6, 0.6, -0.7] };
    const trunk = { chest: -5, protract: 0, shrug: 0 };
    demos["Alternating_Kettlebell_Row"] = vary(RB, {
      rest: { ...trunk, ...rowing, other: hanging },
      far: { ...trunk, ...hanging, other: rowing },
      // not `alternates: true`: that is for twists (a test wants the ribs to turn); here far is simply the mirror image of rest
      time: { out: 1.6, back: 1.6 },
      equipment: () => KB_EQUIP,
      steps: bentSteps("a kettlebell in each hand by its handle, palms facing each other", "Pull one kettlebell to your lower ribs, with your elbow going up and back, close to your body, while the other one hangs.", [
        "Lower it, and pull the other one straight away. Don't twist your body to get the weight up: your shoulders stay level.",
      ], "Stand with your feet about hip width apart and hold"),
    });
  }

  // ---- assisted pull-ups: kneel on a pad that a counterweight lifts, or loop a band over the bar and put your feet in it ----
  {
    const KNEEL = (y, z) => ({ foot: { at: [0.1, y, z], turn: 8, pitch: 0 }, knee: [0.1, 0, 1] });
    const lifted = 0.553; // how far the hips rise in a pull-up
    const assisted = (parent, steps) => vary(parent, {
      rest: KNEEL(0.8, -0.52),
      far: { foot: { at: [0.1, 0.8 + lifted, parent.far.pelvis.at[2] - parent.rest.pelvis.at[2] - 0.52] } },
      equipment: (equipment) => [
        ...equipment,
        { shape: "box", size: [0.34, 0.06, 0.36], at: [0, 0.64, -0.1], on: "pelvis", colour: "pad" }, // the kneeling pad
        { shape: "box", size: [0.1, 0.05, 0.5], at: [0, 0.61, -0.5], on: "pelvis", colour: "frame" }, // its arm, back to the machine
        { shape: "box", size: [0.4, 2.2, 0.3], at: [0, 1.1, -0.9], colour: "frame" }, // the weight stack
        { shape: "box", size: [0.5, 0.05, 0.7], at: [0, 0.025, -0.6], colour: "frame" },
      ],
      view: { yaw: -35, tilt: 6, centre: [0, 1.36, -0.2], width: 2.1, height: 3 },
      steps,
    });
    const kneelSteps = (grip, pull) => [
      `Set the weight so that it lifts you: the heavier the setting, the more it helps. Kneel on the pad with both knees, and hold the handles ${grip}. Straighten your arms.`,
      "Pull your shoulder blades down, then pull your elbows down towards your ribs.",
      pull,
      "Lower yourself under control until your arms are completely straight again. The pad goes down with you.",
      "Use less assistance as you get stronger, until you can do it without the machine. Lifting straps, as shown, are optional.",
    ];
    demos["apogee-assisted-pull-up-machine"] = assisted(PU, kneelSteps("with your palms facing away, a little wider than your shoulders", "Keep going until your chin is over the handles. Don't kick or swing."));
    demos["apogee-assisted-chin-up-machine"] = assisted(CU, kneelSteps("with your palms facing you, about shoulder width apart", "Keep going until your chin is over the handles. Don't kick or swing."));

    // a band over the bar, both feet in its loop: the band leaves the bar and ends at each foot
    const banded = (parent, steps) => vary(parent, {
      equipment: (equipment) => [
        ...equipment,
        ...[1, -1].map((side) => ({ shape: "cable", radius: 0.012, on: "hands", by: "foot", side, from: [0.03 * side, 2.43, parent.rest.pelvis.at[2]], colour: "strap" })),
      ],
      steps,
    });
    const bandSteps = (grip) => [
      `Loop a thick resistance band over the bar and let it hang. Hold the bar ${grip}. Put both feet in the loop, one on top of the other, and hang with your arms fully straight.`,
      "Pull your shoulder blades down, then pull your elbows down towards your ribs.",
      "Keep going until your chin is over the bar. Don't kick or swing: let the band do the helping.",
      "Lower yourself under control until your arms are completely straight again.",
      "A band helps most at the bottom, where you are weakest, and gives no help at the top. Use a thinner band as you get stronger. Lifting straps, as shown, are optional.",
    ];
    demos["Band_Assisted_Pull-Up"] = banded(PU, bandSteps("with your palms facing away, a little wider than your shoulders"));
    demos["apogee-band-assisted-chin-up"] = banded(CU, bandSteps("with your palms facing you, about shoulder width apart"));
  }

  return demos;
}
