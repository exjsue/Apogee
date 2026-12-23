// Lateral, front and overhead raises whose shoulders move the way people's do (2026-12-23). The arm used to swing about a shoulder that all but stood
// still, and that was highest half way up instead of at the top. exercise-demos.js builds each raise as before (its grip, path, equipment and steps);
// this file then lays the shoulder girdle's own part over it, by the same rule for every variation.
//
// The rule: how high and how far back the shoulder is follows from how high the arm is, and in which plane it goes up.
// - Measured with pins in the bones (doi.org/10.2106/JBJS.G.01483): from arm at the side to arm at 120 degrees the blade turns up about 39 degrees and the
//   collarbone goes up about 6 and back about 16; out to the side the collarbone is about 4 degrees higher, and half way up 15 further back, than to the front.
// - The collarbone starts to go back at about 25 degrees of arm in the plane of the blade, at about 50 to the front (McClure and others 2001, J Shoulder Elbow Surg 10:269).
// - Worked out from that: this skeleton has one bone from breastbone to shoulder joint, so the collarbone's rise and what the turning blade adds
//   to it (the joint sits about 4 cm under the end of the collarbone) are one angle here: about 10 degrees, 3 cm, with the arm level
//   at the side. A little of that is for the weight: the blade turns up about 3 degrees more with one in the hand (doi.org/10.4085/1062-6050-50.9.06).
// The arm keeps the angle to the body that it had, so the hand comes up with the shoulder.
//
// Someone who stands also makes room for the weight: a little back from the ankles when it goes out in front, a little to the other side when only one arm
// lifts. That is judgement, kept small: the steps say not to lean or swing.

import { smooth } from "./smooth.js";
import { whenOpened } from "./when-opened.js";
import { add, sub, scale, unit, rotate, conjugate, quatAxis, solvePose } from "./body-rig.js";

// The angle of the upper arm from hanging along the trunk, and with it the girdle's turn up and back, degrees: out to the side, and to the front.
const ARM = [0, 25, 45, 70, 95, 120, 150, 180];
const UP = { side: [0, 0.6, 3.3, 7, 10, 12.3, 14.5, 16], front: [0, 0.3, 2.1, 4.8, 7.5, 10.3, 14.5, 16] };
const BACK = { side: [0, 0.4, 2.8, 5.8, 8.3, 10.8, 13, 13.5], front: [0, -0.8, -1.5, -1, 1, 5, 11, 13] }; // to the front the shoulder first reaches a little
const between = ({ side, front }, plane, angle) => smooth(ARM, side, angle) * (1 - plane) + smooth(ARM, front, angle) * plane;

// The girdle's turn up and back for an arm at `angle`; `plane`: 0 to the side, 1 to the front.
export const riseWith = (plane, angle) => between(UP, plane, angle);
export const backWith = (plane, angle) => between(BACK, plane, angle);

const HANG = 1; // the girdle's rise with the arm hanging: a relaxed shoulder
const ANKLE = 0.105;
const SAMPLES = 20; // poses worked out on the way, evenly spread

// `start`: how much further out, up and in front the hand starts, so that what it holds rests against the thigh and not in it; `idle`: the same for the arm that
// stays down, all the way.
// `fixed`: the hand goes where a machine or a hinged bar takes it, so the shoulder rises against it. `holds`: the other hand holds on to something.
const RAISES = {
  "seed-dumbbell-lateral-raise": {}, Seated_Side_Lateral_Raise: {}, "One-Arm_Side_Laterals": { idle: [0.05, 0, 0] }, "apogee-one-arm-seated-dumbbell-lateral-raise": { idle: [0.015, 0, 0] }, Power_Partials: {}, Dumbbell_Scaption: {},
  "Standing_Low-Pulley_Deltoid_Raise": { start: [0, 0, 0.015] }, "Bent_Over_Low-Pulley_Side_Lateral": { start: [0, 0, 0.015] }, Cable_Seated_Lateral_Raise: {}, "apogee-two-arm-cable-lateral-raise": { start: [0, 0, 0.015] }, "apogee-cuff-cable-lateral-raise": { start: [0, 0, 0.015] },
  "Lateral_Raise_-_With_Bands": {}, "apogee-kettlebell-lateral-raise": {}, "apogee-plate-lateral-raise": { start: [0.045, 0, 0] }, "apogee-behind-the-back-one-arm-cable-lateral-raise": {},
  "apogee-leaning-dumbbell-lateral-raise": { holds: true }, "apogee-leaning-cable-lateral-raise": { holds: true }, "apogee-seated-dumbbell-lateral-raise-incline-back": {},
  "apogee-chest-supported-lateral-raise": {}, Dumbbell_Raise: {}, "apogee-poliquin-raise": {},
  "apogee-machine-lateral-raise": { fixed: true }, "apogee-one-arm-machine-lateral-raise": { fixed: true, holds: true }, "apogee-landmine-lateral-raise": { fixed: true },
  Front_Dumbbell_Raise: { start: [0, 0.005, 0.035] }, "Front_Two-Dumbbell_Raise": { start: [0, 0.005, 0.035] }, "apogee-seated-dumbbell-front-raise": {}, "apogee-alternating-dumbbell-front-raise": { start: [0, 0.025, 0.05] }, Alternating_Deltoid_Raise: { start: [0, 0.025, 0.05] },
  Front_Plate_Raise: { start: [0, 0, 0.015] }, "apogee-barbell-front-raise": {}, "apogee-ez-bar-front-raise": {}, Front_Cable_Raise: {}, "apogee-one-arm-cable-front-raise": {}, "apogee-cable-rope-front-raise": { start: [0, 0, 0.012] },
  "apogee-band-front-raise": {}, "apogee-kettlebell-front-raise": { start: [0, 0.03, 0.07] }, Single_Dumbbell_Raise: { start: [0, 0.01, 0.03] },
  "Standing_Dumbbell_Straight-Arm_Front_Delt_Raise_Above_Head": { start: [0, 0.005, 0.035] }, Standing_Front_Barbell_Raise_Over_Head: {}, "apogee-cable-y-raise": {}, "apogee-incline-dumbbell-y-raise": {},
};

