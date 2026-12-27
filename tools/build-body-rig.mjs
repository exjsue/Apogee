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
import { BONES, FINGER_JOINTS, JOINTS as J, OVERHEAD, sub, dot, cross, length, unit, add, scale, rotate, conjugate, mirrored, quatAxis, quatMultiply, armSwingOf,
  writeBones, blendTurn, skinPoint } from "../src/domain/body-rig.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "assets", "body", "body-rig.js");
const parts = parseGlb(new Uint8Array(Buffer.from(BODY_GLB_BASE64, "base64")));

// Spread over these segments first; the arm, forearm and thigh are split in a still and a twisting bone afterwards.
const DIGITS = Object.keys(FINGER_JOINTS);
const CENTRE = ["pelvis", "spine", "chest", "neck", "head"];
const SIDE = ["clavicle", "arm", "fore", "hand", ...DIGITS.flatMap((name) => [1, 2, 3].map((k) => `${name}${k}`)), "thigh", "shin", "foot"];
const SEGMENTS = [...CENTRE, ...SIDE.map((s) => `${s}.l`), ...SIDE.map((s) => `${s}.r`)];

const along = (p, a, b) => dot(sub(p, a), sub(b, a)) / length(sub(b, a)) ** 2; // 0 at a, 1 at b
const away = (p, a, b) => length(sub(p, add(a, scale(sub(b, a), Math.min(1, Math.max(0, along(p, a, b)))))));
const ARM = new Set(["biceps", "triceps", "forearms", "ctx_hands", "side_delts", "front_delts", "rear_delts"]);
const LEG = new Set(["quads", "hamstrings", "adductors", "calves", "ctx_shins", "ctx_feet", "glutes", "abductors"]);

