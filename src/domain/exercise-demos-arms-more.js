// The 3D demos of the remaining curl, wrist curl and triceps exercises (John's batch 2026-12-22). Same format and rules as
// src/domain/exercise-demos.js (read its header first). Kept in a file of its own so that batches of demos do not collide.
// exercise-demos.js calls armsMoreDemos() with the equipment helpers that it defines (this file imports nothing from it, which
// would be a cycle) and adds what comes back to DEMOS.
//
// Form (researched once per movement, then applied to its variations; the findings are in DECISIONS.md):
// - Curls: elbows stay by the sides (or where the bench puts them), no swing, a full range, lowered slowly. Where the grip is only
//   a comfort choice (supinated or neutral) the steps say so.
// - A curl turns the forearm about the elbow only: forearm() below gives the hand's path as a circle about it.

import { preacherDesk } from "./machines-upper.js";
import { solvePose, add, sub, scale, unit, dot, LIMBS } from "./body-rig.js";
const sub3 = sub, dot3 = dot, cross3 = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];

const DEG = Math.PI / 180;
const spin = ([x, y, z], a) => [x, y * Math.cos(a * DEG) + z * Math.sin(a * DEG), z * Math.cos(a * DEG) - y * Math.sin(a * DEG)];
const reachAt = (elbow, x, a, reach = 0.37) => [x, elbow[1] + reach * Math.sin(a * DEG), elbow[2] + reach * Math.cos(a * DEG)];
// Where the middle of what a hand holds is from its wrist when the hand hangs (measured on the rig, palm forward): 0.008 along the bar, 0.027 towards the palm.
const gripFromWrist = (bar, palm) => [0.008 * bar[0] + 0.027 * palm[0], -0.102 + 0.008 * bar[1] + 0.027 * palm[1], 0.008 * bar[2] + 0.027 * palm[2]];
// The hand's rest, far and arc for a forearm that swings about `elbow` (as in exercise-demos-arms.js: `bar` and `palm` are
// given for a forearm that hangs straight down).
const forearm = ({ elbow, x, from, to, bar, palm, reach, wrist, farAt, barTo, palmTo }) => {
  const at = (a) => wrist === undefined ? reachAt(elbow, x, a, reach) : add(wrist, spin(gripFromWrist(bar, palm), a + 90));
  const centre = wrist ?? [x, elbow[1], elbow[2]];
  return {
    rest: { at: at(from), bar: spin(bar, from + 90), palm: spin(palm, from + 90) },
    far: { at: farAt ?? at(to), bar: spin(barTo ?? bar, to + 90), palm: spin(palmTo ?? palm, to + 90) },
    arc: wrist === undefined ? centre : [at(from)[0], wrist[1], wrist[2]],
    roll: to - from,
  };
};
// The same for an overhead triceps extension with the elbows out to the sides, as people do it (John's recording, 2026-12-22): at the bottom the
// upper arm points along `low` from the shoulder with the elbow bent to 62 degrees (about as far as an arm with some muscle on it goes), at the
// top along `high` and all but straight. `x`, `xUp`: how far from the middle the wrist is, bottom and top.
export const overheadHand = ({ shoulder, x, xUp = x, low = [0.25, 1, 0.2], high = [0.06, 1, 0.12], bend = 62, straight = 164, bar, palm }) => {
  const reach = (direction, wide, angle) => {
    const arm = unit(direction), elbow = add(shoulder, scale(arm, LIMBS.arm)), across = Math.max(-0.95, Math.min(0.95, (wide - elbow[0]) / LIMBS.fore));
    // The forearm `f`: f[0] is `across`, its angle with the way back to the shoulder is `angle`; of the two answers the one behind.
    const need = -Math.cos(angle * DEG) - across * arm[0], size = Math.hypot(arm[1], arm[2]), rest = Math.sqrt(1 - across * across);
    const turn = Math.atan2(arm[1], arm[2]) + Math.acos(Math.max(-1, Math.min(1, need / (size * rest))));
    return { elbow, wrist: add(elbow, scale([across, rest * Math.sin(turn), rest * Math.cos(turn)], LIMBS.fore)), turn: turn / DEG };
  };
  const down = reach(low, x, bend), up = reach(high, xUp, straight);
  const middle = scale(add(down.elbow, up.elbow), 0.5);
  const grip = add(add(scale(bar, 0.008), scale(palm, 0.027)), scale(cross3(bar, palm), 0.102)); // as gripFromWrist, for a hand held any way
  const hold = ({ wrist, turn }) => ({ at: add(wrist, spin(grip, turn + 90)), bar: spin(bar, turn + 90), palm: spin(palm, turn + 90) });
  return { rest: hold(down), far: hold(up), arc: [(x + xUp) / 2, middle[1], middle[2]], roll: up.turn - down.turn, from: down.turn, poles: [low, high] };
};
// Both hands on one dumbbell or kettlebell, which hangs under them: the arms lean back a little, so that it passes behind the head and ends above it.
export const BOTH_HANDS = { low: [0.17, 1, -0.2], high: [0.04, 1, -0.25] };
const shoulderOf = (body) => solvePose({ elbow: [0, -1, 0], foot: { at: [0.13, 0.105, 0] }, knee: [0, 0, 1], ...body, hand: { at: [0.3, 1, 0.1], bar: [1, 0, 0], palm: [0, 0, 1] } }).bones["armSwing.l"].to;
const elbowOf = (body, direction) => add(shoulderOf(body), scale(unit(direction), LIMBS.arm));

const GRIPS = {
  sup: { bar: [1, 0, 0], palm: [0, 0, 1] }, // palms forward (up, when the forearm is level)
  ham: { bar: [0, 0, 1], palm: [-1, 0, 0] }, // palms facing each other
  rev: { bar: [-1, 0, 0], palm: [0, 0, -1] }, // palms back
};
const NO_SWING = "Don't swing or lean back to get the weight up. If you have to, it's too heavy.";
const rep = (text) => [text];
void rep;

