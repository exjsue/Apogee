// The filter chips over a list of exercises (the picker's and the Exercises tab's) and the menu they share.

import { h, button } from "./dom.js";
import { svgIcon } from "./svg-icon.js";
import { formatLabel } from "../domain/format.js";
import { swap, play, hold, stopMotion, exitMs, MS } from "./motion.js";

// A filter for a list of exercises: a chip with a menu of the ids, shown with formatLabel; its X clears it. The
// hidden select keeps the value; value() is the chosen id or null. menu: { open(chip, name, ids, value, choose), close }.
export function filterChip(label, field, ids, selected, menu, onChange) {
  const select = h(
    "select",
    { "data-field": field, hidden: true, "aria-hidden": "true", tabindex: "-1", onChange: () => { draw(); return onChange(); } },
    h("option", { value: "" }, "Any"),
    ids.map((id) => h("option", { value: id, selected: id === selected }, formatLabel(id))),
  );
  const pick = (id) => {
    select.value = id;
    select.dispatchEvent(new Event("change"));
  };
  const text = h("span", {});
  const chip = button([text, swap(svgIcon("chevron", { size: 16 }), svgIcon("close", { size: 14 }))], {
    class: "filter-chip", "data-action": field, "aria-haspopup": "listbox", "aria-expanded": "false",
    onClick: (event) => menu.toggle(chip, label, ids, select.value, pick, event.detail === 0),
  });
  const clear = button("", { class: "filter-clear", "data-action": `clear-${field}`, "aria-label": `Any ${label.toLowerCase()}`, onClick: (event) => { pick(""); if (event.detail === 0) chip.focus({ preventScroll: true }); } });
  const element = h("div", { class: "filter", "data-filter": field }, chip, clear, select);
  function draw() {
    const on = select.value !== "";
    const words = on ? formatLabel(select.value) : label;
    const next = element.nextElementSibling;
    const was = next?.getBoundingClientRect().left;
    if (text.textContent !== words) {
      text.textContent = words;
      if (element.isConnected) play(text, { opacity: [0, 1], filter: ["blur(3px)", "blur(0)"] }, MS.menu);
    }
    chip.classList.toggle("is-on", on);
    chip.setAttribute("aria-label", on ? `${label}: ${words}` : label);
    clear.hidden = !on;
    const moved = next ? was - next.getBoundingClientRect().left : 0;
    if (Math.abs(moved) > 1) play(next, { transform: [`translateX(${moved}px)`, "none"] }, MS.move);
  }
  draw();
  return { element, value: () => select.value || null };
}

// The one menu the filters share. It grows out of its chip from 95% and goes back into it. It lives only in this drawing
// of the sheet or the tab, and a redraw nobody asked for waits while it is open (app.js).
export function filterMenu() {
  const list = h("div", { class: "filter-menu", role: "listbox", hidden: true });
  const guard = h("div", { class: "filter-guard", "aria-hidden": "true", hidden: true, onClick: () => close() });
  let owner = null;
  // byKey: opened without a pointer, so focus moves into the menu. A tap leaves focus alone: no ring, no keyboard change.
  function toggle(chip, label, ids, value, choose, byKey) {
    if (owner === chip) return close();
    owner = chip;
    chip.setAttribute("aria-expanded", "true");
    list.setAttribute("aria-label", label);
    list.replaceChildren(...ids.map((id) => button([formatLabel(id), id === value ? svgIcon("check", { size: 18 }) : ""], {
      role: "option", "data-action": "filter-option", "data-value": id, "aria-selected": String(id === value), onClick: () => { close(); choose(id); },
    })));
    stopMotion(list);
    list.hidden = guard.hidden = false;
    const at = chip.getBoundingClientRect();
    const pane = list.parentElement.getBoundingClientRect();
    const left = Math.min(at.left - pane.left, pane.width - list.offsetWidth - 16);
    hold(list, { left: `${left}px`, top: `${at.bottom - pane.top + 8}px`, maxHeight: `${Math.max(132, Math.min(364, pane.bottom - at.bottom - 40))}px`, transformOrigin: `${at.left - pane.left + at.width / 2 - left}px -8px` });
    play(list, { opacity: [0, 1], transform: ["scale(0.95)", "none"] }, MS.menu);
    const current = list.querySelector('[aria-selected="true"]');
    list.scrollTop = current === null ? 0 : current.offsetTop - 44;
    if (byKey) (current ?? list.firstElementChild).focus({ preventScroll: true });
  }
  function close() {
    if (owner === null) return;
    owner.setAttribute("aria-expanded", "false");
    if (list.contains(list.ownerDocument.activeElement)) owner.focus({ preventScroll: true });
    owner = null;
    guard.hidden = true;
    const leaving = play(list, { opacity: [1, 0], transform: ["none", "scale(0.95)"] }, exitMs(MS.menu), "ease-in");
    if (leaving === null) list.hidden = true;
    else leaving.onfinish = () => { if (owner === null) list.hidden = true; };
  }
  list.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      (event.key === "ArrowDown" ? event.target.nextElementSibling : event.target.previousElementSibling)?.focus();
    }
  });
  return { elements: [guard, list], toggle, close, isOpen: () => owner !== null };
}
