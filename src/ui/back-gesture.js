// Going back without reaching for the button: a swipe from the left edge, and a tap on the tab that is already open.
// Both press the page's own Back button, so a page with something unsaved asks its question as it always does.

const BACK = ['cancel-past-edit', 'back-to-history', 'trend-back', 'close-inbox', 'strong-back', 'rank-back'].map((name) => `[data-action="${name}"]`).join(", ");

const EDGE = 24; // how near the left edge a swipe starts, px
const FAR = 70; // and how far it goes

// Presses Back if the page has one; false when it is already a tab's first screen.
export function goBack(view) {
  const back = view.querySelector(BACK);
  back?.click();
  return back !== null;
}

// The listeners are passive: scrolling and taps behave as without them.
export function installBackSwipe(view) {
  let from = null;
  view.addEventListener("touchstart", (event) => {
    const [touch] = event.touches;
    from = event.touches.length === 1 && touch.clientX <= EDGE && event.target.closest("[data-no-pull], .number-pad") === null
      ? { x: touch.clientX, y: touch.clientY }
      : null;
  }, { passive: true });
  view.addEventListener("touchcancel", () => { from = null; }, { passive: true });
  view.addEventListener("touchend", (event) => {
    const start = from;
    from = null;
    if (start === null) return;
    const [touch] = event.changedTouches;
    const [across, down] = [touch.clientX - start.x, Math.abs(touch.clientY - start.y)];
    if (across >= FAR && down < across / 2) goBack(view);
  }, { passive: true });
}
