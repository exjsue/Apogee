// The chest, arm, core and Smith machines, drawn the way the real ones look, made from the makers' photos (looked at, never
// copied into the repository): Hammer Strength Select and Life Fitness Insignia chest press, fly, curl, triceps and abdominal
// machines, Hammer Strength plate-loaded Iso-Lateral presses, seated dip, biceps and crunch, the Life Fitness Smith machine
// and the Hammer Strength assisted dip and chin. Only the machines are here: each demo keeps its own movement, and the pads
// that the body touches keep their places. Parts shared with other machines: machine-parts.js. Lengths: the body is 2 tall.

import { pair, cushion, leaningPad, roller, weightStack, footFrame } from "./machine-parts.js";

const bar = (radius, a, b, colour = "shell") => ({ shape: "tube", radius, ends: [a, b], colour });
const plate = (radius, at) => ({ shape: "tube", radius, length: 0.05, at, colour: "iron" });
// A storage peg that points out to each side, with a plate on it.
const storedPlates = (x, y, z, radius = 0.15) => [
  ...pair(bar(0.022, [x, y, z], [x + 0.17, y, z], "steel")),
  ...pair(plate(radius, [x + 0.08, y, z])),
];
const post = (x, z, top, size = [0.09, 0.11]) => pair({ shape: "box", size: [size[0], top, size[1]], at: [x, top / 2, z], round: 0.03, colour: "shell" });

// ---- Smith machine: the bar runs on two steel rods in front of thick uprights with their row of hooks; behind them a second
// pair of uprights with the plate storage. `z`: where the bar is, `off`: which side of it the uprights stand.
export function smithFrame(z, off = -0.12) {
  const x = 0.62, front = z + off, rear = z + off * 4.8, lean = z + off * 3.6;
  return [
    ...pair({ shape: "tube", radius: 0.016, length: 2.1, at: [x, 1.08, z], turn: 90, colour: "steel" }),
    ...post(x, front, 2.2, [0.08, 0.1]),
    ...Array.from({ length: 12 }, (_, i) => pair({ shape: "box", size: [0.03, 0.035, 0.05], at: [x, 0.32 + i * 0.15, z + off * 0.55], round: 0.008, colour: "alloy" })).flat(),
    ...pair(bar(0.042, [x, 0.05, rear], [x, 2.16, lean])),
    ...pair(bar(0.04, [x, 2.16, lean], [x, 2.18, front])),
    bar(0.04, [-x, 2.18, front], [x, 2.18, front]),
    bar(0.035, [-x, 2.0, z + off * 3.7], [x, 2.0, z + off * 3.7]),
    ...pair({ shape: "box", size: [0.09, 0.06, Math.abs(off) * 4.8 + 0.7], at: [x, 0.035, z + off * 1.9], round: 0.025, colour: "shell" }),
    ...pair({ shape: "box", size: [0.13, 0.03, 0.17], at: [x, 0.012, rear + Math.sign(off) * 0.08], round: 0.012, colour: "trim" }),
    ...pair({ shape: "box", size: [0.07, 0.1, 0.09], at: [x, 0.3, z], round: 0.02, colour: "trim" }), // the safety stops
    ...storedPlates(x, 0.5, z + off * 4.55), ...storedPlates(x, 0.98, z + off * 4.3, 0.12),
  ];
}

// ---- the seat and back of a seated press or fly: a padded seat on its adjuster and a long back pad on a post
export const pressPads = () => [
  cushion([0.38, 0.09, 0.38], [0, 0.445, -0.03], { round: 0.042, role: "seat" }),
  ...leaningPad({ sections: [[0.34, -0.4, 0.12], [0.3, 0.09, 0.4]], thick: 0.09, face: [0, 1.0, -0.175], pitch: 82, role: "back" }),
  { shape: "box", size: [0.1, 0.38, 0.11], at: [0, 0.22, -0.04], round: 0.03, colour: "shell" },
  bar(0.022, [0.05, 0.31, -0.04], [0.19, 0.27, 0.02], "trim"),
  bar(0.042, [0, 0.05, -0.36], [0, 1.34, -0.31]),
  bar(0.035, [0, 0.82, -0.32], [0, 0.82, -0.23]), bar(0.035, [0, 1.18, -0.31], [0, 1.18, -0.2]),
];

