// The Settings tab, a grouped list (Workout, Rankings, Look, Your data, About): the kg/lb display unit, the colour theme (themes.js), which is a stored preference (meta key
// preferredUnit, via the logger; choosing one changes only how weights are shown,
// never what is stored), the user's hidden exercises, the row that opens the Strong import (a page of its own, strong-view.js), then the Backup section
// (backup-view.js).

import { h, button } from "./dom.js";
import { fold, segments } from "./fold.js";
import { FAQ } from "../domain/faq.js";
import { crossfade, flowKeys } from "./motion.js";
import { WEIGHT_UNITS } from "../domain/model.js";
import { renderBackupView } from "./backup-view.js";
import { renderStrongPage, strongIsOpen, strongRow } from "./strong-view.js";
import { THEMES, currentTheme, setTheme, trueBlack, setTrueBlack } from "./themes.js";
import { CERTAINTY_NOTE, RANKINGS_NOTE, SOUND_NOTE, rankingsRows, soundsRow } from "./rankings-settings.js";
import { STREAK_GOAL } from "../domain/streak.js";

// Shown at the bottom of Settings. Change it with each release, to match the tag.
export const APP_VERSION = "0.188";

const HEADING = '[data-region="hidden-exercises-heading"]';

// Hidden exercises: each can be shown again, and one that nothing uses any more can be deleted for good, after a
// question. removeCustomExercise decides again when it writes, and the notice reports what it did.
async function hiddenExercisesSection(ctx) {
  const { logger } = ctx.services;
  const view = (ctx.state.hiddenExercises ??= { confirmDeleteId: null, notice: null, error: null });
  const hidden = await logger.listHiddenCustomExercises();
  const usages = await Promise.all(hidden.map((exercise) => logger.getExerciseUsage(exercise.id)));

  // Runs an action, then shows its notice (or its error) and puts focus on `focus`.
  const act = (run, focus = HEADING) => async () => {
    try {
      view.notice = await run();
      view.error = null;
    } catch (error) {
      Object.assign(view, { notice: null, error: error.message });
    }
    view.confirmDeleteId = null;
    ctx.state.focus = focus;
    await ctx.rerender();
  };

  const item = (exercise, usage) => {
    const forId = (name) => `[data-action="${name}"][data-exercise-id="${exercise.id}"]`;
    const row = h("li", { "data-exercise-id": exercise.id, "data-flow": `hidden:${exercise.id}` }, h("span", { class: "pick-name" }, exercise.name));
    if (view.confirmDeleteId === exercise.id) {
      row.append(h(
        "div",
        { class: "confirm", role: "alertdialog", "aria-label": "Confirm delete exercise for good", "data-region": "confirm-delete-hidden", "data-enter": `confirm-delete-hidden:${exercise.id}` },
        h("p", {}, `Delete "${exercise.name}" for good? Nothing uses it any more. This cannot be undone.`),
        button("Delete for good", {
          class: "danger",
          "data-action": "confirm-delete-hidden",
          onClick: act(async () => ((await logger.removeCustomExercise(exercise.id)) === "deleted"
            ? `Deleted "${exercise.name}" for good.`
            : `"${exercise.name}" was not deleted: it is in use again, so it stays hidden.`)),
        }),
        button("Keep exercise", {
          "data-action": "cancel-delete-hidden",
          onClick: () => {
            view.confirmDeleteId = null;
            ctx.state.focus = forId("delete-hidden");
            return ctx.rerender();
          },
        }),
      ));
      return row;
    }
    row.append(h(
      "div",
      { class: "actions" },
      button("Show again", {
        class: "small",
        "data-action": "show-hidden",
        "data-exercise-id": exercise.id,
        "aria-label": `Show ${exercise.name} again`,
        onClick: act(async () => {
          await logger.restoreCustomExercise(exercise.id);
          return `"${exercise.name}" is back in the exercise list.`;
        }),
      }),
      usage.used
        ? null
        : button("Delete for good", {
          class: "danger-outline small",
          "data-action": "delete-hidden",
          "data-exercise-id": exercise.id,
          "aria-label": `Delete ${exercise.name} for good`,
          onClick: () => {
            view.confirmDeleteId = exercise.id;
            ctx.state.focus = '[data-action="cancel-delete-hidden"]';
            return ctx.rerender();
          },
        }),
    ));
    return row;
  };

  const notice = view.notice === null ? null : h("p", { class: "notice", role: "status", "data-region": "hidden-notice", "data-enter": `hidden-notice:${view.notice}` }, view.notice);
  const error = view.error === null ? null : h("p", { class: "error", role: "alert", "data-region": "hidden-error" }, view.error);
  Object.assign(view, { notice: null, error: null });
  return h(
    "section",
    { class: "card", "aria-label": "Hidden exercises", "data-region": "hidden-exercises" },
    h("h2", { tabindex: "-1", "data-region": "hidden-exercises-heading" }, "Hidden exercises"),
    notice,
    error,
    hidden.length === 0
      ? h("p", { class: "muted", "data-region": "no-hidden" }, "No hidden exercises.")
      : [
        h("p", { class: "muted" }, "They stay in your history, templates and backups. Show one again to pick it for new workouts."),
        h("ul", { class: "history-list" }, hidden.map((exercise, i) => item(exercise, usages[i]))),
      ],
  );
}

