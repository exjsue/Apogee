// The app's motion rules in one place (DECISIONS.md 2026-12-16): entrances ease out, what moves while it stays on screen
// eases in and out, exits are 20% shorter than entrances, rows come in 30 ms apart, nothing bounces, and only transforms,
// opacity, blur and masks move, never a height. Every helper does nothing under reduced motion. Nothing waits for any of it.

import { h } from "./dom.js";

export const OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
export const MOVE = "cubic-bezier(0.65, 0, 0.35, 1)";
export const SHEET = "cubic-bezier(0.32, 0.72, 0, 1)";
export const STAGGER_MS = 30;
export const MS = Object.freeze({ sheet: 400, pane: 340, menu: 180, move: 220, fold: 280, flight: 360 });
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

// Puts `nodes` in `list` in this order, touching only what changed: a node that stays keeps its focus, its paint and its
// running motion.
export function syncChildren(list, nodes) {
  const wanted = new Set(nodes);
  for (const child of [...list.children]) if (!wanted.has(child)) child.remove();
  nodes.forEach((node, i) => { if (list.children[i] !== node) list.insertBefore(node, list.children[i] ?? null); });
}

// Where every row of a list is now, to hand to foldRows or arriveRows after the change.
export const measureRows = (list) => new Map([...list.children].map((row) => [row, row.getBoundingClientRect()]));

// New rows arrive one after another, and the ones that stay slide to their new place. why: "open" (the whole list arrives)
// or "filter". Typing has none of this: at that speed any motion reads as flicker.
export function arriveRows(list, before, why) {
  if (isStill(list)) return;
  for (const row of list.children) stopMotion(row); // measured where they will rest
  const box = list.getBoundingClientRect();
  let count = 0;
  for (const row of list.children) {
    const now = row.getBoundingClientRect();
    if (now.top > box.bottom || count >= 12) break;
    if (now.bottom < box.top) continue;
    const was = before.get(row);
    if (why !== "open" && was !== undefined && was.bottom > box.top && was.top < box.bottom) {
      if (Math.abs(was.top - now.top) > 1) play(row, { transform: [`translateY(${was.top - now.top}px)`, "none"] }, MS.move, MOVE);
      continue;
    }
    play(row, { opacity: [0, 1], transform: ["translateY(10px)", "none"] }, 260, OUT, { delay: (why === "open" ? 90 : 0) + count * STAGGER_MS, fill: "backwards" });
    count += 1;
  }
}

// Variations open or close under a row: one movement. The block is uncovered (or covered) at exactly the pace the rows
// under it are pushed down (or come back up), and only as far as the bottom of the list, so nothing races past.
// opened: the block that was added, or null; closed: the one that was removed, or null; before: measureRows from before.
export function foldRows(list, before, opened, closed) {
  if (isStill(list)) return;
  for (const row of list.children) stopMotion(row);
  const bottom = list.getBoundingClientRect().bottom;
  const rows = [...list.children].filter((row) => before.has(row)).map((row) => {
    const [was, now] = [before.get(row).top, row.getBoundingClientRect().top];
    return { row, was, now, by: now - was };
  });
  for (const by of new Set(rows.map((item) => item.by))) {
    if (Math.abs(by) < 1) continue;
    const group = rows.filter((item) => item.by === by);
    // how far they move on screen: to the edge (pushed down) or from it (coming up)
    const seen = Math.min(Math.abs(by), bottom - Math.min(...group.map((item) => (by > 0 ? item.was : item.now))));
    if (seen <= 0) continue;
    const frames = by > 0 ? [-by, seen - by] : [seen, 0];
    for (const { row, was, now } of group) {
      if (Math.min(was, now) < bottom) play(row, { transform: frames.map((y) => `translateY(${y}px)`) }, MS.fold, MOVE);
    }
  }
  if (opened !== null) {
    const { top, height } = opened.getBoundingClientRect();
    play(opened, { clipPath: [`inset(0 0 ${height}px)`, `inset(0 0 ${Math.max(0, height - Math.max(0, bottom - top))}px)`] }, MS.fold, MOVE);
    [...opened.querySelectorAll("[data-row]")].slice(0, 12).forEach((row, i) => play(row, { opacity: [0, 1] }, 200, OUT, { delay: i * STAGGER_MS, fill: "backwards" }));
  }
  if (closed !== null) {
    const { top, height } = before.get(closed);
    strip(closed);
    closed.classList.add("is-folding");
    hold(closed, { top: `${top - list.getBoundingClientRect().top + list.scrollTop}px` });
    list.append(closed);
    play(closed, { clipPath: [`inset(0 0 ${Math.max(0, height - Math.max(0, bottom - top))}px)`, `inset(0 0 ${height}px)`] }, MS.fold, MOVE, { fill: "forwards" }).onfinish = () => closed.remove();
  }
}

