// Planned ("unchecked") sets. Pure: no DOM, no storage.
//
// A planned set is a row the user has added but not checked yet. Planned rows
// are NOT sets: they live in meta (see store.js), never in the sets store, so
// history, counts, exports and imports cannot see them. Checking a row creates
// a real set with the same id; unchecking deletes that set and makes the row
// again.
//
// plan = { exercises: [exerciseId, ...], rows: [row, ...], rev, name?, note?, notes?, supersets? }
//   note       optional: the note of a workout not yet started; moved and kept exactly as name is.
//   notes      optional: { exerciseId: text }, the notes of exercises in the plan that have no checked set (no
//              entry to hold them). checkSet moves one onto the entry; unchecking the last set brings it back.
//   supersets  optional: { exerciseId: group id }, the superset (superset.js) of exercises in the plan that have no
//              checked set. It moves to the entry (supersetGroup) and back exactly as notes does.
//   supersetRests  optional: { group id: seconds }, the rest after a round where it was chosen; otherwise it is the
//              longest usual rest among the superset's exercises.
//   name       optional: the name of a workout not yet started (checkSet moves it onto the workout). Kept
//              only while the plan has exercises; absent when unset, never null or "".
//   exercises  the exercises of the session, in the order shown
//   rev        a revision number, raised by every write to the session (see store.js:
//              a write made from an older revision is refused)
//   row        { id, exerciseId, order, reps, weight, unit, restSeconds, isWarmup, rir?, time? }
//              reps and weight are the TEXT typed so far (blank allowed);
//              they are parsed strictly only when the row is checked.
//              rir is optional: a whole number 0 to RIR_MAX, kept when a set with one is unchecked and given back
//              to the set when the row is checked again. Absent when unset; a damaged value is dropped.
//              time is there only on a row that is logged as a time: the seconds typed so far, as TEXT, "" for none.
//              Such a row has no reps (reps is "") and checking it makes a timed set.
//
// A ghost is what an unchecked row would be checked with when a field is left
// blank: shown in the field, never stored (see ghostFor). Checking takes it.

import { WEIGHT_UNITS, RIR_MAX, convertWeight, workoutNameFromText, noteFromText } from "./model.js";
import { supersetGroups } from "./superset.js";
import { DEFAULT_REST_SECONDS, MAX_REST_SECONDS, setPhase, remainingSeconds, fractionRemaining } from "./rest-timer.js";

const UNKNOWN_EXERCISE = "Unknown exercise";

export const emptyPlan = () => ({ exercises: [], rows: [], rev: 0 });

// The same plan with the next revision number: what every session write stores.
export const bumpPlan = (plan) => ({ ...plan, rev: plan.rev + 1 });

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isText = (value) => typeof value === "string" && value !== "";

// `next` with `plan`'s pending name, notes and supersets, only while `next` has exercises, so none can outlive its plan.
// An exercise's note and superset go with the exercise.
function keepName(plan, next) {
  if (next.exercises.length === 0) return next;
  const kept = (byId = {}) => Object.fromEntries(Object.entries(byId).filter(([id]) => next.exercises.includes(id)));
  const [notes, supersets] = [kept(plan.notes), kept(plan.supersets)];
  return {
    ...next,
    ...(plan.name === undefined ? {} : { name: plan.name }),
    ...(plan.note === undefined ? {} : { note: plan.note }),
    ...(Object.keys(notes).length === 0 ? {} : { notes }),
    ...(Object.keys(supersets).length === 0 ? {} : { supersets }),
    ...(plan.supersetRests === undefined ? {} : { supersetRests: plan.supersetRests }),
  };
}
export const withoutName = ({ name, ...plan }) => plan;

// A damaged stored note is dropped, like a damaged name.
function cleanNote(value) {
  try { return noteFromText(value) || undefined; } catch { return undefined; }
}

// The pending workout note; "" removes it.
export function setPlanNote(plan, text) {
  const { note, ...rest } = plan;
  return text === "" ? rest : { ...rest, note: text };
}

