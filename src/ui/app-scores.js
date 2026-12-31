// The sounds of a workout: a set checked, the rest over, a new record, the workout finished and the week's streak goal
// reached. Same instruments and same player as the rank sounds (sound-kit.js, sound.js). Only these moments have one:
// a set is logged dozens of times a week, so its sound is the shortest and quietest.
import { hz, makeKit } from "./sound-kit.js";

const score = (long, play) => ({ long, play: (ctx, out, zero) => play(makeKit(ctx, out, zero)) });

export const checkScore = score(0.4, (k) => {
  k.click(0, 0.1, 2400);
  k.marimba(0, hz(84), 0.22, 0.16);
});
// Three calls, to be heard from a bench with music on.
export const restScore = score(1.9, (k) => {
  [0, 0.28, 0.56].forEach((t, j) => k.bell(t, hz(j === 2 ? 88 : 81), j === 2 ? 1.1 : 0.4, 0.3));
});
// A quick climb that opens into glitter. It starts after the set's own tick.
export const recordScore = score(2.1, (k) => {
  [72, 76, 79, 84].forEach((note, j) => k.pluck(0.16 + j * 0.075, hz(note), 0.7, 0.2));
  k.bell(0.46, hz(88), 1.2, 0.2);
  k.sparkle(0.5, 0.45, 9, 0.04, 1700, 2);
});
// A settled, low chord: it is done.
export const finishScore = score(2.6, (k) => {
  k.thud(0, 0.45, 70);
  [60, 67, 72, 76].forEach((note, j) => k.marimba(0.02 + j * 0.045, hz(note), 1.3, 0.17));
  k.bell(0.24, hz(72), 1.6, 0.11);
});
// The workout that completes the week: a rush, then a higher and fuller chord than a plain finish.
export const streakScore = score(3.2, (k) => {
  k.swish(0, 0.5, 400, 3600, 0.3);
  k.thud(0.46, 0.6, 62);
  [67, 72, 76, 79, 84].forEach((note, j) => k.bell(0.48 + j * 0.07, hz(note), 1.7, 0.13));
  k.sparkle(0.8, 0.8, 12, 0.04, 1700, 2);
});
