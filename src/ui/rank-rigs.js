// How an icon opens when it is first shown: one short piece of motion for each kind of set, once, never a loop. A rig moves the
// parts of its icon for the time t since it was shown, and returns the light: which shapes glow and how it flows. i: rank - 1.
import { blocks, silhouette } from "./rank-blocks.js";
import { BUSTS, FIT, bust, who } from "./rank-busts.js";
import { FIT as FIT_GIANT } from "./rank-giants.js";
import { hexagon } from "./rank-ores.js";
import { tailPath } from "./rank-emblem.js";
import { Part, Spinner, about, clamp, el, hump, inC, mix, outQ, shapeOf, spring, ss, uid } from "./rank-kit.js";

// For the sets drawn as cut pieces. move(t): where the icon is. foot: the height it turns and grows about.
function cutRig(art, move, foot = 89) {
  const nodes = [...art.childNodes], path = new Path2D(), g = el("g");
  for (const n of art.querySelectorAll("path")) if (n.getAttribute("fill") !== "none") path.addPath(new Path2D(n.getAttribute("d")), new DOMMatrix(FIT_GIANT));
  g.append(...nodes);
  art.append(g);
  return {
    pose(t) {
      const l = hump(t - 0.4, 0.3, 0.8, 2), { y, r = 0, s } = move(t);
      g.setAttribute("transform", `translate(60 ${(foot + y).toFixed(2)}) rotate(${r.toFixed(3)}) scale(${s.toFixed(4)}) translate(-60 ${-foot})`);
      g.setAttribute("opacity", ss(0, 0.3, t).toFixed(3));
      return { shapes: [{ path, w: 1 }], rise: 0, turb: 0.02, radial: 0, fade: 4.6, emit: 2.4 * l, flash: 0, front: 0.1 };
    },
  };
}