// The pending note of one exercise; "" removes it.
export function setPlanExerciseNote(plan, exerciseId, text) {
  const { notes: old, ...rest } = plan;
  const { [exerciseId]: _, ...notes } = old ?? {};
  if (text !== "") notes[exerciseId] = text;
  return Object.keys(notes).length === 0 ? rest : { ...rest, notes };
}

// The pending superset of one exercise; null removes it.
export function setPlanSuperset(plan, exerciseId, group) {
  const { supersets: old, ...rest } = plan;
  const { [exerciseId]: _, ...supersets } = old ?? {};
  if (group !== null) supersets[exerciseId] = group;
  return Object.keys(supersets).length === 0 ? rest : { ...rest, supersets };
}

// A damaged stored name is dropped by the requireName rule, never thrown on.
function cleanName(value) {
  try { return workoutNameFromText(value); } catch { return undefined; }
}

function cleanRow(row) {
  if (!isObject(row) || !isText(row.id) || !isText(row.exerciseId)) return null;
  if (!Number.isInteger(row.order) || row.order < 0 || !WEIGHT_UNITS.includes(row.unit)) return null;
  const rest = Number.isInteger(row.restSeconds) && row.restSeconds >= 0 ? row.restSeconds : null;
  const time = typeof row.time === "string" ? row.time : Number.isInteger(row.time) ? String(row.time) : undefined;
  return {
    id: row.id,
    exerciseId: row.exerciseId,
    order: row.order,
    reps: time !== undefined ? "" : typeof row.reps === "string" ? row.reps : row.reps == null ? "" : String(row.reps),
    weight: typeof row.weight === "string" ? row.weight : row.weight == null ? "" : String(row.weight),
    unit: row.unit,
    restSeconds: rest,
    isWarmup: row.isWarmup === true,
    ...(Number.isInteger(row.rir) && row.rir >= 0 && row.rir <= RIR_MAX && time === undefined ? { rir: row.rir } : {}),
    ...(time === undefined ? {} : { time }),
  };
}

// The plan as read from storage. Anything malformed is dropped, never thrown on:
// a damaged plan must not keep the Log tab from opening.
export function normalizePlan(value) {
  if (!isObject(value)) return emptyPlan();
  const rows = [];
  const seen = new Set();
  for (const candidate of Array.isArray(value.rows) ? value.rows : []) {
    const row = cleanRow(candidate);
    if (row !== null && !seen.has(row.id)) {
      seen.add(row.id);
      rows.push(row);
    }
  }
  const exercises = [];
  for (const id of [...(Array.isArray(value.exercises) ? value.exercises : []), ...rows.map((row) => row.exerciseId)]) {
    if (isText(id) && !exercises.includes(id)) exercises.push(id);
  }
  const rev = Number.isInteger(value.rev) && value.rev >= 0 ? value.rev : 0;
  const notes = isObject(value.notes)
    ? Object.fromEntries(Object.entries(value.notes).map(([id, text]) => [id, cleanNote(text)]).filter(([, text]) => text !== undefined))
    : {};
  const supersets = isObject(value.supersets) ? Object.fromEntries(Object.entries(value.supersets).filter(([, group]) => isText(group))) : {};
  const rests = isObject(value.supersetRests)
    ? Object.entries(value.supersetRests).filter(([, seconds]) => Number.isInteger(seconds) && seconds >= 0 && seconds <= MAX_REST_SECONDS) : [];
  const supersetRests = rests.length === 0 ? undefined : Object.fromEntries(rests);
  return keepName({ name: cleanName(value.name), note: cleanNote(value.note), notes, supersets, supersetRests }, { exercises, rows, rev });
}

export function addRow(plan, row) {
  const clean = cleanRow(row);
  if (clean === null) throw new Error("not a valid planned set");
  if (plan.rows.some((existing) => existing.id === clean.id)) throw new Error("a planned set with this id already exists");
  return keepName(plan, {
    exercises: plan.exercises.includes(clean.exerciseId) ? plan.exercises : [...plan.exercises, clean.exerciseId],
    rows: [...plan.rows, clean],
    rev: plan.rev,
  });
}

