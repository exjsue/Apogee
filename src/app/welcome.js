// The first screen for newcomers: who sees it, and which way of adding Apogee to the Home Screen fits their browser.
// No DOM here: the browser's own words are passed in, which is also how the tests drive it.
//
// It is only ever shown in a browser tab with nothing saved in it. The Home Screen app, and anyone with a workout, a
// session under way, a template or an exercise of their own, go straight to the app; so does everyone when something
// here fails. That the screen was passed is kept in this browser's localStorage. Nothing is sent anywhere.

export const WELCOME_KEY = "apogee.welcome"; // "passed" once somebody chose to use the tab

export function isInstalled({ standalone, displayMode }) {
  return standalone === true || ["standalone", "fullscreen", "minimal-ui"].includes(displayMode);
}

// Whether this browser already holds something of the person's own.
export async function hasOwnData(store) {
  const [workouts, plan, templates, exercises] = await Promise.all([store.listWorkouts(), store.getWorkoutPlan(), store.listTemplates(), store.listExercises()]);
  return workouts.length > 0 || plan !== null || templates.length > 0 || exercises.some((exercise) => exercise.isCustom);
}

export async function needsWelcome({ installed, passed, store }) {
  if (installed || passed) return false;
  try {
    return !(await hasOwnData(store));
  } catch {
    return false; // the app itself says what is wrong with the database
  }
}

// Whether to ask, once, if Rankings should be on: of anyone who has never turned it on or off, newcomer or not, the Home
// Screen app included. Either answer is stored with the Rankings choices, so it is not asked again.
export async function needsRankingsOffer(store) {
  try {
    return !(await store.hasRankingsChoice());
  } catch {
    return false;
  }
}

// Whether to follow that question with the offer to import from Strong: only of someone with nothing saved yet. Nothing is
// stored for it; it comes only after the Rankings question, whose stored answer keeps both from coming back.
export async function needsStrongOffer(store) {
  try {
    return !(await hasOwnData(store));
  } catch {
    return false;
  }
}

// Browsers inside other apps. They cannot add to the Home Screen, and what is logged in them stays in them.
const INSIDE = [[/Instagram/, "Instagram"], [/musical_ly|BytedanceWebview|TikTok/i, "TikTok"], [/FBAN|FBAV|FB_IAB/, "Facebook"], [/Snapchat/, "Snapchat"], [/Twitter/, "X"]];

// Which steps to show: { kind, app }.
//   ios-menu   Safari 27 and later: Share is in the menu left of the address
//   ios-dots   Safari 26: Share is behind the dots right of the address
//   ios-share  Safari up to 25, and the Bottom and Top tab layouts later: a Share button at the bottom
//   ios-chrome Chrome on iPhone: Share is right of the address
//   ios-other  any other browser on an iPhone or iPad
//   inside     a browser inside another app (`app`: its name, or null)
//   android, computer
// The tab layout of Safari cannot be read by a page, so ios-menu and ios-dots offer ios-share as the other choice.
export function browserKind({ userAgent = "", touchPoints = 0 }) {
  const ipad = /iPad/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1); // an iPad says it is a Mac
  const iphone = /iPhone|iPod/.test(userAgent);
  const android = /Android/.test(userAgent);
  if (!ipad && !iphone && !android) return { kind: "computer", app: null };
  const inside = INSIDE.find(([pattern]) => pattern.test(userAgent));
  if (inside !== undefined) return { kind: "inside", app: inside[1] };
  if (android) return { kind: /; wv\)/.test(userAgent) ? "inside" : "android", app: null };
  if (/CriOS/.test(userAgent)) return { kind: iphone ? "ios-chrome" : "ios-other", app: null };
  const safari = /Version\/(\d+)[\d.]* .*Safari\//.exec(userAgent);
  // Every real browser on iOS names Safari; the web view of an app does not.
  if (!/Safari\//.test(userAgent)) return { kind: "inside", app: null };
  if (ipad || safari === null || /FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo|Brave|GSA\//.test(userAgent)) return { kind: "ios-other", app: null };
  const version = Number(safari[1]);
  return { kind: version >= 27 ? "ios-menu" : version === 26 ? "ios-dots" : "ios-share", app: null };
}