// The segment of a point p on the side x >= 0 in the given mesh, and how many rounds of spreading it takes part in.
function segmentOf(id, p) {
  const [x, y] = p;
  if (id === "ctx_hands") {
    const piece = (name) => { const at = FINGER_JOINTS[name]; return [3, 2].find((k) => along(p, at[k - 1], at[k]) > 0) ?? 1; };
    const to = (name) => { const at = FINGER_JOINTS[name]; return Math.min(...[0, 1, 2].map((k) => away(p, at[k], at[k + 1]))); };
    const [finger] = DIGITS.filter((name) => name !== "thumb").sort((a, b) => to(a) - to(b));
    if (to("thumb") < Math.min(to(finger), 0.022) && along(p, FINGER_JOINTS.thumb[0], FINGER_JOINTS.thumb[1]) > 0.15) return `thumb${piece("thumb")}`;
    if (along(p, FINGER_JOINTS[finger][0], FINGER_JOINTS[finger][1]) > 0) return `${finger}${piece(finger)}`;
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
  for (const name of ["armTwist", "foreSwing", "foreTwist", "hand", ...DIGITS.flatMap((digit) => [1, 2, 3].map((k) => `${digit}${k}`))]) own[name] = { turn: twist, from: J.shoulder, to: shoulder };
  for (const [name, bone] of Object.entries(own)) { bones[`${name}.l`] = bone; bones[`${name}.r`] = mirrored(bone); }
  return writeBones({ bones });
};
const from = (p, middle) => length(sub([Math.abs(p[0]), p[1], p[2]], middle));
const hold = points.map((p) => smooth((from(p, [0.22, 1.525, -0.045]) - 0.1) / 0.07)); // 0: free, 1: stays where the bones put it
const corner = points.map((p) => 1 - smooth((from(p, [0.205, 1.58, 0.03]) - 0.05) / 0.07)); // the front corner of the shoulder: rounded off at the end
// With the arm overhead the triceps is stretched over the elbow and stands out: how much each point of the upper arm swells, 0 to 1. Most at the
// belly of the triceps, in the middle of the arm, nothing at the elbow, and little on the biceps' side.
const FLARE = 0.014, FLARE_AT = 0.5, FLARE_BELOW = 0.5, FLARE_ABOVE = 0.42; // metres; where along the upper arm (0 shoulder, 1 elbow) it is most, and how far it runs to each side
const armOf = new Map();
{
  const belly = parts.findIndex(({ id }) => id === "triceps"), axis = unit(sub(J.elbow, J.shoulder)), arms = new Set(parts.flatMap(({ id }, k) => (ARM.has(id) && id !== "ctx_hands" && id !== "forearms" ? pointOf[k] : [])));
  const beside = (i) => { const p = [Math.abs(points[i][0]), points[i][1], points[i][2]], t = along(p, J.shoulder, J.elbow), off = sub(sub(p, J.shoulder), scale(axis, dot(sub(p, J.shoulder), axis))); return [t, off]; };
  const middle = unit([...new Set(pointOf[belly])].map(beside).filter(([t]) => t > 0.3 && t < 0.6).reduce((sum, [, off]) => add(sum, off), [0, 0, 0]));
  for (const i of arms) {
    const [t, off] = beside(i), rise = t < FLARE_AT ? smooth((t - FLARE_AT + FLARE_BELOW) / FLARE_BELOW) : 1 - smooth((t - FLARE_AT) / FLARE_ABOVE), size = length(off);
    if (rise > 0 && size > 0.01) armOf.set(i, rise * (0.15 + 0.85 * smooth((dot(off, middle) / size + 0.6) / 1.4)));
  }
}
const touched = points.map((_, i) => i).filter((i) => hold[i] < 1 || corner[i] > 0 || armOf.has(i)), free = touched.filter((i) => hold[i] < 1);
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
// The wrapped shoulder: with the arm up, the first shape's skin is laid over a surface of its own: the posed body
// joined with a rounded cap (an ellipsoid at the joint, where the deltoid bulges) and a full upper arm (a second one, so that the
// triceps runs into the shoulder without a waist) and smoothed. `from` is from the shoulder joint; lengths in metres.
const FILL = [{ from: [-0.01, 0.04, 0], radii: [0.065, 0.1, 0.07] }, { from: [0.035, 0.085, 0.015], radii: [0.07, 0.12, 0.072] }], WRAP = { blur: 0.016, rounds: 800 };
// The front deltoid starts folded across the front of the arm: for the first rounds it is drawn backward, over the top.
const DRAW = { by: -0.004, rounds: 500 };
// What is left of that fold is tucked under the muscle that lies over it, deeper under the arm's, which turn; the higher rank stays on top.
const TUCK = 0.008, TUCK_ARM = 0.02, RANK = { front_delts: 1, rear_delts: 2, side_delts: 3, triceps: 5, biceps: 5 }, OTHER_RANK = 4;
// How firmly the skin of a muscle keeps its size while it slides over that surface: the deltoid gives, so it covers the cap.
const FIRM = { triceps: 2.5, biceps: 2.5, lats: 2.5, chest: 2.5, front_delts: 0.6, side_delts: 0.6, rear_delts: 0.6 };
const grip = points.map(() => 1);
parts.forEach(({ id }, k) => { for (const i of new Set(pointOf[k])) grip[i] *= FIRM[id] ?? 1; });
// The distance to that surface (below 0 inside) and the way out of it, near `middle` on one side, from the points `at` (mirrored for the right).
const wrapField = (at, side, middle) => {
  const { blur } = WRAP;
  const H = 0.005, HALF = 0.2, N = Math.round(2 * HALF / H), base = middle.map((v) => v - HALF), id = (x, y, z) => (x * N + y) * N + z;
  const wind = new Float32Array(N * N * (N + 1));
  for (const [ia, ib, ic] of triangles) {
    const [a, b, c] = [at[ia], at[ib], at[ic]].map((p) => p.map((v, k) => (v - base[k]) / H - 0.5 + (k < 2 ? 1e-5 * (k + 1) : 0)));
    const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))), x1 = Math.min(N - 1, Math.floor(Math.max(a[0], b[0], c[0])));
    const y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))), y1 = Math.min(N - 1, Math.floor(Math.max(a[1], b[1], c[1])));
    const size = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (size === 0) continue;
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
      const u = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / size, v = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / size;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const z = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]), k = Math.max(0, Math.ceil(z));
      if (k <= N) wind[(x * N + y) * (N + 1) + k] -= Math.sign(size) * side; // crossing upward into the body is a face looking down
    }
  }
  let solid = new Float32Array(N ** 3);
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) {
    let depth = 0;
    for (let z = 0; z < N; z++) {
      depth += wind[(x * N + y) * (N + 1) + z];
      const p = [x, y, z].map((v, k) => (v + 0.5) * H + base[k] - middle[k]);
      if (depth > 0.5 || FILL.some(({ from, radii }) => Math.hypot(...p.map((v, k) => (v - from[k]) / radii[k])) < 1)) solid[id(x, y, z)] = 1;
    }
  }
  const wide = Math.ceil(2.5 * blur / H), bell = Array.from({ length: 2 * wide + 1 }, (_, k) => Math.exp(-(((k - wide) * H / blur) ** 2) / 2)), whole = bell.reduce((a, b) => a + b);
  for (const step of [N * N, N, 1]) {
    const next = new Float32Array(N ** 3);
    for (let i = 0; i < N ** 3; i++) { const place = Math.floor(i / step) % N; let sum = 0; for (let k = -wide; k <= wide; k++) sum += bell[k + wide] * solid[i + (Math.max(0, Math.min(N - 1, place + k)) - place) * step]; next[i] = sum / whole; }
    solid = next;
  }
  // Distance to the half-full surface: read off beside it, swept outward elsewhere.
  const far = new Float32Array(N ** 3).fill(9), known = new Uint8Array(N ** 3), steps = [N * N, N, 1];
  for (let x = 1; x < N - 1; x++) for (let y = 1; y < N - 1; y++) for (let z = 1; z < N - 1; z++) {
    const i = id(x, y, z), v = solid[i] - 0.5;
    if (!steps.some((s) => (solid[i + s] - 0.5) * v <= 0 || (solid[i - s] - 0.5) * v <= 0)) continue;
    far[i] = Math.min(1.5, Math.abs(v) / Math.max(1e-4, Math.hypot(...steps.map((s) => (solid[i + s] - solid[i - s]) / 2)))); known[i] = 1;
  }
  for (let pass = 0; pass < 16; pass++) for (let q = 0; q < N ** 3; q++) {
    let x = Math.floor(q / N / N), y = Math.floor(q / N) % N, z = q % N;
    if (pass & 1) x = N - 1 - x; if (pass & 2) y = N - 1 - y; if (pass & 4) z = N - 1 - z;
    const i = id(x, y, z); if (known[i]) continue;
    const m = [[x, N * N], [y, N], [z, 1]].map(([v, s]) => Math.min(v > 0 ? far[i - s] : 9, v < N - 1 ? far[i + s] : 9)).sort((a, b) => a - b);
    let d = m[0] + 1;
    if (d > m[1]) { d = (m[0] + m[1] + Math.sqrt(Math.max(0, 2 - (m[0] - m[1]) ** 2))) / 2; if (d > m[2]) { const s = m[0] + m[1] + m[2]; d = (s + Math.sqrt(Math.max(0, s * s - 3 * (m[0] ** 2 + m[1] ** 2 + m[2] ** 2 - 1)))) / 3; } }
    if (d < far[i]) far[i] = d;
  }
  for (let i = 0; i < N ** 3; i++) far[i] *= solid[i] > 0.5 ? -H : H;
  const read = (p) => {
    const g = p.map((v, k) => Math.max(0, Math.min(N - 1.001, (v - base[k]) / H - 0.5))), c = g.map(Math.floor), f = g.map((v, k) => v - c[k]); let sum = 0;
    for (let k = 0; k < 8; k++) { const o = [k >> 2, (k >> 1) & 1, k & 1]; sum += far[id(c[0] + o[0], c[1] + o[1], c[2] + o[2])] * o.reduce((m, v, n) => m * (v ? f[n] : 1 - f[n]), 1); }
    return sum;
  };
  return (p) => ({ far: read(p), out: unit([0, 1, 2].map((k) => { const d = [0, 0, 0]; d[k] = H; return read(add(p, d)) - read(sub(p, d)); })) });
};
const frontDelt = new Set(pointOf[parts.findIndex(({ id }) => id === "front_delts")]);
// Tucks the skin that lies double on the wrapped surface under the layer on top, so the two never show through each other.
const tuck = (goal, facing) => {
  const rank = points.map(() => 0), faces = [];
  parts.forEach(({ id, index }, k) => {
    const mine = RANK[id] ?? OTHER_RANK;
    for (const i of pointOf[k]) rank[i] = Math.max(rank[i], mine);
    for (let t = 0; t < index.length; t += 3) { const face = [0, 1, 2].map((c) => pointOf[k][index[t + c]]); if (face.every((i) => facing.has(i))) faces.push([face, mine]); }
  });
  const outward = ([a, b, c]) => dot(cross(sub(goal[b], goal[a]), sub(goal[c], goal[a])), facing.get(a)[0]) > 0;
  const NEAR = 0.004, cellOf = (p) => p.map((v) => Math.floor(v / 0.012)), cells = new Map(), turned = new Set();
  for (const entry of faces) {
    const corners = entry[0].map((i) => goal[i]);
    if (!outward(entry[0])) { for (const i of entry[0]) turned.add(i); continue; }
    const low = cellOf([0, 1, 2].map((k) => Math.min(...corners.map((p) => p[k])) - NEAR)), high = cellOf([0, 1, 2].map((k) => Math.max(...corners.map((p) => p[k])) + NEAR));
    for (let x = low[0]; x <= high[0]; x++) for (let y = low[1]; y <= high[1]; y++) for (let z = low[2]; z <= high[2]; z++) { const name = `${x},${y},${z}`; if (!cells.has(name)) cells.set(name, []); cells.get(name).push(entry); }
  }
  const covers = ([a, b, c], p, out) => {
    const e = sub(goal[b], goal[a]), f = sub(goal[c], goal[a]), m = cross(e, f), size = dot(m, m), d = sub(p, goal[a]);
    if (size < 1e-16 || Math.abs(dot(d, out)) > NEAR) return false;
    const u = dot(cross(d, f), m) / size, v = dot(cross(e, d), m) / size;
    return u >= 0 && v >= 0 && u + v <= 1;
  };
  const may = ([i, [, share]]) => rank[i] < RANK.triceps && share >= 0.3;
  const under = new Map(); // how deep each tucked point goes
  for (const [i, [out, share]] of facing) {
    if (!may([i, [out, share]])) continue;
    const over = (cells.get(cellOf(goal[i]).join()) ?? []).filter(([face, above]) => above > rank[i] && !face.includes(i) && covers(face, goal[i], out));
    if (over.length) under.set(i, over.some(([, above]) => above === RANK.triceps) ? TUCK_ARM : TUCK);
  }
  // The inside-out strip beside a tucked layer goes with it.
  for (let round = 0; round < 2; round++) for (const i of turned) if (!under.has(i) && may([i, facing.get(i)])) {
    const deep = Math.max(...[...link[i].keys()].map((j) => under.get(j) ?? 0));
    if (deep > 0) under.set(i, deep);
  }
  for (const [i, deep] of under) { const [out, share] = facing.get(i); goal[i] = sub(goal[i], scale(out, deep * share)); }
  // Single points left standing above their neighbours join them.
  for (let round = 0; round < 6; round++) for (const [i, [out]] of facing) {
    const near = [...link[i].keys()], middle = scale(near.reduce((sum, j) => add(sum, goal[j]), [0, 0, 0]), 1 / near.length);
    if (dot(sub(goal[i], middle), out) > 0.005) goal[i] = middle;
  }
};
const shapes = OVERHEAD.map((key, shapeAt) => {
  const bones = armsUp(key), posed = points.map((p, i) => skinPoint(p, bonesOf[i], bones));
  const flat = [0, 1, 2].map((k) => fair(posed.map((p) => p[k]))), goal = points.map((_, i) => flat.map((g) => g[i]));
  const swollen = normalsOf(goal);
  for (const [i, share] of armOf) goal[i] = add(goal[i], scale(swollen[i], FLARE * share * (shapeAt === 0 ? 1 : 0.5)));
  const wrapped = shapeAt === 0, girdle = quatAxis([0, 0, 1], key.rise), joint = add(rotate(girdle, sub(J.shoulder, J.clavicle)), J.clavicle);
  const leanTo = new Map(); // the wrapped points: which way the surface faces there, and how far they follow it
  if (wrapped) for (const side of [1, -1]) {
    const flip = (p) => [p[0] * side, p[1], p[2]];
    const field = wrapField(goal.map(flip), side, joint);
    const mine = free.filter((i) => points[i][0] * side > 0.02), at = new Map(mine.map((i) => [i, flip(goal[i])]));
    const share = new Map(mine.map((i) => [i, 1 - smooth((length(sub(at.get(i), joint)) - 0.115) / 0.045)]));
    const place = (j) => at.get(j) ?? flip(goal[j]);
    for (let round = 0; round < WRAP.rounds; round++) for (const i of mine) {
      const w = share.get(i) * (1 - hold[i]); if (w <= 0) continue;
      let sum = [0, 0, 0], all = 0;
      for (const [j, k] of link[i]) { const g = k * grip[i] * grip[j]; sum = add(sum, scale(place(j), g)); all += g; }
      const here = at.get(i); let to = add(here, scale(sub(scale(sum, 1 / all), here), 0.9 * w));
      if (round < DRAW.rounds && frontDelt.has(i)) to = add(to, [0, 0, DRAW.by * w * (1 - round / DRAW.rounds)]);
      const { far, out } = field(to);
      at.set(i, sub(to, scale(out, far * w)));
    }
    for (const i of mine) { goal[i] = flip(at.get(i)); leanTo.set(i, [flip(field(at.get(i)).out), share.get(i) * (1 - hold[i])]); }
  }
  if (wrapped) tuck(goal, leanTo);
  else for (let round = 0; round < 200; round++) {
    const next = touched.map((i) => {
      if (corner[i] === 0) return goal[i];
      let sum = [0, 0, 0], all = 0;
      for (const [j, w] of link[i]) { sum = add(sum, scale(goal[j], w)); all += w; }
      return add(goal[i], scale(sub(scale(sum, 1 / all), goal[i]), 0.8 * corner[i]));
    });
    touched.forEach((i, k) => { goal[i] = next[k]; });
  }
  const normals = normalsOf(goal).map((n, i) => { const [out, w] = leanTo.get(i) ?? [n, 0]; return unit(add(scale(n, 1 - w), scale(out, w))); });
  const shape = points.map(() => [0, 0, 0, 0, 0, 0]);
  for (const i of touched) { // as seen before the bones turn it
    const back = conjugate(blendTurn(bonesOf[i], bones));
    shape[i] = [...rotate(back, sub(goal[i], posed[i])), ...scale(sub(rotate(back, normals[i]), restNormals[i]), Math.max(1 - hold[i], corner[i], Math.min(1, 3 * (armOf.get(i) ?? 0))))];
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
