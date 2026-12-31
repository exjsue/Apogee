// The lifts that rank muscles, and which lift ranks which muscle. Data only; src/domain/rankings.js uses it.
//
// from, share: the lift's cutoffs are this share of those of the bench press, squat or deadlift (rank-standards.js). The
//   weight is the one that is typed. each: that is the weight of one dumbbell (per-side.js).
// slope: how the share changes with body weight, as (body weight in lb / 176) ** slope. women: a factor on top for them.
// seconds: a hold, ranked by time, with cutoffs of its own for ranks 2 to 6. body: body weight counts as part of the load.
// reps: the set its cutoffs are for. 1, a one-rep max, for the big lifts. 12 for small-muscle lifts, which few people train
//   heavy, so a set of about 12 is compared as it is. Any set counts; repFactor (rankings.js) carries it over.
// exercises: the catalog ids that count as this lift. One with another range, bar path or help from bands is not listed.
//
// trust: how good the standard is.
//   judged    judged results of 265,759 competitors
//   studied   a study measured the lift, mostly together with the lift it is a share of:
//     closeGrip            three small studies (PMC5765782, PMC5968970, Sports 2018, 6(3), 97)
//     seatedPress, pulldown, preacherCurl, legPress
//                          10RM norms of 1,095 college men and 371 college women (IUSCA Journal, articles 40 and 138, CC BY 4.0)
//     dumbbellBench, smithBench   12 trained men (Saeterbakken 2011: dumbbells 17% and Smith 3% below the barbell)
//     lateralRaise         13 trained men (PMC7706677): 31% of the bench press, taken as both dumbbells together
//     row                  the bench pull was 92% of the bench press in 28 adults (PMC10343053), and the bent-over row 4% to
//                          11% above the bench pull in 28 others (Sports 2023, 11(11), 220)
//     chestDip, pullUp     444 streetlifting competitors in France, 2025-2026 (streetliftings.com, "Anatomy of a Streetlifting
//                          Total"): added load as a share of their squat, plus body weight, set against the bench press of
//                          powerlifters with the same squat. The top quarter's average (120 and 73 kg added) lands on rank 5
//     plank                hold times of 471 students (PMC4096102, CC BY)
//     sidePlank            means and spreads of 75 healthy adults (McGill 1999)
//     The two planks are set where the students of the 10RM norms would stand on the bench press's cutoffs.
//   inferred  no data that fits: our own best judgement from how the lift compares with a studied one. Not taken from any
//     site. Machines are set to the high side (raised in 0.147, when most of them ranked people higher than the barbell
//     lifts did). Two were studied, but on machines that say little about others: legPress (the 10RM norms: 1.7 times the
//     squat) and legExtension (36 active men, PMC5744434: 60% of it). Small lifts change less with body weight than the
//     big ones, as the studied curl does: a slope of -0.25.

const heavy = (name, from, share, trust, direct, exercises, more = {}) => ({ name, from, share, trust, direct, exercises, women: 1, slope: 0, reps: 1, ...more });
const small = (name, from, share, trust, direct, exercises, more = {}) => heavy(name, from, share, trust, direct, exercises, { women: 1.1, slope: -0.25, reps: 12, ...more });

