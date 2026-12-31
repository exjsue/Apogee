// The Body tab's 3D muscle figure: the satin body of the rank-up screen (assets/body/rank-body.js, CC BY-SA 4.0, see
// assets/body/rank-body-LICENSE.txt), drawn with its own surface (rank-body.js, MANY) and the vendored part of three.js
// (vendor/three-bundle.min.js, built by tools/build-body-3d.mjs). Both are loaded with import() the first time the Body
// tab opens; the page makes no request of its own (its policy has connect-src 'none'), and the service worker list finds
// them from the import() calls. The exercise demos (demo-3d.js) still use the older Alloy body, whose files are read here.
//
// One viewer, one WebGL context, for the app's lifetime (loadBody3d). Each drawing of the Body tab attaches the same
// canvas to its new stage. Drawing stops when the canvas leaves the page (another tab) or the page is hidden, and the
// next attach starts it again. If the loader fails (no WebGL, an import error, no PNG decoder) the caller draws the 2D
// diagram; a lost context is waited for LOST_GIVE_UP_MS, and only then reported as gone for good (onGone), so the caller
// can switch to 2D for the rest of the session.
//
// What it shows: one mesh. Every point belongs to a muscle or to the rest (head, hands, feet, joints: drawn, never
// selectable). Status comes from the caller (statusFromDetails): under, in range, over, or none. The neck is drawn but
// belongs to "traps" here, as everywhere in the app: it takes the traps status, a tap on it selects traps, and selecting
// traps lights and frames both.
//
// The look: a muscle takes its status colour, grey without sets, and spreads it from its middle; the rest is dark satin.
// With a muscle selected the others go dark and it alone is lit, throwing some light on what is beside it. The stage
// gradient and floor shadows are drawn in the same pass. One pass per frame; a second, of muscle codes, only for a tap.
// While the view moves it is drawn at MOVING pixels a point, and once it stands at up to DPR_CAP.
//
// Layout: the canvas fills the stage. The "body area" is the part of the stage the figure is framed in: all of it with
// nothing selected, the part left of the caller's sidebar with a muscle selected (attach's areaWidth). With a
// selection the camera is solved so the whole selected muscle (every mesh of it, both sides) fits the body area with
// FIT_MARGIN on each side and room kept for the buttons under it (attach's reserveBelow), at any turn and tilt.
//
// Motion (Alloy README): enter 380 ms focus (yaw -8 degrees to 0, scale 0.97 to 1) with the 620 ms status spread from
// the first frame; open 340 ms focus, switch 210 ms focus, close 260 ms focus; selection and dimming 180 ms standard in,
// 260 ms standard out; Front/Back 300 ms focus, shortest way; status change 200 ms, clear 180 ms standard; idle spin
// 4 degrees a second at half the frame rate, with nothing selected, after 4 s without input, 250 ms smooth ramp;
// a one-finger drag turns (sideways) and tilts (up and down, more gently), almost to straight above and below; two
// fingers zoom, and what is between them stays between them; Front/Back also level the tilt and end the zoom. Every change starts from the current value. Reduced motion makes all of it
// immediate and turns the idle spin off.

import { FAR, FRAG, VERT, linear, loadSatinModel } from "./rank-body.js";

export const STATUS_OF_POSITION = Object.freeze({ below: "under", within: "in", above: "over" });

// { muscleId: "under" | "in" | "over" | null } for every muscle in details (src/domain/muscle-detail.js), from its
// position alone (null: no sets in the window), and the neck mesh with the traps status.
export function statusFromDetails(details) {
  const status = {};
  for (const [id, detail] of Object.entries(details)) status[id] = STATUS_OF_POSITION[detail.position] ?? null;
  if ("traps" in status) status.neck = status.traps;
  return status;
}

// The meshes that stand for one app muscle, and the app muscle a mesh belongs to.
export const meshesOf = (muscle) => (muscle === "traps" ? ["traps", "neck"] : [muscle]);
export const muscleOfMesh = (mesh) => (mesh === "neck" ? "traps" : mesh);

// Reads the GLB the model build writes: one node per mesh, float POSITION, NORMAL, _AO, _FADE and _SEAM, and 16 or 32
// bit indices, no strides. Anything else is refused rather than guessed. Pure: no DOM. Returns
// [{ id, position, normal, ao, fade, seam, index }] in node order.
export function parseGlb(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0, true) !== 0x46546c67) throw new Error("not a GLB");
  const jsonLength = view.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jsonLength)));
  const bin = bytes.byteOffset + 20 + jsonLength + 8;
  const read = (index, Type, size) => {
    if (index === undefined) throw new Error("a mesh attribute is missing");
    const accessor = json.accessors[index];
    const bufferView = json.bufferViews[accessor.bufferView];
    if (bufferView.byteStride && bufferView.byteStride !== size * Type.BYTES_PER_ELEMENT) throw new Error("interleaved data is not supported");
    const start = bin + (bufferView.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
    return new Type(bytes.buffer.slice(start, start + accessor.count * size * Type.BYTES_PER_ELEMENT));
  };
  const Index = { 5123: Uint16Array, 5125: Uint32Array };
  return json.nodes.map((node) => {
    const { attributes, indices } = json.meshes[node.mesh].primitives[0];
    return {
      id: node.name,
      position: read(attributes.POSITION, Float32Array, 3),
      normal: read(attributes.NORMAL, Float32Array, 3),
      ao: read(attributes._AO, Float32Array, 1),
      fade: read(attributes._FADE, Float32Array, 1),
      seam: read(attributes._SEAM, Float32Array, 1),
      index: read(indices, Index[json.accessors[indices].componentType], 1),
    };
  });
}

// Two muscles that are shown, counted and selected as one (traps and neck): the model fades each one's colour to silver
// at its own edge, which drew a pale line where they meet. Works out fade and seam again as if their shared edge were not
// an edge: the distance to the edge of the pair, on each mesh's own scale. Pure; changes the two parts.
export function joinParts(parts, first, second) {
  const pair = [first, second].map((id) => parts.find((part) => part.id === id));
  if (pair.includes(undefined)) return;
  const SAME = 0.005; // metres: points this close belong to both meshes
  const apart = (a, i, b, j) => Math.hypot(a.position[3 * i] - b.position[3 * j], a.position[3 * i + 1] - b.position[3 * j + 1], a.position[3 * i + 2] - b.position[3 * j + 2]);
  const nearest = (part, i, points) => points.reduce((best, [other, j]) => Math.min(best, apart(part, i, other, j)), Infinity);
  const edges = pair.map((part) => [...part.fade.keys()].filter((i) => part.fade[i] < 0.01).map((i) => [part, i]));
  const shared = edges.map((edge, k) => edge.filter(([part, i]) => nearest(part, i, edges[1 - k]) < SAME));
  const outer = edges.flatMap((edge, k) => edge.filter((point) => !shared[k].includes(point)));
  if (shared[0].length === 0 || outer.length === 0) return;
  pair.forEach((part, k) => {
    const all = [...part.fade.keys()];
    const own = all.map((i) => nearest(part, i, edges[k]));
    const scales = all.filter((i) => part.fade[i] > 0.05 && part.fade[i] < 0.95).map((i) => own[i] / part.fade[i]).sort((a, b) => a - b);
    const full = scales[Math.floor(scales.length / 2)]; // how far from the edge this mesh has its full colour
    for (const i of all) {
      const away = nearest(part, i, outer);
      part.fade[i] = Math.max(part.fade[i], Math.min(1, away / full));
      if (nearest(part, i, shared[k]) < 2 * SAME) part.seam[i] *= Math.max(0, 1 - away / (4 * SAME)); // the dark groove goes with it
    }
  });
}

