// The figure's own body must not pass through itself. The first version of the overhead triceps extensions pulled the elbows
// 10 cm in, so the upper arms went 1 to 2 cm into the head. This checks the bones, which is cheap: the upper arm (shoulder to elbow)
// must stay at least 0.14 from the middle of the head (head about 0.095 + arm about 0.045) at every point of every demo.
// A measure on the skin itself, with the real model, showed the same demos and no others.

import test from "node:test";
import assert from "node:assert/strict";
import { DEMOS, demoSeconds } from "../src/domain/exercise-demos.js";
import { demoPoseAt } from "../src/domain/demo-motion.js";
import { solvePose, add, sub, rotate, length, JOINTS, HEAD_MARK } from "../src/domain/body-rig.js";
import { NECK_TRIM } from "../tools/neck-trim.mjs";

// Lying on the side with the head resting on the arm: the arm is meant to be under the head.
const HEAD_ON_ARM = new Set(["Latissimus_Dorsi-SMR", "Side_Lying_Groin_Stretch", "On_Your_Side_Quad_Stretch", "Quad_Stretch", "Side-Lying_Floor_Stretch"]);
const CLEAR = 0.14;

const away = (point, a, b) => {
  const line = sub(b, a), from = sub(point, a), along = (from[0] * line[0] + from[1] * line[1] + from[2] * line[2]) / (line[0] ** 2 + line[1] ** 2 + line[2] ** 2);
  const t = Math.max(0, Math.min(1, along));
  return length(sub(from, line.map((v) => v * t)));
};

test("demos: the upper arms never go through the head", () => {
  for (const [id, demo] of Object.entries(DEMOS)) {
    if (HEAD_ON_ARM.has(id)) continue;
    for (let k = 0; k <= 12; k++) {
      const { bones } = solvePose(demoPoseAt(demo, demoSeconds(demo) * k / 12, 0));
      const middle = add(rotate(bones.head.turn, [0, 0.1, 0]), bones.head.to);
      for (const side of ["l", "r"]) {
        const gap = away(middle, bones[`armSwing.${side}`].to, bones[`foreSwing.${side}`].to);
        assert.ok(gap >= CLEAR, `${id}: the ${side} upper arm is ${gap.toFixed(3)} from the middle of the head at ${k}/12 of the rep (needs ${CLEAR})`);
      }
    }
  }
});

// The skeleton's head joint has to go down by as much as the model's head, or the head turns about the wrong point in every demo.
test("demos: the head joint is as much lower as the model's neck is shorter", () => {
  assert.ok(Math.abs(HEAD_MARK[1] - JOINTS.head[1] - NECK_TRIM) < 1e-9);
});
