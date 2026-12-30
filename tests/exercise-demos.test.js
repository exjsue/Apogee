// The 3D exercise demos: a wrong one teaches bad form, so every moment of every movement is checked for what can go wrong
// without anyone seeing it: a hand that lets go, a foot that leaves the floor, a joint that jumps, a bone that stretches.

import test from "node:test";
import assert from "node:assert/strict";
import zlib from "node:zlib";
import { DEMOS, demoPhase, demoPose, demoSeconds } from "../src/domain/exercise-demos.js";
import { demoPoseAt } from "../src/domain/demo-motion.js";
import { BONES, JOINTS, LIMBS, solvePose, writeBones, overheadOf, add, sub, dot, rotate, conjugate, length, unit, mirrored, wristOf, HAND, GRIP } from "../src/domain/body-rig.js";
import { SEED_EXERCISES } from "../src/domain/seed.js";
import { CATALOG } from "../src/catalog/catalog.js";
import { RIG_POINTS, RIG_DEFLATED_BASE64, SHAPES_DEFLATED_BASE64 } from "../assets/body/body-rig.js";

const STEPS = 60;
// An Olympic lift does in a tenth of a second what others do in one, so it is looked at four times as often, against the same limits (John, 2026-12-24).
const looksAt = (demo) => (demo.time.clock === undefined ? STEPS : 4 * STEPS);

test("demos: each one belongs to a shown exercise that has muscles, and has written steps", () => {
  const known = new Map([...SEED_EXERCISES, ...CATALOG].map((exercise) => [exercise.id, exercise]));
  for (const [id, demo] of Object.entries(DEMOS)) {
    assert.ok(known.has(id), `${id} is not an exercise`);
    assert.notEqual(known.get(id).retired, true, id);
    assert.ok(known.get(id).primaryMuscles.length > 0, id);
    assert.ok(demo.steps.length >= 3, id);
  }
});

test("demos: hands and feet stay on their targets, limbs keep their length and nothing jumps", () => {
  for (const [id, demo] of Object.entries(DEMOS)) {
    let before = null;
    const STEPS = looksAt(demo);
    for (let i = 0; i <= STEPS; i++) {
      const { bones, missed } = solvePose(demoPose(demo, i / STEPS));
      assert.ok(missed < 0.002, `${id}: a hand or foot is ${missed.toFixed(3)} from its target at ${i}/${STEPS}`);
      for (const side of ["l", "r"]) {
        const at = (name) => bones[`${name}.${side}`].to;
        for (const [a, b, long] of [["armSwing", "foreSwing", LIMBS.arm], ["foreSwing", "hand", LIMBS.fore], ["thighSwing", "shin", LIMBS.thigh], ["shin", "foot", LIMBS.shin]]) {
          assert.ok(Math.abs(length(sub(at(a), at(b))) - long) < 0.002, `${id}: ${a} to ${b} changed length`);
        }
      }
      if (before !== null) for (const name of BONES) {
        const same = Math.abs(bones[name].turn.reduce((sum, x, k) => sum + x * before[name].turn[k], 0));
        const degrees = 2 * Math.acos(Math.min(1, same)) * 180 / Math.PI;
        assert.ok(degrees < 12, `${id}: ${name} turns ${degrees.toFixed(0)} degrees in one step at ${i}/${STEPS}`);
      }
      before = bones;
      assert.ok(writeBones({ bones }).every(Number.isFinite), id);
    }
  }
});

