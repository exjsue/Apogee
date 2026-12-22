// The 3D demos of the remaining shoulder exercises: overhead presses, raises, rear delt work, upright rows and rotator cuff
// work. Same format and rules as src/domain/exercise-demos.js (read its header first); kept in a file of its own so that
// batches of demos do not collide. exercise-demos.js calls shoulderMoreDemos() with the equipment helpers that it defines
// (this file imports nothing from it, which would be a cycle) and adds what comes back to DEMOS.
// Form and its sources: the Hypertrophy Evidence Reference, "Exercise form" (shoulders). In short: a press goes up in the
// plane of the shoulder blade (the elbows about 30 to 45 degrees in front of the sides) with the forearms upright; raises
// stop at about shoulder height; rear delt work keeps the arms out at right angles to the trunk; an upright row stops with
// the elbows at about shoulder height.

import { solvePose, add, scale, unit } from "./body-rig.js";

// The shoulder for a body pose (the trunk only: the hand and foot lines are dummies).
const shoulderOf = (body) => solvePose({ elbow: [0, -1, 0], foot: { at: [0.13, 0.105, 0] }, knee: [0, 0, 1], ...body, hand: { at: [0.3, 1, 0.1], bar: [1, 0, 0], palm: [0, 0, 1] } }).bones["armSwing.l"].to;
// Where a hand is when the arm points `direction` from the shoulder, `reach` away (the middle of what it holds).
const reachFrom = (body, direction, reach = 0.7) => add(shoulderOf(body), scale(unit(direction), reach));
const sideOf = ([x, y, z]) => [x, y, z];