const acos = (x) => Math.acos(Math.max(-1, Math.min(1, x))) * 180 / Math.PI;
// Each arm of a pose, as if it were the one with x > 0: where its shoulder is, how high the upper arm is and where it points, seen from the ribcage.
export function armsOf(pose) {
  const { bones } = solvePose(pose), back = conjugate(bones.chest.turn);
  return ["l", "r"].map((side) => {
    const flip = ([x, y, z]) => (side === "r" ? [-x, y, z] : [x, y, z]), shoulder = bones[`armSwing.${side}`].to;
    const way = flip(rotate(back, unit(sub(bones[`foreSwing.${side}`].to, shoulder))));
    return { shoulder: flip(shoulder), way, angle: acos(-way[1]) };
  });
}

function raise(demo, demoPose, { fixed = false, holds = false, start = [0, 0, 0], idle }) {
  const { via, sway, arc, through, ...others } = demo, moments = Array.from({ length: SAMPLES + 1 }, (_, i) => i / SAMPLES);
  const built = moments.map((k) => demoPose(demo, k)), arms = built.map(armsOf);
  // The plane that each arm goes up in, 0 to the side and 1 to the front, from where it is highest.
  const planes = [0, 1].map((n) => {
    const { way: [out, , on] } = arms.map((pair) => pair[n]).reduce((a, b) => (b.angle > a.angle ? b : a));
    return Math.max(0, Math.min(1, Math.atan2(on, Math.abs(out)) / (Math.PI / 2)));
  });
  const lowest = [0, 1].map((n) => Math.min(...arms.map((pair) => pair[n].angle)));
  const twoSides = demo.rest.other !== undefined;
  const rigid = demo.equipment.some(({ on, shape }) => on === "hands" && shape !== "cable"); // one thing in both hands: they stay as far apart as they are
  const stands = demo.stance === "standing" && demo.rest.twist === undefined && !fixed;
  const low = Math.min(demo.rest.shrug, HANG);

  const pose = (i) => {
    const was = built[i], one = { ...was };
    const [left, right] = arms[i].map(({ angle }, n) => ({ shrug: low + between(UP, planes[n], angle), protract: demo.rest.protract - between(BACK, planes[n], angle) }));
    Object.assign(one, left);
    if (twoSides) one.other = { ...was.other, ...right };
    if (stands) {
      const [a, b] = arms[i].map(({ way: [out, , on] }) => [Math.max(0, out), Math.max(0, on)]);
      const front = (a[1] + b[1]) / 2, side = twoSides ? a[0] - b[0] : 0; // how far out the weight is
      // The whole body turns about the ankles; the chest used to lean further back on its own.
      const about = [0, ANKLE, demo.rest.foot.at[2]], sway = quatAxis([1, 0, 0], -1.8 * front), at = add(about, rotate(sway, sub(was.pelvis.at, about)));
      one.pelvis = { at: [at[0] - 0.012 * side, at[1] - 0.004, at[2]], pitch: was.pelvis.pitch - 1.8 * front };
      one.chest = was.chest / 2;
      if (twoSides) one.twist = { chest: [0, 2 * side] };
    }
    const now = armsOf(one);
    const carried = (hand, n) => { // the hand goes where the shoulder goes
      const [x, y, z] = sub(now[n].shoulder, arms[i][n].shoulder);
      const near = Math.min(1, (arms[i][n].angle - lowest[n]) / 50), off = n === 1 && idle !== undefined ? idle : scale(start, (1 - near) ** 2);
      return { ...hand, at: add(add(hand.at, [rigid ? 0 : x, y, z]), off) };
    };
    if (!fixed) one.hand = carried(was.hand, 0);
    if (twoSides && !holds) one.other.hand = carried(was.other.hand, 1);
    if (fixed && arc !== undefined) delete one.hand; // the circle says where it is
    const { foot, knee, ...moving } = one;
    return moving;
  };
  const poses = moments.map((_, i) => pose(i)), last = poses[SAMPLES];
  return { ...others, ...(fixed && arc !== undefined ? { arc } : {}), ...(twoSides ? { shoulders: "both" } : {}),
    rest: { ...demo.rest, ...poses[0] }, far: { ...demo.far, ...last }, through: moments.slice(1, SAMPLES).map((k, i) => [k, poses[i + 1]]),
    effort: { ...demo.effort, ...(stands ? { chest: -1 } : {}), shrug: 1 } };
}

// The demos of `built` that move by the rules above. `demoPose`: what works out a demo's pose (exercise-demos.js).
export const raiseDemos = (built, demoPose) => whenOpened(RAISES, (id, how) => raise(built[id], demoPose, how));
