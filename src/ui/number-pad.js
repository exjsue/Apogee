// The number pad: a weight, a rep count or a time is typed straight into its row, on the app's own keys instead of the phone's
// keyboard. It is in the app's root, outside the app's drawing, so a redraw leaves it and what was typed alone; every
// drawing tells it about its row again (syncPad).
//
// What is typed is saved when the number is left: Next, Done, a tap anywhere else, or the app going to the background.
// A checked set takes only a number it could have been checked with; anything else puts the stored number back.

import { h, button } from "./dom.js";
import { svgIcon } from "./svg-icon.js";
import { MAX_DURATION_SECONDS } from "../domain/model.js";
import { secondsFromDigits, digitsFromSeconds, clockFromDigits } from "../domain/format.js";
import { isTimedRow } from "../domain/workout-plan.js";
import { play, poseOf, stopMotion, isStill, exitMs, MS, SHEET } from "./motion.js";

const TYPED = { weight: /^\d{0,4}(\.\d{0,2})?$/, reps: /^\d{0,4}$/, time: /^\d{0,6}$/ };
const LONGEST = { weight: 5, reps: 3, time: 4 };
const MINUS = "\u2212";

// A number too long for its place at the normal size.
export const isLong = (field, number) => /^\d/.test(number) && number.length > LONGEST[field];

// A time as its row shows it: "45" and "s", or "1:30" and no unit. While it is typed it is digits, which fill up from the
// right: 130 is 1:30.
export const timeParts = (digits) => (digits.length < 3 ? [digits, "s"] : [clockFromDigits(digits), ""]);
const digitsOf = (seconds) => (/^\d+$/.test(seconds) ? digitsFromSeconds(Number(seconds)) : "");

// It also types into a plain input (History's Edit): then `input` is set instead of a row, and each key writes the input
// and fires its input event, so there is nothing to save when it is left.
let pad = null; // { ctx, root, row, field, text, fresh, element, stop, act } or { root, input, about, field, fresh, element, stop }; text is null until something is typed

const steps = (field, unit) => (field === "reps" ? 1 : field === "time" ? 5 : unit === "kg" ? 2.5 : 5);
const cellOf = ({ root, row }, field) => root.querySelector(`[data-action="edit-value"][data-set-id="${CSS.escape(row.id)}"][data-field="${field}"]`);

// The number before typing: a checked set's own, in the unit it was entered in; an unchecked one's typed number, else
// the suggested one it shows. A time comes as digits.
function numberOf(row, field) {
  if (field === "time") return digitsOf(row.time.trim() || row.shownGhost.time);
  if (row.kind === "logged") return String(row[field]);
  return row[field].trim() || (field === "weight" ? row.shownGhost.weight : row.shownGhost.reps);
}
// What a plain input holds: its number, or the digits of its time.
const inputText = (input, field) => (field === "time" ? input.value.replace(/\D/g, "").replace(/^0+/, "") : input.value.trim());

// row: as exercise-cards.js draws it (set, or planned row) with `unit` (what a typed weight is in), `shownGhost` { weight,
// reps, time } as shown, and `name` ("Set 2"). act: { toggleWarmup(row), remove(row) }.
export function openPad(ctx, root, row, field, act) {
  if (pad !== null && pad.root === root && pad.input === null && pad.row.id === row.id && pad.field === field) return;
  const already = ready(root);
  const active = root.ownerDocument.activeElement;
  if (active?.matches("input, textarea")) active.blur(); // the phone's keyboard goes
  Object.assign(pad, { ctx, row, field, act, input: null, about: null, text: null, fresh: true, restore: null });
  if (row.kind !== "logged") ctx.state.log.activeSetId = row.id; // the next set to do, from the next drawing on
  show(already);
}

// The pad for this root, after what was typed in the one before is saved. Returns whether it is already up.
function ready(root) {
  const already = pad !== null && pad.root === root;
  if (already) commit();
  else {
    dropPad();
    pad = { root, element: h("section", { class: "number-pad", "data-region": "number-pad", "data-no-pull": "", "aria-label": "Number pad" }) };
  }
  return already;
}

function show(already) {
  const { root } = pad;
  drawPad();
  if (!already) {
    root.append(pad.element);
    root.classList.add("pad-open");
    play(pad.element, { transform: ["translateY(100%)", "none"] }, MS.pane, SHEET);
    listen();
  }
  mark();
  showRow();
}

