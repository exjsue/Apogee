// Demos for the chest, back and core exercises (John's batch 2026-12-22), in a file of their own so that parallel batches don't
// clash. exercise-demos.js passes in its building blocks and adds what this returns to DEMOS. The form of each one is
// researched first: Hypertrophy Evidence Reference, "Exercise form". Rules for what a demo is: exercise-demos.js.

export function torsoDemos({ both, dumbbell, longBar, inclineBench, smithRails, levers }) {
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
    rest: { ...SEAT_REST, hand: { at: [0.38, 1.0, 0.55], bar: [-1, 0, 0], palm: [0, 0, 1], free: true }, elbow: [0.9, -0.6, -0.2] },
    far: { protract: -16, hand: { at: [0.38, 1.0, 0.08], bar: [-1, 0, 0], palm: [0, 0, 1] }, elbow: [0.9, -0.9, -0.3] },
    stance: "seated",
    effort: { chest: -1, neck: 1, head: 2, shrug: 3 },
    lowers: true,
    time: { out: 1.9, back: 1.2 },
    view: { yaw: -58, tilt: 10, centre: [0, 0.95, 0.0], width: 2.3, height: 2.2 },
    equipment: [
      ...pressSeat,
      ...bothEnds({ shape: "tube", radius: 0.018, ends: [[0.47, 0, -0.55], [0.47, 0, 0.0]], on: "hands", colour: "frame" }),
      ...bothEnds({ shape: "tube", radius: 0.016, ends: [[0.395, 0, 0.0], [0.47, 0, 0.0]], on: "hands", colour: "frame" }),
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
      ...levers({ pivot: [2.35, -0.1], hand: [0.38, 1.0, 0.55], grip: "level", plates: [-0.45, -0.3] }),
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
  return {
    Dumbbell_Floor_Press: floorDumbbell,
    Floor_Press: floorBarbell,
    Smith_Machine_Bench_Press: smithFlat,
    Decline_Barbell_Bench_Press: decline,
    Machine_Bench_Press: machinePress,
    Leverage_Chest_Press: platePress,
    "Dips_-_Chest_Version": dip,
  };
}
