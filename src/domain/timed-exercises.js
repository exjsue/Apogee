// Which exercises are logged as a time instead of reps when they were never logged before: holds, carries, stretches,
// foam rolling and cardio. Once an exercise has been logged, its last session decides (kindOf in src/app/logger.js).
// Pure: no DOM, no storage.

const TIMED_MOVEMENTS = new Set(["plank", "stretch", "foam-roll", "carry", "cardio"]);
const TIMED_IDS = new Set([
  "Side_Bridge", "apogee-copenhagen-plank", "apogee-copenhagen-plank-short-lever", "apogee-dead-hang", "apogee-fat-bar-hold",
  "apogee-hollow-body-hold", "apogee-isometric-recline-curl-hold", "apogee-l-sit", "apogee-long-lever-plank",
  "apogee-wall-sit", "apogee-weighted-plank",
]);
// Of those movements, the ones that are done for reps.
const REPS_IDS = new Set([
  "Push_Up_to_Side_Plank", "Spider_Crawl", "apogee-plank-shoulder-tap", "apogee-side-plank-hip-dip",
  "Ankle_Circles", "Dynamic_Back_Stretch", "Dynamic_Chest_Stretch", "Elbows_Back", "Front_Leg_Raises", "Groiners",
  "Hip_Circles_prone", "Iron_Crosses_stretch", "Knee_Circles", "Lower_Back_Curl", "Pelvic_Tilt_Into_Bridge", "Rear_Leg_Raises",
  "Shoulder_Raise", "Side_Leg_Raises", "Standing_Hip_Circles", "Standing_Pelvic_Tilt", "Standing_Toe_Touches",
  "Toe_Touchers", "Torso_Rotation", "Windmills", "Wrist_Circles",
]);

export const isTimedByDefault = ({ id, baseMovementId }) => TIMED_IDS.has(id) || (TIMED_MOVEMENTS.has(baseMovementId) && !REPS_IDS.has(id));

// Is no added weight the normal way to do it? Then a timed set that has nothing to copy suggests 0, shown like any
// other suggestion and stored only by checking the set. A custom or loaded exercise suggests nothing.
export const isUsuallyUnweighted = ({ id, baseMovementId, equipment }) => id !== "apogee-weighted-plank"
  && (["bodyweight", "pull_up_bar", "foam_roll"].includes(equipment) || baseMovementId === "stretch" || baseMovementId === "cardio");
