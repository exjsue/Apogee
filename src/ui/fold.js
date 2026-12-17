import { h } from "./dom.js";
import { flowing, flowKeys } from "./motion.js";

// Folds a section to one row: its heading becomes the row, the rest opens under it. What is open is remembered (memory
// only) and anything used inside keeps it open, so a redraw never closes a section someone is working in.
export function fold(ctx, key, section, beside = null) {
  if (section === null) return null;
  const open = (ctx.state.openSections ??= new Set());
  const heading = section.querySelector("h2");
  const row = h("summary", {}, heading, beside);
  const body = h("div", { class: "fold-body", "data-fold": `section:${key}` }, ...section.childNodes);
  flowKeys(body, key);
  const details = h("details", { class: "fold" }, row, body);
  details.open = open.has(key);
  details.addEventListener("toggle", () => { if (details.open) open.add(key); else open.delete(key); });
  row.addEventListener("click", (event) => {
    event.preventDefault(); // opened here instead, so that what is under it can slide
    flowing(details, () => { details.open = !details.open; });
  });
  for (const type of ["click", "change", "input"]) {
    section.addEventListener(type, (event) => { if (!row.contains(event.target)) open.add(key); }, { capture: true });
  }
  section.classList.add("folded");
  section.replaceChildren(details);
  return section;
}

// A choice between a few values: a knob slides to the chosen one, also across a redraw (data-knob, see flow in motion.js).
export function segments(key, label, buttons, chosen) {
  return h("div", { class: "segments segments--short", role: "group", "aria-label": label, "data-knob": key, "data-at": chosen === -1 ? "" : String(chosen) }, buttons, h("span", { class: "knob", "aria-hidden": "true" }));
}