// Selectorized chest press: the arms rise from hubs at the floor, bowed outwards, with their handles turned in; the weight
// stack stands behind, in its own tower. `x`, `y`, `z`: the rest pose's hand; `one`: only one arm works.
export function selectPress({ x = 0.38, y = 0.9777, z = 0.5, pivot = 0.29 } = {}) {
  const on = { on: "lever", pivot: [0, pivot] }, out = x + 0.09;
  const arm = [
    { ...bar(0.034, [out, 0.07, pivot], [out + 0.09, 0.52, pivot - 0.05]), ...on },
    { ...bar(0.031, [out + 0.09, 0.52, pivot - 0.05], [out, y, z]), ...on },
    { ...bar(0.02, [x + 0.015, y, z], [out, y, z], "trim"), ...on },
    { ...bar(0.024, [x - 0.005, y, z], [x + 0.015, y, z], "alloy"), ...on },
  ];
  const hub = [bar(0.07, [out - 0.05, 0.08, pivot], [out + 0.05, 0.08, pivot], "alloy"), bar(0.03, [out + 0.05, 0.08, pivot], [out + 0.07, 0.08, pivot], "dark")];
  return [
    ...pressPads(),
    ...pair(arm[0]), ...pair(arm[1]), ...pair(arm[2]), ...pair(arm[3]),
    ...hub.flatMap(pair),
    ...pair(bar(0.045, [out, 0.05, -0.85], [out, 0.05, pivot + 0.14])),
    bar(0.045, [-out, 0.05, -0.36], [out, 0.05, -0.36]),
    ...pair({ shape: "box", size: [0.13, 0.03, 0.17], at: [out, 0.012, pivot + 0.14], round: 0.012, colour: "trim" }),
    ...weightStack({ at: [0, -0.75], width: 0.46, depth: 0.3, height: 1.55 }),
    bar(0.035, [0, 1.34, -0.31], [0, 1.45, -0.62]),
  ];
}

// The one-arm version of the press above: only the x > 0 arm has a handle that moves, the other rests.
export function selectPressOneArm(options = {}) {
  return selectPress(options).filter((part) => !(part.on === "lever" && part.ends[0][0] < 0));
}

// Plate-loaded Iso-Lateral press: a tall cage, the two arms hung from hubs at the top of it, plates stored on its sides.
// `pivot` [y, z]: where the arms turn (the levers themselves come from levers() in exercise-demos.js).
export function pressCage({ pivot: [py, pz] }) {
  const x = 0.7, back = Math.min(pz, 0) - 0.55, front = Math.max(pz + 0.25, 0.45);
  return [
    ...pair(bar(0.045, [x, 0.05, back], [x, py, back])),
    ...pair(bar(0.042, [x, 0.05, front], [x, py, pz])),
    ...pair(bar(0.042, [x, py, back], [x, py, pz])),
    ...pair(bar(0.032, [x, py * 0.45, back], [x, py - 0.04, pz])),
    bar(0.045, [-x, py, pz], [x, py, pz]),
    bar(0.04, [-x, py, back], [x, py, back]),
    bar(0.035, [-x, 0.62, back], [x, 0.62, back]),
    ...pair(bar(0.045, [x, 0.05, back - 0.15], [x, 0.05, front + 0.1])),
    bar(0.045, [-x, 0.05, back], [x, 0.05, back]),
    ...pair({ shape: "box", size: [0.14, 0.03, 0.18], at: [x, 0.012, front + 0.08], round: 0.012, colour: "trim" }),
    ...pair({ shape: "box", size: [0.14, 0.03, 0.18], at: [x, 0.012, back - 0.13], round: 0.012, colour: "trim" }),
    ...pair({ shape: "tube", radius: 0.07, length: 0.09, at: [0.62, py, pz], colour: "alloy" }),
    ...storedPlates(x, 0.42, back, 0.17), ...storedPlates(x, 0.92, back, 0.14),
  ];
}

