// A workout's or an exercise's note, typed where it stands: one line of text that wraps. Enter (Done) or leaving the
// field saves it, Escape puts the saved text back. Saving draws nothing: a redraw could replace the button being tapped.

import { h } from "./dom.js";
import { NOTES_MAX_LENGTH } from "../domain/model.js";

// `save(text)` stores it and resolves the stored text. `props` go on the textarea (data-field, aria-label and so on).
export function noteField(ctx, saved, save, { hidden = false, ...props } = {}) {
  const log = ctx.state.log;
  const copy = h("span", { class: "note-copy", "aria-hidden": "true" }, saved);
  const input = h("textarea", {
    class: "note-input", rows: "1", "data-saved": saved, maxlength: NOTES_MAX_LENGTH, autocomplete: "off", enterkeyhint: "done",
    ...props,
    onInput: () => { copy.textContent = input.value; },
    onKeydown: (event) => {
      if (event.key === "Enter" && !event.isComposing) {
        event.preventDefault();
        input.blur(); // leaving the field saves it (change)
      } else if (event.key === "Escape") {
        event.preventDefault();
        input.value = copy.textContent = input.dataset.saved;
        input.blur();
      }
    },
    onChange: () => {
      const typed = input.value;
      // The same queue as the workout's title: the next drawing waits for it before reading the session.
      const saving = Promise.resolve(log.titleSave).then(() => save(typed)).then((stored) => {
        input.dataset.saved = stored;
        if (input.value === typed) input.value = copy.textContent = stored; // spaces and line breaks are tidied
      }).catch((error) => {
        log.error = error.message;
        input.dataset.saved = input.value; // not stored; the redraw shows the stored note and the message
        ctx.rerenderInBackground();
      }).finally(() => { if (log.titleSave === saving) log.titleSave = null; });
      log.titleSave = saving;
    },
  });
  input.value = saved;
  return h("div", { class: "note-grow", hidden }, copy, input);
}
