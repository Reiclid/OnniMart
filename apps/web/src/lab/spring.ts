// Пружини й рух барабана. `stepSpring` і константи PRESS / HOVER_X / HOVER_Y перенесено з
// Liquid Glass UI, src/components/liquid-glass/controls/glass/physics.ts
// (https://github.com/bilalgursen/liquid-glass). Числа барабана — з коментарів glass-date-reel.tsx
// того самого проєкту; код барабана наш.
//
// MIT License. Copyright (c) 2026 Bilal Abdullah Gürşen.
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
// associated documentation files (the "Software"), to deal in the Software without restriction,
// including without limitation the rights to use, copy, modify, merge, publish, distribute,
// sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions: The above copyright notice and this
// permission notice shall be included in all copies or substantial portions of the Software.
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT
// NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
// NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
// DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

export type Spring = { x: number; v: number };
export type SpringConfig = { omega: number; zeta: number };

/** Згасна пружина до `target` (omega — швидкість, zeta — гасіння; 1 — критичне). Повертає true, поки рухається. */
export function stepSpring(s: Spring, target: number, omega: number, zeta: number, dt: number) {
  const d = s.x - target;
  if (zeta > 0.9995) {
    const b = s.v + omega * d;
    const e = Math.exp(-omega * dt);
    s.x = target + (d + b * dt) * e;
    s.v = (s.v - omega * b * dt) * e;
  } else {
    const wd = omega * Math.sqrt(1 - zeta * zeta);
    const b = (s.v + zeta * omega * d) / wd;
    const e = Math.exp(-zeta * omega * dt);
    const cos = Math.cos(wd * dt);
    const sin = Math.sin(wd * dt);
    const x = (d * cos + b * sin) * e;
    s.x = target + x;
    s.v = e * wd * (b * cos - d * sin) - zeta * omega * x;
  }
  const settled = Math.abs(s.x - target) < 5e-4 * Math.max(1, Math.abs(target)) && Math.abs(s.v) < 0.005;
  if (settled) {
    s.x = target;
    s.v = 0;
  }
  return !settled;
}

/** Натискання: швидко, з легким відскоком */
export const PRESS: SpringConfig = { omega: 16, zeta: 0.6 };
/** Ширина й висота на різних швидкостях і з малим гасінням: перескакують не в фазі — «крапля» */
export const HOVER_X: SpringConfig = { omega: 17, zeta: 0.42 };
export const HOVER_Y: SpringConfig = { omega: 12, zeta: 0.34 };

/**
 * Барабан (у рядках). angle — на скільки градусів повертає барабан один рядок; radius — радіус у
 * рядках; depth — відстань ока в радіусах; fade — прозорість cos(кута)^fade; settle — пружина для дотику
 * й появи; wheel — жорсткіша пружина для колеса; stretch — гумка за краями; stagger — с між барабанами на появі.
 */
export const REEL = {
  angle: 20,
  radius: 3.36,
  depth: 4,
  fade: 1.5,
  settle: { omega: 17.5, zeta: 1.04 },
  wheel: { omega: 26, zeta: 1 },
  stretch: { limit: 3, resistance: 0.5 },
  stagger: 0.07,
} as const;

/** Гумка, як в iOS: що далі тягнеш, то менше рухається; ніколи не більше за `limit` */
export function rubberBand(d: number, limit: number, resistance: number) {
  const a = Math.abs(d);
  return Math.sign(d) * (1 - 1 / ((a * resistance) / limit + 1)) * limit;
}

/** Позиція з гумкою за межами [min, max] */
export function stretched(pos: number, min: number, max: number) {
  const { limit, resistance } = REEL.stretch;
  if (pos < min) return min + rubberBand(pos - min, limit, resistance);
  if (pos > max) return max + rubberBand(pos - max, limit, resistance);
  return pos;
}

/**
 * Магнітні фіксатори барабана: одна фізика на весь рух після відпускання. Кожне значення тягне до
 * себе з силою pull·sin(2πx)/2π — на швидкості це лише смикає обертання, а коли барабан сповільнюється,
 * найближчий магніт його ловить. Тертя (`friction`) гасить вільне обертання; `hold` — додаткове
 * гасіння на малій швидкості, щоб упіймане значення стало з одним невеликим відскоком. За краями
 * списку — жорстка стінка з критичним гасінням.
 */
