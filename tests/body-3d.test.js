// The Body tab's 3D figure (src/ui/body-3d.js): the two pure parts that decide what is drawn. The drawing itself is
// covered by the browser tests (tests/browser/ui-smoke.js, "body 3d" rules).

import test from "node:test";
import assert from "node:assert/strict";
import zlib from "node:zlib";
import { statusFromDetails, meshesOf, muscleOfMesh, parseGlb, decodePng } from "../src/ui/body-3d.js";
import { BODY_GLB_BASE64 } from "../assets/body/body-alloy-glb.js";
import { LIGHTING_PNG_BASE64 } from "../assets/body/body-alloy-lighting.js";

test("body 3d: the status of each muscle is its detail's position alone (below, within, above, or none), and the neck mesh takes the traps status", () => {
  const details = {
    quads: { position: "above" }, glutes: { position: "within" }, hamstrings: { position: "below" }, chest: { position: null },
    traps: { position: "below" },
  };
  assert.deepEqual(statusFromDetails(details), { quads: "over", glutes: "in", hamstrings: "under", chest: null, traps: "under", neck: "under" });
  assert.deepEqual(statusFromDetails({ traps: { position: null } }), { traps: null, neck: null }, "no sets: no colour on either");
  assert.deepEqual(statusFromDetails({ calves: { position: "within" } }), { calves: "in" }, "no traps, no neck entry");
  assert.deepEqual([meshesOf("traps"), meshesOf("quads"), muscleOfMesh("neck"), muscleOfMesh("traps")], [["traps", "neck"], ["quads"], "traps", "traps"]);
});

// Triangles per mesh, from the release's own mesh inventory (README.md in Alloy-Torso.zip, outside the repo).
const TRIANGLES = {
  abductors: 2352, abs: 9000, adductors: 4168, biceps: 5124, calves: 8880, chest: 9998, ctx_core: 338, ctx_feet: 4882, ctx_hands: 5114,
  ctx_head: 5490, ctx_joints: 708, ctx_shins: 6410, forearms: 7532, front_delts: 3512, glutes: 2258, hamstrings: 8262, lats: 3364,
  lower_back: 908, neck: 1450, obliques: 7576, quads: 10066, rear_delts: 2168, side_delts: 1962, traps: 2258, triceps: 5088, upper_back: 1024,
};

test("body 3d: the viewer reads every Alloy mesh whole, with its _AO, _FADE and _SEAM per vertex in 0 to 1, and the lighting lookup decodes to exactly the PNG's bytes", async () => {
  const parts = parseGlb(new Uint8Array(Buffer.from(BODY_GLB_BASE64, "base64")));
  assert.deepEqual(Object.fromEntries(parts.map((p) => [p.id, p.index.length / 3])), TRIANGLES);
  for (const p of parts) {
    const vertices = p.position.length / 3;
    assert.equal(p.normal.length, vertices * 3, `${p.id}: a normal per vertex`);
    for (const name of ["ao", "fade", "seam"]) {
      assert.equal(p[name].length, vertices, `${p.id}: ${name} per vertex`);
      assert.ok(p[name].every((x) => x >= 0 && x <= 1), `${p.id}: ${name} in 0 to 1`);
    }
    assert.ok(p.index.every((i) => i < vertices), `${p.id}: indices in range`);
  }
  // The lookup: the module's PNG, decoded by the viewer, against the same rows inflated by zlib (every row filter 0).
  const png = Buffer.from(LIGHTING_PNG_BASE64, "base64");
  const { width, height, rgba } = await decodePng(new Uint8Array(png));
  assert.deepEqual([width, height], [256, 256]);
  const idat = png.subarray(8 + 25 + 8, png.length - 12 - 4); // one IDAT chunk between IHDR and IEND
  const raw = zlib.inflateSync(idat);
  const expected = new Uint8Array(256 * 256 * 4);
  for (let y = 0; y < 256; y++) {
    assert.equal(raw[y * 769], 0, "filter 0");
    for (let x = 0; x < 256; x++) expected.set([...raw.subarray(y * 769 + 1 + x * 3, y * 769 + 4 + x * 3), 255], (y * 256 + x) * 4);
  }
  assert.ok(Buffer.from(rgba).equals(Buffer.from(expected)), "the same bytes");
  await assert.rejects(decodePng(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8])), /not a PNG/);
});