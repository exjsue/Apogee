// The Rankings tab: the overall rank and one for each muscle, a muscle's page with what every rank takes, the choice of
// muscles, and the questions asked the first time. Shown only while it is on in Settings (rankings-settings.js). All numbers
// come from src/domain/rankings.js, worked out on the device from the stored sets; this file only draws them. The answers
// are stored on the device, are in no backup and are sent nowhere.
//
// Which page is open lives in memory (state.ranks); the choices are in state.rankings, as they are stored.

import { h, button } from "./dom.js";
import { svgIcon } from "./svg-icon.js";
import { segments } from "./fold.js";
import { rankEmblem, rankStage } from "./rank-emblem.js";
import { nearestBox, targetCard } from "./next-target.js";
import { flowKeys, flowing, isStill, play, slideBar, slideIn, slideKnob } from "./motion.js";
import { formatLabel, formatSetDuration, parseDecimal } from "../domain/format.js";
import { dayText, setText } from "../domain/exercise-report.js";
import { RANK_COUNT, RANK_SETS, RANK_TABS, rankName, rankSet } from "../domain/rank-names.js";
import {
  AGE_BRACKETS, LIFTS, MUSCLE_LIFTS, OVERALL_MIN_LIFTS, RANKED_MUSCLES, STANDARDS, buildRankings, hasDetails, isBodyWeight, isEstimated,
} from "../domain/rankings.js";
import { round1, weightIn } from "../domain/strength.js";

// page: null (the ranks), "choose", "details" or a muscle. from: the tab that "details" and "choose" go back to.
// data: what was read, kept while the tab is open. draft: the answers not saved yet. seen: the overall rank that was last on
// the screen, and the answers it was worked out from. opened: the page was opened just now, so its icon may move.
export const freshRanksState = () => ({ page: null, from: null, data: null, draft: null, scroll: 0, seen: null, opened: false });

// The icons' motion is a lot of code, so it is loaded when an icon is about to move. If that fails the icon is just there.
const animate = (stage, start) => import("./rank-motion.js").then(start).catch(() => stage.classList.remove("is-waiting"));
// An icon that is to open waits unseen until its motion is loaded.
const waiting = (stage) => { if (!isStill(stage)) stage.classList.add("is-waiting"); };

export const ageText = (age) => age.replace("-", "–");
export const bodyWeightText = ({ value, unit }, shown) => `${unit === shown ? round1(value) : weightIn({ weightValue: value, weightUnit: unit }, shown)} ${shown}`;
const liftText = (lift) => { // as in "Log a squat"
  const name = LIFTS[lift].name;
  return `${/^[AEIOU]/.test(name) ? "an" : "a"} ${name.startsWith("EZ") ? name : name.charAt(0).toLowerCase() + name.slice(1)}`;
};
export const logText = (lift) => `Log ${liftText(lift)} to rank it`;
const TRUST_TEXT = { studied: "Estimated", inferred: "Rough estimate" };
// How far a rank can be trusted, or null for a judged lift: "Provisional" while the lift only stands in for a direct one.
export const trustText = (lift, provisional = false) => (provisional ? "Provisional" : TRUST_TEXT[LIFTS[lift].trust] ?? null);
export const trustTag = (lift, provisional) => {
  const text = trustText(lift, provisional);
  return text === null ? null : h("span", { class: "rank-tag" }, text);
};
const isHold = (lift) => LIFTS[lift].seconds !== undefined;
// A lift's cutoff or result: "175 lb", or a time for a hold.
const amountText = (lift, value, unit) => (isHold(lift) ? formatSetDuration(Math.round(value)) : `${value} ${unit}`);
const toGoText = (lift, { next, e1rm }, unit) => amountText(lift, Math.ceil(next - e1rm), unit);

// "21 lb to Demigod"; both numbers rounded the way that never promises too much.
export const toNextText = (lift, result, unit, set) => (result.next === null ? "The highest rank" : `${toGoText(lift, result, unit)} to ${rankName(set, result.rank + 1)}`);