export const armsMoreDemos = ({ dumbbell, both, tower, inclineBench, smithRails, levers, arms }) => {
  void smithRails;
  const STAND = { pelvis: { at: [0, 1.018, -0.03], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0, foot: { at: [0.13, 0.105, -0.052], turn: 8 }, knee: [0, 0, 1] };
  const CURL_STAND = { stance: "standing", rides: true, effort: { pelvis: { at: [0, -0.012, 0.022], pitch: -1 }, chest: -1, neck: 3, head: 3, shrug: 4, protract: 3 }, time: { out: 1.3, back: 2.0 }, sway: { pelvis: { at: [0, -0.004, 0.006] }, chest: -1.5, neck: 1 } };
  const kettlebell = [{ shape: "kettlebell", on: "hand", colour: "iron" }];
  const oneHand = (parts) => parts.map((part) => ({ ...part, only: "l" }));

  // ---- Equipment for a standing curl ----
  const barbell = (grip = 0) => [
    { shape: "tube", radius: 0.015 + grip, length: 2.1, on: "hands", colour: "steel" },
    ...both({ shape: "tube", radius: 0.14, length: 0.05, at: [0.78, 0, 0], on: "hands", colour: "iron" }),
  ];
  // An EZ bar as one rigid piece that turns with the hands (on: "grip"); as in exercise-demos-arms.js. `bare`: no plates (on a cable).
  const ezBar = ({ x, y, z, angle = 25, roll = 0, over = false, bare = false }) => {
    const along = spin([over ? -Math.cos(angle * DEG) : Math.cos(angle * DEG), 0, Math.sin(angle * DEG)], roll), h = over ? -0.1 : 0.1;
    const at = (t, side = 1) => [side * (x + t * along[0]), y + t * along[1], z + t * along[2]];
    const out = (side, to = 0.6) => [side * to, at(h)[1], at(h)[2]];
    const piece = (ends, radius = 0.014, colour = "steel") => ({ shape: "tube", radius, ends, on: "grip", colour });
    return [
      ...[1, -1].flatMap((side) => bare ? [piece([at(-h, side), at(h, side)]), piece([at(h, side), out(side, x + 0.12)])] : [piece([at(-h, side), at(h, side)]), piece([at(h, side), out(side)]),
        piece([out(side, 0.56), out(side, 0.7)], 0.026), piece([out(side, 0.6), out(side, 0.65)], 0.13, "iron")]),
      piece([at(-h, 1), at(-h, -1)]),
    ];
  };
  const lowCable = (z = 0.7, side) => ({ shape: "cable", radius: 0.006, from: [side === undefined ? 0 : side * 0.3, 0.18, z], on: "hands", ...(side === undefined ? {} : { side }), colour: "steel" });
  const FRONT_TOWER = tower({ z: 1.06, height: 2.3, pulley: 0.18, reach: 0.36 });
  // A band from under the feet to the hands (one per hand)
  const band = (sides = [1, -1]) => sides.map((side) => ({ shape: "cable", radius: 0.011, from: [side * 0.13, 0.03, -0.04], side, on: "hands", colour: "strap" }));

  // ---- Standing curls ----
  // spec: grip ("sup" | "ham" | "rev"), x (where the hand is), flare (the upper arm's x direction: 0.3 is the usual hang),
  // equipment, one (one arm), steps, cross (the hand ends over the opposite chest), ez (the EZ bar's angle matters)
  const standing = ({ grip, x = 0.3, flare = 0.3, equipment, one = false, steps, from = -80, to = 52, view, cross = false, body = {}, reach, ez = false, zdir = -0.04 }) => {
    const [c, n] = [Math.cos(25 * DEG), Math.sin(25 * DEG)];
    const g = ez ? (grip === "rev" ? { bar: [-c, 0, n], palm: [-n, 0, -c] } : { bar: [c, 0, n], palm: [-n, 0, c] }) : GRIPS[grip];
    const elbow = flare === 0.3 && x === 0.3 && zdir === -0.04 && !body.pelvis ? [0.3, 1.215, -0.04] : elbowOf({ ...STAND, ...body }, [flare, -1, zdir]);
    const hand = forearm({ elbow: [x, elbow[1], elbow[2]], x, from, to, bar: g.bar, palm: g.palm, reach,
      ...(cross ? { farAt: [0.12, elbow[1] + 0.3, elbow[2] + 0.2] } : {}) });
    const rest = { ...STAND, ...body, hand: hand.rest, elbow: [0.3, -1, -0.2] };
    if (one) rest.other = { hand: { at: [0.3, 0.85, -0.01], bar: g.bar, palm: g.palm, free: true }, elbow: [0.3, -1, -0.2], grip: 0.3 };
    return {
      rest, far: { hand: hand.far }, arc: { hand: hand.arc }, roll: hand.roll,
      ...CURL_STAND,
      view: view ?? { yaw: -35, tilt: 8, centre: [0, 1.0, 0.05], width: one ? 1.7 : 2.0, height: 2.2 },
      equipment: typeof equipment === "function" ? equipment(hand, from) : equipment,
      steps,
    };
  };
  const DB = (one) => (one ? oneHand(dumbbell) : dumbbell);
  const GRIP_TEXT = { sup: "palms facing forward", ham: "palms facing each other, as if holding a hammer", rev: "palms facing back" };
  const UP_TEXT = { sup: "palms facing up", ham: "palms facing each other", rev: "palms facing down" };
  const still = "Keep your elbows next to your sides and your upper arms still.";
  const lowerDb = "Lower them under control until your arms are straight again. Don't cut the bottom short: that half of the curl matters most.";
  const lowerBar = "Lower it under control until your arms are straight again. Don't cut the bottom short.";
  const wristStraight = "Keep your wrists straight: don't let them bend back. Your forearms and the muscle on top of them do much of the work, so use a lighter weight than for a normal curl.";
  const tall = (what, tail) => `Stand tall with ${what}, arms straight ${tail}.`;

  const out = {};
  const add1 = (id, demo) => { out[id] = demo; };

  // ---- Dumbbell and kettlebell curls, standing ----
  const dbCurl = (grip, { one = false, extra = [], tail } = {}) => standing({ grip, one, equipment: DB(one), steps: [
    tall(one ? "a dumbbell in one hand" : "a dumbbell in each hand", `at your sides and ${GRIP_TEXT[grip]}`),
    still,
    grip === "rev" ? "Curl the dumbbells up until your forearms are close to your shoulders. " + wristStraight : `Curl the ${one ? "dumbbell" : "dumbbells"} up until your ${one ? "forearm is" : "forearms are"} close to your ${one ? "shoulder" : "shoulders"}${grip === "ham" ? ", keeping your palms facing each other all the way" : ", and squeeze your biceps"}.`,
    one ? lowerDb.replace("them", "it") : lowerDb, ...extra,
    ...(tail ?? [NO_SWING]),
  ] });
  add1("Standing_Dumbbell_Reverse_Curl", dbCurl("rev"));
  add1("apogee-one-arm-hammer-curl", dbCurl("ham", { one: true }));
  add1("Alternate_Hammer_Curl", dbCurl("ham", { one: true, tail: ["Curl one arm at a time: when it is back down, curl the other. Each arm gets its own full repetition.", NO_SWING] }));
  add1("Dumbbell_Alternate_Bicep_Curl", dbCurl("sup", { one: true, tail: ["Curl one arm at a time: when it is back down, curl the other. Each arm gets its own full repetition.", NO_SWING] }));
  add1("apogee-kettlebell-curl", standing({ grip: "sup", equipment: kettlebell, steps: [
    tall("a kettlebell in each hand, held by the handle", `at your sides and ${GRIP_TEXT.sup}`), still,
    "Curl the kettlebells up until your forearms are close to your shoulders, and squeeze your biceps. The weight hangs below the handle, so your wrists have to work to keep it level.",
    lowerDb, NO_SWING] }));
  add1("apogee-kettlebell-hammer-curl", standing({ grip: "ham", equipment: kettlebell, steps: [
    tall("a kettlebell in each hand, held by the handle", `at your sides and ${GRIP_TEXT.ham}`), still,
    "Curl the kettlebells up until your forearms are close to your shoulders, keeping your palms facing each other all the way.",
    lowerDb, NO_SWING] }));
  // Wide: the elbows are a little out from the sides, which is the "inner" biceps curl of the library
  const wide = (equipment, steps) => standing({ grip: "sup", flare: 0.5, x: elbowOf(STAND, [0.5, -1, -0.04])[0], equipment, steps, view: { yaw: -35, tilt: 8, centre: [0, 1.0, 0.05], width: 2.3, height: 2.2 } });
  const wideSteps = (what) => [tall(what, `and a little away from your sides, palms facing forward`),
    "Keep your elbows where they are, a little out from your sides, and your upper arms still.",
    "Curl up until your forearms are close to your shoulders, and squeeze your biceps.", lowerDb, NO_SWING];
  add1("Standing_Inner-Biceps_Curl", wide(DB(false), wideSteps("a dumbbell in each hand")));
  // A hand that ends over the opposite pec
  add1("Cross_Body_Hammer_Curl", standing({ grip: "ham", one: true, cross: true, equipment: DB(true), steps: [
    tall("a dumbbell in one hand", "at your sides and your palm facing in"), still,
    "Curl the dumbbell up and across your body towards the opposite shoulder, keeping your upper arm still. Your palm keeps facing in.",
    "Lower it back down the same way until your arm is straight. Do all the reps on one arm, then change.", NO_SWING] }));
  add1("apogee-supinating-dumbbell-curl", (() => {
    const base = standing({ grip: "ham", equipment: DB(false), steps: [] });
    const g = forearm({ elbow: [0.3, 1.215, -0.04], x: 0.3, from: -80, to: 52, bar: GRIPS.ham.bar, palm: GRIPS.ham.palm, barTo: GRIPS.sup.bar, palmTo: GRIPS.sup.palm });
    return { ...base, rest: { ...base.rest, hand: g.rest }, far: { hand: g.far }, steps: [
      tall("a dumbbell in each hand", `at your sides and ${GRIP_TEXT.ham}`), still,
      "As you curl the dumbbells up, turn your palms to face the ceiling, so that they end palms up at the top.",
      "Squeeze your biceps at the top, then lower under control, turning your palms back to face each other as your arms straighten.", NO_SWING] };
  })());

  // ---- Barbell and EZ-bar curls, standing ----
  const barCurl = ({ x, grip = "sup", steps, plain = 0 }) => standing({ grip, x, flare: 0.3, equipment: barbell(plain), steps, view: { yaw: -35, tilt: 8, centre: [0, 1.0, 0.05], width: x > 0.3 ? 2.0 : 1.7, height: 2.2 } });
  const barSteps = (grip, wording, last = []) => [tall("a barbell", `in front of your thighs, ${wording}`), still,
    "Curl the bar up until your forearms are close to your shoulders, and squeeze your biceps.", lowerBar, ...last, NO_SWING];
  add1("Close-Grip_Standing_Barbell_Curl", barCurl({ x: 0.15, steps: barSteps("sup", "hands about 15 cm apart, palms facing forward") }));
  add1("Wide-Grip_Standing_Barbell_Curl", barCurl({ x: 0.38, steps: barSteps("sup", "hands wider than your shoulders, palms facing forward", ["A wider grip shifts some of the work to the inner part of the biceps. Stop widening when your wrists start to hurt."]) }));
  add1("apogee-fat-grip-barbell-curl", barCurl({ x: 0.26, plain: 0.02, steps: barSteps("sup", "palms facing forward, about shoulder width apart", ["The thick bar makes your grip and forearms work harder. Use a lighter weight than for a normal curl."]) }));

  // ---- EZ-bar curls, standing ----
  const ezEquip = (x, over, bare) => (hand, from) => ezBar({ x, y: hand.rest.at[1], z: hand.rest.at[2], roll: from + 90, over, bare });
  const ezCurl = ({ x, grip = "sup", steps, bare = false, extra = [], view }) => standing({ grip, x, flare: x < 0.2 ? 0.3 : 0.45, ez: true, equipment: (hand, from) => [...ezEquip(x, grip === "rev", bare)(hand, from), ...extra],
    steps, view: view ?? { yaw: -35, tilt: 8, centre: [0, 1.0, 0.05], width: bare ? 2.0 : 2.0, height: 2.2 } });
  const ezSteps = (tail, lead = "Stand tall holding an EZ bar by its angled grips") => [`${lead}, arms straight in front of your thighs. ${tail}`, still,
    "Curl the bar up until your forearms are close to your shoulders, and squeeze your biceps.", lowerBar, NO_SWING];
  add1("Close-Grip_EZ_Bar_Curl", ezCurl({ x: 0.11, steps: ezSteps("Hold the inner grips, so that your hands are close together.") }));
  add1("apogee-wide-grip-ez-bar-curl", ezCurl({ x: 0.26, steps: ezSteps("Hold the outer grips, so that your hands are wider than your shoulders.") }));
  add1("apogee-reverse-ez-bar-curl", ezCurl({ x: 0.16, grip: "rev", steps: [ezSteps("Your palms face down.")[0], still,
    "Curl the bar up until your forearms are close to your shoulders. " + wristStraight, lowerBar, "Use a lighter weight than for a normal curl. " + NO_SWING] }));
  const cableTower = [...FRONT_TOWER];
  const cableEz = (x, grip, steps) => ezCurl({ x, grip, bare: true, extra: [lowCable(), ...cableTower], steps });
  add1("apogee-cable-curl-ez-bar", cableEz(0.16, "sup", ["Stand facing a low cable, about a step back, holding a short EZ bar by its angled grips, palms facing forward and a little inwards.", still,
    "Curl the bar up until your forearms are close to your shoulders, and squeeze your biceps.",
    "Lower it under control until your arms are straight. The cable keeps pulling at the bottom, where a dumbbell stops pulling, so don't rush that part.", NO_SWING]));
  add1("apogee-reverse-cable-curl-ez-bar", cableEz(0.16, "rev", ["Stand facing a low cable, about a step back, holding a short EZ bar by its angled grips with your palms facing down.", still,
    "Curl the bar up until your forearms are close to your shoulders. " + wristStraight, lowerBar, NO_SWING]));

  // ---- Cable curls, standing ----
  const bar = { shape: "tube", radius: 0.014, length: 0.5, on: "hands", colour: "steel" };
  const handle = { shape: "tube", radius: 0.016, length: 0.16, on: "hand", colour: "steel" };
  const rope = { shape: "tube", radius: 0.02, length: 0.2, on: "hand", colour: "pad", rope: true };
  const cableCurl = ({ grip, one = false, parts, cross = false, steps }) => standing({ grip, one, cross, equipment: [...(one ? oneHand(parts) : parts), one ? lowCable(0.7, 1) : lowCable(), ...cableTower],
    steps, view: { yaw: -35, tilt: 8, centre: [0, 0.9, 0.3], width: 2.2, height: 2.2 } });
  const cableDown = "Lower it under control until your arms are straight. The cable keeps pulling at the bottom, where a dumbbell stops pulling, so don't rush that part.";
  const lowCableLead = (what, grip) => `Stand facing a low cable, about a step back, with your feet hip width apart. Hold ${what}, ${grip}.`;
  add1("Standing_One-Arm_Cable_Curl", cableCurl({ grip: "sup", one: true, parts: [handle], steps: [lowCableLead("the handle in one hand", "palm facing forward"), still,
    "Curl the handle up until your forearm is close to your shoulder, and squeeze your biceps.", cableDown, NO_SWING] }));
  add1("apogee-one-arm-cable-hammer-curl", cableCurl({ grip: "ham", one: true, parts: [handle], steps: [lowCableLead("the handle in one hand", "palm facing in"), still,
    "Curl the handle up until your forearm is close to your shoulder, keeping your palm facing in all the way.", cableDown, NO_SWING] }));
  add1("apogee-one-arm-reverse-cable-curl", cableCurl({ grip: "rev", one: true, parts: [handle], steps: [lowCableLead("the handle in one hand", "palm facing down"), still,
    "Curl the handle up until your forearm is close to your shoulder. " + wristStraight, cableDown, NO_SWING] }));
  add1("apogee-cross-body-cable-curl", cableCurl({ grip: "ham", one: true, cross: true, parts: [handle], steps: [lowCableLead("the handle in one hand", "palm facing in"), still,
    "Curl the handle up and across your body towards the opposite shoulder, keeping your upper arm still.", "Lower it back down the same way until your arm is straight. Do all the reps on one arm, then change.", NO_SWING] }));
  add1("Reverse_Cable_Curl", cableCurl({ grip: "rev", parts: [bar], steps: [lowCableLead("a bar", "palms facing down, about shoulder width apart"), still,
    "Curl the bar up until your forearms are close to your shoulders. " + wristStraight, cableDown, NO_SWING] }));
  add1("apogee-cable-curl-rope-supinated", cableCurl({ grip: "sup", parts: [{ ...rope }], steps: [lowCableLead("the ends of a rope", "palms facing up"), still,
    "Curl the rope up until your forearms are close to your shoulders, and squeeze your biceps. At the top, pull the ends of the rope apart a little.", cableDown, NO_SWING] }));
  // Bands: from under the feet to the hands
  const bandCurl = (grip, parts, steps) => standing({ grip, equipment: [...parts, ...band()], steps });
  add1("apogee-band-bicep-curl", bandCurl("sup", DB(false).slice(0, 1).map((p) => ({ ...p, length: 0.12 })), [
    "Stand on the middle of a resistance band with your feet hip width apart, and hold an end in each hand with your palms facing forward.", still,
    "Curl your hands up until your forearms are close to your shoulders, and squeeze your biceps. The band pulls harder the higher you go, so the top is the hardest part.",
    "Lower under control until your arms are straight again.", NO_SWING]));
  add1("apogee-band-hammer-curl", bandCurl("ham", DB(false).slice(0, 1).map((p) => ({ ...p, length: 0.12 })), [
    "Stand on the middle of a resistance band with your feet hip width apart, and hold an end in each hand with your palms facing each other.", still,
    "Curl your hands up until your forearms are close to your shoulders, keeping your palms facing each other all the way.",
    "Lower under control until your arms are straight again.", NO_SWING]));
  // ---- Seated curls: on a flat bench, upper arms by the sides ----
  const SEAT = { pelvis: { at: [0, 0.6, 0], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0, foot: { at: [0.17, 0.105, 0.42], turn: 10 }, knee: [0.15, 1, 0.4] };
  const SEAT_BENCH = [
    { shape: "box", size: [0.36, 0.07, 0.36], at: [0, 0.455, -0.03], colour: "pad" },
    { shape: "box", size: [0.07, 0.42, 0.07], at: [0, 0.21, -0.03], colour: "frame" },
    { shape: "box", size: [0.5, 0.05, 0.07], at: [0, 0.025, -0.03], colour: "frame" },
  ];
  const seated = ({ grip, x = 0.3, flare = 0.3, equipment, one = false, steps, from = -85, to = 55, ez = false, over = false }) => {
    const [c, n] = [Math.cos(25 * DEG), Math.sin(25 * DEG)];
    const g = ez ? (over ? { bar: [-c, 0, n], palm: [-n, 0, -c] } : { bar: [c, 0, n], palm: [-n, 0, c] }) : GRIPS[grip];
    const e = elbowOf(SEAT, [flare, -1, -0.04]);
    const hand = forearm({ elbow: [x, e[1], e[2]], x, from, to, bar: g.bar, palm: g.palm });
    const rest = { ...SEAT, hand: hand.rest, elbow: [0.3, -1, -0.2] };
    if (one) rest.other = { hand: { at: [0.28, 0.62, 0.0], bar: g.bar, palm: g.palm, free: true }, elbow: [0.3, -1, -0.2], grip: 0.3 };
    return { rest, far: { hand: hand.far }, arc: { hand: hand.arc }, roll: hand.roll, stance: "seated", rides: true,
      effort: { chest: -1, neck: 2, head: 2, shrug: 3 }, time: { out: 1.3, back: 2.0 },
      view: { yaw: -40, tilt: 10, centre: [0, 0.85, 0.1], width: 2.0, height: 2.0 },
      equipment: [...(typeof equipment === "function" ? equipment(hand, from) : equipment), ...SEAT_BENCH], steps };
  };
  const seatedLead = (what, grip) => `Sit upright on a bench with your feet flat on the floor, holding ${what}, arms hanging at your sides ${grip}.`;
  add1("Seated_Dumbbell_Curl", seated({ grip: "sup", equipment: DB(false), steps: [seatedLead("a dumbbell in each hand", "and your palms facing forward"), "Keep your back upright and your upper arms still: sitting takes away the leg drive, so you can't swing.",
    "Curl the dumbbells up until your forearms are close to your shoulders, and squeeze your biceps.", lowerDb, "Use lighter dumbbells than for a standing curl: nothing else helps you lift them."] }));
  add1("apogee-seated-hammer-curl", seated({ grip: "ham", equipment: DB(false), steps: [seatedLead("a dumbbell in each hand", "and your palms facing each other"), "Keep your back upright and your upper arms still: sitting takes away the leg drive, so you can't swing.",
    "Curl the dumbbells up until your forearms are close to your shoulders, keeping your palms facing each other all the way.", lowerDb, NO_SWING] }));
  add1("Seated_Dumbbell_Inner_Biceps_Curl", seated({ grip: "sup", flare: 0.5, x: elbowOf(SEAT, [0.5, -1, -0.04])[0], equipment: DB(false), steps: [seatedLead("a dumbbell in each hand", "a little away from your sides and your palms facing forward"), "Keep your back upright, your elbows a little out from your sides and your upper arms still.",
    "Curl the dumbbells up until your forearms are close to your shoulders, and squeeze your biceps.", lowerDb, NO_SWING] }));
  add1("apogee-seated-barbell-curl", seated({ grip: "sup", x: 0.26, from: -40, equipment: [...barbell()], steps: [seatedLead("a barbell", "and your palms facing forward, hands shoulder width apart"), "Keep your back upright and your upper arms still. At the bottom the bar can rest on your thighs.",
    "Curl the bar up until your forearms are close to your shoulders, and squeeze your biceps.", lowerBar, NO_SWING] }));
  add1("apogee-seated-ez-bar-curl", seated({ grip: "sup", x: 0.16, ez: true, from: -40, equipment: (hand, from) => ezBar({ x: 0.16, y: hand.rest.at[1], z: hand.rest.at[2], roll: from + 90 }), steps: [seatedLead("an EZ bar by its angled grips", "and your palms facing forward and a little inwards"), "Keep your back upright and your upper arms still. At the bottom the bar can rest on your thighs.",
    "Curl the bar up until your forearms are close to your shoulders, and squeeze your biceps.", lowerBar, NO_SWING] }));
  add1("apogee-seated-cable-curl", seated({ grip: "sup", x: 0.26, from: -50, equipment: [bar, lowCable(0.95), ...tower({ z: 1.3, height: 2.3, pulley: 0.18, reach: 0.36 })], steps: [
    seatedLead("a bar attached to a low cable in front of you", "and your palms facing forward"), "Keep your back upright and your upper arms still.",
    "Curl the bar up until your forearms are close to your shoulders, and squeeze your biceps.", cableDown, NO_SWING] }));
  // Wall curl: the back, hips and head against a wall, which takes away the lean
  const WALL = [{ shape: "box", size: [1.4, 2.2, 0.06], at: [0, 1.1, -0.31], colour: "frame" }];
  add1("apogee-wall-curl", standing({ grip: "sup", equipment: [...DB(false), ...WALL], body: { pelvis: { at: [0, 1.018, -0.12], pitch: 0 } }, steps: [
    "Stand with your back, hips and head against a wall, with your feet a short step in front of it, a dumbbell in each hand and your palms facing forward.", "Keep your elbows next to your sides and your upper arms still.",
    "Curl the dumbbells up until your forearms are close to your shoulders, and squeeze your biceps. Your back stays on the wall: if it leaves it, the weight is too heavy.", lowerDb,
    "The wall takes away the lean, so use lighter dumbbells than for a standing curl."] }));
  // ---- Incline and recline curls: lying back on an inclined bench, the arms hang behind the line of the chest ----
  const lyingBody = (pitch, y) => ({ pelvis: { at: [0, y, pitch === -40 ? -0.0074 : 0.02], pitch }, spine: 0, chest: 0, neck: 8, head: 3, shrug: -4, protract: -8, foot: { at: [0.23, 0.105, 0.4], turn: 14 }, knee: [0.25, 1, 0.3] });
  const inclineCurl = ({ grip, angle = 50, equipment, one = false, steps, x = 0.3, ez = false, over = false, flare, from = -88, to = 58 }) => {
    const [c, n] = [Math.cos(25 * DEG), Math.sin(25 * DEG)];
    const g = ez ? (over ? { bar: [-c, 0, n], palm: [-n, 0, -c] } : { bar: [c, 0, n], palm: [-n, 0, c] }) : GRIPS[grip];
    const elbow = angle === 50 ? [x, 0.64, -0.363] : [x, 0.69, -0.29];
    if (flare !== undefined) elbow[0] = x;
    const hand = forearm({ elbow, x, from, to, bar: g.bar, palm: g.palm });
    const body = angle === 50 ? { ...lyingBody(-40, 0.6085), neck: 8, head: 3 } : { pelvis: { at: [0, 0.6, 0.02], pitch: -30 }, spine: 0, chest: 0, neck: 6, head: 3, shrug: -3, protract: -6, foot: { at: [0.23, 0.105, 0.4], turn: 14 }, knee: [0.25, 1, 0.3] };
    const rest = { ...body, hand: hand.rest, elbow: [0.3, -1, -0.2] };
    if (one) rest.other = { hand: { at: [0.3, elbow[1] - 0.37, elbow[2]], bar: g.bar, palm: g.palm, free: true }, elbow: [0.3, -1, -0.2], grip: 0.3 };
    return { rest, far: { hand: hand.far }, arc: { hand: hand.arc }, roll: hand.roll, stance: "lying", rides: true,
      effort: { chest: -1, neck: 2, head: 2, shrug: 2 }, time: { out: 1.4, back: 2.0 },
      view: { yaw: -80, tilt: 10, centre: [0, 0.75, -0.12], width: 2.0, height: 1.9 },
      equipment: [...(typeof equipment === "function" ? equipment(hand, from) : equipment), ...inclineBench(angle)], steps };
  };
  const inclineLead = (angle, what, grip) => `Set a bench to about ${angle} degrees and sit back on it with your feet flat on the floor, holding ${what}. Let your arms hang straight down behind the line of your chest${grip}.`;
  const inclineTail = ["Curl up without moving your elbows forward. Your upper arms stay where they are.", "Squeeze your biceps at the top, then lower under control until your arms are straight again. The stretch at the bottom is the point of this exercise.", "Use lighter dumbbells than for a standing curl."];
  add1("Incline_Hammer_Curls", inclineCurl({ grip: "ham", equipment: DB(false), steps: [inclineLead("45 to 60", "a dumbbell in each hand", ", palms facing each other"), ...inclineTail.slice(0, 1), "Keep your palms facing each other all the way up.", ...inclineTail.slice(1)] }));
  add1("Flexor_Incline_Dumbbell_Curls", inclineCurl({ grip: "sup", equipment: DB(false), steps: [inclineLead("45 to 60", "a dumbbell in each hand", ", palms facing forward and turned a little outwards"), ...inclineTail] }));
  add1("Incline_Inner_Biceps_Curl", inclineCurl({ grip: "sup", x: 0.34, equipment: DB(false), steps: [inclineLead("45 to 60", "a dumbbell in each hand", ", a little wider than your shoulders with your palms facing forward"), ...inclineTail] }));
  add1("apogee-one-arm-incline-dumbbell-curl", inclineCurl({ grip: "sup", one: true, equipment: DB(true), steps: [inclineLead("45 to 60", "a dumbbell in one hand", ", palm facing forward"), ...inclineTail, "Finish all the reps on one arm, then change."] }));
  add1("apogee-incline-reverse-curl", inclineCurl({ grip: "rev", equipment: DB(false), steps: [inclineLead("45 to 60", "a dumbbell in each hand", ", palms facing back"), "Curl up without moving your elbows forward, and keep your wrists straight: don't let them bend back. " + "Your forearms do much of the work.", "Lower under control until your arms are straight again. Use light dumbbells."] }));
  add1("Alternate_Incline_Dumbbell_Curl", inclineCurl({ grip: "sup", one: true, equipment: DB(true), steps: [inclineLead("45 to 60", "a dumbbell in each hand", ", palms facing forward"), "Curl one arm at a time: when it is back down, curl the other. Your upper arms stay where they are.", "Squeeze your biceps at the top, then lower under control until your arm is straight again. The stretch at the bottom is the point of this exercise.", "Use lighter dumbbells than for a standing curl."] }));
  // Recline (60 degrees)
  const recline = (id, o) => add1(id, inclineCurl({ angle: 60, ...o }));
  recline("apogee-recline-hammer-curl", { grip: "ham", equipment: DB(false), steps: [inclineLead("60", "a dumbbell in each hand", ", palms facing each other"), "Curl up without moving your elbows forward, keeping your palms facing each other.", "Squeeze your biceps at the top, then lower under control until your arms are straight again.", "Use lighter dumbbells than for a standing curl."] });
  recline("apogee-one-arm-recline-dumbbell-curl", { grip: "sup", one: true, equipment: DB(true), steps: [inclineLead("60", "a dumbbell in one hand", ", palm facing forward"), ...inclineTail, "Finish all the reps on one arm, then change."] });
  recline("apogee-recline-ez-bar-curl", { grip: "sup", ez: true, x: 0.16, equipment: (hand, from) => ezBar({ x: 0.16, y: hand.rest.at[1], z: hand.rest.at[2], roll: from + 90 }), steps: [inclineLead("60", "an EZ bar by its angled grips", ", palms facing forward and a little inwards"), ...inclineTail.map((t) => t.replace("dumbbells", "weight"))] });
  // Standing behind an incline bench, the back of the upper arm on its pad, as on a preacher bench
  add1("Standing_One-Arm_Dumbbell_Curl_Over_Incline_Bench", (() => {
    const hand = forearm({ elbow: [0.24, 1.25, 0.21], x: 0.24, from: -40, to: 78, bar: GRIPS.sup.bar, palm: GRIPS.sup.palm });
    const leg = (z, turn) => ({ foot: { at: [0.15, 0.105, z], turn }, knee: [0.2, 0, 1] });
    return { rest: { pelvis: { at: [0, 0.99, -0.06], pitch: 4 }, spine: 2, chest: 2, neck: 10, head: 6, shrug: 2, protract: 4, hand: hand.rest, elbow: [0, -0.66, -0.75], ...leg(0.06, 8),
      other: { ...leg(-0.22, 14), hand: { at: [0.27, 1.02, -0.02], bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [1, 0, -0.4], grip: 0.3 } },
    far: { hand: hand.far }, arc: { hand: hand.arc }, roll: hand.roll, stance: "supported", rides: true,
    effort: { chest: 1, neck: -2, head: 2, shrug: 2 }, time: { out: 1.3, back: 2.1 },
    view: { yaw: -100, tilt: 10, centre: [0, 0.98, 0.25], width: 2.2, height: 2.3 },
    equipment: [...DB(true),
      { shape: "box", size: [0.3, 0.07, 0.86], at: [0.24, 0.99, 0.37], pitch: 48.6, colour: "pad" },
      { shape: "box", size: [0.07, 0.05, 0.78], at: [0.24, 0.95, 0.335], pitch: 48.6, colour: "frame" },
      { shape: "box", size: [0.3, 0.07, 0.36], at: [0.24, 0.62, 0.86], pitch: -12, colour: "pad" },
      { shape: "box", size: [0.06, 0.9, 0.06], at: [0.24, 0.47, 0.3], colour: "frame" },
      { shape: "box", size: [0.06, 0.56, 0.06], at: [0.24, 0.3, 0.86], colour: "frame" },
      { shape: "box", size: [0.07, 0.05, 0.8], at: [0.24, 0.045, 0.56], colour: "frame" },
      ...[0.24, 0.92].map((z) => ({ shape: "box", size: [0.46, 0.04, 0.07], at: [0.24, 0.02, z], colour: "frame" }))],
    steps: ["Set a bench to about 45 to 60 degrees and stand behind it. Lay the back of one upper arm along the pad, with your armpit near its top, and hold a dumbbell in that hand, palm facing up.",
      "Start with your arm almost straight, but keep a little bend in your elbow.",
      "Curl the dumbbell up until your forearm is near vertical, and squeeze your biceps. Keep the back of your arm on the pad.",
      "Lower slowly, taking about two seconds or more, back to the almost straight arm. Finish all the reps on one arm, then change."] };
  })());
  // ---- Drag curls: the elbows go back and the bar slides up the body ----
  const drag = (parts, steps, o = {}) => standing({ grip: "sup", x: 0.26, flare: 0.26, zdir: -0.5, from: -72, to: 60, equipment: parts, steps, ...o });
  const dragSteps = (what, hands) => [tall(what, `in front of your thighs, ${hands}`),
    "Keep the bar close to your body from start to finish. As you curl, let your elbows travel back a little, so that the bar slides up your stomach and chest.",
    "Curl up to your chest, and squeeze your biceps. Your shoulders stay still: only your elbows move back.", lowerBar, NO_SWING];
  add1("Drag_Curl", drag(barbell(), dragSteps("a barbell", "palms facing forward")));
  add1("apogee-dumbbell-drag-curl", drag(DB(false), dragSteps("a dumbbell in each hand", "palms facing forward").map((t) => t.replace("the bar", "the dumbbells").replace("Lower it", "Lower them")), { x: 0.28, flare: 0.28 }));
  add1("apogee-cable-drag-curl", drag([bar, lowCable(), ...FRONT_TOWER], dragSteps("a cable bar", "palms facing forward").map((t) => t.replace(lowerBar, cableDown)), { view: { yaw: -35, tilt: 8, centre: [0, 0.9, 0.3], width: 2.2, height: 2.2 } }));

  // ---- Preacher curls: upper arms flat on a pad that slopes away ----
  const PREACHER_BODY = { pelvis: { at: [0, 0.58, -0.05], pitch: 12 }, spine: 4, chest: 4, neck: -8, head: -4, shrug: -2, protract: 0, foot: { at: [0.19, 0.105, 0.42], turn: 10 }, knee: [0.15, 1, 0.4] };
  const PREACHER_BENCH = preacherDesk();
  const preacher = ({ grip, x = 0.2, ez = false, over = false, equipment, one = false, steps }) => {
    const [c, n] = [Math.cos(25 * DEG), Math.sin(25 * DEG)];
    const g = ez ? (over ? { bar: [-c, 0, n], palm: [-n, 0, -c] } : { bar: [c, 0, n], palm: [-n, 0, c] }) : GRIPS[grip];
    const hand = forearm({ elbow: [x, 0.817, 0.305], x, from: -29, to: 80, bar: g.bar, palm: g.palm });
    const rest = { ...PREACHER_BODY, hand: hand.rest, elbow: [0.1, -0.75, 0.66] };
    if (one) rest.other = { hand: { ...hand.rest, free: true }, elbow: [0.1, -0.75, 0.66], grip: 0.3 };
    return { rest, far: { hand: hand.far, chest: 6, neck: -10 }, arc: { hand: hand.arc }, roll: hand.roll, stance: "seated", rides: true,
      effort: { chest: 1, neck: -2, head: 3, shrug: 2 }, time: { out: 1.3, back: 2.1 },
      view: { yaw: -75, tilt: 10, centre: [0, 0.85, 0.2], width: 2.0, height: 1.9 },
      equipment: [...(typeof equipment === "function" ? equipment(hand, -29) : equipment), ...PREACHER_BENCH], steps };
  };
  const preLead = (what, grip) => `Set the seat so that your armpits rest on top of the pad, and lay your upper arms flat along it. Hold ${what} ${grip}.`;
  const preTail = (what = "weight", more = []) => ["Start with your arms almost straight, but don't let your elbows snap fully straight at the bottom: keep a little bend and stay in control.",
    `Curl the ${what} up until your forearms are near vertical, and squeeze your biceps. Keep your elbows and the backs of your arms on the pad.`,
    "Lower slowly, taking about two seconds or more, back to the almost straight arms.", ...more,
    "Choose a weight you can lower under control: the pad takes away any swing, so there is nowhere to hide."];
  const ezPre = (x, over) => (hand) => ezBar({ x, y: hand.rest.at[1], z: hand.rest.at[2], roll: -29 + 90, over });
  add1("apogee-barbell-preacher-curl", preacher({ grip: "sup", x: 0.26, equipment: barbell(), steps: [preLead("a straight barbell", "with your palms facing up, hands shoulder width apart"), ...preTail("bar")] }));
  add1("Reverse_Barbell_Preacher_Curls", preacher({ grip: "rev", x: 0.16, ez: true, over: true, equipment: ezPre(0.16, true), steps: [preLead("an EZ bar", "with your palms facing down"), "Start with your arms almost straight, but keep a little bend at the bottom.",
    "Curl the bar up until your forearms are near vertical. " + wristStraight, "Lower slowly, taking about two seconds or more, back to the almost straight arms."] }));
  add1("Two-Arm_Dumbbell_Preacher_Curl", preacher({ grip: "sup", equipment: DB(false), steps: [preLead("a dumbbell in each hand", "with your palms facing up"), ...preTail("dumbbells")] }));
  add1("Preacher_Hammer_Dumbbell_Curl", preacher({ grip: "ham", equipment: DB(false), steps: [preLead("a dumbbell in each hand", "with your palms facing each other"), ...preTail("dumbbells", ["Keep your palms facing each other all the way."])] }));
  add1("One_Arm_Dumbbell_Preacher_Curl", preacher({ grip: "sup", one: true, equipment: DB(true), steps: [preLead("a dumbbell in one hand", "with your palm facing up"), ...preTail("dumbbell", ["Finish all the reps on one arm, then change."])] }));
  add1("apogee-alternating-dumbbell-preacher-curl", preacher({ grip: "sup", one: true, equipment: DB(true), steps: [preLead("a dumbbell in each hand", "with your palms facing up"), ...preTail("dumbbell", ["Curl one arm at a time: when it is back down, curl the other."])] }));
  add1("apogee-one-arm-dumbbell-hammer-preacher-curl", preacher({ grip: "ham", one: true, equipment: DB(true), steps: [preLead("a dumbbell in one hand", "with your palm facing in"), ...preTail("dumbbell", ["Keep your palm facing in all the way. Finish all the reps on one arm, then change."])] }));
  add1("apogee-one-arm-dumbbell-reverse-preacher-curl", preacher({ grip: "rev", one: true, equipment: DB(true), steps: [preLead("a dumbbell in one hand", "with your palm facing down"), "Start with your arm almost straight, but keep a little bend at the bottom.", "Curl the dumbbell up until your forearm is near vertical. " + wristStraight, "Lower slowly, taking about two seconds or more. Finish all the reps on one arm, then change."] }));
  const preCable = [{ shape: "cable", radius: 0.006, from: [0, 0.18, 1.24], on: "hands", colour: "steel" }, ...tower({ z: 1.6, height: 2.3, pulley: 0.18, reach: 0.36 })];
  add1("Cable_Preacher_Curl", preacher({ grip: "sup", ez: true, x: 0.16, equipment: (hand) => [...ezBar({ x: 0.16, y: hand.rest.at[1], z: hand.rest.at[2], roll: -29 + 90, bare: true }), ...preCable], steps: [preLead("a short EZ bar attached to a low cable in front of you", "with your palms facing up"), ...preTail("bar")] }));
  add1("apogee-cable-reverse-preacher-curl", preacher({ grip: "rev", ez: true, over: true, x: 0.16, equipment: (hand) => [...ezBar({ x: 0.16, y: hand.rest.at[1], z: hand.rest.at[2], roll: -29 + 90, bare: true, over: true }), ...preCable], steps: [preLead("a short EZ bar attached to a low cable in front of you", "with your palms facing down"), "Start with your arms almost straight, but keep a little bend at the bottom.", "Curl the bar up until your forearms are near vertical. " + wristStraight, "Lower slowly, taking about two seconds or more."] }));
  add1("apogee-cable-rope-hammer-preacher-curl", preacher({ grip: "ham", equipment: [rope, ...preCable], steps: [preLead("the ends of a rope attached to a low cable in front of you", "with your palms facing each other"), ...preTail("rope", ["Keep your palms facing each other all the way."])] }));
  add1("apogee-one-arm-cable-preacher-curl", preacher({ grip: "sup", one: true, equipment: [handle, ...preCable].map((p, i) => (i === 0 ? { ...p, only: "l" } : p.shape === "cable" ? { ...p, side: 1, from: [0.2, 0.18, 1.24] } : p)), steps: [preLead("a handle attached to a low cable in front of you", "in one hand, palm facing up"), ...preTail("handle", ["Finish all the reps on one arm, then change."])] }));
  // Machines: the handles go round the machine's own pivot, which lines up with the elbows
  const machine = ({ grip, steps }) => {
    const g = GRIPS[grip], hand = forearm({ elbow: [0.16, 0.817, 0.305], x: 0.16, from: -29, to: 80, bar: g.bar, palm: g.palm });
    return { rest: { ...PREACHER_BODY, hand: hand.rest, elbow: [0.1, -0.75, 0.66] }, far: { hand: hand.far, chest: 6, neck: -10 }, arc: { hand: hand.arc }, roll: hand.roll, stance: "seated",
      effort: { chest: 1, neck: -2, head: 3, shrug: 2 }, time: { out: 1.3, back: 2.1 }, view: { yaw: -75, tilt: 10, centre: [0, 0.85, 0.2], width: 2.0, height: 1.9 },
      equipment: [...levers({ pivot: [0.817, 0.305], hand: [0.16, ...hand.rest.at.slice(1)], grip: grip === "sup" || grip === "rev" ? "level" : "upright", plates: [0.18, -0.3] }), ...PREACHER_BENCH], steps };
  };
  const machLead = (grip) => `Set the seat so that your armpits rest on top of the pad, and lay your upper arms flat along it. Hold the handles with your ${UP_TEXT[grip]}. Line up your elbows with the turning point of the machine, so that the handles move round the same point as your forearms.`;
  const machTail = ["Curl the handles up until your forearms are near vertical, and squeeze your biceps. Keep your elbows and the backs of your arms on the pad.", "Lower the handles slowly back to almost straight arms. Keep a little bend at the bottom and stay in control."];
  add1("Machine_Bicep_Curl", machine({ grip: "sup", steps: [machLead("sup"), ...machTail] }));
  add1("apogee-plate-loaded-preacher-curl", machine({ grip: "sup", steps: [machLead("sup"), ...machTail] }));
  add1("apogee-plate-loaded-bicep-curl", machine({ grip: "sup", steps: [machLead("sup"), ...machTail] }));
  add1("apogee-machine-hammer-preacher-curl", machine({ grip: "ham", steps: [machLead("ham"), machTail[0].replace("squeeze your biceps", "keep your palms facing each other"), machTail[1]] }));
  add1("apogee-machine-reverse-preacher-curl", machine({ grip: "rev", steps: [machLead("rev"), "Curl the handles up until your forearms are near vertical. " + wristStraight, machTail[1]] }));
  add1("apogee-machine-reverse-curl", machine({ grip: "rev", steps: [machLead("rev"), "Curl the handles up until your forearms are near vertical. " + wristStraight, machTail[1]] }));
  // ---- Spider curls: face down on a bench, the arms hang straight down in front of it ----
  const SPIDER_BENCH = [
    { shape: "box", size: [0.26, 0.07, 0.92], at: [0, 0.75, 0.05], pitch: -37, colour: "pad" },
    { shape: "box", size: [0.07, 0.05, 0.84], at: [0, 0.7, 0.09], pitch: -37, colour: "frame" },
    { shape: "box", size: [0.24, 0.07, 0.26], at: [0, 0.44, -0.46], colour: "pad" },
    { shape: "tube", radius: 0.025, ends: [[0, 0.05, 0.36], [0, 0.78, 0.25]], colour: "frame" },
    { shape: "box", size: [0.06, 0.38, 0.06], at: [0, 0.21, -0.42], colour: "frame" },
    { shape: "box", size: [0.07, 0.05, 0.85], at: [0, 0.045, -0.03], colour: "frame" },
    ...[0.36, -0.42].map((z) => ({ shape: "box", size: [0.4, 0.04, 0.07], at: [0, 0.02, z], colour: "frame" })),
  ];
  const spider = ({ grip, x = 0.2, ez = false, over = false, equipment, one = false, steps }) => {
    const [c, n] = [Math.cos(25 * DEG), Math.sin(25 * DEG)];
    const g = ez ? (over ? { bar: [-c, 0, n], palm: [-n, 0, -c] } : { bar: [c, 0, n], palm: [-n, 0, c] }) : GRIPS[grip];
    const hand = forearm({ elbow: [x, 0.805, 0.25], x, from: -85, to: 50, bar: g.bar, palm: g.palm });
    const rest = { pelvis: { at: [0, 0.85, -0.2], pitch: 55 }, spine: 0, chest: -3, neck: -12, head: -6, shrug: 2, protract: 12, hand: hand.rest, elbow: [0.1, -0.7, -1],
      foot: { at: [0.3, 0.195, -0.72], turn: 8, pitch: 40 }, knee: [0.2, -0.3, 1] };
    if (one) rest.other = { hand: { ...hand.rest, free: true }, elbow: [0.1, -1, 0], grip: 0.3 };
    return { rest, far: { hand: hand.far }, arc: { hand: hand.arc }, roll: hand.roll, stance: "supported", rides: true,
      effort: { chest: -1.5, neck: -1, head: 2, shrug: 1 }, time: { out: 1.3, back: 2.0 },
      view: { yaw: -112, tilt: 12, centre: [0, 0.75, -0.02], width: 2.2, height: 2.0 },
      equipment: [...(typeof equipment === "function" ? equipment(hand, -85) : equipment), ...SPIDER_BENCH], steps };
  };
  const spiderLead = (what, grip) => `Set a bench to about 45 degrees and lie face down on it, with your chest against the top of the pad and your arms hanging straight down in front of it. Hold ${what} ${grip}.`;
  const spiderTail = (what = "weight", more = []) => ["Let your arms hang straight, with your upper arms pointing straight down and staying there for the whole set.",
    `Curl the ${what} up until your forearms are close to your shoulders, and squeeze your biceps hard: the weight is heaviest at the top here.`, "Lower it slowly back to straight arms.", ...more,
    "Keep your chest on the pad. There is no way to swing the weight, so use a lighter weight than you would standing."];
  const spiderBar = spider({ grip: "sup", x: 0.26, equipment: barbell(), steps: [spiderLead("a straight barbell", "with your palms facing forward, hands shoulder width apart"), ...spiderTail("bar")] });
  add1("apogee-barbell-spider-curl", spiderBar);
  add1("Barbell_Curls_Lying_Against_An_Incline", { ...spiderBar, steps: [...spiderBar.steps] });
  add1("Lying_High_Bench_Barbell_Curl", { ...spiderBar, steps: [spiderLead("a straight barbell", "with your palms facing forward, hands shoulder width apart").replace("Set a bench to about 45 degrees and lie face down on it", "Lie face down on a high bench (or one set to a slight slope)"), ...spiderTail("bar")] });
  add1("Dumbbell_Prone_Incline_Curl", spider({ grip: "sup", equipment: DB(false), steps: [spiderLead("a dumbbell in each hand", "with your palms facing forward"), ...spiderTail("dumbbells")] }));
  add1("apogee-hammer-spider-curl", spider({ grip: "ham", equipment: DB(false), steps: [spiderLead("a dumbbell in each hand", "with your palms facing each other"), ...spiderTail("dumbbells", ["Keep your palms facing each other all the way."])] }));
  add1("apogee-dumbbell-reverse-spider-curl", spider({ grip: "rev", equipment: DB(false), steps: [spiderLead("a dumbbell in each hand", "with your palms facing back"), "Let your arms hang straight, with your upper arms pointing straight down and staying there for the whole set.", "Curl the dumbbells up until your forearms are close to your shoulders. " + wristStraight, "Lower them slowly back to straight arms.", "Keep your chest on the pad."] }));
  add1("apogee-one-arm-dumbbell-spider-curl", spider({ grip: "sup", one: true, equipment: DB(true), steps: [spiderLead("a dumbbell in one hand", "with your palm facing forward"), ...spiderTail("dumbbell", ["Finish all the reps on one arm, then change."])] }));
  const spiderCable = [{ shape: "cable", radius: 0.006, from: [0, 0.18, 1.0], on: "hands", colour: "steel" }, ...tower({ z: 1.36, height: 2.3, pulley: 0.18, reach: 0.36 })];
  add1("apogee-cable-spider-curl", spider({ grip: "sup", ez: true, x: 0.16, equipment: (hand) => [...ezBar({ x: 0.16, y: hand.rest.at[1], z: hand.rest.at[2], roll: -85 + 90, bare: true }), ...spiderCable], steps: [spiderLead("a short EZ bar attached to a low cable in front of the bench", "with your palms facing forward"), ...spiderTail("bar")] }));

  // ---- Bayesian and behind-the-body cable curls: the arm is behind the body, which stretches the biceps ----
  const bayes = ({ grip, parts, steps, two = false, one = false, from = -95, to = 30 }) => {
    const g = GRIPS[grip], hand = forearm({ elbow: [0.3, 1.227, -0.132], x: 0.3, from, to, bar: g.bar, palm: g.palm });
    const base = arms["apogee-bayesian-cable-curl"];
    const rest = { ...base.rest, hand: hand.rest };
    if (one) rest.other = { ...(rest.other ?? {}), hand: { at: [0.3, 0.85, -0.14], bar: g.bar, palm: g.palm, free: true }, elbow: [0.3, -0.9, -0.4], grip: 0.3 };
    const cables = two ? [1, -1].map((side) => ({ shape: "cable", radius: 0.006, from: [side * 0.3, 0.18, -0.74], on: "hands", side, colour: "steel" })) :
      one ? [{ shape: "cable", radius: 0.006, from: [0.3, 0.18, -0.74], on: "hands", side: 1, colour: "steel" }] : [{ shape: "cable", radius: 0.006, from: [0, 0.18, -0.74], on: "hands", colour: "steel" }];
    return { ...base, rest, far: { hand: hand.far }, arc: { hand: hand.arc }, roll: hand.roll, equipment: [...parts, ...cables, ...base.equipment.filter((e) => e.shape !== "cable" && e.on !== "hands")], steps };
  };
  if (arms?.["apogee-bayesian-cable-curl"]) {
    const bayesLead = (what, grip) => `Stand facing away from a low cable, a step or two out in front of it, with one foot a little ahead of the other. Hold ${what} ${grip}, with your arms straight and slightly behind your body.`;
    const bayesTail = ["Keep your upper arms where they are, behind your body, and curl up until your forearms are close to your shoulders, and squeeze your biceps.", "Lower slowly until your arms are straight again. The cable keeps the biceps stretched at the bottom, which is the point of this curl.", "Don't swing or lean forward to help it up."];
    const barPart = [bar];
    add1("apogee-two-arm-bayesian-cable-curl", bayes({ grip: "sup", two: true, parts: [handle, { ...handle, only: undefined }].slice(0, 1), steps: [bayesLead("a handle in each hand", "and your palms facing forward"), ...bayesTail] }));
    add1("apogee-behind-the-back-cable-curl-both-arms", bayes({ grip: "sup", parts: barPart, steps: [bayesLead("a bar", "and your palms facing forward"), ...bayesTail] }));
    add1("apogee-bayesian-hammer-curl", bayes({ grip: "ham", parts: [rope], steps: [bayesLead("the ends of a rope", "and your palms facing each other"), "Keep your upper arms behind your body, and curl up until your forearms are close to your shoulders, keeping your palms facing each other.", bayesTail[1], bayesTail[2]] }));
  }
  // ---- Wrist curls ----
  // Seated, forearms along the thighs and the hands over the knees (as in exercise-demos-arms.js): the hand turns about the wrist alone.
  const wristSeat = ({ grip, equipment, one = false, from, to, steps, x = 0.19 }) => {
    const [c, n] = [Math.cos(25 * DEG), Math.sin(25 * DEG)];
    const g = grip === "ez-sup" ? { bar: [c, 0, n], palm: [-n, 0, c] } : grip === "ez-rev" ? { bar: [-c, 0, n], palm: [-n, 0, -c] } : GRIPS[grip];
    const wrist = [x, 0.72, 0.646], hand = forearm({ wrist, x, from, to, bar: g.bar, palm: g.palm });
    const rest = { pelvis: { at: [0, 0.6, -0.1], pitch: 32 }, spine: 5, chest: 5, neck: -12, head: -6, shrug: 0, protract: 0, hand: hand.rest, elbow: [0.2, -1, 0],
      foot: { at: [0.19, 0.105, 0.44], turn: 10 }, knee: [0.15, 1, 0.4] };
    if (one) rest.other = { hand: { ...hand.rest, free: true }, elbow: [0.2, -1, 0], grip: 0.3 };
    return { rest, far: { hand: hand.far }, arc: { hand: hand.arc }, roll: hand.roll, stance: "seated", rides: true,
      effort: { chest: 0.5, neck: 1, head: 1 }, time: { out: 1.2, back: 1.6 }, view: { yaw: -60, tilt: 14, centre: [0, 0.65, 0.3], width: 1.9, height: 1.6 },
      equipment: [...(typeof equipment === "function" ? equipment(hand, from) : equipment), { shape: "box", size: [0.34, 0.07, 0.5], at: [0, 0.465, -0.08], colour: "pad" },
        { shape: "box", size: [0.07, 0.43, 0.07], at: [0, 0.215, -0.08], colour: "frame" }, { shape: "box", size: [0.5, 0.04, 0.07], at: [0, 0.02, -0.08], colour: "frame" }], steps };
  };
  const wBar = [{ shape: "tube", radius: 0.015, length: 1.5, on: "hands", colour: "steel" }, ...both({ shape: "tube", radius: 0.14, length: 0.05, at: [0.5, 0, 0], on: "hands", colour: "iron" })];
  const wrLead = (what, grip) => `Sit on a bench with your feet flat and hold ${what} ${grip}. Lay your forearms along your thighs, with your wrists just past your knees, so that only your hands can move.`;
  const upSteps = (what, extra = []) => [wrLead(what[0], what[1]), "Let the weight roll down to your fingertips and your hands bend back as far as is comfortable.", "Curl your hands up as far as they go, squeezing your forearms at the top. Only your wrists move.", "Lower under control back to the stretch. Use a light weight and a full range: your forearms tire quickly and the range is short.", ...extra];
  const downSteps = (what, extra = []) => [wrLead(what[0], what[1]), "Let your hands bend down as far as is comfortable, with the weight hanging from your fingers.", "Raise the back of your hands up as far as they go, squeezing the top of your forearms. Only your wrists move.", "Lower under control. Use a light weight and a full range: these muscles are small and tire quickly.", ...extra];
  const U = [-50, 40], D = [-60, 35];
  add1("Seated_Dumbbell_Palms-Up_Wrist_Curl", wristSeat({ grip: "sup", from: U[0], to: U[1], equipment: DB(false), steps: upSteps(["a dumbbell in each hand", "with your palms facing up"]) }));
  add1("Seated_One-Arm_Dumbbell_Palms-Up_Wrist_Curl", wristSeat({ grip: "sup", one: true, from: U[0], to: U[1], equipment: DB(true), steps: upSteps(["a dumbbell in one hand", "with your palm facing up"], ["Finish all the reps on one arm, then change."]) }));
  add1("Seated_Palm-Up_Barbell_Wrist_Curl", wristSeat({ grip: "sup", from: U[0], to: U[1], equipment: wBar, steps: upSteps(["a barbell", "with your palms facing up, hands about shoulder width apart"]) }));
  add1("apogee-ez-bar-wrist-curl", wristSeat({ grip: "ez-sup", from: U[0], to: U[1], x: 0.16, equipment: (hand, from) => ezBar({ x: 0.16, y: hand.rest.at[1], z: hand.rest.at[2], roll: from + 90 }), steps: upSteps(["an EZ bar by its angled grips", "with your palms facing up and a little inwards"]) }));
  const over = (id, o) => add1(id, wristSeat({ grip: "rev", from: D[0], to: D[1], ...o }));
  over("Seated_Dumbbell_Palms-Down_Wrist_Curl", { equipment: DB(false), steps: downSteps(["a dumbbell in each hand", "with your palms facing down"]) });
  over("Palms-Down_Dumbbell_Wrist_Curl_Over_A_Bench", { equipment: DB(false), steps: downSteps(["a dumbbell in each hand", "with your palms facing down"]) });
  over("Seated_One-Arm_Dumbbell_Palms-Down_Wrist_Curl", { one: true, equipment: DB(true), steps: downSteps(["a dumbbell in one hand", "with your palm facing down"], ["Finish all the reps on one arm, then change."]) });
  over("Seated_Palms-Down_Barbell_Wrist_Curl", { equipment: wBar, steps: downSteps(["a barbell", "with your palms facing down, hands about shoulder width apart"]) });
  over("Palms-Down_Wrist_Curl_Over_A_Bench", { equipment: wBar, steps: downSteps(["a barbell", "with your palms facing down, hands about shoulder width apart"]) });
  // Neutral grip: thumbs up, the hand tips up and down about the wrist
  add1("apogee-dumbbell-wrist-curl-neutral-grip", wristSeat({ grip: "ham", from: -40, to: 25, equipment: DB(false), steps: [wrLead("a dumbbell in each hand", "with your palms facing each other, thumbs up"), "Let the dumbbells tip down as far as is comfortable.", "Raise your hands as far as they go, thumb side up. Only your wrists move.", "Lower under control. Use a light weight: the range is small and these muscles tire quickly."] }));
  // Cables and bands: the pull comes from in front of the knees
  const wCable = (grip, one) => (hand) => [{ shape: "cable", radius: 0.006, from: [one ? 0.19 : 0, 0.18, 1.35], on: "hands", ...(one ? { side: 1 } : {}), colour: "steel" }, ...tower({ z: 1.71, height: 2.3, pulley: 0.18, reach: 0.36 }), ...(one ? oneHand([handle]) : [{ shape: "tube", radius: 0.014, length: 0.5, on: "hands", colour: "steel" }])];
  const cableUp = ["Sit on a bench facing a low cable, with your feet flat and a bar attached to the cable in your hands, palms facing up. Lay your forearms along your thighs, with your wrists just past your knees.", "Let the bar roll down to your fingertips and your hands bend back as far as is comfortable.", "Curl your hands up as far as they go, squeezing your forearms. Only your wrists move.", "Lower under control back to the stretch. The cable keeps pulling at the bottom. Use a light weight and a full range."];
  add1("Seated_Two-Arm_Palms-Up_Low-Pulley_Wrist_Curl", wristSeat({ grip: "sup", from: U[0], to: U[1], equipment: wCable("sup", false), steps: cableUp }));
  // Standing: the upper arms by the sides, the forearms level, and only the hands turn
  const wristStand = ({ grip, from, to, steps }) => {
    const elbow = elbowOf(STAND, [0.06, -1, 0.04]), x = 0.2, wrist = [x, elbow[1], elbow[2] + LIMBS.fore], g = GRIPS[grip];
    const hand = forearm({ wrist, x, from, to, bar: g.bar, palm: g.palm });
    return { rest: { ...STAND, hand: hand.rest, elbow: [0.3, -1, -0.3] }, far: { hand: hand.far }, arc: { hand: hand.arc }, roll: hand.roll, stance: "standing", rides: true,
      effort: { pelvis: { at: [0, -0.004, 0.006], pitch: -0.5 }, chest: -0.5, neck: 1, head: 1 }, time: { out: 1.2, back: 1.6 }, view: { yaw: -65, tilt: 8, centre: [0, 0.95, 0.35], width: 2.1, height: 2.1 },
      equipment: [{ shape: "tube", radius: 0.014, length: 0.5, on: "hands", colour: "steel" }, { shape: "cable", radius: 0.006, from: [0, 0.18, 0.95], on: "hands", colour: "steel" }, ...tower({ z: 1.31, height: 2.3, pulley: 0.18, reach: 0.36 })], steps };
  };
  const standLead = (palms) => `Stand facing a low cable, a short step back, holding a bar with your palms facing ${palms}. Keep your elbows by your sides, bent so that your forearms are level.`;
  const standTail = "Keep your elbows and forearms still: if they move, the weight is too heavy. Nothing supports your arms here, so use less than you would seated.";
  add1("Cable_Wrist_Curl", wristStand({ grip: "sup", from: U[0], to: U[1], steps: [standLead("up"), "Let your hands bend back as far as is comfortable.", "Curl your hands up as far as they go, squeezing your forearms. Only your wrists move.", "Lower under control back to the stretch.", standTail] }));
  add1("apogee-cable-wrist-curl-overhand", wristStand({ grip: "rev", from: D[0], to: D[1], steps: [standLead("down"), "Let your hands bend down as far as is comfortable.", "Raise the back of your hands up as far as they go, squeezing the top of your forearms. Only your wrists move.", "Lower under control.", standTail] }));
  add1("apogee-seated-cable-wrist-curl-overhand", wristSeat({ grip: "rev", from: D[0], to: D[1], equipment: wCable("rev", false), steps: cableUp.map((t) => t.replace("palms facing up", "palms facing down").replace("Curl your hands up as far as they go, squeezing your forearms.", "Raise the back of your hands up as far as they go, squeezing the top of your forearms.").replace("roll down to your fingertips and your hands bend back", "hang from your fingers and your hands bend down")) }));
  add1("apogee-one-arm-cable-wrist-curl", wristSeat({ grip: "sup", one: true, from: U[0], to: U[1], equipment: wCable("sup", true), steps: cableUp.map((t) => t.replace("a bar attached to the cable in your hands", "a handle attached to the cable in one hand").replace("palms facing up", "your palm facing up")).concat("Finish all the reps on one arm, then change.") }));
  const wBand = (sides) => [{ shape: "cable", radius: 0.011, from: [0.19, 0.04, 0.5], on: "hands", side: 1, colour: "strap" }, ...(sides ? [] : [{ shape: "cable", radius: 0.011, from: [-0.19, 0.04, 0.5], on: "hands", side: -1, colour: "strap" }])];
  add1("apogee-band-wrist-curl", wristSeat({ grip: "sup", from: U[0], to: U[1], equipment: wBand(false), steps: ["Sit on a bench with your feet flat. Stand a resistance band under your feet and hold its ends with your palms facing up. Lay your forearms along your thighs, with your wrists just past your knees.", "Let your hands bend back as far as is comfortable.", "Curl your hands up as far as they go, squeezing your forearms. Only your wrists move. The band pulls harder the higher you go.", "Lower under control. Use a light band and a full range."] }));
  add1("apogee-band-reverse-wrist-curl", wristSeat({ grip: "rev", from: D[0], to: D[1], equipment: wBand(false), steps: ["Sit on a bench with your feet flat. Stand a resistance band under your feet and hold its ends with your palms facing down. Lay your forearms along your thighs, with your wrists just past your knees.", "Let your hands bend down as far as is comfortable.", "Raise the back of your hands up as far as they go, squeezing the top of your forearms. Only your wrists move.", "Lower under control. Use a light band and a full range."] }));
  // Behind the back: standing, the bar hangs behind the thighs and the hands curl back
  const behind = ({ equipment, steps }) => {
    const wrist = [0.28, 0.95, -0.12], g = GRIPS.rev, hand = forearm({ wrist, x: 0.28, from: -55, to: -135, bar: g.bar, palm: g.palm });
    return { rest: { ...STAND, hand: hand.rest, elbow: [0.3, -1, 0.2] }, far: { hand: hand.far }, arc: { hand: hand.arc }, roll: hand.roll, stance: "standing", rides: true,
      effort: { pelvis: { at: [0, -0.004, 0.006], pitch: -0.5 }, chest: -0.5, neck: 1, head: 1 }, time: { out: 1.2, back: 1.6 }, view: { yaw: 150, tilt: 8, centre: [0, 0.9, -0.1], width: 1.9, height: 2.0 },
      equipment: typeof equipment === "function" ? equipment(hand) : equipment, steps };
  };
  add1("Standing_Palms-Up_Barbell_Behind_The_Back_Wrist_Curl", behind({ equipment: wBar, steps: ["Stand holding a barbell behind your thighs with your palms facing back, hands about shoulder width apart, arms straight.", "Let the bar roll down to your fingertips, then curl your hands up and back as far as they go. Only your wrists move.", "Lower under control back to the start. Use a light weight: your forearms tire quickly.", "Keep your elbows straight and your upper arms still."] }));
  add1("apogee-behind-the-back-cable-wrist-curl", behind({ equipment: [{ shape: "tube", radius: 0.014, length: 0.5, on: "hands", colour: "steel" }, { shape: "cable", radius: 0.006, from: [0, 0.18, -0.74], on: "hands", colour: "steel" }, ...tower({ z: 1.1, height: 2.3, pulley: 0.18, reach: 0.36 }).map((part) => ({ ...part, at: [part.at[0], part.at[1], -part.at[2]] }))], steps: ["Stand with your back to a low cable, holding a bar behind your thighs with your palms facing back, arms straight.", "Let the bar roll down to your fingertips, then curl your hands up and back as far as they go. Only your wrists move.", "Lower under control back to the start. Use a light weight: your forearms tire quickly.", "Keep your elbows straight and your upper arms still."] }));
  // ---- Triceps: lying extensions (skull crushers) ----
  const towerBehind = (spec) => tower(spec).map((part) => ({ ...part, at: [part.at[0], part.at[1], -part.at[2]] }));
  const FLAT_BENCH = [
    { shape: "box", size: [0.3, 0.07, 1.22], at: [0, 0.463, -0.4], colour: "pad" },
    { shape: "box", size: [0.07, 0.05, 1.1], at: [0, 0.4, -0.4], colour: "frame" },
    ...[0.08, -0.88].flatMap((z) => [{ shape: "box", size: [0.06, 0.38, 0.06], at: [0, 0.2, z], colour: "frame" }, { shape: "box", size: [0.46, 0.04, 0.07], at: [0, 0.02, z], colour: "frame" }]),
  ];
  const LYING = { pelvis: { at: [0, 0.625, 0], pitch: -90 }, spine: -5, chest: -5, neck: 10, head: 4, shrug: -4, protract: -8, foot: { at: [0.23, 0.105, 0.4], turn: 14 }, knee: [0.25, 1, 0.3] };
  const INCLINE = { pelvis: { at: [0, 0.6085, -0.0074], pitch: -40 }, spine: 0, chest: 0, neck: 8, head: 3, shrug: -4, protract: -8, foot: { at: [0.23, 0.105, 0.4], turn: 14 }, knee: [0.25, 1, 0.3] };
  const [ec, es] = [Math.cos(25 * DEG), Math.sin(25 * DEG)];
  // Both hands on one thing, the forearms swinging about the elbows, the upper arms tilted back over the head and staying there.
  const skull = ({ body = LYING, bench = FLAT_BENCH, tilt = -0.64, x = 0.14, grip = "ez-over", equipment, steps, from = 112, to = 228, view, one = false, reach, hint = [0.1, 0.8, 0.8] }) => {
    const g = { "ez-over": { bar: [-ec, 0, es], palm: [-es, 0, -ec] }, "ez-under": { bar: [ec, 0, es], palm: [-es, 0, ec] }, ham: GRIPS.ham, rev: GRIPS.rev, sup: GRIPS.sup }[grip];
    const elbow = elbowOf(body, [0, 1, tilt]), hand = forearm({ elbow, x, from, to, bar: g.bar, palm: g.palm, reach });
    const rest = { ...body, hand: hand.rest, elbow: hint };
    if (one) rest.other = { hand: { at: [0.3, body === LYING ? 0.5 : 0.5, 0.1], bar: g.bar, palm: g.palm, free: true }, elbow: [0.6, -0.4, 0.4], grip: 0.3 };
    return { rest, far: { hand: hand.far }, arc: { hand: hand.arc }, roll: hand.roll, lowers: true, stance: "lying", rides: true,
      effort: { chest: -1.5, neck: 1, head: 2, shrug: 3 }, time: { out: 1.9, back: 1.3 }, view: view ?? { yaw: -52, tilt: 16, centre: [0, 0.85, -0.45], width: 2.0, height: 1.8 },
      equipment: [...(typeof equipment === "function" ? equipment(hand, from) : equipment), ...bench], steps };
  };
  const ezOver = (x, bare) => (hand, from) => ezBar({ x, y: hand.rest.at[1], z: hand.rest.at[2], roll: from + 90, over: true, bare });
  const skullLead = "Lie on a flat bench with your feet flat on the floor.";
  const skullSteps = (what, extra = []) => [`${skullLead} Hold ${what} over your shoulders with your arms straight, then tilt your upper arms back a little, so that the weight is over your forehead rather than your face.`,
    "Keep your upper arms still and pointing up: only your forearms move. Your elbows stay pointing at the ceiling, not out to the sides.", "Bend your elbows to lower the weight until it is just past the top of your head, or until you feel a deep stretch in the backs of your arms. It passes over your head, never into your face.",
    "Extend your elbows to push the weight back up, without letting your upper arms swing.", ...extra, "Use a weight you can control: a failed rep is lowered towards your head, so use a spotter on heavy sets."];
  const stepsOf = (what, extra) => skullSteps(what, extra);
  add1("apogee-reverse-grip-skull-crusher", skull({ grip: "ez-under", from: 116, equipment: (hand, from) => ezBar({ x: 0.14, y: hand.rest.at[1], z: hand.rest.at[2], roll: from + 90 }), steps: stepsOf("an EZ bar with your palms facing up", ["Palms up shifts a little more of the work to the inner part of the triceps and is kinder to some wrists."]) }));
  add1("Lying_Triceps_Press", skull({ equipment: ezOver(0.14), steps: stepsOf("an EZ bar by its angled grips with your palms facing forward") }));
  add1("Lying_Close-Grip_Barbell_Triceps_Press_To_Chin", skull({ equipment: ezOver(0.1), from: 114, to: 205, steps: stepsOf("an EZ bar with a narrow grip", ["Here you lower the bar towards your chin, which keeps more tension on the triceps."]).map((t) => t.replace("until it is just past the top of your head", "until it is just in front of your chin").replace(" It passes over your head, never into your face.", "")) }));
  add1("Lying_Close-Grip_Barbell_Triceps_Extension_Behind_The_Head", skull({ equipment: [...barbell().map((p) => (p.length === 2.1 ? { ...p } : p))], grip: "rev", x: 0.14, tilt: -0.75, from: 114, to: 236, steps: [`${skullLead} Hold a barbell with your hands about shoulder width apart, palms facing forward, over your chest with your arms straight, then tilt your upper arms back a little.`,
    "Keep your upper arms still: only your forearms move.", "Bend your elbows to lower the bar behind your head, beyond the end of the bench's pad, until you feel a deep stretch in the backs of your arms.", "Extend your elbows to push the bar back up, without letting your upper arms swing.", "Use a weight you can control: use a spotter on heavy sets."] }));
  add1("Band_Skull_Crusher", skull({ grip: "ham", from: 115, equipment: [{ shape: "tube", radius: 0.016, length: 0.17, on: "hand", colour: "steel" }, ...[1, -1].map((side) => ({ shape: "cable", radius: 0.011, from: [side * 0.14, 0.45, -1.45], on: "hands", side, colour: "strap" }))],
    steps: [`${skullLead} Anchor a resistance band behind the head of the bench, low to the floor, and hold a handle at each end over your face, palms facing each other.`, "Keep your upper arms still and pointing up: only your forearms move.", "Bend your elbows to lower your hands towards the top of your head, against the band's pull.", "Extend your elbows to push your hands back up. The band pulls harder the higher you go, so the top is the hardest part."] }));
  add1("Cable_Lying_Triceps_Extension", skull({ grip: "ez-over", equipment: (hand, from) => [...ezOver(0.14, true)(hand, from), { shape: "cable", radius: 0.006, from: [0, 0.35, -1.55], on: "hands", colour: "steel" }, ...towerBehind({ z: 1.91, height: 2.3, pulley: 0.35, reach: 0.36 })],
    steps: [`${skullLead} Place the bench with its head end against a low cable, and hold a short EZ bar attached to it over your face with your arms straight.`, "Keep your upper arms still and pointing up: only your forearms move.", "Bend your elbows to lower the bar just past the top of your head, against the cable's pull.", "Extend your elbows to push it back up. The cable pulls the same all the way, which is a difference from free weights."] }));
  // Lying with dumbbells, palms down or up (the library's "overhand" and "underhand" extensions)
  const dbSkull = (grip, one, hands) => skull({ grip, one, x: grip === "ham" ? 0.2 : 0.255, from: grip === "sup" ? 120 : undefined, equipment: DB(one), steps: stepsOf(`${hands} with your palms facing ${grip === "rev" ? "forward, away from your head" : "back, towards your head"}`, one ? ["Finish all the reps on one arm, then change. Your free hand can steady the working elbow."] : []) });
  add1("Dumbbell_Tricep_Extension_-Pronated_Grip", dbSkull("rev", false, "a dumbbell in each hand"));
  add1("One_Arm_Pronated_Dumbbell_Triceps_Extension", dbSkull("rev", true, "a dumbbell in one hand"));
  add1("One_Arm_Supinated_Dumbbell_Triceps_Extension", dbSkull("sup", true, "a dumbbell in one hand"));
  // Incline: the same, on an inclined bench
  const inclineSteps = (what) => [`Set a bench to about 30 to 45 degrees and sit back on it with your feet flat on the floor. Hold ${what} above your chest with your arms straight, then tilt your upper arms back a little.`,
    "Keep your upper arms still: only your forearms move. Your elbows stay pointing forward and up, not out to the sides.", "Bend your elbows to lower the weight towards your forehead until you feel a deep stretch in the backs of your arms.", "Extend your elbows to push the weight back up, without letting your upper arms swing.", "The stretched position of the long head of the triceps is the point of this version. Use a weight you can control."];
  const incl = (o) => skull({ body: INCLINE, bench: inclineBench(50), tilt: -0.2, from: 95, to: 215, view: { yaw: -80, tilt: 10, centre: [0, 0.8, -0.2], width: 2.1, height: 1.9 }, ...o });
  add1("Incline_Barbell_Triceps_Extension", incl({ grip: "rev", x: 0.14, equipment: barbell(), steps: inclineSteps("a barbell with your palms facing forward, hands about shoulder width apart") }));
  add1("apogee-incline-dumbbell-triceps-extension", incl({ grip: "ham", equipment: DB(false), x: 0.2, steps: inclineSteps("a dumbbell in each hand with your palms facing each other") }));
  add1("apogee-cable-skull-crusher-incline", incl({ grip: "ez-over", equipment: (hand, from) => [...ezOver(0.14, true)(hand, from), { shape: "cable", radius: 0.006, from: [0, 0.35, -1.7], on: "hands", colour: "steel" }, ...towerBehind({ z: 2.06, height: 2.3, pulley: 0.35, reach: 0.36 })], steps: inclineSteps("a short EZ bar attached to a low cable behind the bench") }));
  add1("Cable_Incline_Triceps_Extension", incl({ grip: "ez-over", equipment: (hand, from) => [...ezOver(0.14, true)(hand, from), { shape: "cable", radius: 0.006, from: [0, 0.35, -1.7], on: "hands", colour: "steel" }, ...towerBehind({ z: 2.06, height: 2.3, pulley: 0.35, reach: 0.36 })], steps: inclineSteps("a short EZ bar attached to a low cable behind the bench") }));
  // ---- Triceps: overhead extensions (the elbows point up, the forearms swing behind the head) ----
  const OH_STAND = { pelvis: { at: [0, 1.005, -0.03], pitch: 10 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 4, protract: 0, foot: { at: [0.13, 0.105, 0.12], turn: 8 }, knee: [0, 0, 1], other: { foot: { at: [0.13, 0.105, -0.2], turn: 14 } } };
  const OH_SEAT = { pelvis: { at: [0, 0.6, 0], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 6, protract: 0, foot: { at: [0.17, 0.105, 0.42], turn: 10 }, knee: [0.15, 1, 0.4] };
  const SEAT_BACK = [...SEAT_BENCH, { shape: "box", size: [0.3, 0.8, 0.07], at: [0, 1.0, -0.2], colour: "pad" }, { shape: "box", size: [0.07, 1.4, 0.05], at: [0, 0.7, -0.26], colour: "frame" }];
  const overhead = ({ seated = false, bench, girdle = 0, grip, one = false, x = one ? 0.2 : 0.17, xUp = grip === "ham" ? 0.25 : x, low = grip === "ham" && !one ? [0.45, 1, 0.2] : one ? [0.32, 1, 0.2] : undefined, high = grip === "ham" ? [0.16, 1, 0.12] : undefined, equipment, steps, view, effort }) => {
    const g = { ez: { bar: [-ec, 0, es], palm: [-es, 0, -ec] }, ham: GRIPS.ham, rev: GRIPS.rev, sup: GRIPS.sup, two: { bar: [1, 0, 0], palm: [0, -1, 0] } }[grip];
    const body = seated ? OH_SEAT : OH_STAND, shrug = Math.max(body.shrug + 6, girdle);
    const hand = overheadHand({ shoulder: shoulderOf({ ...body, shrug }), x, xUp, low, high, bar: g.bar, palm: g.palm }), { from } = hand;
    const rest = { ...body, hand: hand.rest, elbow: hand.poles[0] };
    if (one) rest.other = { ...(rest.other ?? {}), hand: { at: [0.3, seated ? 0.62 : 0.85, 0.0], bar: g.bar, palm: g.palm, free: true }, elbow: [0.3, -1, -0.2], grip: 0.3 };
    return { rest, far: { shrug, hand: hand.far, elbow: hand.poles[1] }, arc: { hand: hand.arc }, roll: hand.roll, stance: seated ? "seated" : "standing", rides: true,
      effort: effort ?? { pelvis: { at: [0, -0.01, 0.016], pitch: -1 }, chest: -1, neck: 2, head: 2, shrug: 2 }, time: { out: 1.3, back: 2.0 },
      view: view ?? { yaw: -45, tilt: 8, centre: [0, 1.2, 0], width: 2.0, height: 2.4 },
      equipment: [...(typeof equipment === "function" ? equipment(hand, from) : equipment), ...(seated ? bench ?? SEAT_BACK : [])], steps };
  };
  const ohSteps = (lead, tail = []) => [lead, "Point your elbows up and let them sit a little out to the sides, wherever your shoulders are comfortable. Keep your upper arms almost still: your forearms do the moving.", "Bend your elbows to lower the weight behind your head, as far as they comfortably go. How far that is depends on the length of your arms: for most people, the hands end about level with the back of the head.", "Extend your elbows to push the weight back up until your arms are straight.", ...tail, "Keep your ribs down and your back straight: don't arch to push the weight up."];
  const oneDb = (seated) => overhead({ seated, grip: "ham", one: true, equipment: DB(true), steps: ohSteps(`${seated ? "Sit upright on a bench with a back pad" : "Stand tall"} with a dumbbell in one hand, raised over your head with your arm straight and your palm facing forward.`, ["Finish all the reps on one arm, then change. Your free hand can support the working elbow."]) });
  add1("Standing_One-Arm_Dumbbell_Triceps_Extension", oneDb(false));
  add1("Dumbbell_One-Arm_Triceps_Extension", oneDb(true));
  add1("Standing_Dumbbell_Triceps_Extension", overhead({ grip: "two", girdle: 14, x: 0.07, xUp: 0.09, low: BOTH_HANDS.low, high: BOTH_HANDS.high, equipment: [
    { shape: "tube", radius: 0.1, length: 0.05, at: [0, 0.07, 0], turn: 90, on: "hands", colour: "iron" }, { shape: "tube", radius: 0.016, length: 0.17, at: [0, -0.055, 0], turn: 90, on: "hands", colour: "steel" }, { shape: "tube", radius: 0.1, length: 0.05, at: [0, -0.17, 0], turn: 90, on: "hands", colour: "iron" }],
    steps: ohSteps("Stand tall holding one dumbbell upright in both hands, by the top plate, over your head with your arms straight.", ["Both elbows point out by the same amount, all the way."]) }));
  add1("Standing_Overhead_Barbell_Triceps_Extension", overhead({ grip: "rev", x: 0.14, equipment: barbell(), steps: ohSteps("Stand tall holding a barbell over your head with your hands about 20 to 30 cm apart, palms facing forward and your arms straight.", ["This is a heavy, awkward lift: a lighter weight than for a skull crusher is plenty."]) }));
  add1("apogee-seated-barbell-overhead-triceps-extension", overhead({ seated: true, grip: "rev", x: 0.14, equipment: barbell(), steps: ohSteps("Sit upright on a bench with a back pad, holding a barbell over your head with your hands about 20 to 30 cm apart, palms facing forward and your arms straight.", ["The back pad keeps your back from arching."]) }));
  add1("apogee-seated-ez-bar-overhead-extension", overhead({ seated: true, grip: "ez", x: 0.14, equipment: (hand, from) => ezBar({ x: 0.14, y: hand.rest.at[1], z: hand.rest.at[2], roll: from + 90, over: true }), steps: ohSteps("Sit upright on a bench with a back pad, holding an EZ bar by its angled grips over your head with your arms straight.", ["The back pad keeps your back from arching."]) }));
  add1("apogee-standing-ez-bar-overhead-extension", overhead({ grip: "ez", x: 0.14, equipment: (hand, from) => ezBar({ x: 0.14, y: hand.rest.at[1], z: hand.rest.at[2], roll: from + 90, over: true }), steps: ohSteps("Stand with one foot a little ahead of the other, holding an EZ bar by its angled grips over your head with your arms straight.") }));
  // Cable overhead: the cable comes from behind, low or high
  const behindCable = (pulley, parts) => [...parts, { shape: "cable", radius: 0.006, from: [0, pulley, -0.74], on: "hands", colour: "steel" }, ...towerBehind({ z: 1.1, height: 2.3, pulley, reach: 0.36 })];
  const cableOh = (o) => overhead({ view: { yaw: 40, tilt: 8, centre: [0, 1.0, -0.3], width: 2.4, height: 2.6 }, ...o });
  const cohSteps = (what, pulley) => ohSteps(`Stand with your back to a ${pulley} cable, a step or two out in front of it, with one foot ahead of the other. Hold ${what} behind your head with your elbows bent and pointing up.`, ["The cable pulls the same all the way, so there is no easy part: keep it controlled."]).map((t) => t.replace("Bend your elbows to lower the weight behind your head", "Let your hands move back behind your head").replace("push the weight back up", "push the handle up and forward"));
  add1("apogee-overhead-cable-extension-straight-bar", cableOh({ grip: "rev", x: 0.14, equipment: behindCable(0.35, [{ shape: "tube", radius: 0.014, length: 0.5, on: "hands", colour: "steel" }]), steps: cohSteps("a straight bar", "low") }));
  add1("apogee-overhead-cable-extension-bar-high-pulley", cableOh({ grip: "rev", x: 0.14, equipment: behindCable(2.0, [{ shape: "tube", radius: 0.014, length: 0.5, on: "hands", colour: "steel" }]), steps: cohSteps("a straight bar", "high") }));
  add1("apogee-overhead-cable-extension-ez-bar", cableOh({ grip: "ez", x: 0.14, equipment: (hand, from) => behindCable(0.35, ezBar({ x: 0.14, y: hand.rest.at[1], z: hand.rest.at[2], roll: from + 90, over: true, bare: true })), steps: cohSteps("a short EZ bar", "low") }));
  add1("Triceps_Overhead_Extension_with_Rope", cableOh({ grip: "ham", equipment: behindCable(0.35, [rope]), steps: cohSteps("the ends of a rope", "low") }));
  // The same movement as the library's other rope overhead extension (its own written steps kept): the older one pulled the elbows into the head.
  add1("Cable_Rope_Overhead_Triceps_Extension", { ...out["Triceps_Overhead_Extension_with_Rope"], steps: arms.Cable_Rope_Overhead_Triceps_Extension.steps });
  // Seated on a bench without a back pad, so that the cable has a clear way up to the hands
  add1("apogee-seated-overhead-cable-extension-rope", cableOh({ seated: true, bench: SEAT_BENCH, grip: "ham", equipment: behindCable(0.35, [rope]), steps: cohSteps("the ends of a rope", "low").map((t, i) => (i === 0 ? "Sit on a bench without a back pad, with your back to a low cable. Hold the ends of a rope behind your head with your elbows bent and pointing up." : t)) }));
  add1("apogee-one-arm-overhead-cable-extension-high-pulley", cableOh({ grip: "ham", one: true, equipment: [{ shape: "tube", radius: 0.016, length: 0.16, on: "hand", colour: "steel", only: "l" }, { shape: "cable", radius: 0.006, from: [0.2, 2.0, -0.74], on: "hands", side: 1, colour: "steel" }, ...towerBehind({ z: 1.1, height: 2.3, pulley: 2.0, reach: 0.36 })], steps: cohSteps("a handle in one hand", "high").concat("Finish all the reps on one arm, then change.") }));
  add1("Standing_Low-Pulley_One-Arm_Triceps_Extension", cableOh({ grip: "ham", one: true, equipment: [{ shape: "tube", radius: 0.016, length: 0.16, on: "hand", colour: "steel", only: "l" }, { shape: "cable", radius: 0.006, from: [0.2, 0.35, -0.74], on: "hands", side: 1, colour: "steel" }, ...towerBehind({ z: 1.1, height: 2.3, pulley: 0.35, reach: 0.36 })], steps: cohSteps("a handle in one hand", "low").concat("Finish all the reps on one arm, then change.") }));

  // ---- Triceps pushdowns ----
  const PD = { pelvis: { at: [0, 1.0, -0.075], pitch: 7 }, spine: 0, chest: 0, neck: -4, head: -2, shrug: 0, protract: 0, foot: { at: [0.12, 0.105, 0.05], turn: 8 }, knee: [0, 0, 1] };
  const PD_FAR = { pelvis: { at: [0, 0.98, -0.095], pitch: 14 }, chest: 4, neck: -9, head: -4 };
  const pushdown = ({ grip, x = 0.2, parts, steps, one = false, band = false, body = PD, bodyFar = PD_FAR, feet = { foot: { at: [0.13, 0.105, -0.17], turn: 14 } }, ground = [] }) => {
    const g = GRIPS[grip], straight = add(shoulderOf({ ...body, ...bodyFar }), scale(unit([0.1, -1, 0.1]), LIMBS.arm + 0.37));
    const hand = forearm({ elbow: elbowOf(body, [0.14, -1, 0.06]), x, from: 14, to: -82, bar: g.bar, palm: g.palm, farAt: [x, straight[1], straight[2]] });
    const rest = { ...body, hand: hand.rest, elbow: [0.3, -1, -0.3], other: feet };
    if (one) rest.other = { ...rest.other, hand: { at: [0.3, 0.85, -0.05], bar: g.bar, palm: g.palm, free: true }, elbow: [0.3, -1, -0.2], grip: 0.3 };
    const pull = band ? [{ shape: "cable", radius: 0.011, from: [one ? 0.2 : 0, 2.1, 0.42], on: "hands", ...(one ? { side: 1 } : {}), colour: "strap" }, ...[0.3, -0.3].map((x) => ({ shape: "box", size: [0.06, 2.12, 0.06], at: [x, 1.06, 0.45], colour: "frame" })), { shape: "box", size: [0.66, 0.05, 0.06], at: [0, 2.12, 0.45], colour: "frame" }] :
      [{ shape: "cable", radius: 0.006, from: [one ? 0.2 : 0, 2.24, 0.42], on: "hands", ...(one ? { side: 1 } : {}), colour: "steel" }, ...tower({ z: 0.85, height: 2.3, pulley: 2.24, reach: 0.38 })];
    return { rest, far: { ...bodyFar, hand: hand.far }, arc: { hand: hand.arc }, roll: hand.roll, stance: "standing", rides: true,
      effort: { pelvis: { at: [0, -0.014, -0.012], pitch: 3 }, spine: 2, chest: 2, neck: -4, head: 2, shrug: 3 }, time: { out: 1.2, back: 1.8 },
      view: { yaw: 58, tilt: 8, centre: [0, 1.15, 0.35], width: 1.9, height: 2.7 }, equipment: [...ground, ...(typeof parts === "function" ? parts(hand) : parts), ...pull], steps };
  };
  const pdSteps = (what, grip, extra = []) => [`Stand facing a high cable, a step back, with your feet hip width apart and a slight lean forward. Hold ${what} ${grip} with your elbows by your sides.`,
    "Keep your elbows pinned to your sides and your upper arms still: only your forearms move.", "Push the handle down until your arms are straight, and squeeze your triceps.", "Let it rise slowly until your forearms are just past level, without letting your elbows drift forward.", ...extra, "Don't lean over the weight to push it down: if you have to, it's too heavy."];
  const shortBar = [{ shape: "tube", radius: 0.014, length: 0.5, on: "hands", colour: "steel" }];
  add1("Reverse_Grip_Triceps_Pushdown", pushdown({ grip: "sup", parts: shortBar, steps: pdSteps("a straight bar", "with your palms facing up", ["Palms up lets some people feel the triceps more and is harder on the wrists: use a light weight."]) }));
  add1("Triceps_Pushdown_-_V-Bar_Attachment", pushdown({ grip: "ham", parts: [{ shape: "tube", radius: 0.014, length: 0.3, on: "hands", colour: "steel" }], steps: pdSteps("a V-bar", "with your palms facing each other, angled in a little") }));
  add1("apogee-triceps-pushdown-ez-bar", pushdown({ grip: "rev", parts: shortBar, steps: pdSteps("a short EZ bar", "with your palms facing down and a little forward") }));
  add1("apogee-triceps-pushdown-long-rope", pushdown({ grip: "ham", parts: [rope], steps: pdSteps("the ends of a long rope", "with your palms facing each other", ["At the bottom, spread the ends of the rope apart a little to squeeze your triceps."]) }));
  add1("Cable_One_Arm_Tricep_Extension", pushdown({ grip: "sup", one: true, parts: oneHand([handle]), steps: pdSteps("a handle in one hand", "with your palm facing up").concat("Finish all the reps on one arm, then change.") }));
  add1("apogee-one-arm-triceps-pushdown", pushdown({ grip: "rev", one: true, parts: oneHand([handle]), steps: pdSteps("a handle in one hand", "with your palm facing down").concat("Finish all the reps on one arm, then change.") }));
  add1("apogee-band-triceps-pushdown", pushdown({ grip: "rev", band: true, parts: shortBar, steps: pdSteps("the ends of a resistance band anchored high, such as over a door or a pull-up bar, ", "with your palms facing down") }));

  // ---- Triceps kickbacks: bent over, the upper arm along the back, the forearm swings back ----
  const KICK = { pelvis: { at: [0, 0.985, -0.33], pitch: 84 }, spine: 0, chest: -2, neck: -18, head: -6, shrug: 2, protract: 12, foot: { at: [0.2, 0.105, -0.36], turn: 10 }, knee: [0.1, 0, 1] };
  const kick = ({ equipment, steps }) => {
    const hand = forearm({ elbow: elbowOf(KICK, [0.06, 0.2, -1]), x: 0.26, from: -92, to: -192, bar: [0, 0, 1], palm: [-1, 0, 0] });
    return { rest: { ...KICK, hand: hand.rest, elbow: [0.2, 1, -0.4] }, far: { hand: hand.far }, arc: { hand: hand.arc }, roll: hand.roll, stance: "standing", rides: true,
      effort: { pelvis: { at: [0, 0.004, 0], pitch: -1.5 }, chest: -1, neck: 2, head: 2, shrug: 1 }, time: { out: 1.2, back: 1.9 }, view: { yaw: -70, tilt: 12, centre: [0, 0.7, -0.15], width: 2.1, height: 1.9 },
      equipment: typeof equipment === "function" ? equipment(hand) : equipment, steps };
  };
  const kickSteps = (what, tail = []) => [`Stand with your knees slightly bent and lean forward from your hips until your back is almost level, with your back flat and your head in line with it. Hold ${what} with your palms facing each other and your upper arms along your sides.`,
    "Keep your upper arms still and close to your body, in line with your back. Only your forearms move.", "Straighten your elbows to swing your hands back until your arms are straight, and squeeze your triceps.", "Bend your elbows to bring your hands back to the start, slowly, without letting your upper arms drop.", ...tail];
  add1("Standing_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension", kick({ equipment: DB(false), steps: kickSteps("a dumbbell in each hand", ["Use a light weight: the triceps are working at a disadvantage here, and a heavy weight makes you swing."]) }));
  add1("apogee-cable-triceps-kickback", kick({ equipment: [handle, ...[1, -1].map((side) => ({ shape: "cable", radius: 0.006, from: [side * 0.26, 0.18, 1.1], on: "hands", side, colour: "steel" })), ...tower({ z: 1.46, height: 2.3, pulley: 0.18, reach: 0.36 })], steps: kickSteps("a handle attached to a low cable in each hand", ["The cable pulls the same all the way, so the top is no easier than the bottom."]) }));
  add1("apogee-band-triceps-kickback", kick({ equipment: [handle, ...[1, -1].map((side) => ({ shape: "cable", radius: 0.011, from: [side * 0.2, 0.04, 0.4], on: "hands", side, colour: "strap" }))], steps: kickSteps("the ends of a resistance band, with its middle under your feet,") }));
  // ---- Second batch ----
  // Incline and recline cable curls: the cable comes from a low pulley behind the bench
  const behindLow = (z, parts, side) => [...parts, { shape: "cable", radius: 0.006, from: [side ? 0.3 : 0, 0.18, z], on: "hands", ...(side ? { side } : {}), colour: "steel" }, ...towerBehind({ z: 0.36 - z, height: 2.3, pulley: 0.18, reach: 0.36 })];
  const cableInc = (angle, one) => inclineCurl({ angle, grip: "sup", one, equipment: behindLow(-1.1, one ? oneHand([handle]) : [bar], one ? 1 : undefined), steps: [
    inclineLead(angle === 50 ? "45 to 60" : "60", one ? "a handle attached to a low cable behind the bench in one hand" : "a bar attached to a low cable behind the bench", ", palms facing forward"),
    "Curl up without moving your elbows forward. Your upper arms stay where they are.", "Squeeze your biceps at the top, then lower under control until your arms are straight again. The cable keeps the stretch at the bottom, which is the point of this exercise.", ...(one ? ["Finish all the reps on one arm, then change."] : [])] });
  add1("apogee-incline-cable-curl", cableInc(50, false));
  add1("apogee-recline-cable-curl", cableInc(60, false));
  add1("apogee-one-arm-recline-cable-curl", cableInc(60, true));
  // Cable concentration curl: seated, the elbow against the inner thigh
  add1("apogee-cable-concentration-curl", (() => {
    const hand = forearm({ elbow: [0.2, 0.55, 0.21], x: 0.2, from: -86, to: 42, bar: GRIPS.ham.bar, palm: GRIPS.ham.palm });
    return { rest: { pelvis: { at: [0, 0.6, -0.12], pitch: 58 }, spine: 3, chest: 3, neck: -10, head: -6, shrug: 0, protract: 0, hand: hand.rest, elbow: [-0.1, -0.2, -1],
        foot: { at: [0.36, 0.105, 0.45], turn: 20 }, knee: [0.7, 0.5, 1], other: { hand: { at: [0.3, 0.64, 0.26], bar: [0, 0, 1], palm: [0, 1, 0], free: true }, elbow: [1, -0.6, -0.1], grip: 0.3 } },
      far: { hand: hand.far }, arc: { hand: hand.arc }, roll: hand.roll, stance: "seated", rides: true, effort: { chest: -1, neck: 2, head: 2, shrug: 2 }, time: { out: 1.4, back: 2.0 },
      view: { yaw: -35, tilt: 14, centre: [0, 0.6, 0.3], width: 2.0, height: 1.8 },
      equipment: [...oneHand([handle]), { shape: "cable", radius: 0.006, from: [0.2, 0.18, 1.1], on: "hands", side: 1, colour: "steel" }, ...tower({ z: 1.46, height: 2.3, pulley: 0.18, reach: 0.36 }),
        { shape: "box", size: [0.3, 0.07, 0.8], at: [0, 0.455, -0.2], colour: "pad" }, { shape: "box", size: [0.07, 0.4, 0.07], at: [0, 0.2, -0.1], colour: "frame" }, ...[0.1, -0.5].map((z) => ({ shape: "box", size: [0.46, 0.04, 0.07], at: [0, 0.02, z], colour: "frame" }))],
      steps: ["Sit on a bench facing a low cable, with your feet wide and a handle in one hand. Lean forward and rest the back of your upper arm against the inside of your thigh, with your arm hanging straight.", "Keep your upper arm against your thigh: only your forearm moves.",
        "Curl the handle up until your forearm is close to your shoulder, and squeeze your biceps.", "Lower slowly until your arm is straight again. The cable keeps pulling at the bottom.", "Finish all the reps on one arm, then change."] };
  })());
  // Plate and waiter curls: one weight held in both hands
  const plate = [{ shape: "tube", radius: 0.2, length: 0.035, pitch: 90, on: "hands", colour: "iron" }];
  add1("apogee-plate-curl", standing({ grip: "ham", x: 0.2, flare: 0.24, from: -60, equipment: plate, steps: [tall("a weight plate held in both hands by its edges", "in front of your thighs, thumbs on top, palms facing each other"), still,
    "Curl the plate up until your forearms are close to your shoulders, keeping it in front of you, and squeeze your biceps.", lowerBar.replace("it", "the plate"), NO_SWING] }));
  add1("Reverse_Plate_Curls", standing({ grip: "rev", x: 0.2, flare: 0.24, from: -60, equipment: plate, steps: [tall("a weight plate held in both hands by its edges", "in front of your thighs, palms facing down"), still,
    "Curl the plate up until your forearms are close to your shoulders. " + wristStraight, lowerBar.replace("it", "the plate"), NO_SWING] }));
  add1("apogee-waiter-curl", standing({ grip: "sup", x: 0.1, flare: 0.3, from: -60, equipment: [{ shape: "tube", radius: 0.016, length: 0.2, at: [0, 0.09, 0.0], turn: 90, on: "hands", colour: "steel" }, { shape: "tube", radius: 0.07, length: 0.06, at: [0, 0.22, 0], turn: 90, on: "hands", colour: "iron" }, { shape: "tube", radius: 0.07, length: 0.06, at: [0, -0.0, 0], turn: 90, on: "hands", colour: "iron" }],
    steps: [tall("one dumbbell held upright, with both palms cupped under its top plate", "in front of you, elbows by your sides"), still, "Curl the dumbbell up until your forearms are close to your shoulders, keeping it upright and your palms cupped under it. Squeeze your biceps.", lowerDb.replace("them", "it"), NO_SWING] }));
  add1("Close-Grip_EZ-Bar_Curl_with_Band", ezCurl({ x: 0.11, extra: [1, -1].map((side) => ({ shape: "cable", radius: 0.011, from: [side * 0.6, 0.03, -0.04], on: "hands", side, offset: [side * 0.49, 0, 0], colour: "strap" })),
    steps: ezSteps("Stand on the middle of a resistance band and loop its ends over the ends of the bar, outside the plates. Hold the inner grips, so that your hands are close together.", "Stand tall holding an EZ bar by its angled grips") }));
  // Triceps
  add1("Kettlebell_Overhead_Triceps_Extension", overhead({ grip: "two", girdle: 14, x: 0.07, xUp: 0.09, low: BOTH_HANDS.low, high: BOTH_HANDS.high, equipment: [{ shape: "kettlebell", on: "hands", colour: "iron" }],
    steps: ohSteps("Stand tall holding a kettlebell upside down by its horns, or right way up by its handle, in both hands over your head with your arms straight.", ["Both elbows point out by the same amount, all the way."]) }));
  const bandBehind = [1, -1].map((side) => ({ shape: "cable", radius: 0.011, from: [side * 0.13, 0.03, -0.04], on: "hands", side, colour: "strap" }));
  add1("Speed_Band_Overhead_Triceps", cableOh({ grip: "ham", equipment: [rope, ...bandBehind], steps: ohSteps("Stand on the middle of a resistance band with one foot ahead of the other, and hold its ends behind your head with your elbows bent and pointing up.", ["The band pulls harder the higher you go, so the top is the hardest part."]) }));
  add1("Low_Cable_Triceps_Extension", cableOh({ grip: "rev", x: 0.14, equipment: behindCable(0.35, [{ shape: "tube", radius: 0.014, length: 0.5, on: "hands", colour: "steel" }]), steps: cohSteps("a straight bar", "low") }));
  add1("Tate_Press", skull({ grip: "ham", x: 0.3, tilt: 0, from: 95, to: -5, hint: [0.1, 1, -0.4], equipment: DB(false), steps: [`${skullLead} Hold a dumbbell in each hand over your chest with your arms straight and your palms facing your feet.`, "Let your elbows point out to the sides, and keep your upper arms still and pointing up: only your forearms move.",
    "Bend your elbows to lower the dumbbells until their inner ends touch your chest.", "Extend your elbows to push them back up.", "Use a weight you can control: the dumbbells are lowered towards your chest, so use a spotter on heavy sets."] }));
  // ---- Last arm batch (2026-12-22, third thread): decline skull crushers and supported kickbacks ----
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
  const DECLINE_BODY = { ...LYING, pelvis: { at: [0, 0.78, 0], pitch: -110 }, foot: { at: [0.13, 0.64, 0.62], turn: 14 }, knee: [0.2, 1, 0.1] };
  const declineSkull = (o) => skull({ body: DECLINE_BODY, bench: declineBench, from: 118, to: 220, view: { yaw: -52, tilt: 16, centre: [0, 0.8, -0.35], width: 2.4, height: 1.9 }, ...o });
  const declineLead = "Lie back on a bench set to a slight decline, about 15 to 30 degrees, and hook your legs in at the high end.";
  const declineSteps = (what, extra = []) => [`${declineLead} Hold ${what} over your shoulders with your arms straight, then tilt your upper arms back a little, so that the weight is over your forehead rather than your face.`,
    "Keep your upper arms still and pointing up: only your forearms move. Your elbows stay pointing at the ceiling, not out to the sides.",
    "Bend your elbows to lower the weight until it is just past the top of your head, or until you feel a good stretch in the backs of your arms.",
    "Extend your elbows to push the weight back up, without letting your upper arms swing.", ...extra,
    "Use a weight you can control: with your head low, a failed rep is lowered towards your head, so use a spotter on heavy sets. A steeper decline adds nothing for your triceps and makes the weight harder to control."];
  add1("Decline_EZ_Bar_Triceps_Extension", declineSkull({ equipment: ezOver(0.14), steps: declineSteps("an EZ bar by its angled grips with your palms facing forward") }));
  add1("Decline_Dumbbell_Triceps_Extension", declineSkull({ grip: "ham", x: 0.2, equipment: DB(false), steps: declineSteps("a dumbbell in each hand with your palms facing each other") }));

  // Kickbacks with a supported body. `dir` is the upper arm's direction: along the back, a little above it.
  const kickArm = ({ body, dir, equipment, steps, one = false, other, bench = [], stance = "standing", view }) => {
    const toDeg = Math.atan2(dir[1], dir[2]) / DEG, far = toDeg > 0 ? toDeg - 360 : toDeg;
    const hand = forearm({ elbow: elbowOf(body, dir), x: 0.26, from: far + 100, to: far, bar: [0, 0, 1], palm: [-1, 0, 0] });
    const rest = { ...body, hand: hand.rest, elbow: [0.2, 1, -0.4], ...(one ? { other } : {}) };
    return { rest, far: { hand: hand.far }, arc: { hand: hand.arc }, roll: hand.roll, stance, rides: true,
      effort: { pelvis: { at: [0, 0.004, 0], pitch: -1.5 }, chest: -1, neck: 2, head: 2, shrug: 1 }, time: { out: 1.2, back: 1.9 },
      view: view ?? { yaw: -70, tilt: 12, centre: [0, 0.7, -0.15], width: 2.1, height: 1.9 },
      equipment: [...(typeof equipment === "function" ? equipment(hand) : equipment), ...bench], steps };
  };
  const ROW_BENCH = [
    { shape: "box", size: [0.3, 0.07, 1.2], at: [-0.17, 0.413, -0.14], colour: "pad" },
    { shape: "box", size: [0.07, 0.05, 1.08], at: [-0.17, 0.35, -0.14], colour: "frame" },
    ...[0.3, -0.58].flatMap((z) => [{ shape: "box", size: [0.06, 0.33, 0.06], at: [-0.17, 0.175, z], colour: "frame" }, { shape: "box", size: [0.4, 0.04, 0.07], at: [-0.17, 0.02, z], colour: "frame" }]),
  ];
  add1("Standing_Bent-Over_One-Arm_Dumbbell_Triceps_Extension", kickArm({ body: KICK, dir: [0.06, 0.2, -1], one: true, equipment: DB(true), bench: ROW_BENCH,
    other: { upright: undefined, hand: { at: [0.2, 0.449, 0.27], bar: [-1, 0, 0], palm: [0, -1, 0] }, elbow: [0.6, 0, -1], protract: 0, grip: 0, foot: { at: [0.13, 0.105, -0.55], turn: 10 }, knee: [0.1, 0, 1] },
    steps: ["Stand beside a flat bench with your feet apart, one foot a little behind the other, lean forward from your hips and rest your free hand on the bench. Keep your back flat and your head in line with it. Hold a dumbbell in your other hand with your palm facing in and your upper arm along your side.",
      "Keep your upper arm still and close to your body, in line with your back. Only your forearm moves.", "Straighten your elbow to swing your hand back until your arm is straight, and squeeze your triceps.",
      "Bend your elbow to bring the dumbbell back to the start, slowly, without letting your upper arm drop. Finish all the reps on one arm, then change.", "Use a light weight: the triceps are working at a disadvantage here, and a heavy weight makes you swing."] }));
  const SEATK = { pelvis: { at: [0, 0.6, -0.12], pitch: 55 }, spine: 0, chest: -2, neck: -14, head: -6, shrug: 2, protract: 8, foot: { at: [0.2, 0.105, 0.3], turn: 10 }, knee: [0.15, 1, 0.4] };
  const kneeHand = { hand: { at: [0.2, 0.66, 0.22], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.9, -0.2, -0.3], grip: 0.3 };
  const seatKick = (one, steps) => kickArm({ body: SEATK, dir: [0.06, -0.32, -0.82], one, other: kneeHand, stance: "seated", equipment: DB(one), bench: SEAT_BENCH,
    view: { yaw: -60, tilt: 10, centre: [0, 0.6, -0.1], width: 2.0, height: 1.7 }, steps });
  const seatKickSteps = (what, tail = []) => [`Sit on the end of a bench with your feet flat and apart, and lean forward from your hips about halfway to level, with your back flat and your head in line with it. Hold ${what} with your palms facing each other and your upper ${what.includes("each") ? "arms" : "arm"} along your side${what.includes("each") ? "s" : ""}.`,
    "Keep your upper arms still and close to your body, in line with your back. Only your forearms move.", "Straighten your elbows to swing your hands back until your arms are straight, and squeeze your triceps.",
    "Bend your elbows to bring the dumbbells back to the start, slowly, without letting your upper arms drop.", ...tail];
  add1("Seated_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension", seatKick(false, seatKickSteps("a dumbbell in each hand", ["Sitting takes away the leg drive, so use a light weight and keep it strict."])));
  add1("Seated_Bent-Over_One-Arm_Dumbbell_Triceps_Extension", seatKick(true, seatKickSteps("a dumbbell in one hand", ["Rest your other hand on your knee. Finish all the reps on one arm, then change."])));
  add1("apogee-one-arm-cable-triceps-kickback", kickArm({ body: KICK, dir: [0.06, 0.2, -1], one: true, bench: ROW_BENCH,
    equipment: [...oneHand([handle]), { shape: "cable", radius: 0.006, from: [0.26, 0.18, 1.1], on: "hands", side: 1, colour: "steel" }, ...tower({ z: 1.46, height: 2.3, pulley: 0.18, reach: 0.36 })],
    other: { upright: undefined, hand: { at: [0.2, 0.449, 0.27], bar: [-1, 0, 0], palm: [0, -1, 0] }, elbow: [0.6, 0, -1], protract: 0, grip: 0, foot: { at: [0.13, 0.105, -0.55], turn: 10 }, knee: [0.1, 0, 1] },
    steps: ["Stand facing a low cable, a step or two back, with one foot a little behind the other. Lean forward from your hips and rest your free hand on a bench. Keep your back flat. Hold the handle in your other hand with your palm facing in and your upper arm along your side.",
      "Keep your upper arm still and close to your body, in line with your back. Only your forearm moves.", "Straighten your elbow to swing your hand back until your arm is straight, and squeeze your triceps.",
      "Bend your elbow to bring the handle back to the start, slowly, without letting your upper arm drop. Finish all the reps on one arm, then change.", "The cable pulls the same all the way, so the top is no easier than the bottom."] }));
  // Kneeling pushdown
  const KNEEL_PD = { pelvis: { at: [0, 0.58, -0.04], pitch: 7 }, spine: 0, chest: 0, neck: -4, head: -2, shrug: 0, protract: 0, foot: { at: [0.12, 0.2, -0.41], turn: 0, pitch: 80 }, knee: [0.1, -1, 0.3] };
  const KNEEL_PD_FAR = { pelvis: { at: [0, 0.57, -0.06], pitch: 14 }, chest: 4, neck: -9, head: -4 };
  add1("Kneeling_Cable_Triceps_Extension", pushdown({ grip: "ham", parts: [rope], body: KNEEL_PD, bodyFar: KNEEL_PD_FAR, feet: {}, ground: [{ shape: "box", size: [0.5, 0.06, 0.9], at: [0, 0.03, -0.1], colour: "pad" }],
    steps: ["Kneel on a soft pad facing a high cable, a little back from it, with your hips over your knees and a slight lean forward. Hold the ends of a rope with your palms facing each other and your elbows by your sides.",
      "Keep your elbows pinned to your sides and your upper arms still: only your forearms move.", "Push the rope down until your arms are straight, and squeeze your triceps. At the bottom, spread the ends of the rope a little.",
      "Let it rise slowly until your forearms are a little above level, without letting your elbows come forward.", "Kneeling takes the legs out of it: don't rock back onto your heels to push the weight down."] }));
  // Standing concentration curl: hinged forward, one arm hanging, the other hand on the thigh
  const CONC = { pelvis: { at: [0, 0.95, -0.25], pitch: 50 }, spine: 0, chest: -2, neck: -10, head: -4, shrug: 0, protract: 4, foot: { at: [0.3, 0.105, 0.0], turn: 20 }, knee: [0.4, 0, 1] };
  {
    const base = standing({ grip: "sup", one: true, equipment: DB(true), body: CONC, flare: 0.08, x: elbowOf(CONC, [0.08, -1, 0])[0], zdir: 0, view: { yaw: -60, tilt: 10, centre: [0, 0.8, 0], width: 2.0, height: 2.0 }, steps: [
      "Stand with your feet wider than your shoulders and your knees slightly bent. Hinge forward from your hips until your back is at about 45 degrees, with your back flat, and rest your free hand on your thigh. Let a dumbbell in your other hand hang straight down from your shoulder, palm facing forward.",
      "Keep your upper arm still and pointing straight down: only your forearm moves.", "Curl the dumbbell up until your forearm is close to your shoulder, and squeeze your biceps.",
      "Lower it slowly until your arm is straight again. Finish all the reps on one arm, then change.", "Bracing your body takes away the swing, so use a lighter weight than for a standing curl."] });
    base.rest.other = { hand: { at: [0.3, 0.68, -0.02], bar: [0, 0, 1], palm: [0, 1, 0], free: true }, elbow: [1, -0.3, -0.5], grip: 0.3 };
    add1("Standing_Concentration_Curl", base);
  }
  // ---- Two-cable curls: standing between two high pulleys, the arms out to the sides and the forearms swinging up beside the head ----
  const cableLateral = ({ up, steps }) => {
    const sh = shoulderOf(STAND), dir = unit([1, up, -0.1]), elbow = add(sh, scale(dir, LIMBS.arm));
    const hand = (a) => [elbow[0] + 0.378 * Math.cos(a * DEG), elbow[1] + 0.378 * Math.sin(a * DEG), elbow[2]];
    const rot = (v, a) => [v[0] * Math.cos(a * DEG) - v[1] * Math.sin(a * DEG), v[0] * Math.sin(a * DEG) + v[1] * Math.cos(a * DEG), v[2]];
    const a0 = Math.atan2(dir[1], dir[0]) / DEG - 0, a1 = 128;
    return { rest: { ...STAND, hand: { at: hand(a0), bar: [0, 0, -1], palm: rot([0, 1, 0], a0) }, elbow: [0.3, -1, 0.2], other: {} }, far: { hand: { at: hand(a1), bar: [0, 0, -1], palm: rot([0, 1, 0], a1) } },
      arc: { hand: elbow }, stance: "standing", rides: true, effort: { neck: 2, head: 2, shrug: 2 }, time: { out: 1.3, back: 2.0 },
      view: { yaw: -20, tilt: 8, centre: [0, 1.2, 0], width: 3.0, height: 2.6 },
      equipment: [...[1, -1].flatMap((side) => [{ shape: "cable", radius: 0.006, from: [side * 1.15, 2.1, 0], on: "hands", side, colour: "steel" },
        { shape: "box", size: [0.12, 2.3, 0.1], at: [side * 1.15, 1.15, 0], colour: "frame" }, { shape: "box", size: [0.3, 0.9, 0.1], at: [side * 1.15, 0.45, 0.0], colour: "iron" }]), handle], steps };
  };
  const latSteps = (lead) => [lead, "Keep your upper arms level where they are, in line with your shoulders, and still: only your forearms move.",
    "Curl the handles in towards your head until your hands are beside your ears, and squeeze your biceps.", "Lower slowly until your arms are straight again. The cable keeps pulling at the bottom.", "Use a light weight: your arms are held up without any help."];
  add1("High_Cable_Curls", cableLateral({ up: 0, steps: latSteps("Stand between two high cables, with a handle in each hand and your arms out to the sides at shoulder height, palms facing up.") }));
  add1("Overhead_Cable_Curl", cableLateral({ up: 0.5, steps: latSteps("Stand between two high cables, with a handle in each hand and your arms out to the sides and a little above shoulder height, palms facing up.") }));
  // Hammer (multi-grip) bar curl: parallel handles, palms facing each other
  const swissBar = ({ x, y, z, roll }) => {
    const along = spin([0, 0, 1], roll), h = 0.07, p = (t, side = 1, dx = 0) => [side * x + dx * side, y + t * along[1], z + t * along[2]];
    const piece = (ends, radius = 0.014, colour = "steel") => ({ shape: "tube", radius, ends, on: "grip", colour });
    return [...[1, -1].flatMap((side) => [piece([p(-h, side), p(h, side)], 0.016), piece([p(h, side), p(h, side, 0.45)]), piece([p(h, side, 0.38), p(h, side, 0.5)], 0.026), piece([p(h, side, 0.42), p(h, side, 0.47)], 0.13, "iron")]),
      piece([p(-h, 1), p(-h, -1)]), piece([p(h, 1), p(h, -1)])];
  };
  add1("apogee-hammer-bar-curl", standing({ grip: "ham", x: 0.2, flare: 0.3, equipment: (hand, from) => swissBar({ x: 0.2, y: hand.rest.at[1], z: hand.rest.at[2], roll: from + 90 }), steps: [
    tall("a multi-grip (hammer) bar by its parallel handles", "in front of your thighs, palms facing each other"), still,
    "Curl the bar up until your forearms are close to your shoulders, keeping your palms facing each other all the way.", lowerBar, NO_SWING] }));
  // Cross-body dumbbell extension: lying, the upper arm up, the forearm swings across to the opposite shoulder
  {
    const body = LYING, shoulder = shoulderOf(body), elbow = elbowOf(body, [0, 1, -0.15]);
    const target = [-shoulder[0] - 0.03, shoulder[1] + 0.1, shoulder[2] + 0.06];
    const farDir = unit(sub3(target, elbow)), restDir = unit([0.02, 1, 0.12]);
    const at = (d) => add(elbow, scale(d, 0.37));
    const bar = scale(unit(cross3(restDir, farDir)), -1), palmOf = (d) => unit(sub3(farDir, scale(restDir, dot3(farDir, restDir)))) && d;
    const palm0 = unit(sub3(farDir, scale(restDir, dot3(farDir, restDir))));
    const palm1 = scale(restDir, -1);
    void palmOf;
    add1("apogee-dumbbell-cross-body-triceps-extension", { rest: { ...body, hand: { at: at(restDir), bar, palm: palm0 }, elbow: [0.5, 1, 0], other: { hand: { at: [0.3, 0.5, 0.1], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.6, -0.4, 0.4], grip: 0.3 } },
      far: { hand: { at: at(farDir), bar, palm: palm1 } }, arc: { hand: elbow }, lowers: true, stance: "lying", rides: true,
      effort: { chest: -1.5, neck: 1, head: 2, shrug: 3 }, time: { out: 1.9, back: 1.3 }, view: { yaw: -52, tilt: 16, centre: [0, 0.85, -0.45], width: 2.0, height: 1.8 },
      equipment: [...DB(true), ...FLAT_BENCH], steps: [`${skullLead} Hold a dumbbell in one hand over your shoulder with your arm straight and your palm facing across your body, and rest your other hand on your chest.`,
        "Keep your upper arm still and pointing up: only your forearm moves. Your elbow stays pointing at the ceiling.", "Bend your elbow to lower the dumbbell across your body, until it is next to your opposite shoulder.",
        "Extend your elbow to push the dumbbell back up in the same arc, without letting your upper arm swing. Finish all the reps on one arm, then change.",
        "Use a weight you can control: the dumbbell is lowered next to your neck, so use a spotter on heavy sets."] });
  }
  // Katana extension: each hand holds the cable from the OPPOSITE tower, so the cables cross behind the head
  const towerSide = (side) => [{ shape: "box", size: [0.12, 2.3, 0.1], at: [side * 1.15, 1.15, -1.0], colour: "frame" }, { shape: "box", size: [0.3, 0.9, 0.1], at: [side * 1.15, 0.45, -1.0], colour: "iron" }];
  add1("apogee-katana-triceps-extension", cableOh({ grip: "ham", view: { yaw: 150, tilt: 10, centre: [0, 1.1, -0.4], width: 3.0, height: 2.6 },
    equipment: [handle, ...[1, -1].map((side) => ({ shape: "cable", radius: 0.006, from: [-side * 1.15, 1.3, -1.0], on: "hands", side, colour: "steel" })), ...towerSide(1), ...towerSide(-1)],
    steps: ["Stand between two cable towers with the cables set at about chest height, facing away from them. Take the cable from the opposite tower in each hand (right hand to the left tower, left hand to the right tower), step forward a couple of steps, and bring your hands behind your head with your elbows pointing at the ceiling.",
      "Point your elbows up and a little out to the sides, and keep your upper arms almost still: your forearms do the moving.", "Bend your elbows slowly, as far as they comfortably go, then extend your arms fully, so that your arms and the cables form one line.",
      "Squeeze your triceps at the top. Don't use momentum, keep a stable stance and don't arch your lower back."] }));
  if (arms?.Machine_Triceps_Extension) add1("apogee-plate-loaded-triceps-extension", { ...arms.Machine_Triceps_Extension, steps: arms.Machine_Triceps_Extension.steps.map((t) => t.replace("handles", "handles of the plate-loaded machine")) });
  return out;
};
