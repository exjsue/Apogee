// The fingers of the 3D exercise demos. John, 2026-12-27: "sometimes they phase through certain stuff", "some fingers don't really bend that way".

import test from "node:test";
import assert from "node:assert/strict";
import { closeHand, awayFrom, THICK, BENDS, FINGERS } from "../src/domain/hand-grip.js";
import { HAND, solvePose, closeOn, rotate, conjugate, dot, length, sub } from "../src/domain/body-rig.js";
import { DEMOS, demoPose, demoSeconds } from "../src/domain/exercise-demos.js";
import { demoPoseAt } from "../src/domain/demo-motion.js";

// Bars as they lie in the demos' hands: aslant by up to 30 degrees, from a cable's thin handle to a bar with a lifting strap round it.
const BARS = [-30, -20, -10, 0, 10, 20, 30].flatMap((slant) => [0.012, 0.015, 0.0205].map((radius) => ({ slant, at: [0, 0, 0], way: [Math.sin(slant * Math.PI / 180), Math.cos(slant * Math.PI / 180), 0], radius })));
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const apart = (a, b, c, d) => { let least = Infinity; for (let i = 0; i <= 10; i++) for (let k = 0; k <= 10; k++) least = Math.min(least, length(sub(mix(a, b, i / 10), mix(c, d, k / 10)))); return least; };

test("a closed hand: no finger goes into the bar, and the thumb not into the fingers", () => {
  for (const bar of BARS) {
    const hand = closeHand(bar), what = `${bar.slant} degrees, ${bar.radius}`;
    for (const [name, { joints }] of Object.entries(hand)) for (let k = name === "thumb" ? 1 : 0; k < 3; k++) {
      const into = bar.radius + THICK[name] - awayFrom(bar, joints[k], joints[k + 1]);
      assert.ok(into < 0.002, `${what}: ${name} ${k + 1} is ${(into * 1000).toFixed(1)} mm in the bar`);
    }
    for (const name of ["index", "middle"]) for (const k of [1, 2]) for (let j = 0; j < 3; j++) {
      const into = THICK.thumb + THICK[name] - apart(hand.thumb.joints[k], hand.thumb.joints[k + 1], hand[name].joints[j], hand[name].joints[j + 1]);
      assert.ok(into < 0.003, `${what}: the thumb is ${(into * 1000).toFixed(1)} mm in the ${name} finger`);
    }
  }
});

test("a closed hand: every joint bends the way and as far as a person's, and the fingers go round the bar", () => {
  for (const bar of BARS) {
    const hand = closeHand(bar);
    for (const name of Object.keys(FINGERS)) {
      const [knuckle, middle, last] = hand[name].bends, what = `${bar.slant} degrees, ${bar.radius}: ${name}`;
      assert.ok(knuckle >= BENDS.knuckle[0] && knuckle <= BENDS.knuckle[1], `${what} knuckle ${knuckle}`);
      assert.ok(middle >= 0 && middle <= BENDS.middle[1], `${what} middle joint ${middle}`);
      assert.ok(last >= 0 && last <= BENDS.last[1] && last <= BENDS.follow * middle + 0.01, `${what} last joint ${last}`);
      if (Math.abs(bar.slant) <= 20) assert.ok(knuckle + middle + last > 75, `${what} hardly bends`);
    }
  }
});

test("a closed hand: the fingers don't jump when the bar turns a little in it", () => {
  let before;
  for (let slant = -15; slant <= 30; slant += 0.25) {
    const hand = closeHand({ at: [0, 0, 0], way: [Math.sin(slant * Math.PI / 180), Math.cos(slant * Math.PI / 180), 0], radius: 0.015 });
    if (before !== undefined) for (const [name, { joints }] of Object.entries(hand)) joints.forEach((p, k) => {
      const moved = length(sub(p, before[name].joints[k]));
      assert.ok(moved < 0.006, `${name} ${k} moves ${(moved * 1000).toFixed(1)} mm at ${slant} degrees`);
    });
    before = hand;
  }
});

test("both hands close alike round one bar, whichever way its line is written", () => {
  const pose = demoPose(DEMOS["seed-overhead-press"], 0), { bones } = solvePose(pose), [x, y, z] = pose.hand.at;
  closeOn(bones, { l: 1, r: 1 }, { l: { at: [x, y, z], way: [1, 0, 0], radius: 0.015 }, r: { at: [-x, y, z], way: [1, 0, 0], radius: 0.015 } });
  for (const name of [...Object.keys(FINGERS), "thumb"]) for (const k of [1, 2, 3]) {
    const { l, r } = Object.fromEntries(["l", "r"].map((side) => [side, bones[`${name}${k}.${side}`].to]));
    assert.ok(length(sub(l, [-r[0], r[1], r[2]])) < 1e-6, `${name}${k}`);
  }
});

test("front rack: the bar lies flat on the hand, not through it", () => {
  for (const id of ["Front_Barbell_Squat", "Front_Barbell_Squat_To_A_Bench", "Front_Squat_Clean_Grip", "apogee-paused-front-squat", "apogee-front-rack-barbell-lunge", "apogee-smith-machine-front-squat", "Clean", "Power_Clean"]) {
    const demo = DEMOS[id], at = /^(Power_)?Clean$/.test(id) ? demo.time.out : 0, { bones } = solvePose(demoPoseAt(demo, at % demoSeconds(demo), 0));
    const through = Math.abs(dot(rotate(conjugate(bones["hand.l"].turn), [1, 0, 0]), HAND.palm));
    assert.ok(through < 0.12, `${id}: the bar goes ${(Math.asin(through) * 180 / Math.PI).toFixed(0)} degrees into the palm`);
  }
});
