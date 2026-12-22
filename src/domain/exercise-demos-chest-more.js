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
      `${setup} Hold the bar wider than normal: about one and a half times your shoulder width, and no wider than the rings on the bar.`,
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
    "Wide-Grip_Barbell_Bench_Press": barbellPress({ x: 0.46, rest: 1.17, elbow: [0.35, -0.3, 1], steps: steps.wide }),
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
    Board_Press: barbellPress({ far: [0.888, -0.385], equipment: [{ shape: "box", size: [0.2, 0.085, 0.3], at: [0, 0.83, -0.385], on: "chest", colour: "pad" }], steps: [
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
  demos.Barbell_Guillotine_Bench_Press = barbellPress({ x: 0.46, rest: 1.17, far: [0.8, -0.52], elbow: [1, -0.4, 0.7], restElbow: [0.9, -0.25, 0.3], steps: [
    `${setup} Hold the bar wider than your shoulders, about one and a half times their width.`,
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
  demos["apogee-smith-machine-wide-grip-bench-press"] = smithFlatPress({ x: 0.46, rest: 1.17, elbow: [0.35, -0.3, 1], steps: [
    `${smithSet} Lie back with your feet flat on the floor, and hold the bar about one and a half times your shoulder width apart.`,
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
  demos["Wide-Grip_Decline_Barbell_Bench_Press"] = barbellPress({ x: 0.46, rest: 1.16, far: [0.8, -0.3], body: DECLINE_BODY, bench: declineBench, view: declineView, restElbow: [0.9, -0.25, 0.45], elbow: [0.35, -0.3, 1], warning: declineWarning, steps: [
    "Set the bench to a slight decline, about 15 to 30 degrees, and hook your legs in at the high end. Lie back with your eyes under the bar and hold it about one and a half times your shoulder width apart.",
    blades,
    "Lower the bar slowly to the lower part of your chest, with your elbows at about 60 to 75 degrees from your body.",
    touch,
    "Press the bar up until your arms are straight, with your shoulder blades staying put.",
    "A steeper decline gives no more for your chest and makes the bar harder to control.",
  ] });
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
