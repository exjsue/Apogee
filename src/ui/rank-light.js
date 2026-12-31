// The light round a rank icon: a small fluid on the graphics chip (WebGL 2) that the icon's own moving shapes feed, between two
// canvases over and under it. Where WebGL 2 is missing the drawings still move, without the glow.

import { clamp, mix } from "./rank-kit.js";

// The light covers a square of SPAN emblem units around CX, CY.
export const SPAN = 200,
  CX = 60,
  CY = 48,
  SIM = 256;
const VS = "#version 300 es\nin vec2 p;out vec2 v;uniform float flip;void main(){v=p*.5+.5;if(flip>.5)v.y=1.-v.y;gl_Position=vec4(p,0,1);}";
const NOISE =
  "float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+19.)*.15;}";
const SIMFS =
  "#version 300 es\nprecision highp float;in vec2 v;out vec4 o;uniform sampler2D prev,mask;uniform float t,dt,rise,turb,swirl,radial,fade,emit;uniform vec2 c;" +
  NOISE +
  "void main(){vec2 q=v*5.+vec2(0.,t*1.1);float e=.04;float n=fbm(q),nx=fbm(q+vec2(e,0.)),ny=fbm(q+vec2(0.,e));vec2 curl=vec2(ny-n,-(nx-n))/e;" +
  "vec2 d=v-c;float r=length(d)+1e-4;vec2 u=d/r;float near=smoothstep(.5,.05,r);" +
  "vec2 vel=curl*turb+vec2(0.,-rise)*(.55+.9*fbm(v*7.+vec2(3.,t*1.7)))+vec2(-u.y,u.x)*swirl*near+u*radial*near;" +
  "float a=texture(prev,v-vel*dt).r;float lick=fbm(v*9.+vec2(0.,t*2.6));a=max(0.,a*exp(-dt*fade*(.45+1.5*lick))-dt*.05);" +
  "a+=texture(mask,v).r*emit*dt*(.6+.8*lick);vec2 b=smoothstep(vec2(0.),vec2(.1),v)*smoothstep(vec2(0.),vec2(.1),1.-v);o=vec4(min(a,1.6)*mix(1.,b.x*b.y,.25),0.,0.,1.);}";
const OUTFS =
  "#version 300 es\nprecision highp float;in vec2 v;out vec4 o;uniform sampler2D sim;uniform vec3 lit,deep;uniform float flash,gain;uniform vec2 c;" +
  "void main(){float a=texture(sim,v).r,g=0.;for(int i=0;i<12;i++){float k=float(i)*2.399,r=.012+.0052*float(i);g+=texture(sim,v+r*vec2(cos(k),sin(k))).r;}g/=12.;" +
  "float body=smoothstep(.02,.62,a);vec3 col=deep*smoothstep(0.,.45,a)*1.05+lit*lit*smoothstep(.3,1.05,a)*.95+mix(lit,vec3(1.,.93,.8),.6)*smoothstep(1.,1.6,a)*.6;col+=mix(deep,lit,.35)*g*.42;" +
  "float r=length(v-c);col+=(mix(lit,vec3(1.),.6)*exp(-r*r*160.)+lit*exp(-r*r*22.)*.5)*flash;" +
  "col=1.-exp(-col*1.35);vec2 b=smoothstep(vec2(0.),vec2(.12),v)*smoothstep(vec2(0.),vec2(.12),1.-v);col*=b.x*b.y*(1.-smoothstep(.4,.5,length(v-.5)))*gain;o=vec4(col,max(col.r,max(col.g,col.b)));}";

