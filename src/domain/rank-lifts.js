// The lifts that rank muscles, and which lift ranks which muscle. Data only; src/domain/rankings.js uses it.
//
// from, share: the lift's cutoffs are this share of those of the bench press, squat or deadlift (rank-standards.js). The
//   weight is the one that is typed. each: that is the weight of one dumbbell (true), one "kettlebell", either of them
//   ("bell") or one "side" of a machine or cable (per-side.js).
// slope: how the share changes with body weight, as (body weight in lb / 176) ** slope. women: a factor on top for them.
// seconds: a hold, ranked by time, with cutoffs of its own for ranks 2 to 6. body: body weight counts as part of the load.
// reps: the set its cutoffs are for. 1, a one-rep max, for the big lifts. 12 for small-muscle lifts, which few people train
//   heavy, so a set of about 12 is compared as it is. Any set counts; repFactor (rankings.js) carries it over.
// direct: the muscles it ranks. Every exercise of a lift must list them as primary muscles in the catalog (the owner,
//   2026-12-31): a lift that trains a muscle only as a helper never ranks it.
// exercises: the catalog ids that count as this lift. Not listed, so without a standard: work without added weight, bands and
//   chains (the load changes on the way), assistance machines, carries, throws, jumps and holds, speed and balance drills,
//   parts of a movement, muscles that only turn or brace (rotator cuff, Pallof press), and cables where it is unclear whether the number is for
//   one side or both.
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
//     chestDip, tricepsDip, pullUp
//                          444 streetlifting competitors in France, 2025-2026 (streetliftings.com, "Anatomy of a Streetlifting
//                          Total"): added load as a share of their squat, plus body weight, set against the bench press of
//                          powerlifters with the same squat. The top quarter's average (120 and 73 kg added) lands on rank 5
//     plank                hold times of 471 students (PMC4096102, CC BY)
//     sidePlank            means and spreads of 75 healthy adults (McGill 1999)
//     The two planks are set where the students of the 10RM norms would stand on the bench press's cutoffs.
//     declineBench         12 bench press athletes (PMC5504579): decline 129 kg, flat 133 kg for 6 reps
//     dumbbellFly          17 trained men (PMC7675616): 40.5 kg in total for 6 reps, next to 88.5 kg on the bench press
//     trapBarDeadlift      19 powerlifters (Swinton 2011): 265 kg, next to 245 kg with a straight bar
//   inferred  no data that fits: our own best judgement from how the lift compares with a studied one. Not taken from any
//     site. Machines are set to the high side (raised in 0.147, when most of them ranked people higher than the barbell
//     lifts did). Two were studied, but on machines that say little about others: legPress (the 10RM norms: 1.7 times the
//     squat) and legExtension (36 active men, PMC5744434: 60% of it). Small lifts change less with body weight than the
//     big ones, as the studied curl does: a slope of -0.25.

const heavy = (name, from, share, trust, direct, exercises, more = {}) => ({ name, from, share, trust, direct, exercises, women: 1, slope: 0, reps: 1, ...more });
const small = (name, from, share, trust, direct, exercises, more = {}) => heavy(name, from, share, trust, direct, exercises, { women: 1.1, slope: -0.25, reps: 12, ...more });

// The weighted variations of 0.166. A muscle is ranked by its best rough lift, so more lifts to pick from would read higher
// by chance alone (about a quarter of a rank in a simulation). MARGIN makes each of them ask for that much more instead.
const MARGIN = 1.07;
const heavyVariation = (name, from, share, ...rest) => heavy(name, from, share * MARGIN, ...rest);
const smallVariation = (name, from, share, ...rest) => small(name, from, share * MARGIN, ...rest);

