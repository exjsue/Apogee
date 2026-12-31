// Object store and index names shared by both adapters, so they cannot drift apart.

// The name of the app's real IndexedDB database. It is defined here, once, and
// only src/ui/main.js uses it. No test may open or delete a database by this
// name: tests/guard.test.js fails if one tries. Changing this string would make
// the app open an empty database and look as if all data were lost.
export const APP_DB_NAME = "apogee";

// Ends the "saved by a newer version" messages shown when the database cannot be opened.
export const UPDATE_STEPS = "Update the app: close it fully (on an iPhone, swipe the Home Screen app away in the app switcher) "
  + "and open it again while online. It can take two launches, because the first may only download the new version "
  + "and the next one runs it.";

export const STORES = {
  exercises: { keyPath: "id" },
  workouts: { keyPath: "id" },
  entries: { keyPath: "id" },
  sets: { keyPath: "id" },
  meta: { keyPath: "key" },
  templates: { keyPath: "id" }, // schema version 4
};

// Index name equals the indexed field name.
export const INDEXES = {
  entries: ["workoutId"],
  sets: ["entryId"],
};

// Keys in meta for the session of the Log tab: the unchecked sets and the one
// running rest timer. Defined here so the store and the importer agree. Meta is
// never exported.
export const WORKOUT_META_KEYS = { plan: "workoutPlan", timer: "runningTimer" };

// The key in meta for the id of the stale workout the user chose to Continue. An import deletes it with the
// plan and the timer, so a restored unfinished workout is judged stale or not afresh.
export const CONTINUED_WORKOUT_KEY = "continuedWorkoutId";

// The settings in meta that travel in a backup (its settings section, src/backup/backup.js): the kg/lb display unit,
// the weekly set targets (src/domain/body-status.js) and the streak goal (src/domain/streak.js). An import of a file
// with that section replaces the unit and the targets, and the streak goal when the file has one (it is written only
// when it is not the default); a file without the section (made before 0.24) leaves them all. Defined here so the
// store and the backup agree. The weeks marked off for the streak travel there too, but belong to the workouts: every
// import replaces them, with none when the file has none.
export const SETTINGS_META_KEYS = { unit: "preferredUnit", targets: "muscleTargets", streak: "streakGoal", weeksOff: "streakWeeksOff" };
export const DEFAULT_PREFERRED_UNIT = "lb";

// The key in meta for the Rankings tab: whether it is shown, the rank names, the muscles left out, and the person's body
// weight, age bracket and men's or women's standards, and when the ranks were last reset (src/domain/rankings.js). It is NOT one of the settings above, on
// purpose: none of it is ever written to a backup, and an import leaves it alone (owner's decision, 2026-12-30).
export const RANKINGS_META_KEY = "rankings";

// The key in meta where a later catalog sync records which catalog version it applied. Meta only, never
// exported. Nothing writes it yet; an import deletes it, so the next sync runs again (and a sync must also
// check that the records are there, not trust this key alone).
export const CATALOG_VERSION_META_KEY = "catalogVersion";

// The code of the error a session write throws when the plan changed since it was
// read (see checkRevision in store.js). The logger reads again and retries.
export const SESSION_CONFLICT = "session-conflict";

// The code of the error an edit of a finished workout throws when the stored workout changed since the edit
// started (see checkUnchanged in store.js). Never retried: the user cancels and edits again.
export const WORKOUT_CHANGED = "workout-changed";
