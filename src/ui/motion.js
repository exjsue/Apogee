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

// Where a part is drawn right now, with whatever moves it.
export function poseOf(element) {
  const { transform, opacity } = windowOf(element).getComputedStyle(element);
  const { m11, m41, m42 } = new DOMMatrix(transform);
  return { x: m41, y: m42, scale: m11, opacity: Number(opacity) };
}
const moves = (element) => element.getAnimations().some(({ id, playState }) => id !== HOLD && playState !== "finished");

// A knob that slides between equal places (its width is one place) and stretches by 12% on the way. Where it rests is set
// by the stylesheet from data-at on its parent. Tapped again on the way, it goes on from where it is, also when the tap
// draws the knob anew (noteKnobs).
let underWay = new Map(); // data-knob -> its place, for the knobs that were moving just before a redraw
const knobAt = (knob) => (moves(knob) && knob.offsetWidth > 0 ? poseOf(knob).x / knob.offsetWidth : null);
export function noteKnobs(root) {
  underWay = new Map([...root.querySelectorAll("[data-knob] > .knob")].map((knob) => [knob.parentElement.dataset.knob, knobAt(knob)]).filter(([, at]) => at !== null));
}
export function slideKnob(knob, rested, to) {
  const from = knobAt(knob) ?? underWay.get(knob.parentElement.dataset.knob) ?? rested;
  underWay.delete(knob.parentElement.dataset.knob);
  if (from === to) return;
  stopMotion(knob);
  play(knob, { transform: [`translateX(${from * 100}%)`, `translateX(${(from + to) * 50}%) scaleX(1.12)`, `translateX(${to * 100}%)`] }, MS.move, MOVE);
}

// A marker that slides between equal places by itself, `step` px apart: its front edge leaves first and the back edge catches
// up, so it stretches over the way and never jumps. Where it rests is set by the stylesheet, as for a knob.
export function slideBar(bar, from, to, step) {
  const width = bar.offsetWidth;
  if (from === to || width === 0) return;
  const pose = moves(bar) ? poseOf(bar) : { x: from * step, scale: 1 }; // on its way: from where it is
  stopMotion(bar);
  const goal = to * step;
  const right0 = pose.x + pose.scale * width;
  const quick = (x) => 1 - (1 - x) ** 4;
  const slow = (x) => x * x * (3 - 2 * x);
  const left0 = (part) => pose.x + (goal - pose.x) * part;
  const end = (part) => right0 + (goal + width - right0) * part;
  const frames = Array.from({ length: 25 }, (_, i) => {
    const [left, right] = goal > pose.x ? [left0(slow(i / 24)), end(quick(i / 24))] : [left0(quick(i / 24)), end(slow(i / 24))];
    return `translateX(${left.toFixed(2)}px) scaleX(${((right - left) / width).toFixed(4)})`;
  });
  play(bar, { transform: frames }, 380 + Math.min(160, Math.abs(to - from) * step * 0.5), "linear");
}

// New content beside what stays comes in from one side (1: the right, -1: the left), while what was there fades.
export function slideIn(parts, side) {
  for (const part of parts) {
    const coming = play(part, { opacity: [0, 1], transform: [`translateX(${side * 24}px)`, "none"] }, 280, OUT);
    if (coming === null) continue;
    part.classList.add("is-sliding"); // the page must not get wider by it (app.css): the bars at its bottom would move
    coming.onfinish = coming.oncancel = () => part.classList.remove("is-sliding");
  }
}

// One pane goes and another comes in its place. The one that goes is hidden already; it is only still seen, fading, over
// the place it had (app.css: .is-going).
export function swapPanes(old, next, side) {
  const { offsetTop: top, offsetLeft: left, offsetWidth: width, offsetHeight: height } = old;
  const { opacity } = poseOf(old);
  old.hidden = true;
  next.hidden = false;
  for (const pane of [old, next]) {
    stopMotion(pane);
    pane.classList.remove("is-going");
    letGo(pane);
  }
  if (isStill(old)) return;
  old.classList.add("is-going");
  hold(old, { top: `${top}px`, left: `${left}px`, width: `${width}px`, height: `${height}px` });
  play(old, { opacity: [opacity, 0] }, 140, "ease-out", { fill: "forwards" }).onfinish = () => {
    old.classList.remove("is-going");
    for (const one of old.getAnimations()) one.cancel();
  };
  slideIn([next], side);
}

