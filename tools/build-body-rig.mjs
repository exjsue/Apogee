// Builds assets/body/body-rig.js: how much each point of the 3D body follows each bone of its skeleton
// (src/domain/body-rig.js), for the exercise demos. Dev tool only, no network call. Run it after the body model or the
// joints change: node tools/build-body-rig.mjs. The same input always gives the same numbers.
//
// The body is one closed surface in several meshes. Points at the same place are joined, each is given to the bone it
// belongs to (by which muscle it is part of and where along the bone it lies), and those hard borders are then spread
// over the surface: every point repeatedly takes part of its neighbours' mix. Spreading along the surface, not through
// the air, keeps an arm from pulling at the ribs beside it.
//
// It also builds the shoulder's overhead shapes (see OVERHEAD in body-rig.js): how far each point there moves, and how its normal leans, on
// top of what the bones do. Each is the smoothest surface (least bending) between the trunk and the upper arm in that pose.

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { parseGlb } from "../src/ui/body-3d.js";
import { BODY_GLB_BASE64 } from "../assets/body/body-alloy-glb.js";
import { BONES, JOINTS as J, OVERHEAD, sub, dot, cross, length, unit, add, scale, rotate, conjugate, mirrored, quatAxis, quatMultiply, armSwingOf,
  writeBones, blendTurn, skinPoint } from "../src/domain/body-rig.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "assets", "body", "body-rig.js");
const parts = parseGlb(new Uint8Array(Buffer.from(BODY_GLB_BASE64, "base64")));

// Spread over these segments first; the arm, forearm and thigh are split in a still and a twisting bone afterwards.
const CENTRE = ["pelvis", "spine", "chest", "neck", "head"];
const SIDE = ["clavicle", "arm", "fore", "hand", "fingers1", "fingers2", "thumb1", "thumb2", "thigh", "shin", "foot"];
const SEGMENTS = [...CENTRE, ...SIDE.map((s) => `${s}.l`), ...SIDE.map((s) => `${s}.r`)];

const along = (p, a, b) => dot(sub(p, a), sub(b, a)) / length(sub(b, a)) ** 2; // 0 at a, 1 at b
const away = (p, a, b) => length(sub(p, add(a, scale(sub(b, a), Math.min(1, Math.max(0, along(p, a, b)))))));
const ARM = new Set(["biceps", "triceps", "forearms", "ctx_hands", "side_delts", "front_delts", "rear_delts"]);
const LEG = new Set(["quads", "hamstrings", "adductors", "calves", "ctx_shins", "ctx_feet", "glutes", "abductors"]);

// The segment of a point p on the side x >= 0 in the given mesh, and how many rounds of spreading it takes part in.
function segmentOf(id, p) {
  const [x, y] = p;
  if (id === "ctx_hands") {
    const toThumb = Math.min(away(p, J.thumb, J.thumbMiddle), away(p, J.thumbMiddle, J.thumbTip));
    const toFingers = away(p, J.knuckles, J.fingertips), index = away(p, [0.36, 0.85, 0.052], [0.372, 0.755, 0.077]);
    if (toThumb < Math.min(toFingers, index, 0.022) && along(p, J.thumb, J.thumbMiddle) > 0.15) return along(p, J.thumbMiddle, J.thumbTip) > 0 ? "thumb2" : "thumb1";
    if (along(p, J.fingers, J.fingertips) > 0) return "fingers2";
    if (along(p, J.knuckles, J.fingers) > 0) return "fingers1";
    return along(p, J.wrist, J.knuckles) > 0 ? "hand" : "fore";
  }
  if (ARM.has(id) || (id === "ctx_joints" && y > 1)) {
    if (along(p, J.elbow, J.wrist) > 0 && y < J.elbow[1] + 0.03) return "fore";
    return along(p, J.shoulder, J.elbow) > (id.endsWith("delts") ? 0.02 : -1) ? "arm" : "clavicle";
  }
  if (id === "ctx_head") return "head";
  if (LEG.has(id) || id === "ctx_joints") {
    if (id === "ctx_feet") return y < 0.12 ? "foot" : "shin";
    if (along(p, J.knee, J.ankle) > 0) return "shin";
    // The fold of the hip runs from high on the outside to low at the groin; at the back, under the seat.
    const fold = p[2] < -0.06 ? 0.965 : 0.95 + 0.6 * x;
    return y < fold ? "thigh" : "pelvis";
  }
  if (y > J.head[1]) return "head";
  if (y > J.neck[1] && x < 0.1) return "neck";
  if (y > 1.4 && x > 0.12) return "clavicle";
  return y > J.chest[1] ? "chest" : y > J.spine[1] ? "spine" : "pelvis";
}
// Rounds of spreading by place: the trunk, hips and shoulders bend over a wide band, knees and elbows a narrower one,
// fingers hardly at all.
function roundsOf(id, [x, y]) {
  if (id === "ctx_hands") return y < 0.9 ? 4 : 14;
  if (id === "forearms" || id === "biceps" || id === "triceps") return y < 1 ? 14 : y > 1.38 ? 200 : 22;
  if (id === "ctx_joints") return 22;
  if (id === "ctx_feet" || id === "ctx_shins") return 14;
  if (y < 0.75) return 22;
  return y > 1.36 && x > 0.1 ? 200 : 60;
}