// Only the fields a user can edit while a row is unchecked. `timed` turns it into a row logged as a time (true) or as
// reps (false); the number typed for the other goes. Reps for a timed row, or a time for one with reps (typed just before
// it was turned), are left out.
export function updateRow(plan, id, patch) {
  if (!plan.rows.some((row) => row.id === id)) throw new Error("That set is not planned (it may already be checked)");
  const rows = plan.rows.map((row) => {
    if (row.id !== id) return row;
    const next = { ...row };
    if ("timed" in patch && patch.timed !== isTimedRow(row)) {
      delete next.rir;
      delete next.time;
      next.reps = "";
      if (patch.timed) next.time = "";
    }
    if ("reps" in patch && !isTimedRow(next)) next.reps = String(patch.reps ?? "");
    if ("time" in patch && isTimedRow(next)) next.time = String(patch.time ?? "");
    if ("weight" in patch) next.weight = String(patch.weight ?? "");
    if ("unit" in patch) {
      if (!WEIGHT_UNITS.includes(patch.unit)) throw new Error('unit must be "kg" or "lb"');
      next.unit = patch.unit;
    }
    if ("restSeconds" in patch) next.restSeconds = patch.restSeconds;
    if ("isWarmup" in patch) next.isWarmup = patch.isWarmup === true;
    return next;
  });
  return { ...plan, rows };
}

// Removes a row. The exercise stays in the plan only if it still has a planned
// row or is in `loggedExerciseIds` (it has sets in the workout).
export function removeRow(plan, id, loggedExerciseIds = []) {
  const rows = plan.rows.filter((row) => row.id !== id);
  const keep = new Set([...rows.map((row) => row.exerciseId), ...loggedExerciseIds]);
  return keepName(plan, { exercises: plan.exercises.filter((exerciseId) => keep.has(exerciseId)), rows, rev: plan.rev });
}

// Drops one exercise and all its planned rows (Delete exercise). The pending name goes if nothing is left.
export function removeExerciseFromPlan(plan, exerciseId) {
  return keepName(plan, {
    exercises: plan.exercises.filter((id) => id !== exerciseId),
    rows: plan.rows.filter((row) => row.exerciseId !== exerciseId),
    rev: plan.rev,
  });
}

// Drops planned rows (and exercises) whose exercise no longer exists, for example
// after a backup was imported that does not contain it. An exercise that has
// logged sets stays in the list. Returns the same plan object when nothing changed.
export function pruneOrphans(plan, existingExerciseIds, loggedExerciseIds = []) {
  const exists = (id) => existingExerciseIds.has(id);
  const rows = plan.rows.filter((row) => exists(row.exerciseId));
  const keep = new Set([...rows.map((row) => row.exerciseId), ...loggedExerciseIds]);
  const exercises = plan.exercises.filter((id) => exists(id) || keep.has(id));
  const unchanged = rows.length === plan.rows.length && exercises.length === plan.exercises.length;
  return unchanged ? plan : keepName(plan, { exercises, rows, rev: plan.rev });
}

// The next order number for an exercise: after every logged set and planned row.
export function nextOrder(plan, exerciseId, loggedSets) {
  const orders = [
    ...plan.rows.filter((row) => row.exerciseId === exerciseId).map((row) => row.order),
    ...loggedSets.map((set) => set.order),
  ];
  return orders.length === 0 ? 0 : Math.max(...orders) + 1;
}

// A set's rest is its own, else the exercise's default, else 3:00. A stored set with
// no rest (saved before this existed) is only DISPLAYED with the fallback; it is
// never rewritten.
function loggedRow(set, fallback) {
  return {
    kind: "logged",
    id: set.id,
    order: set.order,
    reps: set.reps,
    weight: set.weightValue,
    unit: set.weightUnit,
    isWarmup: set.isWarmup,
    restSeconds: set.restSeconds ?? fallback,
    ...(set.durationSeconds === undefined ? {} : { durationSeconds: set.durationSeconds }), // a timed set shows its time
    ...(set.rir === undefined ? {} : { rir: set.rir }), // shown beside the reps, and offered in the set's edit form
    ...(set.rpe === undefined ? {} : { rpe: set.rpe }), // an imported effort, shown only when there is no RIR
  };
}