export function makeLight() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 560;
  canvas.className = "rank-light";
  const front = document.createElement("canvas");
  front.width = front.height = 280;
  front.className = "rank-light rank-light--front";
  const props = document.createElement("canvas");
  props.width = props.height = 840;
  props.className = "rank-light";
  const pen = props.getContext("2d");
  const rim = pen.createRadialGradient(420, 420, 336, 420, 420, 420);
  rim.addColorStop(0, "#000");
  rim.addColorStop(1, "#0000");
  const soften = () => {
    pen.save();
    pen.setTransform(PX / 840, 0, 0, PX / 840, 0, 0);
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = "destination-in";
    pen.fillStyle = rim;
    pen.fillRect(0, 0, 840, 840);
    pen.restore();
  };
  let PX = 840,
    GX = 560;
  const lower = () => {
    if (GX < 400) return;
    PX = PX === 840 ? 600 : 480;
    GX = GX === 560 ? 420 : 320;
    canvas.width = canvas.height = GX;
    front.width = front.height = GX / 2;
    props.width = props.height = PX;
  };
  const wipe = () => {
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.globalAlpha = 1;
    pen.clearRect(0, 0, PX, PX);
    const k = PX / SPAN;
    pen.setTransform(k, 0, 0, k, (SPAN / 2 - CX) * k, (SPAN / 2 - CY) * k);
  };
  const maskC = document.createElement("canvas");
  maskC.width = maskC.height = SIM;
  const m = maskC.getContext("2d", { willReadFrequently: true });
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
  if (!gl)
    return {
      canvas,
      front,
      props,
      pen,
      wipe,
      lower,
      step() {
        soften();
      },
      clear() {
        wipe();
      },
      hush() {},
    };
  const half = gl.getExtension("EXT_color_buffer_half_float") || gl.getExtension("EXT_color_buffer_float");
  const prog = (fs) => {
    const p = gl.createProgram();
    for (const [t, src] of [
      [gl.VERTEX_SHADER, VS],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const s = gl.createShader(t);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, "p");
    gl.linkProgram(p);
    const u = {};
    return { p, u: (n) => (u[n] ??= gl.getUniformLocation(p, n)) };
  };
  const sim = prog(SIMFS),
    out = prog(OUTFS);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const buf = () => {
    const t = tex();
    half
      ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, SIM, SIM, 0, gl.RGBA, gl.HALF_FLOAT, null)
      : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SIM, SIM, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f };
  };
  let a = buf(),
    b = buf();
  const mask = tex();
  const fctx = front.getContext("2d");
  const K = SIM / SPAN,
    at = (x, y) => [(x - CX) / SPAN + 0.5, (y - CY) / SPAN + 0.5];
  let nl = null,
    nd = null,
    quiet = 0,
    fl = 0;
  const ease = (now, to, k) => (now ? now.map((v, j) => mix(v, to[j], k)) : [...to]);
  return {
    canvas,
    front,
    props,
    pen,
    wipe,
    lower,
    hush() {
      quiet = 0.3;
    },
    clear() {
      wipe();
      for (const x of [a, b]) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, x.f);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.clear(gl.COLOR_BUFFER_BIT);
      fctx.clearRect(0, 0, GX / 2, GX / 2);
    },
    // shapes: {path or text, m: its matrix, w: how strongly it glows, line: stroke width}
    step(t, dt, shapes, f, lit, deep) {
      soften();
      dt = Math.min(dt, 1 / 30); // the fluid can't take a longer step
      const kc = 1 - Math.exp(-dt * 13);
      lit = nl = ease(nl, lit, kc);
      deep = nd = ease(nd, deep, kc);
      quiet = Math.max(0, quiet - dt);
      const want = f.flash ?? 0;
      fl = want > fl ? mix(fl, want, 1 - Math.exp(-dt * 32)) : want;
      m.setTransform(1, 0, 0, 1, 0, 0);
      m.globalCompositeOperation = "source-over";
      m.fillStyle = "#000";
      m.fillRect(0, 0, SIM, SIM);
      m.globalCompositeOperation = "lighter";
      for (const s of shapes) {
        if (s.w <= 0.01) continue;
        m.setTransform(K, 0, 0, K, (SPAN / 2 - CX) * K, (SPAN / 2 - CY) * K);
        if (s.m) m.transform(s.m.a, s.m.b, s.m.c, s.m.d, s.m.e, s.m.f);
        m.fillStyle = m.strokeStyle = `rgba(255,255,255,${clamp(s.w)})`;
        if (s.text) {
          m.font = "600 " + s.size + "px system-ui,sans-serif";
          m.textAlign = "center";
          m.fillText(s.text, 60, s.y);
        } else if (s.line) {
          m.lineWidth = s.line;
          m.stroke(s.path);
        } else m.fill(s.path);
      }
      gl.viewport(0, 0, SIM, SIM);
      gl.useProgram(sim.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, b.f);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, mask);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, maskC);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, a.t);
      const u = (n, ...v) => gl["uniform" + v.length + "f"](sim.u(n), ...v);
      gl.uniform1i(sim.u("prev"), 0);
      gl.uniform1i(sim.u("mask"), 1);
      u("flip", 0);
      u("t", t);
      u("dt", dt);
      u("rise", f.rise ?? 0.3);
      u("turb", f.turb ?? 0.12);
      u("swirl", f.swirl ?? 0);
      u("radial", f.radial ?? 0);
      u("fade", (f.fade ?? 2.2) + (quiet > 0 ? 9 : 0));
      u("emit", f.emit ?? 0);
      u("c", ...at(...(f.at ?? [60, 60])));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      [a, b] = [b, a];
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, GX, GX);
      gl.useProgram(out.p);
      gl.bindTexture(gl.TEXTURE_2D, a.t);
      gl.uniform1i(out.u("sim"), 0);
      gl.uniform1f(out.u("flip"), 1);
      gl.uniform1f(out.u("flash"), fl);
      gl.uniform1f(out.u("gain"), f.gain ?? 1);
      gl.uniform2f(out.u("c"), ...at(...(f.at ?? [60, 60])));
      gl.uniform3f(out.u("lit"), ...lit);
      gl.uniform3f(out.u("deep"), ...deep);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      fctx.clearRect(0, 0, GX / 2, GX / 2);
      fctx.globalAlpha = f.front ?? 0.35;
      fctx.drawImage(canvas, 0, 0, GX / 2, GX / 2);
    },
  };
}