// The arm demos of exercise-demos-arms-more.js (curls, wrist curls and triceps work): added to the form checks below.
const ARMS_MORE_STILL_ELBOW = [
  "Decline_EZ_Bar_Triceps_Extension",
  "Decline_Dumbbell_Triceps_Extension",
  "Standing_Bent-Over_One-Arm_Dumbbell_Triceps_Extension",
  "Seated_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension",
  "Seated_Bent-Over_One-Arm_Dumbbell_Triceps_Extension",
  "apogee-one-arm-cable-triceps-kickback",
  "Kneeling_Cable_Triceps_Extension",
  "Standing_Concentration_Curl",
  "High_Cable_Curls",
  "Overhead_Cable_Curl",
  "apogee-hammer-bar-curl",
  "apogee-dumbbell-cross-body-triceps-extension",
  "Standing_Dumbbell_Reverse_Curl",
  "apogee-one-arm-hammer-curl",
  "Alternate_Hammer_Curl",
  "Dumbbell_Alternate_Bicep_Curl",
  "apogee-kettlebell-curl",
  "apogee-kettlebell-hammer-curl",
  "Standing_Inner-Biceps_Curl",
  "Cross_Body_Hammer_Curl",
  "apogee-supinating-dumbbell-curl",
  "Close-Grip_Standing_Barbell_Curl",
  "Wide-Grip_Standing_Barbell_Curl",
  "apogee-fat-grip-barbell-curl",
  "Close-Grip_EZ_Bar_Curl",
  "apogee-wide-grip-ez-bar-curl",
  "apogee-reverse-ez-bar-curl",
  "apogee-cable-curl-ez-bar",
  "apogee-reverse-cable-curl-ez-bar",
  "Standing_One-Arm_Cable_Curl",
  "apogee-one-arm-cable-hammer-curl",
  "apogee-one-arm-reverse-cable-curl",
  "apogee-cross-body-cable-curl",
  "Reverse_Cable_Curl",
  "apogee-cable-curl-rope-supinated",
  "apogee-band-bicep-curl",
  "apogee-band-hammer-curl",
  "Seated_Dumbbell_Curl",
  "apogee-seated-hammer-curl",
  "apogee-seated-barbell-curl",
  "apogee-seated-ez-bar-curl",
  "apogee-seated-cable-curl",
  "apogee-wall-curl",
  "Incline_Hammer_Curls",
  "Flexor_Incline_Dumbbell_Curls",
  "Incline_Inner_Biceps_Curl",
  "apogee-one-arm-incline-dumbbell-curl",
  "apogee-incline-reverse-curl",
  "Standing_One-Arm_Dumbbell_Curl_Over_Incline_Bench",
  "Alternate_Incline_Dumbbell_Curl",
  "apogee-recline-hammer-curl",
  "apogee-one-arm-recline-dumbbell-curl",
  "apogee-recline-ez-bar-curl",
  "Drag_Curl",
  "apogee-cable-drag-curl",
  "apogee-barbell-preacher-curl",
  "Reverse_Barbell_Preacher_Curls",
  "Two-Arm_Dumbbell_Preacher_Curl",
  "Preacher_Hammer_Dumbbell_Curl",
  "One_Arm_Dumbbell_Preacher_Curl",
  "apogee-alternating-dumbbell-preacher-curl",
  "apogee-one-arm-dumbbell-hammer-preacher-curl",
  "apogee-one-arm-dumbbell-reverse-preacher-curl",
  "Cable_Preacher_Curl",
  "apogee-cable-reverse-preacher-curl",
  "apogee-cable-rope-hammer-preacher-curl",
  "apogee-one-arm-cable-preacher-curl",
  "Machine_Bicep_Curl",
  "apogee-plate-loaded-preacher-curl",
  "apogee-plate-loaded-bicep-curl",
  "apogee-machine-hammer-preacher-curl",
  "apogee-machine-reverse-preacher-curl",
  "apogee-machine-reverse-curl",
  "apogee-barbell-spider-curl",
  "Barbell_Curls_Lying_Against_An_Incline",
  "Lying_High_Bench_Barbell_Curl",
  "Dumbbell_Prone_Incline_Curl",
  "apogee-hammer-spider-curl",
  "apogee-dumbbell-reverse-spider-curl",
  "apogee-one-arm-dumbbell-spider-curl",
  "apogee-cable-spider-curl",
  "apogee-two-arm-bayesian-cable-curl",
  "apogee-behind-the-back-cable-curl-both-arms",
  "apogee-bayesian-hammer-curl",
  "Seated_Dumbbell_Palms-Up_Wrist_Curl",
  "Seated_One-Arm_Dumbbell_Palms-Up_Wrist_Curl",
  "Seated_Palm-Up_Barbell_Wrist_Curl",
  "apogee-ez-bar-wrist-curl",
  "Seated_Dumbbell_Palms-Down_Wrist_Curl",
  "Palms-Down_Dumbbell_Wrist_Curl_Over_A_Bench",
  "Seated_One-Arm_Dumbbell_Palms-Down_Wrist_Curl",
  "Seated_Palms-Down_Barbell_Wrist_Curl",
  "Palms-Down_Wrist_Curl_Over_A_Bench",
  "apogee-dumbbell-wrist-curl-neutral-grip",
  "Seated_Two-Arm_Palms-Up_Low-Pulley_Wrist_Curl",
  "Cable_Wrist_Curl",
  "apogee-cable-wrist-curl-overhand",
  "apogee-one-arm-cable-wrist-curl",
  "apogee-band-wrist-curl",
  "apogee-band-reverse-wrist-curl",
  "Standing_Palms-Up_Barbell_Behind_The_Back_Wrist_Curl",
  "apogee-behind-the-back-cable-wrist-curl",
  "apogee-reverse-grip-skull-crusher",
  "Lying_Triceps_Press",
  "Lying_Close-Grip_Barbell_Triceps_Press_To_Chin",
  "Lying_Close-Grip_Barbell_Triceps_Extension_Behind_The_Head",
  "Band_Skull_Crusher",
  "Cable_Lying_Triceps_Extension",
  "Dumbbell_Tricep_Extension_-Pronated_Grip",
  "One_Arm_Pronated_Dumbbell_Triceps_Extension",
  "One_Arm_Supinated_Dumbbell_Triceps_Extension",
  "Dumbbell_One-Arm_Triceps_Extension",
  "Standing_Dumbbell_Triceps_Extension",
  "Standing_Overhead_Barbell_Triceps_Extension",
  "apogee-seated-barbell-overhead-triceps-extension",
  "apogee-seated-ez-bar-overhead-extension",
  "apogee-standing-ez-bar-overhead-extension",
  "apogee-seated-overhead-cable-extension-rope",
  "apogee-seated-cable-wrist-curl-overhand",
  "apogee-overhead-cable-extension-straight-bar",
  "apogee-overhead-cable-extension-bar-high-pulley",
  "apogee-overhead-cable-extension-ez-bar",
  "Reverse_Grip_Triceps_Pushdown",
  "Triceps_Pushdown_-_V-Bar_Attachment",
  "apogee-triceps-pushdown-ez-bar",
  "apogee-triceps-pushdown-long-rope",
  "Cable_One_Arm_Tricep_Extension",
  "apogee-one-arm-triceps-pushdown",
  "apogee-band-triceps-pushdown",
  "Standing_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension",
  "apogee-cable-triceps-kickback",
  "apogee-band-triceps-kickback",
  "apogee-incline-cable-curl",
  "apogee-recline-cable-curl",
  "apogee-one-arm-recline-cable-curl",
  "apogee-cable-concentration-curl",
  "apogee-plate-curl",
  "Reverse_Plate_Curls",
  "apogee-waiter-curl",
  "Close-Grip_EZ-Bar_Curl_with_Band",
  "Kettlebell_Overhead_Triceps_Extension",
  "Low_Cable_Triceps_Extension",
  "Tate_Press",
  "apogee-plate-loaded-triceps-extension",
];
const ARMS_MORE_NO_LEAN = [
  "Standing_Dumbbell_Reverse_Curl",
  "apogee-one-arm-hammer-curl",
  "Alternate_Hammer_Curl",
  "Dumbbell_Alternate_Bicep_Curl",
  "apogee-kettlebell-curl",
  "apogee-kettlebell-hammer-curl",
  "Standing_Inner-Biceps_Curl",
  "Cross_Body_Hammer_Curl",
  "apogee-supinating-dumbbell-curl",
  "Close-Grip_Standing_Barbell_Curl",
  "Wide-Grip_Standing_Barbell_Curl",
  "apogee-fat-grip-barbell-curl",
  "Close-Grip_EZ_Bar_Curl",
  "apogee-wide-grip-ez-bar-curl",
  "apogee-reverse-ez-bar-curl",
  "apogee-cable-curl-ez-bar",
  "apogee-reverse-cable-curl-ez-bar",
  "Standing_One-Arm_Cable_Curl",
  "apogee-one-arm-cable-hammer-curl",
  "apogee-one-arm-reverse-cable-curl",
  "apogee-cross-body-cable-curl",
  "Reverse_Cable_Curl",
  "apogee-cable-curl-rope-supinated",
  "apogee-band-bicep-curl",
  "apogee-band-hammer-curl",
  "Seated_Dumbbell_Curl",
  "apogee-seated-hammer-curl",
  "Seated_Dumbbell_Inner_Biceps_Curl",
  "apogee-seated-barbell-curl",
  "apogee-seated-ez-bar-curl",
  "apogee-seated-cable-curl",
  "apogee-wall-curl",
  "Drag_Curl",
  "apogee-dumbbell-drag-curl",
  "apogee-cable-drag-curl",
  "apogee-barbell-preacher-curl",
  "Reverse_Barbell_Preacher_Curls",
  "Two-Arm_Dumbbell_Preacher_Curl",
  "Preacher_Hammer_Dumbbell_Curl",
  "One_Arm_Dumbbell_Preacher_Curl",
  "apogee-alternating-dumbbell-preacher-curl",
  "apogee-one-arm-dumbbell-hammer-preacher-curl",
  "apogee-one-arm-dumbbell-reverse-preacher-curl",
  "Cable_Preacher_Curl",
  "apogee-cable-reverse-preacher-curl",
  "apogee-cable-rope-hammer-preacher-curl",
  "apogee-one-arm-cable-preacher-curl",
  "Machine_Bicep_Curl",
  "apogee-plate-loaded-preacher-curl",
  "apogee-plate-loaded-bicep-curl",
  "apogee-machine-hammer-preacher-curl",
  "apogee-machine-reverse-preacher-curl",
  "apogee-machine-reverse-curl",
  "apogee-two-arm-bayesian-cable-curl",
  "apogee-behind-the-back-cable-curl-both-arms",
  "apogee-bayesian-hammer-curl",
  "Seated_Dumbbell_Palms-Up_Wrist_Curl",
  "Seated_One-Arm_Dumbbell_Palms-Up_Wrist_Curl",
  "Seated_Palm-Up_Barbell_Wrist_Curl",
  "apogee-ez-bar-wrist-curl",
  "Seated_Dumbbell_Palms-Down_Wrist_Curl",
  "Palms-Down_Dumbbell_Wrist_Curl_Over_A_Bench",
  "Seated_One-Arm_Dumbbell_Palms-Down_Wrist_Curl",
  "Seated_Palms-Down_Barbell_Wrist_Curl",
  "Palms-Down_Wrist_Curl_Over_A_Bench",
  "apogee-dumbbell-wrist-curl-neutral-grip",
  "Seated_Two-Arm_Palms-Up_Low-Pulley_Wrist_Curl",
  "Cable_Wrist_Curl",
  "apogee-cable-wrist-curl-overhand",
  "apogee-one-arm-cable-wrist-curl",
  "apogee-band-wrist-curl",
  "apogee-band-reverse-wrist-curl",
  "Standing_Palms-Up_Barbell_Behind_The_Back_Wrist_Curl",
  "apogee-behind-the-back-cable-wrist-curl",
  "Standing_One-Arm_Dumbbell_Triceps_Extension",
  "Dumbbell_One-Arm_Triceps_Extension",
  "Standing_Dumbbell_Triceps_Extension",
  "Standing_Overhead_Barbell_Triceps_Extension",
  "apogee-seated-barbell-overhead-triceps-extension",
  "apogee-seated-ez-bar-overhead-extension",
  "apogee-standing-ez-bar-overhead-extension",
  "apogee-seated-overhead-cable-extension-rope",
  "apogee-seated-cable-wrist-curl-overhand",
  "apogee-overhead-cable-extension-straight-bar",
  "apogee-overhead-cable-extension-bar-high-pulley",
  "apogee-overhead-cable-extension-ez-bar",
  "Triceps_Overhead_Extension_with_Rope",
  "apogee-one-arm-overhead-cable-extension-high-pulley",
  "Standing_Low-Pulley_One-Arm_Triceps_Extension",
  "Reverse_Grip_Triceps_Pushdown",
  "Triceps_Pushdown_-_V-Bar_Attachment",
  "apogee-triceps-pushdown-ez-bar",
  "apogee-triceps-pushdown-long-rope",
  "Cable_One_Arm_Tricep_Extension",
  "apogee-one-arm-triceps-pushdown",
  "apogee-band-triceps-pushdown",
  "Standing_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension",
  "apogee-cable-triceps-kickback",
  "apogee-band-triceps-kickback",
  "apogee-cable-concentration-curl",
  "apogee-plate-curl",
  "Reverse_Plate_Curls",
  "apogee-waiter-curl",
  "Close-Grip_EZ-Bar_Curl_with_Band",
  "Kettlebell_Overhead_Triceps_Extension",
  "Speed_Band_Overhead_Triceps",
  "Low_Cable_Triceps_Extension",
  "apogee-plate-loaded-triceps-extension",
];

test("demos: what turns about a joint keeps that joint still, half way too", () => {
  const drift = (id, bone) => {
    const at = Array.from({ length: STEPS + 1 }, (_, i) => solvePose(demoPose(DEMOS[id], i / STEPS)).bones[bone].to);
    return Math.max(...at.map((point) => length(sub(point, at[STEPS / 2]))));
  };
  for (const id of ["seed-dumbbell-curl", "Hammer_Curls", "Barbell_Curl", "seed-triceps-pushdown",
    "Standing_Biceps_Cable_Curl", "EZ-Bar_Curl", "Cable_Hammer_Curls_-_Rope_Attachment", "Reverse_Barbell_Curl", "Incline_Dumbbell_Curl", "apogee-recline-dumbbell-curl",
    "Preacher_Curl", "Machine_Preacher_Curls", "Spider_Curl", "apogee-bayesian-cable-curl", "Concentration_Curls", ...ARMS_MORE_STILL_ELBOW]) assert.ok(drift(id, "foreSwing.l") < 0.07, `${id}: the elbow moves`);
  for (let i = 0; i <= STEPS; i++) { // the raise is done by the shoulder: the elbow keeps its slight bend
    const { bones } = solvePose(demoPose(DEMOS["seed-dumbbell-lateral-raise"], i / STEPS));
    assert.ok(length(sub(bones["armSwing.l"].to, bones["hand.l"].to)) > 0.93 * (LIMBS.arm + LIMBS.fore), `the raise folds the arm at ${i}/${STEPS}`);
  }
});

test("demos: a pose's `other` is for the x < 0 side alone", () => {
  const { bones } = solvePose(demoPose(DEMOS.Split_Squat_with_Dumbbells, 1));
  assert.ok(bones["foot.l"].to[0] > 0 && bones["foot.l"].to[2] > 0.3, "the front foot");
  assert.ok(bones["foot.r"].to[0] < 0 && bones["foot.r"].to[2] < -0.6, "the back foot");
});

