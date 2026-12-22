// Builds the 3D body the Body tab draws (src/ui/body-3d.js) from the Apogee Alloy release: the model as a GLB written
// out as a base64 module (assets/body/body-alloy-glb.js), the lighting lookup lighting.png as a base64 module
// (assets/body/body-alloy-lighting.js, its bytes unchanged), and the release's LICENSE beside them
// (assets/body/body-alloy-LICENSE.txt). The app loads both modules with import(), so it never needs fetch (the page's
// content security policy has connect-src 'none') and the service worker list finds them. Dev tool only: nothing here
// is loaded by the app. It makes no network call and runs nothing from the release.
//
// Usage: node tools/build-body-model.mjs --source alloy <folder unzipped from Apogee-Alloy-Borders.zip plus lighting.png, kept OUTSIDE the repo>
// Each input must match the size and SHA-256 in tools/body-model-map.json (alloySource). Needs the devDependencies
// (npm install). The same input always gives the same bytes; the GLB and the PNG themselves are not kept in the repo.
//
// Steps: one node per app muscle id plus ctx_* context meshes, already finished (2 tall on y = 0, +Y up, +Z front, all
// node transforms the identity). The build shortens the neck (tools/neck-trim.mjs: positions and normals above the
// collarbones), copies everything else, the indices (in their order) and the _AO, _FADE and _SEAM attributes exactly as
// supplied, writes them as separate (not interleaved) buffers, reads the result back to
// prove every array is unchanged, and prints checks. It stops when the node names do not match the app ids, a node is
// not one indexed triangle list with normals and the three attributes, or any check fails.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { Vector3 } from "three";
import { Document, NodeIO, VertexLayout } from "@gltf-transform/core";
import { trimNeck } from "./neck-trim.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "assets", "body");
const OUT = path.join(OUT_DIR, "body-alloy-glb.js");
const OUT_LIGHTING = path.join(OUT_DIR, "body-alloy-lighting.js");
const OUT_LICENSE = path.join(OUT_DIR, "body-alloy-LICENSE.txt");
const map = JSON.parse(fs.readFileSync(path.join(ROOT, "tools", "body-model-map.json"), "utf8"));
const MAX_BYTES = 3.2 * 1024 * 1024;
const CREDIT = "Apogee Alloy, modified from Z-Anatomy (LluisV and contributors), derived from BodyParts3D (DBCLS, CC BY-SA 2.1 JP). CC BY-SA 4.0";
const sha256 = (bytes) => crypto.createHash("sha256").update(bytes).digest("hex");

if (process.argv[2] !== "--source" || process.argv[3] !== "alloy" || !process.argv[4]) {
  throw new Error("usage: node tools/build-body-model.mjs --source alloy <unzipped release folder>");
}
const folder = path.resolve(process.argv[4]);
if (!path.relative(ROOT, folder).startsWith("..")) throw new Error("keep the source files outside the repository");
const pin = map.alloySource;
const pinned = ({ file, size, sha256: expected }) => {
  const bytes = fs.readFileSync(path.join(folder, file));
  if (bytes.length !== size || sha256(bytes) !== expected) throw new Error(`${file} is not the pinned file (size ${bytes.length}, sha256 ${sha256(bytes)})`);
  return bytes;
};
const bytes = pinned(pin.glb);
const lighting = pinned(pin.lighting);
const license = pinned(pin.license);

const source = await new NodeIO().readBinary(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength));
const nodes = source.getRoot().listNodes().filter((node) => node.getMesh() !== null);
const ids = map.muscles;
const names = nodes.map((node) => node.getName());
const check = { missing: ids.filter((id) => !names.includes(id)), extra: names.filter((name) => !ids.includes(name) && !name.startsWith("ctx_")),
  duplicate: names.filter((name, i) => names.indexOf(name) !== i), context: names.filter((name) => name.startsWith("ctx_")) };
if (check.missing.length || check.extra.length || check.duplicate.length) throw new Error(`node names do not map: ${JSON.stringify(check)}`);

