// Frequently asked questions, shown under Settings, About (src/ui/settings-view.js). Plain text that ships with the app.
// Each answer says how the app behaves today: change it when that behaviour changes. Numbers the code holds are read
// from it, so they cannot drift.

import { E1RM_MAX_REPS } from "./strength.js";
import { OVERALL_MIN_LIFTS, RANK_DAYS } from "./rankings.js";

export const FAQ = Object.freeze([
  {
    id: "machine-weight",
    question: "What weight do I enter on a machine?",
    answer: [
      "Weight stack: the number where the pin is.",
      "Plate-loaded: the plates you put on, both sides added together. Leave out the sled or arms, which are often unmarked.",
      "If the exercise says \u201cWeight of one side\u201d, enter just one side.",
      "What matters most is doing it the same way every time, so your progress compares.",
    ],
  },
  {
    id: "bar-weight",
    question: "Do I count the bar?",
    answer: [
      "Barbell: yes, the bar plus the plates.",
      "Smith machine: add the bar if your gym says what it weighs. If not, enter the plates, and keep doing it that way.",
    ],
  },
  {
    id: "dumbbells",
    question: "What about dumbbells and one side at a time?",
    answer: [
      "Enter one dumbbell or one side, never both added up. The line under the exercise name says when.",
      "When it says reps are each side, 10 means 10 on the left and 10 on the right, logged as one set.",
    ],
  },
  {
    id: "bodyweight",
    question: "What about pull-ups, dips and other bodyweight exercises?",
    answer: ["Enter only the weight you add, or 0 for none. For ranks, Apogee counts your body weight itself."],
  },
  {
    id: "records",
    question: "How are records worked out?",
    answer: [
      `Apogee keeps your heaviest weight, best set volume, best estimated one-rep max (from sets of up to ${E1RM_MAX_REPS} reps) and, at 0 weight, most reps.`,
      "On assisted machines the weight is the help, so the record is the least help you used, or more reps with the same help.",
      "Warm-up sets never count.",
    ],
  },
  {
    id: "rir",
    question: "What is RIR?",
    answer: ["Reps in reserve: how many more reps you could have done. It\u2019s optional."],
  },
  {
    id: "ranks",
    question: "How do ranks work?",
    answer: [
      `With Rankings on, each muscle is ranked from your sets of the last ${RANK_DAYS} days, using your age, weight and men\u2019s or women\u2019s standards. An overall rank needs ${OVERALL_MIN_LIFTS} lifts.`,
      "Bench press, squat and deadlift standards come from competition results. Most others are estimates, and machines differ between gyms, so treat those ranks as rough.",
    ],
  },
  {
    id: "data",
    question: "Where is my data, and can I lose it?",
    answer: [
      "It\u2019s stored on this phone only. There\u2019s no account, so nobody can restore it for you.",
      "Clearing your browser\u2019s website data, or removing the app, can delete it. Save a backup now and then: Settings, Back up.",
    ],
  },
  {
    id: "new-phone",
    question: "How do I move to a new phone?",
    answer: [
      "Save a backup on the old phone, then import it on the new one. Importing replaces what is on the new phone.",
      "Ranking details are left out of backups, so enter those again.",
    ],
  },
  {
    id: "leg-day",
    question: "Do I have to train legs?",
    answer: ["No. Apogee can\u2019t make you. It will remember, though."],
  },
  {
    id: "get-big",
    question: "Will this app make me huge?",
    answer: ["No, that part is your job. We just write it down."],
  },
  {
    id: "squat-rack",
    question: "Can I curl in the squat rack?",
    answer: ["Legally, yes."],
  },
  {
    id: "chicken",
    question: "Why did the chicken cross the road?",
    answer: ["We don\u2019t know. Apogee doesn\u2019t track location."],
  },
  {
    id: "meaning-of-life",
    question: "What is the meaning of life?",
    answer: ["42. We don\u2019t know if that\u2019s reps or pounds."],
  },
  {
    id: "feedback",
    question: "I see a bug, missing feature, or something that could be improved. What do I do?",
    answer: ["Email us at feedback@apogeelift.com! We're always looking to provide you with the best possible experience."],
  },
]);