// Decodes an 8-bit RGB, non-interlaced PNG (the lighting lookup) to RGBA bytes, alpha 255, rows top first. Its own
// decoder, so the bytes are exactly the file's: no browser colour management can touch them. Pure: no DOM.
export async function decodePng(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (![137, 80, 78, 71, 13, 10, 26, 10].every((b, i) => bytes[i] === b)) throw new Error("not a PNG");
  let width = 0, height = 0;
  const idat = [];
  for (let at = 8; at + 8 <= bytes.length;) {
    const length = view.getUint32(at);
    const type = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    const data = bytes.subarray(at + 8, at + 8 + length);
    if (type === "IHDR") {
      [width, height] = [view.getUint32(at + 8), view.getUint32(at + 12)];
      if (data[8] !== 8 || data[9] !== 2 || data[12] !== 0) throw new Error("only 8-bit RGB PNGs without interlacing");
    } else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
    at += 12 + length;
  }
  const raw = new Uint8Array(await new Response(new Blob(idat).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
  const stride = width * 3;
  if (width === 0 || raw.length !== height * (stride + 1)) throw new Error("PNG data has the wrong length");
  const rgba = new Uint8Array(width * height * 4);
  let prev = new Uint8Array(stride), row = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= 3 ? row[x - 3] : 0, b = prev[x], c = x >= 3 ? prev[x - 3] : 0;
      let p;
      if (filter === 0) p = 0;
      else if (filter === 1) p = a;
      else if (filter === 2) p = b;
      else if (filter === 3) p = (a + b) >> 1;
      else if (filter === 4) {
        const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
        p = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      } else throw new Error(`unknown PNG filter ${filter}`);
      row[x] = (line[x] + p) & 255;
    }
    for (let x = 0; x < width; x++) rgba.set([row[x * 3], row[x * 3 + 1], row[x * 3 + 2], 255], (y * width + x) * 4);
    [prev, row] = [row, prev];
  }
  return { width, height, rgba };
}

// The status colours of the satin body, [tint, deep] as the rank-up screen has them.
const STATUS_COLOURS = { under: ["#5fcaff", "#1f6bf5"], in: ["#7df2e6", "#12a3a3"], over: ["#ffa6dc", "#a8478f"] };
const PLAIN = ["#c4ccd8", "#77808e"], PLAIN_OPEN = ["#ffffff", "#c3ccd9"]; // no sets, and with that muscle open
const OPEN_GAIN = 2.4; // so that grey stands out as the colours do
const PLAIN_LAMP = 0.2; // and its light on the muscles beside it stays below its own
const ALL_LIT = 0.8; // how strongly the muscles are lit with none selected
// The older body's colours, for the exercise demos.
export const SILVER = "D2D7DE";
// Everything that is not a muscle to train (head, hands, feet, shins, joints, core): clearly darker than an untrained
// muscle, so that nobody expects a tap on it to do something.
export const CONTEXT = "3E444D";
// The stage: a radial gradient in linear RGB, and floor shadows (cx, cy, rx, ry, strength) in body-area coordinates
// (0 to 1 from the top left), for the level (front, back) and the angled (three-quarter) camera.
const SHADOWS = {
  level: [[0.5, 0.936, 0.208, 0.021, 0.56], [0.414, 0.936, 0.069, 0.010, 0.77], [0.586, 0.936, 0.069, 0.010, 0.77]],
  angle: [[0.5, 0.94, 0.21, 0.022, 0.53], [0.392, 0.928, 0.086, 0.012, 0.75], [0.569, 0.950, 0.086, 0.012, 0.75]],
};
const ANGLE_YAW = 31; // degrees: the angled shadow set's camera

const DEG = Math.PI / 180;
const FOV = 28;
const REF_DISTANCE = 4.64; // the closed view puts the feet where this distance, looking at the figure's middle, does
const TOP_CLEAR = 66; // CSS px kept above the closed view's head for "Choose a muscle" (6 + 44 px) and a 16 px gap; with less, the broad thighs would not come closer when opened
const REACH = 0.5333; // the model's largest horizontal distance from the turning axis
const FIT_MARGIN = 9; // CSS px around a selected muscle
const HEAD_GAP = 24; // CSS px: with a muscle selected, the most room left above the head
const PICK_REACH = 22; // CSS px: a tap that misses takes the nearest visible muscle this close
const TAP_SLOP_PX = 6;
const DRAG_RADIANS_PER_PX = 0.012;
// One-finger tilt: gentler than turning, and up-and-down movement up to TILT_DEAD times the sideways movement is
// ignored, so a mostly sideways drag turns without wobbling.
const DRAG_TILT_PER_PX = 0.008;
const TILT_DEAD = 0.4;
const ENTER_MS = 380, ENTER_YAW = -8 * DEG, ENTER_SCALE = 0.97;
const SPREAD_MS = 620;
const OPEN_MS = 340, SWITCH_MS = 210, CLOSE_MS = 260, TURN_MS = 300;
const SELECT_IN_MS = 180, SELECT_OUT_MS = 260;
const STATUS_MS = 200, CLEAR_MS = 180;
const IDLE_SPEED = 4 * DEG; // per second
const IDLE_AFTER_MS = 4000, IDLE_RAMP_MS = 250;
const MAX_ZOOM = 2.8;
const TILT_MAX = 85 * DEG; // almost straight above and below; past that the figure would turn over
const TILT_MAX_OPEN = 60 * DEG; // with a muscle open: steeper, the camera this close would be inside the head or the feet
const PINCH_MAX = 4, PINCH_MIN_OPEN = 0.6; // how far two fingers zoom, against the view the camera solved; no smaller than 1 with nothing open
// Muscle on screen: "already visible" if its id-pass area at this yaw is at least VISIBLE_SHARE of its best yaw's;
// otherwise turn the shortest way to the nearest yaw with at least SHOW_SHARE.
const VISIBLE_SHARE = 0.5, SHOW_SHARE = 0.8;
const DPR_CAP = 3;
const MOVING = 2; // pixels a point, at most, while the view moves
const SHARPEN_MS = 140; // how long it stands before it is drawn sharp again
const FIT_BELOW = { lower_back: 1.3 }; // metres: above this it runs on, unseen, under the muscles over it
const HEAD_FROM = 1.62; // metres: what is no muscle above this is the head
const LOST_GIVE_UP_MS = 3000;

// cubic-bezier(x1, y1, x2, y2) as a function of time 0..1, solved by bisection.
const bezier = (x1, y1, x2, y2) => (t) => {
  const at = (s, a, b) => 3 * (1 - s) ** 2 * s * a + 3 * (1 - s) * s * s * b + s ** 3;
  let lo = 0, hi = 1, s = t;
  for (let i = 0; i < 24; i++) { s = (lo + hi) / 2; if (at(s, x1, x2) < t) lo = s; else hi = s; }
  return at(s, y1, y2);
};
const FOCUS = bezier(0.22, 1, 0.36, 1);
const STANDARD = bezier(0.2, 0, 0, 1);
const SMOOTH = bezier(0.4, 0, 0.2, 1);

export const vec = (hex) => `vec3(${linear(`#${hex}`).map((v) => v.toFixed(9)).join(", ")})`;
const clamp01 = (x) => Math.min(1, Math.max(0, x));

// The model was joined from pieces, and at the seam between the lats and the lower back the distances jump from one point to
// the next, which drew a border of teeth. In a narrow band around it they are averaged with their neighbours'. A copy: the
// rank-up screen has its own way with that seam (MELTS in rank-body.js).
const SEAM_RINGS = 7, SEAM_PASSES = 14, SEAM_MOST = 14; // points to each side; how often; mm
function healSeam(given, index, count, one, other) {
  const distance = Float32Array.from(given);
  const nearest = (i) => {
    let best = 0;
    for (let j = 1; j < count; j += 1) if (given[i * count + j] < given[i * count + best]) best = j;
    return best;
  };
  const around = []; // the triangles that can be in the band, by three points
  for (let t = 0; t < index.length; t += 3) if (Math.min(given[index[t] * count + one], given[index[t] * count + other]) < 24) around.push(t);
  const owners = new Map();
  const ownerOf = (i) => owners.get(i) ?? owners.set(i, nearest(i)).get(i);
  const neighbours = new Map();
  let edge = new Set();
  for (const t of around) {
    const points = [index[t], index[t + 1], index[t + 2]];
    for (const i of points) for (const k of points) if (i !== k) (neighbours.get(i) ?? neighbours.set(i, new Set()).get(i)).add(k);
    const own = points.map(ownerOf);
    if (own.includes(one) && own.includes(other)) for (const i of points) edge.add(i);
  }
  const band = new Set(edge);
  for (let ring = 0; ring < SEAM_RINGS; ring += 1) {
    edge = new Set([...edge].flatMap((i) => [...neighbours.get(i)]).filter((i) => !band.has(i)));
    for (const i of edge) band.add(i);
  }
  for (const i of band) for (let j = 0; j < count; j += 1) distance[i * count + j] = Math.min(SEAM_MOST, distance[i * count + j]);
  for (let pass = 0; pass < SEAM_PASSES; pass += 1) {
    const next = new Map();
    for (const i of band) {
      const row = distance.slice(i * count, (i + 1) * count);
      for (const k of neighbours.get(i)) for (let j = 0; j < count; j += 1) row[j] += Math.min(SEAM_MOST, distance[k * count + j]);
      next.set(i, row.map((x) => x / (neighbours.get(i).size + 1)));
    }
    for (const [i, row] of next) distance.set(row, i * count);
  }
  return distance;
}

