// Overhead presses, landmine presses, push presses, jerks and thrusters that move the way people move (2026-12-23). In John's recording of a standing press the chin is
// already back when the bar leaves the shoulders, and the body comes through under the bar once it is past the forehead. In the demos the head was
// furthest back half way up, when the bar was over it already. And where the legs drive the weight, they straightened slowly all through the press, which is
// no drive, and the thruster squatted a second time on the way down. exercise-demos.js builds each demo as before (its grip, path, equipment and steps);
// this file then lays the timing of the body over it, by the same rules for every variation.
//
// - Strict presses: where the head is follows from how high the bar is. The head moves on a spring (demo-motion.js), so it sets off a little earlier, on the way
//   up and on the way down: that is why the two ways have their own lists.
// - With a leg drive the parts of the lift are given in seconds: a dip, a drive that ends before the arms are half way, the press, and on the way back a small
//   bend of the knees that takes the weight.
//
// The order (dip, drive, arms finish) is what the steps say. How long each part takes is judgement: no measurement of it was found in open text.

import { smooth } from "./smooth.js";
import { whenOpened } from "./when-opened.js";
import { add, sub, rotate, solvePose, length, LIMBS } from "./body-rig.js";

const SAMPLES = 20, QUICK = 40; // poses worked out on the way, evenly spread; more of them where the legs drive
// 0 to 1 between two moments, without a jerk at either
const step = (from, to, t) => { const x = Math.max(0, Math.min(1, (t - from) / (to - from))); return x * x * x * (10 + x * (6 * x - 15)); };

// How far the head is back, 1 all the way, below 0 in front of where it is when standing, by how far up the bar is.
const HEIGHT = [0, 0.1, 0.2, 0.35, 0.5, 0.65, 0.85, 1];
const RISING = [0.5, 0.9, 1, 0.8, 0.3, -0.05, -0.25, -0.25], FALLING = [0.5, 0.8, 1, 1.05, 1.05, 0.8, 0.1, -0.25];
const bySide = (pose, back, much, stands) => ({ ...pose, neck: -7 * back * much, head: -8 * back * much, ...(stands ? { chest: -2.5 * back * much } : {}) });
const upright = (pose, back, much) => ({ ...pose, pelvis: { at: add(pose.pelvis.at, [0, 0, 0.014 * back * much]), pitch: pose.pelvis.pitch } });

// `much`: how far the head has to move, 1 for a bar that goes past the face.
const STRICT = {
  "apogee-z-press": 1,
  "seed-overhead-press": 1, "apogee-pin-press-overhead": 1,
  Barbell_Shoulder_Press: 0.5, Seated_Barbell_Military_Press: 0.5, Smith_Machine_Overhead_Shoulder_Press: 0.6, // the pad is right behind the head
  "apogee-standing-smith-machine-shoulder-press": 1.1, "apogee-swiss-bar-overhead-press": 0.6,
};
// `sink`: how far the hips go down in the dip; `under`: the same for a second bend, under the weight; `head`: as `much` above.
const DRIVEN = {
  Push_Press: { head: 1 }, "apogee-dumbbell-push-press": { head: 0.4 }, "One-Arm_Kettlebell_Push_Press": { head: 0.4 }, "Double_Kettlebell_Push_Press": { head: 0.4 },
  "Push_Press_-_Behind_the_Neck": { head: 0 },
  Power_Jerk: { head: 1, under: 0.12 }, "Two-Arm_Kettlebell_Jerk": { head: 0.4, under: 0.12 }, "Double_Kettlebell_Jerk": { head: 0.4, under: 0.12 }, "One-Arm_Kettlebell_Jerk": { head: 0.4, under: 0.12 },
};
const THRUSTERS = { "apogee-barbell-thruster": { head: 1 }, "apogee-dumbbell-thruster": { head: 0.4 } };

// A demo that passes poses given by the second: `out(t)` on the way there, `back(t)` on the way back.
// The poses are evenly spread in time (`time.even`): what is quick here is quick in the poses.
function timed(demo, out, back) {
  const { via, sway, arc, through, ...built } = demo, moments = Array.from({ length: QUICK - 1 }, (_, i) => (i + 1) / QUICK), { time } = demo;
  return { ...built, time: { ...time, even: true }, rest: { ...demo.rest, ...out(0) }, far: { ...demo.far, ...out(time.out) },
    through: moments.map((x) => [x, out(x * time.out)]), back: moments.map((x) => [x, back((1 - x) * time.back)]) };
}

