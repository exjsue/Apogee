// What the Exercises tab and an exercise's sheet show about one exercise: its sessions, the insight line, the charts and
// the records. Pure JavaScript: no DOM, no storage, no clock (now comes in as a parameter). Nothing here is stored.
//
// sets: every done set of finished workouts, flat (store.listExerciseHistory). Warm-ups are kept only to be listed; they
// never count. The formula, the limits and the rounding are strength.js's, so a number here is the same number as in
// History and Trends.
//
// An exercise is followed by ONE measure, the one that fits how it is logged (measureOf): the estimated 1RM, the
// heaviest set (when most sessions are above the e1RM's rep limit), the most reps (bodyweight) or the longest time.
// An assisted machine is followed by the least help, where a lower number is better (scoreOf).
//
// The insight states what the sets show, not what to do: an estimated 1RM moves by a few percent from day to day, so
// advice from it would often be wrong. The one exception (John, 2026-12-24) is readyForMore, which rests on logged reps
// and RIR alone, and names no amount. Rules, first that applies (insightOf):
//   1. nothing logged                    2. not done for GAP_DAYS
//   3. fewer than FEW_SESSIONS           4. ready for more weight (before 5 and 6: rising reps are also a new best, and
//      rising RIR at the same reps also looks like a stall)
//   5. the last session set a new best   6. stalled (top-set.js)
//   7. from CHANGE_SESSIONS on: up, down or steady (trends.js), over the last INSIGHT_DAYS if those hold enough
//      sessions, else over all of them
//   8. fewer sessions than a trend needs

import { formatCount, formatSetDuration, isTimedSet } from "./format.js";
import { E1RM_MAX_REPS, compareHelp, estimatedOneRepMax, isAssisted, isCountableSet, prHistory, round1, timeHistory, weightIn } from "./strength.js";
import { RIR_MAX } from "./model.js";
import { isStalled } from "./top-set.js";
import { CHANGE_SESSIONS, FLAT_PERCENT, changePercent, direction } from "./trends.js";

export const DAY_MS = 24 * 60 * 60 * 1000;
export const GAP_DAYS = 28;
export const FEW_SESSIONS = 3;
export const CHART_SESSIONS = 3; // with fewer, a line would suggest a trend that is not there
export const INSIGHT_DAYS = 91;
export const SHARE_DAYS = 28;
export const SPARK_POINTS = 8;
export const REPORT_RANGES = Object.freeze([
  Object.freeze({ label: "3 months", days: 91 }),
  Object.freeze({ label: "6 months", days: 182 }),
  Object.freeze({ label: "All", days: Infinity }),
]);

export const MEASURES = Object.freeze({
  e1rm: { label: "Estimated 1RM", words: "estimated 1RM" },
  weight: { label: "Heaviest set", words: "heaviest set" },
  reps: { label: "Most reps in a set", words: "most reps in a set" },
  time: { label: "Longest set", words: "longest set" },
  help: { label: "Least help", words: "least help" },
});

// A value of a measure as text: "183.7 lb", "11 reps", "1:15".
export function measureText(measure, value, unit) {
  if (measure === "reps") return formatCount(value, "rep");
  if (measure === "help") return value === 0 ? "No help" : `${value} ${unit} help`;
  return measure === "time" ? formatSetDuration(value) : `${value} ${unit}`;
}

const known = (set) => set.weightUnit === "kg" || set.weightUnit === "lb";
const isDone = (set) => !Number.isNaN(Date.parse(set.completedAt ?? ""));
const isTimedWork = (set) => set.isWarmup !== true && isDone(set) && isTimedSet(set) && set.durationSeconds > 0;
export const isWorkSet = (set) => isTimedWork(set) || isCountableSet(set);
const larger = (a, b) => (a === null ? b : b === null ? a : Math.max(a, b));

// A session's value of a measure as a number where higher is always better. With the same help, more reps is better.
const scoreOf = (measure, best) => (measure === "help" ? best.helpReps - best.help * 1e6 : best[measure]);

