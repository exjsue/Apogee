// Plays the app's sounds, one at a time: the ranks' (rank-scores.js) and a workout's (app-scores.js).
//
// A phone lets a page make sound only after a tap, and may take that back while the app is in the background. So the first tap
// opens the sound, and so does the first one after coming back (listenForTaps). A sound asked for before that is left out;
// it is never played late.
//
// The sounds go on top of whatever else is playing and never stop it: they are "ambient" for the phone, which also means that
// the ring switch mutes them. Between sounds the audio is put to sleep, to spare the battery.
//
// On or off is a display preference in localStorage, like the theme. It is in no backup and is sent nowhere.

export const SOUND_KEY = "apogee.sounds"; // "0" when they are off

const LATE = 0.45; // seconds: a sound that could not start by then is left out
const SLEEP_MS = 400;

let off = null; // read once
let ctx = null;
let out = null;
let away = true; // the phone has to be asked with a tap (again)
let playing = null;
let sleeping = 0;

export function soundsOn() {
  if (off === null) {
    try { off = localStorage.getItem(SOUND_KEY) === "0"; } catch { off = false; } // storage blocked: the default
  }
  return !off;
}
export function setSounds(on) {
  off = !on;
  try {
    if (on) localStorage.removeItem(SOUND_KEY);
    else localStorage.setItem(SOUND_KEY, "0");
  } catch {
    // not saved: it still applies until the app is closed
  }
  if (off) stopSound();
}

function open() {
  const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (Context === undefined) return;
  try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch { /* the phone decides */ }
  ctx = new Context({ latencyHint: "interactive" });
  // Two sounds at their loudest never crack: the sum is held back, not cut off.
  const limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -8;
  limit.knee.value = 6;
  limit.ratio.value = 12;
  limit.attack.value = 0.002;
  limit.release.value = 0.18;
  limit.connect(ctx.destination);
  out = limit;
}

function sleep(ms) {
  clearTimeout(sleeping);
  sleeping = setTimeout(() => { if (playing === null) ctx?.suspend().catch(() => {}); }, ms);
}

// Has to run inside a tap. It makes no sound.
export function unlockSound() {
  if (!soundsOn()) return;
  try {
    if (ctx === null) open();
    if (ctx === null) return;
    ctx.resume().then(() => { away = false; if (playing === null) sleep(SLEEP_MS); }, () => {});
  } catch {
    ctx = null; // no sound on this phone: everything else goes on
  }
}

// wanted: whether there is anything to hear at all just now, so that nobody's audio is touched without need.
let anything = null;
export function listenForTaps(doc, wanted) {
  const first = anything === null;
  anything = wanted;
  if (!first) return;
  for (const type of ["touchend", "click", "keydown"]) doc.addEventListener(type, () => { if (away && anything()) unlockSound(); }, { capture: true, passive: true });
  doc.addEventListener("visibilitychange", () => {
    if (!doc.hidden) return;
    away = true;
    stopSound(0);
    ctx?.suspend().catch(() => {});
  });
}

// The one that is playing fades out.
export function stopSound(seconds = 0.12) {
  if (playing === null) return;
  const { bus, over } = playing;
  playing = null;
  clearTimeout(over);
  if (bus === null) return;
  const now = ctx.currentTime;
  bus.gain.cancelScheduledValues(now);
  bus.gain.setValueAtTime(bus.gain.value, now);
  bus.gain.linearRampToValueAtTime(0, now + seconds + 0.005);
  setTimeout(() => bus.disconnect(), 1000 * seconds + 60);
  sleep(1000 * seconds + SLEEP_MS);
}

// score: { long, play(ctx, out, zero) }, of rank-scores.js or app-scores.js. priority: a sound does not cut off one above
// it, so the tick of a set never silences the rank or the record that the same check brought. The ranks are 2. The moment of the call is its second 0, also when the audio takes
// a moment to wake.
export function playSound(score, level = 1, priority = 2) {
  if (!soundsOn() || ctx === null || document.hidden) return;
  if (playing !== null && playing.priority > priority) return;
  stopSound();
  clearTimeout(sleeping);
  const mine = { bus: null, over: 0, priority };
  playing = mine;
  const asked = performance.now();
  const start = () => {
    if (playing !== mine) return;
    const late = (performance.now() - asked) / 1000;
    if (late > LATE) { playing = null; return; }
    try {
      mine.bus = ctx.createGain();
      mine.bus.gain.value = level;
      mine.bus.connect(out);
      score.play(ctx, mine.bus, ctx.currentTime + 0.005 - late);
      mine.over = setTimeout(() => { if (playing === mine) stopSound(0); }, 1000 * score.long);
    } catch {
      stopSound(0); // the screen matters more than its sound
    }
  };
  if (ctx.state === "running") start();
  else ctx.resume().then(start, () => { if (playing === mine) playing = null; });
}
