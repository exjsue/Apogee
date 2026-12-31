// The Body tab's 3D figure (src/ui/body-3d.js): the two pure parts that decide what is drawn. The drawing itself is
// covered by the browser tests (tests/browser/ui-smoke.js, "body 3d" rules).

import test from "node:test";
import assert from "node:assert/strict";
import zlib from "node:zlib";
import { statusFromDetails, meshesOf, muscleOfMesh, parseGlb, decodePng, joinParts, splitBody } from "../src/ui/body-3d.js";
import { unpack } from "../src/ui/rank-body.js";
import { RANK_BODY_BASE64 } from "../assets/body/rank-body.js";
import { MUSCLE_ROUTE } from "../src/ui/body-view.js";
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

// Triangles per mesh, from the release's own mesh inventory (README.md in Apogee-Alloy-Borders.zip, outside the repo).
const TRIANGLES = {
  abductors: 2352, abs: 9000, adductors: 4168, biceps: 5124, calves: 8880, chest: 9998, ctx_core: 338, ctx_feet: 4882, ctx_hands: 5114,
  ctx_head: 5490, ctx_joints: 708, ctx_shins: 6410, forearms: 7532, front_delts: 2212, glutes: 2258, hamstrings: 8262, lats: 3364,
  lower_back: 908, neck: 1450, obliques: 7576, quads: 10066, rear_delts: 2168, side_delts: 1962, traps: 3558, triceps: 5088, upper_back: 1024,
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
test("body 3d: traps and neck are joined: no pale edge or groove where they meet, their outer edge as it was, and nothing else changed", () => {
  const read = () => parseGlb(Uint8Array.from(atob(BODY_GLB_BASE64), (c) => c.charCodeAt(0)));
  const [before, after] = [read(), read()];
  joinParts(after, "traps", "neck");
  const find = (parts, id) => parts.find((part) => part.id === id);
  for (const [id, other] of [["traps", "neck"], ["neck", "traps"]]) {
    const [was, is, next] = [find(before, id), find(after, id), find(before, other)];
    const edge = [...was.fade.keys()].filter((i) => was.fade[i] < 0.01);
    const meets = (i) => { for (let j = 0; j < next.fade.length; j += 1) if (Math.hypot(...[0, 1, 2].map((k) => was.position[3 * i + k] - next.position[3 * j + k])) < 0.005) return true; return false; };
    const shared = edge.filter(meets);
    const outer = edge.filter((i) => !meets(i));
    assert.ok(shared.length > 40 && outer.length > 40, `${id}: ${shared.length} shared, ${outer.length} outer`);
    // Away from the ends of the shared edge, where the outer edge begins, every point has its whole colour (a sixth is
    // already that, in the shader).
    const ends = (i) => outer.some((j) => Math.hypot(...[0, 1, 2].map((k) => was.position[3 * i + k] - was.position[3 * j + k])) < 0.02);
    const inner = shared.filter((i) => !ends(i));
    const full = inner.filter((i) => is.fade[i] >= 1 / 6).length;
    assert.ok(inner.length > shared.length * 0.6 && full === inner.length, `${id}: ${full} of ${inner.length} inner points have their colour, ${shared.length} shared`);
    assert.ok(outer.every((i) => is.fade[i] < 0.02), `${id}: the outer edge still fades`);
    assert.ok(shared.filter((i) => is.seam[i] < 0.2).length > shared.length * 0.6, `${id}: the groove is gone`);
    assert.deepEqual([is.position, is.normal, is.ao, is.index], [was.position, was.normal, was.ao, was.index]);
  }
  for (const part of after) if (!["traps", "neck"].includes(part.id)) assert.deepEqual(part, find(before, part.id));
});

test("body 3d: the arrows' route has every muscle of the model once, and each step, also the last back to the first, goes to a muscle close by", () => {
  const parts = parseGlb(new Uint8Array(Buffer.from(BODY_GLB_BASE64, "base64"))).filter(({ id }) => !id.startsWith("ctx_") && id !== "neck");
  assert.deepEqual([...MUSCLE_ROUTE].sort(), parts.map(({ id }) => id).sort());
  const middles = Object.fromEntries(parts.map(({ id, position }) => { // of the figure's one half
    const sums = [0, 0, 0, 0];
    for (let i = 0; i < position.length; i += 3) if (position[i] >= 0) { for (const k of [0, 1, 2]) sums[k] += position[i + k]; sums[3] += 1; }
    return [id, sums.slice(0, 3).map((sum) => sum / sums[3])];
  }));
  MUSCLE_ROUTE.forEach((id, i) => {
    const next = MUSCLE_ROUTE[(i + 1) % MUSCLE_ROUTE.length];
    const apart = Math.hypot(...middles[id].map((v, k) => v - middles[next][k]));
    assert.ok(apart < 0.4, `${id} to ${next}: ${apart.toFixed(2)} of a figure 2 tall`);
  });
});

test("body 3d: the satin body, split for a colour per muscle, keeps every triangle in place, and every muscle of the arrows' route owns points on it, so a tap can open it", () => {
  const raw = zlib.gunzipSync(Buffer.from(RANK_BODY_BASE64, "base64"));
  const model = unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
  const before = model.distance.slice();
  const { source, index, pair, inside } = splitBody(model);
  assert.ok(index.length === model.index.length && index.every((at, k) => source[at] === model.index[k]), "the same triangles");
  const shown = new Map(); // muscle -> triangles that are wholly its own
  for (let t = 0; t < index.length; t += 3) {
    const at = [index[t], index[t + 1], index[t + 2]];
    assert.ok(at.every((i) => pair[2 * i] === pair[2 * at[0]] && pair[2 * i + 1] === pair[2 * at[0] + 1]), "one pair of muscles in a triangle");
    if (pair[2 * at[0]] === pair[2 * at[0] + 1] && at.every((i) => inside[2 * i] > 0)) shown.set(model.apps[pair[2 * at[0]]], (shown.get(model.apps[pair[2 * at[0]]]) ?? 0) + 1);
  }
  for (const muscle of [...MUSCLE_ROUTE, "neck"]) assert.ok((shown.get(muscle) ?? 0) > 300, `${muscle}: ${shown.get(muscle)} triangles`);
  assert.deepEqual(model.distance, before, "the rank-up screen's copy is untouched");
});
