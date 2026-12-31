// The Rankings group of Settings: the switch that shows the tab, and while it is on, the rank names, the muscles and the
// person's details. The switch is off until someone turns it on. Turning it off keeps the answers; Clear removes them.

import { h, button } from "./dom.js";
import { MS, play } from "./motion.js";
import { fold } from "./fold.js";
import { svgIcon } from "./svg-icon.js";
import { rankSet } from "../domain/rank-names.js";
import { NO_DETAILS, RANKED_MUSCLES, STANDARDS, hasDetails } from "../domain/rankings.js";
import { ageText, bodyWeightText, nameSetRows } from "./rankings-view.js";

export const RANKINGS_NOTE = "Your details stay on this phone and are left out of backup files.";
export const CERTAINTY_NOTE = "Bench press, squat and deadlift ranks rest on competition results. Most others are estimates, and machines can be off by a rank.";

export function rankingsRows(ctx) {
  const { state, services: { logger }, unit } = ctx;
  const prefs = state.rankings;
  const change = async (what, focus) => {
    state.rankings = await logger.setRankings(what);
    state.focus = focus;
    await ctx.rerender();
  };
  const row = (region, title, value, props) => h("div", { class: "card link-row", "data-region": region },
    button([h("span", {}, title), h("span", { class: "link-value" }, value, svgIcon("forward", { size: 18 }))], props));
  const open = (page) => () => {
    Object.assign(state.ranks, { page, from: "settings", draft: null, jump: 0 });
    return ctx.selectTab("rankings");
  };
  const rows = [h("div", { class: "card setting-row", "aria-label": "Show Rankings", "data-region": "rankings-switch" },
    h("h2", {}, "Show Rankings"),
    button(h("span", { class: "knob", "aria-hidden": "true" }), {
      class: "switch", role: "switch", "aria-checked": String(prefs.on), "aria-label": "Show Rankings", "data-action": "set-rankings", "data-knob": "rankings", "data-at": prefs.on ? "1" : "0",
      onClick: () => change({ on: !prefs.on }, '[data-action="set-rankings"]'),
    }))];
  if (!prefs.on) return rows;
  const chosen = h("p", {}, rankSet(prefs.names).name);
  rows.push(fold(ctx, "rank-names", h("section", { class: "card", "aria-label": "Rank names", "data-region": "rank-names" },
    h("h2", {}, "Rank names"),
    h("p", { class: "muted" }, "Only the names and pictures change, never your rank."),
    nameSetRows(prefs.names, async (names) => { // nothing else here depends on it, so nothing is redrawn
      state.rankings = await logger.setRankings({ names });
      chosen.textContent = rankSet(names).name;
      play(chosen, { opacity: [0, 1] }, MS.menu);
    }),
  ), chosen));
  if (!hasDetails(prefs)) return rows;
  const details = [STANDARDS.find(({ id }) => id === prefs.standards).name, bodyWeightText(prefs.bodyWeight, unit), prefs.age === null ? null : ageText(prefs.age)].filter(Boolean).join(", ");
  rows.push(
    row("rank-muscles", "Muscles", `${RANKED_MUSCLES.length - prefs.excluded.length} of ${RANKED_MUSCLES.length}`, { "data-action": "open-rank-muscles", onClick: open("choose") }),
    row("rank-details", "Your details", details, { "data-action": "open-rank-details", onClick: open("details") }),
    h("div", { class: "card link-row", "data-region": "rank-clear" }, button("Clear your details", { class: "is-danger", "data-action": "clear-rank-details", onClick: () => change(NO_DETAILS, '[data-action="set-rankings"]') })),
  );
  return rows;
}