const ROUND = [0, 0, 0.08], FURTHER = [0, 0, 0.12]; // sitting on the floor the trunk leans on: how far in front of the straight line the bar is half way, to clear the face
function strict(demoPose, demo, much) {
  const { sway, ...as } = demo, plain = as.via === undefined ? as : { ...as, via: demo.rest.pelvis.at[1] < 0.3 ? FURTHER : ROUND }, stands = demo.stance === "standing";
  const way = (table) => (k) => {
    const back = smooth(HEIGHT, table, k), pose = bySide(demoPose(plain, k), back, much, stands);
    return stands ? upright(pose, back, much) : pose;
  };
  const { via, ...built } = plain, moments = Array.from({ length: SAMPLES - 1 }, (_, i) => (i + 1) / SAMPLES), list = (table) => moments.map((k) => [k, way(table)(k)]);
  return { ...built, rest: { ...demo.rest, ...way(RISING)(0) }, far: { ...demo.far, ...way(RISING)(1) }, through: list(RISING), back: list(FALLING) };
}

// The elbows point the same way from the shoulders to overhead: pressed this fast, elbows that also swing out would snap.
const straightElbows = ({ rest, far, ...others }) => ({ ...others, rest: { ...rest, elbow: ELBOW(rest.elbow, far.elbow) }, far: { ...far, elbow: ELBOW(rest.elbow, far.elbow) } });
const ELBOW = (a, b) => a.map((x, i) => (x + b[i]) / 2);

const SINK = 0.1, GIVE = 0.05; // the hips in the dip, and when the knees take the weight on the way back
const SOFT = 0.018, READY = 0.013; // how much lower than built the hips start: knees that are locked out would snap as the dip begins

function driven(demoPose, demo, { head, under = 0 }) {
  const { sway, through, ...as } = demo, plain = straightElbows(as), one = { ...plain, time: under > 0 ? { out: 2.1, back: 1.75 } : { out: 1.5, back: 1.75 } };
  const pose = (up, sunk, back) => { // `up`: how far the arms have pressed; what they hold goes down with the shoulders
    const was = bySide(demoPose(plain, up), back, head, false), lower = (hand) => ({ ...hand, at: sub(hand.at, [0, sunk + SOFT, 0]) });
    const other = was.other?.hand === undefined ? {} : { other: { ...was.other, hand: lower(was.other.hand) } };
    return { ...was, pelvis: { ...was.pelvis, at: sub(was.pelvis.at, [0, sunk + SOFT, 0]) }, hand: lower(was.hand), ...other };
  };
  const out = (t) => pose(step(under > 0 ? 0.46 : 0.5, under > 0 ? 1.58 : 1.45, t),
    SINK * (step(0, 0.42, t) - step(0.41, 0.74, t)) + under * (step(0.78, 1.3, t) - step(1.36, 2.05, t)),
    0.4 + 0.6 * step(0, 0.4, t) - 1.2 * step(0.65, 1.15, t));
  const back = (t) => pose(1 - step(0, 1.15, t), GIVE * (step(0.8, 1.2, t) - step(1.2, 1.7, t)), -0.2 + 1.2 * step(0, 0.36, t) - 0.6 * step(1, 1.6, t));
  return timed(one, out, back);
}