export const LIFTS = Object.freeze({
  // the three judged lifts
  bench: heavy("Bench press", "bench", 1, "judged", ["chest"], ["seed-barbell-bench-press", "Bench_Press_-_Powerlifting", "apogee-paused-bench-press", "Wide-Grip_Barbell_Bench_Press", "apogee-feet-up-bench-press"]),
  squat: heavy("Squat", "squat", 1, "judged", ["quads"], ["seed-barbell-squat", "Barbell_Full_Squat", "Olympic_Squat", "apogee-low-bar-back-squat", "Narrow_Stance_Squats", "Wide_Stance_Barbell_Squat", "apogee-paused-squat"]),
  deadlift: heavy("Deadlift", "deadlift", 1, "judged", ["glutes"], ["seed-conventional-deadlift", "Sumo_Deadlift", "apogee-paused-deadlift"]),

  // chest
  dumbbellBench: heavy("Dumbbell bench press", "bench", 0.415, "studied", ["chest"], ["Dumbbell_Bench_Press", "Dumbbell_Bench_Press_with_Neutral_Grip"], { each: true }),
  smithBench: heavy("Smith machine bench press", "bench", 0.97, "studied", ["chest"], ["Smith_Machine_Bench_Press"]),
  inclineBench: heavy("Incline bench press", "bench", 0.8, "inferred", ["chest"], ["Barbell_Incline_Bench_Press_-_Medium_Grip", "Smith_Machine_Incline_Bench_Press"]),
  inclineDumbbell: heavy("Incline dumbbell press", "bench", 0.35, "inferred", ["chest"], ["seed-incline-dumbbell-press"], { each: true }),
  chestMachine: heavy("Machine chest press", "bench", 1.15, "inferred", ["chest"], ["Machine_Bench_Press", "Leverage_Chest_Press"]),
  chestFlyMachine: small("Machine chest fly", "bench", 0.95, "inferred", ["chest"], ["Butterfly", "apogee-pec-deck-forearm-pads"], { women: 1 }),
  chestDip: heavy("Chest dip", "bench", 1.4, "studied", ["chest"], ["Dips_-_Chest_Version"], { women: 1.2, body: true }),

  // triceps
  tricepsDip: heavy("Dip", "bench", 1.4, "studied", ["triceps"], ["Dips_-_Triceps_Version", "Parallel_Bar_Dip", "apogee-weighted-dip"], { women: 1.2, body: true }),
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
  row: heavy("Barbell row", "bench", 0.96, "studied", ["upper_back"], ["seed-barbell-row", "apogee-pendlay-row"], { women: 1.25 }),
  smithRow: heavy("Smith machine row", "bench", 0.96, "inferred", ["lats"], ["Smith_Machine_Bent_Over_Row"], { women: 1.25 }),
  cableRow: heavy("Seated cable row", "bench", 1, "inferred", ["lats"], ["Seated_Cable_Rows"], { women: 1.25 }),
  wideCableRow: heavy("Wide-grip cable row", "bench", 1, "inferred", ["upper_back"], ["apogee-seated-cable-row-wide-grip"], { women: 1.25 }),
  machineRow: heavy("Machine row", "bench", 1.1, "inferred", ["upper_back"], ["apogee-machine-row-horizontal-grip", "apogee-machine-upper-back-row"], { women: 1.25 }),
  dumbbellRow: heavy("One-arm dumbbell row", "bench", 0.48, "inferred", ["lats"], ["One-Arm_Dumbbell_Row"], { women: 1.25, each: true }),
  shrug: heavy("Barbell shrug", "deadlift", 0.9, "inferred", ["traps"], ["Barbell_Shrug", "apogee-smith-machine-shrug", "apogee-trap-bar-shrug"]),
  dumbbellShrug: heavy("Dumbbell shrug", "deadlift", 0.36, "inferred", ["traps"], ["Dumbbell_Shrug"], { each: true }),

  rackPull: heavy("Rack pull", "deadlift", 1.2, "inferred", ["lower_back"], ["Rack_Pulls", "apogee-smith-machine-rack-pull"]),
  backExtension: small("Back extension", "deadlift", 0.72, "inferred", ["lower_back"], ["Hyperextensions_Back_Extensions"], { slope: 0, body: true }),
  backMachine: small("Machine back extension", "deadlift", 0.6, "inferred", ["lower_back"], ["apogee-machine-back-extension"]),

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

  // Weighted variations (added in 0.166, the owner's wish). Each group is one kind of lift with one standard, for exercises where the
  // logged weight means the same. All set to the high side: a group's share is that of its easiest exercise.
  // chest
  benchVariation: heavyVariation("Bench press variation", "bench", 0.92, "inferred", ["chest"], ["apogee-larsen-press", "apogee-spoto-press", "apogee-tempo-bench-press", "apogee-dead-bench-press", "apogee-cambered-bar-bench-press", "apogee-swiss-bar-bench-press", "Barbell_Guillotine_Bench_Press", "Neck_Press", "Floor_Press", "apogee-smith-machine-floor-press"]),
  smithBenchWide: heavyVariation("Wide-grip Smith bench press", "bench", 0.97, "inferred", ["chest"], ["apogee-smith-machine-wide-grip-bench-press"]),
  declineBench: heavy("Decline bench press", "bench", 0.975, "studied", ["chest"], ["Decline_Barbell_Bench_Press", "Wide-Grip_Decline_Barbell_Bench_Press"]),
  declineSmith: heavyVariation("Smith machine decline press", "bench", 1, "inferred", ["chest"], ["Decline_Smith_Press", "Smith_Machine_Decline_Press"]),
  lowInclineBench: heavyVariation("Low incline bench press", "bench", 0.88, "inferred", ["chest"], ["apogee-incline-barbell-bench-press-low-incline", "apogee-smith-machine-incline-press-low-incline", "apogee-swiss-bar-incline-bench-press"]),
  dumbbellBenchVariation: heavyVariation("Dumbbell bench press variation", "bench", 0.41, "inferred", ["chest"], ["Decline_Dumbbell_Bench_Press", "apogee-decline-dumbbell-press-neutral-grip", "Dumbbell_Floor_Press", "One_Arm_Dumbbell_Bench_Press", "apogee-alternating-dumbbell-bench-press"], { each: true }),
  kettlebellBench: heavyVariation("Kettlebell bench or floor press", "bench", 0.38, "inferred", ["chest"], ["apogee-kettlebell-bench-press", "Alternating_Floor_Press", "One-Arm_Kettlebell_Floor_Press", "Extended_Range_One-Arm_Kettlebell_Floor_Press", "Leg-Over_Floor_Press"], { each: "kettlebell" }),
  inclineDumbbellVariation: heavyVariation("Incline dumbbell press variation", "bench", 0.38, "inferred", ["chest"], ["Hammer_Grip_Incline_DB_Bench_Press", "Incline_Dumbbell_Bench_With_Palms_Facing_In", "apogee-incline-dumbbell-bench-press-low-incline", "apogee-one-arm-incline-dumbbell-bench-press", "apogee-incline-squeeze-press"], { each: true }),
  chestMachineOther: heavyVariation("Machine chest press, other angle", "bench", 1.2, "inferred", ["chest"], ["Leverage_Decline_Chest_Press", "apogee-machine-decline-chest-press", "apogee-vertical-chest-press-machine", "apogee-standing-chest-press-machine"]),
  chestMachineIncline: heavyVariation("Machine incline chest press", "bench", 1.05, "inferred", ["chest"], ["Leverage_Incline_Chest_Press", "apogee-machine-incline-chest-press"]),
  chestMachineSide: heavyVariation("Machine chest press, one side", "bench", 0.62, "inferred", ["chest"], ["apogee-iso-lateral-wide-chest-press", "apogee-one-arm-iso-lateral-chest-press", "apogee-one-arm-machine-chest-press", "apogee-one-arm-incline-machine-press"], { each: "side" }),
  cablePress: heavyVariation("Cable chest press", "bench", 0.8, "inferred", ["chest"], ["Cable_Chest_Press", "Incline_Cable_Chest_Press", "Standing_Cable_Chest_Press", "apogee-decline-cable-press", "apogee-flat-bench-cable-press", "apogee-low-to-high-cable-press"]),
  cablePressSide: heavyVariation("One-arm cable chest press", "bench", 0.4, "inferred", ["chest"], ["apogee-one-arm-cable-chest-press"]),
  dumbbellFly: small("Dumbbell fly", "bench", 0.229, "studied", ["chest"], ["Dumbbell_Flyes"], { women: 1, each: true }),
  dumbbellFlyVariation: smallVariation("Dumbbell fly variation", "bench", 0.23, "inferred", ["chest"], ["Decline_Dumbbell_Flyes", "Incline_Dumbbell_Flyes", "Incline_Dumbbell_Flyes_-_With_A_Twist", "One-Arm_Flat_Bench_Dumbbell_Flye", "apogee-dumbbell-floor-fly"], { women: 1, each: true }),
  cableFly: smallVariation("Cable fly", "bench", 0.26, "inferred", ["chest"], ["Cable_Crossover", "Low_Cable_Crossover", "Flat_Bench_Cable_Flyes", "Incline_Cable_Flye", "Cable_Iron_Cross", "Single-Arm_Cable_Crossover", "apogee-decline-cable-fly", "apogee-kneeling-cable-fly", "apogee-seated-cable-fly", "apogee-standing-cable-fly-mid-height", "apogee-one-arm-high-to-low-cable-fly", "apogee-one-arm-low-to-high-cable-fly", "apogee-cable-press-around"], { women: 1, each: "side" }),
  chestFlyOther: smallVariation("Machine chest fly, other angle", "bench", 0.95, "inferred", ["chest"], ["apogee-machine-decline-chest-fly", "apogee-machine-incline-chest-fly", "apogee-plate-loaded-chest-fly"], { women: 1 }),
  chestFlySide: smallVariation("One-arm machine chest fly", "bench", 0.5, "inferred", ["chest"], ["apogee-one-arm-machine-chest-fly"], { women: 1 }),
  pullover: smallVariation("Pullover", "bench", 0.42, "inferred", ["chest"], ["Bent-Arm_Barbell_Pullover", "Bent-Arm_Dumbbell_Pullover", "Straight-Arm_Dumbbell_Pullover", "Wide-Grip_Decline_Barbell_Pullover"]),

  // triceps
  closeGripVariation: heavyVariation("Close-grip press variation", "bench", 0.94, "inferred", ["triceps"], ["Smith_Machine_Close-Grip_Bench_Press", "Close-Grip_EZ-Bar_Press", "apogee-close-grip-floor-press", "apogee-swiss-bar-close-grip-bench-press", "Reverse_Triceps_Bench_Press", "apogee-smith-machine-reverse-grip-bench-press", "apogee-incline-close-grip-bench-press"]),
  closeGripDumbbell: heavyVariation("Close-grip dumbbell press", "bench", 0.38, "inferred", ["triceps"], ["Close-Grip_Dumbbell_Press"], { each: true }),
  closeGripMachine: heavyVariation("Close-grip machine press", "bench", 1.1, "inferred", ["triceps"], ["apogee-close-grip-machine-press"]),
  dipMachine: smallVariation("Machine dip", "bench", 1.25, "inferred", ["triceps"], ["Dip_Machine", "apogee-plate-loaded-seated-dip"]),
  jmPress: smallVariation("JM press", "bench", 0.68, "inferred", ["triceps"], ["JM_Press", "apogee-jm-press-smith-machine"]),
  lyingExtension: smallVariation("Lying triceps extension", "bench", 0.48, "inferred", ["triceps"], ["Lying_Triceps_Press", "Decline_EZ_Bar_Triceps_Extension", "Incline_Barbell_Triceps_Extension", "Lying_Close-Grip_Barbell_Triceps_Extension_Behind_The_Head", "Lying_Close-Grip_Barbell_Triceps_Press_To_Chin", "apogee-deficit-skull-crusher", "apogee-reverse-grip-skull-crusher", "apogee-smith-machine-skull-crusher", "Cable_Lying_Triceps_Extension", "Cable_Incline_Triceps_Extension", "apogee-cable-skull-crusher-incline"]),
  dumbbellExtension: smallVariation("Lying dumbbell extension", "bench", 0.21, "inferred", ["triceps"], ["Lying_Dumbbell_Tricep_Extension", "Decline_Dumbbell_Triceps_Extension", "Dumbbell_Tricep_Extension_-Pronated_Grip", "One_Arm_Pronated_Dumbbell_Triceps_Extension", "One_Arm_Supinated_Dumbbell_Triceps_Extension", "Tate_Press", "apogee-incline-dumbbell-triceps-extension", "apogee-rolling-dumbbell-triceps-extension", "apogee-dumbbell-cross-body-triceps-extension"], { each: true }),
  overheadBar: smallVariation("Overhead triceps extension, bar", "bench", 0.46, "inferred", ["triceps"], ["Standing_Overhead_Barbell_Triceps_Extension", "apogee-seated-barbell-overhead-triceps-extension", "apogee-seated-ez-bar-overhead-extension", "apogee-standing-ez-bar-overhead-extension"]),
  overheadDumbbell: smallVariation("Overhead dumbbell extension, both hands", "bench", 0.42, "inferred", ["triceps"], ["Standing_Dumbbell_Triceps_Extension", "Seated_Triceps_Press", "Kettlebell_Overhead_Triceps_Extension", "apogee-pjr-pullover"]),
  overheadDumbbellSide: smallVariation("One-arm overhead dumbbell extension", "bench", 0.18, "inferred", ["triceps"], ["Dumbbell_One-Arm_Triceps_Extension", "Standing_One-Arm_Dumbbell_Triceps_Extension"], { each: true }),
  overheadCableBar: smallVariation("Overhead cable extension, other grip", "bench", 0.5, "inferred", ["triceps"], ["apogee-overhead-cable-extension-bar-high-pulley", "apogee-overhead-cable-extension-ez-bar", "apogee-overhead-cable-extension-straight-bar", "apogee-seated-overhead-cable-extension-rope", "Kneeling_Cable_Triceps_Extension", "Low_Cable_Triceps_Extension"]),
  overheadCableSide: smallVariation("One-arm overhead cable extension", "bench", 0.23, "inferred", ["triceps"], ["Standing_Low-Pulley_One-Arm_Triceps_Extension", "apogee-one-arm-overhead-cable-extension-high-pulley", "apogee-katana-triceps-extension"]),
  pushdownVariation: smallVariation("Triceps pushdown variation", "bench", 0.55, "inferred", ["triceps"], ["Reverse_Grip_Triceps_Pushdown", "apogee-incline-bench-pushdown", "apogee-triceps-pushdown-long-rope"]),
  pushdownSide: smallVariation("One-arm triceps pushdown", "bench", 0.27, "inferred", ["triceps"], ["Cable_One_Arm_Tricep_Extension", "apogee-one-arm-triceps-pushdown", "apogee-cuff-triceps-pushdown", "apogee-cross-body-cable-triceps-extension", "apogee-cross-cable-triceps-extension"], { each: "side" }),
  extensionMachine: smallVariation("Machine triceps extension", "bench", 0.75, "inferred", ["triceps"], ["Machine_Triceps_Extension", "apogee-plate-loaded-triceps-extension", "apogee-machine-overhead-triceps-extension"]),
  extensionMachineSide: smallVariation("One-arm machine triceps extension", "bench", 0.4, "inferred", ["triceps"], ["apogee-one-arm-machine-triceps-extension"]),
  kickback: smallVariation("Dumbbell kickback", "bench", 0.135, "inferred", ["triceps"], ["Tricep_Dumbbell_Kickback", "Seated_Bent-Over_One-Arm_Dumbbell_Triceps_Extension", "Seated_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension", "Standing_Bent-Over_One-Arm_Dumbbell_Triceps_Extension", "Standing_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension"], { each: true }),
  cableKickback: smallVariation("Cable triceps kickback", "bench", 0.16, "inferred", ["triceps"], ["apogee-cable-triceps-kickback", "apogee-one-arm-cable-triceps-kickback"]),

  // front delts
  pressVariation: heavyVariation("Overhead press variation", "bench", 0.64, "inferred", ["front_delts"], ["Standing_Barbell_Press_Behind_Neck", "apogee-seated-behind-the-neck-press", "Bradford_Rocky_Presses", "Standing_Bradford_Press", "apogee-klokov-press", "apogee-z-press", "apogee-swiss-bar-overhead-press", "apogee-trap-bar-overhead-press"], { slope: -0.177, women: 1.12 }),
  dumbbellPressVariation: heavyVariation("Dumbbell shoulder press variation", "bench", 0.33, "inferred", ["front_delts"], ["Seated_Dumbbell_Press", "apogee-seated-dumbbell-press-neutral-grip", "Standing_Dumbbell_Press", "Standing_Palms-In_Dumbbell_Press", "Standing_Palm-In_One-Arm_Dumbbell_Press", "Dumbbell_One-Arm_Shoulder_Press", "Standing_Alternating_Dumbbell_Press", "See-Saw_Press_Alternating_Side_Press"], { slope: -0.177, women: 1.12, each: true }),
  highInclinePress: heavyVariation("High incline dumbbell press", "bench", 0.345, "inferred", ["front_delts"], ["apogee-high-incline-dumbbell-press"], { slope: -0.177, women: 1.12, each: true }),
  arnoldPress: heavyVariation("Arnold press", "bench", 0.3, "inferred", ["front_delts"], ["Arnold_Dumbbell_Press", "apogee-seated-arnold-press", "Kettlebell_Arnold_Press"], { slope: -0.177, women: 1.12, each: "bell" }),
  kettlebellPress: heavyVariation("Kettlebell press", "bench", 0.31, "inferred", ["front_delts"], ["Two-Arm_Kettlebell_Military_Press", "apogee-one-arm-kettlebell-press", "Kettlebell_Seated_Press", "Alternating_Kettlebell_Press", "Kettlebell_Seesaw_Press", "One-Arm_Kettlebell_Military_Press_To_The_Side", "One-Arm_Kettlebell_Para_Press"], { slope: -0.177, women: 1.12, each: "kettlebell" }),
  shoulderMachineOther: heavyVariation("Shoulder press machine, other grip", "bench", 0.88, "inferred", ["front_delts"], ["apogee-machine-shoulder-press-neutral-grip", "apogee-plate-loaded-shoulder-press-neutral-grip", "apogee-smith-machine-behind-the-neck-press", "apogee-standing-smith-machine-shoulder-press", "apogee-smith-machine-high-incline-press", "apogee-super-incline-press", "apogee-viking-press", "apogee-landmine-press-machine"], { women: 1.12 }),
  shoulderMachineSide: heavyVariation("Machine shoulder press, one side", "bench", 0.43, "inferred", ["front_delts"], ["apogee-iso-lateral-shoulder-press", "apogee-one-arm-machine-shoulder-press", "apogee-one-arm-plate-loaded-shoulder-press"], { women: 1.12, each: "side" }),
  cableShoulderPress: heavyVariation("Cable shoulder press", "bench", 0.62, "inferred", ["front_delts"], ["Cable_Shoulder_Press", "Seated_Cable_Shoulder_Press"], { women: 1.12 }),
  cableShoulderPressSide: heavyVariation("One-arm cable shoulder press", "bench", 0.31, "inferred", ["front_delts"], ["apogee-one-arm-cable-shoulder-press", "Alternating_Cable_Shoulder_Press"], { women: 1.12 }),
  landminePress: heavyVariation("Landmine press", "bench", 0.65, "inferred", ["front_delts"], ["apogee-landmine-press"], { women: 1.12 }),
  landminePressSide: heavyVariation("One-arm landmine press", "bench", 0.4, "inferred", ["front_delts"], ["apogee-one-arm-landmine-press", "apogee-half-kneeling-landmine-press"], { women: 1.12 }),
  pushPress: heavyVariation("Push press", "bench", 0.85, "inferred", ["front_delts"], ["Push_Press", "Push_Press_-_Behind_the_Neck", "Clean_and_Press", "Log_Lift"], { slope: -0.177, women: 1.12 }),
  jerk: heavyVariation("Jerk", "bench", 1, "inferred", ["front_delts"], ["Power_Jerk", "Split_Jerk"], { slope: -0.177, women: 1.12 }),
  dumbbellPushPress: heavyVariation("Dumbbell push press or thruster", "bench", 0.4, "inferred", ["front_delts"], ["apogee-dumbbell-push-press", "apogee-dumbbell-thruster"], { slope: -0.177, women: 1.12, each: true }),
  kettlebellPushPress: heavyVariation("Kettlebell push press or jerk", "bench", 0.42, "inferred", ["front_delts"], ["Double_Kettlebell_Push_Press", "One-Arm_Kettlebell_Push_Press", "Double_Kettlebell_Jerk", "Two-Arm_Kettlebell_Jerk", "One-Arm_Kettlebell_Jerk", "One-Arm_Kettlebell_Split_Jerk", "One-Arm_Kettlebell_Clean_and_Jerk", "Kettlebell_Thruster"], { slope: -0.177, women: 1.12, each: "kettlebell" }),
  thruster: heavyVariation("Barbell thruster", "bench", 0.75, "inferred", ["front_delts"], ["apogee-barbell-thruster"], { slope: -0.177, women: 1.12 }),
  frontRaise: smallVariation("Front raise", "bench", 0.157, "inferred", ["front_delts"], ["Front_Dumbbell_Raise", "Front_Two-Dumbbell_Raise", "Front_Incline_Dumbbell_Raise", "Standing_Dumbbell_Straight-Arm_Front_Delt_Raise_Above_Head", "apogee-alternating-dumbbell-front-raise", "apogee-seated-dumbbell-front-raise"], { each: true }),
  frontRaiseBoth: smallVariation("Front raise, both hands", "bench", 0.31, "inferred", ["front_delts"], ["apogee-barbell-front-raise", "apogee-ez-bar-front-raise", "Standing_Front_Barbell_Raise_Over_Head", "Front_Plate_Raise", "Single_Dumbbell_Raise", "apogee-kettlebell-front-raise", "apogee-cable-rope-front-raise"]),
  cableFrontRaise: smallVariation("One-arm cable front raise", "bench", 0.157, "inferred", ["front_delts"], ["Front_Cable_Raise", "apogee-one-arm-cable-front-raise"]),

  // side and rear delts
  lateralVariation: smallVariation("Lateral raise variation", "bench", 0.157, "inferred", ["side_delts"], ["apogee-one-arm-seated-dumbbell-lateral-raise", "apogee-seated-dumbbell-lateral-raise-incline-back", "apogee-leaning-dumbbell-lateral-raise", "apogee-chest-supported-lateral-raise", "apogee-kettlebell-lateral-raise", "One-Arm_Incline_Lateral_Raise", "apogee-incline-dumbbell-y-raise"], { each: "bell" }),
  plateLateral: smallVariation("Plate lateral raise", "bench", 0.157, "inferred", ["side_delts"], ["apogee-plate-lateral-raise"]),
  bentArmRaise: smallVariation("Bent-arm side raise", "bench", 0.22, "inferred", ["side_delts"], ["Dumbbell_Raise"], { each: true }),
  cableLateralVariation: smallVariation("Cable lateral raise variation", "bench", 0.14, "inferred", ["side_delts"], ["Cable_Seated_Lateral_Raise", "apogee-cuff-cable-lateral-raise", "apogee-leaning-cable-lateral-raise", "apogee-lying-cable-lateral-raise", "apogee-two-arm-cable-lateral-raise", "apogee-cable-y-raise"], { each: "side" }),
  lateralMachineOther: smallVariation("Machine lateral raise, other type", "bench", 0.65, "inferred", ["side_delts"], ["apogee-standing-machine-lateral-raise", "apogee-plate-loaded-lateral-raise"]),
  lateralMachineSide: smallVariation("One-arm machine lateral raise", "bench", 0.35, "inferred", ["side_delts"], ["apogee-one-arm-machine-lateral-raise"]),
  scaption: smallVariation("Scaption raise", "bench", 0.157, "inferred", ["side_delts", "front_delts"], ["Dumbbell_Scaption"], { each: true }),
  uprightRowVariation: smallVariation("Upright row variation", "bench", 0.58, "inferred", ["side_delts", "traps"], ["Smith_Machine_Upright_Row", "apogee-wide-grip-upright-row", "apogee-rope-upright-row"]),
  uprightRowDumbbell: smallVariation("Dumbbell upright row", "bench", 0.27, "inferred", ["side_delts", "traps"], ["Standing_Dumbbell_Upright_Row", "Dumbbell_One-Arm_Upright_Row"], { each: true }),
  uprightRowSide: smallVariation("One-arm Smith upright row", "bench", 0.29, "inferred", ["side_delts", "traps"], ["Smith_Machine_One-Arm_Upright_Row"]),
  rearRaiseVariation: smallVariation("Rear delt raise variation", "bench", 0.14, "inferred", ["rear_delts"], ["Bent_Over_Dumbbell_Rear_Delt_Raise_With_Head_On_Bench", "Dumbbell_Lying_One-Arm_Rear_Lateral_Raise", "Lying_One-Arm_Lateral_Raise", "Lying_Rear_Delt_Raise", "Reverse_Flyes_With_External_Rotation"], { each: true }),
  cableRearFly: smallVariation("Cable rear delt fly", "bench", 0.15, "inferred", ["rear_delts"], ["Cable_Rear_Delt_Fly", "apogee-incline-cable-rear-delt-fly", "apogee-lying-cable-rear-delt-fly", "apogee-one-arm-bent-over-cable-reverse-fly", "apogee-one-arm-cable-rear-delt-fly"], { each: "side" }),
  rearFlyMachineOther: smallVariation("Plate-loaded rear delt fly", "bench", 0.7, "inferred", ["rear_delts"], ["apogee-plate-loaded-rear-delt-fly"]),
  rearFlyMachineSide: smallVariation("One-arm machine rear delt fly", "bench", 0.37, "inferred", ["rear_delts"], ["apogee-one-arm-machine-rear-delt-fly"]),
  rearRow: smallVariation("Rear delt row", "bench", 0.75, "inferred", ["rear_delts"], ["Barbell_Rear_Delt_Row", "apogee-smith-machine-rear-delt-row", "Cable_Rope_Rear-Delt_Rows", "Low_Pulley_Row_To_Neck", "apogee-seated-face-pull"]),
  rearRowDumbbell: smallVariation("Dumbbell rear delt row", "bench", 0.3, "inferred", ["rear_delts"], ["apogee-dumbbell-rear-delt-row"], { each: true }),
  rearRowSide: smallVariation("One-arm cable rear delt row", "bench", 0.37, "inferred", ["rear_delts"], ["apogee-one-arm-cable-rear-delt-row"]),
  rearRowMachine: smallVariation("Machine rear delt row", "bench", 0.9, "inferred", ["rear_delts"], ["apogee-machine-rear-delt-row"]),

  // back
  pulldownGrip: heavyVariation("Lat pulldown, other grip", "bench", 0.98, "inferred", ["lats"], ["Close-Grip_Front_Lat_Pulldown", "V-Bar_Pulldown", "Underhand_Cable_Pulldowns", "Wide-Grip_Pulldown_Behind_The_Neck", "Full_Range-Of-Motion_Lat_Pulldown", "apogee-lat-pulldown-neutral-mag-grip", "apogee-lat-pulldown-rope", "apogee-lat-pulldown-wide-mag-pronated", "apogee-lat-pulldown-wide-neutral-grip", "apogee-chest-supported-lat-pulldown"], { slope: -0.279, women: 1.31 }),
  pulldownMachine: heavyVariation("Machine lat pulldown", "bench", 1.08, "inferred", ["lats"], ["apogee-machine-lat-pulldown", "apogee-machine-lat-pulldown-underhand", "apogee-plate-loaded-lat-pulldown"], { slope: -0.279, women: 1.31 }),
  pulldownSide: heavyVariation("Lat pulldown, one side", "bench", 0.54, "inferred", ["lats"], ["One_Arm_Lat_Pulldown", "Kneeling_Single-Arm_High_Pulley_Row", "apogee-cross-body-lat-pulldown", "apogee-iso-lateral-lat-pulldown", "apogee-iso-lateral-wide-pulldown", "apogee-one-arm-iso-lateral-pulldown"], { slope: -0.279, women: 1.31, each: "side" }),
  straightArm: smallVariation("Straight-arm pulldown", "bench", 0.45, "inferred", ["lats"], ["Straight-Arm_Pulldown", "Rope_Straight-Arm_Pulldown", "Cable_Incline_Pushdown", "apogee-straight-arm-pulldown-ez-bar", "apogee-kneeling-cable-lat-pullover", "apogee-lying-cable-pullover"], { women: 1.25 }),
  straightArmSide: smallVariation("One-arm cable lat pullover", "bench", 0.23, "inferred", ["lats"], ["apogee-one-arm-cable-lat-pullover"], { women: 1.25 }),
  pulloverMachine: smallVariation("Machine lat pullover", "bench", 1, "inferred", ["lats"], ["apogee-machine-lat-pullover", "apogee-plate-loaded-lat-pullover"], { women: 1.25 }),
  underhandRow: heavyVariation("Underhand or T-bar row", "bench", 1.02, "inferred", ["lats"], ["Reverse_Grip_Bent-Over_Rows", "apogee-underhand-ez-bar-row", "apogee-smith-machine-underhand-row", "apogee-trap-bar-row", "Lying_Cambered_Barbell_Row", "Bent_Over_Two-Arm_Long_Bar_Row", "Lying_T-Bar_Row", "apogee-underhand-t-bar-row"], { women: 1.25 }),
  dumbbellRowBoth: heavyVariation("Dumbbell or kettlebell row", "bench", 0.44, "inferred", ["lats"], ["Bent_Over_Two-Dumbbell_Row", "Bent_Over_Two-Dumbbell_Row_With_Palms_In", "Dumbbell_Incline_Row", "apogee-underhand-dumbbell-row", "Two-Arm_Kettlebell_Row", "Alternating_Kettlebell_Row", "apogee-gorilla-row"], { women: 1.25, each: "bell" }),
  dumbbellRowSide: heavyVariation("One-arm row, dumbbell or kettlebell", "bench", 0.48, "inferred", ["lats"], ["One-Arm_Kettlebell_Row", "apogee-one-arm-chest-supported-dumbbell-row"], { women: 1.25, each: "bell" }),
  barRowSide: heavyVariation("One-arm landmine or Smith row", "bench", 0.52, "inferred", ["lats"], ["Bent_Over_One-Arm_Long_Bar_Row", "One-Arm_Long_Bar_Row", "apogee-one-arm-smith-machine-row"], { women: 1.25 }),
  cableRowGrip: heavyVariation("Cable row variation", "bench", 1, "inferred", ["lats"], ["apogee-seated-cable-row-underhand", "apogee-seated-cable-row-neutral-bar", "Elevated_Cable_Rows", "apogee-seated-high-cable-row", "apogee-standing-cable-row"], { women: 1.25 }),
  cableRowSide: heavyVariation("One-arm cable row", "bench", 0.52, "inferred", ["lats"], ["Seated_One-arm_Cable_Pulley_Rows", "Shotgun_Row", "apogee-one-arm-cable-lat-row", "apogee-one-arm-high-cable-row", "apogee-standing-one-arm-cable-row"], { women: 1.25 }),
  latRowMachine: heavyVariation("Machine row for the lats", "bench", 1.12, "inferred", ["lats"], ["Leverage_High_Row", "apogee-machine-high-row", "apogee-machine-low-row", "apogee-machine-row-vertical-grip", "apogee-d-y-row"], { women: 1.25 }),
  latRowMachineSide: heavyVariation("Machine row, one side", "bench", 0.6, "inferred", ["lats"], ["Leverage_Iso_Row", "apogee-iso-lateral-low-row-horizontal-grip", "apogee-iso-lateral-low-row-vertical-grip", "apogee-iso-lateral-t-bar-row", "apogee-one-arm-iso-lateral-low-row", "apogee-one-arm-iso-lateral-row", "apogee-one-arm-machine-row", "apogee-one-arm-plate-loaded-high-row"], { women: 1.25, each: "side" }),
  rowVariation: heavyVariation("Barbell row variation", "bench", 0.96, "inferred", ["upper_back"], ["Straight_Bar_Bench_Mid_Rows", "apogee-barbell-seal-row", "apogee-chest-supported-barbell-row", "apogee-snatch-grip-barbell-row", "apogee-smith-machine-pendlay-row", "apogee-smith-machine-incline-row"], { women: 1.25 }),
  tBarRow: heavyVariation("T-bar row", "bench", 1.05, "inferred", ["upper_back"], ["T-Bar_Row_with_Handle", "apogee-chest-supported-t-bar-row-wide-grip"], { women: 1.25 }),
  flaredRow: heavyVariation("Chest-supported dumbbell row", "bench", 0.4, "inferred", ["upper_back"], ["Incline_Bench_Pull", "apogee-dumbbell-seal-row"], { women: 1.25, each: true }),
  wideCableRowOther: heavyVariation("Cable row for the upper back", "bench", 1, "inferred", ["upper_back"], ["apogee-seated-cable-row-rope", "apogee-seated-cable-row-wide-mag-grip", "apogee-chest-supported-cable-row", "Kneeling_High_Pulley_Row"], { women: 1.25 }),
  inclineRowMachine: heavyVariation("Plate-loaded incline row", "bench", 1.1, "inferred", ["upper_back"], ["apogee-plate-loaded-incline-row"], { women: 1.25 }),
  machineRowSide: heavyVariation("Iso-lateral row, wide", "bench", 0.6, "inferred", ["upper_back"], ["apogee-iso-lateral-row-horizontal-grip"], { women: 1.25, each: "side" }),
  shrugBehind: heavyVariation("Shrug behind the back", "deadlift", 0.88, "inferred", ["traps"], ["Barbell_Shrug_Behind_The_Back", "Smith_Machine_Behind_the_Back_Shrug"]),
  shrugMachine: heavyVariation("Machine shrug", "deadlift", 0.95, "inferred", ["traps"], ["Leverage_Shrug", "Calf-Machine_Shoulder_Shrug"]),
  shrugCable: heavyVariation("Cable shrug", "deadlift", 0.65, "inferred", ["traps"], ["Cable_Shrugs"]),
  shrugCableSide: heavyVariation("One-arm cable shrug", "deadlift", 0.33, "inferred", ["traps"], ["apogee-one-arm-cable-shrug"]),
  dumbbellShrugVariation: heavyVariation("Dumbbell or kettlebell shrug", "deadlift", 0.36, "inferred", ["traps"], ["apogee-seated-dumbbell-shrug", "apogee-incline-dumbbell-shrug", "apogee-kettlebell-shrug"], { each: "bell" }),
  seatedGoodMorning: heavyVariation("Seated good morning", "deadlift", 0.42, "inferred", ["lower_back"], ["Seated_Good_Mornings"]),

  // arms
  barCurlVariation: smallVariation("Bar curl variation", "bench", 0.46, "inferred", ["biceps"], ["Close-Grip_EZ_Bar_Curl", "Close-Grip_Standing_Barbell_Curl", "Wide-Grip_Standing_Barbell_Curl", "apogee-wide-grip-ez-bar-curl", "apogee-seated-barbell-curl", "apogee-seated-ez-bar-curl", "apogee-fat-grip-barbell-curl", "apogee-hammer-bar-curl", "Drag_Curl", "apogee-smith-machine-drag-curl"], { slope: -0.278, women: 1.13 }),
  cableCurl: smallVariation("Cable curl variation", "bench", 0.48, "inferred", ["biceps"], ["apogee-cable-curl-ez-bar", "apogee-cable-curl-rope-supinated", "apogee-seated-cable-curl", "apogee-squatting-cable-curl", "apogee-cable-drag-curl", "Lying_Cable_Curl", "Lying_Close-Grip_Bar_Curl_On_High_Pulley", "Cable_Hammer_Curls_-_Rope_Attachment"], { slope: -0.278, women: 1.13 }),
  strictBarCurl: smallVariation("Spider or incline bar curl", "bench", 0.42, "inferred", ["biceps"], ["Spider_Curl", "apogee-barbell-spider-curl", "apogee-cable-spider-curl", "Lying_High_Bench_Barbell_Curl", "Barbell_Curls_Lying_Against_An_Incline", "apogee-recline-ez-bar-curl"], { slope: -0.278, women: 1.13 }),
  preacherVariation: heavyVariation("Preacher curl variation", "bench", 0.5, "inferred", ["biceps"], ["apogee-barbell-preacher-curl", "Cable_Preacher_Curl", "apogee-cable-rope-hammer-preacher-curl"], { slope: -0.278, women: 1.13 }),
  curlMachine: smallVariation("Machine curl", "bench", 0.62, "inferred", ["biceps"], ["Machine_Bicep_Curl", "Machine_Preacher_Curls", "apogee-machine-hammer-preacher-curl", "apogee-machine-concentration-curl", "apogee-plate-loaded-bicep-curl", "apogee-plate-loaded-preacher-curl", "apogee-plate-loaded-standing-curl", "apogee-bayesian-machine-curl"], { slope: -0.278, women: 1.13 }),
  curlMachineSide: smallVariation("One-arm machine curl", "bench", 0.32, "inferred", ["biceps"], ["apogee-one-arm-machine-preacher-curl"], { slope: -0.278, women: 1.13 }),
  dumbbellCurlVariation: smallVariation("Dumbbell curl variation", "bench", 0.21, "inferred", ["biceps"], ["Standing_Inner-Biceps_Curl", "Seated_Dumbbell_Inner_Biceps_Curl", "Concentration_Curls", "Standing_Concentration_Curl", "Standing_One-Arm_Dumbbell_Curl_Over_Incline_Bench", "apogee-wall-curl", "apogee-dumbbell-drag-curl", "apogee-kettlebell-curl"], { slope: -0.278, women: 1.13, each: "bell" }),
  inclineCurl: smallVariation("Incline or spider dumbbell curl", "bench", 0.185, "inferred", ["biceps"], ["Incline_Dumbbell_Curl", "Alternate_Incline_Dumbbell_Curl", "Flexor_Incline_Dumbbell_Curls", "Incline_Inner_Biceps_Curl", "Lying_Supine_Dumbbell_Curl", "apogee-one-arm-incline-dumbbell-curl", "apogee-recline-dumbbell-curl", "apogee-one-arm-recline-dumbbell-curl", "Dumbbell_Prone_Incline_Curl", "apogee-one-arm-dumbbell-spider-curl"], { slope: -0.278, women: 1.13, each: true }),
  dumbbellPreacher: smallVariation("Dumbbell preacher curl", "bench", 0.2, "inferred", ["biceps"], ["One_Arm_Dumbbell_Preacher_Curl", "Two-Arm_Dumbbell_Preacher_Curl", "apogee-alternating-dumbbell-preacher-curl"], { slope: -0.278, women: 1.13, each: true }),
  zottmanCurl: smallVariation("Zottman curl", "bench", 0.18, "inferred", ["biceps"], ["Zottman_Curl", "Zottman_Preacher_Curl", "apogee-seated-zottman-curl"], { slope: -0.278, women: 1.13, each: true }),
  hammerVariation: smallVariation("Hammer curl variation", "bench", 0.235, "inferred", ["biceps"], ["Cross_Body_Hammer_Curl", "apogee-one-arm-hammer-curl", "apogee-seated-hammer-curl", "apogee-kettlebell-hammer-curl"], { slope: -0.278, women: 1.13, each: "bell" }),
  strictHammer: smallVariation("Incline or preacher hammer curl", "bench", 0.21, "inferred", ["biceps"], ["Incline_Hammer_Curls", "Preacher_Hammer_Dumbbell_Curl", "apogee-one-arm-dumbbell-hammer-preacher-curl", "apogee-hammer-spider-curl", "apogee-recline-hammer-curl"], { slope: -0.278, women: 1.13, each: true }),
  cableCurlSide: smallVariation("One-arm cable curl", "bench", 0.235, "inferred", ["biceps"], ["Standing_One-Arm_Cable_Curl", "apogee-one-arm-cable-hammer-curl", "apogee-one-arm-cable-preacher-curl", "apogee-bayesian-cable-curl", "apogee-bayesian-hammer-curl", "apogee-two-arm-bayesian-cable-curl", "apogee-one-arm-recline-cable-curl", "apogee-cable-concentration-curl", "apogee-cross-body-cable-curl"], { slope: -0.278, women: 1.13, each: "side" }),
  waiterCurl: smallVariation("Waiter or plate curl", "bench", 0.33, "inferred", ["biceps"], ["apogee-waiter-curl", "apogee-plate-curl"], { slope: -0.278, women: 1.13 }),
  wristCurlVariation: smallVariation("Wrist curl variation", "bench", 0.52, "inferred", ["forearms"], ["Standing_Palms-Up_Barbell_Behind_The_Back_Wrist_Curl", "Finger_Curls", "apogee-smith-machine-wrist-curl", "Cable_Wrist_Curl", "Seated_Two-Arm_Palms-Up_Low-Pulley_Wrist_Curl", "apogee-behind-the-back-cable-wrist-curl"]),
  wristCurlMachine: smallVariation("Machine wrist curl", "bench", 0.6, "inferred", ["forearms"], ["apogee-machine-wrist-curl"]),
  wristCurlSide: smallVariation("One-arm cable wrist curl", "bench", 0.25, "inferred", ["forearms"], ["apogee-one-arm-cable-wrist-curl"]),
  wristCurlNeutral: smallVariation("Neutral-grip wrist curl", "bench", 0.23, "inferred", ["forearms"], ["apogee-dumbbell-wrist-curl-neutral-grip"], { each: true }),
  wristExtension: smallVariation("Overhand wrist curl", "bench", 0.28, "inferred", ["forearms"], ["Palms-Down_Wrist_Curl_Over_A_Bench", "Seated_Palms-Down_Barbell_Wrist_Curl", "apogee-cable-wrist-curl-overhand", "apogee-seated-cable-wrist-curl-overhand"]),
  wristExtensionDumbbell: smallVariation("Overhand dumbbell wrist curl", "bench", 0.12, "inferred", ["forearms"], ["Palms-Down_Dumbbell_Wrist_Curl_Over_A_Bench", "Seated_Dumbbell_Palms-Down_Wrist_Curl", "Seated_One-Arm_Dumbbell_Palms-Down_Wrist_Curl"], { each: true }),
  reverseCurlVariation: smallVariation("Reverse curl variation", "bench", 0.34, "inferred", ["forearms"], ["Reverse_Cable_Curl", "apogee-reverse-cable-curl-ez-bar", "Reverse_Barbell_Preacher_Curls", "apogee-cable-reverse-preacher-curl"]),
  reverseCurlMachine: smallVariation("Machine reverse curl", "bench", 0.43, "inferred", ["forearms"], ["apogee-machine-reverse-curl", "apogee-machine-reverse-preacher-curl"]),
  reverseCurlDumbbell: smallVariation("Dumbbell reverse curl", "bench", 0.165, "inferred", ["forearms"], ["Standing_Dumbbell_Reverse_Curl", "apogee-incline-reverse-curl", "apogee-dumbbell-reverse-spider-curl", "apogee-one-arm-dumbbell-reverse-preacher-curl"], { each: true }),
  reverseCurlSide: smallVariation("One-arm reverse cable curl", "bench", 0.175, "inferred", ["forearms"], ["apogee-one-arm-reverse-cable-curl"]),

  // legs
  squatVariation: heavyVariation("Squat variation", "squat", 0.97, "inferred", ["quads"], ["Barbell_Squat_To_A_Bench", "Box_Squat", "apogee-heel-elevated-squat", "apogee-tempo-squat", "apogee-safety-bar-squat", "apogee-safety-bar-box-squat"]),
  hatfieldSquat: heavyVariation("Hatfield squat", "squat", 1.2, "inferred", ["quads"], ["apogee-hatfield-squat"]),
  smithSquat: heavyVariation("Smith machine squat", "squat", 1.05, "inferred", ["quads"], ["Smith_Machine_Squat", "Chair_Squat", "apogee-smith-machine-box-squat", "apogee-smith-machine-squat-feet-forward", "apogee-smith-machine-sumo-squat"]),
  smithSquatNarrow: heavyVariation("Narrow Smith machine squat", "squat", 1.02, "inferred", ["quads"], ["apogee-smith-machine-squat-narrow-stance"]),
  frontSquatVariation: heavyVariation("Front squat variation", "squat", 0.85, "inferred", ["quads"], ["Front_Squat_Clean_Grip", "Front_Barbell_Squat_To_A_Bench", "apogee-paused-front-squat", "apogee-smith-machine-front-squat", "Zercher_Squats"]),
  overheadSquat: heavyVariation("Overhead squat", "squat", 0.65, "inferred", ["quads"], ["Overhead_Squat"]),
  dumbbellSquat: heavyVariation("Dumbbell or kettlebell squat", "squat", 0.3, "inferred", ["quads"], ["Dumbbell_Squat", "Dumbbell_Squat_To_A_Bench", "apogee-dumbbell-front-squat", "Front_Squats_With_Two_Kettlebells"], { each: "bell" }),
  gobletSquat: heavyVariation("Goblet squat", "squat", 0.42, "inferred", ["quads"], ["Goblet_Squat", "apogee-dumbbell-goblet-squat", "apogee-goblet-box-squat", "apogee-heel-elevated-goblet-squat", "Plie_Dumbbell_Squat"]),
  barbellHack: heavyVariation("Barbell hack squat", "squat", 0.85, "inferred", ["quads"], ["Barbell_Hack_Squat", "apogee-landmine-hack-squat", "apogee-smith-machine-hack-squat"]),
  hackVariation: heavyVariation("Hack squat, other stance", "squat", 1.2, "inferred", ["quads"], ["Narrow_Stance_Hack_Squats", "apogee-hack-squat-wide-stance"]),
  squatMachine: heavyVariation("Squat machine", "squat", 1.3, "inferred", ["quads"], ["apogee-machine-squat", "apogee-multi-squat-machine", "apogee-v-squat", "apogee-reverse-v-squat", "apogee-reverse-hack-squat", "apogee-pendulum-squat", "apogee-super-squat-press", "Lying_Machine_Squat", "apogee-belt-squat"]),
  squatMachineSide: heavyVariation("One-leg squat machine", "squat", 0.7, "inferred", ["quads"], ["apogee-one-leg-hack-squat", "apogee-one-leg-pendulum-squat", "apogee-one-leg-belt-squat"]),
  legPressVariation: heavyVariation("Leg press, other type", "squat", 2, "inferred", ["quads"], ["Narrow_Stance_Leg_Press", "apogee-leg-press-low-feet", "apogee-leg-press-high-and-wide-feet", "apogee-horizontal-leg-press", "apogee-linear-leg-press", "apogee-pendulum-leg-press", "apogee-pivot-leg-press", "apogee-vertical-leg-press"], { women: 1.2 }),
  legPressSide: heavyVariation("Leg press, one side", "squat", 1.1, "inferred", ["quads"], ["apogee-one-leg-leg-press", "apogee-iso-lateral-leg-press"], { women: 1.2, each: "side" }),
  legExtensionOther: smallVariation("Leg extension, other type", "squat", 0.75, "inferred", ["quads"], ["apogee-plate-loaded-leg-extension", "apogee-reclined-leg-extension"], { women: 1 }),
  legExtensionSide: smallVariation("Leg extension, one side", "squat", 0.4, "inferred", ["quads"], ["Single-Leg_Leg_Extension", "apogee-iso-lateral-leg-extension"], { women: 1, each: "side" }),
  barbellLunge: heavyVariation("Barbell lunge or split squat", "squat", 0.7, "inferred", ["quads", "glutes"], ["Barbell_Lunge", "Barbell_Walking_Lunge", "apogee-barbell-reverse-lunge", "Elevated_Back_Lunge", "apogee-front-rack-barbell-lunge", "apogee-barbell-split-squat", "Barbell_Side_Split_Squat", "apogee-barbell-bulgarian-split-squat", "apogee-safety-bar-bulgarian-split-squat", "apogee-trap-bar-split-squat", "apogee-barbell-lateral-lunge"]),
  smithLunge: heavyVariation("Smith machine lunge or split squat", "squat", 0.75, "inferred", ["quads", "glutes"], ["apogee-smith-machine-lunge", "apogee-smith-machine-reverse-lunge", "apogee-smith-machine-curtsy-lunge", "apogee-smith-machine-split-squat", "Smith_Single-Leg_Split_Squat", "apogee-hack-squat-bulgarian-split-squat", "apogee-belt-squat-split-squat"]),
  dumbbellLunge: heavyVariation("Dumbbell lunge or split squat", "squat", 0.27, "inferred", ["quads", "glutes"], ["Dumbbell_Lunges", "Dumbbell_Rear_Lunge", "apogee-dumbbell-walking-lunge", "apogee-kettlebell-walking-lunge", "apogee-deficit-reverse-lunge", "apogee-curtsy-lunge", "apogee-lateral-lunge", "apogee-dumbbell-split-squat", "Split_Squat_with_Dumbbells", "apogee-kettlebell-bulgarian-split-squat", "apogee-deficit-bulgarian-split-squat", "apogee-front-foot-elevated-split-squat"], { each: "bell" }),
  barbellStepUp: heavyVariation("Barbell step-up", "squat", 0.7, "inferred", ["quads", "glutes"], ["Barbell_Step_Ups", "apogee-smith-machine-step-up"]),
  dumbbellStepUp: heavyVariation("Dumbbell step-up", "squat", 0.26, "inferred", ["quads", "glutes"], ["Dumbbell_Step_Ups", "apogee-lateral-step-up"], { each: true }),
  clean: heavyVariation("Clean", "squat", 0.75, "inferred", ["quads", "glutes"], ["Clean", "Clean_from_Blocks", "Hang_Clean", "Hang_Clean_-_Below_the_Knees", "Clean_and_Jerk"]),
  snatch: heavyVariation("Snatch", "squat", 0.6, "inferred", ["quads", "glutes"], ["Snatch", "Snatch_from_Blocks", "Hang_Snatch", "Hang_Snatch_-_Below_Knees"]),
  powerClean: heavyVariation("Power clean", "squat", 0.68, "inferred", ["glutes"], ["Power_Clean", "Power_Clean_from_Blocks"]),
  powerSnatch: heavyVariation("Power snatch", "squat", 0.53, "inferred", ["glutes"], ["Power_Snatch", "Power_Snatch_from_Blocks"]),
  trapBarDeadlift: heavy("Trap bar deadlift", "deadlift", 1.08, "studied", ["glutes", "quads"], ["Trap_Bar_Deadlift"]),
  trapBarHigh: heavyVariation("Trap bar deadlift variation", "deadlift", 1.16, "inferred", ["glutes", "quads"], ["apogee-high-handle-trap-bar-deadlift", "apogee-trap-bar-squat"]),
  deadliftVariation: heavyVariation("Deadlift variation", "deadlift", 0.98, "inferred", ["glutes"], ["Axle_Deadlift", "Clean_Deadlift", "Snatch_Deadlift", "Deficit_Deadlift", "apogee-zercher-deadlift", "apogee-smith-machine-deadlift", "apogee-smith-machine-sumo-deadlift"]),
  blockPull: heavyVariation("Block pull", "deadlift", 1.15, "inferred", ["glutes"], ["apogee-block-pull"]),
  dumbbellDeadlift: heavyVariation("Dumbbell deadlift", "deadlift", 0.38, "inferred", ["glutes"], ["apogee-dumbbell-deadlift"], { each: true }),
  oneBellDeadlift: heavyVariation("Deadlift with one bell", "deadlift", 0.45, "inferred", ["glutes"], ["apogee-dumbbell-sumo-deadlift", "apogee-kettlebell-deadlift", "apogee-kettlebell-sumo-deadlift"]),
  gluteBridge: heavyVariation("Glute bridge", "deadlift", 1.25, "inferred", ["glutes"], ["Barbell_Glute_Bridge", "apogee-kas-glute-bridge", "apogee-smith-machine-glute-bridge"], { women: 1.1 }),
  hipThrustMachine: heavyVariation("Hip thrust machine, other type", "deadlift", 1.2, "inferred", ["glutes"], ["apogee-plate-loaded-hip-thrust", "apogee-standing-hip-thrust-machine"], { women: 1.1 }),
  hipThrustSide: heavyVariation("One-leg or B-stance hip thrust", "deadlift", 0.75, "inferred", ["glutes"], ["apogee-b-stance-hip-thrust", "apogee-smith-machine-b-stance-hip-thrust", "apogee-smith-machine-single-leg-hip-thrust", "apogee-one-leg-machine-hip-thrust"], { women: 1.1 }),
  dumbbellHipThrust: heavyVariation("Dumbbell hip thrust or bridge", "deadlift", 0.45, "inferred", ["glutes"], ["apogee-dumbbell-hip-thrust", "apogee-dumbbell-glute-bridge"], { women: 1.1 }),
  pullThrough: smallVariation("Cable pull-through", "deadlift", 0.5, "inferred", ["glutes"], ["Pull_Through"]),
  cableGluteKickback: smallVariation("Cable glute kickback", "deadlift", 0.2, "inferred", ["glutes"], ["One-Legged_Cable_Kickback", "apogee-straight-leg-cable-kickback"]),
  machineGluteKickback: smallVariation("Machine glute kickback", "deadlift", 0.45, "inferred", ["glutes"], ["apogee-machine-glute-kickback", "apogee-plate-loaded-glute-kickback", "apogee-pendulum-glute-kickback", "apogee-standing-glute-kickback-machine", "apogee-kneeling-glute-isolator"]),
  romanianVariation: heavyVariation("Romanian deadlift variation", "deadlift", 0.82, "inferred", ["hamstrings"], ["apogee-paused-romanian-deadlift", "apogee-sumo-romanian-deadlift", "Wide_Stance_Stiff_Legs", "apogee-snatch-grip-romanian-deadlift", "Romanian_Deadlift_from_Deficit", "apogee-smith-machine-romanian-deadlift", "Smith_Machine_Stiff-Legged_Deadlift", "apogee-trap-bar-romanian-deadlift", "apogee-zercher-romanian-deadlift"]),
  dumbbellRomanian: heavyVariation("Dumbbell Romanian deadlift", "deadlift", 0.33, "inferred", ["hamstrings"], ["apogee-dumbbell-romanian-deadlift", "Stiff-Legged_Dumbbell_Deadlift"], { each: true }),
  romanianSide: heavyVariation("One-leg Romanian deadlift", "deadlift", 0.5, "inferred", ["hamstrings"], ["apogee-barbell-single-leg-romanian-deadlift", "apogee-smith-machine-single-leg-romanian-deadlift", "apogee-smith-machine-b-stance-romanian-deadlift"]),
  romanianSideDumbbell: heavyVariation("One-leg dumbbell Romanian deadlift", "deadlift", 0.2, "inferred", ["hamstrings"], ["apogee-single-leg-romanian-deadlift"], { each: true }),
  oneBellRomanian: heavyVariation("Romanian deadlift with one bell", "deadlift", 0.38, "inferred", ["hamstrings"], ["apogee-kettlebell-romanian-deadlift", "apogee-b-stance-romanian-deadlift"]),
  goodMorning: heavyVariation("Good morning", "deadlift", 0.55, "inferred", ["hamstrings"], ["Good_Morning", "Stiff_Leg_Barbell_Good_Morning", "apogee-safety-bar-good-morning", "apogee-smith-machine-good-morning", "apogee-zercher-good-morning"]),
  legCurlOther: smallVariation("Plate-loaded leg curl", "squat", 0.6, "inferred", ["hamstrings"], ["apogee-plate-loaded-seated-leg-curl", "apogee-plate-loaded-lying-leg-curl"], { women: 1 }),
  legCurlSide: smallVariation("Leg curl, one side", "squat", 0.33, "inferred", ["hamstrings"], ["apogee-one-leg-seated-leg-curl", "apogee-one-leg-lying-leg-curl", "apogee-iso-lateral-leg-curl", "apogee-kneeling-leg-curl", "Standing_Leg_Curl", "apogee-plate-loaded-standing-leg-curl", "apogee-one-leg-standing-leg-curl-cable"], { women: 1, each: "side" }),
  standingCalfOther: smallVariation("Calf raise machine, other type", "squat", 1.3, "inferred", ["calves"], ["apogee-plate-loaded-standing-calf-raise", "apogee-hack-squat-calf-raise", "apogee-belt-squat-calf-raise", "apogee-45-degree-calf-raise", "Rocking_Standing_Calf_Raise"], { women: 1 }),
  standingCalfSide: smallVariation("One-leg calf raise", "squat", 0.7, "inferred", ["calves"], ["apogee-one-leg-standing-calf-raise-machine", "apogee-smith-machine-single-leg-calf-raise"], { women: 1 }),
  dumbbellCalf: smallVariation("Dumbbell calf raise", "squat", 0.38, "inferred", ["calves"], ["Standing_Dumbbell_Calf_Raise", "Calf_Raise_On_A_Dumbbell", "apogee-dumbbell-seated-calf-raise", "Dumbbell_Seated_One-Leg_Calf_Raise"], { women: 1, each: true }),
  seatedCalfBar: smallVariation("Seated calf raise, bar", "squat", 0.65, "inferred", ["calves"], ["Barbell_Seated_Calf_Raise", "apogee-smith-machine-seated-calf-raise"], { women: 1 }),
  seatedCalfSide: smallVariation("One-leg seated calf raise", "squat", 0.36, "inferred", ["calves"], ["apogee-one-leg-seated-calf-raise"], { women: 1 }),
  calfPress: smallVariation("Calf press machine", "squat", 1.7, "inferred", ["calves"], ["Calf_Press"]),
  calfPressSide: smallVariation("One-leg leg press calf raise", "squat", 0.95, "inferred", ["calves"], ["apogee-one-leg-leg-press-calf-raise"]),
  adductionOther: smallVariation("Plate-loaded hip adduction", "squat", 0.9, "inferred", ["adductors"], ["apogee-plate-loaded-hip-adductors"]),
  adductionStanding: smallVariation("Standing hip adduction machine", "squat", 0.45, "inferred", ["adductors"], ["apogee-standing-hip-adduction-machine"]),
  adductionCable: smallVariation("Cable hip adduction", "squat", 0.2, "inferred", ["adductors"], ["Cable_Hip_Adduction"]),
  abductionOther: smallVariation("Hip abduction machine, other type", "squat", 0.8, "inferred", ["abductors"], ["apogee-plate-loaded-hip-abductors", "apogee-leaning-hip-abductors-machine", "apogee-lying-hip-abduction-machine"]),
  abductionStanding: smallVariation("Standing hip abduction machine", "squat", 0.4, "inferred", ["abductors"], ["apogee-standing-hip-abduction-machine"]),
  abductionCable: smallVariation("Cable hip abduction", "squat", 0.17, "inferred", ["abductors"], ["apogee-cable-hip-abduction", "apogee-45-degree-cable-kickback"]),

  // trunk and neck
  cableCrunchVariation: smallVariation("Cable crunch variation", "bench", 0.9, "inferred", ["abs"], ["Standing_Rope_Crunch", "Cable_Seated_Crunch", "apogee-lying-cable-crunch"]),
  crunchMachineOther: smallVariation("Ab machine, other type", "bench", 1, "inferred", ["abs"], ["apogee-decline-crunch-machine", "apogee-lying-ab-crunch-machine", "apogee-machine-crunch-chest-pad", "apogee-plate-loaded-ab-crunch", "apogee-seated-ab-crunch-machine-arm-pads"]),
  weightedCrunch: smallVariation("Weighted crunch", "bench", 0.4, "inferred", ["abs"], ["Weighted_Crunches", "apogee-dumbbell-crunch", "apogee-decline-weighted-crunch"]),
  sideBendBar: smallVariation("Bar side bend", "bench", 0.75, "inferred", ["obliques"], ["Barbell_Side_Bend", "apogee-smith-machine-side-bend"]),
  sideBendCable: smallVariation("Cable side bend or oblique crunch", "bench", 0.5, "inferred", ["obliques"], ["One-Arm_High-Pulley_Cable_Side_Bends", "apogee-cable-oblique-crunch"]),
  obliqueCrunch: smallVariation("Kneeling cable crunch with twist", "bench", 0.85, "inferred", ["obliques"], ["Kneeling_Cable_Crunch_With_Alternating_Oblique_Twists"]),
  obliqueMachine: smallVariation("Oblique machine", "bench", 0.95, "inferred", ["obliques"], ["apogee-ab-and-oblique-crunch-machine", "apogee-kneeling-twist-machine"]),
  woodChop: smallVariation("Cable wood chop", "bench", 0.4, "inferred", ["obliques"], ["Standing_Cable_Wood_Chop", "Standing_Cable_Lift", "apogee-cable-wood-chop-horizontal", "Cable_Russian_Twists"]),
  neckCurlCable: smallVariation("Cable neck curl", "bench", 0.22, "inferred", ["neck"], ["apogee-cable-neck-curl"]),
  neckExtensionCable: smallVariation("Cable neck extension", "bench", 0.32, "inferred", ["neck"], ["apogee-cable-neck-extension"]),
});

// muscle -> the lift asked for while it has no rank, and `also`: lifts that train it as a primary muscle too, but first
// another one. They rank it while none of its own does. Muscles in the order shown.
const asks = (ask, ...also) => ({ ask, also });
export const MUSCLE_LIFTS = Object.freeze({
  chest: asks("bench"),
  triceps: asks("closeGrip"),
  front_delts: asks("seatedPress"),
  side_delts: asks("lateralRaise"),
  rear_delts: asks("rearFlyMachine"),
  lats: asks("pulldown"),
  upper_back: asks("row"),
  traps: asks("shrug"),
  biceps: asks("preacherCurl"),
  forearms: asks("wristCurl"),
  abs: asks("plank"),
  obliques: asks("sidePlank"),
  lower_back: asks("backExtension"),
  glutes: asks("deadlift", "squat", "frontSquat", "squatVariation", "hatfieldSquat", "smithSquat", "frontSquatVariation", "overheadSquat", "dumbbellSquat", "gobletSquat"),
  quads: asks("squat"),
  hamstrings: asks("romanian"),
  adductors: asks("adduction"),
  abductors: asks("abduction"),
  calves: asks("standingCalf"),
  neck: asks("neckExtension"),
});