// One exercise's sessions, oldest first. A session is one finished workout with at least one working set of it:
//   { workoutId, at (its latest set, ms), sets (warm-ups too, in order), work (the working sets), best: { e1rm, weight,
//     reps, time, help }, each a number or null (help comes with helpReps, its reps), volume (weight times reps, in unit, times `times`: see per-side.js) }
export function sessionsFor(sets, unit, times = 1) {
  const byWorkout = new Map();
  for (const set of sets) {
    if (!isDone(set)) continue;
    if (!byWorkout.has(set.workoutId)) byWorkout.set(set.workoutId, []);
    byWorkout.get(set.workoutId).push(set);
  }
  const sessions = [];
  for (const [workoutId, all] of byWorkout) {
    const work = all.filter(isWorkSet);
    if (work.length === 0) continue;
    const best = { e1rm: null, weight: null, reps: null, time: null, help: null, helpReps: null };
    let volume = 0;
    let at = -Infinity;
    for (const set of work) {
      at = Math.max(at, Date.parse(set.completedAt));
      if (isTimedSet(set)) { best.time = larger(best.time, set.durationSeconds); continue; }
      const weight = known(set) ? weightIn(set, unit) : null;
      if (isAssisted(set.exerciseId)) {
        if (weight !== null && weight >= 0 && (best.help === null || compareHelp({ help: weight, reps: set.reps }, { help: best.help, reps: best.helpReps }) > 0)) {
          Object.assign(best, { help: weight, helpReps: set.reps });
        }
        continue;
      }
      if (weight === null || weight <= 0) {
        if (set.weightValue === 0) best.reps = larger(best.reps, set.reps);
        continue;
      }
      best.weight = larger(best.weight, weight);
      const e1rm = estimatedOneRepMax(weight, set.reps);
      if (e1rm !== null) best.e1rm = larger(best.e1rm, round1(e1rm));
      volume += weight * set.reps * times;
    }
    sessions.push({ workoutId, at, sets: [...all].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)), work, best, volume: round1(volume) });
  }
  return sessions.sort((a, b) => a.at - b.at || (a.workoutId < b.workoutId ? -1 : 1));
}

const average = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;

// The estimated 1RM of a set as if it had been taken to failure: the reps left (RIR) count as done. The same formula and
// rep limit, on reps plus RIR. null without a RIR, and for the highest choice, which means "that many or more".
export function effortOneRepMax(weight, set) {
  if (!Number.isInteger(set.rir) || set.rir >= RIR_MAX || set.reps + set.rir > E1RM_MAX_REPS) return null;
  const e1rm = estimatedOneRepMax(weight, set.reps + set.rir);
  return e1rm === null ? null : round1(e1rm);
}

// The best of a session by effortOneRepMax, or null when no set of it has a RIR.
export function effortBest(session, unit) {
  let best = null;
  for (const set of session.work) {
    const weight = isTimedSet(set) || !known(set) ? null : weightIn(set, unit);
    if (weight !== null) best = larger(best, effortOneRepMax(weight, set));
  }
  return best;
}

// The sets of a session at its main weight, in order: the weight most of its sets were done with; a tie goes to the
// heavier. { weight (0: bodyweight), sets }, or null.
export function mainSets(session, unit) {
  const byWeight = new Map();
  const order = session.sets.filter((set) => session.work.includes(set) && !isTimedSet(set) && known(set));
  for (const set of order) {
    const weight = weightIn(set, unit);
    if (weight === null) continue;
    if (!byWeight.has(weight)) byWeight.set(weight, []);
    byWeight.get(weight).push(set);
  }
  let main = null;
  for (const [weight, sets] of byWeight) {
    if (main === null || sets.length > main.sets.length || (sets.length === main.sets.length && weight > main.weight)) main = { weight, sets };
  }
  return main;
}

