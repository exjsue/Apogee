// The 3D demos of shoulder and arm exercises: curls, triceps work, presses and raises. Same format and rules as
// src/domain/exercise-demos.js (read its header first); kept in a file of its own so that batches of demos do not collide.
// exercise-demos.js calls armDemos() with the equipment helpers that it defines (this file imports nothing from it, which
// would be a cycle) and adds what comes back to DEMOS.

const DEG = Math.PI / 180;
// A direction turned about the x axis, `a` degrees, positive: from +z towards +y (a forearm swinging up about its elbow).
const spin = ([x, y, z], a) => [x, y * Math.cos(a * DEG) + z * Math.sin(a * DEG), z * Math.cos(a * DEG) - y * Math.sin(a * DEG)];
// Where the hand (the middle of what it holds) is when the forearm points `a` degrees up from straight ahead, `reach` from the elbow.
const reachAt = (elbow, x, a, reach = 0.37) => [x, elbow[1] + reach * Math.sin(a * DEG), elbow[2] + reach * Math.cos(a * DEG)];
// A movement of the forearm alone about `elbow`: the hand turns about that point and what it holds turns with the forearm.
// `bar` and `palm` are given as they are when the forearm hangs straight down (-90 degrees), as in the arms of a standing
// curl. Returns the parts of `rest`, `far` and `arc` for the hand.
const forearm = ({ elbow, x, from, to, bar, palm, reach, wrist }) => {
  // `wrist`: the turning point is the wrist itself and the hand goes round it (a wrist curl), not the elbow
  const at = (a) => wrist === undefined ? reachAt(elbow, x, a, reach) : add(wrist, spin(GRIP_FROM_WRIST, a + 90));
  const centre = wrist ?? [x, elbow[1], elbow[2]];
  return {
    rest: { at: at(from), bar: spin(bar, from + 90), palm: spin(palm, from + 90) },
    far: { at: at(to), bar: spin(bar, to + 90), palm: spin(palm, to + 90) },
    arc: wrist === undefined ? centre : [at(from)[0], wrist[1], wrist[2]],
  };
};
// Where the middle of what a hand holds is, from its wrist, when the hand hangs with the palm forward (measured on the rig).
const GRIP_FROM_WRIST = [0.008, -0.102, 0.027];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export const armDemos = ({ dumbbell, both, tower, inclineBench, smithRails, levers, rowSeat, landmine }) => {
  const STAND = { pelvis: { at: [0, 1.018, -0.03], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0, foot: { at: [0.13, 0.105, -0.052], turn: 8 }, knee: [0, 0, 1] };
  const CURL_STAND = { stance: "standing", rides: true, effort: { pelvis: { at: [0, -0.012, 0.022], pitch: -1 }, chest: -1, neck: 3, head: 3, shrug: 4, protract: 3 }, time: { out: 1.3, back: 2.0 }, sway: { pelvis: { at: [0, -0.004, 0.006] }, chest: -1.5, neck: 1 } };
  const NO_SWING = "Don't swing or lean back to get the weight up. If you have to, it's too heavy.";

  // An EZ bar as one rigid piece that turns with the hands (on: "grip"): `x` is where each hand holds it, `angle` the kink of
  // the grips in degrees, `roll` how far the forearms have turned from hanging straight down. Built at rest.
  const ezBar = ({ x, y, z, angle = 25, roll = 0, plate = 0.13 }) => {
    const along = spin([Math.cos(angle * DEG), 0, Math.sin(angle * DEG)], roll), h = 0.1;
    const at = (t, side = 1) => [side * (x + t * along[0]), y + t * along[1], z + t * along[2]];
    const out = (side, t = h, to = 0.6) => [side * to, at(t)[1], at(t)[2]];
    const piece = (ends, radius = 0.014, colour = "steel") => ({ shape: "tube", radius, ends, on: "grip", colour });
    return [
      ...[1, -1].flatMap((side) => [piece([at(-h, side), at(h, side)]), piece([at(h, side), out(side)]),
        piece([out(side, h, 0.56), out(side, h, 0.7)], 0.026), piece([out(side, h, 0.6), out(side, h, 0.65)], plate, "iron")]),
      piece([at(-h, 1), at(-h, -1)]),
    ];
  };
  // A cable machine tower behind the body (the cable runs from a pulley that is `reach` in front of it).
  // The same tower mirrored front to back: it stands at -z with its pulley in front of it (`z` and `reach` as for tower()).
  const towerBehind = (spec) => tower(spec).map((part) => ({ ...part, at: [part.at[0], part.at[1], -part.at[2]] }));
  const FRONT_TOWER = tower({ z: 1.06, height: 2.3, pulley: 0.18, reach: 0.36 });

  // Preacher curl and machine preacher: seated, chest over a pad that slopes away at about 49 degrees, upper arms along it.
  const PREACHER_BODY = {
    pelvis: { at: [0, 0.58, -0.05], pitch: 12 }, spine: 4, chest: 4, neck: -8, head: -4, shrug: -2, protract: 0,
    foot: { at: [0.19, 0.105, 0.42], turn: 10 }, knee: [0.15, 1, 0.4],
  };
  const PREACHER_BENCH = [
    { shape: "box", size: [0.34, 0.06, 0.62], at: [0, 0.872, 0.15], pitch: 48.6, colour: "pad" },
    { shape: "tube", radius: 0.025, ends: [[0, 0.04, 0.5], [0, 0.62, 0.36]], colour: "frame" },
    { shape: "box", size: [0.36, 0.07, 0.34], at: [0, 0.435, -0.06], colour: "pad" },
    { shape: "box", size: [0.07, 0.4, 0.07], at: [0, 0.2, -0.06], colour: "frame" },
    { shape: "box", size: [0.07, 0.05, 1.0], at: [0, 0.025, 0.2], colour: "frame" },
    ...[0.6, -0.25].map((z) => ({ shape: "box", size: [0.5, 0.04, 0.07], at: [0, 0.02, z], colour: "frame" })),
  ];
  // Spider curl: face down on a bench set at about 40 degrees (as for the chest-supported row).
  const SPIDER_BENCH = [
    { shape: "box", size: [0.26, 0.07, 0.92], at: [0, 0.75, 0.05], pitch: -37, colour: "pad" },
    { shape: "box", size: [0.07, 0.05, 0.84], at: [0, 0.7, 0.09], pitch: -37, colour: "frame" },
    { shape: "box", size: [0.24, 0.07, 0.26], at: [0, 0.44, -0.46], colour: "pad" },
    { shape: "tube", radius: 0.025, ends: [[0, 0.05, 0.36], [0, 0.78, 0.25]], colour: "frame" },
    { shape: "box", size: [0.06, 0.38, 0.06], at: [0, 0.21, -0.42], colour: "frame" },
    { shape: "box", size: [0.07, 0.05, 0.85], at: [0, 0.045, -0.03], colour: "frame" },
    ...[0.36, -0.42].map((z) => ({ shape: "box", size: [0.4, 0.04, 0.07], at: [0, 0.02, z], colour: "frame" })),
  ];

  // Wrist curl, palms up, forearms along the thighs and hands over the knees: the hand turns about the wrist alone.
  function wristCurl(kind) {
    const wrist = [0.19, 0.72, 0.646], hand = forearm({ wrist, x: 0.19, from: -50, to: 40, bar: [1, 0, 0], palm: [0, 0, 1] });
    return {
      rest: {
        pelvis: { at: [0, 0.6, -0.1], pitch: 32 }, spine: 5, chest: 5, neck: -12, head: -6, shrug: 0, protract: 0,
        hand: hand.rest, elbow: [0.2, -1, 0],
        foot: { at: [0.19, 0.105, 0.44], turn: 10 }, knee: [0.15, 1, 0.4],
      },
      far: { hand: hand.far },
      arc: { hand: hand.arc },
      stance: "seated", rides: true,
      effort: { chest: 0.5, neck: 1, head: 1 },
      time: { out: 1.2, back: 1.6 },
      view: { yaw: -60, tilt: 14, centre: [0, 0.65, 0.3], width: 1.9, height: 1.6 },
      equipment: [
        ...(kind === "barbell" ? [
          { shape: "tube", radius: 0.015, length: 1.5, on: "hands", colour: "steel" },
          ...both({ shape: "tube", radius: 0.14, length: 0.05, at: [0.5, 0, 0], on: "hands", colour: "iron" }),
        ] : dumbbell),
        { shape: "box", size: [0.34, 0.07, 0.5], at: [0, 0.465, -0.08], colour: "pad" },
        { shape: "box", size: [0.07, 0.43, 0.07], at: [0, 0.215, -0.08], colour: "frame" },
        { shape: "box", size: [0.5, 0.04, 0.07], at: [0, 0.02, -0.08], colour: "frame" },
      ],
      steps: [
        kind === "barbell" ? "Sit on a bench with your feet flat and hold a barbell with your palms facing up, hands about shoulder width apart."
          : "Sit on a bench with your feet flat and a dumbbell in each hand, palms facing up.",
        "Lay your forearms along your thighs, with your wrists just past your knees, so that only your hands can move.",
        "Let the weight roll down to your fingertips and your hands bend back as far as is comfortable.",
        "Curl your hands up as far as they go, squeezing your forearms at the top. Only your wrists move.",
        "Lower under control back to the stretch. Use a light weight and a full range: your forearms tire quickly and the range is short.",
      ],
    };
  }

  return {
    Standing_Biceps_Cable_Curl: (() => {
      const hand = forearm({ elbow: [0.26, 1.215, -0.02], x: 0.26, from: -80, to: 52, bar: [1, 0, 0], palm: [0, 0, 1] });
      return {
        rest: { ...STAND, hand: { ...hand.rest }, elbow: [0.3, -1, -0.2] },
        far: { hand: hand.far },
        arc: { hand: hand.arc },
        ...CURL_STAND,
        view: { yaw: -35, tilt: 8, centre: [0, 0.9, 0.3], width: 2.2, height: 2.2 },
        equipment: [
          { shape: "tube", radius: 0.014, length: 0.5, on: "hands", colour: "steel" },
          { shape: "cable", radius: 0.006, from: [0, 0.18, 0.7], on: "hands", colour: "steel" },
          ...tower({ z: 1.06, height: 2.3, pulley: 0.18, reach: 0.36 }),
        ],
        steps: [
          "Stand facing a low cable, about a step back, with your feet hip width apart. Hold the bar with your palms facing up, about shoulder width apart.",
          "Keep your elbows next to your sides and your upper arms still.",
          "Curl the bar up until your forearms are close to your shoulders, and squeeze your biceps.",
          "Lower it under control until your arms are straight. The cable keeps pulling at the bottom, where a dumbbell stops pulling, so don't rush that part.",
          NO_SWING,
        ],
      };
    })(),

    "EZ-Bar_Curl": (() => {
      const hand = forearm({ elbow: [0.16, 1.215, -0.02], x: 0.16, from: -80, to: 52, bar: [Math.cos(25 * DEG), 0, Math.sin(25 * DEG)], palm: [-Math.sin(25 * DEG), 0, Math.cos(25 * DEG)] });
      return {
        rest: { ...STAND, hand: hand.rest, elbow: [0.3, -1, -0.2] },
        far: { hand: hand.far },
        arc: { hand: hand.arc },
        ...CURL_STAND,
        view: { yaw: -35, tilt: 8, centre: [0, 1.0, 0.05], width: 2.0, height: 2.2 },
        equipment: ezBar({ x: 0.16, y: hand.rest.at[1], z: hand.rest.at[2], roll: -80 + 90 }),
        steps: [
          "Stand tall holding an EZ bar by its angled grips, with your palms facing forward and a little inwards, arms straight in front of your thighs. Either pair of grips is fine: use the one that is easier on your wrists.",
          "Keep your elbows next to your sides and your upper arms still.",
          "Curl the bar up until your forearms are close to your shoulders, and squeeze your biceps.",
          "Lower it under control until your arms are straight again. Don't cut the bottom short.",
          NO_SWING,
        ],
      };
    })(),
    "Cable_Hammer_Curls_-_Rope_Attachment": (() => {
      const hand = forearm({ elbow: [0.3, 1.215, -0.04], x: 0.3, from: -80, to: 55, bar: [0, 0, 1], palm: [-1, 0, 0] });
      return {
        rest: { ...STAND, hand: hand.rest, elbow: [0.3, -1, -0.2] },
        far: { hand: hand.far },
        arc: { hand: hand.arc },
        ...CURL_STAND,
        view: { yaw: -35, tilt: 8, centre: [0, 0.9, 0.3], width: 2.2, height: 2.2 },
        equipment: [
          { shape: "tube", radius: 0.02, length: 0.2, on: "hand", colour: "pad" },
          { shape: "cable", radius: 0.006, from: [0, 0.18, 0.7], on: "hands", colour: "steel" },
          ...FRONT_TOWER,
        ],
        steps: [
          "Stand facing a low cable, about a step back, holding the ends of a rope with your palms facing each other, as if holding a hammer.",
          "Keep your elbows next to your sides and your upper arms still.",
          "Curl the rope up until your forearms are close to your shoulders, keeping your palms facing each other all the way.",
          "Lower it under control until your arms are straight again.",
          NO_SWING,
        ],
      };
    })(),
    Reverse_Barbell_Curl: (() => {
      const hand = forearm({ elbow: [0.25, 1.215, -0.02], x: 0.26, from: -80, to: 52, bar: [-1, 0, 0], palm: [0, 0, -1] });
      return {
        rest: { ...STAND, hand: hand.rest, elbow: [0.3, -1, -0.2] },
        far: { hand: hand.far },
        arc: { hand: hand.arc },
        ...CURL_STAND,
        view: { yaw: -35, tilt: 8, centre: [0, 1.0, 0.05], width: 1.7, height: 2.2 },
        equipment: [
          { shape: "tube", radius: 0.015, length: 2.1, on: "hands", colour: "steel" },
          ...both({ shape: "tube", radius: 0.14, length: 0.05, at: [0.78, 0, 0], on: "hands", colour: "iron" }),
        ],
        steps: [
          "Stand tall holding a barbell with your palms facing down, about shoulder width apart, arms straight in front of your thighs.",
          "Keep your elbows next to your sides and your upper arms still, and your wrists straight: don't let them bend back.",
          "Curl the bar up until your forearms are close to your shoulders. Your forearms and the muscle on top of them do much of the work.",
          "Lower it under control until your arms are straight again.",
          "Use a lighter weight than for a normal curl. " + NO_SWING,
        ],
      };
    })(),
    "Incline_Dumbbell_Curl": (() => {
      const hand = forearm({ elbow: [0.3, 0.64, -0.363], x: 0.3, from: -88, to: 58, bar: [1, 0, 0], palm: [0, 0, 1] });
      return {
        rest: {
          pelvis: { at: [0, 0.6085, -0.0074], pitch: -40 }, spine: 0, chest: 0, neck: 8, head: 3, shrug: -4, protract: -8,
          hand: hand.rest, elbow: [0.3, -1, -0.2],
          foot: { at: [0.23, 0.105, 0.4], turn: 14 }, knee: [0.25, 1, 0.3],
        },
        far: { hand: hand.far },
        arc: { hand: hand.arc },
        stance: "lying", rides: true,
        effort: { chest: -1, neck: 2, head: 2, shrug: 2 },
        time: { out: 1.4, back: 2.0 },
        view: { yaw: -80, tilt: 10, centre: [0, 0.75, -0.15], width: 2.0, height: 1.9 },
        equipment: [...dumbbell, ...inclineBench(50)],
        steps: [
          "Set a bench to about 45 to 60 degrees and sit back on it with your feet flat on the floor and a dumbbell in each hand.",
          "Let your arms hang straight down behind the line of your chest, palms facing forward, until you feel a stretch along the front of your upper arms.",
          "Curl the dumbbells up without moving your elbows forward. Your upper arms stay where they are.",
          "Squeeze your biceps at the top, then lower under control until your arms are straight again. The stretch at the bottom is the point of this exercise.",
          "Use lighter dumbbells than for a standing curl.",
        ],
      };
    })(),

    Preacher_Curl: (() => {
      const hand = forearm({ elbow: [0.16, 0.817, 0.305], x: 0.16, from: -29, to: 80, bar: [Math.cos(25 * DEG), 0, Math.sin(25 * DEG)], palm: [-Math.sin(25 * DEG), 0, Math.cos(25 * DEG)] });
      return {
        rest: { ...PREACHER_BODY, hand: hand.rest, elbow: [0.1, -0.75, 0.66] },
        far: { hand: hand.far, chest: 6, neck: -10 },
        arc: { hand: hand.arc },
        stance: "seated", rides: true,
        effort: { chest: 1, neck: -2, head: 3, shrug: 2 },
        time: { out: 1.3, back: 2.1 },
        view: { yaw: -75, tilt: 10, centre: [0, 0.85, 0.2], width: 2.0, height: 1.9 },
        equipment: [...ezBar({ x: 0.16, y: hand.rest.at[1], z: hand.rest.at[2], roll: -29 + 90 }), ...PREACHER_BENCH],
        steps: [
          "Set the seat so that your armpits rest on top of the pad, and lay your upper arms flat along it. Hold an EZ bar with your palms facing up.",
          "Start with your arms almost straight, but don't let your elbows snap fully straight at the bottom: keep a little bend and stay in control.",
          "Curl the bar up until your forearms are near vertical, and squeeze your biceps. Keep your elbows and the backs of your arms on the pad.",
          "Lower the bar slowly, taking about two seconds or more, back to the almost straight arms.",
          "Choose a weight you can lower under control: the pad takes away any swing, so there is nowhere to hide.",
        ],
      };
    })(),
    Machine_Preacher_Curls: (() => {
      const hand = forearm({ elbow: [0.16, 0.817, 0.305], x: 0.16, from: -29, to: 80, bar: [1, 0, 0], palm: [0, 0, 1] });
      return {
        rest: { ...PREACHER_BODY, hand: hand.rest, elbow: [0.1, -0.75, 0.66] },
        far: { hand: hand.far, chest: 6, neck: -10 },
        arc: { hand: hand.arc },
        stance: "seated",
        effort: { chest: 1, neck: -2, head: 3, shrug: 2 },
        time: { out: 1.3, back: 2.1 },
        view: { yaw: -75, tilt: 10, centre: [0, 0.85, 0.2], width: 2.0, height: 1.9 },
        equipment: [...levers({ pivot: [0.817, 0.305], hand: [0.16, ...hand.rest.at.slice(1)], grip: "level", plates: [0.18, -0.3] }), ...PREACHER_BENCH],
        steps: [
          "Set the seat so that your armpits rest on top of the pad, and lay your upper arms flat along it. Hold the handles with your palms facing up.",
          "Line up your elbows with the turning point of the machine, so that the handles move round the same point as your forearms.",
          "Curl the handles up until your forearms are near vertical, and squeeze your biceps. Keep your elbows and the backs of your arms on the pad.",
          "Lower the handles slowly back to almost straight arms. Keep a little bend at the bottom and stay in control.",
        ],
      };
    })(),
    Spider_Curl: (() => {
      const hand = forearm({ elbow: [0.16, 0.805, 0.25], x: 0.16, from: -85, to: 50, bar: [Math.cos(25 * DEG), 0, Math.sin(25 * DEG)], palm: [-Math.sin(25 * DEG), 0, Math.cos(25 * DEG)] });
      return {
        rest: {
          pelvis: { at: [0, 0.85, -0.2], pitch: 55 }, spine: 0, chest: -3, neck: -12, head: -6, shrug: 2, protract: 12,
          hand: hand.rest, elbow: [0.1, -1, 0],
          foot: { at: [0.3, 0.195, -0.72], turn: 8, pitch: 40 }, knee: [0.2, -0.3, 1],
        },
        far: { hand: hand.far },
        arc: { hand: hand.arc },
        stance: "supported", rides: true,
        effort: { chest: -1.5, neck: -1, head: 2, shrug: 1 },
        time: { out: 1.3, back: 2.0 },
        view: { yaw: -112, tilt: 12, centre: [0, 0.75, -0.02], width: 2.2, height: 2.0 },
        equipment: [...ezBar({ x: 0.16, y: hand.rest.at[1], z: hand.rest.at[2], roll: -85 + 90 }), ...SPIDER_BENCH],
        steps: [
          "Set a bench to about 45 degrees and lie face down on it, with your chest against the top of the pad and your arms hanging straight down in front of it. Hold an EZ bar with your palms facing forward.",
          "Let your arms hang straight, with your upper arms pointing straight down and staying there for the whole set.",
          "Curl the bar up until your forearms are close to your shoulders, and squeeze your biceps hard: the weight is heaviest at the top here.",
          "Lower it slowly back to straight arms.",
          "Keep your chest on the pad. There is no way to swing the weight, so use a lighter bar than you would standing.",
        ],
      };
    })(),
    "apogee-recline-dumbbell-curl": (() => {
      const hand = forearm({ elbow: [0.3, 0.69, -0.29], x: 0.3, from: -88, to: 58, bar: [1, 0, 0], palm: [0, 0, 1] });
      return {
        rest: {
          pelvis: { at: [0, 0.6, 0.02], pitch: -30 }, spine: 0, chest: 0, neck: 6, head: 3, shrug: -3, protract: -6,
          hand: hand.rest, elbow: [0.3, -1, -0.2],
          foot: { at: [0.23, 0.105, 0.4], turn: 14 }, knee: [0.25, 1, 0.3],
        },
        far: { hand: hand.far },
        arc: { hand: hand.arc },
        stance: "lying", rides: true,
        effort: { chest: -1, neck: 2, head: 2, shrug: 2 },
        time: { out: 1.4, back: 2.0 },
        view: { yaw: -80, tilt: 10, centre: [0, 0.75, -0.1], width: 2.0, height: 1.9 },
        equipment: [...dumbbell, ...inclineBench(60)],
        steps: [
          "Set a bench to about 60 degrees, steeper than for an incline curl, and sit back against it with your feet flat on the floor and a dumbbell in each hand.",
          "Let your arms hang straight down, palms facing forward. Your upper arms are a little behind your chest, which stretches the biceps a little at the bottom.",
          "Curl the dumbbells up without moving your elbows forward. Your upper arms stay where they are.",
          "Squeeze your biceps at the top, then lower under control until your arms are straight again.",
          "This is gentler on the shoulders than the flatter incline curl. Use a weight you can lift without leaning forward off the bench.",
        ],
      };
    })(),
    "apogee-bayesian-cable-curl": (() => {
      const hand = forearm({ elbow: [0.3, 1.227, -0.132], x: 0.3, from: -95, to: 30, bar: [1, 0, 0], palm: [0, 0, 1] });
      return {
        rest: { ...STAND, pelvis: { at: [0, 1.015, -0.03], pitch: 6 }, hand: hand.rest, elbow: [0.3, -0.9, -0.4],
          foot: { at: [0.13, 0.105, 0.14], turn: 8 }, other: { foot: { at: [0.13, 0.105, -0.2], turn: 14 } } },
        far: { hand: hand.far },
        arc: { hand: hand.arc },
        stance: "standing", rides: true,
        effort: { pelvis: { at: [0, -0.01, 0.018], pitch: -1 }, chest: -1, neck: 3, head: 3, shrug: 4, protract: 3 },
        time: { out: 1.3, back: 2.0 },
        view: { yaw: 40, tilt: 8, centre: [0, 0.9, -0.35], width: 2.4, height: 2.2 },
        equipment: [
          { shape: "tube", radius: 0.014, length: 0.5, on: "hands", colour: "steel" },
          { shape: "cable", radius: 0.006, from: [0, 0.18, -0.74], on: "hands", colour: "steel" },
          ...towerBehind({ z: 1.1, height: 2.3, pulley: 0.18, reach: 0.36 }),
        ],
        steps: [
          "Stand with your back to a low cable, one foot a little ahead of the other, leaning forward slightly. Take the handle with your palm facing up.",
          "Let your arm reach back, behind your body, until you feel a stretch along the front of your upper arm.",
          "Curl the handle up towards your shoulder. Keep your upper arm where it is, behind your body.",
          "Squeeze your biceps at the top, then lower under control until your arm is straight again behind you.",
          "Don't swing your body: the cable keeps pulling you back, so brace your middle.",
        ],
      };
    })(),

    "Palms-Up_Barbell_Wrist_Curl_Over_A_Bench": wristCurl("barbell"),
    "Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench": wristCurl("dumbbell"),

    Concentration_Curls: (() => {
      const hand = forearm({ elbow: [0.2, 0.55, 0.21], x: 0.2, from: -86, to: 42, bar: [0, 0, 1], palm: [-1, 0, 0] });
      return {
        rest: {
          pelvis: { at: [0, 0.6, -0.12], pitch: 58 }, spine: 3, chest: 3, neck: -10, head: -6, shrug: 0, protract: 0,
          hand: hand.rest, elbow: [-0.1, -0.2, -1],
          foot: { at: [0.36, 0.105, 0.45], turn: 20 }, knee: [0.7, 0.5, 1],
          other: { hand: { at: [0.3, 0.64, 0.26], bar: [0, 0, 1], palm: [0, 1, 0], free: true }, elbow: [1, -0.6, -0.1], grip: 0.3 },
        },
        far: { hand: hand.far },
        arc: { hand: hand.arc },
        stance: "seated", rides: true,
        effort: { chest: -1, neck: 2, head: 2, shrug: 2 },
        time: { out: 1.4, back: 2.0 },
        view: { yaw: -35, tilt: 14, centre: [0, 0.6, 0.12], width: 1.9, height: 1.8 },
        equipment: [
          ...dumbbell.map((part) => ({ ...part, only: "l" })),
          { shape: "box", size: [0.3, 0.07, 0.8], at: [0, 0.455, -0.2], colour: "pad" },
          { shape: "box", size: [0.07, 0.4, 0.07], at: [0, 0.2, -0.1], colour: "frame" },
          ...[0.1, -0.5].map((z) => ({ shape: "box", size: [0.46, 0.04, 0.07], at: [0, 0.02, z], colour: "frame" })),
        ],
        steps: [
          "Sit on the end of a bench with your feet wide apart and flat on the floor, leaning forward, with a dumbbell in one hand.",
          "Brace the back of your upper arm against the inside of your thigh, just above the knee, and let the dumbbell hang with your arm straight. Put your other hand on your other thigh.",
          "Curl the dumbbell up towards your shoulder, turning your palm up as you go. Keep your elbow pressed against your thigh: it is the pivot.",
          "Squeeze your biceps at the top, then lower under control until your arm is straight again.",
          "Finish all your reps on one arm, then change sides.",
        ],
      };
    })(),
  };
};
