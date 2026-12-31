// The rank-up screen's body file and the card to share.
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { drawCard } from "../src/ui/share-card.js";
import { unpack } from "../src/ui/rank-body.js";
import { RANKED_MUSCLES } from "../src/domain/rankings.js";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

test("rank-up body: exactly the pinned file, one base64 string with its credit, and a muscle in it for every rank", () => {
  const text = fs.readFileSync(path.join(ROOT, "assets", "body", "rank-body.js"), "utf8").replace(/\r\n/g, "\n");
  const [, base64] = /^(?:\/\/ [^\n]*\n){2}export const RANK_BODY_BASE64 = "([A-Za-z0-9+/]+=*)";\n$/.exec(text);
  assert.match(text, /ecorche by Charleeh.*CC BY-SA 4\.0/);
  const zipped = Buffer.from(base64, "base64");
  assert.equal(crypto.createHash("sha256").update(zipped).digest("hex"), "70e0b58aa35113cf19763db0247282d0fd39359be9cbcd7567d64f0ff7456490");
  const raw = zlib.gunzipSync(zipped);
  const body = unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
  assert.deepEqual(RANKED_MUSCLES.filter((muscle) => !body.apps.includes(muscle)), []);
  assert.ok(body.index.every((i) => i < body.verts) && body.position.every(Number.isFinite));
});

test("share card: it says the rank, what it is of and the app's name, and the lift only when asked", () => {
  const written = [];
  const pen = new Proxy({}, {
    get: (own, key) => own[key] ?? (key === "fillText" ? (text) => written.push(text) : key === "measureText" ? () => ({ width: 100 }) : () => ({ addColorStop() {} })),
    set: (own, key, value) => { own[key] = value; return true; },
  });
  globalThis.Path2D ??= class {};
  const card = { emblem: {}, title: "Chest", how: null, name: "Demigod", tint: "#62cdff", deep: "#1f6bf2" };
  drawCard({ getContext: () => pen }, card, { height: 1350, foot: 70 });
  assert.deepEqual(written.splice(0), ["Demigod", "Chest", "Apogee"]);
  drawCard({ getContext: () => pen }, { ...card, how: "Bench press, 205 lb × 6" }, { height: 1920, foot: 230 });
  assert.deepEqual(written, ["Demigod", "Chest", "Bench press, 205 lb × 6", "Apogee"]);
});
