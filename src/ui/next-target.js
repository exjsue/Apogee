// The set that reaches the next rank, in three places: the nearest three on the Rankings tab, one on a muscle's page, and a
// line under an exercise while it is logged. The sets come from src/domain/rank-progress.js; this file only draws them.

import { h, button } from "./dom.js";
import { rankEmblem, rankName } from "./rank-emblem.js";
import { OUT, STAGGER_MS, isStill, play } from "./motion.js";
import { playSound } from "./sound.js";
import { formatCount, formatLabel } from "../domain/format.js";
import { setText } from "../domain/exercise-report.js";
import { weightIn } from "../domain/strength.js";
import { LIFTS, buildRankings, hasDetails, liftName, liftOfExercise } from "../domain/rankings.js";
import { rankSet } from "../domain/rank-names.js";
import { firstRanks, mayBeFirst, nearestTargets, nextTarget, rankUps, targetFor } from "../domain/rank-progress.js";

// "205 lb × 6", "+25 lb × 8" where the body is the load, "12 reps" without added weight, or a time.
export function targetText(lift, { weight, reps, seconds }, unit) {
  const text = setText(seconds === undefined ? { weightValue: weight, weightUnit: unit, reps } : { durationSeconds: seconds }, unit);
  return LIFTS[lift].body && weight > 0 ? `+${text}` : text;
}