// Join the points of all meshes by place.
const place = new Map();
const points = [], segment = [], rounds = [];
const pointOf = parts.map(({ id, position }) => Array.from({ length: position.length / 3 }, (_, i) => {
  const p = [...position.subarray(i * 3, i * 3 + 3)], key = p.join();
  if (!place.has(key)) {
    place.set(key, points.length);
    const right = [Math.abs(p[0]), p[1], p[2]], name = segmentOf(id, right);
    points.push(p);
    segment.push(SEGMENTS.indexOf(CENTRE.includes(name) ? name : `${name}.${p[0] < 0 ? "r" : "l"}`));
    rounds.push(roundsOf(id, right));
  }
  return place.get(key);
}));
const neighbours = points.map(() => new Set());
parts.forEach(({ index }, k) => {
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((i) => pointOf[k][index[t + i]]);
    neighbours[a].add(b).add(c); neighbours[b].add(a).add(c); neighbours[c].add(a).add(b);
  }
});

const S = SEGMENTS.length;
let mix = new Float32Array(points.length * S);
segment.forEach((s, i) => { mix[i * S + s] = 1; });
for (let round = 0; round < Math.max(...rounds); round++) {
  const next = mix.slice();
  neighbours.forEach((list, i) => {
    if (rounds[i] <= round || list.size === 0) return;
    for (let s = 0; s < S; s++) {
      let sum = 0;
      for (const j of list) sum += mix[j * S + s];
      next[i * S + s] = 0.5 * mix[i * S + s] + 0.5 * sum / list.size;
    }
  });
  mix = next;
}

// Split the twisting segments, keep the four strongest bones and store them as bytes that add up to 255.
const smooth = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
const SPLIT = {
  arm: ["armSwing", "armTwist", (p) => smooth(along(p, J.shoulder, J.elbow) / 0.85)],
  fore: ["foreSwing", "foreTwist", (p) => smooth((along(p, J.elbow, J.wrist) - 0.05) / 0.9)],
  thigh: ["thighSwing", "thighTwist", (p) => smooth(along(p, J.hip, J.knee) / 0.8)],
};
const bonesOf = points.map((p, i) => {
  const right = [Math.abs(p[0]), p[1], p[2]], list = [];
  for (let s = 0; s < S; s++) {
    const w = mix[i * S + s];
    if (w < 0.002) continue;
    const [name, side] = SEGMENTS[s].split(".");
    if (SPLIT[name] === undefined) { list.push([BONES.indexOf(SEGMENTS[s]), w]); continue; }
    const [still, twisting, share] = SPLIT[name], k = share(right);
    list.push([BONES.indexOf(`${still}.${side}`), w * (1 - k)], [BONES.indexOf(`${twisting}.${side}`), w * k]);
  }
  list.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  const four = list.slice(0, 4), total = four.reduce((sum, [, w]) => sum + w, 0);
  const bytes = four.map(([bone, w]) => [bone, Math.round(255 * w / total)]);
  bytes[0][1] += 255 - bytes.reduce((sum, [, w]) => sum + w, 0);
  while (bytes.length < 4) bytes.push([0, 0]);
  return bytes;
});

