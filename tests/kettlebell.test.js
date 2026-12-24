import { test } from "node:test";
import assert from "node:assert/strict";
import { BELL, hangOf } from "../src/domain/kettlebell.js";
import { add, dot, length, rotate, scale, solvePose, sub, unit, GRIP, HAND } from "../src/domain/body-rig.js";
import { DEMOS, demoSeconds } from "../src/domain/exercise-demos.js";
import { demoPoseAt } from "../src/domain/demo-motion.js";

test("kettlebell: in every demo the ball stays out of the forearm and never jumps to its other side", () => {
  const FPS = 60;
  let seen = 0;
  for (const [id, demo] of Object.entries(DEMOS)) for (const part of demo.equipment) {
    if (part.shape !== "kettlebell" || part.on !== "hand" || part.hang !== undefined) continue;
    for (const [side, flip] of [["l", 1], ["r", -1]]) {
      if (part.only !== undefined && part.only !== side) continue;
      seen += 1;
      const mirrored = ([x, y, z]) => [x * flip, y, z], size = part.size ?? 1, total = demoSeconds(demo);
      let before;
      for (let frame = 0; frame <= total * FPS; frame++) {
        const { bones } = solvePose(demoPoseAt(demo, frame / FPS)), { turn, from, to: wrist } = bones[`hand.${side}`], elbow = bones[`foreSwing.${side}`].to;
        const grip = add(rotate(turn, sub(mirrored(GRIP), from)), wrist), bar = unit(rotate(turn, mirrored(HAND.thumbward))), back = rotate(turn, scale(mirrored(HAND.palm), -1));
        const hang = hangOf({ grip, bar, back, elbow, wrist, size }), ball = add(grip, scale(hang, BELL.drop * size));
        const fore = sub(wrist, elbow), along = Math.max(0, Math.min(1, dot(sub(ball, elbow), fore) / dot(fore, fore)));
        const when = `${id}, ${side} hand, at ${(frame / FPS).toFixed(2)} s`;
        assert.ok(length(sub(ball, add(elbow, scale(fore, along)))) > BELL.ball * size, `${when}: the ball is in the forearm`);
        if (before) assert.ok(dot(hang, before) > Math.cos(45 * Math.PI / 180), `${when}: the ball jumps`);
        before = hang;
      }
    }
  }
  assert.ok(seen > 10);
});
