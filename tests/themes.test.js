// Colour themes: every theme in src/ui/themes.js has its block in src/ui/app.css, sets the same colours, and meets the
// contrast rules the default (:root) is held to in rest-timer.test.js and warmup-contrast.test.js, plus the accent's
// text, the delete red and the rest timer. Reads the real stylesheet.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { THEMES, THEME_KEY, BLACK_KEY, LIGHT_KEY, DARK_ONLY, DEFAULT_THEME } from "../src/ui/themes.js";

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const css = read("src/ui/app.css");
const tokens = (block) => Object.fromEntries([...block.matchAll(/--([a-z-]+):\s*(#[0-9a-fA-F]{6})\b/g)].map((m) => [m[1], m[2]]));
const base = tokens(/:root\s*\{([^}]*)\}/.exec(css)[1]);
const blacks = Object.fromEntries([...css.matchAll(/:root(?:\[data-theme="([a-z]+)"\])?\[data-black\] \{([^}]*)\}/g)].map((m) => [m[1] ?? DEFAULT_THEME, tokens(m[2])]));
const lights = Object.fromEntries([...css.matchAll(/:root\[data-theme="([a-z]+)"\]\[data-light\], :root\[data-light\] \[data-preview="\1"\] \{([^}]*)\}/g)].map((m) => [m[1], { ...tokens(m[2]), scheme: /color-scheme:\s*light;/.test(m[2]) }]));
const blocks = Object.fromEntries([...css.matchAll(/:root\[data-theme="([a-z]+)"\], \[data-preview="\1"\] \{([^}]*)\}/g)].map((m) => [m[1], tokens(m[2])]));

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test("themes: the list and the stylesheet agree, and the default is :root", () => {
  const others = THEMES.map((theme) => theme.id).filter((id) => id !== DEFAULT_THEME);
  assert.equal(THEMES[0].id, DEFAULT_THEME);
  assert.deepEqual(Object.keys(blocks).sort(), others.sort());
  assert.equal(new Set(THEMES.map((theme) => theme.id)).size, THEMES.length);
  for (const theme of THEMES) assert.match(theme.id, /^[a-z]+$/); // theme-boot.js accepts only these
});

test("themes: every theme block sets the same colours", () => {
  const names = Object.values(blocks).map((block) => Object.keys(block).sort().join());
  assert.equal(new Set(names).size, 1);
  for (const name of Object.keys(Object.values(blocks)[0])) assert.ok(name in base, `--${name} has a default in :root`);
});

test("themes: every theme has a True black block that makes the page and the sheet pure black", () => {
  assert.deepEqual(Object.keys(blacks).sort(), THEMES.map((theme) => theme.id).sort());
  for (const [id, block] of Object.entries(blacks)) {
    assert.equal(block.bg, "#000000", id);
    assert.equal(block.sheet, "#000000", id);
    assert.notEqual(block["sheet-edge"], "#000000", `${id}: the sheet keeps a visible top edge`);
  }
});

test("themes: every theme but the dark-only ones has a light version that sets every colour and color-scheme light", () => {
  assert.deepEqual(Object.keys(lights).sort(), THEMES.map((theme) => theme.id).filter((id) => !DARK_ONLY.includes(id)).sort());
  const names = Object.values(lights).map((block) => Object.keys(block).sort().join());
  assert.equal(new Set(names).size, 1);
  for (const [id, block] of Object.entries(lights)) {
    assert.ok(block.scheme, `${id}: color-scheme light`);
    for (const name of Object.keys(base)) assert.ok(name in block, `${id} light sets --${name}`);
  }
  const boot = read("src/ui/theme-boot.js");
  for (const id of DARK_ONLY) assert.ok(boot.includes(`id === "${id}"`), `theme-boot.js treats ${id} as dark only`);
});

