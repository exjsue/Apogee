// What the number in the weight box stands for, and how much a set really lifts. Weight is logged for one side (one
// dumbbell, one side of an iso-lateral machine or a two-stack cable), and one set of a one-sided exercise is both sides.
// Nothing here is stored: a set keeps the number that was typed, and only volume is multiplied, when it is shown.
// Decided from the default exercise's name and equipment. A custom exercise is left as typed.

const ONE_ARM = /one[- ]arm|single[- ]arm/;
const ONE_LEG = /lunge|split squat|step[- ]?up|single[- ]leg|one[- ]leg|pistol|b[- ]stance/;
const ALTERNATING = /alternat|see-?saw|renegade/;
const TO_A_SIDE = /side bend|windmill|suitcase|get-up|bent press|pallof|wood ?chop|(?<!barbell )concentration curl|kickback(?!.*two arms)|standing leg curl|cross-body triceps|dumbbell snatch|leaning dumbbell|side-lying incline/;
// One dumbbell or kettlebell that both hands (or the hips, or the feet) hold, so the number is all of it.
const ONE_FOR_BOTH = /goblet|pullover|plie|dumbbell swing|two-arm kettlebell swing|overhead dumbbell triceps extension|seated overhead dumbbell|one-dumbbell|dumbbell sumo|waiter|b[- ]stance|kettlebell (deadlift|front raise|romanian|sumo|overhead|tibialis)|halo|figure 8|pass between|pass through|glute bridge|hip thrust|dumbbell leg curl|dumbbell crunch|plyo push-up/;
// One dumbbell or kettlebell in one hand, without "one-arm" in the name.
const SINGLE = /concentration curl|kickback(?!.*two arms)|side bend|dumbbell snatch|leaning dumbbell|side-lying incline|suitcase|get-up|bent press|^(advanced )?kettlebell windmill|calf raise \(one leg\)|one-leg.*calf raise|one-leg kettlebell|cross-body triceps/;
// Both sides at once, each with its own weight.
const TWO_STACKS = /iso-lateral|cable.*(fly|iron cross|y-raise)|cross-cable|two-arm cable|two-arm bayesian/;
// Machines that take plates and are typed as one total. The catalog only says "machine", so this goes by name, and a
// machine that also comes with a weight stack is left out (a plain "Leg Press" may be either).
const PLATES = /plate-loaded|hack squat|pendulum (squat|leg press)|linear leg press|v-squat|super squat|d\.y\. row|viking press/;

const NONE = Object.freeze({ weight: null, eachSide: false, times: 1 });

// { weight: "dumbbell" | "kettlebell" | "side" | null, eachSide, times }. times: how many times over a set's
// weight × reps is lifted. A one-arm set done with one dumbbell and a two-dumbbell set are both 2.
export function weightEntry(exercise) {
  if (!exercise || exercise.isCustom === true || exercise.baseMovementId === "stretch") return NONE;
  const name = exercise.name.toLowerCase();
  const { equipment } = exercise;
  const bell = equipment === "dumbbell" || equipment === "kettlebell";
  const oneArm = ONE_ARM.test(name);
  const oneLeg = ONE_LEG.test(name);
  const eachSide = oneArm || oneLeg || ALTERNATING.test(name) || TO_A_SIDE.test(name);

  if (bell) {
    const both = !oneArm && ONE_FOR_BOTH.test(name);
    const single = !both && (oneArm || SINGLE.test(name));
    const pair = !both && !single;
    // A pair is two loads; with legs that take turns it is two loads, twice. One implement is one load, or one per side.
    const times = pair ? (oneLeg ? 4 : 2) : eachSide ? 2 : 1;
    return { weight: both ? null : equipment, eachSide, times };
  }
  if (TWO_STACKS.test(name) && !oneArm && !oneLeg) return { weight: "side", eachSide, times: 2 };
  // Iso-lateral machines have their own weight on each side, also when one side works at a time.
  return { weight: name.includes("iso-lateral") ? "side" : null, eachSide, times: eachSide || name.includes("iso-lateral") ? 2 : 1 };
}

const WEIGHT_NOTES = { dumbbell: "Weight of one dumbbell", kettlebell: "Weight of one kettlebell", side: "Weight of one side" };

// The line shown with the exercise while logging, or null. timed: its sets are logged as times, so reps go unsaid.
export function weightNote(exercise, { timed = false } = {}) {
  const { weight, eachSide } = weightEntry(exercise);
  const name = exercise?.name.toLowerCase() ?? "";
  // A plate-loaded machine worked one limb at a time may hold plates for that limb only, unless both feet share a sled.
  const bothSides = weight === null && exercise?.equipment === "machine" && exercise.isCustom !== true
    && PLATES.test(name) && (!eachSide || !name.startsWith("plate-loaded") && !ONE_ARM.test(name));
  const parts = [bothSides ? "Weight of both sides added" : weight === null ? null : WEIGHT_NOTES[weight], eachSide && !timed ? "reps are each side" : null].filter(Boolean);
  if (parts.length === 0) return null;
  const text = parts.join(" · ");
  return text[0].toUpperCase() + text.slice(1);
}