// "Lower back, glutes and hamstrings"
export function musclesText(muscles) {
  const names = muscles.map((muscle, i) => (i === 0 ? formatLabel(muscle) : formatLabel(muscle).toLowerCase()));
  return names.length < 2 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

const setOf = (lift, set, unit) => targetText(lift, LIFTS[lift].seconds === undefined ? { weight: weightIn(set, unit) ?? 0, reps: set.reps } : { seconds: set.durationSeconds }, unit);
// What a rank is of, and what reached it: "Chest" and "Bench press, 205 lb × 6".
export const titleOf = ({ muscles }) => (muscles === null ? "Overall" : musclesText(muscles));
export const howOf = ({ lift, lifts, set }, unit) => (lift === null ? `Across ${formatCount(lifts, "lift")}` : `${liftName(lift, set)}, ${setOf(lift, set, unit)}`);

const popIn = (part, delay) => play(part, { opacity: [0, 1], transform: ["scale(0.8)", "none"] }, 420, OUT, { delay, fill: "backwards" });

// The three nearest ranks, each a button to its muscle's page, or null when there is none. arriving: the tab just opened.
export function nearestBox(built, { prefs, unit, arriving, afterAttach, onOpen }) {
  const near = nearestTargets(built, prefs, unit);
  if (near.length === 0) return null;
  const rows = near.map(({ muscles, lift, result, target }) => h("li", {}, button([
    rankEmblem(prefs.names, result.rank, { progress: result.progress }),
    h("span", { class: "rank-words" }, h("span", { class: "rank-muscle" }, musclesText(muscles)), h("small", {}, `${liftName(lift, result.set)} to ${rankName(prefs.names, target.rank)}`)),
    h("span", { class: "rank-side" }, target.options.map((option, i) => (i === 0 ? h("b", {}, targetText(lift, option, unit)) : h("small", {}, `or ${targetText(lift, option, unit)}`)))),
  ], { class: "rank-row", "data-action": "rank-target", "data-muscle": muscles[0], onClick: () => onOpen(muscles[0]) })));
  if (arriving) afterAttach(() => rows.forEach((row, i) => {
    play(row.firstChild, { opacity: [0, 1], transform: ["translateY(12px)", "none"] }, 460, OUT, { delay: 80 + i * STAGGER_MS * 2, fill: "backwards" });
    popIn(row.querySelector(".rank-emblem"), 140 + i * STAGGER_MS * 2);
  }));
  return h("section", { class: "rank-near", "aria-label": "Next up", "data-region": "rank-near" }, h("h3", { class: "settings-label" }, "Next up"), h("ul", { class: "rank-box" }, rows));
}

// The weight climbs from the best set to the target. The words after it stand still, and it always ends on the exact text.
function countUp(element, lift, from, option, unit) {
  const key = option.seconds === undefined ? "weight" : "seconds";
  const span = option[key] - from[key];
  if (isStill(element) || !(span > 0)) return;
  const { defaultView: win } = element.ownerDocument;
  const whole = element.textContent;
  let start = null;
  const step = (now) => {
    start ??= now;
    const k = Math.min(1, (now - start) / 650);
    element.textContent = k === 1 ? whole : targetText(lift, { ...option, [key]: Math.max(1, Math.round(from[key] + span * (1 - (1 - k) ** 3))) }, unit);
    if (k < 1 && element.isConnected) win.requestAnimationFrame(step);
  };
  win.requestAnimationFrame(step);
}

// On a muscle's page. null at the top rank. arriving: the page just opened.
export function targetCard(lift, result, { prefs, unit, arriving, afterAttach }) {
  const target = nextTarget(lift, result, prefs, unit);
  if (target === null) return null;
  const set = prefs.names;
  const [main, other] = target.options;
  const best = `Your best is ${targetText(lift, target.best, unit)}`;
  const big = h("b", {}, targetText(lift, main, unit));
  const emblem = rankEmblem(set, target.rank);
  const card = h("section", { class: "rank-target", "data-region": "rank-target", "data-rank": `${set}-${target.rank}`, "aria-label": `Next target: ${rankName(set, target.rank)}` },
    emblem,
    h("p", {}, `${liftName(lift, result.set)}, to reach`), h("h3", {}, rankName(set, target.rank)),
    h("div", { class: "rank-target-sets" }, big, other === undefined ? null : h("span", {}, `or ${targetText(lift, other, unit)}`)),
    h("p", {}, target.first === null ? `${best}.` : `${best}, so this one takes a while. First step: ${targetText(lift, target.first, unit)}.`));
  if (arriving) afterAttach(() => {
    play(card, { opacity: [0, 1], transform: ["translateY(16px)", "none"] }, 520, OUT, { delay: 60, fill: "backwards" });
    popIn(emblem, 200);
    countUp(big, lift, target.best, main, unit);
  });
  return card;
}

// ---- while logging ----

// Reads what the lines need, once each time the New tab opens: only when Rankings is on and the workout has a ranking lift.
export async function readTargets(ctx, blocks) {
  const { state: { log, rankings }, services: { logger } } = ctx;
  if (!rankings.on || !hasDetails(rankings) || !blocks.some(({ exerciseId }) => liftOfExercise.has(exerciseId))) return;
  if (ctx.state.enter !== true && log.targets !== null) return;
  try {
    const { sets, unit, now } = await logger.getExerciseHistory();
    log.targets = { sets, unit, now, prefs: rankings, built: buildRankings({ sets, prefs: rankings, unit, now }) };
  } catch {
    log.targets = null; // logging goes on without them
  }
}

// ---- when the workout is finished ----

// What it raised (rankUps), and the ranks that are a first (firstRanks) behind those in `shown`. Nothing while Rankings is off
// or when that can't be read: the workout is saved either way.
export async function rankUpsOf(logger, workoutId, prefs) {
  const none = { shown: [], again: [] };
  if (!prefs.on || !hasDetails(prefs)) return none;
  try {
    const { sets, unit, now } = await logger.getExerciseHistory();
    const workout = { sets, workoutId, prefs, unit, now };
    const { shown, again } = rankUps(workout);
    return { shown: [...shown, ...firstRanks(workout)], again };
  } catch {
    return none;
  }
}

// Gets the rank-up screen ready while the Finish question is read, if a line says a rank is reached or a muscle
// may get its first one. exerciseIds: those with a checked set. It waits for the question to have slid in, because unpacking the body holds the page up for a moment.
export function prepareRankUps(log, exerciseIds) {
  const built = log.targets?.built ?? null;
  const due = [...log.targetsShown.values()].some((rank) => rank !== null) || (built !== null && mayBeFirst(built, exerciseIds));
  if (due) setTimeout(() => import("./rank-up.js").then(({ prepareRankUp }) => prepareRankUp()).catch(() => {}), 450);
}

// The line under an exercise's sets, or null. It lights up once a checked set reaches the rank.
export function targetLine(ctx, block) {
  const { log } = ctx.state;
  if (log.targets === null || log.targets.built === null) return null;
  const { prefs, unit } = log.targets;
  const checked = block.rows.filter(({ kind }) => kind === "logged").map((row) => ({
    id: row.id, workoutId: "now", exerciseId: block.exerciseId, reps: row.reps, weightValue: row.weight, weightUnit: row.unit, durationSeconds: row.durationSeconds, rir: row.rir, isWarmup: row.isWarmup,
    completedAt: new Date(log.targets.now).toISOString(),
  }));
  const found = targetFor(block.exerciseId, checked, log.targets);
  if (found === null) return null;
  const { target, reached } = found;
  const rank = reached ?? target.rank;
  const name = rankName(prefs.names, rank);
  const emblem = rankEmblem(prefs.names, rank);
  const words = reached === null
    ? h("span", {}, h("b", {}, targetText(liftOfExercise.get(block.exerciseId), target.options[0], unit)), ` reaches ${name}`)
    : h("span", {}, h("b", {}, `That's ${name}`), " once you finish");
  const wash = h("i", { "aria-hidden": "true" });
  const line = h("div", { class: `target-line${reached === null ? "" : " is-reached"}`, role: "status", "data-region": "target-line", "data-flow": `target:${block.exerciseId}`, "data-rank": `${prefs.names}-${rank}` }, h("div", {}, wash, emblem, words));
  const was = log.targetsShown.get(block.exerciseId);
  log.targetsShown.set(block.exerciseId, reached);
  if (was !== undefined && was !== reached && log.seen !== null) ctx.afterAttach(() => {
    play(words, { opacity: [0, 1], transform: ["translateY(8px)", "none"] }, 360, OUT);
    if (reached === null) return;
    import("./rank-scores.js").then(({ reachedScore }) => playSound(reachedScore(rankSet(prefs.names).id, rank))).catch(() => {}); // no sound then
    play(wash, { opacity: [0, 1] }, 420, OUT);
    play(emblem, { opacity: [0.4, 1], transform: ["scale(0.7)", "none"] }, 480, OUT);
  });
  return line;
}