export const LIFTS = Object.freeze({
  // the three judged lifts
  bench: heavy("Bench press", "bench", 1, "judged", ["chest"], ["seed-barbell-bench-press", "Bench_Press_-_Powerlifting", "apogee-paused-bench-press", "Wide-Grip_Barbell_Bench_Press", "apogee-feet-up-bench-press"]),
  squat: heavy("Squat", "squat", 1, "judged", ["quads"], ["seed-barbell-squat", "Barbell_Full_Squat", "Olympic_Squat", "apogee-low-bar-back-squat", "Narrow_Stance_Squats", "Wide_Stance_Barbell_Squat", "apogee-paused-squat"]),
  deadlift: heavy("Deadlift", "deadlift", 1, "judged", ["glutes", "hamstrings", "lower_back"], ["seed-conventional-deadlift", "Sumo_Deadlift", "apogee-paused-deadlift"]),

  // chest
  dumbbellBench: heavy("Dumbbell bench press", "bench", 0.415, "studied", ["chest"], ["Dumbbell_Bench_Press", "Dumbbell_Bench_Press_with_Neutral_Grip"], { each: true }),
  smithBench: heavy("Smith machine bench press", "bench", 0.97, "studied", ["chest"], ["Smith_Machine_Bench_Press"]),
  inclineBench: heavy("Incline bench press", "bench", 0.8, "inferred", ["chest"], ["Barbell_Incline_Bench_Press_-_Medium_Grip", "Smith_Machine_Incline_Bench_Press"]),
  inclineDumbbell: heavy("Incline dumbbell press", "bench", 0.35, "inferred", ["chest"], ["seed-incline-dumbbell-press"], { each: true }),
  chestMachine: heavy("Machine chest press", "bench", 1.15, "inferred", ["chest"], ["Machine_Bench_Press", "Leverage_Chest_Press"]),
  chestFlyMachine: small("Machine chest fly", "bench", 0.95, "inferred", ["chest"], ["Butterfly", "apogee-pec-deck-forearm-pads"], { women: 1 }),
  chestDip: heavy("Dip", "bench", 1.4, "studied", ["chest", "triceps"], ["Dips_-_Chest_Version", "Dips_-_Triceps_Version", "Parallel_Bar_Dip", "apogee-weighted-dip"], { women: 1.2, body: true }),

  // triceps
  closeGrip: heavy("Close-grip bench press", "bench", 0.948, "studied", ["triceps"], ["Close-Grip_Barbell_Bench_Press"]),
  pushdown: small("Triceps pushdown", "bench", 0.55, "inferred", ["triceps"], ["seed-triceps-pushdown", "Triceps_Pushdown_-_V-Bar_Attachment", "apogee-triceps-pushdown-ez-bar"]),
  ropePushdown: small("Rope pushdown", "bench", 0.47, "inferred", ["triceps"], ["Triceps_Pushdown_-_Rope_Attachment"]),
  skullCrusher: small("Skull crusher", "bench", 0.46, "inferred", ["triceps"], ["EZ-Bar_Skullcrusher"]),
  overheadExtension: small("Overhead cable extension", "bench", 0.46, "inferred", ["triceps"], ["Cable_Rope_Overhead_Triceps_Extension", "Triceps_Overhead_Extension_with_Rope"]),

  // front delts
  seatedPress: heavy("Seated barbell press", "bench", 0.691, "studied", ["front_delts"], ["Seated_Barbell_Military_Press", "Barbell_Shoulder_Press"], { slope: -0.177, women: 1.12 }),
  overheadPress: heavy("Overhead press", "bench", 0.64, "inferred", ["front_delts"], ["seed-overhead-press"], { slope: -0.177, women: 1.12 }),
  dumbbellPress: heavy("Dumbbell shoulder press", "bench", 0.33, "inferred", ["front_delts"], ["Dumbbell_Shoulder_Press"], { slope: -0.177, women: 1.12, each: true }),
  shoulderMachine: heavy("Machine shoulder press", "bench", 0.8, "inferred", ["front_delts"], ["Machine_Shoulder_Military_Press", "Leverage_Shoulder_Press", "Smith_Machine_Overhead_Shoulder_Press"], { women: 1.12 }),

  // side and rear delts
  lateralRaise: small("Dumbbell lateral raise", "bench", 0.157, "studied", ["side_delts"], ["seed-dumbbell-lateral-raise", "Seated_Side_Lateral_Raise", "One-Arm_Side_Laterals"], { each: true }),
  cableLateral: small("Cable lateral raise", "bench", 0.14, "inferred", ["side_delts"], ["Bent_Over_Low-Pulley_Side_Lateral", "Standing_Low-Pulley_Deltoid_Raise", "apogee-behind-the-back-one-arm-cable-lateral-raise"]),
  lateralMachine: small("Machine lateral raise", "bench", 0.65, "inferred", ["side_delts"], ["apogee-machine-lateral-raise"]),
  uprightRow: small("Upright row", "bench", 0.55, "inferred", ["side_delts", "traps"], ["Upright_Barbell_Row", "Upright_Cable_Row"]),
  rearFlyMachine: small("Machine rear delt fly", "bench", 0.7, "inferred", ["rear_delts"], ["Reverse_Machine_Flyes"]),
  rearRaise: small("Rear delt raise", "bench", 0.14, "inferred", ["rear_delts"], ["Seated_Bent-Over_Rear_Delt_Raise", "apogee-bent-over-dumbbell-reverse-fly", "Reverse_Flyes", "Dumbbell_Lying_Rear_Lateral_Raise"], { each: true }),
  facePull: small("Face pull", "bench", 0.6, "inferred", ["rear_delts"], ["Face_Pull"]),

  // back
  pulldown: heavy("Lat pulldown", "bench", 0.943, "studied", ["lats"], ["seed-lat-pulldown", "Wide-Grip_Lat_Pulldown"], { slope: -0.279, women: 1.31 }),
  pullUp: heavy("Pull-up", "bench", 1.1, "studied", ["lats"], ["seed-pull-up", "Chin-Up", "Weighted_Pull_Ups", "apogee-weighted-chin-up", "apogee-neutral-grip-pull-up", "apogee-weighted-neutral-grip-pull-up"], { slope: -0.15, women: 1.3, body: true }),
  row: heavy("Barbell row", "bench", 0.96, "studied", ["upper_back"], ["seed-barbell-row", "apogee-pendlay-row", "Smith_Machine_Bent_Over_Row"], { women: 1.25 }),
  cableRow: heavy("Seated cable row", "bench", 1, "inferred", ["upper_back", "lats"], ["Seated_Cable_Rows", "apogee-seated-cable-row-wide-grip"], { women: 1.25 }),
  machineRow: heavy("Machine row", "bench", 1.1, "inferred", ["upper_back"], ["apogee-machine-row-horizontal-grip", "apogee-machine-upper-back-row"], { women: 1.25 }),
  dumbbellRow: heavy("One-arm dumbbell row", "bench", 0.48, "inferred", ["lats", "upper_back"], ["One-Arm_Dumbbell_Row"], { women: 1.25, each: true }),
  shrug: heavy("Barbell shrug", "deadlift", 0.9, "inferred", ["traps"], ["Barbell_Shrug", "apogee-smith-machine-shrug", "apogee-trap-bar-shrug"]),
  dumbbellShrug: heavy("Dumbbell shrug", "deadlift", 0.36, "inferred", ["traps"], ["Dumbbell_Shrug"], { each: true }),

  // arms
  preacherCurl: heavy("EZ-bar preacher curl", "bench", 0.493, "studied", ["biceps"], ["Preacher_Curl"], { slope: -0.278, women: 1.13 }),
  barbellCurl: small("Barbell curl", "bench", 0.46, "inferred", ["biceps"], ["Barbell_Curl", "EZ-Bar_Curl", "Standing_Biceps_Cable_Curl"], { slope: -0.278, women: 1.13 }),
  dumbbellCurl: small("Dumbbell curl", "bench", 0.21, "inferred", ["biceps"], ["seed-dumbbell-curl", "Dumbbell_Alternate_Bicep_Curl", "Seated_Dumbbell_Curl", "apogee-supinating-dumbbell-curl"], { slope: -0.278, women: 1.13, each: true }),
  hammerCurl: small("Hammer curl", "bench", 0.235, "inferred", ["biceps"], ["Hammer_Curls", "Alternate_Hammer_Curl"], { slope: -0.278, women: 1.13, each: true }),
  wristCurl: small("Barbell wrist curl", "bench", 0.5, "inferred", ["forearms"], ["Palms-Up_Barbell_Wrist_Curl_Over_A_Bench", "Seated_Palm-Up_Barbell_Wrist_Curl", "apogee-ez-bar-wrist-curl"]),
  dumbbellWristCurl: small("Dumbbell wrist curl", "bench", 0.21, "inferred", ["forearms"], ["Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench", "Seated_Dumbbell_Palms-Up_Wrist_Curl", "Seated_One-Arm_Dumbbell_Palms-Up_Wrist_Curl"], { each: true }),
  reverseCurl: small("Reverse curl", "bench", 0.33, "inferred", ["forearms"], ["Reverse_Barbell_Curl", "apogee-reverse-ez-bar-curl"]),

  // legs
  legPress: heavy("Leg press", "squat", 2, "inferred", ["quads"], ["seed-leg-press"], { women: 1.2 }),
  legExtension: small("Leg extension", "squat", 0.73, "inferred", ["quads"], ["Leg_Extensions"], { women: 1 }),
  frontSquat: heavy("Front squat", "squat", 0.8, "inferred", ["quads"], ["Front_Barbell_Squat"]),
  hackSquat: heavy("Hack squat", "squat", 1.2, "inferred", ["quads"], ["Hack_Squat"]),
  hipThrust: heavy("Hip thrust", "deadlift", 1.1, "inferred", ["glutes"], ["seed-hip-thrust", "apogee-machine-hip-thrust", "apogee-smith-machine-hip-thrust"], { women: 1.1 }),
  romanian: heavy("Romanian deadlift", "deadlift", 0.8, "inferred", ["hamstrings"], ["seed-romanian-deadlift", "Stiff-Legged_Barbell_Deadlift"]),
  seatedLegCurl: small("Seated leg curl", "squat", 0.6, "inferred", ["hamstrings"], ["seed-seated-leg-curl"], { women: 1 }),
  lyingLegCurl: small("Lying leg curl", "squat", 0.48, "inferred", ["hamstrings"], ["Lying_Leg_Curls"], { women: 1 }),
  standingCalf: small("Standing calf raise", "squat", 1.2, "inferred", ["calves"], ["seed-standing-calf-raise", "Smith_Machine_Calf_Raise", "Standing_Barbell_Calf_Raise"], { women: 1 }),
  seatedCalf: small("Seated calf raise", "squat", 0.65, "inferred", ["calves"], ["Seated_Calf_Raise"], { women: 1 }),
  legPressCalf: small("Leg press calf raise", "squat", 1.7, "inferred", ["calves"], ["Calf_Press_On_The_Leg_Press_Machine"]),
  adduction: small("Hip adduction machine", "squat", 0.9, "inferred", ["adductors"], ["Thigh_Adductor"]),
  abduction: small("Hip abduction machine", "squat", 0.8, "inferred", ["abductors"], ["Thigh_Abductor"]),

  // trunk and neck
  plank: { name: "Plank", trust: "studied", direct: ["abs"], exercises: ["Plank"], seconds: { men: [58, 82, 165, 256, 330], women: [43, 74, 142, 209, 260] } },
  cableCrunch: small("Cable crunch", "bench", 0.9, "inferred", ["abs"], ["Cable_Crunch", "Rope_Crunch"]),
  crunchMachine: small("Ab crunch machine", "bench", 1, "inferred", ["abs"], ["Ab_Crunch_Machine"]),
  sidePlank: { name: "Side plank", trust: "studied", direct: ["obliques"], exercises: ["Side_Bridge"], seconds: { men: [46, 69, 124, 164, 199], women: [40, 74, 117, 153, 181] } },
  sideBend: small("Dumbbell side bend", "bench", 0.5, "inferred", ["obliques"], ["Dumbbell_Side_Bend"], { each: true }),
  torsoMachine: small("Rotary torso machine", "bench", 0.7, "inferred", ["obliques"], ["apogee-rotary-torso-machine"]),
  neckCurl: small("Neck curl", "bench", 0.2, "inferred", ["neck"], ["Lying_Face_Up_Plate_Neck_Resistance", "apogee-neck-curl-head-harness"]),
  neckExtension: small("Neck extension", "bench", 0.3, "inferred", ["neck"], ["Seated_Head_Harness_Neck_Resistance", "Lying_Face_Down_Plate_Neck_Resistance"]),
});

