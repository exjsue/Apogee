// What every bottom sheet does: Tab stays inside it, and its top bar can be pulled down to close it. Used by the exercise
// picker (src/ui/workout-view.js) and the exercise demo (src/ui/demo-view.js).

import { play, hold, letGo, stopMotion, SHEET } from "./motion.js";

// Tab and Shift+Tab wrap inside the sheet's panel (everything outside it is inert as well).
const FOCUSABLE = "button, input, select, textarea, a[href], [tabindex]";
export function trapTab(panel, event) {
  const items = [...panel.querySelectorAll(FOCUSABLE)].filter((el) => !el.disabled && el.tabIndex >= 0 && el.closest("[inert]") === null && el.getClientRects().length > 0);
  if (items.length === 0) return;
  const active = panel.ownerDocument.activeElement;
  const edge = event.shiftKey ? items[0] : items[items.length - 1];
  if (active !== edge && panel.contains(active)) return;
  event.preventDefault();
  (event.shiftKey ? items[items.length - 1] : items[0]).focus();
}

// The top of the sheet follows the finger: down closes it, up gives less and less, like a rubber band. While it is held
// nothing is animated.
const PULL_CLOSES_PX = 140;
export function pullToClose(bar, panel, close) {
  const backdrop = () => panel.previousElementSibling;
  let held = null;
  let dim = 0.8; // the backdrop's own opacity (app.css), read when the bar is taken
  const place = (y) => {
    hold(panel, { transform: `translateY(${y}px)` });
    hold(backdrop(), { opacity: String(dim * Math.min(1, Math.max(0, 1 - y / panel.offsetHeight))) });
  };
  // The sheet goes on from the finger at the finger's pace, the backdrop with it, and only then is the app drawn again:
  // drawing first made it stop for a moment and the backdrop jump.
  const leave = (y, speed) => {
    const size = panel.offsetHeight;
    const ms = Math.min(280, Math.max(140, (size - y) / Math.max(speed, 1.5)));
    const going = play(panel, { transform: [`translateY(${y}px)`, `translateY(${size + 20}px)`] }, ms, "cubic-bezier(0.3, 0.6, 0.6, 1)", { fill: "forwards" });
    if (going === null) return close();
    play(backdrop(), { opacity: [dim * Math.max(0, 1 - y / size), 0] }, ms, "linear", { fill: "forwards" });
    going.onfinish = close;
  };
  bar.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || event.target.closest("button") !== null) return;
    stopMotion(panel);
    dim = Number(panel.ownerDocument.defaultView.getComputedStyle(backdrop()).opacity);
    held = { id: event.pointerId, from: event.clientY, y: 0, last: event.clientY, at: event.timeStamp, speed: 0 };
    try { bar.setPointerCapture(event.pointerId); } catch { /* a synthetic test pointer cannot be captured */ }
  });
  bar.addEventListener("pointermove", (event) => {
    if (held === null || event.pointerId !== held.id) return;
    const ms = Math.max(1, event.timeStamp - held.at);
    held.speed = 0.7 * ((event.clientY - held.last) / ms) + 0.3 * held.speed;
    Object.assign(held, { last: event.clientY, at: event.timeStamp });
    const pulled = event.clientY - held.from;
    const size = panel.offsetHeight;
    held.y = pulled >= 0 ? pulled : -(1 - 1 / ((-pulled * 0.55) / size + 1)) * size * 0.35;
    place(held.y);
  });
  const release = (event) => {
    if (held === null || event.pointerId !== held.id) return;
    const { y, speed } = held;
    held = null;
    if (event.type === "pointerup" && (y > PULL_CLOSES_PX || (speed > 0.5 && y > 20))) return leave(y, speed);
    letGo(panel);
    letGo(backdrop());
    if (y !== 0) play(panel, { transform: [`translateY(${y}px)`, "none"] }, 260, SHEET);
  };
  bar.addEventListener("pointerup", release);
  bar.addEventListener("pointercancel", release);
}