test("demos: a repetition starts and ends at rest, reaches the far end, and repeats without a jump", () => {
  for (const demo of Object.values(DEMOS)) {
    const total = demoSeconds(demo);
    assert.equal(demoPhase(demo, 0), 0);
    assert.equal(demoPhase(demo, demo.time.out + 0.01), 1);
    assert.ok(demoPhase(demo, total - 0.001) < 0.001);
    assert.ok(Math.abs(demoPhase(demo, 0.7) - demoPhase(demo, 0.7 + 3 * total)) < 1e-9);
  }
});

test("demos: every point of the body follows known bones, by shares that add up to the whole", () => {
  const data = zlib.inflateSync(Buffer.from(RIG_DEFLATED_BASE64, "base64"));
  assert.equal(data.length, RIG_POINTS * 8);
  for (let i = 0; i < RIG_POINTS; i++) {
    let sum = 0;
    for (let k = 0; k < 4; k++) { assert.ok(data[i * 4 + k] < BONES.length); sum += data[(RIG_POINTS + i) * 4 + k]; }
    assert.equal(sum, 255, `point ${i}`);
  }
});

// The shoulder skin is drawn as a mix of the girdle and the upper arm. If the way round from one to the other changes from one moment to the
// next, or the two are so far apart that their mix is nothing, the skin tears there (it did, with the arms overhead, up to 0.86).
test("demos: the skin between shoulder and upper arm never flips over or falls apart", () => {
  assert.equal(zlib.inflateSync(Buffer.from(SHAPES_DEFLATED_BASE64, "base64")).length, RIG_POINTS * 12);
  const at = (name) => BONES.indexOf(name) * 8;
  const four = (list, start) => [...list.slice(start, start + 4)];
  for (const [id, demo] of Object.entries(DEMOS)) {
    const before = {};
    for (let i = 0; i <= STEPS; i++) {
      const solved = solvePose(demoPose(demo, i / STEPS)), written = writeBones(solved), shapes = overheadOf(solved);
      for (const [k, side] of ["l", "r"].entries()) {
        const girdle = four(written, at(`clavicle.${side}`)), arm = four(written, at(`armSwing.${side}`));
        const together = arm.reduce((sum, x, n) => sum + x * girdle[n], 0); // the cosine of half the angle between them
        assert.ok(together > -0.6, `${id}: the upper arm has turned too far round the ${side} shoulder at ${i}/${STEPS}`);
        if (before[side] !== undefined) assert.ok(Math.abs(together - before[side]) < 0.12, `${id}: the skin of the ${side} shoulder flips over at ${i}/${STEPS}`);
        before[side] = together;
        const [up, out] = shapes.slice(2 * k, 2 * k + 2);
        assert.ok(up >= 0 && out >= 0 && up + out <= 1 + 1e-9, `${id}: overhead shapes ${up} and ${out}`);
      }
    }
  }
});

test("demos: in presses and vertical pulls the forearms stay near upright for the whole repetition", () => {
  for (const id of ["Dumbbell_Bench_Press", "seed-barbell-bench-press", "seed-overhead-press", "seed-lat-pulldown", "seed-pull-up", "Chin-Up", "Close-Grip_Barbell_Bench_Press", "Pushups",
    "seed-incline-dumbbell-press", "Barbell_Incline_Bench_Press_-_Medium_Grip", "Smith_Machine_Incline_Bench_Press",
    "Dumbbell_Floor_Press", "Floor_Press", "Smith_Machine_Bench_Press", "Decline_Barbell_Bench_Press"]) {
    for (let i = 0; i <= STEPS; i++) {
      const { bones } = solvePose(demoPose(DEMOS[id], i / STEPS));
      const fore = sub(bones["hand.l"].to, bones["foreSwing.l"].to);
      const tilt = Math.acos(Math.abs(fore[1]) / length(fore)) * 180 / Math.PI;
      assert.ok(tilt < 30, `${id}: the forearm leans ${tilt.toFixed(0)} degrees at ${i}/${STEPS}`);
    }
  }
});

test("demos: breathing and body movement never pull a hand or foot off what it holds, and repeat without a jump", () => {
  for (const [id, demo] of Object.entries(DEMOS)) {
    const total = demoSeconds(demo);
    for (let i = 0; i < 2 * STEPS; i++) {
      const { missed } = solvePose(demoPoseAt(demo, total * i / (2 * STEPS)));
      assert.ok(missed < 0.002, `${id}: a hand or foot is ${missed.toFixed(3)} from its target`);
    }
    const [end, start] = [total - 1e-4, total].map((seconds) => solvePose(demoPoseAt(demo, seconds)).bones);
    for (const name of BONES) assert.ok(length(sub(end[name].to, start[name].to)) < 0.001, `${id}: ${name} jumps when it repeats`);
  }
});

test("demos: at the bottom of a bench press and a push-up the elbows are as far from the body as the steps say", () => {
  for (const [id, least, most] of [["Dumbbell_Bench_Press", 45, 60], ["seed-barbell-bench-press", 45, 60], ["Pushups", 40, 50],
    ["seed-incline-dumbbell-press", 45, 60], ["Barbell_Incline_Bench_Press_-_Medium_Grip", 45, 60], ["Smith_Machine_Incline_Bench_Press", 45, 60], ["Leverage_Incline_Chest_Press", 45, 60],
    ["Dumbbell_Floor_Press", 45, 60], ["Floor_Press", 45, 60], ["Smith_Machine_Bench_Press", 45, 60], ["Decline_Barbell_Bench_Press", 45, 60], ["Machine_Bench_Press", 45, 60], ["Leverage_Chest_Press", 45, 60]]) {
    const { bones } = solvePose(demoPose(DEMOS[id], 1));
    const arm = sub(bones["foreSwing.l"].to, bones["armSwing.l"].to), down = rotate(bones.chest.turn, [0, -1, 0]);
    const angle = Math.acos(dot(arm, down) / length(arm)) * 180 / Math.PI;
    assert.ok(angle >= least && angle <= most, `${id}: ${angle.toFixed(0)} degrees`);
  }
});

test("demos: the body moves with the effort, but never teaches leaning back or swinging the weight up", () => {
  const still = { "seed-overhead-press": 9, "seed-dumbbell-curl": 7, Hammer_Curls: 7, Barbell_Curl: 7, "seed-dumbbell-lateral-raise": 7, "seed-lat-pulldown": 6, Seated_Cable_Rows: 6,
    Leverage_Iso_Row: 6, "apogee-iso-lateral-low-row-vertical-grip": 6, "apogee-machine-row-horizontal-grip": 6, Leverage_High_Row: 6,
    Standing_Biceps_Cable_Curl: 7, "EZ-Bar_Curl": 7, "Cable_Hammer_Curls_-_Rope_Attachment": 7, Reverse_Barbell_Curl: 7,
    ...Object.fromEntries(ARMS_MORE_NO_LEAN.map((id) => [id, 7])) };
  for (const [id, most] of Object.entries(still)) {
    const total = demoSeconds(DEMOS[id]);
    for (let i = 0; i < 6 * STEPS; i++) { // several repetitions: no two are the same
      const up = rotate(solvePose(demoPoseAt(DEMOS[id], total * i / STEPS)).bones.chest.turn, [0, 1, 0]);
      const back = -Math.atan2(up[2], up[1]) * 180 / Math.PI;
      assert.ok(back < most, `${id}: leans back ${back.toFixed(1)} degrees`);
    }
  }
});

test("demos: with the wandering off, the same moment of every repetition is the same pose (the scrubber)", () => {
  for (const [id, demo] of Object.entries(DEMOS)) {
    const total = demoSeconds(demo);
    for (const share of [0, 0.31, 0.5, 0.77]) {
      const [first, later] = [share, share + 5].map((at) => solvePose(demoPoseAt(demo, at * total, 0)).bones);
      for (const name of BONES) assert.ok(length(sub(first[name].to, later[name].to)) < 1e-6, `${id}: ${name} differs at ${share}`);
    }
  }
});

test("demos: the \"lifting straps recommended\" tag only goes on a demo whose figure wears straps and whose steps say so", () => {
  const tagged = Object.entries(DEMOS).filter(([, demo]) => demo.strapsRecommended === true);
  assert.ok(tagged.length >= 2);
  for (const [id, demo] of tagged) {
    assert.ok(demo.equipment.some(({ shape }) => shape === "straps"), `${id}: tagged but the figure has no straps`);
    assert.ok(demo.steps.some((step) => /straps.*recommended/.test(step)), `${id}: the steps do not say straps are recommended`);
    assert.ok(!demo.steps.some((step) => /straps.*optional/.test(step)), `${id}: the steps still call straps optional`);
  }
});

test("demos: every row and pulldown has the \"lifting straps recommended\" tag (John's choice), pull-ups and chin-ups do not", () => {
  const names = new Map([...SEED_EXERCISES, ...CATALOG].map(({ id, name }) => [id, name]));
  // Nordic Curl (On Pulldown Pad) is a hamstring exercise whose name contains "pulldown" (owner agreed 2026-12-22)
  const back = Object.keys(DEMOS).filter((id) => id !== "Natural_Glute_Ham_Raise" && /\brow\b|pulldown/i.test(names.get(id)));
  assert.ok(back.length >= 12);
  for (const id of back) assert.equal(DEMOS[id].strapsRecommended, true, id);
  for (const id of ["seed-pull-up", "Chin-Up"]) assert.equal(DEMOS[id].strapsRecommended, undefined, id);
});

