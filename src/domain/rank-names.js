// The rank name sets. Pure data. A set is only names (and, in src/ui/rank-emblem.js and app.css, pictures and colours): the
// rank itself never depends on it. To add one: its line here with RANK_COUNT names, lowest first, its pictures in
// rank-emblem.js and its colours in app.css (tests/rankings.test.js checks that all three are there). An id is stored on the
// device, so it never changes.
//
// category: the tab a set is shown under (RANK_TABS). Never stored: only a set's id is, so a set can move to another tab without
// touching anyone's choice.

export const RANK_COUNT = 6;

export const RANK_TABS = Object.freeze([
  { id: "originals", name: "Originals" },
  { id: "anime", name: "Anime" },
  { id: "gaming", name: "Gaming" },
  { id: "meme", name: "Meme" },
]);

export const RANK_SETS = Object.freeze([
  { id: "ascension", category: "originals", name: "Ascension", ranks: ["Mortal", "Warrior", "Champion", "Demigod", "Titan", "Apogee"] },
  { id: "stars", category: "originals", name: "Stars", ranks: ["Spark", "Flame", "Star", "Nova", "Supernova", "Black Hole"] },
  { id: "grades", category: "anime", name: "Grades", ranks: ["Grade 4", "Grade 3", "Grade 2", "Semi-Grade 1", "Grade 1", "Special Grade"] },
  { id: "giants", category: "originals", name: "Giants", ranks: ["Cairn", "Monolith", "Bastion", "Maelstrom", "Summit", "Worldender"] },
  { id: "ocean", category: "originals", name: "Ocean", ranks: ["Minnow", "Jellyfish", "Bonejaw", "Mosasaur", "Kraken", "Leviathan"] },
  { id: "threat", category: "anime", name: "Threat Level", ranks: ["Human", "Wolf", "Tiger", "Demon", "Dragon", "God"] },
  { id: "shinobi", category: "anime", name: "Shinobi", ranks: ["Academy Student", "Genin", "Chunin", "Special Jonin", "Jonin", "Kage"] },
  { id: "gates", category: "anime", name: "Eight Gates", ranks: ["Life", "Pain", "Limit", "View", "Wonder", "Death"] },
  { id: "eyes", category: "anime", name: "Eyes", ranks: ["One Tomoe", "Two Tomoe", "Three Tomoe", "Mangekyo", "Eternal Mangekyo", "Rinnegan"] },
  { id: "jutsu", category: "anime", name: "Jutsu", ranks: ["E-Rank", "D-Rank", "C-Rank", "B-Rank", "A-Rank", "S-Rank"] },
  { id: "beasts", category: "anime", name: "Tailed Beasts", ranks: ["One-Tail", "Three-Tails", "Five-Tails", "Seven-Tails", "Nine-Tails", "Ten-Tails"] },
  { id: "minecraft", category: "gaming", name: "Armor", ranks: ["Leather", "Copper", "Gold", "Iron", "Diamond", "Netherite"] },
  { id: "ores", category: "gaming", name: "Ores", ranks: ["Wood", "Coal", "Redstone", "Emerald", "Obsidian", "Bedrock"] },
  { id: "royale", category: "gaming", name: "Battle Royale", ranks: ["Bronze", "Silver", "Gold", "Diamond", "Champion", "Unreal"] },
  { id: "meme", category: "meme", name: "Looks", ranks: ["Sub 3", "Sub 5", "LTN", "MTN", "HTN", "Adam"], women: ["Sub 3", "Sub 5", "LTB", "MTB", "HTB", "Stacy"] },
]);

export const DEFAULT_RANK_SET = RANK_SETS[0].id;

// An id this version does not know (a set that a newer one added) reads as the default.
export const rankSet = (id) => RANK_SETS.find((set) => set.id === id) ?? RANK_SETS[0];

// rank: 1 to RANK_COUNT. standards: "women" gives the names that a set has for women's standards, if it has any. The screens use
// rankName of src/ui/rank-emblem.js, which knows the standards.
export const rankName = (setId, rank, standards = null) => {
  const set = rankSet(setId);
  return ((standards === "women" && set.women) || set.ranks)[rank - 1];
};
