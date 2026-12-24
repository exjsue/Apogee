import { gluteDrive, standingLegCurl } from "./machines-legs.js";
// Demos for the rest of the deadlifts, good mornings, hip thrusts and bridges, kickbacks, hip abduction and adduction, leg
// curls and calf raises (John's batch, 2026-12-22). Each one is a parent demo (exercise-demos.js, exercise-demos-legs.js) with
// what defines the variation changed: the stance, the grip, the bar, the machine or the load. exercise-demos.js hands in the
// demos built so far (`base`) and its building blocks, and adds what this returns to DEMOS.
// The form is researched first: DECISIONS.md, "hip and calf demos". Rules for what a demo is: exercise-demos.js.

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
// A copy of `a` with `b` laid over it, part by part. A function in `b` is given what it replaces; an array or a number replaces it.
const merge = (a, b) => {
  if (typeof b === "function") return b(a);
  if (!isObject(a) || !isObject(b)) return b;
  const out = { ...a };
  for (const [key, value] of Object.entries(b)) out[key] = merge(a[key], value);
  return out;
};

const STRAPS_OPTIONAL = "Lifting straps, as shown, are optional: they help if your grip gives out before your legs and back do.";
const STRAPS_RECOMMENDED = "Lifting straps, as shown, are recommended here, because your grip usually gives out before your hamstrings do. You can do it without them.";
const BACK_WARNING = "Stop before your back rounds. Start light and add weight slowly.";

