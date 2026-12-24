// Demos of exercises that change sides inside one repetition (2026-12-22): the alternating kettlebell cleans, the heel touches,
// the isometric wipers and the alternating renegade row. In each, `far` is the mirror image of `rest` and the demo says
// `alternates: true`, so both ways are the work and a test checks the mirror. None of them twists the trunk (heel touches bend
// it sideways), so none carries a turn in its `twist`. Same data as exercise-demos.js. Lengths: the body is 2 tall, so 1 is
// about 90 cm.

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
// A copy of `a` with `b` laid over it, part by part. A function in `b` is given what it replaces; an array or a number replaces it.
const merge = (a, b) => {
  if (typeof b === "function") return b(a);
  if (!isObject(a) || !isObject(b)) return b;
  const out = { ...a };
  for (const [key, value] of Object.entries(b)) out[key] = merge(a[key], value);
  return out;
};

// `explosive` is the output of explosiveDemos (the two-arm kettlebell clean is its model); `base` is CORE_DEMOS.
export function switchDemos(base, explosive) {
  const demos = {};
  const vary = (parent, changes) => merge(parent, changes);

  // ---- alternating kettlebell cleans: a bell in each hand; one is at the rack while the other hangs, then they swap ----
  const CLEAN = explosive["Two-Arm_Kettlebell_Clean"];
  const rack = { hand: { ...CLEAN.far.hand, free: true }, elbow: CLEAN.far.elbow };
  const hung = { hand: { at: [0.2, 0.9, 0.1], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.7, -0.3, -0.6] };
  const standing = { pelvis: { at: [0, 1.015, -0.03], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 4, knee: [0.2, 0, 1], foot: { at: [0.22, 0.105, -0.05], turn: 18 } };
  const hinged = (pitch, depth) => ({ ...CLEAN.rest, pelvis: { at: [0, 0.85 + (62 - pitch) * 0.004, -0.32 + (62 - pitch) * 0.0056], pitch }, hand: { at: [0.16, depth, -0.02], bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [0.7, -0.4, -0.6], other: { hand: { at: [0.16, depth, -0.02], bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [0.7, -0.4, -0.6] } });
  const BELLS = CLEAN.equipment;
  const KB_WARN = "Keep the bells close to your body and your wrists straight when they land, and start light.";
  // The cleaning arm follows the two-arm clean's own path (its poses at 0.84, 0.66 and 0.4 of the way up), down from the rack to the
  // hinge in the first half and up again on the other side in the second; the other arm hangs and goes down with the hips.
  const [up40, up66, up84] = CLEAN.through.map(([, pose]) => pose);
  const hangAt = (mid, k) => ({ hand: { at: [0.2 - 0.04 * k, 0.9 + (mid.hand.at[1] - 0.9) * k + 0.02, 0.1 - 0.12 * k], bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [0.7, -0.3, -0.6] });
  const armOf = ({ hand, elbow }) => ({ hand, elbow });
  const swing = (mid) => [
    [0.148, armOf(up84)], [0.29, armOf(up66)], // the hand turns over on its way down from the rack, as it does on the way up
    ...[[0.41, up40, 0.8]].map(([at, pose, k]) => [at, { ...pose, other: hangAt(mid, k) }]),
    [0.5, mid],
    ...[[0.59, up40, 0.8]].map(([at, pose, k]) => [at, { ...pose, ...hangAt(mid, k), other: { hand: pose.hand, elbow: pose.elbow } }]),
    [0.71, { other: armOf(up66) }], [0.852, { other: armOf(up84) }],
  ];
  const alternating = ({ mid, time, steps }) => ({
    ...CLEAN,
    rest: { ...CLEAN.rest, ...standing, ...rack, other: hung },
    through: swing(mid),
    far: { ...standing, ...hung, other: rack },
    alternates: true,
    lowers: false,
    time,
    equipment: BELLS,
    steps,
    warning: KB_WARN,
  });
  demos.Alternating_Hang_Clean = alternating({
    mid: hinged(52, 0.7),
    time: { out: 2.6, back: 2.6 },
    steps: [
      "Stand with your feet a little wider than your shoulders, with a kettlebell in each hand hanging in front of your thighs.",
      "Hinge your hips back and let both bells swing back between your thighs, with your back flat and your arms straight.",
      "Drive your hips forward hard and stand up fast. The legs and hips make the power; your arm only guides the bell. Pull your elbow back and in, close to your ribs, and let one bell settle on your forearm at the rack, your fist by your chest and your wrist straight. The other bell hangs.",
      "Lower the racked bell back to the hang, hinge your hips back to meet it, and clean the other bell in the same way.",
      "Keep your shoulders level and don't lean away from the bell at the rack. Alternate sides on every rep.",
    ],
  });
  demos.Double_Kettlebell_Alternating_Hang_Clean = alternating({
    mid: hinged(40, 0.8),
    time: { out: 2.2, back: 2.2 },
    steps: [
      "Stand with your feet a little wider than your shoulders, with a kettlebell in each hand hanging in front of your thighs.",
      "Clean one bell to the rack: dip your hips back a little, then drive them forward and pull your elbow back and in, so that the bell settles on your forearm with your fist by your chest and your wrist straight. The other bell stays hanging.",
      "In one smooth movement, lower the racked bell as you drive the hanging one up: the bells pass each other beside your thighs, close to your body, and your hips dip and drive once for each bell.",
      "Keep your back flat, your shoulders level and your elbows close to your ribs. Don't let the bells swing out in front of you.",
    ],
  });


  // ---- heel touches: lying with the knees bent, the trunk curls a few centimetres and bends to one side, a hand reaching its heel ----
  const CRUNCH = base.Crunches;
  const touchFoot = { foot: { at: [0.27, 0.105, 0.3], turn: 10 }, knee: [0.1, 1, 0.3] };
  const reach = { hand: { at: [0.3, 0.08, 0.2], bar: [0, 0, 1], palm: [0, -1, 0], free: true, frame: undefined }, elbow: [0.6, 0, 0.2] };
  const side = { hand: { at: [0.2, 0.05, 0.02], bar: [0, 0, 1], palm: [0, -1, 0], free: true, frame: undefined }, elbow: [0.5, 0, -0.5] };
  const bent = (sign) => ({ twist: { pelvis: [0, 0], spine: [0, -5 * sign], chest: [0, -12 * sign], neck: [0, -4 * sign] } });
  demos.Alternate_Heel_Touchers = vary(CRUNCH, {
    rest: { spine: 12, chest: 22, neck: 12, head: 3, ...touchFoot, ...reach, grip: 0.2, twist: bent(1).twist, other: { ...side, ...touchFoot } },
    far: { spine: 12, chest: 22, neck: 12, head: 3, ...touchFoot, ...side, grip: 0.2, twist: bent(-1).twist, other: { ...reach, ...touchFoot } },
    alternates: true,
    lowers: false,
    effort: { chest: 1, neck: 1, head: 1 },
    time: { out: 1.4, back: 1.4 },
    view: { yaw: -35, tilt: 28, centre: [0, 0.3, 0.1], width: 2.3, height: 1.6 },
    steps: [
      "Lie on your back with your knees bent and your feet flat on the floor, a little wider than your hips, about 45 to 60 cm (18 to 24 inches) apart. Rest your arms by your sides.",
      "Tighten your stomach and curl your shoulders just off the floor, then reach sideways along the floor towards one heel, bending your trunk to that side, until your fingertips touch it.",
      "Come back down under control, and reach for the other heel in the same way. One on each side is one repetition.",
      "The movement is small: a few inches. Your shoulder blades come up, but your lower back and hips stay on the floor and your feet don't move. Don't pull on your neck: look at the ceiling.",
    ],
  });

  // ---- isometric wipers: in the push-up position, the body shifts as far as it can to one side, that elbow bending, then to the other ----
  const PU = base.Pushups;
  const shifted = (sign) => ({
    pelvis: { at: [0.09 * sign, 0.3, 0.04], pitch: 80 }, spine: 0, chest: 0, neck: -6, head: -4, protract: 4,
    twist: { pelvis: [0, 0], spine: [0, -5 * sign], chest: [0, -14 * sign], neck: [0, 0] },
  });
  const bendArm = { hand: { at: [0.44, 0.021, 0.485], bar: [-1, 0, 0], palm: [0, -1, 0] }, elbow: [1, 0.3, -0.3] };
  const straightArm = { hand: { at: [0.44, 0.021, 0.485], bar: [-1, 0, 0], palm: [0, -1, 0] }, elbow: [0.4, 0.2, -1] };
  demos.Isometric_Wipers = vary(PU, {
    rest: { ...shifted(1), ...bendArm, other: straightArm },
    far: { ...shifted(-1), ...straightArm, other: bendArm },
    arc: undefined,
    alternates: true,
    lowers: false,
    time: { out: 1.8, back: 1.8 },
    steps: [
      "Get into the push-up position, with your hands just outside shoulder width, your legs straight and your body in one line from your head to your heels.",
      "Shift your body weight as far as you can to one side. The elbow on that side bends and your chest comes down towards that hand, while your other arm stays straight and carries less of the weight.",
      "Push through the bent arm to come back up, then drop to the other side in the same way. Your hands and feet don't move.",
      "Keep your hips level and your body in a straight line: don't let your hips sag or twist. Go slowly and stay in control.",
    ],
  });

  // ---- alternating renegade row: plank on two kettlebells; one bell is rowed to the ribs while the other hand holds the body up ----
  const BELL_PAIR = [{ shape: "kettlebell", on: "hand", hang: [0, -1, 0], colour: "iron" }];
  const plankOnBells = { pelvis: { at: [0, 0.48, 0.0], pitch: 68 }, spine: 0, chest: 0, neck: -6, head: -4, shrug: 0, protract: 6, grip: 0.5 };
  const onBell = { hand: { at: [0.3, 0.26, 0.48], bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [0.6, 0.3, -1] };
  const rowed = { hand: { at: [0.28, 0.7, 0.2], bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [0.4, 1, -0.5] };
  demos.Alternating_Renegade_Row = vary(PU, {
    rest: { ...plankOnBells, ...rowed, foot: { at: [0.3, 0.242, -0.87], pitch: 60 }, knee: [0, -1, 0.2], other: onBell },
    through: [[0.5, { hand: { at: [0.3, 0.26, 0.48] }, elbow: [0.6, 0.3, -1], other: { hand: { at: [0.3, 0.26, 0.48] }, elbow: [0.6, 0.3, -1] } }]],
    far: { ...plankOnBells, ...onBell, foot: { at: [0.3, 0.242, -0.87], pitch: 60 }, knee: [0, -1, 0.2], other: rowed },
    arc: undefined,
    alternates: true,
    lowers: false,
    time: { out: 1.6, back: 1.6 },
    equipment: [PU.equipment[0], ...BELL_PAIR, { shape: "straps", colour: "strap" }],
    strapsRecommended: true,
    steps: [
      "Put two kettlebells on the floor about shoulder width apart. Get into the push-up position with a hand on each handle and your feet wide, so that your body is in one straight line from head to heels.",
      "Push one kettlebell into the floor to hold yourself steady, and row the other one: pull your elbow back past your ribs, drawing your shoulder blade towards your spine, until your hand is beside your lower ribs.",
      "Lower the bell to the floor under control, and row the other one. One on each side is one repetition.",
      "Lifting straps are recommended, so that your grip doesn't give out before your back does.",
      "Keep your hips and shoulders square to the floor: don't let your hips twist or sag as the bell comes up. A wider stance makes this easier. Use light bells first.",
    ],
    warning: "Use light bells and keep your hips level. Let go of the row, not the plank, if you start twisting.",
  });

  // ---- elbow to knee: on the back, one ankle over the other knee, hands behind the head; the opposite elbow comes to the crossed knee ----
  const CB = base["Cross-Body_Crunch"];
  demos.Elbow_to_Knee = vary(CB, {
    rest: { other: { foot: { at: [-0.1, 0.5, 0.3], turn: 10 }, knee: [1, 0.5, 0.2] } },
    far: { other: { foot: { at: [-0.1, 0.5, 0.3], turn: 10 }, knee: [1, 0.5, 0.2] } },
    steps: [
      "Lie on your back with one leg bent and its foot flat on the floor. Cross the other ankle over that knee, so that your crossed knee points out to the side. Put your fingertips lightly behind your head, with your elbows wide.",
      "Tighten your stomach, curl your shoulders off the floor and turn your ribs, bringing the elbow on the side of your bent foot towards the knee that is crossed over.",
      "Turn from your middle: your hands don't pull on your head, and your elbow doesn't need to touch the knee. Your lower back stays on the floor.",
      "Lower slowly, under control. Finish all your repetitions on this side, then swap the crossed leg and do the other side.",
    ],
  });

  return demos;
}
