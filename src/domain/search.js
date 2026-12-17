// Exercise search. Pure functions, no DOM and no storage.
//
// How a name is compared: both the query and every name are turned into words the same way (searchWords): lower
// case, no punctuation, plurals cut, one spelling for pairs people write either way (pull-up, pull up, pullup) and
// gym shorthand written out (db, bb, rdl). A query word matches a word that STARTS with it, so typing narrows as you go.

import { formatLabel } from "./format.js";
import { COMMON_EXERCISES } from "./common-exercises.js";

// Pairs written as one word, with a hyphen or with a space. They are joined, in the query and in the names.
const PAIRS = new Set(["pull up", "push up", "chin up", "sit up", "step up", "muscle up", "pull down", "push down", "press down",
  "pull over", "kick back", "dead lift", "skull crusher", "t bar", "v bar", "ez bar", "cross over", "roll out", "face pull", "pec deck"]);
// Shorthand, and words with two usual forms, written out as the words the names use.
const WORDS = new Map(Object.entries({
  db: "dumbbell", dbs: "dumbbell", bb: "barbell", kb: "kettlebell", bw: "bodyweight", rdl: "romanian deadlift", sldl: "stiff leg deadlift",
  ohp: "overhead press", bss: "bulgarian split squat", single: "one", unilateral: "one", 1: "one", flye: "fly", flies: "fly", flyes: "fly",
  calves: "calf", rope: "rope", supinated: "underhand", pronated: "overhand", trx: "suspended",
}));
// What people call a muscle group, next to its label. Only used for the lowest kinds of match.
const MUSCLE_WORDS = {
  front_delts: "shoulder", side_delts: "shoulder", rear_delts: "shoulder", lats: "back", upper_back: "back", lower_back: "back", traps: "back",
  quads: "leg thigh", hamstrings: "leg thigh", glutes: "leg butt", calves: "leg", adductors: "leg thigh", abductors: "leg hip",
  biceps: "arm", triceps: "arm", forearms: "arm", abs: "core stomach", obliques: "core", chest: "pec",
};

// "Triceps" and "tricep", "crunches" and "crunch", "presses" and "press" become the same word.
function singular(word) {
  if (word.length < 4 || word.endsWith("ss")) return word;
  if (/(ch|sh|ss)es$/.test(word)) return word.slice(0, -2);
  return word.endsWith("s") ? word.slice(0, -1) : word;
}

