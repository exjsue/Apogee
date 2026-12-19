// Runs in <head>, after the stylesheet and before the page is drawn: applies the saved theme (src/ui/themes.js) so the
// first frame is already in it. A plain script, not a module, because modules wait until the page is parsed.
(function () {
  try {
    var id = localStorage.getItem("apogee.theme");
    if (!id || !/^[a-z]+$/.test(id)) return;
    document.documentElement.setAttribute("data-theme", id);
    var meta = document.querySelector('meta[name="theme-color"]');
    var bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
    if (meta && bg) meta.setAttribute("content", bg);
  } catch (error) {
    // storage blocked: the default theme
  }
})();
