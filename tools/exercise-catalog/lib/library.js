// The reviewed exercise library (tools/exercise-catalog/library.json, written by the owner; never edited by this tool).
// It is applied after curation and additions.txt: for every id it lists, its name, primary and secondary muscles win
// over upstream, overrides.json and the rules, in the library's own order; equipment wins where given, and the
// equipment tags follow it. Entries marked new become authored catalog entries. Seeds are not changed here: their
// names and muscles live in src/domain/seed.js and must equal the library's, which is checked.
// It also gives, by id, what the app's search needs and does not store: group, aliases and count: false.
// retired: true on a catalog entry (never a seed) keeps its id, name and muscles, so history still shows it, and
// hides it from the picker and search; its search names belong on the exercises that replace it.

import { equipmentTagsFor } from "./rules-equipment.js";
import { ADDITION_ID_PATTERN, ORIGIN_AUTHORED } from "./additions.js";

const KNOWN = new Set(["id", "name", "group", "primary", "secondary", "aliases", "count", "new", "base", "equipment", "retired"]);
const isStrings = (value) => Array.isArray(value) && value.every((v) => typeof v === "string" && v !== "");
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// library: the parsed library.json. entries: every catalog entry after curation and additions. seeds: the seed records.
// Returns { entries, info, problems }: entries with the library applied and the new ones appended, sorted by id;
// info { id: { group, aliases, count?: false } } for every listed id (seeds included), sorted by id.
export function applyLibrary({ library, entries, seeds, vocabulary }) {
  const problems = [];
  if (library === null || typeof library !== "object" || library.format !== 1 || !Array.isArray(library.exercises)) {
    return { entries: [], info: {}, problems: ["library.json: not a format 1 file with an exercises list"] };
  }
  const existing = new Map(entries.map((e) => [e.id, e]));
  const seedById = new Map(seeds.map((s) => [s.id, s]));
  const ids = new Set();
  const names = new Map();
  const out = new Map(existing);
  const info = {};

  for (const [i, x] of library.exercises.entries()) {
    const where = `library.json exercises[${i}] (${x?.id ?? "no id"})`;
    if (x === null || typeof x !== "object" || typeof x.id !== "string" || x.id === "") { problems.push(`${where}: no id`); continue; }
    for (const key of Object.keys(x)) if (!KNOWN.has(key)) problems.push(`${where}: unknown field "${key}"`);
    if (ids.has(x.id)) problems.push(`${where}: the id appears twice`);
    ids.add(x.id);
    if (typeof x.name !== "string" || x.name.trim() === "" || x.name !== x.name.trim().replace(/\s+/g, " ")) problems.push(`${where}: the name is empty or has extra spaces`);
    else if (x.name.length > vocabulary.nameMaxLength) problems.push(`${where}: the name is longer than ${vocabulary.nameMaxLength}`);
    else if (names.has(x.name.toLowerCase())) problems.push(`${where}: the name "${x.name}" is also used by ${names.get(x.name.toLowerCase())}`);
    else names.set(x.name.toLowerCase(), x.id);
    if (typeof x.group !== "string" || x.group.trim() === "") problems.push(`${where}: no group`);
    if (!isStrings(x.aliases)) problems.push(`${where}: aliases must be a list of words`);
    if (x.count !== undefined && x.count !== false) problems.push(`${where}: count may only be false`);
    if (x.retired !== undefined && x.retired !== true) problems.push(`${where}: retired may only be true`);
    if (!isStrings(x.primary) || x.primary.length === 0) problems.push(`${where}: no primary muscle`);
    if (!isStrings(x.secondary)) problems.push(`${where}: secondary must be a list`);
    const muscles = [...(x.primary ?? []), ...(x.secondary ?? [])];
    for (const m of muscles) if (!vocabulary.muscles.includes(m)) problems.push(`${where}: muscle "${m}" is not in the muscle list`);
    if (new Set(muscles).size !== muscles.length) problems.push(`${where}: a muscle is listed twice, or as both primary and secondary`);
    if (x.equipment !== undefined && !vocabulary.equipment.includes(x.equipment)) problems.push(`${where}: equipment "${x.equipment}" is not in the equipment list`);

    const seed = seedById.get(x.id);
    if (x.new === true) {
      if (!ADDITION_ID_PATTERN.test(x.id)) problems.push(`${where}: a new id must start with apogee- and use a-z, 0-9 and -`);
      if (existing.has(x.id) || seed !== undefined) problems.push(`${where}: marked new, but the id already exists`);
      if (!vocabulary.baseMovements.includes(x.base)) problems.push(`${where}: base movement "${x.base}" is not in vocab.json`);
      if (x.equipment === undefined) problems.push(`${where}: a new entry needs equipment`);
    } else {
      if (x.new !== undefined) problems.push(`${where}: new may only be true`);
      if (x.base !== undefined) problems.push(`${where}: base is only for new entries`);
      if (!existing.has(x.id) && seed === undefined) problems.push(`${where}: not a catalog or seed id; mark it new or fix the id`);
    }
    if (seed !== undefined) {
      if (x.retired !== undefined) problems.push(`${where}: a seed cannot be retired here`);
      if (x.equipment !== undefined) problems.push(`${where}: a seed's equipment is set in seed-grouping, not here`);
      if (seed.name !== x.name || !same(seed.primaryMuscles, x.primary) || !same(seed.secondaryMuscles, x.secondary)) {
        problems.push(`${where}: src/domain/seed.js must have the same name, primary and secondary muscles`);
      }
    }
    info[x.id] = { group: x.group, aliases: x.aliases, ...(x.count === false ? { count: false } : {}) };
    if (seed !== undefined) continue;
    if (x.new === true) {
      out.set(x.id, {
        id: x.id, name: x.name, baseMovementId: x.base, equipment: x.equipment, equipmentTags: equipmentTagsFor(x.equipment, x.base),
        variations: [], primaryMuscles: x.primary, secondaryMuscles: x.secondary, category: null, level: null, mechanic: null, force: null,
        source: "builtin", origin: ORIGIN_AUTHORED, retired: x.retired === true,
      });
    } else if (existing.has(x.id)) {
      const e = existing.get(x.id);
      const equipment = x.equipment ?? e.equipment;
      out.set(x.id, {
        ...e, name: x.name, primaryMuscles: x.primary, secondaryMuscles: x.secondary, retired: x.retired === true || e.retired === true,
        ...(x.equipment !== undefined ? { equipment, equipmentTags: equipmentTagsFor(equipment, e.baseMovementId) } : {}),
      });
    }
  }
  for (const id of existing.keys()) if (!ids.has(id)) problems.push(`library.json: catalog id "${id}" is missing`);
  for (const id of seedById.keys()) if (!ids.has(id)) problems.push(`library.json: seed id "${id}" is missing`);

  const byId = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  return {
    entries: problems.length > 0 ? [] : [...out.values()].sort((a, b) => byId(a.id, b.id)),
    info: Object.fromEntries(Object.keys(info).sort(byId).map((id) => [id, info[id]])),
    problems,
  };
}