test("demos: on a machine with levers the hands go round the lever's own pivot, so they never leave the handles", () => {
  const machines = Object.entries(DEMOS).filter(([, demo]) => demo.equipment.some(({ on }) => on === "lever"));
  assert.ok(machines.length >= 6);
  for (const [id, demo] of machines) {
    const total = demoSeconds(demo), pivots = demo.equipment.filter(({ on }) => on === "lever").map(({ pivot }) => pivot);
    for (const [y, z] of pivots) {
      const from = ({ hand }) => Math.hypot(hand.at[1] - y, hand.at[2] - z), long = from(demo.rest);
      for (let i = 0; i <= STEPS; i++) {
        const off = Math.abs(from(demoPoseAt(demo, total * i / STEPS)) - long);
        assert.ok(off < 0.003, `${id}: the hands are ${off.toFixed(3)} off the handles at ${i}/${STEPS}`);
      }
    }
  }
});

test("demos: in bent-over and one-arm rows the upper body stays where it is, instead of jerking the weight up", () => {
  for (const id of ["seed-barbell-row", "Smith_Machine_Bent_Over_Row", "Bent_Over_Two-Arm_Long_Bar_Row", "One-Arm_Dumbbell_Row", "Dumbbell_Incline_Row"]) {
    const total = demoSeconds(DEMOS[id]);
    const leans = Array.from({ length: 6 * STEPS }, (_, i) => {
      const up = rotate(solvePose(demoPoseAt(DEMOS[id], total * i / STEPS)).bones.chest.turn, [0, 1, 0]);
      return Math.atan2(up[2], up[1]) * 180 / Math.PI;
    });
    const swing = Math.max(...leans) - Math.min(...leans);
    assert.ok(swing < 8, `${id}: the upper body swings ${swing.toFixed(1)} degrees`);
  }
});

test("demos: a hand that leans on a bench or the floor touches it for the whole repetition", () => {
  const leaning = Object.entries(DEMOS).flatMap(([id, { rest }]) => [
    ...(rest.grip === 0 ? [[id, "l", (pose) => pose.hand], [id, "r", (pose) => pose.hand]] : []),
    ...(rest.other?.grip === 0 ? [[id, "r", (pose) => pose.other.hand]] : []),
  ]);
  assert.ok(leaning.length >= 3);
  for (const [id, side, handOf] of leaning) {
    const demo = DEMOS[id], total = demoSeconds(demo);
    for (let i = 0; i <= 3 * STEPS; i++) {
      const pose = demoPoseAt(demo, total * i / STEPS), { at } = handOf(pose), x = side === "l" ? at[0] : -at[0];
      const under = demo.equipment.filter((part) => part.shape === "box" && part.on === undefined && Math.abs(x - part.at[0]) <= part.size[0] / 2 && Math.abs(at[2] - part.at[2]) <= part.size[2] / 2);
      const top = Math.max(0, ...under.map((part) => part.at[1] + part.size[1] / 2)), gap = at[1] - top; // an open palm's skin is as low as its `at`
      assert.ok(Math.abs(gap) < 0.005, `${id}: the hand is ${gap.toFixed(3)} off what it leans on at ${i}/${STEPS}`);
      const [[shoulder, wrist]] = solvePose(pose).lines[side];
      assert.ok(length(sub(wrist, shoulder)) <= LIMBS.arm + LIMBS.fore, `${id}: the arm does not reach at ${i}/${STEPS}`);
    }
  }
});

test("demos: on a machine whose lever turns with the feet, the feet go round the lever's own pivot", () => {
  const machines = Object.entries(DEMOS).filter(([, demo]) => demo.equipment.some(({ on, by }) => on === "lever" && by === "foot"));
  assert.ok(machines.length >= 1);
  for (const [id, demo] of machines) {
    const total = demoSeconds(demo), [y, z] = demo.equipment.find(({ on, by }) => on === "lever" && by === "foot").pivot;
    const from = ({ foot }) => Math.hypot(foot.at[1] - y, foot.at[2] - z), long = from(demo.rest);
    for (let i = 0; i <= STEPS; i++) {
      const off = Math.abs(from(demoPoseAt(demo, total * i / STEPS)) - long);
      assert.ok(off < 0.04, `${id}: the feet are ${off.toFixed(3)} off the pad's circle at ${i}/${STEPS}`);
    }
  }
});

test("demos: an exercise that goes from side to side is the same on both sides, and really turns the ribs against the hips", () => {
  const turned = (bones) => { // how far the front of the ribcage has gone round from the front of the hips, about the spine
    const [hips, ribs, up] = [rotate(bones.pelvis.turn, [1, 0, 0]), rotate(bones.chest.turn, [1, 0, 0]), rotate(bones.chest.turn, [0, 1, 0])];
    return Math.asin(Math.max(-1, Math.min(1, -(up[0] * (hips[1] * ribs[2] - hips[2] * ribs[1]) + up[1] * (hips[2] * ribs[0] - hips[0] * ribs[2]) + up[2] * (hips[0] * ribs[1] - hips[1] * ribs[0]))))) * 180 / Math.PI;
  };
  const alternating = Object.entries(DEMOS).filter(([, { alternates }]) => alternates);
  assert.ok(alternating.length >= 2);
  for (const [id, demo] of alternating) for (let i = 0; i <= STEPS / 2; i++) {
    const [one, other] = [i / STEPS, 1 - i / STEPS].map((k) => solvePose(demoPose(demo, k)).bones);
    // A demo that twists must turn the ribs against the hips. One that only swaps sides without a twist (heel touches, the alternating clean) has no turn in its `twist` and is held to the mirror check alone.
    const twists = [demo.rest.twist, demo.far.twist].some((parts) => parts && Object.values(parts).some(([turn]) => turn));
    if (i === 0 && twists) assert.ok(Math.abs(turned(one)) > 25 && turned(one) * turned(other) < 0, `${id}: turns ${turned(one).toFixed(0)} and ${turned(other).toFixed(0)} degrees`);
    for (const name of BONES) {
      const twin = name.endsWith(".l") ? name.replace(".l", ".r") : name.replace(".r", ".l"), [x, y, z] = other[twin].to;
      assert.ok(length(sub(one[name].to, [-x, y, z])) < 1e-6, `${id}: ${name} is not mirrored at ${i}/${STEPS}`);
    }
  }
});

test("demos: a side bend goes straight to the side, towards the dumbbell, without leaning forwards or turning", () => {
  const demo = DEMOS.Dumbbell_Side_Bend, { bones } = solvePose(demoPose(demo, 1)), up = rotate(bones.chest.turn, [0, 1, 0]), across = rotate(bones.chest.turn, [1, 0, 0]);
  assert.ok(up[0] > 0.45 && demo.equipment.every(({ only }) => only === "l"), "bends towards x > 0, where the dumbbell is");
  assert.ok(Math.abs(up[2]) < 0.05 && Math.abs(across[2]) < 0.05);
});

// John, 2026-12-22: the elbows point out a little, and the bottom is as far as an elbow really bends (the demos went down to 43 degrees up to 0.90).
test("demos: overhead triceps extensions keep the elbows outside the shoulders and never bend them further than an arm can", () => {
  const ids = ["Triceps_Overhead_Extension_with_Rope", "Seated_Triceps_Press", "Standing_Dumbbell_Triceps_Extension", "Standing_One-Arm_Dumbbell_Triceps_Extension", "Dumbbell_One-Arm_Triceps_Extension",
    "Standing_Overhead_Barbell_Triceps_Extension", "apogee-seated-barbell-overhead-triceps-extension", "apogee-seated-ez-bar-overhead-extension", "apogee-overhead-cable-extension-straight-bar",
    "apogee-overhead-cable-extension-bar-high-pulley", "apogee-overhead-cable-extension-ez-bar", "Low_Cable_Triceps_Extension", "Speed_Band_Overhead_Triceps", "apogee-katana-triceps-extension", "Kettlebell_Overhead_Triceps_Extension"];
  for (const id of ids) {
    const bend = [], out = [];
    for (let i = 0; i <= STEPS; i++) {
      const { bones } = solvePose(demoPose(DEMOS[id], i / STEPS)), [shoulder, elbow, wrist] = ["armSwing.l", "foreSwing.l", "hand.l"].map((name) => bones[name].to);
      const back = sub(shoulder, elbow), on = sub(wrist, elbow);
      bend.push(Math.acos(dot(back, on) / length(back) / length(on)) * 180 / Math.PI);
      out.push(elbow[0] - shoulder[0]);
    }
    assert.ok(Math.min(...bend) > 57, `${id}: the elbow bends to ${Math.min(...bend).toFixed(0)} degrees`);
    assert.ok(out[0] > 0.04 && Math.min(...out) > 0 && out[0] > out[STEPS], `${id}: elbows ${out[0].toFixed(2)} outside the shoulders at the bottom, ${out[STEPS].toFixed(2)} at the top`);
  }
});