// `squat`: the front squat whose way down and up this is.
function thruster(demoPose, demo, squat, { head }) {
  const { through, ...as } = demo, plain = straightElbows(as), one = { ...plain, time: { out: 2.85, back: 1.7 }, view: demo.view }, rack = demo.rest.hand.at;
  const pressed = { ...plain, via: [0, 0, 0.05 * head] };
  const pose = (low, up, back) => {
    const { hand: _, elbow: __, other: ___, twist: ____, ...body } = demoPose(squat, low);
    body.pelvis.at = sub(body.pelvis.at, [0, READY * (1 - low), 0]);
    const arms = demoPose(pressed, up), was = { ...body, shrug: arms.shrug };
    const { chest } = solvePose({ ...arms, ...was }).bones, { chest: tall } = solvePose({ ...arms, ...demoPose(squat, 0), hand: arms.hand, elbow: arms.elbow, shrug: arms.shrug }).bones;
    const onChest = add(rotate(chest.turn, sub(rack, tall.from)), chest.to), stood = add(sub(rack, tall.from), tall.to); // the weight rests on the shoulders and goes where the chest goes
    return { ...was, neck: body.neck - 7 * back * head, head: body.head - 8 * back * head, elbow: arms.elbow, hand: { ...arms.hand, at: add(arms.hand.at, sub(onChest, stood)) } };
  };
  const out = (t) => pose(step(0, 1.15, t) - step(1.15, 2.2, t), step(1.5, 2.79, t), 0.4 * (1 - step(0, 0.4, t)) + step(1.45, 1.85, t) - 1.2 * step(2, 2.45, t));
  const back = (t) => pose(0.1 * (step(0.75, 1.15, t) - step(1.15, 1.65, t)), 1 - step(0, 1.1, t), -0.2 + 1.2 * step(0, 0.36, t) - 0.6 * step(1, 1.6, t));
  const { knee, foot } = squat.rest;
  return timed({ ...one, rest: { ...one.rest, foot, knee } }, out, back);
}

// ---- landmine presses ----
// The bar goes up and away on a circle, so a body that stands leans into it from the ankles, until hands, shoulders, hips and heels are nearly in one line; kneeling on one knee it stays
// all but upright, which is what kneeling is for. The hand stops where the arm is almost straight; it used to stop level with the shoulder. (Order and line: Human
// Kinetics' description of the landmine shoulder press. The angles are judgement.)
const LANDMINES = {
  "apogee-landmine-press": { lean: 13, on: 0.12 }, "apogee-one-arm-landmine-press": { lean: 13, on: 0.12 }, "apogee-half-kneeling-landmine-press": { lean: 3, on: 0.02 },
};
const ALMOST = 0.94; // of its length: how straight the arm is at the end

function landmine(demo, { lean, on }) {
  const { rest, far } = demo, [, py, pz] = demo.arc.hand, [x, y, z] = rest.hand.at, long = Math.hypot(y - py, pz - z), start = Math.atan2(y - py, pz - z);
  const { at, pitch } = rest.pelvis, end = { ...far, shrug: 20, protract: 8, neck: rest.neck - 0.8 * lean, pelvis: { at: add(at, [0, 0, on]), pitch: pitch + lean } };
  const top = (angle) => ({ ...end, hand: { ...rest.hand, ...far.hand, at: [far.hand.at[0], py + long * Math.sin(angle), pz - long * Math.cos(angle)] } });
  const reach = (angle) => { const { lines } = solvePose({ ...rest, ...top(angle), other: undefined }), [from, to] = lines.l[0]; return length(sub(to, from)) / (LIMBS.arm + LIMBS.fore); };
  for (const long = LIMBS.thigh + LIMBS.shin;;) { // forward over the feet the legs would be too short: the hips come down a little
    const { lines } = solvePose({ ...rest, ...end }), needs = Math.max(...["l", "r"].map((side) => length(sub(...lines[side][1])))) / long;
    if (needs <= 0.985) break;
    end.pelvis.at[1] -= 0.002;
  }
  let angle = start;
  while (angle < start + 1.4 && reach(angle) < ALMOST) angle += 0.004;
  return { ...demo, far: top(angle), effort: { ...demo.effort, pelvis: { at: [0, 0, 0.01], pitch: 1 } } };
}

// The demos of `built` that move by the rules above. `demoPose`: what works out a demo's pose (exercise-demos.js); `squats`: the squats, done already.
export const pressDemos = (built, demoPose, squats) => {
  const all = { ...Object.fromEntries(Object.entries(STRICT).map(([id, much]) => [id, () => strict(demoPose, built[id], much)])),
    ...Object.fromEntries(Object.entries(DRIVEN).map(([id, it]) => [id, () => driven(demoPose, built[id], it)])),
    ...Object.fromEntries(Object.entries(LANDMINES).map(([id, it]) => [id, () => landmine(built[id], it)])),
    ...Object.fromEntries(Object.entries(THRUSTERS).map(([id, it]) => [id, () => thruster(demoPose, built[id], squats.Front_Barbell_Squat, it)])) };
  return whenOpened(all, (id, make) => make());
};
