// Core machines (John's batch, 2026-12-22), drawn from the maker's photos (Hammer Strength plate-loaded abdominal / oblique crunch and Select
// abdominal crunch, shop.lifefitness.com, looked at, not copied). Each is made from a parent demo with what defines it changed.
// The form is in DECISIONS.md, "core machines".

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const merge = (a, b) => {
  if (typeof b === "function") return b(a);
  if (!isObject(a) || !isObject(b)) return b;
  const out = { ...a };
  for (const [key, value] of Object.entries(b)) out[key] = merge(a[key], value);
  return out;
};

export function coreMachineDemos(base) {
  const demos = {};
  const vary = (parent, changes) => merge(parent, changes);
  const AB = base.Ab_Crunch_Machine;

  // ---- plate-loaded ab crunch: a seat, ankle rollers on the shins and a back pad with two handles beside the head, all of which turn with the trunk ----
  const handle = (x) => ({ shape: "tube", radius: 0.014, length: 0.2, at: [x, 1.72, 0.04], turn: 90, on: "chest", colour: "steel" });
  const plateFrame = [
    { shape: "box", size: [0.4, 0.08, 0.42], at: [0, 0.43, -0.02], colour: "pad" },
    { shape: "box", size: [0.07, 0.4, 0.07], at: [0, 0.2, -0.02], colour: "frame" },
    { shape: "box", size: [0.5, 0.05, 1.3], at: [0, 0.025, 0.05], colour: "frame" },
    { shape: "box", size: [0.34, 0.6, 0.08], at: [0, 1.28, -0.19], on: "chest", colour: "pad" },
    { shape: "tube", radius: 0.05, length: 0.5, at: [0, 0.3, 0.5], colour: "pad" },
    { shape: "tube", radius: 0.05, length: 0.5, at: [0, 0.42, 0.5], colour: "pad" },
    { shape: "box", size: [0.04, 0.3, 0.5], at: [0.26, 0.15, 0.3], colour: "frame" },
    { shape: "box", size: [0.04, 0.3, 0.5], at: [-0.26, 0.15, 0.3], colour: "frame" },
    { shape: "box", size: [0.2, 1.5, 0.1], at: [0, 0.75, -0.5], colour: "frame" },
    { shape: "box", size: [1.0, 0.05, 0.05], at: [0, 0.3, -0.5], colour: "frame" },
    { shape: "tube", radius: 0.17, length: 0.05, at: [0.52, 0.3, -0.5], colour: "iron" },
    { shape: "tube", radius: 0.17, length: 0.05, at: [-0.52, 0.3, -0.5], colour: "iron" },
    handle(0.2), handle(-0.2),
  ];
  const atEars = { at: [0.2, 1.72, 0.04], bar: [0, 1, 0], palm: [-1, 0, 0], free: true, frame: "chest" };
  demos["apogee-plate-loaded-ab-crunch"] = vary(AB, {
    rest: { hand: () => atEars, elbow: [0.7, -0.3, 0.8], grip: 0.5, foot: { at: [0.17, 0.105, 0.38], turn: 10 }, knee: [0.15, 1, 0.4] },
    equipment: plateFrame,
    steps: [
      "Sit with your back against the pad and your shins against the rollers, and set the seat so that your hips line up with the machine's pivot. Hold the handles beside your head, with your elbows forward.",
      "Tighten your stomach and curl your ribs towards your hips, bringing the back pad and handles forward and down.",
      "Stop when your stomach is fully tight. Your hips stay on the seat, and your arms only steer: they don't pull.",
      "Let the pad come back slowly, under control, to the start, without resting the plates.",
      "Keep your feet and shins still: if you push with your legs, the weight is too heavy.",
    ],
  });
  demos["apogee-ab-and-oblique-crunch-machine"] = vary(demos["apogee-plate-loaded-ab-crunch"], {
    far: { twist: { pelvis: [0, 0], spine: [4, 0], chest: [20, 5], neck: [0, 3] } },
    rest: { twist: { pelvis: [0, 0], spine: [0, 0], chest: [0, 0], neck: [0, 0] } },
    steps: [
      "Sit with your back against the pad and your shins against the rollers, and set the seat so that your hips line up with the machine's pivot. Hold the handles beside your head, with your elbows forward.",
      "Tighten your stomach and curl your ribs towards your hips, and as you go turn your ribs to one side, as the swivelling seat allows.",
      "Turn from your middle: your hips stay square on the seat, and your arms only steer.",
      "Come back slowly, under control, then do the other side. Do all your reps on one side first if you prefer.",
      "Use less weight than for the straight crunch: the turn makes the same load harder.",
    ],
  });
  return demos;
}