// about() says what the row is now: { name, isWarmup, unit, next (the input Next goes to, or null), toggleWarmup(), remove() }.
export function openInputPad(root, input, field, about) {
  if (pad !== null && pad.root === root && pad.input === input) return;
  const already = ready(root);
  Object.assign(pad, { input, about, field, ctx: null, row: null, act: null, text: null, fresh: true, restore: null });
  show(already);
}

// After History's Edit is drawn again: find(key) gives the new { input, about } for the row the pad is on, or null.
export function syncInputPad(root, find) {
  if (pad === null || pad.root !== root || pad.input === null) return;
  const found = find(pad.input.dataset.padKey);
  if (found === null) return dropPad();
  Object.assign(pad, found);
  drawPad();
  mark();
}

// After every drawing: rows by id, or an empty map when there are none. The pad goes with its row.
export function syncPad(ctx, rows, act) {
  if (pad === null) return;
  if (pad.input !== null) return dropPad();
  const row = rows.get(pad.row.id);
  // The pad goes too when its row turned from reps into a time, or back.
  if (row === undefined || (pad.field !== "weight" && (pad.field === "time") !== isTimedRow(row))) return dropPad({ save: false });
  const before = pad.row;
  Object.assign(pad, { ctx, row, act });
  if (before.isWarmup !== row.isWarmup || before.name !== row.name || before.unit !== row.unit || before.running !== row.running) drawPad();
  mark();
}

export const padIsOpen = () => pad !== null;

// What the pad's head and keys say about the row it is on.
const subject = () => (pad.input !== null ? pad.about() : {
  name: pad.row.name, isWarmup: pad.row.isWarmup, unit: pad.row.unit, next: pad.field === "weight" && !pad.row.running ? true : null, // a time that is counting is not typed
  toggleWarmup: () => pad.act.toggleWarmup(pad.row),
  remove: () => {
    const { row: gone, act } = pad;
    closePad({ save: false });
    act.remove(gone);
  },
});

function drawPad() {
  const { field, element } = pad;
  const row = subject();
  const step = steps(field, row.unit);
  const key = (name, label, { class: css = "", ...props } = {}) => button(label, { class: `pad-key ${css}`.trim(), "data-key": name, ...props });
  const digit = (name) => key(name, name);
  const go = row.next === null ? "Done" : "Next";
  element.replaceChildren(
    h("div", { class: "pad-head" },
      h("strong", {}, row.name),
      button("Warm-up", { class: "pad-chip", "data-action": "pad-warmup", "aria-pressed": String(row.isWarmup), onClick: () => subject().toggleWarmup() }),
      button(svgIcon("trash", { size: 21 }), { class: "pad-icon", "data-action": "pad-delete", "aria-label": `Delete ${row.name.toLowerCase()}`, onClick: () => subject().remove() }),
      button(svgIcon("chevron", { size: 24 }), { class: "pad-icon", "data-action": "pad-close", "aria-label": "Close number pad", onClick: () => closePad() })),
    h("div", { class: "pad-keys" },
      ["1", "2", "3"].map(digit), key("minus", `${MINUS}${step}`, { class: "pad-key--step", "aria-label": `${step} less` }),
      ["4", "5", "6"].map(digit), key("plus", `+${step}`, { class: "pad-key--step", "aria-label": `${step} more` }),
      ["7", "8", "9"].map(digit), key("go", go, { class: "pad-key--go" }),
      field === "weight" ? key(".", ".", { class: "pad-key--plain", "aria-label": "Decimal point" }) : h("span", {}),
      digit("0"), key("back", svgIcon("backspace", { size: 26 }), { class: "pad-key--plain", "aria-label": "Delete digit" })),
  );
}

// Shows in the row which number is being typed, and the number. The first digit replaces what is there, so until then it
// looks selected.
function mark() {
  const cell = pad.input ?? cellOf(pad, pad.field);
  for (const other of pad.root.querySelectorAll(".value-cell.is-typed, .past-input.is-typed")) if (other !== cell) other.classList.remove("is-typed", "is-fresh");
  if (cell === null) return;
  if (pad.input !== null) {
    cell.classList.add("is-typed");
    cell.classList.toggle("is-fresh", pad.fresh);
    return;
  }
  const { row, field, text, fresh } = pad;
  const planned = row.kind !== "logged";
  const shown = text === null || (text === "" && planned) ? numberOf(row, field) : text;
  const number = cell.querySelector("b");
  const unit = cell.querySelector(".cell-unit");
  // What the row said before ("Bodyweight", or the weight in the other unit), for a number that is left as it was.
  if (!cell.classList.contains("is-typed")) {
    const [was, wasUnit] = [number.textContent, unit.textContent];
    pad.restore = () => {
      [number.textContent, unit.textContent] = [was, wasUnit];
      cell.classList.toggle("is-long", isLong(field, was));
    };
  }
  cell.classList.add("is-typed");
  cell.classList.toggle("is-fresh", fresh);
  cell.classList.toggle("is-ghost", planned && (text === null ? row[field].trim() === "" : text === ""));
  const [figure, timeUnit] = field === "time" && shown !== "" ? timeParts(shown) : [shown, "s"];
  number.textContent = figure || "\u2013";
  if (field === "time") unit.textContent = timeUnit === "" ? "" : ` ${timeUnit}`;
  cell.classList.toggle("is-long", isLong(field, number.textContent));
  // A checked set shown in the other unit is changed in the unit it was entered in, so nothing is rounded.
  if (field === "weight") unit.textContent = ` ${row.unit}`;
}