// Theme: True black (on top of any theme), then one row per theme, grouped, with three swatches drawn in that theme's
// own colours (data-preview in app.css). Each choice applies at once; both are display preferences only (src/ui/themes.js).
function themeSection(ctx) {
  const chosen = currentTheme();
  const black = trueBlack();
  // A switch, as in iPhone settings: 44 px to tap, drawn smaller (app.css). data-knob slides it across the redraw.
  const blackSwitch = button(h("span", { class: "knob", "aria-hidden": "true" }), {
    class: "switch",
    role: "switch",
    "aria-checked": String(black),
    "aria-label": "True black",
    "data-action": "set-true-black",
    "data-knob": "black",
    "data-at": black ? "1" : "0",
    onClick: async ({ currentTarget }) => {
      await crossfade(currentTarget, async () => {
        setTrueBlack(!black);
        ctx.state.focus = '[data-action="set-true-black"]'; // the view is rebuilt below
        await ctx.rerender();
      });
    },
  });
  const rows = [];
  let group = null;
  for (const theme of THEMES) {
    if (theme.group !== group) {
      group = theme.group;
      rows.push(h("li", { class: "theme-group" }, group));
    }
    rows.push(h("li", {}, button([
      h("span", { class: "theme-swatch", "data-preview": theme.id, "aria-hidden": "true" }, h("i"), h("i"), h("i")),
      h("span", { class: "theme-text" }, h("span", { class: "pick-name" }, theme.name), h("span", { class: "pick-meta" }, theme.note)),
    ], {
      class: "theme-row",
      "aria-pressed": String(theme.id === chosen),
      "data-action": "set-theme",
      "data-theme-id": theme.id,
      onClick: async ({ currentTarget }) => {
        await crossfade(currentTarget, async () => {
          setTheme(theme.id);
          ctx.state.focus = `[data-action="set-theme"][data-theme-id="${theme.id}"]`; // the view is rebuilt below
          await ctx.rerender();
        });
      },
    })));
  }
  const name = THEMES.find((theme) => theme.id === chosen).name;
  return [
    fold(ctx, "theme", h(
      "section",
      { class: "card", "aria-label": "Theme", "data-region": "theme" },
      h("h2", {}, "Theme"),
      h("ul", { class: "theme-list" }, rows),
    ), h("p", {}, name)),
    h(
      "div",
      { class: "card setting-row", "aria-label": "True black", "data-region": "true-black" },
      h("h2", {}, "True black"),
      blackSwitch,
    ),
  ];
}