// A change that repaints everything (a theme) fades from the old screen to the new one, where the browser can do that.
export function crossfade(element, change) {
  const doc = element.ownerDocument;
  if (isStill(element) || doc.startViewTransition === undefined) return change();
  const transition = doc.startViewTransition(change);
  for (const promise of [transition.ready, transition.finished]) promise.catch(() => {}); // skipped: the change is made anyway
  return transition.updateCallbackDone;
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
  const FAR = 140; // about two rows: a row that goes further would run through all the others, so it fades in where it is
  let count = 0;
  for (const row of list.children) {
    const now = row.getBoundingClientRect();
    if (now.top > box.bottom || count >= 12) break;
    if (now.bottom < box.top) continue;
    const was = before.get(row);
    const stays = why !== "open" && was !== undefined && was.bottom > box.top && was.top < box.bottom;
    if (stays && Math.abs(was.top - now.top) <= FAR) {
      if (Math.abs(was.top - now.top) <= 1) continue;
      row.classList.add("is-moving"); // solid: what it passes must not show through
      const moving = play(row, { transform: [`translateY(${was.top - now.top}px)`, "none"] }, why === "type" ? 160 : MS.move, why === "type" ? OUT : MOVE);
      moving.onfinish = moving.oncancel = () => row.classList.remove("is-moving");
      continue;
    }
    if (why === "type" || stays) {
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
    if (group.at(-1) !== rows.at(-1)) continue; // more rows follow, solid themselves: a plate would hide them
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
const KEPT = new Set(["data-at", "data-knob", "data-chips", "data-kind", "data-phase", "data-active", "data-rank"]); // only the stylesheet reads these
function strip(part) {
  for (const element of [part, ...part.querySelectorAll("*")]) {
    if (element.localName === "canvas") continue; // the 3D body has one canvas, used again
    const look = element.dataset.action ?? element.dataset.region;
    if (look !== undefined && /^(start-template|target-reset|templates|graph-max|graph-min)$/.test(look)) element.classList.add(`was-${look}`); // app.css
    for (const name of element.getAttributeNames()) {
      if (name === "data-row") element.setAttribute(name, ""); // still styled as a row, but no row
      else if (name === "id" || name === "role" || name === "name" || name === "aria-modal" || (name.startsWith("data-") && !KEPT.has(name))) element.removeAttribute(name);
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
  const box = goal.getBoundingClientRect();
  const style = win.getComputedStyle(goal);
  const [above, right, below, left] = ["Top", "Right", "Bottom", "Left"].map((side) => parseFloat(style[`padding${side}`]));
  const to = { left: box.left + left, top: box.top + above, bottom: box.bottom - below, width: box.width - left - right }; // where its text is
  if (isStill(goal) || to.bottom < 0 || to.top > win.innerHeight || from.rect.bottom < 0 || from.rect.top > win.innerHeight) return false;
  const flyer = h("span", { class: "flyer", "aria-hidden": "true" }, name);
  goal.ownerDocument.body.append(flyer);
  const type = Object.fromEntries(["fontSize", "fontWeight", "lineHeight", "letterSpacing"].map((name) => [name, style[name]]));
  hold(flyer, { ...type, left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px` });
  const options = { delay, fill: "backwards" };
  const scale = from.size / parseFloat(style.fontSize);
  const x = from.rect.left - to.left;
  const y = from.rect.top + from.line / 2 - to.top - (scale * lineOf(style)) / 2;
  // The flying one goes in the very frame in which the real one is seen: by a timer, there was a frame without either.
  play(goal, { opacity: [0, 0] }, MS.flight, "linear", options).onfinish = () => flyer.remove();
  play(flyer, { transform: [`translate(${x}px, ${y}px) scale(${scale})`, "none"] }, MS.flight, SHEET, options);
  win.setTimeout(() => flyer.remove(), delay + MS.flight + 200); // the place may be gone by then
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
// before and after slides from where it was to where it is, and what is gone (a set, a question) fades where it was.
// The page is already in its new state, so a tap during it works, and lands where the part will be.

const seenIn = (rect, win) => rect.height > 0 && rect.bottom > 0 && rect.top < win.innerHeight;

// Before the redraw. null when there is nothing to carry over.
export function measureFlow(host) {
  const root = host.querySelector(":scope > [data-flows]");
  if (root === null || isStill(host)) return null;
  const win = windowOf(host);
  const places = new Map([...root.querySelectorAll("[data-flow]")].map((part) => [part.dataset.flow, placeIn(part)]));
  const texts = new Map([...root.querySelectorAll("[data-flow]")].filter(isText).map((part) => [part.dataset.flow, part.textContent]));
  const folds = new Map([...root.querySelectorAll("[data-fold]")].map((part) => [part.dataset.fold, { part, rect: placeIn(part), path: pathOf(part, root) }]));
  const grows = new Map([...root.querySelectorAll("[data-grows]")].map((part) => [part.dataset.flow, part]));
  const knobs = new Map([...root.querySelectorAll("[data-knob]")].map((part) => [part.dataset.knob, part.dataset.at]));
  const passing = [...root.querySelectorAll("[data-flow], [data-enter]")]
    // In the picker only what opens under a row: its rows and the sheet have their own motion.
    .filter((part) => part.closest(".sheet") === null || part.matches(".pick-list--rows [data-enter]"))
    .map((part) => ({ part, key: part.dataset.flow ?? part.dataset.enter, rect: placeIn(part), path: pathOf(part, root), box: part.parentElement.closest("[data-grows]")?.dataset.flow }))
    .filter(({ rect }) => seenIn(rect, win));
  const pose = root.classList.contains("is-turning") ? poseOf(root) : null; // a page that is still sliding goes on from there
  return { root, places, texts, folds, grows, knobs, passing, page: root.dataset.page === undefined ? null : { rect: root.getBoundingClientRect(), parts: pageParts(root), pose } };
}
// A picture lies over the screen as it is now, but in the page, not fixed to the screen: Safari takes the colour of the bar
// behind the phone's clock from whatever is fixed at the top, so a fixed picture of a message made that bar flash grey.
function layOver(ghost) {
  const win = windowOf(ghost);
  const { top, left } = ghost.getBoundingClientRect(); // it rests at the top of the page
  hold(ghost, { top: `${-top}px`, left: `${-left}px`, height: `${win.innerHeight}px` });
}
const isText = (part) => part.childElementCount === 0 && part.matches("p, span, h3");
const NOWHERE = { top: 0, bottom: 0, height: 0 };
// A closed section keeps the size of what it hides in some browsers.
const placeIn = (part) => (part.closest("details:not([open])") === null ? part.getBoundingClientRect() : NOWHERE);

// A change made in place, without a redraw (a section or a card that opens), moved the same way.
export function flowing(part, change) {
  const host = part.closest("[data-flows]")?.parentElement ?? null;
  const before = host === null ? null : measureFlow(host);
  change();
  if (before !== null) flow(host, before);
}

// A row that opens in place (fold.js): `section` holds `details`, and `body` is what opens in it. The section's own height
// moves, the one place where a height does: its card, the rows and notes under it and the groups below all follow from the
// layout, so nothing slides over anything. (By transforms, the card had its new size at once while the rest was on its way:
// notes ran over the card, and closing left a hole in it.) A tap on the way goes on from the height it has.
const UNFOLD = "unfold";
export function unfold(section, details, body) {
  const was = section.getBoundingClientRect().height;
  const running = [section, body].flatMap((part) => part.getAnimations()).filter(({ id }) => id === UNFOLD);
  const seen = running.length > 0 ? Number(windowOf(body).getComputedStyle(body).opacity) : Number(details.open);
  const rest = () => {
    section.classList.remove("is-flowing", "is-unfolding");
    body.inert = false;
    if (body.parentElement !== details) details.append(body);
  };
  for (const old of running) old.cancel();
  rest();
  details.open = !details.open;
  if (isStill(section)) return;
  const { height } = section.getBoundingClientRect();
  if (!details.open) { // closed details show nothing, so until it is covered the body stands under them
    body.inert = true;
    section.append(body);
  }
  section.classList.add("is-flowing", "is-unfolding");
  play(body, { opacity: [seen, Number(details.open)] }, MS.flow, details.open ? OUT : SHEET, { id: UNFOLD, fill: "forwards" });
  play(section, { height: [`${was}px`, `${height}px`] }, MS.flow, SHEET, { id: UNFOLD }).onfinish = () => {
    for (const faded of body.getAnimations()) if (faded.id === UNFOLD) faded.cancel();
    rest();
  };
}

// Keys for the parts of a view that have none, so that a redraw can carry them over. The same part gets the same key in
// every drawing, whatever comes or goes around it.
export function flowKeys(parent, prefix) {
  const seen = new Map();
  for (const child of parent.children) {
    const name = child.dataset.region ?? child.dataset.action ?? child.getAttribute("aria-label") ?? `${child.localName}.${child.className}`;
    const nth = (seen.get(name) ?? 0) + 1;
    seen.set(name, nth);
    child.dataset.flow ??= `${prefix}:${name}:${nth}`;
  }
}

// After the redraw, once focus requests of the view itself have run.
export function flow(host, before) {
  const root = host.querySelector(":scope > [data-flows]");
  if (root === null || before === null) return;
  if (root.dataset.page !== before.root.dataset.page) {
    turnPage(host, before, root);
    return;
  }
  const win = windowOf(host);
  const boxes = [...root.querySelectorAll("[data-grows]")].filter((box) => grow(box, before.places.get(box.dataset.flow), win));
  const parts = [...root.querySelectorAll("[data-flow]")].map((part) => ({ part, was: before.places.get(part.dataset.flow), now: placeIn(part) }));
  const opened = [...root.querySelectorAll("[data-fold]")].filter((part) => before.folds.get(part.dataset.fold)?.rect.height === 0 && placeIn(part).height > 0);
  const shift = new Map(); // how far from its new place each part is drawn at the start, its parents' share included
  const moves = [];
  const along = new Map(); // new parts that come up with the part above them, and from how far
  let arrived = 0;
  const far = new Set(); // keys of parts that went far below the screen
  const fresh = new Set(); // new parts; what is in them comes in with them
  for (const { part, was, now } of parts) { // parents come before their children
    const outer = part.parentElement.closest("[data-flow]");
    const carried = shift.get(outer) ?? 0;
    shift.set(part, carried);
    if (now.height === 0 || opened.some((fold) => fold.contains(part))) continue;
    if (was === undefined) {
      if (part.matches(".superset")) continue; // exercises that were joined: they travel into it, it has no look of its own
      fresh.add(part);
      if (fresh.has(outer) || !seenIn(now, win) || part.closest(".sheet") !== null || part.matches(".set-row, .rest-line")) continue;
      if (!part.matches(".entry, .past-set")) {
        if (part.dataset.anim === undefined) play(part, { opacity: [0, 1] }, 200, OUT, { delay: 60, fill: "backwards" });
        // What it stands under is coming up from below: it comes along, or that would slide over it.
        const above = moves.find((move) => move.part === part.previousElementSibling && move.to === undefined)?.by ?? along.get(part.previousElementSibling) ?? 0;
        if (above > 0) {
          along.set(part, above); // and so does a new part under this one
          play(part, { transform: [`translateY(${above}px)`, "none"] }, MS.flow, SHEET);
        }
      } else play(part, { opacity: [0, 1], transform: ["translateY(10px)", "none"] }, 260, OUT, { delay: 60 + Math.min(arrived++, 10) * STAGGER_MS, fill: "backwards" });
      continue;
    }
    if (was.height === 0) { // it was there, but not shown
      if (seenIn(now, win)) play(part, { opacity: [0, 1] }, 160, OUT, { delay: 80, fill: "backwards" });
      continue;
    }
    if (before.texts.has(part.dataset.flow) && isText(part) && before.texts.get(part.dataset.flow) !== part.textContent) play(part, { opacity: [0, 1], filter: ["blur(3px)", "blur(0)"] }, MS.menu);
    const by = was.top - now.top;
    if (Math.abs(by - carried) < 1 || !(seenIn(was, win) || seenIn(now, win))) continue;
    if (Math.abs(by) > win.innerHeight) {
      // What opened or closed above it is taller than the screen: it goes to, or comes from, just under the screen.
      if (carried !== 0) continue;
      if (before.root !== root) { // after a redraw its picture fades where it was
        if (by < 0) far.add(part.dataset.flow);
        else if (seenIn(now, win) && part.dataset.anim === undefined) play(part, { opacity: [0, 1] }, 200, OUT, { delay: 60, fill: "backwards" });
        continue;
      }
      shift.set(part, by);
      if (by < 0 && seenIn(was, win)) moves.push({ part, was, now, by, to: by + win.innerHeight - was.top });
      else if (by > 0 && seenIn(now, win)) moves.push({ part, was, now, by: win.innerHeight - now.top });
      continue;
    }
    shift.set(part, by);
    moves.push({ part, was, now, by: by - carried });
  }
  for (const { part, was, now, by, to = 0 } of moves) {
    // Opaque, so what opens between two parts is uncovered by the lower one and nothing is seen through another. Of two that
    // change places, the one going up is on top.
    const crosses = (other) => other.part.parentElement === part.parentElement && (other.was.top < was.top) !== (other.now.top < now.top);
    const passes = by > 0 && moves.some((other) => other.part !== part && crosses(other));
    // Not MOVE: over a short way it covers nearly all of it in five frames, which looks like a low frame rate.
    const moving = play(part, { transform: [`translateY(${by}px)`, to === 0 ? "none" : `translateY(${to}px)`] }, MS.flow, SHEET);
    part.classList.add("is-flowing");
    if (passes) part.classList.add("is-passing");
    moving.onfinish = moving.oncancel = () => part.classList.remove("is-flowing", "is-passing");
  }
  // What opened comes in while the parts under it slide off it; what closed fades under them.
  for (const part of opened) play(part, { opacity: [0, 1], transform: ["translateY(-8px)", "none"] }, MS.fold, OUT);
  for (const [key, { part, rect, path }] of before.folds) {
    if (!part.isConnected || rect.height > win.innerHeight * 3 || !seenIn(rect, win) || placeIn(part).height > 0 || part.dataset.fold !== key) continue;
    const picture = part.cloneNode(true);
    picture.hidden = false;
    fadeAway(host.ownerDocument.body, { part: picture, rect, path }, "ghost ghost-fold");
  }
  for (const part of root.querySelectorAll("[data-knob]")) {
    const was = before.knobs.get(part.dataset.knob);
    const knob = part.querySelector(":scope > .knob");
    if (was !== undefined && was !== "" && part.dataset.at !== "") slideKnob(knob, Number(was), Number(part.dataset.at));
    else if (was === "" && part.dataset.at !== "") play(knob, { opacity: [0, 1] }, MS.menu);
  }
  const here = new Set([...root.querySelectorAll("[data-flow], [data-enter]")].map((part) => part.dataset.flow ?? part.dataset.enter));
  const left = before.passing.filter(({ key }) => !here.has(key) || far.has(key));
  const gone = left.filter(({ part }) => !left.some((other) => other.part !== part && other.part.contains(part)));
  gone.filter((item) => !coverIn(root, item) && !leaveIn(boxes, item)).slice(0, 12)
    .forEach((item) => fadeAway(host.ownerDocument.body, item, item.part.matches("form[data-enter]") && item.part.closest(".sheet") === null ? "ghost ghost-fold" : "ghost")); // a form goes under what comes up over it
}

// A box with rows in it (data-grows) takes the height of its new rows gradually, like a fold (see unfold), so what is under
// it follows from the layout and its edge is never ahead of its rows. Returns whether it does.
function grow(box, was, win) {
  const now = box.getBoundingClientRect();
  if (was === undefined || was.height === 0 || now.height === 0 || Math.abs(was.height - now.height) < 1 || !(seenIn(was, win) || seenIn(now, win))) return false;
  for (const old of box.getAnimations()) if (old.id === "grow") old.cancel();
  box.classList.add("is-growing");
  const growing = play(box, { height: [`${was.height}px`, `${now.height}px`] }, MS.flow, SHEET, { id: "grow" });
  growing.onfinish = () => box.classList.remove("is-growing");
  return true;
}

// A row that left a box which is getting smaller stays where it was in it, under the rows that come up, and fades.
function leaveIn(boxes, { part, rect, box: key }) {
  const box = key === undefined ? undefined : boxes.find((one) => one.dataset.flow === key);
  if (box === undefined) return false;
  fadeWithin(box, { part, rect });
  return true;
}
// The same for any part that has gone from a box: a picture in the box, not over the page.
export function fadeWithin(box, { part, rect }) {
  const at = box.getBoundingClientRect();
  strip(part);
  part.classList.add("is-gone");
  box.append(part);
  hold(part, { top: `${rect.top - at.top}px`, left: `${rect.left - at.left}px`, width: `${rect.width}px`, height: `${rect.height}px` });
  play(part, { opacity: [1, 0] }, MS.fold, OUT, { fill: "forwards" }).onfinish = () => part.remove();
}

// A set that was deleted, or a rest that is over, stays where it was in its card (app.css: .is-gone) while what is under it
// comes up over it. False for anything else, and when its card is gone too.
function coverIn(root, { part, rect }) {
  if (!part.matches(".workout .set-row, .rest-line")) return false; // a superset's rest is in its head: it only fades
  const id = part.dataset.exerciseId ?? part.closest(".entry")?.dataset.exerciseId;
  const card = id === undefined ? null : root.querySelector(`.entry[data-exercise-id="${CSS.escape(id)}"]`);
  if (card === null) return false;
  const box = card.getBoundingClientRect(); // the card may be on its way: it takes the part along
  strip(part);
  part.classList.add("is-gone");
  card.append(part);
  hold(part, { top: `${rect.top - box.top}px`, left: `${rect.left - box.left}px`, width: `${rect.width}px`, height: `${rect.height}px` });
  if (part.matches(".rest-line")) for (const inner of part.children) play(inner, { opacity: [1, 0] }, 180, OUT, { fill: "forwards" });
  // A deleted set's red goes before the card closes over it, and its lower corners round like the card's: left solid and
  // square, it shrinks as a box and shows outside the card's corners.
  const red = part.querySelector(":scope > .set-swipe");
  if (red !== null) {
    play(red, { backgroundColor: [windowOf(card).getComputedStyle(red).backgroundColor, "rgba(0, 0, 0, 0)"] }, 180, OUT, { fill: "forwards" });
    const round = ["0px", "var(--card-radius)"];
    play(part, { borderBottomLeftRadius: round, borderBottomRightRadius: round }, 180, OUT, { fill: "forwards" });
  }
  windowOf(card).setTimeout(() => part.remove(), MS.flow);
  return true;
}

// The classes around a part, so that its picture outside the page is styled the same.
function pathOf(part, root) {
  const path = [];
  for (let at = part.parentElement; at !== null && root.parentElement.contains(at) && at !== root.parentElement; at = at.parentElement) path.unshift([at.localName === "details" ? "div" : at.localName, at.className]);
  return path;
}

// A whole page that has left, as a picture where it was.
function picturePage(host, { root: old, rect, parts }) {
  const win = windowOf(host);
  strip(old);
  // Only what was on the screen goes into the picture: a long history would be a very large thing for a phone to move.
  const first = parts.find(({ part, rect: at }) => seenIn(at, win) && !part.matches("ul, ol, .edit-bar"));
  for (const { part, rect: at } of parts) if (at.bottom <= 0 || at.top >= win.innerHeight) part.remove();
  const ghost = h("div", { class: "ghost ghost-page", "aria-hidden": "true" }, old);
  old.classList.add("is-ghost");
  stopMotion(old);
  host.ownerDocument.body.append(ghost);
  layOver(ghost);
  const place = (top) => hold(old, { top: `${top}px`, left: `${rect.left}px`, width: `${rect.width}px` });
  place(rect.top);
  if (first !== undefined) place(rect.top + first.rect.top - first.part.getBoundingClientRect().top);
  const bar = parts.find(({ part }) => part.matches(".edit-bar")); // it stuck to the top of the screen; the picture has no scrolling to stick to
  if (bar !== undefined) hold(bar.part, { transform: `translateY(${bar.rect.top - bar.part.getBoundingClientRect().top}px)` });
  return ghost;
}
// Two views of one tab that are pages of each other (data-page names the page, data-depth says how deep it is): the deeper
// one slides in over the other, and back off it, as the exercise form does over the picker's list.
const pageParts = (root) => [...root.children, ...root.querySelectorAll(".history-list--rows > li")].map((part) => ({ part, rect: part.getBoundingClientRect() }));
function turnPage(host, before, root) {
  const win = windowOf(host);
  const { root: old } = before;
  const deeper = Number(root.dataset.depth) > Number(old.dataset.depth);
  const ms = deeper ? MS.pane : exitMs(MS.pane);
  // The page moves as one piece: nothing on it fades or moves by itself. (Exercises that appeared one after another on a page
  // already in sight looked as if it was drawn twice, and Safari leaves the text of a field that moves inside it behind.)
  for (const part of root.querySelectorAll('[data-anim="in"]')) delete part.dataset.anim;
  // Turned back on the way: the page that was leaving is this one, so it starts where its picture is.
  const picture = host.ownerDocument.body.querySelector(":scope > .ghost-page > .is-turning");
  const met = picture === null ? null : poseOf(picture);
  for (const left of host.ownerDocument.body.querySelectorAll(":scope > .ghost-page")) left.remove();
  const { pose, rect, parts } = before.page;
  const ghost = picturePage(host, { root: old, parts, rect: pose === null ? rect : { top: rect.top, left: rect.left - pose.x, width: rect.width } });
  if (deeper) ghost.classList.add("is-under");
  const top = root.getBoundingClientRect().top;
  if (deeper && top > 0) play(ghost, { clipPath: [`inset(${top}px 0px 0px 0px)`, `inset(${top}px 0px 0px 0px)`] }, ms, "linear", { fill: "forwards" }); // not behind the app's own title, which is back on the screen
  const [over, under] = deeper ? [root, old] : [old, root];
  const away = { opacity: 0, transform: "translateX(-28%)" };
  const here = { opacity: 1, transform: "none" };
  const off = { transform: `translateX(${win.innerWidth}px)` };
  for (const part of [root, old]) part.classList.add("is-turning");
  over.classList.add("is-over");
  const place = (known, otherwise) => (known === null ? otherwise : { opacity: known.opacity, transform: `translateX(${known.x}px)` });
  const sliding = play(over, deeper ? [place(met, { ...off, opacity: 1 }), here] : [place(pose, here), { ...off, opacity: 1 }], ms, SHEET, { fill: deeper ? "none" : "forwards" });
  play(under, deeper ? [place(pose, here), away] : [place(met, away), here], ms, SHEET, { fill: deeper ? "forwards" : "none" });
  sliding.onfinish = sliding.oncancel = () => {
    ghost.remove();
    root.classList.remove("is-turning", "is-over");
  };
}
// A part that is about to be hidden, as a picture of its own, for fadeAway once it is gone.
export function pictureOf(part) {
  const picture = part.cloneNode(true);
  return { part: picture, seen: poseOf(part).opacity, rect: part.getBoundingClientRect(), path: pathOf(part, part.ownerDocument.body.firstElementChild) };
}
export function fadeAway(body, { part, rect, path, seen = 1 }, css = "ghost") {
  strip(part);
  let picture = part;
  for (const [name, css] of path.reverse()) picture = h(name, { class: `${css} ghost-path` }, picture);
  const inSheet = path.some(([, css]) => css.split(" ").includes("sheet"));
  const ghost = h("div", { class: `${css}${inSheet ? " ghost-over" : ""}`, "aria-hidden": "true" }, picture);
  part.classList.add("is-ghost"); // before it is in the page: a tall part in the flow, even for a moment, moves the scroll
  body.append(ghost);
  layOver(ghost);
  hold(part, { top: `${rect.top}px`, left: `${rect.left}px`, width: `${rect.width}px`, height: `${rect.height}px` });
  play(part, { opacity: [seen, 0] }, 160, OUT, { fill: "forwards" }).onfinish = () => ghost.remove();
}

// `change` shows, hides or fills `part` in place, without a redraw: what comes after it, up to `within`, slides from where
// it was, and the part itself fades in or out.
export function making(part, change, within = part.closest("[data-flows], .sheet-panel, #app")) {
  if (!part.isConnected || isStill(part) || within === null) return change();
  const win = windowOf(part);
  const after = [];
  for (let at = part; at !== null && at !== within; at = at.parentElement) {
    for (let next = at.nextElementSibling; next !== null; next = next.nextElementSibling) after.push(next);
  }
  // A moving parent would carry what is fixed to the screen (the picker's sheet) with it.
  const moving = after.filter((element) => element.querySelector(".sheet") === null).map((element) => ({ element, top: element.getBoundingClientRect().top }));
  const was = part.getBoundingClientRect();
  const picture = was.height > 0 ? pictureOf(part) : null;
  change();
  const now = part.isConnected ? part.getBoundingClientRect() : NOWHERE;
  for (const { element, top } of moving) {
    const rect = element.getBoundingClientRect();
    if (rect.height > 0 && Math.abs(top - rect.top) >= 1 && rect.top < win.innerHeight) play(element, { transform: [`translateY(${top - rect.top}px)`, "none"] }, MS.flow, SHEET);
  }
  if (was.height === 0 && now.height > 0) play(part, { opacity: [0, 1] }, 200, OUT, { delay: 80, fill: "backwards" });
  else if (picture !== null && now.height === 0 && seenIn(was, win)) fadeAway(part.ownerDocument.body ?? win.document.body, picture);
}

// A message under a field: it fades in as what is under it makes room. Said again, it blinks once.
export function showError(error, ...text) {
  const again = !error.hidden;
  making(error, () => {
    error.replaceChildren(...text);
    error.hidden = false;
  });
  if (again) play(error, { opacity: [0.3, 1] }, 240);
}

// The message goes as soon as the field it is about is typed in.
export function clearsError(field, error) {
  field.addEventListener("input", () => { if (!error.hidden) making(error, () => { error.hidden = true; }); });
}

// Changing tabs: the old one fades where it was while the new one comes in from its side (app.css).
export const measureTab = (host) => {
  const root = host.firstElementChild;
  if (root === null || isStill(host)) return null;
  for (const canvas of root.querySelectorAll("canvas")) { // the 3D body: the picture keeps it, the next visit needs it
    const copy = canvas.picture?.() ?? null;
    const stage = canvas.parentElement; // as tall as the page leaves room for, which its picture has no more
    const height = stage.offsetHeight;
    if (copy !== null) canvas.replaceWith(copy);
    hold(stage, { height: `${height}px` });
  }
  return { root, seen: poseOf(root).opacity, rect: root.getBoundingClientRect(), parts: pageParts(root), scrolls: scrollsIn(root) };
};
export function leaveTab(host, before) {
  if (before === null || before.root.isConnected || before.root.querySelector(".sheet") !== null) return;
  const { root: old, scrolls } = before;
  for (const left of host.ownerDocument.body.querySelectorAll(":scope > .ghost-page")) left.remove(); // of a tap just before
  const ghost = picturePage(host, before);
  for (const [element, top] of scrolls) element.scrollTop = top;
  play(old, { opacity: [before.seen, 0] }, 110, "ease-out", { fill: "forwards" }).onfinish = () => ghost.remove();
}
