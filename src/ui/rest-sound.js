// The sound at the end of a rest, and the screen kept on until it has played. It is set each time the New tab draws the
// running timer (or none), and it stays set when another tab is opened. A phone stops a web app that is locked or in the
// background, so it is heard only while the app is on screen; a rest that ran out while it was away stays quiet. With
// sounds off there is nothing to wait for, and the screen locks as usual.
import { playSound, soundsOn } from "./sound.js";
import { restScore } from "./app-scores.js";
import { keepAwake, letSleep } from "./wake-lock.js";

const LATE_MS = 1500;
const LINGER_MS = 5000; // the screen stays on while the sound rings
let pending = 0;
let sleep = 0;

// timer: { endsAt } as in src/domain/rest-timer.js, or null.
export function armRestSound(timer, {
  now = Date.now, play = () => playSound(restScore, 1, 1), hidden = () => document.hidden,
  awake = (on) => (on ? keepAwake("rest") : letSleep("rest")), wanted = soundsOn,
} = {}) {
  clearTimeout(pending);
  clearTimeout(sleep);
  const left = timer === null ? 0 : timer.endsAt - now();
  if (left <= 0) return awake(false);
  awake(wanted());
  pending = setTimeout(() => { if (!hidden() && now() - timer.endsAt < LATE_MS) play(); }, left);
  sleep = setTimeout(() => awake(false), left + LINGER_MS);
}
