// Demos for the chest, back and core exercises (John's batch 2026-12-22), in a file of their own so that parallel batches don't
// clash. exercise-demos.js passes in its building blocks and adds what this returns to DEMOS. The form of each one is
// researched first: Hypertrophy Evidence Reference, "Exercise form". Rules for what a demo is: exercise-demos.js.

export function torsoDemos({ both, dumbbell, longBar, inclineBench, smithRails, levers, tower }) {
  // A flat bench with its stands behind the head.
  const flatBench = [
    { shape: "box", size: [0.3, 0.07, 1.22], at: [0, 0.463, -0.4], colour: "pad" },
    { shape: "box", size: [0.07, 0.05, 1.1], at: [0, 0.4, -0.4], colour: "frame" },
    ...[0.08, -0.88].flatMap((z) => [
      { shape: "box", size: [0.06, 0.38, 0.06], at: [0, 0.2, z], colour: "frame" },
      { shape: "box", size: [0.46, 0.04, 0.07], at: [0, 0.02, z], colour: "frame" },
    ]),
  ];
  const benchRack = [
    ...both({ shape: "box", size: [0.06, 1.3, 0.06], at: [0.55, 0.65, -1.0], colour: "frame" }),
    ...both({ shape: "box", size: [0.06, 0.06, 0.2], at: [0.55, 1.3, -0.93], colour: "frame" }),
  ];
  // The same for a part that is given by its two ends.
  const bothEnds = (part) => [part, { ...part, ends: part.ends.map(([x, y, z]) => [-x, y, z]) }];
  const mat = { shape: "box", size: [1.0, 0.02, 2.4], at: [0, 0.01, -0.35], colour: "pad" };

  // ---- on the floor: the elbows stop at the floor, so the range is shorter and the shoulders are spared ----
  const floorRest = {
    pelvis: { at: [0, 0.125, 0], pitch: -90 }, spine: -5, chest: -5, neck: 10, head: 4, shrug: -4, protract: -8,
    foot: { at: [0.23, 0.105, 0.4], turn: 14 }, knee: [0.25, 1, 0.3],
  };
  const floorDumbbell = {
    rest: { ...floorRest, hand: { at: [0.215, 0.728, -0.5], bar: [-1, 0, 0.12], palm: [0.12, 0, 1], free: true }, upright: 1, elbow: [0.9, -0.25, 0.45] },
    far: { protract: -16, hand: { at: [0.455, 0.41, -0.35], bar: [-1, 0.05, 0.4], palm: [0.4, 0, 1] }, elbow: [0, -0.3, 1] },
    via: [0.05, 0, 0],
    lowers: true,
    stance: "lying",
    effort: { chest: -1.5, neck: 1, head: 2, shrug: 4 },
    time: { out: 1.9, back: 1.2 },
    view: { yaw: -52, tilt: 16, centre: [0, 0.4, -0.12], width: 1.9, height: 1.5 },
    equipment: [...dumbbell, mat],
    steps: [
      "Lie on the floor with your knees bent and your feet flat, and hold a dumbbell in each hand over your shoulders.",
      "Pull your shoulder blades back and down, and keep them there for the whole set.",
      "Lower the dumbbells slowly, with your elbows at about 45 to 60 degrees from your body, until your upper arms rest on the floor. Pause for a moment, without relaxing.",
      "Keep your forearms upright, so that each dumbbell stays over its elbow.",
      "Press up and slightly in until your arms are straight, without knocking the dumbbells together.",
      "The floor stops your elbows, which shortens the movement and keeps your shoulders from going too far back. It is a good choice when a bench bothers your shoulders.",
    ],
  };
  const floorBarbell = {
    rest: { ...floorRest, hand: { at: [0.4, 0.7, -0.5], bar: [-1, 0, 0], palm: [0, 0, 1], free: true }, upright: 1, elbow: [0.9, -0.25, 0.45] },
    far: { protract: -16, hand: { at: [0.4, 0.39, -0.4], bar: [-1, 0, 0], palm: [0, 0, 1] }, elbow: [0, -0.3, 1] },
    lowers: true,
    stance: "lying",
    effort: { chest: -1.5, neck: 1, head: 2, shrug: 4 },
    time: { out: 1.9, back: 1.2 },
    view: { yaw: -52, tilt: 16, centre: [0, 0.4, -0.12], width: 2.4, height: 1.5 },
    equipment: [
      ...longBar, mat,
      ...both({ shape: "box", size: [0.06, 1.0, 0.06], at: [0.55, 0.5, -1.0], colour: "frame" }),
      ...both({ shape: "box", size: [0.06, 0.06, 0.2], at: [0.55, 0.66, -0.93], colour: "frame" }),
    ],
    steps: [
      "Set the hooks of a rack so that you can lift the bar off them while lying on the floor. Lie with your eyes under the bar, your knees bent and your feet flat. Hold the bar a little wider than your shoulders.",
      "Pull your shoulder blades back and down, and keep them there for the whole set. Lift the bar off and hold it over your shoulders.",
      "Lower the bar slowly, with your elbows at about 45 to 60 degrees from your body, until your upper arms rest on the floor. Pause for a moment, without relaxing.",
      "Keep your forearms upright, so that the bar stays over your elbows.",
      "Press the bar up until your arms are straight.",
      "The floor stops your elbows, which shortens the movement and keeps your shoulders from going too far back.",
    ],
    warning: "Use safety bars or a spotter. Keep your thumbs around the bar, and don't drop the bar onto your elbows or the floor.",
  };

  // ---- Smith machine, flat: the bar only goes up and down, so the bench has to put the chest under it ----
  const smithFlat = {
    rest: {
      pelvis: { at: [0, 0.625, 0], pitch: -90 }, spine: -5, chest: -5, neck: 10, head: 4, shrug: -4, protract: -8,
      hand: { at: [0.4, 1.2, -0.4], bar: [-1, 0, 0], palm: [0, 0, 1], free: true }, upright: 1, elbow: [0.9, -0.25, 0.45],
      foot: { at: [0.23, 0.105, 0.4], turn: 14 }, knee: [0.25, 1, 0.3],
    },
    far: { protract: -16, hand: { at: [0.4, 0.788, -0.4], bar: [-1, 0, 0], palm: [0, 0, 1] }, elbow: [0, -0.3, 1] },
    lowers: true,
    stance: "lying",
    effort: { chest: -1.5, neck: 1, head: 2, shrug: 4 },
    time: { out: 1.9, back: 1.2 },
    view: { yaw: -52, tilt: 16, centre: [0, 0.98, -0.2], width: 2.4, height: 2.6 },
    equipment: [...longBar, ...flatBench, ...smithRails(-0.4)],
    steps: [
      "Place the bench so that the bar comes down on the lower part of your chest. Try this with the empty bar first, because the rails don't let you correct it later.",
      "Set the safety stops just below chest height. Lie back with your feet flat on the floor, and hold the bar a little wider than your shoulders.",
      "Pull your shoulder blades back and down, and keep them there for the whole set. Turn the bar to unhook it.",
      "Lower the bar slowly to the lower part of your chest, with your elbows at about 45 to 60 degrees from your body and under the bar. Touch lightly, without bouncing.",
      "Press up until your arms are straight, with your feet and shoulder blades staying put. Turn the bar back onto its hooks when you are done.",
    ],
  };


  // ---- decline bench, 20 degrees: head low, the legs hooked in at the high end ----
  const declineBench = [
    { shape: "box", size: [0.3, 0.07, 1.2], at: [0, 0.525, -0.227], pitch: -20, colour: "pad" },
    { shape: "box", size: [0.07, 0.05, 1.3], at: [0, 0.46, -0.2], pitch: -20, colour: "frame" },
    { shape: "box", size: [0.06, 0.3, 0.06], at: [0, 0.15, -0.72], colour: "frame" },
    { shape: "box", size: [0.06, 0.62, 0.06], at: [0, 0.31, 0.2], colour: "frame" },
    ...[-0.72, 0.2, 0.62].map((z) => ({ shape: "box", size: [0.46, 0.04, 0.07], at: [0, 0.02, z], colour: "frame" })),
    { shape: "box", size: [0.06, 0.66, 0.06], at: [0, 0.33, 0.62], colour: "frame" },
    { shape: "tube", radius: 0.03, ends: [[0, 0.58, 0.2], [0, 0.6, 0.62]], colour: "frame" },
    ...[0.7, 0.54].map((z) => ({ shape: "tube", radius: 0.045, length: 0.3, at: [0, 0.7, z], colour: "pad" })),
  ];
  const decline = {
    rest: {
      pelvis: { at: [0, 0.78, 0], pitch: -110 }, spine: -5, chest: -5, neck: 10, head: 4, shrug: -4, protract: -8,
      hand: { at: [0.4, 1.19, -0.426], bar: [-1, 0, 0], palm: [0, 0, 1], free: true }, upright: 1, elbow: [0.9, -0.25, 0.45],
      foot: { at: [0.13, 0.64, 0.62], turn: 14 }, knee: [0.2, 1, 0.1],
    },
    far: { protract: -16, hand: { at: [0.4, 0.8, -0.3], bar: [-1, 0, 0], palm: [0, 0, 1] }, elbow: [0, -0.3, 1] },
    lowers: true,
    stance: "lying",
    effort: { chest: -1.5, neck: 1, head: 2, shrug: 4 },
    time: { out: 1.9, back: 1.2 },
    view: { yaw: -52, tilt: 14, centre: [0, 0.78, -0.1], width: 2.5, height: 2.0 },
    equipment: [...longBar, ...declineBench, ...benchRack],
    steps: [
      "Set the bench to a slight decline, about 15 to 30 degrees, and hook your legs in at the high end. Lie back with your eyes under the bar and hold it a little wider than your shoulders.",
      "Pull your shoulder blades back and down, and keep them there for the whole set. Unrack the bar over your shoulders.",
      "Lower the bar slowly to the lower part of your chest, with your elbows at about 45 to 60 degrees from your body.",
      "Keep your forearms upright, so that the bar stays over your elbows. Touch your chest lightly, without bouncing.",
      "Press the bar up until your arms are straight, with your shoulder blades staying put.",
      "A steeper decline gives no more for your chest and makes the bar harder to control. You will lift a little more than on a flat bench.",
    ],
    warning: "Use a spotter or safety bars: with your head low, a failed rep is harder to get out from under. Keep your thumbs around the bar.",
  };

  // ---- machines: seated press, the back on a pad ----
  const SEAT_REST = { pelvis: { at: [0, 0.6, 0], pitch: -8 }, spine: 0, chest: -2, neck: 6, head: 2, shrug: -2, protract: -8,
    foot: { at: [0.17, 0.105, 0.4], turn: 10 }, knee: [0.15, 1, 0.4] };
  const pressSeat = [
    { shape: "box", size: [0.36, 0.07, 0.36], at: [0, 0.455, -0.03], colour: "pad" },
    { shape: "box", size: [0.07, 0.42, 0.07], at: [0, 0.21, -0.03], colour: "frame" },
    { shape: "box", size: [0.34, 0.75, 0.08], at: [0, 1.0, -0.2], pitch: -8, colour: "pad" },
    { shape: "box", size: [0.07, 1.4, 0.07], at: [0, 0.7, -0.36], pitch: -8, colour: "frame" },
    { shape: "box", size: [0.07, 0.05, 1.0], at: [0, 0.025, 0.05], colour: "frame" },
    { shape: "box", size: [0.5, 0.05, 0.07], at: [0, 0.025, -0.4], colour: "frame" },
  ];
  const machinePress = {
    rest: { ...SEAT_REST, hand: { at: [0.38, 0.9777, 0.5], bar: [-1, 0, 0], palm: [0, 0, 1], free: true }, elbow: [0.9, -0.6, -0.2] },
    far: { protract: -16, hand: { at: [0.38, 0.9777, 0.08], bar: [-1, 0, 0], palm: [0, 0, 1] }, elbow: [0.9, -0.9, -0.3] },
    arc: { hand: [0.38, 0, 0.29] },
    stance: "seated",
    effort: { chest: -1, neck: 1, head: 2, shrug: 3 },
    lowers: true,
    time: { out: 1.9, back: 1.2 },
    view: { yaw: -58, tilt: 10, centre: [0, 0.95, 0.0], width: 2.3, height: 2.2 },
    equipment: [
      ...pressSeat,
      // the arms hang from pivots low at the back (as in the maker's photo), so each handle swings on a long, nearly flat arc
      ...bothEnds({ shape: "tube", radius: 0.025, ends: [[0.47, 0, 0.29], [0.47, 0.9777, 0.5]], on: "lever", pivot: [0, 0.29], colour: "frame" }),
      ...bothEnds({ shape: "tube", radius: 0.016, ends: [[0.395, 0.9777, 0.5], [0.47, 0.9777, 0.5]], on: "lever", pivot: [0, 0.29], colour: "steel" }),
      { shape: "box", size: [0.5, 1.3, 0.3], at: [0, 0.7, -0.78], colour: "frame" },
    ],
    steps: [
      "Set the seat so that the handles are level with the middle of your chest. Sit with your back against the pad and your feet flat on the floor.",
      "Pull your shoulder blades back and down against the pad, and keep them there for the whole set.",
      "Press the handles forward until your arms are straight, without letting your shoulders roll forward.",
      "Let them come back slowly until your hands are beside your chest and you feel a stretch across it.",
      "Keep your elbows a little below your hands, at about 45 to 60 degrees from your body, and your wrists straight.",
      "Machines differ a little in the angle of the seat and the handles. Follow the path that yours gives you.",
    ],
  };
  const platePress = {
    rest: { ...SEAT_REST, hand: { at: [0.38, 1.0, 0.55], bar: [-1, 0, 0], palm: [0, 0, 1], free: true }, elbow: [0.9, -0.6, -0.2] },
    far: { protract: -16, hand: { at: [0.38, 0.868, 0.12], bar: [-1, 0, 0], palm: [0, 0, 1] }, elbow: [0.9, -0.9, -0.3] },
    arc: { hand: [0.4, 2.35, -0.1] },
    lowers: true,
    stance: "seated",
    effort: { chest: -1, neck: 1, head: 2, shrug: 3 },
    time: { out: 1.9, back: 1.2 },
    view: { yaw: -58, tilt: 10, centre: [0, 1.0, 0.0], width: 2.4, height: 2.6 },
    equipment: [
      ...levers({ pivot: [2.35, -0.1], hand: [0.38, 1.0, 0.55], grip: "level", plates: [-1.1, -0.4] }),
      ...pressSeat,
      { shape: "box", size: [0.07, 2.4, 0.07], at: [0, 1.2, -0.4], colour: "frame" },
      { shape: "box", size: [1.0, 0.07, 0.07], at: [0, 2.37, -0.1], colour: "frame" },
      { shape: "box", size: [0.07, 0.07, 0.3], at: [0, 2.37, -0.25], colour: "frame" },
    ],
    steps: [
      "Set the seat so that the handles are level with the middle of your chest. Sit with your back against the pad and your feet flat on the floor.",
      "Pull your shoulder blades back and down against the pad, and keep them there for the whole set.",
      "Press the handles forward until your arms are straight, without letting your shoulders roll forward.",
      "Let them come back slowly until they are beside your chest and you feel a stretch across it.",
      "Keep your elbows a little below your hands, at about 45 to 60 degrees from your body, and your wrists straight.",
      "Each arm works on its own, so don't let the stronger one do more of the work. Machines differ a little in the angle of the handles: follow the path that yours gives you.",
    ],
  };

  // ---- chest dip: parallel bars, the body leaning forward, the elbows a little out ----
  const dip = {
    rest: {
      pelvis: { at: [0, 1.405, -0.22], pitch: 28 }, spine: 0, chest: 0, neck: -6, head: -3, shrug: -2, protract: 4,
      hand: { at: [0.3, 1.15, 0], bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [0.9, 0.2, -1],
      foot: { at: [0.12, 0.6, -0.5], turn: 8 }, knee: [0.1, 0, 1],
    },
    far: { pelvis: { at: [0, 1.14, -0.19], pitch: 36 }, protract: -2, neck: -8, elbow: [1, 0.3, -1] },
    lowers: true,
    stance: "hanging",
    effort: { pelvis: { at: [0, 0, 0.02], pitch: -2 }, spine: -2, chest: -2, neck: 1, head: 3 },
    time: { out: 1.9, back: 1.3 },
    view: { yaw: -70, tilt: 8, centre: [0, 1.05, -0.1], width: 2.2, height: 2.6 },
    equipment: [
      ...bothEnds({ shape: "tube", radius: 0.017, ends: [[0.3, 1.15, -0.35], [0.3, 1.15, 0.35]], colour: "steel" }),
      ...both({ shape: "box", size: [0.07, 1.2, 0.07], at: [0.3, 0.6, 0.35], colour: "frame" }),
      ...both({ shape: "box", size: [0.07, 1.2, 0.07], at: [0.3, 0.6, -0.35], colour: "frame" }),
      ...both({ shape: "box", size: [0.07, 0.05, 1.1], at: [0.3, 0.025, 0], colour: "frame" }),
    ],
    steps: [
      "Hold the bars with your arms straight, your hands at your sides and your thumbs along the bars. Lean your upper body forward a little and bend your knees, so that your feet are behind you.",
      "Pull your shoulder blades down and back, away from your ears.",
      "Lower yourself slowly, keeping your elbows a little out to the sides and your torso leaning forward. Go down until your upper arms are about level with the floor, or until you feel a stretch across your chest, whichever comes first.",
      "Press up until your arms are straight again, keeping the same forward lean.",
      "If it pinches in the front of your shoulders, stop higher up.",
    ],
  };
  // ---- flyes: the arms swing about the shoulders and stay slightly bent ----
  const dumbbellFly = {
    rest: {
      pelvis: { at: [0, 0.625, 0], pitch: -90 }, spine: -5, chest: -5, neck: 10, head: 4, shrug: -4, protract: -8,
      hand: { at: [0.09, 1.176, -0.49], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [1, 0, 0.3],
      foot: { at: [0.23, 0.105, 0.4], turn: 14 }, knee: [0.25, 1, 0.3],
    },
    far: { protract: -16, hand: { at: [0.918, 0.55, -0.49], bar: [0, 0, 1], palm: [-0.5, 0.85, 0] }, elbow: [0.3, -1, 0.4] },
    arc: { hand: [0.23, 0.5, -0.49] },
    lowers: true,
    stance: "lying",
    effort: { chest: -1.5, neck: 1, head: 2, shrug: 3 },
    time: { out: 2.0, back: 1.3 },
    view: { yaw: -35, tilt: 16, centre: [0, 0.72, -0.2], width: 2.2, height: 1.8 },
    equipment: [...dumbbell, ...flatBench],
    steps: [
      "Lie on a flat bench with your feet flat on the floor and a dumbbell in each hand over your chest, palms facing each other.",
      "Pull your shoulder blades back and down, and keep them there for the whole set.",
      "Bend your elbows a little, and keep that same bend all the way down and up.",
      "Open your arms out to the sides in a wide arc, until the dumbbells are level with your chest and you feel a stretch across it. Don't go lower than that.",
      "Bring the dumbbells back up along the same arc, as if hugging a tree, until they are over your chest.",
      "Use a lighter weight than for a press. The weight pulls your arms down and out, so your elbows and shoulders take much of the strain.",
    ],
    warning: "Stop before the stretch becomes painful in the front of your shoulders. If you fail a rep, bring your elbows in and press the dumbbells up like a press.",
  };

  // ---- cable flyes: two towers, one hand on each, the arms swinging about the shoulders ----
  const crossTowers = ({ pulley, z = 0 }) => [
    ...both({ shape: "box", size: [0.1, 2.3, 0.14], at: [1.0, 1.15, z], colour: "frame" }),
    ...both({ shape: "box", size: [0.12, 0.05, 0.3], at: [1.0, 0.025, z], colour: "frame" }),
    { shape: "box", size: [2.1, 0.07, 0.1], at: [0, 2.3, z], colour: "frame" },
    ...both({ shape: "box", size: [0.16, 0.7, 0.1], at: [1.0, 0.45, z + 0.04], colour: "iron" }),
    ...both({ shape: "tube", radius: 0.045, length: 0.05, at: [0.94, pulley, z], turn: 90, colour: "steel" }),
    { shape: "cable", radius: 0.006, from: [0.94, pulley, z], on: "hands", side: 1, colour: "steel" },
    { shape: "cable", radius: 0.006, from: [-0.94, pulley, z], on: "hands", side: -1, colour: "steel" },
    { shape: "tube", radius: 0.014, length: 0.12, on: "hand", colour: "steel" },
  ];
  const cableStand = {
    pelvis: { at: [0, 0.99, -0.1], pitch: 12 }, spine: 0, chest: 0, neck: -6, head: -3, shrug: 0, protract: -2,
    foot: { at: [0.12, 0.105, 0.1], turn: 8 }, knee: [0.1, 0.4, 1],
    other: { foot: { at: [0.12, 0.105, -0.22], turn: 12 }, knee: [0.1, 0.4, 1] },
  };
  const cableFly = ({ rest, far, pulley, view, steps }) => ({
    rest: { ...cableStand, hand: { at: rest, bar: [0, 1, 0], palm: [-1, 0, 0], free: true }, elbow: [0.5, -1, 0.2] },
    far: { hand: { at: far, bar: [0, 1, 0], palm: [-1, 0, 0], free: true }, elbow: [0.5, -1, 0.2] },
    arc: { hand: [0.24, 1.51, -0.01] },
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, -0.006, 0.012], pitch: 1 }, chest: -1, neck: 1, head: 2, shrug: 2 },
    lowers: false,
    time: { out: 1.5, back: 2.0 },
    view,
    equipment: crossTowers({ pulley }),
    steps,
  });
  const flyView = { yaw: -30, tilt: 8, centre: [0, 1.1, 0.1], width: 2.6, height: 2.6 };
  const flyFirst = "Stand between two cable towers, with a handle in each hand, one foot a little ahead of the other. Lean forward slightly.";
  const flyKeep = "Bend your elbows a little, and keep that same bend all the way through.";
  const flyEnd = "Squeeze your chest for a moment, then let your arms open again under control, along the same arc, until you feel a stretch across your chest.";
  const crossoverHigh = cableFly({ rest: [0.835, 1.54, -0.081], far: [0.12, 1.149, 0.454], pulley: 2.05, view: flyView, steps: [
    `Set both pulleys high. ${flyFirst} Start with your arms out to the sides, a little behind your shoulders.`,
    flyKeep,
    "Bring your hands down and together in front of your lower chest, along a wide arc, as if hugging a barrel.",
    flyEnd,
    "Keep your shoulders down and your ribs still, and don't lean further forward as the weight gets heavy.",
  ] });
  const crossoverLow = cableFly({ rest: [0.764, 1.222, -0.062], far: [0.117, 1.479, 0.576], pulley: 0.25, view: flyView, steps: [
    `Set both pulleys low. ${flyFirst} Start with your arms out to the sides and down, a little behind your shoulders.`,
    flyKeep,
    "Bring your hands up and together in front of your upper chest, along a wide arc, with your palms facing each other.",
    flyEnd,
    "Keep your shoulders down and don't shrug the weight up. The movement comes from your chest, not from your neck.",
  ] });
  const crossoverMid = cableFly({ rest: [0.836, 1.498, -0.081], far: [0.088, 1.449, 0.567], pulley: 1.5, view: flyView, steps: [
    `Set both pulleys at about chest height. ${flyFirst} Start with your arms out to the sides, a little behind your shoulders.`,
    flyKeep,
    "Bring your hands together in front of your chest in a wide arc, as if hugging a tree.",
    flyEnd,
    "Stand tall with your ribs down. If you rock back and forth to move the weight, it is too heavy.",
  ] });

  // ---- machine flyes, seated: the arms swing about the shoulders, so the machine's shafts stand at the shoulders ----
  // both fly machines hang their arms from pivots above the head (the maker's Pectoral Fly photo), not from posts at the shoulders
  const overheadPivot = [
    { shape: "box", size: [0.62, 0.07, 0.09], at: [0, 2.0, -0.12], colour: "frame" },
    { shape: "tube", radius: 0.025, ends: [[0, 2.0, -0.12], [0, 2.0, -0.34]], colour: "frame" },
    { shape: "box", size: [0.07, 0.7, 0.07], at: [0, 1.65, -0.34], colour: "frame" },
  ];
  const flyPost = (x, top) => ({ shape: "tube", radius: 0.03, ends: [[x, 0.0, -0.12], [x, top, -0.12]], colour: "frame" });
  const machineFly = {
    rest: { ...SEAT_REST, hand: { at: [0.877, 1.09, -0.232], bar: [0, 1, 0], palm: [-1, 0, 0], free: true }, elbow: [0.5, -1, 0.3] },
    far: { protract: -14, hand: { at: [0.065, 1.09, 0.52], bar: [0, 1, 0], palm: [-1, 0, 0], free: true }, elbow: [0.5, -1, 0.3] },
    arc: { hand: [0.23, 1.09, -0.12] },
    stance: "seated",
    effort: { chest: -1, neck: 1, head: 2, shrug: 2 },
    lowers: false,
    time: { out: 1.5, back: 2.0 },
    view: { yaw: -40, tilt: 18, centre: [0, 0.95, 0.1], width: 2.4, height: 2.2 },
    equipment: [
      ...pressSeat,
      { shape: "tube", radius: 0.016, length: 0.17, on: "hand", colour: "steel" },
      ...overheadPivot,
      ...[1, -1].flatMap((side) => [
        { shape: "cable", radius: 0.02, from: [side * 0.23, 1.97, -0.12], offset: [0, 0.88, 0], side, on: "hands", colour: "frame" },
        { shape: "cable", radius: 0.02, start: [0, 0.88, 0], offset: [0, 0, 0], side, on: "hands", colour: "frame" },
      ]),
    ],
    steps: [
      "Set the seat so that the handles are level with your shoulders or a little below. Sit with your back against the pad and your feet flat on the floor.",
      "Take the handles with your arms out to the sides, a little behind your shoulders, and your palms facing forward. Pull your shoulder blades back and down against the pad.",
      "Bend your elbows a little, and keep that same bend all the way through.",
      "Bring the handles together in front of your chest in a wide arc, and squeeze your chest for a moment.",
      "Let your arms open again under control, along the same arc, until you feel a stretch across your chest. Don't let the weight stack touch down between reps.",
      "Many machines have a stop that sets how far back your arms go. Set it so that you feel the stretch without pain in the front of your shoulders.",
    ],
  };
  const pecDeck = {
    rest: { ...SEAT_REST, hand: { at: [0.524, 1.43, -0.171], bar: [0, 1, 0], palm: [-1, 0, 0] }, upright: 1, elbow: [1, -0.5, -0.2] },
    far: { protract: -14, hand: { at: [0.065, 1.43, 0.132], bar: [0, 1, 0], palm: [-1, 0, 0] } },
    arc: { hand: [0.23, 1.43, -0.12] },
    stance: "seated",
    effort: { chest: -1, neck: 1, head: 2, shrug: 2 },
    lowers: false,
    time: { out: 1.5, back: 2.0 },
    view: { yaw: -40, tilt: 18, centre: [0, 1.0, 0.1], width: 2.4, height: 2.3 },
    equipment: [
      ...pressSeat,
      { shape: "tube", radius: 0.016, length: 0.17, on: "hand", colour: "steel" },
      ...overheadPivot,
      ...[1, -1].flatMap((side) => [
        { shape: "cable", radius: 0.05, start: [0, -0.4, 0], offset: [0, 0.03, 0], side, on: "hands", colour: "pad" },
        { shape: "cable", radius: 0.02, from: [side * 0.23, 1.97, -0.12], offset: [0, 0.54, 0], side, on: "hands", colour: "frame" },
        { shape: "cable", radius: 0.02, start: [0, 0.54, 0], offset: [0, -0.4, 0], side, on: "hands", colour: "frame" },
      ]),
    ],
    steps: [
      "Set the seat so that your upper arms are level with the floor when your forearms are on the pads. Your elbows should be level with your shoulders, or a little lower.",
      "Sit with your back against the pad, your feet flat on the floor, and your forearms on the pads with your hands on the handles. Pull your shoulder blades back and down.",
      "Bring your elbows together in front of your chest, keeping your upper arms level, and squeeze your chest for a moment.",
      "Let your arms open again under control, until your elbows are in line with your shoulders and you feel a stretch across your chest.",
      "Don't let your elbows go behind the line of your shoulders: that strains the front of the shoulder.",
    ],
  };

  // ---- dumbbell pullover: one dumbbell, the arms nearly straight, swinging about the shoulders over the head ----
  const pullOver = [-0.42].map((z) => [
    { shape: "box", size: [0.3, 0.07, 1.0], at: [0, 0.463, z], colour: "pad" },
    { shape: "box", size: [0.07, 0.05, 0.9], at: [0, 0.4, z], colour: "frame" },
    ...[0.02, -0.72].flatMap((zz) => [
      { shape: "box", size: [0.06, 0.38, 0.06], at: [0, 0.2, zz], colour: "frame" },
      { shape: "box", size: [0.46, 0.04, 0.07], at: [0, 0.02, zz], colour: "frame" },
    ]),
  ]).flat();
  const onLever = { on: "lever", pivot: [0.5, -0.49] };
  const dumbbellPullover = {
    rest: {
      pelvis: { at: [0, 0.625, 0], pitch: -90 }, spine: -5, chest: -5, neck: 10, head: 4, shrug: -4, protract: -8,
      hand: { at: [0.07, 1.13, -0.49], bar: [0, 1, 0], palm: [-1, 0, 0], free: true }, elbow: [1, 0, -0.3],
      foot: { at: [0.23, 0.105, 0.4], turn: 14 }, knee: [0.25, 1, 0.3],
    },
    far: { protract: -14, hand: { at: [0.07, 0.445, -1.118], bar: [0, 1, 0], palm: [-1, 0, 0] }, elbow: [1, 0, -0.3] },
    arc: { hand: [0.07, 0.5, -0.49] },
    lowers: true,
    stance: "lying",
    effort: { chest: -1.5, neck: 1, head: 2, shrug: 3 },
    time: { out: 2.0, back: 1.4 },
    view: { yaw: -48, tilt: 14, centre: [0, 0.7, -0.45], width: 2.3, height: 1.9 },
    equipment: [
      ...pullOver,
      { shape: "tube", radius: 0.016, length: 0.17, at: [0, 1.09, -0.49], turn: 90, colour: "steel", ...onLever },
      { shape: "tube", radius: 0.07, length: 0.085, at: [0, 1.205, -0.49], turn: 90, colour: "iron", ...onLever },
      { shape: "tube", radius: 0.07, length: 0.085, at: [0, 0.975, -0.49], turn: 90, colour: "iron", ...onLever },
    ],
    steps: [
      "Lie on a flat bench with your head near its end and your feet flat on the floor. Hold one dumbbell upright with both hands under its top plate, over your chest.",
      "Pull your shoulder blades back and down, and bend your elbows a little. Keep that bend all the way through.",
      "Lower the dumbbell in an arc over your face and behind your head, until your arms are about level with your body and you feel a stretch along your chest and sides.",
      "Keep your ribs down and your lower back flat on the bench, and don't let your hips rise.",
      "Bring the dumbbell back over your face to above your chest along the same arc.",
      "The chest and the back muscles of your sides both work here, and which one you feel more depends on your shape. It is a stretching exercise, so use a lighter weight than for a press.",
    ],
    warning: "Keep a firm grip and use a lighter weight: the dumbbell travels over your face and head. Stop if you feel a pinch in your shoulders.",
  };

  // ---- standing pulls and hinges for the traps and the lower back ----
  const strapsOnBar = { shape: "straps", colour: "strap" };
  const barbell = [
    { shape: "tube", radius: 0.015, length: 2.1, on: "hands", colour: "steel" },
    ...both({ shape: "tube", radius: 0.22, length: 0.05, at: [0.78, 0, 0], on: "hands", colour: "iron" }),
    ...both({ shape: "tube", radius: 0.17, length: 0.04, at: [0.83, 0, 0], on: "hands", colour: "iron" }),
  ];
  const STAND = { pelvis: { at: [0, 1.015, -0.04], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
    foot: { at: [0.12, 0.105, -0.05], turn: 8 }, knee: [0, 0, 1] };
  const shrugTime = { out: 1.2, back: 2.0 };
  const barbellShrug = {
    rest: { ...STAND, hand: { at: [0.3, 0.86, 0.11], bar: [-1, 0, 0], palm: [0, 0, -1], free: true }, elbow: [0.3, -1, -0.3] },
    far: { shrug: 26, neck: 1, hand: { at: [0.3, 0.945, 0.11], bar: [-1, 0, 0], palm: [0, 0, -1] } },
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0.004, 0.006], pitch: 0 }, neck: -1, head: 1, shrug: 3 },
    time: shrugTime,
    view: { yaw: -35, tilt: 8, centre: [0, 1.05, 0.05], width: 2.3, height: 2.4 },
    equipment: [...barbell, strapsOnBar],
    steps: [
      "Stand with your feet about hip width apart, holding the bar in front of your thighs with your arms straight and your hands just outside your legs.",
      "Stand tall, with your head level and your ribs down.",
      "Lift your shoulders straight up towards your ears, as high as you can, and pause for a moment.",
      "Keep your arms straight and your elbows still: the movement comes from your shoulders, not from bending your arms.",
      "Lower your shoulders slowly all the way down, until you feel a stretch along the top of your shoulders.",
      "Don't roll your shoulders. Lifting straps, as shown, are optional: use them if your grip gives out before your traps do.",
    ],
  };
  const dumbbellShrug = {
    rest: { ...STAND, hand: { at: [0.33, 0.85, -0.01], bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [0.3, -1, -0.2] },
    far: { shrug: 26, neck: 1, hand: { at: [0.33, 0.935, -0.01], bar: [0, 0, 1], palm: [-1, 0, 0] } },
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0.004, 0.006], pitch: 0 }, neck: -1, head: 1, shrug: 3 },
    time: shrugTime,
    view: { yaw: -35, tilt: 8, centre: [0, 1.05, 0.05], width: 1.9, height: 2.4 },
    equipment: [...dumbbell, strapsOnBar],
    steps: [
      "Stand with your feet about hip width apart and a dumbbell in each hand at your sides, palms facing your legs.",
      "Stand tall, with your head level and your ribs down.",
      "Lift your shoulders straight up towards your ears, as high as you can, and pause for a moment.",
      "Keep your arms straight and your elbows still: the movement comes from your shoulders, not from bending your arms.",
      "Lower your shoulders slowly all the way down, until you feel a stretch along the top of your shoulders.",
      "Don't roll your shoulders. Lifting straps, as shown, are optional: use them if your grip gives out before your traps do.",
    ],
  };

  // ---- rack pull: the deadlift from pins at the knees, so the hips do the work from a shorter range ----
  const rackPull = {
    rest: { ...STAND, hand: { at: [0.3, 0.86, 0.11], bar: [-1, 0, 0], palm: [0, 0, -1], free: true }, elbow: [0.3, -1, -0.3] },
    far: { pelvis: { at: [0, 0.97, -0.25], pitch: 55 }, neck: -10, head: -6, spine: 1, hand: { at: [0.3, 0.57, 0.09], bar: [-1, 0, 0], palm: [0, 0, -1] }, knee: [0, 0, 1] },
    via: [0, 0.04, 0],
    lowers: true,
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0.004, 0.012], pitch: 3 }, spine: 2, chest: 3, neck: -4, head: -3, shrug: 2 },
    time: { out: 1.8, back: 1.6 },
    view: { yaw: -112, tilt: 8, centre: [0, 0.95, 0], width: 2.2, height: 2.3 },
    equipment: [
      ...barbell, strapsOnBar,
      ...both({ shape: "box", size: [0.06, 0.55, 0.06], at: [0.6, 0.27, 0.09], colour: "frame" }),
      ...both({ shape: "box", size: [0.06, 0.06, 0.24], at: [0.6, 0.52, 0.13], colour: "frame" }),
      ...both({ shape: "box", size: [0.16, 0.04, 0.5], at: [0.6, 0.02, 0.1], colour: "frame" }),
    ],
    strapsRecommended: true,
    steps: [
      "Set the pins of a power rack so that the bar sits just below your knees. Stand with the bar over the middle of your feet, your feet about hip width apart.",
      "Bend at your hips and knees and take the bar a little wider than your legs. Pull your chest up, keep your back flat, and take the slack out of the bar.",
      "Push your feet into the floor and stand up, keeping the bar close to your legs. Your hips and shoulders rise together.",
      "Squeeze your buttocks at the top and stand tall. Don't lean back.",
      "Lower the bar under control, back to the pins, with your back still flat.",
      "Lifting straps, as shown, are recommended here, because your grip usually gives out before your back does. You can do it without them.",
    ],
    warning: "Keep your back flat and stop before it rounds. Start light: the bar is higher than for a deadlift, so you can lift more than you can control.",
  };

  // ---- straight-arm pulldown: arms straight, the hands swing about the shoulders from overhead to the thighs ----
  const saStand = {
    pelvis: { at: [0, 0.99, -0.12], pitch: 18 }, spine: 0, chest: 0, neck: -8, head: -4, shrug: 0, protract: 0,
    foot: { at: [0.12, 0.105, 0.05], turn: 8 }, knee: [0.1, 0.4, 1],
    other: { foot: { at: [0.13, 0.105, -0.17], turn: 12 }, knee: [0.1, 0.4, 1] },
  };
  const saSteps = (grip) => [
    "Stand facing a high cable, about an arm's length back, with your feet hip width apart and your hips pushed back so your chest leans forward a little.",
    `Hold ${grip} with straight arms, reaching up and forward, with your elbows only slightly bent.`,
    "Pull your arms down in a wide arc, keeping them straight, until your hands reach your thighs. Squeeze your lats at the bottom.",
    "Let the weight draw your arms back up under control to the start, feeling a stretch under your armpits.",
    "Keep your hips and chest still. If your body rocks, the weight is too heavy. Lifting straps are recommended, so your grip doesn't give out before your lats do.",
  ];
  const straightArm = (hand, grip, rope) => ({
    rest: { ...saStand, hand: { at: hand.rest, bar: [-1, 0, 0], palm: [0, -0.6, 0.8], free: true }, elbow: rope ? [0.8, 0.3, 0.2] : [0.3, 0.6, 0.2] },
    far: { hand: { at: hand.far, bar: [-1, 0, 0], palm: [0, 0, -1], free: true }, elbow: rope ? [0.8, 0.3, -0.4] : [0.3, 0.6, -0.4] },
    arc: { hand: [0.24, 1.42, 0.05] },
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, -0.01, 0.012], pitch: 1 }, spine: 1, neck: 2, head: 1, shrug: 2 },
    time: { out: 1.3, back: 2.0 },
    view: { yaw: -35, tilt: 8, centre: [0, 1.25, 0.3], width: 2.3, height: 2.7 },
    strapsRecommended: true,
    equipment: [
      rope
        ? { shape: "tube", radius: 0.014, length: 0.22, on: "hands", colour: "steel" }
        : { shape: "tube", radius: 0.014, length: 0.5, on: "hands", colour: "steel" },
      { shape: "cable", radius: 0.006, from: [0, 2.24, 0.82], on: "hands", colour: "steel" },
      ...tower({ z: 1.2, height: 2.3, pulley: 2.24, reach: 0.38 }),
      strapsOnBar,
    ],
    steps: saSteps(grip),
  });
  // ---- 45 degree back extension: the bench rises towards the heels, the hips are on the pad, the body hangs forward ----
  const backExtension = {
    rest: {
      pelvis: { at: [0, 0.9, -0.05], pitch: 165 }, spine: 0, chest: 0, neck: -20, head: -10, shrug: 0, protract: 0,
      hand: { at: [0.12, 1.4, 0.3], bar: [1, 0, 0], palm: [0, 0, 1], free: true, frame: "chest" }, elbow: [0.5, -1, 0.1],
      foot: { at: [0.12, 1.45, -0.63], turn: 0, pitch: 45 }, knee: [0.1, 0.5, 1],
    },
    far: { pelvis: { at: [0, 0.9, -0.05], pitch: 135 }, neck: 0, head: 0, foot: { at: [0.12, 1.45, -0.63], turn: 0, pitch: 45 } },
    lowers: false,
    stance: "supported",
    effort: { neck: 0, head: 0 },
    time: { out: 1.6, back: 2.0 },
    view: { yaw: -85, tilt: 8, centre: [0, 0.9, -0.2], width: 2.4, height: 2.2 },
    equipment: [
      { shape: "box", size: [0.4, 0.1, 0.5], at: [0, 0.8, -0.2], pitch: 45, colour: "pad" },
      { shape: "box", size: [0.4, 0.1, 0.12], at: [0, 1.36, -0.7], pitch: 45, colour: "pad" },
      { shape: "box", size: [0.5, 0.05, 1.5], at: [0, 0.025, -0.35], colour: "frame" },
      { shape: "box", size: [0.07, 0.75, 0.07], at: [0, 0.4, -0.05], colour: "frame" },
      { shape: "box", size: [0.07, 1.3, 0.07], at: [0, 0.68, -0.85], colour: "frame" },
    ],
    steps: [
      "Set the pad so it sits just below your hip bones, with your hips free to bend, and hook your heels under the rollers with your legs straight.",
      "Cross your arms over your chest and hang forward from your hips with your back flat and your head in line with your spine.",
      "Squeeze your glutes and lower back to raise your torso until your body is in one straight line from your heels to your head.",
      "Stop there. Leaning back past a straight line adds nothing and strains your lower back.",
      "Lower slowly, under control, back to the hanging position, keeping your back flat rather than rounded.",
    ],
  };
  // ---- machine pullover: seated, the arms swing a lever from overhead down to the hips ----
  const machinePullover = {
    rest: { ...SEAT_REST, hand: { at: [0.4, 1.598, 0.236], bar: [-1, 0, 0], palm: [0, 0, 1], free: true }, elbow: [0.8, -0.5, -0.2] },
    far: { protract: -10, hand: { at: [0.4, 0.691, 0.355], bar: [-1, 0, 0], palm: [0, 0.6, 0.8] }, elbow: [0.9, -0.5, -0.4] },
    arc: { hand: [0.4, 1.09, -0.12] },
    stance: "seated",
    effort: { chest: -1, neck: 1, head: 2, shrug: 2 },
    lowers: false,
    time: { out: 1.8, back: 2.0 },
    view: { yaw: -80, tilt: 8, centre: [0, 1.05, -0.1], width: 2.6, height: 2.5 },
    equipment: [
      ...levers({ pivot: [1.09, -0.12], hand: [0.4, 1.598, 0.236], grip: "level", plates: [0.2, -0.4] }),
      ...pressSeat,
      ...both({ shape: "box", size: [0.07, 1.1, 0.07], at: [0.6, 0.55, -0.12], colour: "frame" }),
    ],
    steps: [
      "Adjust the seat so your shoulders are level with the machine's pivot, and sit back against the pad.",
      "Reach up and forward and hold the handles with your arms only slightly bent, pointing overhead.",
      "Pull the handles down in a wide arc until your hands are in front of your hips, squeezing your lats at the bottom.",
      "Let the handles rise slowly back to the start, feeling a stretch under your armpits.",
      "Keep your back against the pad and your shoulders down. Pull with your arms, not by swinging your body.",
    ],
  };
  // ---- core, on the floor: crunch and sit-up ----
  const crunchRest = {
    pelvis: { at: [0, 0.125, 0], pitch: -90 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
    hand: { at: [0.1, 1.62, -0.06], bar: [-1, 0, 0], palm: [0, 0, 1], free: true, frame: "chest" }, elbow: [1, 0.1, -0.05],
    foot: { at: [0.13, 0.105, 0.5], turn: 10 }, knee: [0.1, 1, 0.3],
  };
  const crunch = {
    rest: crunchRest,
    far: { spine: 12, chest: 22, neck: 14, head: 4 },
    lowers: false,
    stance: "seated",
    effort: { chest: 1, neck: 1, head: 1 },
    time: { out: 1.3, back: 1.8 },
    view: { yaw: -85, tilt: 10, centre: [0, 0.35, 0.1], width: 2.3, height: 1.4 },
    equipment: [mat],
    steps: [
      "Lie on your back with your knees bent and your feet flat on the floor, hip width apart. Put your fingertips lightly behind your head, with your elbows wide.",
      "Tighten your stomach and curl your ribs towards your hips, lifting your head and shoulder blades off the floor.",
      "Stop when your shoulder blades are off the floor. Your lower back stays on the floor.",
      "Lower slowly, under control. Don't pull on your head or neck with your hands.",
    ],
  };
  const sitUp = {
    rest: { ...crunchRest, hand: { at: [0.12, 1.4, 0.3], bar: [1, 0, 0], palm: [0, 0, 1], free: true, frame: "chest" }, elbow: [0.5, -1, 0.1] },
    far: { pelvis: { at: [0, 0.125, 0], pitch: -22 }, spine: 14, chest: 14, neck: 6, head: 2 },
    lowers: false,
    stance: "seated",
    effort: { chest: 1, neck: 1, head: 1 },
    time: { out: 1.8, back: 2.0 },
    view: { yaw: -85, tilt: 10, centre: [0, 0.5, 0.1], width: 2.4, height: 1.8 },
    equipment: [mat],
    steps: [
      "Lie on your back with your knees bent and your feet flat on the floor, held down by a partner or tucked under something heavy. Cross your arms over your chest.",
      "Tighten your stomach and curl your head, shoulders and then your back up off the floor, one section at a time.",
      "Sit up until your chest is above your hips, without pulling on your neck.",
      "Lower back down slowly, one section at a time, until your back is on the floor again.",
      "Don't swing your arms or throw your body up. If you need the momentum, the movement is too hard: try crunches first.",
    ],
  };
  const declineSitUp = {
    rest: {
      pelvis: { at: [0, 0.78, 0], pitch: -110 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.12, 1.4, 0.3], bar: [1, 0, 0], palm: [0, 0, 1], free: true, frame: "chest" }, elbow: [0.5, -1, 0.1],
      foot: { at: [0.13, 0.64, 0.62], turn: 14 }, knee: [0.2, 1, 0.1],
    },
    far: { pelvis: { at: [0, 0.78, 0], pitch: -40 }, spine: 14, chest: 14, neck: 6, head: 2 },
    lowers: false,
    stance: "seated",
    effort: { chest: 1, neck: 1, head: 1 },
    time: { out: 1.8, back: 2.0 },
    view: { yaw: -85, tilt: 10, centre: [0, 0.8, -0.1], width: 2.6, height: 2.0 },
    equipment: declineBench,
    steps: [
      "Lie on a decline bench and hook your feet under the pads, with your knees bent. Cross your arms over your chest.",
      "Tighten your stomach and curl your head, shoulders and then your back up off the bench, one section at a time.",
      "Sit up until your chest is above your hips, without pulling on your neck.",
      "Lower back down slowly, one section at a time, until your back is on the bench again.",
      "The decline makes it harder than a sit-up on the floor: start with a small decline, and don't throw your body up.",
    ],
  };
  // ---- core, legs: raises ----
  const lyingLegRaise = {
    rest: {
      pelvis: { at: [0, 0.625, 0], pitch: -90 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.2, 0.56, -0.95], bar: [-1, 0, 0], palm: [0, 1, 0], free: true }, elbow: [0.6, 0.6, -0.4],
      foot: { at: [0.1, 0.625, 0.88], turn: 4 }, knee: [0, 1, 0],
    },
    far: { pelvis: { at: [0, 0.64, 0], pitch: -102 }, foot: { at: [0.1, 1.5, 0.1], turn: 4 } },
    arc: { foot: [0.1, 0.625, 0] },
    lowers: false,
    stance: "lying",
    effort: { chest: 0, neck: 0, head: 0 },
    time: { out: 1.8, back: 2.2 },
    view: { yaw: -85, tilt: 8, centre: [0, 0.8, -0.2], width: 2.8, height: 2.2 },
    equipment: flatBench,
    steps: [
      "Lie on a flat bench with your hips at the end and your legs hanging straight past it. Hold the bench behind your head with both hands.",
      "Keep your legs straight and together, and your lower back flat against the bench.",
      "Raise your legs until they point straight up, and tilt your hips off the bench slightly at the top.",
      "Lower your legs slowly until they are just above level, without letting your lower back arch off the bench.",
      "Don't swing your legs. If your back arches, don't lower them as far.",
    ],
  };
  const hangStart = {
    pelvis: { at: [0, 1.207, -0.03], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 14, protract: 0,
    hand: { at: [0.43, 2.45, -0.04], bar: [-1, 0, 0], palm: [0, 0, 1], free: true }, upright: 1, elbow: [0.8, -0.4, 0.4],
  };
  const hangingLegRaise = {
    rest: { ...hangStart, foot: { at: [0.09, 0.55, -0.32], turn: 4 }, knee: [0, 0, 1] },
    far: { pelvis: { at: [0, 1.227, -0.03], pitch: -24 }, spine: 17, chest: 15, neck: 0, head: 0, foot: { at: [0.09, 1.245, 0.83], turn: 4 }, knee: [0, 1, 0.3] },
    arc: { foot: [0.09, 1.227, -0.03] },
    lowers: false,
    stance: "hanging",
    effort: { pelvis: { at: [0, 0, 0], pitch: -3 }, spine: -1, chest: -1, neck: 1, head: 1 },
    time: { out: 1.8, back: 2.2 },
    view: { yaw: -50, tilt: 8, centre: [0, 1.3, 0.1], width: 2.0, height: 3.0 },
    strapsRecommended: true,
    equipment: [
      { shape: "tube", radius: 0.017, length: 1.3, at: [0, 2.45, -0.04], colour: "steel" },
      { shape: "straps", colour: "strap" },
      ...both({ shape: "box", size: [0.07, 2.5, 0.07], at: [0.68, 1.25, -0.04], colour: "frame" }),
      ...both({ shape: "box", size: [0.1, 0.04, 0.8], at: [0.68, 0.02, -0.04], colour: "frame" }),
    ],
    steps: [
      "Hold a pull-up bar with your palms facing away and hang with your arms straight and your shoulders pulled down.",
      "Keep your legs straight and together, and don't swing.",
      "Raise your legs in front of you until they are about level with your hips, tilting your hips up slightly at the top.",
      "Lower them slowly, without swinging, until you hang still again.",
      "If your legs swing, bend your knees and bring them up instead. Lifting straps are recommended, so your grip doesn't give out before your stomach does.",
    ],
  };
  // ---- core, isometric and anti-movement ----
  const plank = {
    rest: {
      pelvis: { at: [0, 0.36, 0], pitch: 84 }, spine: 0, chest: 0, neck: -6, head: -4, shrug: 0, protract: 12, grip: 0,
      hand: { at: [0.17, 0.02, 0.81], bar: [-1, 0, 0], palm: [0, -1, 0], free: true }, elbow: [0.2, -1, -0.8],
      foot: { at: [0.1, 0.242, -0.83], pitch: 60 }, knee: [0, -1, 0.2],
    },
    far: { pelvis: { at: [0, 0.365, 0], pitch: 86 }, protract: 16 },
    stance: "plank",
    effort: { spine: -1, chest: -1, neck: 1, head: 1 },
    time: { out: 2.0, back: 2.5 },
    view: { yaw: -75, tilt: 10, centre: [0, 0.4, -0.2], width: 2.6, height: 1.2 },
    equipment: [{ shape: "box", size: [0.9, 0.02, 2.6], at: [0, 0.01, -0.15], colour: "pad" }],
    steps: [
      "Lie face down, then lift your body onto your forearms and toes, with your elbows directly under your shoulders and your forearms pointing straight ahead.",
      "Make one straight line from your head to your heels. Tighten your stomach and buttocks, so your hips don't sag or rise.",
      "Push the floor away with your forearms so your shoulder blades spread, and look at a spot on the floor just ahead of your hands.",
      "Breathe normally and hold the position. Stop when your hips start to sag, rather than holding a bad position for longer.",
    ],
  };
  const pallof = {
    rest: {
      ...STAND, hand: { at: [0.04, 1.28, 0.3], bar: [0, 1, 0], palm: [-1, 0, 0], free: true }, elbow: [0.4, -1, 0],
      foot: { at: [0.19, 0.105, -0.04], turn: 8 }, other: { foot: { at: [0.19, 0.105, -0.04], turn: 8 } },
    },
    far: { hand: { at: [0.04, 1.42, 0.52], bar: [0, 1, 0], palm: [-1, 0, 0], free: true }, elbow: [0.4, -1, 0] },
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0, 0.006], pitch: 0 }, neck: 0, head: 0, shrug: 1 },
    time: { out: 1.5, back: 1.8 },
    view: { yaw: -60, tilt: 8, centre: [0.3, 1.1, 0.2], width: 2.8, height: 2.3 },
    equipment: [
      { shape: "tube", radius: 0.014, length: 0.14, on: "hands", colour: "steel" },
      { shape: "cable", radius: 0.006, from: [1.0, 1.35, 0.0], on: "hands", colour: "steel" },
      { shape: "box", size: [0.1, 2.3, 0.14], at: [1.0, 1.15, 0.0], colour: "frame" },
      { shape: "box", size: [0.14, 0.05, 0.3], at: [1.0, 0.025, 0.0], colour: "frame" },
      { shape: "box", size: [0.16, 0.7, 0.1], at: [1.0, 0.45, 0.04], colour: "iron" },
      { shape: "tube", radius: 0.045, length: 0.05, at: [0.94, 1.35, 0.0], turn: 90, colour: "steel" },
    ],
    steps: [
      "Set a cable at chest height and stand sideways to it, a few steps away, with your feet shoulder width apart and your knees slightly bent. Hold the handle with both hands at your chest.",
      "Brace your stomach and stand tall. The cable will try to turn you towards the machine.",
      "Press the handle straight out in front of your chest until your arms are straight, without letting your body turn.",
      "Hold for a moment, then bring the handle slowly back to your chest, still without turning.",
      "Do all your reps on one side, then switch sides. If you twist, step further from the machine or use less weight.",
    ],
  };
  // ---- core, kneeling and machine work ----
  const KNEEL = { spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0, foot: { at: [0.12, 0.2, -0.41], turn: 0, pitch: 80 }, knee: [0.1, -1, 0.3] };
  const kneelPad = { shape: "box", size: [0.5, 0.06, 0.9], at: [0, 0.03, -0.1], colour: "pad" };
  const abRoller = {
    rest: { ...KNEEL, pelvis: { at: [0, 0.529, 0.1], pitch: 62 }, neck: -14, head: -10, hand: { at: [0.2, 0.1, 0.58], bar: [1, 0, 0], palm: [0, 0, -1], free: true }, elbow: [0.5, 0.5, 0] },
    far: { pelvis: { at: [0, 0.27, 0.4], pitch: 82 }, neck: -22, head: -8, hand: { at: [0.2, 0.1, 1.56], bar: [1, 0, 0], palm: [0, 0, -1], free: true } },
    via: [0, 0, 0.13],
    arc: { pelvis: [0, 0.09, 0] },
    lowers: false,
    stance: "standing",
    effort: { spine: 1, chest: 1, neck: 0, head: 0 },
    time: { out: 2.4, back: 2.2 },
    view: { yaw: -85, tilt: 8, centre: [0, 0.4, 0.45], width: 3.0, height: 1.6 },
    equipment: [
      kneelPad,
      { shape: "tube", radius: 0.012, length: 0.4, on: "hands", colour: "steel" },
      { shape: "tube", radius: 0.085, length: 0.07, on: "hands", colour: "iron" },
    ],
    steps: [
      "Kneel on a soft pad with your hands on the handles of an ab wheel directly under your shoulders. Round your back slightly and tuck your hips under, so your stomach is tight.",
      "Roll the wheel slowly forward, keeping your arms straight, while your hips and shoulders move forward together.",
      "Go only as far as you can with your stomach tight and your lower back flat. Don't let your hips sag or your lower back arch.",
      "Pull the wheel back towards your knees by tightening your stomach, tucking your hips under as you come back.",
      "This is a hard exercise. Start with a short range, for example rolling out only to a wall, and build up.",
    ],
    warning: "Stop when your lower back starts to arch. Rolling out further than you can control strains your lower back.",
  };
  const cableCrunch = {
    rest: { ...KNEEL, pelvis: { at: [0, 0.57, 0], pitch: 8 }, neck: -4, head: -2, hand: { at: [0.17, 1.2, 0.2], bar: [0, 1, 0], palm: [-1, 0, 0], free: true }, elbow: [0.6, -1, 0.3] },
    far: { pelvis: { at: [0, 0.57, 0], pitch: 22 }, spine: 28, chest: 30, neck: 12, head: 6, hand: { at: [0.17, 0.66, 0.5], bar: [0, 1, 0], palm: [-1, 0, 0], free: true } },
    arc: { hand: [0.17, 0.78, 0.0] },
    lowers: false,
    stance: "standing",
    effort: { spine: 1, chest: 1, neck: 1, head: 1 },
    time: { out: 1.6, back: 2.0 },
    view: { yaw: -80, tilt: 8, centre: [0, 1.0, 0.3], width: 2.5, height: 2.6 },
    equipment: [
      kneelPad,
      { shape: "cable", radius: 0.006, from: [0, 2.2, 0.35], on: "hands", colour: "steel" },
      { shape: "tube", radius: 0.014, length: 0.2, on: "hands", colour: "steel" },
      ...tower({ z: 0.75, height: 2.3, pulley: 2.2, reach: 0.4 }),
    ],
    steps: [
      "Attach a rope to a high cable and kneel a little behind it on a soft pad, facing the machine. Hold the rope with both hands beside your head.",
      "Keep your hips still and your hands next to your head throughout: the rope only follows your body.",
      "Curl your ribs towards your hips by tightening your stomach, until your head is moving towards your knees.",
      "Pause, then uncurl slowly back to the start, without sitting back onto your heels.",
      "Don't pull with your arms and don't hinge from your hips. If your hips move, the weight is too heavy.",
    ],
  };
  const ABCRUNCH_REST = { pelvis: { at: [0, 0.5, -0.05], pitch: -8 }, spine: 0, chest: -4, neck: 2, head: 0, shrug: 0, protract: 0, foot: { at: [0.17, 0.105, 0.4], turn: 10 }, knee: [0.15, 1, 0.4] };
  const abCrunchMachine = {
    rest: { ...ABCRUNCH_REST, hand: { at: [0.22, 1.5, 0.12], bar: [0, 0, 1], palm: [-1, 0, 0], free: true, frame: "chest" }, elbow: [0.6, -1, 0] },
    far: { pelvis: { at: [0, 0.5, -0.05], pitch: 0 }, spine: 14, chest: 16, neck: 6, head: 2 },
    lowers: false,
    stance: "seated",
    effort: { chest: 1, neck: 1, head: 1 },
    time: { out: 1.6, back: 2.0 },
    view: { yaw: -60, tilt: 10, centre: [0, 0.9, 0.1], width: 2.4, height: 2.1 },
    equipment: [
      { shape: "box", size: [0.4, 0.08, 0.4], at: [0, 0.43, -0.02], colour: "pad" },
      { shape: "box", size: [0.07, 0.4, 0.07], at: [0, 0.2, -0.02], colour: "frame" },
      { shape: "box", size: [0.34, 0.6, 0.08], at: [0, 0.82, -0.28], pitch: -8, colour: "pad" },
      { shape: "box", size: [0.07, 1.0, 0.07], at: [0, 0.5, -0.4], colour: "frame" },
      { shape: "box", size: [0.5, 0.05, 1.1], at: [0, 0.025, 0.0], colour: "frame" },
      { shape: "box", size: [0.38, 0.22, 0.1], at: [0, 1.3, 0.2], on: "chest", colour: "pad" },
      ...both({ shape: "tube", radius: 0.014, length: 0.22, at: [0.25, 1.52, 0.1], on: "chest", colour: "steel" }),
      { shape: "box", size: [0.5, 1.3, 0.3], at: [0, 0.7, -0.8], colour: "frame" },
    ],
    steps: [
      "Adjust the seat so that your chest is against the upper pad and the handles are beside your shoulders. Sit back against the seat pad and keep your feet flat on the floor.",
      "Hold the handles lightly. They are only there to keep you in place.",
      "Curl your ribs towards your hips, bringing the pad forward and down, until your stomach is fully shortened.",
      "Pause, then let the pad rise slowly back to the start without letting the weight stack touch down.",
      "Move from your stomach, not by pulling with your arms or pushing with your feet.",
    ],
  };
  const kneeRaise = {
    rest: {
      pelvis: { at: [0, 0.97, -0.1], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.3, 1.2, 0.14], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.2, -1, -0.7],
      foot: { at: [0.1, 0.22, -0.12], turn: 4 }, knee: [0, 0, 1],
    },
    far: { pelvis: { at: [0, 0.97, -0.1], pitch: -18 }, spine: 12, chest: 6, foot: { at: [0.1, 0.78, 0.2], turn: 4 }, knee: [0, 1, 0.6] },
    lowers: false,
    stance: "hanging",
    effort: { spine: -1, chest: -1, neck: 0, head: 1 },
    time: { out: 1.6, back: 2.0 },
    view: { yaw: -45, tilt: 8, centre: [0, 0.9, 0.0], width: 2.2, height: 2.4 },
    equipment: [
      { shape: "box", size: [0.4, 0.8, 0.08], at: [0, 1.15, -0.25], colour: "pad" },
      { shape: "box", size: [0.07, 2.0, 0.07], at: [0, 1.0, -0.32], colour: "frame" },
      ...both({ shape: "box", size: [0.08, 0.06, 0.4], at: [0.3, 1.12, -0.02], colour: "pad" }),
      ...both({ shape: "box", size: [0.05, 1.1, 0.05], at: [0.4, 0.55, -0.1], colour: "frame" }),
      ...both({ shape: "box", size: [0.05, 0.05, 0.6], at: [0.4, 0.04, -0.1], colour: "frame" }),
      ...bothEnds({ shape: "tube", radius: 0.015, ends: [[0.3, 1.2, 0.1], [0.3, 1.2, 0.2]], colour: "steel" }),
    ],
    steps: [
      "Stand on the foot rest of a vertical knee raise station, then rest your forearms on the pads and hold the handles, with your back against the back pad.",
      "Let your legs hang, and press your shoulders down away from your ears.",
      "Bring your knees up towards your chest, rolling your hips up and under at the top.",
      "Lower them slowly and stop swinging. Keep your back against the pad throughout.",
      "If your lower back lifts off the pad, bring your knees up less far.",
    ],
  };
  return {
    Dumbbell_Floor_Press: floorDumbbell,
    Floor_Press: floorBarbell,
    Smith_Machine_Bench_Press: smithFlat,
    Dumbbell_Flyes: dumbbellFly,
    Barbell_Shrug: barbellShrug,
    Dumbbell_Shrug: dumbbellShrug,
    Rack_Pulls: rackPull,
    Crunches: crunch,
    Ab_Roller: abRoller,
    Cable_Crunch: cableCrunch,
    Ab_Crunch_Machine: abCrunchMachine,
    Knee_Hip_Raise_On_Parallel_Bars: kneeRaise,
    Pallof_Press: pallof,
    Plank: plank,
    Flat_Bench_Lying_Leg_Raise: lyingLegRaise,
    Hanging_Leg_Raise: hangingLegRaise,
    "Sit-Up": sitUp,
    "apogee-decline-sit-up": declineSitUp,
    "apogee-machine-lat-pullover": machinePullover,
    Hyperextensions_Back_Extensions: backExtension,
    "Straight-Arm_Pulldown": straightArm({ rest: [0.22, 2.029, 0.404], far: [0.22, 0.85, 0.249] }, "the straight bar with your hands about shoulder width apart, palms down", false),
    "Rope_Straight-Arm_Pulldown": straightArm({ rest: [0.12, 2.02, 0.4], far: [0.12, 0.86, 0.25] }, "the rope with your palms facing in", true),
    Butterfly: machineFly,
    "apogee-pec-deck-forearm-pads": pecDeck,
    "Bent-Arm_Dumbbell_Pullover": dumbbellPullover,
    Cable_Crossover: crossoverHigh,
    Low_Cable_Crossover: crossoverLow,
    "apogee-standing-cable-fly-mid-height": crossoverMid,
    Decline_Barbell_Bench_Press: decline,
    Machine_Bench_Press: machinePress,
    Leverage_Chest_Press: platePress,
    "Dips_-_Chest_Version": dip,
  };
}