const ATTRIBUTES = ["POSITION", "NORMAL", ...pin.attributes];
const document = new Document();
document.getRoot().getAsset().copyright = `${CREDIT} https://creativecommons.org/licenses/by-sa/4.0/`;
const buffer = document.createBuffer();
const scene = document.createScene("body");
const objects = {};
const supplied = {}; // name -> { attribute: array, indices }, to compare with the written file
for (const node of nodes) {
  const name = node.getName();
  const primitives = node.getMesh().listPrimitives();
  if (primitives.length !== 1 || primitives[0].getMode() !== 4 || primitives[0].getIndices() === null) throw new Error(`${name}: expected one indexed triangle primitive`);
  // The positions and normals are kept as they are, so every node transform must be the identity.
  if (node.getWorldMatrix().some((value, i) => value !== (i % 5 === 0 ? 1 : 0))) throw new Error(`${name}: the node transform is not the identity`);
  const primitive = document.createPrimitive();
  supplied[name] = {};
  for (const attribute of ATTRIBUTES) {
    const accessor = primitives[0].getAttribute(attribute);
    if (accessor === null || !(accessor.getArray() instanceof Float32Array)) throw new Error(`${name}: no float ${attribute} attribute`);
    if (attribute.startsWith("_") && (accessor.getType() !== "SCALAR" || accessor.getNormalized())) throw new Error(`${name}: ${attribute} is not a plain float SCALAR`);
    const array = accessor.getArray().slice();
    supplied[name][attribute] = array;
    primitive.setAttribute(attribute, document.createAccessor().setType(accessor.getType()).setArray(array).setBuffer(buffer));
  }
  const [position, normal] = trimNeck(supplied[name].POSITION, supplied[name].NORMAL);
  for (const [attribute, array] of [["POSITION", position], ["NORMAL", normal]]) {
    supplied[name][attribute] = array;
    primitive.getAttribute(attribute).setArray(array);
  }
  const index = primitives[0].getIndices().getArray();
  if (!(index instanceof Uint16Array)) throw new Error(`${name}: indices are not uint16`);
  supplied[name].indices = index.slice();
  primitive.setIndices(document.createAccessor().setType("SCALAR").setArray(index.slice()).setBuffer(buffer));
  const expectedPieces = name.startsWith("ctx_") ? null : pin.midline.includes(name) ? 1 : 2;
  objects[name] = { ...meshChecks(supplied[name].POSITION, index), expectedPieces };
  scene.addChild(document.createNode(name).setMesh(document.createMesh(name).addPrimitive(primitive)));
}

// Separate attribute buffers: the app's reader refuses interleaved data.
const glb = await new NodeIO().setVertexLayout(VertexLayout.SEPARATE).writeBinary(document);
if (glb.byteLength > MAX_BYTES) throw new Error(`GLB is ${glb.byteLength} bytes, over ${MAX_BYTES}`);

// Read the written GLB back: every array must be exactly the supplied one (after the neck), in the same order.
const written = await new NodeIO().readBinary(glb);
let compared = 0;
for (const node of written.getRoot().listNodes()) {
  const primitive = node.getMesh().listPrimitives()[0];
  const want = supplied[node.getName()];
  const same = (a, b) => a.constructor === b.constructor && a.length === b.length && Buffer.from(a.buffer, a.byteOffset, a.byteLength).equals(Buffer.from(b.buffer, b.byteOffset, b.byteLength));
  for (const attribute of ATTRIBUTES) if (!same(primitive.getAttribute(attribute).getArray(), want[attribute])) throw new Error(`${node.getName()}: ${attribute} changed`);
  if (!same(primitive.getIndices().getArray(), want.indices)) throw new Error(`${node.getName()}: indices changed`);
  compared++;
}
if (compared !== nodes.length) throw new Error("the written GLB does not have every node");

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT, "// Generated by tools/build-body-model.mjs --source alloy from body.glb, changed: the neck is shorter (tools/neck-trim.mjs); do not edit.\n"
  + `// ${CREDIT}.\n`
  + `export const BODY_GLB_BASE64 = "${Buffer.from(glb).toString("base64")}";\n`);
fs.writeFileSync(OUT_LIGHTING, "// Generated by tools/build-body-model.mjs --source alloy: lighting.png, its bytes unchanged; do not edit.\n"
  + `// ${CREDIT}.\n`
  + `export const LIGHTING_PNG_BASE64 = "${lighting.toString("base64")}";\n`);
fs.writeFileSync(OUT_LICENSE, license);

