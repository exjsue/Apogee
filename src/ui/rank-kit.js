// What the rank animations are drawn with: curves over time, matrices, small canvas shapes and the parts of an icon that move.
// An icon is 120 units wide, its middle at 60, 60. pen is a canvas in the same units over the icon (rank-light.js).
import { svgElement } from "./svg-icon.js";
export const el = (tag, attributes = {}) => svgElement(tag, attributes);
let made = 0;
export const uid = () => (made += 1);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  mix = (a, b, k) => a + (b - a) * k;
export const ss = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const outQ = (x) => 1 - (1 - clamp(x)) ** 4,
  inC = (x) => clamp(x) ** 3;
export const spring = (t, f = 2.2, z = 0.55) => {
  if (t <= 0) return 0;
  const w = 6.2832 * f,
    d = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + ((z * w) / d) * Math.sin(d * t));
};
export const hump = (t, a, b, c) => ss(0, a, t) * (1 - ss(b, c, t));
// reds glow like embers, not pink
export const ember = ([r, g, b]) => (r > 0.5 && b < 0.6 && b < r * 0.75 ? [r, g * 0.9, b * 0.4] : [r, g, b]);
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export const shapeOf = (n) => {
  const g = (k) => +n.getAttribute(k);
  if (n.tagName === "text") return { text: n.textContent, size: g("font-size"), y: g("y") };
  const p = new Path2D(n.tagName === "path" ? n.getAttribute("d") : undefined);
  if (n.tagName === "circle") p.arc(g("cx"), g("cy"), g("r"), 0, 7);
  if (n.tagName === "ellipse") p.ellipse(g("cx"), g("cy"), g("rx"), g("ry"), 0, 0, 7);
  const line = n.classList.contains("rank-line") || n.getAttribute("fill") === "none" ? 2.5 : 0;
  return { path: p, line };
};
export class Part {
  constructor(node) {
    this.node = node;
    const g = el("g");
    node.before(g);
    g.append(node);
    this.g = g;
    this.base = node.transform.baseVal.consolidate()?.matrix ?? new DOMMatrix();
    this.shape = shapeOf(node);
    this.m = new DOMMatrix();
  }
  set(m, o = 1) {
    this.m = m;
    this.g.setAttribute("transform", `matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`);
    this.g.setAttribute("opacity", o.toFixed(3));
    return this;
  }
  glow(w) {
    const b = this.base;
    return { ...this.shape, m: this.m.multiply(new DOMMatrix([b.a, b.b, b.c, b.d, b.e, b.f])), w };
  }
}
export const about = (x, y, { r = 0, s = 1, sx = s, sy = s, dx = 0, dy = 0 } = {}) =>
  new DOMMatrix()
    .translate(x + dx, y + dy)
    .rotate(r)
    .scale(sx, sy)
    .translate(-x, -y);
// A turning group with real motion blur: copies spread over the angle it covers in one frame.
export class Spinner {
  constructor(nodes, n = 8) {
    this.g = el("g");
    nodes[0].before(this.g);
    this.parts = nodes.map((x) => ({ shape: shapeOf(x), b: x.transform.baseVal.consolidate()?.matrix ?? new DOMMatrix() }));
    this.copies = Array.from({ length: n }, (_, j) => {
      const c = el("g");
      nodes.forEach((x) => c.append(j ? x.cloneNode(true) : x));
      this.g.prepend(c);
      return c;
    });
  }
  set(angle, sweep = 0, o = 1, s = 1) {
    this.angle = angle;
    this.s = s;
    sweep = clamp(Math.abs(sweep), 0, 80) * Math.sign(sweep);
    const n = this.copies.length,
      k = ss(2, 16, Math.abs(sweep));
    this.copies.forEach((c, j) => {
      c.setAttribute("transform", `translate(60 60) rotate(${(angle - (sweep * j) / n).toFixed(2)}) scale(${s}) translate(-60 -60)`);
      c.setAttribute("opacity", (j ? k * 0.3 : mix(1, 0.3, k)) * o);
    });
  }
  glow(w) {
    return this.parts.map(({ shape, b }) => ({
      ...shape,
      m: about(60, 60, { r: this.angle, s: this.s }).multiply(new DOMMatrix([b.a, b.b, b.c, b.d, b.e, b.f])),
      w,
    }));
  }
}
export const TAU = Math.PI * 2,
  io = (x) => {
    x = clamp(x);
    return x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2;
  };
