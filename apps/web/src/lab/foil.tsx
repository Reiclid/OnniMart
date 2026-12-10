'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';

/**
 * Фольга й матеріали наклейок: один WebGL-шар поверх полотна лабораторії.
 * Кожна наклейка — кілька шарів-масок (KB design/foil-and-scroll.md): R — основа (папір, емаль,
 * крафт, стрічка), G — метал (золото, хром, голограма), B — фарба, A — висота (розмита форма → фаска).
 * Маски малюємо в 2D-canvas під поточний масштаб полотна; шейдер щокадру бере позицію елемента
 * (getBoundingClientRect), тож наклейка їде разом із полотном без відставання.
 */

/**
 * Основа: 0 папір, 1 емаль (глянець), 2 крафт (волокна), 3 малярна стрічка (креп, ледь прозора),
 * 4 вініл (друк під лаком: широкий м'який відблиск і вузька смуга), 5 різографія (растр 45°, зерно,
 * фарба зсунута — «не потрапила в приводку»)
 */
export type BaseKind = 0 | 1 | 2 | 3 | 4 | 5;
/** Метал: 0 світле золото, 1 хром, 2 голограма, 3 темне золото на папері, 4 голо-блискітки (кожна лусочка — своя нормаль) */
export type MetalKind = 0 | 1 | 2 | 3 | 4;
type Rgb = readonly [number, number, number];

export interface Draw {
  /** Контексти каналів R, G, B (білим — де є), розмір у CSS-пікселях і масштаб до пікселів маски */
  (c: { R: CanvasRenderingContext2D; G: CanvasRenderingContext2D; B: CanvasRenderingContext2D; w: number; h: number; font: (weight: number, px: number) => string }): void;
}
export interface Layer {
  draw: Draw;
  base?: Rgb;
  baseKind?: BaseKind;
  metal?: MetalKind;
  ink?: Rgb;
  /** Розмиття висоти, CSS px: 1 — тонка фаска по краю, 6+ — опукла емаль */
  dome?: number;
}

// uRect: центр і розмір квадрата на екрані; uRot — кут наклейки (вона може бути повернута)
const VS = `#version 300 es
in vec2 aP; uniform vec4 uRect; uniform vec2 uView; uniform float uRot; out vec2 vUv; out vec2 vPx;
void main(){
  vUv = aP; vec2 d = (aP - .5) * uRect.zw; float c = cos(uRot), s = sin(uRot);
  vPx = uRect.xy + vec2(c * d.x - s * d.y, s * d.x + c * d.y);
  vec2 n = vPx / uView * 2. - 1.; gl_Position = vec4(n.x, -n.y, 0., 1.);
}`;