const whoText = (prefs, unit) => `${prefs.standards} at ${bodyWeightText(prefs.bodyWeight, unit)}${prefs.age === null ? "" : `, aged ${prefs.age === "70+" ? "70 or over" : prefs.age.replace("-", " to ")}`}`;

export async function renderRankingsView(ctx) {
  const { state, services: { logger }, unit } = ctx;
  const ranks = state.ranks;
  const prefs = state.rankings;
  const set = prefs.names;
  if (!hasDetails(prefs) || ranks.page === "details") return detailsPage(ctx);

  if (ranks.data === null) ranks.data = await logger.getExerciseHistory();
  const built = buildRankings({ sets: ranks.data.sets, prefs, unit, now: ranks.data.now });

  // Another page of the tab. scroll: where it opens.
  const go = (page, focus) => {
    if (ranks.page === null) ranks.scroll = window.scrollY;
    const to = page === null ? ranks.scroll : 0;
    ranks.page = page;
    ranks.opened = true;
    state.focus = focus;
    ctx.state.ranks.jump = to;
    return ctx.rerender();
  };
  const back = () => {
    const { page, from } = ranks;
    if (from !== null) { ranks.from = null; ranks.page = null; return ctx.selectTab(from); }
    return go(null, page === "choose" ? '[data-action="rank-choose"]' : `[data-action="rank-open"][data-muscle="${page}"]`);
  };
  const { jump, opened } = ranks;
  Object.assign(ranks, { jump: null, opened: false });
  if (jump !== null && jump !== undefined) ctx.afterAttach(() => window.scrollTo(0, jump));

  if (ranks.page === "choose") return choosePage(ctx, back);
  if (ranks.page !== null) return musclePage(ctx, built.muscles.find(({ muscle }) => muscle === ranks.page), back, opened);

  const { overall } = built;
  const rows = built.muscles.filter(({ excluded }) => !excluded);
  const lifts = new Set(rows.map(({ muscle, lift, provisional }) => (provisional ? MUSCLE_LIFTS[muscle].ask : lift)));
  const top = overall === null ? null : overallRank(set, overall, built.lifts);
  const hero = h("div", { class: "rank-hero", "data-region": "overall-rank" },
    top === null
      ? [h("div", { class: "rank-empty", "aria-hidden": "true" }),
        h("h3", {}, "No overall rank yet"),
        h("p", {}, lifts.size < OVERALL_MIN_LIFTS ? `Include muscles from at least ${OVERALL_MIN_LIFTS} lifts to get one.` : `It needs ${OVERALL_MIN_LIFTS} lifts from the last 2 months that train a muscle directly.`),
        h("div", { class: "rank-ladder", role: "img", "aria-label": `Six ranks, from ${rankName(set, 1)} to ${rankName(set, RANK_COUNT)}` },
          Array.from({ length: RANK_COUNT }, (_, i) => h("span", { class: "is-ahead" }, rankEmblem(set, i + 1))))]
      : top.parts);

  const list = h("ul", { class: "rank-box", "data-region": "muscle-ranks" }, rows.map(({ muscle, lift, provisional, stale, result }) => {
    const words = (small) => h("span", { class: "rank-words" }, h("span", { class: "rank-muscle" }, formatLabel(muscle)), small);
    if (result === null) return h("li", { class: "rank-row", "data-muscle": muscle }, h("span", { class: "rank-empty", "aria-hidden": "true" }), words(h("small", {}, logText(lift))));
    return h("li", {}, button([
      rankEmblem(set, result.rank, { progress: result.progress }),
      words([h("small", {}, LIFTS[lift].name), stale ? h("small", {}, `Last trained ${dayText(Date.parse(result.set.completedAt), ranks.data.now)}`) : trustText(lift, provisional) === null ? null : h("small", {}, trustText(lift, provisional))]),
      h("span", { class: "rank-side" }, h("span", { class: "rank-name", "data-rank": `${set}-${result.rank}` }, rankName(set, result.rank)),
        h("small", {}, stale ? "Not counted" : result.rank === RANK_COUNT ? "Top rank" : `${toGoText(lift, result, unit)} to go`)),
    ], { class: `rank-row${stale ? " is-stale" : ""}`, "data-action": "rank-open", "data-muscle": muscle, onClick: () => go(muscle, '[data-action="rank-back"]') }));
  }));

  const near = nearestBox(built, { prefs, unit, arriving: state.enter === true, afterAttach: ctx.afterAttach, onOpen: (muscle) => go(muscle, '[data-action="rank-back"]') });
  const view = page(null, top?.glow ?? null,
    h("h2", {}, "Rankings"),
    hero, near, near === null ? null : h("h3", { class: "settings-label" }, "Your muscles"), list,
    button("Choose muscles", { class: "rank-wide", "data-action": "rank-choose", onClick: () => go("choose", '[data-action="rank-back"]') }),
    h("p", { class: "muted rank-note" }, `Based on your weight${prefs.age === null ? "" : " and age"}: ${whoText(prefs, unit)}. Worked out on this phone, and never compared with other people who use Apogee.`));
  if (top !== null) {
    // A rank that rose since it was last on the screen, from the same answers, is shown rising.
    const answers = JSON.stringify([prefs.standards, prefs.bodyWeight, prefs.age, prefs.excluded]);
    const rose = ranks.seen !== null && ranks.seen.answers === answers && ranks.seen.rank < overall.rank;
    ranks.seen = { rank: overall.rank, answers };
    if (state.enter === true) top.arrive(ctx, rose);
  }
  return view;
}