// ---- the overhead shapes ----
// The body with one shape's arms, both sides at once; the rest of it stands still.
const armsUp = ({ to, roll, rise }) => {
  const still = { turn: [0, 0, 0, 1], from: [0, 0, 0], to: [0, 0, 0] }, bones = Object.fromEntries(BONES.map((name) => [name, still]));
  const girdle = quatAxis([0, 0, 1], rise), shoulder = add(rotate(girdle, sub(J.shoulder, J.clavicle)), J.clavicle);
  const swing = quatMultiply(girdle, armSwingOf(to)), twist = quatMultiply(quatAxis(rotate(girdle, to), roll), swing);
  const own = { clavicle: { turn: girdle, from: J.clavicle, to: J.clavicle }, armSwing: { turn: swing, from: J.shoulder, to: shoulder } };
  for (const name of ["armTwist", "foreSwing", "foreTwist", "hand", "fingers1", "fingers2", "thumb1", "thumb2"]) own[name] = { turn: twist, from: J.shoulder, to: shoulder };
  for (const [name, bone] of Object.entries(own)) { bones[`${name}.l`] = bone; bones[`${name}.r`] = mirrored(bone); }
  return writeBones({ bones });
};
const from = (p, middle) => length(sub([Math.abs(p[0]), p[1], p[2]], middle));
const hold = points.map((p) => smooth((from(p, [0.22, 1.525, -0.045]) - 0.1) / 0.07)); // 0: free, 1: stays where the bones put it
const corner = points.map((p) => 1 - smooth((from(p, [0.205, 1.58, 0.03]) - 0.05) / 0.07)); // the front corner of the shoulder: rounded off at the end
const touched = points.map((_, i) => i).filter((i) => hold[i] < 1 || corner[i] > 0), free = touched.filter((i) => hold[i] < 1);
const triangles = parts.flatMap(({ index }, k) => Array.from({ length: index.length / 3 }, (_, t) => [0, 1, 2].map((c) => pointOf[k][index[t * 3 + c]])));
// Cotangent weights and areas of the resting surface.
const link = points.map(() => new Map()), area = new Float64Array(points.length);
for (const corners of triangles) {
  const [a, b, c] = corners, size = length(cross(sub(points[b], points[a]), sub(points[c], points[a])));
  if (size < 1e-12) continue;
  for (const [i, j, k] of [[a, b, c], [b, c, a], [c, a, b]]) { // the angle at k faces the edge from i to j
    const w = Math.max(0.05, Math.min(5, dot(sub(points[i], points[k]), sub(points[j], points[k])) / size)) / 2;
    link[i].set(j, (link[i].get(j) ?? 0) + w); link[j].set(i, (link[j].get(i) ?? 0) + w); area[i] += size / 6;
  }
}
const mean = free.reduce((sum, i) => sum + area[i], 0) / free.length;
// The rows of the Laplacian that a free point has a part in, as flat lists.
const rows = [...new Set(free.flatMap((i) => [i, ...link[i].keys()]))];
const rowStart = [0], column = [], weight = [];
for (const i of rows) {
  const by = mean / Math.max(area[i], 0.2 * mean);
  let sum = 0;
  for (const [j, w] of link[i]) { column.push(j); weight.push(w * by); sum += w * by; }
  column.push(i); weight.push(-sum); rowStart.push(column.length);
}
const isFree = new Uint8Array(points.length), pull = hold.map((h) => 0.005 * (h / (1.0001 - h)) ** 2);
for (const i of free) isFree[i] = 1;
const bending = (x) => { // twice the Laplacian: its transpose times itself
  const out = new Float64Array(points.length);
  for (let r = 0; r < rows.length; r++) {
    let sum = 0;
    for (let k = rowStart[r]; k < rowStart[r + 1]; k++) sum += weight[k] * x[column[k]];
    for (let k = rowStart[r]; k < rowStart[r + 1]; k++) out[column[k]] += weight[k] * sum;
  }
  return out;
};
const steep = Float64Array.from(pull);
column.forEach((j, k) => { steep[j] += weight[k] ** 2; });
// One coordinate of the smoothest surface over the free points, by conjugate gradients.
const fair = (start) => {
  const fixed = bending(start.map((v, i) => (isFree[i] ? 0 : v)));
  const apply = (x) => { const y = bending(x); for (const i of free) y[i] += pull[i] * x[i]; return y; };
  const x = Float64Array.from(start, (v, i) => (isFree[i] ? v : 0)), now = apply(x);
  const left = new Float64Array(points.length), way = new Float64Array(points.length);
  let size = 0;
  for (const i of free) { left[i] = pull[i] * start[i] - fixed[i] - now[i]; way[i] = left[i] / steep[i]; size += left[i] * way[i]; }
  const first = size;
  for (let round = 0; round < 6000 && size > 1e-10 * first; round++) {
    const push = apply(way), step = size / free.reduce((sum, i) => sum + way[i] * push[i], 0);
    let next = 0;
    for (const i of free) { x[i] += step * way[i]; left[i] -= step * push[i]; next += left[i] ** 2 / steep[i]; }
    for (const i of free) way[i] = left[i] / steep[i] + next / size * way[i];
    size = next;
  }
  return start.map((v, i) => (isFree[i] ? x[i] : v));
};
const normalsOf = (at) => {
  const sums = points.map(() => [0, 0, 0]);
  for (const [a, b, c] of triangles) { const n = cross(sub(at[b], at[a]), sub(at[c], at[a])); for (const i of [a, b, c]) for (let k = 0; k < 3; k++) sums[i][k] += n[k]; }
  return sums.map(unit);
};
const restNormals = normalsOf(points);
const shapes = OVERHEAD.map((key) => {
  const bones = armsUp(key), posed = points.map((p, i) => skinPoint(p, bonesOf[i], bones));
  const flat = [0, 1, 2].map((k) => fair(posed.map((p) => p[k]))), goal = points.map((_, i) => flat.map((g) => g[i]));
  for (let round = 0; round < 200; round++) {
    const next = touched.map((i) => {
      if (corner[i] === 0) return goal[i];
      let sum = [0, 0, 0], all = 0;
      for (const [j, w] of link[i]) { sum = add(sum, scale(goal[j], w)); all += w; }
      return add(goal[i], scale(sub(scale(sum, 1 / all), goal[i]), 0.8 * corner[i]));
    });
    touched.forEach((i, k) => { goal[i] = next[k]; });
  }
  const normals = normalsOf(goal), shape = points.map(() => [0, 0, 0, 0, 0, 0]);
  for (const i of touched) { // as seen before the bones turn it
    const back = conjugate(blendTurn(bonesOf[i], bones));
    shape[i] = [...rotate(back, sub(goal[i], posed[i])), ...scale(sub(rotate(back, normals[i]), restNormals[i]), Math.max(1 - hold[i], corner[i]))];
  }
  return shape;
});

