// What the Strong import screen shows and keeps: one row per Strong name with its choice, the mapping for buildStrongPlan,
// and the facts at the top. No DOM, no storage, no network. The screen draws it (src/ui/strong-view.js).
//
// A row starts on the matched exercise when the name leaves no doubt (`sure`), on the best guess when it leaves something
// open (STRONG_LIKELY), and otherwise on an exercise of the user's own with the Strong name. The last two ask for a look.

import { nameKey } from "../domain/exercise-names.js";
import { strongExerciseId } from "./strong.js";
import { matchStrongNames, strongNameCounts } from "./strong-match.js";
import { STRONG_LIKELY } from "./strong-aliases.js";

export const CUSTOM = Object.freeze({ kind: "custom" });
export const SKIP = Object.freeze({ kind: "skip" });
export const existing = (exerciseId) => ({ kind: "existing", exerciseId });

// The equipment in a name's ending, as in "Squat (Barbell)". Others have no tag of their own.
const ENDINGS = Object.freeze({
  barbell: "barbell", dumbbell: "dumbbell", cable: "cable", machine: "machine", "plate loaded": "machine",
  "smith machine": "smith_machine", kettlebell: "kettlebell", band: "resistance_band", bodyweight: "bodyweight",
});
export function equipmentOf(name) {
  const tag = ENDINGS[/\(([^()]+)\)$/.exec(name)?.[1].trim().toLowerCase()];
  return tag === undefined ? [] : [tag];
}

// parsed: parseStrongCsv's result; exercises: the stored ones. -> rows, the most used first:
//   { key, name, sets, workouts, sure, seen, asked, options: [exercises], canOwn, choice, muscles }
//   choice   existing(id) | CUSTOM | SKIP | null (nothing fits: the user must choose)
//   seen     the user has made its choice; asked: it had none to start with, so the screen lists it first
//   canOwn   false when a stored exercise already has the name, so a new one cannot
//   muscles  the primary muscles of an own exercise; empty until the user picks some when there is no suggestion
export async function reviewRows(parsed, exercises) {
  const taken = new Set(exercises.map((exercise) => nameKey(exercise.name)));
  const stored = new Set(exercises.map((exercise) => exercise.id));
  const rows = [];
  for (const match of matchStrongNames(strongNameCounts(parsed.workouts), exercises)) {
    const key = nameKey(match.name);
    const alias = match.suggestions[0]?.alias === true;
    const canOwn = !taken.has(key) || stored.has(await strongExerciseId(key)); // an own one from an earlier import is used again
    const best = match.target ?? (alias ? match.suggestions[0].exercise : null);
    const row = {
      key, name: match.name, sets: match.sets, workouts: match.workouts, seen: false, canOwn,
      sure: match.status === "auto" || (alias && !STRONG_LIKELY.has(key)),
      options: match.target !== null ? [match.target] : match.suggestions.map(({ exercise }) => exercise),
      choice: best !== null ? existing(best.id) : canOwn ? CUSTOM : null,
      muscles: [...(match.target?.primaryMuscles ?? match.muscles.ids)],
    };
    rows.push({ ...row, asked: needsChoice(row) });
  }
  return rows.sort((a, b) => b.sets - a.sets);
}

export const needsChoice = (row) => row.choice === null || (row.choice.kind === "custom" && row.muscles.length === 0);

// The rows as buildStrongPlan's mapping. With `draft` a row that still needs something gets a
// stand-in, only so that the numbers can be shown before everything is chosen; without it buildStrongPlan refuses the row.
export function mappingOf(rows, { draft = false } = {}) {
  return new Map(rows.flatMap((row) => {
    if (needsChoice(row) && draft) return [[row.key, row.canOwn ? { ...CUSTOM, primaryMuscles: ["chest"] } : SKIP]];
    if (row.choice === null) return [];
    return [[row.key, row.choice.kind === "custom" ? { ...CUSTOM, primaryMuscles: row.muscles, equipmentTags: equipmentOf(row.name) } : row.choice]];
  }));
}

// A choice whose exercise is gone (deleted or hidden while the screen was open) has to be made again.
export function dropMissing(rows, exercises) {
  const usable = new Set(exercises.filter((exercise) => exercise.retired !== true).map((exercise) => exercise.id));
  for (const row of rows) {
    row.options = row.options.filter((exercise) => usable.has(exercise.id));
    if (row.choice?.kind === "existing" && !usable.has(row.choice.exerciseId)) Object.assign(row, { choice: null, sure: false });
  }
}

// The heaviest working set of the lift most likely to be known by heart, to check lb or kg against: the barbell exercise
// with the most sets, or any exercise when there is none. -> { key, weight } or null.
export function heaviestLift(parsed, rows) {
  const best = new Map();
  for (const workout of parsed.workouts) {
    for (const row of workout.rows) {
      const key = nameKey(row.exercise);
      if (row.weight > 0 && row.reps > 0 && row.marker !== "W") best.set(key, Math.max(best.get(key) ?? 0, row.weight));
    }
  }
  const lifted = rows.filter((row) => best.has(row.key));
  const lift = lifted.find((row) => /barbell/i.test(row.name)) ?? lifted[0];
  return lift === undefined ? null : { key: lift.key, weight: best.get(lift.key) };
}

// The first and last start in the file, as Dates; null when no workout has one.
export function dateRange(parsed) {
  const starts = parsed.workouts.map((workout) => workout.startedAt).filter((start) => start !== null).sort((a, b) => a - b);
  return starts.length === 0 ? null : { first: starts[0], last: starts.at(-1) };
}
