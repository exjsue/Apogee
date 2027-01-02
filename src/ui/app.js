// Mounts the app into `root`. The services are passed in, so the same UI runs
// against the real database and, in the browser tests, against a test one:
//   { logger, backup, downloadBlob, readFileAsText, persistence, offline }
// `persistence` is { getStatus(), check() } (src/app/persistence.js); without it the
// Storage card shows no status and no button.
// `offline` (src/app/offline.js) is optional: without it there is no update
// notice in the inbox and no Offline section.
// Options: `body3d` loads the Body tab's 3D figure (default: the real one,
// src/ui/body-3d.js); null draws the 2D diagram instead. `notes` keeps which version's
// What's new was last read (default: localStorage, src/ui/inbox-view.js), `stopwatch` the running
// stopwatch of a timed set (default: localStorage too, src/ui/stopwatch.js), `feedbackAsk` where the inbox's feedback
// note stands (default: localStorage too, src/ui/feedback-ask.js).

import { flow, leaveTab, making, measureFlow, measureTab, noteKnobs } from "./motion.js";
import { h, button } from "./dom.js";
import { renderLogView, freshLogState, releasePage } from "./workout-view.js";
import { goBack, installBackSwipe } from "./back-gesture.js";
import { listenForTaps } from "./sound.js";
import { armRestSound } from "./rest-sound.js";
import { showNote } from "./toast.js";
import { openSheet, sheetButton } from "./action-sheet.js";
import { openStrong } from "./strong-view.js";
import { RANKINGS_NOTE } from "./rankings-settings.js";
import { rowIsOpen } from "./swipe-row.js";
import { renderHistoryView, freshHistoryState } from "./history-view.js";
import { freshBackupState } from "./backup-view.js";
import { renderExercisesView, freshExercisesState } from "./exercises-view.js";
import { renderBodyView, freshBodyState } from "./body-view.js";
import { renderRankingsView, freshRanksState } from "./rankings-view.js";
import { renderSettingsView, APP_VERSION } from "./settings-view.js";
import { renderInboxView, createNotesStore } from "./inbox-view.js";
import { createFeedbackAskStore, feedbackAskParts } from "./feedback-ask.js";
import { isFeedbackAskDue } from "../domain/feedback-ask.js";
import { loadBody3d } from "./body-3d.js";
import { createStopwatchStore } from "./stopwatch.js";
import { svgIcon } from "./svg-icon.js";
import { isReminderDue, REMINDER_SNOOZE_DAYS } from "../domain/backup-reminder.js";
import { hasUnreadNotes } from "../domain/changelog.js";
import { standFor } from "./rank-busts.js";

// Rankings is optional (off until it is turned on in Settings). While it is on, it has Settings' place in the bar, and
// Settings opens from the top, beside the bell: five buttons at most.
const TABS = [
  { id: "log", label: "New", icon: "plus", render: renderLogView },
  { id: "history", label: "History", icon: "clock", render: renderHistoryView },
  { id: "exercises", label: "Exercises", icon: "book", render: renderExercisesView },
  { id: "body", label: "Body", icon: "person", render: renderBodyView },
  { id: "rankings", label: "Rankings", icon: "rank", render: renderRankingsView },
  { id: "settings", label: "Settings", icon: "sliders", render: renderSettingsView },
];

// The inbox is drawn like a tab (it slides in from the right) but has no button in the tab bar: the bell opens it.
const INBOX = "inbox";

