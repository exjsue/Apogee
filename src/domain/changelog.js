// What's new: a few plain lines for each version, newest first, shown in the inbox (src/ui/inbox-view.js). It ships with
// the app; nothing is fetched. Every release adds its entry at the top, with the same version as APP_VERSION in
// src/ui/settings-view.js (tests/changelog.test.js checks this). Point releases (0.15.1) are folded into their version.

export const CHANGELOG = [
  {
    version: "0.188",
    date: "2027-01-01",
    lines: ["After a few workouts, a short note in the inbox asks what you think of Apogee. Answer it or close it, and it stays gone."],
  },
  {
    version: "0.187",
    date: "2027-01-01",
    lines: ["On a new install, after the Rankings question, Apogee now asks if you want to bring your workouts over from Strong."],
  },
  {
    version: "0.186",
    date: "2027-01-01",
    lines: ["The first screen in a browser now shows what Apogee does in four short slides, with the steps to add it to your Home Screen always in view."],
  },
  {
    version: "0.185",
    date: "2026-12-31",
    lines: ["Rankings now names the exercise you logged. A stiff-leg deadlift no longer shows up as a Romanian deadlift."],
  },
  {
    version: "0.184",
    date: "2026-12-31",
    lines: ["Under your overall rank in Rankings, Replay rank-up plays its full screen again and Share card makes a picture of it."],
  },
  {
    version: "0.183",
    date: "2026-12-31",
    lines: ["Deleting a set now fades its red away cleanly, without a box showing at the card's corners."],
  },
  {
    version: "0.182",
    date: "2026-12-31",
    lines: ["Plate-loaded machines logged as one total now say \u201cWeight of both sides added\u201d while you log them."],
  },
  {
    version: "0.181",
    date: "2026-12-31",
    lines: ["The 3D demos are taking a short break while they get more polish. Each exercise keeps its written steps."],
  },
  {
    version: "0.180",
    date: "2026-12-31",
    lines: [
      "A new set of rank names, Ocean, is under Originals: Minnow, Jellyfish, Bonejaw, Mosasaur, Kraken and Leviathan.",
      "Each of the five rank-ups has its own scene and sounds. Choose it in Settings, under Rankings.",
    ],
  },
  {
    version: "0.179",
    date: "2026-12-31",
    lines: [
      "A new set of rank names, Battle Royale, is under Gaming: Bronze, Silver, Gold, Diamond, Champion and Unreal.",
      "Each of the five rank-ups has its own scene and sounds. Choose it in Settings, under Rankings.",
    ],
  },
  {
    version: "0.178",
    date: "2026-12-31",
    lines: ["The screen now stays on while a rest runs, so you hear it end. It needs iOS 18.4 or later, and not Low Power Mode. With sounds off the screen locks as usual."],
  },
  {
    version: "0.177",
    date: "2026-12-31",
    lines: ["Short sounds when you check a set, when your rest ends, for a new record, when you finish a workout and when you reach your weekly goal. The rest sound plays only while Apogee is open on screen. One switch under Settings, Workout turns all sounds off."],
  },
  {
    version: "0.176",
    date: "2026-12-31",
    lines: ["On assisted pull-up, chin-up, dip and Nordic curl machines, less help now counts as the better record. Enter the help as the weight, or 0 for none."],
  },
  {
    version: "0.175",
    date: "2026-12-31",
    lines: ["The FAQ has two new questions that have nothing to do with the gym."],
  },
  {
    version: "0.174",
    date: "2026-12-31",
    lines: ["The screen now gives a short shake as your new rank lands."],
  },
  {
    version: "0.173",
    date: "2026-12-31",
    lines: ["New under Settings, About: FAQ, with answers on what weight to enter for machines, bars and dumbbells, how ranks and records work, and keeping your data."],
  },
  {
    version: "0.172",
    date: "2026-12-31",
    lines: ["A muscle's first rank now plays the full rank-up, from the rank just below it. Only the lowest rank, which has none below it, keeps the short opening."],
  },
  {
    version: "0.171",
    date: "2026-12-31",
    lines: ["In Rankings, a muscle with no rank now says to log a weighted exercise for it, instead of naming one lift."],
  },
  {
    version: "0.170",
    date: "2026-12-31",
    lines: [
      "You can start your ranks over: Settings, Rankings, Reset ranks. Only sets you do after that count, and first ranks and rank-ups play again as you earn them.",
      "Your workouts, records and charts stay as they are, and Bring back old ranks undoes it at any time.",
    ],
  },
  {
    version: "0.169",
    date: "2026-12-31",
    lines: ["The two sets under Gaming are now called just Armor and Ores."],
  },
  {
    version: "0.168",
    date: "2026-12-31",
    lines: [
      "A muscle's first rank now gets its own moment. When you finish the workout, one short screen lights up every newly ranked muscle and shows where each one starts.",
      "Your first overall rank, which takes three lifts, is on that screen too.",
    ],
  },
  {
    version: "0.167",
    date: "2026-12-31",
    lines: [
      "Almost every weighted exercise can now earn a rank: over 800, up from 130. New ones include flies, lunges, incline and cable curls, one-arm rows, good mornings, Smith machine squats and Olympic lifts.",
      "Most of the new standards are estimates, set on the hard side. A bench press, squat or deadlift you train still decides over them.",
      "Bands, chains, assisted machines, carries, throws and holds have no standard, because the weight you log doesn't say how strong you are there.",
    ],
  },
  {
    version: "0.166",
    date: "2026-12-31",
    lines: [
      "A new set of rank names, Giants, is under Originals: Cairn, Monolith, Bastion, Maelstrom, Summit and Worldender.",
      "Each giant is larger than the one before it, and each of the five rank-ups has its own scene and sounds. Choose it in Settings, under Rankings.",
    ],
  },
  {
    version: "0.165",
    date: "2026-12-31",
    lines: [
      "Rankings has sounds. Each of the 60 rank-ups has its own, made for what happens on the screen, and ends on a chord that is higher and fuller the higher the rank. The last rank of every set sounds like the end of the game.",
      "Icons have a short sound when they open, and a set that reaches a new rank rings as you check it.",
      "They are made on your phone, play over your music without stopping it, and stay quiet while your phone is on silent. The switch is in Settings, under Rankings.",
    ],
  },
  {
    version: "0.164",
    date: "2026-12-31",
    lines: ["Wide rank icons are no longer cut off at the sides: Black Hole's ring, Kage's hat, and Five-Tails to Ten-Tails."],
  },
  {
    version: "0.163",
    date: "2026-12-31",
    lines: ["The body on the rank-up screen now turns all the way round only when your overall rank goes up. For a single muscle it stays facing you with the muscle in view."],
  },
  {
    version: "0.162",
    date: "2026-12-31",
    lines: [
      "Rank-ups no longer all end in flames. 27 ranks have a new effect of their own, like steam for Five-Tails, a portal for Obsidian and falling gold for Adam and Stacy.",
      "Only ranks about fire still burn: Flame, Dragon, Wonder, Nine-Tails and Netherite.",
      "Every rank-up now closes its ring the same way: a light runs round it, and it flashes as the new rank arrives.",
    ],
  },
  {
    version: "0.161",
    date: "2026-12-31",
    lines: [
      "Rank names have a new Gaming tab with two Minecraft sets: armor from Leather to Netherite, and ores from Wood to Bedrock.",
      "A new Meme tab has one set, Looks, from Sub 3 to Adam or Stacy. Its names and pictures follow the standards you chose.",
      "Each of the fifteen new rank-ups has its own scene.",
    ],
  },
  {
    version: "0.160",
    date: "2026-12-31",
    lines: [
      "The Body tab has the new 3D body from the rank-up screen, in the same blue, teal and pink as before: below, in or above your target.",
      "Open a muscle and it alone lights up, while the rest of the body goes dark.",
    ],
  },
  {
    version: "0.159",
    date: "2026-12-31",
    lines: [
      "Smoother animations in every tab. Settings sections, workout cards and muscle panels now grow and shrink together with what is under them.",
      "Tapping again before an animation has finished carries on from where it is, instead of jumping.",
      "Adding a set to a past workout no longer closes the number pad.",
    ],
  },
  {
    version: "0.158",
    date: "2026-12-31",
    lines: ["The glow around the icon on a share card is no longer cut off in a square."],
  },
  {
    version: "0.157",
    date: "2026-12-31",
    lines: [
      "Rankings now shows the exact sets that reach your next ranks. A muscle's page has one too, and so does an exercise while you log it.",
      "Finish a workout that reaches a rank for the first time and it gets the whole screen, with the muscle lit up on a new 3D body.",
      "Share a rank as a picture, from that screen or a muscle's page. It is made on your phone, and your body weight and age are never on it.",
    ],
  },
  {
    version: "0.156",
    date: "2026-12-31",
    lines: [
      "Rankings: a muscle's page now shows what each rank takes in the reps of your own best set, and how many reps would get you the next one.",
      "A muscle is now ranked only by exercises that mainly train it. Triceps dips no longer rank your chest, and the deadlift no longer ranks your hamstrings and lower back.",
      "Related lifts no longer stand in: a muscle you haven't trained with a lift of its own says what to log. New for the lower back: back extensions and rack pulls.",
      "The Estimated, Rough estimate and Provisional labels are gone. How sure the ranks are is now a note under Rankings in Settings.",
    ],
  },
  {
    version: "0.155",
    date: "2026-12-31",
    lines: [
      "Apogee now asks once whether to turn on Rankings, unless you have already chosen.",
    ],
  },
  {
    version: "0.154",
    date: "2026-12-31",
    lines: [
      "Rank names in Settings now has two tabs: Originals and Anime. The Ninja sets are under Anime, and your choice stays as it was.",
    ],
  },
  {
    version: "0.153",
    date: "2026-12-31",
    lines: [
      "Rankings: every lift can now give the top rank. None of them needs a bench press or any other exercise, and neither does your overall rank.",
      "Dips and pull-ups now rest on the results of 444 competitors in weighted dips and pull-ups. They take more weight than before, so those ranks can go down.",
      "Dumbbell side bends take a bit more weight.",
    ],
  },
  {
    version: "0.152",
    date: "2026-12-30",
    lines: [
      "Rankings: tapping quickly between ranks no longer leaves pieces of an animation stuck on the screen.",
      "Rankings: a tap on another rank now works at once, also in the middle of a rank-up.",
    ],
  },
  {
    version: "0.151",
    date: "2026-12-30",
    lines: [
      "Six new sets of rank names: Threat Level, Shinobi, Eight Gates, Eyes, Jutsu and Tailed Beasts. Find them under tabs in Settings, Rank names.",
      "Rank icons now move. Each step up in each set has its own animation, and the white bar slides between ranks.",
      "In Rankings, tap any of the six ranks to look at it, or tap the big icon to play it again. Your own rank doesn't change.",
      "The top rank of Stars is now Black Hole.",
    ],
  },
  {
    version: "0.150",
    date: "2026-12-30",
    lines: [
      "Settings, About has a new Privacy section: what stays on your phone, and what does not.",
    ],
  },
  {
    version: "0.149",
    date: "2026-12-30",
    lines: [
      "The bell and Settings at the top now stay in one place. They moved down and back as you changed pages.",
    ],
  },
  {
    version: "0.148",
    date: "2026-12-30",
    lines: [
      "Rankings: one easy set of a squat, bench press or another lift with good data no longer pulls a muscle far below what its machine lifts show.",
      "From the second workout with that lift, it sets the rank on its own again. Sets logged with 4 or more reps in reserve don't count as one.",
    ],
  },
  {
    version: "0.147",
    date: "2026-12-30",
    lines: [
      "Rankings are stricter, so most ranks go down. Your lifts haven't changed. The top three ranks now sit at the 25th, 75th and 95th percentile of competitors.",
      "Only the last 2 months count. A muscle you haven't trained since then keeps its last rank, dimmed, and is left out of your overall rank.",
      "Machine lifts take more weight. Where a muscle has a lift with better data, that lift sets the rank, and a machine alone can't give the top one.",
      "Sets of any length count now. Over 10 reps the estimate is more careful, and small lifts are compared as sets of 12.",
    ],
  },
  {
    version: "0.146",
    date: "2026-12-30",
    lines: [
      "Rankings now ranks all 20 muscles, and 62 lifts count, dumbbells, machines, pull-ups and planks among them.",
      "The best lift that trains a muscle sets its rank. Until you log one, a related lift gives a provisional rank.",
      "Ranks from our own estimates say Rough estimate, and count less toward your overall rank.",
      "Women's ranks for the pulldown, seated press and preacher curl now use a study of women, and take about 12% more.",
    ],
  },
  {
    version: "0.145",
    date: "2026-12-30",
    lines: [
      "Exercises done with dumbbells, kettlebells or one side at a time now say what to enter: the weight of one side, and reps for each side.",
      "Volume for those exercises now counts both sides, so their volume charts are higher than before. Your logged sets haven't changed.",
      "If you used to type both sides added together, those older volumes will look too high.",
    ],
  },
  {
    version: "0.144",
    date: "2026-12-30",
    lines: [
      "New: Rankings. A strength rank for each muscle and one overall, for your weight and age. Turn it on in Settings.",
      "Pick your rank names: Ascension, Stars or Grades. You can leave out any muscle.",
      "It's worked out on your phone, from sets of 1 to 9 reps. Your details never leave it, and backups leave them out.",
      "While it's on, Settings opens from the top, beside the bell.",
    ],
  },
  {
    version: "0.143",
    date: "2026-12-30",
    lines: [
      "In the two-handed landmine demos, the fingers now interlock round the end of the bar.",
    ],
  },
  {
    version: "0.142",
    date: "2026-12-30",
    lines: [
      "In the landmine press demos, and in the landmine squat and lunges, the hands now wrap round the end of the bar.",
    ],
  },
  {
    version: "0.141",
    date: "2026-12-30",
    lines: [
      "In the Landmine Squat demo the bar is now hinged in front of you, instead of running through your body.",
      "Smoother legs in the Windmills, Groiners, Iron Crosses and Step-up with Knee Raise demos.",
      "Your own exercises now have a Cardio switch, under Edit exercise. Cardio doesn't count toward your muscles, past workouts included.",
    ],
  },
  {
    version: "0.140",
    date: "2026-12-30",
    lines: [
      "Sick, on holiday or resting? You can now mark a week off, so it doesn't end your streak. It doesn't add to it either.",
      "Tap Weeks off beside your streak on the New tab. Past weeks can be marked too, as many as you need.",
    ],
  },
  {
    version: "0.139",
    date: "2026-12-30",
    lines: [
      "Timed sets have a stopwatch. Tap Start in the set's row, then Stop: the time is filled in.",
      "Tapping the check while it runs stops it, logs the set and starts your rest.",
      "It keeps the right time if you lock the phone or leave Apogee.",
    ],
  },
  {
    version: "0.138",
    date: "2026-12-30",
    lines: [
      "Timed sets can now be a PR. A set that was your longest for that exercise gets the gold star in History, also for sets you already logged.",
      "A past workout's Records line shows your longest time.",
      "Stretches and foam rolling no longer earn PRs of any kind.",
    ],
  },
  {
    version: "0.137",
    date: "2026-12-29",
    lines: [
      "In the machine rear delt fly demos your chest now rests against the pad.",
    ],
  },
  {
    version: "0.136",
    date: "2026-12-27",
    lines: [
      "You can log a time instead of reps. Planks, hangs, carries, stretches and cardio start that way.",
      "For any other exercise, tap its three dots, then Log time instead of reps. Apogee remembers it next time.",
      "Type the time like on a microwave: 130 is 1:30.",
      "Editing a past workout can change a set's time, or turn 45 reps into 45 seconds.",
    ],
  },
  {
    version: "0.135",
    date: "2026-12-26",
    lines: [
      "Hands in all the How to do it demos: every finger now has its own three joints and closes around the bar or handle, instead of going through it.",
      "In the front squat and clean demos the bar lies on the hands, not in them.",
    ],
  },
  {
    version: "0.134",
    date: "2026-12-26",
    lines: [
      "In the front squat and clean demos the elbows no longer point inward. They now sit in front of the shoulders, a little wider.",
    ],
  },
  {
    version: "0.133",
    date: "2026-12-24",
    lines: [
      "In the front squat demos the hands now lie back under the bar with the elbows high, and the bar rests on the shoulders.",
    ],
  },
  {
    version: "0.132",
    date: "2026-12-24",
    lines: [
      "The Olympic lifts now have a How to do it demo: 28 cleans, snatches, jerks and the drills for them.",
      "The bar takes its real path, the elbows turn over close to the body, and the feet move out for the catch.",
    ],
  },
  {
    version: "0.131",
    date: "2026-12-24",
    lines: ["In the 3D demos, wrists no longer bend further than a real one, and hands hold the handles of the machines properly."],
  },
  {
    version: "0.130",
    date: "2026-12-24",
    lines: [
      "Import from Strong is back, with a new screen: Settings, Import from Strong.",
      "It reads the file Strong writes today, notes included, and matches far more exercises by itself.",
      "RPE from Strong is saved as RIR, so it counts in your charts.",
      "Rows Apogee can't store, like a run with a distance, are left out and listed.",
      "Undo takes an import out again: right away, or later with the same file.",
    ],
  },
  {
    version: "0.129",
    date: "2026-12-24",
    lines: [
      "Messages like \"Workout saved.\" now pop up at the bottom and fade away.",
      "A template's Rename and Delete slide up from the bottom, and the app's name no longer takes a line at the top of each screen.",
    ],
  },
  {
    version: "0.128",
    date: "2026-12-24",
    lines: ["Swipe from the left edge to go back, or tap the tab you are on to return to its first screen or the top."],
  },
  {
    version: "0.127",
    date: "2026-12-24",
    lines: ["Import from Strong is hidden for now while it gets more work. Workouts you already imported are unchanged."],
  },
  {
    version: "0.126",
    date: "2026-12-24",
    lines: ["Settings has a slimmer kg/lb control, and True black is now a switch."],
  },
  {
    version: "0.125",
    date: "2026-12-24",
    lines: [
      "New Exercises tab: every exercise you've done, with a small trend line, and the whole library.",
      "Tap an exercise for its history, charts and records, with one line at the top about how it's going.",
      "Charts can count your RIR, show how many reps you lose between sets, and show what else changed when a lift stalls.",
      "\"You may be ready for more weight\" shows when your RIR or reps rise twice in a row at the same weight.",
    ],
  },
  {
    version: "0.124",
    date: "2026-12-24",
    lines: ["You can send feedback from Settings, under About. It opens your email app."],
  },
  {
    version: "0.123",
    date: "2026-12-24",
    lines: ["Settings is now a grouped list: Workout, Look, Your data and About."],
  },
  {
    version: "0.122",
    date: "2026-12-24",
    lines: [
      "A past workout has a cleaner screen: its title and length at the top, every set showing, gold PR badges and RIR labels.",
      "Edit, Save as template and Delete are now under the three dots.",
    ],
  },
  {
    version: "0.121",
    date: "2026-12-24",
    lines: [
      "Exercise demos: kettlebells look and hang like real ones, and exercise balls are round.",
      "Hands that were turned the wrong way round are corrected in about 75 demos, and nobody sinks into the floor in floor presses, planks and similar exercises.",
      "Kettlebell cleans and snatches, skull crushers, pullovers, Nordic curls and shoulder taps move more smoothly.",
    ],
  },
  {
    version: "0.120",
    date: "2026-12-24",
    lines: ["History opens faster when you have a lot of workouts."],
  },
  {
    version: "0.119",
    date: "2026-12-24",
    lines: ["Trends now moves like the rest of the app: it slides in from the Figure, a muscle's page slides over the list, and changing 3, 6 or 12 months eases the charts in.", "Changing the theme now fades to the new colours."],
  },
  {
    version: "0.118",
    date: "2026-12-24",
    lines: [
      "Editing a past workout now works like logging one: tap a number for the number pad, tap the set number for warm-up, and swipe a set to delete it.",
    ],
  },
  {
    version: "0.117",
    date: "2026-12-24",
    lines: [
      "Fixed: the trash button on the number pad could do nothing after you had typed a number.",
      "A title or note you are still typing is now saved when you switch to another app.",
    ],
  },
  {
    version: "0.116",
    date: "2026-12-24",
    lines: [
      "Holding a finger on a button or label no longer selects its text, and a double tap no longer zooms.",
      "Choosing a file has a proper button, and the word Loading no longer flashes as the app opens.",
    ],
  },
  {
    version: "0.115",
    date: "2026-12-23",
    lines: ["Calf raise demos: the balls of the feet now rest on the platform, with the heels hanging off it."],
  },
  {
    version: "0.114",
    date: "2026-12-23",
    lines: [
      "New exercises: Seated Cable Wrist Curl (Overhand), Standing EZ-Bar Overhead Extension and Seated Overhead Cable Triceps Extension (Rope).",
      "Arnold Press and both Cable Wrist Curls now show the standing version. The ones named Seated show the seated one.",
      "Smith Machine Seated Calf Raise now has a 3D demo.",
    ],
  },
  {
    version: "0.113",
    date: "2026-12-23",
    lines: [
      "Calf raise and tibialis raise demos: the feet now stay where they should and tip the right way.",
    ],
  },
  {
    version: "0.112",
    date: "2026-12-23",
    lines: [
      "New: Trends, at the top of the Body tab. See each muscle's weekly sets over 3, 6 or 12 months and whether its main lifts went up.",
      "Tap a muscle, then drag across a chart to compare its sets and estimated 1RM week by week.",
    ],
  },
  {
    version: "0.111",
    date: "2026-12-23",
    lines: [
      "New: people who open Apogee in a browser for the first time now see what it is and how to add it to their Home Screen. You won't see it in the app on your Home Screen.",
    ],
  },
  {
    version: "0.110",
    date: "2026-12-23",
    lines: [
      "Supersets: open an exercise's three-dot menu, tap Make superset, and choose what to do with it back to back.",
      "A light shows which set comes next. The rest starts once you have done a set of each, and Add round adds a set to all of them.",
      "Change the exercises, their order or the rest in the superset's own menu, or split it up again. Undo is there each time.",
      "Supersets are kept in History, in templates and in your backups.",
    ],
  },
  {
    version: "0.109",
    date: "2026-12-23",
    lines: [
      "Smoother: when you pick an exercise, its name glides straight into its card instead of jumping at the end.",
    ],
  },
  {
    version: "0.108",
    date: "2026-12-23",
    lines: [
      "Fixed: on some iPhones the very top of the Home Screen app, the name and the bell, looked blurred.",
    ],
  },
  {
    version: "0.107",
    date: "2026-12-23",
    lines: [
      "The workout screen is rebuilt to feel like an app. Each exercise is a card, and you tap a number to change it right there, on a number pad made for it.",
      "Swipe a set to the left to delete it, and tap Undo if you didn't mean to. Undo also brings back a deleted exercise.",
      "RIR, the rest timer and the three-dot menu open from the bottom. Drag to put sets or exercises in order.",
      "Tap a running rest to add or take 15 seconds, or skip it. An exercise's usual rest and its note are in the three-dot menu.",
    ],
  },
  {
    version: "0.106",
    date: "2026-12-23",
    lines: [
      "Notes: write one for the whole workout, and one for any exercise with the pencil beside its menu.",
      "An exercise shows its last note from an earlier workout, so a seat height or a cue is there when you need it.",
      "Notes are in History, where you can change them, and in your backups.",
    ],
  },
  {
    version: "0.105",
    date: "2026-12-23",
    lines: [
      "Weekly streak: a week counts once you train on 3 different days, and rest days never break it. It is above the calendar on the New tab, with your best run.",
      "Change the number of days, from 2 to 6, in Settings, Weekly streak. A higher goal starts this week; a lower one also counts for past weeks.",
    ],
  },
  {
    version: "0.104",
    date: "2026-12-23",
    lines: [
      "Hip thrusts and glute bridges move like a real person: the back hinges on the edge of the bench, the head stays up with the chin tucked, and in bridges the head and arms rest on the floor instead of sinking into it. 21 demos.",
      "Overhead presses: the head is back before the bar passes the face, on the way up and on the way down. In push presses, jerks and thrusters the legs drive first and the arms finish. 19 demos.",
      "Hanging leg raises keep the legs straight, as their steps say, and the body swings back a little as the legs come up. 5 demos.",
      "Landmine presses lean into the bar, except the kneeling one, and finish with the arm almost straight. 3 demos.",
    ],
  },
  {
    version: "0.103",
    date: "2026-12-23",
    lines: [
      "Pull-ups and chin-ups move like a real person: the shoulders start up by the ears and come down first, the body leans back past the bar and stays under the hands, and the way down is no longer the way up in reverse. 19 demos.",
      "Cable rows and one-arm dumbbell rows: the torso reaches forward a little and comes upright with the pull, the shoulder blades reach and squeeze, and with one arm the ribs turn a few degrees. 21 demos. Their steps now say so.",
      "Standing cable rows: the feet are flat on the floor, and the handle stops at the belly instead of inside it.",
      "The app starts a little faster: demos are worked out when you open them.",
    ],
  },
  {
    version: "0.102",
    date: "2026-12-23",
    lines: [
      "Rear delt flies, face pulls, standing cable flies and upright rows move like a real person: the shoulder blades reach forward, pull back or rise with the arms instead of standing still. 37 demos.",
      "Upright rows: the elbows lead up and out to the side all the way, and the bar no longer sinks into the thighs at the bottom.",
      "Bent-over and seated rear delt raises: the dumbbells pass in front of or beside your legs instead of through them, and with the head supported, the head now rests on the bench.",
      "Seated Face Pull: the cable now comes from the pulley. One-Arm Dumbbell Upright Row: only one dumbbell.",
    ],
  },
  {
    version: "0.101",
    date: "2026-12-23",
    lines: [
      "Lateral, front and overhead raises move like a real person: the shoulders come up and back with the arms instead of standing still, and with one arm the body makes a little room for the weight. 42 demos.",
      "The steps now say that your shoulders rise a little by themselves, so you only avoid shrugging them higher.",
      "Front raises: the weights rest against your thighs at the bottom instead of sinking into them.",
      "Seated Dumbbell Front Raise: the dumbbells pass beside your thighs instead of through them, palms facing in.",
    ],
  },
  {
    version: "0.100",
    date: "2026-12-23",
    lines: [
      "Lunges, split squats and step-ups move like a real person: the body leans as the weight goes onto the working leg, the feet roll over their toes, and the way back is no longer the way out in reverse. 51 demos.",
      "Step-ups: the body tips over the foot on the box first, then that leg lifts it. The steps now say so.",
      "Forward lunges: the standing foot no longer slides back over the floor.",
      "Landmine reverse lunge and landmine Bulgarian split squat: the bar is now in front of you instead of running through the body.",
      "Trap Bar Split Squat: shown with an open trap bar, so the back leg has room.",
    ],
  },
  {
    version: "0.99",
    date: "2026-12-23",
    lines: [
      "Deadlifts now start with the weight on the floor: up first, then down. Conventional, Sumo, Trap Bar and their variations. Rack and block pulls start on the pins or blocks.",
      "Romanian and stiff-leg deadlifts still start standing.",
      "Cable Deadlift: the weight stack now moves with the lift.",
    ],
  },
  {
    version: "0.98",
    date: "2026-12-23",
    lines: [
      "Squats move like a real person: hips and knees bend together, the body leans just enough to stay balanced over the feet, and coming up the hips lead and the chest straightens last. Back, Front, Goblet, Box, Smith Machine, Dumbbell, Overhead and their variations.",
      "The knees no longer shoot forward halfway down and slide back at the bottom, and you now stand up tall between reps.",
      "Dumbbell and Trap Bar Squat: the weights no longer pass through the legs, and the trap bar has its plates.",
      "Overhead Squat: the arms are now close to straight, as the steps say.",
    ],
  },
  {
    version: "0.97",
    date: "2026-12-23",
    lines: [
      "Deadlifts move like a real person: the hips go back first on the way down, and coming up the legs push first and the chest rises last. Conventional, Sumo, Romanian, Stiff-Legged, Rack Pull, Trap Bar and their variations.",
      "Bent-over rows: the upper body comes up a few degrees with the pull and settles again, instead of standing frozen. Barbell, T-Bar, Smith Machine, Dumbbell, Pendlay and more.",
      "The bar now stays against the legs in deadlifts instead of passing through them.",
      "Single-leg and B-stance Romanian Deadlifts: the two legs no longer stand inside each other.",
    ],
  },
  {
    version: "0.96",
    date: "2026-12-23",
    lines: [
      "Bars, dumbbells, ropes and bands in the 3D demos no longer pass through the head: skull crushers, pullovers, cable crunches, band-assisted pull-ups and others.",
      "Skull crushers now lower the weight just past the top of your head.",
      "Assisted and band Nordic curls now anchor the band behind you, where it helps you, not in front.",
      "Handles that stand upright, as in cable flies and one-arm rows, were invisible and now show.",
    ],
  },
  {
    version: "0.95",
    date: "2026-12-22",
    lines: [
      "The 3D figure has a shorter, more natural neck, in the Body tab and in every exercise demo.",
      "Pull-ups still end with the chin over the bar, and pulldowns with the bar at the chin.",
      "Behind-the-neck, trap bar and Smith machine shoulder presses: the bar now keeps clearer of the head. Dumbbell Good Morning: the dumbbell now stays against the chest instead of floating.",
    ],
  },
  {
    version: "0.94",
    date: "2026-12-22",
    lines: [
      "Dips now move like a real person: the body starts tall, tips forward on the way down with the shoulders moving ahead of the hands, and comes back up tall. Triceps, Parallel Bar, Weighted, Straight Bar, Ring and Assisted Dip.",
      "Chest Dip: leans further forward, with the elbows out wider.",
      "The written steps for dips no longer tell you to stay upright. Tucked elbows keep the work on your triceps.",
    ],
  },
  {
    version: "0.93",
    date: "2026-12-22",
    lines: [
      "Redrawn from photos of real machines in the 3D demos: shoulder presses, lat pulldowns, machine pullovers, the machine lateral raise and the plate-loaded shrug.",
      "Shoulder press machines now press overhead, not forward. The lateral raise keeps the elbows bent against its pads.",
    ],
  },
  {
    version: "0.92",
    date: "2026-12-22",
    lines: [
      "Overhead triceps extensions: the elbows now point out a little, as they do in real life, and the weight goes down as far as the elbows comfortably bend. The written steps say the same.",
      "Two-hand dumbbell and kettlebell triceps extensions: the weight now passes behind the head instead of through it.",
      "3D demos with the arms overhead: the triceps stays full through the whole repetition instead of caving in, and the shoulder keeps its rounded cap.",
    ],
  },
  {
    version: "0.91",
    date: "2026-12-22",
    lines: [
      "Redrawn from photos of real machines in the 3D demos: chest presses, pec deck and fly machines, biceps, triceps and preacher stations, seated and assisted dips, ab crunch and back extension machines, and the Smith machine.",
    ],
  },
  {
    version: "0.90",
    date: "2026-12-22",
    lines: [
      "Rebuilt the shoulder for every 3D demo with the arms overhead: the muscles no longer tear, twist or pass through each other there.",
      "Overhead triceps extensions: the elbows now stay clear of the head.",
      "Rope demos now show the rope: a strand from the end of the cable to each hand, instead of two loose handles.",
    ],
  },
  {
    version: "0.89",
    date: "2026-12-22",
    lines: [
      "Redrawn from photos of real machines in the 3D demos: the V-squat, pendulum squat, belt squat, glute kickback, hip thrust, seated leg press and the row machines. The standing leg curl and vertical leg press had no photo and follow the usual shape.",
      "Fixed: the cable, bands, chains or straps were missing from some demos, such as the cable leg curl and banded deadlifts.",
    ],
  },
  {
    version: "0.88",
    date: "2026-12-22",
    lines: [
      "Row machines, and other plate-loaded machines built from the same parts, look more solid in the 3D demos: padded seats and chest pads, heavier frames on feet, pivot hubs and two plates a side.",
    ],
  },
  {
    version: "0.87",
    date: "2026-12-22",
    lines: [
      "Redrawn from photos of real machines: the leg curls, 45 degree leg press, hack squat, hip abduction and adduction and calf raise machines in the 3D demos. More machines to follow.",
    ],
  },
  {
    version: "0.86",
    date: "2026-12-22",
    lines: [
      "Leg extension demos: your thighs now stay on the seat through the whole rep, and your calves no longer pass through its front edge.",
    ],
  },
  {
    version: "0.85",
    date: "2026-12-22",
    lines: [
      "The leg extension machine in its 3D demo now looks like the real one: padded seat and back, a housed weight stack, a frame on feet, a lever with hubs and a thick shin roller. More machines to follow.",
    ],
  },
  {
    version: "0.84",
    date: "2026-12-22",
    lines: [
      "Six more 3D how-to demos for exercises that change sides: heel touches, alternating hang cleans (one kettlebell and two), isometric wipers, the alternating renegade row and elbow to knee.",
    ],
  },
  {
    version: "0.83",
    date: "2026-12-22",
    lines: [
      "12 more 3D demos for the arms: decline skull crushers, kickbacks with a supported body, seated kickbacks, the kneeling triceps extension, standing concentration curl, high and overhead cable curls, hammer bar curl, katana extension and the cross-body extension.",
      "Left out for now: the lying curls and a few triceps moves whose movement is unclear, and the arm machines.",
    ],
  },
  {
    version: "0.82",
    date: "2026-12-22",
    lines: [
      "How-to demos for 106 more deadlift, hip and calf exercises: deadlift variations (deficit, snatch grip, axle bar, bands, chains, Smith machine, trap bar, dumbbell, kettlebell and cable), Romanian and single-leg deadlifts, good mornings, hip thrusts and glute bridges (single-leg, B-stance, Smith, cable, machine), leg curls, hip abduction and adduction on the machine and cable, and standing, seated and bodyweight calf raises.",
      "Not everything has a demo: side-lying and hands-and-knees exercises, walks, bands on the thighs or ankles, the landmine calf raise and a few machines are left out.",
    ],
  },
  {
    version: "0.81",
    date: "2026-12-22",
    lines: [
      "13 more 3D demos for the arms: incline and recline cable curls, cable concentration curl, plate, reverse plate and waiter curls, banded EZ-bar curl, Tate press and more triceps extensions.",
    ],
  },
  {
    version: "0.80",
    date: "2026-12-22",
    lines: [
      "Added 3D how-to demos for 127 more arm exercises: curls (dumbbell, barbell, EZ bar, cable, band, incline, preacher, spider and machine), wrist curls and triceps work (skull crushers, overhead extensions, pushdowns and kickbacks).",
      "Alternating curls show one arm at a time.",
    ],
  },
  {
    version: "0.79",
    date: "2026-12-22",
    lines: [
      "How-to demos for 2 more stretches: iron crosses (face down, the bent leg swung across the back) and the chest stretch on a stability ball.",
      "Left out: the all fours quad stretch, the kneeling forearm stretch, Looking At Ceiling and the World's Greatest Stretch, because the figure can't show them honestly yet.",
    ],
  },
  {
    version: "0.78",
    date: "2026-12-22",
    lines: [
      "How-to demos for 24 more stretches and mobility moves: side-lying groin and quad stretches, the side-lying floor stretch, the iliotibial band, lat and peroneal foam rolls, lying and seated groin work, chair and wall stretches, leg swings, the runner's stretch and groiners.",
      "Left out for now: the joint circles, the stretches that need a belt held to the foot, and the ones that need a partner to lift your arms.",
    ],
  },
  {
    version: "0.77",
    date: "2026-12-22",
    lines: [
      "How-to demos for 5 more stretches: the kneeling hip flexor stretch, the lying quad stretch, the half locust, the belt hip flexor and quad stretch, and the lower back curl.",
      "Where the exercise is described with a partner or a belt, the steps say so and the figure uses its own hand or a drawn belt.",
    ],
  },
  {
    version: "0.76",
    date: "2026-12-22",
    lines: [
      "How-to demos for 5 more core exercises: the kettlebell windmill, the double kettlebell windmill, the stability ball pike, the stability ball pull-in and the side jackknife.",
      "Left out for now: the advanced windmill, Landmine 180s, the medicine ball full twist, the neck side flexion and harness neck moves, and the machines with no photo.",
    ],
  },
  {
    version: "0.75",
    date: "2026-12-22",
    lines: [
      "How-to demos for 7 more core exercises: the Bosu ball cable crunch with side bends, suspended fallout, suspended reverse crunch, the cable neck curl and extension, the Copenhagen side bend and the 45 degree side bend.",
      "Still left: kettlebell windmills, the ball pike and pull-in, Landmine 180s, and the side-lying neck and jackknife moves, plus the machines that have no photo.",
    ],
  },
  {
    version: "0.74",
    date: "2026-12-22",
    lines: [
      "How-to demos for 7 foam rolling exercises: quadriceps, hamstrings, calves, feet, lower back, upper back and the deep buttock muscle. The roller stays put and the body slides over it.",
      "The steps say how long to roll and how hard to press.",
    ],
  },
  {
    version: "0.73",
    date: "2026-12-22",
    lines: [
      "How-to demos for 41 stretches: neck, arms, chest, back, calves, hamstrings, hips and floor stretches.",
      "A stretch moves into position and then holds it, and the steps say about how long to stay. Foam rolling and the rest of the stretches come next.",
    ],
  },
  {
    version: "0.72",
    date: "2026-12-22",
    lines: [
      "How-to demos for two ab machines, drawn from the maker's photos: the plate-loaded ab crunch and the ab and oblique crunch machine.",
      "The other core machines are still left out: no photo of the real machine could be found for them.",
    ],
  },
  {
    version: "0.71",
    date: "2026-12-22",
    lines: [
      "How-to demos for 11 more exercises: band hip extension and flexion, the isometric chest squeeze, plate pinch, standing plate hand squeeze, one-arm hang, balance board, Superman, Cocoons, Bottoms Up and the crossover reverse lunge. Holds stay in position for a few seconds; the steps say how long to hold for real.",
      "Not built yet: stomach vacuum (nothing to show), isometric wipers and other moves that change sides, and the ball work.",
    ],
  },
  {
    version: "0.70",
    date: "2026-12-22",
    lines: [
      "How-to demos for 4 more core exercises: Roman chair sit-up, cable dead bug, seated cable crunch and cable reverse crunch.",
      "Machines and the hardest moves (windmills, ball pike, suspension work) are still left out.",
    ],
  },
  {
    version: "0.69",
    date: "2026-12-22",
    lines: [
      "How-to demos for 14 more core exercises: standing and kneeling cable crunches (also with a twist), lying cable crunch, cable Russian twists, Pallof press with rotation, the high-pulley side bend, ball crunch, decline oblique and reverse crunch, floor oblique crunch, press sit-up, banded sit-up and the GHD sit-up.",
      "Machines (ab crunch, rotary torso, neck and the like) are still left out until they can be drawn from photos of the real machine.",
    ],
  },
  {
    version: "0.68",
    date: "2026-12-22",
    lines: [
      "How-to demos for 21 fast and unsorted exercises: kettlebell and dumbbell swings, clean and snatch pulls and shrugs, thrusters, kettlebell cleans and snatches, the kettlebell sumo high pull, the low-to-high cable chop, the flared-elbow incline row and the Svend press.",
      "Jumps, throws, carries, sled work, catches under a bar and holds are left out: the figure can't show them yet.",
    ],
  },
  {
    version: "0.67",
    date: "2026-12-22",
    lines: [
      "How-to demos for 55 more core exercises: crunch and sit-up variations, reverse crunch, V-up, hanging and captain's chair knee and leg raises, flutter and scissor kicks, lying windshield wiper, dead bug, bird dog, weighted and long-lever planks, shoulder taps, body saw, hollow hold, L-sit, barbell and ball rollouts, weighted and seated twists, cable and band chops, band Pallof press, side bends, side plank hip dip and neck work.",
      "Not everything has a demo: machines, many cable, ball and suspension variants, and the hardest holds are left out for now.",
    ],
  },
  {
    version: "0.66",
    date: "2026-12-22",
    lines: [
      "How-to demos for 124 more squat-family exercises: back squat variations (low bar, wide, narrow, paused, tempo, speed, chains, bands, safety bar), front, goblet, Zercher and overhead squats, Smith machine squats, leg presses, hack squats and other squat machines, lunges, split squats, step-ups, single-leg squats and leg extensions.",
      "Not everything has a demo: jumps, holds, and exercises where a band or cable attaches to the leg are left out.",
    ],
  },
  {
    version: "0.65",
    date: "2026-12-22",
    lines: [
      "How-to demos for the last 10 shoulder exercises: leaning dumbbell and cable lateral raises, seated incline-back raise, bent-arm side raise, behind-the-back cable raise, one-dumbbell front raise, band pull-apart, landmine lateral raise, half-kneeling landmine press and the Poliquin raise. The landmine presses now have the holder in front of you, as in the gym.",
    ],
  },
  {
    version: "0.64",
    date: "2026-12-22",
    lines: [
      "How-to demos for 8 more back exercises: assisted pull-ups and chin-ups (machine and band), alternating kettlebell row, kneeling high cable row, cable Kelso shrug and the iso-lateral low row with horizontal handles.",
    ],
  },
  {
    version: "0.63",
    date: "2026-12-22",
    lines: [
      "How-to demos for 39 more shoulder exercises: kettlebell presses, push presses and jerks, front raises overhead, band and plate lateral raises, chest-supported and cable rear delt work, rear delt rows, Y raises and the pin press.",
    ],
  },
  {
    version: "0.62",
    date: "2026-12-22",
    lines: [
      "How-to demos for 56 more rows: barbell, dumbbell, seal, T-bar, cable, machine and inverted rows.",
    ],
  },
  {
    version: "0.61",
    date: "2026-12-22",
    lines: [
      "3D how-to demos for 80 shoulder exercises: overhead presses (dumbbell, barbell, Smith, cable, band, machine, landmine, push press), lateral and front raises, rear delt raises and flyes, face pulls, upright rows and rotator cuff work.",
    ],
  },
  {
    version: "0.60",
    date: "2026-12-22",
    lines: [
      "Wide-grip bench press demos now hold the bar no wider than the rings (81 cm).",
    ],
  },
  {
    version: "0.59",
    date: "2026-12-22",
    lines: [
      "Fixed the wide-grip bench press steps to match the demo.",
    ],
  },
  {
    version: "0.58",
    date: "2026-12-22",
    lines: [
      "48 more 3D how-to demos for the back: pull-up and chin-up variations (wide, close, neutral, V-bar, weighted, towel, rings, mixed grip, sternum, chest to bar, L-sit and scapular), lat pulldowns (wide, close, underhand, V-bar, rope, one-arm, banded and machines), shrugs (behind the back, Smith, cable, band, trap bar, Kelso and more) and back extensions (bench, ball, 45 degree and GHD).",
    ],
  },
  {
    version: "0.57",
    date: "2026-12-22",
    lines: [
      "The Machine Glute Kickback is redrawn after the Hammer Strength Hip and Glute machine (you stand upright and hold the top handle), and the Reverse Hyperextension gets its ankle roller.",
    ],
  },
  {
    version: "0.56",
    date: "2026-12-22",
    lines: [
      "A 3D demo for the Two-Arm Kettlebell Swing, with a quick timing that suits a swing.",
    ],
  },
  {
    version: "0.55",
    date: "2026-12-22",
    lines: [
      "Ten more 3D demos for the hips and lower legs.",
      "Thigh Abductor and Adductor, Pull-Through, Reverse Hyperextension, One-Legged Cable Kickback, Machine Glute Kickback, Cable Hip Flexion, Machine Hip Thrust, Calf Press on the Leg Press and the Tibialis Raise.",
    ],
  },
  {
    version: "0.54",
    date: "2026-12-22",
    lines: [
      "Added 3D how-to demos for 29 more chest flies and pullovers.",
    ],
  },
  {
    version: "0.53",
    date: "2026-12-22",
    lines: [
      "8 more 3D demos for dips: parallel bar, weighted, straight bar, ring, bench, weighted bench, assisted and plate-loaded seated dips.",
    ],
  },
  {
    version: "0.52",
    date: "2026-12-22",
    lines: [
      "22 more 3D demos for push-ups: wide, close, decline (bench and ball), incline (four), Smith machine, on dumbbells, deficit, scapular, knee, wall, band, weighted, suspended and ring push-ups. The Board Press board now sits on the chest.",
    ],
  },
  {
    version: "0.51",
    date: "2026-12-22",
    lines: [
      "16 more 3D demos for chest presses on cables, bands and machines: standing, seated, flat, incline, decline, one-arm and low-to-high cable presses, band chest press, and vertical, wide, close-grip, one-arm, decline, incline and standing machine presses.",
    ],
  },
  {
    version: "0.50",
    date: "2026-12-22",
    lines: [
      "16 more 3D demos for chest presses on cables, bands and machines: standing, seated, flat, incline, decline, one-arm and low-to-high cable presses, band chest press, and vertical, wide, close-grip, one-arm, decline, incline and standing machine presses.",
    ],
  },
  {
    version: "0.49",
    date: "2026-12-22",
    lines: [
      "Fix: the resting hand in one-arm presses no longer floats.",
    ],
  },
  {
    version: "0.48",
    date: "2026-12-22",
    lines: [
      "16 more 3D demos for dumbbell and kettlebell presses: neutral grip, incline, decline, close-grip, squeeze, one-arm and alternating dumbbell presses, and kettlebell bench and floor presses.",
    ],
  },
  {
    version: "0.47",
    date: "2026-12-22",
    lines: [
      "12 more 3D demos for bench press variations: low incline, incline close grip and Swiss bar incline presses, Smith machine close, wide, reverse grip, floor and incline presses, wide-grip decline, and Smith machine decline.",
    ],
  },
  {
    version: "0.46",
    date: "2026-12-22",
    lines: [
      "23 more 3D demos for bench press variations: wide grip, powerlifting, paused, tempo, Spoto, dead, banded, chains, board and pin presses, reverse grip, neck and guillotine presses, close-grip floor press, Larsen, feet-up, cambered bar, Swiss bar and EZ-bar.",
    ],
  },
  {
    version: "0.45",
    date: "2026-12-22",
    lines: [
      "Nine more 3D demos for the legs and hips.",
      "Deadlifts: Conventional, Sumo and Trap Bar. Glutes: Hip Thrust, Barbell Glute Bridge and Glute Bridge. Calves: Standing and Seated Calf Raise.",
    ],
  },
  {
    version: "0.44",
    date: "2026-12-22",
    lines: [
      "Four more 3D demos for the core: Cable Crunch, Ab Wheel, Ab Crunch Machine and Knee Raise on a vertical station.",
      "The chest press, Machine Chest Fly and Pec Deck now follow the real machines (arms hanging from pivots, as in the maker's photos).",
      "The Crunch no longer sinks into the mat at the top.",
    ],
  },
  {
    version: "0.43",
    date: "2026-12-22",
    lines: [
      "Eight more 3D demos: Russian Twist, Cable Wood Chop (High to Low), Side Plank, Dumbbell Side Bend, Bicycle Crunch, Neck Curl (Plate), Muscle Up and Jefferson Curl.",
      "The figure can now turn and bend sideways, so many more exercises can follow.",
    ],
  },
  {
    version: "0.42",
    date: "2026-12-22",
    lines: [
      "Seven more 3D demos for the stomach and core: Crunch, Sit-Up, Decline Sit-Up, Lying Leg Raise, Hanging Leg Raise (with straps), Plank and Pallof Press.",
    ],
  },
  {
    version: "0.41",
    date: "2026-12-22",
    lines: [
      "Four more 3D demos for the back: Straight-Arm Pulldown, Rope Straight-Arm Pulldown, Back Extension (45 degrees) and Machine Lat Pullover.",
    ],
  },
  {
    version: "0.40",
    date: "2026-12-22",
    lines: [
      "Nine more 3D demos for the triceps.",
      "Rope pushdown, EZ-bar skullcrusher, lying dumbbell extension, overhead rope extension, seated press, kickback, triceps dips, triceps machine and dip machine.",
    ],
  },
  {
    version: "0.39",
    date: "2026-12-22",
    lines: [
      "Three more 3D demos for the back: Barbell Shrug, Dumbbell Shrug and Rack Pull.",
    ],
  },
  {
    version: "0.38",
    date: "2026-12-22",
    lines: [
      "Six more 3D demos for the back of the thigh.",
      "Seated and lying leg curls, Stiff-Leg Deadlift (with straps), Good Morning, Nordic curl and the Glute-Ham Raise.",
    ],
  },
  {
    version: "0.37",
    date: "2026-12-22",
    lines: [
      "Seven more 3D demos for the chest: Dumbbell Fly, three Cable Flyes (high to low, low to high and mid height), Machine Chest Fly, Pec Deck and Dumbbell Pullover.",
    ],
  },
  {
    version: "0.36",
    date: "2026-12-22",
    lines: [
      "Thirteen more 3D demos for biceps and forearms.",
      "Curls: Cable, EZ-Bar, Rope Hammer, Reverse Barbell, Incline Dumbbell, Recline Dumbbell, Preacher, Machine Preacher, Spider, Bayesian Cable and Concentration.",
      "Wrist curls: the barbell and dumbbell ones, palms up, over a bench.",
    ],
  },
  {
    version: "0.35",
    date: "2026-12-22",
    lines: [
      "Seven more 3D demos, for lunges and single-leg work: Dumbbell Lunge, Reverse Lunge, Walking Lunge, Barbell Lunge, Step-Up, Pistol Squat and Smith Machine Split Squat.",
      "The Leg Press, Hack Squat and Belt Squat are redrawn after photos of the real machines: a flatter seat back, a steeper foot plate on the hack squat, and handles in front on the belt squat.",
    ],
  },
  {
    version: "0.34",
    date: "2026-12-22",
    lines: [
      "Iso-Lateral Low Row and Plate-Loaded High Row demos: the machines and the grip width now follow photos of the real ones.",
    ],
  },
  {
    version: "0.33",
    date: "2026-12-22",
    lines: [
      "Seven 3D demos for leg machines and squats on a slope: Leg Press, Hack Squat, V-Squat, Pendulum Squat, Belt Squat, Sissy Squat and Leg Extension.",
    ],
  },
  {
    version: "0.32",
    date: "2026-12-22",
    lines: [
      "Seven more 3D demos, for the chest: Dumbbell Floor Press, Barbell Floor Press, Smith Machine Bench Press, Decline Bench Press, Machine Chest Press, Plate-Loaded Chest Press and Chest Dip.",
    ],
  },
  {
    version: "0.31",
    date: "2026-12-22",
    lines: [
      "One-Arm Dumbbell Row and Push-Up demos: the hands now rest on the bench and the floor instead of floating above them.",
      "Plate-Loaded High Row demo: the machine is now laid out like a real one, with its arms coming over your head from behind.",
    ],
  },
  {
    version: "0.30",
    date: "2026-12-22",
    lines: [
      "Five 3D demos for squats: Front Squat, Goblet Squat, Bodyweight Squat, Box Squat and Smith Machine Squat.",
    ],
  },
  {
    version: "0.29",
    date: "2026-12-22",
    lines: [
      "Fourteen more 3D demos, 32 in all.",
      "Incline presses: dumbbell, barbell, Smith machine and plate-loaded machine.",
      "Rows: Barbell, One-Arm Dumbbell, Landmine T-Bar, Smith Machine, Chest-Supported Dumbbell, Inverted, Iso-Lateral, Iso-Lateral Low, Machine (Horizontal Grip) and Plate-Loaded High Row.",
      "The \"Lifting straps recommended\" tag is now on every row and pulldown that has a demo.",
    ],
  },
  {
    version: "0.28",
    date: "2026-12-22",
    lines: [
      "Five more 3D demos: Chin-Up, Hammer Curl, Barbell Curl, Close-Grip Bench Press and Dumbbell Romanian Deadlift.",
      "The lifting straps are now light, so you can see them on the wrists, and the Romanian Deadlift has them too.",
      "A \"Lifting straps recommended\" tag on the two Romanian deadlifts, where your grip usually gives out first.",
    ],
  },
  {
    version: "0.27",
    date: "2026-12-21",
    lines: [
      "Ten more 3D demos: Barbell Bench Press, Overhead Press, Push-Up, Pull-Up, Seated Cable Row, Romanian Deadlift, Bulgarian Split Squat, Dumbbell Curl, Triceps Pushdown and Dumbbell Lateral Raise.",
      "In every demo, the color of the helping muscles stays pale in the shade, so it no longer looks like the main red.",
      "The figures move more naturally: they breathe, and the body gives a little with the effort.",
      "A bar under each demo: drag it to stop the movement at any exact point.",
    ],
  },
  {
    version: "0.26",
    date: "2026-12-21",
    lines: [
      "How to do it: a 3D demo you can turn and zoom, with the working muscles in color and written steps. It is the first row of the exercise's three-dot menu.",
      "The first three: Dumbbell Bench Press, Barbell Back Squat and Lat Pulldown. More are on the way.",
    ],
  },
  {
    version: "0.25",
    date: "2026-12-19",
    lines: [
      "Backup in Settings is one row with an arrow, like the sections above it. Tap it to open Export, Import, Storage and Offline.",
      "New backups use file format 2. Older backups still import; versions before this one can't read the new files.",
    ],
  },
  {
    version: "0.24",
    date: "2026-12-19",
    lines: [
      "Backups now include your kg/lb choice and your weekly set targets, and an import puts them back.",
      "Backups made before this version still import, and leave the settings on this phone as they are.",
    ],
  },
  {
    version: "0.23.1",
    date: "2026-12-19",
    lines: [
      "In the seasonal and holiday themes, checked sets and the rest timer take the theme's third colour.",
      "Sliding choices (kg/lb, True black, Front/Back on the Body tab) and the active tab take the theme's accent.",
    ],
  },
  {
    version: "0.23",
    date: "2026-12-19",
    lines: [
      "An inbox behind the bell at the top. A dot on the bell means something is waiting.",
      "The backup reminder and the new-version notice live here now, instead of banners across the screen.",
      "This list of what changed in each version.",
    ],
  },
  {
    version: "0.22",
    date: "2026-12-19",
    lines: [
      "Eleven themes in three groups: Everyday, Seasons and Holidays.",
      "A True black switch that works with any theme. AMOLED is now Apogee with True black on.",
    ],
  },
  {
    version: "0.21",
    date: "2026-12-19",
    lines: [
      "Themes in Settings: Apogee, AMOLED, Graphite, Evergreen for Christmas and Nocturne for Halloween.",
      "0.21.1: the exercise picker and its icons follow the theme.",
    ],
  },
  {
    version: "0.20",
    date: "2026-12-19",
    lines: [
      "Exercise library update: seven one-arm iso-lateral duplicates are hidden.",
      "Three exercises moved to the right row in the picker, and cardio is easier to find by its everyday names.",
      "Goblet Squat is now Kettlebell Goblet Squat, beside Dumbbell Goblet Squat.",
    ],
  },
  {
    version: "0.19",
    date: "2026-12-19",
    lines: [
      "RIR per set: how many reps you had left, 0 to 5+, on a checked set and in History's editor.",
      "RPE from imported workouts is kept and shown as RPE.",
    ],
  },
  {
    version: "0.18",
    date: "2026-12-19",
    lines: [
      "Delete exercise in each exercise's three-dot menu.",
      "Discard is a trash icon beside Finish.",
    ],
  },
  {
    version: "0.17",
    date: "2026-12-18",
    lines: [
      "This month's calendar on the New tab, with a dumbbell on each day you trained.",
    ],
  },
  {
    version: "0.16",
    date: "2026-12-18",
    lines: [
      "A new shape for the 3D body: better proportions and cleaner borders between muscles.",
    ],
  },
  {
    version: "0.15",
    date: "2026-12-18",
    lines: [
      "Motion in the whole app: tabs slide in, and things fade in and out instead of popping.",
      "Each tab keeps its scroll place when you come back to it.",
      "0.15.1: six small fixes from the first phone check.",
    ],
  },
  {
    version: "0.14",
    date: "2026-12-17",
    lines: [
      "3D body: tilt further, pinch to zoom, arrows to step from muscle to muscle.",
      "The head, hands and feet are a darker grey, so the muscles stand out.",
    ],
  },
  {
    version: "0.13",
    date: "2026-12-16",
    lines: [
      "Motion on History, Body and Settings. A workout in History slides in as its own page.",
      "Back and Save stay at the top of the workout editor.",
    ],
  },
  {
    version: "0.12",
    date: "2026-12-16",
    lines: [
      "A smoother New tab: rows glide to their new place and the Rest line fades.",
      "Muscles an exercise also works count as half a set.",
    ],
  },
  {
    version: "0.11",
    date: "2026-12-16",
    lines: [
      "A new exercise picker with search, filters and a form for your own exercises.",
      "Traps and neck are one muscle group. The Body tab fits on one screen.",
    ],
  },
  {
    version: "0.10",
    date: "2026-12-16",
    lines: [
      "Weekly set targets for each muscle, set from the Body tab.",
    ],
  },
];

// Compares "0.9", "0.10" and "0.15.1" by their numbers, not as text: negative when a is older than b.
export function compareVersions(a, b) {
  const pa = String(a).split(".").map(Number);
  const pb = String(b).split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

const VERSION = /^\d+(\.\d+)*$/;

// True when the newest entry is one the person has not opened the inbox on yet. Nothing read yet (null), or a stored value
// that is not a version, counts as unread.
export function hasUnreadNotes(lastRead, changelog = CHANGELOG) {
  if (changelog.length === 0) return false;
  if (typeof lastRead !== "string" || !VERSION.test(lastRead)) return true;
  return compareVersions(changelog[0].version, lastRead) > 0;
}

// Whether an entry was new to the person when the inbox opened (lastRead is the value read before opening it).
export function isNewSince(entry, lastRead) {
  if (typeof lastRead !== "string" || !VERSION.test(lastRead)) return false; // a first open marks nothing: everything is "new"
  return compareVersions(entry.version, lastRead) > 0;
}
