// The Rankings group of Settings: the switch that shows the tab, and while it is on, the rank names, the muscles and the
// person's details. The switch is off until someone turns it on. Turning it off keeps the answers; Clear removes them.

import { h, button } from "./dom.js";
import { MS, play, slideKnob } from "./motion.js";
import { fold } from "./fold.js";
import { svgIcon } from "./svg-icon.js";
import { openSheet, sheetButton } from "./action-sheet.js";
import { playSound, setSounds, soundsOn, unlockSound } from "./sound.js";
import { dayText } from "../domain/exercise-report.js";
import { rankSet } from "../domain/rank-names.js";
import { NO_DETAILS, RANKED_MUSCLES, STANDARDS, hasDetails } from "../domain/rankings.js";
import { ageText, bodyWeightText, nameSetRows } from "./rankings-view.js";

export const RANKINGS_NOTE = "Your details stay on this phone and are left out of backup files.";
export const SOUND_NOTE = "Sounds stay quiet while your phone is on silent.";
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
  const sounds = button(h("span", { class: "knob", "aria-hidden": "true" }), {
    class: "switch", role: "switch", "aria-checked": String(soundsOn()), "aria-label": "Rank sounds", "data-action": "set-rank-sounds", "data-knob": "rank-sounds", "data-at": soundsOn() ? "1" : "0",
    onClick: () => { // only the switch changes, so nothing is redrawn
      const on = !soundsOn();
      setSounds(on);
      sounds.setAttribute("aria-checked", String(on));
      sounds.dataset.at = on ? "1" : "0";
      slideKnob(sounds.querySelector(".knob"), on ? 0 : 1, on ? 1 : 0);
      if (!on) return;
      unlockSound(); // what this turns on is heard at once
      const names = rankSet(state.rankings.names).id;
      import("./rank-scores.js").then(({ openScore }) => playSound(openScore(names, 4), 0.7)).catch(() => {});
    },
  });
  rows.push(h("div", { class: "card setting-row", "aria-label": "Rank sounds", "data-region": "rank-sounds" },
    h("h2", {}, "Sounds"), sounds));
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
  // Asks first. What it stores is only the time of the reset, so the old ranks can be brought back at any later time.
  const askReset = (event) => {
    const sheet = openSheet({
      root: event.currentTarget.closest("#view").parentElement,
      region: "rank-reset-confirm",
      title: "Reset your ranks?",
      content: [
        h("p", {}, "Every rank starts over, and only sets you do from now on count."),
        h("p", { class: "muted" }, "Your workouts, records and charts stay as they are. You can bring your old ranks back here in Settings."),
        sheetButton("Reset ranks", { class: "sheet-button--danger", "data-action": "confirm-reset-ranks", onClick: async () => {
          sheet.close({ focus: false });
          state.rankings = await logger.resetRanks();
          state.focus = '[data-action="undo-reset-ranks"]';
          await ctx.rerender();
        } }),
      ],
    });
  };
  rows.push(
    row("rank-muscles", "Muscles", `${RANKED_MUSCLES.length - prefs.excluded.length} of ${RANKED_MUSCLES.length}`, { "data-action": "open-rank-muscles", onClick: open("choose") }),
    row("rank-details", "Your details", details, { "data-action": "open-rank-details", onClick: open("details") }),
    prefs.since === undefined ? null : row("rank-reset-undo", "Bring back old ranks", `Reset ${dayText(Date.parse(prefs.since), Date.now())}`, { "data-action": "undo-reset-ranks", onClick: () => change({ since: null }, '[data-action="reset-ranks"]') }),
    h("div", { class: "card link-row", "data-region": "rank-reset" }, button("Reset ranks", { class: "is-danger", "data-action": "reset-ranks", onClick: askReset })),
    h("div", { class: "card link-row", "data-region": "rank-clear" }, button("Clear your details", { class: "is-danger", "data-action": "clear-rank-details", onClick: () => change(NO_DETAILS, '[data-action="set-rankings"]') })),
  );
  return rows;
}
