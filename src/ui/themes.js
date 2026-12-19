// The app's colour themes. Each one's colours are a block in src/ui/app.css (:root is Apogee, the default); this list
// is the order and names shown in Settings. The choice is a display preference kept in localStorage, not IndexedDB,
// so that src/ui/theme-boot.js can apply it before the first frame (an IndexedDB read is asynchronous and would show
// Apogee for a moment first). It is not part of backups. Nothing here is sent anywhere.

export const THEME_KEY = "apogee.theme"; // also in src/ui/theme-boot.js
export const DEFAULT_THEME = "original";

export const THEMES = [
  { id: "original", name: "Apogee", group: "Everyday", note: "Near-black" },
  { id: "amoled", name: "AMOLED", group: "Everyday", note: "True black" },
  { id: "graphite", name: "Graphite", group: "Everyday", note: "Charcoal" },
  { id: "evergreen", name: "Evergreen", group: "Christmas", note: "Spruce and gold" },
  { id: "nocturne", name: "Nocturne", group: "Halloween", note: "Aubergine and ember" },
];

export const isTheme = (id) => THEMES.some((theme) => theme.id === id);

export function currentTheme() {
  try {
    const id = localStorage.getItem(THEME_KEY);
    return isTheme(id) ? id : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME; // storage blocked: the default
  }
}

// Puts the theme on <html> and gives the status bar the theme's page colour.
export function applyTheme(id) {
  const root = document.documentElement;
  if (id === DEFAULT_THEME || !isTheme(id)) root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", id);
  const meta = document.querySelector('meta[name="theme-color"]');
  const bg = getComputedStyle(root).getPropertyValue("--bg").trim();
  if (meta && bg) meta.setAttribute("content", bg);
}

export function setTheme(id) {
  try {
    if (id === DEFAULT_THEME) localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, id);
  } catch {
    // not saved (storage blocked): it still applies until the app is closed
  }
  applyTheme(id);
}