const place = (rank) => String(rank - 1);

// The overall rank: its icon, its name and the ladder of all six. A step of the ladder shows that rank. One step up is shown
// as the rank-up it would be.
function overallRank(set, { rank: own, progress }, lifts) {
  const stage = rankStage(set, own, progress);
  const glow = h("div", { class: "rank-glow", "aria-hidden": "true" }, h("i", { "data-rank": `${set}-${own}` }));
  const words = [h("h3", {}), h("p", {}), h("p", { class: "muted" })];
  const toNext = own === RANK_COUNT ? "The highest rank there is" : `${Math.floor(progress * 100)}% of the way to ${rankName(set, own + 1)}`;
  const steps = Array.from({ length: RANK_COUNT }, (_, i) => button(rankEmblem(set, i + 1), {
    class: i + 1 > own ? "is-ahead" : null, "aria-label": `${rankName(set, i + 1)}, rank ${i + 1} of ${RANK_COUNT}${i + 1 === own ? ", yours" : ""}`, "data-action": "rank-step", "data-step": String(i + 1), onClick: () => show(i + 1),
  }));
  const bar = h("span", { class: "rank-bar", "aria-hidden": "true" });
  const ladder = h("div", { class: "rank-ladder", role: "group", "aria-label": "All six ranks" }, steps, bar);
  const ringOf = (rank) => (rank === own ? progress : rank < own ? 1 : 0);

  let shown = own;
  let at = own; // the rank that the words, the bar and the glow show: during a rank-up still the one before
  let rising = 0; // the rank that is on its way up
  const write = (rank) => {
    const texts = [rankName(set, rank), rank === own ? toNext : `Rank ${rank} of ${RANK_COUNT}`, rank === own ? `Overall, from ${lifts} lifts in the last 2 months` : `You're at ${rankName(set, own)}`];
    words.forEach((word, i) => { word.textContent = texts[i]; });
  };
  const mark = (rank) => {
    at = rank;
    steps.forEach((step, i) => step.setAttribute("aria-pressed", String(i + 1 === rank)));
    ladder.dataset.at = place(rank);
  };
  // The bar, the words and the glow go from one rank to another.
  const change = (to) => {
    const from = at;
    write(to);
    mark(to);
    slideBar(bar, from - 1, to - 1, steps[1].offsetLeft - steps[0].offsetLeft);
    if (from === to) return;
    const before = [...glow.children]; // more than one while quick taps overlap
    const next = h("i", { "data-rank": `${set}-${to}` });
    glow.append(next);
    if (play(next, { opacity: [0, 1] }, 600, "ease") === null) before.forEach((one) => one.remove());
    else before.forEach((one) => { play(one, { opacity: 0 }, 600, "ease", { fill: "forwards" }).onfinish = () => one.remove(); });
  };
  // A tap may come before the motion is loaded: then only the last thing asked for plays.
  const open = (rank) => animate(stage, ({ openRank }) => (rank !== shown ? null : openRank(stage, set, rank, { progress: ringOf(rank), words, glow, onChange: () => change(rank) })));
  const raise = (rank) => {
    rising = rank;
    return animate(stage, ({ raiseRank }) => (rank !== shown ? null : raiseRank(stage, set, rank, {
      progress: ringOf(rank), from: ringOf(rank - 1), words, glow,
      onChange: () => { rising = 0; change(rank); play(steps[rank - 1].firstChild, { transform: ["none", "scale(1.22)", "none"] }, 620, "ease", { delay: 160 }); },
    }))).finally(() => { if (rising === rank) rising = 0; });
  };
  const show = (rank) => {
    if (rank === shown) return;
    const from = shown;
    shown = rank;
    if (rank === from + 1 && rising === 0) raise(rank);
    else { rising = 0; open(rank); }
  };
  stage.addEventListener("click", () => { if (rising === 0) open(shown); });
  write(own);
  mark(own);

  return {
    parts: [stage, words, ladder],
    glow,
    // The tab opens. rose: the rank went up since it was last seen.
    arrive(ctx, rose) {
      if (rose) {
        stage.replaceChildren(rankEmblem(set, own - 1, { progress: 1 }));
        write(own - 1);
        words[1].textContent = words[2].textContent = "";
        mark(own - 1);
        glow.firstChild.setAttribute("data-rank", `${set}-${own - 1}`);
        ctx.afterAttach(() => raise(own));
      } else {
        waiting(stage);
        ctx.afterAttach(() => open(own));
      }
    },
  };
}