// How many days a week the streak needs. A tap saves at once.
async function streakSection(ctx) {
  const chosen = await ctx.services.logger.getStreakGoal();
  const choices = Array.from({ length: STREAK_GOAL.max - STREAK_GOAL.min + 1 }, (_, i) => STREAK_GOAL.min + i);
  const buttons = choices.map((days) => button(String(days), {
    "aria-pressed": String(days === chosen),
    "aria-label": `${days} days a week`,
    "data-action": "set-streak-goal",
    "data-days": String(days),
    onClick: async () => {
      await ctx.services.logger.setStreakGoal(days);
      ctx.state.focus = `[data-action="set-streak-goal"][data-days="${days}"]`; // the view is rebuilt below
      await ctx.rerender();
    },
  }));
  return fold(ctx, "streak", h(
    "div",
    { class: "card", "aria-label": "Weekly streak", "data-region": "streak-goal" },
    h("h2", {}, "Weekly streak goal"),
    h("p", { class: "muted" }, "Days a week with a workout that keep the streak going. A higher goal starts this week; a lower one also counts for past weeks."),
    segments("streak", "Days a week", buttons, choices.indexOf(chosen)),
  ), h("p", {}, `${chosen} days`));
}

// Where feedback goes. A plain mailto link: the app sends nothing itself; the person's email app shows the whole message
// and they choose whether to send it.
const FEEDBACK_ADDRESS = "feedback@apogeelift.com";
export const FEEDBACK_LINK = `mailto:${FEEDBACK_ADDRESS}?subject=Apogee%20feedback`; // the inbox's note uses it too

function feedbackRow() {
  return h(
    "div",
    { class: "card feedback-row", "data-region": "feedback" },
    h("p", { class: "muted" }, "This opens your email app, so we'll see your address. We only use it to reply."),
    h(
      "a",
      { href: FEEDBACK_LINK, "data-action": "send-feedback" },
      h("span", {}, "Send feedback"),
      h("span", { class: "feedback-address" }, FEEDBACK_ADDRESS),
    ),
  );
}

// What leaves the phone and what does not. Each sentence is a promise: change it when the app, its host or the way
// feedback is handled changes (an AI reading the inbox must be said here and above the link first, see DECISIONS.md).
function privacySection(ctx) {
  return fold(ctx, "privacy", h(
    "section",
    { class: "card privacy", "aria-label": "Privacy", "data-region": "privacy" },
    h("h2", {}, "Privacy"),
    h("p", {}, "Your workouts, settings and ranking details are stored on this phone. Apogee never sends them anywhere. A backup file goes only where you save or share it."),
    h("p", {}, "No account, ads, analytics or trackers."),
    h("p", {}, "The app is hosted on GitHub Pages. GitHub logs your IP address for security when the app loads or checks for updates. We don't see those logs."),
    h("p", {}, "If you email feedback, we see your address and what you write. We only use it to reply, delete the email once it's dealt with, and keep no mailing list."),
  ));
}

// Frequently asked questions (src/domain/faq.js): one row, and under it a row for each question that opens its answer.
function faqSection(ctx) {
  const items = FAQ.map(({ id, question, answer }) => fold(ctx, `faq-${id}`, h(
    "div",
    { class: "card faq-item", "data-region": `faq-${id}` },
    h("h2", {}, question),
    answer.map((line) => h("p", {}, line)),
  )));
  return fold(ctx, "faq", h(
    "section",
    { class: "card faq", "aria-label": "FAQ", "data-region": "faq" },
    h("h2", {}, "FAQ"),
    items,
  ));
}

// One group of the list: its label, its rows in one rounded box, and a line under it where a row needs explaining.
function group(name, label, rows, { above = [], note = null } = {}) {
  const box = h("div", { class: "settings-box", "data-grows": "" }, rows);
  flowKeys(box, `settings-${name}`);
  const part = h(
    "div",
    { class: "settings-group", "data-region": `settings-${name}` },
    h("h3", { class: "settings-label" }, label),
    above,
    box,
    note === null ? null : h("p", { class: "muted settings-note" }, note),
  );
  flowKeys(part, `group-${name}`);
  return part;
}

