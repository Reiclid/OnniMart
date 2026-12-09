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

  test('1) горизонталь втягується справа: хвостик ліворуч тримається за середину вертикалі', () => {
    const [v, h] = plusCheck(0.3);
    has(v, [12, 5], [12, 19]);
    has(h, [12 - Math.hypot(4.5, 4.5), 12], [12, 12]);
  });

  test('2) повертаються разом: хвостик лишається на середині довгої лінії й дивиться вгору-ліворуч', () => {
    const [v, h] = plusCheck(0.65);
    const [, inner] = ends(h);
    near(inner, [v.x, v.y]);
    const [outer] = ends(h);
    expect(outer[0]).toBeLessThan(inner[0]);
    expect(outer[1]).toBeLessThan(inner[1]);
  });

  test('від другої дії хвостик прикріплений: правий кінець на довгій лінії, кут сталий', () => {
    for (let t = 0.3; t <= 1.0001; t += 0.05) {
      const [v, h] = plusCheck(t);
      const [, inner] = ends(h);
      const ux = Math.cos((v.a * Math.PI) / 180);
      const uy = Math.sin((v.a * Math.PI) / 180);
      expect(Math.abs((inner[0] - v.x) * uy - (inner[1] - v.y) * ux)).toBeLessThan(1e-9);
      expect(h.a - v.a).toBeGreaterThan(-90.001);
      expect(h.a - v.a).toBeLessThan(-88.4);
    }
  });
});