// One page of the tab. glow: the rank whose colour glows behind it, or the element that does.
function page(name, glow, ...children) {
  const view = h("section", { class: `view rankings${name === null ? "" : " rankings--page"}`, "aria-label": "Rankings", "data-flows": "", "data-page": `ranks:${name ?? "list"}`, "data-depth": name === null ? "0" : "1" }, children);
  flowKeys(view, `ranks-${name ?? "list"}`);
  if (glow !== null) view.append(typeof glow === "string" ? h("div", { class: "rank-glow", "aria-hidden": "true" }, h("i", { "data-rank": glow })) : glow);
  return view;
}
const backRow = (label, back) => button([svgIcon("back", { size: 16 }), label], { class: "trend-back", "data-action": "rank-back", onClick: back });

// ---- one muscle ----

const REASONS = ["You logged the lift", null, null, "Stronger than 1 in 4 competitors", "Stronger than 3 in 4 competitors", "Top 5% of competitors"];

const STUDIES = {
  closeGrip: "in small studies, lifters managed about 95% of their bench press with a close grip",
  dumbbellBench: "in a study of 12 trained men, a pair of dumbbells came to 83% of the bench press",
  smithBench: "in a study of 12 trained men, it came to 97% of the bench press",
  lateralRaise: "in a study of 13 trained men, a pair of dumbbells came to 31% of the bench press",
  row: "in two small studies, rows came close to the bench press",
  chestDip: "it rests on the results of 444 competitors in weighted dips and pull-ups",
  pullUp: "it rests on the results of 444 competitors in weighted dips and pull-ups",
  plank: "the times come from 471 college students",
  sidePlank: "the times come from 75 healthy adults",
};
const COLLEGE = "about 1,050 college men and 370 college women tested both it and the bench press";
const BASES = { bench: "bench press", squat: "squat", deadlift: "deadlift" };

