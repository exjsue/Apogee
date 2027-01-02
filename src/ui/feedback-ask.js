// The friendly feedback note in the inbox: once, after a few workouts. "Send feedback" or "No thanks" ends it for good.
// It sends nothing itself: the link is the same mailto link as the one in Settings, under About.
// Where it stands is a display preference in localStorage, not IndexedDB, and not in backups:
// absent (never seen: the bell has its quiet dot), "seen" (no dot, the note stays) or "done" (never again).

import { h, button } from "./dom.js";
import { FEEDBACK_LINK } from "./settings-view.js";

export const FEEDBACK_ASK_KEY = "apogee.feedback-ask";

// The browser tests pass a store of their own, so they never touch the live app's storage.
export function createFeedbackAskStore(storage = globalThis.localStorage) {
  return {
    read() {
      try {
        return storage.getItem(FEEDBACK_ASK_KEY);
      } catch {
        return "done"; // storage blocked: an answer could not be kept, so do not ask
      }
    },
    write(value) {
      try {
        storage.setItem(FEEDBACK_ASK_KEY, value);
      } catch {
        // not saved: the note comes back next time the app opens
      }
    },
  };
}

// done(): called when the person has answered, either way.
export function feedbackAskParts(done) {
  return [
    h("span", {},
      h("strong", {}, "How's Apogee treating you?"),
      h("br"),
      "If something bugs you, is missing or works nicely, we'd love to hear it. No rush.",
      h("br"),
      h("span", { class: "muted feedback-ask-note" }, "This opens your email app, so we'll see your address. We only use it to reply."),
    ),
    h("a", {
      class: "feedback-ask-send",
      href: FEEDBACK_LINK,
      "data-action": "feedback-ask-send",
      onClick: () => setTimeout(done, 0), // after the link has been followed
    }, "Send feedback"),
    button("No thanks", { class: "small", "data-action": "feedback-ask-dismiss", onClick: done }),
  ];
}