// Reps lost from the first to the last set at the session's main weight (below 0: gained), or null with a single set.
export function dropOff(session, unit) {
  const main = mainSets(session, unit);
  return main === null || main.sets.length < 2 ? null : main.sets[0].reps - main.sets.at(-1).reps;
}

// Whether the last READY_SESSIONS sessions outgrew their weight: the same main weight, never fewer sets, and twice in a
// row either a higher RIR with no fewer reps (every set has a RIR), or more reps (no set has one). RIR on only some of
// the sets says neither, and falling RIR is the sets getting harder: null. Averages are per set.
//   { weight, reps: [per session], rir: [per session] or null }
export const READY_SESSIONS = 3;
export function readyForMore(sessions, unit) {
  const last = sessions.slice(-READY_SESSIONS).map((session) => mainSets(session, unit));
  if (last.length < READY_SESSIONS || last.some((main) => main === null || main.weight <= 0 || main.weight !== last[0].weight)) return null;
  const sets = last.flatMap((main) => main.sets);
  const logged = sets.filter(({ rir }) => Number.isInteger(rir)).length;
  if (logged !== 0 && logged !== sets.length) return null;
  const reps = last.map((main) => average(main.sets.map((set) => set.reps)));
  const rir = logged === 0 ? null : last.map((main) => average(main.sets.map((set) => set.rir)));
  const grew = (values) => values.every((value, i) => i === 0 || value > values[i - 1]);
  const kept = (values) => values.every((value, i) => i === 0 || value >= values[i - 1]);
  if (!kept(last.map((main) => main.sets.length))) return null;
  if (rir === null ? !grew(reps) : !(kept(reps) && grew(rir))) return null;
  return { weight: last[0].weight, reps: reps.map(round1), rir: rir === null ? null : rir.map(round1) };
}

// When the exercise is stalled: what else is different in its last 3 sessions from the ones before, as
// [{ id: "sets" | "effort" | "gaps", label, text }]. Empty when nothing measured moved enough; null when it is not stalled or
// there is too little before to compare with. It says what changed at the same time, not what caused it.
const STALL_RECENT = 3;
const STALL_BEFORE = 7;
export function stallChanges(sessions) {
  const measure = measureOf(sessions);
  const own = sessions.filter(({ best }) => best[measure] !== null);
  if (own.length < STALL_RECENT + 3 || !isStalled(own.map(({ best }) => scoreOf(measure, best)))) return null;
  const split = own.length - STALL_RECENT;
  const recent = own.slice(split);
  const before = own.slice(Math.max(0, split - STALL_BEFORE), split);
  const days = (list) => average(list.slice(1).map((session, i) => (session.at - list[i].at) / DAY_MS));
  const gap = { now: days([before.at(-1), ...recent]), was: days(before) };
  const perSession = { now: average(recent.map(({ work }) => work.length)), was: average(before.map(({ work }) => work.length)) };
  const weekly = { now: (perSession.now * 7) / gap.now, was: (perSession.was * 7) / gap.was };
  const rirs = (list) => list.flatMap(({ work }) => work.map(({ rir }) => rir)).filter(Number.isInteger);
  const [effortNow, effortWas] = [rirs(recent), rirs(before)];
  const changes = [];
  const longer = gap.now >= gap.was * 1.3 && gap.now - gap.was >= 2;
  // Longer gaps alone also lower the weekly sets: that is said once, as the gaps.
  if (weekly.now <= weekly.was * 0.75 && (!longer || perSession.now <= perSession.was * 0.85)) {
    changes.push({ id: "sets", label: "Fewer weekly sets", text: `${round1(weekly.now)}, was ${round1(weekly.was)}` });
  }
  if (effortNow.length >= 3 && effortWas.length >= 3 && average(effortNow) - average(effortWas) >= 1) {
    changes.push({ id: "effort", label: "Easier sets", text: `${round1(average(effortNow))} RIR, was ${round1(average(effortWas))}` });
  }
  if (longer) changes.push({ id: "gaps", label: "Longer between sessions", text: `${Math.round(gap.now)} days, was ${Math.round(gap.was)}` });
  return changes;
}