function sourceText(muscle, lift, provisional) {
  const { trust, from, body, each } = LIFTS[lift];
  const source = trust === "judged" ? "From judged results of drug-tested competitors."
    : trust === "studied" ? `Estimated: ${STUDIES[lift] ?? COLLEGE}.`
      : `A rough estimate: we found no study that fits this lift, so its cutoffs are our own judgement of how it compares with the ${BASES[from]}. It can be off by a rank, and machines differ from gym to gym. A lift with better data takes over if you train one.`;
  const load = body ? " Your body weight counts as part of the load." : each ? " The weights are for one dumbbell." : "";
  const own = provisional ? ` It only stands in for now: log ${liftText(MUSCLE_LIFTS[muscle].ask)} to rank your ${formatLabel(muscle).toLowerCase()} directly.` : "";
  const shared = !provisional && lift === "deadlift" ? " The deadlift trains your glutes, hamstrings and lower back together, so it can rank all three. It counts once toward your overall rank." : "";
  return `${source}${load}${own}${shared}`;
}

function musclePage(ctx, { muscle, lift, provisional, stale, result }, back, opened) {
  const { state: { rankings: prefs, ranks }, unit } = ctx;
  const set = prefs.names;
  if (result === null) { // its sets went away while the page was open
    return page(muscle, null, backRow("Rankings", back), h("h2", { class: "page-title" }, formatLabel(muscle)), h("p", { class: "muted" }, `${logText(lift)}.`));
  }
  const { reps } = LIFTS[lift];
  const steps = Array.from({ length: RANK_COUNT }, (_, i) => RANK_COUNT - i).map((rank) => {
    const reason = (provisional || isEstimated(lift)) && rank > 1 ? null : REASONS[rank - 1];
    return h("li", { class: rank === result.rank ? "is-now" : rank > result.rank ? "is-ahead" : null, "data-rank": `${set}-${rank}`, "aria-current": rank === result.rank ? "true" : null },
      rankEmblem(set, rank),
      h("span", { class: "rank-words" }, h("b", {}, rankName(set, rank)), reason === null ? null : h("small", {}, reason)),
      h("span", { class: "rank-cutoff" }, rank === 1 ? "Any" : amountText(lift, result.cutoffs[rank - 2], unit)));
  });
  const stage = rankStage(set, result.rank, result.progress);
  if (opened && !stale) {
    waiting(stage);
    ctx.afterAttach(() => animate(stage, ({ openRank }) => openRank(stage, set, result.rank, { progress: result.progress })));
  }
  return page(muscle, `${set}-${result.rank}`,
    backRow("Rankings", back),
    h("h2", { class: "page-title" }, formatLabel(muscle)),
    h("div", { class: `rank-big${stale ? " is-stale" : ""}`, "data-region": "muscle-rank" }, stage,
      h("div", {}, h("h3", {}, rankName(set, result.rank)), h("p", {}, toNextText(lift, result, unit, set), trustTag(lift, provisional)))),
    stale ? h("p", { class: "rank-intro", "data-region": "stale-rank" }, "Your last rank. You haven't trained this directly in the last 2 months, so it doesn't count toward your overall rank until you do.") : null,
    stale || provisional ? null : targetCard(lift, result, { prefs, unit, arriving: opened, afterAttach: ctx.afterAttach }),
    h("dl", { class: "rank-box rank-facts" },
      h("div", {}, h("dt", {}, LIFTS[lift].name), h("dd", {}, `${setText(result.set, unit)}, ${dayText(Date.parse(result.set.completedAt), ranks.data.now)}`)),
      h("div", {}, h("dt", {}, isHold(lift) ? "Longest hold" : LIFTS[lift].body ? "Estimated one-rep max, with your body weight" : reps === 1 ? "Estimated one-rep max" : `As a set of ${reps}`), h("dd", {}, amountText(lift, result.e1rm, unit)))),
    h("h3", { class: "settings-label" }, `${LIFTS[lift].name}: what each rank takes${reps > 1 ? `, for ${reps} reps` : ""}`),
    h("ol", { class: "rank-box rank-steps", reversed: true }, steps),
    h("p", { class: "muted rank-note" }, `${sourceText(muscle, lift, provisional)} For ${isHold(lift) ? `${prefs.standards}, at any age and weight. Holds` : `${whoText(prefs, unit)}. ${reps > 1 ? "Shorter and longer sets are converted" : "Sets over 10 reps count, with a more careful estimate"}. Sets`} from the last 2 months count.`));
}