export async function mountApp(root, services, { body3d = loadBody3d, notes = createNotesStore(), stopwatch = createStopwatchStore(), feedbackAsk = createFeedbackAskStore() } = {}) {
  // state.focus counts its writes, so a render can tell a request handed back to it from one made after that.
  let focusRequest = null;
  let focusWrites = 0;
  const state = {
    tab: "log",
    unit: await services.logger.getPreferredUnit(),
    rankings: await services.logger.getRankings(), // as stored; whoever changes them puts the answer here
    get focus() { return focusRequest; },
    set focus(selector) { focusRequest = selector; focusWrites += 1; },
    log: freshLogState(),
    history: freshHistoryState(),
    backup: freshBackupState(),
    exercises: freshExercisesState(),
    body: freshBodyState(),
    ranks: freshRanksState(),
    inboxFrom: "log", // the tab the inbox goes back to
    notesSince: null, // the last-read version when the inbox was opened: its newer entries are marked New
  };

  // The one way to change tab (the tab buttons and the reminder's button), so that every change fades in.
  async function selectTab(id) {
    if (state.tab !== id) {
      const order = TABS.map((tab) => tab.id);
      // the side the new tab comes in from; the inbox is deeper than every tab, so it comes in from the right and leaves to it
      if (id === INBOX) state.from = "right";
      else if (state.tab === INBOX) state.from = "left";
      else state.from = order.indexOf(id) > order.indexOf(state.tab) ? "right" : "left";
      if (id === INBOX) {
        state.inboxFrom = state.tab;
        state.notesSince = notes.lastRead();
      }
      if (state.tab === "rankings") state.ranks = freshRanksState(); // it opens on the ranks, read again
      state.log.seen = null; // a new screen: its rows do not animate one by one
      state.body.selected = null; // an open muscle panel is not kept when the Body tab is left
      state.enter = true; // the new tab fades in, once
      askPickerFocus(null); // a picker focus request not used yet would otherwise fire on the way back (the picker stays open)
      releasePage(); // the picker sheet's lock on the page (the New tab sets it again when it draws the sheet), and what lies over the page
    }
    state.tab = id;
    tabBar.dataset.active = id; // the icon lights up now, not when the render finishes
    await render();
  }

  const tabButton = (tab, props, size = 26) => button([svgIcon(tab.icon, { size }), h("span", { class: "visually-hidden" }, tab.label)], {
    ...props,
    "data-action": "tab",
    "data-tab": tab.id,
    // The open tab, tapped again: one screen back, or to the top when this is already its first one.
    onClick: () => {
      if (state.tab !== tab.id) return selectTab(tab.id);
      if (goBack(view)) return undefined;
      const still = view.ownerDocument.defaultView.matchMedia("(prefers-reduced-motion: reduce)").matches;
      return view.ownerDocument.scrollingElement.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
    },
  });
  const tabButtons = TABS.map((tab) => tabButton(tab, { class: "tab" }));
  const topSettings = tabButton(TABS.find(({ id }) => id === "settings"), { class: "bell" }, 22);
  const tabBar = h("nav", { class: "tabs", "aria-label": "Sections", "data-active": state.tab });
  // Which buttons there are; run at each drawing, as the choice is made in Settings.
  function placeTabs() {
    const { on } = state.rankings;
    if (tabBar.childElementCount > 0 && topSettings.isConnected === on) return;
    tabBar.replaceChildren(...tabButtons.filter(({ dataset }) => dataset.tab !== (on ? "settings" : "rankings")));
    if (on) bell.before(topSettings);
    else topSettings.remove();
  }
  const view = h("main", { id: "view", tabindex: "-1" });

  // While something is typed on a touch screen the tab bar gives its room to the keyboard (app.css). Worked out again
  // after every drawing too, because a field that is removed does not always report losing focus.
  const markTyping = () => {
    const active = document.activeElement;
    tabBar.classList.toggle("is-typing", active !== null && view.contains(active) && active.matches('input[type="text"], input[type="search"], textarea'));
  };
  view.addEventListener("focusin", markTyping);
  view.addEventListener("focusout", markTyping);
  installBackSwipe(view);
  listenForTaps(document, () => true);
  // A title or note is saved when its field is left. Switching to another app does not leave it, and the phone may
  // close the app while it is away, so what is typed is saved as the app goes to the background.
  document.addEventListener("visibilitychange", () => {
    const field = document.activeElement;
    if (document.visibilityState !== "hidden" || field === null || !view.contains(field)) return;
    if (field.matches(".title-input, .note-input") && field.value !== field.dataset.saved) field.dispatchEvent(new Event("change"));
  });

  // The bell, top right: opens the inbox. Its dot says something is waiting there: solid for a notice (a new version, the
  // backup reminder), quieter for What's new notes not read yet.
  const bellDot = h("span", { class: "bell-dot", "aria-hidden": "true", hidden: true });
  const bell = button([svgIcon("bell", { size: 22 }), bellDot], {
    class: "bell",
    "data-action": "open-inbox",
    "aria-label": "Inbox",
    onClick: () => (state.tab === INBOX ? undefined : selectTab(INBOX)),
  });
  // Shown in the inbox when there is no notice.
  const noNotices = h("p", { class: "muted", "data-region": "no-notices" }, "Nothing needs your attention.");
  // The notices are kept from drawing to drawing (they change without one). A page that leaves the screen becomes a
  // picture that is stripped of its actions (motion.js), so the one on screen first gets copies, and the live notices go
  // on to the new page.
  let notices;
  const keepNotices = () => {
    for (const notice of notices) if (view.contains(notice)) notice.replaceWith(notice.cloneNode(true));
  };
  function updateBell() {
    const count = [banner, reminder].filter((notice) => !notice.hidden).length;
    const unread = state.tab !== INBOX && hasUnreadNotes(notes.lastRead());
    const asking = !feedback.hidden && feedbackAsk.read() === null; // a note not seen yet: the quiet dot, never counted
    bellDot.hidden = count === 0 && !unread && !asking;
    bellDot.dataset.kind = count > 0 ? "notice" : "notes";
    const said = count > 0 ? `, ${count} ${count === 1 ? "notice" : "notices"}` : unread ? ", new update notes" : "";
    bell.setAttribute("aria-label", `Inbox${said}`);
    bell.setAttribute("aria-current", state.tab === INBOX ? "page" : "false");
    noNotices.hidden = count > 0 || !feedback.hidden;
  }

  // The update notice, in the inbox. It appears only when a new version is waiting (or this
  // tab is running older code after another tab updated), and the only thing
  // that activates the new version is the click on its Reload button.
  const banner = h("div", { class: "banner", role: "status", hidden: true, "data-region": "update-banner" });
  function showBanner(offlineState) {
    if (offlineState.updateAvailable) {
      const problem = h("span", { class: "banner-error", role: "alert", hidden: true });
      banner.replaceChildren(
        h("span", {}, "Update available. Reloading switches to the new version; your workouts are not changed."),
        button("Reload", {
          class: "small primary",
          "data-action": "apply-update",
          onClick: async () => {
            problem.hidden = true;
            try {
              await services.offline.applyUpdate();
            } catch (error) {
              problem.textContent = error.message;
              problem.hidden = false;
            }
          },
        }),
        problem,
      );
      banner.hidden = false;
    } else if (offlineState.updatedElsewhere) {
      banner.replaceChildren(
        h("span", {}, "The app was updated in another tab. Reload this tab to use the new version."),
        button("Reload", { class: "small primary", "data-action": "reload-app", onClick: () => services.offline.reload() }),
      );
      banner.hidden = false;
    } else {
      banner.replaceChildren();
      banner.hidden = true;
    }
    updateBell();
  }
  // The backup reminder, in the inbox (the bell has a dot while it is due); hidden when the
  // rule (src/domain/backup-reminder.js) says so, or after a dismissal.
  const reminder = h("div", { class: "banner", role: "status", hidden: true, "data-region": "backup-reminder" });
  async function refreshReminder() {
    const inputs = await services.backup.getReminderInputs();
    const due = isReminderDue({ now: new Date(), ...inputs });
    if (!due) {
      if (!reminder.hidden) making(reminder, () => { reminder.hidden = true; });
      reminder.replaceChildren();
      updateBell();
      return;
    }
    const message = inputs.lastExportAt === null
      ? "You have logged workouts but never confirmed a backup. Export one and tap \"I saved the file\"."
      : "Your last confirmed backup is more than 14 days old. Export again and tap \"I saved the file\".";
    const fill = () => reminder.replaceChildren(
      h("span", {}, message),
      button("Go to Backup", {
        class: "small primary",
        "data-action": "reminder-backup",
        onClick: () => {
          state.focus = '[data-region="backup-heading"]'; // the Backup section is in Settings
          if (state.strong) state.strong.open = false; // its page would be drawn in place of the Settings list
          (state.openSections ??= new Set()).add("backup"); // and opened, not just scrolled to (fold.js)
          return selectTab("settings");
        },
      }),
      button(`Dismiss (back in ${REMINDER_SNOOZE_DAYS} days)`, {
        class: "small",
        "data-action": "reminder-dismiss",
        onClick: async () => {
          await services.backup.dismissReminder(new Date());
          await render();
        },
      }),
    );
    if (!reminder.hidden) {
      fill();
    } else {
      making(reminder, () => {
        fill();
        reminder.hidden = false;
      });
    }
    updateBell();
  }

  // The feedback note, in the inbox (src/ui/feedback-ask.js): after a few workouts, and never again once answered.
  const feedback = h("div", { class: "banner feedback-ask", hidden: true, "data-region": "feedback-ask" });
  function endFeedbackAsk() {
    feedbackAsk.write("done");
    making(feedback, () => { feedback.hidden = true; });
    updateBell();
  }
  async function refreshFeedbackAsk() {
    const due = feedbackAsk.read() !== "done" && isFeedbackAskDue(await services.logger.listWorkouts());
    if (due && feedback.childElementCount === 0) feedback.replaceChildren(...feedbackAskParts(endFeedbackAsk));
    feedback.hidden = !due;
    updateBell();
  }

  notices = [banner, reminder, feedback, noNotices];
  if (services.offline) {
    services.offline.onChange(showBanner);
    showBanner(services.offline.getState());
  }
  updateBell();

  root.replaceChildren(
    h(
      "header",
      { class: "top" },
      h("h1", {}, "Apogee"),
      bell,
    ),
    view,
    tabBar, // fixed at the bottom of the screen (app.css); last in the page, so it is also last in the tab order
  );

  placeTabs();

  // Every render in flight, so a caller (a test, mostly) can wait until the UI
  // has finished reading from the database before the database is closed.
  const inFlight = new Set();
  function render() {
    if (waiting !== null) {
      clearInterval(waiting); // this drawing is the one a waiting background redraw was for
      waiting = null;
    }
    const running = renderNow();
    inFlight.add(running);
    running.finally(() => inFlight.delete(running)).catch(() => {});
    return running;
  }
  // A redraw nobody asked for (a timer running out, the storage answer arriving) must never
  // replace a field being typed in or discard unsaved text. While one exists it waits, and
  // draws when the person has left the field and what they typed is saved.
  function typingInView() {
    const active = document.activeElement;
    if (active !== null && view.contains(active) && active.matches("input, textarea, select")) return true;
    if (view.querySelector(".custom-form, .filter-menu:not([hidden])") !== null) return true; // the form's ticks are not saved anywhere; an open menu would close
    if (rowIsOpen(view)) return true; // a set that is being swiped
    return [...view.querySelectorAll("input[data-saved], textarea[data-saved]")].some((el) => el.value !== el.dataset.saved);
  }
  let waiting = null;
  function renderInBackground() {
    if (!typingInView()) return render();
    if (waiting === null) {
      waiting = setInterval(() => {
        if (!view.isConnected) {
          clearInterval(waiting);
          waiting = null;
        } else if (!typingInView()) render(); // render() ends the wait
      }, 250);
    }
    return Promise.resolve();
  }
  async function idle() {
    while (inFlight.size > 0) await Promise.allSettled([...inFlight]);
  }

  const places = new Map(); // tab -> how far it was scrolled
  let drawnTab = null;
  let latest = 0;
  let done = 0; // the newest render that has finished, focus and all
  // The request a superseded render handed back to state.focus, for a newer render still in flight: who handed it
  // back, and focusWrites just after.
  let carried = null;
  // The picker's focus request: a selector inside its list, focused once its rows are drawn (state.focus cannot, the
  // rows do not exist yet). Each render gets its own request object, holding what was asked for before it started or
  // what the render it replaces had not used. Starting a render, or asking again, empties the older object, so a stale
  // render can never move focus. askedPickerFocus is undefined while nothing was asked since the newest render started.
  let pickerFocus = { selector: null };
  let askedPickerFocus;
  const askPickerFocus = (selector) => {
    pickerFocus.selector = null;
    askedPickerFocus = selector;
  };
  async function renderNow() {
    const mine = ++latest;
    const ownPickerFocus = { selector: askedPickerFocus === undefined ? pickerFocus.selector : askedPickerFocus };
    pickerFocus.selector = null;
    pickerFocus = ownPickerFocus;
    askedPickerFocus = undefined;
    // A render owns the focus request that existed when it started. An older render still waiting on the
    // reminder must not take a request made after that (its view is about to be replaced).
    const focus = state.focus;
    state.focus = null;
    carried = null;
    const attached = []; // run right after this render's content is in the page; never run if a newer render takes over
    const context = {
      afterAttach: (callback) => attached.push(callback),
      services,
      state,
      body3d,
      stopwatch,
      unit: state.unit,
      rerender: render,
      selectTab,
      isCurrent: () => mine === latest, // false once a newer render has started; a picker's late read checks it
      askPickerFocus, // for the next render's picker; null cancels any request not used yet
      // This render's picker focus request, once: the selector, or null if there is none or a newer render has started.
      takePickerFocus: () => {
        const { selector } = ownPickerFocus;
        ownPickerFocus.selector = null;
        return mine === latest ? selector : null;
      },
      ownFocus: focus !== null, // this render has its own focus target (state.focus), so a picker must not move focus
      rerenderInBackground: renderInBackground,
      // The import itself already removed the planned sets and the running timer
      // (in its own transaction); this resets what the screens remember.
      resetAfterImport: async () => {
        armRestSound(null);
        if (typeof state.log.stopTicker === "function") state.log.stopTicker();
        if (typeof state.log.stopElapsed === "function") state.log.stopElapsed();
        state.log = freshLogState();
        state.history = freshHistoryState();
        state.exercises = freshExercisesState();
        state.strong = null; // its choices point at exercises that may be gone
        askPickerFocus(null); // the fresh log state had no focus request either
        // A file with settings replaced the kg/lb unit, which is read once at start; the targets are read on each use.
        state.unit = await services.logger.getPreferredUnit();
      },
    };
    let content;
    try {
      if (state.tab === INBOX) {
        keepNotices();
        context.inbox = { notices, since: state.notesSince, back: () => selectTab(state.inboxFrom) };
        content = renderInboxView(context);
      } else {
        standFor(state.rankings.standards); // some rank names and pictures go by them
        content = await TABS.find((tab) => tab.id === state.tab).render(context);
      }
    } catch (error) {
      content = h("p", { class: "error", role: "alert" }, `Something went wrong: ${error.message}`);
    }
    if (mine !== latest) { // a newer render has taken over
      // Pass the request on to the newer render, unless that has already finished or a newer request was made.
      if (focus !== null && state.focus === null && done < latest) {
        state.focus = focus;
        carried = { from: mine, writes: focusWrites };
      }
      return;
    }
    keepNotices();
    if (state.tab !== "log" && typeof state.log.stopElapsed === "function") state.log.stopElapsed(); // the clock runs only on the Log tab
    if (state.enter) {
      content.dataset.anim = "tab"; // see the motion block in app.css
      if (state.from !== undefined && content.querySelector(".sheet") === null) content.dataset.from = state.from; // a sheet is fixed to the screen: its page must not move
      state.enter = false;
    } else {
      // A panel or form fades in only if it is new: its key (data-enter) was not on screen in the drawing
      // being replaced. A redraw with it still open leaves it unmarked, so it does not replay.
      const shown = new Set([...view.querySelectorAll("[data-enter]")].map((element) => element.dataset.enter));
      for (const element of content.querySelectorAll("[data-enter]")) {
        if (!shown.has(element.dataset.enter)) element.dataset.anim = "in";
      }
    }
    const entering = content.dataset.anim === "tab";
    const swaps = content.dataset.swaps !== undefined; // one part of a tab for another, under the same heading (body-view.js)
    noteKnobs(view);
    const before = entering || swaps ? null : measureFlow(view);
    const leaving = entering || swaps ? measureTab(view) : null;
    if (swaps) leaving?.root.firstElementChild.classList.add("is-unseen"); // the heading is on the new one too
    const scroller = view.ownerDocument.scrollingElement;
    if (drawnTab !== state.tab && drawnTab !== null) places.set(drawnTab, scroller.scrollTop); // each tab keeps its place
    const note = [...content.querySelectorAll(".pop-note")].find((one) => one.closest(".sheet") === null); // floats over the tab bar instead of standing in the page; one in a sheet stays there
    note?.remove();
    view.replaceChildren(content);
    placeTabs();
    if (note) showNote(view.parentElement, note);
    if (drawnTab !== state.tab && drawnTab !== null) scroller.scrollTop = places.get(state.tab) ?? 0;
    drawnTab = state.tab;
    attached.forEach((callback) => callback());
    flow(view, before);
    leaveTab(view, leaving);
    if (state.tab === INBOX) notes.markRead(APP_VERSION); // the notes were in sight
    await refreshFeedbackAsk().catch(() => {
      feedback.hidden = true;
      updateBell();
    });
    if (state.tab === INBOX && !feedback.hidden) feedbackAsk.write("seen");
    // A failed read only hides the reminder; it never blocks the tab.
    await refreshReminder().catch(() => {
      reminder.hidden = true;
      updateBell();
    });
    tabBar.dataset.active = state.tab; // converge on state.tab even if a tap was superseded
    [...tabButtons, topSettings].forEach((element) => {
      const current = element.dataset.tab === state.tab;
      element.setAttribute("aria-current", current ? "page" : "false");
    });
    done = Math.max(done, mine);
    let wanted = focus; // this render's own request was cleared at the start; a newer one is left alone
    if (carried !== null && carried.from < mine) {
      if (carried.writes === focusWrites) { // nothing asked since the hand-back
        wanted ??= state.focus;
        state.focus = null;
      }
      carried = null;
    }
    if (wanted !== null) {
      const target = view.querySelector(wanted);
      if (target) target.focus({ preventScroll: content.classList.contains("is-turning") || target.closest(".edit-bar") !== null }); // sliding in from the side, or always in sight: nothing to scroll to
    }
    markTyping();
  }

  await render();
  // Asked once, at launch (src/app/welcome.js). Every way of leaving the sheet is an answer: closing
  // it is "Not now". Turning it on goes to the Rankings tab, which asks for the details it needs.
  // `strong`: then ask about a Strong import too, before going anywhere; taking that up opens its page instead.
  function offerRankings({ strong = false } = {}) {
    let answered = false;
    const answer = async (on) => {
      if (answered) return;
      answered = true;
      if (!strong) sheet.close({ focus: false }); // otherwise the next question takes this sheet's place
      state.rankings = await services.logger.setRankings({ on });
      const go = async () => { if (on) await selectTab("rankings"); };
      if (!strong) return go();
      offerStrong(go);
    };
    const sheet = openSheet({
      root,
      region: "rankings-offer",
      title: "Turn on Rankings?",
      focus: '[data-action="rankings-offer-on"]',
      onClose: () => { answer(false).catch(() => {}); }, // a failed save only means it is asked again
      content: [
        h("p", {}, "A strength rank for each muscle and one overall, based on your sets, body weight and age. You can change this any time in Settings."),
        h("p", { class: "muted" }, RANKINGS_NOTE),
        sheetButton("Turn on Rankings", { class: "primary", "data-action": "rankings-offer-on", onClick: () => answer(true) }),
        sheetButton("Not now", { "data-action": "rankings-offer-off", onClick: () => answer(false) }),
      ],
    });
  }

  // The second first-launch question. `otherwise` is where "Not now", or closing the sheet, leads.
  function offerStrong(otherwise) {
    let answered = false;
    const answer = async (yes) => {
      if (answered) return;
      answered = true;
      sheet.close({ focus: false });
      if (!yes) return otherwise();
      openStrong(state);
      await selectTab("settings");
    };
    const sheet = openSheet({
      root,
      region: "strong-offer",
      title: "Coming from Strong?",
      focus: '[data-action="strong-offer-import"]',
      onClose: () => { answer(false).catch(() => {}); },
      content: [
        h("p", {}, "Bring your workouts, sets and notes over from Strong\u2019s export file. The file never leaves this phone."),
        h("p", { class: "muted" }, "You can also do this later: Settings, then Your data."),
        sheetButton("Import from Strong", { class: "primary", "data-action": "strong-offer-import", onClick: () => answer(true) }),
        sheetButton("Not now", { "data-action": "strong-offer-off", onClick: () => answer(false) }),
      ],
    });
  }

  return { render, renderInBackground, offerRankings, state, idle };
}