export function press(key) {
  if (pad === null) return;
  const { row, field, input } = pad;
  if (key === "go") {
    const { next } = subject();
    if (next === null) closePad();
    else if (input === null) openPad(pad.ctx, pad.root, row, isTimedRow(row) ? "time" : "reps", pad.act);
    else next.focus({ preventScroll: true }); // its focus opens the pad on it
    return;
  }
  let text = input !== null ? inputText(input, field) : pad.text ?? numberOf(row, field);
  if (key === "minus" || key === "plus") {
    const by = steps(field, subject().unit) * (key === "plus" ? 1 : -1);
    const least = (input !== null || row.kind === "logged") && field !== "weight" ? 1 : 0;
    const now = field === "time" ? secondsFromDigits(text) : parseFloat(text) || 0;
    const next = Math.max(least, Math.round((now + by) * 100) / 100);
    text = field === "time" ? digitsOf(String(next)) : String(next);
  } else if (key === "back") text = pad.fresh ? "" : text.slice(0, -1);
  else {
    const kept = pad.fresh || (text === "0" && key !== ".") ? "" : text;
    if (key === "." && kept.includes(".")) return;
    text = key === "." && kept === "" ? "0." : kept + key;
    pad.fresh = false; // even when it is too long: the number is no longer replaced
  }
  if (!TYPED[field].test(text) || (field === "time" && secondsFromDigits(text) > MAX_DURATION_SECONDS)) return mark();
  pad.fresh = false;
  if (input !== null) {
    input.value = field === "time" && text !== "" ? clockFromDigits(text) : text;
    input.dispatchEvent(new input.ownerDocument.defaultView.Event("input", { bubbles: true }));
  } else pad.text = text;
  mark();
}

// Saves what was typed, in the queue that the next drawing waits for (like the title and the notes), then draws again: the
// suggestions of the rows under it follow it.
function commit() {
  if (pad.input !== null) return;
  const { ctx, row, field } = pad;
  const typed = pad.text;
  pad.text = null;
  if (typed === null) pad.restore?.();
  pad.restore = null;
  if (typed === null) return;
  const { log } = ctx.state;
  const { logger } = ctx.services;
  const text = field === "time" && typed !== "" ? String(secondsFromDigits(typed)) : typed.replace(/\.$/, "");
  const logged = row.kind === "logged";
  if (text === String(row[field])) return void ctx.rerender();
  if (logged && (text === "" || (field !== "weight" && Number(text) === 0))) return void ctx.rerender(); // the stored number again
  const save = logged ? () => logger.editSet(row.id, { [field]: text })
    : () => logger.updatePlannedSet(row.id, field === "weight" ? { weight: text, unit: row.unit } : { [field]: text });
  const saving = Promise.resolve(log.titleSave).then(save).catch((error) => { log.error = error.message; })
    .finally(() => { if (log.titleSave === saving) log.titleSave = null; });
  log.titleSave = saving;
  ctx.rerender();
}
export const savePad = () => { if (pad !== null) commit(); };

export function closePad({ save = true } = {}) {
  if (pad === null) return;
  const { root, element, stop } = pad;
  if (save) commit();
  if (pad.input !== null && root.ownerDocument.activeElement === pad.input) pad.input.blur();
  pad = null;
  stop();
  for (const cell of root.querySelectorAll(".value-cell.is-typed, .past-input.is-typed")) cell.classList.remove("is-typed", "is-fresh");
  element.inert = true;
  if (isStill(element)) {
    element.remove();
    root.classList.remove("pad-open");
    return;
  }
  // The room under the page goes once the page no longer needs it: taken at once, a page at its end would jump.
  const win = root.ownerDocument.defaultView;
  const { scrollingElement: page } = root.ownerDocument;
  const room = win.getComputedStyle(root).paddingBottom;
  root.classList.remove("pad-open");
  const end = page.scrollHeight - win.innerHeight;
  root.classList.add("pad-open");
  if (page.scrollTop > end && room !== "") win.scrollTo({ top: Math.max(0, end), behavior: "smooth" });
  win.setTimeout(() => { if (pad === null) root.classList.remove("pad-open"); }, MS.flow);
  const at = poseOf(element).y; // it may still be on its way up
  stopMotion(element);
  play(element, { transform: [`translateY(${at}px)`, "translateY(100%)"] }, exitMs(MS.pane), SHEET, { fill: "forwards" }).onfinish = () => element.remove();
}

