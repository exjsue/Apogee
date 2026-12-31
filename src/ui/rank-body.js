// The body on the rank-up screen, and the surface of the Body tab's figure (body-3d.js): one satin surface (assets/body/rank-body.js, CC BY-SA 4.0, see rank-body-LICENSE.txt there)
// drawn with the vendored part of three.js. Every point knows its distance to every muscle, so any set of muscles can light
// up without a cut line. It is drawn only when asked: one drawing takes most of a frame on a phone.

import { fromBase64 } from "./body-3d.js";

// With MANY defined (the Body tab) every muscle has its own colour and strength, by its place in the model's list: `pair` holds
// the two muscles that can own a triangle, `inside2` how far inside each of them a point is, `beside` how far inside the open one.
export const VERT = `attribute float ao; attribute float lit; attribute float fade; varying float vFade; attribute vec3 fib; varying vec3 vFib;
#ifdef MANY
attribute vec2 inside2; attribute vec2 pair; attribute float beside; varying vec2 vInside; flat varying vec2 vPair; varying float vBeside;
#endif
 varying vec3 vN; varying vec3 vP; varying float vAo; varying float vLit; varying vec3 vM;
void main(){
#ifdef MANY
  vInside = inside2; vPair = pair; vBeside = beside;
#endif
  vM = position; vN = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position,1.0); vP = p.xyz; vAo = ao; vLit = lit; vFade = fade; vFib = fib; gl_Position = projectionMatrix * p; }`;