// The flat, decline and incline pads of the plate-loaded presses.
export const inclinePressPads = () => [
  cushion([0.36, 0.09, 0.36], [0, 0.453, 0.05], { round: 0.042, role: "seat" }),
  cushion([0.32, 0.08, 0.94], [0, 0.867, -0.468], { pitch: 55, round: 0.038, role: "back" }),
  { shape: "box", size: [0.1, 0.4, 0.11], at: [0, 0.22, 0.05], round: 0.03, colour: "shell" },
  bar(0.045, [0, 0.06, -0.8], [0, 0.82, -0.56]),
  bar(0.045, [0, 0.05, -1.0], [0, 0.05, 0.12]),
];

// Pec deck and machine fly: one tall column behind the seat (`side` 1) or in front of a chest pad (-1), the weight stack in
// its foot, and a head on top that carries the two pivots over the shoulders. `z`: the column, `head` [y, z]: the pivots.
export function flyColumn({ z = -0.52, head = [1.99, -0.12] } = {}) {
  const [hy, hz] = head, away = Math.sign(z);
  return [
    ...weightStack({ at: [0, z], width: 0.34, depth: 0.22, height: 1.05 }),
    ...pair(bar(0.038, [0.13, 0.05, z], [0.13, hy + 0.02, z])),
    bar(0.038, [-0.13, hy + 0.02, z], [0.13, hy + 0.02, z]),
    { shape: "box", size: [0.24, 0.17, 0.05], at: [0, 1.38, z - away * 0.02], round: 0.02, colour: "dark" },
    bar(0.045, [0, hy + 0.02, z], [0, hy + 0.02, hz]),
    bar(0.035, [-0.25, hy, hz], [0.25, hy, hz]),
    ...pair({ shape: "tube", radius: 0.06, length: 0.07, at: [0.23, hy, hz], turn: 90, colour: "alloy" }),
    bar(0.04, [0, 0.95, z], [0, 0.05, z + away * 0.55]),
    { shape: "box", size: [0.7, 0.06, 0.1], at: [0, 0.035, z + away * 0.55], round: 0.025, colour: "shell" },
    ...pair({ shape: "box", size: [0.13, 0.03, 0.17], at: [0.31, 0.012, z + away * 0.55], round: 0.012, colour: "trim" }),
    bar(0.045, [0, 0.05, z + away * 0.55], [0, 0.05, z - away * 0.3]),
  ];
}

// The preacher desk that the curl and triceps demos lean on (the Hammer Strength seated arm curl): a thick sloped pad on two
// A-shaped legs, and the seat.
export function preacherDesk() {
  return [
    cushion([0.46, 0.07, 0.62], [0, 0.872, 0.15], { pitch: 48.6, round: 0.033, role: "pad" }),
    // the legs stand outside the knees and shins
    ...pair(bar(0.032, [0.38, 0.04, 0.68], [0.3, 0.76, 0.25])),
    ...pair(bar(0.028, [0.38, 0.04, -0.12], [0.31, 0.64, 0.31])),
    ...pair(bar(0.025, [0.31, 0.7, 0.29], [0.18, 0.79, 0.21])),
    ...pair({ shape: "box", size: [0.07, 0.06, 0.9], at: [0.38, 0.035, 0.27], round: 0.025, colour: "shell" }),
    bar(0.035, [-0.38, 0.05, -0.2], [0.38, 0.05, -0.2]),
    cushion([0.36, 0.08, 0.34], [0, 0.43, -0.06], { round: 0.038, role: "seat" }),
    { shape: "box", size: [0.1, 0.36, 0.11], at: [0, 0.21, -0.06], round: 0.03, colour: "shell" },
    bar(0.035, [0, 0.06, -0.06], [0, 0.05, -0.2]),
    ...[-0.16, 0.7].flatMap((end) => pair({ shape: "box", size: [0.14, 0.03, 0.14], at: [0.38, 0.012, end], round: 0.012, colour: "trim" })),
  ];
}
// What a curl or triceps machine adds to the desk: the legs that carry the arms' hubs (at the elbows), and for a
// selectorized one the weight stack beside it. `stack`: false for a plate-loaded one.
export function armMachine({ pivot: [y, z] = [0.817, 0.305], stack = true, side = -1 } = {}) {
  return [
    ...pair(bar(0.034, [0.38, 0.05, z + 0.3], [0.33, y, z])),
    ...pair(bar(0.03, [0.38, 0.05, z - 0.3], [0.33, y, z])),
    ...pair({ shape: "tube", radius: 0.075, length: 0.035, at: [0.32, y, z], colour: "alloy" }),
    // the stack stands on the side away from where the demo is watched from
    ...(stack ? [...weightStack({ at: [side * 0.7, z - 0.12], width: 0.28, depth: 0.42, height: 1.3 }), bar(0.04, [side * 0.38, 0.05, z - 0.12], [side * 0.56, 0.05, z - 0.12])] : []),
  ];
}