// Each mesh is an open panel; only the assembled body is closed, so the closed and volume checks are on the whole body.
const whole = bodyChecks(Object.values(supplied));
const failing = Object.entries(objects).filter(([, o]) => o.expectedPieces !== null && o.pieces.length !== o.expectedPieces).map(([name]) => name);
if (whole.unpairedEdges > 0 || whole.volume <= 0) failing.push("body");
const muscles = Object.entries(objects).filter(([name]) => !name.startsWith("ctx_")).map(([, o]) => o);
const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
for (const { POSITION } of Object.values(supplied)) {
  for (let i = 0; i < POSITION.length; i++) {
    bounds.min[i % 3] = Math.min(bounds.min[i % 3], POSITION[i]);
    bounds.max[i % 3] = Math.max(bounds.max[i % 3], POSITION[i]);
  }
}
console.log(JSON.stringify({
  out: [OUT, OUT_LIGHTING, OUT_LICENSE].map((file) => path.relative(ROOT, file).replaceAll("\\", "/")),
  glbBytes: glb.byteLength, glbSha256: sha256(glb),
  outSha256: sha256(fs.readFileSync(OUT)), lightingOutSha256: sha256(fs.readFileSync(OUT_LIGHTING)),
  meshes: nodes.length, appIds: ids.length, context: check.context.length, failing, arraysUnchanged: compared,
  pieces: Object.values(objects).reduce((sum, o) => sum + o.pieces.length, 0),
  triangles: Object.values(objects).reduce((sum, o) => sum + o.triangles, 0),
  body: whole,
  smallestMusclePiece: Math.min(...muscles.flatMap((o) => o.pieces)),
  bilateral: muscles.filter((o) => o.expectedPieces === 2 && o.pieces.length === 2).length,
  midline: muscles.filter((o) => o.expectedPieces === 1 && o.pieces.length === 1).length,
  bounds,
}, null, 1));
if (failing.length > 0) process.exitCode = 1;

// Connected pieces of one mesh (triangles joined by a shared edge), on vertices matched by exact position so split
// vertices do not count as cracks.
function meshChecks(positions, index) {
  const vertexKey = new Map();
  const weldedId = (i) => {
    const key = `${positions[i * 3]},${positions[i * 3 + 1]},${positions[i * 3 + 2]}`;
    if (!vertexKey.has(key)) vertexKey.set(key, vertexKey.size);
    return vertexKey.get(key);
  };
  const triangles = index.length / 3;
  const parent = Array.from({ length: triangles }, (_, i) => i);
  const find = (i) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  const edges = new Map(); // edge key -> first triangle
  for (let t = 0; t < triangles; t++) {
    const w = [0, 1, 2].map((k) => weldedId(index[t * 3 + k]));
    for (const [p, q] of [[w[0], w[1]], [w[1], w[2]], [w[2], w[0]]]) {
      const key = p < q ? `${p},${q}` : `${q},${p}`;
      if (!edges.has(key)) edges.set(key, t);
      else parent[find(t)] = find(edges.get(key));
    }
  }
  const sizes = new Map(); // piece root -> triangles
  for (let t = 0; t < triangles; t++) sizes.set(find(t), (sizes.get(find(t)) ?? 0) + 1);
  return { triangles, pieces: [...sizes.values()].sort((x, y) => y - x) };
}

// The assembled body, every mesh welded by exact position: closed if every edge is used exactly twice, once in each
// direction; and its signed volume must be positive (faces outward).
function bodyChecks(meshes) {
  const ids = new Map();
  const directed = new Map(); // "p,q" -> uses of the edge from p to q
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  let volume = 0, triangles = 0;
  for (const { POSITION: positions, indices: index } of meshes) {
    const id = (i) => {
      const key = `${positions[i * 3]},${positions[i * 3 + 1]},${positions[i * 3 + 2]}`;
      if (!ids.has(key)) ids.set(key, ids.size);
      return ids.get(key);
    };
    for (let t = 0; t < index.length / 3; t++, triangles++) {
      a.fromArray(positions, index[t * 3] * 3); b.fromArray(positions, index[t * 3 + 1] * 3); c.fromArray(positions, index[t * 3 + 2] * 3);
      volume += a.dot(b.cross(c)) / 6;
      const w = [0, 1, 2].map((k) => id(index[t * 3 + k]));
      for (const [p, q] of [[w[0], w[1]], [w[1], w[2]], [w[2], w[0]]]) directed.set(`${p},${q}`, (directed.get(`${p},${q}`) ?? 0) + 1);
    }
  }
  let unpairedEdges = 0;
  for (const [key, uses] of directed) {
    const [p, q] = key.split(",");
    if (uses !== 1 || directed.get(`${q},${p}`) !== 1) unpairedEdges++;
  }
  return { positions: ids.size, edges: directed.size / 2, triangles, unpairedEdges, volume: Number(volume.toPrecision(4)) };
}