export const FRAG = `
#ifdef MANY
uniform vec3 tints[MANY]; uniform vec3 deeps[MANY]; uniform float power[MANY]; uniform vec3 plain[2]; uniform vec3 lampTint; uniform vec3 lampDeep;
uniform float lampLight; uniform float idPass; uniform float spread; uniform float headFrom; varying vec2 vInside; flat varying vec2 vPair; varying float vBeside;
vec3 tint, deep;
#else
uniform vec3 tint; uniform vec3 deep;
#endif
uniform float matte; uniform float fibre; uniform float bloom; uniform float light;
uniform vec3 lamp[2]; varying vec3 vN; varying vec3 vP; varying float vAo; varying float vLit; varying float vFade; varying vec3 vM; varying vec3 vFib;
float hash(vec3 p){ p = fract(p*0.3183+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f); return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float sat(float x){ return clamp(x,0.0,1.0); }
float slab(vec2 p, vec2 c, vec2 h, float e){ vec2 d = abs(p-c)-h; return (1.0-smoothstep(-e,e,d.x))*(1.0-smoothstep(-e,e,d.y)); }
vec3 film(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }
// the studio: a large window high on the left, a tall cool strip on the right, a thin one overhead, darkness between
vec3 env(vec3 d, float e){
  vec3 c = vec3(0.012,0.014,0.018) + vec3(0.05,0.055,0.065)*smoothstep(-0.2,1.0,d.y);
  vec2 a = vec2(atan(d.x, d.z + 1e-4), asin(clamp(d.y,-1.0,1.0)));
  c += vec3(1.0,0.98,0.95)*4.6*slab(a, vec2(-0.95,0.62), vec2(0.24,0.32), e*1.6)*(0.25+0.75*smoothstep(0.25,0.95,a.y));
  c += mix(vec3(0.8),tint,0.7)*1.15*slab(a, vec2(1.55,0.10), vec2(0.16,0.8), e*8.0);
  c += vec3(0.9,0.95,1.0)*0.4*slab(a, vec2(-2.1,0.1), vec2(0.14,0.8), e*8.0);
  c += vec3(1.0)*0.9*slab(a, vec2(0.35,1.12), vec2(0.5,0.05), e*2.0);
  return c; }
float hash2(vec2 p){ p = fract(p*vec2(0.1031,0.1137)); p += dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*37.0); }
float n2(vec2 x){ vec2 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f); return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y); }
// long strands: narrow across the muscle, slow along it. Each size fades out before it is too small for the screen
float strands(vec2 q, float px){ q.x += 1.6*n2(q/vec2(14.0,60.0));
float s = 0.0;
  if (px > 0.6 && px < 6.0) s += (n2(q/vec2(8.0,120.0)+3.0)-0.5)*2.6*smoothstep(0.6,1.5,px)*(1.0-smoothstep(3.2,6.0,px));
  if (px < 1.6) s += (n2(q/vec2(3.0,70.0))-0.5)*1.5*(1.0-smoothstep(0.7,1.6,px));
  if (px < 0.6) s += (n2(q/vec2(1.25,34.0)+7.0)-0.5)*0.55*(1.0-smoothstep(0.25,0.6,px));
  return s; }
void main(){
#ifdef MANY
  bool first = vInside.x >= vInside.y; float g = first ? vInside.x : vInside.y; int own = int((first ? vPair.x : vPair.y) + 0.5);
  if (idPass > 0.5) { gl_FragColor = vec4((g > 0.0 && own < MANY - 1 ? float(own + 1) : vM.y > headFrom ? float(MANY + 1) : float(MANY)) / 255.0, 0.0, 0.0, 1.0); return; }
  float on = power[own], by = vBeside, glow = lampLight, lampOn = lampLight, coloured = smoothstep(0.0, 1.0, sat((spread - 0.74*(1.0 - smoothstep(0.0, 20.0, g)))/0.26));
  tint = mix(lampTint, mix(plain[0], tints[own], coloured), on); deep = mix(plain[1], deeps[own], coloured);
#else
  float g = vLit, on = light*vFade, by = vLit, glow = on, lampOn = light; vec3 lampTint = tint, lampDeep = deep;
#endif
  vec3 n0 = normalize(vN), v = normalize(-vP);
#ifndef MANY
  if (bloom > 0.5) { float k = pow(sat(dot(n0,v)),1.3); gl_FragColor = vec4(tint*smoothstep(-1.0,1.6,vLit)*light*vFade*(0.10+0.30*smoothstep(0.0,24.0,vLit)*k)*(1.0-sat(3.2*vAo)), 1.0);
  #include <colorspace_fragment>
    return; }
#endif
  float px = length(fwidth(vM))*878.0;                     // mm covered by one pixel
  float h = strands(vFib.xy,max(px,fwidth(vFib.x)))*vFib.z*fibre;              // height of the fibres, mm
  vec3 dx = dFdx(vP)*878.0, dy = dFdy(vP)*878.0, r1 = cross(dy,n0), r2 = cross(n0,dx); float det = dot(dx,r1);
  vec3 grad = sign(det)*(dFdx(h)*r1 + dFdy(h)*r2);
  vec3 n = normalize(n0 - 0.34*grad/max(abs(det),1e-6)*smoothstep(0.05,0.35,dot(n0,v)));
  vec3 r = reflect(-v,n); float nv = sat(dot(n0,v));
  float F = 0.045 + 0.55*pow(1.0-nv,5.0), groove = 1.0 - sat(3.2*vAo), valley = sat(0.5-h);
  float inside = smoothstep(-1.0,1.6,g)*on;
  float key = sat((dot(n,normalize(vec3(-0.66,0.58,0.48)))+0.12)/1.12), fill = sat(dot(n,normalize(vec3(0.85,0.10,0.35))));
  float up = 0.5+0.5*n.y, shade = mix(0.18,1.0,groove);
  float gloss = 1.0-matte;
  vec3 sheen = env(r,mix(0.20,0.45,matte))*F*mix(0.75,0.06,matte)*shade;
  vec3 dif = vec3(1.0,0.98,0.95)*key*key*mix(1.25,1.7,matte) + mix(vec3(0.8),tint,0.6)*fill*fill*0.30 + 0.24*up;
  vec3 skin = vec3(0.026,0.028,0.034)*mix(1.0,1.4,matte)*dif*shade*(1.0-0.35*(valley-0.5)) + sheen;
  skin += mix(vec3(0.75,0.85,1.0),tint,0.45)*pow(1.0-nv,3.0)*(0.35+0.65*up)*0.13*groove;   // a soft edge light, so the shape reads against the dark
  float grain = px < 0.72 ? (noise(vM*1100.0)-0.5)*(1.0-smoothstep(0.35,0.9,px*1.25)) : 0.0; skin *= 1.0 + 0.22*grain;
  // light leaving the lit muscle: through the groove beside it, and as a lamp on whatever faces it
  float near = pow(smoothstep(-9.0,0.5,by),2.2)*(1.0-inside)*glow;
  vec3 spill = lampTint*near*0.06;
  for (int i=0;i<2;i++){ vec3 to = lamp[i]-vP; float d2 = dot(to,to); float wrap = sat((dot(n,to)/sqrt(d2)+0.40)/1.40);
    spill += (lampTint*0.7+lampDeep*0.3)*wrap*lampOn*0.0016/(0.010+d2*1.6)*groove*1.7; }
  // the same satin, coloured, with a light under the fibres: strongest in the belly, showing most between the strands
  float belly = smoothstep(0.0,24.0,g), face = pow(nv,1.3);
  // deep blue that takes the light the way the satin around it does: dark where the muscle turns away or meets its neighbour
  float round = mix(0.42,1.0,smoothstep(0.0,20.0,g)), bright = dot(dif,vec3(0.333));
  vec3 body = mix(deep,tint,0.04+0.24*smoothstep(0.5,1.5,bright))*dif*mix(0.40,1.0,smoothstep(0.15,1.15,bright))*mix(0.33,0.40,matte)*shade*round*(1.0-0.5*(valley-0.5));
  vec3 under = (deep*0.05 + mix(deep,tint,0.3)*0.06*belly*face*face)*(0.75+0.9*(valley-0.5))*mix(0.45,1.0,groove);
  vec3 lit = (body + under)*mix(0.34,0.98,smoothstep(-0.6,0.6,n.y))*(1.0+0.12*grain) + sheen*mix(vec3(1.0),tint,0.25)*1.1;
  float crease = 1.0 - 0.5*exp(-g*g/0.8)*on;
  vec3 c = mix(skin+spill, lit, inside)*crease;
  gl_FragColor = vec4(film(c*1.45), 1.0);
  #include <colorspace_fragment>
}`;