// Seated dip machine (Hammer Strength plate-loaded seated dip, Select assist): the arms turn on hubs low in front, on A-shaped
// side frames; a seat and a narrow back pad.
export function dipMachine({ pivot: [y, z] = [0.62, 0.95], stack = false } = {}) {
  const x = 0.42;
  return [
    cushion([0.38, 0.09, 0.36], [0, 0.535, -0.03], { round: 0.042, role: "seat" }),
    cushion([0.3, 0.8, 0.09], [0, 1.0, -0.21], { round: 0.04, role: "back" }),
    { shape: "box", size: [0.1, 0.46, 0.11], at: [0, 0.26, -0.03], round: 0.03, colour: "shell" },
    bar(0.042, [0, 0.05, -0.4], [0, 1.2, -0.3]),
    ...pair(bar(0.045, [x, 0.05, z + 0.2], [x, y, z])),
    ...pair(bar(0.045, [x, 0.05, z - 0.42], [x, y, z])),
    ...pair(bar(0.032, [x, 0.3, z - 0.24], [x, 0.3, z + 0.1])),
    bar(0.04, [-x, y, z], [x, y, z]),
    ...pair(bar(0.045, [x, 0.05, -0.4], [x, 0.05, z + 0.2])),
    bar(0.045, [-x, 0.05, -0.4], [x, 0.05, -0.4]),
    ...pair({ shape: "box", size: [0.14, 0.03, 0.18], at: [x, 0.012, z + 0.18], round: 0.012, colour: "trim" }),
    ...pair({ shape: "box", size: [0.14, 0.03, 0.18], at: [x, 0.012, -0.38], round: 0.012, colour: "trim" }),
    ...(stack ? weightStack({ at: [0, -0.68], width: 0.46, depth: 0.3, height: 1.5 }) : storedPlates(x, 0.4, -0.38)),
  ];
}

// Assisted dip and chin: two tall uprights with the weight stack between them, a top beam, two step plates, and the kneeling
// pad on its arm. `pad` [y, z]: the pad, which moves with what `on` names (`knees`: measured from between them); `top`: the height of the top beam; `dip`: the dip
// handles' height, if it has them.
export function assistTower({ pad: [py, pz], top = 2.3, dip, on = "pelvis" } = {}) {
  const x = 0.3, back = -0.92;
  return [
    ...pair(bar(0.042, [x, 0.05, back], [x, top, back])),
    bar(0.042, [-x, top, back], [x, top, back]),
    ...weightStack({ at: [0, back], width: 0.34, depth: 0.2, height: 1.1 }),
    ...pair(bar(0.012, [0.07, 1.1, back], [0.07, top, back], "steel")),
    cushion([0.34, 0.07, 0.36], [0, py, pz], { on, round: 0.033, role: "pad" }),
    { shape: "box", size: [0.09, 0.06, 0.62], at: [0, py - 0.065, (pz + back) / 2], on, round: 0.02, colour: "shell" },
    ...pair(bar(0.042, [x, 0.05, back], [x + 0.12, 0.05, 0.3])),
    ...pair(bar(0.032, [x + 0.12, 0.05, 0.1], [x + 0.12, 0.34, 0.1])),
    ...pair({ shape: "box", size: [0.2, 0.035, 0.16], at: [x + 0.13, 0.36, 0.1], round: 0.014, colour: "trim" }),
    bar(0.045, [-x, 0.05, back], [x, 0.05, back]),
    ...pair({ shape: "box", size: [0.14, 0.03, 0.18], at: [x + 0.12, 0.012, 0.3], round: 0.012, colour: "trim" }),
    ...(dip === undefined ? [] : [...pair(bar(0.034, [x, dip - 0.05, back], [x, dip - 0.05, -0.35])), ...pair(bar(0.022, [x, dip - 0.05, -0.35], [x, dip, -0.3]))]),
  ];
}

