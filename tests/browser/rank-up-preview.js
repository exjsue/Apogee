// A page to look at the rank-up screen and the share card for any muscle, rank and name set, with made-up lifts, and to
// measure how smoothly a phone draws it. Not part of the app and not run by the suite. It opens no database.

import { h, button } from "../../src/ui/dom.js";
import { prepareRankUp, showRankUp } from "../../src/ui/rank-up.js";
import { listenForTaps } from "../../src/ui/sound.js";
import { formatLabel } from "../../src/domain/format.js";
import { RANK_COUNT, RANK_SETS, rankName } from "../../src/domain/rank-names.js";
import { MUSCLE_LIFTS, RANKED_MUSCLES } from "../../src/domain/rankings.js";

const app = document.querySelector("#app");
const chosen = { what: "chest", rank: "4", names: "ascension" };
const result = h("p", { role: "status", id: "result" }, "Tap Play, leave it until nothing moves (Overall also turns the body once), then tap Done. The numbers appear here.");
const pick = (key, label, options) => {
  const field = h("select", { "aria-label": label, id: key, onChange: () => { chosen[key] = field.value; } }, options().map(([value, text]) => h("option", { value, selected: value === chosen[key] }, text)));
  return h("p", {}, h("label", {}, label, " ", field));
};

// Frames a second and the longest wait between two frames.
function meter() {
  const gaps = [];
  let last = null;
  let on = true;
  const go = (now) => { if (last !== null) gaps.push(now - last); last = now; if (on) requestAnimationFrame(go); };
  requestAnimationFrame(go);
  return () => {
    on = false;
    const total = gaps.reduce((sum, gap) => sum + gap, 0);
    return `${Math.round((1000 * gaps.length) / total)} frames a second, longest wait ${Math.round(Math.max(...gaps))} ms, ${gaps.filter((gap) => gap > 25).length} late of ${gaps.length}`;
  };
}

// First ranks after one workout: a muscle, or a whole body with an overall rank.
const FIRSTS = {
  one: [[["chest"], 3]],
  lowest: [[["chest"], 1]],
  three: [[["chest"], 3], [["front_delts", "triceps"], 2]],
  back: [[["lats", "upper_back"], 4], [["biceps"], 2]],
  body: [[null, 2], [["quads"], 4], [["chest", "side_delts", "traps"], 3], [["lats", "glutes", "hamstrings", "lower_back"], 2], [["biceps", "calves"], 1]],
};

export function open({ what, rank, names }) {
  const set = { reps: 8, weightValue: 100, weightUnit: "lb", durationSeconds: 90 };
  if (Object.hasOwn(FIRSTS, what)) {
    const ups = FIRSTS[what].map(([muscles, reached]) => ({ first: true, muscles, rank: reached, progress: 0.4, lifts: muscles?.length ?? 6, ...(muscles?.length === 1 ? { lift: MUSCLE_LIFTS[muscles[0]].ask, set } : { lift: null, set: null }) }));
    return showRankUp({ root: app, ups, names, unit: "lb" });
  }
  const main = what === "overall" ? { muscles: null, lift: null, lifts: 8, set: null } : { muscles: [what], lift: MUSCLE_LIFTS[what].ask, set };
  return showRankUp({ root: app, ups: [{ ...main, from: rank - 1, start: 0.9, rank, progress: rank === RANK_COUNT ? 1 : 0.1 }], names, unit: "lb" });
}

async function start() {
  const screen = open({ ...chosen, rank: Number(chosen.rank) });
  const lines = [];
  let part = "Opening";
  let read = meter();
  const change = new MutationObserver(() => {
    const now = { scene: "Rank-up", turn: "Turning body" }[screen.element.dataset.part];
    if (now === undefined || now === part) return;
    lines.push(`${part}: ${read()}.`);
    part = now;
    read = meter();
  });
  change.observe(screen.element, { attributes: true, attributeFilter: ["data-part"] });
  await screen.done;
  change.disconnect();
  lines.push(`${part}: ${read()}.`);
  result.textContent = `${lines.join(" ")} Screen ${innerWidth} by ${innerHeight}, ${devicePixelRatio}x.`;
}

listenForTaps(document, () => true); // the Play tap opens the sound
prepareRankUp(); // as the app does while its Finish question is read
app.append(h("main", { class: "view" },
  h("h2", {}, "Rank-up check"),
  pick("what", "What went up", () => [...RANKED_MUSCLES.map((muscle) => [muscle, formatLabel(muscle)]), ["overall", "Overall"], ["one", "First rank, chest"], ["lowest", "First rank, the lowest"], ["three", "First ranks, a push day"], ["back", "First ranks, a pull day"], ["body", "First ranks, whole body"]]),
  pick("names", "Rank names", () => RANK_SETS.map(({ id, name }) => [id, name])),
  pick("rank", "Rank reached", () => Array.from({ length: RANK_COUNT - 1 }, (_, i) => [String(i + 2), `${i + 2}, such as ${rankName("ascension", i + 2)}`])),
  h("p", {}, button("Play", { class: "primary", id: "play", onClick: start })),
  result,
  h("p", { class: "muted" }, "Body adapted from ecorche by Charleeh, BodyParts3D (DBCLS) and Z-Anatomy (Gauthier Kervyn), CC BY-SA 4.0. Reshaped for Apogee.")));