// John, 2026-12-22: the dip rode straight down and up like a lift; a real one tips forward on the way down, shoulders ahead of the hands.
test("demos: dips tip forward on the way down, and the chest dip leans further with wider elbows than the triceps dip", () => {
  const at = (id, k) => {
    const { bones } = solvePose(demoPose(DEMOS[id], k)), up = rotate(bones.chest.turn, [0, 1, 0]), shoulder = bones["armSwing.l"].to, arm = sub(bones["foreSwing.l"].to, shoulder);
    return { lean: Math.atan2(up[2], up[1]) * 180 / Math.PI, ahead: shoulder[2] - bones["hand.l"].to[2], out: Math.atan2(arm[0], -arm[2]) * 180 / Math.PI, level: Math.asin(arm[1] / length(arm)) * 180 / Math.PI };
  };
  for (const id of ["Dips_-_Triceps_Version", "Parallel_Bar_Dip", "apogee-weighted-dip", "apogee-straight-bar-dip", "Ring_Dips", "apogee-assisted-dip", "Dips_-_Chest_Version"]) {
    const [top, bottom] = [at(id, 0), at(id, 1)];
    assert.ok(bottom.lean - top.lean > 15, `${id}: leans only ${(bottom.lean - top.lean).toFixed(0)} degrees further at the bottom`);
    assert.ok(bottom.ahead > top.ahead + 0.08, `${id}: the shoulders do not move ahead of the hands`);
    assert.ok(Math.abs(bottom.level) < 15, `${id}: the upper arms end ${bottom.level.toFixed(0)} degrees from level`);
  }
  const [triceps, chest] = ["Dips_-_Triceps_Version", "Dips_-_Chest_Version"].map((id) => at(id, 1));
  assert.ok(triceps.out < 30 && chest.out > triceps.out + 15 && chest.lean > triceps.lean + 10, `elbows ${triceps.out.toFixed(0)} and ${chest.out.toFixed(0)}, lean ${triceps.lean.toFixed(0)} and ${chest.lean.toFixed(0)}`);
});

test("demos: a movement with poses on the way passes them: the muscle-up goes over the bar and the Jefferson curl starts at the neck", () => {
  const over = DEMOS.Muscle_Up, bar = over.rest.hand.at[1];
  for (let i = 0; i <= STEPS; i++) assert.ok(length(sub(demoPose(over, i / STEPS).hand.at, over.rest.hand.at)) < 1e-9, "the hands leave the bar");
  const shoulder = (k) => solvePose(demoPose(over, k)).bones["armSwing.l"].to;
  assert.ok(shoulder(0)[1] < bar - 0.5 && shoulder(1)[1] > bar + 0.5 && shoulder(0.5)[2] < -0.3, "under the bar, behind it, above it");
  const early = demoPose(DEMOS["apogee-jefferson-curl"], 0.3);
  assert.ok(early.neck > 20 && early.spine < 10 && early.pelvis.pitch < 5, "the neck bends first, the hips last");
});

// John, 2026-12-23: demos looked stiff, because the way back was the way out played backwards. A demo with `back` has a way of its own.
const TWO_WAYS = Object.entries(DEMOS).filter(([, { back }]) => back !== undefined);

test("demos: a way back of its own meets the way out at both ends, keeps hands and feet on their targets, and nothing jumps", () => {
  assert.ok(TWO_WAYS.length >= 68, `${TWO_WAYS.length} demos`);
  for (const [id, demo] of TWO_WAYS) {
    for (const k of [0, 1]) {
      const [out, back] = [false, true].map((returns) => writeBones(solvePose(demoPose(demo, k, returns))));
      assert.ok(out.every((x, i) => Math.abs(x - back[i]) < 1e-6), `${id}: the ways do not meet at ${k}`);
    }
    let before = null;
    const STEPS = looksAt(demo);
    for (let i = 0; i <= STEPS; i++) {
      const { bones, missed } = solvePose(demoPose(demo, i / STEPS, true));
      assert.ok(missed < 0.002, `${id}: a hand or foot is ${missed.toFixed(3)} from its target at ${i}/${STEPS} of the way back`);
      if (before !== null) for (const name of BONES) {
        const same = Math.abs(bones[name].turn.reduce((sum, x, k) => sum + x * before[name].turn[k], 0));
        const degrees = 2 * Math.acos(Math.min(1, same)) * 180 / Math.PI;
        assert.ok(degrees < 12, `${id}: ${name} turns ${degrees.toFixed(0)} degrees in one step at ${i}/${STEPS} of the way back`);
      }
      before = bones;
    }
  }
});

test("demos: a bar that is lifted from the floor stays in front of the legs, both ways, and the trunk leans further going down than coming up", () => {
  for (const id of ["seed-conventional-deadlift", "Snatch_Deadlift", "Sumo_Deadlift", "apogee-smith-machine-deadlift", "Rack_Pulls", "seed-romanian-deadlift", "Stiff-Legged_Barbell_Deadlift"]) {
    for (const returns of [false, true]) for (let i = 0; i <= STEPS; i++) {
      const pose = demoPose(DEMOS[id], i / STEPS, returns), { bones } = solvePose(pose), [, y, z] = pose.hand.at;
      const [hip, knee, ankle] = ["thighSwing.l", "shin.l", "foot.l"].map((name) => bones[name].to), [from, to] = y < knee[1] ? [ankle, knee] : [knee, hip];
      const leg = from[2] + (to[2] - from[2]) * Math.min(1, (y - from[1]) / (to[1] - from[1]));
      assert.ok(z - leg > 0.055, `${id}: the bar is ${(z - leg).toFixed(3)} in front of the middle of the leg at ${i}/${STEPS}${returns ? " of the way back" : ""}`);
    }
  }
  // With the bar at the same height, on the lower half of the way.
  for (const id of ["seed-conventional-deadlift", "Sumo_Deadlift"]) {
    const demo = DEMOS[id], [floor, top] = [demo.rest, demo.far].map(({ hand }) => hand.at[1]); // it starts on the floor
    const [up, down] = [false, true].map((returns) => {
      const poses = Array.from({ length: STEPS + 1 }, (_, i) => demoPose(demo, i / STEPS, returns));
      return poses.find(({ hand }) => hand.at[1] >= floor + (top - floor) * 0.2);
    });
    assert.ok(down.pelvis.pitch > up.pelvis.pitch + 4, `${id}: the hips tip ${down.pelvis.pitch.toFixed(0)} degrees going down and ${up.pelvis.pitch.toFixed(0)} coming up`);
  }
});

// Both feet were on the same side of the body, one through the other.
test("demos: in a deadlift on one leg, or with one foot back, each foot is under its own hip", () => {
  for (const id of ["apogee-b-stance-romanian-deadlift", "apogee-smith-machine-b-stance-romanian-deadlift", "apogee-single-leg-romanian-deadlift", "apogee-barbell-single-leg-romanian-deadlift", "Kettlebell_One-Legged_Deadlift",
    "apogee-cable-single-leg-romanian-deadlift", "apogee-smith-machine-single-leg-romanian-deadlift", "apogee-landmine-single-leg-romanian-deadlift"]) {
    for (const k of [0, 0.5, 1]) {
      const { bones } = solvePose(demoPose(DEMOS[id], k));
      assert.ok(bones["foot.l"].to[0] - bones["foot.r"].to[0] > 0.1, `${id}: the feet are ${(bones["foot.l"].to[0] - bones["foot.r"].to[0]).toFixed(2)} apart at ${k}`);
    }
  }
});

// The knees used to shoot forward half way down and slide back under the load, and the bar drifted off the feet on the way up.
test("demos: in a squat the knees never slide back on the way down, and the bar stays over the feet both ways", () => {
  for (const id of ["seed-barbell-squat", "apogee-low-bar-back-squat", "Front_Barbell_Squat", "Goblet_Squat", "Bodyweight_Squat", "Dumbbell_Squat"]) {
    const demo = DEMOS[id], bar = demo.equipment.find(({ on, length: long }) => on === "chest" && long > 1);
    for (const returns of [false, true]) {
      let furthest = -Infinity;
      for (let i = 0; i <= STEPS; i++) {
        const { bones } = solvePose(demoPose(demo, i / STEPS, returns)), knee = bones["shin.l"].to[2], ankle = bones["foot.l"].to[2];
        furthest = Math.max(furthest, knee);
        if (!returns) assert.ok(furthest - knee < 0.01, `${id}: the knees slide back ${(furthest - knee).toFixed(3)} by ${i}/${STEPS} of the way down`);
        if (bar === undefined) continue;
        const { turn, from, to } = bones.chest, z = add(rotate(turn, sub(bar.at, from)), to)[2] - ankle;
        assert.ok(z > -0.05 && z < 0.17, `${id}: the bar is ${z.toFixed(3)} in front of the ankle at ${i}/${STEPS}${returns ? " of the way up" : ""}`); // from the heel to the ball of the foot
      }
    }
  }
  const lean = (returns) => demoPose(DEMOS["seed-barbell-squat"], 0.4, returns).pelvis.pitch;
  assert.ok(lean(true) > lean(false) + 2, "coming up the trunk stays leaned for longer than going down");
});

// John, 2026-12-23: "I think deadlifts should start from the bottom not the top".
test("demos: a deadlift from the floor, blocks or pins starts at the bottom, and one that begins standing starts at the top", () => {
  const goesUp = (id) => demoPoseAt(DEMOS[id], DEMOS[id].time.out + 0.05, 0).hand.at[1] - demoPoseAt(DEMOS[id], 0, 0).hand.at[1];
  const lifted = Object.keys(DEMOS).filter((id) => /deadlift|rack_?-?pull|block-pull/i.test(id) && !/romanian|stiff|one-legged/i.test(id));
  assert.ok(lifted.length >= 27, `${lifted.length} demos`);
  for (const id of lifted) assert.ok(goesUp(id) > 0.25 && !DEMOS[id].lowers, `${id}: the weight goes ${goesUp(id).toFixed(2)} up first`);
  for (const id of ["seed-romanian-deadlift", "apogee-single-leg-romanian-deadlift", "Stiff-Legged_Barbell_Deadlift"]) assert.ok(goesUp(id) < -0.25 && DEMOS[id].lowers, `${id}: the weight goes ${goesUp(id).toFixed(2)} up first`);
});

