// Swipe a set to the left to delete it: the row slides off a red Delete. A short swipe leaves Delete open to be tapped, a
// long one deletes at once. Up and down still scroll the page. Only the row's own line slides, never the rest under it.
// The number pad has a Delete of its own, so nothing is only behind a swipe.

import { play, hold, letGo, stopMotion, SHEET, OUT } from "./motion.js";

export const OPEN_PX = 88; // the width of Delete, as in app.css
const START_PX = 10; // a finger that moves less is a tap
const FULL = 0.55; // of the row's width: a swipe this long deletes

const frontOf = (row) => row.querySelector(".set-main");
const xOf = (row) => {
  const front = frontOf(row);
  return new DOMMatrix(front.ownerDocument.defaultView.getComputedStyle(front).transform).m41;
};
function place(row, x) {
  hold(frontOf(row), { transform: `translateX(${x}px)` });
  const label = row.querySelector(".set-delete > span");
  hold(label, { transform: `translateX(${Math.min(0, x + OPEN_PX) / 2}px)` }); // stays in the middle of the red
}
function slide(row, to, ms, easing = SHEET) {
  const from = xOf(row);
  stopMotion(frontOf(row));
  place(row, to);
  return play(frontOf(row), { transform: [`translateX(${from}px)`, `translateX(${to}px)`] }, ms, easing);
}

// The row slides all the way off, before it is deleted. Resolves when it is off (at once with reduced motion).
export function slideOff(row) {
  row.classList.add("is-open", "is-going");
  const going = slide(row, -row.offsetWidth, 200, OUT);
  return going === null ? Promise.resolve() : going.finished.catch(() => {});
}

// list: the element around every set; onStart when a swipe begins; onDelete(row) after a long one.
export function swipeRows(list, { onStart, onDelete }) {
  const doc = list.ownerDocument;
  let open = null; // the row whose Delete is showing
  let held = null;
  let swallow = false; // the click that ends a swipe, or that closed a row, does nothing else

  function shut() {
    const row = open;
    open = null;
    doc.removeEventListener("pointerdown", outside, true);
    if (row === null) return;
    const done = () => {
      if (open === row || held?.row === row) return;
      row.classList.remove("is-open");
      for (const part of [frontOf(row), row.querySelector(".set-delete > span")]) letGo(part);
    };
    const sliding = slide(row, 0, 280);
    if (sliding === null) done();
    else sliding.onfinish = done;
  }
  function outside(event) {
    if (!list.isConnected) doc.removeEventListener("pointerdown", outside, true);
    else if (!open?.contains(event.target)) {
      shut();
      swallow = true;
    }
  }
  function show(row) {
    open = row;
    slide(row, -OPEN_PX, 280);
    doc.addEventListener("pointerdown", outside, true);
  }

  list.addEventListener("pointerdown", (event) => {
    if (swallow && open === null && event.isPrimary) return; // this touch just closed another row
    const row = event.target.closest(".set-swipe")?.closest(".set-row");
    if (!row || !event.isPrimary || event.button > 0 || row.classList.contains("is-going")) return;
    held = { row, id: event.pointerId, x0: event.clientX, y0: event.clientY, base: row === open ? -OPEN_PX : 0, on: false, x: 0, last: event.clientX, at: event.timeStamp, speed: 0 };
  });
  doc.addEventListener("pointerdown", clearSwallow, true);
  function clearSwallow() {
    if (!list.isConnected) doc.removeEventListener("pointerdown", clearSwallow, true);
    else swallow = false;
  }
  list.addEventListener("pointermove", (event) => {
    if (held === null || event.pointerId !== held.id) return;
    const dx = event.clientX - held.x0;
    const dy = event.clientY - held.y0;
    if (!held.on) {
      if (Math.abs(dy) > START_PX && Math.abs(dy) > Math.abs(dx)) { held = null; return; }
      if (Math.abs(dx) < START_PX) return;
      held.on = true;
      held.x0 += Math.sign(dx) * START_PX;
      if (open !== held.row) open = null;
      stopMotion(frontOf(held.row));
      held.row.classList.add("is-open", "is-swiping");
      try { held.row.querySelector(".set-swipe").setPointerCapture(event.pointerId); } catch { /* a synthetic test pointer cannot be captured */ }
      onStart();
    }
    held.speed = 0.7 * ((event.clientX - held.last) / Math.max(1, event.timeStamp - held.at)) + 0.3 * held.speed;
    Object.assign(held, { last: event.clientX, at: event.timeStamp });
    const x = held.base + event.clientX - held.x0;
    held.x = x > 0 ? x / 8 : x;
    place(held.row, held.x);
  });
  const release = (event) => {
    if (held === null || event.pointerId !== held.id) return;
    const { row, on, x, speed } = held;
    held = null;
    if (!on) return;
    row.classList.remove("is-swiping");
    swallow = true;
    doc.defaultView.setTimeout(() => { swallow = false; }, 80);
    if (event.type === "pointerup" && -x > row.offsetWidth * FULL) {
      open = null;
      doc.removeEventListener("pointerdown", outside, true);
      onDelete(row);
    } else if (event.type === "pointerup" && ((x < -OPEN_PX / 2 && speed < 0.3) || speed < -0.4)) show(row);
    else {
      open = row;
      shut();
    }
  };
  list.addEventListener("pointerup", release);
  list.addEventListener("pointercancel", release);
  doc.addEventListener("click", swallowed, true);
  function swallowed(event) {
    if (!list.isConnected) {
      doc.removeEventListener("click", swallowed, true);
      return;
    }
    if (!swallow) return;
    swallow = false;
    event.preventDefault();
    event.stopPropagation();
  }
}

// A redraw nobody asked for waits for this (app.js): it would close the row under the finger.
export const rowIsOpen = (view) => view.querySelector(".set-row:is(.is-swiping, .is-open)") !== null;