export const FAR = Math.exp(-18 / 3);
export const linear = (hex) => hex.slice(1).match(/../g).map((part) => {
  const x = parseInt(part, 16) / 255;
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
});
const ease = (from, to, x) => {
  const t = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

// The model as typed arrays. The file is a length, a JSON head and whole numbers, which the head's factors scale.
export function unpack(raw) {
  const length = new DataView(raw).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, length)));
  const { verts, apps } = head;
  let at = 4 + length;
  const read = (Type, count) => {
    const part = new Type(raw, at, count);
    at += part.byteLength;
    return part;
  };
  const scaled = (part, by) => Float32Array.from(part, (x) => x * by);
  const index = read(Uint32Array, head.tris * 3);
  const position = scaled(read(Int16Array, verts * 3), head.sp);
  const normal = scaled(read(Int16Array, verts * 3), 1 / 32767);
  const along = read(Int16Array, verts * 2);
  const strong = read(Uint8Array, verts);
  const ao = scaled(read(Uint8Array, verts), 1 / 255);
  const far = read(Int8Array, verts * apps.length);
  const fibre = new Float32Array(verts * 3);
  const distance = new Float32Array(verts * apps.length); // to each muscle, in mm, by point
  for (let i = 0; i < verts; i += 1) {
    fibre.set([along[2 * i] * head.sf, along[2 * i + 1] * head.sf, strong[i] / 255], 3 * i);
    for (let j = 0; j < apps.length; j += 1) distance[i * apps.length + j] = far[j * verts + i] * head.sd;
  }
  return { verts, apps, index, position, normal, ao, fibre, distance };
}

