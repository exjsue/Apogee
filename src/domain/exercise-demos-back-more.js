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

export function backMoreDemos(base, { both, dumbbell, longBar, inclineBench, smithRails, levers, tower }) {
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
    rest: { shrug: 26 },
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
  const ringParts = (x, height) => {
    const r = 0.128, centre = [x, height + r, 0], n = 14;
    const points = Array.from({ length: n + 1 }, (_, i) => [x, centre[1] - r * Math.cos(2 * Math.PI * i / n), -r * Math.sin(2 * Math.PI * i / n)]);
    return [
      ...points.slice(0, n).map((from, i) => ({ shape: "tube", radius: 0.012, ends: [from, points[i + 1]], colour: "steel" })),
      { shape: "tube", radius: 0.01, ends: [[x, centre[1] + r, 0], [x, 2.95, 0]], colour: "strap" },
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
      { shape: "tube", radius: 0.02, length: 0.13, on: "hand", colour: "pad" },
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
  return demos;
}
