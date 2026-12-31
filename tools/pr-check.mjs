// The checks GitHub runs on a pull request (.github/workflows/pr-check.yml). Run by hand: node tools/pr-check.mjs origin/main
// It says in plain words what to fix, and on success leaves sw-manifest.js rebuilt.
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const SETTINGS = "src/ui/settings-view.js";
const CHANGELOG = "src/domain/changelog.js";
const base = process.argv[2] ?? "origin/main";
const git = (...args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8" });
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

// On GitHub an ::error:: line shows up at the top of the run; newlines must be written as %0A.
function fail(title, lines) {
  const escaped = lines.join("\n").replaceAll("%", "%25").replaceAll("\r", "").replaceAll("\n", "%0A");
  console.log(`::error title=${title}::${escaped}`);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## ${title}\n\n${lines.join("\n\n")}\n`);
  process.exit(1);
}

const changed = git("diff", "--name-only", `${base}...HEAD`).split("\n").filter(Boolean);

// 1. Typos that stop a file from loading.
for (const file of changed) {
  if (!/\.m?js$/.test(file) || file.startsWith("vendor/") || !fs.existsSync(path.join(ROOT, file))) continue;
  const result = spawnSync(process.execPath, ["--check", file], { cwd: ROOT, encoding: "utf8" });
  if (result.status === 0) continue;
  const line = new RegExp(`${path.basename(file).replaceAll(".", "\\.")}:(\\d+)`).exec(result.stderr)?.[1];
  const why = /^SyntaxError: .*$/m.exec(result.stderr)?.[0] ?? "";
  fail("A typo stops the code from loading", [
    `Look in ${file}${line ? `, at or just above line ${line}` : ""}. Often it is a missing quote, backtick, bracket or comma.`,
    why,
  ]);
}

// 2. A change to the app needs a new version number and a What's new line.
const { buildManifest, manifestSource, MANIFEST_FILE } = await import("./build-sw-manifest.js");
let manifest;
try {
  manifest = buildManifest();
} catch (error) {
  fail("sw-manifest.js could not be built", ["Usually an import line names a file that does not exist.", String(error.message)]);
}
const appFiles = new Set([...manifest.files.map((file) => file.slice(2)), "sw.js"]);
if (changed.some((file) => appFiles.has(file))) {
  const versionIn = (source) => /export const APP_VERSION = "([^"]+)"/.exec(source)?.[1];
  const now = versionIn(read(SETTINGS));
  const before = versionIn(git("show", `${base}:${SETTINGS}`));
  if (!now) fail("Version number not found", [`${SETTINGS} needs a line like: export const APP_VERSION = "0.171";`]);
  const { compareVersions } = await import("../src/domain/changelog.js");
  if (compareVersions(now, before) <= 0) {
    fail("Raise the version number", [`This changes the app, and main is already at ${before}. In ${SETTINGS}, set APP_VERSION to a higher number.`]);
  }
  const noted = /version: "([^"]+)"/.exec(read(CHANGELOG))?.[1];
  if (noted !== now) {
    fail("Add the What's new line", [`The version is ${now}, but the top entry in ${CHANGELOG} is ${noted}. Add an entry for ${now} above it.`]);
  }
}

// 3. The list that tells phones there is an update. Built before the tests, which check it.
fs.writeFileSync(path.join(ROOT, MANIFEST_FILE), manifestSource(manifest));

// 4. The Node tests.
const tests = spawnSync(process.execPath, ["--test", "--test-reporter=tap"], { cwd: ROOT, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
process.stdout.write(tests.stdout ?? "");
process.stderr.write(tests.stderr ?? "");
if (tests.status !== 0) {
  const names = [...(tests.stdout ?? "").matchAll(/^\s*not ok \d+ - (.*)$/gm)].map((match) => match[1]);
  fail("A test failed", [
    "Your change broke something the tests protect, or a test expects the old wording. These failed:",
    ...names.slice(0, 10).map((name) => `- ${name}`),
    "If it is not clear why, give Claude the link to this page.",
  ]);
}
console.log("All checks passed.");
