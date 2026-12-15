// Builds vendor/three-bundle.min.js, the part of three.js the Body tab's 3D viewer (src/ui/body-3d.js) uses: the
// exports in EXPORTS below, tree-shaken and minified by esbuild, plus three's MIT licence beside it. Dev tool only; it
// makes no network call. The list is pinned, so a rebuild gives the shipped bytes (tests/guard.test.js pins their
// SHA-256); the build stops if the viewer uses a THREE.<Name> that is not in it. Adding one means a new bundle, a new
// pin and an owner-approved DECISIONS.md row. Usage: node tools/build-body-3d.mjs

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "vendor", "three-bundle.min.js");
const VIEWER = path.join(ROOT, "src", "ui", "body-3d.js");
const EXPORTS = ["Box3", "BufferAttribute", "BufferGeometry", "DoubleSide", "Group", "MathUtils", "Matrix4", "Mesh", "NearestFilter",
  "PerspectiveCamera", "PlaneGeometry", "Raycaster", "Scene", "ShaderMaterial", "Vector2", "Vector3", "WebGLRenderTarget", "WebGLRenderer"];

const three = JSON.parse(fs.readFileSync(path.join(ROOT, "node_modules", "three", "package.json"), "utf8"));
if (three.version !== "0.187.0") throw new Error(`expected three 0.187.0 (the vendored copy), found ${three.version}`);

const used = [...new Set([...fs.readFileSync(VIEWER, "utf8").matchAll(/\bTHREE\.([A-Za-z_$][\w$]*)/g)].map((match) => match[1]))].sort();
const missing = used.filter((name) => !EXPORTS.includes(name));
if (missing.length > 0) throw new Error(`src/ui/body-3d.js uses ${missing.join(", ")}, which the bundle does not export`);

await build({
  stdin: { contents: `export { ${EXPORTS.join(", ")} } from "three";`, resolveDir: ROOT, loader: "js" },
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2020",
  legalComments: "none",
  banner: { js: `/*! three.js ${three.version} (r${three.version.split(".")[1]}), MIT licence: see three-bundle.LICENSE.txt. Exports: ${EXPORTS.join(", ")} */` },
  outfile: OUT,
});
fs.copyFileSync(path.join(ROOT, "node_modules", "three", "LICENSE"), path.join(ROOT, "vendor", "three-bundle.LICENSE.txt"));
console.log(JSON.stringify({ out: path.relative(ROOT, OUT).replaceAll("\\", "/"), bytes: fs.statSync(OUT).size, exports: EXPORTS, usedByViewer: used }));