export const DETENT = { pull: 196, friction: 2.4, hold: 20, holdSpeed: 1.5, wall: 500, stick: 0.55 };

const TAU = Math.PI * 2;

/** Крок фізики фіксаторів; повертає true, поки рухається. Зупиняється рівно на цілому значенні. */
export function stepDetent(s: Spring, dt: number, min: number, max: number) {
  const steps = 4;
  const h = dt / steps;
  const wallDamp = 2 * Math.sqrt(DETENT.wall);
  for (let i = 0; i < steps; i++) {
    let a: number;
    if (s.x < min) a = -DETENT.wall * (s.x - min) - wallDamp * s.v;
    else if (s.x > max) a = -DETENT.wall * (s.x - max) - wallDamp * s.v;
    else a = (-DETENT.pull * Math.sin(TAU * s.x)) / TAU - (DETENT.friction + DETENT.hold * Math.exp(-Math.abs(s.v) / DETENT.holdSpeed)) * s.v;
    s.v += a * h;
    s.x += s.v * h;
  }
  const r = Math.min(max, Math.max(min, Math.round(s.x)));
  if (Math.abs(s.x - r) < 0.002 && Math.abs(s.v) < 0.05) {
    s.x = r;
    s.v = 0;
    return false;
  }
  return true;
}

/** Під пальцем барабан «липне» до значень: біля цілого рухається повільніше, між ними — швидше */
export function magnetize(raw: number, min: number, max: number) {
  if (raw < min || raw > max) return stretched(raw, min, max);
  return raw - (DETENT.stick * Math.sin(TAU * raw)) / TAU;
}

/** Рядок барабана на відстані `offset` рядків від смуги вибору */
export function reelRow(offset: number) {
  const angle = offset * REEL.angle;
  const cos = Math.cos((angle * Math.PI) / 180);
  return { angle, opacity: cos > 0 ? cos ** REEL.fade : 0, visible: Math.abs(angle) < 90 };
}

export type WheelState = { acc: number; last: number };

/**
 * Скільки рядків повернути на подію колеса (змінює `w`). Поштовх колеса миші (рядки або ≥ 50 px) —
 * рівно один рядок, не частіше ніж раз на 45 мс. Тачпад накопичує 100 px на рядок, а після кроку
 * 90 мс нічого не бере: інерція жесту не розкручує барабан.
 */
export function wheelStep(w: WheelState, deltaY: number, deltaMode: number, now: number) {
  const notch = deltaMode !== 0 || Math.abs(deltaY) >= 50;
  if (now - w.last < (notch ? 45 : 90)) {
    w.acc = 0;
    return 0;
  }
  w.acc = notch ? deltaY : w.acc + deltaY;
  if (!notch && Math.abs(w.acc) < 100) return 0;
  const step = Math.sign(w.acc);
  w.acc = 0;
  w.last = now;
  return step;
}

/**
 * Швидкість барабана (рядків/с) у мить відпускання — з нею він іде у фізику фіксаторів. 0, якщо
 * барабан ледь зачепили (< ½ рядка) або рука зупинилась перед відпусканням (> 50 мс). Швидкість
 * міряється за ≥ 30 мс, щоб один ривок миші між двома подіями не дав стрибка; не більше 30 рядків/с.
 */
export function flickVelocity(samples: { t: number; raw: number }[], upTime: number, travelled: number) {
  if (samples.length < 2 || Math.abs(travelled) < 0.5) return 0;
  const a = samples[0];
  const b = samples[samples.length - 1];
  if (upTime - b.t > 50 || b.t - a.t < 30) return 0;
  const v = ((b.raw - a.raw) / (b.t - a.t)) * 1000;
  return Math.sign(v) * Math.min(Math.abs(v), 30);
}

export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Цикл кадрів, що крутиться лише поки `step` повертає true */
export function frameLoop(step: (dt: number) => boolean) {
  let raf = 0;
  let last = 0;
  const tick = (t: number) => {
    const dt = last ? Math.min((t - last) / 1000, 1 / 30) : 1 / 60;
    last = t;
    raf = step(dt) ? requestAnimationFrame(tick) : 0;
  };
  return {
    start() {
      if (raf) return;
      last = 0;
      raf = requestAnimationFrame(tick);
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}