// The measure to follow: the kind most sessions have. A tie goes to the weight, then the reps.
export function measureOf(sessions) {
  const count = (id) => sessions.filter(({ best }) => best[id] !== null).length;
  if (count("help") > 0 && count("help") >= count("time")) return "help";
  const [weight, reps, time] = [count("weight"), count("reps"), count("time")];
  if (time > weight && time > reps) return "time";
  if (reps > weight) return "reps";
  return count("e1rm") * 2 >= weight ? "e1rm" : "weight";
}

// [{ at, value, score }] of the sessions that have the measure, oldest first. score: see scoreOf.
export const pointsOf = (sessions, measure) => sessions.filter(({ best }) => best[measure] !== null).map(({ at, best }) => ({ at, value: best[measure], score: scoreOf(measure, best) }));

// Every exercise with a session, for the list: [{ id, sessions (how many), last (ms), spark (values, oldest first) }].
export function buildExerciseList(sets, unit) {
  const byExercise = groupByExercise(sets);
  const list = [];
  for (const [id, own] of byExercise) {
    const sessions = sessionsFor(own, unit);
    if (sessions.length === 0) continue;
    const points = pointsOf(sessions, measureOf(sessions));
    list.push({ id, sessions: sessions.length, last: sessions.at(-1).at, spark: points.length < CHART_SESSIONS ? [] : points.slice(-SPARK_POINTS).map(({ value }) => value) });
  }
  return list;
}

export function groupByExercise(sets) {
  const groups = new Map();
  for (const set of sets) {
    const group = groups.get(set.exerciseId);
    if (group === undefined) groups.set(set.exerciseId, [set]);
    else group.push(set);
  }
  return groups;
}

// Whole local days between two moments, so that 11 PM yesterday is yesterday.
export function daysBetween(at, now) {
  const midnight = (ms) => { const date = new Date(ms); return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()); };
  return Math.max(0, Math.round((midnight(now) - midnight(at)) / DAY_MS));
}

export function agoText(at, now) {
  const days = daysBetween(at, now);
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 84) return `${Math.floor(days / 7)} weeks ago`;
  return days < 730 ? `${Math.floor(days / 30.44)} months ago` : `${Math.floor(days / 365.25)} years ago`;
}

// "Dec 22", with the year when it is not this one.
export function dayText(at, now) {
  const date = new Date(at);
  const year = date.getFullYear() === new Date(now).getFullYear() ? {} : { year: "numeric" };
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", ...year });
}

// "145 lb × 8", "8 reps" (bodyweight) or "1:15".
export const setText = (set, unit) => {
  if (isTimedSet(set)) return formatSetDuration(set.durationSeconds);
  const weight = known(set) ? weightIn(set, unit) : null;
  return weight === null || weight <= 0 ? formatCount(set.reps, "rep") : `${weight} ${unit}${isAssisted(set.exerciseId) ? " help" : ""} × ${set.reps}`;
};

