// The app's motion rules in one place (DECISIONS.md 2026-12-16): entrances ease out, what moves while it stays on screen
// eases in and out, exits are 20% shorter than entrances, rows come in 30 ms apart, nothing bounces, and only transforms,
// opacity, blur and masks move, never a height. Every helper does nothing under reduced motion. Nothing waits for any of it.

import { h } from "./dom.js";

export const OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
export const MOVE = "cubic-bezier(0.65, 0, 0.35, 1)";
export const SHEET = "cubic-bezier(0.32, 0.72, 0, 1)";
export const STAGGER_MS = 30;
export const MS = Object.freeze({ sheet: 400, pane: 340, menu: 180, move: 220, fold: 280, flight: 360, flow: 380 });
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
// "filter" or "type" (one letter after a pause: quicker, and not one by one). Typing at speed has none of this: any motion
// there reads as flicker.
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
      if (Math.abs(was.top - now.top) > 1) play(row, { transform: [`translateY(${was.top - now.top}px)`, "none"] }, why === "type" ? 160 : MS.move, why === "type" ? OUT : MOVE);
      continue;
    }
    if (why === "type") {
      play(row, { opacity: [0, 1] }, 140);
      continue;
    }
    play(row, { opacity: [0, 1], transform: ["translateY(10px)", "none"] }, 260, OUT, { delay: (why === "open" ? 90 : 0) + count * STAGGER_MS, fill: "backwards" });
    count += 1;
  }
}

// Variations open or close under a row. The block itself never moves: the rows below it, and a plate under the last of
// them, are opaque and slide off it or back over it, as far as the bottom of the list. They all move by transforms alone,
// which a phone keeps in step. (Uncovering the block with a mask drifted: Safari runs masks and transforms on two clocks.)
// opened: the block that was added, or null; closed: the one that was removed, or null; before: measureRows from before.
export function foldRows(list, before, opened, closed) {
  if (isStill(list)) return;
  for (const old of list.querySelectorAll(":scope > .fold-plate")) old.remove();
  for (const row of list.children) stopMotion(row);
  const box = list.getBoundingClientRect();
  const { bottom } = box;
  const inList = (y) => `${y - box.top + list.scrollTop}px`;
  const rows = [...list.children].filter((row) => before.has(row)).map((row) => {
    const now = row.getBoundingClientRect();
    return { row, was: before.get(row).top, now: now.top, end: now.bottom, by: now.top - before.get(row).top };
  });
  let slide = null; // any one of them: they all end together
  // by > 0: pushed down, uncovering `opened`; by < 0: coming up, covering `closed`.
  const move = (element, by, seen) => {
    element.classList.add("is-moving");
    const moving = play(element, { transform: (by > 0 ? [-by, seen - by] : [seen, 0]).map((y) => `translateY(${y}px)`) }, MS.fold, MOVE);
    slide = moving;
    moving.onfinish = moving.oncancel = () => { if (element.classList.contains("fold-plate")) element.remove(); else if (element.getAnimations().length === 0) element.classList.remove("is-moving"); };
  };
  const groups = new Map();
  for (const item of rows) { // half a pixel apart is one movement: two plates would hide a row
    const by = [...groups.keys()].find((other) => Math.abs(other - item.by) < 0.5) ?? item.by;
    if (Math.abs(by) >= 1) groups.set(by, [...(groups.get(by) ?? []), item]);
  }
  const plate = (by, top, height, seen) => { // what is under the last row: as tall as the part of the block it has to hide
    const cover = h("li", { class: "fold-plate", role: "presentation", "aria-hidden": "true" });
    list.append(cover);
    hold(cover, { top: inList(top), height: `${height}px` });
    move(cover, by, seen);
  };
  for (const [by, group] of groups) {
    const seen = Math.min(Math.abs(by), bottom - Math.min(...group.map((item) => (by > 0 ? item.was : item.now))));
    if (seen <= 0) continue;
    for (const { row, was, now } of group) if (Math.min(was, now) < bottom) move(row, by, seen);
    const end = Math.max(...group.map((item) => item.end));
    if ((by > 0 ? end - by : end) < bottom) plate(by, end, seen, seen);
  }
  if (opened !== null) {
    const { top, bottom: end, height } = opened.getBoundingClientRect();
    const head = rows.find((item) => item.row === opened.previousElementSibling); // it moves when another group above closed
    if (head !== undefined && head.row.classList.contains("is-moving") && head.by < 0) move(opened, head.by, Math.min(-head.by, bottom - head.now));
    if (groups.size === 0 && top < bottom) plate(height, end, height, Math.min(height, bottom - top)); // the last row of the list
    [...opened.querySelectorAll("[data-row]")].slice(0, 12).forEach((row, i) => play(row, { opacity: [0, 1] }, 200, OUT, { delay: i * STAGGER_MS, fill: "backwards" }));
  }
  if (closed !== null) {
    const { top, height } = before.get(closed);
    strip(closed);
    closed.classList.add("is-folding");
    list.append(closed);
    hold(closed, { top: inList(top) });
    if (groups.size === 0 && top < bottom) plate(-height, top, height, Math.min(height, bottom - top));
    if (slide === null) closed.remove();
    else for (const end of ["finish", "cancel"]) slide.addEventListener(end, () => closed.remove()); // not a timer: a slow phone would drop it early
  }
}

