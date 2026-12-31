// The sounds of the ranks. How they sound is not tested; that each one exists and can be played is.
import test from "node:test";
import assert from "node:assert/strict";
import { calmScore, openScore, reachedScore, riseScore, turnScore } from "../src/ui/rank-scores.js";
import { RANK_COUNT, RANK_SETS } from "../src/domain/rank-names.js";

// A context that throws where a real one does: a number that is not finite, a time before 0, a slide to 0, an end before the start.
function fakeContext() {
  const heard = { voices: 0, last: 0 };
  const number = (...all) => { for (const one of all) if (!Number.isFinite(one)) throw new TypeError(`not a number: ${one}`); };
  const time = (at) => { number(at); if (at < 0) throw new RangeError(`before the start: ${at}`); };
  const param = () => {
    const own = { set value(value) { number(value); } };
    own.setValueAtTime = own.linearRampToValueAtTime = (value, at) => { number(value); time(at); };
    own.exponentialRampToValueAtTime = (value, at) => { number(value); time(at); if (value === 0) throw new RangeError("a slide to 0"); };
    return own;
  };
  const node = () => ({
    connect: (to) => to, gain: param(), frequency: param(), Q: param(), pan: param(),
    start(at) { time(at); this.from = at; heard.voices += 1; },
    stop(at) { time(at); if (at < this.from) throw new RangeError("it ends before it starts"); heard.last = Math.max(heard.last, at); },
  });
  const ctx = { sampleRate: 100, createBuffer: (sides, length) => { const data = new Float32Array(length); return { getChannelData: () => data }; } };
  for (const make of ["Oscillator", "BufferSource", "Gain", "BiquadFilter", "Convolver", "StereoPanner", "WaveShaper"]) ctx[`create${make}`] = node;
  return { ctx, heard };
}
const playable = (name, score, zero) => {
  const { ctx, heard } = fakeContext();
  assert.doesNotThrow(() => score.play(ctx, {}, zero), name);
  assert.ok(heard.voices > 0, `${name} is silent`);
  assert.ok(heard.last - zero <= score.long, `${name} is cut off: it lasts ${heard.last - zero} of ${score.long} s`);
};

test("rank sounds: every rank of every set has its rank-up and its figure, and all of them can be played, also when they start late", () => {
  for (const { id } of RANK_SETS) {
    for (let rank = 1; rank <= RANK_COUNT; rank++) {
      if (rank > 1) for (const zero of [0, -0.4, 100]) playable(`${id} ${rank}`, riseScore(id, rank, 1), zero);
      playable(`${id} ${rank} opens`, openScore(id, rank), 0);
      playable(`${id} ${rank} calm`, calmScore(id, rank), 0);
    }
    playable(`${id} reached`, reachedScore(id, 3), 0);
    playable(`${id} turn`, turnScore(id, 6, 7.2), 0);
  }
});

test("workout sounds: each can be played, also when it starts late, and ends within its length", async () => {
  const scores = await import("../src/ui/app-scores.js");
  assert.equal(Object.keys(scores).length, 5);
  for (const [name, one] of Object.entries(scores)) for (const zero of [0, -0.4, 100]) playable(name, one, zero);
});
