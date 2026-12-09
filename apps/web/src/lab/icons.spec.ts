import { describe, expect, test } from 'bun:test';
import { plusCheck, type Line } from './icons';

const ends = ({ x, y, a, l }: Line) => {
  const r = (a * Math.PI) / 180;
  const dx = (Math.cos(r) * l) / 2;
  const dy = (Math.sin(r) * l) / 2;
  return [
    [x - dx, y - dy],
    [x + dx, y + dy],
  ];
};
const near = (p: number[], q: number[]) => {
  expect(p[0]).toBeCloseTo(q[0], 1);
  expect(p[1]).toBeCloseTo(q[1], 1);
};
const has = (line: Line, a: number[], b: number[]) => {
  const [p, q] = ends(line);
  const d = (u: number[], v: number[]) => Math.hypot(u[0] - v[0], u[1] - v[1]);
  if (d(p, a) < d(p, b)) {
    near(p, a);
    near(q, b);
  } else {
    near(p, b);
    near(q, a);
  }
};

describe('плюс → галочка', () => {
  test('на початку — плюс, наприкінці — галочка', () => {
    const [v0, h0] = plusCheck(0);
    has(v0, [12, 5], [12, 19]);
    has(h0, [5, 12], [19, 12]);
    const [v1, h1] = plusCheck(1);
    has(v1, [9.5, 17], [19, 7]);
    has(h1, [5, 12.5], [9.5, 17]);
  });

  test('спершу коротшає лише горизонталь, вертикаль не рухається', () => {
    const [v, h] = plusCheck(0.4);
    has(v, [12, 5], [12, 19]);
    expect(h.a).toBeCloseTo(0, 5);
    expect(h.l).toBeCloseTo(Math.hypot(4.5, 4.5), 5);
  });

  test('горизонталь прикріплена до вертикалі: точка кріплення завжди на ній, кут між ними сталий', () => {
    for (let t = 0; t <= 1.0001; t += 0.05) {
      const [v, h] = plusCheck(t);
      const p2 = Math.min(1, Math.max(0, (t - 0.4) / 0.6));
      const ux = Math.cos((v.a * Math.PI) / 180);
      const uy = Math.sin((v.a * Math.PI) / 180);
      // Точка кріплення лежить на вертикалі: центр горизонталі відстоїть від неї рівно на свій зсув
      // уздовж себе (від середини на початку до половини довжини наприкінці)
      const dist = Math.abs((h.x - v.x) * uy - (h.y - v.y) * ux);
      const rel = ((h.a - v.a) * Math.PI) / 180;
      const eased = p2 < 0.5 ? 4 * p2 ** 3 : 1 - (-2 * p2 + 2) ** 3 / 2;
      expect(dist).toBeCloseTo((h.l / 2) * eased * Math.abs(Math.sin(rel)), 6);
      expect(h.a - v.a).toBeGreaterThan(-90.001);
      expect(h.a - v.a).toBeLessThan(-88.4);
    }
  });
});
