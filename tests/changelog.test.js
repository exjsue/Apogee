// What's new (src/domain/changelog.js): the newest entry is this release, so a release that forgets its entry fails here
// instead of showing last version's notes as new; versions compare by number, so 0.10 is newer than 0.9.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { CHANGELOG, compareVersions, hasUnreadNotes, isNewSince } from "../src/domain/changelog.js";

const appVersion = /export const APP_VERSION = "([^"]+)"/.exec(fs.readFileSync(new URL("../src/ui/settings-view.js", import.meta.url), "utf8"))[1];

test("changelog: the newest entry is APP_VERSION, entries are newest first, each has a date and at least one line", () => {
  assert.equal(CHANGELOG[0].version, appVersion);
  for (let i = 1; i < CHANGELOG.length; i += 1) assert.ok(compareVersions(CHANGELOG[i - 1].version, CHANGELOG[i].version) > 0, `${CHANGELOG[i - 1].version} before ${CHANGELOG[i].version}`);
  for (const entry of CHANGELOG) {
    assert.match(entry.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(entry.lines.length > 0 && entry.lines.every((line) => typeof line === "string" && line.trim() !== ""), entry.version);
  }
});

test("changelog: versions compare by number", () => {
  assert.ok(compareVersions("0.10", "0.9") > 0);
  assert.ok(compareVersions("0.15.1", "0.15") > 0);
  assert.equal(compareVersions("0.21", "0.21.0"), 0);
  assert.ok(compareVersions("0.21", "0.22") < 0);
});

test("changelog: the notes are unread until the newest version is marked read", () => {
  const log = [{ version: "0.22", date: "2026-12-19", lines: ["a"] }, { version: "0.21", date: "2026-12-19", lines: ["b"] }];
  assert.equal(hasUnreadNotes(null, log), true); // never opened
  assert.equal(hasUnreadNotes("garbage", log), true);
  assert.equal(hasUnreadNotes("0.21", log), true);
  assert.equal(hasUnreadNotes("0.22", log), false);
  assert.equal(hasUnreadNotes("0.23", log), false); // a newer stored value (an older copy of the app) is not unread
  assert.equal(isNewSince(log[0], "0.21"), true);
  assert.equal(isNewSince(log[1], "0.21"), false);
  assert.equal(isNewSince(log[0], null), false); // a first open marks nothing as New
});
