// Demos whose hands were placed so that no wrist could do it: a level forearm on a level handle that runs the same way, a thumb on the wrong side,
// or hands that hung in the air next to the handles of their machine. body-rig.js stops a wrist where a person's stops (`WRIST`); this puts the
// handle and the hand where the wrist is close to straight. Pure: changes the hands, the elbows and the handles, never the movement of the body.

import { add, sub, scale, unit, dot, length, rotate, trunkOf } from "./body-rig.js";
import { FRONT_RACK } from "./exercise-demos-olympic.js";
import { layered, whenOpened } from "./when-opened.js";

const UP = [0, 1, 0], IN = [-1, 0, 0], DOWN = [0, -1, 0];
const OVER = { bar: IN, palm: DOWN, free: true }; // over a level bar that runs from side to side
const POST = { bar: UP, palm: IN, free: true }; // round an upright handle, the thumb on top

// `hand`, `elbow`: changed in every pose that has them; `other`: the same for the other hand. `far`: what differs at the far end.
// `handle`: half its length; the fixed level handle under the hand is turned with it, and what it is
// fixed to follows. `was`: where that handle is, for hands that were not on it.
const SEAT = { hand: { at: [0.32, 0.52, 0.02], bar: [0, 0.8, 0.6], palm: IN, free: true }, elbow: [0.4, -0.5, -1], handle: 0.08 };
const LEG_PRESS = { hand: { at: [0.31, 0.5, -0.42], bar: [0, 0.93, 0.36], palm: IN, free: true }, elbow: [0.5, -1, -0.3], handle: 0.08, was: [0.31, 0.48, -0.3] };
const REST_HAND = { bar: [0, 0, 1], palm: IN, free: true };