export async function renderSettingsView(ctx) {
  const { state, services } = ctx;
  if (strongIsOpen(ctx)) return renderStrongPage(ctx);
  const unitButtons = WEIGHT_UNITS.map((unit) => button(unit, {
    "aria-pressed": String(unit === ctx.unit),
    "data-action": "set-unit",
    "data-unit": unit,
    onClick: async () => {
      state.unit = await services.logger.setPreferredUnit(unit);
      state.log.formUnit = null;
      state.focus = `[data-action="set-unit"][data-unit="${unit}"]`; // the view is rebuilt below
      await ctx.rerender();
    },
  }));
  let streakCard;
  try {
    streakCard = await streakSection(ctx);
  } catch (error) {
    streakCard = h("p", { class: "error", role: "alert" }, `The weekly streak setting could not be shown: ${error.message}`);
  }
  // A failure in the Backup section must not take the unit toggle down with it.
  let backup = null;
  let backupFailed = null;
  try {
    backup = await renderBackupView(ctx);
  } catch (error) {
    backupFailed = h("p", { class: "error", role: "alert" }, `The Backup section could not be shown: ${error.message}`);
  }
  // Nor may a failure in the hidden list.
  let hiddenSection;
  try {
    const section = await hiddenExercisesSection(ctx);
    const count = section.querySelectorAll("li[data-exercise-id]").length;
    hiddenSection = fold(ctx, "hidden", section, h("p", {}, String(count)));
  } catch (error) {
    hiddenSection = h("p", { class: "error", role: "alert" }, `The hidden exercises could not be shown: ${error.message}`);
  }
  const backupRow = backup === null ? backupFailed : fold(ctx, "backup", h(
    "section",
    { class: "card", "aria-label": "Backup section" },
    h("h2", { tabindex: "-1", "data-region": "backup-heading" }, "Back up"),
    backup.exportCard,
  ), h("p", {}, backup.lastSaved));
  if (backup !== null) flowKeys(backupRow.querySelector(".fold-body"), "backup");
  const view = h(
    "section",
    { class: "view", "aria-label": "Settings", "data-flows": "", "data-page": "list", "data-depth": "0" },
    h("h2", { class: "page-title" }, "Settings"),
    group("workout", "Workout", [
      h(
        "div",
        { class: "card setting-row", "aria-label": "Weight unit" },
        h("h2", {}, "Weight unit"),
        segments("unit", "Display unit", unitButtons, WEIGHT_UNITS.indexOf(ctx.unit)),
      ),
      streakCard,
      soundsRow(),
    ], { note: `The unit sets how weights are shown. Weights are stored as you entered them and never change. ${SOUND_NOTE}` }),
    group("rankings", "Rankings", rankingsRows(ctx), { note: `${state.rankings.on ? "Settings now opens from the top, beside the bell. " : "Adds a tab with a strength rank for each muscle, for your weight and age. "}${RANKINGS_NOTE}${state.rankings.on ? ` ${CERTAINTY_NOTE}` : ""}` }),
    group("look", "Look", themeSection(ctx)),
    group("data", "Your data", [backupRow, backup?.restore, strongRow(ctx), hiddenSection], { above: backup !== null && !backup.about ? backup.messages : [] }),
    group("about", "About", [faqSection(ctx), privacySection(ctx), feedbackRow(), backup?.storage, backup?.offline], { above: backup?.about ? backup.messages : [] }),
    h("p", { class: "muted settings-note settings-credit" }, "The 3D body in the Body tab and on the rank-up screen is adapted from ecorche by Charleeh, BodyParts3D (DBCLS) and Z-Anatomy (Gauthier Kervyn), and reshaped for Apogee. ", h("a", { href: "./assets/body/rank-body-LICENSE.txt", target: "_blank", rel: "noopener" }, "CC BY-SA 4.0")),
    h("p", { class: "muted", "data-region": "app-version" }, `Apogee ${APP_VERSION}`),
    h("p", { class: "muted settings-note" }, "Your data stays on this phone."),
  );
  flowKeys(view, "settings");
  return view;
}