// { text, detail, quiet, stalled }: quiet when there is nothing to point out; stalled only when the line says so, so that
// "What else changed" (stallChanges) never stands under another line. records: false for an exercise that holds none
// (keepsRecords): then no line is about a best.
export function insightOf(sessions, unit, now, records = true) {
  if (sessions.length === 0) return { text: "Not done yet.", detail: "Insights start once you have logged it.", quiet: true };
  const last = sessions.at(-1);
  if (daysBetween(last.at, now) >= GAP_DAYS) {
    return { text: `Last done ${agoText(last.at, now)}.`, detail: `${formatCount(last.work.length, "set")}, starting with ${setText(last.work[0], unit)}.`, quiet: true };
  }
  const measure = measureOf(sessions);
  const points = pointsOf(sessions, measure);
  const count = points.length;
  const few = { text: `${formatCount(sessions.length, "session")} so far.`, detail: `A trend needs ${CHANGE_SESSIONS}. ${CHANGE_SESSIONS - count} more to go.`, quiet: true };
  if (count < FEW_SESSIONS) return few;
  const ready = readyForMore(sessions, unit);
  if (ready !== null) {
    const { weight, reps, rir } = ready;
    const assisted = measure === "help";
    const detail = rir === null ? `At ${weight} ${unit} your reps per set went ${reps.join(", ")}.`
      : `At ${weight} ${unit} your RIR went ${rir.join(", ")} and your reps held.`;
    return { text: `You may be ready for ${assisted ? "less help" : "more weight"}.`, detail: assisted ? detail.replace(`${weight} ${unit}`, `${weight} ${unit} help`) : detail, quiet: false };
  }
  const values = points.map(({ value }) => value);
  const scores = points.map(({ score }) => score);
  const { words } = MEASURES[measure];
  if (measure === "help") return helpInsight(points, last, unit, now, records, few);
  const before = Math.max(...values.slice(0, -1));
  const newest = values.at(-1);
  if (records && newest > before && points.at(-1).at === last.at) {
    const said = measure === "e1rm" ? `${measureText(measure, newest, unit)} estimated 1RM` : `${measureText(measure, newest, unit)} in a set`;
    const by = measure === "time" ? formatSetDuration(newest - before) : measure === "reps" ? String(newest - before) : `${round1(newest - before)} ${unit}`;
    return { text: `New best: ${said}.`, detail: `${dayText(last.at, now)}, up ${by} from your old best.`, quiet: false };
  }
  if (records && isStalled(scores)) {
    const best = Math.max(...values);
    return { text: "No progress in your last 3 sessions.", detail: `Best ${words} is ${measureText(measure, best, unit)}, from ${dayText(points[values.indexOf(best)].at, now)}.`, quiet: false, stalled: true };
  }
  if (count < CHANGE_SESSIONS) return few;
  const recent = points.filter(({ at }) => at >= now - INSIGHT_DAYS * DAY_MS);
  const shown = recent.length >= CHANGE_SESSIONS ? recent : points;
  const percent = changePercent(shown.map(({ value }) => value));
  const way = direction(percent);
  const since = `since ${dayText(shown[0].at, now)}`;
  const across = `Across ${formatCount(shown.length, "session")}.`;
  if (way === "flat") return { text: "Holding steady.", detail: `Your ${words} has moved less than 3% ${since}.`, quiet: true };
  const capital = words[0].toUpperCase() + words.slice(1);
  return { text: `${capital} ${way} ${Math.round(Math.abs(percent))}% ${since}.`, detail: across, quiet: false };
}

// The insight from the session rules down, for an assisted machine: less help is progress. With no help at all there is
// nothing left to take away, so it is never called stalled there.
function helpInsight(points, last, unit, now, records, few) {
  const newest = points.at(-1);
  const top = points.reduce((best, point) => (point.score > best.score ? point : best));
  const before = points.slice(0, -1).reduce((best, point) => (point.score > best.score ? point : best));
  if (records && newest.score > before.score && newest.at === last.at) {
    const less = round1(before.value - newest.value);
    const said = measureText("help", newest.value, unit);
    const detail = less > 0 ? `${dayText(last.at, now)}, ${less} ${unit} less than your old best.` : `${dayText(last.at, now)}, more reps than before.`;
    return { text: `New best: ${said}.`, detail, quiet: false };
  }
  if (records && top.value > 0 && isStalled(points.map(({ score }) => score))) {
    return { text: "No progress in your last 3 sessions.", detail: `Your least help is ${top.value} ${unit}, from ${dayText(top.at, now)}.`, quiet: false, stalled: true };
  }
  if (points.length < CHANGE_SESSIONS) return few;
  const recent = points.filter(({ at }) => at >= now - INSIGHT_DAYS * DAY_MS);
  const shown = recent.length >= CHANGE_SESSIONS ? recent : points;
  const middle = (list) => list.map(({ value }) => value).sort((a, b) => a - b)[1];
  const [was, is] = [middle(shown.slice(0, 3)), middle(shown.slice(-3))];
  const since = `since ${dayText(shown[0].at, now)}`;
  if (Math.abs(was - is) <= was * (FLAT_PERCENT / 100)) return { text: "Holding steady.", detail: `The help you use has hardly changed ${since}.`, quiet: true };
  return { text: `You need ${round1(Math.abs(was - is))} ${unit} ${is < was ? "less" : "more"} help ${since.replace("since", "than on")}.`, detail: `Across ${formatCount(shown.length, "session")}.`, quiet: false };
}