export function hipsMoreDemos(base, { both, dumbbell, longBar, smithRails, tower, landmine }) {
  const demos = {};
  const vary = (parent, changes) => merge(parent, changes);
  const bothEnds = (part) => [part, { ...part, ends: part.ends.map(([x, y, z]) => [-x, y, z]) }];
  const CD = base["seed-conventional-deadlift"], SD = base.Sumo_Deadlift, TB = base.Trap_Bar_Deadlift;
  const RDL = base["seed-romanian-deadlift"], DRDL = base["apogee-dumbbell-romanian-deadlift"], SLD = base["Stiff-Legged_Barbell_Deadlift"];
  const RP = base.Rack_Pulls;
  // the bar, its plates and the straps of the parent's equipment, then what is added
  const plus = (parent, ...parts) => [...parent.equipment, ...parts.flat()];
  // a band, or a chain, from a fixed point (on the floor, or at the top of a rack) to each end of the bar, outside the plates
  const toBar = (from = [0.9, 0.02, 0], { x = 0.9, hand = 0.3, colour = "frame", radius = 0.013 } = {}) => [1, -1].map((side) => ({ shape: "cable", radius, from: [side * from[0], from[1], from[2]], side, offset: [side * (x - hand), 0, 0], colour }));
  const bandsToBar = (hand = 0.3, x = 0.9) => toBar([x, 0.02, 0.0], { x, hand });
  const chains = (hand = 0.3, x = 0.9) => toBar([x, 0.03, 0.0], { x, hand, colour: "steel", radius: 0.011 });
  // the heap that the chain lies in
  const rackTop = [
    ...both({ shape: "box", size: [0.07, 2.1, 0.07], at: [1.0, 1.05, -0.25], colour: "frame" }),
    { shape: "box", size: [2.07, 0.07, 0.07], at: [0, 2.1, -0.25], colour: "frame" },
  ];
  const seeBands = { view: { yaw: -55, tilt: 8, width: 2.8, height: 2.4, centre: [0, 1.0, 0] } };
  const heaps = (x = 0.9) => [x, -x].map((at) => ({ shape: "box", size: [0.09, 0.05, 0.16], at: [at, 0.025, 0.0], colour: "steel" }));

  // ---- deadlifts from the floor with a bar: the conventional deadlift, its grips, its start and its resistance ----
  demos.Axle_Deadlift = vary(CD, {
    equipment: (equipment) => [{ ...equipment[0], radius: 0.028 }, ...equipment.slice(1)],
    steps: [
      "Use an axle bar, a thick bar about 5 centimetres across. Stand with it over the middle of your feet, feet about hip width apart, bend down and take it just outside your legs.",
      ...CD.steps.slice(1, 5),
      "The thick bar is harder to hold, so your grip tires before your legs do. Lifting straps, as shown, are optional: use them if you want the legs and back to be the limit.",
    ],
  });
  // standing on a low platform: the bar starts lower than the shins and the hips start lower than the knees
  const FIVE_CM = 0.055;
  const platform = { shape: "box", size: [0.7, FIVE_CM, 0.55], at: [0, FIVE_CM / 2, -0.05], colour: "frame" };
  demos.Deficit_Deadlift = vary(CD, {
    rest: { pelvis: { at: [0, 1.015 + FIVE_CM, -0.04] }, hand: { at: [0.3, 0.86 + FIVE_CM, 0.11] }, foot: { at: [0.12, 0.105 + FIVE_CM, -0.05] } },
    far: { pelvis: { at: [0, 0.54 + FIVE_CM - 0.04, -0.5], pitch: 66 } },
    equipment: (equipment) => [...equipment, platform],
    steps: [
      "Stand on a low platform, about 4 to 5 centimetres high, with the bar over the middle of your feet and your feet about hip width apart. Bend down and take the bar just outside your legs.",
      "Your hips start lower and the bar travels further than from the floor, so use less weight than usual. Lift your chest and pull your shoulders down so that your back is flat and your arms are straight.",
      ...CD.steps.slice(2, 5),
      "Lifting straps, as shown, are optional.",
    ],
    warning: "The deficit asks for more hip and back flexibility. Stop before your back rounds, and start much lighter than your normal deadlift.",
  });
  demos.Snatch_Deadlift = vary(CD, {
    rest: { hand: { at: [0.42, 0.9, 0.12] }, elbow: [1, -1, -0.1] },
    far: { pelvis: { at: [0, 0.6, -0.5], pitch: 70 }, hand: { at: [0.42, 0.23, 0.0] }, elbow: [1, -1, -0.1] },
    steps: [
      "Stand with your feet about hip width apart and the bar over the middle of your feet. Bend down and take the bar with a very wide, overhand grip, wide enough that the bar would sit in the crease of your hips when you stand.",
      "Your hips start lower and your torso more horizontal than in a conventional deadlift. Lift your chest and pull your shoulders down so that your back is flat and your arms are straight.",
      "Push the floor away with your legs, keeping the bar against them. Your hips and shoulders rise together until the bar is at your knees, then your hips drive forward.",
      "Stand tall at the top, then lower the same way, under control.",
      STRAPS_OPTIONAL,
    ],
    warning: "The wide grip makes the pull longer and hard on your upper back. Stop before your back rounds, and use less than your normal deadlift.",
  });
  demos.Clean_Deadlift = vary(CD, {
    rest: { hand: { at: [0.22, 0.86, 0.11] } },
    far: { pelvis: { at: [0, 0.57, -0.46], pitch: 58 }, hand: { at: [0.22, 0.23, 0.0] } },
    steps: [
      "Stand with the bar over the middle of your feet and your feet about hip width apart. Bend down and take the bar with a grip just outside your legs, a little narrower than for a normal deadlift.",
      "Start with your hips a little higher and your shoulders a little over the bar, as in a clean. Lift your chest so that your back is flat and your arms are straight.",
      "Push the floor away with your legs and stand up, keeping the bar against your legs. Don't pull with your arms.",
      "Stand tall at the top, then lower the same way, under control.",
      STRAPS_OPTIONAL,
    ],
    warning: BACK_WARNING,
  });
  demos.Deadlift_with_Bands = vary(CD, {
    ...seeBands,
    equipment: (equipment) => [...equipment, ...bandsToBar(0.9)],
    steps: [
      "Anchor two resistance bands to the base of the rack or to heavy dumbbells on the floor, and loop each over an end of the bar, outside the plates.",
      ...CD.steps.slice(0, 5),
      "The bands pull harder the higher you lift, so the top of the lift is the hardest part, and the bottom lighter. Choose bands that don't pull the bar out of your hands.",
    ],
    warning: BACK_WARNING,
  });
  demos.Deadlift_with_Chains = vary(CD, {
    ...seeBands,
    equipment: (equipment) => [...equipment, ...heaps(), ...chains()],
    steps: [
      "Hang a chain from each end of the bar, over the sleeve outside the plates, so that part of each chain lies in a heap on the floor when the bar is down.",
      ...CD.steps.slice(0, 5),
      "As the bar rises the chains lift off the floor, so the lift gets heavier towards the top and lighter at the bottom.",
    ],
    warning: BACK_WARNING,
  });
  demos.Reverse_Band_Deadlift = vary(CD, {
    ...seeBands,
    equipment: (equipment) => [...equipment, ...toBar([0.9, 2.1, -0.25]), ...rackTop],
    steps: [
      "Fix two resistance bands to the top of a power rack and loop each over an end of the bar, outside the plates, so that they pull the bar up.",
      ...CD.steps.slice(0, 5),
      "With reverse bands the bar is lightest at the top, where the bands pull up the most, and heaviest off the floor, where they are slack. This suits lifters who are strong at the top and weak at the start.",
    ],
    warning: BACK_WARNING,
  });
  // sumo with bands and chains
  demos.Sumo_Deadlift_with_Bands = vary(SD, {
    ...seeBands,
    equipment: (equipment) => [...equipment, ...bandsToBar(0.17)],
    steps: [
      "Anchor two resistance bands to the base of the rack or to heavy dumbbells on the floor, and loop each over an end of the bar, outside the plates.",
      ...SD.steps.slice(0, 4),
      "The bands pull harder the higher you lift, so the top of the lift is the hardest part.",
    ],
  });
  demos.Sumo_Deadlift_with_Chains = vary(SD, {
    ...seeBands,
    equipment: (equipment) => [...equipment, ...heaps(), ...chains(0.17)],
    steps: [
      "Hang a chain from each end of the bar, over the sleeve outside the plates, so that part of each chain lies in a heap on the floor when the bar is down.",
      ...SD.steps.slice(0, 4),
      "As the bar rises the chains lift off the floor, so the lift gets heavier towards the top.",
    ],
  });
  demos.Reverse_Band_Sumo_Deadlift = vary(SD, {
    ...seeBands,
    equipment: (equipment) => [...equipment, ...toBar([0.9, 2.1, -0.25], { hand: 0.17 }), ...rackTop],
    steps: [
      "Fix two resistance bands to the top of a power rack and loop each over an end of the bar, outside the plates, so that they pull the bar up.",
      ...SD.steps.slice(0, 4),
      "The bar is lightest at the top, where the bands pull up the most, and heaviest off the floor.",
    ],
  });

  // ---- deadlifts from higher up: the bar starts on pins or blocks, the pull is shorter ----
  demos["apogee-block-pull"] = vary(RP, {
    equipment: (equipment) => equipment.map((part) => part.shape === "box" && part.at[0] === 0.6 ? { ...part, at: [part.at[0], part.at[1], part.at[2]] } : part),
    steps: [
      "Put the bar on blocks or low pins so that it sits at about mid-shin or just below your knees. Stand with the bar over the middle of your feet, feet about hip width apart.",
      ...RP.steps.slice(1, 4),
      "Lower the bar back to the blocks under control, with your back still flat, and let it rest there for a moment before the next rep.",
      RP.steps[5],
    ],
  });
  demos["Rack_Pull_with_Bands"] = vary(RP, {
    ...seeBands,
    equipment: (equipment) => [...equipment, ...bandsToBar(0.3)],
    steps: [
      "Anchor two resistance bands to the base of the rack and loop each over an end of the bar, outside the plates. Set the pins so that the bar sits just below your knees. Stand with the bar over the middle of your feet, your feet about hip width apart.",
      ...RP.steps.slice(1, 5),
      "The bands pull harder the higher you lift, so the top of the lift is the hardest part.",
      RP.steps[5],
    ],
  });

  // ---- Smith machine: the bar only goes up and down, so the hands stay at one distance from the front ----
  const SMITH_Z = 0.115; // in front of the thighs when standing
  const smith = (parent, z, changes = {}) => vary(parent, {
    rest: { hand: { at: (at) => [at[0], at[1], z] } },
    far: { hand: { at: (at) => [at[0], at[1], z] } },
    equipment: (equipment) => [...equipment, ...smithRails(z)],
    ...changes,
  });
  demos["apogee-smith-machine-deadlift"] = smith(CD, SMITH_Z, {
    steps: [
      "Set the Smith machine bar at the floor, or on its lowest stops. Stand with the bar over the middle of your feet, feet about hip width apart, and take the bar just outside your legs.",
      ...CD.steps.slice(1, 5),
      "The bar can only go straight up and down, so your hips and shoulders have to find the line themselves: keep the bar over the middle of your feet.",
      STRAPS_OPTIONAL,
    ],
  });
  demos["apogee-smith-machine-sumo-deadlift"] = smith(SD, SMITH_Z, {
    steps: [
      "Set the Smith machine bar at the floor, or on its lowest stops. Stand with your feet wide, toes turned out about 30 to 45 degrees, and take the bar with your hands inside your knees.",
      ...SD.steps.slice(1, 4),
      "The bar can only go straight up and down, so keep it over the middle of your feet.",
      STRAPS_OPTIONAL,
    ],
  });
  demos["apogee-smith-machine-rack-pull"] = smith(RP, SMITH_Z, {
    steps: [
      "Set the Smith machine's stops so that the bar sits just below your knees. Stand with the bar over the middle of your feet, feet about hip width apart.",
      ...RP.steps.slice(1, 4),
      "Lower the bar back to the stops under control, with your back still flat.",
      RP.steps[5],
    ],
  });
  demos["Smith_Machine_Stiff-Legged_Deadlift"] = smith(SLD, SMITH_Z, {
    steps: [
      "Set the Smith machine bar at about hip height. Stand with your feet about hip width apart, holding the bar in front of your thighs, with your legs almost straight.",
      ...SLD.steps.slice(1, 4),
      STRAPS_RECOMMENDED,
    ],
  });
  demos["apogee-smith-machine-romanian-deadlift"] = smith(RDL, SMITH_Z, {
    steps: [
      "Set the Smith machine bar at about hip height. Stand with your feet about hip width apart, with your knees slightly bent. Hold the bar in front of your thighs, just outside them.",
      ...RDL.steps.slice(1, 5),
      STRAPS_RECOMMENDED,
    ],
  });

  // ---- Romanian deadlift variations on the bar ----
  demos.Romanian_Deadlift_from_Deficit = vary(RDL, {
    rest: { pelvis: { at: [0, 1.015 + FIVE_CM, -0.04] }, hand: { at: [0.3, 0.86 + FIVE_CM, 0.11] }, foot: { at: [0.12, 0.105 + FIVE_CM, -0.05] } },
    far: { pelvis: { at: [0, 0.95 + FIVE_CM - 0.03, -0.3], pitch: 74 }, hand: { at: [0.3, 0.39 + FIVE_CM - 0.02, 0.045] } },
    equipment: (equipment) => [...equipment, platform],
    steps: [
      "Stand on a low platform, about 4 to 5 centimetres high, holding the bar in front of your thighs, just outside them, with your knees slightly bent.",
      ...RDL.steps.slice(1, 3),
      "The platform lets the bar go lower, so stop as soon as your back would start to round, even if the bar isn't far down. Keep your knees at the same slight bend.",
      RDL.steps[4],
      STRAPS_RECOMMENDED,
    ],
  });
  demos["apogee-sumo-romanian-deadlift"] = vary(RDL, {
    rest: { pelvis: { at: [0, 0.97, -0.04] }, hand: { at: [0.17, 0.86, 0.11] }, foot: { at: [0.32, 0.105, -0.05], turn: 30 }, knee: [0.5, 0, 1] },
    far: { hand: { at: [0.17, 0.46, 0.045] }, pelvis: { at: [0, 0.9, -0.27], pitch: 66 } },
    steps: [
      "Stand with your feet wide, toes turned out about 30 degrees, holding the bar in front of your thighs with your hands inside your legs, and your knees slightly bent and out over your toes.",
      "Keep your back flat and your shoulders down, and push your hips back.",
      "Let the bar slide down your thighs, staying close to your legs, until you feel a strong stretch in the inside and back of your thighs. Keep your knees at the same slight bend.",
      "Drive your hips forward and stand tall, squeezing your buttocks at the top.",
      STRAPS_RECOMMENDED,
    ],
  });
  demos["apogee-snatch-grip-romanian-deadlift"] = vary(RDL, {
    rest: { hand: { at: [0.38, 0.93, 0.11] }, elbow: [1, -1, -0.1] },
    far: { hand: { at: [0.38, 0.5, 0.045] }, elbow: [1, -1, -0.1] },
    steps: [
      "Stand with your feet about hip width apart, holding the bar with a very wide, overhand grip, wide enough that the bar sits in the crease of your hips, with your knees slightly bent.",
      ...RDL.steps.slice(1, 3),
      "The wide grip makes the bar travel further, so it ends up lower down your shins than with a normal grip.",
      RDL.steps[4],
      STRAPS_RECOMMENDED,
    ],
  });
  demos["apogee-band-romanian-deadlift"] = vary(RDL, {
    ...seeBands,
    equipment: (equipment) => [...equipment, ...bandsToBar(0.3)],
    steps: [
      "Anchor two resistance bands to the floor, or to heavy dumbbells, and loop each over an end of the bar, outside the plates. Stand with your knees slightly bent, holding the bar in front of your thighs.",
      ...RDL.steps.slice(1, 5),
      "The bands pull harder the higher you lift, so you stand up against the most resistance.",
      STRAPS_RECOMMENDED,
    ],
  });
  demos["Stiff-Legged_Dumbbell_Deadlift"] = vary(SLD, {
    rest: { hand: { at: [0.27, 0.86, 0.1], bar: [0, 0, 1], palm: [-1, 0, 0] } },
    far: { hand: { at: [0.27, 0.4, 0.06], bar: [0, 0, 1], palm: [-1, 0, 0] } },
    equipment: () => [...dumbbell, { shape: "straps", colour: "strap" }],
    steps: [
      "Stand with your feet about hip width apart, a dumbbell in each hand in front of your thighs, with your legs almost straight.",
      ...SLD.steps.slice(1, 4),
      STRAPS_RECOMMENDED,
    ],
  });
  demos.Wide_Stance_Stiff_Legs = vary(SLD, {
    rest: { pelvis: { at: [0, 1.0, -0.04] }, hand: { at: [0.3, 0.86, 0.11] }, foot: { at: [0.3, 0.105, -0.05], turn: 25 }, knee: [0.3, 0, 1] },
    far: { hand: { at: [0.3, 0.45, 0.06] }, pelvis: { at: [0, 0.95, -0.28], pitch: 74 } },
    steps: [
      "Stand with your feet wide, toes turned out a little, holding the bar in front of your thighs, with your legs almost straight.",
      "Keep your back flat and your shoulders down, and push your hips back.",
      "Let the bar slide down your thighs and shins until you feel a strong stretch in the inside and back of your thighs. The wide stance lets your torso go down further with your legs straight.",
      "Drive your hips forward and stand tall, squeezing your buttocks at the top.",
      STRAPS_RECOMMENDED,
    ],
    warning: BACK_WARNING,
  });

  // ---- trap bar, dumbbells, kettlebells and a cable: the weight is at the sides or between the feet ----
  const DD = { ...TB, equipment: [...dumbbell] };
  delete DD.strapsRecommended;
  demos["apogee-dumbbell-deadlift"] = vary(DD, {
    rest: { hand: { at: [0.3, 0.86, -0.02] } },
    far: { pelvis: { at: [0, 0.6, -0.38], pitch: 50 }, hand: { at: [0.3, 0.3, -0.02] } },
    steps: [
      "Stand with your feet about hip width apart and a dumbbell on the floor at each side of your feet, in line with the middle of them. Bend down and take them, with your palms facing your legs.",
      "Lift your chest and pull your shoulders down so that your back is flat and your arms are straight.",
      "Push the floor away with your legs. Your hips and shoulders rise together until the weight is at your knees, then your hips drive forward.",
      "Stand tall at the top, squeezing your buttocks. Lower the dumbbells under control, hips back and knees bending, and set them down.",
      "Because the weight is at your sides and not in front of you, this is easier on your back than a barbell deadlift.",
    ],
    warning: BACK_WARNING,
  });
  demos["apogee-high-handle-trap-bar-deadlift"] = vary(TB, {
    far: { pelvis: { at: [0, 0.68, -0.32], pitch: 42 }, hand: { at: [0.3, 0.45, -0.02] } },
    steps: [
      "Stand inside the trap bar and flip it so that the high handles face up: they are about 10 centimetres higher than the low ones. Your feet are about hip width apart and the handles level with your hips. Bend down and take the handles.",
      ...TB.steps.slice(1, 4),
      "The high handles start the bar higher, so you bend less and the lift is shorter. It is easier on your back and hips than the low handles, and a good choice if you are tall or stiff.",
    ],
    warning: BACK_WARNING,
  });
  demos.Rickshaw_Deadlift = vary(TB, {
    far: { pelvis: { at: [0, 0.57, -0.38], pitch: 50 }, hand: { at: [0.3, 0.27, -0.02] } },
    steps: [
      "Stand inside the rickshaw frame, with your feet about hip width apart. The frame holds the weight at both sides of you, with the handles in the middle. Bend down and take the handles.",
      ...TB.steps.slice(1, 4),
      "The frame sits further out than a trap bar, so the weight swings less. Lower it under control and set it down.",
    ],
    warning: BACK_WARNING,
  });
  demos["apogee-trap-bar-romanian-deadlift"] = vary(DRDL, {
    equipment: () => [...TB.equipment, { shape: "straps", colour: "strap" }],
    steps: [
      "Stand inside the trap bar, with your feet about hip width apart, holding the handles beside your thighs with your knees slightly bent.",
      ...DRDL.steps.slice(1, 5),
      STRAPS_RECOMMENDED,
    ],
  });
  // kettlebell: the bell hangs from a handle that both hands hold in front of the thighs, and goes down between the feet
  const bell = () => [{ shape: "kettlebell", size: 1.25, on: "hands", colour: "iron" }];
  demos["apogee-kettlebell-deadlift"] = vary(CD, {
    rest: { hand: { at: [0.05, 0.84, 0.1] } },
    far: { pelvis: { at: [0, 0.54, -0.46], pitch: 60 }, hand: { at: [0.05, 0.33, 0.02] } },
    equipment: () => bell(),
    steps: [
      "Stand with your feet about hip width apart and the kettlebell on the floor between them, a little in front of your toes. Bend down and take the handle with both hands.",
      "Lift your chest and pull your shoulders down so that your back is flat and your arms are straight.",
      "Push the floor away with your legs. Your hips and shoulders rise together until the weight is at your knees, then your hips drive forward.",
      "Stand tall at the top, squeezing your buttocks. Lower the bell by pushing your hips back first, then bending your knees, and set it down.",
    ],
    warning: BACK_WARNING,
  });
  demos["apogee-kettlebell-sumo-deadlift"] = vary(SD, {
    rest: { hand: { at: [0.05, 0.82, 0.07] } },
    far: { pelvis: { at: [0, 0.5, -0.2], pitch: 40 }, hand: { at: [0.05, 0.33, 0.0] } },
    equipment: () => bell(),
    steps: [
      "Stand with your feet wide, toes turned out about 30 to 45 degrees, and the kettlebell on the floor between them. Bend down and take the handle with both hands.",
      ...SD.steps.slice(1, 4),
      "Lower the bell the same way and set it down.",
    ],
    warning: BACK_WARNING,
  });
  demos["apogee-kettlebell-romanian-deadlift"] = vary(RDL, {
    rest: { hand: { at: [0.05, 0.84, 0.1] } },
    far: { hand: { at: [0.05, 0.5, 0.045] } },
    equipment: () => [...bell(), { shape: "straps", colour: "strap" }],
    steps: [
      "Stand with your feet about hip width apart, holding the kettlebell by its handle with both hands in front of your thighs, with your knees slightly bent.",
      ...RDL.steps.slice(1, 5),
      STRAPS_RECOMMENDED,
    ],
  });
  // one dumbbell held on end in both hands, as in a goblet squat
  const standing = (y = 0.04) => [
    { shape: "tube", radius: 0.075, length: 0.09, turn: 90, at: [0, y + 0.05, 0.0], on: "hands", colour: "iron" },
    { shape: "tube", radius: 0.017, length: 0.2, turn: 90, at: [0, y - 0.09, 0.0], on: "hands", colour: "steel" },
    { shape: "tube", radius: 0.075, length: 0.09, turn: 90, at: [0, y - 0.23, 0.0], on: "hands", colour: "iron" },
  ];
  demos["apogee-dumbbell-sumo-deadlift"] = vary(SD, {
    rest: { hand: { at: [0.15, 0.82, 0.05], bar: [0, 0, 1], palm: [-1, 0, 0] } },
    far: { pelvis: { at: [0, 0.5, -0.2], pitch: 40 }, hand: { at: [0.15, 0.4, 0.0], bar: [0, 0, 1], palm: [-1, 0, 0] } },
    equipment: () => standing(0.0),
    steps: [
      "Stand with your feet wide, toes turned out about 30 to 45 degrees, and one dumbbell standing on end on the floor between them. Bend down and cup the top plate with both hands.",
      ...SD.steps.slice(1, 4),
      "Lower the dumbbell the same way and set it down.",
    ],
    warning: BACK_WARNING,
  });
  // the cable: a low pulley in front, the bar held at the thighs, the pull goes forward and down
  demos.Cable_Deadlifts = vary(CD, {
    equipment: () => [
      { shape: "tube", radius: 0.015, length: 0.9, on: "hands", colour: "steel" },
      { shape: "cable", radius: 0.006, from: [0, 0.1, 1.05], on: "hands", colour: "steel" },
      ...tower({ z: 1.3, height: 1.6, pulley: 0.1, reach: 0.25 }),
      { shape: "straps", colour: "strap" },
    ],
    steps: [
      "Set the cable to its lowest position with a straight bar. Stand facing the machine, about a metre back so the cable is tight, with your feet about hip width apart and the bar on the floor in front of your shins.",
      ...CD.steps.slice(1, 4),
      "The cable pulls you forward as well as down, so keep your weight over the middle of your feet and your back flat. Lower the bar the same way.",
      STRAPS_OPTIONAL,
    ],
    warning: BACK_WARNING,
  });

  // ---- single-leg hinges: the working leg is the x < 0 one (`other`), the free leg swings back in line with the torso ----
  const hinge = ({ hand, bar = [-1, 0, 0], palm = [0, 0, -1], handFar, equipment, view, rest = {}, far = {} }) => ({
    rest: {
      pelvis: { at: [0, 1.0, -0.04], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: hand, bar, palm, free: true }, elbow: [0.3, -1, -0.3],
      foot: { at: [0.1, 0.105, -0.05], turn: 6 }, knee: [0.1, 0, 1],
      other: { foot: { at: [0.1, 0.105, -0.05], turn: 6 }, knee: [0.1, 0, 1] },
      ...rest,
    },
    far: {
      pelvis: { at: [-0.07, 0.93, -0.26], pitch: 78 }, neck: -14, head: -8, spine: 2,
      hand: { at: handFar, bar, palm },
      foot: { at: [0.02, 0.95, -1.1], turn: 6 }, knee: [0.02, -1, 0.2],
      other: { foot: { at: [0.1, 0.105, -0.05], turn: 6 }, knee: [0.1, 0, 1] },
      ...far,
    },
    via: [0, 0.05, 0],
    lowers: true,
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0.004, 0.012], pitch: 3 }, spine: 2, chest: 3, neck: -5, head: -3, shrug: 2 },
    time: { out: 2.2, back: 1.8 },
    view: view ?? { yaw: -112, tilt: 8, centre: [0, 0.8, -0.2], width: 2.8, height: 2.3 },
    equipment,
  });
  const SL_STEPS = (hold) => [
    `Stand on one leg with that knee slightly bent, ${hold}. Keep your hips level and your hips and shoulders facing forward.`,
    "Keep your back flat and your shoulders down, and push your hips back as you lean forward, letting your free leg swing straight back behind you, as a counterweight.",
    "Go down until your torso is about level with the floor, or until your back would start to round, with your free leg in line with your body. You will feel a strong stretch in the back of the thigh of your standing leg.",
    "Drive your hips forward and stand tall, squeezing the buttock of your standing leg, without leaning back. Finish all the reps on this side, then swap.",
  ];
  const SL_WARNING = "Hold on to a support with one hand at first. Stop before your back rounds, and start with light weights: you are balancing as well as lifting.";
  demos["apogee-single-leg-romanian-deadlift"] = hinge({
    hand: [0.27, 0.86, 0.1], bar: [0, 0, 1], palm: [-1, 0, 0], handFar: [0.2, 0.4, 0.17],
    equipment: [...dumbbell],
  });
  demos["apogee-single-leg-romanian-deadlift"].steps = SL_STEPS("a dumbbell in each hand hanging in front of your thighs");
  demos["apogee-single-leg-romanian-deadlift"].warning = SL_WARNING;
  demos["apogee-barbell-single-leg-romanian-deadlift"] = {
    ...hinge({ hand: [0.3, 0.86, 0.11], handFar: [0.3, 0.42, 0.14], equipment: [...RDL.equipment] }),
    steps: [...SL_STEPS("holding a bar in front of your thighs with both hands"), STRAPS_RECOMMENDED],
    warning: SL_WARNING,
    strapsRecommended: true,
  };
  demos["Kettlebell_One-Legged_Deadlift"] = {
    ...hinge({ hand: [0.05, 0.84, 0.1], handFar: [0.05, 0.45, 0.17], equipment: bell(), rest: { hand: { at: [0.05, 0.84, 0.1], bar: [-1, 0, 0], palm: [0, 0, -1], free: true } } }),
    steps: SL_STEPS("holding a kettlebell by its handle with both hands in front of your thighs"),
    warning: SL_WARNING,
  };
  demos["apogee-cable-single-leg-romanian-deadlift"] = {
    ...hinge({
      hand: [0.15, 0.84, 0.1], handFar: [0.15, 0.45, 0.17],
      equipment: [
        { shape: "tube", radius: 0.016, length: 0.3, on: "hands", colour: "steel" },
        { shape: "cable", radius: 0.006, from: [0, 0.1, 1.05], on: "hands", colour: "steel" },
        ...tower({ z: 1.3, height: 1.6, pulley: 0.1, reach: 0.25 }),
      ],
      view: { yaw: -112, tilt: 8, centre: [0, 0.8, 0.2], width: 3.2, height: 2.3 },
    }),
    steps: SL_STEPS("holding a handle on a low cable in both hands in front of your thighs, facing the machine"),
    warning: SL_WARNING,
  };
  demos["apogee-smith-machine-single-leg-romanian-deadlift"] = smith({
    ...hinge({ hand: [0.3, 0.86, 0.08], handFar: [0.3, 0.42, 0.08], equipment: [...RDL.equipment] }),
    steps: [...SL_STEPS("holding the Smith machine bar in front of your thighs with both hands"), STRAPS_RECOMMENDED],
    warning: SL_WARNING,
    strapsRecommended: true,
  }, SMITH_Z);
  // a staggered stance: the front leg does the work, the back foot only helps to balance, with its toes on the floor
  const BACK_FOOT = { at: [0.1, 0.204, -0.36], turn: 6, pitch: 45 };
  const bStance = (parent, changes = {}) => vary(parent, {
    rest: { pelvis: { at: [-0.04, 0.96, -0.04] }, foot: BACK_FOOT, knee: [0.1, 0.1, 1], other: { foot: { at: [0.1, 0.105, 0.0], turn: 6 }, knee: [0.1, 0, 1] } },
    far: { pelvis: { at: [-0.04, 0.91, -0.3], pitch: 72 } },
    ...changes,
  });
  const B_STEPS = (hold, extra) => [
    `Stand with one foot a short step in front of the other, ${hold}. Put most of your weight on the front foot, and keep only the toes of the back foot on the floor, to help you balance.`,
    "Keep your back flat and your shoulders down, and push your hips back, with the front knee slightly bent.",
    "Go down until you feel a strong stretch in the back of your front thigh, or until your back would start to round. Use the back leg only as much as you need to stay steady.",
    "Drive your front hip forward and stand tall, squeezing the front buttock. Finish all the reps on this side, then swap.",
    extra,
  ];
  demos["apogee-b-stance-romanian-deadlift"] = bStance(RDL, {
    steps: B_STEPS("holding a bar in front of your thighs with both hands, with your knees slightly bent", STRAPS_RECOMMENDED),
  });
  demos["apogee-smith-machine-b-stance-romanian-deadlift"] = smith(bStance(RDL, {
    steps: B_STEPS("holding the Smith machine bar in front of your thighs with both hands", STRAPS_RECOMMENDED),
  }), SMITH_Z);

  // ---- good mornings: the bar rests on the upper back and the torso hinges forward about the hips ----
  const GM = base.Good_Morning, PT = base.Pull_Through;
  const GM_WARNING = "Stop before your back rounds. Start with an empty bar or very light weight: the weight is far from your hips, so it is hard on your lower back.";
  demos.Stiff_Leg_Barbell_Good_Morning = vary(GM, {
    far: { pelvis: { at: [0, 0.97, -0.3], pitch: 64 }, neck: -10, head: -6 },
    steps: [
      "Use a rack, with its safety bars at about hip height. Rest the bar on your upper back, not on your neck, and stand with your feet about hip width apart and your legs almost straight.",
      "Keep your back flat and push your hips straight back, letting your torso tip forward as one piece. Your knees stay almost straight the whole time.",
      "Go down until you feel a strong stretch in the back of your thighs, or until your back would start to round. With straight legs this is usually less far than with bent knees.",
      "Drive your hips forward and stand tall.",
    ],
    warning: GM_WARNING,
  });
  demos.Seated_Good_Mornings = vary(GM, {
    rest: {
      pelvis: { at: [0, 0.6, -0.06], pitch: 4 }, neck: -2, head: -2,
      foot: { at: [0.17, 0.105, 0.42], turn: 10 }, knee: [0.15, 1, 0.4],
    },
    far: { pelvis: { at: [0, 0.6, -0.06], pitch: 62 }, spine: 2, neck: -12, head: -6 },
    stance: "seated",
    equipment: (equipment) => [...equipment, { shape: "box", size: [0.5, 0.1, 0.4], at: [0, 0.5, -0.06], colour: "pad" }, { shape: "box", size: [0.1, 0.45, 0.1], at: [0, 0.22, -0.06], colour: "frame" }],
    steps: [
      "Sit on the edge of a bench with your feet flat on the floor and your knees bent to about a right angle. Rest the bar on your upper back, not on your neck, held in a rack at the right height.",
      "Keep your back flat and tip your torso forward from your hips, lowering your chest towards your thighs.",
      "Go down until your torso is about level with the floor, or until your back would start to round.",
      "Tip back up to upright, squeezing your lower back and buttocks.",
    ],
    warning: GM_WARNING,
  });
  demos["apogee-dumbbell-good-morning"] = vary(GM, {
    rest: { hand: { at: [0.06, 1.32, 0.2], bar: [0, 0, 1], palm: [-1, 0, 0], frame: "chest", free: undefined }, elbow: [0.4, -1, 0.1], protract: 0 },
    equipment: () => [ // on end against the chest, so that it goes along with the ribs
      { shape: "tube", radius: 0.016, length: 0.17, at: [0, 1.24, 0.2], turn: 90, on: "chest", colour: "steel" },
      { shape: "tube", radius: 0.07, length: 0.085, at: [0, 1.36, 0.2], turn: 90, on: "chest", colour: "iron" },
      { shape: "tube", radius: 0.07, length: 0.085, at: [0, 1.13, 0.2], turn: 90, on: "chest", colour: "iron" },
    ],
    steps: [
      "Stand with your feet about shoulder width apart and your knees slightly bent, holding one dumbbell against your chest with both hands, as in a goblet squat.",
      "Keep your back flat and push your hips straight back, letting your torso tip forward as one piece.",
      "Go down until your torso is about level with the floor, or as far as your back stays flat and your hamstrings allow.",
      "Drive your hips forward and stand tall.",
    ],
    warning: "Stop before your back rounds. Start light.",
  });
  demos["Band_Good_Morning"] = vary(GM, {
    view: { yaw: -60, tilt: 8, centre: [0, 1.0, -0.15], width: 2.4, height: 2.3 },
    rest: { hand: { at: [0.3, 1.5, -0.1], bar: [0, 0, 1], palm: [-1, 0, 0], frame: "chest", free: true }, elbow: [0.5, -1, 0.3], protract: 0 },
    equipment: () => [
      ...[1, -1].map((side) => ({ shape: "cable", radius: 0.013, from: [side * 0.17, 0.03, -0.05], side, offset: [0, 0, 0], colour: "frame" })),
    ],
    steps: [
      "Stand on the middle of a resistance band with your feet about shoulder width apart, and bring the band up behind your neck, across your upper back, holding it at your shoulders. Your knees are slightly bent.",
      "Keep your back flat and push your hips straight back, letting your torso tip forward as one piece, against the pull of the band.",
      "Go down until your torso is about level with the floor, or as far as your back stays flat and your hamstrings allow.",
      "Drive your hips forward and stand tall. The band pulls harder the more you stand up, so the top of the movement is the hardest part.",
    ],
  });
  demos["apogee-safety-bar-good-morning"] = vary(GM, {
    rest: { hand: { at: [0.24, 1.46, 0.12], bar: [0, 0, 1], palm: [-1, 0, 0], frame: "chest", free: true }, elbow: [0.5, -1, 0.3], protract: 0 },
    equipment: () => [
      { shape: "box", size: [0.5, 0.1, 0.2], at: [0, 1.6, -0.15], on: "chest", colour: "pad" },
      { shape: "tube", radius: 0.026, length: 0.62, at: [0, 1.6, -0.15], on: "chest", colour: "steel" },
      ...[1, -1].flatMap((side) => [
        { shape: "tube", radius: 0.02, ends: [[side * 0.22, 1.6, -0.15], [side * 0.24, 1.46, 0.18]], on: "chest", colour: "steel" },
        { shape: "tube", radius: 0.2, length: 0.05, at: [side * 0.62, 1.6, -0.15], on: "chest", colour: "iron" },
        { shape: "tube", radius: 0.026, length: 0.3, at: [side * 0.56, 1.6, -0.15], on: "chest", colour: "steel" },
      ]),
    ],
    steps: [
      "Use a rack and a safety squat bar, the bar with a padded yoke and handles that point forward. Set the yoke on your upper back and shoulders, and hold the handles. Stand with your feet about shoulder width apart and your knees slightly bent.",
      "Keep your back flat and push your hips straight back, letting your torso tip forward as one piece.",
      "Go down until your torso is about level with the floor, or as far as your back stays flat and your hamstrings allow. The bar's weight sits a little further forward than a straight bar, so it pulls you forward and you stay more upright.",
      "Drive your hips forward and stand tall.",
    ],
    warning: GM_WARNING,
  });
  demos["Band_Good_Morning_Pull_Through"] = vary(PT, {
    equipment: () => [
      { shape: "tube", radius: 0.018, length: 0.2, on: "hands", colour: "steel" },
      { shape: "cable", radius: 0.012, from: [0, 0.18, -1.1], on: "hands", colour: "frame" },
      { shape: "box", size: [0.5, 0.05, 0.1], at: [0, 0.025, -1.2], colour: "frame" },
      { shape: "box", size: [0.07, 0.4, 0.07], at: [0, 0.2, -1.25], colour: "frame" },
    ],
    steps: [
      "Fix a resistance band low, to a post or the base of a rack, and stand with your back to it, a few steps out so the band is tight. Hold the band between your legs.",
      ...PT.steps.slice(1, 4),
      "The band pulls harder the further you go forward, so the top, with your hips forward, is the hardest part.",
    ],
  });

  // ---- hip thrusts and glute bridges: the shoulders rest on a bench or the floor, the hips swing up about them ----
  const HT = base["seed-hip-thrust"], BGB = base.Barbell_Glute_Bridge, BLB = base.Butt_Lift_Bridge, MHT = base["apogee-machine-hip-thrust"];
  const ON_HIPS = { hand: { at: [0.186, 1.07, 0.03], bar: [0, 0.85, 0.5], palm: [-1, 0, 0], frame: "pelvis" }, elbow: [1, 0.1, -0.7], grip: 0.25 };
  const HIP_NOTE = "Keep your ribs down so that your lower back doesn't arch, and stop when your hips are level with your knees and shoulders.";
  const noBar = (equipment) => equipment.filter((part) => part.on !== "pelvis");
  // the weight across the hips, held with both hands: `plates` for a dumbbell
  const dumbbellOnHips = [
    { shape: "tube", radius: 0.016, length: 0.5, at: [0, 0.99, 0.12], on: "pelvis", colour: "steel" },
    ...both({ shape: "tube", radius: 0.09, length: 0.06, at: [0.2, 0.99, 0.12], on: "pelvis", colour: "iron" }),
  ];
  demos["apogee-bodyweight-hip-thrust"] = vary(HT, {
    rest: { hand: ON_HIPS.hand, elbow: ON_HIPS.elbow, grip: ON_HIPS.grip },
    equipment: (equipment) => noBar(equipment),
    steps: [
      "Sit on the floor with your shoulder blades against the edge of a bench, about as high as your knees would be if you stood. Put your feet flat on the floor, about hip width apart, and rest your hands on your hips.",
      "Tuck your chin a little, and drive through your heels to lift your hips until your torso is level with the floor.",
      "Squeeze your buttocks at the top, with your ribs down so that your lower back doesn't arch. Lower your hips slowly, until they almost touch the floor.",
      "When this gets easy, add a weight across your hips.",
    ],
  });
  demos["apogee-dumbbell-hip-thrust"] = vary(HT, {
    rest: { hand: { at: [0.2, 0.99, 0.12], bar: [-1, 0, 0] } },
    equipment: (equipment) => [...noBar(equipment), ...dumbbellOnHips, { shape: "tube", radius: 0.05, length: 0.4, at: [0, 0.99, 0.12], on: "pelvis", colour: "pad" }],
    steps: [
      "Sit on the floor with your shoulder blades against the edge of a bench, about as high as your knees would be if you stood. Rest one dumbbell across your hips, with a pad under it if it is hard, and hold both ends.",
      ...HT.steps.slice(1, 4),
    ],
  });
  demos["apogee-banded-hip-thrust"] = vary(HT, {
    view: { yaw: -60, tilt: 8, centre: [0, 0.55, -0.1], width: 2.4, height: 1.9 },
    equipment: (equipment) => [...equipment, ...toBar([0.95, 0.02, -0.05], { x: 0.8, hand: 0.3 })],
    steps: [
      "Anchor a resistance band to the floor on each side of you, or to heavy dumbbells, and loop each end over the barbell, outside the plates.",
      ...HT.steps.slice(0, 4),
      "The bands pull harder the higher you lift, so the top is the hardest part.",
    ],
  });
  // one foot back, on its toes, to balance
  const bFeet = { foot: { at: [0.17, 0.19, 0.28], turn: 12, pitch: -45 }, knee: [0.1, 1, 0.3], other: { foot: { at: [0.14, 0.105, 0.5], turn: 12 }, knee: [0.1, 1, 0.3] } };
  const B_HT = (parent, steps, changes = {}) => vary(parent, { rest: bFeet, ...changes, steps });
  demos["apogee-b-stance-hip-thrust"] = B_HT(HT, [
    "Sit on the floor with your shoulder blades against the edge of a bench and the bar across your hips. Put one foot flat on the floor, about hip width from the bench, and the other a little behind it, with only the toes on the floor.",
    "Tuck your chin a little, and drive mostly through the front foot to lift your hips until your torso is level with the floor. The back foot is only for balance.",
    "Squeeze your buttocks at the top, with your ribs down. Lower slowly, and finish all the reps on this side before you swap.",
  ]);
  // one leg held in the air, with its knee bent over the hips
  const free = (parent, hold, changes = {}) => vary(parent, {
    rest: { foot: { at: hold.rest, turn: 12 }, knee: [0.1, 1, 0.2], other: { foot: { at: [0.14, 0.105, 0.5], turn: 12 }, knee: [0.1, 1, 0.3] } },
    far: { foot: { at: hold.far, turn: 12 } },
    ...changes,
  });
  demos["apogee-single-leg-hip-thrust"] = free(HT, { rest: [0.12, 0.55, 0.45], far: [0.12, 0.85, 0.45] }, {
    steps: [
      "Sit on the floor with your shoulder blades against the edge of a bench and the bar across your hips, or just your hands on your hips. Put one foot flat on the floor, and lift the other leg with its knee bent, held over your hips.",
      "Tuck your chin a little, and drive through the heel of the foot on the floor to lift your hips until your torso is level with the floor. Keep your hips level.",
      "Squeeze your buttock at the top, with your ribs down. Lower slowly, and finish all the reps on this side before you swap.",
    ],
  });
  demos["Single_Leg_Glute_Bridge"] = free(BLB, { rest: [0.12, 0.7, 0.5], far: [0.12, 1.0, 0.45] }, {
    steps: [
      "Lie on your back on the floor with your arms at your sides and one knee bent with that foot flat on the floor. Lift the other leg, with its knee bent, over your hips.",
      "Drive through the heel of the foot on the floor to lift your hips until your body makes a straight line from your shoulders to your knee. Keep your hips level.",
      "Squeeze your buttock at the top, with your ribs down so that your lower back doesn't arch. Lower slowly, and finish all the reps on this side before you swap.",
    ],
  });
  demos["apogee-dumbbell-glute-bridge"] = vary(BGB, {
    rest: { hand: { at: [0.2, 0.99, 0.12], bar: [-1, 0, 0] } },
    equipment: (equipment) => [...noBar(equipment), ...dumbbellOnHips, { shape: "tube", radius: 0.05, length: 0.4, at: [0, 0.99, 0.12], on: "pelvis", colour: "pad" }],
    steps: [
      "Lie on your back on the floor with your knees bent and your feet flat, about hip width apart. Rest one dumbbell across your hips and hold both ends.",
      ...BGB.steps.slice(1, 3),
    ],
  });
  demos["apogee-feet-elevated-glute-bridge"] = vary(BLB, {
    rest: { foot: { at: [0.17, 0.5, 0.55] }, knee: [0.1, 1, 0.3] },
    far: { pelvis: { at: [0, 0.5, -0.14], pitch: -136 } },
    equipment: () => [{ shape: "box", size: [0.5, 0.4, 0.7], at: [0, 0.2, 0.75], colour: "pad" }],
    steps: [
      "Lie on your back on the floor with your heels on a bench or box in front of you and your knees bent, about hip width apart, with your arms at your sides.",
      "Drive through your heels to lift your hips until your body makes a straight line from your shoulders to your knees.",
      "Squeeze your buttocks at the top, with your ribs down so that your lower back doesn't arch. Lower slowly, and stop just above the floor.",
      "With your feet raised the hips go through a longer range, and the hamstrings do more of the work.",
    ],
  });
  demos["apogee-kas-glute-bridge"] = vary(BLB, {
    rest: { foot: { at: [0.17, 0.105, 0.3] } },
    far: { pelvis: { at: [0, 0.4, -0.1], pitch: -125 } },
    steps: [
      "Lie on your back on the floor with your knees bent and your feet flat, close to your buttocks, about hip width apart, with your arms at your sides.",
      "Tuck your ribs down and your pelvis under, and lift your hips only until your torso is in a line, not higher. Keep your lower back flat.",
      "Squeeze your buttocks and hold the tension at the top, then lower only a little, without resting on the floor. This 'knees-ahead-of-the-hips' short range keeps the glutes working all the time.",
    ],
  });
  demos["apogee-frog-pump"] = vary(BLB, {
    rest: { foot: { at: [0.06, 0.105, 0.5], turn: 55 }, knee: [1, 0.5, 0.2] },
    steps: [
      "Lie on your back on the floor with the soles of your feet together and your knees dropped out to the sides, with your heels close to your buttocks and your arms at your sides.",
      "Drive through your heels and the outsides of your feet to lift your hips as high as you can, squeezing your buttocks.",
      "Pause at the top, then lower under control and repeat with short, quick pumps, if you like.",
    ],
  });
  demos["apogee-smith-machine-glute-bridge"] = vary(BGB, {
    rest: { pelvis: { at: [0, 0.14, -0.06] } },
    far: { pelvis: { at: [0, 0.5, -0.06] } },
    equipment: (equipment) => [...equipment, ...smithRails(0.12)],
    steps: [
      "Lie on your back on the floor with your head towards the front of the Smith machine, your knees bent and your feet flat, about hip width apart. Set the bar at hip height and roll it over your hips, with a pad under it.",
      ...BGB.steps.slice(1, 3),
      "The bar only goes straight up and down, so your hips and feet will find their own place.",
    ],
  });
  demos["apogee-smith-machine-hip-thrust"] = vary(HT, {
    rest: { pelvis: { at: [0, 0.2, -0.04] } },
    far: { pelvis: { at: [0, 0.52, -0.04] } },
    equipment: (equipment) => [...equipment, ...smithRails(0.12)],
    steps: [
      "Sit on the floor with your shoulder blades against the edge of a bench set in front of the Smith machine. Set the bar at hip height and roll it over your hips, with a pad under it.",
      ...HT.steps.slice(1, 4),
      "The bar only goes straight up and down, so your feet will find their own place.",
    ],
  });
  demos["apogee-cable-hip-thrust"] = vary(HT, {
    view: { yaw: -80, tilt: 8, centre: [0, 0.55, 0.2], width: 3.0, height: 1.9 },
    equipment: (equipment) => [...equipment.filter((part) => part.shape !== "tube" || part.on !== "pelvis" || part.radius === 0.05), { shape: "cable", radius: 0.006, from: [0, 0.18, 1.35], on: "hands", colour: "steel" }, ...tower({ z: 1.6, height: 1.6, pulley: 0.18, reach: 0.25 })],
    steps: [
      "Set a low cable and fasten a belt or strap across your hips. Sit on the floor with your shoulder blades against the edge of a bench, facing the machine, far enough back that the cable is tight.",
      ...HT.steps.slice(1, 4),
      "The cable pulls your hips forward and down, so the top is hard: keep your ribs down.",
    ],
  });
  // machines with the belt or pad across the hips: the plates ride on the lever (estimated shape, no photo of the machine)
  const platesOnHips = both({ shape: "tube", radius: 0.2, length: 0.05, at: [0.42, 0.99, 0.08], on: "pelvis", colour: "iron" });
  demos["apogee-plate-loaded-hip-thrust"] = vary(MHT, {
    equipment: () => gluteDrive(),
    steps: [
      "Sit on the floor with your shoulder blades against the edge of the bench and the pad of the machine across your hips. Hold the handles.",
      ...MHT.steps.slice(1, 3),
      "Lower slowly, until your hips almost touch the floor. The plates ride on the machine's lever, so they stay out of your way.",
    ],
  });
  demos["apogee-one-leg-machine-hip-thrust"] = free(MHT, { rest: [0.12, 0.55, 0.45], far: [0.12, 0.85, 0.45] }, {
    steps: [
      "Sit on the floor with your shoulder blades against the edge of the bench and the pad of the machine across your hips. Hold the handles. Put one foot flat on the floor, and lift the other leg with its knee bent, held over your hips.",
      "Tuck your chin a little, and drive through the heel of the foot on the floor to lift your hips until your torso is level with the floor. Keep your hips level.",
      "Squeeze your buttock at the top, with your ribs down. Lower slowly, and finish all the reps on this side before you swap.",
    ],
  });

  // ---- kickbacks and the hip's side movements: one leg works, the other stands (`other`) ----
  const KB = base["One-Legged_Cable_Kickback"];
  demos["apogee-straight-leg-cable-kickback"] = vary(KB, {
    rest: { foot: { at: [0.12, 0.2, 0.2], turn: 4 }, knee: [0.1, 0, 1] },
    steps: [
      "Fasten the ankle cuff to your working leg and set the cable low. Face the machine, hold it for balance and lean forward a little from your hips.",
      "Keeping your working leg straight, kick it back and up, squeezing the buttock, without arching your lower back or turning your hips.",
      "Bring the leg back under control, and finish all the reps on this side before you swap.",
    ],
  });
  // standing on one leg, with the other pushed out to the side about the hip
  const HIP = [0.09, 0.97, -0.05];
  const sideLeg = ({ restFoot, farFoot, equipment, steps, view, warning }) => ({
    rest: {
      pelvis: { at: [-0.04, 0.99, -0.05], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.3, 1.1, 0.3], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.4, -1, 0],
      foot: { at: restFoot, turn: 4 }, knee: [0.1, 0, 1],
      other: { foot: { at: [-0.12, 0.105, -0.05], turn: 4 }, knee: [-0.1, 0, 1] },
    },
    far: { foot: { at: farFoot, turn: 4 }, knee: [0.4, 0, 1] },
    arc: { foot: HIP },
    lowers: false,
    stance: "standing", rides: true,
    effort: { neck: 0, head: 0 },
    time: { out: 1.4, back: 2.0 },
    view: view ?? { yaw: -25, tilt: 10, centre: [0, 0.8, 0], width: 2.5, height: 2.2 },
    equipment, steps, warning,
  });
  const SIDE_TOWER = (x, pulley) => [
    { shape: "box", size: [0.12, 1.9, 0.4], at: [x, 0.95, -0.05], colour: "frame" },
    { shape: "box", size: [0.6, 0.05, 0.4], at: [x * 0.8, 0.025, -0.05], colour: "frame" },
    ...Array.from({ length: 5 }, (_, i) => ({ shape: "box", size: [0.1, 0.045, 0.28], at: [x, 1.1 + i * 0.05, -0.05], colour: "iron" })),
    { shape: "tube", radius: 0.05, length: 0.03, at: [x - Math.sign(x) * 0.1, pulley, -0.05], turn: 90, colour: "steel" },
  ];
  const SUPPORT = { shape: "tube", radius: 0.015, length: 0.5, at: [0.3, 1.1, 0.3], colour: "steel" };
  const cuffCable = (x, y) => [
    { shape: "cable", radius: 0.006, from: [x, y, -0.05], by: "foot", colour: "steel" },
    { shape: "tube", radius: 0.045, length: 0.1, turn: 90, on: "feet", at: [0.12, 0.17, -0.05], colour: "pad" },
  ];
  demos["apogee-cable-hip-abduction"] = sideLeg({
    restFoot: [0.12, 0.105, -0.05], farFoot: [0.52, 0.22, -0.05],
    equipment: [...cuffCable(-1.1, 0.3), ...SIDE_TOWER(-1.15, 0.3), SUPPORT],
    steps: [
      "Set a cable low and fasten the ankle cuff to your working leg, standing side-on to the machine with the working leg furthest from it. Hold a support for balance.",
      "Keeping your working leg straight and your toes pointing forward, lift it out to the side as far as you can without leaning your body, squeezing the muscles at the sides of your hip.",
      "Bring it back slowly, under control, and finish all the reps on this side before you swap.",
    ],
  });
  demos["Cable_Hip_Adduction"] = (() => {
    const d = sideLeg({
      restFoot: [0.52, 0.22, -0.05], farFoot: [-0.06, 0.13, 0.12],
      equipment: [...cuffCable(1.1, 0.3), ...SIDE_TOWER(1.15, 0.3), SUPPORT],
      steps: [
        "Set a cable low and fasten the ankle cuff to your working leg, standing side-on to the machine with the working leg nearest it. Hold a support for balance.",
        "Keeping your working leg straight, bring it across the front of your standing leg, squeezing your inner thigh, without leaning or turning your hips.",
        "Let it go back out slowly, under control, until you feel a stretch on the inside of your thigh. Finish all the reps on this side before you swap.",
      ],
    });
    d.far.knee = [0.1, 0, 1];
    return d;
  })();
  // the seated hip machines with their weight on plates: the same movement
  // plates on the arms instead of a stack: a horn out to each side of the pads, which follow the feet
  const PLATES = [1, -1].flatMap((side) => [0.52, 0.58].map((x) => ({ shape: "tube", radius: 0.2, length: 0.045, at: [side * x, 0.3, 0.32], on: "feet", ...(side < 0 ? { mirror: true } : {}), colour: "iron" })));
  const loaded = (equipment) => [...equipment.filter((part) => part.role !== "stack"), ...PLATES];
  demos["apogee-plate-loaded-hip-abductors"] = vary(base.Thigh_Abductor, {
    equipment: loaded,
    steps: [
      "Sit with your back against the pad and your feet on the footrests, with the pads against the outsides of your knees. Hold the handles at your sides.",
      ...base.Thigh_Abductor.steps.slice(1),
    ],
  });
  demos["apogee-plate-loaded-hip-adductors"] = vary(base.Thigh_Adductor, {
    equipment: loaded,
  });

  // ---- leg curls ----
  const SLC = base["seed-seated-leg-curl"], LLC = base.Lying_Leg_Curls, NF = base["Floor_Glute-Ham_Raise"];
  // the weight on plates that ride on the lever instead of a stack (estimated shape: the machine has no photo)
  const lever = (pivot, at) => ({ shape: "tube", radius: 0.17, length: 0.05, at, on: "lever", by: "foot", pivot, colour: "iron" });
  demos["apogee-plate-loaded-lying-leg-curl"] = vary(LLC, {
    equipment: (equipment) => [...equipment.filter((part) => part.role !== "stack"), lever([0.62, -0.46], [0.37, 0.845, -0.82]), lever([0.62, -0.46], [-0.37, 0.845, -0.82])],
  });
  demos["apogee-plate-loaded-seated-leg-curl"] = vary(SLC, {
    equipment: (equipment) => [...equipment.filter((part) => part.role !== "stack"), lever([0.61, 0.47], [0.37, 0.415, 0.86]), lever([0.61, 0.47], [-0.37, 0.415, 0.86])],
  });
  demos["apogee-iso-lateral-leg-curl"] = vary(LLC, {
    steps: [
      LLC.steps[0],
      "Each leg has its own lever, so you can curl both together or one at a time, and each leg does its own share of the work.",
      ...LLC.steps.slice(1),
    ],
  });
  // one leg at a time: the other one rests where it started
  const oneLeg = (parent, rest) => vary(parent, {
    rest: { other: { foot: parent.rest.foot, knee: parent.rest.knee } }, // written as if for x > 0
    steps: [...parent.steps, "Finish all the reps with one leg, then swap. The other leg stays on the pad."],
    ...rest,
  });
  demos["apogee-one-leg-lying-leg-curl"] = oneLeg(LLC);
  demos["apogee-one-leg-seated-leg-curl"] = oneLeg(SLC);
  // standing: the thigh stays still, the lower leg swings up behind about the knee
  const CURL_BODY = {
    pelvis: { at: [0, 0.99, -0.1], pitch: 14 }, spine: 0, chest: 0, neck: -3, head: -2, shrug: 0, protract: 0,
    hand: { at: [0.28, 1.1, 0.3], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.4, -1, 0],
    foot: { at: [0.12, 0.105, -0.1], turn: 4 }, knee: [0.1, 0, 1],
    other: { foot: { at: [0.12, 0.105, -0.1], turn: 4 }, knee: [0.1, 0, 1] },
  };
  const standingCurl = ({ equipment, steps, warning }) => ({
    rest: CURL_BODY,
    far: { foot: { at: [0.12, 0.74, -0.34], turn: 4 }, knee: [0.1, -0.3, 1] },
    arc: { foot: [0.12, 0.56, -0.1] },
    lowers: false,
    stance: "standing", rides: true,
    effort: { neck: 0, head: 0 },
    time: { out: 1.4, back: 2.0 },
    view: { yaw: -100, tilt: 8, centre: [0, 0.7, 0.1], width: 2.6, height: 2.2 },
    equipment: [...equipment, { shape: "tube", radius: 0.016, length: 0.5, at: [0.28, 1.1, 0.3], colour: "steel" }],
    steps, warning,
  });
  const ankleCuff = { shape: "tube", radius: 0.05, length: 0.1, turn: 90, at: [0.12, 0.16, -0.1], on: "feet", colour: "pad" };
  demos["Standing_Leg_Curl"] = standingCurl({
    equipment: standingLegCurl(),
    steps: [
      "Stand facing the machine, leaning your hips and thighs against the pad, holding the handles, with the roller of the lever against the back of your working ankle, just above your heel.",
      "Keeping your thigh still against the pad, curl your heel up towards your buttock as far as it goes, squeezing the back of your thigh.",
      "Let the lever come back slowly, under control, until your leg is almost straight. Finish all the reps on this side, then swap.",
    ],
  });
  demos["apogee-plate-loaded-standing-leg-curl"] = standingCurl({
    equipment: standingLegCurl({ plates: true }),
    steps: demos["Standing_Leg_Curl"].steps,
  });
  const cableLegCurl = (steps) => standingCurl({
    equipment: [ankleCuff, { shape: "cable", radius: 0.006, from: [0, 0.15, 1.0], by: "foot", side: 1, colour: "steel" }, ...tower({ z: 1.25, height: 1.6, pulley: 0.15, reach: 0.25 })],
    steps,
  });
  demos["apogee-cable-leg-curl"] = cableLegCurl([
    "Set a cable low and fasten the ankle cuff to your working leg. Face the machine and hold on to it for balance, with your torso upright.",
    "Keeping your thigh still, curl your heel up towards your buttock as far as it goes, squeezing the back of your thigh.",
    "Lower it slowly, under control, until your leg is almost straight. Finish all the reps on this side, then swap.",
  ]);
  demos["apogee-one-leg-standing-leg-curl-cable"] = cableLegCurl(demos["apogee-cable-leg-curl"].steps);
  // lying on a bench with a dumbbell held between the feet
  demos["apogee-dumbbell-leg-curl"] = vary(LLC, {
    equipment: () => [
      { shape: "box", size: [0.34, 0.07, 1.42], at: [0, 0.485, 0.31], colour: "pad" },
      ...[0.85, -0.2].flatMap((z) => [{ shape: "box", size: [0.06, 0.42, 0.06], at: [0, 0.24, z], colour: "frame" }, { shape: "box", size: [0.46, 0.04, 0.07], at: [0, 0.02, z], colour: "frame" }]),
      { shape: "box", size: [0.07, 0.05, 1.05], at: [0, 0.42, 0.32], colour: "frame" },
      // the dumbbell stands on end between the feet and turns with the shins about the knees
      ...[[0.016, -0.8, -1.04, "steel"], [0.07, -0.76, -0.84, "iron"], [0.07, -1.0, -1.08, "iron"]].map(([radius, a, b, colour]) => ({ shape: "tube", radius, ends: [[0, 0.7, a], [0, 0.7, b]], on: "lever", by: "foot", pivot: [0.62, -0.46], colour })),
    ],
    steps: [
      "Lie face down on a bench with your knees just past the end of it and a dumbbell held between your feet, standing on one end, with your feet squeezing the plates.",
      "Bend your knees and pull your heels up towards your buttocks as far as they go, keeping your hips pressed to the bench and the dumbbell held tightly.",
      "Lower slowly, under control, until your legs are almost straight and you feel the stretch behind your thighs.",
    ],
  });
  // heels in suspension straps, hips up: the straps slide the feet away and back
  demos["apogee-suspension-leg-curl"] = vary(BLB, {
    rest: { pelvis: { at: [0, 0.52, -0.1], pitch: -118 }, neck: 24, head: 8, hand: { at: [0.45, 0.001, -0.12], bar: [-1, 0, 0], palm: [0, -1, 0], free: undefined }, grip: 0, elbow: [1, 0.35, -0.4], foot: { at: [0.12, 0.3, 0.78], turn: 12, pitch: 10 }, knee: [0.1, 1, 0.3] },
    far: { neck: 40, head: 12, foot: { at: [0.12, 0.3, 0.32], turn: 12, pitch: 10 } },
    lowers: false,
    time: { out: 1.6, back: 2.0 },
    equipment: () => [
      { shape: "cable", radius: 0.01, from: [0.12, 1.75, 0.55], by: "foot", side: 1, colour: "steel" },
      { shape: "cable", radius: 0.01, from: [-0.12, 1.75, 0.55], by: "foot", side: -1, colour: "steel" },
      { shape: "tube", radius: 0.02, length: 0.5, at: [0, 1.75, 0.55], colour: "frame" },
    ],
    steps: [
      "Lie on your back with your heels in the loops of two suspension straps, hung from a high anchor, and lift your hips so that your body is in a straight line from your shoulders to your knees.",
      "Keeping your hips up, bend your knees and pull your heels in towards your buttocks, as far as they go, squeezing the back of your thighs.",
      "Straighten your legs slowly, under control, without letting your hips drop.",
    ],
  });
  // Nordic curls with help: a band from a high anchor behind, round the chest, takes part of the weight, and a pad over the ankles holds them down
  const assist = [1, -1].map((side) => ({ shape: "cable", radius: 0.012, from: [side * 0.2, 1.75, -0.8], offset: [side * 0.17, 1.42, -0.06], on: "chest", colour: "strap" }));
  demos["apogee-assisted-nordic-curl"] = vary(NF, {
    equipment: (equipment) => [...equipment, ...assist, { shape: "box", size: [0.5, 0.03, 0.05], at: [0, 1.75, -0.8], colour: "frame" },
      { shape: "box", size: [0.05, 1.75, 0.05], at: [0.27, 0.875, -0.8], colour: "frame" }, { shape: "box", size: [0.05, 1.75, 0.05], at: [-0.27, 0.875, -0.8], colour: "frame" }],
    steps: [
      "Kneel on a soft pad with your ankles held down firmly, by a partner or under a bar or low rail. Loop a resistance band around your chest, under your arms, from a high anchor behind you.",
      "Lower your body forward as slowly as you can, keeping your body in one line from knees to head. Your hamstrings hold you back, and the band takes part of your weight.",
      "When you can no longer hold on, catch yourself with your hands, as in a push-up, and let your chest touch the floor.",
      "Push off the floor with your hands only as much as you need to, and pull yourself back up with your hamstrings. Use a lighter band over time.",
    ],
  });
  demos["apogee-band-nordic-curl"] = vary(demos["apogee-assisted-nordic-curl"], {});
  // the Nordic curl with the ankles held under the thigh pad of a lat pulldown machine (its name has "pulldown" but it is no pulldown: not a back exercise, no straps)
  demos.Natural_Glute_Ham_Raise = vary(NF, {
    steps: [
      "Kneel on a soft pad in front of a lat pulldown machine and hook your ankles under its thigh pad, or have a partner hold them down. Stand tall on your knees with your arms bent in front of you.",
      "Lower your body forward as slowly as you can, keeping your body in one line from knees to head. Your hamstrings hold you back.",
      "When you can no longer hold on, catch yourself with your hands, as in a push-up, and let your chest touch the floor.",
      "Push off the floor with your hands only as much as you need to, and pull yourself back up with your hamstrings.",
    ],
  });


  // ---- calf raises: the heels go down off an edge, then up on the balls of the feet ----
  const SCR = base["seed-standing-calf-raise"], SEAT = base.Seated_Calf_Raise, CPR = base.Calf_Press_On_The_Leg_Press_Machine, TR = base["apogee-tibialis-raise"];
  // the plain set-ups the other calf demos start from: a step, shoulder pads and rails; a bench and a step. The machines
  // (machines-legs.js) are drawn only for the machine demos.
  const bothAt = (part) => [part, { ...part, at: [-part.at[0], part.at[1], part.at[2]] }];
  const PLAIN_STANDING = [
    { shape: "box", size: [0.6, 0.112, 0.18], at: [0, 0.056, 0.16], colour: "frame" },
    ...bothAt({ shape: "box", size: [0.14, 0.08, 0.34], at: [0.2, 1.52, -0.05], on: "chest", colour: "pad" }),
    ...bothAt({ shape: "box", size: [0.06, 1.1, 0.06], at: [0.4, 0.8, -0.05], on: "chest", colour: "frame" }),
    { shape: "box", size: [0.9, 0.06, 0.06], at: [0, 1.38, -0.05], on: "chest", colour: "frame" },
    ...bothEnds({ shape: "tube", radius: 0.014, ends: [[0.26, 1.2, 0.35], [0.26, 1.5, 0.35]], colour: "steel" }),
  ];
  const PLAIN_SEATED = [
    { shape: "box", size: [0.5, 0.06, 0.4], at: [0, 0.46, -0.3], colour: "pad" },
    { shape: "box", size: [0.5, 0.112, 0.18], at: [0, 0.056, 0.61], colour: "frame" },
    { shape: "box", size: [0.4, 0.14, 0.4], at: [0, 0.75, 0.2], pitch: 0, colour: "pad" },
    ...bothAt({ shape: "box", size: [0.06, 0.5, 0.06], at: [0.22, 0.5, 0.35], colour: "frame" }),
    { shape: "box", size: [0.5, 0.05, 1.0], at: [0, 0.025, 0.1], colour: "frame" },
  ];
  const SCR_PLAIN = { ...base["seed-standing-calf-raise"], equipment: PLAIN_STANDING }, SEAT_PLAIN = { ...base.Seated_Calf_Raise, equipment: PLAIN_SEATED };

  const GM1 = base.Good_Morning;
  const STEP = { shape: "box", size: [0.6, 0.112, 0.18], at: [0, 0.056, 0.16], colour: "frame" }; // only the balls of the feet are on it
  const CALF_STEPS = (setup) => [
    setup,
    "Lower your heels as far as they go, until you feel a stretch in your calves.",
    "Push up through the balls of your feet as high as you can, and pause at the top.",
    "Lower slowly and go back down into the stretch, with your knees straight but not locked.",
  ];
  // the weight on the back, in a rack: no machine, a step under the balls of the feet
  demos.Standing_Barbell_Calf_Raise = vary(SCR_PLAIN, {
    rest: { hand: GM1.rest.hand, elbow: GM1.rest.elbow, protract: GM1.rest.protract, shrug: GM1.rest.shrug },
    equipment: () => [STEP, ...GM1.equipment],
    steps: CALF_STEPS("Rest a bar on your upper back, not on your neck, in a rack, with the balls of your feet on a step or a plate, your heels hanging off it, and your knees straight but not locked."),
    warning: "Keep the bar over the middle of your back and use a rack with safety bars. Start light: the weight is on your spine.",
  });
  demos.Smith_Machine_Calf_Raise = vary(demos.Standing_Barbell_Calf_Raise, {
    equipment: (equipment) => [...equipment, ...smithRails(-0.163)],
    steps: CALF_STEPS("Set the Smith machine bar at shoulder height and rest it on your upper back, not on your neck, with the balls of your feet on a step or a plate, your heels hanging off it, and your knees straight but not locked."),
  });
  const hooked = { other: { foot: { at: [-0.12, 0.5, -0.38], turn: 8 }, knee: [-0.1, -1, 0.2] } };
  demos["apogee-smith-machine-single-leg-calf-raise"] = vary(demos.Smith_Machine_Calf_Raise, {
    rest: { ...hooked, foot: { at: [0.0, 0.17, -0.05] } },
    far: { foot: { at: [0.0, 0.27, -0.005] }, pelvis: { at: [0.0, 1.18, -0.04] } },
    steps: CALF_STEPS("Set the Smith machine bar at shoulder height and rest it on your upper back, not on your neck, with the ball of one foot on a step or a plate, your heel hanging off it, and your other foot hooked behind it."),
  });
  demos["apogee-bodyweight-calf-raise"] = vary(SCR_PLAIN, {
    rest: { hand: { at: [0.26, 1.15, 0.35] }, foot: { at: [0.12, 0.17, -0.05] } },
    equipment: () => [STEP, { shape: "tube", radius: 0.016, length: 0.5, at: [0.26, 1.15, 0.35], colour: "steel" }, { shape: "box", size: [0.06, 1.0, 0.06], at: [0.55, 0.5, 0.35], colour: "frame" }, { shape: "box", size: [0.06, 1.0, 0.06], at: [-0.55, 0.5, 0.35], colour: "frame" }],
    steps: CALF_STEPS("Stand with the balls of your feet on a step, your heels hanging off it, and your knees straight but not locked. Rest your fingertips on a rail or a wall for balance."),
  });
  demos["apogee-single-leg-calf-raise"] = vary(demos["apogee-bodyweight-calf-raise"], {
    rest: { ...hooked, foot: { at: [0.0, 0.17, -0.05] } },
    far: { foot: { at: [0.0, 0.27, -0.005] } },
    steps: CALF_STEPS("Stand on one foot, with the ball of it on a step and your heel hanging off it, your other foot hooked behind it, and your knee straight but not locked. Rest your fingertips on a rail or a wall for balance."),
  });
  demos.Standing_Dumbbell_Calf_Raise = vary(SCR_PLAIN, {
    rest: { hand: { at: [0.27, 0.95, 0.05], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.3, -1, -0.3], foot: { at: [0.12, 0.17, -0.05] } },
    far: { hand: { at: [0.27, 1.05, 0.05], bar: [0, 0, 1], palm: [-1, 0, 0], free: true } },
    equipment: () => [STEP, ...dumbbell],
    steps: CALF_STEPS("Stand with the balls of your feet on a step, your heels hanging off it, a dumbbell in each hand at your sides, and your knees straight but not locked."),
  });
  demos.Calf_Raise_On_A_Dumbbell = vary(demos["apogee-single-leg-calf-raise"], {
    rest: { hand: { at: [0.27, 0.95, 0.05], bar: [0, 0, 1], palm: [-1, 0, 0], free: true } },
    far: { hand: { at: [0.27, 1.05, 0.05], bar: [0, 0, 1], palm: [-1, 0, 0], free: true } },
    equipment: (equipment) => [...equipment.filter((part) => part.at === undefined || part.at[1] !== 1.15), { shape: "tube", radius: 0.016, length: 0.17, on: "hand", only: "l", colour: "steel" }, { shape: "tube", radius: 0.07, length: 0.085, at: [0.115, 0, 0], on: "hand", only: "l", colour: "iron" }, { shape: "tube", radius: 0.07, length: 0.085, at: [-0.115, 0, 0], on: "hand", only: "l", colour: "iron" }],
    steps: CALF_STEPS("Stand on one foot, with the ball of it on a step and your heel hanging off it, your other foot hooked behind it, and a dumbbell in the hand on the same side, at your side. Your knee is straight but not locked."),
  });
  // machines: the same movement with the load on plates or on one leg
  demos["apogee-plate-loaded-standing-calf-raise"] = vary(SCR, {
    equipment: (equipment) => [...equipment.filter((part) => part.role !== "stack"), ...both({ shape: "tube", radius: 0.2, length: 0.05, at: [0.55, 1.0, -0.05], on: "chest", colour: "iron" })],
  });
  demos["apogee-one-leg-standing-calf-raise-machine"] = vary(SCR, {
    rest: { ...hooked, foot: { at: [0.0, 0.17, -0.05] } },
    far: { foot: { at: [0.0, 0.27, -0.005] } },
    steps: CALF_STEPS("Stand with the shoulder pads on your shoulders and the ball of one foot on the platform, your heel hanging off it, and your other foot hooked behind it, with your knee straight but not locked."),
  });
  // seated
  demos.Barbell_Seated_Calf_Raise = vary(SEAT_PLAIN, {
    rest: { hand: { at: [0.3, 0.74, 0.12], bar: [-1, 0, 0], palm: [0, -1, 0], free: true }, elbow: [0.3, -1, 0] },
    far: { hand: { at: [0.3, 0.815, 0.12], bar: [-1, 0, 0], palm: [0, -1, 0], free: true } },
    equipment: (equipment) => [...equipment.filter((part) => part.size === undefined || part.at[1] < 0.7), ...longBar.map((part) => ({ ...part }))],
    steps: CALF_STEPS("Sit on a bench with the balls of your feet on a step or a plate, your heels hanging off it, and a bar across your lower thighs, just above your knees, with a pad under it. Hold the bar with both hands."),
  });
  demos["apogee-smith-machine-seated-calf-raise"] = vary(demos.Barbell_Seated_Calf_Raise, {
    // the bar rests on the lower thighs through a pad and rises with the knees; no knee pad or its posts
    rest: { hand: { at: [0.3, 0.66, 0.02], bar: [-1, 0, 0], palm: [0, -1, 0], free: true }, foot: { at: [0.12, 0.17, 0.4], turn: 8, pitch: -22 } },
    far: { pelvis: { at: [0, 0.58, -0.3], pitch: 0 }, hand: { at: [0.3, 0.735, 0.02], bar: [-1, 0, 0], palm: [0, -1, 0], free: true }, foot: { at: [0.12, 0.27, 0.45], turn: 8, pitch: 24 } },
    equipment: (equipment) => [...equipment.filter((part) => part.size === undefined || part.size[1] !== 0.5),
      { shape: "tube", radius: 0.035, length: 0.42, on: "hands", colour: "pad" }, ...smithRails(0.03)],
    steps: CALF_STEPS("Sit on a bench in a Smith machine with the balls of your feet on a step or a plate and your heels hanging off it. Set the bar across your lower thighs, just above your knees, with a pad under it, and unhook it."),
  });
  demos["apogee-dumbbell-seated-calf-raise"] = vary(SEAT_PLAIN, {
    rest: { hand: { at: [0.2, 0.72, 0.1], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.3, -1, 0] },
    far: { hand: { at: [0.2, 0.795, 0.1], bar: [0, 0, 1], palm: [-1, 0, 0], free: true } },
    equipment: (equipment) => [...equipment.filter((part) => part.size === undefined || part.at[1] < 0.7), ...dumbbell],
    steps: CALF_STEPS("Sit on a bench with the balls of your feet on a step or a plate and your heels hanging off it. Rest a dumbbell on each lower thigh, just above your knees, and hold them there."),
  });
  demos["Dumbbell_Seated_One-Leg_Calf_Raise"] = vary(demos["apogee-dumbbell-seated-calf-raise"], {
    rest: { foot: { at: [0.12, 0.17, 0.4] }, other: { foot: { at: [-0.12, 0.3, 0.3], turn: 8 }, knee: [-0.1, 1, 0.3] } },
    far: { foot: { at: [0.12, 0.27, 0.445] }, other: { foot: { at: [-0.12, 0.4, 0.3], turn: 8 }, knee: [-0.1, 1, 0.3] } },
    steps: CALF_STEPS("Sit on a bench with the ball of one foot on a step or a plate and your heel hanging off it, your other foot lifted off the floor, and a dumbbell on the thigh of the working leg, just above your knee. Hold it there."),
  });
  demos["apogee-one-leg-seated-calf-raise"] = vary(SEAT, {
    rest: { foot: { at: [0.12, 0.17, 0.4] }, other: { foot: { at: [-0.12, 0.3, 0.3], turn: 8 }, knee: [-0.1, 1, 0.3] } },
    far: { foot: { at: [0.12, 0.27, 0.445] }, other: { foot: { at: [-0.12, 0.4, 0.3], turn: 8 }, knee: [-0.1, 1, 0.3] } },
    steps: CALF_STEPS("Sit with the ball of one foot on the platform, your heel hanging off it, your other foot lifted off the floor, and the pad on the thigh of the working leg, just above your knee."),
  });
  // the leg press: calves on one leg, and the 45 degree sled
  demos["apogee-one-leg-leg-press-calf-raise"] = vary(CPR, {
    rest: { other: { foot: { at: [-0.19, 0.5, -0.0], turn: 12 }, knee: [-0.1, 1, -0.3] } },
    steps: [
      CPR.steps[0].replace("Put the balls of your feet", "Put the ball of one foot").replace("heels hanging", "heel hanging"),
      ...CPR.steps.slice(1),
      "Keep your other foot off the plate. Finish all the reps on this side, then swap.",
    ],
  });
  // band and cable resistance on the toes: the tibialis raise against the wall
  const tibialisWith = (equipment, steps) => vary(TR, { equipment: (base0) => [...base0, ...equipment], steps });
  demos["apogee-band-tibialis-raise"] = tibialisWith(
    [{ shape: "cable", radius: 0.012, from: [0.12, 0.04, 0.8], by: "foot", side: 1, colour: "frame" }, { shape: "box", size: [0.1, 0.08, 0.1], at: [0.12, 0.04, 0.85], colour: "frame" }],
    [
      "Stand with your back against a wall and walk your feet forward about a foot, with your knees slightly bent. Loop a resistance band over the front of your foot, with its other end fixed to a post or the base of a rack in front of you.",
      "Keep your heels on the floor and pull your toes up towards your shins as high as you can, against the band, feeling the muscle at the front of your lower leg.",
      "Lower your toes slowly to the floor and repeat.",
    ],
  );

  // ---- a few more: Smith hip thrusts, calf press machines, band and weight calf raises, donkey calf raise, cable Romanian deadlift ----
  const smithHT = demos["apogee-smith-machine-hip-thrust"];
  demos["apogee-smith-machine-single-leg-hip-thrust"] = free(smithHT, { rest: [0.12, 0.55, 0.45], far: [0.12, 0.85, 0.45] }, {
    steps: [
      "Sit on the floor with your shoulder blades against the edge of a bench set in front of the Smith machine. Set the bar at hip height and roll it over your hips, with a pad under it. Put one foot flat on the floor, and lift the other leg with its knee bent, held over your hips.",
      "Tuck your chin a little, and drive through the heel of the foot on the floor to lift your hips until your torso is level with the floor. Keep your hips level.",
      "Squeeze your buttock at the top, with your ribs down. Lower slowly, and finish all the reps on this side before you swap.",
    ],
  });
  demos["apogee-smith-machine-b-stance-hip-thrust"] = B_HT(smithHT, [
    "Sit on the floor with your shoulder blades against the edge of a bench set in front of the Smith machine, with the bar across your hips and a pad under it. Put one foot flat on the floor and the other a little behind it, with only the toes on the floor.",
    "Tuck your chin a little, and drive mostly through the front foot to lift your hips until your torso is level with the floor. The back foot is only for balance.",
    "Squeeze your buttocks at the top, with your ribs down. Lower slowly, and finish all the reps on this side before you swap.",
  ]);
  demos.Calf_Press = vary(CPR, {});
  demos["apogee-45-degree-calf-raise"] = vary(CPR, {});
  demos["Calf_Raises_-_With_Bands"] = vary(SCR_PLAIN, {
    view: { yaw: -60, tilt: 6, centre: [0, 1.0, 0], width: 2.0, height: 2.4 },
    rest: { hand: { at: [0.22, 1.4, 0.08], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.5, -1, 0.3], foot: { at: [0.12, 0.17, -0.05] } },
    far: { hand: { at: [0.22, 1.5, 0.08], bar: [0, 0, 1], palm: [-1, 0, 0], free: true } },
    equipment: () => [STEP, ...[1, -1].map((side) => ({ shape: "cable", radius: 0.013, from: [side * 0.12, 0.105, 0.09], side, offset: [0, 0, 0], colour: "frame" }))],
    steps: CALF_STEPS("Stand with the balls of your feet on a step and your heels hanging off it, with the middle of a resistance band under the balls of your feet. Hold the ends at your shoulders, with your knees straight but not locked."),
  });
  // bent over, hands on a bench, a belt with plates on the hips
  demos.Donkey_Calf_Raises = vary(SCR_PLAIN, {
    rest: {
      pelvis: { at: [0, 0.98, -0.35], pitch: 84 }, neck: -12, head: -6,
      hand: { at: [0.25, 0.95, 0.3], bar: [1, 0, 0], palm: [0, -1, 0], free: true }, elbow: [0.5, -1, 0], foot: { at: [0.12, 0.17, -0.35] },
    },
    far: { pelvis: { at: [0, 1.08, -0.35], pitch: 84 }, neck: -12, head: -6, foot: { at: [0.12, 0.27, -0.305] } },
    equipment: () => [
      { shape: "box", size: [0.7, 0.112, 0.18], at: [0, 0.056, -0.14], colour: "frame" },
      { shape: "box", size: [0.5, 0.9, 0.4], at: [0, 0.45, 0.32], colour: "pad" },
      { shape: "tube", radius: 0.2, length: 0.05, at: [0.2, 0.9, 0.0], on: "pelvis", colour: "iron" },
      { shape: "tube", radius: 0.2, length: 0.05, at: [-0.2, 0.9, 0.0], on: "pelvis", colour: "iron" },
    ],
    steps: CALF_STEPS("Stand with the balls of your feet on a step and your heels hanging off it, bent forward at your hips with your torso about level with the floor and your hands resting on a bench in front of you, with a weighted belt on your hips. Keep your back flat and your knees straight but not locked."),
    warning: "Keep your back flat, and use a belt and a bench that hold firm. Ask for a spotter when it is heavy.",
  });
  demos["apogee-kettlebell-tibialis-raise"] = tibialisWith(
    [{ shape: "kettlebell", size: 0.7, at: [0.12, 0.24, 0.06], on: "feet", toes: { shift: 0, axis: [0, 1, 0] }, colour: "iron" }],
    [
      "Stand with your back against a wall and walk your feet forward about a foot, with your knees slightly bent. Hang a kettlebell from your toes by its handle, over the front of your foot, or hold a light one on top of your foot.",
      "Keep your heels on the floor and pull your toes up towards your shins as high as you can, lifting the bell, feeling the muscle at the front of your lower leg.",
      "Lower your toes slowly to the floor and repeat.",
    ],
  );
  demos["apogee-cable-tibialis-raise"] = tibialisWith(
    [{ shape: "cable", radius: 0.006, from: [0.12, 0.1, 0.9], by: "foot", side: 1, colour: "steel" }, ...tower({ z: 1.15, height: 1.6, pulley: 0.1, reach: 0.25 })],
    [
      "Set a cable low and fasten the ankle cuff over the front of your foot. Stand with your back against a wall and walk your feet forward about a foot, facing the machine, with your knees slightly bent.",
      "Keep your heels on the floor and pull your toes up towards your shins as high as you can, against the cable, feeling the muscle at the front of your lower leg.",
      "Lower your toes slowly to the floor and repeat.",
    ],
  );
  demos["apogee-cable-romanian-deadlift"] = vary(RDL, {
    equipment: () => [
      { shape: "tube", radius: 0.015, length: 0.9, on: "hands", colour: "steel" },
      { shape: "cable", radius: 0.006, from: [0, 0.1, 1.05], on: "hands", colour: "steel" },
      ...tower({ z: 1.3, height: 1.6, pulley: 0.1, reach: 0.25 }),
      { shape: "straps", colour: "strap" },
    ],
    steps: [
      "Set the cable to its lowest position with a straight bar. Stand facing the machine, a few steps back so the cable is tight, holding the bar in front of your thighs with your knees slightly bent.",
      ...RDL.steps.slice(1, 5),
      "The cable pulls you forward as well as down, so keep your weight over the middle of your feet and your back flat.",
      STRAPS_RECOMMENDED,
    ],
  });

  // ---- landmine: you face the holder (as in the landmine presses) and hold the end of the bar in front of your thighs; the end swings about the holder. The rep starts from the floor, so `rest` is the bottom ----
  const LM_R = 3, LM_P = [0.03, 0.12 + Math.sqrt(LM_R * LM_R - 0.43 * 0.43)];
  const lmZ = (y) => LM_P[1] - Math.sqrt(LM_R * LM_R - (y - LM_P[0]) ** 2);
  const lmDir = (y) => { const d = [0, LM_P[0] - y, LM_P[1] - lmZ(y)], n = Math.hypot(d[1], d[2]); return [0, d[1] / n, d[2] / n]; };
  const LM_HAND = { at: [0.075, 0.46, lmZ(0.46)], bar: [-1, 0, 0], palm: [0, 0.3, 1], free: true };
  const LM_TOP = { at: [0.075, 0.93, lmZ(0.93)], bar: [-1, 0, 0], palm: [0, 0.3, 1] };
  const lmOn = { on: "lever", pivot: LM_P };
  const lmAt = (t) => { const d = lmDir(0.46); return [0, LM_P[0] - t * d[1], LM_P[1] - t * d[2]]; };
  const landmineLift = (body, steps, extra = {}) => ({
    rest: { chest: 0, shrug: 0, protract: 0, ...body.rest, hand: LM_HAND, elbow: [0.5, -1, -0.2] },
    far: { ...body.far, hand: LM_TOP },
    arc: { hand: [0.075, LM_P[0], LM_P[1]] },
    lowers: false,
    stance: "standing",
    effort: { pelvis: { at: [0, 0.004, 0.012], pitch: 3 }, spine: 2, chest: 3, neck: -5, head: -3 },
    time: { out: 1.8, back: 1.6 },
    view: { yaw: -60, tilt: 10, centre: [0, 0.8, 0.8], width: 3.6, height: 2.4 },
    equipment: [
      { shape: "tube", radius: 0.015, ends: [lmAt(0.03), lmAt(LM_R + 0.1)], colour: "steel", ...lmOn },
      { shape: "tube", radius: 0.14, ends: [lmAt(LM_R - 0.2), lmAt(LM_R - 0.15)], colour: "iron", ...lmOn },
      { shape: "tube", radius: 0.14, ends: [lmAt(LM_R - 0.14), lmAt(LM_R - 0.09)], colour: "iron", ...lmOn },
      { shape: "box", size: [0.3, 0.03, 0.3], at: [0, 0.015, LM_P[1]], colour: "frame" },
    ],
    steps, ...extra,
  });
  const LM_FEET = { foot: { at: [0.27, 0.105, -0.06], turn: 18 }, knee: [0.35, 0, 1] };
  const LM_SETUP = "Put one end of a bar in a landmine holder or a corner, and load the other end. Stand facing the holder, at the loaded end of the bar, with your feet about hip width apart.";
  demos["apogee-landmine-deadlift"] = landmineLift({
    rest: { pelvis: { at: [0, 0.66, -0.4], pitch: 52 }, spine: 0, chest: 0, neck: -10, head: -5, shrug: 0, protract: 0, ...LM_FEET },
    far: { pelvis: { at: [0, 1.015, -0.04], pitch: 0 }, neck: 0, head: 0 },
  }, [
    LM_SETUP + " Bend down and take the end of the bar with both hands, just beyond the plates.",
    "Bend your knees and hinge at your hips, with your chest up and your back flat and your arms straight.",
    "Push the floor away with your legs and stand up, bringing your hips forward as your shoulders rise. The bar rises in an arc, towards your hips.",
    "Stand tall at the top, squeezing your buttocks. Lower the same way, under control, and set the bar down.",
  ], { warning: BACK_WARNING });
  demos["apogee-landmine-romanian-deadlift"] = landmineLift({
    rest: { pelvis: { at: [0, 0.8, -0.4], pitch: 52 }, spine: 2, chest: 0, neck: -14, head: -8, shrug: 0, protract: 0, ...LM_FEET },
    far: { pelvis: { at: [0, 1.015, -0.04], pitch: 0 }, spine: 0, neck: 0, head: 0 },
  }, [
    LM_SETUP + " Take the end of the bar with both hands, just behind the plates, standing tall with your knees slightly bent.",
    "Keep your back flat and your shoulders down, and push your hips back, letting the end of the bar go down in its arc.",
    "Go down until you feel a strong stretch in the back of your thighs, keeping your knees at the same slight bend. Don't squat down.",
    "Drive your hips forward and stand tall, squeezing your buttocks at the top. Start each set from the bottom of the lift, and put the bar down between sets.",
  ], { sway: { pelvis: { at: [0, -0.03, 0.04], pitch: 0 } }, warning: "Stop before your back rounds, even if the bar is still high. Start light." });
  const SLH = hinge({ hand: [0.075, 0.93, lmZ(0.93)], handFar: [0.075, 0.46, lmZ(0.46)], equipment: [] });
  demos["apogee-landmine-single-leg-romanian-deadlift"] = landmineLift({
    rest: { ...SLH.far, hand: undefined, pelvis: { at: [-0.07, 0.85, -0.33], pitch: 62 } },
    far: { ...SLH.rest, hand: undefined },
  }, [
    LM_SETUP + " Take the end of the bar with both hands, just beyond the plates. Stand on one leg, with that knee slightly bent.",
    "Keep your back flat and your hips level, and push your hips back as you lean forward, letting your free leg swing straight back behind you and the end of the bar go down in its arc.",
    "Go down until your torso is about level with the floor, or until your back would start to round. Start each set from the bottom, and finish all the reps on this side before you swap.",
    "Drive your hips forward and stand tall, squeezing the buttock of your standing leg.",
  ], { sway: { pelvis: { at: [0, -0.04, 0.05], pitch: 0 } }, warning: SL_WARNING });

  return demos;
}
