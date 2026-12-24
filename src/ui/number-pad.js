// The number pad: a weight or a rep count is typed straight into its row, on the app's own keys instead of the phone's
// keyboard. It is in the app's root, outside the app's drawing, so a redraw leaves it and what was typed alone; every
// drawing tells it about its row again (syncPad).
//
// What is typed is saved when the number is left: Next, Done, a tap anywhere else, or the app going to the background.
// A checked set takes only a number it could have been checked with; anything else puts the stored number back.

import { h, button } from "./dom.js";
import { svgIcon } from "./svg-icon.js";
import { play, stopMotion, isStill, exitMs, MS, SHEET } from "./motion.js";

const TYPED = { weight: /^\d{0,4}(\.\d{0,2})?$/, reps: /^\d{0,4}$/ };
const MINUS = "\u2212";

// A number too long for its place at the normal size.
export const isLong = (field, number) => /^\d/.test(number) && number.length > (field === "reps" ? 3 : 5);

let pad = null; // { ctx, root, row, field, text, fresh, element, stop, act }; text is null until something is typed

const steps = (field, unit) => (field === "reps" ? 1 : unit === "kg" ? 2.5 : 5);
const cellOf = ({ root, row }, field) => root.querySelector(`[data-action="edit-value"][data-set-id="${CSS.escape(row.id)}"][data-field="${field}"]`);

// The number before typing: a checked set's own, in the unit it was entered in; an unchecked one's typed number, else
// the suggested one it shows.
function numberOf(row, field) {
  if (row.kind === "logged") return String(row[field]);
  return row[field].trim() || (field === "weight" ? row.shownGhost.weight : row.shownGhost.reps);
}

