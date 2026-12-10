import { describe, expect, test } from 'bun:test';
import { contrast, hexToOklch } from '@/design/color';
import { harmony, SCHEMES, vivid, type Scheme } from './palette';

const gap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

describe('harmony', () => {
  for (const scheme of Object.keys(SCHEMES) as Scheme[]) {
    test(`${scheme}: відтінки за схемою, напис читається`, () => {
      for (const hue of [0, 105, 250]) {
        const colors = harmony(scheme, hue);
        expect(colors).toHaveLength(SCHEMES[scheme].offsets.length);
        SCHEMES[scheme].offsets.forEach((o, i) => expect(gap(colors[i].hue, hue + o)).toBeLessThan(0.01));
        for (const c of colors) expect(contrast(c.plate, c.ink)).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});

test('vivid не зсуває відтінок обрізанням каналів', () => {
  for (const h of [30, 105, 200, 280]) expect(gap(hexToOklch(vivid(0.7, h)).h, h)).toBeLessThan(3);
});