const REP_RANGES = [["1 to 5 reps", 1, 5], ["6 to 12 reps", 6, 12], ["13 or more", 13, Infinity]];

// What the Charts pane shows of the last `days` days. charts: [{ id, label, kind: "line" or "bar", unit, points: [{ at,
// value }] }]; a chart without anything to draw is left out. The e1RM's points also have `effort` (effortBest) when
// enough sessions have one.
export function chartsOf(sessions, { unit, now, days }) {
  const measure = measureOf(sessions);
  const shown = sessions.filter(({ at }) => at >= now - days * DAY_MS);
  const work = shown.flatMap((session) => session.work);
  const charts = [{ id: measure, kind: "line" }, { id: "weight", kind: "line" }]
    .filter(({ id }, i, all) => all.findIndex((other) => other.id === id) === i)
    .map(({ id, kind }) => ({ id, kind, label: MEASURES[id].label, points: pointsOf(shown, id) }));
  const bars = (id, label, value) => ({ id, kind: "bar", label, points: shown.map((session) => ({ at: session.at, value: value(session) })) });
  if (charts[0].id === "e1rm") {
    const points = shown.filter(({ best }) => best.e1rm !== null).map((session) => ({ at: session.at, value: session.best.e1rm, effort: effortBest(session, unit) }));
    if (points.filter(({ effort }) => effort !== null).length >= CHART_SESSIONS) charts[0].points = points;
  }
  charts.push(bars("volume", "Volume", (session) => session.volume));
  if (measure === "reps") charts.push(bars("total-reps", "Total reps", (session) => session.work.reduce((sum, set) => sum + (set.reps ?? 0), 0)));
  if (measure === "time") charts.push(bars("total-time", "Total time", (session) => session.work.reduce((sum, set) => sum + (set.durationSeconds ?? 0), 0)));
  charts.push({ id: "drop", kind: "line", label: "Reps lost, first to last set", points: shown.map((session) => ({ at: session.at, value: dropOff(session, unit) })).filter(({ value }) => value !== null) });
  charts.push(bars("sets", "Working sets", (session) => session.work.length));

  const efforts = work.map((set) => set.rir).filter(Number.isInteger);
  const reps = work.filter((set) => !isTimedSet(set)).map((set) => set.reps);
  const weeks = shown.length === 0 ? 1 : Math.max(1, (now - shown[0].at) / (7 * DAY_MS));
  return {
    sessions: shown.length,
    perWeek: round1(shown.length / weeks),
    rir: efforts.length === 0 ? null : round1(efforts.reduce((sum, value) => sum + value, 0) / efforts.length),
    charts: charts.filter(({ points }) => points.length >= CHART_SESSIONS && points.some(({ value }) => value !== 0)),
    repRanges: reps.length === 0 ? [] : REP_RANGES.map(([label, from, to]) => ({ label, sets: reps.filter((count) => count >= from && count <= to).length })),
  };
}

export function chartValueText(id, value, unit) {
  if (id in MEASURES) return measureText(id, value, unit);
  if (id === "volume") return `${Math.round(value).toLocaleString("en-US")} ${unit}`;
  if (id === "drop") return value < 0 ? `${formatCount(-value, "rep")} gained` : formatCount(value, "rep");
  if (id === "total-time") return formatSetDuration(value);
  return formatCount(value, id === "sets" ? "set" : "rep");
}