// The standing foot of a forward lunge used to slide back over the floor, and the trunk hardly leaned.
const footAt = (bones, side) => bones[`foot.${side}`].to;
test("demos: in a lunge, split squat or step-up the working foot never slides, the back knee stays off the floor and the body goes up another way than down", () => {
  const working = { // the foot that carries the weight at the bottom, or the one that stays while the other steps
    Split_Squat_with_Dumbbells: "l", "apogee-dumbbell-split-squat": "l", "apogee-smith-machine-split-squat": "l", Dumbbell_Rear_Lunge: "l", "apogee-curtsy-lunge": "l", Dumbbell_Step_Ups: "l", "apogee-step-down": "l",
  };
  for (const [id, side] of Object.entries(working)) for (const returns of [false, true]) {
    const [x, y, z] = footAt(solvePose(demoPose(DEMOS[id], 0)).bones, side);
    for (let i = 0; i <= STEPS; i++) {
      const { bones } = solvePose(demoPose(DEMOS[id], i / STEPS, returns)), gone = length(sub(footAt(bones, side), [x, y, z]));
      assert.ok(gone < 0.005, `${id}: the working foot moves ${gone.toFixed(3)} by ${i}/${STEPS}${returns ? " of the way back" : ""}`);
    }
  }
  // In a forward lunge the back foot stays on its ball, which is where the foot turns.
  for (const id of ["Dumbbell_Lunges", "Barbell_Lunge", "Bodyweight_Walking_Lunge"]) for (const returns of [false, true]) {
    const ball = (k) => { const { turn, to } = solvePose(demoPose(DEMOS[id], k, returns)).bones["foot.r"]; return add(to, rotate(turn, sub(JOINTS.toes, JOINTS.ankle))); };
    const [, , first] = ball(0);
    for (let i = 0; i <= STEPS; i++) assert.ok(Math.abs(ball(i / STEPS)[2] - first) < 0.03, `${id}: the back foot slides ${(ball(i / STEPS)[2] - first).toFixed(3)} at ${i}/${STEPS}`);
  }
  for (const id of ["Dumbbell_Lunges", "Dumbbell_Rear_Lunge", "apogee-dumbbell-split-squat", "apogee-curtsy-lunge"]) {
    const knee = solvePose(demoPose(DEMOS[id], 1)).bones["shin.r"].to[1];
    assert.ok(knee > 0.05 && knee < 0.3, `${id}: the back knee is ${knee.toFixed(3)} high at the bottom`);
  }
  const lean = (id, k, returns) => { const { pelvis, spine } = demoPose(DEMOS[id], k, returns); return pelvis.pitch + spine; };
  for (const id of ["Dumbbell_Lunges", "Dumbbell_Rear_Lunge", "Split_Squat_with_Dumbbells"]) assert.ok(lean(id, 0.4, true) > lean(id, 0.4, false) + 2, `${id}: coming up the trunk leans ${lean(id, 0.4, true).toFixed(0)} degrees, going down ${lean(id, 0.4, false).toFixed(0)}`);
});

test("demos: in a step-up the body tips over the foot on the box before the other foot leaves the floor", () => {
  for (const id of ["Dumbbell_Step_Ups", "Barbell_Step_Ups", "apogee-bodyweight-step-up", "Step-up_with_Knee_Raise"]) for (const returns of [false, true]) {
    const demo = DEMOS[id], ground = solvePose(demoPose(demo, 0)).bones["foot.r"].to[1];
    let checked = 0;
    for (let i = 0; i <= STEPS; i++) {
      const { bones } = solvePose(demoPose(demo, i / STEPS, returns)), high = footAt(bones, "r")[1] - ground;
      if (high < 0.12 || high > 0.3) continue; // just off the floor: nothing but the foot on the box holds the body
      const ahead = bones["armSwing.l"].to[2] - footAt(bones, "l")[2];
      checked += 1;
      assert.ok(ahead > 0 && ahead < 0.3, `${id}: the shoulders are ${ahead.toFixed(2)} in front of the ankle on the box at ${i}/${STEPS}${returns ? " of the way down" : ""}`);
    }
    assert.ok(checked > 0, `${id}: never just off the floor`);
  }
});

test("demos: weights in both hands of a lunge or step-up hang from straight arms and move with the body, never off the hands", () => {
  const ids = Object.keys(DEMOS).filter((id) => DEMOS[id].rides === "both");
  assert.ok(ids.length >= 10, `${ids.length} demos`);
  for (const id of ids) for (let i = 0; i < 40; i++) {
    const pose = demoPoseAt(DEMOS[id], (2 + i / 40) * demoSeconds(DEMOS[id]), 1), { missed, bones } = solvePose(pose);
    assert.ok(missed < 0.002, `${id}: a hand or foot is ${missed.toFixed(3)} off at ${i}/40`);
    for (const side of ["l", "r"]) {
      const reach = length(sub(bones[`hand.${side}`].to, bones[`armSwing.${side}`].to)) / (LIMBS.arm + LIMBS.fore);
      assert.ok(reach > 0.9, `${id}: the arm is only ${(reach * 100).toFixed(0)}% straight at ${i}/40`);
    }
  }
});

test("demos: in a raise the shoulder comes up with the arm, highest at the top, and further back to the side than to the front", () => {
  const at = (id, k, side = "l") => { // the shoulder from the ribcage: up and forwards
    const { bones } = solvePose(demoPose(DEMOS[id], k)), { turn, to } = bones.chest, [x, y, z, w] = turn;
    return rotate([-x, -y, -z, w], sub(bones[`armSwing.${side}`].to, to)).slice(1);
  };
  const ids = ["seed-dumbbell-lateral-raise", "Seated_Side_Lateral_Raise", "One-Arm_Side_Laterals", "Cable_Seated_Lateral_Raise", "apogee-machine-lateral-raise",
    "Front_Dumbbell_Raise", "apogee-barbell-front-raise", "Standing_Front_Barbell_Raise_Over_Head"];
  for (const id of ids) {
    let before = at(id, 0)[0];
    for (let i = 1; i <= STEPS; i++) {
      const [high] = at(id, i / STEPS);
      assert.ok(high > before - 0.0005, `${id}: the shoulder drops at ${i}/${STEPS} while the arm goes up`);
      before = high;
    }
    const risen = before - at(id, 0)[0]; // 1 is about 90 cm: 1.5 to 6 cm, more is a shrug
    assert.ok(risen > 0.016 && risen < 0.065, `${id}: the shoulder comes up ${(risen * 90).toFixed(1)} cm`);
  }
  const back = (id) => at(id, 0)[1] - at(id, 1)[1];
  assert.ok(back("seed-dumbbell-lateral-raise") > back("Front_Dumbbell_Raise") + 0.01, "to the side the shoulder goes further back than to the front");
  assert.ok(Math.abs(at("One-Arm_Side_Laterals", 1, "r")[0] - at("One-Arm_Side_Laterals", 0, "r")[0]) < 0.005, "the shoulder of the arm that stays down stays down");
});

// The shoulder against the ribcage, forwards and up, in the chest's own directions (0.102).
test("demos: in flies and face pulls the shoulder goes with the arm, forwards and back; in upright rows it comes up, and the elbow never jumps", () => {
  const shoulder = (id, k) => {
    const { bones } = solvePose(demoPose(DEMOS[id], k)), at = rotate(conjugate(bones.chest.turn), sub(bones["armSwing.l"].to, bones.chest.to));
    return { up: at[1], forward: at[2] };
  };
  const travel = (id) => shoulder(id, 1).forward - shoulder(id, 0).forward; // 1 is about 90 cm
  for (const id of ["apogee-bent-over-dumbbell-reverse-fly", "Reverse_Flyes", "Reverse_Machine_Flyes", "Cable_Rear_Delt_Fly", "Band_Pull_Apart", "Face_Pull"]) {
    assert.ok(travel(id) < -0.045 && travel(id) > -0.11, `${id}: the shoulder goes ${(travel(id) * 90).toFixed(1)} cm forwards on the pull; it should go 4 to 10 back`);
  }
  for (const id of ["Cable_Crossover", "Low_Cable_Crossover", "apogee-standing-cable-fly-mid-height"]) {
    assert.ok(travel(id) > 0.02 && travel(id) < 0.08, `${id}: the shoulder goes ${(travel(id) * 90).toFixed(1)} cm forwards; it should go 2 to 7`);
  }
  for (const id of ["Upright_Barbell_Row", "Standing_Dumbbell_Upright_Row", "Smith_Machine_Upright_Row"]) {
    const risen = shoulder(id, 1).up - shoulder(id, 0).up;
    assert.ok(risen > 0.02 && risen < 0.06, `${id}: the shoulder rises ${(risen * 90).toFixed(1)} cm`);
    let last;
    for (let i = 0; i <= 50; i++) { // the elbow used to whip round behind the back in the first moments
      const elbow = solvePose(demoPose(DEMOS[id], i / 50)).bones["foreSwing.l"].to;
      if (last !== undefined) assert.ok(length(sub(elbow, last)) < 0.03, `${id}: the elbow jumps at ${i}/50`);
      last = elbow;
    }
  }
});

