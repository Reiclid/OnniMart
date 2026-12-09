import { describe, expect, it } from 'bun:test';
import { rng, textLines } from './sketch';

describe('креслення', () => {
  it('той самий seed дає ті самі рядки — сервер і браузер малюють однаково', () => {
    expect(textLines(rng('c98e4410'), 0, 0, 173, 2)).toBe(textLines(rng('c98e4410'), 0, 0, 173, 2));
    expect(textLines(rng('a'), 0, 0, 100)).not.toBe(textLines(rng('b'), 0, 0, 100));
  });

  it('рядки-заглушки не виходять за задану ширину', () => {
    const d = textLines(rng('w'), 10, 5, 120, 3);
    const segs = [...d.matchAll(/M([\d.]+) [\d.]+h([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[1]) + Number(m[2])]);
    expect(Math.min(...segs.map((s) => s[0]))).toBeGreaterThanOrEqual(10);
    expect(Math.max(...segs.map((s) => s[1]))).toBeLessThanOrEqual(130.1);
  });
});
