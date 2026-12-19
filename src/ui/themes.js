// The app's colour themes. Each one's colours are a block in src/ui/app.css (:root is Apogee, the default); this list
// is the order, names and groups shown in Settings. True black is a switch on top of any theme (data-black on <html>);
// Light (data-light) picks the light version of a seasonal or holiday theme, and True black does not apply then.
// Both choices are display preferences kept in localStorage, not IndexedDB, so that src/ui/theme-boot.js can apply them
// before the first frame (an IndexedDB read is asynchronous and would show Apogee for a moment first). They are not
// part of backups. Nothing here is sent anywhere.

export const THEME_KEY = "apogee.theme"; // also in src/ui/theme-boot.js
export const BLACK_KEY = "apogee.black"; // "1" when True black is on; also in src/ui/theme-boot.js
export const LIGHT_KEY = "apogee.light"; // "1" when Light is chosen; also in src/ui/theme-boot.js
export const DARK_ONLY = ["original", "graphite"]; // no light version (John, 2026-12-19); also in src/ui/theme-boot.js
export const DEFAULT_THEME = "original";
const RETIRED = { amoled: DEFAULT_THEME }; // 0.21's AMOLED theme is Apogee with True black (0.22); theme-boot.js does the same

export const THEMES = [
  { id: "original", name: "Apogee", group: "Everyday", note: "Near-black" },
  { id: "graphite", name: "Graphite", group: "Everyday", note: "Charcoal" },
  { id: "bloom", name: "Bloom", group: "Seasons", note: "Spring" },
  { id: "tide", name: "Tide", group: "Seasons", note: "Summer" },
  { id: "maple", name: "Maple", group: "Seasons", note: "Autumn" },
  { id: "glacier", name: "Glacier", group: "Seasons", note: "Winter" },
  { id: "midnight", name: "Midnight", group: "Holidays", note: "New Year" },
  { id: "lacquer", name: "Lacquer", group: "Holidays", note: "Lunar New Year" },
  { id: "rosewood", name: "Rosewood", group: "Holidays", note: "Valentine's Day" },
  { id: "nocturne", name: "Nocturne", group: "Holidays", note: "Halloween" },
  { id: "evergreen", name: "Evergreen", group: "Holidays", note: "Christmas" },
];

export const isTheme = (id) => THEMES.some((theme) => theme.id === id);

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage blocked: the defaults
  }
}
function write(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // not saved (storage blocked): it still applies until the app is closed
  }
}

export function currentTheme() {
  const id = read(THEME_KEY);
  if (id in RETIRED) return RETIRED[id];
  return isTheme(id) ? id : DEFAULT_THEME;
}
export const trueBlack = () => read(BLACK_KEY) === "1" || read(THEME_KEY) === "amoled";
export const lightChosen = () => read(LIGHT_KEY) === "1";
export const hasLight = (id) => isTheme(id) && !DARK_ONLY.includes(id);

// Puts the theme, Light and True black on <html> and gives the status bar the page colour. Light applies only to a theme
// that has a light version; the choice is kept, so it comes back with the next such theme.
export function applyTheme(id = currentTheme(), black = trueBlack(), light = lightChosen()) {
  const root = document.documentElement;
  const isLight = light && hasLight(id);
  if (id === DEFAULT_THEME || !isTheme(id)) root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", id);
  root.toggleAttribute("data-light", isLight);
  root.toggleAttribute("data-black", black && !isLight);
  const meta = document.querySelector('meta[name="theme-color"]');
  const bg = getComputedStyle(root).getPropertyValue("--bg").trim();
  if (meta && bg) meta.setAttribute("content", bg);
}

export function setTheme(id) {
  const black = trueBlack(); // read before the key changes: a retired AMOLED choice keeps True black on
  if (black) write(BLACK_KEY, "1");
  write(THEME_KEY, id === DEFAULT_THEME ? null : id);
  applyTheme(id, black);
}

export function setLight(on) {
  write(LIGHT_KEY, on ? "1" : null);
  applyTheme(currentTheme(), trueBlack(), on);
}

export function setTrueBlack(on) {
  if (read(THEME_KEY) === "amoled") write(THEME_KEY, null);
  write(BLACK_KEY, on ? "1" : null);
  applyTheme(currentTheme(), on);
}
