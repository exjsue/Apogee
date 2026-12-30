// The rank on an exercise's sheet: its own if it is one of the ranking lifts, else its muscle's, else why there is none.

import { h, button } from "./dom.js";
import { rankEmblem } from "./rank-emblem.js";
import { formatLabel } from "../domain/format.js";
import { rankName } from "../domain/rank-names.js";
import { LIFTS, buildRankings, exerciseRank } from "../domain/rankings.js";
import { logText, toNextText, trustTag } from "./rankings-view.js";

// Opens a muscle's page in the Rankings tab.
export const openRankPage = (ctx) => (muscle) => {
  Object.assign(ctx.state.ranks, { page: muscle, from: null, jump: 0 });
  return ctx.selectTab("rankings");
};

const lower = (text) => (text.startsWith("EZ") ? text : text.charAt(0).toLowerCase() + text.slice(1));

// data: what logger.getExerciseHistory gives. onOpen(muscle): a tap on a rank. null when Rankings is off, the details are
// not given, or the exercise is not strength work.
export function exerciseRankCard(exercise, data, onOpen) {
  const { rankings: prefs, unit } = data;
  if (prefs?.on !== true) return null;
  const built = buildRankings({ ...data, prefs });
  const found = built === null ? null : exerciseRank(exercise, built);
  if (found === null) return null;
  const { kind, muscle, lift, result } = found;
  const card = (picture, title, text, rank = null) => {
    const parts = [picture, h("span", { class: "rank-words" }, h("b", {}, title), h("small", {}, text))];
    return rank === null
      ? h("div", { class: "rank-card", "data-region": "exercise-rank", "data-kind": kind }, parts)
      : button(parts, { class: `rank-card${result.stale ? " is-stale" : ""}`, "data-region": "exercise-rank", "data-kind": kind, "data-rank": rank, "data-action": "open-rank", onClick: () => onOpen(muscle) });
  };
  if (kind === "own" || kind === "borrowed") {
    const names = prefs.names;
    const text = kind === "own"
      ? [result.stale ? "Your last rank, from over 2 months ago" : toNextText(lift, result, unit, names), trustTag(lift, false)]
      : `This is your ${formatLabel(muscle).toLowerCase()} rank, from your ${lower(LIFTS[lift].name)}. This exercise has no standard of its own.`;
    return card(rankEmblem(names, result.rank, { progress: result.progress }), rankName(names, result.rank), text, `${names}-${result.rank}`);
  }
  const why = {
    unlogged: () => (LIFTS[lift].exercises.includes(exercise.id) ? (LIFTS[lift].seconds === undefined ? "Finish a workout with a working set to rank it." : "Finish a workout with a timed set to rank it.") : `${logText(lift)}.`),
    "left-out": () => `You left ${formatLabel(muscle).toLowerCase()} out of your rankings.`,
    "no-data": () => "This exercise has no muscle to rank.",
  }[kind]();
  return card(h("span", { class: "rank-empty", "aria-hidden": "true" }), "No rank", why);
}
