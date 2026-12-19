// The inbox, opened by the bell at the top of the screen: notices that wait for the person (a new version to reload into,
// the backup reminder), then What's new, a few lines per version (src/domain/changelog.js). It is a page of its own, not a
// tab: the tab bar keeps its four tabs, and Back returns to the tab it was opened from.
// The notices are made and kept up to date by src/ui/app.js (they change without a redraw); this view only places them.
// Which version's notes were last read is a display preference kept in localStorage, not IndexedDB, and not in backups.
// Nothing here is sent anywhere.

import { h, button } from "./dom.js";
import { flowKeys } from "./motion.js";
import { CHANGELOG, isNewSince } from "../domain/changelog.js";

export const NOTES_KEY = "apogee.notes-read";

// Where the last-read version is kept. The browser tests pass one of their own, so they never touch the live app's storage.
export function createNotesStore(storage = globalThis.localStorage) {
  return {
    lastRead() {
      try {
        return storage.getItem(NOTES_KEY);
      } catch {
        return null; // storage blocked: the notes count as unread
      }
    },
    markRead(version) {
      try {
        storage.setItem(NOTES_KEY, version);
      } catch {
        // not saved (storage blocked): the dot comes back next time the app opens
      }
    },
  };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shortDate = (iso) => {
  const [year, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
};

function noteEntry(entry, since) {
  const fresh = isNewSince(entry, since);
  return h(
    "li",
    { class: "note", "data-version": entry.version },
    h(
      "div",
      { class: "note-head" },
      h("h3", {}, entry.version),
      fresh ? h("span", { class: "note-new", "data-region": "note-new" }, "New") : null,
      h("span", { class: "muted note-date" }, shortDate(entry.date)),
    ),
    h("ul", { class: "note-lines" }, entry.lines.map((line) => h("li", {}, line))),
  );
}

// ctx.inbox: { notices (the elements app.js keeps), since (the last-read version before this visit), back() }
export function renderInboxView(ctx) {
  const { notices, since, back } = ctx.inbox;
  const view = h(
    "section",
    { class: "view inbox", "aria-label": "Inbox", "data-flows": "" },
    h("div", { class: "actions inbox-bar" }, button("Back", { class: "small back-button", "data-action": "close-inbox", onClick: back })),
    h("h2", { class: "page-title" }, "Inbox"),
    h("div", { class: "inbox-notices", "data-region": "inbox-notices" }, ...notices),
    h("h2", { class: "section-divider", "data-region": "whats-new-heading" }, "What's new"),
    h("ol", { class: "notes", "data-region": "whats-new" }, CHANGELOG.map((entry) => noteEntry(entry, since))),
  );
  flowKeys(view, "inbox");
  return view;
}