const FS_HEAD = `#version 300 es
precision highp float;
uniform sampler2D uTex; uniform vec4 uRect; uniform vec2 uView, uLight, uTexel;
uniform float uBaseKind, uMetal, uBevel, uTilt, uScale, uRot, uWear, uTime;
uniform vec3 uBase, uInk;
in vec2 vUv; in vec2 vPx; out vec4 o;
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + vec2(1, 1)), f.x), f.y); }
float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
vec3 rainbow(float t){ return .5 + .5 * cos(6.2832 * (t + vec3(0., .33, .67))); }
vec3 env(vec3 R){
  float up = smoothstep(-.02, .3, R.y), down = smoothstep(0., .24, -R.y);
  vec3 c = mix(vec3(.30, .40, .68), vec3(.95, .97, 1.), up);
  c = mix(c, vec3(.03, .05, .10), down);
  c += vec3(1., .97, .92) * exp(-pow((R.y - .04) / .025, 2.)) * .9;
  c += vec3(.9) * exp(-pow((R.x + .5) / .12, 2.)) * smoothstep(-.1, .2, R.y) * .6;
  return c;
}
vec3 goldRamp(float e){
  vec3 c0 = vec3(.16, .09, .02), c1 = vec3(.62, .40, .10), c2 = vec3(.98, .80, .38), c3 = vec3(1., .97, .86);
  return e < .5 ? mix(c0, c1, e / .5) : e < 1. ? mix(c1, c2, (e - .5) / .5) : mix(c2, c3, clamp((e - 1.) / .6, 0., 1.));
}
// Подряпини в лаку: шість родин тонких ліній під різними кутами; лінія є з імовірністю ≈ знос
// і лише на відрізку, ширина ≈ 0,3–0,6 px. lp — локальні CSS px, тож подряпини їдуть разом з наклейкою
float scratches(vec2 lp, float wear){
  float s = 0.;
  for (int i = 0; i < 6; i++) {
    float fi = float(i), a = h12(vec2(fi, 1.7)) * 3.1416;
    vec2 d = vec2(cos(a), sin(a)), n = vec2(-d.y, d.x);
    float spacing = 7. + 12. * h12(vec2(fi, 4.2)), across = dot(lp, n) + fi * 17.3, cell = floor(across / spacing);
    float dpx = abs(fract(across / spacing) - .5 - (h12(vec2(cell, fi)) - .5) * .7) * spacing;
    float on = step(h12(vec2(cell, fi + 9.)), wear * .85);
    float seg = smoothstep(.52, .66, n2(vec2(dot(lp, d) * .1 + cell * 3.1, fi * 5.)));   // короткі відрізки, не через усю наклейку
    s = max(s, (1. - smoothstep(.05, .25 + .25 * h12(vec2(cell, fi + 3.)), dpx)) * on * seg * (.5 + .5 * h12(vec2(cell, fi + 5.))));
  }
  // дрібні потертості: коротка анізотропна сітка
  float micro = smoothstep(.78, .95, n2(mat2(.8, -.6, .6, .8) * lp * vec2(5., .35))) * wear;
  return clamp(s + micro * .6, 0., 1.);
}
// Поворот відтінку в YIQ: яскравість лишається, колір обертається по колу
vec3 hueRot(vec3 c, float a){
  float Y = dot(c, vec3(.299, .587, .114)), I = dot(c, vec3(.596, -.274, -.322)), Q = dot(c, vec3(.211, -.523, .312));
  float cs = cos(a), sn = sin(a), I2 = I * cs - Q * sn, Q2 = I * sn + Q * cs;
  return vec3(Y + .956 * I2 + .621 * Q2, Y - .272 * I2 - .647 * Q2, Y - 1.106 * I2 + 1.703 * Q2);
}
`;

