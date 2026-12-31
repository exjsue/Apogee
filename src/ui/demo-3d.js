// Draws an exercise demo: the app's 3D body doing the movement, with its equipment, the working muscles in colour. The
// body and its lighting are the older Alloy ones (loadBodyFiles in src/ui/body-3d.js); how the body follows its skeleton
// is in assets/body/body-rig.js, the movements are in src/domain/exercise-demos.js. Everything is worked out on the
// device; the page makes no request of its own.
//
// One viewer and one WebGL context, made when the first demo opens and kept. It draws only while its canvas is in the
// page and the page is shown. A drag turns and tilts, two fingers zoom and move, as in the Body tab.

import { loadBodyFiles, fromBase64, muscleOfMesh, SILVER, CONTEXT, vec } from "./body-3d.js";
import { BONES, JOINTS, HAND, GRIP, solvePose, writeBones, closeOn, overheadOf, onHead, rotate, quatAxis, add, sub, scale, unit, length, dot, cross } from "../domain/body-rig.js";
import { demoSeconds } from "../domain/exercise-demos.js";
import { demoPoseAt } from "../domain/demo-motion.js";
import { HOLD } from "../domain/hand-grip.js";
import { onUpperArm } from "../domain/machines-overhead.js";
import { BELL, hangOf } from "../domain/kettlebell.js";

const DEG = Math.PI / 180;
const FOV = 28;
const TILT_MAX = 85 * DEG, TILT_MIN = -10 * DEG; // from below there is only the floor to see
const ZOOM_MIN = 0.6, ZOOM_MAX = 4; // 1: the view the demo opens with
// As in the Body tab.
const DRAG_RADIANS_PER_PX = 0.012, DRAG_TILT_PER_PX = 0.008, TILT_DEAD = 0.4, DPR_CAP = 3;
const WORKING = "F0664F", HELPS = "F2AFA3"; // not one of the Body tab's three status colours: here a colour says "works", not "how much"
// cushion: the upholstery of a machine (pads, seats, backs); shell: its covers and weight-stack housing; trim: dark plastic and rubber
const COLOURS = { steel: "A9AFB8", iron: "2A2D33", frame: "5A606A", pad: "1D1F23", strap: "E4DFD2", cushion: "272B35", shell: "30343C", trim: "14161A", alloy: "949CA9", dark: "0C0D10" };
const GROUND = 0x161618; // behind the figure: the stage's own colour in app.css
const SETTLE = 0.35; // seconds the body takes to stop, or start, wandering
const SHADOW_SIZE = 256, SHADOW_SPAN = 1.5; // the floor shadow: texels, and how far it reaches from the middle

