// The sound at the end of a rest. It is set each time the New tab draws the running timer (or none), and it stays set
// when another tab is opened. A phone stops a web app that is locked or in the background, so it is heard only while the
// app is on screen; a rest that ran out while it was away stays quiet.
import { playSound } from "./sound.js";
import { restScore } from "./app-scores.js";

const LATE_MS = 1500;
let pending = 0;

// timer: { endsAt } as in src/domain/rest-timer.js, or null.
export function armRestSound(timer, { now = Date.now, play = () => playSound(restScore, 1, 1), hidden = () => document.hidden } = {}) {
  clearTimeout(pending);
  if (timer === null) return;
  const left = timer.endsAt - now();
  if (left <= 0) return;
  pending = setTimeout(() => { if (!hidden() && now() - timer.endsAt < LATE_MS) play(); }, left);
}