const FS_MAIN = `
void main(){
  vec4 m = texture(uTex, vUv);
  if (max(m.r, max(m.g, m.b)) < .003) discard;
  vec2 lp = vUv * uRect.zw / uScale, px = vPx;   // lp — локальні CSS px наклейки: візерунок не залежить від масштабу
  float hx = texture(uTex, vUv + vec2(uTexel.x, 0.)).a - texture(uTex, vUv - vec2(uTexel.x, 0.)).a;
  float hy = texture(uTex, vUv + vec2(0., uTexel.y)).a - texture(uTex, vUv - vec2(0., uTexel.y)).a;
  vec3 N = normalize(vec3(-hx * uBevel, hy * uBevel + uTilt, 1.));
  vec3 P = vec3(px.x - .5 * uView.x, .5 * uView.y - px.y, 0.), E = vec3(0., 0., uView.y * 1.2);
  vec3 V = normalize(E - P);
  vec3 L = vec3(uLight.x - .5 * uView.x, .5 * uView.y - uLight.y, 320.);
  vec3 Hl = normalize(normalize(L - P) + V);

  // ---- основа ----
  vec3 base = uBase; float alpha = 1.;
  if (uBaseKind == 1.) {                     // емаль: колір + лак (відбиття середовища й різкий блік)
    vec3 R = reflect(-V, N);
    float fr = .04 + .5 * pow(1. - max(dot(N, V), 0.), 4.);
    base = mix(uBase, env(R), fr * .6) + pow(max(dot(N, Hl), 0.), 90.) * .9;
  } else if (uBaseKind == 2.) {              // крафт: волокна вздовж, дрібна зернистість
    float f = n2(vec2(lp.x * .35, lp.y * 3.2)) * .6 + n2(lp * 1.7) * .4;
    base = uBase * (.86 + .22 * f) + pow(max(dot(N, Hl), 0.), 12.) * .05;
  } else if (uBaseKind == 3.) {              // малярна стрічка: креп поперек, ледь прозора
    float c = n2(vec2(lp.x * 1.4, lp.y * .12)) * .7 + n2(lp * 2.3) * .3;
    base = uBase * (.9 + .14 * c) + pow(max(dot(N, Hl), 0.), 20.) * .06;
    alpha = .9;
  } else if (uBaseKind == 4.) {              // вініл під лаком
    vec3 R = reflect(-V, N);
    float fr = .03 + .35 * pow(1. - max(dot(N, V), 0.), 5.);
    float soft = pow(max(dot(N, Hl), 0.), 10.) * .18, sharp = pow(max(dot(N, Hl), 0.), 260.) * 1.4;
    base = mix(uBase, env(R), fr) + soft + sharp;
  } else if (uBaseKind == 5.) {              // різографія: растрові точки, зерно, рвані краї
    vec2 q = mat2(.7071, -.7071, .7071, .7071) * lp / 2.2;
    float d = length(fract(q) - .5), grain = n2(lp * 3.1) * .5 + h12(floor(lp * 2.)) * .5;
    float cover = smoothstep(.62, .5, d - (grain - .5) * .18);   // тон ≈ 85 %: точки майже злились
    alpha = cover * smoothstep(.15, .45, m.r + (grain - .5) * .5);
    base = uBase * (.92 + .1 * grain);
  } else {                                   // папір: майже пласкі, легка зернистість
    base = uBase * (.97 + .03 * n2(lp * 2.)) + pow(max(dot(N, Hl), 0.), 30.) * .05;
  }

  // ---- метал ----
  vec3 metal = vec3(0.);
  if (m.g > .003) {
    vec3 Nm = N;
    float sparkle = 0.;
    if (uMetal == 2.) {
      Nm = normalize(N + vec3(n2(lp / 7.) - .5, n2(lp / 7. + 5.3) - .5, 0.) * .5);
      sparkle = step(.965, h12(floor(lp / 1.2)));
    } else if (uMetal == 4.) {               // блискітки: лусочки 1,6 px, кожна дивиться у свій бік
      vec2 c = floor(lp / 1.6);
      Nm = normalize(N + vec3(h12(c) - .5, h12(c + 7.1) - .5, 0.) * 1.1);
    } else if (uMetal == 0.) Nm = normalize(N + vec3((n2(vec2(lp.x * .9, 3.)) - .5) * .06, 0., 0.));   // шліфування
    vec3 R = reflect(-V, Nm), e = env(R);
    float sh = uMetal == 2. ? 70. : uMetal == 4. ? 140. : 60., spec = pow(max(dot(Nm, normalize(normalize(L - P) + V)), 0.), sh) * (sh + 8.) / 25.13;
    float el = lum(e);
    if (uMetal == 4.) {
      float t = dot(Nm.xy, vec2(1.3, .7)) * 1.6 + dot(Hl.xy, vec2(1.5, 1.)) + dot(vUv, vec2(.4, .3));
      vec3 rb = rainbow(t);
      // uBase — відтінок блискіток (білий — срібні); веселка лише в бліках
      metal = mix(uBase, rb * mix(vec3(1.), uBase, .5), .25) * (.86 + .3 * el) + spec * .55 * mix(vec3(1.), rb, .6);
      metal = max(metal, uBase * .72);                 // тінь між лусочками не бруднить колір
    } else if (uMetal == 1.) metal = clamp(mix(vec3(.66, .70, .78), e, .4) + spec * .35, 0., 1.);
    else if (uMetal == 2.) {
      float t = dot(Nm.xy, vec2(.9, .5)) * 2.2 + dot(vUv, vec2(.8, .5)) + dot(Hl.xy, vec2(1.2, .8));
      vec3 rb = rainbow(t);
      metal = mix(vec3(.88, .9, .95), rb, .5) * (.75 + .3 * el) + spec * .25 * mix(vec3(1.), rb, .5);
      metal += sparkle * pow(max(dot(Nm, Hl), 0.), 6.);
      metal = max(metal, vec3(.62));
    } else {
      float k = el * .85 + spec * .3;
      k = uMetal == 3. ? min(.14 + k * .4, .62) : min(.6 + k * .4, 1.2);
      metal = goldRamp(k);
    }
  }
  float inkA = m.b;
  if (uBaseKind == 5.) {                     // фарба різографа: зсув відносно основи й зерно на краях
    inkA = texture(uTex, vUv + vec2(.9, -.6) * uTexel * uScale * 1.4).b;
    inkA *= smoothstep(.2, .5, inkA + (n2(lp * 2.7) - .5) * .45);
    if (max(m.r, max(m.g, inkA)) < .003) discard;
  }
  vec4 acc = vec4(base, 1.) * (uBaseKind == 5. ? alpha : m.r * alpha);
  vec4 me = vec4(metal, 1.) * m.g; acc = me + acc * (1. - me.a);
  vec4 ink = vec4(uInk, 1.) * inkA * .96;
  // фарба поверх фарби — множенням (як справжній різограф), на чистому папері — просто фарба
  if (uBaseKind == 5.) acc = vec4(acc.rgb * mix(vec3(1.), uInk, inkA) + uInk * inkA * (1. - acc.a), acc.a + inkA * (1. - acc.a));
  else acc = ink + acc * (1. - ink.a);

  // ---- знос (uWear 0 — щойно з аркуша, 1 — довго жила на холодильнику) ----
  if (uWear > .001) {
    float sc = scratches(lp, uWear);
    acc.rgb = mix(acc.rgb, vec3(.93) * acc.a, sc * .65);                         // подряпини в лаку світлішають
    acc.rgb = mix(acc.rgb, acc.rgb * .86 + .09 * acc.a, uWear * .35);            // лак матовіє, фарба вигорає
    acc.rgb *= 1. - uWear * .14 * smoothstep(.4, .9, n2(lp * .12 + 3.));          // пляма бруду
    float edge = smoothstep(.3, .62, m.a + (n2(lp * .9) - .5) * .45);            // край висічки обтирається
    acc *= 1. - uWear * (1. - edge);
  }
  o = clamp(edition(acc, lp, Hl, vUv), 0., 1.);
}`;

