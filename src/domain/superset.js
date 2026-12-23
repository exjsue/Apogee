// Supersets: exercises done one set each, back to back, then a rest. Pure: no DOM, no storage.
//
// Exercises are in one superset when they carry the same group id and stand next to each other. Nothing else is stored: an
// entry holds its group in supersetGroup, an exercise with no checked set in the session plan (plan.supersets), a template
// in its exercise's supersetGroup. A group id that only one exercise carries, or that is broken up by another exercise,
// means nothing: it is shown and counted as no superset, so a damaged or half-deleted group can never hide a set.
//
// A round is the n-th working set of every member; warm-ups are not part of it. Members may have different numbers of
// sets: a round then has fewer of them.

import { isWarmupSet } from "./workout-plan.js";

// items in order, cut into units: a superset of two or more neighbours, or one item by itself.
export function supersetUnits(items, groupOf) {
  const units = [];
  let last = null;
  for (const item of items) {
    const group = groupOf(item) ?? null;
    if (group !== null && group === last) units.at(-1).push(item);
    else units.push([item]);
    last = group;
  }
  return units;
}

// Map item -> its group id, only for items that really are in a superset (see above). A group id that comes back later,
// after another exercise, counts only where it first makes a superset.
export function supersetGroups(items, groupOf) {
  const used = new Set();
  const groups = new Map();
  for (const unit of supersetUnits(items, groupOf)) {
    const group = groupOf(unit[0]) ?? null;
    if (unit.length < 2 || used.has(group)) continue;
    used.add(group);
    for (const item of unit) groups.set(item, group);
  }
  return groups;
}

// A workout's entries with supersetGroup cleared where it means nothing. Only that field changes; an entry that is right
// is returned as it is.
export function cleanEntryGroups(entries) {
  const groups = supersetGroups([...entries].sort((a, b) => a.order - b.order), (entry) => entry.supersetGroup);
  return entries.map((entry) => ((entry.supersetGroup ?? null) === (groups.get(entry) ?? null) ? entry : { ...entry, supersetGroup: null }));
}

// `ids` with `members` brought together where the first of them stands, both in the order they had.
export function gathered(ids, members) {
  const first = ids.findIndex((id) => members.includes(id));
  if (first === -1) return [...ids];
  const others = ids.filter((id) => !members.includes(id));
  return [...others.slice(0, first), ...ids.filter((id) => members.includes(id)), ...others.slice(first)];
}

// ---- rounds. A block is what buildExerciseBlocks returns: { exerciseId, defaultRestSeconds, rows }. ----

const working = (block) => block.rows.filter((row) => !isWarmupSet(row));
const isDone = (row) => row === undefined || row.kind === "logged";

// { index, total }: the first round with a set left to do, counted from 0 (index === total: all done).
export function roundOf(blocks) {
  const sets = blocks.map(working);
  const total = Math.max(0, ...sets.map((rows) => rows.length));
  let index = 0;
  while (index < total && sets.every((rows) => isDone(rows[index]))) index += 1;
  return { index, total };
}

// The set to do next: a warm-up that is left, else the first unchecked set of the first unfinished round; null when done.
export function nextInSuperset(blocks) {
  const warmup = blocks.flatMap((block) => block.rows).find((row) => isWarmupSet(row) && row.kind !== "logged");
  if (warmup !== undefined) return warmup;
  const { index } = roundOf(blocks);
  return blocks.map((block) => working(block)[index]).find((row) => !isDone(row)) ?? null;
}

// The sets of the round that `rowId` is in, one per member that has one; none for a warm-up.
export function roundWith(blocks, rowId) {
  const sets = blocks.map(working);
  const index = Math.max(...sets.map((rows) => rows.findIndex((row) => row.id === rowId)));
  return index === -1 ? [] : sets.map((rows) => rows[index]).filter((row) => row !== undefined);
}

// Once `rowId` is checked, is another set of its round still to do? Then no rest starts yet.
export const leavesRoundOpen = (blocks, rowId) => roundWith(blocks, rowId).some((row) => row.id !== rowId && row.kind !== "logged");
