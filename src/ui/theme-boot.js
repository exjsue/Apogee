// Runs in <head>, after the stylesheet and before the page is drawn: applies the saved theme, Light and True black
// (src/ui/themes.js) so the first frame is already in them. A plain script, not a module, because modules wait until the
// page is parsed.
(function () {
  try {
    var root = document.documentElement;
    var id = localStorage.getItem("apogee.theme");
    var black = localStorage.getItem("apogee.black") === "1";
    var light = localStorage.getItem("apogee.light") === "1";
    if (id === "amoled") { id = null; black = true; } // 0.21's AMOLED theme is Apogee with True black
    if (id && !/^[a-z]+$/.test(id)) id = null;
    if (!id || id === "original" || id === "graphite") light = false; // dark only, as DARK_ONLY in themes.js
    if (id) root.setAttribute("data-theme", id);
    if (light) root.setAttribute("data-light", "");
    else if (black) root.setAttribute("data-black", "");
    if (!id && !black) return;
    var meta = document.querySelector('meta[name="theme-color"]');
    var bg = getComputedStyle(root).getPropertyValue("--bg").trim();
    if (meta && bg) meta.setAttribute("content", bg);
  } catch (error) {
    // storage blocked: the default theme
  }
})();