export function searchWords(text) {
  const raw = String(text).toLowerCase().replace(/['’]/g, "").split(/[^a-z0-9]+/).filter(Boolean);
  const out = [];
  for (let i = 0; i < raw.length; i += 1) {
    const pair = i + 1 < raw.length ? `${raw[i]} ${raw[i + 1].replace(/s$/, "")}` : "";
    if (PAIRS.has(pair)) {
      out.push(pair.replace(" ", ""));
      i += 1;
    } else {
      for (const word of (WORDS.get(raw[i]) ?? raw[i]).split(" ")) out.push(singular(word));
    }
  }
  return out;
}

// The words a name can be found by: its words, and the halves of joined pairs, so "pull u" still finds the pull-up.
const findable = (text) => [...new Set([...searchWords(text), ...String(text).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)])];

const hasAll = (wanted, words) => wanted.every((word) => words.some((other) => other.startsWith(word)));
const sameWords = (a, b) => a.length === b.length && a.every((word, i) => word === b[i]);

// A word at most one slip away (a letter wrong, missing, extra, or two swapped) from the start of another. Only for
// words of 5 letters or more, and only used when nothing matched as typed.
function nearly(word, other) {
  if (word.length < 5) return other.startsWith(word);
  const close = (a, b) => {
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i += 1;
    const [x, y] = [a.slice(i), b.slice(i)];
    return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
  };
  return [-1, 0, 1].some((extra) => close(word, other.slice(0, word.length + extra)));
}

// Each exercise's words, kept between searches (about 1,500 exercises are compared on every key press).
const prepared = new Map(); // id -> { record, name, info, names, all }
function wordsOf(exercise, info) {
  const known = prepared.get(exercise.id);
  if (known?.record === exercise && known.info === info) return known; // the very same record: nothing to compare
  if (known?.name === exercise.name && known.info === info && known.exercise === JSON.stringify([exercise.primaryMuscles, exercise.secondaryMuscles, exercise.equipmentTags])) {
    known.record = exercise;
    return known;
  }
  const muscles = (ids) => ids.flatMap((id) => searchWords(`${formatLabel(id)} ${MUSCLE_WORDS[id] ?? ""}`));
  const gear = exercise.equipmentTags.flatMap((id) => searchWords(formatLabel(id)));
  const entry = {
    record: exercise,
    name: exercise.name,
    info,
    exercise: JSON.stringify([exercise.primaryMuscles, exercise.secondaryMuscles, exercise.equipmentTags]),
    own: searchWords(exercise.name),
    named: findable(exercise.name),
    aliases: (info?.aliases ?? []).map(searchWords),
    alsoNamed: (info?.aliases ?? []).map(findable),
    gear,
    main: muscles(exercise.primaryMuscles),
    counts: info?.count !== false,
    primary: [...gear, ...muscles(exercise.primaryMuscles)],
    every: [...gear, ...muscles(exercise.primaryMuscles), ...muscles(exercise.secondaryMuscles)],
  };
  prepared.set(exercise.id, entry);
  return entry;
}

// How well an exercise answers the query, 0 best, or null for no match:
//   0 its name exactly   1 in its name, or the query is exactly another name for it or one of its main muscles
//   2 in another name people use for it   3 name plus equipment
//   4 name, equipment and main muscles   5 the same with the muscles that help
// A stretch or other exercise that earns no credit comes after the ones that do, unless it was named exactly.
function matchRank(query, words, has) {
  const { own } = words;
  if (sameWords(query, own)) return 0;
  const rank = wordRank(query, words, has);
  return rank === null || words.counts ? rank : rank + 5;
}

function wordRank(query, { named, aliases, alsoNamed, gear, main, primary, every }, has) {
  if (has(query, named) || query.every((word) => main.includes(word)) || aliases.some((alias) => sameWords(query, alias))) return 1;
  if (alsoNamed.some((alias) => has(query, alias))) return 2;
  if ([named, ...alsoNamed].some((name) => has(query, [...name, ...gear]))) return 3;
  if (has(query, [...named, ...primary])) return 4;
  return has(query, [...named, ...every]) ? 5 : null;
}

// Where an exercise comes from, for ordering: the user's own first, then the built-in lifts, then the catalog.
const tier = (exercise) => (exercise.isCustom ? 0 : exercise.origin === "seed" ? 1 : 2);
// How common an exercise is: its place in the list, or after all of them.
const PLACE = new Map(COMMON_EXERCISES.map((id, i) => [id, i]));
const place = (exercise) => PLACE.get(exercise.id) ?? PLACE.size;
const byName = (a, b) => a.name.localeCompare(b.name) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

// The search the picker uses.
//   filters.muscle     a muscle id that must be one of the exercise's PRIMARY muscles (null: any)
//   filters.equipment  an equipment tag that must be among the exercise's tags (null: any)
//   filters.includeRetired  false (the default) hides retired entries; they still resolve in history
//   info               { id: { group, aliases } } for the default exercises (src/catalog/exercise-info.js), or {}
// Returns every match, best first (matchRank, then the user's own, the built-in lifts and the catalog, then, when there is a
// query, the more common exercise and the shorter name, then alphabetical); the caller decides how many to draw. Every word of the query must match. An empty query
// returns everything that passes the filters. If nothing matches as typed, one slip per word is forgiven.
export function searchExercises(exercises, query = "", { muscle = null, equipment = null, includeRetired = false } = {}, info = {}) {
  return rankExercises(exercises, query, { muscle, equipment, includeRetired }, info).map((match) => match.exercise);
}

function rankExercises(exercises, query, { muscle = null, equipment = null, includeRetired = false }, info) {
  const wanted = searchWords(query);
  const pool = exercises.filter((exercise) => (includeRetired || exercise.retired !== true)
    && (muscle === null || exercise.primaryMuscles.includes(muscle))
    && (equipment === null || exercise.equipmentTags.includes(equipment)));
  const order = (a, b) => a.rank - b.rank || tier(a.exercise) - tier(b.exercise)
    || (wanted.length === 0 ? 0 : place(a.exercise) - place(b.exercise) || a.length - b.length) || byName(a.exercise, b.exercise);
  if (wanted.length === 0) {
    // Only punctuation typed is a query that matches nothing; blank is no query at all.
    return String(query).trim() !== "" ? [] : pool.map((exercise) => ({ exercise, rank: 1, length: 0 })).sort(order);
  }
  const find = (has) => pool.flatMap((exercise) => {
    const words = wordsOf(exercise, info[exercise.id]);
    const rank = matchRank(wanted, words, has);
    return rank === null ? [] : [{ exercise, rank, length: words.own.length }];
  });
  const exact = find(hasAll);
  const found = exact.length > 0 ? exact : find((query, words) => query.every((word) => words.some((other) => nearly(word, other))));
  return found.sort(order);
}

// The same matches, one row per kind of exercise, so that 30 curls do not fill the list.
//   lastUsed  Map of exercise id -> when it was last logged (any value where a later one is greater)
// Returns [{ group, shown: [exercise], more: [exercise] }], best first.
//   shown  what the row offers at once: the variation logged last among those that match, and also the one whose name
//          is exactly the query if that is another; if neither, the best match (for no query, the most common one)
//   more   the other matching variations: logged ones first, latest first, then best match first
// The user's own exercises, and any without a group, are rows of their own (group null).
export function groupExercises(exercises, query = "", filters = {}, info = {}, lastUsed = new Map()) {
  const groups = new Map();
  for (const match of rankExercises(exercises, query, filters, info)) {
    const group = match.exercise.isCustom === true ? null : info[match.exercise.id]?.group ?? null;
    const key = group === null ? `id:${match.exercise.id}` : `group:${group}`;
    if (!groups.has(key)) groups.set(key, { group, matches: [] });
    groups.get(key).matches.push(match);
  }
  const blank = searchWords(query).length === 0;
  const commonFirst = (a, b) => place(a.exercise) - place(b.exercise) || byName(a.exercise, b.exercise);
  const used = (match) => lastUsed.get(match.exercise.id);
  const rows = [...groups.values()].map(({ group, matches }) => {
    const logged = matches.filter((match) => used(match) !== undefined).sort((a, b) => (used(a) < used(b) ? 1 : used(a) > used(b) ? -1 : 0));
    const exact = matches.find((match) => match.rank === 0);
    const first = logged[0] ?? (blank ? [...matches].sort(commonFirst)[0] : matches[0]);
    const shown = exact === undefined || exact === first ? [first] : [first, exact];
    const rest = [...logged, ...matches.filter((match) => !logged.includes(match))].filter((match) => !shown.includes(match));
    return {
      shown: shown.map((match) => match.exercise), more: rest.map((match) => match.exercise), group,
      rank: matches[0].rank, used: logged.length > 0 ? used(logged[0]) : null, best: [...matches].sort(commonFirst)[0].exercise,
    };
  });
  // With a query: the better match, then what the user has logged (latest first), then the more common. Without one:
  // the user's own, then the more common, then by the name of the kind.
  const latest = (a, b) => (a.used === b.used ? 0 : a.used === null ? 1 : b.used === null ? -1 : a.used < b.used ? 1 : -1);
  const own = (row) => (row.best.isCustom === true ? 0 : 1);
  rows.sort((a, b) => (blank ? 0 : a.rank - b.rank || latest(a, b)) || own(a) - own(b) || place(a.best) - place(b.best)
    || (a.group ?? a.best.name).localeCompare(b.group ?? b.best.name));
  return rows.map(({ group, shown, more }) => ({ group, shown, more }));
}