// The frame behind a seated crunch or back extension: the selector stack in its tower, on a base with the seat's post.
export function coreStack({ z = -0.78, seatZ = -0.02, front = 0.55, height = 1.5 } = {}) {
  return [
    ...weightStack({ at: [0, z], width: 0.46, depth: 0.3, height }),
    ...footFrame({ back: z - 0.05, front, across: 0.74, colour: "shell" }),
    bar(0.042, [0, 0.05, z], [0, 0.4, seatZ - 0.08]),
  ];
}

export { pair, cushion, roller, bar, storedPlates };

// ---- demos whose movement stays and whose machine is redrawn here (they are built in several batch files) ----
const moving = (demo) => demo.equipment.filter((part) => part.on !== undefined);
// A lever machine without its plates and their arm: the weight is in a stack instead.
const noPlates = (parts) => parts.filter((part) => part.role !== "weights");
const hubs = (demo) => demo.equipment.filter((part) => part.on === undefined && part.shape === "tube" && (part.colour === "alloy" || part.colour === "dark"));
// The pads of a demo, at their places, as real upholstery; rollers for its round ones.
const upholstered = (demo) => demo.equipment.flatMap((part) => {
  if (part.colour !== "pad") return [];
  if (part.shape === "tube") return roller({ radius: part.radius, length: part.length - 0.03, at: part.at });
  const { at, size, colour, shape, ...extra } = part;
  return [cushion(size, at, extra)];
});

