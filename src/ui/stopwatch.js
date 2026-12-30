// The stopwatch of a timed set on the screen: where the running one is kept, and what keeps its time current. The rules
// are in src/domain/stopwatch.js, its buttons in exercise-cards.js.
//
// Which row is being timed, and since when, is kept in localStorage, so it goes on if the phone closes the app. It is not
// in IndexedDB and not in backups: it is worth nothing once it is stopped, and only then is the time saved, in its row.

import { startStopwatch, stopwatchSeconds, readStopwatch } from "../domain/stopwatch.js";
import { formatElapsed } from "../domain/format.js";

export const STOPWATCH_KEY = "apogee.stopwatch";

// The browser tests pass a storage of their own. With storage blocked it still runs for as long as the app is open.
export function createStopwatchStore(storage = globalThis.localStorage) {
  let running = null;
  try {
    running = readStopwatch(storage.getItem(STOPWATCH_KEY));
  } catch { /* storage blocked */ }
  return {
    running: () => running,
    start(setId, nowMs) {
      running = startStopwatch(setId, nowMs);
      try {
        storage.setItem(STOPWATCH_KEY, JSON.stringify(running));
      } catch { /* storage blocked */ }
    },
    clear() {
      if (running === null) return;
      running = null;
      try {
        storage.removeItem(STOPWATCH_KEY);
      } catch { /* storage blocked */ }
    },
  };
}

// "0:07": minutes and seconds from the start, so the number does not change its form as it runs.
export const stopwatchText = (running, nowMs) => formatElapsed(0, stopwatchSeconds(running, nowMs) * 1000);

// ---- the screen stays on while a set is timed ----

let awake = null; // the promise of a screen wake lock, or null
// Not every browser has it, and the phone may refuse (Low Power Mode): then the screen locks as usual, and the time is still right.
export function keepAwake() {
  if (awake !== null || document.visibilityState !== "visible") return;
  const asked = Promise.resolve(navigator.wakeLock?.request("screen")).catch(() => undefined);
  awake = asked;
  asked.then((lock) => {
    const gone = () => { if (awake === asked) awake = null; };
    if (lock === undefined) gone();
    else lock.addEventListener("release", gone); // the browser lets go of it whenever the app is left
  });
}
function letSleep() {
  awake?.then((lock) => lock?.release()).catch(() => {});
  awake = null;
}

// ---- the ticker ----

let shown = null; // { element, running, stop }

// Keeps `element` at the time of `running`; the last drawing's element gives way to this one's. It ends by itself when the
// element leaves the page (another tab).
export function showStopwatch(element, running) {
  if (shown !== null) {
    Object.assign(shown, { element, running });
    return;
  }
  const update = () => {
    if (!shown.element.isConnected) return hideStopwatch();
    const text = stopwatchText(shown.running, Date.now());
    if (shown.element.textContent !== text) shown.element.textContent = text;
  };
  const onVisible = () => {
    if (document.visibilityState !== "visible") return;
    update();
    if (shown !== null) keepAwake();
  };
  const interval = setInterval(update, 200);
  document.addEventListener("visibilitychange", onVisible);
  shown = {
    element, running,
    stop: () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    },
  };
  keepAwake();
}

export function hideStopwatch() {
  shown?.stop();
  shown = null;
  letSleep();
}