let loading = null;
export function loadDemo3d() {
  loading ??= (async () => {
    const [{ THREE, parts, lookup }, rig] = await Promise.all([loadBodyFiles(), import("../../assets/body/body-rig.js")]);
    const unpack = (text) => new Response(new Blob([fromBase64(text)]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer();
    const follow = new Uint8Array(await unpack(rig.RIG_DEFLATED_BASE64)), shapes = new Int8Array(await unpack(rig.SHAPES_DEFLATED_BASE64));
    if (follow.length !== rig.RIG_POINTS * 8 || shapes.length !== rig.RIG_POINTS * 12 || rig.RIG_POINTS !== parts.reduce((n, part) => n + part.position.length / 3, 0)) throw new Error("the skeleton does not fit the body");
    return createViewer(THREE, parts, lookup, follow, { shapes, move: rig.MOVE_UNIT * 127, lean: rig.LEAN_UNIT * 127 }); // 127: the bytes reach the shader as -1 to 1
  })();
  loading.catch(() => { loading = null; }); // opened again: tried again
  return loading;
}

function createViewer(THREE, parts, lookup, follow, overhead) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, DPR_CAP));
  const canvas = renderer.domElement;
  canvas.setAttribute("role", "img");

  const shadowTarget = new THREE.WebGLRenderTarget(SHADOW_SIZE, SHADOW_SIZE, { depthBuffer: false });
  const Texture = shadowTarget.texture.constructor; // the bundle has no Texture export
  const lut = new Texture(new ImageData(new Uint8ClampedArray(lookup.rgba), lookup.width, lookup.height));
  Object.assign(lut, { minFilter: 1006, magFilter: 1006, generateMipmaps: false, flipY: true, needsUpdate: true }); // 1006: LinearFilter

  const shared = { lut: { value: lut }, bones: { value: new Float32Array(BONES.length * 8) }, flat: { value: 0 }, overhead: { value: [0, 0, 0, 0] } };
  const lighting = `uniform sampler2D lut; uniform float flat_; varying vec3 vNormal;
    vec3 lit(vec3 base) {
      vec3 L = texture2D(lut, 0.5 + 0.496 * normalize(vNormal).xy).rgb;
      vec3 light = base * (1.25 * L.r) + ${vec("FFF9F1")} * (0.25 * L.g) + ${vec("C2E3FC")} * L.b;
      return min(light, vec3(0.78)) + 0.22 * (1.0 - exp(-max(light - 0.78, 0.0) / 0.22));
    }`;
  // Dual quaternion skinning: a joint keeps its thickness when it bends or twists. Not so under the arm: there it would
  // carry the skin round the shoulder at full distance, like a wing. The armpit goes most of the straight way between
  // where its bones take it (linear skinning), so it folds in towards the joint when the arm goes up.
  // The model's elbow caps have a ragged edge that shows when the arm bends: drawn like the muscles around them.
  const bodyMaterial = (context, joints) => new THREE.ShaderMaterial({
    uniforms: { lut: shared.lut, bones: shared.bones, overhead: shared.overhead, flat_: shared.flat, works: { value: 0 }, helps: { value: 0 } },
    vertexShader: `attribute float ao; attribute float fade; attribute float seam; attribute vec4 bone; attribute vec4 share;
      attribute vec3 move0; attribute vec3 lean0; attribute vec3 move1; attribute vec3 lean1; uniform float overhead[4];
      uniform vec4 bones[${BONES.length * 2}];
      varying vec3 vNormal; varying float vAo; varying float vFade; varying float vSeam; varying float vArm;
      vec3 turned(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
      void main() {
        vec3 straight = vec3(0.0);
        vec4 q = vec4(0.0), d = vec4(0.0);
        for (int k = 0; k < 4; k++) {
          int at = int(bone[k]) * 2;
          q += share[k] * bones[at]; d += share[k] * bones[at + 1]; // the bones come with matching signs (writeBones): choosing them here, point by point, tore the skin
          vec4 a = bones[at], b = bones[at + 1];
          straight += share[k] * (turned(a, position) + 2.0 * (a.w * b.xyz - b.w * a.xyz + cross(a.xyz, b.xyz)));
        }
        float size = length(q); q /= size; d /= size;
        vec3 p = turned(q, position) + 2.0 * (q.w * d.xyz - d.w * q.xyz + cross(q.xyz, d.xyz));
        float armpit = smoothstep(0.1, 0.16, abs(position.x)) * smoothstep(1.2, 1.3, position.y) * (1.0 - smoothstep(1.42, 1.54, position.y));
        p = mix(p, straight, 0.65 * armpit);
        // Overhead the shoulder has shapes of its own (OVERHEAD in body-rig.js), added in the skin's own directions.
        vec2 up = position.x > 0.0 ? vec2(overhead[0], overhead[1]) : vec2(overhead[2], overhead[3]);
        p += turned(q, up.x * move0 + up.y * move1) * ${overhead.move.toFixed(5)};
        vec3 out_ = normal + (up.x * lean0 + up.y * lean1) * ${overhead.lean.toFixed(5)};
        vNormal = normalMatrix * turned(q, out_); vAo = ao; vFade = fade; vSeam = seam; vArm = step(1.0, position.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `${lighting} uniform float works; uniform float helps; varying float vAo; varying float vFade; varying float vSeam; varying float vArm;
      void main() {
        if (flat_ > 0.5) { gl_FragColor = vec4(1.0); return; }
        vec3 base = ${joints ? `mix(${vec(CONTEXT)}, ${vec(SILVER)}, step(0.5, vArm))` : context ? vec(CONTEXT) : `mix(${vec(SILVER)}, mix(${vec(HELPS)}, ${vec(WORKING)}, works), max(works, helps) * mix(0.75, 1.0, clamp(6.0 * vFade, 0.0, 1.0)))`};
        // The helping colour keeps more of its light in the shade: dark, its pale rose would pass for the working red.
        float shade = mix(max(0.26, 1.0 - 1.27 * vAo), 1.0, 0.6 * helps);
        gl_FragColor = vec4(lit(base) * shade * (1.0 - 0.32 * vSeam), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const thingMaterial = (colour) => new THREE.ShaderMaterial({
    uniforms: { lut: shared.lut, flat_: shared.flat },
    vertexShader: "varying vec3 vNormal; void main() { vNormal = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `${lighting} void main() {
      if (flat_ > 0.5) { gl_FragColor = vec4(1.0); return; }
      gl_FragColor = vec4(lit(${vec(colour)}), 1.0);
      #include <colorspace_fragment>
    }`,
  });

  const scene = new THREE.Scene(), world = new THREE.Group(), things = new THREE.Group();
  scene.add(world);
  world.add(things);
  const muscles = [];
  let at = 0;
  for (const part of parts) {
    const count = part.position.length / 3, geometry = new THREE.BufferGeometry();
    for (const [name, array, size] of [["position", part.position, 3], ["normal", part.normal, 3], ["ao", part.ao, 1], ["fade", part.fade, 1], ["seam", part.seam, 1],
      ["bone", follow.slice(at * 4, (at + count) * 4), 4]]) geometry.setAttribute(name, new THREE.BufferAttribute(array, size));
    const total = follow.length / 8;
    geometry.setAttribute("share", new THREE.BufferAttribute(follow.slice((total + at) * 4, (total + at + count) * 4), 4, true));
    ["move0", "lean0", "move1", "lean1"].forEach((name, k) => {
      geometry.setAttribute(name, new THREE.BufferAttribute(overhead.shapes.slice((k * total + at) * 3, (k * total + at + count) * 3), 3, true));
    });
    geometry.setIndex(new THREE.BufferAttribute(part.index, 1));
    at += count;
    const context = part.id.startsWith("ctx_");
    const mesh = new THREE.Mesh(geometry, bodyMaterial(context, part.id === "ctx_joints"));
    mesh.frustumCulled = false; // its resting box says nothing about where the pose puts it
    if (!context) muscles.push({ id: muscleOfMesh(part.id), mesh });
    world.add(mesh);
  }

  // The floor: a soft pool of light with the shadow of everything above it (drawn from straight above, then blurred).
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * SHADOW_SPAN, 2 * SHADOW_SPAN), new THREE.ShaderMaterial({
    uniforms: { shadow: { value: shadowTarget.texture } },
    transparent: true, depthWrite: false,
    vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D shadow; varying vec2 at;
      void main() {
        float sum = 0.0;
        for (int k = 0; k < 32; k++) {
          float a = 2.39996 * float(k), r = 0.045 * sqrt((float(k) + 0.5) / 32.0);
          sum += texture2D(shadow, at + r * vec2(cos(a), sin(a))).r;
        }
        float edge = 1.0 - smoothstep(0.2, 0.5, length(at - 0.5));
        float dark = 0.7 * sum / 32.0;
        gl_FragColor = vec4(vec3(0.11) * (1.0 - dark), edge * mix(0.6, 1.0, dark));
      }`,
  }));
  floor.rotation.x = -Math.PI / 2;
  floor.renderOrder = -1;
  world.add(floor);
  // From above, looking down, the width of the floor: x to the right and -z up, as the floor's own texture runs.
  const above = new THREE.PerspectiveCamera(FOV, 1, 0.1, 10);
  above.position.set(0, 5, 0);
  above.rotation.x = -Math.PI / 2;
  above.updateMatrixWorld();
  above.projectionMatrix.set(1 / SHADOW_SPAN, 0, 0, 0, 0, 1 / SHADOW_SPAN, 0, 0, 0, 0, -0.2, -1, 0, 0, 0, 1);

  // ---- equipment ----
  const tubeGeometry = (radius, long) => { // along x, with flat ends
    const N = 28, positions = [], normals = [], index = [];
    const ring = (x, r, normal) => { for (let i = 0; i <= N; i++) { const a = i / N * 2 * Math.PI, [c, s] = [Math.cos(a), Math.sin(a)]; positions.push(x, r * c, r * s); normals.push(...normal(c, s)); } };
    const bevel = Math.min(radius, long) * 0.12, half = long / 2;
    ring(-half + bevel, radius, (c, s) => [0, c, s]); ring(half - bevel, radius, (c, s) => [0, c, s]);
    ring(-half, radius - bevel, () => [-1, 0, 0]); ring(half, radius - bevel, () => [1, 0, 0]);
    const strip = (a, b) => { for (let i = 0; i < N; i++) index.push(a + i, a + i + 1, b + i, a + i + 1, b + i + 1, b + i); };
    const ringAt = (k) => k * (N + 1);
    strip(ringAt(0), ringAt(1)); strip(ringAt(2), ringAt(0)); strip(ringAt(1), ringAt(3));
    for (const [k, x] of [[2, -half], [3, half]]) {
      const middle = positions.length / 3;
      positions.push(x, 0, 0); normals.push(Math.sign(x), 0, 0);
      for (let i = 0; i < N; i++) index.push(middle, ...(x > 0 ? [ringAt(k) + i, ringAt(k) + i + 1] : [ringAt(k) + i + 1, ringAt(k) + i]));
    }
    return finish(positions, normals, index);
  };
  const boxGeometry = (size) => {
    const positions = [], normals = [], index = [];
    for (let axis = 0; axis < 3; axis++) for (const way of [-1, 1]) {
      const [u, v] = [(axis + 1) % 3, (axis + 2) % 3], start = positions.length / 3;
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const p = [0, 0, 0], n = [0, 0, 0];
        p[axis] = way * size[axis] / 2; p[u] = a * size[u] / 2; p[v] = b * size[v] / 2; n[axis] = way;
        // Leaning the corners' normals outwards softens the edges in the light.
        n[u] = a * 0.12; n[v] = b * 0.12;
        positions.push(...p); normals.push(...unit(n));
      }
      index.push(...(way > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map((i) => start + i));
    }
    return finish(positions, normals, index);
  };
  // A padded box: `round` is the radius of its edges and corners (a seat, a back pad, a housing). Each face is a grid whose lines
  // crowd towards the edges; every point is pushed onto the rounded surface from the box inside.
  const roundBoxGeometry = (size, round) => {
    const positions = [], normals = [], index = [], half = size.map((v) => v / 2), r = Math.min(round, ...half);
    const stations = (h) => (h - r < 1e-6 ? [-h, 0, h] : [-h, -h + 0.3 * r, -h + 0.7 * r, -h + r, h - r, h - 0.7 * r, h - 0.3 * r, h]);
    for (let axis = 0; axis < 3; axis++) for (const way of [-1, 1]) {
      const [u, v] = [(axis + 1) % 3, (axis + 2) % 3], us = stations(half[u]), vs = stations(half[v]), start = positions.length / 3;
      for (const b of vs) for (const a of us) {
        const p = [0, 0, 0];
        p[axis] = way * half[axis]; p[u] = a; p[v] = b;
        const inner = p.map((x, k) => Math.max(-(half[k] - r), Math.min(half[k] - r, x))), d = sub(p, inner);
        const n = length(d) < 1e-9 ? (() => { const f = [0, 0, 0]; f[axis] = way; return f; })() : unit(d);
        positions.push(...add(inner, scale(n, r))); normals.push(...n);
      }
      const row = us.length;
      for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < row - 1; i++) {
        const [a, b, c, d] = [start + j * row + i, start + j * row + i + 1, start + (j + 1) * row + i + 1, start + (j + 1) * row + i];
        index.push(...(way > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
      }
    }
    return finish(positions, normals, index);
  };
  // A skin over a row of ellipses: each is [middle, one half axis, the other half axis].
  const sweepGeometry = (rings) => {
    const N = 24, positions = [], normals = [], index = [];
    rings.forEach(([middle, a, b], k) => {
      const wide = length(a), thick = length(b);
      for (let i = 0; i <= N; i++) {
        const [c, s] = [Math.cos(i / N * 2 * Math.PI), Math.sin(i / N * 2 * Math.PI)];
        positions.push(...add(middle, add(scale(a, c), scale(b, s))));
        normals.push(...unit(add(scale(a, c / wide ** 2), scale(b, s / thick ** 2))));
        if (k > 0 && i < N) { const now = k * (N + 1) + i, was = now - N - 1; index.push(was, was + 1, now, was + 1, now + 1, now); }
      }
    });
    return finish(positions, normals, index);
  };
  // A round thing about the y axis: `profile` is a list of [radius, height, how far its normal points out, and up], from the bottom to the top.
  const lathe = (profile, middle = 0) => {
    const N = 36, positions = [], normals = [], index = [];
    profile.forEach(([r, y, out, up], k) => {
      for (let i = 0; i <= N; i++) {
        const [c, s] = [Math.cos(i / N * 2 * Math.PI), Math.sin(i / N * 2 * Math.PI)];
        positions.push(r * c, y + middle, r * s); normals.push(...unit([out * c, up, out * s]));
        if (k > 0 && i < N) { const now = k * (N + 1) + i, was = now - N - 1; index.push(was, now, was + 1, was + 1, now, now + 1); }
      }
    });
    return [positions, normals, index];
  };
  // An exercise ball, or with `dome` half of one: a flat side at y = 0 and that height above it.
  const ballGeometry = (radius, dome) => {
    const tall = dome ?? radius, profile = dome === undefined ? [] : [[0, 0, 0, -1], [radius, 0, 0, -1]];
    for (let k = 0, from = dome === undefined ? -90 : 0; k <= 20; k++) {
      const a = (from + (90 - from) * k / 20) * DEG;
      profile.push([radius * Math.cos(a), tall * Math.sin(a), Math.cos(a) / radius, Math.sin(a) / tall]);
    }
    return finish(...lathe(profile));
  };
  // A kettlebell hanging down from the middle of its handle, which lies along x: a ball with a flat foot, and the handle bowed over it.
  const kettlebellGeometry = (size) => {
    const { ball, drop, base, handle, wide, high } = BELL, foot = Math.asin(-base / ball), profile = [[0, -base, 0, -1], [ball * Math.cos(foot), -base, 0, -1]];
    for (let k = 0; k <= 20; k++) { const a = foot + (Math.PI / 2 - foot) * k / 20; profile.push([ball * Math.cos(a), ball * Math.sin(a), Math.cos(a), Math.sin(a)]); }
    const [positions, normals, index] = lathe(profile, -drop), start = positions.length / 3;
    const bow = Array.from({ length: 33 }, (_, k) => { // flat where the hand holds it, rounded at its corners, and into the ball
      const a = (-22 + 224 * k / 32) * DEG, [c, s] = [Math.cos(a), Math.sin(a)];
      return [wide * Math.sign(c) * Math.abs(c) ** 0.62, high * (Math.sign(s) * Math.abs(s) ** 0.62 - 1), 0];
    });
    const N = 14;
    bow.forEach((point, k) => {
      const along = unit(sub(bow[Math.min(k + 1, 32)], bow[Math.max(k - 1, 0)])), out = [along[1], -along[0], 0];
      for (let i = 0; i <= N; i++) {
        const [c, s] = [Math.cos(i / N * 2 * Math.PI), Math.sin(i / N * 2 * Math.PI)], normal = add(scale(out, c), [0, 0, s]);
        positions.push(...add(point, scale(normal, handle))); normals.push(...normal);
        if (k > 0 && i < N) { const now = start + k * (N + 1) + i, was = now - N - 1; index.push(was, was + 1, now, was + 1, now + 1, now); }
      }
    });
    return finish(positions.map((v) => v * size), normals, index);
  };
  // Lifting straps: a padded cuff round the wrist, webbing over the heel of the hand, and its turns round the bar. Made
  // on the resting body, then carried by the bones like the body itself.
  const strapPieces = () => {
    const fore = unit(sub(JOINTS.wrist, JOINTS.elbow)), wide = unit(sub([1, 0, 0], scale(fore, fore[0]))), deep = cross(fore, wide);
    const cuff = [[-0.042, 0.03], [-0.04, 0.0375], [-0.034, 0.0395], [-0.004, 0.036], [0.003, 0.034], [0.005, 0.027]]
      .map(([s, r]) => [add(JOINTS.wrist, add(scale(fore, s), scale(wide, -0.002))), scale(wide, r), scale(deep, r - 0.003)]);
    const { along, thumbward, palm } = HAND;
    const web = [[-0.012, 0.034], [0.012, 0.033], [0.05, 0.026], [0.09, 0.012]]
      .map(([s, out]) => [add(JOINTS.wrist, add(scale(along, s), scale(palm, out))), scale(thumbward, 0.015), scale(palm, 0.003)]);
    const turns = [];
    for (let k = 0; k < 5; k++) for (const [s, r] of [[0, 0.0165], [0.003, 0.0205], [0.025, 0.0205], [0.028, 0.0165]]) {
      turns.push([add(GRIP, scale(thumbward, -0.073 + k * 0.028 + s)), scale(along, r), scale(palm, r)]);
    }
    return [["foreTwist", cuff], ["hand", web], ["hand", turns]];
  };
  function finish(positions, normals, index) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(positions), 3));
    geometry.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(normals), 3));
    geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(index), 1));
    return geometry;
  }
  // What lies in each hand as it is drawn: the thickest bar, handle or rope that passes through the middle of its grip, as a line in the world. A bar
  // that does not turn with the hand lies aslant in it, and the fingers close round it as it lies.
  const THICKEST = 0.035, STRAPPED = 0.0205; // thicker is no handle; a bar with a lifting strap round it
  const holdsOf = (bones) => Object.fromEntries(["l", "r"].map((side) => {
    const { turn, from, to } = bones[`hand.${side}`], grip = add(rotate(turn, sub(side === "l" ? GRIP : [-GRIP[0], GRIP[1], GRIP[2]], from)), to);
    const across = rotate(turn, side === "l" ? HAND.thumbward : [-HAND.thumbward[0], HAND.thumbward[1], HAND.thumbward[2]]);
    let held;
    for (const { matrix: { elements: m }, userData: { radius, half }, visible } of things.children) {
      if (radius === undefined || !visible || radius > THICKEST || radius <= (held?.radius ?? 0)) continue;
      const axis = [m[0], m[1], m[2]], size = length(axis), way = scale(axis, 1 / size), middle = [m[12], m[13], m[14]], along = dot(sub(grip, middle), way);
      if (Math.abs(dot(way, across)) < 0.7) continue; // a cable or a machine's arm that ends at the hand: not what the fingers go round
      if (Math.abs(along) <= half * size + 0.01 && length(sub(add(middle, scale(way, along)), grip)) < 0.012 + Math.max(0, radius - HOLD.radius)) held = { at: add(middle, scale(way, along)), way, radius };
    }
    if (held !== undefined && strapped[side]) held.radius = Math.max(held.radius, STRAPPED);
    return [side, held];
  }));
  // The middle between what both hands hold, where the hands really are (they may be placed on the turning ribcage).
  const heldAt = (bones) => scale(add(...["hand.l", "hand.r"].map((name) => {
    const { turn, from, to } = bones[name], point = name === "hand.l" ? GRIP : [-GRIP[0], GRIP[1], GRIP[2]];
    return add(rotate(turn, sub(point, from)), to);
  })), 0.5);
  let strapped = { l: false, r: false }; // the hands with lifting straps
  let movers = []; // (bones, pose, k) => void, one per piece that moves
  const place = (mesh, x, y, z, origin) => { // x, y, z: where its own directions point
    mesh.matrixAutoUpdate = false;
    mesh.matrix.set(x[0], y[0], z[0], origin[0], x[1], y[1], z[1], origin[1], x[2], y[2], z[2], origin[2], 0, 0, 0, 1);
    mesh.matrixWorldNeedsUpdate = true;
  };
  function addStraps({ colour, only }) {
    strapped = { l: only !== "r", r: only !== "l" };
    for (const [bone, rings] of strapPieces()) for (const [side, way] of [["l", 1], ["r", -1]]) {
      if (only !== undefined && only !== side) continue;
      const mesh = new THREE.Mesh(sweepGeometry(rings), thingMaterial(COLOURS[colour]));
      mesh.material.side = 2; // DoubleSide: its open ends, and the mirrored half
      mesh.frustumCulled = false;
      things.add(mesh);
      movers.push((bones) => {
        const { turn, from, to } = bones[`${bone}.${side}`];
        place(mesh, rotate(turn, [way, 0, 0]), rotate(turn, [0, 1, 0]), rotate(turn, [0, 0, 1]), sub(to, rotate(turn, from)));
      });
    }
  }
  // Where a hand holds something and which way that runs, in the world. A hand that is placed on the head or the ribs (`frame`) turns with
  // them, so there it is read from the bones. So is the way of a thing that only that hand holds: it turns with the wrist (`still`: it does not).
  const gripOf = (bones, hand, side, turns = false) => {
    const flip = ([a, b, c]) => [a * side, b, c];
    const { turn, from, to } = bones[side === 1 ? "hand.l" : "hand.r"];
    if (hand.frame === undefined) return { at: flip(hand.at), bar: unit(turns ? rotate(turn, flip(HAND.thumbward)) : flip(hand.bar)) };
    return { at: add(rotate(turn, sub(flip(GRIP), from)), to), bar: unit(rotate(turn, flip(HAND.thumbward))) };
  };
  // `rope: true` on a tube held in the hand: the rope's strand from the end of the cable to that hand's grip, so both hands hold one rope.
  // `over` on that cable: it ends at a point above the head (in the head's frame), where the two strands split and pass on either side of it.
  // The cable's end is found the way the cable finds it (the middle of both hands, or the point it was given); the strand joins the grip's near end.
  function addRopeStrands(part) {
    const cable = demo.equipment.find(({ shape, on, side }) => shape === "cable" && on === "hands" && side === undefined);
    const strands = [1, -1].map(() => {
      const mesh = new THREE.Mesh(tubeGeometry(part.radius * 0.6, 1), thingMaterial(COLOURS[part.colour]));
      mesh.frustumCulled = false;
      things.add(mesh);
      return mesh;
    });
    movers.push((bones, pose) => [[strands[0], 1, pose.hand], [strands[1], -1, pose.other?.hand ?? pose.hand]].forEach(([mesh, side, hand]) => {
      const { at, bar } = gripOf(bones, hand, side, true);
      const end = cable?.over !== undefined ? onHead(bones.head, cable.over) : cable === undefined || !cable.held ? [0, pose.hand.at[1], pose.hand.at[2]] : heldAt(bones);
      const join = add(end, cable?.offset ?? [0, 0, 0]);
      const half = (part.length ?? 0.2) / 2, near = [-half, half].map((k) => add(at, scale(bar, k + (part.offset?.[0] ?? 0)))).sort((a, b) => length(sub(a, join)) - length(sub(b, join)))[0];
      const line = sub(join, near), way = unit(line), across = unit(cross(way, Math.abs(way[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
      place(mesh, scale(way, length(line)), across, cross(way, across), add(near, scale(line, 0.5)));
    }));
  }
  // A kettlebell held in the hands: `on: "hand"` one in each (or `only` in one), `on: "hands"` one held by both. In one hand it hangs
  // as a real one does (src/domain/kettlebell.js); `hang` points its ball another way ([0, 1, 0]: bottoms up; "arms": in line with the arms, a swing).
  function addKettlebell({ size = 1, on, only, hang, colour }) {
    const make = () => {
      const mesh = new THREE.Mesh(kettlebellGeometry(size), thingMaterial(COLOURS[colour]));
      mesh.frustumCulled = false;
      things.add(mesh);
      return mesh;
    };
    const put = (mesh, grip, bar, way) => { const up = scale(unit(sub(way, scale(bar, dot(way, bar)))), -1); place(mesh, bar, up, cross(bar, up), grip); };
    const shoulders = (bones) => scale(add(bones["armSwing.l"].to, bones["armSwing.r"].to), 0.5);
    if (on === "hands") {
      const mesh = make();
      movers.push((bones) => { const grip = heldAt(bones); put(mesh, grip, [1, 0, 0], hang === "arms" ? sub(grip, shoulders(bones)) : hang ?? [0, -1, 0]); });
      return;
    }
    for (const [side, flip] of [["l", 1], ["r", -1]]) {
      if (only !== undefined && only !== side) continue;
      const mesh = make(), mirrored = ([x, y, z]) => [x * flip, y, z];
      movers.push((bones) => {
        const { turn, from, to } = bones[`hand.${side}`], grip = add(rotate(turn, sub(mirrored(GRIP), from)), to);
        const bar = unit(rotate(turn, mirrored(HAND.thumbward))), back = rotate(turn, scale(mirrored(HAND.palm), -1)), elbow = bones[`foreSwing.${side}`].to;
        put(mesh, grip, bar, hang === "arms" ? sub(grip, bones[`armSwing.${side}`].to) : hang ?? hangOf({ grip, bar, back, elbow, wrist: to, size }));
      });
    }
  }
  function addThing(part) {
    if (part.shape === "straps") return addStraps(part);
    if (part.shape === "kettlebell" && (part.on === "hand" || part.on === "hands")) return addKettlebell(part);
    const { ends } = part, long = ends === undefined ? part.length ?? 1 : length(sub(ends[1], ends[0]));
    const make = () => {
      const geometry = part.shape === "box" ? (part.round ? roundBoxGeometry(part.size, part.round) : boxGeometry(part.size))
        : part.shape === "ball" ? ballGeometry(part.radius, part.dome) : part.shape === "kettlebell" ? kettlebellGeometry(part.size ?? 1) : tubeGeometry(part.radius, long);
      const mesh = new THREE.Mesh(geometry, thingMaterial(COLOURS[part.colour]));
      if ((part.shape ?? "tube") === "tube" || part.shape === "cable") mesh.userData = { radius: part.radius, half: long / 2 }; // what a hand can close round (`holdsOf`)
      mesh.frustumCulled = false;
      things.add(mesh);
      return mesh;
    };
    const mesh = make(), offset = ends === undefined ? part.at ?? [0, 0, 0] : scale(add(...ends), 0.5), tilt = (part.turn ?? 0) * DEG;
    const lean = quatAxis([1, 0, 0], part.pitch ?? 0);
    let [x, y, z] = [[Math.cos(tilt), Math.sin(tilt), 0], [-Math.sin(tilt), Math.cos(tilt), 0], [0, 0, 1]].map((way) => rotate(lean, way));
    if (ends !== undefined) {
      x = unit(sub(ends[1], ends[0]));
      y = unit(cross(Math.abs(x[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0], x));
      z = cross(x, y);
    }
    if (part.on === undefined && part.shape !== "cable") place(mesh, x, y, z, offset); // a cable or band always follows the body
    else if (part.hangs !== undefined) { // a plate on a dip belt: it hangs straight down from the point `hangs` of the hips, however they lean
      movers.push(({ pelvis }) => place(mesh, x, y, z, add(add(rotate(pelvis.turn, sub(part.hangs, pelvis.from)), pelvis.to), sub(offset, part.hangs))));
    } else if (part.on === "knees") { // a kneeling pad: stays level under them; `at` is measured from the middle between them
      movers.push((bones) => place(mesh, x, y, z, add(scale(add(bones["shin.l"].to, bones["shin.r"].to), 0.5), offset)));
    } else if (part.on === "upperarm") { // a machine's pad against an upper arm, and the bar (`cable`) that carries it
      const bone = part.side === -1 ? "r" : "l";
      const follow = (bones) => {
        const { at, way, out } = onUpperArm(part, bones[`armSwing.${bone}`].to, bones[`foreSwing.${bone}`].to);
        if (part.shape === "cable") {
          const line = sub(add(at, scale(part.axis, part.shift ?? 0)), part.from), to = unit(line);
          const across = unit(cross(to, Math.abs(to[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
          place(mesh, scale(to, length(line)), across, cross(to, across), add(part.from, scale(line, 0.5)));
        } else {
          const long = part.across ? part.axis : way;
          place(mesh, long, out, cross(long, out), at);
        }
      };
      // `still`: the arm of a one-arm machine that stays where it starts
      if (part.still) follow(solvePose(demo.rest).bones); else movers.push(follow);
    }
    else if (part.on === "pelvis" && part.shape !== "cable") { // a belt: moves with the hips
      movers.push(({ pelvis }) => place(mesh, rotate(pelvis.turn, x), rotate(pelvis.turn, y), rotate(pelvis.turn, z), add(rotate(pelvis.turn, sub(offset, pelvis.from)), pelvis.to)));
    } else if (part.on === "head" && part.shape !== "cable") {
      movers.push(({ head }) => place(mesh, rotate(head.turn, x), rotate(head.turn, y), rotate(head.turn, z), onHead(head, offset)));
    } else if (part.on === "held") { // one thing in both hands together: x from the x < 0 hand to the other one
      movers.push((bones) => {
        const along = unit(sub(bones["hand.l"].to, bones["hand.r"].to)), ahead = rotate(bones.chest.turn, [0, 0, 1]);
        const out = unit(sub(ahead, scale(along, dot(ahead, along)))), up = cross(out, along);
        const carry = ([a, b, c]) => add(add(scale(along, a), scale(up, b)), scale(out, c));
        // `between`: it reaches from one hand to the other, a band that stretches as the hands part
        const span = part.between ? length(sub(bones["hand.l"].to, bones["hand.r"].to)) : 1;
        place(mesh, scale(carry(x), span), carry(y), carry(z), add(heldAt(bones), carry(offset)));
      });
    } else if (part.on === "chest" && part.shape !== "cable") {
      movers.push(({ chest }) => place(mesh, rotate(chest.turn, x), rotate(chest.turn, y), rotate(chest.turn, z), add(rotate(chest.turn, sub(offset, chest.from)), chest.to)));
    } else if (part.on === "lever") { // turns about the pivot as far as the hands have gone round it since the rest pose
      const [py, pz] = part.pivot, angle = (pose) => { const [, y, z] = (part.by === "foot" ? pose.foot : pose.hand).at; return Math.atan2(z - pz, y - py) / DEG; };
      movers.push((_, pose, rest) => {
        const by = quatAxis([1, 0, 0], angle(pose) - angle(rest)), pivot = [0, py, pz];
        place(mesh, rotate(by, x), rotate(by, y), rotate(by, z), add(rotate(by, sub(offset, pivot)), pivot));
      });
    } else if (part.on === "grip") { // a bar that the hands hold rigidly, turning with them: an EZ bar rolls with the wrists
      const frame = ({ hand }) => { // the hand's own axes: along the bar, out of the palm, and across
        const along = unit(hand.bar), out = unit(sub(hand.palm, scale(along, dot(hand.palm, along))));
        return [along, out, cross(along, out)];
      };
      movers.push((_, pose, rest) => {
        const [was, now] = [frame(rest), frame(pose)];
        const carry = (v) => add(add(scale(now[0], dot(v, was[0])), scale(now[1], dot(v, was[1]))), scale(now[2], dot(v, was[2])));
        place(mesh, carry(x), carry(y), carry(z), add(pose.hand.at, carry(sub(offset, rest.hand.at))));
      });
    } else if (part.on === "feet") { // moves with the feet (the sled of a leg press)
      // `mirror: true`: it follows the foot on the other side (x < 0), which moves the other way (hip abduction pads)
      // `toes: { shift, axis }`: the part is pushed by the ball of the foot along `axis`, not by the ankle alone (a calf press)
      const ball = (pitch, axis) => { const a = (pitch * Math.PI) / 180, [s, c] = [Math.sin(a), Math.cos(a)]; return 0.12 * (-s * axis[1] + c * axis[2]) - 0.075 * (c * axis[1] + s * axis[2]); };
      movers.push((_, pose, rest) => {
        const [dx, dy, dz] = sub(pose.foot.at, rest.foot.at), axis = part.toes?.axis ?? [0, 0, 0];
        const push = part.toes ? part.toes.shift + ball(pose.foot.pitch, axis) - ball(rest.foot.pitch, axis) : 0;
        place(mesh, x, y, z, add(offset, [part.mirror ? -dx : dx, dy + push * axis[1], dz + push * axis[2]]));
      });
    } else if (part.on === "stack") {
      const { from, held, over } = demo.equipment.find(({ shape }) => shape === "cable");
      const drawn = over !== undefined ? (_, bones) => length(sub(onHead(bones.head, over), from)) : held ? (_, bones) => length(sub(heldAt(bones), from)) : ({ hand }) => length(sub([0, hand.at[1], hand.at[2]], from));
      const start = drawn(demo.rest, solvePose(demo.rest).bones);
      movers.push((bones, pose) => place(mesh, x, y, z, add(offset, [0, Math.max(0, drawn(pose, bones) - start), 0])));
    } else if (part.on === "hand") {
      const other = make();
      // `only: "l"` or "r": in one hand alone (the x > 0 or the x < 0 side; the pose's `other` is the x < 0 hand)
      if (part.only === "l") other.visible = false;
      if (part.only === "r") mesh.visible = false;
      movers.push((bones, pose) => [[mesh, 1, pose.hand], [other, -1, pose.other?.hand ?? pose.hand]].forEach(([one, side, hand]) => {
        const flip = ([a, b, c]) => [a * side, b, c], { at, bar } = gripOf(bones, hand, side, part.still !== true);
        // Across what is held, as near to upward as it goes; what stands exactly upright has no "upward" across it, so forward then.
        const aim = Math.abs(bar[1]) > 0.999999 ? [0, 0, 1] : [0, 1, 0], up = unit(sub(aim, scale(bar, dot(aim, bar))));
        const where = add(add(at, scale(bar, offset[0])), part.shift === undefined ? [0, 0, 0] : flip(part.shift));
        // `across: true`: the long axis runs across the hand, from the thumb side to the palm side, instead of along what it holds (a plate hanging by its rim)
        if (part.across) place(one, cross(bar, up), up, scale(bar, -1), where);
        else place(one, bar, up, cross(bar, up), where);
      }));
      if (part.rope) addRopeStrands(part);
    } else if (part.shape === "cable") {
      // `side`: 1 or -1 for a cable or rod to one hand (x > 0 or x < 0) instead of the middle of both; `start`: where it starts,
      // from that hand, in place of the fixed `from`; `offset`: where it ends, from that hand. `held`: to what both hands hold together.
      movers.push((bones, pose) => {
        if (part.on === "chest" || part.on === "head" || part.on === "pelvis") { // a band or chain from a fixed point (`from`) to a point on the ribcage or the head (`offset`, placed at rest)
          const bone = bones[part.on], to = part.on === "head" ? onHead(bone, part.offset) : add(rotate(bone.turn, sub(part.offset, bone.from)), bone.to), line = sub(part.from, to);
          const way = unit(line), side = unit(cross(way, Math.abs(way[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
          return place(mesh, scale(way, length(line)), side, cross(way, side), add(to, scale(line, 0.5)));
        }
        const hand = part.by === "foot" ? (part.side === -1 ? pose.other?.foot ?? pose.foot : pose.foot) : part.side === -1 ? pose.other?.hand ?? pose.hand : pose.hand; // `by: "foot"`: a band that ends at a foot
        const held = part.over !== undefined ? onHead(bones.head, part.over) : part.held || (hand.frame !== undefined && part.side === undefined) ? heldAt(bones) : part.side === undefined ? [0, hand.at[1], hand.at[2]] : hand.frame !== undefined ? gripOf(bones, hand, part.side).at : [part.side * hand.at[0], hand.at[1], hand.at[2]];
        const from = part.from === "foot" ? pose.foot.at : part.from; // `from: "foot"`: a belt that starts at the foot
        const to = add(held, part.offset ?? [0, 0, 0]), start = part.start === undefined ? from : add(held, part.start);
        const line = sub(start, to), way = unit(line), side = unit(cross(way, Math.abs(way[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
        place(mesh, scale(way, length(line)), side, cross(way, side), add(to, scale(line, 0.5)));
      });
    } else movers.push((_, { hand }) => place(mesh, x, y, z, add([0, hand.at[1], hand.at[2]], offset)));
  }

  // ---- the view ----
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50);
  const tanHalf = Math.tan(FOV / 2 * DEG);
  const view = { yaw: 0, tilt: 0, zoom: 1, x: 0, y: 0 };
  let demo = null, ground = GROUND, sway = 0, seconds = 0, playing = false, loose = 0, stageW = 1, stageH = 1, container = null, onLost = () => {}, onView = () => {}, onTime = () => {};
  const lift = new THREE.Matrix4();
  function applyView() {
    const { centre, width, height } = demo.view;
    world.rotation.y = view.yaw;
    const middle = rotate([0, Math.sin(view.yaw / 2), 0, Math.cos(view.yaw / 2)], centre);
    const away = Math.max(height / 2 / tanHalf, width / 2 / (tanHalf * stageW / stageH)) + 0.5;
    camera.position.set(middle[0], middle[1] + Math.sin(view.tilt) * away, middle[2] + Math.cos(view.tilt) * away);
    camera.lookAt(...middle);
    Object.assign(camera, { aspect: stageW / stageH, near: Math.max(0.05, away - 2.6), far: away + 2.6 });
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    camera.projectionMatrix.premultiply(lift.set(view.zoom, 0, 0, view.x, 0, view.zoom, 0, view.y, 0, 0, 1, 0, 0, 0, 0, 1));
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  const share = () => (seconds / demoSeconds(demo)) % 1; // of the repetition, 0 to 1
  let scheduled = false, last = null, lost = false, missed = 0, inHand = {};
  const live = () => demo !== null && !lost && canvas.isConnected && canvas.ownerDocument.visibilityState !== "hidden";
  function wake() {
    if (scheduled || !live()) return;
    scheduled = true;
    requestAnimationFrame((t) => {
      scheduled = false;
      if (!live()) { last = null; return; }
      const passed = last === null ? 0 : Math.min(100, t - last) / 1000;
      if (playing) seconds += passed;
      // Stopped, the body settles out of its wandering, so that the same moment always shows the same pose.
      loose = Math.max(0, Math.min(1, loose + (playing ? passed : -passed) / SETTLE));
      if (sway !== 0 && playing) view.yaw = demo.view.yaw * DEG + sway * Math.sin(seconds / demoSeconds(demo) * Math.PI);
      const moving = playing || loose > 0;
      last = moving ? t : null;
      render();
      if (playing) onTime(share());
      if (moving) wake();
    });
  }
  function render() {
    const pose = demoPoseAt(demo, seconds, loose), solved = solvePose(pose);
    missed = solved.missed;
    shared.overhead.value = overheadOf(solved);
    for (const move of movers) move(solved.bones, pose, demo.rest);
    inHand = closeOn(solved.bones, { l: pose.grip ?? 1, r: pose.other?.grip ?? pose.grip ?? 1 }, holdsOf(solved.bones));
    writeBones(solved, shared.bones.value);
    // The floor's shadow, from above, with the figure not turned: the floor turns with it.
    world.rotation.y = 0;
    floor.visible = false;
    shared.flat.value = 1;
    renderer.setRenderTarget(shadowTarget);
    renderer.setClearColor(0x000000, 1);
    renderer.render(scene, above);
    renderer.setRenderTarget(null);
    shared.flat.value = 0;
    floor.visible = true;
    renderer.setClearColor(ground, 1);
    applyView();
    renderer.render(scene, camera);
  }

  const resize = () => {
    if (container === null) return;
    const { width, height } = container.getBoundingClientRect();
    if (width < 1 || height < 1) return;
    [stageW, stageH] = [width, height];
    renderer.setSize(width, height, false);
    wake();
  };
  const observer = new ResizeObserver(resize);

  // ---- fingers: as in the Body tab ----
  const pointers = new Map();
  let press = null, spread = null;
  const fingers = () => {
    const [a, b] = [...pointers.values()], box = canvas.getBoundingClientRect();
    return { apart: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), x: ((a.x + b.x) / 2 - box.left) / box.width * 2 - 1, y: 1 - ((a.y + b.y) / 2 - box.top) / box.height * 2 };
  };
  const start = () => {
    spread = null;
    press = null;
    if (pointers.size === 1) { const [[id, p]] = pointers; press = { id, ...p, yaw: view.yaw, tilt: view.tilt }; }
    if (pointers.size > 1) { const f = fingers(); spread = { apart: f.apart, zoom: view.zoom, x: (f.x - view.x) / view.zoom, y: (f.y - view.y) / view.zoom }; }
  };
  const changed = () => { onView(); wake(); };
  canvas.addEventListener("pointerdown", (event) => {
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    try { canvas.setPointerCapture(event.pointerId); } catch { /* a synthetic test pointer cannot be captured */ }
    start();
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (spread !== null) {
      const f = fingers();
      view.zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, spread.zoom * f.apart / spread.apart));
      const room = Math.abs(view.zoom - 1); // closer: the picture never leaves an empty edge; further away: it stays whole
      view.x = Math.max(-room, Math.min(room, f.x - spread.x * view.zoom));
      view.y = Math.max(-room, Math.min(room, f.y - spread.y * view.zoom));
    } else if (press !== null) {
      const [dx, dy] = [event.clientX - press.x, event.clientY - press.y];
      view.yaw = press.yaw + dx * DRAG_RADIANS_PER_PX;
      view.tilt = Math.max(TILT_MIN, Math.min(TILT_MAX, press.tilt + Math.sign(dy) * Math.max(0, Math.abs(dy) - TILT_DEAD * Math.abs(dx)) * DRAG_TILT_PER_PX));
    }
    changed();
  });
  for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, (event) => { if (pointers.delete(event.pointerId)) start(); });
  canvas.addEventListener("touchmove", (event) => event.preventDefault(), { passive: false });
  canvas.addEventListener("gesturestart", (event) => event.preventDefault());

  canvas.addEventListener("webglcontextlost", (event) => { event.preventDefault(); lost = true; onLost(); });
  canvas.addEventListener("webglcontextrestored", () => { lost = false; wake(); });
  document.addEventListener("visibilitychange", wake);

  const resetView = () => { Object.assign(view, { yaw: demo.view.yaw * DEG, tilt: demo.view.tilt * DEG, zoom: 1, x: 0, y: 0 }); changed(); };
  return {
    canvas,
    // Shows a demo in `stage`. primary and secondary are app muscle ids; onView is called when the person moves the view,
    // onTime with how far the repetition is (0 to 1) while it plays. ground: another colour behind the figure; sway: the
    // degrees it turns to each side by itself, once over two repetitions (the first screen, welcome-view.js).
    show(stage, next, { label, primary, secondary, play, onLost: lostHandler, onView: viewHandler, onTime: timeHandler, ground: behind = GROUND, sway: turning = 0 }) {
      for (const mesh of [...things.children]) { things.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); }
      movers = [];
      strapped = { l: false, r: false };
      [demo, seconds, last, playing, loose] = [next, 0, null, play, 0];
      [ground, sway] = [behind, turning * DEG];
      [onLost, onView, onTime] = [lostHandler ?? (() => {}), () => {}, timeHandler ?? (() => {})];
      pointers.clear();
      demo.equipment.forEach(addThing);
      for (const { id, mesh: { material } } of muscles) {
        material.uniforms.works.value = primary.includes(id) ? 1 : 0;
        material.uniforms.helps.value = secondary.includes(id) ? 1 : 0;
      }
      canvas.setAttribute("aria-label", label);
      observer.disconnect();
      container = stage;
      stage.prepend(canvas);
      observer.observe(stage);
      resetView();
      onView = viewHandler ?? (() => {});
      resize();
    },
    resetView,
    setPlaying(on) { playing = on; wake(); },
    // Stops at `to` (0 to 1) of the repetition.
    seek(to) {
      const total = demoSeconds(demo);
      playing = false;
      seconds = (Math.floor(seconds / total) + Math.max(0, Math.min(0.9999, to))) * total; // the end is not yet the next start
      wake();
    },
    // For the tests and for looking at one moment: stops at `at` (0 to 1) of a repetition and draws it now. Returns how far a hand or foot is from its place, and what each hand holds.
    drawAt(at, change = {}) {
      [playing, loose] = [false, 0];
      seconds = at * demoSeconds(demo);
      Object.assign(view, change);
      render();
      return { missed, inHand };
    },
  };
}