// Nobody can hang with their weight in front of or behind their hands (0.103; before, the body ended up 10 to 28 cm behind the bar).
test("demos: in a pull-up or chin-up the body's weight stays under the hands, both ways, and the shoulders come down from the ears first", () => {
  const ids = ["seed-pull-up", "Chin-Up", "apogee-wide-grip-pull-up", "V-Bar_Pullup", "Mixed_Grip_Chin", "Gironda_Sternum_Chins", "apogee-chest-to-bar-pull-up", "apogee-ring-pull-up", "apogee-l-sit-pull-up"];
  const share = [["head", 0.07], ["chest", 0.22], ["spine", 0.12], ["pelvis", 0.11], ["thighSwing", 0.08], ["shin", 0.09], ["foot", 0.03], ["foreSwing", 0.04]]; // of the body, roughly; the last four on each side
  for (const id of ids) {
    for (const returns of [false, true]) for (let i = 0; i <= 12; i++) {
      const { bones } = solvePose(demoPose(DEMOS[id], i / 12, returns));
      let sum = 0, all = 0;
      for (const [name, part] of share) for (const bone of bones[name] ? [name] : [`${name}.l`, `${name}.r`]) { sum += part * bones[bone].to[2]; all += part; }
      const off = (sum / all - bones["hand.l"].to[2]) * 90; // cm
      assert.ok(Math.abs(off) < 8, // this rough sum is up to 6 cm off where the demos' own finer one is within 2
`${id}: the weight hangs ${off.toFixed(1)} cm off the hands at ${i}/12${returns ? " of the way back" : ""}`);
    }
    const [hang, start, top] = [0, 0.13, 1].map((k) => demoPose(DEMOS[id], k).shrug);
    assert.ok(hang > start + 1 && hang > top + 10, `${id}: the shoulders do not come down (${[hang, start, top].map(Math.round)})`);
  }
});

test("demos: in a cable row the trunk tips forward at the reach, comes upright before the arms are done and never leans back", () => {
  const lean = (id, k, returns) => { const [, y, z] = rotate(solvePose(demoPose(DEMOS[id], k, returns)).bones.chest.turn, [0, 1, 0]); return Math.atan2(z, y) * 180 / Math.PI; };
  for (const id of ["Seated_Cable_Rows", "apogee-seated-cable-row-wide-grip", "Seated_One-arm_Cable_Pulley_Rows", "Cable_Rope_Rear-Delt_Rows", "apogee-standing-cable-row"]) {
    const [reach, half, end] = [0, 0.5, 1].map((k) => lean(id, k));
    assert.ok(reach - end > 10 && reach - end < 25, `${id}: the trunk moves ${(reach - end).toFixed(1)} degrees`);
    assert.ok((reach - half) / (reach - end) > 0.7, `${id}: half way through the pull the trunk is still far forward`);
    assert.ok(lean(id, 0.5, true) > half + 1, `${id}: on the way back the trunk should follow the arms, not rewind the pull`);
    for (let i = 0; i <= 20; i++) for (const returns of [false, true]) assert.ok(lean(id, i / 20, returns) > -6, `${id}: leans back at ${i}/20`);
  }
});

// 0.104: in the demos the head lay back at the top of a hip thrust, and in a bridge the head and the arms sank into the floor.
test("demos: in a hip thrust the back hinges on one spot and the chin stays tucked; in a glute bridge the head stays on the floor, and the feet are on their own sides", () => {
  const thrusts = ["seed-hip-thrust", "apogee-smith-machine-hip-thrust", "apogee-machine-hip-thrust", "apogee-single-leg-hip-thrust", "apogee-b-stance-hip-thrust"];
  const bridges = ["Barbell_Glute_Bridge", "Butt_Lift_Bridge", "Single_Leg_Glute_Bridge", "apogee-feet-elevated-glute-bridge", "apogee-kas-glute-bridge"];
  for (const id of thrusts) {
    const edge = DEMOS[id].equipment.filter(({ shape, on, at, size }) => shape === "box" && on === undefined && at[2] < -0.5 && at[1] + size[1] / 2 < 0.6).sort((a, b) => b.at[1] + b.size[1] / 2 - a.at[1] - a.size[1] / 2)[0];
    const corner = [0, edge.at[1] + edge.size[1] / 2, edge.at[2] + edge.size[2] / 2], spots = [];
    for (let i = 0; i <= 12; i++) {
      const { bones } = solvePose(demoPose(DEMOS[id], i / 12)), { chest, head } = bones;
      spots.push(rotate(conjugate(chest.turn), sub(corner, chest.to))[1]);
      const face = rotate(head.turn, [0, 0, 1]); // where the face looks: the trunk alone, tipped back 90 degrees, would look at the ceiling
      assert.ok(Math.atan2(face[1], face[2]) * 180 / Math.PI < 60, `${id}: the head lies back at ${i}/12`);
    }
    assert.ok(Math.max(...spots) - Math.min(...spots) < 0.07, `${id}: the back slides ${((Math.max(...spots) - Math.min(...spots)) * 90).toFixed(1)} cm along the bench`);
  }
  for (const id of bridges) for (let i = 0; i <= 24; i++) {
    const { bones } = solvePose(demoPoseAt(DEMOS[id], demoSeconds(DEMOS[id]) * i / 24, 0));
    const skull = add(bones.head.to, rotate(bones.head.turn, sub([0, 1.87, -0.111], bones.head.from)))[1];
    assert.ok(Math.abs(skull) < 0.045, `${id}: the back of the head is ${(skull * 90).toFixed(1)} cm above the floor at ${i}/24`);
  }
  for (const id of [...thrusts, ...bridges]) {
    const { bones } = solvePose(demoPose(DEMOS[id], 0));
    assert.ok(bones["foot.l"].to[0] > 0.03 && bones["foot.r"].to[0] < -0.03, `${id}: a foot is on the wrong side`);
  }
});

test("demos: in an overhead press the head is back before the bar passes it and through under it at the top; where the legs drive, they are straight before the arms are", () => {
  const head = (id, seconds) => { const { bones } = solvePose(demoPoseAt(DEMOS[id], seconds, 0)); return bones.head.to[2] - bones.chest.to[2]; };
  for (const id of ["seed-overhead-press", "Push_Press", "Power_Jerk"]) {
    const demo = DEMOS[id], { out, back } = demo.time, way = Array.from({ length: 61 }, (_, i) => out * i / 60), total = out + 0.25 + back;
    const bar = (t) => solvePose(demoPoseAt(demo, t, 0)).bones["hand.l"].to[1], brow = (t) => solvePose(demoPoseAt(demo, t, 0)).bones.head.to[1] + 0.1;
    const passes = way.find((t) => bar(t) > brow(t)), returns = Array.from({ length: 61 }, (_, i) => out + 0.25 + back * i / 60).find((t) => bar(t) < brow(t));
    assert.ok(head(id, passes) < head(id, out) - 0.015, `${id}: the head is not back when the bar passes it on the way up`);
    assert.ok(head(id, returns) < head(id, out) - 0.015 && returns < total, `${id}: the head is not back when the bar passes it on the way down`);
  }
  const straight = (id, name, seconds) => { const { lines } = solvePose(demoPoseAt(DEMOS[id], seconds, 0)), arm = name === "arm"; return length(sub(...lines.l[arm ? 0 : 1])) / (arm ? LIMBS.arm + LIMBS.fore : LIMBS.thigh + LIMBS.shin); };
  for (const id of ["Push_Press", "apogee-dumbbell-push-press", "Double_Kettlebell_Push_Press", "apogee-barbell-thruster"]) {
    const { out } = DEMOS[id].time, times = Array.from({ length: 61 }, (_, i) => out * i / 60), low = times.reduce((a, b) => (straight(id, "leg", b) < straight(id, "leg", a) ? b : a));
    const up = (name) => { const most = Math.max(...times.map((t) => straight(id, name, t))); return times.find((t) => t > low && straight(id, name, t) > 0.98 * most); };
    assert.ok(up("leg") + 0.2 < up("arm"), `${id}: the legs are straight at ${up("leg")} s, the arms at ${up("arm")} s`);
  }
});

test("demos: in a hanging leg raise the legs stay straight, and the body swings back so that its weight stays under the hands", () => {
  const share = [["head", 0.07], ["chest", 0.22], ["spine", 0.12], ["pelvis", 0.11], ["thighSwing", 0.08], ["shin", 0.09], ["foot", 0.03], ["foreSwing", 0.04]]; // as for the pull-ups
  for (const id of ["Hanging_Leg_Raise", "apogee-hanging-knee-raise", "Wind_Sprints"]) for (let i = 0; i <= 24; i++) {
    const { bones, lines } = solvePose(demoPoseAt(DEMOS[id], demoSeconds(DEMOS[id]) * i / 24));
    if (id === "Hanging_Leg_Raise") for (const side of ["l", "r"]) assert.ok(length(sub(...lines[side][1])) > 0.978 * (LIMBS.thigh + LIMBS.shin), `${id}: a knee bends at ${i}/24`);
    let sum = 0, all = 0;
    for (const [name, part] of share) for (const bone of bones[name] ? [name] : [`${name}.l`, `${name}.r`]) { sum += part * bones[bone].to[2]; all += part; }
    assert.ok(Math.abs(sum / all - bones["hand.l"].to[2]) * 90 < 9, `${id}: the weight hangs ${((sum / all - bones["hand.l"].to[2]) * 90).toFixed(1)} cm off the hands at ${i}/24`);
  }
});