// Is it logged as a time? A checked set as the Log tab shows it, or a planned row.
export const isTimedRow = (row) => (row.kind === "logged" ? row.reps === undefined && row.durationSeconds !== undefined : row.time !== undefined);

// A set (or row) without the flag is a working set: only isWarmup === true makes a warm-up.
export const isWarmupSet = (set) => set != null && set.isWarmup === true;

// How many of the sets are working sets (warm-ups never count in a set count).
export const workingSetCount = (sets) => sets.filter((set) => !isWarmupSet(set)).length;

// Each set's number among the working sets, in the order given: 1, 2, 3 ..., and null for a warm-up,
// which never takes a number (W, 1, 2, 3).
export function setNumbers(sets) {
  let next = 1;
  return sets.map((set) => (isWarmupSet(set) ? null : next++));
}

// The heaviest set of a list (one exercise in one workout), as ghost text { reps, weight, unit },
// or null if it has none. Warm-ups never count. Weights are compared in kg, so 100 kg beats
// 220 lb; equal weights go to more reps, then to the earlier set (lower order). The weight
// stays in the number and unit it was entered in: it is never converted here. A set without reps (a timed set)
// is skipped, so it never suggests a rep count.
export function heaviestSet(sets) {
  let best = null;
  let bestKg = 0;
  for (const set of sets) {
    if (isWarmupSet(set) || set.reps === undefined) continue;
    const kg = convertWeight(set.weightValue, set.weightUnit, "kg");
    const better = best === null || kg > bestKg
      || (kg === bestKg && (set.reps > best.reps || (set.reps === best.reps && set.order < best.order)));
    if (better) {
      best = set;
      bestKg = kg;
    }
  }
  return best === null ? null : { reps: String(best.reps), weight: String(best.weightValue), unit: best.weightUnit };
}

// The same for a timed set: the heaviest set without reps, equal weights go to the longer one, then to the earlier.
// { reps: "", time, weight, unit }, or null.
export function heaviestTimedSet(sets) {
  const kg = (set) => convertWeight(set.weightValue, set.weightUnit, "kg");
  const timed = sets.filter((set) => !isWarmupSet(set) && set.reps === undefined && set.durationSeconds !== undefined);
  if (timed.length === 0) return null;
  const best = timed.reduce((a, b) => ((kg(b) - kg(a) || b.durationSeconds - a.durationSeconds || a.order - b.order) > 0 ? b : a));
  return { reps: "", time: String(best.durationSeconds), weight: String(best.weightValue), unit: best.weightUnit };
}

const isBlank = (text) => text.trim() === "";

// What a row stands for, as text: a logged set's numbers; for an unchecked row, what
// is typed in each field, else that field's ghost, else blank.
function filledIn(row, ghost) {
  // A timed set gives its time only to a timed row, and no reps to any (see ghostFor).
  if (row.kind === "logged") return { reps: row.reps === undefined ? "" : String(row.reps), time: isTimedRow(row) ? String(row.durationSeconds) : "", weight: String(row.weight), unit: row.unit };
  return {
    reps: isBlank(row.reps) ? (ghost === null ? "" : ghost.reps) : row.reps.trim(),
    time: isBlank(row.time ?? "") ? ghost?.time ?? "" : row.time.trim(),
    weight: isBlank(row.weight) ? (ghost === null ? "" : ghost.weight) : row.weight.trim(),
    unit: isBlank(row.weight) && ghost !== null ? ghost.unit : row.unit,
  };
}