// This exercise's part of the working sets that train its first main muscle directly, over the last SHARE_DAYS days:
// { muscle, percent (null when there are none) }, or null without a main muscle. sets: of every exercise.
export function shareOf(sets, exercise, exercises, now) {
  const muscle = exercise.primaryMuscles?.[0];
  if (muscle === undefined) return null;
  const trains = new Set(exercises.filter((other) => other.primaryMuscles.includes(muscle)).map(({ id }) => id));
  let all = 0;
  let own = 0;
  for (const set of sets) {
    if (!trains.has(set.exerciseId) || !isWorkSet(set)) continue;
    const at = Date.parse(set.completedAt);
    if (at < now - SHARE_DAYS * DAY_MS || at > now) continue;
    all += 1;
    if (set.exerciseId === exercise.id) own += 1;
  }
  return { muscle, percent: all === 0 ? null : Math.round((own / all) * 100) };
}

// What the Records pane shows. sets: this exercise's.
//   bests       [{ label, text, at }]
//   byReps      [{ reps, weight, at }], fewest reps first: the heaviest weight lifted for exactly that many (assisted: the
//               least help)
//   milestones  [{ at, value }] of the followed measure, newest first: every time the best was beaten
//   prSets      ids of the sets that were a record when done, as History marks them (volume never marks)
export function recordsOf(sets, sessions, unit) {
  const measure = measureOf(sessions);
  const { history } = prHistory(sets, unit);
  const latest = Object.fromEntries(history.map((entry) => [entry.type, entry]));
  const lifted = (entry) => setText({ ...entry }, unit);
  const bests = [];
  const add = (label, text, at) => bests.push({ label, text, at });
  if (latest.assist) add("Least help", latest.assist.value === 0 ? formatCount(latest.assist.reps, "rep") + ", no help" : lifted(latest.assist), Date.parse(latest.assist.completedAt));
  if (latest.e1rm) add("Estimated 1RM", `${latest.e1rm.value} ${unit}`, Date.parse(latest.e1rm.completedAt));
  if (latest.weight) add("Heaviest weight", lifted(latest.weight), Date.parse(latest.weight.completedAt));
  if (latest.volume) add("Most volume in one set", lifted(latest.volume), Date.parse(latest.volume.completedAt));
  const heaviest = sessions.reduce((best, session) => (session.volume > (best?.volume ?? 0) ? session : best), null);
  if (heaviest !== null) add("Most volume in one session", chartValueText("volume", heaviest.volume, unit), heaviest.at);
  if (latest.reps) add("Most reps, bodyweight", formatCount(latest.reps.value, "rep"), Date.parse(latest.reps.completedAt));
  const longest = sessions.reduce((best, session) => ((session.best.time ?? 0) > (best?.best.time ?? 0) ? session : best), null);
  if (longest !== null) add("Longest set", formatSetDuration(longest.best.time), longest.at);

  const byReps = new Map();
  for (const session of sessions) {
    for (const set of session.work) {
      const weight = isTimedSet(set) || !known(set) ? null : weightIn(set, unit);
      const assisted = isAssisted(set.exerciseId);
      if (weight === null || weight < 0 || (weight === 0 && !assisted) || !Number.isInteger(set.reps)) continue;
      const held = byReps.get(set.reps)?.weight;
      if (held === undefined || (assisted ? weight < held : weight > held)) byReps.set(set.reps, { reps: set.reps, weight, at: Date.parse(set.completedAt) });
    }
  }
  const milestones = [];
  for (const point of pointsOf(sessions, measure)) if (milestones.length === 0 || point.score > milestones[0].score) milestones.unshift(point);
  return {
    measure, bests, milestones,
    byReps: [...byReps.values()].sort((a, b) => a.reps - b.reps),
    prSets: new Set([...history, ...timeHistory(sets)].filter(({ type }) => type !== "volume").map(({ setId }) => setId)),
  };
}