export function redrawnMachines(demos) {
  const out = {};
  const redraw = (id, equipment) => { out[id] = { ...demos[id], equipment: equipment(demos[id]) }; };
  const levered = (demo) => demo.equipment.filter((part) => part.on === "lever" || part.on === "hand" || part.on === "hands" || part.on === "grip");

  // curls and triceps on the preacher desk: the machine's hubs and legs, and its stack or its plates
  for (const id of ["Machine_Preacher_Curls", "Machine_Bicep_Curl", "apogee-machine-reverse-preacher-curl", "apogee-machine-reverse-curl", "Machine_Triceps_Extension", "apogee-machine-hammer-preacher-curl"]) {
    redraw(id, (demo) => [...noPlates(levered(demo)), ...hubs(demo), ...preacherDesk(), ...armMachine({ side: demo.view.yaw < 0 ? -1 : 1 })]);
  }
  for (const id of ["apogee-plate-loaded-preacher-curl", "apogee-plate-loaded-bicep-curl", "apogee-plate-loaded-triceps-extension"]) {
    redraw(id, (demo) => [...levered(demo), ...hubs(demo), ...preacherDesk(), ...armMachine({ stack: false })]);
  }
  redraw("Dip_Machine", (demo) => [...noPlates(levered(demo)), ...hubs(demo), ...dipMachine({ stack: true })]);
  redraw("apogee-plate-loaded-seated-dip", (demo) => [...levered(demo), ...hubs(demo), ...dipMachine()]);

  // assisted dip and chin: the pad rides with the knees; the dip handles and the chin bar are the demo's own
  redraw("apogee-assisted-dip", (demo) => [...demo.equipment.filter((part) => part.colour === "steel"), ...assistTower({ pad: [-0.1, -0.12], on: "knees", top: 1.9, dip: 1.15 })]);
  redraw("apogee-assisted-chin-up-machine", (demo) => {
    const own = demo.equipment.filter((part) => part.shape === "straps" || part.colour === "steel");
    const rail = own.find((part) => part.shape === "tube"), [, y, z] = rail.at ?? rail.ends[0];
    return [...own, ...assistTower({ pad: [0.64, -0.1], top: y }), ...pair(bar(0.035, [0.6, y, -0.92], [0.6, y, z])), bar(0.035, [-0.6, y, -0.92], [0.6, y, -0.92])];
  });

  // abdominal crunch and back extension machines: the same pads, on the maker's frames
  for (const id of ["Ab_Crunch_Machine", "apogee-machine-crunch-chest-pad"]) {
    redraw(id, (demo) => [
      ...upholstered(demo), ...moving(demo).filter((part) => part.colour === "steel"),
      { shape: "box", size: [0.1, 0.34, 0.11], at: [0, 0.22, -0.02], round: 0.03, colour: "shell" },
      ...coreStack({ z: -0.8, front: 0.8 }), bar(0.042, [0, 0.05, -0.4], [0, 1.1, -0.36]),
      ...pair(bar(0.03, [0.2, 0.4, -0.02], [0.3, 0.05, 0.3])),
    ]);
  }
  for (const id of ["apogee-plate-loaded-ab-crunch", "apogee-ab-and-oblique-crunch-machine"]) {
    redraw(id, (demo) => [
      ...upholstered(demo), ...moving(demo).filter((part) => part.colour === "steel"),
      { shape: "box", size: [0.1, 0.34, 0.11], at: [0, 0.22, -0.02], round: 0.03, colour: "shell" },
      ...pair(bar(0.045, [0.46, 0.05, 0.3], [0.46, 1.05, -0.45])), ...pair(bar(0.045, [0.46, 0.05, -0.75], [0.46, 1.05, -0.45])),
      bar(0.045, [-0.46, 1.05, -0.45], [0.46, 1.05, -0.45]), bar(0.035, [-0.46, 0.3, -0.56], [0.46, 0.3, -0.56]),
      ...pair(bar(0.045, [0.46, 0.05, -0.75], [0.46, 0.05, 0.62])), bar(0.04, [-0.46, 0.05, -0.5], [0.46, 0.05, -0.5]),
      bar(0.035, [0, 0.05, -0.5], [0, 0.4, -0.08]), bar(0.03, [0, 0.33, -0.02], [0, 0.3, 0.5]), bar(0.022, [0, 0.3, 0.5], [0, 0.42, 0.5]),
      ...storedPlates(0.46, 0.62, -0.55, 0.17), ...pair({ shape: "tube", radius: 0.075, length: 0.05, at: [0.46, 1.05, -0.45], colour: "alloy" }),
      ...[0.62, -0.75].flatMap((z) => pair({ shape: "box", size: [0.14, 0.03, 0.14], at: [0.46, 0.012, z], round: 0.012, colour: "trim" })),
    ]);
  }
  redraw("apogee-machine-back-extension", (demo) => [
    // the pad behind the upper back sits on the skin, not in it
    ...upholstered(demo).map((part) => (part.on === "chest" ? { ...part, size: [0.34, 0.26, 0.1], at: [0, 1.1, -0.2] } : part)),
    // the arms that carry that pad down to the pivot at the hips
    ...pair({ ...bar(0.028, [0.25, 1.08, -0.22], [0.25, 0.62, -0.1]), on: "chest" }),
    ...pair({ ...bar(0.028, [0.25, 1.08, -0.22], [0.15, 1.08, -0.22]), on: "chest" }),
    { shape: "box", size: [0.1, 0.36, 0.11], at: [0, 0.22, -0.1], round: 0.03, colour: "shell" },
    ...coreStack({ z: -0.75, seatZ: -0.1, front: 0.7 }),
    bar(0.045, [0, 0.05, -0.55], [0, 1.0, -0.55]), ...pair({ shape: "tube", radius: 0.07, length: 0.05, at: [0.25, 0.6, -0.1], colour: "alloy" }),
    ...pair(bar(0.035, [0.25, 0.05, -0.1], [0.25, 0.6, -0.1])), bar(0.03, [-0.25, 0.05, -0.1], [0.25, 0.05, -0.1]),
    cushion([0.44, 0.05, 0.3], [0, 0.2, 0.55], { pitch: -30, round: 0.02, colour: "trim" }),
    bar(0.035, [0, 0.05, 0.62], [0, 0.2, 0.58]),
  ]);
  return out;
}