// The ghost of rows[index] (one exercise's rows, in order): { reps, weight, unit } or null.
// Only an unchecked row has one, and only in a field left blank. It copies the row
// directly above (field by field: what is typed there, else that row's own ghost); the
// first row copies lastBest, the heaviest set of the exercise's last session (or null).
// A row above with a weight but no reps gives a ghost with the weight only.
// A row logged as a time has the ghost { reps: "", time, weight, unit }: it copies a time, never reps, and a row with reps
// never copies a time. So a row of the other kind above gives its weight only.
// unit is the unit the ghost's weight was entered in; showing it in another unit is the
// screen's business, and checking stores this number in this unit.
export function ghostFor(rows, index, lastBest = null) {
  const row = rows[index];
  if (row === undefined || row.kind === "logged") return null;
  // A working row copies the nearest working row above it, never a warm-up; a warm-up copies the row above.
  let above = index - 1;
  if (!isWarmupSet(row)) while (above >= 0 && isWarmupSet(rows[above])) above -= 1;
  const source = above < 0 ? lastBest : filledIn(rows[above], ghostFor(rows, above, lastBest));
  if (source === null) return null;
  const weight = isBlank(row.weight) ? source.weight : "";
  if (isTimedRow(row)) {
    const time = isBlank(row.time) ? source.time ?? "" : "";
    return time === "" && weight === "" ? null : { reps: "", time, weight, unit: source.unit };
  }
  const reps = isBlank(row.reps) ? source.reps : "";
  return reps === "" && weight === "" ? null : { reps, weight, unit: source.unit };
}

// Is the ghost the same one? Compares the stored form (number text and unit), never what is shown.
export const sameGhost = (a, b) => (a === null || b === null
  ? a === b
  : a.reps === b.reps && (a.time ?? "") === (b.time ?? "") && a.weight === b.weight && a.unit === b.unit);

function plannedRow(row, fallback) {
  return { kind: "planned", ...row, restSeconds: row.restSeconds ?? fallback };
}

// The exercises of the session in the order the Log tab shows them: an exercise that has an entry but is not
// in plan.exercises (a workout started without a plan, or a plan that was cleared) comes first, in its entry
// order; then plan.exercises in its own order.
export function displayedExerciseIds(entries, plan) {
  const loggedFirst = [...entries].sort((a, b) => a.order - b.order).map((entry) => entry.exerciseId);
  return [...loggedFirst.filter((id) => !plan.exercises.includes(id)), ...plan.exercises];
}

// Map exerciseId -> group id, for the exercises of `ids` (as shown) that are in a superset.
export function supersetsShown(ids, entries, plan) {
  const ofEntry = new Map(entries.map((entry) => [entry.exerciseId, entry.supersetGroup]));
  return supersetGroups(ids, (id) => (ofEntry.has(id) ? ofEntry.get(id) : plan.supersets?.[id]));
}

// The entries with their order set to their exercise's place in `ids` (displayedExerciseIds, or the list after
// a move), counted from 0 over the exercises that have an entry. ONLY `order` changes: every other field of
// every entry, and the entries themselves, stay exactly as they are. Callers pass the entries of the CURRENT
// workout only.
export function orderEntriesLike(entries, ids) {
  const withEntry = ids.filter((id) => entries.some((entry) => entry.exerciseId === id));
  return entries.map((entry) => ({ ...entry, order: withEntry.indexOf(entry.exerciseId) }));
}

