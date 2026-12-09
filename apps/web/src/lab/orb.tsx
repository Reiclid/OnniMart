'use client';

import { useEffect, useRef } from 'react';
import { PALETTES, Sheet, Spaced, type Palette } from './concept';

/**
 * Справжнє 3D, що виглядає намальованим: куля, бублики й диск рахуються променем (SDF) у
 * фрагментному шейдері, але зафарбовані одним кольором без світла й тіней. Де один предмет
 * перекриває інший — тонкий проміжок кольору тла, як лінія на ескізі. Тягніть, щоб обертати.
 */

export type OrbMode = 'flat' | 'mono' | 'line' | 'dither' | 'bands';
export const ORB_MODES: Record<OrbMode, string> = {
  flat: 'Пласкі кольори',
  mono: 'Одна фарба',
  line: 'Лише контур',
  dither: 'Світло дизерингом',
  bands: 'Смуги на кулі',
};
const MODE_INDEX: Record<OrbMode, number> = { flat: 0, mono: 1, line: 2, dither: 3, bands: 4 };

const VS = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FS = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec2 uRot;
uniform int uMode;
uniform vec3 uInk, uAccent;
out vec4 o;

mat2 r2(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float sdTorus(vec3 p, vec2 t) { return length(vec2(length(p.xz) - t.x, p.y)) - t.y; }
float sdRing(vec3 p, float r0, float r1, float h) {
  float d = length(p.xz);
  vec2 w = vec2(max(r0 - d, d - r1), abs(p.y) - h);
  return min(max(w.x, w.y), 0.0) + length(max(w, 0.0));
}
vec3 ringSpace(vec3 p) { p.yz *= r2(0.42); p.xy *= r2(-0.3); return p; }

// x — відстань, y — предмет: 1 куля, 2 бублик, 3 диск, 4 другий бублик
vec2 map(vec3 p) {
  vec2 res = vec2(length(p) - 1.0, 1.0);
  vec3 q = ringSpace(p);
  float t = sdTorus(q, vec2(1.45, 0.075)); if (t < res.x) res = vec2(t, 2.0);
  float d = sdRing(q, 1.72, 2.25, 0.014); if (d < res.x) res = vec2(d, 3.0);
  vec3 k = p; k.xz *= r2(1.1); k.yz *= r2(-1.15);
  float t2 = sdTorus(k, vec2(1.22, 0.04)); if (t2 < res.x) res = vec2(t2, 4.0);
  return res;
}

vec3 eye(vec2 px, out vec3 ro) {
  vec2 uv = (px - 0.5 * uRes) / uRes.y;
  ro = vec3(0.0, 0.0, 10.0);
  vec3 rd = normalize(vec3(uv, -2.1));
  mat2 pitch = r2(uRot.y), yaw = r2(uRot.x);
  ro.yz *= pitch; rd.yz *= pitch;
  ro.xz *= yaw; rd.xz *= yaw;
  return rd;
}

// x — глибина, y — предмет (0 — порожньо)
vec2 march(vec3 ro, vec3 rd) {
  float t = 0.0;
  for (int i = 0; i < 72; i++) {
    vec2 h = map(ro + rd * t);
    if (h.x < 0.0015) return vec2(t, h.y);
    t += h.x;
    if (t > 15.0) break;
  }
  return vec2(99.0, 0.0);
}
vec2 probe(vec2 px) { vec3 ro; vec3 rd = eye(px, ro); return march(ro, rd); }

vec3 nrm(vec3 p) {
  vec2 e = vec2(0.001, 0.0);
  return normalize(vec3(map(p + e.xyy).x - map(p - e.xyy).x, map(p + e.yxy).x - map(p - e.yxy).x, map(p + e.yyx).x - map(p - e.yyx).x));
}

float bayer(vec2 f) {
  ivec2 p = ivec2(mod(f, 4.0));
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(m[p.x + p.y * 4]) + 0.5) / 16.0;
}

