import { describe, expect, test } from 'bun:test';
import type { ProductSummaryDto } from '@/api/generated/model';
import { SAMPLES_DE, SAMPLES_UA, toLab } from './data';

const product = (over: Partial<ProductSummaryDto> = {}): ProductSummaryDto => ({
  id: 'p1',
  name: 'Молоко 2,5% 900 г',
  brand: null,
  category: null,
  variantLabel: null,
  imageUrl: 'https://example.com/a.jpg',
  images: [],
  variantsCount: 1,
  chainsCount: 3,
  listingsCount: 3,
  chains: [],
  prices: [{ currency: 'UAH', min: 41.9, max: 49.9, minChain: 'АТБ', minRegular: 45.5 }],
  onPromo: true,
  ...over,
});

describe('toLab', () => {
  test('бере першу валюту: найнижчу ціну, звичайну й мережу', () => {
    expect(toLab(product())).toMatchObject({ id: 'p1', price: 41.9, oldPrice: 45.5, currency: 'UAH', chain: 'АТБ', chains: 3 });
  });

  test('без цін — null', () => {
    expect(toLab(product({ prices: [] }))).toBeNull();
  });
});

test('зразки мають унікальні id у форматі uuid', () => {
  const ids = [...SAMPLES_UA, ...SAMPLES_DE].map((p) => p.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const id of ids) expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
});