export const shoulderMoreDemos = ({ both, dumbbell, longBar, smithRails, tower, levers }) => {
  const demos = {};
  const ROWS = ["Upright_Barbell_Row", "Standing_Dumbbell_Upright_Row", "Dumbbell_One-Arm_Upright_Row", "apogee-wide-grip-upright-row", "Upright_Cable_Row", "apogee-rope-upright-row", "Upright_Row_-_With_Bands", "Smith_Machine_Upright_Row", "Smith_Machine_One-Arm_Upright_Row", "Cable_Rope_Rear-Delt_Rows"];

  // ---- bodies and benches ----
  const STAND = { pelvis: { at: [0, 1.03, -0.03], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 4, protract: 0,
    foot: { at: [0.13, 0.105, -0.052], turn: 8 }, knee: [0, 0, 1] };
  const SEATED = { pelvis: { at: [0, 0.6, 0], pitch: -5 }, spine: 0, chest: -1, neck: 0, head: 0, shrug: 0, protract: 0,
    foot: { at: [0.17, 0.105, 0.4], turn: 10 }, knee: [0.15, 1, 0.4] };
  const FLOOR = { pelvis: { at: [0, 0.14, 0], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
    foot: { at: [0.13, 0.105, 0.9], turn: 4 }, knee: [0, 1, 0] };
  const UP = 0.45; // how much lower the hands are, seated
  const seat = [
    { shape: "box", size: [0.36, 0.07, 0.36], at: [0, 0.455, -0.03], colour: "pad" },
    { shape: "box", size: [0.07, 0.42, 0.07], at: [0, 0.21, -0.03], colour: "frame" },
    { shape: "box", size: [0.34, 1.0, 0.08], at: [0, 1.0, -0.2], pitch: -5, colour: "pad" },
    { shape: "box", size: [0.07, 1.5, 0.07], at: [0, 0.8, -0.36], pitch: -5, colour: "frame" },
    { shape: "box", size: [0.07, 0.05, 1.0], at: [0, 0.025, 0.05], colour: "frame" },
    { shape: "box", size: [0.5, 0.05, 0.07], at: [0, 0.025, -0.4], colour: "frame" },
  ];
  const mat = [{ shape: "box", size: [0.6, 0.03, 1.5], at: [0, 0.015, 0.4], colour: "pad" }];
  const NO_ARCH = "Keep your ribs down and your lower back flat, without leaning back.";
  const BACK_ON_PAD = "Keep your back against the pad and your feet flat on the floor.";

  // ---- overhead presses ----
  // `hands`: the hand of a press at rest (at the shoulders) and far (overhead), as for a standing barbell press, in the
  // standing body; seated, everything is 0.45 lower.
  const press = ({ seated, floor, hands, bar = [-1, 0, 0], palm = [0, 0.2, 1], farBar = bar, farPalm = palm, restElbow = [0.6, -0.4, 1], farElbow = [1, -0.4, 0.5],
    via = [0, 0, 0.06], equipment, steps, warning, time = { out: 1.8, back: 1.5 }, view, other, through, farOther, shrug = 22, sway }) => {
    const down = seated ? UP : floor ? 0.905 : 0, dz = seated ? -0.02 : 0;
    const at = ([x, y, z]) => [x, y - down, z + dz];
    const body = floor ? FLOOR : seated ? SEATED : STAND;
    return {
      rest: { ...body, hand: { at: at(hands[0]), bar, palm, free: true }, upright: 1, elbow: restElbow, ...(other === undefined ? {} : { other: other.rest }) },
      far: { shrug: seated || floor ? shrug - 4 : shrug, neck: -4, hand: { at: at(hands[1]), bar: farBar, palm: farPalm }, elbow: farElbow, ...(other === undefined ? {} : { other: other.far }) },
      ...(via === null ? {} : { via }),
      sway: sway ?? (seated || floor ? { neck: -8, head: -6 } : { pelvis: { at: [0, -0.006, 0.014] }, chest: -2, neck: -8, head: -6 }),
      ...(through === undefined ? {} : { through }),
      stance: seated || floor ? "seated" : "standing", rides: true,
      effort: seated || floor ? { chest: -0.5, neck: -1, shrug: 5 } : { pelvis: { at: [0, -0.01, 0.032], pitch: -2 }, neck: -1, shrug: 5 },
      time,
      view: view ?? { yaw: -40, tilt: 8, centre: [0, seated ? 0.95 : floor ? 0.7 : 1.22, 0], width: 1.9, height: 2.9 },
      equipment: [...equipment, ...(seated ? seat : floor ? mat : [])],
      steps, ...(warning === undefined ? {} : { warning }),
    };
  };

  // Dumbbells.
  const dbSteps = ({ seated, neutral, one = false, alt = false }) => [
    seated ? "Set a bench with a upright back pad. Sit with your back against it and your feet flat on the floor, and bring the dumbbells to your shoulders."
      : "Stand with your feet about hip width apart and bring the dumbbells to your shoulders. Squeeze your buttocks and brace your middle.",
    neutral ? "Hold them with your palms facing each other, and your elbows a little in front of your sides."
      : "Hold them with your palms facing forward, and your elbows a little in front of your sides, at about 30 to 45 degrees.",
    alt ? "Press one dumbbell up until your arm is almost straight, while the other stays at your shoulder."
      : one ? "Press the dumbbell up until your arm is almost straight. Keep your other arm still, and don't lean to the side."
        : "Press both dumbbells up until your arms are almost straight, with the dumbbells over your shoulders.",
    "Keep your forearms upright, so that each dumbbell stays over its elbow. Don't let your wrists bend back.",
    alt ? "Lower it under control to your shoulder, then press the other. Each rep is one side." : "Lower them under control to your shoulders.",
    seated ? BACK_ON_PAD : NO_ARCH,
  ];
  const DB = { hands: [[0.35, 1.58, 0.08], [0.3, 2.27, -0.04]], equipment: [...dumbbell] };
  const DB_NEUTRAL = { ...DB, hands: [[0.33, 1.58, 0.08], [0.29, 2.27, -0.04]], bar: [0, 0, 1], palm: [-1, 0, 0], restElbow: [0.7, -0.4, 1], farElbow: [1, -0.4, 0.6] };
  // The other arm, one-arm presses: hanging, the hand resting on the thigh (as a seated arm does) or at the side.
  const idleArm = (seated) => ({ hand: { at: seated ? [0.3, 0.75, 0.3] : [0.3, 0.97, 0.0], bar: [1, 0, 0], palm: [0, 0, 1] }, elbow: [0.3, -1, -0.2], grip: 0.5 });
  const oneArm = (seated) => { const idle = idleArm(seated); return { rest: idle, far: idle }; };

  demos.Dumbbell_Shoulder_Press = press({ ...DB, seated: true, steps: dbSteps({ seated: true }) });
  demos.Seated_Dumbbell_Press = press({ ...DB, seated: true, steps: dbSteps({ seated: true }) });
  demos.Standing_Dumbbell_Press = press({ ...DB, steps: dbSteps({}) });
  demos["Standing_Palms-In_Dumbbell_Press"] = press({ ...DB_NEUTRAL, steps: dbSteps({ neutral: true }) });
  demos["apogee-seated-dumbbell-press-neutral-grip"] = press({ ...DB_NEUTRAL, seated: true, steps: dbSteps({ seated: true, neutral: true }) });
  demos["Standing_Palm-In_One-Arm_Dumbbell_Press"] = press({ ...DB_NEUTRAL, other: oneArm(false), steps: dbSteps({ neutral: true, one: true }) });
  demos["Dumbbell_One-Arm_Shoulder_Press"] = press({ ...DB, other: oneArm(false), steps: dbSteps({ one: true }) });

  // Standing alternating press: one dumbbell is up while the other is at the shoulder, then they swap (one arm goes up as the other comes down).
  demos.Standing_Alternating_Dumbbell_Press = (() => {
    const [low, high] = DB.hands, upElbow = [1, -0.4, 0.5], downElbow = [0.6, -0.4, 1];
    const d = press({ ...DB, steps: dbSteps({ alt: true }), time: { out: 1.5, back: 1.5 }, via: null,
      other: { rest: { hand: { at: low, bar: [-1, 0, 0], palm: [0, 0.2, 1], free: true }, elbow: downElbow, upright: 1 }, far: { hand: { at: high, bar: [-1, 0, 0], palm: [0, 0.2, 1], free: true }, elbow: upElbow } } });
    return { ...d, rest: { ...d.rest, shrug: 14, hand: { ...d.rest.hand, at: high }, elbow: upElbow }, far: { ...d.far, hand: { ...d.far.hand, at: low }, elbow: downElbow, shrug: 14, neck: 0 }};
  })();

  // Arnold press: starts with the palms facing you, elbows in front, and turns the hands as it presses.
  const arnold = (seated) => {
    const d = press({ ...DB, seated, steps: [
      seated ? "Set a bench with an upright back pad and sit with your back against it, your feet flat on the floor. Hold the dumbbells in front of your chest with your palms facing you and your elbows in front of you."
        : "Stand tall with the dumbbells in front of your chest, your palms facing you and your elbows in front of you.",
      "Press up and turn your hands outwards as you go, so that your palms face forward when your arms are almost straight.",
      "Your elbows swing out to the sides and your palms face forward just before the top. The dumbbells end over your shoulders.",
      "Lower them under control, turning your palms back towards you as the dumbbells come down in front of your chest.",
      "Go smoothly and use less weight than for an ordinary press: the turn makes it harder.",
      seated ? BACK_ON_PAD : NO_ARCH,
    ], bar: [-1, 0, 0], palm: [0, 0, -1], farBar: [-1, 0, 0], farPalm: [0, 0, 1], restElbow: [0.1, -0.5, 1], farElbow: [1, -0.4, 0.5], time: { out: 2.0, back: 1.8 } });
    // the hands start in front of the chest, their bar across, and half way the dumbbells are in line with the forearms' direction
    const lowHand = [0.2, 1.46, 0.2];
    return { ...d, rest: { ...d.rest, hand: { ...d.rest.hand, at: seated ? [lowHand[0], lowHand[1] - UP, lowHand[2]] : lowHand, bar: [-1, 0, 0], palm: [0, 0, -1] } },
      through: [[0.5, { hand: { bar: [0, 0, 1], palm: [-1, 0, 0] } }]] };
  };
  demos.Arnold_Dumbbell_Press = arnold(true);
  demos["apogee-seated-arnold-press"] = arnold(true);

  // Barbell: seated (the back on a pad) or standing, hands a little wider than the shoulders.
  const BAR = { hands: [[0.39, 1.58, 0.1], [0.39, 2.3, -0.05]], equipment: [...longBar] };
  const barSteps = (seated) => [
    seated ? "Set the bench's back upright and sit with your back against it, your feet flat on the floor. Lift the bar from the rack and hold it on the front of your shoulders, hands just outside them."
      : "Stand with your feet about hip width apart, the bar resting on the front of your shoulders and your hands just outside them.",
    seated ? "Brace your middle and keep your back against the pad."
      : "Squeeze your buttocks and brace your middle, so your ribs stay down and your lower back doesn't arch.",
    "Keep your forearms upright. Press the bar straight up, moving your head back a little so the bar passes your face.",
    "Once the bar is past your forehead, push your head forward again until your arms are almost straight and the bar is over the middle of your feet.",
    "Lower the bar to your shoulders under control, moving your head back again to let it pass.",
  ];
  demos.Seated_Barbell_Military_Press = press({ ...BAR, seated: true, steps: barSteps(true),
    warning: "Use a rack with safety bars set just below your lowest point. Keep your back on the pad and don't arch it to finish a rep." });
  demos.Barbell_Shoulder_Press = press({ ...BAR, seated: true, steps: barSteps(true),
    warning: "Use a rack with safety bars set just below your lowest point. Keep your back on the pad and don't arch it to finish a rep." });

  // Smith machine: the bar runs on rails, so the hands go straight up.
  const smith = (seated, extra = {}) => press({ hands: [[0.39, 1.58, 0.06], [0.39, 2.28, 0.06]], equipment: [...longBar, ...smithRails(0.06, -0.14)], seated, via: null,
    farElbow: [1, -0.4, 0.3], restElbow: [0.6, -0.4, 1],
    steps: [
      seated ? "Put the bench in the middle, with its back upright, so that the bar comes down just in front of your face. Try it with the empty bar first, because the rails don't let you correct it later."
        : "Stand so that the bar comes down just in front of your face. Try it with the empty bar first, because the rails don't let you correct it later.",
      "Set the safety stops just below your chin. Hold the bar a little wider than your shoulders and turn it to unhook it.",
      "Keep your forearms upright. Press the bar straight up until your arms are almost straight.",
      "Lower it under control to your chin or upper chest, and don't bounce it.",
      "Turn the bar back onto its hooks when you are done. " + (seated ? BACK_ON_PAD : NO_ARCH),
    ], ...extra });
  demos.Smith_Machine_Overhead_Shoulder_Press = smith(true);
  demos["apogee-standing-smith-machine-shoulder-press"] = smith(false);


  // Behind the neck: the bar on the upper back, hands wide, elbows out to the sides under the hands. Only for those whose
  // shoulders let the arms go back without strain.
  const BEHIND = { hands: [[0.52, 1.72, -0.13], [0.5, 2.2, -0.1]], restElbow: [0.9, -0.6, -0.3], farElbow: [1, -0.4, -0.3], via: null, equipment: [...longBar] };
  const behindSteps = (how) => [
    how === "seated" ? "Sit with your back against an upright pad, your feet flat on the floor, and rest the bar on the back of your shoulders, just below your neck."
      : how === "smith" ? "Set the bench or stand so that the bar comes down just behind your head. Rest the bar on the back of your shoulders, just below your neck. Set the safety stops there, because the rails don't let you correct it later."
        : "Rest the bar on the back of your shoulders, just below your neck, with your hands wide and your elbows out to the sides under the bar.",
    "Only do this if you can take your arms back that far without pain or arching your back. If not, press in front of your head instead.",
    "Press the bar straight up, over the back of your head, until your arms are almost straight.",
    "Lower it under control to the back of your shoulders. Don't go lower than that, and keep your head still, not pushed forward.",
    how === "seated" ? BACK_ON_PAD : NO_ARCH,
  ];
  const BEHIND_WARNING = "Stop if your shoulders pinch or your lower back arches. Use a light bar and keep your head still.";
  demos.Standing_Barbell_Press_Behind_Neck = press({ ...BEHIND, steps: behindSteps("standing"), warning: BEHIND_WARNING });
  demos["apogee-seated-behind-the-neck-press"] = press({ ...BEHIND, seated: true, steps: behindSteps("seated"), warning: BEHIND_WARNING });
  demos["apogee-smith-machine-behind-the-neck-press"] = press({ ...BEHIND, seated: true, hands: [[0.52, 1.72, -0.13], [0.5, 2.2, -0.13]], equipment: [...longBar, ...smithRails(-0.13, -0.14)],
    steps: behindSteps("smith"), warning: BEHIND_WARNING });

  // Bradford press: the bar goes from in front of the face to behind the head and back, never up to lockout.
  const bradford = (steps) => ({ ...press({ hands: [[0.4, 1.78, 0.1], [0.5, 1.78, -0.12]], restElbow: [0.6, -0.5, 1], farElbow: [0.9, -0.5, -0.4], via: null, equipment: [...longBar], time: { out: 2.2, back: 2.2 }, steps,
    warning: "Use a light bar, and go only as far back as your shoulders let you without strain.",
    through: [[0.5, { hand: { at: [0.44, 2.22, -0.04] } }]] }) });
  const BRADFORD_STEPS = [
    "Stand with your feet about hip width apart, the bar at your collarbones in front, and your hands a little wider than your shoulders.",
    "Press the bar up over your head until it is just above your forehead, then carry it back and down to the back of your shoulders without locking your arms out.",
    "Without stopping, press it back up over your head and lower it to the front again. The bar travels in a loop, and the tension on your shoulders never lets go.",
    "Use a lot less weight than for a normal press, and keep your ribs down and your head still.",
  ];
  demos.Standing_Bradford_Press = bradford(BRADFORD_STEPS);
  demos.Bradford_Rocky_Presses = bradford(BRADFORD_STEPS);

  // Z press: sitting on the floor with the legs straight out, so the legs and hips can't help.
  demos["apogee-z-press"] = press({ ...BAR, floor: true, steps: [
    "Sit on the floor with your legs straight out in front of you, feet about hip width apart, and the bar at your shoulders on a rack or held by a partner.",
    "Sit tall and brace your middle. Your legs can't help you here, so the weight will be much lower than for a standing press.",
    "Press the bar straight up, moving your head back a little so the bar passes your face, until your arms are almost straight.",
    "Lower it to your shoulders under control, and don't lean back.",
  ], warning: "Start with an empty bar. If your lower back rounds or arches, stop and use less weight." });


  // Swiss bar and trap bar: neutral-grip handles, so the palms face each other.
  const NEUTRAL_BAR = { bar: [0, 0, 1], palm: [-1, 0, 0], restElbow: [0.7, -0.4, 1], farElbow: [1, -0.4, 0.6] };
  const swissBar = [
    ...[1, -1].flatMap((side) => [
      { shape: "tube", radius: 0.014, ends: [[side * 0.2, 0, -0.1], [side * 0.2, 0, 0.12]], on: "hands", colour: "steel" },
      { shape: "tube", radius: 0.014, ends: [[side * 0.2, 0, 0.16], [side * 1.1, 0, 0.16]], on: "hands", colour: "steel" },
      { shape: "tube", radius: 0.014, ends: [[side * 0.2, 0, 0.12], [side * 0.2, 0, 0.16]], on: "hands", colour: "steel" },
      { shape: "tube", radius: 0.22, ends: [[side * 0.8, 0, 0.16], [side * 0.85, 0, 0.16]], on: "hands", colour: "iron" },
    ]),
  ];
  const trapBar = [
    ...[1, -1].flatMap((side) => [
      { shape: "tube", radius: 0.014, ends: [[side * 0.27, 0, -0.13], [side * 0.27, 0, 0.13]], on: "hands", colour: "steel" },
      { shape: "tube", radius: 0.014, ends: [[side * 0.27, 0, 0.13], [0, 0, 0.3]], on: "hands", colour: "steel" },
      { shape: "tube", radius: 0.014, ends: [[side * 0.27, 0, -0.13], [0, 0, -0.22]], on: "hands", colour: "steel" },
    ]),
    { shape: "tube", radius: 0.014, ends: [[0, 0, 0.3], [0, 0, 0.9]], on: "hands", colour: "steel" },
    { shape: "tube", radius: 0.014, ends: [[0, 0, -0.22], [0, 0, -0.82]], on: "hands", colour: "steel" },
    { shape: "tube", radius: 0.22, ends: [[0, 0, 0.62], [0, 0, 0.67]], on: "hands", colour: "iron" },
    { shape: "tube", radius: 0.22, ends: [[0, 0, -0.55], [0, 0, -0.6]], on: "hands", colour: "iron" },
  ];
  const neutralBarSteps = (name) => [
    "Stand with your feet about hip width apart, with the " + name + " resting on the front of your shoulders and your palms facing each other.",
    "Squeeze your buttocks and brace your middle, so your ribs stay down and your lower back doesn't arch.",
    "Keep your forearms upright and press straight up until your arms are almost straight. You don't need to move your head much: the neutral grip keeps the bar close and out of your way.",
    "Lower it to your shoulders under control.",
  ];
  demos["apogee-swiss-bar-overhead-press"] = press({ ...NEUTRAL_BAR, hands: [[0.2, 1.58, 0.1], [0.2, 2.28, 0.0]], equipment: swissBar, steps: neutralBarSteps("Swiss bar"),
    warning: "Don't lean back or arch your lower back to finish a rep. If it stalls, lower the bar to your shoulders." });
  demos["apogee-trap-bar-overhead-press"] = press({ ...NEUTRAL_BAR, hands: [[0.27, 1.58, 0.08], [0.27, 2.28, 0.0]], equipment: trapBar, steps: neutralBarSteps("trap bar's handles"),
    warning: "Don't lean back or arch your lower back to finish a rep. If it stalls, lower the bar to your shoulders." });

  // ---- cable and band presses ----
  const handleOn = { shape: "tube", radius: 0.014, length: 0.12, on: "hand", colour: "steel" };
  // Two low pulleys behind the body: a cable from each to a hand.
  const lowCables = (sides = [1, -1]) => [
    ...sides.flatMap((side) => [
      { shape: "box", size: [0.08, 1.2, 0.1], at: [side * 0.8, 0.6, -0.55], colour: "frame" },
      { shape: "box", size: [0.4, 0.05, 0.1], at: [side * 0.8, 0.025, -0.55], colour: "frame" },
      { shape: "tube", radius: 0.045, length: 0.05, at: [side * 0.8, 0.25, -0.5], turn: 90, colour: "steel" },
      { shape: "cable", radius: 0.006, from: [side * 0.8, 0.25, -0.5], on: "hands", side, colour: "steel" },
    ]),
    handleOn,
  ];
  const cableSteps = ({ seated, one, alt }) => [
    seated ? "Set the pulleys low, behind your seat. Sit with your back against an upright pad and your feet flat on the floor, a handle in each hand, and bring them to your shoulders."
      : "Set the pulleys low, behind you. Stand with your feet about hip width apart, a handle in each hand, and bring them to your shoulders.",
    "Hold them with your palms facing forward and your elbows a little in front of your sides.",
    alt ? "Press one handle up until your arm is almost straight while the other stays at your shoulder, then lower it and press the other."
      : one ? "Press the handle up until your arm is almost straight. Keep your other arm still and don't lean to the side."
        : "Press both handles up until your arms are almost straight.",
    "Keep your forearms upright, so that each handle stays over its elbow. The cable gives even tension, also at the bottom.",
    "Lower them under control to your shoulders. " + (seated ? BACK_ON_PAD : NO_ARCH),
  ];
  const CABLE = { hands: DB.hands, bar: [-1, 0, 0], palm: [0, 0.2, 1] };
  demos.Cable_Shoulder_Press = press({ ...CABLE, equipment: lowCables(), steps: cableSteps({}) });
  demos.Seated_Cable_Shoulder_Press = press({ ...CABLE, seated: true, equipment: lowCables(), steps: cableSteps({ seated: true }) });
  demos["apogee-one-arm-cable-shoulder-press"] = press({ ...CABLE, equipment: lowCables([1]), other: oneArm(false), steps: cableSteps({ one: true }) });
  demos.Alternating_Cable_Shoulder_Press = (() => {
    const [low, high] = DB.hands, upElbow = [1, -0.4, 0.5], downElbow = [0.6, -0.4, 1], grip = { bar: [-1, 0, 0], palm: [0, 0.2, 1], free: true };
    const d = press({ ...CABLE, equipment: lowCables(), steps: cableSteps({ alt: true }), time: { out: 1.5, back: 1.5 }, via: null,
      other: { rest: { hand: { at: low, ...grip }, elbow: downElbow, upright: 1 }, far: { hand: { at: high, ...grip }, elbow: upElbow } } });
    return { ...d, rest: { ...d.rest, shrug: 14, hand: { ...d.rest.hand, at: high }, elbow: upElbow }, far: { ...d.far, shrug: 14, hand: { ...d.far.hand, at: low }, elbow: downElbow, neck: 0 } };
  })();

  // A band that goes from under the feet to the hands.
  demos["Shoulder_Press_-_With_Bands"] = press({ ...CABLE, equipment: [
    ...[1, -1].map((side) => ({ shape: "cable", radius: 0.008, from: [side * 0.13, 0.03, -0.05], on: "hands", side, colour: "frame" })),
    handleOn,
  ], steps: [
    "Stand on the middle of a resistance band with your feet about hip width apart, and hold an end in each hand at your shoulders, palms facing forward.",
    "Squeeze your buttocks and brace your middle, so your ribs stay down and your lower back doesn't arch.",
    "Press both hands straight up until your arms are almost straight. The band gets harder the higher you go.",
    "Lower them under control to your shoulders. Use a band that lets you finish all the reps with your elbows under your hands.",
  ] });


  // ---- raises: the arm swings about the shoulder, the elbow keeping its slight bend ----
  const SHOULDER = { stand: shoulderOf(STAND), seated: shoulderOf(SEATED) };
  const NO_SWING = "Don't swing your body to get the weight up. If you have to, it's too heavy.";
  // A raise from hanging (`from`, a direction from the shoulder) to `to`.
  const raise = ({ seated, from = [0.1, -1, 0.15], to, grip, farGrip = grip, elbow = [0.4, 0, -1], farElbow = [0.2, 0.3, -1], equipment, steps, warning, other, body, time = { out: 1.3, back: 2.0 }, sway, tilt = 16, reach = 0.7, view, shoulder, arc = true, stance, effort, farBody = {}, through }) => {
    const trunk = body ?? (seated ? SEATED : STAND), sh = shoulder ?? SHOULDER[seated ? "seated" : "stand"];
    const at = (direction) => Array.isArray(direction) ? add(sh, scale(unit(direction), reach)) : add(sh, direction.rel);
    return {
      rest: { ...trunk, hand: { at: at(from), ...grip, free: true }, elbow, ...(other === undefined ? {} : { other: other.rest }) },
      far: { chest: -3, neck: 1, shrug: 6, hand: { at: at(to), ...farGrip }, elbow: farElbow, ...farBody, ...(other === undefined ? {} : { other: other.far }) },
      ...(arc ? { arc: { hand: Array.isArray(arc) ? arc : sh } } : {}),
      ...(sway === undefined ? {} : { sway }), ...(through === undefined ? {} : { through }),
      stance: stance ?? (seated ? "seated" : "standing"), rides: true,
      effort: effort ?? (seated ? { chest: -1, neck: 3, head: 2, shrug: 3 } : { pelvis: { at: [0, -0.014, 0.016], pitch: -1 }, chest: -2, neck: 3, head: 2, shrug: 3 }),
      time,
      view: view ?? { yaw: -30, tilt, centre: [0, seated ? 0.65 : 1.05, 0.05], width: 2.4, height: 2.2 },
      equipment: [...equipment, ...(seated ? seat : [])],
      steps, ...(warning === undefined ? {} : { warning }),
    };
  };
  const SIDE_GRIP = { bar: [0, 0, 1], palm: [-1, 0, 0] }, SIDE_FAR = { bar: [-0.2, 0, 1], palm: [0, -1, 0] };
  const lateralSteps = ({ seated, one, alt, cable, extra }) => [
    seated ? "Sit upright on a bench with your feet flat on the floor and " + (cable ? "the handle in your hand" : "a dumbbell in each hand") + " at your sides, palms facing in, with a slight bend in your elbows."
      : "Stand tall with " + (cable ? "the handle in your hand across the front of your thigh" : "a dumbbell in each hand at your sides") + ", palms facing in, with a slight bend in your elbows.",
    alt ? "Raise one arm out to the side, a little in front of your body, leading with your elbow, while the other stays at your side."
      : one ? "Raise your arm out to the side, a little in front of your body, leading with your elbow. Keep your other arm still."
        : "Raise your arms out to the sides, a little in front of your body, leading with your elbows.",
    "Stop when your hands are about level with your shoulders. Don't shrug.",
    "Lower " + (alt ? "it" : one ? "it" : "them") + " under control, keeping the slight bend in your elbows." + (cable ? " The cable keeps the tension on even at the bottom." : ""),
    extra ?? NO_SWING,
  ];
  const lat = { to: [1, 0, 0.27], grip: SIDE_GRIP, farGrip: SIDE_FAR };

  demos.Seated_Side_Lateral_Raise = raise({ ...lat, seated: true, equipment: [...dumbbell], steps: lateralSteps({ seated: true }) });
  demos["One-Arm_Side_Laterals"] = raise({ ...lat, equipment: [...dumbbell], other: oneArm(false), steps: lateralSteps({ one: true }) });
  demos["apogee-one-arm-seated-dumbbell-lateral-raise"] = raise({ ...lat, seated: true, equipment: [...dumbbell], other: oneArm(true), steps: lateralSteps({ seated: true, one: true }) });
  demos.Power_Partials = raise({ ...lat, from: [0.9, -0.7, 0.3], equipment: [...dumbbell], elbow: [0.2, 0.3, -1],
    steps: [
      "Stand tall with a dumbbell in each hand, arms out from your sides at about 45 degrees, palms facing down and a slight bend in your elbows.",
      "Raise your arms out to the sides until your hands are level with your shoulders.",
      "Lower them only to where you started, never all the way to your sides, so that your side delts never get a rest.",
      "Use a light weight and go for many reps. The small range is what makes this a burnout.",
      NO_SWING,
    ] });
  demos.Power_Partials.rest.hand = { ...demos.Power_Partials.rest.hand, ...SIDE_FAR };
  demos.Dumbbell_Scaption = raise({ to: [0.85, 0.05, 0.5], grip: SIDE_GRIP, farGrip: { bar: [-0.5, 0, 0.86], palm: [0, -1, 0] }, equipment: [...dumbbell], farElbow: [0.3, 0.3, -1],
    steps: [
      "Stand tall with a dumbbell in each hand at your sides, palms facing in, and a slight bend in your elbows.",
      "Raise your arms diagonally forward, in a V about 30 degrees in front of your sides: this is the plane your shoulder blades sit in, and it is kinder to your shoulders than raising straight out.",
      "Stop when your hands are about level with your shoulders. Don't shrug.",
      "Lower them under control.",
      NO_SWING,
    ] });

  // Cable lateral raises: the cable runs from a low pulley on the other side, across the front of the body.
  const sideTower = (side) => [
    { shape: "box", size: [0.1, 2.3, 0.14], at: [side * 0.95, 1.15, 0.3], colour: "frame" },
    { shape: "box", size: [0.3, 0.05, 0.3], at: [side * 0.95, 0.025, 0.3], colour: "frame" },
    { shape: "box", size: [0.16, 0.7, 0.1], at: [side * 0.95, 0.45, 0.34], colour: "iron" },
    { shape: "tube", radius: 0.045, length: 0.05, at: [side * 0.9, 0.2, 0.3], turn: 90, colour: "steel" },
  ];
  const crossCable = (side) => ({ shape: "cable", radius: 0.006, from: [-side * 0.9, 0.2, 0.3], on: "hands", side, colour: "steel" });
  const CABLE_FROM = [-0.15, -1, 0.3];
  demos["Standing_Low-Pulley_Deltoid_Raise"] = raise({ ...lat, from: CABLE_FROM, equipment: [handleOn, ...sideTower(-1), crossCable(1)], other: oneArm(false), steps: lateralSteps({ one: true, cable: true }) });
  demos["Bent_Over_Low-Pulley_Side_Lateral"] = raise({ ...lat, from: CABLE_FROM, equipment: [handleOn, ...sideTower(-1), crossCable(1)], other: oneArm(false), steps: lateralSteps({ one: true, cable: true }) });
  demos.Cable_Seated_Lateral_Raise = raise({ ...lat, seated: true, from: CABLE_FROM, equipment: [handleOn, ...sideTower(-1), crossCable(1)], other: oneArm(true), steps: lateralSteps({ seated: true, one: true, cable: true }) });
  demos["apogee-two-arm-cable-lateral-raise"] = raise({ ...lat, from: [-0.15, -1, 0.3], equipment: [handleOn, ...sideTower(1), ...sideTower(-1), crossCable(1), crossCable(-1)],
    steps: ["Stand between two cable towers with the pulleys low. Take the handle from the opposite tower in each hand, so that the cables cross in front of your thighs.",
      ...lateralSteps({ cable: true }).slice(1)] });
  demos["apogee-cuff-cable-lateral-raise"] = raise({ ...lat, from: CABLE_FROM, equipment: [{ shape: "tube", radius: 0.04, length: 0.07, at: [0, 0.12, 0], on: "hand", colour: "pad" }, ...sideTower(-1), crossCable(1)], other: oneArm(false),
    steps: ["Strap the cuff round your wrist and stand sideways to a low pulley, with the cable across the front of your thighs.", ...lateralSteps({ one: true, cable: true }).slice(1)] });


  // ---- front raises: the arms swing forward about the shoulders, up to about eye level ----
  const FRONT_GRIP = { bar: [1, 0, 0], palm: [0, 0, -1] }, FRONT_FAR = { bar: [1, 0, 0], palm: [0, -1, 0] };
  const front = { from: [0.0, -1, 0.3], to: [0, 0.12, 1], grip: FRONT_GRIP, farGrip: FRONT_FAR, elbow: [0.3, 0, -1], farElbow: [0.3, -1, 0] };
  const frontSteps = ({ what, one, alt, seated, cable }) => [
    seated ? "Sit upright on a bench with your feet flat on the floor and " + what + " in front of your thighs, palms facing your thighs." : "Stand tall with " + what + " in front of your thighs, palms facing your thighs.",
    "Keep a slight bend in your elbows and brace your middle.",
    alt ? "Raise one arm straight in front of you, while the other stays down." : one ? "Raise your arm straight in front of you, keeping your other arm still." : "Raise your arms straight in front of you.",
    "Stop when your hands are about level with your eyes. Don't shrug and don't lean back.",
    "Lower " + (alt || one ? "it" : "them") + " under control." + (cable ? " The cable keeps the tension on at the bottom." : ""),
    NO_SWING + " Your front delts already work hard in presses and chest work, so a few sets are enough.",
  ];
  demos.Front_Dumbbell_Raise = raise({ ...front, equipment: [...dumbbell], steps: frontSteps({ what: "a dumbbell in each hand" }) });
  demos["Front_Two-Dumbbell_Raise"] = raise({ ...front, equipment: [...dumbbell], steps: frontSteps({ what: "a dumbbell in each hand" }) });
  demos["apogee-seated-dumbbell-front-raise"] = raise({ ...front, seated: true, equipment: [...dumbbell], steps: frontSteps({ what: "a dumbbell in each hand", seated: true }) });
  demos["apogee-alternating-dumbbell-front-raise"] = (() => {
    const low = reachFrom(STAND, front.from, 0.7), high = reachFrom(STAND, front.to, 0.7);
    const d = raise({ ...front, equipment: [...dumbbell], steps: frontSteps({ what: "a dumbbell in each hand", alt: true }),
      other: { rest: { hand: { at: high, ...FRONT_FAR, free: true }, elbow: front.farElbow }, far: { hand: { at: low, ...FRONT_GRIP, free: true }, elbow: front.elbow } } });
    return { ...d, rest: { ...d.rest, hand: { ...d.rest.hand, at: low } } };
  })();
  demos.Front_Plate_Raise = raise({ ...front, from: [0, -1, 0.3], to: [0, 0.12, 1], grip: { bar: [0, 0, 1], palm: [-1, 0, 0] }, farGrip: { bar: [0, 1, 0], palm: [-1, 0, 0] }, farElbow: [0.3, -1, 0],
    equipment: [{ shape: "tube", radius: 0.25, ends: [[0, 0, -0.02], [0, 0, 0.02]], on: "hands", colour: "iron" }],
    steps: ["Stand tall holding a weight plate at the sides of its rim, at 3 and 9 o'clock, with your arms straight down in front of your thighs.",
      "Keep a slight bend in your elbows and brace your middle.", "Raise the plate straight in front of you.",
      "Stop when it is about level with your eyes. Don't shrug and don't lean back.", "Lower it under control.", NO_SWING] });
  const barFront = (equipment, name) => raise({ ...front, equipment, steps: frontSteps({ what: "a " + name + " held with an overhand grip, hands shoulder width apart, " }) });
  demos["apogee-barbell-front-raise"] = barFront(longBar, "barbell");
  demos["apogee-ez-bar-front-raise"] = barFront(longBar, "bar");
  const lowTowerBehind = [
    ...both({ shape: "box", size: [0.06, 1.2, 0.08], at: [0.27, 0.6, -0.9], colour: "frame" }),
    { shape: "box", size: [0.6, 0.05, 0.1], at: [0, 0.025, -0.9], colour: "frame" },
    { shape: "tube", radius: 0.045, length: 0.05, at: [0, 0.2, -0.85], turn: 90, colour: "steel" },
  ];
  demos.Front_Cable_Raise = raise({ ...front, equipment: [{ shape: "tube", radius: 0.014, length: 0.5, on: "hands", colour: "steel" }, { shape: "cable", radius: 0.006, from: [0, 0.2, -0.85], on: "hands", colour: "steel" }, ...lowTowerBehind],
    steps: frontSteps({ what: "a straight bar attached to a low pulley behind you, held with an overhand grip with the cable running between your legs, ", cable: true }) });
  demos["apogee-one-arm-cable-front-raise"] = raise({ ...front, equipment: [handleOn, { shape: "cable", radius: 0.006, from: [0.24, 0.2, -0.85], on: "hands", side: 1, colour: "steel" }, ...lowTowerBehind], other: oneArm(false),
    steps: frontSteps({ what: "a handle in one hand, with the cable running from a low pulley behind you, ", one: true, cable: true }) });
  demos["apogee-cable-rope-front-raise"] = raise({ ...front, from: [-0.13, -1, 0.3], to: [-0.13, 0.12, 1], grip: { bar: [0, 0, 1], palm: [-1, 0, 0] }, farGrip: { bar: [0, 1, 0], palm: [-1, 0, 0] },
    equipment: [handleOn, ...[1, -1].map((side) => ({ shape: "cable", radius: 0.006, from: [0, 0.2, -0.85], on: "hands", side, colour: "steel" })), ...lowTowerBehind],
    steps: frontSteps({ what: "a rope attached to a low pulley behind you, held with your palms facing each other and the cable running between your legs, ", cable: true }) });
  demos["apogee-band-front-raise"] = raise({ ...front, equipment: [...[1, -1].map((side) => ({ shape: "cable", radius: 0.008, from: [side * 0.13, 0.03, -0.05], on: "hands", side, colour: "frame" })), handleOn],
    steps: frontSteps({ what: "the ends of a resistance band that you stand on, " }) });
  demos["apogee-kettlebell-front-raise"] = raise({ ...front, from: [-0.13, -1, 0.3], to: [-0.13, 0.12, 1], grip: { bar: [0, 0, 1], palm: [-1, 0, 0] }, farGrip: { bar: [0, 1, 0], palm: [-1, 0, 0] },
    equipment: [{ shape: "tube", radius: 0.014, length: 0.2, on: "hands", colour: "steel" }, { shape: "tube", radius: 0.1, ends: [[0, -0.2, 0], [0, -0.1, 0]], on: "hands", colour: "iron" }],
    steps: frontSteps({ what: "a kettlebell held by its horns in both hands, " }) });


  // ---- rear delts: the arms swing out to the sides (or back) at right angles to the trunk ----
  const BENT = { pelvis: { at: [0, 0.86, -0.32], pitch: 55 }, spine: 2, chest: -3, neck: -10, head: -5, shrug: 0, protract: 8,
    foot: { at: [0.27, 0.105, -0.06], turn: 18 }, knee: [0.35, 0, 1] };
  const SEAT_BENT = { pelvis: { at: [0, 0.52, -0.2], pitch: 52 }, spine: 2, chest: -3, neck: -10, head: -5, shrug: 0, protract: 8,
    foot: { at: [0.2, 0.105, 0.42], turn: 10 }, knee: [0.15, 1, 0.4] };
  const benchSeat = [
    { shape: "box", size: [0.34, 0.07, 0.42], at: [0, 0.455, -0.2], colour: "pad" },
    { shape: "box", size: [0.07, 0.42, 0.07], at: [0, 0.21, -0.2], colour: "frame" },
    { shape: "box", size: [0.5, 0.05, 0.07], at: [0, 0.025, -0.2], colour: "frame" },
  ];
  const REAR_HANG = { bar: [0, 0, 1], palm: [-1, 0, 0] }, REAR_OUT = { bar: [0, 0, 1], palm: [0, -1, 0] };
  const rearSteps = ({ how, what, cable }) => [
    how,
    "Let your arms hang straight down, palms facing each other, with a slight bend in your elbows. Keep your back flat and your neck in line with it.",
    "Raise your arms out to the sides, with your elbows leading and your thumbs pointing slightly down, until your upper arms are level with your back.",
    "Squeeze your shoulder blades together lightly at the top, without shrugging.",
    "Lower " + what + " under control" + (cable ? ", and keep the tension on in the cable at the bottom" : "") + ". Use a light weight: the rear delts are small and the swing is easy to cheat.",
  ];
  const bentRear = (o) => raise({ from: [0, -1, 0], to: [1, 0.05, -0.1], grip: REAR_HANG, farGrip: REAR_OUT, elbow: [0.3, 0, -1], farElbow: [0.2, 1, -0.4], body: BENT, shoulder: shoulderOf(BENT), tilt: 12,
    time: { out: 1.3, back: 2.0 }, view: { yaw: -35, tilt: 12, centre: [0, 0.8, 0.05], width: 2.2, height: 1.9 }, effort: { pelvis: { at: [0, 0.004, 0.003], pitch: -1 }, chest: -1, neck: 2, head: 2 }, ...o });
  demos["apogee-bent-over-dumbbell-reverse-fly"] = bentRear({ equipment: [...dumbbell], steps: rearSteps({ how: "Stand with your feet about hip width apart, a dumbbell in each hand. Bend your knees a little and push your hips back until your torso is leaning forward about 45 degrees.", what: "them" }) });
  demos["Seated_Bent-Over_Rear_Delt_Raise"] = bentRear({ body: SEAT_BENT, shoulder: shoulderOf(SEAT_BENT), equipment: [...dumbbell, ...benchSeat], stance: "seated", reach: 0.62,
    view: { yaw: -35, tilt: 12, centre: [0, 0.55, 0.15], width: 2.2, height: 1.8 }, effort: { chest: -1, neck: 2, head: 2 },
    steps: rearSteps({ how: "Sit on the end of a bench with your feet flat and a dumbbell in each hand, then lean forward from your hips until your chest is close to your thighs.", what: "them" }) });

  // Cable reverse fly: the cables cross in front of the chest, from towers in front of you, and the arms go out and back.
  const frontTowers = [1, -1].flatMap((side) => [
    { shape: "box", size: [0.1, 2.3, 0.14], at: [side * 0.95, 1.15, 1.2], colour: "frame" },
    { shape: "box", size: [0.3, 0.05, 0.3], at: [side * 0.95, 0.025, 1.2], colour: "frame" },
    { shape: "tube", radius: 0.045, length: 0.05, at: [side * 0.9, 1.56, 1.2], turn: 90, colour: "steel" },
    { shape: "cable", radius: 0.006, from: [-side * 0.9, 1.56, 1.2], on: "hands", side, colour: "steel" },
  ]);
  demos.Cable_Rear_Delt_Fly = raise({ from: [-0.25, 0, 1], to: [1, 0, -0.1], grip: { bar: [-1, 0, 0], palm: [0, -1, 0] }, farGrip: { bar: [0, 0, 1], palm: [0, -1, 0] }, elbow: [0, 1, 0.2], farElbow: [0.2, 1, -0.4],
    equipment: [handleOn, ...frontTowers], tilt: 20, view: { yaw: -35, tilt: 20, centre: [0, 1.4, 0.3], width: 2.6, height: 2.3 },
    steps: ["Stand between two cable towers with the pulleys at shoulder height, facing them. Take the handle from the opposite tower in each hand, so that the cables cross in front of you, and step back until they are tight.",
      "Hold your arms straight in front of you at shoulder height, with a slight bend in your elbows and your palms facing down.",
      "Pull your hands out and back in a wide arc until your arms are level with your shoulders in line with your body, squeezing your shoulder blades together.",
      "Let your hands come back in front of you slowly, keeping the tension on.", "Don't lean back to move the weight, and keep your shoulders down."] });

  // Face pull: the rope goes to the face with the elbows high and out, and the hands end beside the ears (the shoulders turn outwards).
  const faceTower = [...tower({ z: 1.5, height: 2.3, pulley: 1.7, reach: 0.4 }),
    ...[1, -1].map((side) => ({ shape: "cable", radius: 0.006, from: [0, 1.7, 1.1], on: "hands", side, colour: "steel" }))];
  const faceSteps = (how) => [
    how,
    "Start with your arms straight in front of you at about shoulder height, holding the rope with your palms facing each other.",
    "Pull the rope towards your face, with your elbows high and out to the sides, and let your hands separate as they come past your ears.",
    "At the end your upper arms point out to the sides, your forearms point up and your knuckles are beside your ears. Squeeze your shoulder blades together and turn your shoulders outwards.",
    "Let your hands come forward again under control. Use a light weight and don't lean back to move it: the aim is the back of your shoulders and the muscles that turn them outwards.",
  ];
  const faceRope = [{ shape: "tube", radius: 0.014, length: 0.12, on: "hand", colour: "steel" }];
  const faceHands = { from: [-0.12, 0.02, 1], to: { rel: [0.03, 0.18, 0.04] }, grip: { bar: [0, 1, 0], palm: [-1, 0, 0] }, elbow: [0.5, -1, 0], farElbow: [1, 0.2, -0.5] };
  demos.Face_Pull = raise({ ...faceHands, arc: false, equipment: [...faceRope, ...faceTower], via: undefined, tilt: 20, time: { out: 1.4, back: 1.8 }, view: { yaw: -40, tilt: 14, centre: [0, 1.4, 0.3], width: 2.4, height: 2.3 },
    steps: faceSteps("Set a rope on a cable at about the height of your face. Stand facing it with your feet about hip width apart and step back until the cable is tight.") });
  demos["apogee-seated-face-pull"] = raise({ ...faceHands, arc: false, seated: true, equipment: [...faceRope, ...faceTower.map((p) => p.on === "hands" ? { ...p, from: [0, 1.25, 1.1] } : p)], tilt: 20,
    time: { out: 1.4, back: 1.8 }, view: { yaw: -40, tilt: 14, centre: [0, 0.95, 0.3], width: 2.4, height: 2.3 },
    steps: faceSteps("Set a rope on a cable at about the height of your face when you are sitting. Sit upright with your feet flat on the floor.") });


  // ---- upright rows: the hands rise close to the body to about the lower chest, the elbows lead up to about shoulder height ----
  const UPR_GRIP = { bar: [-1, 0, 0], palm: [0, 0, -1] }, UPR_FAR = { bar: [-1, 0, 0], palm: [0, -0.7, -0.7] };
  const upright = (o) => raise({ from: [0.0, -1, 0.15], to: { rel: [0.0, -0.2, 0.185] }, arc: false, grip: UPR_GRIP, farGrip: UPR_FAR, elbow: [0.3, 0, -1], farElbow: [1, 0.5, -0.1],
    time: { out: 1.4, back: 1.9 }, view: { yaw: -35, tilt: 10, centre: [0, 1.05, 0.05], width: 2.1, height: 2.3 }, ...o });
  const uprSteps = ({ what, one, cable }) => [
    "Stand tall with " + what + " in front of your thighs, using an overhand grip with your hands about shoulder width apart.",
    "Brace your middle and keep your shoulders down.",
    one ? "Pull it up close to your body, leading with your elbow, while your other arm stays still." : "Pull it up close to your body, leading with your elbows.",
    "Stop when your elbows are about level with your shoulders and your hands are at your lower chest. Don't go higher: above that it pinches the shoulder, and it adds nothing for your side delts.",
    "Lower " + (one ? "it" : "it") + " slowly until your arms are straight." + (cable ? " The cable keeps the tension on all the way." : ""),
    "Don't swing your body to get the weight up. If your wrists hurt, use a wider grip or dumbbells.",
  ];
  const UPR_WARNING = "Don't pull your elbows above your shoulders, and stop if you feel a pinch at the top of your shoulder.";
  demos.Upright_Barbell_Row = upright({ equipment: [...longBar], steps: uprSteps({ what: "a barbell" }), warning: UPR_WARNING });
  demos.Standing_Dumbbell_Upright_Row = upright({ equipment: [...dumbbell], steps: uprSteps({ what: "a dumbbell in each hand" }), warning: UPR_WARNING });
  demos["Dumbbell_One-Arm_Upright_Row"] = upright({ equipment: [...dumbbell], other: oneArm(false), steps: uprSteps({ what: "a dumbbell in one hand", one: true }), warning: UPR_WARNING });
  demos["apogee-wide-grip-upright-row"] = upright({ equipment: [...longBar], from: [0.3, -1, 0.15], to: { rel: [0.14, -0.2, 0.185] }, steps: uprSteps({ what: "a barbell" }).map((x, i) => i === 0 ? x.replace("about shoulder width", "wider than your shoulders") : x), warning: UPR_WARNING });
  const lowTowerFront = [
    ...both({ shape: "box", size: [0.06, 1.2, 0.08], at: [0.27, 0.6, 1.0], colour: "frame" }),
    { shape: "box", size: [0.6, 0.05, 0.1], at: [0, 0.025, 1.0], colour: "frame" },
    { shape: "tube", radius: 0.045, length: 0.05, at: [0, 0.2, 0.95], turn: 90, colour: "steel" },
  ];
  demos.Upright_Cable_Row = upright({ equipment: [{ shape: "tube", radius: 0.014, length: 0.5, on: "hands", colour: "steel" }, { shape: "cable", radius: 0.006, from: [0, 0.2, 0.95], on: "hands", colour: "steel" }, ...lowTowerFront],
    steps: uprSteps({ what: "a straight bar attached to a low pulley in front of you", cable: true }), warning: UPR_WARNING });
  demos["apogee-rope-upright-row"] = upright({ from: [-0.12, -1, 0.15], to: { rel: [-0.1, -0.2, 0.185] }, grip: { bar: [0, 0, 1], palm: [-1, 0, 0] }, farGrip: { bar: [0, 0.5, 1], palm: [-1, 0, 0] },
    equipment: [handleOn, ...[1, -1].map((side) => ({ shape: "cable", radius: 0.006, from: [0, 0.2, 0.95], on: "hands", side, colour: "steel" })), ...lowTowerFront],
    steps: uprSteps({ what: "a rope attached to a low pulley in front of you, holding the ends with your palms facing each other", cable: true }), warning: UPR_WARNING });
  demos.Upright_Row_With_Bands = undefined; delete demos.Upright_Row_With_Bands;
  demos["Upright_Row_-_With_Bands"] = upright({ equipment: [{ shape: "tube", radius: 0.014, length: 0.5, on: "hands", colour: "steel" }, ...[1, -1].map((side) => ({ shape: "cable", radius: 0.008, from: [side * 0.13, 0.03, -0.05], on: "hands", side, colour: "frame" }))],
    steps: uprSteps({ what: "a short bar or the handles of a band that you stand on" }), warning: UPR_WARNING });
  const smithUpr = (o) => upright({ equipment: [...longBar, ...smithRails(0.12, -0.14)], steps: uprSteps({ what: "the bar of a Smith machine" }), warning: UPR_WARNING, from: [0.0, -1, 0.2], to: { rel: [0.0, -0.2, 0.24] }, ...o });
  demos.Smith_Machine_Upright_Row = smithUpr({});
  demos["Smith_Machine_One-Arm_Upright_Row"] = smithUpr({ equipment: [...longBar, ...smithRails(0.12, -0.14)].map((p) => p.on === "hands" ? { ...p, only: "l" } : p), other: oneArm(false), steps: uprSteps({ what: "one hand on the bar of a Smith machine", one: true }) });

  // ---- rotator cuff: the forearm turns about the elbow, which stays at the side ----
  const ELBOW = [0.29, 1.23, -0.06], SH0 = SHOULDER.stand;
  const erHand = (d) => ({ rel: [ELBOW[0] + 0.37 * d[0] - SH0[0], ELBOW[1] - SH0[1], ELBOW[2] + 0.37 * d[2] - SH0[2]] });
  const IN = [-0.6, 0, 0.8], OUT = [0.55, 0, 0.83], grip = (d) => ({ bar: [0, 1, 0], palm: [-d[2], 0, d[0]] });
  const rotate = ({ inward, equipment, steps }) => raise({ from: erHand(inward ? OUT : IN), to: erHand(inward ? IN : OUT), grip: grip(inward ? OUT : IN), farGrip: grip(inward ? IN : OUT), arc: ELBOW,
    elbow: [0.1, -1, -0.2], farElbow: [0.1, -1, -0.2], equipment: [handleOn_v, ...equipment], other: oneArm(false), steps, farBody: { shrug: 4, chest: 0, neck: 0 },
    time: { out: 1.6, back: 2.0 }, view: { yaw: -50, tilt: 25, centre: [0, 1.2, 0.1], width: 1.8, height: 1.6 }, effort: { chest: -0.5, neck: 1, head: 1 } });
  var handleOn_v = { shape: "tube", radius: 0.014, ends: [[0, -0.07, 0], [0, 0.07, 0]], on: "hand", colour: "steel" };
  const sideCable = (side) => [
    { shape: "box", size: [0.1, 2.3, 0.14], at: [side * 0.95, 1.15, 0.25], colour: "frame" },
    { shape: "box", size: [0.3, 0.05, 0.3], at: [side * 0.95, 0.025, 0.25], colour: "frame" },
    { shape: "tube", radius: 0.045, length: 0.05, at: [side * 0.9, ELBOW[1], 0.25], turn: 90, colour: "steel" },
    { shape: "cable", radius: 0.006, from: [side * 0.9, ELBOW[1], 0.25], on: "hands", side: -side, colour: "steel" },
  ];
  const bandAnchor = (side) => [{ shape: "cable", radius: 0.008, from: [side * 0.9, ELBOW[1], 0.25], on: "hands", side: -side, colour: "frame" }];
  const rotSteps = ({ inward, what }) => [
    "Stand " + (inward ? "with the working side next to " : "sideways to ") + what + " at about elbow height, holding the handle with the hand that is away from it" + (inward ? "" : "") + ". Tuck a rolled towel between your elbow and your side, with your elbow bent to 90 degrees.",
    inward ? "Start with your forearm pointing forward and slightly out, your hand away from your belly." : "Start with your forearm across your belly.",
    inward ? "Turn your forearm in until your hand is across your belly, keeping your elbow against the towel." : "Turn your forearm out, away from your belly, keeping your elbow against the towel, until your forearm points forward or a little out.",
    "Go slowly and keep your wrist straight and your shoulder down. Don't let your elbow come away from your side.",
    "Come back under control. Use a very light weight: these small muscles tire quickly, and the aim is to keep your shoulder healthy, not to lift heavy.",
  ];
  demos["apogee-cable-external-rotation"] = rotate({ equipment: sideCable(-1), steps: rotSteps({ what: "a cable machine" }) });
  demos["apogee-band-external-rotation"] = rotate({ equipment: bandAnchor(-1), steps: rotSteps({ what: "a band anchored to a door or post" }) });
  demos["apogee-cable-internal-rotation"] = rotate({ inward: true, equipment: sideCable(1), steps: rotSteps({ inward: true, what: "a cable machine" }) });
  demos["apogee-band-internal-rotation"] = rotate({ inward: true, equipment: bandAnchor(1), steps: rotSteps({ inward: true, what: "a band anchored to a door or post" }) });


  // ---- machine presses: the handles swing about a pivot above and behind the head ----
  // Plate-loaded (Hammer Strength Iso-Lateral Shoulder Press, matched to the maker's photos: the back pad is reclined about
  // 40 degrees, the levers hang from above and behind the head, the plates are on horns at the sides) and selectorized
  // (an upright pad, estimated: no photo of it was found).
  const machinePress = ({ lean, pivot, grip = "upright", handX = 0.3, one, plates, steps, bar }) => {
    const body = { pelvis: { at: [0, 0.6, -0.04 - 0.0], pitch: -lean }, spine: 0, chest: -1, neck: lean / 6, head: 1, shrug: 0, protract: -4, foot: { at: [0.17, 0.105, 0.4], turn: 10 }, knee: [0.15, 1, 0.4] };
    const sh = shoulderOf(body), R0 = [sh[1] + 0.08, sh[2] + 0.2];
    const radius = Math.hypot(pivot[0] - R0[0], pivot[1] - R0[1]), angle = Math.atan2(R0[1] - pivot[1], R0[0] - pivot[0]);
    let turned = angle; // swings forward and up, until the arms are almost straight
    while (Math.hypot(pivot[0] + radius * Math.cos(turned) - sh[1], pivot[1] + radius * Math.sin(turned) - sh[2]) < 0.6 && turned > angle - 1.2) turned -= 0.01;
    const far = [pivot[0] + radius * Math.cos(turned), pivot[1] + radius * Math.sin(turned)];
    const rest = { at: [handX, R0[0], R0[1]], bar: grip === "upright" ? [0, 0, 1] : [-1, 0, 0], palm: grip === "upright" ? [-1, 0, 0] : [0, 0.2, 1] };
    const topHand = { ...rest, at: [handX - 0.02, far[0], far[1]] };
    const tilt = lean * Math.PI / 180;
    return {
      rest: { ...body, hand: { ...rest, free: true }, upright: 1, elbow: [0.8, -0.5, 0.5],
        ...(one ? { other: { hand: { at: [0.3, 0.9, 0.2], bar: [1, 0, 0], palm: [0, 0, 1] }, elbow: [0.3, -1, -0.2], grip: 0.5 } } : {}) },
      far: { shrug: 14, hand: topHand, elbow: [1, -0.3, 0.3] },
      arc: { hand: [handX, pivot[0], pivot[1]] },
      stance: "seated",
      effort: { chest: -1, neck: 1, head: 1, shrug: 4 },
      time: { out: 1.8, back: 1.5 },
      view: { yaw: -50, tilt: 10, centre: [0, 1.0, 0.0], width: 2.4, height: 2.7 },
      equipment: [
        ...levers({ pivot, hand: [handX, R0[0], R0[1]], grip, plates }),
        { shape: "box", size: [0.36, 0.07, 0.36], at: [0, 0.455, -0.03], colour: "pad" },
        { shape: "box", size: [0.07, 0.42, 0.07], at: [0, 0.21, -0.03], colour: "frame" },
        { shape: "box", size: [0.34, 0.8, 0.08], at: [0, 0.6 + 0.4 * Math.cos(tilt) + 0.12, -0.04 - 0.4 * Math.sin(tilt) - 0.12 * 0], pitch: -lean, colour: "pad" },
        { shape: "box", size: [0.07, 0.05, 1.0], at: [0, 0.025, -0.1], colour: "frame" },
        { shape: "box", size: [0.9, 0.05, 0.07], at: [0, 0.025, -0.45], colour: "frame" },
      ],
      steps,
    };
  };
  const machineSteps = ({ plate, one }) => [
    "Set the seat so that the handles are at about the height of your shoulders when you sit back against the pad. Sit with your back and head against it and your feet flat on the floor.",
    "Hold the handles with your palms facing each other" + (one ? ", one at a time" : "") + ", your elbows just in front of your sides.",
    one ? "Press one handle up until your arm is almost straight, while the other arm rests. Then swap sides." : "Press the handles up until your arms are almost straight. They move on separate arms, so each side does its own share.",
    "Lower them slowly until your hands are by your shoulders again. Don't let your shoulders roll forward or your lower back arch off the pad.",
    plate ? "Load the same plates on both horns, so that the machine doesn't pull you to one side." : "Machines differ a little in the angle of the pad and the handles: follow the path that yours gives you.",
  ];
  demos.Leverage_Shoulder_Press = machinePress({ lean: 38, pivot: [2.15, -0.55], plates: [-0.3, -0.35], steps: machineSteps({ plate: true }) });
  demos["apogee-plate-loaded-shoulder-press-neutral-grip"] = machinePress({ lean: 38, pivot: [2.15, -0.55], plates: [-0.3, -0.35], steps: machineSteps({ plate: true }) });
  demos["apogee-iso-lateral-shoulder-press"] = machinePress({ lean: 38, pivot: [2.15, -0.55], plates: [-0.3, -0.35], steps: machineSteps({ plate: true }) });
  demos.Machine_Shoulder_Military_Press = machinePress({ lean: 8, pivot: [1.9, -0.5], plates: [-0.3, -0.3], steps: machineSteps({}) });
  demos["apogee-machine-shoulder-press-neutral-grip"] = machinePress({ lean: 8, pivot: [1.9, -0.5], plates: [-0.3, -0.3], steps: machineSteps({}) });
  demos["apogee-one-arm-machine-shoulder-press"] = machinePress({ lean: 8, pivot: [1.9, -0.5], plates: [-0.3, -0.3], one: true, steps: machineSteps({ one: true }) });


  // ---- rear delt row: seated at a cable, the rope pulled to the upper chest with the elbows out wide ----
  const CABLE_SEAT = { pelvis: { at: [0, 0.52, -0.25], pitch: 8 }, spine: 0, chest: 0, neck: -4, head: -2, shrug: 2, protract: 10,
    foot: { at: [0.13, 0.25, 0.57], pitch: -75, turn: 4 }, knee: [0, 1, 0.3] };
  const SH_ROW = shoulderOf(CABLE_SEAT);
  const rowSeat = [
    { shape: "box", size: [0.34, 0.07, 0.42], at: [0, 0.385, -0.27], colour: "pad" },
    { shape: "box", size: [0.08, 0.33, 0.08], at: [0, 0.19, -0.27], colour: "frame" },
    { shape: "box", size: [0.4, 0.05, 0.08], at: [0, 0.025, -0.27], colour: "frame" },
    { shape: "box", size: [0.08, 0.05, 1.85], at: [0, 0.025, 0.65], colour: "frame" },
    { shape: "box", size: [0.5, 0.32, 0.04], at: [0, 0.33, 0.7], colour: "frame" },
  ];
  demos["Cable_Rope_Rear-Delt_Rows"] = raise({ from: { rel: [-0.1, -0.02, 0.62] }, to: { rel: [0.04, 0.1, 0.12] }, arc: false, body: CABLE_SEAT, shoulder: SH_ROW, stance: "seated",
    grip: { bar: [0, 1, 0], palm: [-1, 0, 0] }, elbow: [0.5, -1, 0], farElbow: [1, 0.1, -0.5], equipment: [handleVertical(), ...[1, -1].map((side) => ({ shape: "cable", radius: 0.006, from: [0, SH_ROW[1], 1.35], on: "hands", side, colour: "steel" })),
      ...tower({ z: 1.6, height: 1.7, pulley: SH_ROW[1], reach: 0.25 }), ...rowSeat],
    farBody: { protract: -12, shrug: -2 }, effort: { chest: -1, neck: 2, head: 2 }, time: { out: 1.3, back: 1.9 }, view: { yaw: -122, tilt: 10, centre: [0, 0.8, 0.6], width: 2.6, height: 1.9 },
    steps: ["Sit with your feet on the plate, your knees slightly bent, a rope attached to a cable at about chest height in your hands, palms facing each other, and your arms straight in front of you.",
      "Sit tall and keep your torso still.", "Pull the rope towards your upper chest or neck, with your elbows out wide and high, level with your shoulders, and pull your hands apart at the end.",
      "Squeeze your shoulder blades together, then let your arms straighten slowly. Don't rock back: the aim is the back of your shoulders, not your lower back.", "Use a lighter weight than for a normal row."] });
  function handleVertical() { return { shape: "tube", radius: 0.014, ends: [[0, -0.07, 0], [0, 0.07, 0]], on: "hand", colour: "steel" }; }

  // ---- machines for the side and rear delts (general shapes: no photo found) ----
  const pecSeat = [
    { shape: "box", size: [0.36, 0.07, 0.36], at: [0, 0.455, -0.1], colour: "pad" },
    { shape: "box", size: [0.07, 0.42, 0.07], at: [0, 0.21, -0.1], colour: "frame" },
    { shape: "box", size: [0.36, 0.5, 0.1], at: [0, 1.1, 0.22], colour: "pad" },
    { shape: "box", size: [0.07, 1.4, 0.07], at: [0, 0.7, 0.4], colour: "frame" },
    { shape: "box", size: [0.07, 0.05, 1.0], at: [0, 0.025, 0.1], colour: "frame" },
    { shape: "box", size: [0.5, 0.05, 0.07], at: [0, 0.025, 0.4], colour: "frame" },
    ...[1, -1].map((side) => ({ shape: "tube", radius: 0.018, ends: [[side * 0.45, 0.62, 0.45], [side * 0.2, 1.3, 0.45]], colour: "frame" })),
  ];
  const PEC_BODY = { pelvis: { at: [0, 0.6, -0.12], pitch: 4 }, spine: 0, chest: 0, neck: -2, head: -1, shrug: 0, protract: 6, foot: { at: [0.17, 0.105, 0.4], turn: 10 }, knee: [0.15, 1, 0.4] };
  const SH_PEC = shoulderOf(PEC_BODY);
  const rearMachine = (one) => raise({ from: [-0.3, 0, 1], to: [1, 0, -0.1], arc: true, body: PEC_BODY, shoulder: SH_PEC, stance: "seated", other: one ? oneArm(true) : undefined,
    grip: { bar: [0, 1, 0], palm: [-1, 0, 0] }, farGrip: { bar: [0, 1, 0], palm: [-1, 0, 0] }, elbow: [0.5, -0.3, -0.5], farElbow: [0.3, 0.3, -1],
    equipment: [{ shape: "tube", radius: 0.014, ends: [[0, -0.07, 0], [0, 0.07, 0]], on: "hand", colour: "steel", ...(one ? { only: "l" } : {}) }, ...pecSeat], effort: { chest: -1, neck: 1, head: 1, shrug: 2 },
    view: { yaw: -40, tilt: 18, centre: [0, 0.95, 0.1], width: 2.4, height: 2.2 }, farBody: { protract: 6, shrug: 2 },
    steps: ["Sit facing the machine with your chest against the pad and your feet flat on the floor. Set the seat so that the handles are level with your shoulders.",
      "Hold the handles with your palms facing each other and your arms straight in front of you, with a slight bend in your elbows.",
      one ? "Pull one handle out and back in a wide arc, until your arm is level with your shoulder in line with your body. Then do the other side." : "Pull both handles out and back in a wide arc, until your arms are level with your shoulders in line with your body.",
      "Squeeze your shoulder blades together lightly, without shrugging, then let the handles come back slowly.", "Keep your chest on the pad and use a light weight."] });
  demos.Reverse_Machine_Flyes = rearMachine(false);
  demos["apogee-one-arm-machine-rear-delt-fly"] = rearMachine(true);
  demos["apogee-machine-lateral-raise"] = raise({ ...lat, seated: true, equipment: [{ shape: "tube", radius: 0.045, ends: [[0, 0.02, 0.02], [0, 0.17, 0.02]], on: "hand", colour: "pad" }, ...pecSeat.slice(0, 2)],
    grip: { bar: [0, 0, 1], palm: [-1, 0, 0] }, farGrip: { bar: [-0.2, 0, 1], palm: [0, -1, 0] },
    steps: ["Sit upright with your back against the pad and your feet flat on the floor. Set the seat so that your shoulders are level with the machine's turning point.",
      "Rest your forearms against the pads with your elbows bent about 90 degrees, and let your arms hang at your sides.",
      "Raise your elbows out to the sides until your upper arms are level with your shoulders. Don't shrug.", "Lower them slowly until your arms are at your sides again.", "The machine takes the balance away, so your side delts do all the work."] });

  // ---- landmine presses: one end of a bar is held at the floor behind you, the other end is pressed up and forward ----
  const PIVOT = [0.03, -1.6];
  const landminePress = ({ one }) => {
    const rest = [one ? 0.12 : 0.07, 1.45, 0.45], R = Math.hypot(rest[1] - PIVOT[0], rest[2] - PIVOT[1]), a0 = Math.atan2(rest[1] - PIVOT[0], rest[2] - PIVOT[1]);
    let a = a0;
    while (Math.hypot(PIVOT[1] + R * Math.cos(a) - SHOULDER.stand[2], PIVOT[0] + R * Math.sin(a) - SHOULDER.stand[1]) < 0.56 && a < a0 + 1.2) a += 0.01;
    const far = [rest[0] - 0.02, PIVOT[0] + R * Math.sin(a), PIVOT[1] + R * Math.cos(a)];
    const at = (t) => [0, PIVOT[0] + t * Math.sin(a0), PIVOT[1] + t * Math.cos(a0)], on = { on: "lever", pivot: PIVOT };
    return {
      rest: { ...STAND, pelvis: { at: [0, 1.03, -0.05], pitch: 4 }, hand: { at: rest, bar: [-1, 0, 0], palm: [0, 0.3, 1], free: true }, elbow: [0.8, -0.6, 0.3], ...(one ? { other: oneArm(false).rest } : {}) },
      far: { shrug: 16, hand: { at: far, bar: [-1, 0, 0], palm: [0, 0.3, 1] }, elbow: [1, 0, 0.6] },
      arc: { hand: [rest[0], PIVOT[0], PIVOT[1]] },
      stance: "standing", effort: { pelvis: { at: [0, -0.01, 0.02], pitch: -2 }, neck: -1, shrug: 4 }, time: { out: 1.7, back: 1.6 },
      view: { yaw: -60, tilt: 10, centre: [0, 1.2, -0.3], width: 3.2, height: 2.6 },
      equipment: [
        { shape: "tube", radius: 0.015, ends: [at(0.03), at(R + 0.5)], colour: "steel", ...on },
        { shape: "tube", radius: 0.14, ends: [at(R + 0.25), at(R + 0.3)], colour: "iron", ...on },
        { shape: "tube", radius: 0.14, ends: [at(R + 0.31), at(R + 0.36)], colour: "iron", ...on },
        { shape: "box", size: [0.3, 0.03, 0.3], at: [0, 0.015, -1.6], colour: "frame" },
      ],
      steps: ["Put one end of a bar in a landmine holder, or wedge it in a corner, and load the other end. Stand facing the loaded end, with your feet about shoulder width apart.",
        one ? "Hold the end of the bar against your shoulder with one hand, your elbow in front of your side and your other arm still." : "Hold the end of the bar at your chest with both hands cupped under the sleeve, your elbows a little in front of your sides.",
        "Brace your middle and press the bar up and forward in its arc until your arm" + (one ? " is" : "s are") + " almost straight.", "Lower it under control to your shoulder" + (one ? "" : "s") + ".",
        "The arc follows your shoulder blade, which makes this easier on your shoulders than a straight overhead press. Don't lean back."],
    };
  };
  demos["apogee-landmine-press"] = landminePress({});
  demos["apogee-one-arm-landmine-press"] = landminePress({ one: true });

  // ---- push presses: a quick dip of the knees, then the legs drive the bar up and the arms finish it ----
  const pushPress = (base, steps, equipment, hands) => {
    const d = press({ ...base, equipment, steps, time: { out: 1.0, back: 1.6 }, via: null,
      warning: "Use a rack, and keep the dip short and straight down: your torso stays upright. Don't lean back to finish the rep." });
    const dip = { pelvis: { at: [0, 0.91, -0.03], pitch: 0 }, hand: { at: [hands[0][0], hands[0][1] - 0.1, hands[0][2]] } };
    return { ...d, through: [[0.2, dip]], effort: { pelvis: { at: [0, -0.01, 0.03], pitch: -2 }, neck: -1, shrug: 5 } };
  };
  demos.Push_Press = pushPress(BAR, [
    "Stand with your feet about hip width apart, the bar resting on the front of your shoulders and your hands just outside them. Squeeze your buttocks and brace your middle.",
    "Dip by bending your knees a little, straight down, keeping your torso upright and your heels on the floor.",
    "Drive up hard through your legs and, as the bar leaves your shoulders, press it up with your arms until they are almost straight.",
    "Let the bar come back to your shoulders and bend your knees to absorb it, then stand tall before the next rep.",
    "Keep your forearms upright and move your head back a little so the bar passes your face.",
  ], [...longBar], BAR.hands);
  demos["apogee-dumbbell-push-press"] = pushPress(DB, [
    "Stand with your feet about hip width apart and the dumbbells at your shoulders, palms facing forward. Squeeze your buttocks and brace your middle.",
    "Dip by bending your knees a little, straight down, keeping your torso upright and your heels on the floor.",
    "Drive up hard through your legs and press the dumbbells overhead until your arms are almost straight.",
    "Lower them to your shoulders and bend your knees to absorb them, then stand tall before the next rep.",
    "Keep your forearms upright, so that each dumbbell stays over its elbow.",
  ], [...dumbbell], DB.hands);

  // John's rule: every exercise called a row gets lifting straps on the figure and the tag (upright rows and rear delt rows too).
  for (const id of ROWS) {
    const d = demos[id], one = d.rest.other !== undefined;
    demos[id] = { ...d, equipment: [...d.equipment, { shape: "straps", colour: "strap", ...(one ? { only: "l" } : {}) }], strapsRecommended: true,
      steps: [...d.steps, "Lifting straps, as shown, are recommended here, so that your grip doesn't give out before your shoulders do. You can do it without them."] };
  }
  return demos;
};