// Moves the item at index `from` one place to `to` (adjacent) in a list of ids. A new array.
export function swapped(list, from, to) {
  const next = [...list];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

// The new `order` of each row of ONE exercise when rows[from] and rows[to] (adjacent, rows in displayed order)
// trade places: Map id -> order. When the orders are all different, the rows take the same values in the new
// sequence (a pure reordering of values that exist; for adjacent rows, a swap). If two rows share an order
// (it should not happen), the rows are numbered 0.. in the new sequence so that the move still takes effect.
export function reorderedRowOrders(rows, from, to) {
  const distinct = new Set(rows.map((row) => row.order)).size === rows.length;
  const values = distinct ? rows.map((row) => row.order) : rows.map((_, index) => index);
  return new Map(swapped(rows.map((row) => row.id), from, to).map((id, index) => [id, values[index]]));
}

// The new `order` of each row of ONE exercise when its rows are put in the sequence `ids` (every row once): the same
// values in the new sequence, or 0.. when two rows share an order, as in reorderedRowOrders.
export function rowOrdersFor(rows, ids) {
  const values = rows.map((row) => row.order).sort((a, b) => a - b);
  const distinct = new Set(values).size === values.length;
  return new Map(ids.map((id, index) => [id, distinct ? values[index] : index]));
}

// The plan with the given planned rows' `order` replaced (id -> order). Nothing else changes.
export function applyRowOrders(plan, orders) {
  return { ...plan, rows: plan.rows.map((row) => (orders.has(row.id) ? { ...row, order: orders.get(row.id) } : row)) };
}

// What the Log tab shows: one block per exercise, each with its rows in order
// and, for every row that has a timer line, its phase, the seconds to show and
// the fraction of the pie. Warm-up rows have no timer line (hasTimer false).
//   defaults  exerciseId -> that exercise's defaultRestSeconds (null or missing = 3:00)
//   lastBest  exerciseId -> the heaviest set of its last session (heaviestSet or heaviestTimedSet), for the first row's ghost
// Every row has a ghost (see ghostFor): null for logged rows. A block in a superset has superset, its group id, and
// roundRest, the seconds of rest after a round.
export function buildExerciseBlocks({ entries, sets, plan, names, timer, nowMs, defaults = new Map(), lastBest = new Map() }) {
  const entryOf = new Map(entries.map((entry) => [entry.exerciseId, entry]));
  const ids = displayedExerciseIds(entries, plan);
  const supersets = supersetsShown(ids, entries, plan);
  const usualRest = (id) => defaults.get(id) ?? DEFAULT_REST_SECONDS;
  const roundRest = (group) => plan.supersetRests?.[group] ?? Math.max(...ids.filter((id) => supersets.get(id) === group).map(usualRest));

  return ids.map((exerciseId) => {
    const entry = entryOf.get(exerciseId) ?? null;
    const fallback = usualRest(exerciseId);
    const group = supersets.get(exerciseId);
    const logged = entry === null ? [] : sets.filter((set) => set.entryId === entry.id).map((set) => loggedRow(set, fallback));
    const planned = plan.rows.filter((row) => row.exerciseId === exerciseId).map((row) => plannedRow(row, fallback));
    const ordered = [...logged, ...planned]
      .sort((a, b) => a.order - b.order || (a.kind === b.kind ? 0 : a.kind === "logged" ? -1 : 1));
    const numbers = setNumbers(ordered);
    const rows = ordered
      .map((row, index) => {
        const phase = setPhase({ logged: row.kind === "logged", setId: row.id, timer, nowMs });
        // A warm-up has no timer line, unless a timer is running on it (a set marked as a warm-up after it was checked).
        const hasTimer = !row.isWarmup || phase === "resting";
        let seconds = 0;
        let fraction = 0;
        if (phase === "template") {
          seconds = row.restSeconds;
          fraction = 1;
        } else if (phase === "resting") {
          seconds = remainingSeconds(timer, nowMs);
          fraction = fractionRemaining(timer, nowMs);
        }
        const ghost = ghostFor(ordered, index, lastBest.get(exerciseId) ?? null);
        return { ...row, number: numbers[index], phase, hasTimer, seconds, fraction, ghost };
      });
    const note = (entry === null ? plan.notes?.[exerciseId] : entry.notes) || undefined;
    return {
      ...(note === undefined ? {} : { note }),
      ...(group === undefined ? {} : { superset: group, roundRest: roundRest(group) }),
      exerciseId,
      exerciseName: names.get(exerciseId) ?? UNKNOWN_EXERCISE,
      entryId: entry === null ? null : entry.id,
      defaultRestSeconds: fallback,
      rows,
    };
  });
}