// Every triangle of the satin body with the two muscles that can own it. Each point knows its distance to every muscle; a
// pixel belongs to the one it is deepest inside, and that has to be blended across a triangle for a clean border, so a
// point on a border is there once for each pair of muscles that meet at it. `inside` is how far inside each of the pair a
// point is (as dress in rank-body.js: a soft minimum rounds the corners), traps and neck counting as one. Pure: no DOM.
export function splitBody({ verts, apps, index, distance: given }) {
  const count = apps.length, rest = apps.indexOf("ctx");
  const distance = healSeam(given, index, count, apps.indexOf("lats"), apps.indexOf("lower_back"));
  const [traps, neck] = [apps.indexOf("traps"), apps.indexOf("neck")];
  const sums = new Float32Array(verts), owner = new Uint8Array(verts);
  const far = (d) => Math.max(0, Math.exp(-d / 3) - FAR);
  // How far inside a muscle (or several as one) a point is, in mm.
  const depth = (i, muscles) => {
    let own = Infinity, others = sums[i];
    for (const j of muscles) { const d = distance[i * count + j]; own = Math.min(own, d); others -= far(d); }
    return Math.max(-60, Math.min(60, (1 - 3 * Math.log(Math.max(0, others) + FAR) - own) / 1.4 - 1.5 * Math.max(0, own - 8)));
  };
  const together = apps.map((_, j) => (j === traps || j === neck ? [traps, neck] : [j]));
  for (let i = 0; i < verts; i += 1) {
    let own = rest, least = Infinity;
    for (let j = 0; j < count; j += 1) {
      const d = distance[i * count + j];
      sums[i] += far(d);
      if (d < least) [own, least] = [j, d];
    }
    owner[i] = own;
  }
  const source = [], pairs = [], first = new Int32Array(verts).fill(-1), more = new Map();
  const split = new Uint32Array(index.length);
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [owner[index[t]], owner[index[t + 1]], owner[index[t + 2]]];
    const other = b === a ? c : b;
    const pair = Math.min(a, other) * 32 + Math.max(a, other);
    for (let k = t; k < t + 3; k += 1) {
      const i = index[k];
      let at = first[i];
      if (at < 0) first[i] = at = source.push(i) - 1;
      else if (pairs[at] !== pair) {
        const key = i * 1024 + pair;
        at = more.get(key) ?? source.push(i) - 1;
        more.set(key, at);
      }
      pairs[at] = pair;
      split[k] = at;
    }
  }
  const pair = new Float32Array(source.length * 2), inside = new Float32Array(source.length * 2);
  source.forEach((i, at) => {
    const both = [Math.floor(pairs[at] / 32), pairs[at] % 32];
    both.forEach((j, k) => { pair[2 * at + k] = j; inside[2 * at + k] = depth(i, together[j]); });
  });
  return { source: Uint32Array.from(source), index: split, pair, inside, owner, depth };
}

// The files both 3D figures use (this one and the exercise demos, src/ui/demo-3d.js), loaded and read once.
let files = null;
export function loadBodyFiles() {
  files ??= (async () => {
    const [THREE, model, lighting] = await Promise.all([
      import("../../vendor/three-bundle.min.js"), import("../../assets/body/body-alloy-glb.js"), import("../../assets/body/body-alloy-lighting.js"),
    ]);
    const parts = parseGlb(fromBase64(model.BODY_GLB_BASE64));
    joinParts(parts, "traps", "neck");
    return { THREE, parts, lookup: await decodePng(fromBase64(lighting.LIGHTING_PNG_BASE64)) };
  })();
  return files;
}
export const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

let loading = null;
let renderers = 0; // WebGL contexts made, for the tests: one for the app's lifetime

// The one viewer, made on the first call. Rejects if WebGL or the files cannot be had; the caller then draws 2D.
export function loadBody3d() {
  loading ??= loadSatinModel().then(({ THREE, body }) => createViewer(THREE, body));
  return loading;
}