/**
 * Ефекти-«видання» поверх матеріалу — кожен окрема програма (ідея з карт Balatro: фольга,
 * голограма, поліхром, негатив; код свій). Наклейка обирає ефект атрибутом data-fx.
 * На вході й виході — колір із премноженою альфою.
 */
const EDITIONS = {
  none: `vec4 edition(vec4 a, vec2 lp, vec3 Hl, vec2 uv){ return a; }`,
  // Фольга: холодна сталь і широкі діагональні смуги світла, що повзуть самі й за світлом
  foil: `vec4 edition(vec4 a, vec2 lp, vec3 Hl, vec2 uv){
    if (a.a < .001) return a;
    vec3 c = a.rgb / a.a; float g = lum(c);
    vec3 steel = mix(vec3(.30, .40, .72), vec3(.88, .93, 1.), smoothstep(.08, .9, g));
    float t = (uv.x - uv.y) * 8. + uTime * .9 + (Hl.x + Hl.y) * 6.;
    float band = pow(.5 + .5 * sin(t), 8.) + .6 * pow(.5 + .5 * sin(t * .53 + 1.7), 16.);
    c = mix(c, steel, .55) + band * vec3(.55, .7, 1.) * .55;
    return vec4(c * a.a, a.a);
  }`,
  // Голограма: рожево-червоний відлив, дрібна сітка, що спалахує веселкою, і бігучі рядки
  holo: `vec4 edition(vec4 a, vec2 lp, vec3 Hl, vec2 uv){
    if (a.a < .001) return a;
    vec3 c = a.rgb / a.a;
    vec3 rb = rainbow(uv.y * 1.3 - uv.x * .6 + uTime * .08 + Hl.x * 1.4);
    vec2 g = abs(fract(lp / 2.4) - .5);
    float grid = smoothstep(.38, .5, max(g.x, g.y));
    c = mix(c, c * .65 + vec3(1., .38, .5) * .45, .4);
    c += rb * (.14 + .3 * grid) + .05 * sin(lp.y * 2.2 - uTime * 4.);
    return vec4(c * a.a, a.a);
  }`,
  // Поліхром: увесь колір обертається по колу — плямами, з часом і за світлом
  poly: `vec4 edition(vec4 a, vec2 lp, vec3 Hl, vec2 uv){
    if (a.a < .001) return a;
    vec3 c = a.rgb / a.a;
    float ang = uTime * .5 + n2(lp * .045 + uTime * .06) * 4.5 + (Hl.x - Hl.y) * 3.;
    c = hueRot(c, ang);
    c = mix(vec3(lum(c)), c, 1.4);                                   // насиченість вище
    c = mix(c, c * (.6 + .6 * rainbow(ang * .16 + uv.x * .5)), .3);  // білі місця теж переливаються
    return vec4(c * a.a, a.a);
  }`,
  // Негатив: світлість навиворіт, відтінок лишається; фіолетова глибина й рідкий відблиск
  negative: `vec4 edition(vec4 a, vec2 lp, vec3 Hl, vec2 uv){
    if (a.a < .001) return a;
    vec3 c = hueRot(1. - a.rgb / a.a, 3.1416);
    c = c * vec3(.86, .8, 1.) + vec3(.05, 0., .1);
    c += .22 * pow(.5 + .5 * sin((uv.x + uv.y) * 5. + uTime * .7 + Hl.x * 4.), 12.);
    return vec4(c * a.a, a.a);
  }`,
} as const;
export type Edition = keyof typeof EDITIONS;
export const EDITION_NAMES: Record<Edition, string> = {
  none: 'Без ефекту',
  foil: 'Фольга — сталь і смуги',
  holo: 'Голограма — сітка й відлив',
  poly: 'Поліхром — веселка плямами',
  negative: 'Негатив',
};
const UNIFORMS = ['uRect', 'uView', 'uLight', 'uTexel', 'uBaseKind', 'uMetal', 'uBevel', 'uTilt', 'uScale', 'uRot', 'uWear', 'uTime', 'uBase', 'uInk'] as const;
type Program = { p: WebGLProgram; u: Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null> };