export const RIGS = {
  // It comes up from below, slowly for its size, and stands.
  giants: (art, i) => cutRig(art, (t) => { const k = outQ(t / (0.7 + 0.08 * i)); return { y: 14 * (1 - k), s: mix(0.9, 1, k) }; }),
  // It sinks into place and sways to rest, as things do under water.
  ocean: (art) => cutRig(art, (t) => ({ y: -15 * (1 - outQ(t / 1.1)), r: 5 * Math.exp(-t * 1.8) * Math.sin(t * 4.2), s: 1 }), 60),
  // It is set down hard, like a medal on a table.
  royale: (art) => cutRig(art, (t) => { const u = t - 0.2; return { y: 0, s: u < 0 ? mix(1.3, 1, inC(t / 0.2)) : 1 - 0.05 * Math.exp(-u * 9) * Math.cos(u * 26) * ss(0, 0.04, u) }; }, 60),
  // The block drops in, squashes a little on the ground and settles.
  ores(art, i) {
    const whole = { path: new Path2D(hexagon) },
      block = el("g");
    block.append(...art.childNodes);
    art.append(block);
    return {
      pose(t) {
        const fall = clamp(t / 0.34),
          u = t - 0.34,
          squash = u > 0 ? 0.13 * Math.exp(-u * 7) * Math.cos(u * 21) * ss(0, 0.05, u) : -0.05 * fall,
          y = -34 * (1 - fall * fall);
        block.setAttribute("transform", `translate(60 ${(96 + y).toFixed(2)}) scale(${(1 + squash * 0.6).toFixed(4)} ${(1 - squash).toFixed(4)}) translate(-60 -96)`);
        block.setAttribute("opacity", ss(0, 0.16, t).toFixed(3));
        const l = hump(t - 0.42, 0.3, 0.8, 2);
        return { shapes: [{ ...whole, w: 1 }], rise: 0.16, turb: 0.13, radial: 0.1, fade: mix(4.5, 2.6, l), emit: [1.2, 1.4, 4, 4, 4, 4.4][i] * l, flash: 0, front: 0.12 };
      },
    };
  },
  // The bust comes up slouched, then stands up straight and squares its shoulders.
  meme(art, i) {
    const nodes = [...art.querySelector('[data-m="bust"]').children],
      full = BUSTS[who()][i],
      fit = new DOMMatrix([FIT.s, 0, 0, FIT.s, FIT.x, FIT.y]),
      g = art.querySelector('[data-m="bust"]');
    return {
      pose(t) {
        const up = outQ(t / 0.6),
          k = spring(t - 0.3, 1.35, 0.55) * (t > 0.3 ? 1 : 0),
          p = { ...full, dy: full.dy + 7 * (1 - k), sw: full.sw * mix(0.84, 1, k), sy: full.sy + 5 * (1 - k), trap: full.trap + 3 * (1 - k) },
          rise = 16 * (1 - up),
          path = new Path2D();
        g.setAttribute("transform", `translate(${FIT.x} ${(FIT.y + rise).toFixed(2)}) scale(${FIT.s})`);
        g.setAttribute("opacity", ss(0, 0.25, t).toFixed(3));
        bust(i, p).forEach(({ d, dy = 0, line }, j) => {
          nodes[j].setAttribute("d", d);
          nodes[j].setAttribute("transform", `translate(0 ${dy.toFixed(2)})`);
          if (!line) path.addPath(new Path2D(d), fit.translate(0, dy + rise));
        });
        const l = hump(t - 0.45, 0.3, 0.8, 2);
        return { shapes: [{ path, w: 1 }], rise: 0.2, turb: 0.12, radial: 0.1, fade: mix(4.5, 2.6, l), emit: [0.8, 1.6, 2.6, 3.2, 4, 5][i] * l, flash: 0, front: 0.14 };
      },
    };
  },
  // The blocks are set one row after another, from the ground up, and each settles with a little bounce.
  minecraft(art, i) {
    const list = blocks(i),
      rows = Math.max(...list.map(({ row }) => row)),
      whole = { path: new Path2D(silhouette(list)) },
      still = el("g"),
      moving = el("g");
    const embers = art.querySelector('[data-m="embers"]');
    still.append(...[...art.childNodes].filter((n) => n !== embers && n.tagName !== "radialGradient"));
    art.append(still, moving);
    const cells = list.map((b) => {
      const n = el("rect", { x: b.x - b.s / 2, y: b.y - b.s / 2, width: b.s + 0.15, height: b.s + 0.15, fill: b.c });
      moving.append(n);
      return { n, at: 0.05 + (rows - b.row) * (0.5 / rows) + Math.abs(b.x - 60) * 0.0035 };
    });
    let done = false;
    return {
      pose(t) {
        if (!done) {
          let last = 0;
          for (const { n, at } of cells) {
            const u = t - at,
              fall = clamp(u / 0.2);
            last = Math.max(last, at);
            n.setAttribute("transform", `translate(0 ${(-20 * (1 - fall * fall) - (u > 0.2 ? 2.2 * Math.exp(-(u - 0.2) * 9) * Math.abs(Math.sin((u - 0.2) * 14)) : 0)).toFixed(2)})`);
            n.setAttribute("opacity", ss(0, 0.1, u).toFixed(3));
          }
          done = t > last + 0.75;
          still.setAttribute("opacity", done ? 1 : 0);
          if (done) moving.remove();
        }
        embers?.setAttribute("opacity", ss(0.5, 1.3, t).toFixed(3));
        const l = hump(t - 0.45, 0.3, 0.8, 2);
        return { shapes: [{ ...whole, w: 1 }], rise: i === 5 ? 0.32 : 0.16, turb: 0.13, radial: 0.1, fade: mix(4.5, 2.6, l), emit: [1.4, 2.4, 3.2, 2.2, 3.6, 5][i] * l, flash: 0, front: 0.16 };
      },
    };
  },
  beasts(art, i) {
    const tails = [...art.querySelectorAll('[data-m="tail"]')].map((n, j, all) => ({
      n,
      a: +n.dataset.a,
      w: +n.dataset.w,
      k: Math.abs(j - (all.length - 1) / 2) / Math.max(1, all.length / 2),
      j,
    }));
    const core = new Part(art.querySelector('[data-m="core"]')),
      power = 0.55 + i * 0.1;
    const sway = (t, grow, amp, lean = 0) =>
      tails.map((x) => {
        const g = typeof grow === "function" ? grow(x) : grow;
        const d = tailPath(x.a + lean * Math.sin(x.a * 0.02), x.w * (0.35 + 0.65 * clamp(g)), Math.max(0.02, g), amp, t * 3.1 - x.j * 0.75);
        x.n.setAttribute("d", d);
        return { path: new Path2D(d), w: clamp(g * 1.2) };
      });
    return {
      pose(t) {
        const calm = 1 - ss(1.6, 3.2, t),
          start = 0.18;
        const shapes = sway(
          t,
          (x) => {
            const u = t - start - x.k * 0.42 - (x.j % 2) * 0.05;
            return u <= 0 ? 0.02 : mix(outQ(u / 0.95), spring(u, 1.25, 0.5), 0.45);
          },
          0.34 * calm * (0.45 + 0.55 * Math.exp(-t * 0.8)),
        );
        core.set(about(60, 86, { s: mix(0.4, 1, spring(t, 2, 0.6)) }));
        return {
          shapes: [...shapes, core.glow(0.8)],
          at: [60, 78],
          rise: mix(0.15, 0.34, calm) * power + 0.08,
          turb: 0.16 + 0.05 * i * 0.4,
          radial: 0.25 * Math.exp(-t * 4),
          fade: mix(4.5, 3 - 0.1 * i, calm),
          emit: 5.5 * power * hump(t, 0.25, 1.3, 2.7),
          flash: 0,
          front: i === 5 ? 0.16 : 0.3,
        };
      },
    };
  },
  eyes(art, i) {
    const pick = (n) => [...art.querySelectorAll(`[data-m="${n}"]`)],
      spin = pick("spin").length ? new Spinner(pick("spin")) : null,
      back = pick("counter").length ? new Spinner(pick("counter"), 5) : null,
      rings = pick("ripple").map((n) => new Part(n));
    const rim = new Path2D();
    rim.arc(60, 60, 35, 0, 7);
    const id = "lid" + uid(),
      clip = el("clipPath", { id }),
      lid = el("ellipse", { cx: 60, cy: 60, rx: 46, ry: 46 });
    clip.append(lid);
    art.before(clip);
    art.setAttribute("clip-path", `url(#${id})`);
    const g = el("g");
    g.append(...art.childNodes);
    art.append(g);
    const turn = (a, da, o = 1) => {
      spin?.set(a, da, o);
      back?.set(-a * 0.5, -da * 0.5, o);
    };
    const angle = (t) => {
      const T = 1.35,
        A = 400,
        p = clamp(t / T);
      return -A * (1 - p) ** 3;
    };
    return {
      pose(t) {
        lid.setAttribute("ry", Math.max(0.5, 46 * outQ(t / 0.42)));
        const a = angle(t),
          da = a - angle(t - 1 / 40);
        turn(a, t <= 0 ? 40 : da);
        rings.forEach((r, j) => {
          const u = t - 0.12 - j * 0.13;
          r.set(about(60, 60, { s: Math.max(0.01, spring(u, 1.5, 0.62)) }), ss(0, 0.2, u));
        });
        const s = mix(0.95, 1, outQ(t / 0.6));
        g.setAttribute("transform", `translate(60 60) scale(${s.toFixed(4)}) translate(-60 -60)`);
        const live = hump(t, 0.12, 0.7, 2);
        return {
          shapes: [{ path: rim, line: 4, w: 1 }],
          swirl: 0.8 * Math.exp(-t * 1.1) + 0.12,
          radial: 0.3 * Math.exp(-t * 3),
          rise: 0.12 + 0.1 * ss(0.6, 2, t),
          turb: 0.13,
          fade: mix(3.8, 2, live),
          emit: 3.6 * live,
          flash: 0,
          front: 0.22,
        };
      },
    };
  },
  gates(art, i) {
    const segs = [...art.querySelectorAll('[data-m="seg"]')],
      parts = segs.map((n) => new Part(n)),
      shut = segs.map((n, j) => {
        const c = n.cloneNode();
        c.removeAttribute("data-m");
        c.setAttribute("class", "rank-shut");
        c.removeAttribute("stroke");
        c.removeAttribute("fill");
        art.prepend(c);
        return c;
      });
    const core = new Part(art.querySelector('[data-m="core"]')),
      n = parts.length,
      dir = (j) => [Math.sin(((j + 0.5) * Math.PI) / 4), -Math.cos(((j + 0.5) * Math.PI) / 4)];
    // the gates open one after another, each sooner than the last
    const when = () => {
      let t = 0.12;
      return parts.map((_, j) => {
        const at = t;
        t += mix(0.22, 0.07, j / 7);
        return at;
      });
    };
    return {
      pose(t) {
        const w = when(),
          last = w[n - 1],
          death = i === 5,
          shapes = parts.map((p, j) => {
            const u = t - w[j],
              [x, y] = dir(j),
              k = ss(0, 0.09, u),
              kick = u > 0 ? Math.exp(-u * 6) * Math.sin(Math.min(u * 22, Math.PI)) * 4.5 : 0,
              hit = t > last ? Math.exp(-(t - last) * 5) * (death ? 3 : 1.5) : 0;
            p.set(new DOMMatrix().translate(x * (kick + hit), y * (kick + hit)), k);
            return p.glow(k * (0.25 + 1.1 * Math.exp(-Math.max(0, u) * 3)));
          });
        core.set(about(60, 60, { s: mix(0.5, 1, ss(0, last, t)) + 0.35 * Math.exp(-Math.abs(t - last) * 7) }));
        const after = t - last,
          burst = after > 0 ? Math.exp(-after * 4.5) : 0,
          live = 1 - ss(last + (death ? 1.5 : 0.6), last + (death ? 3.2 : 1.8), t);
        return {
          shapes: [...shapes, core.glow(0.5 + burst)],
          radial: 0.42 + burst * (death ? 1.6 : 0.9),
          rise: death ? 0.3 : 0.14,
          turb: death ? 0.2 : 0.13,
          fade: mix(4.5, death ? 2.7 : 3.2, live),
          emit: (death ? 6.5 : 4) * live,
          flash: burst * (death ? 1.1 : 0.35),
          front: death ? 0.1 : 0.16,
        };
      },
    };
  },
  shinobi(art, i) {
    const blades = i >= 2 && i <= 4,
      spin = blades ? new Spinner([...art.childNodes], 9) : null,
      g = blades ? null : el("g");
    if (g) {
      g.append(...art.childNodes);
      art.append(g);
    }
    const shapes = (w) =>
      spin
        ? spin.glow(w)
        : [...g.querySelectorAll("path,circle")].map((n) => {
            const b = n.transform.baseVal.consolidate()?.matrix ?? new DOMMatrix();
            return { ...shapeOf(n), m: m0.multiply(new DOMMatrix([b.a, b.b, b.c, b.d, b.e, b.f])), w };
          });
    let m0 = new DOMMatrix();
    const put = (m, o = 1) => {
      m0 = m;
      g.setAttribute("transform", `matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`);
      g.setAttribute("opacity", o);
    };
    const angle = (t) => {
      const T = 1.5,
        A = 900;
      return -A * (1 - clamp(t / T)) ** 3;
    };
    return {
      pose(t) {
        if (spin) {
          const a = angle(t),
            da = a - angle(t - 1 / 36);
          spin.set(a, da, ss(0, 0.12, t), mix(1.6, 1, outQ(t / 0.5)));
          const v = clamp(Math.abs(da) / 20);
          return {
            shapes: shapes(0.35 + 0.65 * v),
            swirl: 2.2 * v + 0.1,
            radial: 0.25 * v,
            rise: 0.06,
            turb: 0.05 + 0.05 * v,
            fade: mix(5, 3, v),
            emit: 7 * ss(0.05, 0.5, v),
            flash: 0.25 * Math.exp(-t * 8),
            front: 0.2,
          };
        }
        if (i === 5) {
          const y = mix(-26, 0, outQ(t / 0.75)),
            land = t - 0.42;
          put(
            about(60, 96, {
              dy: y,
              sx: 1 + (land > 0 ? 0.05 * Math.exp(-land * 7) * Math.cos(land * 16) : 0),
              sy: 1 - (land > 0 ? 0.07 * Math.exp(-land * 7) * Math.cos(land * 16) : 0),
            }),
            ss(0, 0.25, t),
          );
          const l = hump(t - 0.2, 0.3, 0.8, 2.1);
          return {
            shapes: shapes(0.8),
            at: [60, 90],
            radial: land > 0 ? 0.9 * Math.exp(-land * 4) : 0,
            rise: 0.4,
            turb: 0.17,
            fade: mix(4, 2, l),
            emit: 4.5 * l,
            flash: 0.4 * Math.exp(-Math.abs(land) * 9),
            front: 0.18,
          };
        }
        // a kunai is thrown in, stops dead and quivers
        const u = t / 0.16,
          hit = t - 0.16,
          y = u < 1 ? mix(-90, 0, u) : 0;
        put(about(60, 24, { dy: y, r: hit > 0 ? 5 * Math.exp(-hit * 5.5) * Math.sin(hit * 46) : 0 }), ss(0, 0.05, t));
        const e = Math.exp(-Math.max(0, hit) * 3);
        const v = u < 1 ? 90 / 0.16 / 60 : 0,
          s0 = shapes(0.3);
        return {
          shapes: v
            ? [0, 1, 2, 3, 4].flatMap((j) => s0.map((q) => ({ ...q, m: new DOMMatrix().translate(0, (-v * j) / 5).multiply(q.m) })))
            : s0.map((q) => ({ ...q, w: 1 })),
          at: [60, 30],
          radial: hit > 0 ? 0.8 * e : 0,
          rise: 0.1,
          turb: 0.1,
          fade: 3.4,
          emit: (hit < 0 ? 14 : 2.2 * e) * (t > 1.4 ? 0 : 1),
          flash: hit > 0 ? 0.7 * Math.exp(-hit * 8) : 0,
          front: 0.25,
        };
      },
    };
  },
  jutsu(art) {
    const [rods, caps, letter] = [...art.childNodes];
    const half = (n, top) => {
      const id = "h" + uid(),
        c = el("clipPath", { id });
      c.append(el("rect", { x: 0, y: top ? 0 : 60, width: 120, height: 60 }));
      art.before(c);
      const g = el("g", { "clip-path": `url(#${id})` });
      g.append(...n.map((x) => x.cloneNode(true)));
      const o = el("g");
      o.append(g);
      return o;
    };
    const up = half([rods, caps], true),
      down = half([rods, caps], false);
    rods.replaceWith(up);
    caps.replaceWith(down);
    const id = "s" + uid(),
      clip = el("clipPath", { id }),
      slot = el("rect", { x: 20, width: 80 });
    clip.append(slot);
    art.before(clip);
    const page = el("g", { "clip-path": `url(#${id})` });
    letter.replaceWith(page);
    page.append(letter);
    const ink = shapeOf(letter);
    const open = (k) => {
      const d = 26 * (1 - k);
      up.setAttribute("transform", `translate(0 ${d})`);
      down.setAttribute("transform", `translate(0 ${-d})`);
      slot.setAttribute("y", 34 + d);
      slot.setAttribute("height", Math.max(0.01, 52 - 2 * d));
    };
    const bar = new Path2D();
    bar.rect(30, 29, 60, 2);
    const bars = (d) => [-1, 1].map((s) => ({ path: bar, m: new DOMMatrix().translate(0, s < 0 ? d : 58 - d), w: 0.7 }));
    return {
      pose(t) {
        const k = mix(outQ((t - 0.1) / 0.8), spring(t - 0.1, 1.3, 0.7), 0.4);
        open(k);
        const lit = hump(t - 0.25, 0.3, 0.8, 2);
        letter.setAttribute("opacity", ss(0.2, 0.7, t));
        return {
          shapes: [{ ...ink, w: lit }, ...bars(26 * (1 - k)).map((b) => ({ ...b, w: 0.8 * (1 - ss(0.5, 1.2, t)) }))],
          rise: 0.26,
          turb: 0.15,
          radial: 0.1,
          fade: mix(4.5, 2.1, lit),
          emit: 5.5 * clamp(lit + (1 - ss(0.5, 1.2, t)) * 0.6),
          flash: 0,
          front: 0.4,
        };
      },
    };
  },
  plain(art, i, set) {
    const own = set.id === "stars" && i === 5,
      g = el("g");
    art.prepend(...art.querySelectorAll("radialGradient,linearGradient"));
    const nodes = [...art.childNodes].filter((n) => n.transform);
    g.append(...nodes);
    art.append(g);
    const b = nodes
      .filter((n) => !own || /disk|ring/.test(n.dataset.m))
      .map((n) => ({ ...shapeOf(n), b: n.transform.baseVal.consolidate()?.matrix ?? new DOMMatrix() }));
    let m = new DOMMatrix();
    const put = (s, o) => {
        m = about(60, 60, { s });
        g.setAttribute("transform", `matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`);
        g.setAttribute("opacity", o);
      },
      shapes = (w) => b.map(({ b: x, ...s }) => ({ ...s, m: m.multiply(new DOMMatrix([x.a, x.b, x.c, x.d, x.e, x.f])), w }));
    return {
      pose(t) {
        put(mix(0.9, 1, outQ(t / 0.7)), ss(0, 0.25, t));
        const l = hump(t, 0.15, 0.45, 1.7);
        if (own)
          return {
            shapes: shapes(1),
            rise: 0.02,
            turb: 0.05,
            swirl: 1.6 * (1 - ss(0.6, 2.2, t)),
            radial: -0.1,
            fade: 2.7,
            emit: 4 * hump(t, 0.4, 1.1, 2.4),
            front: 0.2,
          };
        return { shapes: shapes(1), rise: 0.2, turb: 0.13, radial: 0.25 * Math.exp(-t * 3), fade: mix(4.5, 2.3, l), emit: 3 * l, flash: 0, front: 0.25 };
      },
    };
  },
};