// Makes a part a picture only: inert, hidden from assistive tech, without ids, regions or actions.
function strip(part) {
  for (const element of [part, ...part.querySelectorAll("*")]) {
    for (const name of element.getAttributeNames()) {
      if (name === "data-row") element.setAttribute(name, ""); // still styled as a row, but no row
      else if (name === "id" || name === "role" || name === "aria-modal" || (name.startsWith("data-") && name !== "data-at" && name !== "data-chips")) element.removeAttribute(name);
    }
  }
  part.inert = true;
  part.setAttribute("aria-hidden", "true");
}

// A part of the page that a redraw has already removed, shown once more while it leaves. It is a picture only: inert,
// hidden from assistive tech, without ids, regions or actions, and outside the app's root. `move(part)` starts its
// animations; it is gone after `ms`.
export function leaveBehind(part, scrolls, host, ms, move) {
  if (part.isConnected || isStill(host)) return;
  strip(part);
  part.classList.add("is-leaving");
  host.append(part);
  for (const [element, top] of scrolls) element.scrollTop = top; // leaving the page reset them
  move(part);
  windowOf(host).setTimeout(() => part.remove(), ms);
}
export const scrollsIn = (part) => [...part.querySelectorAll("*")].filter((element) => element.scrollTop > 0).map((element) => [element, element.scrollTop]);

// One name, in two places: it travels from `from` (placeOf, taken before the redraw) to `goal` instead of fading twice.
// The first lines' middles are lined up, as the two places have their own line heights. Returns whether it travels: then the
// caller hides the name where it was, or it would be seen twice.
export function travel(name, from, goal, delay = 0) {
  const win = windowOf(goal);
  const to = goal.getBoundingClientRect();
  if (isStill(goal) || to.bottom < 0 || to.top > win.innerHeight || from.rect.bottom < 0 || from.rect.top > win.innerHeight) return false;
  const style = win.getComputedStyle(goal);
  const flyer = h("span", { class: "flyer", "aria-hidden": "true" }, name);
  goal.ownerDocument.body.append(flyer);
  const type = Object.fromEntries(["fontSize", "fontWeight", "lineHeight", "letterSpacing"].map((name) => [name, style[name]]));
  hold(flyer, { ...type, left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px` });
  const options = { delay, fill: "backwards" };
  const scale = from.size / parseFloat(style.fontSize);
  const x = from.rect.left - to.left;
  const y = from.rect.top + from.line / 2 - to.top - (scale * lineOf(style)) / 2;
  play(goal, { opacity: [0, 0] }, MS.flight, "linear", options);
  play(flyer, { transform: [`translate(${x}px, ${y}px) scale(${scale})`, "none"] }, MS.flight, MOVE, options);
  win.setTimeout(() => flyer.remove(), delay + MS.flight);
  return true;
}
const lineOf = (style) => parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.2;
// line: the height of its first line; a text field shows its text in the middle of the whole field.
export function placeOf(element) {
  const style = windowOf(element).getComputedStyle(element);
  const rect = element.getBoundingClientRect();
  return { rect, size: parseFloat(style.fontSize), line: element.matches("input") ? rect.height : lineOf(style) };
}