void main() {
  float unit = uRes.y / 260.0; // 1 css px за розміру 260
  vec2 px = gl_FragCoord.xy;
  vec3 ro; vec3 rd = eye(px, ro);
  vec2 h = march(ro, rd);

  vec4 col = vec4(0.0);
  if (h.y > 0.0) {
    vec3 p = ro + rd * h.x;
    vec3 base = h.y == 1.0 ? uInk : uAccent;
    if (uMode == 1) base = uInk;
    if (uMode == 4 && h.y == 1.0) {
      float lat = asin(clamp(ringSpace(p).y, -1.0, 1.0));
      if (fract(lat * 2.3 + 0.2) < 0.32) base = uAccent;
    }
    float on = uMode == 2 ? 0.0 : 1.0;
    if (uMode == 3) {
      vec3 L = normalize(vec3(-0.6, 0.75, 0.8));
      L.yz *= r2(uRot.y); L.xz *= r2(uRot.x); // світло рухається з камерою: завжди зліва зверху
      float l = clamp(dot(nrm(p), L), 0.0, 1.0);
      on = step(bayer(floor(px / max(1.0, unit * 1.5))), l * 1.1 + 0.04);
    }
    col = vec4(base * on, on);
  }

  // Межі між предметами й розриви глибини: проміжок кольору тла або лінія (режим «контур»)
  float e = 1.4 * unit;
  vec2 a = probe(px + vec2(e, 0.0)), b = probe(px + vec2(0.0, e));
  bool edge = a.y != h.y || b.y != h.y || abs(a.x - h.x) > 0.3 || abs(b.x - h.x) > 0.3;
  if (edge) col = uMode == 2 ? vec4(uInk, 1.0) : vec4(0.0);
  o = col;
}`;

const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as [number, number, number];

function compile(gl: WebGL2RenderingContext): WebGLProgram | null {
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn('Лабораторія: шейдер кулі не зібрався', gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  return gl.getProgramParameter(prog, gl.LINK_STATUS) ? prog : null;
}

/** Куля з кільцями; тягнути — обертати, сама повільно крутиться (крім reduced motion) */
export function Orb({ mode, p, size = 240 }: { mode: OrbMode; p: Palette; size?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const rot = useRef({ x: 0.5, y: 0.32 });
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const el = canvas.current!;
    const gl = el.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    const prog = compile(gl);
    if (!prog) return;
    const px = Math.min(520, Math.round(size * Math.min(2, devicePixelRatio * 1.5)));
    el.width = el.height = px;
    gl.viewport(0, 0, px, px);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(gl.getUniformLocation(prog, 'uRes'), px, px);
    gl.uniform1i(gl.getUniformLocation(prog, 'uMode'), MODE_INDEX[mode]);
    gl.uniform3f(gl.getUniformLocation(prog, 'uInk'), ...rgb(p.ink));
    gl.uniform3f(gl.getUniformLocation(prog, 'uAccent'), ...rgb(p.accent));
    const uRot = gl.getUniformLocation(prog, 'uRot');

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, last = performance.now(), visible = true, drawn = '';
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!still && !drag.current) rot.current.x += dt * 0.25;
      const key = `${rot.current.x.toFixed(4)}:${rot.current.y.toFixed(4)}`;
      if (!visible || key === drawn || gl.isContextLost()) return;
      drawn = key;
      gl.uniform2f(uRot, rot.current.x, rot.current.y);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, [mode, p, size]);

  return (
    <canvas
      ref={canvas}
      data-no-pan
      className="block cursor-grab touch-none active:cursor-grabbing"
      style={{ width: size, height: size }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        rot.current.x -= (e.clientX - d.x) * 0.01;
        rot.current.y = Math.max(-1.4, Math.min(1.4, rot.current.y + (e.clientY - d.y) * 0.01));
        drag.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    />
  );
}

/** Дошка: усі режими на кобальті, по два — на інших палітрах */
export function OrbBoard() {
  // Усередині функції: concept.tsx теж імпортує цей модуль, PALETTES на верхньому рівні ще не готові
  const ROWS: [Palette, OrbMode[]][] = [
    [PALETTES[0], ['flat', 'mono', 'line', 'dither', 'bands']],
    [PALETTES[1], ['flat', 'dither']],
    [PALETTES[2], ['line', 'bands']],
  ];
  return (
    <div className="flex flex-col">
      {ROWS.map(([p, modes], i) => (
        <Sheet key={p.id} p={p} width={5 * 250 + 40} pad={20} seed={i + 31}>
          <Spaced size={12} className="mb-2 block">
            {p.name}
          </Spaced>
          <div className="flex gap-2.5">
            {modes.map((m) => (
              <div key={m} className="flex flex-col items-center gap-1">
                <Orb mode={m} p={p} />
                <Spaced size={9} gap={0.25}>
                  {ORB_MODES[m]}
                </Spaced>
              </div>
            ))}
          </div>
        </Sheet>
      ))}
    </div>
  );
}