// ---- which muscles ----

function choosePage(ctx, back) {
  const { state, services: { logger } } = ctx;
  const rows = RANKED_MUSCLES.map((muscle) => {
    const included = !state.rankings.excluded.includes(muscle);
    const about = `[data-action="rank-include"][data-muscle="${muscle}"]`;
    return h("div", { class: "setting-row", "data-region": `include-${muscle}` },
      h("div", {}, h("h3", {}, formatLabel(muscle)), h("small", {}, LIFTS[MUSCLE_LIFTS[muscle].ask].name)),
      button(h("span", { class: "knob", "aria-hidden": "true" }), {
        class: "switch", role: "switch", "aria-checked": String(included), "aria-label": formatLabel(muscle), "data-action": "rank-include", "data-muscle": muscle, "data-knob": `include-${muscle}`, "data-at": included ? "1" : "0",
        onClick: async () => {
          const { excluded } = state.rankings;
          state.rankings = await logger.setRankings({ excluded: included ? [...excluded, muscle] : excluded.filter((other) => other !== muscle) });
          state.focus = about;
          await ctx.rerender();
        },
      }));
  });
  return page("choose", null,
    backRow(state.ranks.from === "settings" ? "Settings" : "Rankings", back),
    h("h2", { class: "page-title" }, "Choose muscles"),
    h("p", { class: "rank-intro" }, "Muscles you leave out get no rank. A lift counts toward your overall rank once, as long as you keep one of the muscles it trains directly."),
    h("div", { class: "rank-box" }, rows));
}

// ---- the questions ----

// The name sets under their tabs, a row for each with its six pictures. It opens on the tab of the chosen one. chosen: the id;
// onChoose(id) stores it, and the row is marked once that is done.
export function nameSetRows(chosen, onChoose) {
  const rowsOf = (tab) => RANK_SETS.filter(({ category }) => category === tab).map(({ id, name, ranks }) => button([
    h("span", { class: "rank-words" }, h("b", {}, name), h("small", {}, `${ranks[0]} to ${ranks.at(-1)}`)),
    h("span", { class: "rank-minis", "aria-hidden": "true" }, ranks.map((_, i) => rankEmblem(id, i + 1))),
  ], {
    class: "rank-set", "aria-pressed": String(id === chosen), "data-action": "set-rank-names", "data-names": id,
    onClick: async () => {
      await onChoose(id);
      chosen = id;
      for (const row of list.children) row.setAttribute("aria-pressed", String(row.dataset.names === id));
    },
  }));
  let at = RANK_TABS.findIndex(({ id }) => id === rankSet(chosen).category);
  const list = h("div", { class: "rank-sets", role: "group", "aria-label": "Rank names" }, rowsOf(RANK_TABS[at].id));
  const buttons = RANK_TABS.map(({ id, name }, i) => button(name, {
    "aria-pressed": String(i === at), "data-action": "rank-tab", "data-tab-id": id,
    onClick: () => {
      if (i === at) return;
      const from = at;
      at = i;
      buttons.forEach((one, j) => one.setAttribute("aria-pressed", String(j === i)));
      tabs.dataset.at = String(i);
      slideKnob(tabs.querySelector(".knob"), from, i);
      flowing(list, () => list.replaceChildren(...rowsOf(id))); // what is under it moves with its height
      slideIn([...list.children], i > from ? 1 : -1);
    },
  }));
  const tabs = segments("rank-tab", "Kinds of rank names", buttons, at);
  tabs.classList.add("segments--wide");
  return h("div", { class: "rank-names" }, tabs, list);
}