const variants = THEMES.flatMap((theme) => [[theme, "dark"], [theme, "black"], ...(lights[theme.id] ? [[theme, "light"]] : [])]);
for (const [entry, mode] of variants) {
  const black = mode === "black";
  const t = { ...base, ...(blocks[entry.id] ?? {}), ...(black ? blacks[entry.id] : {}), ...(mode === "light" ? lights[entry.id] : {}) };
  const theme = { ...entry, name: mode === "dark" ? entry.name : `${entry.name}, ${mode === "black" ? "true black" : "light"}` };
  test(`themes (${theme.name}): text, muted text and the check are readable`, () => {
    assert.ok(contrast(t.muted, t.bg) >= 4.5, `muted on page ${contrast(t.muted, t.bg).toFixed(2)}`);
    assert.ok(contrast(t.muted, t.surface) >= 4.5, `muted on card ${contrast(t.muted, t.surface).toFixed(2)}`);
    assert.ok(contrast(t.muted, t.sheet) >= 4.5, `muted on the picker sheet ${contrast(t.muted, t.sheet).toFixed(2)}`);
    assert.ok(contrast(t.muted, t["surface-raised"]) >= 4.5, `muted on a row ${contrast(t.muted, t["surface-raised"]).toFixed(2)}`);
    assert.ok(contrast(t.bg, t.text) >= 4.5, "tick on the resting disc");
    assert.ok(contrast(t.text, t.surface) >= 3, "disc on the card");
    assert.notEqual(t.muted.toLowerCase(), t.text.toLowerCase());
  });
  test(`themes (${theme.name}): the accent, delete, rest timer and warm-up W are readable`, () => {
    assert.ok(contrast(t["accent-text"], t.accent) >= 4.5, "text on the accent");
    assert.ok(contrast(t.danger, t.surface) >= 4.5, "delete red on the card");
    assert.ok(contrast(t.timer, t.surface) >= 4.5, "rest timer on the card");
    assert.ok(contrast(t["warmup-text"], t["warmup-bg"]) >= 4.5, "warm-up W");
    assert.notEqual(t["warmup-bg"].toLowerCase(), t.bg.toLowerCase());
    assert.ok(contrast(t.mark, t.surface) >= 3, "a checked set's disc on the card");
    assert.ok(contrast(t.bg, t.mark) >= 4.5, "the tick on a checked set's disc");
    assert.ok(!/^#(?:[c-f][0-9a-f])(?:[0-5][0-9a-f]){2}$/i.test(t.mark), "a checked set is never red (red means delete)");
    assert.ok(contrast(t["knob-text"], t.knob) >= 4.5, "the chosen label on a sliding knob");
    assert.ok(contrast(t["knob-text"], t["knob-quiet"]) >= 4.5, "Front or Back on the Body tab's knob");
    assert.ok(contrast(t["tab-on"], t.bg) >= 3, "the active tab's icon");
    assert.ok(contrast(t.icon, t.sheet) >= 3, "the picker's equipment icons on the sheet");
    assert.ok(contrast(t["icon-strong"], t.surface) >= 3, "the empty workout's dumbbell on the card");
  });
}

test("themes: index.html applies the saved theme before the page is drawn, with the same key", () => {
  const html = read("index.html");
  const at = (text) => html.indexOf(text);
  assert.ok(at('<script src="./src/ui/theme-boot.js"></script>') > at('<link rel="stylesheet" href="./src/ui/app.css">'), "after the stylesheet, so --bg can be read");
  assert.ok(at('<script src="./src/ui/theme-boot.js"></script>') < at("</head>"));
  assert.ok(read("src/ui/theme-boot.js").includes(`localStorage.getItem("${THEME_KEY}")`));
  assert.ok(read("src/ui/theme-boot.js").includes(`localStorage.getItem("${BLACK_KEY}")`));
  assert.ok(read("src/ui/theme-boot.js").includes(`localStorage.getItem("${LIGHT_KEY}")`));
});