interface Entry {
  el: HTMLElement;
  layers: Layer[];
  textures: WebGLTexture[];
  /** Під який масштаб зроблено маски; null — ще не зроблено */
  scale: number | null;
  pad: number;
  tw: number;
  th: number;
}

interface FoilApi {
  add(el: HTMLElement, layers: Layer[]): () => void;
}
const Ctx = createContext<FoilApi | null>(null);

/** Поле навколо форми в масці: місце під розмиту висоту й ниточки, що виходять за рамку */
const PAD = 6;

export function FoilLayer({ children, scaleRef, lightRef }: { children: ReactNode; scaleRef: RefObject<number>; lightRef: RefObject<{ x: number; y: number; tilt: number } | null> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const entries = useRef(new Set<Entry>());
  const glRef = useRef<WebGL2RenderingContext | null>(null);
  // Реєстр живе до WebGL: ефекти наклейок спрацьовують раніше за ефект цього шару
  const [api] = useState<FoilApi>(() => ({
    add: (el, layers) => {
      const entry: Entry = { el, layers, textures: [], scale: null, pad: PAD, tw: 0, th: 0 };
      entries.current.add(entry);
      return () => {
        entries.current.delete(entry);
        for (const t of entry.textures) glRef.current?.deleteTexture(t);
      };
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current!;
    const registry = entries.current;
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
    if (!gl) return; // без WebGL2 наклейки лишаються пласкими (CSS-фон у Sticker)
    // Програми ефектів збираємо, коли ефект уперше трапився; без базової — фольги немає зовсім
    const programs = new Map<Edition, Program | null>();
    const compiled = (fx: Edition): Program | null => {
      if (!programs.has(fx)) {
        try {
          const p = program(gl, FS_HEAD + EDITIONS[fx] + FS_MAIN);
          programs.set(fx, { p, u: Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(p, n)])) as Program['u'] });
        } catch (error) {
          console.warn(`Ефект ${fx} вимкнено: шейдер не зібрався`, error);
          programs.set(fx, null);
        }
      }
      return programs.get(fx) ?? null;
    };
    if (!compiled('none')) return;
    glRef.current = gl;
    document.documentElement.classList.add('foil-on');
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    let fontsReady = false;
    void document.fonts.ready.then(() => {
      fontsReady = true;
      for (const e of entries.current) e.scale = null;
    });
    let raf = 0;
    let lastK = 0, settledAt = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const W = canvas.clientWidth, H = canvas.clientHeight;
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      const k = scaleRef.current ?? 1;
      // Маски перемальовуємо, коли масштаб змінився помітно і полотно трохи постояло
      if (k !== lastK) {
        lastK = k;
        settledAt = now;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const light = lightRef.current;
      let current: Program | null = null;
      // Перемикання програми: загальні для кадру uniform-и — заново
      const select = (fx: Edition) => {
        const pr = compiled(fx) ?? compiled('none')!;
        if (pr === current) return pr;
        current = pr;
        gl.useProgram(pr.p);
        gl.uniform2f(pr.u.uView, W, H);
        gl.uniform2f(pr.u.uLight, light ? light.x : W * 0.3, light ? light.y : H * 0.2);
        gl.uniform1f(pr.u.uTilt, light?.tilt ?? 0);
        gl.uniform1f(pr.u.uTime, now / 1000);
        return pr;
      };
      const host = canvas.getBoundingClientRect();
      let budget = 6; // не більше кількох растеризацій за кадр — полотно не смикається
      for (const e of entries.current) {
        const r = e.el.getBoundingClientRect();
        if (r.width < 1 || r.right < host.left - 40 || r.left > host.right + 40 || r.bottom < host.top - 40 || r.top > host.bottom + 40) continue;
        const want = k * dpr;
        if (fontsReady && budget > 0 && (e.scale === null || (Math.abs(want / e.scale - 1) > 0.2 && now - settledAt > 150))) {
          raster(gl, e, want);
          budget--;
        }
        if (e.scale === null) continue;
        const fx = (e.el.dataset.fx ?? 'none') as Edition;
        const { u } = select(fx in EDITIONS ? fx : 'none');
        // Центр повернутого елемента = центр його обгортки; розмір — CSS-розмір × масштаб полотна
        const cx = r.left - host.left + r.width / 2, cy = r.top - host.top + r.height / 2;
        const w = (e.el.offsetWidth + 2 * e.pad) * k, h = (e.el.offsetHeight + 2 * e.pad) * k;
        gl.uniform4f(u.uRect, cx, cy, w, h);
        gl.uniform1f(u.uRot, (Number(e.el.dataset.rotate ?? 0) * Math.PI) / 180);
        gl.uniform1f(u.uScale, k);
        gl.uniform1f(u.uWear, Number(e.el.dataset.wear ?? 0));
        gl.uniform2f(u.uTexel, 1 / e.tw, 1 / e.th);
        for (let i = 0; i < e.layers.length; i++) {
          const L = e.layers[i];
          gl.bindTexture(gl.TEXTURE_2D, e.textures[i]);
          gl.uniform1f(u.uBevel, (L.dome ?? 1.2) * e.scale * 1.6);
          gl.uniform1f(u.uBaseKind, L.baseKind ?? 0);
          gl.uniform1f(u.uMetal, L.metal ?? 0);
          gl.uniform3fv(u.uBase, L.base ?? [1, 1, 1]);
          gl.uniform3fv(u.uInk, L.ink ?? [0.05, 0.09, 0.21]);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
      }
    };
    raf = requestAnimationFrame(frame);
    // Втрата контексту (драйвер, сон ноутбука): зупиняємось і лишаємо пласкі наклейки
    const lost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(raf);
      glRef.current = null;
      document.documentElement.classList.remove('foil-on');
    };
    canvas.addEventListener('webglcontextlost', lost);
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('webglcontextlost', lost);
      document.documentElement.classList.remove('foil-on');
      if (glRef.current) {
        for (const e of registry) {
          for (const t of e.textures) gl.deleteTexture(t);
          e.textures = [];
          e.scale = null;
        }
        gl.deleteBuffer(buffer);
        for (const pr of programs.values()) if (pr) gl.deleteProgram(pr.p);
      }
      glRef.current = null;
    };
  }, [scaleRef, lightRef]);

  return (
    <Ctx.Provider value={api}>
      {children}
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
    </Ctx.Provider>
  );
}