// row: as exercise-cards.js draws it (set, or planned row) with `unit` (what a typed weight is in), `shownGhost` { weight,
// reps } as shown, and `name` ("Set 2"). act: { toggleWarmup(row), remove(row) }.
export function openPad(ctx, root, row, field, act) {
  if (pad !== null && pad.root === root && pad.row.id === row.id && pad.field === field) return;
  const already = pad !== null && pad.root === root;
  if (already) commit();
  else {
    dropPad();
    pad = { root, element: h("section", { class: "number-pad", "data-region": "number-pad", "data-no-pull": "", "aria-label": "Number pad" }) };
  }
  const active = root.ownerDocument.activeElement;
  if (active?.matches("input, textarea")) active.blur(); // the phone's keyboard goes
  Object.assign(pad, { ctx, row, field, act, text: null, fresh: true, restore: null });
  if (row.kind !== "logged") ctx.state.log.activeSetId = row.id; // the next set to do, from the next drawing on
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

// After every drawing: rows by id, or an empty map when there are none. The pad goes with its row.
export function syncPad(ctx, rows, act) {
  if (pad === null) return;
  const row = rows.get(pad.row.id);
  if (row === undefined || (row.kind === "logged" && row.durationSeconds !== undefined)) return dropPad({ save: false });
  const before = pad.row;
  Object.assign(pad, { ctx, row, act });
  if (before.isWarmup !== row.isWarmup || before.name !== row.name || before.unit !== row.unit) drawPad();
  mark();
}

export const padIsOpen = () => pad !== null;

function drawPad() {
  const { row, field, element } = pad;
  const step = steps(field, row.unit);
  const key = (name, label, { class: css = "", ...props } = {}) => button(label, { class: `pad-key ${css}`.trim(), "data-key": name, ...props });
  const digit = (name) => key(name, name);
  const go = field === "weight" ? "Next" : "Done";
  element.replaceChildren(
    h("div", { class: "pad-head" },
      h("strong", {}, row.name),
      button("Warm-up", { class: "pad-chip", "data-action": "pad-warmup", "aria-pressed": String(row.isWarmup), onClick: () => pad.act.toggleWarmup(pad.row) }),
      button(svgIcon("trash", { size: 21 }), { class: "pad-icon", "data-action": "pad-delete", "aria-label": `Delete ${row.name.toLowerCase()}`, onClick: () => {
        const { row: gone, act } = pad; // as they are now: the act of an earlier drawing looks for the row where it no longer is
        closePad({ save: false });
        act.remove(gone);
      } }),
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
  const cell = cellOf(pad, pad.field);
  for (const other of pad.root.querySelectorAll(".value-cell.is-typed")) if (other !== cell) other.classList.remove("is-typed", "is-fresh");
  if (cell === null) return;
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
  number.textContent = shown || "\u2013";
  cell.classList.toggle("is-long", isLong(field, number.textContent));
  // A checked set shown in the other unit is changed in the unit it was entered in, so nothing is rounded.
  if (field === "weight") unit.textContent = ` ${row.unit}`;
}

export function press(key) {
  if (pad === null) return;
  const { row, field } = pad;
  if (key === "go") {
    if (field === "weight") openPad(pad.ctx, pad.root, row, "reps", pad.act);
    else closePad();
    return;
  }
  let text = pad.text ?? numberOf(row, field);
  if (key === "minus" || key === "plus") {
    const by = steps(field, row.unit) * (key === "plus" ? 1 : -1);
    text = String(Math.max(row.kind === "logged" && field === "reps" ? 1 : 0, Math.round(((parseFloat(text) || 0) + by) * 100) / 100));
  } else if (key === "back") text = pad.fresh ? "" : text.slice(0, -1);
  else {
    const kept = pad.fresh || (text === "0" && key !== ".") ? "" : text;
    if (key === "." && kept.includes(".")) return;
    text = key === "." && kept === "" ? "0." : kept + key;
    pad.fresh = false; // even when it is too long: the number is no longer replaced
  }
  if (!TYPED[field].test(text)) return mark();
  pad.fresh = false;
  pad.text = text;
  mark();
}

// Saves what was typed, in the queue that the next drawing waits for (like the title and the notes), then draws again: the
// suggestions of the rows under it follow it.
function commit() {
  const { ctx, row, field } = pad;
  const typed = pad.text;
  pad.text = null;
  if (typed === null) pad.restore?.();
  pad.restore = null;
  if (typed === null) return;
  const { log } = ctx.state;
  const { logger } = ctx.services;
  const text = typed.replace(/\.$/, "");
  const logged = row.kind === "logged";
  if (text === String(row[field])) return void ctx.rerender();
  if (logged && (text === "" || (field === "reps" && Number(text) === 0))) return void ctx.rerender(); // the stored number again
  const save = logged ? () => logger.editSet(row.id, { [field]: text })
    : () => logger.updatePlannedSet(row.id, field === "weight" ? { weight: text, unit: row.unit } : { reps: text });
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
  pad = null;
  stop();
  for (const cell of root.querySelectorAll(".value-cell.is-typed")) cell.classList.remove("is-typed", "is-fresh");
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
  stopMotion(element);
  play(element, { transform: ["none", "translateY(100%)"] }, exitMs(MS.pane), SHEET, { fill: "forwards" }).onfinish = () => element.remove();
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
  const row = cellOf(pad, pad.field)?.closest(".set-main");
  if (!row) return;
  const win = pad.root.ownerDocument.defaultView;
  const { top, bottom } = row.getBoundingClientRect();
  const low = win.innerHeight - pad.element.offsetHeight - 12;
  const head = row.closest(".superset")?.querySelector(".superset-head").offsetHeight ?? 0; // it sticks under the title bar
  const high = (pad.root.querySelector(".workout-bar")?.getBoundingClientRect().bottom ?? 0) + head + 8;
  const by = bottom > low ? bottom - low : top < high ? top - high : 0;
  if (by !== 0) win.scrollBy({ top: by, behavior: isStill(pad.element) ? "auto" : "smooth" });
  const { element } = pad;
  const moving = row.closest(".entries").getAnimations({ subtree: true }).length > 0;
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
    if (event.target.closest('[data-action="edit-value"], [data-action="toggle-warmup"]') === null) closePad();
  };
  const onKeyDown = (event) => {
    if (!root.isConnected) return stop();
    if (event.metaKey || event.ctrlKey || event.altKey || event.target.closest?.("input, textarea, .sheet")) return;
    const key = /^[\d.]$/.test(event.key) ? event.key : { Backspace: "back", ",": "." }[event.key];
    if (event.key === "Escape") closePad();
    else if (event.key === "Enter" && event.target.closest?.("button") === null) press("go");
    else if (key !== undefined && !(key === "." && pad.field === "reps")) press(key);
    else return;
    event.preventDefault();
  };
  const onFocus = (event) => { if (event.target.matches?.("input, textarea")) closePad(); };
  const onHide = () => { if (doc.visibilityState === "hidden") savePad(); };
  const heard = [["click", onClick, true], ["keydown", onKeyDown, true], ["focusin", onFocus, false], ["visibilitychange", onHide, false]];
  const stop = () => { for (const [type, listener, capture] of heard) doc.removeEventListener(type, listener, capture); };
  element.addEventListener("pointerdown", onDown);
  element.addEventListener("click", onKeyClick);
  for (const [type, listener, capture] of heard) doc.addEventListener(type, listener, capture);
  pad.stop = stop;
}