// Per point of every mesh, in the model's order: first all the bone numbers (four bytes each), then all the shares.
const total = pointOf.reduce((sum, list) => sum + list.length, 0);
const data = new Uint8Array(total * 8);
pointOf.flat().forEach((point, i) => bonesOf[point].forEach(([bone, w], k) => { data[i * 4 + k] = bone; data[(total + i) * 4 + k] = w; }));
const packed = zlib.deflateSync(data, { level: 9 });
// Per shape: how far every point moves (x, y, z each), then how its normal leans, as signed bytes.
const MOVE_UNIT = 0.0009, LEAN_UNIT = 0.016;
const moves = new Int8Array(total * 6 * shapes.length);
shapes.forEach((shape, s) => pointOf.flat().forEach((point, i) => shape[point].forEach((v, k) => {
  moves[(s * 6 + (k < 3 ? 0 : 3)) * total + i * 3 + k % 3] = Math.max(-127, Math.min(127, Math.round(v / (k < 3 ? MOVE_UNIT : LEAN_UNIT))));
})));
const packedMoves = zlib.deflateSync(moves, { level: 9 });
fs.writeFileSync(OUT, "// Generated by tools/build-body-rig.mjs from body-alloy-glb.js; do not edit.\n"
  + "// How the points of the Apogee Alloy body follow the skeleton in src/domain/body-rig.js. An adaptation of that model:\n"
  + "// CC BY-SA 4.0, same credits, see body-alloy-LICENSE.txt.\n"
  + `export const RIG_POINTS = ${total};\n`
  + `export const RIG_DEFLATED_BASE64 = "${packed.toString("base64")}";\n`
  + "// The shoulder's overhead shapes (OVERHEAD in body-rig.js): moves and leaning normals, in these units.\n"
  + `export const MOVE_UNIT = ${MOVE_UNIT}, LEAN_UNIT = ${LEAN_UNIT};\n`
  + `export const SHAPES_DEFLATED_BASE64 = "${packedMoves.toString("base64")}";\n`);
console.log(JSON.stringify({ out: path.relative(ROOT, OUT).replaceAll("\\", "/"), points: total, joined: points.length, bytes: fs.statSync(OUT).size }));
