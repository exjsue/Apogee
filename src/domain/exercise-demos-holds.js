// Demos for holds (isometrics, hangs, a pinch) and for the small floor and band moves that were left over from the explosive
// batch (John's batch, 2026-12-22). A hold goes into its position, stays there for `time.hold` seconds (a short stand-in for
// the 10 to 30 seconds of the real thing: the steps give the real time) and comes out again. Same data as exercise-demos.js.
// Lengths: the body is 2 tall, so 1 is about 90 cm.

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
// A copy of `a` with `b` laid over it, part by part. A function in `b` is given what it replaces; an array or a number replaces it.
const merge = (a, b) => {
  if (typeof b === "function") return b(a);
  if (!isObject(a) || !isObject(b)) return b;
  const out = { ...a };
  for (const [key, value] of Object.entries(b)) out[key] = merge(a[key], value);
  return out;
};

export function holdsDemos(base, { both }, core) {
  const demos = {};
  const vary = (parent, changes) => merge(parent, changes);

  // ---- band hip work: a band from a low post to one ankle, the other hand holding a post for balance ----
  const KICK = base["One-Legged_Cable_Kickback"], FLEX = base["apogee-cable-hip-flexion"];
  const post = (z) => [
    { shape: "box", size: [0.09, 1.25, 0.09], at: [0.25, 0.625, z], colour: "frame" },
    { shape: "box", size: [0.5, 0.05, 0.4], at: [0.25, 0.025, z], colour: "frame" },
  ];
  const band = (from) => ({ shape: "cable", radius: 0.012, on: "hands", by: "foot", side: 1, from, colour: "strap" });
  demos.Hip_Extension_with_Bands = vary(KICK, {
    rest: {
      pelvis: { at: [0, 1.015, -0.05], pitch: 8 },
      hand: { at: [0.25, 1.12, 0.5], bar: [0, 1, 0], palm: [-1, 0, 0] }, elbow: [0.5, -1, 0],
      foot: { at: [0.12, 0.107, 0.03], turn: 4 }, knee: [0.1, 0, 1],
    },
    far: { foot: { at: [0.12, 0.19, -0.42], turn: 4 }, knee: [0.1, 0, 1] },
    time: { out: 1.2, back: 1.8 },
    equipment: () => [...post(0.55), band([0.12, 0.1, 0.55])],
    steps: [
      "Tie one end of a resistance band to the bottom of a post and loop the other end round one ankle. Face the post, about two steps back from it, and hold it with one hand to stay steady.",
      "Stand tall, with your head and chest up, and your standing knee soft.",
      "Keeping your working knee straight, move that leg back as far as you can, squeezing your buttock. Stop when your lower back starts to arch: that is the end of the hip's range, and more is only your back moving.",
      "Bring the leg back slowly against the pull of the band, and finish all your reps on this side before you swap.",
      "A band pulls harder the further it stretches, so the end of the movement is the hardest part. Choose a band that you can move 12 to 20 times.",
    ],
  });
  demos.Hip_Flexion_with_Band = vary(FLEX, {
    rest: {
      pelvis: { at: [0, 1.015, -0.05], pitch: 0 },
      hand: { at: [0.25, 1.12, 0.45], bar: [0, 1, 0], palm: [-1, 0, 0] }, elbow: [0.5, -1, 0],
      foot: { at: [0.12, 0.105, -0.05], turn: 4 }, knee: [0.1, 0, 1],
    },
    far: { foot: { at: [0.12, 0.55, 0.38], turn: 4 }, knee: [0.1, 0.4, 1] },
    time: { out: 1.2, back: 1.8 },
    equipment: () => [...post(0.5), { shape: "box", size: [0.09, 0.3, 0.09], at: [0.12, 0.15, -0.9], colour: "frame" }, band([0.12, 0.1, -0.9])],
    steps: [
      "Tie one end of a resistance band to the bottom of a post and loop the other end round one ankle. Turn your back to the post, about two steps in front of it, and hold a support in front of you for balance.",
      "Stand tall, with your head and chest up.",
      "Lift your working knee up in front of you until your thigh is about level with the floor, and pause. Don't lean back to get higher.",
      "Lower the leg slowly against the pull of the band, and finish all your reps on this side before you swap.",
    ],
  });

  // ---- standing holds: the arms hang or press at the chest, the legs just stand ----
  const STAND = { pelvis: { at: [0, 1.015, -0.03], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0, foot: { at: [0.13, 0.105, -0.052], turn: 8 }, knee: [0, 0, 1] };
  const BASE = { lowers: false, stance: "standing", rides: true, effort: { neck: -1, head: -1 } };

  demos.Isometric_Chest_Squeezes = {
    ...BASE,
    rest: { ...STAND, hand: { at: [0.2, 1.4, 0.24], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, grip: 0.1, elbow: [0.4, -1, 0.1] },
    far: { hand: { at: [0.045, 1.4, 0.24] }, elbow: [0.3, -1, 0.1] },
    time: { out: 1.4, back: 1.6, hold: 4 },
    view: { yaw: -35, tilt: 14, centre: [0, 1.3, 0.2], width: 1.5, height: 1.5 },
    equipment: [],
    steps: [
      "Stand or sit tall, with your elbows bent to a right angle and the palms of your hands together in front of your chest, fingers pointing forward.",
      "Push your hands into each other, as if you were trying to flatten them, and feel your chest tighten. Build the push slowly: about 5 seconds to full effort, not a sudden shove.",
      "Hold it for 10 to 20 seconds and keep breathing as you do. Don't hold your breath.",
      "Let go slowly, rest, and repeat.",
      "Your hands stay still, so the muscle works hard without moving through its range. Add a hold at the end of a normal press or fly for a similar effect with a weight.",
    ],
  };

  // a plate held by its rim, hanging from the fingers: the plate is a drum round the hand's own axis, below it
  const plate = (radius, thick, only) => ({ shape: "tube", radius, length: thick, across: true, on: "hand", shift: [0, -radius, 0], colour: "iron", ...(only ? { only } : {}) });
  demos.Plate_Pinch = {
    ...BASE,
    rest: { ...STAND, hand: { at: [0.27, 0.84, 0.0], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.4, -1, -0.1], grip: 0.8,
      other: { hand: { at: [0.27, 0.84, 0.0], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.4, -1, -0.1], grip: 0.1 } },
    far: { shrug: 4 },
    time: { out: 0.8, back: 1.2, hold: 5 },
    view: { yaw: -70, tilt: 6, centre: [0, 0.8, 0], width: 2.0, height: 2.3 },
    equipment: [plate(0.14, 0.05, "l")],
    steps: [
      "Stand tall with your feet hip width apart. Put two smooth-sided plates together with the smooth sides facing out, and pick them up with one hand, your fingers on one side and your thumb on the other, holding them by their rim.",
      "Let your arm hang straight down at your side, with your shoulder down and your elbow straight.",
      "Squeeze the plates together between your fingers and thumb, hard enough that they don't slip, and hold. Start with 10 to 20 seconds, and add time or a heavier plate as you get stronger.",
      "Put the plates down before your grip gives out, then swap hands.",
    ],
  };
  demos.Standing_Olympic_Plate_Hand_Squeeze = {
    ...BASE,
    rest: { ...STAND, hand: { at: [0.27, 0.84, 0.0], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.4, -1, -0.1], grip: 0.35,
      other: { hand: { at: [0.27, 0.84, 0.0], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.4, -1, -0.1], grip: 0.35 } },
    far: { grip: 0.95, other: { grip: 0.95 } },
    time: { out: 1.4, back: 1.6, hold: 0.25 },
    view: { yaw: -70, tilt: 6, centre: [0, 0.8, 0], width: 2.0, height: 2.3 },
    equipment: [plate(0.2, 0.04), plate(0.2, 0.04, "r")].map((part, i) => i === 0 ? { ...part, only: "l" } : part),
    steps: [
      "Stand tall with your feet shoulder width apart, holding a weight plate in each hand by its rim, with your arms straight at your sides and your palms facing in.",
      "Let the plates roll down your fingers until your fingers are nearly straight, but still hold them. Breathe in as you lower.",
      "Close your hands, curling your fingers back up round the plates, and breathe out. Keep your arms still: only your fingers and hands move.",
      "Choose plates you can hold for 10 to 15 slow reps, and put them down if your grip gives out.",
    ],
  };

  // ---- one-arm hang: the chin-up bar, one hand on it, the feet on a low step, the other hand on the hip ----
  const CU = base["Chin-Up"];
  demos.One_Handed_Hang = vary(CU, {
    rest: {
      pelvis: { at: [0.05, 1.207, -0.03], pitch: 0 }, shrug: 4,
      hand: { at: [0.2, 2.38, 0.05], bar: [-1, 0, 0], palm: [0, 0, 1] }, elbow: [0.4, -1, 0.1], grip: 0.9,
      foot: { at: [0.1, 0.46, -0.2], turn: 8 }, knee: [0, 0, 1],
      other: { hand: { at: [0.186, 1.07, 0.03], bar: [0, 0.85, 0.5], palm: [-1, 0, 0], frame: "pelvis" }, elbow: [1, 0.1, -0.7], foot: { at: [0.1, 0.46, -0.2], turn: 8 }, knee: [0, 0, 1], shrug: 0, grip: 0.25 },
    },
    far: { pelvis: { at: [0.05, 1.207, -0.03], pitch: 0 }, shrug: 14, foot: { at: [0.1, 0.5, -0.24] }, other: { shrug: 0, foot: { at: [0.1, 0.5, -0.24] } } },
    through: undefined,
    time: { out: 1.6, back: 1.8, hold: 4 },
    equipment: () => [
      { shape: "tube", radius: 0.017, length: 1.3, at: [0, 2.38, 0.05], colour: "steel" },
      ...both({ shape: "box", size: [0.07, 2.45, 0.07], at: [0.68, 1.225, 0.05], colour: "frame" }),
      ...both({ shape: "box", size: [0.1, 0.04, 0.8], at: [0.68, 0.02, 0.05], colour: "frame" }),
      { shape: "box", size: [0.6, 0.355, 0.45], at: [0, 0.1775, -0.25], colour: "pad" },
    ],
    steps: [
      "Stand on a low box or step under a chin-up bar and take the bar with one hand, palm facing away, with your arm straight. Put your other hand on your hip.",
      "Let your body hang from that hand, keeping your feet on the box so that you take only as much of your weight as you can hold. Let your shoulder rise a little: it is a hang, not a pull.",
      "Hold for 10 to 20 seconds, breathing normally, then swap hands. Take more weight off your feet as your grip gets stronger.",
      "Step down as soon as your grip starts to slip.",
    ],
  });

  // ---- balance board: both feet on a board that rocks on a roller; the body stays over it and the ankles do the steering ----
  demos.Balance_Board = {
    ...BASE,
    rest: { ...STAND, pelvis: { at: [0, 1.1325, -0.03], pitch: 0 }, foot: { at: [0.13, 0.2225, -0.03], turn: 8 },
      hand: { at: [0.5, 1.3, 0.1], bar: [0, 1, 0], palm: [-1, 0, 0], free: true }, elbow: [0.6, -0.6, 0], grip: 0.3,
      other: { hand: { at: [0.5, 1.3, 0.1], bar: [0, 1, 0], palm: [-1, 0, 0], free: true }, elbow: [0.6, -0.6, 0], grip: 0.3, foot: { at: [0.13, 0.2225, -0.03], turn: 8 }, knee: [0, 0, 1] } },
    far: { pelvis: { at: [0, 1.1325, -0.03], pitch: 0 } },
    time: { out: 0.6, back: 1.0, hold: 5 },
    view: { yaw: -35, tilt: 8, centre: [0, 0.8, 0], width: 2.0, height: 2.4 },
    equipment: [
      { shape: "tube", radius: 0.045, length: 0.1, at: [0, 0.045, -0.03], turn: 0, colour: "iron" },
      { shape: "box", size: [0.62, 0.035, 0.36], at: [0, 0.1, -0.03], colour: "pad" },
    ],
    steps: [
      "Place a balance board on a flat floor, away from furniture, with a wall or a sturdy support within reach. Step onto it with one foot, then the other, with your feet about hip width apart.",
      "Stand tall with your knees slightly bent and look at a point in front of you, not at your feet. Keep the board level, so that its edges don't touch the floor.",
      "Hold the balance for 30 to 60 seconds. Your ankles and calves make many small corrections: don't grip with your toes or stiffen your knees.",
      "Step off before you tire, and make it harder as it gets easy: close your eyes, or stand on one foot.",
    ],
  };

  // ---- floor core, from the tuck crunch and the reverse crunch (src/domain/exercise-demos-core-more.js) ----
  const mat = { shape: "box", size: [1.0, 0.02, 2.4], at: [0, 0.01, -0.35], colour: "pad" };
  const TUCK = core.Tuck_Crunch, REV = core.Reverse_Crunch, OVERHEAD = core["Crunch_-_Hands_Overhead"];
  demos.Cocoons = vary(TUCK, {
    rest: { hand: { ...OVERHEAD.rest.hand, at: [0.12, 2.13, -0.02] }, elbow: OVERHEAD.rest.elbow, foot: { at: [0.1, 0.42, 0.82], turn: 4 }, knee: [0.1, 1, 0] },
    far: { hand: { at: [0.12, 2.0, 0.12] }, elbow: [0, 1, 0.3] },
    steps: [
      "Lie on your back with your legs straight and your arms reaching back past your ears.",
      "Tighten your stomach and curl up into a ball: pull your knees in towards your chest and lift your hips off the floor while you crunch your ribs down and bring your arms forward over your head.",
      "Pause for a moment with your knees close to your chest.",
      "Reach out again slowly, back to the start, without letting your legs or arms drop to the floor with a bump.",
    ],
  });
  demos.Bottoms_Up = vary(REV, {
    rest: { foot: { at: [0.1, 1.02, -0.02], turn: 4 }, knee: [0.1, 0, 1] },
    far: { pelvis: { at: [0, 0.25, -0.04], pitch: -108 }, foot: { at: [0.1, 1.1, -0.18], turn: 4 }, knee: [0.1, 0, 1], hand: { at: [0.27, 0.085, 0.02] } },
    steps: [
      "Lie on your back with your arms by your sides, palms down. Bend your knees to your chest, then straighten your legs so that they point straight up at the ceiling.",
      "Tighten your stomach and lift your hips off the floor, pushing your feet up towards the ceiling. The movement is small and it comes from your stomach, not from swinging your legs.",
      "Pause for a moment at the top, with your lower back just off the floor.",
      "Lower slowly, under control, until your hips are on the floor again and your legs are still pointing up.",
    ],
  });

  // ---- superman: face down on the floor, arms stretched out in front, then arms, chest and legs off the floor together ----
  demos.Superman = {
    rest: {
      pelvis: { at: [0, 0.188, 0], pitch: 90 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.18, 0.1, 1.18], bar: [1, 0, 0], palm: [0, -1, 0], free: true }, elbow: [0.2, 1, 0], grip: 0.2,
      foot: { at: [0.1, 0.225, -0.89], turn: 4, pitch: 70 }, knee: [0.1, -1, 0],
    },
    far: {
      spine: -10, chest: -12, neck: 8, head: 6,
      hand: { at: [0.18, 0.34, 1.1] }, foot: { at: [0.1, 0.33, -0.88] },
    },
    lowers: false,
    stance: "supported", // face down: the chest leaves the floor, the hips stay
    effort: { neck: 0, head: 0 },
    time: { out: 1.5, back: 2.0, hold: 2 },
    view: { yaw: -85, tilt: 10, centre: [0, 0.3, 0.2], width: 3.1, height: 1.6 },
    equipment: [{ ...mat, size: [1.0, 0.02, 3.2], at: [0, 0.01, 0.15] }],
    steps: [
      "Lie face down on a mat with your arms stretched out in front of you, palms down, and your legs straight and a little apart. Rest your forehead lightly on the floor.",
      "Tighten your buttocks and your lower back, and lift your arms, chest and legs a few inches off the floor together, so that you look like Superman flying. Keep your neck in line with your spine: look at the floor, not forwards.",
      "Hold the top for about 2 seconds, squeezing your lower back and buttocks. Breathe out as you lift.",
      "Lower slowly, with control, until you are flat again. The lift is small. Going higher only squeezes your lower back.",
    ],
  };

  // ---- crossover reverse lunge: the curtsy lunge with the arms in front, turning the ribs over the front leg ----
  const CURTSY = core["apogee-curtsy-lunge"], CHEST_HANDS = { at: [0.06, 1.3, 0.22], bar: [0, 0, 1], palm: [-1, 0, 0], free: true, frame: "chest" };
  demos.Crossover_Reverse_Lunge = vary(CURTSY, {
    rest: { hand: CHEST_HANDS, elbow: [0.5, -1, 0.1], twist: { pelvis: [0, 0], spine: [0, 0], chest: [0, 0] } },
    far: { hand: CHEST_HANDS, twist: { pelvis: [0, 0], spine: [4, 0], chest: [24, 0] } },
    equipment: [],
    steps: [
      "Stand tall with your feet about hip width apart and your hands together in front of your chest.",
      "Step one foot back and across behind the other, and lower into a lunge until your front thigh is about level with the floor. As you go down, turn your chest over your front leg.",
      "Keep your hips pointing forward and your front knee in line with your toes. The turn comes from your ribs, not from your hips.",
      "Push through your front foot to come back up and turn back to face forward. Finish all your reps on one side, then swap, or alternate sides.",
    ],
  });

  return demos;
}