const TABLE = {
  Thigh_Adductor: SEAT, Thigh_Abductor: SEAT, "apogee-plate-loaded-hip-adductors": SEAT, "apogee-plate-loaded-hip-abductors": SEAT,
  Leg_Extensions: SEAT, "Single-Leg_Leg_Extension": SEAT, "apogee-iso-lateral-leg-extension": SEAT, "apogee-plate-loaded-leg-extension": SEAT,
  "apogee-reclined-leg-extension": SEAT,
  ...Object.fromEntries(["seed-seated-leg-curl", "apogee-plate-loaded-seated-leg-curl", "apogee-one-leg-seated-leg-curl"].map((id) => [id,
    { hand: { at: [0.31, 0.94, 0.24], bar: [0, 0.98, -0.18], palm: IN, free: true }, elbow: [0.4, -1, -0.2] }])),
  ...Object.fromEntries(["seed-leg-press", "Calf_Press", "Calf_Press_On_The_Leg_Press_Machine", "Lying_Machine_Squat", "Narrow_Stance_Leg_Press",
    "apogee-45-degree-calf-raise", "apogee-glute-squat-machine", "apogee-iso-lateral-leg-press", "apogee-leg-press-high-and-wide-feet", "apogee-leg-press-low-feet",
    "apogee-linear-leg-press", "apogee-one-leg-leg-press", "apogee-one-leg-leg-press-calf-raise", "apogee-pendulum-leg-press", "apogee-pivot-leg-press"].map((id) => [id, LEG_PRESS])),
  ...Object.fromEntries(["Lying_Leg_Curls", "apogee-dumbbell-leg-curl", "apogee-iso-lateral-leg-curl", "apogee-one-leg-lying-leg-curl", "apogee-plate-loaded-lying-leg-curl"]
    .map((id) => [id, { hand: { at: [0.27, 0.42, 0.76], bar: [0, 0.6, 0.8], palm: IN, free: true }, elbow: [0.6, -0.4, -0.6], handle: 0.09 }])),
  // Upright handles in front of the body.
  ...Object.fromEntries(["seed-standing-calf-raise", "apogee-plate-loaded-standing-calf-raise", "apogee-one-leg-standing-calf-raise-machine"].map((id) => [id,
    { hand: { at: [0.26, 1.32, 0.35], ...POST } }])),
  // A level bar from side to side.
  ...Object.fromEntries(["apogee-bodyweight-calf-raise", "apogee-single-leg-calf-raise", "Standing_Leg_Curl", "apogee-cable-leg-curl",
    "apogee-one-leg-standing-leg-curl-cable", "apogee-plate-loaded-standing-leg-curl", "Cable_Hip_Adduction", "apogee-cable-hip-abduction"].map((id) => [id, { hand: OVER }])),
  ...Object.fromEntries(["Weighted_Squat", "apogee-belt-squat", "apogee-one-leg-belt-squat"].map((id) => [id,
    { hand: { at: [0.27, 1.4, 0.39], ...OVER }, handle: 0.09 }])),
  "apogee-belt-squat-split-squat": { hand: OVER, handle: 0.09 },
  // Handles on the arms of a dip machine, tipped up at the front.
  Dip_Machine: { hand: { bar: [0, 0.8, 0.6], palm: IN, free: true }, far: { hand: { bar: [0, 0.96, 0.27] } }, handle: 0.08 },
  "apogee-plate-loaded-seated-dip": { hand: { bar: [0, 0.8, 0.6], palm: IN, free: true }, far: { hand: { bar: [0, 0.96, 0.27] } }, handle: 0.08 },
  ...Object.fromEntries(["Upright_Barbell_Row", "Upright_Cable_Row", "Upright_Row_-_With_Bands", "Smith_Machine_Upright_Row"].map((id) => [id, { hand: {}, wide: 0.31 }])),
  // What is drawn at the hand here belongs to the machine, and does not turn with the wrist.
  "apogee-pec-deck-forearm-pads": { still: true }, "apogee-landmine-lateral-raise": { still: true },
  ...Object.fromEntries(["Knee_Hip_Raise_On_Parallel_Bars", "apogee-captains-chair-leg-raise", "apogee-captains-chair-oblique-knee-raise"].map((id) => [id,
    { hand: POST, handle: 0.08 }])),
  Donkey_Calf_Raises: { hand: { bar: IN } },
  // Kettlebells: the thumbs point to each other, and the free arm hangs loose.
  ...Object.fromEntries(["One-Arm_Kettlebell_Clean", "Bottoms-Up_Clean_From_The_Hang_Position", "Kettlebell_Hang_Clean", "Kettlebell_Dead_Clean",
    "One-Arm_Kettlebell_Snatch", "apogee-dumbbell-snatch"].map((id) => [id, { other: REST_HAND, otherElbow: [0.9, 0, -0.5],
    ...(id.includes("natch") ? { far: { elbow: [1, 0, 0.2] } } : {}) }])),
  Double_Kettlebell_Snatch: { far: { elbow: [1, 0, 0.2] } },
  "apogee-cable-step-up": { hand: { free: true } },
  "One-Arm_Kettlebell_Swings": { hand: { bar: IN }, other: REST_HAND },
  Kettlebell_Sumo_High_Pull: { hand: { bar: IN, palm: [0, 0, -1] }, far: { hand: { bar: IN, palm: [0, -0.7, -0.7] } } },
  "apogee-one-arm-machine-shoulder-press": { other: { bar: [0, 0, -1], palm: IN, free: true } },
  // A dumbbell across the thigh, held from above.
  "Dumbbell_Seated_One-Leg_Calf_Raise": { hand: OVER }, "apogee-dumbbell-seated-calf-raise": { hand: OVER },
  Runners_Stretch: { hand: OVER },
  // Bars and dumbbells on the front of the shoulders: the elbows in front, not over the head. Under a bar the hands lie back, as after a clean.
  ...Object.fromEntries(["Front_Barbell_Squat", "Front_Barbell_Squat_To_A_Bench", "Front_Squat_Clean_Grip", "apogee-paused-front-squat", "apogee-front-rack-barbell-lunge", "apogee-smith-machine-front-squat"]
    .map((id) => [id, { rack: true }])),
  "apogee-dumbbell-front-squat": { hand: { bar: [0, 0, -1], palm: IN, free: false }, lift: [0.08, 0.16, 0], elbow: [0.3, -0.5, 1] },
  Band_Good_Morning: { hand: { at: [0.28, 1.5, 0.25], bar: [0, 0, -1], palm: IN, free: false }, elbow: [0.3, -1, 0.5] },
  // Hands that hold a foot or a head, prop the body up on its side or cup a dumbbell overhead: placed to the degree already.
  ...Object.fromEntries(["Cocoons", "Side_Jackknife", "Side-Lying_Floor_Stretch", "apogee-plank-shoulder-tap", "Latissimus_Dorsi-SMR", "Quad_Stretch",
    "On_Your_Side_Quad_Stretch", "Side_Lying_Groin_Stretch", "apogee-smith-machine-push-up",
    "Kettlebell_Overhead_Triceps_Extension", "Seated_Triceps_Press", "Standing_Dumbbell_Triceps_Extension"].map((id) => [id, { hand: { placed: true }, other: { placed: true } }])),
  Svend_Press: { hand: { bar: UP } },
  "apogee-wall-push-up": { elbow: [0.6, -0.5, -1], far: { elbow: [1, -0.5, -0.2] } },
};

