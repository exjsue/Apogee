// The app's motion rules in one place (DECISIONS.md 2026-12-16): entrances ease out, what moves while it stays on screen
// eases in and out, exits are 20% shorter than entrances, rows come in 30 ms apart, nothing bounces, and only transforms,
// opacity, blur and masks move, never a height. Every helper does nothing under reduced motion. Nothing waits for any of it.

import { h } from "./dom.js";

export const OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
export const MOVE = "cubic-bezier(0.65, 0, 0.35, 1)";
export const SHEET = "cubic-bezier(0.32, 0.72, 0, 1)";
export const STAGGER_MS = 30;
export const MS = Object.freeze({ sheet: 400, pane: 340, menu: 180, move: 220, flight: 360 });
export const exitMs = (ms) => Math.round(ms * 0.8);

const windowOf = (element) => element.ownerDocument.defaultView;
export const isStill = (element) => windowOf(element)?.matchMedia("(prefers-reduced-motion: reduce)").matches ?? true;

export function play(element, frames, ms, easing = OUT, options = {}) {
  return isStill(element) ? null : element.animate(frames, { duration: ms, easing, ...options });
}

// Puts an element where only the script can know (under a finger, beside a chip). The page's policy and the guard test
// refuse inline styles, so it is an animation that holds one value; the last call for an element replaces the earlier ones.
const HOLD = "hold";
export function hold(element, values) {
  letGo(element);
  element.animate(Object.fromEntries(Object.entries(values).map(([name, value]) => [name, [value, value]])), { duration: 1, fill: "both", id: HOLD });
}
export const letGo = (element) => { for (const held of element.getAnimations()) if (held.id === HOLD) held.cancel(); };
export const stopMotion = (element) => { for (const running of element.getAnimations()) if (running.id !== HOLD) running.cancel(); };

// Two icons in one place. Which one shows is the stylesheet's business (.swap); they cross with a little blur.
export const swap = (first, second) => h("span", { class: "swap" }, first, second);

// A knob that slides between equal places (its width is one place) and stretches by 12% on the way. Where it rests is set
// by the stylesheet from data-at on its parent.
export function slideKnob(knob, from, to) {
  if (from === to) return;
  play(knob, { transform: [`translateX(${from * 100}%)`, `translateX(${(from + to) * 50}%) scaleX(1.12)`, `translateX(${to * 100}%)`] }, MS.move, MOVE);
}

// One ring, once, where something succeeded.
export function pulse(element) {
  if (isStill(element)) return;
  const ring = h("span", { class: "pulse-ring", "aria-hidden": "true" });
  element.append(ring);
  play(ring, { opacity: [0.7, 0], transform: ["scale(0.7)", "scale(1.7)"] }, 420).onfinish = () => ring.remove();
}

// Colour spreads from the finger: remembers where a control inside `root` was touched, for its round mask.
export function trackTouch(root, controls) {
  root.addEventListener("pointerdown", (event) => {
    const control = event.target.closest(controls);
    if (control === null) return;
    const box = control.getBoundingClientRect();
    hold(control, { "--touch-x": `${event.clientX - box.left}px`, "--touch-y": `${event.clientY - box.top}px` });
  }, { capture: true, passive: true });
}

// Rows that stay slide to their new place; new ones come in. Call measureRows before the rows are replaced and moveRows
// after. Rows are matched by data-row, and only those on screen are touched.
const onScreen = (list) => {
  const box = list.getBoundingClientRect();
  return (element) => {
    const row = element.getBoundingClientRect();
    return row.bottom > box.top && row.top < box.bottom ? row : null;
  };
};
export function measureRows(list) {
  const seen = onScreen(list);
  return new Map([...list.querySelectorAll("[data-row]")].map((row) => [row.dataset.row, seen(row)?.top]).filter(([, top]) => top !== undefined));
}
// why: "open" (the list arrives), "filter", "fold" (variations open or close) or "type". While typing nothing is
// staggered: a wait on every letter would make the search feel slow.
export function moveRows(list, before, why) {
  if (isStill(list)) return;
  const seen = onScreen(list);
  let count = 0;
  for (const row of list.querySelectorAll("[data-row]")) {
    const box = seen(row);
    if (box === null) {
      if (row.getBoundingClientRect().top > list.getBoundingClientRect().bottom) break;
      continue;
    }
    const was = before.get(row.dataset.row);
    if (was !== undefined && why !== "open") {
      if (Math.abs(was - box.top) > 1) play(row, { transform: [`translateY(${was - box.top}px)`, "none"] }, why === "type" ? 160 : MS.move, MOVE);
      continue;
    }
    if (count >= 12) break;
    const options = { delay: why === "type" ? 0 : (why === "open" ? 90 : 0) + count * STAGGER_MS, fill: "backwards" };
    count += 1;
    if (why === "type") play(row, { opacity: [0, 1] }, 120, OUT, options);
    else if (why === "fold") play(row, { opacity: [0, 1], clipPath: ["inset(0 0 100% 0)", "inset(0)"] }, 200, OUT, options);
    else play(row, { opacity: [0, 1], transform: ["translateY(10px)", "none"] }, 260, OUT, options);
  }
}

// A part of the page that a redraw has already removed, shown once more while it leaves. It is a picture only: inert,
// hidden from assistive tech, without ids, regions or actions, and outside the app's root. `move(part)` starts its
// animations; it is gone after `ms`.
export function leaveBehind(part, scrolls, host, ms, move) {
  if (part.isConnected || isStill(host)) return;
  for (const element of [part, ...part.querySelectorAll("*")]) {
    for (const name of element.getAttributeNames()) {
      if (name === "id" || name === "role" || name === "aria-modal" || (name.startsWith("data-") && name !== "data-at" && name !== "data-chips")) element.removeAttribute(name);
    }
  }
  part.inert = true;
  part.setAttribute("aria-hidden", "true");
  part.classList.add("is-leaving");
  host.append(part);
  for (const [element, top] of scrolls) element.scrollTop = top; // leaving the page reset them
  move(part);
  windowOf(host).setTimeout(() => part.remove(), ms);
}
export const scrollsIn = (part) => [...part.querySelectorAll("*")].filter((element) => element.scrollTop > 0).map((element) => [element, element.scrollTop]);

// One name, in two places: it travels from `from` (a rectangle and a font size) to `goal` instead of fading twice.
export function travel(name, from, goal, delay = 0) {
  const win = windowOf(goal);
  const to = goal.getBoundingClientRect();
  if (isStill(goal) || to.bottom < 0 || to.top > win.innerHeight || from.rect.bottom < 0 || from.rect.top > win.innerHeight) return;
  const style = win.getComputedStyle(goal);
  const flyer = h("span", { class: "flyer", "aria-hidden": "true" }, name);
  goal.ownerDocument.body.append(flyer);
  const type = Object.fromEntries(["fontSize", "fontWeight", "lineHeight", "letterSpacing"].map((name) => [name, style[name]]));
  hold(flyer, { ...type, left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px` });
  const options = { delay, fill: "backwards" };
  play(goal, { opacity: [0, 0] }, MS.flight, "linear", options);
  play(flyer, { transform: [`translate(${from.rect.left - to.left}px, ${from.rect.top - to.top}px) scale(${from.size / parseFloat(style.fontSize)})`, "none"] }, MS.flight, MOVE, options);
  win.setTimeout(() => flyer.remove(), delay + MS.flight);
}
export const placeOf = (element) => ({ rect: element.getBoundingClientRect(), size: parseFloat(windowOf(element).getComputedStyle(element).fontSize) });
