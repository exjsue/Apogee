// Demos for the rest of the chest exercises: variations of bench presses, push-ups, dips, flyes and pullovers (John's batch,
// 2026-12-22). Most are a parent demo (exercise-demos.js, exercise-demos-torso.js) with one thing changed: the grip width, the
// bench angle, what is pressed, what holds the weight back. Each factory below takes what defines the variation.
// exercise-demos.js passes in its building blocks and adds what this returns to DEMOS. The form is researched first:
// Hypertrophy Evidence Reference, "Exercise form". Rules for what a demo is: exercise-demos.js.

export function chestMoreDemos({ both, dumbbell, longBar, inclineBench, smithRails, levers, tower }) {
  const bothEnds = (part) => [part, { ...part, ends: part.ends.map(([x, y, z]) => [-x, y, z]) }];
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
  const BENCH_BODY = { pelvis: { at: [0, 0.625, 0], pitch: -90 }, spine: -5, chest: -5, neck: 10, head: 4, shrug: -4, protract: -8,
    foot: { at: [0.23, 0.105, 0.4], turn: 14 }, knee: [0.25, 1, 0.3] };
  const effort = { chest: -1.5, neck: 1, head: 2, shrug: 4 };
  const barView = { yaw: -52, tilt: 16, centre: [0, 0.62, -0.12], width: 2.4, height: 1.9 };
  const SPOTTER = "Use a spotter, or safety bars just below chest height. Keep your thumbs around the bar.";

  // ---- a barbell on a flat bench: `x` is half the grip width, `far` where the bar touches ----
  const barbellPress = ({ x = 0.4, rest = 1.2, far = [0.788, -0.385], elbow = [0, -0.3, 1], restElbow = [0.9, -0.25, 0.45], via, bar = longBar, palm = [0, 0, 1], axis = [-1, 0, 0],
    equipment = [], body = BENCH_BODY, bench = flatBench, rack = benchRack, time = { out: 1.9, back: 1.2 }, view = barView, steps, warning = SPOTTER }) => ({
    rest: { ...body, hand: { at: [x, rest, -0.5], bar: axis, palm, free: true }, upright: 1, elbow: restElbow },
    far: { protract: -16, hand: { at: [x, far[0], far[1]], bar: axis, palm }, elbow },
    ...(via === undefined ? {} : { via }),
    lowers: true,
    stance: "lying",
    effort,
    time,
    view,
    equipment: [...bar, ...bench, ...rack, ...equipment],
    steps,
    warning,
  });
  const setup = "Lie on a flat bench with your eyes under the bar and your feet flat on the floor.";
  const blades = "Pull your shoulder blades back and down, and keep them there for the whole set. Unrack the bar over your shoulders.";
  const touch = "Keep your forearms upright, so that the bar stays over your elbows. Touch your chest lightly, without bouncing.";
  const pressUp = "Press the bar up and slightly back until your arms are straight, with your feet and shoulder blades staying put.";

  const strapColour = "strap";
  // bands or chains from the floor to each end of the bar (`pull` -1) or from a beam above (`pull` 1)
  const hung = ({ from, colour, radius, at = 0.5 }) => [1, -1].map((side) => (
    { shape: "cable", radius, from: [side * (0.4 + at), from, -0.385], side, offset: [side * at, 0, 0], on: "hands", colour }));
  const overheadFrame = [
    ...both({ shape: "box", size: [0.06, 2.1, 0.06], at: [1.0, 1.05, -0.385], colour: "frame" }),
    { shape: "box", size: [2.1, 0.06, 0.06], at: [0, 2.1, -0.385], colour: "frame" },
  ];
  // two posts with pins that hold the bar at `y`
  const pins = (y) => [
    ...both({ shape: "box", size: [0.06, y, 0.06], at: [0.66, y / 2, -0.385], colour: "frame" }),
    ...both({ shape: "box", size: [0.14, 0.03, 0.06], at: [0.58, y - 0.045, -0.385], colour: "frame" }),
  ];
  const steps = {
    wide: [
      `${setup} Hold the bar wider than normal, with your index fingers on the rings of the bar at most (about 81 cm apart). Don't go wider than that: it loads your shoulders more and gains nothing for your chest.`,
      blades,
      "Lower the bar slowly to the middle of your chest, with your elbows at about 60 to 75 degrees from your body. They flare more than with a normal grip.",
      touch,
      pressUp,
      "A wider grip shortens the way the bar travels and works your chest a little more and your triceps less, but it loads your shoulders more.",
    ],
    normal: (second, third) => [
      `${setup} Hold the bar a little wider than your shoulders, no more than one and a half times their width.`,
      blades,
      second,
      third,
      pressUp,
    ],
  };
  const lowerNormal = "Lower the bar slowly to the lower part of your chest, with your elbows at about 45 to 60 degrees from your body, not straight out.";

  const demos = {
    "Wide-Grip_Barbell_Bench_Press": barbellPress({ x: 0.405, rest: 1.17, elbow: [0.35, -0.3, 1], steps: steps.wide }),
    "Bench_Press_-_Powerlifting": barbellPress({ steps: [
      `${setup} Your feet go flat under your knees, or a little further back, and you keep them there. Hold the bar a little wider than your shoulders, within the marks on the bar.`,
      "Pull your shoulder blades back and down, push your chest up and keep a natural arch in your upper back. Your buttocks stay on the bench. Unrack the bar over your shoulders.",
      "Take a breath, then lower the bar slowly to the lower part of your chest, with your elbows at about 45 to 60 degrees from your body.",
      "Keep your forearms upright. Touch your chest and pause for a moment: in a competition you wait for the judge's command.",
      "Drive your feet into the floor and press the bar up and slightly back until your arms are straight.",
      "A competition bench press is the same lift with stricter rules: no bouncing, no lifting of the buttocks or feet, a pause on the chest.",
    ], warning: SPOTTER }),
    "apogee-paused-bench-press": barbellPress({ steps: steps.normal(lowerNormal, "Touch your chest and stay still for a full second, without relaxing or losing your upper back tension. Then press."), }),
    "apogee-tempo-bench-press": barbellPress({ time: { out: 3.6, back: 1.2 }, steps: steps.normal(
      "Lower the bar to the lower part of your chest in about three seconds, with your elbows at about 45 to 60 degrees from your body. Count it, and don't let the bar drop.",
      "Touch your chest lightly, without bouncing, and keep your forearms upright so that the bar stays over your elbows.") }),
    "apogee-spoto-press": barbellPress({ far: [0.82, -0.385], steps: steps.normal(
      "Lower the bar slowly to the lower part of your chest, with your elbows at about 45 to 60 degrees from your body, and stop about two centimeters above it.",
      "Hold the bar still there for a second, with your upper back tight. Do not touch your chest. Keep your forearms upright.") }),
    "apogee-dead-bench-press": barbellPress({ far: [0.8, -0.385], equipment: pins(0.8), steps: [
      `${setup} Set the safety pins or the rack so that the bar rests at the height of your chest, a little above it. Hold the bar a little wider than your shoulders.`,
      "Pull your shoulder blades back and down, and keep them there. Press the bar off the pins as hard as you can, without any bounce.",
      "Press it up and slightly back until your arms are straight. Let it down slowly to the pins and let it rest there for a moment before the next rep.",
      "Resting on the pins takes away the stretch reflex, so use less weight than for a normal bench press.",
    ], warning: SPOTTER }),
    "Bench_Press_-_With_Bands": barbellPress({ equipment: hung({ from: 0.03, colour: strapColour, radius: 0.012 }), steps: [
      `${setup} Anchor a band to the floor or to a heavy base on each side, and loop the other end over the bar's sleeves, outside the plates.`,
      blades,
      lowerNormal,
      touch,
      "Press the bar up and slightly back until your arms are straight. The bands pull harder the higher the bar goes, so the last part is the hardest.",
    ], warning: "Check the bands for tears before each set, and make sure that the anchors are secure. A band that snaps can whip the bar. Use a spotter or safety bars." }),
    Reverse_Band_Bench_Press: barbellPress({ equipment: [...overheadFrame, ...hung({ from: 2.1, colour: strapColour, radius: 0.012 })], steps: [
      `${setup} Hang a band from a beam or the top of the rack on each side, and loop the other end over the bar's sleeves, outside the plates.`,
      blades,
      lowerNormal,
      touch,
      "Press the bar up and slightly back until your arms are straight. The bands lift the bar, so they help most at the bottom and least at the top.",
    ], warning: "Check the bands and the anchors before each set. Use a spotter or safety bars." }),
    Bench_Press_with_Chains: barbellPress({ equipment: hung({ from: 0.03, colour: "iron", radius: 0.014 }), steps: [
      `${setup} Hang a chain from each end of the bar, outside the plates, so that at the bottom some of the chain lies on the floor.`,
      blades,
      lowerNormal,
      touch,
      "Press the bar up and slightly back until your arms are straight. The chains lift off the floor as you rise, so the bar gets heavier towards the top, where you are strongest.",
    ] }),
    Board_Press: barbellPress({ far: [0.888, -0.385], equipment: [{ shape: "box", size: [0.2, 0.25, 0.085], at: [0, 1.38, 0.193], on: "chest", colour: "pad" }], steps: [
      `${setup} A training partner holds a board, two or three boards thick, on your chest, or you strap it there. Hold the bar a little wider than your shoulders.`,
      blades,
      "Lower the bar slowly to the board, with your elbows at about 45 to 60 degrees from your body, and touch it lightly.",
      "Keep your forearms upright, so that the bar stays over your elbows.",
      "Press the bar up until your arms are straight. The board shortens the range and puts the work on your triceps and the top half of the movement.",
    ] }),
    Pin_Presses: barbellPress({ far: [0.95, -0.385], equipment: pins(0.95), time: { out: 1.9, back: 1.2 }, steps: [
      `${setup} Set the pins in a power rack so that the bar rests on them at the height where your elbows are bent to about 90 degrees.`,
      "Pull your shoulder blades back and down. Take the bar off the pins by pressing it, or lift it off and lower it onto them.",
      "Press the bar up and slightly back until your arms are straight. Let it down slowly onto the pins, and let it rest there for a moment.",
      "Pins take away the stretch reflex and the bottom of the movement, so use less weight than for a full bench press.",
    ], warning: SPOTTER }),
    Reverse_Triceps_Bench_Press: barbellPress({ x: 0.34, palm: [0, 0, -1], far: [0.788, -0.3], elbow: [1, -1, 0.3], via: [0, 0.05, 0.08], steps: [
      `${setup} Hold the bar with an underhand grip, your palms facing your face, about shoulder width apart.`,
      blades,
      "Lower the bar slowly to the lower part of your chest, keeping your elbows close to your body.",
      "Keep your forearms upright and your wrists straight, so that the bar stays over your elbows. Touch your chest lightly, without bouncing.",
      "Press the bar up until your arms are straight, with your feet and shoulder blades staying put.",
      "This grip works the upper chest and the triceps, but it loads your wrists and elbows more. Use a lighter weight than for a normal bench press.",
    ], warning: "Wrap your thumbs around the bar. With an underhand grip the bar can roll out of your hands: use a spotter, and don't use heavy weights." }),
  };
  // ---- on the floor ----
  const mat = { shape: "box", size: [1.0, 0.02, 2.4], at: [0, 0.01, -0.35], colour: "pad" };
  const FLOOR_BODY = { ...BENCH_BODY, pelvis: { at: [0, 0.125, 0], pitch: -90 } };
  const floorRack = [
    ...both({ shape: "box", size: [0.06, 1.0, 0.06], at: [0.55, 0.5, -1.0], colour: "frame" }),
    ...both({ shape: "box", size: [0.06, 0.06, 0.2], at: [0.55, 0.66, -0.93], colour: "frame" }),
  ];
  const floorView = { ...barView, centre: [0, 0.4, -0.12], height: 1.5 };
  const floorPress = (o) => barbellPress({ rest: 0.7, far: [0.39, -0.4], body: FLOOR_BODY, bench: [mat], rack: floorRack, view: floorView, ...o });
  const floorSetup = "Set the hooks of a rack so that you can lift the bar off them while lying on the floor. Lie with your eyes under the bar, your knees bent and your feet flat.";
  const floorLower = "Lower the bar slowly, with your elbows at about 45 to 60 degrees from your body, until your upper arms rest on the floor. Pause for a moment, without relaxing.";
  demos["apogee-close-grip-floor-press"] = floorPress({ x: 0.28, far: [0.39, -0.34], elbow: [0.5, -0.5, 1], via: [0, 0.05, 0.08], steps: [
    `${floorSetup} Hold the bar with your hands about shoulder width apart.`,
    blades,
    "Lower the bar slowly, keeping your elbows close to your body, until your upper arms rest on the floor. Pause for a moment, without relaxing.",
    "Keep your forearms upright, so that the bar stays over your elbows.",
    "Press the bar up until your arms are straight. The close grip and the floor put more of the work on your triceps.",
  ], warning: "Use safety bars or a spotter. Keep your thumbs around the bar, and don't drop the bar onto your elbows or the floor." });
  demos.Floor_Press_with_Chains = floorPress({ equipment: hung({ from: 0.03, colour: "iron", radius: 0.014 }), steps: [
    `${floorSetup} Hang a chain from each end of the bar, outside the plates. Hold the bar a little wider than your shoulders.`,
    blades,
    floorLower,
    "Keep your forearms upright, so that the bar stays over your elbows.",
    "Press the bar up until your arms are straight. The chains lift off the floor as you rise, so the bar gets heavier towards the top.",
  ], warning: "Use safety bars or a spotter. Keep your thumbs around the bar, and don't drop the bar onto your elbows or the floor." });

  // ---- the bar goes to the neck: elbows wide, so a mistake costs more ----
  const neckWarning = "Risky: the bar passes over your throat and your elbows go wide, which loads your shoulders. Use light weight and a spotter, and stop if your shoulders pinch.";
  demos.Neck_Press = barbellPress({ far: [0.8, -0.5], elbow: [1, -0.4, 0.7], restElbow: [0.9, -0.25, 0.3], steps: [
    `${setup} Hold the bar a little wider than your shoulders.`,
    blades,
    "Lower the bar slowly to the base of your neck, just above your collarbones, with your elbows out to the sides at about 80 to 90 degrees from your body.",
    "Touch lightly, without bouncing, and keep your forearms upright.",
    "Press the bar up and slightly forward until your arms are straight over your shoulders.",
    "This works the upper chest and the front of the shoulders, but it is not a safer or better version of a bench press, and many lifters never need it.",
  ], warning: neckWarning });
  demos.Barbell_Guillotine_Bench_Press = barbellPress({ x: 0.405, rest: 1.17, far: [0.8, -0.52], elbow: [1, -0.4, 0.7], restElbow: [0.9, -0.25, 0.3], steps: [
    `${setup} Hold the bar wider than your shoulders, with your index fingers no wider than the rings (about 81 cm apart).`,
    blades,
    "Lower the bar slowly towards the base of your neck, just above your collarbones, with your elbows flared out wide, at about 80 to 90 degrees from your body.",
    "Stop as soon as the bar is a finger's width from your skin. Keep your forearms upright.",
    "Press the bar up and slightly forward until your arms are straight over your shoulders.",
    "This stretches the upper chest and the front of the shoulders a lot. Use a light weight; the name comes from the bar's path over your throat.",
  ], warning: neckWarning });

  // ---- feet off the floor: no push from the legs ----
  const feetUp = { ...BENCH_BODY, foot: { at: [0.15, 0.8, 0.6], turn: 0 }, knee: [0.2, 1, 0.2] };
  demos["apogee-feet-up-bench-press"] = barbellPress({ body: feetUp, steps: [
    "Lie on a flat bench with your eyes under the bar. Bring your knees up and bend them, with your feet raised off the floor.",
    blades,
    lowerNormal,
    touch,
    pressUp,
    "Without your feet on the floor you can't drive with your legs, so you will lift less. It makes your core and upper back work to keep you still, and it keeps your lower back flat on the bench.",
  ] });
  const larsenBody = { ...BENCH_BODY, foot: { at: [0.12, 0.75, 0.88], turn: 0 }, knee: [0.1, 1, 0.1] };
  demos["apogee-larsen-press"] = barbellPress({ body: larsenBody, steps: [
    "Lie on a flat bench with your eyes under the bar. Stretch your legs out straight in front of you, with your feet held off the floor.",
    blades,
    lowerNormal,
    touch,
    pressUp,
    "With your legs out, there is no leg drive and no help from your hips. Your chest, shoulders and triceps do all of the pressing, and you will lift less than with a normal bench press.",
  ], warning: "Use a spotter or safety bars. Hold your legs steady and your lower back flat on the bench." });

  // ---- other bars ----
  const camber = [
    { shape: "tube", radius: 0.015, length: 0.46, at: [0, 0.08, 0], on: "hands", colour: "steel" },
    ...both({ shape: "tube", radius: 0.015, length: 0.19, at: [0.315, 0.04, 0], turn: -25, on: "hands", colour: "steel" }),
    ...both({ shape: "tube", radius: 0.015, length: 0.8, at: [0.8, 0, 0], on: "hands", colour: "steel" }),
    ...both({ shape: "tube", radius: 0.22, length: 0.05, at: [0.8, 0, 0], on: "hands", colour: "iron" }),
    ...both({ shape: "tube", radius: 0.17, length: 0.04, at: [0.85, 0, 0], on: "hands", colour: "iron" }),
  ];
  demos["apogee-cambered-bar-bench-press"] = barbellPress({ bar: camber, far: [0.74, -0.385], steps: [
    `${setup} The bar has a bend that puts the handles below the middle of the bar. Hold it a little wider than your shoulders.`,
    blades,
    "Lower the bar slowly until the middle of it touches your lower chest. Your hands go a little lower than they would with a straight bar, so you get a longer stretch across your chest.",
    touch,
    pressUp,
    "Stop the stretch where it still feels fine for your shoulders. The longer range means that you need less weight.",
  ] });
  const swiss = (x) => [
    ...both({ shape: "tube", radius: 0.015, length: 0.8, at: [0.6, 0, 0.2], on: "hands", colour: "steel" }),
    ...both({ shape: "tube", radius: 0.015, length: 0.8, at: [0.6, 0, -0.2], on: "hands", colour: "steel" }),
    { shape: "tube", radius: 0.016, length: 0.42, on: "hand", colour: "steel" },
    ...both({ shape: "tube", radius: 0.015, length: 0.4, at: [1.0, 0, 0], on: "hands", colour: "steel" }),
    ...both({ shape: "tube", radius: 0.22, length: 0.05, at: [0.9, 0, 0], on: "hands", colour: "iron" }),
    ...both({ shape: "tube", radius: 0.17, length: 0.04, at: [0.95, 0, 0], on: "hands", colour: "iron" }),
  ];
  const neutral = (x, far, elbow) => ({ x, rest: 1.19, far, elbow, restElbow: [0.5, -1, 0.3], axis: [0, 0, 1], palm: [-1, 0, 0] });
  demos["apogee-swiss-bar-bench-press"] = barbellPress({ ...neutral(0.3, [0.788, -0.28], [0.7, -0.3, 1]), bar: swiss(), steps: [
    `${setup} Hold the middle handles of the multi-grip bar, with your palms facing each other.`,
    blades,
    "Lower the bar slowly to your chest, with your elbows at about 30 to 45 degrees from your body.",
    "Keep your forearms upright and your wrists straight, so that the handles stay over your elbows. Touch your chest lightly, without bouncing.",
    pressUp,
    "The neutral grip is easier on your shoulders and elbows than a straight bar, and keeps your elbows tucked.",
  ] });
  demos["apogee-swiss-bar-close-grip-bench-press"] = barbellPress({ ...neutral(0.2, [0.788, -0.22], [0.5, -0.4, 1]), bar: swiss(), steps: [
    `${setup} Hold the innermost handles of the multi-grip bar, with your palms facing each other.`,
    blades,
    "Lower the bar slowly to your lower chest, keeping your elbows close to your body.",
    "Keep your forearms upright and your wrists straight. Touch your chest lightly, without bouncing.",
    "Press the bar up until your arms are straight, with your feet and shoulder blades staying put.",
    "The close neutral grip works the triceps more and is easy on the shoulders and wrists.",
  ] });
  // an EZ bar: the hands are angled a little, the bar zigzags between them
  const ezBar = [
    { shape: "tube", radius: 0.015, length: 0.3, on: "hands", colour: "steel" },
    { shape: "tube", radius: 0.016, length: 0.2, on: "hand", colour: "steel" },
    ...both({ shape: "tube", radius: 0.015, length: 0.3, at: [0.45, 0, 0], on: "hands", colour: "steel" }),
    ...both({ shape: "tube", radius: 0.2, length: 0.05, at: [0.5, 0, 0], on: "hands", colour: "iron" }),
    ...both({ shape: "tube", radius: 0.15, length: 0.04, at: [0.55, 0, 0], on: "hands", colour: "iron" }),
  ];
  demos["Close-Grip_EZ-Bar_Press"] = barbellPress({ x: 0.14, rest: 1.22, far: [0.788, -0.28], elbow: [0.6, -0.4, 1], via: [0, 0.05, 0.08], bar: ezBar,
    axis: [-1, 0, 0.35], palm: [0.35, 0, 1], steps: [
    `${setup} Hold the EZ bar on its inner bends, with your hands a little closer than your shoulders.`,
    blades,
    "Lower the bar slowly to the lower part of your chest, keeping your elbows close to your body.",
    "Keep your forearms upright and your wrists straight. Touch your chest lightly, without bouncing.",
    "Press the bar up until your arms are straight.",
    "The angled grip is easier on your wrists than a straight bar. It works the triceps more.",
  ] });
  demos.Chain_Press = demos.Bench_Press_with_Chains;

  // ---- inclined: the bench at `angle` degrees. The values are those of the 30 degree barbell press, moved in proportion ----
  const inclineBody = (angle) => ({ ...BENCH_BODY, pelvis: { at: [0, 0.625 + 0.005 * angle / 30, -0.05 * angle / 30], pitch: -90 + angle },
    foot: { at: [0.23, 0.105, 0.4 - 0.04 * angle / 30], turn: 14 } });
  const inclineRack = (angle) => {
    const up = 1.5 * (1 + (angle - 30) / 60);
    return [
      ...both({ shape: "box", size: [0.06, up, 0.06], at: [0.55, up / 2, -0.86], colour: "frame" }),
      ...both({ shape: "box", size: [0.06, 0.06, 0.2], at: [0.55, up - 0.08, -0.79], colour: "frame" }),
      { shape: "box", size: [1.16, 0.05, 0.07], at: [0, 0.025, -0.86], colour: "frame" },
    ];
  };
  const inclinePress = ({ angle = 30, x = 0.435, smith = false, wide = 1, elbow, palm, axis, bar = longBar, equipment = [], steps, warning, restElbow }) => {
    const [r, f] = [angle / 30, 1];
    void f;
    const rest = 1.2 + 0.257 * r - (angle > 30 ? 0.04 : 0), farY = 0.788 + 0.216 * r, farZ = smith ? -0.405 : -0.385 - 0.02 * r;
    return barbellPress({
      x, rest, far: [farY, farZ], body: inclineBody(angle), bench: inclineBench(angle), rack: smith ? smithRails(farZ) : inclineRack(angle), bar, equipment,
      view: { yaw: -52, tilt: 12, centre: [0, smith ? 0.98 : 0.78, smith ? -0.2 : -0.12], width: 2.4, height: smith ? 2.6 : 2.1 },
      ...(elbow === undefined ? {} : { elbow }), ...(restElbow === undefined ? {} : { restElbow }), ...(palm === undefined ? {} : { palm }), ...(axis === undefined ? {} : { axis }),
      steps, warning: warning ?? (smith ? undefined : SPOTTER),
    });
  };
  const benchAngle = (angle) => `Set the bench to about ${angle} degrees.`;
  const notTooSteep = "Don't set the bench much steeper than 30 degrees: from about 45 degrees your shoulders do more of the work and your chest less.";
  const inclineLower = "Lower the bar slowly to your upper chest, a few centimeters below your collarbones, with your elbows at about 45 to 60 degrees from your body.";
  demos["apogee-incline-barbell-bench-press-low-incline"] = inclinePress({ angle: 15, steps: [
    `${benchAngle(15)} Lie back with your feet flat on the floor and hold the bar a little wider than your shoulders.`,
    blades,
    "Lower the bar slowly to your upper chest, just above the middle of it, with your elbows at about 45 to 60 degrees from your body.",
    touch,
    pressUp,
    "A low incline of 15 degrees loads the upper chest more than a flat bench does, with less strain on your shoulders than a steep one.",
  ] });
  demos["apogee-incline-close-grip-bench-press"] = inclinePress({ x: 0.31, elbow: [0.6, -0.3, 1], steps: [
    `${benchAngle(30)} Lie back with your feet flat on the floor and hold the bar with your hands about shoulder width apart.`,
    blades,
    "Lower the bar slowly to your upper chest, keeping your elbows closer to your body than in a normal press, at about 30 to 45 degrees.",
    touch,
    "Press the bar up until your arms are straight, with your feet and shoulder blades staying put.",
    "The narrower grip puts more of the work on your triceps and the front of your shoulders.",
  ] });
  demos["apogee-swiss-bar-incline-bench-press"] = inclinePress({ x: 0.3, axis: [0, 0, 1], palm: [-1, 0, 0], elbow: [0.7, -0.3, 1], restElbow: [0.5, -1, 0.3], bar: swiss(), steps: [
    `${benchAngle(30)} Lie back with your feet flat on the floor and hold the middle handles of the multi-grip bar, with your palms facing each other.`,
    blades,
    "Lower the bar slowly to your upper chest, with your elbows at about 30 to 45 degrees from your body.",
    "Keep your forearms upright and your wrists straight. Touch your chest lightly, without bouncing.",
    pressUp,
    notTooSteep,
  ] });

  // ---- Smith machine: the bar goes only up and down, so the bench has to put the chest under it ----
  const smithSet = "Place the bench so that the bar comes down on the right part of your chest. Try this with the empty bar first, because the rails don't let you correct it later. Set the safety stops just below chest height.";
  const smithFlatPress = (o) => barbellPress({ far: [0.788, -0.4], rack: smithRails(-0.4), view: { ...barView, centre: [0, 0.98, -0.2], height: 2.6 }, warning: undefined, ...o, rest: o.rest ?? 1.2 });
  demos["Smith_Machine_Close-Grip_Bench_Press"] = smithFlatPress({ x: 0.31, far: [0.788, -0.34], elbow: [0.5, -0.5, 1], steps: [
    `${smithSet} Lie back with your feet flat on the floor, and hold the bar with your hands about shoulder width apart.`,
    "Pull your shoulder blades back and down, and keep them there for the whole set. Turn the bar to unhook it.",
    "Lower the bar slowly to the lower part of your chest, with your elbows close to your body, at about 30 to 45 degrees.",
    "Touch lightly, without bouncing. Press up until your arms are straight, with your feet and shoulder blades staying put.",
    "Turn the bar back onto its hooks when you are done. The close grip works the triceps more.",
  ] });
  demos["apogee-smith-machine-wide-grip-bench-press"] = smithFlatPress({ x: 0.405, rest: 1.17, elbow: [0.35, -0.3, 1], steps: [
    `${smithSet} Lie back with your feet flat on the floor, and hold the bar wider than your shoulders, no wider than the rings (about 81 cm apart).`,
    "Pull your shoulder blades back and down, and keep them there for the whole set. Turn the bar to unhook it.",
    "Lower the bar slowly to the middle of your chest, with your elbows at about 60 to 75 degrees from your body.",
    "Touch lightly, without bouncing. Press up until your arms are straight. Turn the bar back onto its hooks when you are done.",
    "A wider grip shortens the way the bar travels and loads your shoulders more. Don't go wider than that.",
  ] });
  demos["apogee-smith-machine-reverse-grip-bench-press"] = smithFlatPress({ x: 0.34, palm: [0, 0, -1], far: [0.788, -0.34], elbow: [0.5, -0.5, 1], steps: [
    `${smithSet} Lie back with your feet flat on the floor, and hold the bar with an underhand grip, your palms facing your face.`,
    "Pull your shoulder blades back and down, and keep them there for the whole set. Turn the bar to unhook it.",
    "Lower the bar slowly to the lower part of your chest, keeping your elbows close to your body.",
    "Touch lightly, without bouncing. Press up until your arms are straight. Turn the bar back onto its hooks when you are done.",
    "This grip works the upper chest and the triceps, but it loads your wrists. Use a lighter weight than for a normal press. The rails make it safer than with a free bar.",
  ] });
  const smithFloorRest = { pelvis: { at: [0, 0.125, 0], pitch: -90 } };
  demos["apogee-smith-machine-floor-press"] = smithFlatPress({ rest: 0.7, far: [0.39, -0.4], body: { ...BENCH_BODY, ...smithFloorRest }, bench: [mat], view: { ...barView, centre: [0, 0.9, -0.2], height: 2.5 }, steps: [
    `Place a mat on the floor so that the bar comes down on the lower part of your chest. Try this with the empty bar first. Set the safety stops so that the bar stops just above your chest. Lie with your knees bent and your feet flat.`,
    "Pull your shoulder blades back and down, and keep them there. Hold the bar a little wider than your shoulders and turn it to unhook it.",
    "Lower the bar slowly, with your elbows at about 45 to 60 degrees from your body, until your upper arms rest on the floor. Pause for a moment, without relaxing.",
    "Press up until your arms are straight. Turn the bar back onto its hooks when you are done.",
    "The floor stops your elbows, which shortens the movement and keeps your shoulders from going too far back.",
  ] });
  demos["apogee-smith-machine-incline-press-low-incline"] = inclinePress({ angle: 15, smith: true, steps: [
    `${benchAngle(15)} ${smithSet} Lie back with your feet flat on the floor, and hold the bar a little wider than your shoulders.`,
    "Pull your shoulder blades back and down, and keep them there for the whole set. Turn the bar to unhook it.",
    "Lower the bar slowly to your upper chest, with your elbows at about 45 to 60 degrees from your body and under the bar. Touch lightly, without bouncing.",
    "Press up until your arms are straight, with your feet and shoulder blades staying put. Turn the bar back onto its hooks when you are done.",
    "A low incline loads the upper chest more than a flat bench, with less strain on your shoulders than a steep one.",
  ] });
  demos["apogee-smith-machine-high-incline-press"] = inclinePress({ angle: 45, smith: true, steps: [
    `${benchAngle(45)} ${smithSet} Lie back with your feet flat on the floor, and hold the bar a little wider than your shoulders.`,
    "Pull your shoulder blades back and down, and keep them there for the whole set. Turn the bar to unhook it.",
    "Lower the bar slowly to the top of your chest, close to your collarbones, with your elbows at about 45 to 60 degrees from your body.",
    "Press up until your arms are straight, with your feet and shoulder blades staying put. Turn the bar back onto its hooks when you are done.",
    "From about 45 degrees your shoulders do more of the work and your chest less: this is mostly a shoulder exercise.",
  ] });

  // ---- decline: the head low, the legs hooked in at the high end ----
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
  const DECLINE_BODY = { ...BENCH_BODY, pelvis: { at: [0, 0.78, 0], pitch: -110 }, foot: { at: [0.13, 0.64, 0.62], turn: 14 }, knee: [0.2, 1, 0.1] };
  const declineView = { yaw: -52, tilt: 14, centre: [0, 0.78, -0.1], width: 2.5, height: 2.0 };
  const declineWarning = "Use a spotter or safety bars: with your head low, a failed rep is harder to get out from under. Keep your thumbs around the bar.";
  demos["Wide-Grip_Decline_Barbell_Bench_Press"] = barbellPress({ x: 0.405, rest: 1.16, far: [0.8, -0.3], body: DECLINE_BODY, bench: declineBench, view: declineView, restElbow: [0.9, -0.25, 0.45], elbow: [0.35, -0.3, 1], warning: declineWarning, steps: [
    "Set the bench to a slight decline, about 15 to 30 degrees, and hook your legs in at the high end. Lie back with your eyes under the bar and hold it wider than your shoulders, no wider than the rings (about 81 cm apart).",
    blades,
    "Lower the bar slowly to the lower part of your chest, with your elbows at about 60 to 75 degrees from your body.",
    touch,
    "Press the bar up until your arms are straight, with your shoulder blades staying put.",
    "A steeper decline gives no more for your chest and makes the bar harder to control.",
  ] });
  // ---- dumbbells: each hand has its own path, so the grip can turn and the hands can differ ----
  const ANGLED = { rest: { bar: [-1, 0, 0.12], palm: [0.12, 0, 1] }, far: { bar: [-1, 0.05, 0.4], palm: [0.4, 0, 1] } };
  const NEUTRAL = { rest: { bar: [0, 0, 1], palm: [-1, 0, 0] }, far: { bar: [0, 0, 1], palm: [-1, 0, 0] } };
  const DB_FLAT = { rest: [0.215, 1.228, -0.5], far: [0.455, 0.86, -0.35] };
  const dbBody = (angle) => ({ ...inclineBody(angle), ...(angle === 0 ? { foot: { at: [0.23, 0.105, 0.4], turn: 14 } } : {}) });
  const dbPress = ({ angle = 0, grip = ANGLED, x = [0.215, 0.455], flat = DB_FLAT, body, bench, via, elbow = [0, -0.3, 1], restElbow = [0.9, -0.25, 0.45],
    one = false, steps, warning, time = { out: 1.9, back: 1.2 }, restY, farY, farZ, other, gear = dumbbell }) => {
    const r = angle / 30;
    const rest = [x[0], restY ?? flat.rest[1] + 0.267 * r, flat.rest[2] + 0.013 * r], far = [x[1], farY ?? flat.far[1] + 0.18 * r, farZ ?? flat.far[2] - 0.035 * r];
    const idle = { upright: undefined, hand: { at: [0.3, 0.42, -0.08], bar: [-1, 0, 0], palm: [0, -1, 0] }, elbow: [1, -0.6, 0], grip: 0.5, protract: 0 };
    return {
      rest: { ...(body ?? dbBody(angle)), hand: { at: rest, ...grip.rest, free: true }, upright: 1, elbow: restElbow, ...(one ? { other: { ...idle, ...(other ?? {}) } } : {}) },
      far: { protract: -16, hand: { at: far, ...grip.far }, elbow },
      ...(via === undefined ? {} : { via }),
      lowers: true,
      stance: "lying",
      effort,
      time,
      view: angle === 0 ? { yaw: -52, tilt: 16, centre: [0, 0.62, -0.12], width: 1.9, height: 1.75 } : { yaw: -52, tilt: 12, centre: [0, 0.78, -0.12], width: 1.9, height: 2.0 },
      equipment: [...(one ? gear.map((part) => ({ ...part, only: "l" })) : gear), ...(bench ?? (angle === 0 ? flatBench : inclineBench(angle)))],
      steps,
      ...(warning === undefined ? {} : { warning }),
    };
  };
  const dbSteps = (setup2, lower, press, extra) => [
    setup2,
    "Pull your shoulder blades back and down, and keep them there for the whole set.",
    lower,
    "Keep your forearms upright, so that each dumbbell stays over its elbow.",
    press,
    ...(extra === undefined ? [] : [extra]),
  ];
  const lowerDb = "Lower the dumbbells slowly until they are level with your chest and you feel a stretch across it. Keep your elbows at about 45 to 60 degrees from your body, not straight out.";
  const pressDb = "Press up and slightly in until your arms are straight, without knocking the dumbbells together.";
  demos["Dumbbell_Bench_Press_with_Neutral_Grip"] = dbPress({ grip: NEUTRAL, x: [0.25, 0.4], elbow: [0.5, -0.3, 1], steps: dbSteps(
    "Lie on a flat bench with your feet flat on the floor and a dumbbell in each hand, held over your shoulders with your palms facing each other.",
    "Lower the dumbbells slowly until they are level with your chest and you feel a stretch across it. Keep your elbows at about 30 to 45 degrees from your body.",
    "Press straight up until your arms are straight, keeping your palms facing each other.",
    "The neutral grip is easier on your shoulders than a straight bar, and keeps your elbows tucked, so the triceps work more.") });
  demos["Hammer_Grip_Incline_DB_Bench_Press"] = dbPress({ angle: 30, grip: NEUTRAL, x: [0.25, 0.4], elbow: [0.5, -0.3, 1], steps: dbSteps(
    "Set the bench to about 30 degrees. Lie back with your feet flat on the floor and hold the dumbbells over your shoulders with your palms facing each other.",
    "Lower the dumbbells slowly until they are level with your upper chest and you feel a stretch across it. Keep your elbows at about 30 to 45 degrees from your body.",
    "Press straight up until your arms are straight, keeping your palms facing each other.",
    "Don't set the bench much steeper than 30 degrees: from about 45 degrees your shoulders do more of the work and your chest less.") });
  demos["Incline_Dumbbell_Bench_With_Palms_Facing_In"] = dbPress({ angle: 30, grip: NEUTRAL, x: [0.25, 0.5], elbow: [1, -0.2, 1], steps: dbSteps(
    "Set the bench to about 30 degrees. Lie back with your feet flat on the floor and hold the dumbbells over your shoulders with your palms facing each other.",
    "Lower the dumbbells slowly until they are level with your upper chest, with your elbows out to the sides, at about 60 to 75 degrees from your body.",
    "Press up until your arms are straight, keeping your palms facing each other.",
    "With the elbows out the upper chest works more, but your shoulders take more strain. Use a lighter weight, and don't let the elbows go below the line of your back.") });
  demos["apogee-incline-dumbbell-bench-press-low-incline"] = dbPress({ angle: 15, steps: dbSteps(
    "Set the bench to about 15 degrees. Lie back with your feet flat on the floor and hold the dumbbells over your shoulders.",
    "Lower the dumbbells slowly until they are level with your chest and you feel a stretch across it. Keep your elbows at about 45 to 60 degrees from your body.",
    pressDb,
    "A low incline loads the upper chest more than a flat bench, with less strain on your shoulders than a steep one.") });
  demos["apogee-high-incline-dumbbell-press"] = dbPress({ angle: 45, restY: 1.56, steps: dbSteps(
    "Set the bench to about 45 degrees. Lie back with your feet flat on the floor and hold the dumbbells over your shoulders.",
    "Lower the dumbbells slowly until they are level with the top of your chest, close to your collarbones. Keep your elbows at about 45 to 60 degrees from your body.",
    pressDb,
    "From about 45 degrees your shoulders do more of the work and your chest less: this is mostly a shoulder exercise.") });
  demos["Close-Grip_Dumbbell_Press"] = dbPress({ grip: NEUTRAL, x: [0.1, 0.2], restY: 1.2, farZ: -0.38, elbow: [0.4, -0.3, 1], steps: dbSteps(
    "Lie on a flat bench with your feet flat on the floor and a dumbbell in each hand over your chest, with your palms facing each other and the dumbbells touching.",
    "Lower the dumbbells slowly to your lower chest, keeping them together and your elbows close to your body.",
    "Press straight up until your arms are straight, keeping the dumbbells together.",
    "Pressing the dumbbells together keeps your chest tense and puts more of the work on your triceps.") });
  demos["apogee-incline-squeeze-press"] = dbPress({ angle: 30, grip: NEUTRAL, x: [0.1, 0.2], restY: 1.47, farZ: -0.41, elbow: [0.4, -0.3, 1], steps: dbSteps(
    "Set the bench to about 30 degrees. Lie back with your feet flat on the floor and hold the dumbbells together over your chest, with your palms facing each other.",
    "Lower the dumbbells slowly to your upper chest, keeping them pressed together and your elbows close to your body.",
    "Press straight up until your arms are straight, squeezing the dumbbells together the whole time.",
    "The squeeze keeps your chest tense all the way. The weight can be light: it feels heavier than it is.") });
  demos["One_Arm_Dumbbell_Bench_Press"] = dbPress({ one: true, x: [0.215, 0.4], steps: dbSteps(
    "Lie on a flat bench with your feet flat on the floor and a dumbbell in one hand over your shoulder. Rest your other hand on your hip.",
    "Lower the dumbbell slowly until it is level with your chest and you feel a stretch across it. Keep your elbow at about 45 to 60 degrees from your body.",
    "Press up until your arm is straight. Don't let your body twist or slide: keep your middle tight and your feet on the floor.",
    "Finish one side before you swap. The twist you resist is part of the work.") });
  demos["apogee-one-arm-incline-dumbbell-bench-press"] = dbPress({ one: true, angle: 30, x: [0.215, 0.4], steps: dbSteps(
    "Set the bench to about 30 degrees. Lie back with your feet flat on the floor and a dumbbell in one hand over your shoulder. Rest your other hand on your hip.",
    "Lower the dumbbell slowly until it is level with your upper chest and you feel a stretch across it. Keep your elbow at about 45 to 60 degrees from your body.",
    "Press up until your arm is straight. Don't let your body twist or slide: keep your middle tight and your feet on the floor.",
    "Finish one side before you swap.") });
  // decline dumbbell presses
  const declineFlat = { rest: [0.215, 1.19, -0.426], far: [0.455, 0.8, -0.3] };
  const declineDb = (o) => dbPress({ flat: declineFlat, body: DECLINE_BODY, bench: declineBench, warning: declineWarning, ...o,
    });
  const declineSetup = "Set the bench to a slight decline, about 15 to 30 degrees, and hook your legs in at the high end. Lie back with a dumbbell in each hand, held over your shoulders";
  demos["Decline_Dumbbell_Bench_Press"] = { ...declineDb({ steps: dbSteps(`${declineSetup}.`, "Lower the dumbbells slowly until they are level with the lower part of your chest. Keep your elbows at about 45 to 65 degrees from your body.", pressDb,
    "A steeper decline gives no more for your chest and makes the weights harder to control.") }),
    view: declineView };
  demos["apogee-decline-dumbbell-press-neutral-grip"] = { ...declineDb({ grip: NEUTRAL, x: [0.25, 0.4], elbow: [0.5, -0.3, 1], steps: dbSteps(`${declineSetup}, with your palms facing each other.`,
    "Lower the dumbbells slowly until they are level with the lower part of your chest. Keep your elbows at about 30 to 45 degrees from your body.",
    "Press straight up until your arms are straight, keeping your palms facing each other.", "The neutral grip is easier on your shoulders than a straight bar.") }),
    view: declineView };
  // ---- alternating: one arm goes up while the other comes down ----
  const alternating = ({ rest, far, body, bench, equipment, steps, view, restElbow = [0.9, -0.25, 0.45], elbow = [0, -0.3, 1] }) => {
    const bottom = { at: far, ...ANGLED.far }, top = { at: [rest[0], rest[1] - 0.03, rest[2]], ...ANGLED.rest, free: true };
    return {
      rest: { ...body, protract: -12, hand: top, upright: 1, elbow: restElbow, other: { hand: { ...bottom, free: true }, elbow, upright: 1 } },
      far: { hand: bottom, elbow, other: { hand: top, elbow: restElbow } },
      via: [0.05, 0, 0], lowers: true, stance: "lying", effort, time: { out: 2.0, back: 2.0 }, view, equipment: [...equipment, ...bench], steps,
    };
  };
  demos["apogee-alternating-dumbbell-bench-press"] = alternating({ rest: DB_FLAT.rest, far: DB_FLAT.far, body: BENCH_BODY, bench: flatBench, equipment: dumbbell,
    view: { yaw: -52, tilt: 16, centre: [0, 0.62, -0.12], width: 1.9, height: 1.75 }, steps: [
      "Lie on a flat bench with your feet flat on the floor and a dumbbell in each hand, held over your shoulders.",
      "Pull your shoulder blades back and down, and keep them there for the whole set.",
      "Lower one dumbbell slowly until it is level with your chest, while the other stays up. Keep your elbow at about 45 to 60 degrees from your body.",
      "As the first one goes up and passes the second, start to lower the second.",
      "Keep your body still: the arm that is up has to stop you from rolling to the side. Each arm works on its own.",
    ] });

  // ---- kettlebells: a weight with a handle, pressed lying on the floor or on a bench ----
  const kettlebell = [
    { shape: "tube", radius: 0.014, length: 0.13, on: "hand", colour: "steel" },
    { shape: "tube", radius: 0.085, length: 0.12, on: "hand", colour: "iron" },
  ];
  const kbFlat = { rest: [0.215, 0.728, -0.5], far: [0.455, 0.41, -0.35] };
  const kbFloor = (o) => ({ ...dbPress({ flat: kbFlat, body: FLOOR_BODY, bench: [mat], grip: NEUTRAL, x: [0.22, 0.4], elbow: [0.5, -0.3, 1], one: true, ...o, other: { hand: { at: [0.35, 0.02, -0.25], bar: [-1, 0, 0], palm: [0, -1, 0] }, elbow: [1, -0.5, 0], grip: 0, ...(o.other ?? {}) } }), view: floorView });
  const kbOne = (part) => ({ ...part, only: "l" });
  const kbBody = (d, equipment = kettlebell.map(kbOne)) => ({ ...d, equipment: [...equipment, mat, ...d.equipment.filter((e) => e.colour === "pad" || e.colour === "frame")].filter((e, i, all) => all.indexOf(e) === i) });
  void kbBody;
  const kbFloorSteps = (leg) => [
    `Lie on the floor with a kettlebell in one hand, held by its handle over your shoulder, with your palm facing in. ${leg}`,
    "Pull your shoulder blades back and down, and keep them there for the whole set. Rest your other hand on the floor beside you.",
    "Lower the kettlebell slowly, with your elbow at about 30 to 45 degrees from your body, until your upper arm rests on the floor. Pause for a moment, without relaxing.",
    "Keep your forearm upright and your wrist straight, so that the kettlebell stays over your elbow.",
    "Press up until your arm is straight. The floor stops your elbow, which shortens the movement and keeps your shoulder from going too far back.",
    "Finish one side before you swap.",
  ];
  const kbFloorDemo = (o, leg) => {
    const d = kbFloor({ steps: kbFloorSteps(leg), ...o });
    return { ...d, equipment: [...kettlebell.map(kbOne), mat] };
  };
  demos["One-Arm_Kettlebell_Floor_Press"] = kbFloorDemo({}, "Bend your knees and put your feet flat on the floor.");
  demos["Leg-Over_Floor_Press"] = kbFloorDemo({ other: { foot: { at: [-0.4, 0.105, 0.45], turn: 0 }, knee: [-0.2, 1, 0.3] } },
    "Bend the knee on the same side as the kettlebell and put that foot flat on the floor. Cross your other leg over your body and let that foot rest on the floor on the far side.");
  demos["apogee-kettlebell-bench-press"] = { ...dbPress({ grip: NEUTRAL, x: [0.25, 0.4], elbow: [0.5, -0.3, 1], steps: dbSteps(
    "Lie on a flat bench with your feet flat on the floor and a kettlebell in each hand, held by the handles over your shoulders, with your palms facing each other.",
    "Lower the kettlebells slowly until they are level with your chest. Keep your elbows at about 30 to 45 degrees from your body.",
    "Press straight up until your arms are straight, without knocking the kettlebells together.",
    "The weight sits further from your hand than a dumbbell's, so your wrists and forearms work to keep it steady. Use a lighter weight than for dumbbells.") }),
    equipment: [...kettlebell, ...flatBench] };
  demos["Alternating_Floor_Press"] = { ...alternating({ rest: kbFlat.rest, far: kbFlat.far, body: FLOOR_BODY, bench: [mat], equipment: kettlebell, view: floorView, steps: [
    "Lie on the floor with your knees bent and your feet flat, and a kettlebell in each hand, held by the handles over your shoulders.",
    "Pull your shoulder blades back and down, and keep them there for the whole set.",
    "Lower one kettlebell slowly, with your elbow at about 45 to 60 degrees from your body, until your upper arm rests on the floor, while the other stays up.",
    "As the first one goes up and passes the second, start to lower the second.",
    "Keep your body still: the arm that is up has to stop you from rolling to the side.",
  ] }) };
  // ---- cables: two towers, the hands press away from them ----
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
  const oneTower = ({ pulley, z = 0 }) => [
    { shape: "box", size: [0.1, 2.3, 0.14], at: [0.94, 1.15, z], colour: "frame" },
    { shape: "box", size: [0.12, 0.05, 0.3], at: [0.94, 0.025, z], colour: "frame" },
    { shape: "box", size: [0.16, 0.7, 0.1], at: [0.94, 0.45, z + 0.04], colour: "iron" },
    { shape: "tube", radius: 0.045, length: 0.05, at: [0.88, pulley, z], turn: 90, colour: "steel" },
    { shape: "cable", radius: 0.006, from: [0.88, pulley, z], on: "hands", side: 1, colour: "steel" },
    { shape: "tube", radius: 0.014, length: 0.12, on: "hand", colour: "steel" },
  ];
  const cableStand = {
    pelvis: { at: [0, 0.99, -0.1], pitch: 12 }, spine: 0, chest: 0, neck: -6, head: -3, shrug: 0, protract: -2,
    foot: { at: [0.12, 0.105, 0.1], turn: 8 }, knee: [0.1, 0.4, 1],
    other: { foot: { at: [0.12, 0.105, -0.22], turn: 12 }, knee: [0.1, 0.4, 1] },
  };
  const CABLE_GRIP = { bar: [0, 1, 0], palm: [-1, 0, 0] };
  // standing, pressing forward from the chest; `rest` the hands at the chest, `far` the arms out
  const standingPress = ({ rest, far, pulley, z = -0.9, one = false, elbow = [0.8, -0.3, -1], farElbow, steps, towers, body = cableStand, view, hip }) => ({
    rest: { ...body, hand: { at: rest, ...CABLE_GRIP, free: true }, elbow, ...(one ? { other: { ...body.other, hand: { at: hip ?? [0.3, 1.0, -0.05], bar: [-1, 0, 0], palm: [0, -1, 0] }, elbow: [1, -0.6, 0], grip: 0.5 } } : {}) },
    far: { hand: { at: far, ...CABLE_GRIP, free: true }, ...(farElbow === undefined ? {} : { elbow: farElbow }) },
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, -0.006, 0.012], pitch: 1 }, chest: -1, neck: 1, head: 2, shrug: 2 },
    lowers: false,
    time: { out: 1.3, back: 1.9 },
    view: view ?? { yaw: -45, tilt: 8, centre: [0, 1.1, 0.0], width: 2.6, height: 2.6 },
    equipment: towers ?? (one ? oneTower({ pulley, z }) : crossTowers({ pulley, z })),
    steps,
  });
  const PRESS_OUT = [0.13, 1.42, 0.62];
  demos["Standing_Cable_Chest_Press"] = standingPress({ rest: [0.4, 1.4, 0.2], far: PRESS_OUT, pulley: 1.5, steps: [
    "Set both pulleys at about chest height and stand with your back to the machine, a handle in each hand and one foot a little ahead of the other. Lean forward slightly.",
    "Start with your hands beside your chest, your elbows back and a little out, and your shoulder blades pulled back and down.",
    "Press the handles forward until your arms are straight and your hands meet in front of your chest, without letting your shoulders roll forward.",
    "Let your hands come back slowly until you feel a stretch across your chest.",
    "Keep your ribs down and your hips still. If you have to rock to move the weight, it is too heavy.",
  ] });
  demos["apogee-one-arm-cable-chest-press"] = standingPress({ rest: [0.4, 1.4, 0.2], far: [0.2, 1.42, 0.62], pulley: 1.5, one: true, steps: [
    "Set one pulley at about chest height and stand with your back to it, a handle in one hand, and one foot a little ahead of the other. Rest your other hand on your hip.",
    "Start with your hand beside your chest, your elbow back and a little out, and your shoulder blade pulled back and down.",
    "Press the handle forward until your arm is straight, without letting your shoulder roll forward.",
    "Let it come back slowly until you feel a stretch across your chest.",
    "The cable pulls you round to one side: don't let your trunk or hips turn. Finish one side before you swap.",
  ] });
  demos["apogee-band-chest-press"] = standingPress({ rest: [0.4, 1.4, 0.2], far: PRESS_OUT, pulley: 1.5, towers: [
    ...[1, -1].map((side) => ({ shape: "cable", radius: 0.01, from: [side * 0.3, 1.45, -0.22], side, on: "hands", colour: "strap" })),
    { shape: "tube", radius: 0.014, length: 0.12, on: "hand", colour: "steel" },
  ], steps: [
    "Put a long band behind your back, across your shoulder blades, and hold an end in each hand. Stand with one foot a little ahead of the other and lean forward slightly.",
    "Start with your hands beside your chest, your elbows back and a little out.",
    "Press your hands forward until your arms are straight, without letting your shoulders roll forward. The band pulls harder the further you go.",
    "Let your hands come back slowly until you feel a stretch across your chest.",
    "Step further from the anchor or use a thicker band to make it harder. Check the band for tears before each set.",
  ], view: { yaw: -45, tilt: 8, centre: [0, 1.1, 0.1], width: 2.0, height: 2.2 } });
  demos["apogee-low-to-high-cable-press"] = standingPress({ rest: [0.4, 1.25, 0.2], far: [0.13, 1.55, 0.58], pulley: 0.25, z: -0.5, farElbow: [0.8, -0.8, 0.2], steps: [
    "Set both pulleys low, and stand with your back to the machine, a handle in each hand and one foot a little ahead of the other. Lean forward slightly.",
    "Start with your hands beside your lower chest, your elbows back and a little out.",
    "Press the handles forward and up, in a line towards the height of your collarbones, until your arms are straight and your hands meet.",
    "Let your hands come back down and apart slowly until you feel a stretch across your chest.",
    "The upward path brings in the upper chest. Keep your shoulders down: don't shrug the weight up.",
  ] });

  // ---- seated and lying cable presses ----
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
  demos["Cable_Chest_Press"] = {
    rest: { ...SEAT_REST, hand: { at: [0.25, 0.98, 0.53], ...CABLE_GRIP, free: true }, elbow: [0.9, -0.6, -0.2] },
    far: { protract: -16, hand: { at: [0.39, 0.97, 0.0], ...CABLE_GRIP }, elbow: [0.9, -0.9, -0.3] },
    stance: "seated", rides: true,
    effort: { chest: -1, neck: 1, head: 2, shrug: 3 },
    lowers: true,
    time: { out: 1.9, back: 1.2 },
    view: { yaw: -45, tilt: 10, centre: [0, 1.0, -0.1], width: 2.6, height: 2.5 },
    equipment: [...pressSeat, ...crossTowers({ pulley: 1.0, z: -0.8 })],
    steps: [
      "Set both pulleys at about chest height, behind the seat. Sit with your back against the pad, a handle in each hand and your feet flat on the floor.",
      "Pull your shoulder blades back and down against the pad, and keep them there for the whole set.",
      "Press the handles forward until your arms are straight and your hands meet in front of your chest, without letting your shoulders roll forward.",
      "Let them come back slowly until your hands are beside your chest and you feel a stretch across it.",
      "Keep your elbows a little below your hands, at about 45 to 60 degrees from your body, and your wrists straight.",
    ],
  };
  const lyingCable = (o) => ({ ...dbPress({ ...o, gear: [{ shape: "tube", radius: 0.014, length: 0.12, on: "hand", colour: "steel" }] }),
    equipment: [{ shape: "tube", radius: 0.014, length: 0.12, on: "hand", colour: "steel" }, ...crossTowers({ pulley: 0.25, z: -1.3 }).filter((e) => e.shape !== "tube" || e.on !== "hand"),
      ...(o.bench ?? (o.angle ? inclineBench(o.angle) : flatBench))] });
  demos["apogee-flat-bench-cable-press"] = lyingCable({ grip: NEUTRAL, x: [0.25, 0.4], elbow: [0.5, -0.3, 1], steps: dbSteps(
    "Set both pulleys at the bottom of the towers, behind the head of a flat bench. Lie on the bench with your feet flat on the floor, a handle in each hand, and your hands over your shoulders.",
    "Lower the handles slowly until they are level with your chest and you feel a stretch across it. Keep your elbows at about 30 to 45 degrees from your body.",
    "Press up until your arms are straight and your hands meet over your chest.",
    "The cable keeps pulling at the top of the movement, where a dumbbell gets easy.") });
  demos["Incline_Cable_Chest_Press"] = lyingCable({ angle: 30, grip: NEUTRAL, x: [0.25, 0.4], elbow: [0.5, -0.3, 1], steps: dbSteps(
    "Set both pulleys at the bottom of the towers, behind the head of a bench set to about 30 degrees. Lie back with your feet flat on the floor and a handle in each hand over your shoulders.",
    "Lower the handles slowly until they are level with your upper chest and you feel a stretch across it. Keep your elbows at about 30 to 45 degrees from your body.",
    "Press up until your arms are straight and your hands meet.",
    "Don't set the bench much steeper than 30 degrees: from about 45 degrees your shoulders do more of the work and your chest less.") });
  demos["apogee-decline-cable-press"] = { ...lyingCable({ flat: declineFlat, body: DECLINE_BODY, bench: declineBench, grip: NEUTRAL, x: [0.25, 0.4], elbow: [0.5, -0.3, 1], steps: dbSteps(
    "Set both pulleys at the bottom of the towers, behind the head of a decline bench of about 15 to 30 degrees. Hook your legs in at the high end, with a handle in each hand over your shoulders.",
    "Lower the handles slowly until they are level with the lower part of your chest. Keep your elbows at about 30 to 45 degrees from your body.",
    "Press up until your arms are straight and your hands meet over your chest.",
    "A steeper decline gives no more for your chest.") }), view: declineView };
  // ---- machines: seated presses on a pad ----
  const machineArms = ({ x, y, z, pivot, one }) => {
    const arms = [
      { shape: "tube", radius: 0.025, ends: [[x + 0.09, 0, pivot], [x + 0.09, y, z]], on: "lever", pivot: [0, pivot], colour: "frame" },
      { shape: "tube", radius: 0.016, ends: [[x + 0.015, y, z], [x + 0.09, y, z]], on: "lever", pivot: [0, pivot], colour: "steel" },
    ];
    const mirrored = arms.map((part) => ({ ...part, ends: part.ends.map(([a, b, c]) => [-a, b, c]) }));
    return [...arms, ...(one ? [] : mirrored), { shape: "box", size: [0.5, 1.3, 0.3], at: [0, 0.7, -0.78], colour: "frame" }];
  };
  const MACHINE_ELBOW = { rest: [0.9, -0.6, -0.2], far: [0.9, -0.9, -0.3] };
  const machinePress = ({ x = 0.38, grip = { bar: [-1, 0, 0], palm: [0, 0, 1] }, restElbow = MACHINE_ELBOW.rest, elbow = MACHINE_ELBOW.far, one = false, steps, y = 0.9777 }) => ({
    rest: { ...SEAT_REST, hand: { at: [x, y, 0.5], ...grip, free: true }, elbow: restElbow,
      ...(one ? { other: { hand: { at: [0.25, 0.62, 0.12], bar: [-1, 0, 0], palm: [0, -1, 0] }, elbow: [1, -0.6, 0], grip: 0.5, protract: 0 } } : {}) },
    far: { protract: -16, hand: { at: [x, y, 0.08], ...grip }, elbow },
    arc: { hand: [x, 0, 0.29] },
    stance: "seated",
    effort: { chest: -1, neck: 1, head: 2, shrug: 3 },
    lowers: true,
    time: { out: 1.9, back: 1.2 },
    view: { yaw: -58, tilt: 10, centre: [0, 0.95, 0.0], width: 2.3, height: 2.2 },
    equipment: [...pressSeat, ...machineArms({ x, y, z: 0.5, pivot: 0.29, one })],
    steps,
  });
  const machineSetup = "Set the seat so that the handles are level with the middle of your chest. Sit with your back against the pad and your feet flat on the floor.";
  const machineBlades = "Pull your shoulder blades back and down against the pad, and keep them there for the whole set.";
  const machineBack = "Let them come back slowly until your hands are beside your chest and you feel a stretch across it.";
  const machineSteps = (press, last) => [machineSetup, machineBlades, press, machineBack, last];
  demos["apogee-vertical-chest-press-machine"] = machinePress({ x: 0.3, grip: { bar: [0, 1, 0], palm: [-1, 0, 0] }, restElbow: [0.7, -0.6, -0.2], elbow: [0.7, -0.9, -0.3], steps: machineSteps(
    "Press the handles forward until your arms are straight, keeping your palms facing each other, without letting your shoulders roll forward.",
    "The handles are upright, so your palms face each other the whole way. This is easier on the shoulders than a straight bar, and keeps your elbows at about 30 to 45 degrees from your body.") });
  demos["apogee-iso-lateral-wide-chest-press"] = machinePress({ x: 0.5, restElbow: [1, -0.5, -0.2], elbow: [1, -0.5, -0.3], steps: machineSteps(
    "Press the handles forward until your arms are straight, without letting your shoulders roll forward. Each arm works on its own.",
    "The wide handles put your elbows at about 60 to 75 degrees from your body, which works the chest a bit more and loads your shoulders more. Don't let the stronger arm do more of the work.") });
  demos["apogee-close-grip-machine-press"] = machinePress({ x: 0.24, restElbow: [0.5, -0.6, -0.2], elbow: [0.5, -0.9, -0.3], steps: machineSteps(
    "Press the handles forward until your arms are straight, keeping your elbows close to your body, at about 30 to 45 degrees.",
    "The narrow grip puts more of the work on your triceps. Keep your wrists straight.") });
  demos["apogee-one-arm-machine-chest-press"] = machinePress({ one: true, steps: [
    machineSetup, "Rest your free hand on your lap. " + machineBlades,
    "Press the handle forward until your arm is straight, without letting your shoulder roll forward or your trunk turn.",
    "Let it come back slowly until your hand is beside your chest and you feel a stretch across it.",
    "Keep your elbow a little below your hand, at about 45 to 60 degrees from your body. Finish one side before you swap.",
  ] });
  // plate-loaded: the levers hang from an overhead pivot, so the hands go forward and down
  const plateDecline = (o) => ({
    rest: { ...SEAT_REST, hand: { at: [0.38, 1.0, 0.55], bar: [-1, 0, 0], palm: [0, 0, 1], free: true }, elbow: [0.9, -0.6, -0.2] },
    far: { protract: -16, hand: { at: [0.38, 0.895, 0.061], bar: [-1, 0, 0], palm: [0, 0, 1] }, elbow: [0.9, -0.9, -0.3] },
    arc: { hand: [0.4, 1.86, 0.11] },
    lowers: true,
    stance: "seated",
    effort: { chest: -1, neck: 1, head: 2, shrug: 3 },
    time: { out: 1.9, back: 1.2 },
    view: { yaw: -58, tilt: 10, centre: [0, 1.0, 0.0], width: 2.4, height: 2.6 },
    equipment: [
      ...levers({ pivot: [1.86, 0.11], hand: [0.38, 1.0, 0.55], grip: "level", plates: [-1.0, -0.6] }),
      ...pressSeat,
      { shape: "box", size: [0.07, 1.9, 0.07], at: [0, 0.95, -0.4], colour: "frame" },
      { shape: "box", size: [1.0, 0.07, 0.07], at: [0, 1.88, 0.11], colour: "frame" },
      { shape: "box", size: [0.07, 0.07, 0.55], at: [0, 1.88, -0.14], colour: "frame" },
    ],
    steps: [
      "Set the seat so that the handles are level with your lower chest. Sit with your back against the pad and your feet flat on the floor.",
      machineBlades,
      "Press the handles forward and down until your arms are straight, without letting your shoulders roll forward.",
      "Let them come back slowly until they are beside your lower chest and you feel a stretch across it.",
      "Keep your elbows a little below your hands, at about 45 to 60 degrees from your body, and your wrists straight.",
      o,
    ],
  });
  demos["Leverage_Decline_Chest_Press"] = plateDecline("Each arm works on its own, so don't let the stronger one do more of the work. Machines differ a little in the angle of the handles: follow the path that yours gives you.");
  demos["apogee-machine-decline-chest-press"] = plateDecline("A decline path loads the lower chest. Machines differ in the angle of the handles: follow the path that yours gives you.");
  // incline: the same machine as the plate-loaded incline press
  const inclineMachine = {
    rest: { ...SEAT_REST, pelvis: { at: [0, 0.63, -0.05], pitch: -35 }, spine: -4, chest: -4, neck: 6, head: 4, shrug: -4, protract: -8,
      hand: { at: [0.4, 1.49, 0.053], bar: [-1, 0, 0], palm: [0, -0.45, 0.89], free: true }, elbow: [0.9, -0.6, 0],
      foot: { at: [0.21, 0.105, 0.38], turn: 14 }, knee: [0.2, 1, 0.3] },
    far: { protract: -16, hand: { at: [0.4, 1.08, -0.16], bar: [-1, 0, 0], palm: [0, -0.45, 0.89] }, elbow: [0.9, -0.9, 0] },
    arc: { hand: [0.4, 1.75, -0.95] },
    lowers: true,
    stance: "lying",
    effort,
    time: { out: 1.9, back: 1.2 },
    view: { yaw: -58, tilt: 10, centre: [0, 0.92, -0.25], width: 2.3, height: 2.3 },
    equipment: [
      ...levers({ pivot: [1.75, -0.95], hand: [0.4, 1.49, 0.053], grip: "level", plates: [-0.1, 0.4] }),
      { shape: "box", size: [0.34, 0.07, 0.36], at: [0, 0.463, 0.05], colour: "pad" },
      { shape: "box", size: [0.3, 0.07, 0.94], at: [0, 0.87, -0.47], pitch: 55, colour: "pad" },
      { shape: "box", size: [0.07, 0.42, 0.07], at: [0, 0.22, 0.05], colour: "frame" },
      { shape: "box", size: [0.07, 0.05, 1.15], at: [0, 0.025, -0.43], colour: "frame" },
      { shape: "tube", radius: 0.03, ends: [[0, 0.95, -0.6], [0, 0.95, -0.95]], colour: "frame" },
      { shape: "box", size: [0.07, 1.75, 0.07], at: [0, 0.875, -0.98], colour: "frame" },
      { shape: "box", size: [1.0, 0.07, 0.07], at: [0, 1.75, -0.98], colour: "frame" },
      { shape: "box", size: [0.9, 0.05, 0.08], at: [0, 0.025, -0.98], colour: "frame" },
      { shape: "box", size: [0.5, 0.05, 0.08], at: [0, 0.025, 0.12], colour: "frame" },
    ],
    steps: [
      "Set the seat so that the handles are level with your upper chest. Sit with your back against the pad and your feet flat on the floor.",
      machineBlades,
      "Press the handles up and forward until your arms are straight, without letting your shoulders roll forward.",
      "Let them come back slowly until they are beside your upper chest and you feel a stretch across it.",
      "Keep your elbows a little below your hands, at about 45 to 60 degrees from your body, and your wrists straight.",
      "Machines differ a little in the angle of the seat and the handles. Follow the path that yours gives you.",
    ],
  };
  demos["apogee-machine-incline-chest-press"] = inclineMachine;
  // standing: the arms come from posts behind you, and your legs and middle hold you steady
  demos["apogee-standing-chest-press-machine"] = {
    rest: { ...cableStand, hand: { at: [0.4, 1.4, 0.2], bar: [-1, 0, 0], palm: [0, 0, 1], free: true }, elbow: [0.8, -0.3, -1] },
    far: { hand: { at: [0.18, 1.42, 0.62], bar: [-1, 0, 0], palm: [0, 0, 1], free: true } },
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, -0.006, 0.012], pitch: 1 }, chest: -1, neck: 1, head: 2, shrug: 2 },
    lowers: false,
    time: { out: 1.3, back: 1.9 },
    view: { yaw: -45, tilt: 8, centre: [0, 1.1, -0.1], width: 2.4, height: 2.6 },
    equipment: [
      ...both({ shape: "box", size: [0.08, 2.0, 0.1], at: [0.55, 1.0, -0.55], colour: "frame" }),
      ...both({ shape: "box", size: [0.12, 0.05, 0.9], at: [0.55, 0.025, -0.2], colour: "frame" }),
      { shape: "box", size: [1.18, 0.08, 0.1], at: [0, 2.0, -0.55], colour: "frame" },
      ...[1, -1].map((side) => ({ shape: "cable", radius: 0.02, from: [side * 0.55, 1.45, -0.5], side, on: "hands", colour: "frame" })),
      { shape: "tube", radius: 0.015, length: 0.12, on: "hand", colour: "steel" },
    ],
    steps: [
      "Stand in front of the machine with one foot a little ahead of the other, and a handle in each hand beside your chest. Lean forward slightly.",
      "Start with your elbows back and a little out, and your shoulder blades pulled back and down.",
      "Press the handles forward until your arms are straight, without letting your shoulders roll forward.",
      "Let them come back slowly until you feel a stretch across your chest.",
      "Keep your ribs down and your hips still. Machines differ in the path of the handles: follow the one that yours gives you.",
    ],
  };
  // ---- push-ups: the body is a plank turning about the toes; the table holds where the pelvis goes for each hand and foot height ----
  // (found by solving the body for straight arms at the top and the same hands at the bottom; `ay` is the ankle's height)
  const PU = {
    floor: { ay: 0.242, hz: 0.518, rest: [0.454, 0.026, 70.07], far: [0.273, 0.05, 85.1] },
    feetBench: { ay: 0.742, hz: 0.56, rest: [0.666, 0.047, 94.0], far: [0.487, 0.015, 109.04] },
    feetBall: { ay: 0.7, hz: 0.563, rest: [0.648, 0.049, 92.0], far: [0.468, 0.021, 107.04] },
    hands50: { ay: 0.242, hz: 0.27, rest: [0.748, -0.101, 43.47], far: [0.587, -0.016, 58.5] },
    hands35: { ay: 0.242, hz: 0.372, rest: [0.658, -0.048, 52.11], far: [0.488, 0.017, 67.14] },
    hands70: { ay: 0.242, hz: 0.077, rest: [0.875, -0.2, 30.17], far: [0.731, -0.089, 45.2] },
    hands10: { ay: 0.242, hz: 0.487, rest: [0.512, 0.01, 65.08], far: [0.334, 0.046, 80.11] },
    floor55: { ay: 0.242, hz: 0.533, rest: [0.418, 0.034, 73.06], far: [0.237, 0.051, 88.09] },
    floor15: { ay: 0.242, hz: 0.514, rest: [0.462, 0.024, 69.4], far: [0.281, 0.05, 84.43] },
    hands50w: { ay: 0.242, hz: 0.315, rest: [0.711, -0.077, 47.12], far: [0.546, -0.001, 62.15] },
    hands40: { ay: 0.242, hz: 0.339, rest: [0.69, -0.065, 49.12], far: [0.523, 0.007, 64.15] },
  };
  const puMat = { shape: "box", size: [1.5, 0.02, 2.6], at: [0, 0.01, -0.15], colour: "pad" };
  const riser = (h, hz, width = 1.0) => [
    { shape: "box", size: [width, 0.07, 0.34], at: [0, h - 0.015, hz], colour: "pad" },
    ...[width / 2 - 0.06, -(width / 2 - 0.06)].map((x) => ({ shape: "box", size: [0.06, h - 0.05, 0.28], at: [x, (h - 0.05) / 2, hz], colour: "frame" })),
  ];
  const footBench = (ay) => [
    { shape: "box", size: [0.3, 0.07, 0.8], at: [0, ay - 0.242 - 0.035 + 0.02, -1.0], colour: "pad" },
    ...[-0.7, -1.3].map((z) => ({ shape: "box", size: [0.06, ay - 0.242 - 0.055, 0.06], at: [0, (ay - 0.242 - 0.055) / 2, z], colour: "frame" })),
  ];
  const pushUp = ({ table = "floor", x = 0.4, elbow = [1, 0.3, -0.2], restElbow = [0.6, 0.3, -1], extra = [], deeper = 0, grip = 0, hand = { bar: [-1, 0, 0], palm: [0, -1, 0] }, steps, warning, time = { out: 1.8, back: 1.2 }, view, equipment }) => {
    const t = PU[table], h = table.startsWith("hands") ? parseInt(table.slice(5), 10) / 100 : 0;
    const [ry, rz, rp] = t.rest, [fy, fz, fp] = t.far;
    return {
      rest: { pelvis: { at: [0, ry, rz], pitch: rp }, spine: 0, chest: 0, neck: -6, head: -4, shrug: 0, protract: 10, grip,
        hand: { at: [x, h + 0.021, t.hz], ...hand }, upright: -1, elbow: restElbow,
        foot: { at: [0.133, t.ay, -0.873], pitch: 60 }, knee: [0, -1, 0.2] },
      far: { pelvis: { at: [0, t.ay + (fy - t.ay) * Math.cos(deeper * Math.PI / 180) - (fz + 0.873) * Math.sin(deeper * Math.PI / 180), -0.873 + (fy - t.ay) * Math.sin(deeper * Math.PI / 180) + (fz + 0.873) * Math.cos(deeper * Math.PI / 180)], pitch: fp + deeper }, protract: -4, elbow },
      arc: { pelvis: [0, t.ay, -0.873] },
      lowers: true,
      stance: "plank",
      effort: { spine: -3, chest: -2, neck: 4, head: 4 },
      time,
      view: view ?? { yaw: -75, tilt: 10, centre: [0, 0.5, -0.15], width: 2.7, height: 1.5 },
      equipment: equipment ?? [puMat, ...extra],
      steps,
      ...(warning === undefined ? {} : { warning }),
    };
  };
  const puLine = "Make a straight line from your head to your heels: tighten your buttocks and your middle, so your hips don't sag or rise.";
  const puDown = "Lower your chest towards the floor, with your elbows at about 45 degrees from your body, not flared out.";
  const puUp = "Push the floor away until your arms are straight. At the top, push a little further, so that your shoulder blades spread apart.";
  demos["Push-Up_Wide"] = pushUp({ table: "floor55", x: 0.55, elbow: [1, 0.3, 0.1], steps: [
    "Put your hands on the floor wider than your shoulders, about one and a half times their width, and your toes on the floor behind you.",
    puLine,
    "Lower your chest towards the floor, with your elbows at about 60 to 70 degrees from your body.",
    "Stop when your chest is a fist's width from the floor, then push the floor away until your arms are straight.",
    "A wide grip shortens the range and works your chest a little more, and your triceps less. It loads your shoulders more: don't go wider than this.",
  ] });
  demos["Push-Ups_-_Close_Triceps_Position"] = pushUp({ table: "floor15", x: 0.15, elbow: [0.3, 0.3, -1], steps: [
    "Put your hands on the floor close together, under your chest, with your fingers pointing forward. Your toes are on the floor behind you.",
    puLine,
    "Lower your chest towards your hands, keeping your elbows close to your body.",
    "Stop when your chest is a fist's width from the floor, then push the floor away until your arms are straight.",
    "The close grip works the triceps more. If your wrists hurt, put your hands a little wider.",
  ] });
  const decline = (table, last) => [
    "Put your hands on the floor a little wider than your shoulders, under them, and your feet " + last + ".",
    puLine,
    "Lower your chest towards the floor, with your elbows angled back, not flared out to the sides.",
    "Stop when your chest is a fist's width from the floor, then push the floor away until your arms are straight.",
    "Your feet are higher than your hands, so your body is lower at the head: this works your upper chest and shoulders more. The higher your feet, the harder.",
  ];
  demos["Decline_Push-Up"] = pushUp({ table: "feetBench", elbow: [0.5, 0.3, -0.8], extra: footBench(0.742), steps: decline("feetBench", "on a bench or a step behind you") });
  demos["Push-Ups_With_Feet_Elevated"] = pushUp({ table: "feetBench", elbow: [0.5, 0.3, -0.8], extra: footBench(0.742), steps: decline("feetBench", "on a bench behind you") });
  demos["Push-Ups_With_Feet_On_An_Exercise_Ball"] = pushUp({ table: "feetBall", elbow: [0.5, 0.3, -0.8], extra: [{ shape: "tube", radius: 0.3, length: 0.5, at: [0, 0.3, -1.1], colour: "pad" }],
    steps: [...decline("feetBall", "or shins on an exercise ball behind you").slice(0, 4), "The ball moves under you, so your middle and shoulders have to hold you steady. It is harder than a bench, but not better for your chest: don't use it if you can't do the plain version well."] });
  const hands = (name, steps) => ({ name, steps });
  void hands;
  const inclineSteps = (grip, h) => [
    `Put your hands on ${h}, ${grip}, and your toes on the floor behind you.`,
    puLine,
    "Lower your chest towards the edge, with your elbows at about 45 degrees from your body, not flared out.",
    "Stop when your chest almost touches it, then push away until your arms are straight.",
    "The higher your hands, the easier the push-up. Lower them as you get stronger, until you can do it on the floor.",
  ];
  const inclineView = { yaw: -75, tilt: 10, centre: [0, 0.6, -0.1], width: 2.7, height: 1.6 };
  demos["Incline_Push-Up"] = pushUp({ table: "hands50", extra: riser(0.5, 0.27), view: inclineView, steps: inclineSteps("a little wider than your shoulders", "a bench or a sturdy table") });
  demos["Incline_Push-Up_Medium"] = pushUp({ table: "hands35", extra: riser(0.35, 0.372), view: inclineView, steps: inclineSteps("a little wider than your shoulders", "a low step or sturdy box") });
  demos["Incline_Push-Up_Wide"] = pushUp({ table: "hands50w", x: 0.55, elbow: [1, 0.3, 0.1], extra: riser(0.5, 0.315, 1.3), view: inclineView, steps: inclineSteps("about one and a half times shoulder width", "a bench or a sturdy table") });
  demos["Incline_Push-Up_Close-Grip"] = pushUp({ table: "hands50", x: 0.15, elbow: [0.3, 0.3, -1], extra: riser(0.5, 0.27), view: inclineView, steps: inclineSteps("close together under your chest", "a bench or a sturdy table") });
  demos["apogee-smith-machine-push-up"] = pushUp({ table: "hands70", grip: 0.6, view: { yaw: -75, tilt: 10, centre: [0, 0.8, -0.1], width: 2.7, height: 2.2 }, equipment: [puMat,
    ...smithRails(0.077, -0.12), { shape: "tube", radius: 0.015, length: 1.3, at: [0, 0.706, 0.077], colour: "steel" }],
    steps: [
      "Set the Smith machine's bar at about hip height and make sure that it is hooked on its stops. Put your hands on the bar a little wider than your shoulders and your toes on the floor behind you.",
      puLine,
      "Lower your chest towards the bar, with your elbows at about 45 degrees from your body, not flared out.",
      "Stop when your chest almost touches it, then push away until your arms are straight.",
      "Lower the bar a notch to make it harder. Stay clear of the hooks: keep the bar locked into its stops.",
    ] });
  demos["Close-Grip_Push-Up_off_of_a_Dumbbell"] = pushUp({ table: "hands10", x: 0.1, grip: 0.6, elbow: [0.3, 0.3, -1], extra: [
    { shape: "tube", radius: 0.014, length: 0.4, at: [0, 0.1, 0.487], colour: "steel" }, { shape: "tube", radius: 0.1, length: 0.09, at: [0.22, 0.1, 0.487], colour: "iron" }, { shape: "tube", radius: 0.1, length: 0.09, at: [-0.22, 0.1, 0.487], colour: "iron" }],
    steps: [
      "Put two dumbbells on the floor, side by side, as bars to hold. Put your hands on them close together under your chest, with your toes on the floor behind you.",
      puLine,
      "Lower your chest towards your hands, keeping your elbows close to your body.",
      "Stop when your chest almost touches the dumbbells, then push away until your arms are straight.",
      "The dumbbells let your wrists stay straight and add a little depth. Make sure that they can't roll: use hexagonal ones.",
    ], warning: "Use dumbbells that can't roll, and keep your wrists straight." });
  demos["apogee-deficit-push-up"] = pushUp({ table: "hands10", deeper: 4, extra: [
    ...[0.4, -0.4].map((x) => ({ shape: "box", size: [0.3, 0.12, 0.3], at: [x, 0.06, 0.487], colour: "pad" }))], steps: [
    "Put your hands on two sturdy plates or boxes, about 5 to 10 centimeters high, a little wider than your shoulders, and your toes on the floor behind you.",
    puLine,
    "Lower your chest below the level of your hands, with your elbows at about 45 degrees from your body.",
    "Stop when you feel a stretch across your chest, then push up until your arms are straight.",
    "The extra depth lengthens the stretch. Don't go lower than your shoulders feel fine.",
  ] });
  demos["apogee-scapular-push-up"] = { ...pushUp({ steps: [
    "Get into a push-up position, with your hands under your shoulders and your arms straight. Make a straight line from your head to your heels.",
    "Keep your arms straight for the whole set. Let your chest sink between your shoulder blades, by pulling them together.",
    "Then push the floor away, spreading your shoulder blades apart, until your upper back rounds a little.",
    "Only your shoulder blades move. If your elbows bend, you are doing a push-up instead.",
    "It trains the muscles that hold your shoulder blades, and it helps your push-ups and pull-ups.",
  ] }) };
  demos["apogee-scapular-push-up"].far = { protract: 5, elbow: [0.6, 0.3, -1] };
  delete demos["apogee-scapular-push-up"].arc;
  demos["apogee-scapular-push-up"].rest.pelvis = { at: [0, 0.454, 0.026], pitch: 70.07 };
  // ---- on the knees: the body turns about the knees; against a wall: about the feet ----
  const kneeTable = { rest: [0.265, -0.104, 45.46], far: [0.183, -0.064, 60.49], hz: 0.278 };
  const kneePushUp = ({ x = 0.4, elbow = [1, 0.3, -0.2], restElbow = [0.6, 0.3, -1], steps }) => ({
    rest: { pelvis: { at: [0, kneeTable.rest[0], kneeTable.rest[1]], pitch: kneeTable.rest[2] }, spine: 0, chest: 0, neck: -6, head: -4, shrug: 0, protract: 10, grip: 0,
      hand: { at: [x, 0.021, kneeTable.hz], bar: [-1, 0, 0], palm: [0, -1, 0] }, upright: -1, elbow: restElbow,
      foot: { at: [0.133, 0.27, -0.935], pitch: 20 }, knee: [0, -1, 0.2] },
    far: { pelvis: { at: [0, kneeTable.far[0], kneeTable.far[1]], pitch: kneeTable.far[2] }, protract: -4, elbow },
    arc: { pelvis: [0, 0.02, -0.5] },
    lowers: true,
    stance: "plank",
    effort: { spine: -3, chest: -2, neck: 4, head: 4 },
    time: { out: 1.8, back: 1.2 },
    view: { yaw: -75, tilt: 10, centre: [0, 0.4, -0.2], width: 2.5, height: 1.4 },
    equipment: [puMat],
    steps,
  });
  demos["apogee-knee-push-up"] = kneePushUp({ steps: [
    "Kneel on a mat and put your hands on the floor a little wider than your shoulders, under them. Your knees are on the floor behind you, and your feet are in the air.",
    "Make a straight line from your head to your knees: tighten your buttocks and your middle, so your hips don't sag or rise.",
    puDown,
    "Stop when your chest is a fist's width from the floor, then push the floor away until your arms are straight.",
    "A shorter lever makes it easier. When you can do 15 clean reps, move to the full push-up.",
  ] });
  demos["apogee-close-grip-push-up-kneeling"] = kneePushUp({ x: 0.15, elbow: [0.3, 0.3, -1], steps: [
    "Kneel on a mat and put your hands on the floor close together, under your chest. Your knees are on the floor behind you, and your feet are in the air.",
    "Make a straight line from your head to your knees: tighten your buttocks and your middle, so your hips don't sag or rise.",
    "Lower your chest towards your hands, keeping your elbows close to your body.",
    "Stop when your chest is a fist's width from the floor, then push the floor away until your arms are straight.",
    "The close grip works the triceps more, and the knees make it easier. If your wrists hurt, put your hands a little wider.",
  ] });
  demos["apogee-wall-push-up"] = {
    rest: { pelvis: { at: [0, 0.995, 0.189], pitch: 12 }, spine: 0, chest: 0, neck: -4, head: -2, shrug: 0, protract: 8, grip: 0.4,
      hand: { at: [0.4, 1.4, 0.888], bar: [-1, 0, 0], palm: [0, 0, 1] }, elbow: [0.6, 0.3, -1],
      foot: { at: [0.133, 0.105, 0], turn: 8, pitch: 0 }, knee: [0.1, 0, 1] },
    far: { pelvis: { at: [0, 0.93, 0.375], pitch: 24 }, protract: -4, elbow: [1, 0.3, -0.2] },
    arc: { pelvis: [0, 0.105, 0] },
    lowers: true,
    stance: "standing",
    effort: { spine: -2, chest: -2, neck: 2, head: 2 },
    time: { out: 1.8, back: 1.2 },
    view: { yaw: -75, tilt: 8, centre: [0, 1.0, 0.4], width: 2.4, height: 2.4 },
    equipment: [puMat, { shape: "box", size: [1.6, 2.2, 0.1], at: [0, 1.1, 0.97], colour: "frame" }],
    steps: [
      "Stand an arm's length from a wall, with your feet together or a little apart. Put your hands on the wall at chest height, a little wider than your shoulders.",
      "Make a straight line from your head to your heels: tighten your buttocks and your middle.",
      "Bend your elbows and let your chest come towards the wall, with your elbows at about 45 degrees from your body and your heels staying down.",
      "Stop when your chest is a fist's width from the wall, then push away until your arms are straight.",
      "The further your feet are from the wall, the harder it is. It is the easiest push-up: use it to learn the movement.",
    ],
  };
  // ---- with something on or in the hands ----
  demos["apogee-band-push-up"] = pushUp({ equipment: [puMat, ...[1, -1].map((side) => ({ shape: "cable", radius: 0.012, start: [-side * 0.4, 0.66, -0.15], side, on: "hands", colour: "strap" }))],
    steps: [
      "Put a resistance band behind your back, across your shoulder blades, and loop an end around each hand. Put your hands on the floor a little wider than your shoulders and your toes behind you.",
      puLine,
      puDown,
      "Stop when your chest is a fist's width from the floor, then push the floor away until your arms are straight. The band pulls harder the higher you go, so the top is the hardest.",
      "Use a thicker band to make it harder. Check the band for tears before each set.",
    ] });
  demos["apogee-weighted-push-up"] = pushUp({ equipment: [puMat, { shape: "tube", radius: 0.2, ends: [[0, 1.42, -0.16], [0, 1.42, -0.19]], on: "chest", colour: "iron" }],
    steps: [
      "Put a weight plate on your upper back, between your shoulder blades. A training partner can place it there, or you can wear a weighted vest instead.",
      "Put your hands on the floor a little wider than your shoulders, under them, and your toes on the floor behind you.",
      puLine,
      puDown,
      "Stop when your chest is a fist's width from the floor, then push the floor away until your arms are straight. Don't let the plate slide.",
    ], warning: "Keep your back flat and your neck long. Start with a light plate or a vest." });
  const ringHold = { bar: [0, 0, 1], palm: [-1, 0, 0] };
  const strapRig = (handle) => [puMat,
    ...both({ shape: "box", size: [0.07, 2.3, 0.07], at: [0.75, 1.15, 0.339], colour: "frame" }),
    { shape: "box", size: [1.5, 0.07, 0.07], at: [0, 2.3, 0.339], colour: "frame" },
    ...[1, -1].map((side) => ({ shape: "cable", radius: 0.007, from: [side * 0.4, 2.3, 0.339], side, offset: [0, 0.02, 0], on: "hands", colour: "strap" })),
    handle];
  demos["Suspended_Push-Up"] = pushUp({ table: "hands40", grip: 1, hand: ringHold, equipment: strapRig({ shape: "tube", radius: 0.016, length: 0.13, on: "hand", colour: "steel" }),
    view: { yaw: -75, tilt: 10, centre: [0, 1.0, -0.15], width: 2.7, height: 2.6 },
    steps: [
      "Hang two straps from a high anchor and set them so that the handles are about knee high. Hold a handle in each hand, with your palms facing each other, and walk your feet back until your arms are straight under your shoulders.",
      puLine,
      "Lower your chest between the handles, with your elbows at about 45 degrees from your body, and keep the straps from swinging.",
      "Stop when your chest is level with your hands, then push up until your arms are straight.",
      "The handles move, so your shoulders and middle work to keep you steady. The further your feet are behind the anchor, the harder.",
    ] });
  demos["apogee-ring-push-up"] = pushUp({ table: "hands40", grip: 1, hand: ringHold, equipment: strapRig({ shape: "tube", radius: 0.11, length: 0.016, on: "hand", colour: "steel" }),
    view: { yaw: -75, tilt: 10, centre: [0, 1.0, -0.15], width: 2.7, height: 2.6 },
    steps: [
      "Hang two gymnastic rings from a high anchor and set them about knee high. Hold a ring in each hand and walk your feet back until your arms are straight under your shoulders.",
      puLine,
      "Lower your chest between the rings, with your elbows at about 45 degrees from your body, and keep the rings from swinging.",
      "Stop when your chest is level with your hands, then push up until your arms are straight. At the top, you can turn your hands out a little.",
      "The rings move, so your shoulders and middle work much harder to keep you steady. Use the plain push-up first.",
    ] });
  // one hand close and one hand wide
  const closeWide = pushUp({ table: "floor55", x: 0.55, elbow: [1, 0.3, 0.1], steps: [
    "Put one hand on the floor close under your chest and the other hand wide, about one and a half times shoulder width, and your toes on the floor behind you.",
    puLine,
    "Lower your chest towards the floor, with the elbow of the close hand tucked in and the other elbow angled out.",
    "Stop when your chest is a fist's width from the floor, then push the floor away until your arms are straight.",
    "Do half the reps with one hand wide and half with the other, so that both sides work the same.",
  ] });
  closeWide.rest.other = { hand: { at: [0.15, 0.021, 0.533], bar: [-1, 0, 0], palm: [0, -1, 0] }, elbow: [0.3, 0.3, -1] };
  closeWide.far.other = { elbow: [0.3, 0.3, -1] };
  demos["Pushups_Close_and_Wide_Hand_Positions"] = closeWide;
  // ---- dips: parallel bars, a bar, rings; and bench dips ----
  const DIP_BARS = [
    ...bothEnds({ shape: "tube", radius: 0.017, ends: [[0.3, 1.15, -0.35], [0.3, 1.15, 0.35]], colour: "steel" }),
    ...both({ shape: "box", size: [0.07, 1.2, 0.07], at: [0.3, 0.6, 0.35], colour: "frame" }),
    ...both({ shape: "box", size: [0.07, 1.2, 0.07], at: [0.3, 0.6, -0.35], colour: "frame" }),
    ...both({ shape: "box", size: [0.07, 0.05, 1.1], at: [0.3, 0.025, 0], colour: "frame" }),
  ];
  const dipChest = {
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
    equipment: DIP_BARS,
  };
  const dipUpright = {
    ...dipChest,
    rest: { ...dipChest.rest, pelvis: { at: [0, 1.34, -0.14], pitch: 8 }, neck: -3, head: -2, protract: 0, elbow: [0.2, 0.2, -1], foot: { at: [0.12, 0.62, -0.46], turn: 8 } },
    far: { pelvis: { at: [0, 1.115, -0.17], pitch: 12 }, neck: -5 },
  };
  const dipHold = "Hold the bars with your arms straight, your hands at your sides and your thumbs along the bars.";
  demos["Parallel_Bar_Dip"] = { ...dipUpright, steps: [
    `${dipHold} Keep your body upright and bend your knees, so that your feet are behind you.`,
    "Pull your shoulder blades down and back, away from your ears.",
    "Lower yourself slowly, keeping your torso upright and your elbows pointing back, close to your body. Go down until your upper arms are about level with the floor.",
    "Press up until your arms are straight again, and squeeze your triceps. Keep the same upright lean.",
    "Leaning your upper body forward shifts the work to your chest. If it pinches in the front of your shoulders, stop higher up.",
  ] };
  const weightedSteps = [
    "Put a dip belt around your waist with a weight plate hanging from its chain in front of your thighs, or hold a dumbbell between your feet.",
    "Hold the bars with your arms straight, your hands at your sides and your thumbs along the bars. Lean your upper body forward a little and bend your knees, so that your feet are behind you.",
    "Pull your shoulder blades down and back, away from your ears. Keep the weight still: don't let it swing.",
    "Lower yourself slowly, keeping your elbows a little out to the sides and your torso leaning forward. Go down until your upper arms are about level with the floor, or until you feel a stretch across your chest.",
    "Press up until your arms are straight again, keeping the same forward lean.",
    "Add weight only when you can do 10 or more clean reps without it. If it pinches in the front of your shoulders, stop higher up.",
  ];
  demos["apogee-weighted-dip"] = { ...dipChest, equipment: [...DIP_BARS,
    { shape: "tube", radius: 0.006, ends: [[0, 1.076, 0.217], [0, 0.84, 0.4]], on: "pelvis", colour: "steel" },
    { shape: "tube", radius: 0.17, ends: [[0, 0.723, 0.39], [0, 0.723, 0.42]], on: "pelvis", colour: "iron" }],
    steps: weightedSteps, warning: "Add weight slowly, and keep the weight still. A swinging plate can pull you off balance." };
  demos["apogee-straight-bar-dip"] = { ...dipChest,
    rest: { ...dipChest.rest, hand: { at: [0.3, 1.15, 0], bar: [-1, 0, 0], palm: [0, -1, 0], free: true }, grip: 0.6 },
    equipment: [
      { shape: "tube", radius: 0.017, length: 0.9, at: [0, 1.15, 0], colour: "steel" },
      ...both({ shape: "box", size: [0.07, 1.2, 0.07], at: [0.45, 0.6, 0], colour: "frame" }),
      ...both({ shape: "box", size: [0.07, 0.05, 0.6], at: [0.45, 0.025, 0], colour: "frame" }),
      { shape: "box", size: [0.9, 0.05, 0.07], at: [0, 0.025, 0.3], colour: "frame" }],
    steps: [
      "Set a straight bar at about hip height, and hold it with your hands a little wider than your shoulders and your palms facing down, with your arms straight. Lean your upper body forward and bend your knees, so that your feet are behind you.",
      "Pull your shoulder blades down and back, away from your ears.",
      "Lower yourself slowly, keeping your elbows a little out to the sides and your torso leaning forward, until your upper arms are about level with the floor, or until you feel a stretch across your chest.",
      "Press up until your arms are straight again, keeping the same forward lean.",
      "Your hands can't move apart like on parallel bars, so your shoulders and wrists take more strain. If it pinches in the front of your shoulders, stop higher up.",
    ] };
  demos["Ring_Dips"] = { ...dipChest,
    rest: { ...dipChest.rest, grip: 1, hand: { at: [0.3, 1.15, 0], bar: [0, 0, 1], palm: [-1, 0, 0] } },
    equipment: [
      ...both({ shape: "box", size: [0.07, 2.4, 0.07], at: [0.75, 1.2, 0], colour: "frame" }),
      { shape: "box", size: [1.5, 0.07, 0.07], at: [0, 2.4, 0], colour: "frame" },
      ...both({ shape: "box", size: [0.07, 0.05, 0.8], at: [0.75, 0.025, 0], colour: "frame" }),
      ...[1, -1].map((side) => ({ shape: "cable", radius: 0.007, from: [side * 0.3, 2.4, 0], side, offset: [0, 0.03, 0], on: "hands", colour: "strap" })),
      { shape: "tube", radius: 0.11, length: 0.016, on: "hand", colour: "steel" }],
    view: { yaw: -70, tilt: 8, centre: [0, 1.15, -0.1], width: 2.4, height: 2.8 },
    steps: [
      "Hang two gymnastic rings from a high anchor, with the rings about chest height. Hold the rings with your arms straight and your hands at your sides, with your palms facing each other. Lean your upper body forward and bend your knees, so that your feet are behind you.",
      "Pull your shoulder blades down and back, and keep the rings still and close to your body, without letting them swing apart.",
      "Lower yourself slowly, keeping your elbows close to your body, until your upper arms are about level with the floor, or until you feel a stretch across your chest.",
      "Press up until your arms are straight again. At the top, you can turn your hands out a little to lock the rings.",
      "The rings move, so your shoulders and chest work much harder than on bars. Be strong at normal dips before you try it, and go down only as far as is comfortable.",
    ], warning: "Rings are unstable: be strong at parallel bar dips first, and don't go so deep that your shoulders hurt." };
  // bench dips: hands on a bench behind you, feet on the floor in front
  const benchDipBody = (py, pz) => ({ pelvis: { at: [0, py, pz], pitch: -14 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: -2, protract: 0, grip: 0.5,
    hand: { at: [0.2, 0.52, -0.167], bar: [-1, 0, 0], palm: [0, -1, 0] }, upright: undefined, elbow: [0.2, -0.4, -1],
    foot: { at: [0.12, 0.105, 0.7], turn: 8, pitch: 0 }, knee: [0.1, 1, 0.2] });
  const benchDip = (o) => ({
    rest: benchDipBody(0.59, 0),
    far: { pelvis: { at: [0, 0.25, 0.04], pitch: -14 }, elbow: [0.4, -0.2, -1] },
    lowers: true,
    stance: "plank",
    effort: { spine: -2, chest: -2, neck: 1, head: 2 },
    time: { out: 1.9, back: 1.3 },
    view: { yaw: -70, tilt: 8, centre: [0, 0.6, 0.2], width: 2.4, height: 1.9 },
    equipment: [
      { shape: "box", size: [0.3, 0.07, 1.2], at: [0, 0.465, -0.717], colour: "pad" },
      ...[-0.25, -1.15].flatMap((z) => [{ shape: "box", size: [0.06, 0.43, 0.06], at: [0, 0.215, z], colour: "frame" }, { shape: "box", size: [0.46, 0.04, 0.07], at: [0, 0.02, z], colour: "frame" }]),
      { shape: "box", size: [1.0, 0.02, 2.2], at: [0, 0.01, 0.3], colour: "pad" },
      ...(o.extra ?? [])],
    steps: o.steps,
    ...(o.warning === undefined ? {} : { warning: o.warning }),
  });
  demos["Bench_Dips"] = benchDip({ steps: [
    "Sit on the edge of a sturdy bench with your hands beside your hips, your fingers over the edge. Walk your feet forward and slide your hips off the bench, so that your arms are straight and your heels are on the floor.",
    "Keep your chest up, your shoulders down, away from your ears, and your back close to the bench.",
    "Lower yourself slowly by bending your elbows straight back, until your upper arms are about level with the floor. Don't go lower: it strains the front of your shoulders.",
    "Press up until your arms are straight, and squeeze your triceps.",
    "Bending your knees makes it easier; putting your feet on a second bench makes it harder.",
  ] });
  demos["Weighted_Bench_Dip"] = benchDip({ extra: [{ shape: "tube", radius: 0.15, ends: [[0, 1.0, 0.28], [0, 1.03, 0.28]], on: "pelvis", colour: "iron" }], steps: [
    "Sit on the edge of a sturdy bench with your hands beside your hips, your fingers over the edge. Walk your feet forward and slide your hips off the bench, so that your arms are straight and your heels are on the floor. Have a partner rest a weight plate on your thighs, or hold a plate in your lap.",
    "Keep your chest up, your shoulders down, away from your ears, and your back close to the bench.",
    "Lower yourself slowly by bending your elbows straight back, until your upper arms are about level with the floor. Don't go lower: it strains the front of your shoulders.",
    "Press up until your arms are straight, and squeeze your triceps. Keep the plate from sliding.",
    "Add weight only when you can do 15 or more clean reps without it.",
  ], warning: "Add weight slowly. The load is on the fronts of your shoulders at the bottom: stop higher up if they hurt." });
  // machines: seated dip, and the assisted dip with a kneeling pad
  demos["apogee-plate-loaded-seated-dip"] = (() => {
    const body = { pelvis: { at: [0, 0.6, 0], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: -2, protract: 0, foot: { at: [0.17, 0.105, 0.42], turn: 10 }, knee: [0.15, 1, 0.4] };
    const rest = { at: [0.27, 0.74, 0.3], bar: [0, 0, 1], palm: [-1, 0, 0] }, far = { at: [0.27, 0.5, 0.3], bar: [0, 0, 1], palm: [-1, 0, 0] };
    return {
      rest: { ...body, hand: rest, elbow: [0.15, -1, -0.6] },
      far: { shrug: -6, hand: far },
      arc: { hand: [0.27, 0.62, 0.95] },
      stance: "seated",
      effort: { chest: -1, neck: 2, head: 2, shrug: 1 },
      time: { out: 1.3, back: 2.0 },
      view: { yaw: -60, tilt: 8, centre: [0, 0.8, 0.3], width: 2.1, height: 2.0 },
      equipment: [
        ...levers({ pivot: [0.62, 0.95], hand: [0.27, 0.74, 0.3], grip: "upright", plates: [0.1, -0.3] }),
        { shape: "box", size: [0.36, 0.07, 0.36], at: [0, 0.545, -0.03], colour: "pad" },
        { shape: "box", size: [0.07, 0.5, 0.07], at: [0, 0.26, -0.03], colour: "frame" },
        { shape: "box", size: [0.3, 0.8, 0.07], at: [0, 1.0, -0.2], colour: "pad" },
        { shape: "box", size: [0.07, 1.4, 0.05], at: [0, 0.7, -0.26], colour: "frame" },
        { shape: "box", size: [0.5, 0.05, 0.07], at: [0, 0.025, -0.03], colour: "frame" },
      ],
      steps: [
        "Set the seat so that the handles are beside your lower ribs when your elbows are bent. Sit back against the pad with your feet flat on the floor and hold the handles with your palms facing in.",
        "Press the handles down until your arms are straight, and keep your shoulders down, away from your ears.",
        "Let the handles come back up slowly until your elbows are bent about 90 degrees. Stop there: going deeper is hard on the front of your shoulders.",
        "Keep your elbows pointing back and close to your sides. Lean slightly forward to bring in more chest, or stay upright to focus on the triceps.",
        "Each arm works on its own, so don't let the stronger one do more of the work. The weights are plates on the arms: start light.",
      ],
    };
  })();
  demos["apogee-assisted-dip"] = { ...dipChest,
    rest: { ...dipChest.rest, foot: { at: [0.12, 0.9, -0.64], turn: 8, pitch: 0 }, knee: [0.1, 0, 1] },
    far: { ...dipChest.far, foot: { at: [0.12, 0.635, -0.61] } },
    equipment: [...DIP_BARS, { shape: "box", size: [0.34, 0.05, 0.5], at: [0, 0.467, 0.12], on: "pelvis", colour: "pad" },
      { shape: "box", size: [0.5, 1.5, 0.3], at: [0, 0.75, -0.9], colour: "frame" }],
    steps: [
      "Set the weight so that it lifts you: the heavier the setting, the more it helps. Kneel on the pad, with your knees at its edge, and hold the bars with your arms straight and your thumbs along the bars.",
      "Lean your upper body forward a little and pull your shoulder blades down and back, away from your ears.",
      "Lower yourself slowly, keeping your elbows a little out to the sides and your torso leaning forward, until your upper arms are about level with the floor, or until you feel a stretch across your chest. The pad goes down with you.",
      "Press up until your arms are straight again, keeping the same forward lean.",
      "Use less assistance as you get stronger, until you can do it without the machine.",
    ] };
  // ---- flyes lying on a bench: the arms swing about the shoulders and stay slightly bent. Values are those of the flat dumbbell fly, turned about the shoulder with the bench ----
  const FLY = {
    flat: { body: dbBody(0), bench: flatBench, view: { yaw: -35, tilt: 16, centre: [0, 0.72, -0.2], width: 2.2, height: 1.8 },
      rest: { at: [0.09, 1.176, -0.49], bar: [0, 0, 1], palm: [-1, 0, 0], elbow: [1, 0, 0.3] },
      far: { at: [0.918, 0.55, -0.49], bar: [0, 0, 1], palm: [-0.5, 0.85, 0], elbow: [0.3, -1, 0.4] }, arc: [0.23, 0.5, -0.49] },
    incline: { body: dbBody(30), bench: inclineBench(30), view: { yaw: -35, tilt: 14, centre: [0, 0.85, -0.2], width: 2.3, height: 2.1 },
      rest: { at: [0.09, 1.352, -0.199], bar: [0, -0.5, 0.866], palm: [-1, 0, 0], elbow: [1, -0.15, 0.26] },
      far: { at: [0.918, 0.81, -0.512], bar: [0, -0.5, 0.866], palm: [-0.5, 0.736, 0.425], elbow: [0.3, -1.066, -0.154] }, arc: [0.23, 0.767, -0.537] },
    decline: { body: DECLINE_BODY, bench: declineBench, view: { yaw: -35, tilt: 14, centre: [0, 0.75, -0.2], width: 2.3, height: 1.9 },
      rest: { at: [0.09, 1.13, -0.649], bar: [0, 0.342, 0.94], palm: [-1, 0, 0], elbow: [1, 0.103, 0.282] },
      far: { at: [0.918, 0.542, -0.435], bar: [0, 0.342, 0.94], palm: [-0.5, 0.799, -0.291], elbow: [0.3, -0.803, 0.718] }, arc: [0.23, 0.495, -0.418] },
  };
  // the cable towers, low on both sides of the bench, with the pulleys at the bottom
  const flyTowers = ({ z, pulley = 0.25, x = 1.25, sides = [1, -1], top = 1.4 }) => sides.flatMap((side) => [
    { shape: "box", size: [0.1, top, 0.14], at: [side * x, top / 2, z], colour: "frame" },
    { shape: "box", size: [0.12, 0.05, 0.3], at: [side * x, 0.025, z], colour: "frame" },
    { shape: "box", size: [0.16, 0.6, 0.1], at: [side * x, 0.85, z + 0.04], colour: "iron" },
    { shape: "tube", radius: 0.045, length: 0.05, at: [side * (x - 0.06), pulley, z], turn: 90, colour: "steel" },
    { shape: "cable", radius: 0.006, from: [side * (x - 0.06), pulley, z], on: "hands", side, colour: "steel" },
  ]);
  const handle = { shape: "tube", radius: 0.014, length: 0.12, on: "hand", colour: "steel" };
  const flyHoldDb = "Lie on a flat bench with your feet flat on the floor and a dumbbell in each hand over your chest, palms facing each other.";
  const flyBlades = "Pull your shoulder blades back and down, and keep them there for the whole set.";
  const flyBend = "Bend your elbows a little, and keep that same bend all the way down and up.";
  const flyDown = "Open your arms out to the sides in a wide arc, until your hands are level with your chest and you feel a stretch across it. Don't go lower than that.";
  const flyUp = "Bring them back up along the same arc, as if hugging a tree, until they are over your chest.";
  const flyLight = "Use a lighter weight than for a press. The weight pulls your arms down and out, so your elbows and shoulders take much of the strain.";
  const flyWarning = "Stop before the stretch becomes painful in the front of your shoulders. If you fail a rep, bring your elbows in and press up like a press.";
  const lyingFly = ({ kind = "flat", gear = dumbbell, one = false, cable = false, twist = false, floor = false, steps, warning, view }) => {
    const k = FLY[kind], dy = floor ? -0.5 : 0, sh = ([x, y, z]) => [x, y + dy, z];
    const farAt = floor ? [0.913, 0.1, -0.49] : sh(k.far.at);
    const idle = { hand: { at: [0.3, 0.42, -0.08], bar: [-1, 0, 0], palm: [0, -1, 0] }, elbow: [1, -0.6, 0], grip: 0.5, protract: 0 };
    const parts = (cable ? [handle] : gear).map((part) => (one ? { ...part, only: "l" } : part));
    return {
      rest: { ...k.body, ...(floor ? { pelvis: FLOOR_BODY.pelvis } : {}), hand: { at: sh(k.rest.at), bar: k.rest.bar, palm: twist ? [-0.71, 0.61, 0.35] : k.rest.palm, free: true },
        elbow: k.rest.elbow, ...(one ? { other: idle } : {}) },
      far: { protract: -16, hand: { at: farAt, bar: k.far.bar, palm: k.far.palm }, elbow: k.far.elbow },
      arc: { hand: sh(k.arc) },
      lowers: true,
      stance: "lying",
      effort: { chest: -1.5, neck: 1, head: 2, shrug: 3 },
      time: { out: 2.0, back: 1.3 },
      view: view ?? (floor ? { yaw: -35, tilt: 16, centre: [0, 0.3, -0.2], width: 2.2, height: 1.6 } : k.view),
      equipment: [...parts, ...(cable ? flyTowers({ z: -0.49, sides: one ? [1] : [1, -1] }) : []), ...(floor ? [mat] : k.bench)],
      steps,
      ...(warning === undefined ? {} : { warning }),
    };
  };
  demos.Incline_Dumbbell_Flyes = lyingFly({ kind: "incline", steps: [
    "Set a bench to about 30 degrees. Lie back with your feet flat on the floor and a dumbbell in each hand over your upper chest, palms facing each other.",
    flyBlades, flyBend,
    "Open your arms out to the sides in a wide arc, until your hands are level with your chest and you feel a stretch across the upper part of it. Don't go lower than that.",
    flyUp,
    flyLight,
  ], warning: flyWarning });
  demos["Incline_Dumbbell_Flyes_-_With_A_Twist"] = lyingFly({ kind: "incline", twist: true, steps: [
    "Set a bench to about 30 degrees. Lie back with your feet flat on the floor and a dumbbell in each hand over your upper chest, palms facing forward and your little fingers towards each other.",
    flyBlades, flyBend,
    "Open your arms out to the sides in a wide arc, turning your hands as you go, until your palms face up and you feel a stretch across your chest. Don't go lower than that.",
    "Bring the dumbbells back up along the same arc, turning your palms back to face forward, until they are over your upper chest.",
    "The turn is a matter of preference: it lets you squeeze your chest a little harder at the top, and it doesn't change the main movement. " + flyLight,
  ], warning: flyWarning });
  demos.Decline_Dumbbell_Flyes = lyingFly({ kind: "decline", steps: [
    "Set a bench to a decline of about 15 to 30 degrees and hook your legs in at the high end. Lie back with a dumbbell in each hand over your chest, palms facing each other.",
    flyBlades, flyBend, flyDown, flyUp, flyLight,
  ], warning: flyWarning });
  demos["One-Arm_Flat_Bench_Dumbbell_Flye"] = lyingFly({ one: true, steps: [
    "Lie on a flat bench with your feet flat on the floor and a dumbbell in one hand over your chest, palm facing in. Rest your other hand on your hip.",
    flyBlades, flyBend,
    "Open your arm out to the side in a wide arc, until your hand is level with your chest and you feel a stretch across it. Don't go lower than that.",
    "Bring it back up along the same arc until it is over your chest. Do the same number of reps on the other side.",
    "Keep your body still: the one arm tries to turn your trunk to the side. " + flyLight,
  ], warning: flyWarning });
  demos["apogee-dumbbell-floor-fly"] = lyingFly({ floor: true, steps: [
    "Lie on the floor with your knees bent and your feet flat, and a dumbbell in each hand over your chest, palms facing each other.",
    flyBlades, flyBend,
    "Open your arms out to the sides in a wide arc until your upper arms touch the floor. Pause for a moment, without relaxing.",
    flyUp,
    "The floor stops your arms where they are, so there is less strain on your shoulders than on a bench. " + flyLight,
  ] });
  const cableFlySteps = (bench, down) => [
    `Set both pulleys at the bottom of the towers. ${bench} Take a handle in each hand over your chest, palms facing each other.`,
    flyBlades, flyBend, down,
    "Bring your hands back up along the same arc until they meet over your chest, and squeeze for a moment.",
    "The cable keeps pulling all the way up, where a dumbbell gets easy.",
  ];
  demos.Flat_Bench_Cable_Flyes = lyingFly({ cable: true, steps: cableFlySteps("Put a flat bench between them and lie on it with your feet flat on the floor.", flyDown) });
  demos.Incline_Cable_Flye = lyingFly({ kind: "incline", cable: true, steps: cableFlySteps("Put a bench at about 30 degrees between them and lie back with your feet flat on the floor.",
    "Open your arms out to the sides in a wide arc, until your hands are level with your chest and you feel a stretch across the upper part of it. Don't go lower than that.") });
  demos["apogee-decline-cable-fly"] = lyingFly({ kind: "decline", cable: true, steps: cableFlySteps("Put a decline bench of about 15 to 30 degrees between them, and hook your legs in at the high end.", flyDown) });

  // ---- flyes standing: two cables, the hands swing about the shoulders ----
  const bandRig = (y) => crossTowers({ pulley: y }).filter((e) => !(e.shape === "box" && e.colour === "iron") && !(e.shape === "tube" && e.radius === 0.045))
    .map((e) => (e.shape === "cable" ? { ...e, radius: 0.012, colour: strapColour } : e));
  const FLY_GRIP = { bar: [0, 1, 0], palm: [-1, 0, 0] };
  const standFly = ({ rest, far, pulley, one = false, band = false, body = cableStand, dy = 0, hip = [0.3, 1.0, -0.05], view, steps }) => ({
    rest: { ...body, hand: { at: rest, ...FLY_GRIP, free: true }, elbow: [0.5, -1, 0.2],
      ...(one ? { other: { ...body.other, hand: { at: hip, bar: [-1, 0, 0], palm: [0, -1, 0] }, elbow: [1, -0.6, 0], grip: 0.5 } } : {}) },
    far: { hand: { at: far, ...FLY_GRIP, free: true }, elbow: [0.5, -1, 0.2] },
    arc: { hand: [0.24, 1.51 + dy, -0.01] },
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, -0.006, 0.012], pitch: 1 }, chest: -1, neck: 1, head: 2, shrug: 2 },
    lowers: false,
    time: { out: 1.5, back: 2.0 },
    view: view ?? { yaw: -30, tilt: 8, centre: [0, 1.1 + dy, 0.1], width: 2.6, height: 2.6 },
    equipment: band ? bandRig(pulley) : (one ? oneTower({ pulley }) : crossTowers({ pulley })),
    steps,
  });
  const HIGH = { rest: [0.835, 1.54, -0.081], far: [0.12, 1.149, 0.454], pulley: 2.05 };
  const LOW = { rest: [0.764, 1.222, -0.062], far: [0.117, 1.479, 0.576], pulley: 0.25 };
  const MID = { rest: [0.836, 1.498, -0.081], far: [0.088, 1.449, 0.567], pulley: 1.5 };
  const sFirst = (what) => `${what} Stand between the towers with a handle in each hand, one foot a little ahead of the other. Lean forward slightly.`;
  const sFirstOne = (what) => `${what} Stand beside the tower with a handle in your near hand, one foot a little ahead of the other, and your other hand on your hip. Lean forward slightly.`;
  const sKeep = "Bend your elbows a little, and keep that same bend all the way through.";
  const sEnd = "Squeeze your chest for a moment, then let your arm or arms open again under control, along the same arc, until you feel a stretch across your chest.";
  const sStill = "Keep your shoulders down and your ribs still, and don't lean further forward as the weight gets heavy.";
  demos.Cable_Iron_Cross = standFly({ ...HIGH, steps: [
    sFirst("Set both pulleys high."), "Start with your arms out to the sides at about shoulder height, a little behind you, and keep them nearly straight, with only a slight bend in your elbows.",
    "Pull your hands down and together in front of your hips in a wide arc, as if hugging a barrel.", sEnd,
    "Straighter arms make the lever longer, so use a lighter weight than for a normal crossover. " + sStill,
  ] });
  demos["Cross_Over_-_With_Bands"] = standFly({ ...HIGH, band: true, steps: [
    "Anchor a band high on each side, at the top of a door frame or a rack. Stand between them with a handle in each hand, one foot a little ahead of the other. Lean forward slightly.",
    "Start with your arms out to the sides, a little behind your shoulders.", sKeep,
    "Bring your hands down and together in front of your lower chest in a wide arc, as if hugging a barrel.", sEnd,
    "A band gets harder the further it stretches, so the squeeze at the end is the hardest part. " + sStill,
  ] });
  demos["apogee-band-chest-fly"] = standFly({ ...MID, band: true, steps: [
    "Anchor a band at chest height on each side, behind you. Stand between them with a handle in each hand, one foot a little ahead of the other. Lean forward slightly.",
    "Start with your arms out to the sides, a little behind your shoulders.", sKeep,
    "Bring your hands together in front of your chest in a wide arc, as if hugging a tree.", sEnd,
    "A band gets harder the further it stretches. " + sStill,
  ] });
  demos["Single-Arm_Cable_Crossover"] = standFly({ ...MID, one: true, steps: [
    sFirstOne("Set the pulley at about chest height."), "Start with your arm out to the side, a little behind your shoulder.", sKeep,
    "Bring your hand across in front of your chest in a wide arc, as if hugging a tree, until it reaches the middle.", sEnd,
    "Don't twist your trunk to move the weight. Do the same number of reps on the other side.",
  ] });
  demos["apogee-one-arm-high-to-low-cable-fly"] = standFly({ ...HIGH, one: true, steps: [
    sFirstOne("Set the pulley high."), "Start with your arm out to the side, a little behind your shoulder.", sKeep,
    "Bring your hand down and across in front of your lower chest in a wide arc, as if hugging a barrel.", sEnd,
    "Don't twist your trunk to move the weight. Do the same number of reps on the other side.",
  ] });
  demos["apogee-one-arm-low-to-high-cable-fly"] = standFly({ ...LOW, one: true, steps: [
    sFirstOne("Set the pulley low."), "Start with your arm out to the side and down, a little behind your shoulder.", sKeep,
    "Bring your hand up and across in front of your upper chest in a wide arc, with your palm facing in.", sEnd,
    "Keep your shoulder down and don't shrug the weight up. Do the same number of reps on the other side.",
  ] });
  // kneeling: the same hand paths, 0.39 lower, on a pad
  const KNEEL_BODY = { pelvis: { at: [0, 0.6, -0.05], pitch: 10 }, spine: 0, chest: 0, neck: -6, head: -3, shrug: 0, protract: -2,
    foot: { at: [0.12, 0.2, -0.46], turn: 0, pitch: 80 }, knee: [0.1, -1, 0.3] };
  const kneelPadF = { shape: "box", size: [0.5, 0.06, 0.9], at: [0, 0.03, -0.15], colour: "pad" };
  const dn = (p) => [p[0], p[1] - 0.39, p[2] + 0.04];
  demos["apogee-kneeling-cable-fly"] = (() => {
    const d = standFly({ rest: dn(MID.rest), far: dn(MID.far), pulley: 1.11, body: KNEEL_BODY, dy: -0.39, steps: [
      "Set both pulleys at about the height of your chest when kneeling. Kneel on a pad between the towers with a handle in each hand, and your hips over your knees. Lean forward slightly.",
      "Start with your arms out to the sides, a little behind your shoulders.", sKeep,
      "Bring your hands together in front of your chest in a wide arc, as if hugging a tree.", sEnd,
      "Kneeling takes your legs out of it, so you can't swing. Keep your hips still and your ribs down.",
    ] });
    return { ...d, stance: "standing", equipment: [...d.equipment, kneelPadF] };
  })();
  // seated: the cables come from behind the sides
  demos["apogee-seated-cable-fly"] = {
    rest: { ...SEAT_REST, hand: { at: [0.877, 1.09, -0.232], ...FLY_GRIP, free: true }, elbow: [0.5, -1, 0.3] },
    far: { protract: -14, hand: { at: [0.065, 1.09, 0.52], ...FLY_GRIP, free: true }, elbow: [0.5, -1, 0.3] },
    arc: { hand: [0.23, 1.09, -0.12] },
    stance: "seated", rides: true,
    effort: { chest: -1, neck: 1, head: 2, shrug: 2 },
    lowers: false,
    time: { out: 1.5, back: 2.0 },
    view: { yaw: -40, tilt: 18, centre: [0, 0.95, 0.1], width: 2.4, height: 2.2 },
    equipment: [...pressSeat, ...crossTowers({ pulley: 1.09, z: -0.5 })],
    steps: [
      "Set both pulleys at about shoulder height, behind the seat. Sit with your back against the pad, a handle in each hand and your feet flat on the floor.",
      "Start with your arms out to the sides, a little behind your shoulders. Pull your shoulder blades back and down against the pad.", sKeep,
      "Bring your hands together in front of your chest in a wide arc, and squeeze for a moment.",
      "Let your arms open again under control, along the same arc, until you feel a stretch across your chest.",
      "Keep your back against the pad. If you have to throw your body forward to move the weight, it is too heavy.",
    ],
  };
  // ---- machine flyes: the machine fly of the torso batch, the hands on a path tilted up (incline) or down (decline), or one arm ----
  const SH = [0.23, 1.09, -0.12], FLY_R = 0.659;
  const onArc = (d) => { const n = Math.hypot(...d); return [SH[0] + FLY_R * d[0] / n, SH[1] + FLY_R * d[1] / n, SH[2] + FLY_R * d[2] / n]; };
  const machineFlyDemo = ({ tilt = 0, one = false, plates = false, steps }) => {
    const rest = onArc([0.647, -0.1 * tilt, -0.112]), far = onArc([-0.165, 0.25 * tilt, 0.64]);
    return {
      rest: { ...SEAT_REST, hand: { at: rest, ...FLY_GRIP, free: true }, elbow: [0.5, -1, 0.3],
        ...(one ? { other: { hand: { at: [0.2, 0.62, 0.15], bar: [-1, 0, 0], palm: [0, -1, 0] }, elbow: [1, -0.6, 0], grip: 0.5, protract: 0 } } : {}) },
      far: { protract: -14, hand: { at: far, ...FLY_GRIP, free: true }, elbow: [0.5, -1, 0.3] },
      arc: { hand: SH },
      stance: "seated",
      effort: { chest: -1, neck: 1, head: 2, shrug: 2 },
      lowers: false,
      time: { out: 1.5, back: 2.0 },
      view: { yaw: -40, tilt: 18, centre: [0, 0.95, 0.1], width: 2.4, height: 2.2 },
      equipment: [
        ...pressSeat,
        { ...handle, length: 0.17, ...(one ? { only: "l" } : {}) },
        ...overheadPivotF,
        ...(one ? [1] : [1, -1]).flatMap((side) => [
          { shape: "cable", radius: 0.02, from: [side * 0.23, 1.97, -0.12], offset: [0, 0.88, 0], side, on: "hands", colour: "frame" },
          { shape: "cable", radius: 0.02, start: [0, 0.88, 0], offset: [0, 0, 0], side, on: "hands", colour: "frame" },
          ...(plates ? [{ shape: "cable", radius: 0.06, start: [0, 0.3, 0], offset: [0, 0.55, 0], side, on: "hands", colour: "iron" }] : []),
        ]),
      ],
      steps,
    };
  };
  const overheadPivotF = [
    { shape: "box", size: [0.62, 0.07, 0.09], at: [0, 2.0, -0.12], colour: "frame" },
    { shape: "tube", radius: 0.025, ends: [[0, 2.0, -0.12], [0, 2.0, -0.34]], colour: "frame" },
    { shape: "box", size: [0.07, 0.7, 0.07], at: [0, 1.65, -0.34], colour: "frame" },
  ];
  const mSet = "Sit with your back against the pad and your feet flat on the floor, and take the handles with your arms out to the sides, a little behind your shoulders.";
  const mEnd = "Let your arms open again under control, along the same arc, until you feel a stretch across your chest. Set the stop so that it doesn't hurt the front of your shoulders.";
  demos["apogee-machine-incline-chest-fly"] = machineFlyDemo({ tilt: 1, steps: [
    "Set the seat so that the handles start at about the height of your shoulders, on a machine whose arms swing up and in. Pull your shoulder blades back and down against the pad.",
    mSet, sKeep,
    "Bring the handles up and together in front of your upper chest in a wide arc, and squeeze for a moment.", mEnd,
  ] });
  demos["apogee-machine-decline-chest-fly"] = machineFlyDemo({ tilt: -1, steps: [
    "Set the seat so that the handles start at about the height of your shoulders, on a machine whose arms swing down and in. Pull your shoulder blades back and down against the pad.",
    mSet, sKeep,
    "Bring the handles down and together in front of your lower chest in a wide arc, and squeeze for a moment.", mEnd,
  ] });
  demos["apogee-plate-loaded-chest-fly"] = machineFlyDemo({ plates: true, steps: [
    "Set the seat so that the handles are level with your shoulders or a little below. Load the plates on the pegs of the arms.",
    mSet, sKeep,
    "Bring the handles together in front of your chest in a wide arc, and squeeze for a moment.", mEnd,
  ] });
  demos["apogee-one-arm-machine-chest-fly"] = machineFlyDemo({ one: true, steps: [
    "Set the seat so that the handle is level with your shoulder or a little below. Rest your other hand on your thigh.",
    mSet.replace("the handles", "the handle").replace("your arms out", "your arm out"), sKeep,
    "Bring the handle across in front of your chest in a wide arc, and squeeze for a moment.",
    mEnd.replace("your arms open", "your arm open"),
    "Don't twist your trunk to move the handle. Do the same number of reps on the other side.",
  ] });

  // ---- pullovers: the arms swing about the shoulders over the head ----
  const PULL_BENCH = [
    { shape: "box", size: [0.3, 0.07, 1.0], at: [0, 0.463, -0.42], colour: "pad" },
    { shape: "box", size: [0.07, 0.05, 0.9], at: [0, 0.4, -0.42], colour: "frame" },
    ...[0.02, -0.72].flatMap((zz) => [
      { shape: "box", size: [0.06, 0.38, 0.06], at: [0, 0.2, zz], colour: "frame" },
      { shape: "box", size: [0.46, 0.04, 0.07], at: [0, 0.02, zz], colour: "frame" },
    ]),
  ];
  const PULL_BODY = { pelvis: { at: [0, 0.625, 0], pitch: -90 }, spine: -5, chest: -5, neck: 10, head: 4, shrug: -4, protract: -8,
    foot: { at: [0.23, 0.105, 0.4], turn: 14 }, knee: [0.25, 1, 0.3] };
  const PULL_BAR = { axis: [-1, 0, 0] };
  const pullover = ({ body = PULL_BODY, x = 0.07, rest, far, arc, bar, palm = [-1, 0, 0], restPalm, farPalm, elbow = [1, 0, -0.3], bench = PULL_BENCH, equipment, steps, warning, view }) => ({
    rest: { ...body, hand: { at: rest, bar, palm: restPalm ?? palm, free: true }, elbow },
    far: { protract: -14, hand: { at: far, bar, palm: farPalm ?? palm }, elbow },
    arc: { hand: arc },
    lowers: true,
    stance: "lying",
    effort: { chest: -1.5, neck: 1, head: 2, shrug: 3 },
    time: { out: 2.0, back: 1.4 },
    view: view ?? { yaw: -48, tilt: 14, centre: [0, 0.7, -0.45], width: 2.3, height: 1.9 },
    equipment: [...equipment, ...bench],
    steps,
    ...(warning === undefined ? {} : { warning }),
    ...(x === undefined ? {} : {}),
  });
  const dbOnLever = { on: "lever", pivot: [0.5, -0.49] };
  const dbHeld = [
    { shape: "tube", radius: 0.016, length: 0.17, at: [0, 1.09, -0.49], turn: 90, colour: "steel", ...dbOnLever },
    { shape: "tube", radius: 0.07, length: 0.085, at: [0, 1.205, -0.49], turn: 90, colour: "iron", ...dbOnLever },
    { shape: "tube", radius: 0.07, length: 0.085, at: [0, 0.975, -0.49], turn: 90, colour: "iron", ...dbOnLever },
  ];
  const pDown = "Keep your ribs down and your lower back flat on the bench, and don't let your hips rise.";
  const pBlades = "Pull your shoulder blades back and down, and keep them there for the whole set.";
  demos["Straight-Arm_Dumbbell_Pullover"] = pullover({ rest: [0.07, 1.135, -0.49], far: [0.07, 0.4435, -1.123], arc: [0.07, 0.5, -0.49],
    bar: [0, 1, 0], palm: [-1, 0, 0], equipment: dbHeld, view: { yaw: -48, tilt: 14, centre: [0, 0.7, -0.45], width: 2.3, height: 1.9 }, steps: [
      "Lie on a flat bench with your head near its end and your feet flat on the floor. Hold one dumbbell upright with both hands under its top plate, over your chest.",
      `${pBlades} Keep your arms nearly straight, with only a slight bend in your elbows, and keep that the whole way.`,
      "Lower the dumbbell in an arc over your face and behind your head, until your arms are about level with your body and you feel a stretch along your sides and chest.",
      pDown,
      "Bring the dumbbell back over your face to above your chest along the same arc, pulling with the muscles of your back and chest, not by bending your elbows.",
      "Straight arms make the lever longer, which suits the large muscles of your sides, so use a lighter weight than for the bent-arm version.",
    ], warning: "Keep a firm grip and use a lighter weight: the dumbbell travels over your face and head. Stop if you feel a pinch in your shoulders." });
  const barHeld = (plates = true) => [
    { shape: "tube", radius: 0.015, length: plates ? 2.2 : 0.5, on: "hands", colour: "steel" },
    ...(plates ? [
      ...both({ shape: "tube", radius: 0.22, length: 0.05, at: [0.8, 0, 0], on: "hands", colour: "iron" }),
      ...both({ shape: "tube", radius: 0.17, length: 0.04, at: [0.85, 0, 0], on: "hands", colour: "iron" }),
    ] : []),
  ];
  demos["Bent-Arm_Barbell_Pullover"] = pullover({ rest: [0.2, 1.05, -0.49], far: [0.2, 0.46, -1.04], arc: [0.2, 0.5, -0.49],
    bar: [-1, 0, 0], restPalm: [0, 0, 1], farPalm: [0, 1, 0], equipment: barHeld(), steps: [
      "Lie on a flat bench with your head near its end and your feet flat on the floor. Take a barbell with an overhand grip about shoulder width apart, over your chest.",
      `${pBlades} Bend your elbows to about 100 degrees, and keep that bend the whole way.`,
      "Lower the bar in an arc over your face and behind your head, until you feel a stretch along your sides and chest. Your elbows stay pointing forward, not out to the sides.",
      pDown,
      "Bring the bar back over your face to above your chest along the same arc.",
      "Use a lighter weight than for a press and a spotter or a light bar to start with: the bar travels over your face and head. Don't let your elbows flare out.",
    ], warning: "Keep a firm grip and use a lighter weight: the bar travels over your face and head. Stop if you feel a pinch in your shoulders." });
  const DEC_PULL = { ...DECLINE_BODY };
  demos["Wide-Grip_Decline_Barbell_Pullover"] = pullover({ body: DEC_PULL, rest: [0.35, 1.059, -0.623], far: [0.35, 0.241, -0.962], arc: [0.35, 0.495, -0.418],
    bar: [-1, 0, 0], restPalm: [0, 0.342, 0.94], farPalm: [0, 1, 0], elbow: [1, -0.103, -0.282], bench: declineBench, equipment: barHeld(),
    view: { yaw: -48, tilt: 14, centre: [0, 0.65, -0.4], width: 2.5, height: 2.0 }, steps: [
      "Set a bench to a slight decline, about 15 degrees, and hook your legs in at the high end, with your head at the low end. Take a barbell with an overhand grip, wider than your shoulders, over your chest.",
      `${pBlades} Keep your arms nearly straight, with only a slight bend in your elbows.`,
      "Lower the bar in an arc over your face and behind your head, until you feel a stretch along your sides and chest. Don't go further than your shoulders let you.",
      pDown,
      "Bring the bar back over your face to above your chest along the same arc.",
      "The wide grip and the decline make the bar travel further behind your head, so use a light weight and keep the arc smooth.",
    ], warning: "The bar travels over your face and head, and your head is low. Use a light weight, and ask for a spotter to hand you the bar." });
  demos["apogee-lying-cable-pullover"] = pullover({ x: 0.15, rest: [0.15, 1.12, -0.49], far: [0.15, 0.446, -1.108], arc: [0.15, 0.5, -0.49],
    bar: [-1, 0, 0], restPalm: [0, 0, 1], farPalm: [0, 1, 0], equipment: [
      ...barHeld(false),
      { shape: "cable", radius: 0.006, from: [0, 0.25, -1.65], on: "hands", colour: "steel" },
      { shape: "box", size: [0.1, 0.5, 0.14], at: [0, 0.25, -1.75], colour: "frame" },
      { shape: "box", size: [0.5, 0.05, 0.3], at: [0, 0.025, -1.7], colour: "frame" },
    ], steps: [
      "Set a pulley at the bottom of a cable tower, behind the head end of a flat bench. Lie on the bench with your head near its end and your feet flat on the floor, and take the bar with an overhand grip over your chest.",
      `${pBlades} Keep your arms nearly straight, with only a slight bend in your elbows.`,
      "Let the cable draw the bar in an arc over your face and behind your head, until you feel a stretch along your sides and chest.",
      pDown,
      "Bring the bar back over your face to above your chest along the same arc, pulling with the muscles of your back and chest.",
      "The cable keeps tension on your back and chest at the top too, where a dumbbell gets easy.",
    ] });
  // ---- straight-arm pulldowns: a standing hip hinge, the arms swing down about the shoulders ----
  const saStand = {
    pelvis: { at: [0, 0.99, -0.12], pitch: 18 }, spine: 0, chest: 0, neck: -8, head: -4, shrug: 0, protract: 0,
    foot: { at: [0.12, 0.105, 0.05], turn: 8 }, knee: [0.1, 0.4, 1],
    other: { foot: { at: [0.13, 0.105, -0.17], turn: 12 }, knee: [0.1, 0.4, 1] },
  };
  const saSteps = (grip, first) => [
    first ?? "Stand facing a high cable, about an arm's length back, with your feet hip width apart and your hips pushed back so your chest leans forward a little.",
    `Hold ${grip} with straight arms, reaching up and forward, with your elbows only slightly bent.`,
    "Pull your arms down in a wide arc, keeping them straight, until your hands reach your thighs. Squeeze the muscles of your sides at the bottom.",
    "Let the weight draw your arms back up under control to the start, feeling a stretch under your armpits.",
    "Keep your hips and chest still. If your body rocks, the weight is too heavy. Lifting straps are recommended, so your grip doesn't give out before your lats do.",
  ];
  const saDemo = ({ x, rest, far, bar, band = false, one = false, kneel = false, steps }) => {
    const body = kneel ? { ...KNEEL_BODY, pelvis: { at: [0, 0.6, -0.12], pitch: 18 }, foot: { at: [0.12, 0.2, -0.53], turn: 0, pitch: 80 }, neck: -8, head: -4, protract: 0 } : saStand;
    const handAt = (p) => [one ? 0.22 : x, p[0], p[1]];
    return {
      rest: { ...body, hand: { at: handAt(rest), bar: [-1, 0, 0], palm: [0, -0.6, 0.8], free: true }, elbow: [0.3, 0.6, 0.2],
        ...(one ? { other: { ...(body.other ?? {}), hand: { at: [0.3, kneel ? 0.62 : 1.0, -0.05], bar: [-1, 0, 0], palm: [0, -1, 0] }, elbow: [1, -0.6, 0], grip: 0.5 } } : {}) },
      far: { hand: { at: handAt(far), bar: [-1, 0, 0], palm: [0, 0, -1], free: true }, elbow: [0.3, 0.6, -0.4] },
      arc: { hand: [0.24, kneel ? 1.03 : 1.42, 0.05] },
      stance: "standing", rides: true,
      effort: { pelvis: { at: [0, -0.01, 0.012], pitch: 1 }, spine: 1, neck: 2, head: 1, shrug: 2 },
      time: { out: 1.3, back: 2.0 },
      view: { yaw: -35, tilt: 8, centre: [0, kneel ? 0.95 : 1.25, 0.3], width: 2.3, height: 2.7 },
      equipment: [
        { shape: "tube", radius: 0.014, length: bar, on: "hands", colour: "steel", ...(one ? { only: "l" } : {}) },
        { shape: "cable", radius: band ? 0.012 : 0.006, from: [one ? 0.22 : 0, 2.24, 0.82], on: "hands", ...(one ? { side: 1 } : {}), colour: band ? strapColour : "steel" },
        ...tower({ z: 1.2, height: 2.3, pulley: 2.24, reach: 0.38 }),
        ...(kneel ? [kneelPadF] : []),
        { shape: "straps", colour: strapColour },
      ],
      strapsRecommended: true,
      steps,
    };
  };
  demos["apogee-straight-arm-pulldown-ez-bar"] = saDemo({ x: 0.19, rest: [2.027, 0.403], far: [0.852, 0.25], bar: 0.4,
    steps: saSteps("an EZ bar on its inner bends, with your palms down and your hands about shoulder width apart") });
  demos["apogee-band-straight-arm-pulldown"] = saDemo({ x: 0.2, rest: [2.029, 0.404], far: [0.85, 0.249], bar: 0.3, band: true,
    steps: saSteps("a handle in each hand, with your palms down", "Anchor a band high, at the top of a door frame or a rack. Stand facing it, about an arm's length back, with your feet hip width apart and your hips pushed back so your chest leans forward a little.") });
  demos["apogee-one-arm-cable-lat-pullover"] = saDemo({ one: true, rest: [2.029, 0.404], far: [0.85, 0.249], bar: 0.12,
    steps: saSteps("a single handle with your palm facing down, and rest your other hand on your hip", "Stand facing a high cable, about an arm's length back, with your feet hip width apart and your hips pushed back so your chest leans forward a little. Stand a little to the side of the cable.") });
  demos["apogee-kneeling-cable-lat-pullover"] = saDemo({ x: 0.22, rest: [1.64, 0.404], far: [0.46, 0.249], bar: 0.5, kneel: true,
    steps: saSteps("the straight bar with your hands about shoulder width apart, palms down", "Kneel on a pad facing a high cable, about an arm's length back, with your hips over your knees and your chest leaning forward a little.") });
  demos["apogee-plate-loaded-lat-pullover"] = {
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
      "Adjust the seat so your shoulders are level with the machine's pivot, and sit back against the pad. Load the plates on the pegs of the lever.",
      "Reach up and forward and hold the handles with your arms only slightly bent, pointing overhead.",
      "Pull the handles down in a wide arc until your hands are in front of your hips, squeezing the muscles of your sides at the bottom.",
      "Let the handles rise slowly back to the start, feeling a stretch under your armpits.",
      "Keep your back against the pad and your shoulders down. Pull with your arms, not by swinging your body.",
    ],
  };
  const smithDecline = {
    ...barbellPress({ rest: 1.19, far: [0.8, -0.36], body: DECLINE_BODY, bench: declineBench, rack: smithRails(-0.36), view: { ...declineView, centre: [0, 0.98, -0.2], height: 2.6, width: 2.6 }, warning: undefined, steps: [
      "Set the bench to a slight decline, about 15 to 30 degrees, and place it so that the bar comes down on the lower part of your chest. Try this with the empty bar first, because the rails don't let you correct it later. Set the safety stops just below chest height.",
      "Hook your legs in at the high end. Lie back, and hold the bar a little wider than your shoulders.",
      "Pull your shoulder blades back and down, and keep them there for the whole set. Turn the bar to unhook it.",
      "Lower the bar slowly to the lower part of your chest, with your elbows at about 45 to 65 degrees from your body and under the bar. Touch lightly, without bouncing.",
      "Press up until your arms are straight. Turn the bar back onto its hooks when you are done.",
      "A steeper decline gives no more for your chest.",
    ] }),
  };
  demos.Smith_Machine_Decline_Press = smithDecline;
  demos.Decline_Smith_Press = smithDecline;
  return Object.fromEntries(Object.entries(demos).filter(([, v]) => v !== undefined));
}
