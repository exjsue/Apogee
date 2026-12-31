// Keeps the screen on while something on it is being timed: a set's stopwatch, or a rest that ends with a sound. Each
// says when it starts and stops needing it, and the screen may lock once none of them does.
//
// Not every browser has it (an iPhone Home Screen app from iOS 18.4), and the phone may refuse (Low Power Mode): then the
// screen locks as usual, and the times are still right.

const holders = new Set();
let awake = null; // the promise of a screen wake lock, or null
let watching = false;

function ask() {
  if (awake !== null || holders.size === 0 || globalThis.document?.visibilityState !== "visible") return;
  const asked = Promise.resolve(navigator.wakeLock?.request("screen")).catch(() => undefined);
  awake = asked;
  asked.then((lock) => {
    const gone = () => { if (awake === asked) awake = null; };
    if (lock === undefined) gone();
    else lock.addEventListener("release", gone); // the browser lets go of it whenever the app is left
  });
}

export function keepAwake(who) {
  holders.add(who);
  if (!watching && globalThis.document !== undefined) {
    watching = true;
    document.addEventListener("visibilitychange", ask); // back in sight: asked for again
  }
  ask();
}

export function letSleep(who) {
  holders.delete(who);
  if (holders.size > 0) return;
  awake?.then((lock) => lock?.release()).catch(() => {});
  awake = null;
}
