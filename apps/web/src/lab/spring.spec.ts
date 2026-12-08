import { describe, expect, it } from 'bun:test';
import { HOVER_X, landing, REEL, reelRow, rubberBand, stepSpring, stretched, flickVelocity, wheelStep, type Spring } from './spring';

function run(s: Spring, target: number, omega: number, zeta: number) {
  let peak = s.x;
  let frames = 0;
  while (stepSpring(s, target, omega, zeta, 1 / 60) && frames < 1000) {
    peak = Math.max(peak, s.x);
    frames++;
  }
  return { peak, frames };
}

describe('stepSpring', () => {
  it('settles exactly on the target', () => {
    const s = { x: 0, v: 0 };
    const { frames } = run(s, 10, REEL.settle.omega, REEL.settle.zeta);
    expect(s).toEqual({ x: 10, v: 0 });
    expect(frames).toBeLessThan(120);
  });

  it('overdamped spring does not overshoot, the hover spring does', () => {
    expect(run({ x: 0, v: 0 }, 1, REEL.settle.omega, REEL.settle.zeta).peak).toBeLessThanOrEqual(1);
    expect(run({ x: 0, v: 0 }, 1, HOVER_X.omega, HOVER_X.zeta).peak).toBeGreaterThan(1.1);
  });
});

describe('reel', () => {
  it('rubber band never passes its limit and grows with the pull', () => {
    expect(rubberBand(1000, 3, 0.5)).toBeLessThan(3);
    expect(rubberBand(2, 3, 0.5)).toBeGreaterThan(rubberBand(1, 3, 0.5));
    expect(rubberBand(-2, 3, 0.5)).toBe(-rubberBand(2, 3, 0.5));
    expect(stretched(5, 0, 9)).toBe(5);
    expect(stretched(11, 0, 9)).toBeLessThan(11);
  });

  it('a flick lands on a whole entry inside the range', () => {
    expect(landing(4.2, 0, 0, 9)).toBe(4);
    expect(landing(4.2, 9, 0, 9)).toBe(7);
    expect(landing(4.2, 90, 0, 9)).toBe(9);
    expect(landing(4.2, -90, 0, 9)).toBe(0);
  });

  it('one mouse-wheel notch turns exactly one row', () => {
    const w = { acc: 0, last: -Infinity };
    expect(wheelStep(w, 100, 0, 0)).toBe(1);
    expect(wheelStep(w, 100, 0, 20)).toBe(0);
    expect(wheelStep(w, -120, 0, 100)).toBe(-1);
    expect(wheelStep(w, 3, 1, 200)).toBe(1);
  });

  it('a trackpad needs 100 px a row and its momentum does not spin the reel', () => {
    const w = { acc: 0, last: -Infinity };
    let turned = 0;
    // 1 с інерції: подія кожні 16 мс по 12 px
    for (let t = 0; t < 1000; t += 16) turned += wheelStep(w, 12, 0, t);
    expect(turned).toBeGreaterThan(0);
    expect(turned).toBeLessThanOrEqual(6);
  });

  it('a real pull flicks, a nudge or a pause before release only snaps', () => {
    const pull = [
      { t: 0, raw: 0 },
      { t: 50, raw: 0.5 },
    ];
    expect(flickVelocity(pull, 60, 2)).toBe(10);
    // ледь зачепили — лише стає на місце
    expect(flickVelocity(pull, 60, 0.5)).toBe(0);
    // зупинились перед відпусканням
    expect(flickVelocity(pull, 200, 2)).toBe(0);
    // один ривок між двома близькими подіями — не кидок
    expect(flickVelocity([{ t: 0, raw: 0 }, { t: 10, raw: 1 }], 15, 1)).toBe(0);
    // сильний ривок обмежено
    expect(flickVelocity([{ t: 0, raw: 0 }, { t: 40, raw: 4 }], 45, 4)).toBe(20);
  });

  it('rows fade with the drum and vanish past 90°', () => {
    expect(reelRow(0)).toEqual({ angle: 0, opacity: 1, visible: true });
    expect(reelRow(2).opacity).toBeLessThan(reelRow(1).opacity);
    expect(reelRow(5).visible).toBe(false);
  });
});