// Makes a part a picture only: inert, hidden from assistive tech, without ids, regions or actions.
const KEPT = new Set(["data-at", "data-chips", "data-kind", "data-phase", "data-active"]); // only the stylesheet reads these
function strip(part) {
  for (const element of [part, ...part.querySelectorAll("*")]) {
    for (const name of element.getAttributeNames()) {
      if (name === "data-row") element.setAttribute(name, ""); // still styled as a row, but no row
      else if (name === "id" || name === "role" || name === "aria-modal" || (name.startsWith("data-") && !KEPT.has(name))) element.removeAttribute(name);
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

// ---- a redraw that flows ----
// Every tap draws the whole view again. A view marked data-flows carries its parts over: a part with the same data-flow key
// before and after slides from where it was to where it is, and what is gone (a set, a question, a menu) fades where it was.
// The page is already in its new state, so a tap during it works, and lands where the part will be.

const seenIn = (rect, win) => rect.height > 0 && rect.bottom > 0 && rect.top < win.innerHeight;

// Before the redraw. null when there is nothing to carry over.
export function measureFlow(host) {
  const root = host.querySelector(":scope > [data-flows]");
  if (root === null || isStill(host)) return null;
  const win = windowOf(host);
  const places = new Map([...root.querySelectorAll("[data-flow]")].map((part) => [part.dataset.flow, part.getBoundingClientRect()]));
  const passing = [...root.querySelectorAll("li[data-flow], [data-enter]")]
    .filter((part) => part.closest(".sheet") === null && !part.matches(".finish-button")) // the clock takes its place
    .map((part) => ({ part, key: part.dataset.flow ?? part.dataset.enter, rect: part.getBoundingClientRect(), path: pathOf(part, root) }))
    .filter(({ rect }) => seenIn(rect, win));
  return { places, passing };
}

// After the redraw, once focus requests of the view itself have run.
export function flow(host, before) {
  const root = host.querySelector(":scope > [data-flows]");
  if (root === null || before === null) return;
  const win = windowOf(host);
  const parts = [...root.querySelectorAll("[data-flow]")].map((part) => ({ part, was: before.places.get(part.dataset.flow), now: part.getBoundingClientRect() }));
  const shift = new Map(); // how far from its new place each part is drawn at the start, its parents' share included
  const moves = [];
  let arrived = 0;
  for (const { part, was, now } of parts) { // parents come before their children
    const outer = part.parentElement.closest("[data-flow]");
    const carried = shift.get(outer) ?? 0;
    shift.set(part, carried);
    if (now.height === 0) continue;
    if (was === undefined) {
      if (part.matches(".entry") && seenIn(now, win)) play(part, { opacity: [0, 1], transform: ["translateY(10px)", "none"] }, 260, OUT, { delay: 60 + Math.min(arrived++, 10) * STAGGER_MS, fill: "backwards" });
      continue;
    }
    if (was.height === 0) { // it was there, but not shown
      if (seenIn(now, win)) play(part, { opacity: [0, 1] }, 160, OUT, { delay: 80, fill: "backwards" });
      continue;
    }
    const by = was.top - now.top;
    if (part.matches(".rest-line")) { // it lies partly over the boxes above it, so it never slides: it fades in where it goes
      if (Math.abs(by - carried) >= 1 && part.dataset.anim === undefined && seenIn(now, win)) play(part, { opacity: [0, 1] }, 200, OUT, { delay: 80, fill: "backwards" });
      continue;
    }
    if (Math.abs(by - carried) < 1 || Math.abs(by) > win.innerHeight || !(seenIn(was, win) || seenIn(now, win))) continue;
    shift.set(part, by);
    moves.push({ part, was, now, by: by - carried });
  }
  for (const { part, was, now, by } of moves) {
    // Opaque, so what opens between two parts is uncovered by the lower one and nothing is seen through another. Of two that
    // change places, the one with its menu open is on top, or else the one going up.
    const crosses = (other) => other.part.parentElement === part.parentElement && (other.was.top < was.top) !== (other.now.top < now.top);
    const open = (one) => one.querySelector(".menu") !== null;
    const passes = moves.some((other) => other.part !== part && crosses(other) && (open(part) || (by > 0 && !open(other.part))));
    // Not MOVE: over a short way it covers nearly all of it in five frames, which looks like a low frame rate.
    const moving = play(part, { transform: [`translateY(${by}px)`, "none"] }, MS.flow, SHEET);
    part.classList.add("is-flowing");
    if (passes) part.classList.add("is-passing");
    moving.onfinish = moving.oncancel = () => part.classList.remove("is-flowing", "is-passing");
  }
  const here = new Set([...root.querySelectorAll("[data-flow], [data-enter]")].map((part) => part.dataset.flow ?? part.dataset.enter));
  const gone = before.passing.filter(({ key }) => !here.has(key));
  gone.filter(({ part }) => !gone.some((other) => other.part !== part && other.part.contains(part))).slice(0, 12).forEach((item) => fadeAway(host.ownerDocument.body, item));
}

// The classes around a part, so that its picture outside the page is styled the same.
function pathOf(part, root) {
  const path = [];
  for (let at = part.parentElement; at !== null && root.parentElement.contains(at) && at !== root.parentElement; at = at.parentElement) path.unshift([at.localName, at.className]);
  return path;
}
function fadeAway(body, { part, rect, path }) {
  const menu = part.matches(".menu");
  const ms = menu ? 220 : 160;
  strip(part);
  let picture = part;
  for (const [name, css] of path.reverse()) picture = h(name, { class: `${css} ghost-path` }, picture);
  const ghost = h("div", { class: "ghost", "aria-hidden": "true" }, picture);
  body.append(ghost);
  part.classList.add("is-ghost");
  hold(part, { top: `${rect.top}px`, left: `${rect.left}px`, width: `${rect.width}px`, height: `${rect.height}px` });
  play(part, menu ? { opacity: [1, 0], transform: ["none", "scale(0.7)"] } : { opacity: [1, 0] }, ms, menu ? SHEET : OUT, { fill: "forwards" }).onfinish = () => ghost.remove();
}