function detailsPage(ctx) {
  const { state, services: { logger }, unit } = ctx;
  const { rankings: prefs, ranks } = state;
  const first = !hasDetails(prefs);
  const draft = (ranks.draft ??= {
    standards: prefs.standards, age: prefs.age, names: prefs.names,
    weight: prefs.bodyWeight === null ? "" : bodyWeightText(prefs.bodyWeight, unit).split(" ")[0],
  });
  // The weight as typed, or null while it is not one. Left as it was, it keeps the unit it was given in.
  const weight = () => {
    if (prefs.bodyWeight !== null && draft.weight === bodyWeightText(prefs.bodyWeight, unit).split(" ")[0]) return prefs.bodyWeight;
    try {
      const typed = { value: parseDecimal(draft.weight), unit };
      return isBodyWeight(typed) ? typed : null;
    } catch {
      return null;
    }
  };
  const ready = () => { save.disabled = draft.standards === null || weight() === null; };
  const press = (buttons, chosen) => buttons.forEach((one, i) => one.setAttribute("aria-pressed", String(i === chosen)));

  const standardButtons = STANDARDS.map(({ id, name }, i) => button(name, {
    "aria-pressed": String(draft.standards === id), "data-action": "rank-standards", "data-standards": id,
    onClick: () => {
      const from = STANDARDS.findIndex((one) => one.id === draft.standards);
      draft.standards = id;
      press(standardButtons, i);
      standards.dataset.at = String(i);
      if (from !== -1) slideKnob(standards.querySelector(".knob"), from, i);
      ready();
    },
  }));
  const standards = segments("rank-standards", "Which standards", standardButtons, STANDARDS.findIndex(({ id }) => id === draft.standards));
  standards.classList.add("segments--wide");

  const input = h("input", {
    type: "text", id: "rank-weight", inputmode: "decimal", autocomplete: "off", enterkeyhint: "done", "data-field": "rank-weight", value: draft.weight,
    onInput: () => { draft.weight = input.value.trim(); ready(); },
    onKeydown: (event) => { if (event.key === "Enter") input.blur(); },
  });
  const ages = AGE_BRACKETS.map((age, i) => button(ageText(age), {
    "aria-pressed": String(draft.age === age), "data-action": "rank-age", "data-age": age,
    onClick: () => { draft.age = draft.age === age ? null : age; press(ages, draft.age === null ? -1 : i); },
  }));
  const names = nameSetRows(draft.names, (id) => { draft.names = id; });

  const problem = h("p", { class: "error", role: "alert", hidden: true });
  const save = button(first ? "Show my ranks" : "Save", {
    class: "primary rank-save", "data-action": "rank-save",
    onClick: async () => {
      try {
        state.rankings = await logger.setRankings({ standards: draft.standards, bodyWeight: weight(), age: draft.age, names: draft.names });
      } catch (error) {
        problem.textContent = `Your answers were not saved: ${error.message}`;
        problem.hidden = false;
        return undefined;
      }
      Object.assign(ranks, { draft: null, page: null, from: null, jump: 0 });
      state.enter = true; // the ranks arrive as when the tab is opened
      return ctx.rerender();
    },
  });
  ready();

  const question = (title, note, ...parts) => h("div", { class: "rank-question" }, h("h3", {}, title), h("p", { class: "muted" }, note), parts);
  const leave = () => {
    Object.assign(ranks, { draft: null, page: null });
    const { from } = ranks;
    ranks.from = null;
    return from === null ? ctx.rerender() : ctx.selectTab(from);
  };
  return page(first ? null : "details", null,
    first ? null : backRow(ranks.from === "settings" ? "Settings" : "Rankings", leave),
    h("h2", { class: first ? null : "page-title" }, first ? "Rankings" : "Your details"),
    h("p", { class: "rank-intro" }, `See how strong your muscles are for your weight and age, one by one and overall. Your answers stay on this phone and out of your backups. You can ${first ? "change or clear them in Settings" : "clear them in Settings"}.`),
    question("Which standards should we use?", "Men's and women's results differ a lot.", standards),
    question(h("label", { for: "rank-weight" }, "Body weight"), "Used only to work out your ranks.", h("div", { class: "rank-weight" }, input, h("span", {}, unit))),
    question("Age, if you like", "Skip it and we use 24 to 39.", h("div", { class: "rank-ages", role: "group", "aria-label": "Age" }, ages)),
    question("Rank names", "Only the names and pictures change, never your rank.", names),
    problem, save);
}
