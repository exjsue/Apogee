import test from "node:test";
import assert from "node:assert/strict";
import { isFeedbackAskDue, FEEDBACK_ASK_AFTER } from "../src/domain/feedback-ask.js";

const finished = (id) => ({ id, endedAt: "2026-10-01T11:00:00.000Z" });
const own = (count) => Array.from({ length: count }, (_, i) => finished(`w-${i}`));

test("the feedback note waits for enough finished workouts", () => {
  assert.equal(isFeedbackAskDue(own(FEEDBACK_ASK_AFTER - 1)), false);
  assert.equal(isFeedbackAskDue(own(FEEDBACK_ASK_AFTER)), true);
  assert.equal(isFeedbackAskDue([...own(FEEDBACK_ASK_AFTER - 1), { id: "open", endedAt: null }]), false);
});

test("imported Strong workouts do not count towards it", () => {
  const imported = Array.from({ length: 50 }, (_, i) => finished(i.toString(16).padStart(64, "0")));
  assert.equal(isFeedbackAskDue(imported), false);
  assert.equal(isFeedbackAskDue([...imported, ...own(FEEDBACK_ASK_AFTER)]), true);
});
