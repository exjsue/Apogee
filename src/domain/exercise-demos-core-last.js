// The last core demos that can be shown (John's batch, 2026-12-22): Roman chair sit-up, cable dead bug, neck work with a head harness or a cable,
// and the other things left over from exercise-demos-core-rest.js. Each is made from a parent demo with what defines the variation changed.
// exercise-demos.js hands in every demo built so far (`base`) and its building blocks, and adds what this returns to DEMOS.
// The form is in DECISIONS.md, "core demos, the last ones".

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
// A copy of `a` with `b` laid over it, part by part. A function in `b` is given what it replaces; an array or a number replaces it.
const merge = (a, b) => {
  if (typeof b === "function") return b(a);
  if (!isObject(a) || !isObject(b)) return b;
  const out = { ...a };
  for (const [key, value] of Object.entries(b)) out[key] = merge(a[key], value);
  return out;
};

export function coreLastDemos(base, { both, dumbbell, longBar, tower, levers, landmine }) {
  const demos = {};
  const vary = (parent, changes) => merge(parent, changes);
  const mat = { shape: "box", size: [1.0, 0.02, 2.4], at: [0, 0.01, -0.35], colour: "pad" };

  // ---- Roman chair sit-up: hips on a sloping pad, ankles under rollers on a lower foot plate ----
  const roman = [
    { shape: "box", size: [0.4, 0.1, 0.6], at: [0, 0.89, 0.3], pitch: 22, colour: "pad" },
    { shape: "tube", radius: 0.05, length: 0.46, at: [0, 0.75, 0.88], turn: 90, colour: "pad" },
    { shape: "tube", radius: 0.05, length: 0.46, at: [0, 0.75, 0.98], turn: 90, colour: "pad" },
    { shape: "box", size: [0.46, 0.03, 0.3], at: [0, 0.5, 0.92], frame: 0, colour: "frame" },
    { shape: "box", size: [0.07, 0.8, 0.07], at: [0, 0.4, 0.15], colour: "frame" },
    { shape: "box", size: [0.07, 0.7, 0.07], at: [0, 0.35, 1.05], colour: "frame" },
    { shape: "box", size: [0.5, 0.05, 1.6], at: [0, 0.025, 0.6], colour: "frame" },
  ];
  demos["apogee-roman-chair-sit-up"] = vary(base["apogee-ghd-sit-up"], {
    rest: { pelvis: { at: [0, 0.98, 0.0], pitch: -98 }, foot: { at: [0.12, 0.64, 0.82], turn: 0, pitch: 55 }, knee: [0.1, 1, 0.1] },
    far: { pelvis: { at: [0, 0.98, 0.0], pitch: -34 }, spine: 14, chest: 14, neck: 6, head: 2 },
    equipment: roman,
    steps: [
      "Set the chair so that your hips rest on the pad, with your upper body free, and hook your ankles under the rollers, with your legs almost straight. Cross your arms over your chest.",
      "Lean back until your trunk is about level with your hips, no further, keeping your stomach tight and your lower back from sagging.",
      "Tighten your stomach and curl your head, shoulders and then your back up, one section at a time, until your chest is over your hips.",
      "Lower slowly, under control, to the same point, and no further.",
      "The slope makes this easier than a flat GHD. Your hip flexors help a lot, so start with your body weight.",
    ],
  });

  // ---- cable dead bug: both hands hold a handle above the chest against a cable from behind the head, and the legs lower in turn ----
  const DB = base.Dead_Bug;
  const above = { at: [0.06, 0.66, -0.12], bar: [1, 0, 0], palm: [0, 0, 1], free: true };
  demos["apogee-cable-dead-bug"] = vary(DB, {
    rest: { hand: above, elbow: [0, 1, 0.1], grip: 0.3, other: { hand: above, elbow: [0, 1, 0.1] } },
    far: { hand: above, elbow: [0, 1, 0.1], other: { hand: above, elbow: [0, 1, 0.1], foot: { at: [0.1, 0.3, 0.88], turn: 4, pitch: 30 }, knee: [0.1, 1, -0.2] } },
    equipment: [
      mat,
      { shape: "tube", radius: 0.014, length: 0.2, on: "held", colour: "steel" },
      { shape: "cable", radius: 0.006, from: [0, 0.3, -1.2], held: true, on: "hands", colour: "steel" },
      { shape: "tube", radius: 0.045, length: 0.03, at: [0, 0.3, -1.2], turn: 90, colour: "steel" },
      { shape: "box", size: [0.1, 0.6, 0.14], at: [0, 0.3, -1.3], colour: "frame" },
    ],
    steps: [
      "Set a handle on the low pulley of a cable machine. Lie on your back with your head towards the machine, and hold the handle straight above your chest with both arms. Raise your knees over your hips, bent to a right angle.",
      "Press your lower back into the floor and keep your arms straight above your chest. The cable pulls your arms back towards the machine, so you have to brace to hold them.",
      "Lower one leg slowly towards the floor, keeping your knee bent, until your heel is just above it.",
      "Bring it back to the start under control, then do the other leg. Your lower back stays down the whole time.",
      "If your lower back lifts, stop lowering earlier or use a lighter weight.",
    ],
  });

  // ---- neck work with a head harness: a plate hangs on a chain from the harness, so the chain stays upright while the head moves ----
  const FD = base.Lying_Face_Down_Plate_Neck_Resistance;
  const crown = [0, 1.98, 0], hang = [0, -0.22, 0];
  const harness = [
    { shape: "cable", radius: 0.008, on: "head", offset: crown, hang, colour: "steel" },
    { shape: "tube", radius: 0.11, length: 0.05, at: crown, on: "head", hang, colour: "iron" },
  ];
  const onBench = { at: [0.2, 0.5, 0.3], bar: [0, 0, 1], palm: [-1, 0, 0], free: true };
  demos["Seated_Head_Harness_Neck_Resistance"] = vary(FD, {
    rest: { hand: () => onBench, elbow: [0.8, -1, 0.2], grip: 0.3 },
    equipment: (list) => [...list.filter((part) => part.on !== "head"), ...harness],
    steps: [
      "Put on a head harness and lie face down on a bench with your head and neck over the end, your chest on the bench and your hands holding the sides of it. Hang a light plate from the harness chain.",
      "Let your head drop forward and down, a little, until you feel the back of your neck stretch. Don't let the plate swing.",
      "Lift your head up, until your neck is in line with your back or just above it, using the back of your neck, not by throwing it.",
      "Lower slowly, under control, to the stretch.",
      "Start very light, with just the harness, and add weight in small steps: your neck is small and sensitive to load. Never go to failure.",
    ],
  });

  // ---- seated cable crunch: the cable crunch from a bench instead of the knees ----
  const CC = base.Cable_Crunch;
  demos.Cable_Seated_Crunch = vary(CC, {
    rest: { pelvis: { at: [0, 0.5, -0.1], pitch: 4 }, foot: { at: [0.16, 0.105, 0.32], turn: 8, pitch: 0 }, knee: [0.1, 1, 0.2], hand: { at: [0.17, 1.22, 0.1] } },
    far: { pelvis: { at: [0, 0.5, -0.1], pitch: 12 }, spine: 20, chest: 20, neck: 10, head: 5, hand: { at: [0.17, 0.82, 0.46] } },
    stance: "seated",
    equipment: (list) => [...list.filter((part) => !(part.shape === "box" && part.size[1] === 0.06 && part.at[1] === 0.03)),
      { shape: "box", size: [0.3, 0.07, 0.5], at: [0, 0.455, -0.15], colour: "pad" }, { shape: "box", size: [0.07, 0.42, 0.07], at: [0, 0.21, -0.15], colour: "frame" },
      { shape: "box", size: [0.46, 0.04, 0.07], at: [0, 0.02, -0.15], colour: "frame" }],
    steps: [
      "Attach a rope to a high pulley. Sit on a bench facing the machine, with your feet flat on the floor, and hold the rope against your forehead with both hands.",
      "Lean forward a little from the hips, so that the cable has a line to pull along, and keep your hips on the bench from now on.",
      "Tighten your stomach and curl your ribs down towards your hips, bringing the rope down in front of you. The curl comes from your spine, not from your arms.",
      "Pause when your stomach is fully tight, then let your ribs rise slowly, under control, until you are back at the start.",
      "Your hands stay beside your head the whole time. If they move, or your hips lift off the bench, use less weight.",
    ],
  });

  // ---- cable reverse crunch: lying, a cuff on each ankle from a low pulley at the feet, which pulls the legs away ----
  const RCR = base.Reverse_Crunch;
  const TOWER = 0.9, ZT = 1.9;
  demos.Cable_Reverse_Crunch = vary(RCR, {
    view: { yaw: -85, tilt: 10, centre: [0, 0.5, 0.7], width: 3.6, height: 1.8 },
    equipment: [
      mat,
      { shape: "cable", radius: 0.006, from: [0, 0.12, ZT], by: "foot", on: "hands", colour: "steel" },
      { shape: "tube", radius: 0.045, length: 0.03, at: [0, 0.12, ZT], turn: 90, colour: "steel" },
      { shape: "box", size: [0.08, 1.0, 0.1], at: [0, 0.5, ZT + 0.1], colour: "frame" },
      { shape: "box", size: [0.4, 0.05, 0.5], at: [0, 0.025, ZT + 0.15], colour: "frame" },
    ],
    steps: [
      "Set a pulley at the bottom of a cable machine and attach an ankle cuff. Lie on your back with your head away from the machine and your feet towards it, and hold something steady behind your head, or lay your hands flat beside you. Bring your knees up over your hips.",
      "Tighten your stomach and curl your hips up off the floor, bringing your knees towards your chest. The lift is small: your tailbone comes up, and your legs don't swing.",
      "Stop when your lower back is just off the floor. The cable pulls your legs away, so don't let it drag them down.",
      "Lower slowly, taking longer than on the way up, until your hips are down and your knees are back over them.",
      "Use a light weight: the cable makes the lowering part hard.",
    ],
  });
  void both; void dumbbell; void longBar; void tower; void levers; void landmine;
  return demos;
}