/** Реєструє елемент як наклейку; маски перемальовуються, коли змінюються шари */
export function useFoil(ref: RefObject<HTMLElement | null>, layers: Layer[], key: string) {
  const ctx = useContext(Ctx);
  useEffect(() => {
    if (!ctx || !ref.current) return;
    return ctx.add(ref.current, layers);
    // layers перебудовуються щорендеру; ключ каже, коли вони справді інші
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx, ref, key]);
}

function program(gl: WebGL2RenderingContext, fs: string): WebGLProgram {
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'шейдер не зібрався');
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(p, 0, 'aP');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'програма не злінкувалась');
  return p;
}

/** Маски всіх шарів наклейки під масштаб `k` (пікселів маски на CSS px) */
function raster(gl: WebGL2RenderingContext, e: Entry, k: number) {
  const cw = e.el.offsetWidth, ch = e.el.offsetHeight;
  const w = Math.max(2, Math.ceil((cw + 2 * e.pad) * k)), h = Math.max(2, Math.ceil((ch + 2 * e.pad) * k));
  const family = getComputedStyle(e.el).fontFamily;
  e.layers.forEach((layer, i) => {
    const cv = [0, 1, 2, 3].map(() => {
      const c = new OffscreenCanvas(w, h).getContext('2d')!;
      c.fillStyle = c.strokeStyle = '#fff';
      return c;
    });
    const [R, G, B, A] = cv;
    for (const c of [R, G, B]) {
      c.setTransform(k, 0, 0, k, e.pad * k, e.pad * k);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
    }
    layer.draw({
      R: R as unknown as CanvasRenderingContext2D,
      G: G as unknown as CanvasRenderingContext2D,
      B: B as unknown as CanvasRenderingContext2D,
      w: cw,
      h: ch,
      font: (weight, px) => `${weight} ${px}px ${family}`,
    });
    // Висота — розмита форма основи й металу: фаска по краю, у емалі — опуклість
    A.filter = `blur(${(layer.dome ?? 1.2) * k}px)`;
    A.drawImage(R.canvas, 0, 0);
    A.drawImage(G.canvas, 0, 0);
    const d = cv.map((c) => c.getImageData(0, 0, w, h).data);
    const out = new Uint8Array(w * h * 4);
    for (let j = 0; j < w * h * 4; j += 4) {
      out[j] = d[0][j + 3];
      out[j + 1] = d[1][j + 3];
      out[j + 2] = d[2][j + 3];
      out[j + 3] = d[3][j + 3];
    }
    const tex = e.textures[i] ?? gl.createTexture();
    e.textures[i] = tex;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, out);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  });
  e.tw = w;
  e.th = h;
  e.scale = k;
}
