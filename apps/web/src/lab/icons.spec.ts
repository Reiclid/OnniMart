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

  test('хвостик прикріплений: його пряма перетинає довгу лінію в межах відрізка, кут між ними сталий', () => {
    for (let t = 0; t <= 1.0001; t += 0.02) {
      const [v, h] = plusCheck(t);
      const ux = Math.cos((v.a * Math.PI) / 180);
      const uy = Math.sin((v.a * Math.PI) / 180);
      const hx = Math.cos((h.a * Math.PI) / 180);
      const hy = Math.sin((h.a * Math.PI) / 180);
      // Перетин прямих: v + u·s = h + e·r
      const det = ux * -hy - uy * -hx;
      const s = ((h.x - v.x) * -hy - (h.y - v.y) * -hx) / det;
      expect(Math.abs(s)).toBeLessThanOrEqual(v.l / 2 + 1e-9);
      expect(h.a - v.a).toBeGreaterThan(-90.001);
      expect(h.a - v.a).toBeLessThan(-88.4);
    }
  });

  test('рух без зупинок між діями: усередині кожен крок щось зрушує', () => {
    const pts = (t: number) => plusCheck(t).flatMap(ends).flat();
    for (let t = 0.1; t < 0.9; t += 0.01) {
      const a = pts(t);
      const b = pts(t + 0.01);
      const moved = a.reduce((m, x, i) => m + Math.abs(b[i] - x), 0);
      expect(moved).toBeGreaterThan(0.02);
    }
  });

  test('без ривків: за 1 % часу жоден кінець не стрибає далі ніж на 0,5', () => {
    const pts = (t: number) => plusCheck(t).flatMap(ends).flat();
    for (let t = 0; t < 1; t += 0.01) {
      const a = pts(t);
      const b = pts(t + 0.01);
      for (let i = 0; i < a.length; i++) expect(Math.abs(b[i] - a[i])).toBeLessThan(0.5);
    }
  });
});