function createViewer(THREE, model) {
  const renderer = new THREE.WebGLRenderer({ antialias: true }); // throws without WebGL: the loader rejects
  renderers += 1;
  const sharpest = () => Math.min(devicePixelRatio, DPR_CAP); // capped for fill cost
  renderer.setPixelRatio(sharpest());
  const canvas = renderer.domElement;
  canvas.setAttribute("role", "img");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  const idTarget = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });

  // The figure: one mesh, the shader's uniforms, and what is known of each muscle. A muscle's code in the id target is its
  // place in the model's list + 1; then the rest of the body, and the head.
  const { apps, position: points } = model;
  const { source, index, pair, inside, owner, depth } = splitBody(model);
  const muscles = new Map(apps.filter((id) => id !== "ctx").map((id) => [id, { id, at: apps.indexOf(id), status: null, mix: { value: 1 }, from: null, to: null, selected: { value: 0 } }]));
  const codeOf = new Map([...muscles.values()].map(({ id, at }) => [id, at + 1]));
  codeOf.set("ctx", apps.length).set("ctx_head", apps.length + 1);
  const vector = () => new THREE.Vector3();
  const colours = Object.fromEntries(Object.entries({ ...STATUS_COLOURS, none: PLAIN, open: PLAIN_OPEN }).map(([kind, pairOf]) => [kind, pairOf.map(linear)]));
  colours.open = colours.open.map((colour) => colour.map((v) => v * OPEN_GAIN));
  const uniforms = {
    tints: { value: apps.map(vector) }, deeps: { value: apps.map(vector) }, power: { value: apps.map(() => 0) }, plain: { value: colours.none.map((c) => vector().fromArray(c)) },
    lampTint: { value: vector() }, lampDeep: { value: vector() }, lampLight: { value: 0 }, lamp: { value: [vector(), vector()] },
    idPass: { value: 0 }, spread: { value: 0 }, headFrom: { value: HEAD_FROM }, matte: { value: 0 }, fibre: { value: 1 },
  };
  const beside = new THREE.BufferAttribute(new Float32Array(source.length).fill(-60), 1);
  const lamps = [vector(), vector()]; // the middle of the open muscle, left and right
  const figure = (() => {
    const geometry = new THREE.BufferGeometry();
    const spreadOut = (values, size) => {
      const all = new Float32Array(source.length * size);
      source.forEach((i, at) => { for (let k = 0; k < size; k += 1) all[at * size + k] = values[i * size + k]; });
      return new THREE.BufferAttribute(all, size);
    };
    for (const [name, values, size] of [["position", points, 3], ["normal", model.normal, 3], ["ao", model.ao, 1], ["fib", model.fibre, 3]]) geometry.setAttribute(name, spreadOut(values, size));
    geometry.setAttribute("pair", new THREE.BufferAttribute(pair, 2));
    geometry.setAttribute("inside2", new THREE.BufferAttribute(inside, 2));
    geometry.setAttribute("beside", beside);
    geometry.setIndex(new THREE.BufferAttribute(index, 1));
    return new THREE.Mesh(geometry, new THREE.ShaderMaterial({ defines: { MANY: apps.length }, uniforms, vertexShader: VERT, fragmentShader: FRAG }));
  })();
  // The points of one muscle, or of the head, as positions.
  const pointsWhere = (test) => {
    const found = [];
    for (let i = 0; i < model.verts; i += 1) if (test(i)) found.push(points[3 * i], points[3 * i + 1], points[3 * i + 2]);
    return Float32Array.from(found);
  };
  const headPoints = pointsWhere((i) => apps[owner[i]] === "ctx" && points[3 * i + 1] > HEAD_FROM);
  // What is beside the open muscle takes some of its light. It walks every point, so only when another one is opened.
  function placeLamps(muscle) {
    const group = meshesOf(muscle).map((id) => muscles.get(id).at);
    const sums = [[0, 0, 0, 0], [0, 0, 0, 0]];
    const deep = new Float32Array(model.verts);
    for (let i = 0; i < model.verts; i += 1) {
      deep[i] = depth(i, group);
      if (deep[i] <= 4) continue;
      const side = sums[points[3 * i] > 0 ? 1 : 0];
      for (let axis = 0; axis < 3; axis += 1) side[axis] += points[3 * i + axis];
      side[3] += 1;
    }
    source.forEach((i, at) => { beside.array[at] = deep[i]; });
    beside.needsUpdate = true;
    sums.forEach(([x, y, z, n], i) => lamps[i].set(x / (n || 1), y / (n || 1), z / (n || 1)));
  }

  // The stage, drawn first in the main pass over the whole canvas, in body-area coordinates.
  const stageUniforms = {
    area: { value: [0, 0, 1, 1] }, bufferHeight: { value: 1 }, // vec4s as plain arrays: the bundle has no Vector4
    shadow: { value: new Float32Array(12) }, shadowStrength: { value: [0, 0, 0] },
  };
  const stage = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: stageUniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `uniform vec4 area; uniform float bufferHeight; uniform vec4 shadow[3]; uniform float shadowStrength[3];
      void main() {
        vec2 p = (vec2(gl_FragCoord.x, bufferHeight - gl_FragCoord.y) - area.xy) / area.zw;
        float r = length(vec2((p.x - 0.52) / 0.76, (p.y - 0.34) / 0.64));
        vec3 c = r <= 0.63 ? mix(${vec("26262A")}, ${vec("161618")}, r / 0.63) : mix(${vec("161618")}, ${vec("0E0E10")}, clamp((r - 0.63) / 0.37, 0.0, 1.0));
        for (int i = 0; i < 3; i++) {
          vec2 d = (p - shadow[i].xy) / shadow[i].zw;
          c *= 1.0 - shadowStrength[i] * exp(-d.x * d.x - d.y * d.y);
        }
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  stage.frustumCulled = false;
  stage.renderOrder = -1;

  const scene = new THREE.Scene();
  scene.add(stage);
  const body = new THREE.Group();
  scene.add(body);
  body.add(figure);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50);
  const tanHalf = Math.tan((FOV / 2) * DEG);

  // The soles: the centre of each foot's lowest points, for the floor shadows.
  const soles = (() => {
    const p = points;
    const sums = [[0, 0, 0, 0], [0, 0, 0, 0]]; // left (x < 0), right: x, y, z, count
    for (let i = 0; i < p.length; i += 3) if (p[i + 1] < 0.01) { const s = sums[p[i] < 0 ? 0 : 1]; s[0] += p[i]; s[1] += p[i + 1]; s[2] += p[i + 2]; s[3]++; }
    return sums.map(([x, y, z, n]) => [x / n, y / n, z / n]);
  })();

  // Motion. One loop advances every animated value; animate() retargets a value from where it is now, so nothing
  // queues and input is never blocked. The test clock (useTestClock) stands still until step(ms) moves it.
  let testTime = null;
  const now = () => testTime ?? performance.now();
  const motion = new Set(); // values in flight: { value, from, to, start, ms, ease }
  const lerp = (a, b, k) => (Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * k) : a + (b - a) * k);
  const advance = (v, t) => {
    const k = Math.min(1, Math.max(0, t - v.start) / v.ms);
    v.value = k >= 1 ? v.to : lerp(v.from, v.to, v.ease(k));
    if (k >= 1) motion.delete(v);
  };
  function animate(v, to, ms, ease) {
    if (motion.has(v)) advance(v, now()); // start from the in-between value as of now
    v.to = to;
    if (reducedMotion.matches || ms <= 0) { motion.delete(v); v.value = to; requestRender(); return; }
    Object.assign(v, { from: v.value, start: now(), ms, ease });
    motion.add(v);
    requestRender();
  }
  const settle = (v, value) => { motion.delete(v); v.value = v.to = value; };

  const turn = { value: 0 }; // yaw, radians: drag, Front/Back, idle spin, turning to show a muscle
  const lean = { value: 0 }; // tilt, radians: set directly by a drag, levelled by Front/Back
  // The two-finger zoom, on top of the solved view: the picture enlarged by `zoom` and moved by x, y (in half-widths and
  // half-heights of the body area). plain leaves it out, for what is measured on the solved view.
  const pinch = { zoom: { value: 1 }, x: { value: 0 }, y: { value: 0 } };
  let plain = false;
  const setPinch = (zoom, x, y) => {
    const z = Math.max(selected === null ? 1 : PINCH_MIN_OPEN, Math.min(PINCH_MAX, zoom));
    const room = Math.max(0, z - 1); // the picture never leaves an empty edge
    settle(pinch.zoom, z);
    settle(pinch.x, Math.max(-room, Math.min(room, x)));
    settle(pinch.y, Math.max(-room, Math.min(room, y)));
  };
  function endPinch(ms) {
    for (const [v, to] of [[pinch.zoom, 1], [pinch.x, 0], [pinch.y, 0]]) if (v.value !== to || motion.has(v)) animate(v, to, ms, FOCUS);
  }
  const dim = { value: 0 }; // 1 with a muscle selected: the others are dark
  let movedAt = -Infinity; // when the view last moved
  const loadIn = { value: 0 }; // 0 to 1: yaw ENTER_YAW to 0 and scale ENTER_SCALE to 1
  const area = { value: 1 }; // the body area's width, CSS px
  // The framing moves from where it was (origin: { t, d }) to the goal of the moment (the selection's fit at the current
  // turn, or the closed view) by `k`, so a turn during the move is followed.
  const framing = { value: 1, origin: null };
  const idle = { value: 0, to: 0 }; // idle spin speed, 0 to 1 of IDLE_SPEED
  let lastInteraction = -Infinity;
  const pointers = new Map(); // pointerId -> clientY of the pointers down on the canvas
  let selected = null; // app muscle id
  let spreadStart = null; // time of the first frame
  let loaded = false;
  let reference = null; // for the reference renders: { position, target, shadow }
  let stageW = 1, stageH = 1; // CSS px
  let areaWidth = () => stageW, reserveBelow = () => 0;

  const spreadAt = (t) => (reducedMotion.matches ? 1 : spreadStart === null ? 0 : clamp01((t - spreadStart) / SPREAD_MS));

  // The closed view: the whole figure (2 tall, feet at 0), its feet where REF_DISTANCE puts them and its head
  // TOP_CLEAR below the stage top, unless the area is too narrow for its width (then smaller).
  const closedView = (width) => {
    const focal = stageH / 2 / tanHalf, feet = focal / REF_DISTANCE;
    const perUnit = (feet + stageH / 2 - TOP_CLEAR) / 2; // CSS px per model unit
    return { t: [0, feet / perUnit, 0], d: Math.max(focal / perUnit, (REACH * 1.08) / (tanHalf * (width / stageH))) };
  };

  // Where every vertex of the given meshes lands, in CSS px of a body area `width` wide, for a camera looking at t
  // from d at the current tilt, with the figure turned by yaw. Returns the bounding rectangle.
  function rectOf(vertices, yaw, view, width) {
    const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(lean.value), Math.sin(lean.value)];
    const focal = stageH / 2 / tanHalf;
    const [cx0, cy0, cz0] = [view.t[0], view.t[1] + sp * view.d, view.t[2] + cp * view.d];
    const rect = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < vertices.length; i += 3) {
      const x = vertices[i] * cy + vertices[i + 2] * sy - cx0, y = vertices[i + 1] - cy0, z = -vertices[i] * sy + vertices[i + 2] * cy - cz0;
      const depth = -sp * y - cp * z;
      const sx = width / 2 + (x / depth) * focal, sy2 = stageH / 2 - ((cp * y - sp * z) / depth) * focal;
      rect[0] = Math.min(rect[0], sx); rect[1] = Math.min(rect[1], sy2); rect[2] = Math.max(rect[2], sx); rect[3] = Math.max(rect[3], sy2);
    }
    return rect;
  }
  // The camera that fits the selected meshes in the body area: their projected rectangle centred in what is left after
  // FIT_MARGIN on every side and the caller's reserveBelow, as large as fits, at most MAX_ZOOM times the closed view.
  const selectionVertices = new Map(); // muscle -> Float32Array of its points
  function fitView(muscle, yaw, width) {
    if (!selectionVertices.has(muscle)) {
      const group = meshesOf(muscle).map((id) => muscles.get(id).at);
      selectionVertices.set(muscle, pointsWhere((i) => group.includes(owner[i]) && depth(i, group) > 0 && points[3 * i + 1] < (FIT_BELOW[muscle] ?? Infinity)));
    }
    const vertices = selectionVertices.get(muscle);
    const focal = stageH / 2 / tanHalf;
    const allow = [FIT_MARGIN, FIT_MARGIN, width - FIT_MARGIN, stageH - reserveBelow() - FIT_MARGIN];
    const nearest = closedView(stageW).d / MAX_ZOOM;
    const [cp, sp] = [Math.cos(lean.value), Math.sin(lean.value)];
    const box = new THREE.Box3().setFromArray(vertices);
    const centre = box.getCenter(new THREE.Vector3());
    const view = { t: [centre.x * Math.cos(yaw) + centre.z * Math.sin(yaw), centre.y, -centre.x * Math.sin(yaw) + centre.z * Math.cos(yaw)], d: closedView(width).d };
    for (let i = 0; i < 12; i++) {
      const rect = rectOf(vertices, yaw, view, width);
      const dx = (allow[0] + allow[2] - rect[0] - rect[2]) / 2, dy = (allow[1] + allow[3] - rect[1] - rect[3]) / 2;
      const scale = view.d / focal;
      // Move the camera (and the point it looks at) in its own plane: right is +x, up is (0, cos, -sin).
      view.t = [view.t[0] - dx * scale, view.t[1] + dy * scale * cp, view.t[2] - dy * scale * sp];
      const ratio = Math.max((rect[2] - rect[0]) / (allow[2] - allow[0]), (rect[3] - rect[1]) / (allow[3] - allow[1]));
      view.d = Math.max(nearest, view.d * (i < 10 ? ratio : Math.max(1, ratio * 1.002)));
    }
    // A head top more than HEAD_GAP below the stage top leaves dead space: the figure moves up (same zoom) until the
    // gap is HEAD_GAP, but never so far that the muscle passes FIT_MARGIN. A framing that hides the head is left as is.
    for (let i = 0; i < 3; i++) { // a few passes: the head and the muscle sit at slightly different depths
      const lift = Math.min(rectOf(headPoints, yaw, view, width)[1] - HEAD_GAP, rectOf(vertices, yaw, view, width)[1] - FIT_MARGIN);
      if (!(lift > 0.01)) break;
      const scale = view.d / focal;
      view.t = [view.t[0], view.t[1] - lift * scale * cp, view.t[2] + lift * scale * sp];
    }
    return view;
  }
  const goal = (yaw) => (selected === null ? closedView(stageW) : fitView(selected, yaw, areaWidth()));
  function currentView(yaw) {
    const to = goal(yaw);
    if (framing.origin === null || framing.value >= 1) return to;
    const k = framing.value;
    return { t: lerp(framing.origin.t, to.t, k), d: framing.origin.d + (to.d - framing.origin.d) * k };
  }
  let shown = closedView(1); // the view drawn last, the start of the next framing move
  function reframe(ms) {
    framing.origin = shown;
    settle(framing, 0);
    animate(framing, 1, ms, FOCUS);
  }

  // Turns, tilts and frames the view: the camera for a body area `width` wide, placed at the left of the stage, with
  // the entrance scale about the area's centre.
  const place = new THREE.Matrix4();
  function applyView(yaw = turn.value + ENTER_YAW * (1 - loadIn.value), view = currentView(yaw), width = area.value) {
    body.rotation.y = yaw;
    body.updateMatrixWorld();
    if (reference !== null) {
      camera.position.fromArray(reference.position);
      camera.lookAt(...reference.target);
      Object.assign(camera, { aspect: stageW / stageH, near: 0.01, far: 100 });
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
      return;
    }
    camera.position.set(view.t[0], view.t[1] + Math.sin(lean.value) * view.d, view.t[2] + Math.cos(lean.value) * view.d);
    camera.lookAt(...view.t);
    camera.updateMatrixWorld();
    const radius = Math.hypot(view.t[0], view.t[1] - 1, view.t[2]) + 1.1; // the figure lies within 1.1 of (0, 1, 0)
    Object.assign(camera, { aspect: width / stageH, near: Math.max(0.01, view.d - radius), far: view.d + radius });
    camera.updateProjectionMatrix();
    const [zoom, x, y] = plain ? [1, 0, 0] : [pinch.zoom.value, pinch.x.value, pinch.y.value];
    const s = (ENTER_SCALE + (1 - ENTER_SCALE) * loadIn.value) * zoom;
    const a = width / stageW;
    camera.projectionMatrix.premultiply(place.set(s * a, 0, 0, a * (1 + x) - 1, 0, s, 0, y, 0, 0, 1, 0, 0, 0, 0, 1));
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    shown = view;
  }

  // Floor shadows: the level or angled set by how far the figure is turned, placed at the projected soles (offset as
  // the level set places them in the closed front view), scaled with the view, and faded out as the soles leave the
  // area. The sets are for the 722 x 1154 reference frame, so x sizes are taken against REF_ASPECT times the height.
  const REF_ASPECT = 722 / 1154;
  let soleOffsets = null; // CSS px offsets from the projected soles in the closed front view: big, left, right
  const soleScreen = (width) => soles.map((p) => {
    const world = body.localToWorld(new THREE.Vector3(...p));
    const depth = world.clone().applyMatrix4(camera.matrixWorldInverse).z;
    const v = world.project(camera);
    return { x: (v.x + 1) / 2 * stageW - width / 2, y: (1 - v.y) / 2 * stageH, scale: -1 / depth }; // x from the area's middle
  });
  function placeShadows() {
    const width = area.value;
    const { shadow, shadowStrength } = stageUniforms;
    if (reference !== null) {
      reference.shadow.forEach(([cx, cy, rx, ry, k], i) => { shadow.value.set([cx, cy, rx, ry], i * 4); shadowStrength.value[i] = k; });
      for (let i = reference.shadow.length; i < 3; i++) shadowStrength.value[i] = 0;
      return;
    }
    const refX = (x) => (x - 0.5) * REF_ASPECT * stageH;
    if (soleOffsets === null) {
      const [yaw, was] = [body.rotation.y, shown];
      const tilted = lean.value;
      [plain, lean.value] = [true, 0];
      applyView(0, closedView(stageW), stageW);
      const [l, r] = soleScreen(stageW);
      const [big, left, right] = SHADOWS.level;
      soleOffsets = { big: [refX(big[0]) - (l.x + r.x) / 2, big[1] * stageH - (l.y + r.y) / 2], left: [refX(left[0]) - l.x, left[1] * stageH - l.y],
        right: [refX(right[0]) - r.x, right[1] * stageH - r.y], scale: (l.scale + r.scale) / 2 };
      [plain, lean.value] = [false, tilted];
      applyView(yaw, was);
    }
    const feet = soleScreen(width).sort((a, b) => a.x - b.x);
    const s = (feet[0].scale + feet[1].scale) / 2 / soleOffsets.scale * pinch.zoom.value;
    // Seen from above the shadows open up from thin ellipses towards circles; from below there is no floor to see.
    const above = Math.max(0, Math.sin(lean.value)), floor = clamp01(1 + lean.value / (20 * DEG));
    const t = clamp01(Math.abs(Math.sin(body.rotation.y)) / Math.sin(ANGLE_YAW * DEG));
    const set = SHADOWS.level.map((e, i) => e.map((x, j) => x + (SHADOWS.angle[i][j] - x) * t));
    const centres = [[(feet[0].x + feet[1].x) / 2, (feet[0].y + feet[1].y) / 2, soleOffsets.big], [feet[0].x, feet[0].y, soleOffsets.left], [feet[1].x, feet[1].y, soleOffsets.right]];
    const inside = feet.reduce((v, f) => Math.min(v, clamp01((stageH * 1.06 - f.y) / (stageH * 0.08)), clamp01((f.x + 0.56 * width) / (0.08 * width)), clamp01((0.56 * width - f.x) / (0.08 * width))), 1);
    centres.forEach(([x, y, offset], i) => {
      shadow.value.set([(width / 2 + x + offset[0] * s) / width, (y + offset[1] * s) / stageH, (set[i][2] * REF_ASPECT * stageH * s) / width, (set[i][3] + (set[i][2] * REF_ASPECT - set[i][3]) * above) * s], i * 4);
      shadowStrength.value[i] = set[i][4] * inside * floor;
    });
  }

  // Drawing happens only while the canvas is in a page that is shown, and only while something moves (the idle spin
  // every second frame).
  let scheduled = false, dirty = false, lastTick = null, idleFrame = 0, idleTimer = 0, draws = 0, frameGap = 0, drawMs = 0;
  let contextLost = false, gone = false, lostTimer = 0, onGone = null;
  const live = () => canvas.isConnected && canvas.ownerDocument.visibilityState !== "hidden" && !contextLost && !gone;
  function wake() {
    if (testTime !== null || scheduled || !live()) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; tick(now()); });
  }
  const requestRender = () => { dirty = true; wake(); };
  const canIdle = () => selected === null && pointers.size === 0 && pinch.zoom.value === 1 && !reducedMotion.matches && loadIn.value === 1;
  const stopIdle = () => { lastInteraction = now(); settle(idle, 0); }; // any interaction: at once, no ramp down
  function tick(t) {
    if (!live()) { lastTick = null; clearTimeout(idleTimer); return; } // picked up again by attach or the page showing
    frameGap = lastTick === null ? 0 : t - lastTick;
    const dt = Math.min(100, frameGap);
    lastTick = t;
    // Before advancing, so the frame where a motion or the spread ends is drawn too, at its final value.
    const moved = [...motion].some((v) => v !== idle) || uniforms.spread.value < 1;
    if ([turn, lean, loadIn, area, framing, ...Object.values(pinch)].some((v) => motion.has(v))) movedAt = t;
    for (const v of [...motion]) advance(v, t);
    if (!canIdle()) settle(idle, 0);
    else if (idle.to === 0 && t - lastInteraction >= IDLE_AFTER_MS) animate(idle, 1, IDLE_RAMP_MS, SMOOTH);
    turn.value += IDLE_SPEED * idle.value * dt / 1000; // from elapsed time, so the speed holds at any frame rate
    reportSide();
    // Lighter while the view moves; sharp once it has stood for SHARPEN_MS (the slow idle spin stays sharp).
    const ratio = t - movedAt < SHARPEN_MS ? Math.min(sharpest(), MOVING) : sharpest();
    const resharpen = ratio !== renderer.getPixelRatio();
    if (resharpen) setRatio(ratio);
    const busy = dirty || resharpen || moved || [...motion].some((v) => v !== idle) || spreadAt(t) < 1;
    const spinning = idle.to === 1;
    if (busy) { idleFrame = 0; render(); }
    else if (spinning && idleFrame++ % 2 === 0) render(); // idle alone: every second frame
    if (busy || spinning || renderer.getPixelRatio() !== sharpest()) wake();
    else if (canIdle()) { clearTimeout(idleTimer); if (testTime === null) idleTimer = setTimeout(wake, lastInteraction + IDLE_AFTER_MS - now()); }
  }

  // The id pass: muscle codes, 0 for the background, for a tap (and the tests).
  function renderIds(target = idTarget) {
    stage.visible = false;
    uniforms.idPass.value = 1;
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 1);
    renderer.render(scene, camera);
    uniforms.idPass.value = 0;
    renderer.setRenderTarget(null);
    stage.visible = true;
  }
  // Every muscle's colour, and how strongly it is lit: all of them, or only the open one.
  function dressAll() {
    let lit = 0;
    for (const { at, status, mix, from, to, selected: chosen } of muscles.values()) {
      [uniforms.tints, uniforms.deeps].forEach(({ value }, k) => value[at].fromArray(lerp(lerp(from[k], to[k], mix.value), status === null ? colours.open[k] : to[k], chosen.value)));
      uniforms.power.value[at] = ALL_LIT * (1 - dim.value) + (1 - ALL_LIT * (1 - dim.value)) * chosen.value;
    }
    if (selected !== null) {
      const { at, status, selected: chosen } = muscles.get(selected);
      uniforms.lampTint.value.copy(uniforms.tints.value[at]);
      uniforms.lampDeep.value.copy(uniforms.deeps.value[at]);
      lit = chosen.value * (status === null ? PLAIN_LAMP : 1);
    } else {
      uniforms.lampTint.value.copy(uniforms.plain.value[0]);
    }
    uniforms.lampLight.value = lit;
    lamps.forEach((lamp, i) => uniforms.lamp.value[i].copy(lamp).applyMatrix4(figure.matrixWorld).applyMatrix4(camera.matrixWorldInverse));
  }
  function render() {
    const started = performance.now();
    dirty = false;
    if (!loaded) spreadStart = now();
    applyView();
    placeShadows();
    uniforms.spread.value = spreadAt(now());
    dressAll();
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    const k = size.x / stageW;
    stageUniforms.area.value = reference !== null ? [0, 0, size.x, size.y] : [0, 0, area.value * k, stageH * k];
    stageUniforms.bufferHeight.value = size.y;
    renderer.render(scene, camera);
    draws++;
    drawMs = performance.now() - started;
    if (!loaded) {
      // After the first frame, so shader compiling does not eat the entrance.
      loaded = true;
      animate(loadIn, 1, ENTER_MS, FOCUS);
    }
  }

  let container = null;
  function setRatio(ratio) {
    renderer.setPixelRatio(ratio);
    renderer.setSize(stageW, stageH, false);
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    idTarget.setSize(size.x, size.y); // pixel for pixel
  }
  const resize = () => {
    if (container === null) return;
    const { width, height } = container.getBoundingClientRect();
    if (width < 1 || height < 1) return;
    [stageW, stageH] = [width, height];
    setRatio(renderer.getPixelRatio());
    soleOffsets = null;
    settle(area, selected === null ? stageW : areaWidth());
    requestRender();
  };
  const observer = new ResizeObserver(resize);

  // How much of each muscle the id pass shows at each 10 degree yaw (closed view, tilt 0), on a small target; measured
  // once, at the first selection. [yaw step][code - 1] -> pixels.
  let coverage = null;
  function measureCoverage() {
    const w = 96, h = Math.round(96 * stageH / stageW);
    const target = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const pixels = new Uint8Array(w * h * 4);
    const [tilt, yaw, entered, was] = [lean.value, turn.value, loadIn.value, shown];
    [lean.value, loadIn.value, plain] = [0, 1, true];
    const counts = [];
    for (let step = 0; step < 36; step++) {
      applyView(step * 10 * DEG, closedView(stageW), stageW);
      renderIds(target);
      renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels);
      const row = new Array(apps.length + 1).fill(0);
      for (let i = 0; i < pixels.length; i += 4) if (pixels[i] >= 1) row[pixels[i] - 1]++;
      counts.push(row);
    }
    target.dispose();
    [lean.value, loadIn.value, plain] = [tilt, entered, false];
    applyView(yaw, was);
    return counts;
  }
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)); // -PI to PI
  const turnGoal = () => (motion.has(turn) ? turn.to : turn.value); // where a turn in flight ends (the idle spin moves value only)
  const sideNow = () => (Math.cos(turnGoal()) < 0 ? "back" : "front");

  // Tells the caller (onSide) when the side facing the viewer, or the side a turn ends on, changes. Quiet while the idle
  // spin turns it, so the caller can change the look without a screen reader hearing it every half turn; the first
  // report after the spin stops is not quiet if the side changed during it.
  let sideShown = null, sideSaid = null, onSide = () => {};
  function reportSide() {
    const side = sideNow(), quiet = idle.value > 0;
    if (side === sideShown && (quiet || side === sideSaid)) return;
    sideShown = side;
    if (!quiet) sideSaid = side;
    onSide(side, quiet);
  }

  // Keep the yaw if the muscle shows there, else turn the shortest way to a yaw where it does.
  function turnToShow(muscle, ms) {
    if (coverage === null && !contextLost) coverage = measureCoverage();
    if (coverage === null) return;
    const indexes = meshesOf(muscle).map((id) => codeOf.get(id) - 1);
    const counts = coverage.map((row) => indexes.reduce((sum, i) => sum + row[i], 0));
    const best = Math.max(...counts);
    const yaw = turnGoal();
    const here = ((Math.round(yaw / (10 * DEG)) % 36) + 36) % 36;
    if (best === 0 || counts[here] >= VISIBLE_SHARE * best) return;
    let turnBy = null;
    counts.forEach((c, step) => {
      const d = wrap(step * 10 * DEG - yaw);
      if (c >= SHOW_SHARE * best && (turnBy === null || Math.abs(d) < Math.abs(turnBy))) turnBy = d;
    });
    animate(turn, yaw + turnBy, ms, FOCUS);
  }

  // Status per muscle: the previous and the new colour crossfade, 200 ms standard (180 ms to none). The first status is
  // shown at once: the spread brings the colour in.
  let statusShown = false;
  function setStatus(map) {
    let changed = !statusShown;
    for (const muscle of muscles.values()) {
      const kind = map[muscle.id] ?? null;
      if (statusShown && kind === muscle.status) continue;
      changed = true;
      const colour = colours[kind ?? "none"];
      muscle.from = statusShown ? [0, 1].map((k) => lerp(muscle.from[k], muscle.to[k], muscle.mix.value)) : colour;
      muscle.to = colour;
      muscle.status = kind;
      settle(muscle.mix, statusShown ? 0 : 1);
      if (statusShown) animate(muscle.mix, 1, kind === null ? CLEAR_MS : STATUS_MS, STANDARD);
    }
    statusShown = true;
    if (changed) requestRender(); // the same colours: nothing to draw (a target changes tap by tap)
  }

  // Select an app muscle (or nothing). Open: the camera, the body area and the caller's sidebar move together, 340 ms
  // focus, with the lighting in 180 ms; switch: 210 ms to the new fit; close: 260 ms back to the whole
  // figure at the current side, the brightness back in 260 ms.
  function select(muscle) {
    if (muscle === selected) return;
    const was = selected;
    selected = muscle;
    stopIdle();
    const on = new Set(muscle === null ? [] : meshesOf(muscle));
    for (const { id, selected: chosen } of muscles.values()) {
      const value = on.has(id) ? 1 : 0;
      if ((chosen.to ?? chosen.value) === value) continue;
      animate(chosen, value, value ? SELECT_IN_MS : SELECT_OUT_MS, STANDARD);
    }
    animate(dim, muscle === null ? 0 : 1, muscle === null ? SELECT_OUT_MS : SELECT_IN_MS, STANDARD);
    if (muscle !== null) placeLamps(muscle);
    const ms = muscle === null ? CLOSE_MS : was === null ? OPEN_MS : SWITCH_MS;
    endPinch(ms);
    if (muscle !== null) {
      if (Math.abs(lean.value) > TILT_MAX_OPEN) animate(lean, Math.sign(lean.value) * TILT_MAX_OPEN, ms, FOCUS);
      turnToShow(muscle, ms);
    }
    animate(area, muscle === null ? stageW : areaWidth(), ms, FOCUS);
    reframe(ms);
  }

  // Front/Back: the shortest turn to 0 or 180 degrees and the tilt back to level, 300 ms focus. The selection stays.
  function turnTo(view) {
    stopIdle();
    const from = turnGoal();
    animate(turn, from + wrap((view === "back" ? Math.PI : 0) - from), TURN_MS, FOCUS);
    animate(lean, 0, TURN_MS, FOCUS);
    endPinch(TURN_MS);
  }

  // Reads the id target around a point (client coordinates) and returns the code of the nearest muscle pixel within
  // `reach` CSS px (the point itself when it is on a muscle), or 0.
  function codeNear(clientX, clientY, reach) {
    const rect = canvas.getBoundingClientRect();
    applyView();
    renderIds();
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    const k = size.x / rect.width;
    const [x, y] = [Math.floor((clientX - rect.left) * k), Math.floor((clientY - rect.top) * k)]; // top-left pixel
    const r = Math.round(reach * k);
    const [x0, x1, y0, y1] = [Math.max(0, x - r), Math.min(size.x - 1, x + r), Math.max(0, y - r), Math.min(size.y - 1, y + r)];
    if (x0 > x1 || y0 > y1) return 0;
    const [w, h] = [x1 - x0 + 1, y1 - y0 + 1];
    const pixels = new Uint8Array(w * h * 4);
    renderer.readRenderTargetPixels(idTarget, x0, size.y - 1 - y1, w, h, pixels);
    let best = 0, bestDistance = Infinity;
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const code = pixels[(j * w + i) * 4];
        if (code === 0 || code >= apps.length) continue; // the background, or no muscle
        const distance = (x0 + i - x) ** 2 + (y1 - j - y) ** 2; // row j counts up from the bottom
        if (distance <= r * r && distance < bestDistance) [best, bestDistance] = [code, distance];
      }
    }
    return best;
  }
  const pick = (clientX, clientY) => {
    const code = codeNear(clientX, clientY, PICK_REACH);
    return code === 0 ? null : muscleOfMesh(apps[code - 1]);
  };

  // One finger: a sideways drag turns and an up-and-down drag tilts (DRAG_TILT_PER_PX, TILT_DEAD); a press that moves
  // less than TAP_SLOP_PX is a tap. The page does not scroll under it (the Body view stops the touch, except on a screen
  // too short to scroll past the stage, where the browser takes a vertical swipe and cancels the pointer). Two fingers
  // zoom and nothing else: the point between them stays between them. Both are clamped, no momentum. Any pointer stops the idle spin at once and ends the entrance where it is.
  let press = null, spread = null, onPick = () => {};
  // The first two fingers: how far apart, and the point between them in the body area, -1 to 1 from its middle, up positive.
  const fingers = () => {
    const [a, b] = [...pointers.values()];
    const box = canvas.getBoundingClientRect();
    return { apart: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), x: ((a.x + b.x) / 2 - box.left) / area.value * 2 - 1, y: 1 - ((a.y + b.y) / 2 - box.top) / stageH * 2 };
  };
  const startSpread = () => {
    const at = fingers(), zoom = pinch.zoom.value;
    spread = { apart: at.apart, zoom, x: (at.x - pinch.x.value) / zoom, y: (at.y - pinch.y.value) / zoom }; // x, y: the point of the unzoomed picture under them
  };
  const clampTilt = (x) => {
    const most = selected === null ? TILT_MAX : TILT_MAX_OPEN;
    return Math.max(-most, Math.min(most, x));
  };
  canvas.addEventListener("pointerdown", (event) => {
    stopIdle();
    if (loadIn.value < 1) { turn.value += ENTER_YAW * (1 - loadIn.value); settle(loadIn, 1); }
    motion.delete(turn); // a press takes the turn and the tilt over (Front/Back or turning to show a muscle)
    motion.delete(lean);
    for (const v of Object.values(pinch)) motion.delete(v);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    try { canvas.setPointerCapture(event.pointerId); } catch { /* a synthetic test pointer cannot be captured */ }
    if (pointers.size === 1) press = { x: event.clientX, y: event.clientY, angle: turn.value, pitch: lean.value, dragged: false, id: event.pointerId };
    else { press = null; startSpread(); }
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    lastInteraction = now();
    if (spread !== null) {
      if (pointers.size < 2) return;
      const at = fingers();
      const zoom = Math.max(selected === null ? 1 : PINCH_MIN_OPEN, Math.min(PINCH_MAX, spread.zoom * at.apart / spread.apart));
      setPinch(zoom, at.x - spread.x * zoom, at.y - spread.y * zoom);
      movedAt = now();
      requestRender();
      return;
    }
    if (press === null || event.pointerId !== press.id) return;
    const [dx, dy] = [event.clientX - press.x, event.clientY - press.y];
    if (!press.dragged && Math.hypot(dx, dy) < TAP_SLOP_PX) return;
    press.dragged = true;
    settle(turn, press.angle + dx * DRAG_RADIANS_PER_PX);
    settle(lean, clampTilt(press.pitch + Math.sign(dy) * Math.max(0, Math.abs(dy) - TILT_DEAD * Math.abs(dx)) * DRAG_TILT_PER_PX));
    movedAt = now();
    reportSide();
    requestRender();
  });
  const release = (event) => {
    pointers.delete(event.pointerId);
    lastInteraction = now();
    if (pointers.size === 0) spread = null; // one finger left after a zoom neither turns nor taps
    else if (spread !== null && pointers.size > 1) startSpread(); // a third finger went: on from here
    wake(); // the idle spin's 4 s wait starts now
  };
  canvas.addEventListener("pointerup", (event) => {
    if (!pointers.has(event.pointerId)) return;
    release(event);
    if (press === null || event.pointerId !== press.id) return;
    const wasTap = !press.dragged;
    press = null;
    if (wasTap) onPick(pick(event.clientX, event.clientY));
  });
  canvas.addEventListener("pointercancel", (event) => { if (pointers.has(event.pointerId)) release(event); press = null; });
  // Two fingers zoom the figure, not the page, and never scroll it (one finger: see above).
  canvas.addEventListener("touchmove", (event) => { if (event.touches.length > 1) event.preventDefault(); }, { passive: false });
  canvas.addEventListener("gesturestart", (event) => event.preventDefault()); // older iOS Safari pinch-zooms the page otherwise

  // A lost context is waited for; three.js restores its own state when it comes back. Not back in time: gone.
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault(); // allows the browser to restore it
    contextLost = true;
    clearTimeout(lostTimer);
    lostTimer = setTimeout(() => {
      gone = true;
      if (onGone !== null) onGone();
    }, LOST_GIVE_UP_MS);
  });
  canvas.addEventListener("webglcontextrestored", () => {
    if (gone) return;
    clearTimeout(lostTimer);
    contextLost = false;
    coverage = null; // measured again with the new context
    resize();
    requestRender();
  });
  document.addEventListener("visibilitychange", () => requestRender());

  // For the tests: the id target's pixels with one of the codes, as a rectangle in CSS px from the stage's top left.
  function idPixels(codes) {
    applyView();
    renderIds();
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    const pixels = new Uint8Array(size.x * size.y * 4);
    renderer.readRenderTargetPixels(idTarget, 0, 0, size.x, size.y, pixels);
    return { size, k: size.x / stageW, at: (x, y) => pixels[((size.y - 1 - y) * size.x + x) * 4], has: (x, y) => codes.includes(pixels[((size.y - 1 - y) * size.x + x) * 4]) };
  }

  // What is drawn now, as a plain canvas: the picture of the Body tab that fades when another tab is opened.
  canvas.picture = () => {
    if (!loaded || contextLost || gone) return null;
    renderer.render(scene, camera); // the drawing buffer can only be read right after a drawing
    const copy = canvas.ownerDocument.createElement("canvas");
    Object.assign(copy, { width: canvas.width, height: canvas.height });
    copy.getContext("2d")?.drawImage(canvas, 0, 0);
    return copy;
  };

  return {
    canvas,
    get gone() { return gone; },
    // Puts the canvas into `stage` (moving it from any earlier stage) and draws there. onPick(muscle or null) is
    // called for a tap; onLost when the context is gone for good; areaWidth() gives the body area's width and
    // reserveBelow() the room for the buttons at its foot (CSS px) with a muscle selected; onSide(side, quiet) when the side facing the viewer changes (reportSide), and once at the next
    // frame. All replace the earlier attach's.
    attach(stageElement, { label, onPick: pickHandler, onLost, areaWidth: width, reserveBelow: below, onSide: sideHandler }) {
      onPick = pickHandler;
      onGone = onLost;
      onSide = sideHandler ?? (() => {});
      sideShown = sideSaid = null;
      areaWidth = width ?? (() => stageW);
      reserveBelow = below ?? (() => 0);
      canvas.setAttribute("aria-label", label);
      if (container !== stageElement) {
        observer.disconnect();
        container = stageElement;
        stageElement.prepend(canvas);
        observer.observe(stageElement);
      }
      resize();
      framing.origin = null;
      settle(framing, 1);
      requestRender();
    },
    setStatus,
    select,
    turnTo,
    // The side the figure faces, or is turning to: "front" or "back".
    side: sideNow,
    // ---- for the browser tests and the preview page ----
    stats: () => ({ renderers, draws, drawing: scheduled, loaded, frameGap, drawMs }),
    // zoom: against the closed view, as of now; framed: the muscles the camera fits; status: [under, in range, over].
    state: () => ({
      loadIn: loadIn.value, turn: turn.value / DEG, tilt: lean.value / DEG, pinch: [pinch.zoom.value, pinch.x.value, pinch.y.value], area: area.value, idle: idle.value, selected, dim: dim.value, spread: spreadAt(now()),
      zoom: closedView(stageW).d / currentView(turn.value).d, zoomTarget: closedView(stageW).d / goal(turnGoal()).d,
      framed: selected === null ? null : meshesOf(selected).sort(),
      weights: Object.fromEntries([...muscles.values()].map((m) => [m.id, m.selected.value]).filter(([, w]) => w > 0)),
      status: Object.fromEntries([...muscles.values()].map((m) => [m.id, ["under", "in", "over"].map((k) => (k === m.status ? 1 : 0))])),
    }),
    // The clock stands still until step(ms) moves it; each step is one frame. false hands it back to the browser.
    useTestClock(on) { testTime = on ? now() : null; lastTick = null; if (!on) requestRender(); },
    step(ms) {
      if (testTime === null) throw new Error("useTestClock(true) first");
      testTime += ms;
      tick(testTime);
    },
    // Starts the entrance and the status spread again, as at the first frame.
    replayEntrance() { spreadStart = now(); settle(loadIn, 0); animate(loadIn, 1, ENTER_MS, FOCUS); requestRender(); },
    // A point in client coordinates where a tap picks the given muscle (inside it, near the middle of what shows), or null.
    pointOn(id) {
      const code = codeOf.get(id);
      const { size, k, at } = idPixels([code]);
      const found = [];
      for (const r of [4, 2, 0]) { // well inside if it can be, else anywhere on it
        for (let y = r; y < size.y - r; y += 1) for (let x = r; x < size.x - r; x += 1) {
          if (at(x, y) === code && at(x - r, y) === code && at(x + r, y) === code && at(x, y - r) === code && at(x, y + r) === code) found.push([x, y]);
        }
        if (found.length > 0) break;
      }
      if (found.length === 0) return null;
      const mean = found.reduce((m, [x, y]) => [m[0] + x / found.length, m[1] + y / found.length], [0, 0]);
      const [x, y] = found.reduce((b, p) => (Math.hypot(p[0] - mean[0], p[1] - mean[1]) < Math.hypot(b[0] - mean[0], b[1] - mean[1]) ? p : b));
      const rect = canvas.getBoundingClientRect();
      return { x: rect.left + (x + 0.5) / k, y: rect.top + (y + 0.5) / k };
    },
    // A point in client coordinates in the body area where a tap finds no muscle (none within the pick reach), or null.
    emptyPoint() {
      const { size, k, has } = idPixels([...muscles.values()].map(({ at }) => at + 1));
      const sums = new Int32Array((size.x + 1) * (size.y + 1)); // muscle pixels above and left of each corner
      for (let y = 0; y < size.y; y++) for (let x = 0; x < size.x; x++) {
        sums[(y + 1) * (size.x + 1) + x + 1] = (has(x, y) ? 1 : 0) + sums[y * (size.x + 1) + x + 1] + sums[(y + 1) * (size.x + 1) + x] - sums[y * (size.x + 1) + x];
      }
      const r = Math.ceil((PICK_REACH + 2) * k), width = Math.floor(area.value * k);
      for (let y = r; y < size.y - r; y += 4) for (let x = r; x < width - r; x += 4) {
        const [x0, y0, x1, y1] = [x - r, y - r, x + r + 1, y + r + 1];
        const count = sums[y1 * (size.x + 1) + x1] - sums[y0 * (size.x + 1) + x1] - sums[y1 * (size.x + 1) + x0] + sums[y0 * (size.x + 1) + x0];
        if (count === 0) { const rect = canvas.getBoundingClientRect(); return { x: rect.left + (x + 0.5) / k, y: rect.top + (y + 0.5) / k }; }
      }
      return null;
    },
    // The rectangle (CSS px from the stage's top left) the given muscles (or ctx_head) cover in the id pass, or null.
    boundsOf(ids) {
      const { size, k, has } = idPixels(ids.map((id) => codeOf.get(id)));
      const rect = [Infinity, Infinity, -Infinity, -Infinity];
      for (let y = 0; y < size.y; y++) for (let x = 0; x < size.x; x++) {
        if (has(x, y)) { rect[0] = Math.min(rect[0], x); rect[1] = Math.min(rect[1], y); rect[2] = Math.max(rect[2], x + 1); rect[3] = Math.max(rect[3], y + 1); }
      }
      return rect[0] === Infinity ? null : { left: rect[0] / k, top: rect[1] / k, right: rect[2] / k, bottom: rect[3] / k };
    },
    // For checking the look against the reference renders: a fixed camera ({ position, target, shadow } as in the
    // release's views.json) over the whole stage, or null for the app's own camera.
    referenceView(view) { reference = view; requestRender(); },
    // For the diagnostics : the three.js objects themselves.
    internals: () => ({ THREE, renderer, scene, camera, body, figure, codeOf, applyView, renderIds, idTarget }),
  };
}