// At once and without motion: the tab is changing, or its row is gone.
export function dropPad({ save = true } = {}) {
  if (pad === null) return;
  const { root, element, stop } = pad;
  if (save && root.isConnected) commit();
  pad = null;
  stop();
  element.remove();
  root.classList.remove("pad-open");
}

// The row being typed in stays in sight between the title bar and the pad. A set that was just added is still on its way to
// its place: then it is looked at again when it is there.
function showRow({ again = false } = {}) {
  const row = (pad.input ?? cellOf(pad, pad.field))?.closest(".set-main");
  if (!row) return;
  const win = pad.root.ownerDocument.defaultView;
  const { top, bottom } = row.getBoundingClientRect();
  const low = win.innerHeight - pad.element.offsetHeight - 12;
  const head = row.closest(".superset")?.querySelector(".superset-head").offsetHeight ?? 0; // it sticks under the title bar
  const high = (pad.root.querySelector(".workout-bar, .edit-bar")?.getBoundingClientRect().bottom ?? 0) + head + 8;
  const by = bottom > low ? bottom - low : top < high ? top - high : 0;
  if (by !== 0) win.scrollBy({ top: by, behavior: isStill(pad.element) ? "auto" : "smooth" });
  const { element } = pad;
  const moving = row.closest(".entries, .edit-page").getAnimations({ subtree: true }).length > 0;
  if (moving && !again) win.setTimeout(() => { if (pad?.element === element) showRow({ again: true }); }, MS.flow);
}

function listen() {
  const { root, element } = pad;
  const doc = root.ownerDocument;
  // Keys answer when they are touched, as a keyboard's do. A click with no touch before it (VoiceOver, Enter) works too.
  let touched = false;
  const onDown = (event) => {
    const key = event.target.closest("[data-key]");
    touched = key !== null;
    if (key === null || event.button > 0) return;
    event.preventDefault();
    key.classList.add("is-hit");
    doc.defaultView.setTimeout(() => key.classList.remove("is-hit"), 110);
    if (key.dataset.key !== "go") press(key.dataset.key); // Next and Done change the keys themselves: on the click, or it would land on the new ones
  };
  const onKeyClick = (event) => {
    const key = event.target.closest("[data-key]");
    if (key !== null && (!touched || key.dataset.key === "go")) press(key.dataset.key);
    touched = false;
  };
  // A tap anywhere else is done with the number, and does what it always does.
  const onClick = (event) => {
    if (!root.isConnected) return stop();
    if (element.contains(event.target) || !event.target.isConnected) return;
    if (event.target.closest('[data-action="edit-value"], [data-action="toggle-warmup"], [data-action="past-add-set"], [data-pad]') === null) closePad();
  };
  const onKeyDown = (event) => {
    if (!root.isConnected) return stop();
    if (event.metaKey || event.ctrlKey || event.altKey || event.target.closest?.("input, textarea, .sheet")) return;
    const key = /^[\d.]$/.test(event.key) ? event.key : { Backspace: "back", ",": "." }[event.key];
    if (event.key === "Escape") closePad();
    else if (event.key === "Enter" && event.target.closest?.("button") === null) press("go");
    else if (key !== undefined && !(key === "." && pad.field !== "weight")) press(key);
    else return;
    event.preventDefault();
  };
  const onFocus = (event) => { if (event.target.matches?.("input:not([data-pad]), textarea")) closePad(); };
  const onHide = () => { if (doc.visibilityState === "hidden") savePad(); };
  const heard = [["click", onClick, true], ["keydown", onKeyDown, true], ["focusin", onFocus, false], ["visibilitychange", onHide, false]];
  const stop = () => { for (const [type, listener, capture] of heard) doc.removeEventListener(type, listener, capture); };
  element.addEventListener("pointerdown", onDown);
  element.addEventListener("click", onKeyClick);
  for (const [type, listener, capture] of heard) doc.addEventListener(type, listener, capture);
  pad.stop = stop;
}