// muscle -> the lift asked for while it has no rank of its own, and the lifts that stand in until then (a provisional
// rank), closest first. Muscles in the order shown.
export const MUSCLE_LIFTS = Object.freeze({
  chest: { ask: "bench", until: ["closeGrip"] },
  triceps: { ask: "closeGrip", until: ["bench", "dumbbellBench", "smithBench", "seatedPress", "overheadPress"] },
  front_delts: { ask: "seatedPress", until: ["bench", "inclineBench", "dumbbellBench", "inclineDumbbell"] },
  side_delts: { ask: "lateralRaise", until: ["seatedPress", "overheadPress", "dumbbellPress", "shoulderMachine", "bench"] },
  rear_delts: { ask: "rearFlyMachine", until: ["row", "cableRow", "machineRow", "dumbbellRow", "pulldown", "pullUp", "deadlift"] },
  lats: { ask: "pulldown", until: ["row", "machineRow", "deadlift"] },
  upper_back: { ask: "row", until: ["pulldown", "pullUp", "deadlift"] },
  traps: { ask: "shrug", until: ["deadlift", "row"] },
  biceps: { ask: "preacherCurl", until: ["pullUp", "pulldown", "row", "cableRow", "dumbbellRow", "deadlift"] },
  forearms: { ask: "wristCurl", until: ["hammerCurl", "deadlift", "row", "shrug", "pullUp", "pulldown"] },
  abs: { ask: "plank", until: ["sidePlank", "squat", "deadlift"] },
  obliques: { ask: "sidePlank", until: ["plank", "cableCrunch", "crunchMachine", "squat", "deadlift"] },
  lower_back: { ask: "deadlift", until: ["romanian", "row", "squat"] },
  glutes: { ask: "deadlift", until: ["squat", "romanian", "legPress"] },
  quads: { ask: "squat", until: ["deadlift"] },
  hamstrings: { ask: "deadlift", until: ["hipThrust", "squat"] },
  adductors: { ask: "adduction", until: ["squat", "legPress", "deadlift"] },
  abductors: { ask: "abduction", until: ["squat", "hipThrust", "legPress", "deadlift"] },
  calves: { ask: "standingCalf", until: ["squat", "legPress", "deadlift"] },
  neck: { ask: "neckExtension", until: ["shrug", "dumbbellShrug", "deadlift"] },
});