// Two muscles have no hard edge between them: the lats fade into the lower back, the upper back fades across the spine into
// the trapezius. [muscle, into, how lit a point at (x, z) stays, whether both edges are softened]
const MELTS = [
  ["lats", "lower_back", (x, z) => ease(1.06, 1.20, z + 0.4 * x), true],
  ["upper_back", "traps", (x, z) => ease(1.17, 1.29, z) * (1 - ease(1.38, 1.45, z)), false],
];
const DIMMEST = 0.11; // how bright the deep colour of a lit muscle is at least
const TALL = 1.1377; // the model's units in one of the units of MELTS

// The model, read once for both figures. Rejects without an unzipper.
let model = null;
export function loadSatinModel() {
  model ??= (async () => {
    const [THREE, { RANK_BODY_BASE64 }] = await Promise.all([import("../../vendor/three-bundle.min.js"), import("../../assets/body/rank-body.js")]);
    const zipped = Uint8Array.fromBase64?.(RANK_BODY_BASE64) ?? fromBase64(RANK_BODY_BASE64);
    return { THREE, body: unpack(await new Response(new Blob([zipped]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()) };
  })();
  model.catch(() => { model = null; });
  return model;
}

// The one body, made on the first call. Rejects without WebGL or an unzipper; the screen then goes on without it.
let loading = null;
export function loadRankBody() {
  loading ??= loadSatinModel().then(({ THREE, body }) => createFigure(THREE, body));
  loading.catch(() => { loading = null; });
  return loading;
}

function createFigure(THREE, body) {
  const canvas = document.createElement("canvas");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); // throws without WebGL
  renderer.setClearColor(0, 0);
  canvas.addEventListener("webglcontextlost", () => { loading = null; }, { once: true });
  const count = body.apps.length;
  const { distance, position } = body;
  const geometry = new THREE.BufferGeometry();
  for (const [name, values, size] of [["position", position, 3], ["normal", body.normal, 3], ["ao", body.ao, 1], ["fib", body.fibre, 3]]) geometry.setAttribute(name, new THREE.BufferAttribute(values, size));
  const lit = new THREE.BufferAttribute(new Float32Array(body.verts), 1); // how far inside a lit muscle a point is
  const fade = new THREE.BufferAttribute(new Float32Array(body.verts).fill(1), 1);
  geometry.setAttribute("lit", lit);
  geometry.setAttribute("fade", fade);
  geometry.setIndex(new THREE.BufferAttribute(body.index, 1));
  const vector = () => new THREE.Vector3();
  const uniforms = {
    tint: { value: vector() }, deep: { value: vector() }, matte: { value: 0 }, fibre: { value: 1 }, bloom: { value: 0 }, light: { value: 1 }, lamp: { value: [vector(), vector()] },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, premultipliedAlpha: true });
  material.blending = 0; // none: it writes its own colours
  const mesh = new THREE.Mesh(geometry, material);
  const scene = new THREE.Scene();
  scene.add(mesh);
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
  const lamps = [vector(), vector()]; // the middle of what is lit, left and right
  let [width, height] = [1, 1];

  return {
    canvas,
    size(w, h, ratio) {
      if (w === width && h === height && ratio === renderer.getPixelRatio()) return;
      [width, height] = [w, h];
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    // Which muscles light up, in which two colours. It walks every point, so never in a frame.
    dress(muscles, [tint, deep]) {
      const bright = linear(tint);
      // The darkest reds would leave a muscle nearly black: they are brought up toward the lit colour.
      const seen = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const own = linear(deep);
      const up = Math.max(0, Math.min(1, (DIMMEST - seen(own)) / Math.max(0.01, seen(bright) - seen(own))));
      const dark = own.map((v, i) => v + (bright[i] - v) * up);
      uniforms.tint.value.fromArray(bright.map((v, i) => 0.6 * v + 0.4 * dark[i]));
      uniforms.deep.value.fromArray(dark);
      const melts = MELTS.filter(([from, into]) => muscles.includes(from) && !muscles.includes(into)).map(([from, into, stays, both]) => [body.apps.indexOf(from), body.apps.indexOf(into), stays, both]);
      const on = body.apps.map((name, j) => muscles.includes(name) || melts.some(([, into]) => into === j));
      const sums = [[0, 0, 0, 0], [0, 0, 0, 0]];
      for (let i = 0; i < body.verts; i += 1) {
        const to = (j) => distance[i * count + j];
        let inside = 60;
        let sum = 0;
        for (let j = 0; j < count; j += 1) {
          if (on[j]) inside = Math.min(inside, to(j));
          else sum += Math.max(0, Math.exp(-to(j) / 3) - FAR);
        }
        const outside = 1 - 3 * Math.log(sum + FAR); // a soft minimum rounds the corner where two neighbours meet
        for (const [from, into, , both] of melts) if (both) inside = Math.min(inside, (to(from) + to(into)) / 2 - 5); // no seam between the two
        fade.array[i] = 1;
        for (const [from, into, stays, both] of melts) {
          if (to(into) <= inside || (both && inside <= to(from) + 9 && Math.min(to(from), to(into)) <= inside + 9)) fade.array[i] = stays(Math.abs(position[3 * i]) / TALL, position[3 * i + 1] / TALL);
        }
        const deepness = Math.max(-60, Math.min(60, (outside - inside) / 1.4 - 1.5 * Math.max(0, inside - 8)));
        lit.array[i] = deepness;
        if (deepness <= 4) continue;
        const side = sums[position[3 * i] > 0 ? 1 : 0];
        for (let axis = 0; axis < 3; axis += 1) side[axis] += position[3 * i + axis];
        side[3] += 1;
      }
      lit.needsUpdate = fade.needsUpdate = true;
      sums.forEach(([x, y, z, n], i) => lamps[i].set(x / (n || 1), y / (n || 1), z / (n || 1)));
    },
    // yaw: degrees. at: the height on the body, in metres, that stands at `where` (0 top to 1 bottom) of the canvas. tall: the
    // metres in sight. light: 0 to 1, how lit the muscles are. glow: a 2D canvas for the light around them, or null.
    draw({ yaw, at, where, tall, light = 1 }, glow = null) {
      const turn = Math.PI / 180;
      mesh.rotation.y = yaw * turn;
      camera.position.set(0, at + (where - 0.5) * tall, tall / 2 / Math.tan(12 * turn));
      camera.updateMatrixWorld();
      mesh.updateMatrixWorld();
      lamps.forEach((lamp, i) => uniforms.lamp.value[i].copy(lamp).applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse));
      uniforms.light.value = light;
      if (glow !== null) { // blurred anyway: a quarter of the size is plenty
        const [w, h] = [Math.ceil(width / 4), Math.ceil(height / 4)];
        const [wide, high] = [w, h].map((side) => Math.floor(side * renderer.getPixelRatio()));
        const pen = glow.getContext("2d");
        if (glow.width !== w || glow.height !== h) Object.assign(glow, { width: w, height: h }); else pen.clearRect(0, 0, w, h);
        uniforms.bloom.value = 1;
        renderer.setViewport(0, 0, w, h);
        renderer.render(scene, camera);
        pen.drawImage(canvas, 0, canvas.height - high, wide, high, 0, 0, w, h);
        uniforms.bloom.value = 0;
        renderer.setViewport(0, 0, width, height);
      }
      renderer.render(scene, camera);
    },
  };
}