// John, 2026-12-24: "The wrist kind of just snaps downwards". Hands were turned to what they held whatever the forearm did, up to 160 degrees.
test("demos: no wrist that holds something bends further than a person's, and no fixed handle lies across the fist", () => {
  // Hands that hold a foot or a head, or lie on the floor, are placed by themselves (`placed`); cupped under a bar end or a dumbbell's plate, or
  // resting on a pad, nothing runs through the fist.
  const cupped = ["apogee-landmine-bulgarian-split-squat",
    "apogee-landmine-reverse-lunge", "apogee-landmine-squat", "apogee-overhead-walking-lunge", "Calf_Stretch_Elbows_Against_Wall", "Iliotibial_Tract-SMR", "Peroneals-SMR"];
  for (const [id, demo] of Object.entries(DEMOS)) {
    const fixed = !cupped.includes(id) && !demo.equipment.some(({ on }) => on === "hand" || on === "hands" || on === "held" || on === "grip");
    for (let i = 0; i <= 8; i++) {
      const pose = demoPoseAt(demo, demo.time.out * i / 8, 0), { bones } = solvePose(pose);
      for (const side of ["l", "r"]) {
        const own = side === "r" && pose.other !== undefined ? { ...pose, ...pose.other } : pose;
        if ((own.grip ?? 1) <= 0.45 || own.hand.placed) continue;
        const [hand, fore] = [bones[`hand.${side}`], bones[`foreSwing.${side}`]].map((bone) => (side === "r" ? mirrored(bone) : bone));
        const { bend, most } = wristOf(hand.turn, unit(sub(hand.to, fore.to)));
        assert.ok(bend < most + 8, `${id}: the ${side} wrist bends ${bend.toFixed(0)} degrees at ${i}/8, ${most.toFixed(0)} is the most`);
        if (!fixed || own.hand.frame !== undefined) continue;
        const aslant = Math.acos(Math.min(1, dot(rotate(hand.turn, HAND.thumbward), unit(own.hand.bar)))) * 180 / Math.PI;
        assert.ok(aslant < 30, `${id}: what the ${side} hand holds lies ${aslant.toFixed(0)} degrees aslant in it at ${i}/8`);
      }
    }
  }
});

// The Olympic lifts, 2026-12-24. The bar went through the face on its way overhead, and nothing above would have seen it.
const OLYMPIC = Object.entries(DEMOS).filter(([, { time }]) => time.clock !== undefined), WITH_BAR = OLYMPIC.filter(([, { equipment }]) => equipment.some(({ on }) => on === "hands"));

test("demos: the bar of an Olympic lift goes round the head and stays in front of the legs", () => {
  assert.ok(OLYMPIC.length >= 28 && WITH_BAR.length >= 24, `${OLYMPIC.length} lifts, ${WITH_BAR.length} with a bar`);
  for (const [id, demo] of WITH_BAR) {
    const total = demoSeconds(demo);
    for (let t = 0; t < total; t += 1 / 60) {
      const pose = demoPoseAt(demo, t, 0), { bones } = solvePose(pose), [, y, z] = pose.hand.at, [, headY, headZ] = add(rotate(bones.head.turn, [0, 0.1, 0]), bones.head.to);
      assert.ok(Math.hypot(y - headY, z - headZ) > 0.125, `${id}: the bar is ${Math.hypot(y - headY, z - headZ).toFixed(3)} from the middle of the head after ${t.toFixed(2)} s`);
      const [hip, knee, ankle] = ["thighSwing.l", "shin.l", "foot.l"].map((name) => bones[name].to), [from, to] = y < knee[1] ? [ankle, knee] : [knee, hip];
      if (y > hip[1] || y < ankle[1] || pose.hand.at[2] < hip[2]) continue; // above the hips, the trunk is what it has to clear
      const leg = from[2] + (to[2] - from[2]) * (y - from[1]) / (to[1] - from[1]);
      assert.ok(z - leg > 0.055, `${id}: the bar is ${(z - leg).toFixed(3)} in front of the middle of the leg after ${t.toFixed(2)} s`);
    }
  }
});

// John, 2026-12-24: "The wrist kind of just snaps downwards, which is like super unrealistic."
test("demos: the wrists of an Olympic lift never bend further than a front rack needs, and never snap", () => {
  for (const [id, demo] of OLYMPIC) {
    const total = demoSeconds(demo);
    let before;
    for (let t = 0; t < total; t += 1 / 60) {
      const { bones } = solvePose(demoPoseAt(demo, t, 0)), fore = unit(sub(bones["hand.l"].to, bones["foreSwing.l"].to)), hand = rotate(bones["hand.l"].turn, HAND.along);
      const bend = Math.acos(Math.max(-1, Math.min(1, dot(fore, hand)))) * 180 / Math.PI;
      const { bend: from, most } = wristOf(bones["hand.l"].turn, fore); // a hand on a bar here is `placed`, so the test above passes it by
      assert.ok(from < most + 8, `${id}: the wrist bends ${from.toFixed(0)} degrees after ${t.toFixed(2)} s, ${most.toFixed(0)} is the most`);
      assert.ok(bend < 80, `${id}: the wrist bends ${bend.toFixed(0)} degrees after ${t.toFixed(2)} s`);
      if (before !== undefined) assert.ok(Math.abs(bend - before) < 12, `${id}: the wrist bends ${Math.abs(bend - before).toFixed(0)} degrees in a sixtieth of a second after ${t.toFixed(2)} s`);
      before = bend;
    }
  }
});

// John, 2026-12-24, on a picture of the catch: "Fix the wrists". They were bent forward over the bar, inside every limit above.
test("demos: with the bar on the shoulders the hands lie back, palms up and elbows in front", () => {
  const caught = WITH_BAR.filter(([id]) => /Clean/.test(id)), racked = [...caught.map(([id, { time }]) => [id, time.out]), ...["Split_Jerk", "Squat_Jerk", "Jerk_Balance", "Jerk_Dip_Squat"].map((id) => [id, 0]),
    ...["Front_Barbell_Squat", "Front_Barbell_Squat_To_A_Bench", "Front_Squat_Clean_Grip", "apogee-paused-front-squat", "apogee-front-rack-barbell-lunge", "apogee-smith-machine-front-squat"].flatMap((id) => [[id, 0], [id, DEMOS[id].time.out]])];
  assert.ok(caught.length >= 10, `${caught.length} cleans`);
  for (const [id, at] of racked) {
    if (["Clean_and_Jerk", "Clean_and_Press"].includes(id)) continue; // their way out ends overhead
    const { bones } = solvePose(demoPoseAt(DEMOS[id], at, 0)), { turn } = bones["hand.l"], palm = rotate(turn, HAND.palm), arm = unit(sub(bones["foreSwing.l"].to, bones["armSwing.l"].to));
    const { along, straight } = wristOf(turn, unit(sub(bones["hand.l"].to, bones["foreSwing.l"].to)));
    assert.ok(dot(sub(along, straight), palm) < 0, `${id}: the wrist bends forward`);
    assert.ok(palm[1] > 0.5, `${id}: the palm does not face up`);
    assert.ok(arm[2] > 0.6, `${id}: the elbow is not in front`);
  }
});

// John, 2026-12-26, on the barbell front squat from the front: "The elbows are inward too much."
test("demos: in the front rack the elbows are not inside the shoulders", () => {
  for (const id of ["Front_Barbell_Squat", "Front_Barbell_Squat_To_A_Bench", "Front_Squat_Clean_Grip", "apogee-paused-front-squat", "apogee-front-rack-barbell-lunge", "apogee-smith-machine-front-squat", "Clean", "Power_Clean"]) {
    const at = /Clean$/.test(id) && !id.startsWith("Front") ? DEMOS[id].time.out : 0;
    const { bones } = solvePose(demoPoseAt(DEMOS[id], at, 0));
    const out = bones["foreSwing.l"].to[0] - bones["armSwing.l"].to[0];
    assert.ok(out > 0, `${id}: the elbow is ${(-out * 100).toFixed(0)} cm inside the shoulder`);
  }
});

test("the hands on the end of a landmine bar go round the bar, not across where it isn't", () => {
  for (const id of ["apogee-landmine-press", "apogee-one-arm-landmine-press", "apogee-half-kneeling-landmine-press", "apogee-landmine-squat", "apogee-landmine-reverse-lunge", "apogee-landmine-bulgarian-split-squat"]) {
    const demo = DEMOS[id], [y, z] = demo.rest.hand.hinge;
    for (const k of [0, 0.25, 0.5, 0.75, 1]) {
      const pose = demoPose(demo, k), { bones } = solvePose(pose), [, py, pz] = pose.hand.at, long = Math.hypot(py - y, pz - z), way = [0, (py - y) / long, (pz - z) / long];
      for (const side of demo.rest.other?.hand === undefined ? ["l", "r"] : ["l"]) {
        const { turn, from, to } = bones[`hand.${side}`], flip = side === "l" ? 1 : -1, mirror = ([a, b, c]) => [a * flip, b, c];
        const grip = add(rotate(turn, sub(mirror(GRIP), from)), to), scale = (v, s) => v.map((n) => n * s), thumb = rotate(turn, mirror(HAND.thumbward));
        const off = sub(grip, [pose.hand.at[0] * flip, y, z]), along = off[0] * way[0] + off[1] * way[1] + off[2] * way[2];
        assert.ok(length(sub(off, scale(way, along))) < 0.015, `${id} ${side} ${k}: the hand is beside the bar`);
        assert.ok(Math.abs(thumb[0] * way[0] + thumb[1] * way[1] + thumb[2] * way[2]) > 0.7, `${id} ${side} ${k}: the bar lies across the fingers' way`);
      }
    }
  }
});
