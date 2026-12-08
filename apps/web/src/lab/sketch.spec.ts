import { describe, expect, it } from 'bun:test';
import { handRect, rng, scribble } from './sketch';

describe('ескіз від руки', () => {
  it('той самий seed дає той самий штрих — сервер і браузер малюють однаково', () => {
    expect(handRect(rng('c98e4410'), 0, 0, 173, 136)).toBe(handRect(rng('c98e4410'), 0, 0, 173, 136));
    expect(scribble(rng('a'), 0, 0, 100)).not.toBe(scribble(rng('b'), 0, 0, 100));
  });

  it('хвилястий рядок не виходить за задану ширину', () => {
    const xs = [...scribble(rng('w'), 10, 5, 120).matchAll(/[ML](-?[\d.]+) /g)].map((m) => Number(m[1]));
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(10);
    expect(Math.max(...xs)).toBeLessThanOrEqual(130);
  });
});