const near = (a, b) => length(sub(a, b)) < 0.05;
// The handle: every fixed tube that runs through the hand, and what ends at one of its ends.
const reset = (demo, hand, half, was = demo.rest.hand.at) => {
  const along = unit(hand.bar ?? demo.rest.hand.bar), at = hand.at ?? demo.rest.hand.at;
  const moved = new Map(), flip = ([x, y, z]) => [-x, y, z];
  const runsThrough = ([a, b]) => { const way = unit(sub(b, a)), on = dot(sub(was, a), way); return on > -0.02 && on < length(sub(b, a)) + 0.02 && near(add(a, scale(way, on)), was); };
  const parts = demo.equipment.map((part) => {
    if ((part.on ?? "lever") !== "lever" || part.ends === undefined || length(sub(...part.ends)) > 0.3 || part.ends[0][0] < 0 || Math.abs(part.ends[0][1] - part.ends[1][1]) > 0.05 || !runsThrough(part.ends)) return part;
    const way = unit(sub(part.ends[1], part.ends[0])), sign = dot(way, along) < 0 ? -1 : 1;
    const ends = [-half, half].map((s) => add(at, scale(along, s * sign)));
    part.ends.forEach((end, i) => moved.set(end, ends[i]));
    moved.set(was, ends[0][1] < ends[1][1] ? ends[0] : ends[1]); // a post that ended in the middle of it
    return { ...part, ends };
  });
  const follow = (end) => { for (const [from, to] of moved) if (near(from, end)) return to; return end; };
  return parts.map((part, i) => {
    const old = demo.equipment[i];
    if (part !== old || (old.on ?? "lever") !== "lever" || old.ends === undefined || length(sub(...old.ends)) > 0.6) return part;
    return { ...part, ends: old.ends.map((end) => (end[0] < 0 ? flip(follow(flip(end))) : follow(end))) };
  });
};

const corrected = (demo, { hand, elbow, other, otherElbow, handle, was, wide, lift, still, far }) => {
  const placed = (own) => ({ ...own, ...hand, ...(own.at === undefined ? {} : wide !== undefined ? { at: [wide, own.at[1], own.at[2]] } : lift !== undefined ? { at: add(own.at, lift) } : {}) });
  const poseOf = (pose, more) => pose && ({ ...pose,
    ...(pose.hand && hand ? { hand: { ...placed(pose.hand), ...more?.hand } } : {}),
    ...(pose.elbow && (more?.elbow ?? elbow) ? { elbow: more?.elbow ?? elbow } : {}),
    ...(pose.other?.hand && other ? { other: { ...pose.other, hand: { ...pose.other.hand, ...(pose.other.hand.bar === undefined && pose !== demo.rest ? {} : other) }, ...(pose.other.elbow && otherElbow ? { elbow: otherElbow } : {}) } } : {}) });
  const steps = (list) => list.map(([at, pose]) => [at, poseOf(pose)]);
  return { ...demo, rest: poseOf(demo.rest), ...(demo.far === undefined ? {} : { far: poseOf(demo.far, far) }),
    ...(demo.through === undefined ? {} : { through: steps(demo.through) }), ...(demo.back === undefined ? {} : { back: steps(demo.back) }),
    ...(handle === undefined ? {} : { equipment: reset(demo, hand, handle, was) }),
    ...(lift === undefined ? {} : { equipment: demo.equipment.map((part) => (part.on === "chest" ? { ...part, at: add(part.at, part.at[0] < 0 ? [-lift[0], lift[1], lift[2]] : lift) } : part)) }),
    ...(still === undefined ? {} : { equipment: demo.equipment.map((part) => (part.on === "hand" ? { ...part, still } : part)) }) };
};

// The bar on the front of the shoulders in the place, and with the hands, of the Olympic lifts. A bar on rails keeps its own path; the hands still turn with the ribcage.
const racked = (demo) => {
  const { hand, ...arms } = FRONT_RACK, fixed = demo.rest.hand.frame === "chest";
  const poseOf = (pose) => {
    if (fixed) return pose.hand === undefined ? pose : { ...pose, ...arms, hand: { ...hand, frame: "chest" } };
    const { turn } = trunkOf(pose).chest, way = (v) => rotate(turn, v);
    return { ...pose, ...arms, elbow: way(arms.elbow), hand: { ...hand, at: [hand.at[0], ...pose.hand.at.slice(1)], bar: way(hand.bar), palm: way(hand.palm) } };
  };
  const steps = (list) => list.map(([at, pose]) => [at, poseOf(pose)]), whole = (pose) => ({ ...demo.rest, ...pose });
  return { ...demo, rest: poseOf(demo.rest), far: fixed ? poseOf(demo.far) : poseOf(whole(demo.far)), through: steps(demo.through), back: steps(demo.back),
    equipment: demo.equipment.map((part) => (part.on === "chest" ? { ...part, at: [part.at[0], hand.at[1], hand.at[2]] } : part)) };
};

// Bars so thick that a hand placed as on a normal bar would be inside them, by their radius.
const THICK_BARS = { Axle_Deadlift: 0.028, "apogee-fat-grip-barbell-curl": 0.035 };
const thickened = (demo, thick) => ({ ...demo, rest: { ...demo.rest, thick } });

// The demos of `built` with those hands corrected.
export const wristDemos = (built) => layered(whenOpened(TABLE, (id, how) => (how.rack ? racked(built[id]) : corrected(built[id], how))), whenOpened(THICK_BARS, (id, thick) => thickened(built[id], thick)));