export const dice = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const poly = (pts) => {
  const p = new Path2D();
  pts.forEach(([x, y], j) => (j ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
};
export const disc = (x, y, r) => {
  const p = new Path2D();
  p.arc(x, y, Math.max(0, r), 0, TAU);
  return p;
};
export const put = (node, m, o = 1) => {
  node.setAttribute("transform", `matrix(${[m.a, m.b, m.c, m.d, m.e, m.f].map((v) => v.toFixed(4)).join(" ")})`);
  node.setAttribute("opacity", clamp(o).toFixed(3));
};
export const inkOf = (pen, path, fill, o = 1) => {
  if (o <= 0) return;
  pen.globalAlpha = clamp(o);
  pen.fillStyle = fill;
  pen.fill(path);
  pen.globalAlpha = 1;
};
export const line = (pen, pts, color, w, o = 1) => {
  if (o <= 0 || pts.length < 2) return;
  pen.globalAlpha = clamp(o);
  pen.strokeStyle = color;
  pen.lineWidth = w;
  pen.lineCap = pen.lineJoin = "round";
  pen.beginPath();
  pts.forEach(([x, y], j) => (j ? pen.lineTo(x, y) : pen.moveTo(x, y)));
  pen.stroke();
  pen.globalAlpha = 1;
};
export const dot = (pen, x, y, r, fill, o = 1) => {
  if (o <= 0 || r <= 0) return;
  pen.globalAlpha = clamp(o);
  pen.fillStyle = fill;
  pen.beginPath();
  pen.arc(x, y, r, 0, TAU);
  pen.fill();
  pen.globalAlpha = 1;
};
export const glows = new Map(),
  glowOf = (color) => {
    let c = glows.get(color);
    if (!c) {
      c = document.createElement("canvas");
      c.width = c.height = 128;
      const x = c.getContext("2d"),
        g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, color);
      g.addColorStop(0.3, color + "80");
      g.addColorStop(0.62, color + "24");
      g.addColorStop(1, color + "00");
      x.fillStyle = g;
      x.fillRect(0, 0, 128, 128);
      if (glows.size > 90) glows.delete(glows.keys().next().value);
      glows.set(color, c);
    }
    return c;
  };
export const glare = (pen, x, y, r, color, o) => {
  if (o <= 0.01 || r <= 0) return;
  pen.globalAlpha = clamp(o);
  pen.drawImage(glowOf(color), x - r, y - r, 2 * r, 2 * r);
  pen.globalAlpha = 1;
};
export const swell = (u, k) => (u <= 0 ? 0 : ss(0, 0.08, u) * Math.exp(-u * k));
// a flash that swells over a few frames instead of being there at once
export const boom = (u, k) => (u <= -0.05 ? 0 : ss(-0.05, 0.045, u) * Math.exp(-Math.max(0, u) * k));
// sparks thrown at a moment, pulled down
export const sparks = (seed, n, x, y, { speed = 60, up = 0.6, spread = TAU, life = 0.7, g = 150 } = {}) => {
  const r = dice(seed),
    all = Array.from({ length: n }, () => {
      const a = -Math.PI / 2 + (r() - 0.5) * spread,
        v = speed * (0.35 + r());
      return { vx: Math.cos(a) * v, vy: Math.sin(a) * v * (0.5 + up), l: life * (0.5 + r() * 0.8), w: 0.4 + r() * 0.8 };
    });
  return (pen, u, color) => {
    if (u < 0) return;
    for (const s of all) {
      if (u > s.l) continue;
      const at = (q) => [x + s.vx * q, y + s.vy * q + (g * q * q) / 2];
      line(pen, [at(Math.max(0, u - 0.035)), at(u)], color, s.w, 1 - u / s.l);
    }
  };
};
export const spots = (d, n, seed, box = [25, 22, 70, 76]) => {
  const c = document.createElement("canvas").getContext("2d"),
    p = new Path2D(d),
    r = dice(seed),
    out = [];
  while (out.length < n) {
    const x = box[0] + r() * box[2],
      y = box[1] + r() * box[3];
    if (c.isPointInPath(p, x, y)) out.push([x, y]);
  }
  return out;
};
export const dOf = (g) => [...g.querySelectorAll("path")].map((p) => p.getAttribute("d")).join("");
export const NONE = { shapes: [], fade: 4, emit: 0 };
export const baseOf = (n) => {
  const b = n.transform.baseVal.consolidate()?.matrix;
  return b ? new DOMMatrix([b.a, b.b, b.c, b.d, b.e, b.f]) : new DOMMatrix();
};
export const flat = (g) => [...g.querySelectorAll("path,circle,ellipse,text")].map((n) => ({ ...shapeOf(n), m: baseOf(n) }));
export const lit = (shapes, m, w) => shapes.map((s) => ({ ...s, m: m.multiply(s.m), w }));
export const paint = (pen, shapes, m, color, o) => {
  if (o <= 0) return;
  for (const s of shapes) {
    pen.save();
    pen.globalAlpha = clamp(o);
    const q = m.multiply(s.m);
    pen.transform(q.a, q.b, q.c, q.d, q.e, q.f);
    pen.fillStyle = pen.strokeStyle = color;
    if (s.text) {
      pen.font = `600 ${s.size}px system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif`;
      pen.textAlign = "center";
      pen.fillText(s.text, 60, s.y);
    } else if (s.line) {
      pen.lineWidth = s.line;
      pen.stroke(s.path);
    } else pen.fill(s.path);
    pen.restore();
  }
};
// Pieces of an icon, one for each polygon.
export const slice = (K, g, polys) =>
  polys.map((pts) => {
    const id = "cut" + uid(),
      c = el("clipPath", { id });
    c.append(el("path", { d: "M" + pts.map((p) => p.join(" ")).join("L") + "Z" }));
    const inner = el("g", { "clip-path": `url(#${id})` }),
      out = el("g", { opacity: 0 });
    inner.append(...[...g.childNodes].map((n) => n.cloneNode(true)));
    sameRank(out, g);
    out.append(c, inner);
    K.fx.append(out);
    return out;
  });
export const tinted = (g, hue) =>
  flat(g).map((s, j) => ({ ...s, color: hue[g.querySelectorAll("path,circle,ellipse,text")[j].classList.contains("rank-shade") ? 1 : 0] }));
export const hue2 = (pen, shapes, m, o) => shapes.forEach((s) => paint(pen, [s], m, s.color, o));
export const see = (g, o) => g.setAttribute("opacity", clamp(o).toFixed(3));
export const hues = (K) => [...K.set.hue[K.i - 1], ...K.set.hue[K.i]];
export const jagged = (seed, a, b, rough = 0.4, depth = 5) => {
  const r = dice(seed);
  let p = [a, b];
  for (let d = 0; d < depth; d++) {
    const q = [p[0]];
    for (let j = 1; j < p.length; j++) {
      const [x0, y0] = p[j - 1],
        [x1, y1] = p[j],
        l = Math.hypot(x1 - x0, y1 - y0) || 1,
        o = (r() - 0.5) * rough * l;
      q.push([(x0 + x1) / 2 - ((y1 - y0) / l) * o, (y0 + y1) / 2 + ((x1 - x0) / l) * o], p[j]);
    }
    p = q;
  }
  return p;
};
export const bolt3 = (pen, pts, w, o, far, near, core = "#ffffff") => {
  line(pen, pts, far, w * 6, o * 0.16);
  line(pen, pts, near, w * 2.6, o * 0.5);
  line(pen, pts, core, w, o);
};
export const facets = (pen, R, inner, rot, l, d, o = 1, cx = 60, cy = 60) => {
  const n = R.length,
    p = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  for (let j = 0; j < n; j++) {
    if (R[j] <= 0) continue;
    const a = -Math.PI / 2 + (j * TAU) / n + rot,
      h = Math.PI / n,
      tip = p(Math.max(inner * 0.6, R[j]), a);
    inkOf(pen, poly([[cx, cy], p(inner, a - h), tip]), l, o);
    inkOf(pen, poly([[cx, cy], tip, p(inner, a + h)]), d, o);
  }
};
export const subs = (d) => d.match(/M[^M]+/g),
  even = (d, n) => outline(d, n);
// Turns one outline into another; the points are matched where they travel least.
export const melt = (a, b, n = 56) => {
  const A = even(a, n),
    B0 = even(b, n);
  let best = 0,
    low = 1e9,
    flip = false;
  for (const f of [false, true])
    for (let s = 0; s < n; s++) {
      let q = 0;
      for (let j = 0; j < n; j++) {
        const p = B0[((f ? -j : j) + s + n) % n];
        q += (A[j][0] - p[0]) ** 2 + (A[j][1] - p[1]) ** 2;
      }
      if (q < low) {
        low = q;
        best = s;
        flip = f;
      }
    }
  const B = A.map((_, j) => B0[((flip ? -j : j) + best + n) % n]);
  return (k) => poly(A.map(([x, y], j) => [mix(x, B[j][0], k), mix(y, B[j][1], k)]));
};
export const puff = (seed, n, x, y, { r = 10, spread = 26, life = 0.9 } = {}) => {
  const q = dice(seed),
    all = Array.from({ length: n }, () => {
      const a = q() * TAU,
        d = q();
      return { x: Math.cos(a) * d * spread, y: Math.sin(a) * d * spread * 0.8, r: r * (0.5 + q() * 0.8), l: life * (0.6 + q() * 0.7) };
    });
  return (pen, u, color, o = 0.6) => {
    if (u < 0) return;
    for (const p of all) {
      const k = u / p.l;
      if (k < 1) glare(pen, x + p.x * outQ(k * 1.3), y + p.y * outQ(k * 1.3) - 8 * k, p.r * (0.6 + 1.6 * outQ(k)), color, o * (1 - k) * ss(0, 0.08, k));
    }
  };
};
export const motes = (seed, n, area) => {
  const q = dice(seed),
    all = Array.from({ length: n }, () => ({ x: area[0] + q() * area[2], y: area[1] + q() * area[3], s: 0.4 + q() * 0.8, at: q(), v: q() - 0.5 }));
  return all;
};
export const pack = (host, nodes) => {
  const g = el("g");
  nodes[0].before(g);
  g.append(...nodes);
  const p = new Part(g),
    all = flat(g);
  p.glow = (w) => all.map((s) => ({ ...s, m: p.m.multiply(s.m), w }));
  return p;
};
export const mixHex = (a, b, k) => {
  const p = rgb(a),
    q = rgb(b);
  k = clamp(k);
  return (
    "#" +
    p
      .map((v, j) =>
        Math.round(mix(v, q[j], k) * 255)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
};
export const heads = (a) => [Math.sin((a * TAU) / 360), -Math.cos((a * TAU) / 360)];
export const outline = (d, n) => {
  const p = el("path", { d }),
    L = p.getTotalLength();
  return Array.from({ length: n }, (_, j) => {
    const q = p.getPointAtLength((L * j) / n);
    return [q.x, q.y];
  });
};
export const halo = (pen, u, color, { from = 35, to = 62, w = 2, life = 0.8 } = {}) => {
  if (u <= 0 || u >= life) return;
  const k = outQ(u / life);
  pen.globalAlpha = (1 - u / life) * 0.9;
  pen.strokeStyle = color;
  pen.lineWidth = w * (1 - k * 0.6);
  pen.beginPath();
  pen.arc(60, 60, mix(from, to, k), 0, TAU);
  pen.stroke();
  pen.globalAlpha = 1;
};
// The colours of a group between those of the old rank and the new, k 0 to 1. What a class colours otherwise (app.css) takes
// attributes from here on, since the page's policy allows no inline styles.
const stained = new WeakMap();
export function stain(group, lit, deep) {
  let nodes = stained.get(group);
  if (!nodes) {
    nodes = [];
    stained.set(group, nodes);
    for (const node of group.querySelectorAll(".rank-lit,.rank-shut")) {
      node.classList.add("is-dyed");
      nodes.push([node, "fill", 0]);
    }
    for (const node of group.querySelectorAll(".rank-shade")) {
      node.classList.add("is-dyed");
      nodes.push([node, "fill", 1]);
    }
    for (const node of group.querySelectorAll("stop")) {
      const from = ["var(--rank)", "var(--rank-deep)"].indexOf(node.getAttribute("stop-color"));
      if (from !== -1) nodes.push([node, "stop-color", from]);
    }
  }
  for (const [node, name, tone] of nodes) node.setAttribute(name, tone === 0 ? lit : deep);
}
export const dye = (K, g, k) => {
  const [was, is] = [K.set.hue[K.i - 1], K.set.hue[K.i]];
  stain(g, mixHex(was[0], is[0], k), mixHex(was[1], is[1], k));
};
export const sameRank = (copy, group) => copy.setAttribute("data-rank", group.getAttribute("data-rank"));
