import type { ProductSummaryDto } from '@/api/generated/model';
import { splitProductName } from '@/lib/format';
import type { LabProduct } from './card';

const sample = (id: string, name: string, brand: string | null, price: number, oldPrice: number | null, currency: string, chain: string, chains: number): LabProduct => ({
  id,
  name,
  brand,
  imageUrl: null,
  images: [],
  price,
  oldPrice,
  currency,
  chain,
  chains,
});

/** Зразки, якщо API не запущено: полотно відкривається й без бекенду */
export const SAMPLES_UA: LabProduct[] = [
  sample('c98e4410-5a1f-4c2e-9d61-0b7f3e2a1c01', 'Coca-Cola Zero 0,5 л', 'Coca-Cola', 31.49, 36.9, 'UAH', 'АТБ', 3),
  sample('e02b8f6a-77c3-4b1e-8a0f-5d2c9e4b7a02', 'Шоколад молочний альпійський 100 г', 'Milka', 39.9, null, 'UAH', 'Auchan', 5),
  sample('4b1d9c27-0e8a-4f53-b6c2-91a7d3e5f803', 'Сирок глазурований ваніль 36 г', 'Lacmi', 18.99, 22.5, 'UAH', 'Сільпо', 4),
  sample('a7f3e915-2c4d-4e8b-9f10-63b8c2d4e504', 'Вода мінеральна негазована 1,5 л', 'Моршинська', 24.6, null, 'UAH', 'Novus', 6),
  sample('5e9c0d82-b3a1-4c7f-8e26-7d4f1a9b3c05', 'Йогурт грецький 2% 350 г', 'Галичина', 54.9, 61.2, 'UAH', 'Varus', 3),
  sample('0d6a2f4e-91b7-4d3c-a5e8-2c9f7b1e4d06', 'Кава мелена Арабіка 250 г', 'Lavazza', 219, null, 'UAH', 'Metro', 7),
  sample('93c7b5a1-4e2d-4f6a-8b09-1e5d3c7a9f07', 'Чіпси зі смаком сиру 133 г', "Lay's", 64.5, 79.9, 'UAH', 'Фора', 2),
  sample('1f8e6c3b-7a5d-4b2e-9c41-8d0a6f2e5b08', 'Масло вершкове 82,5% 180 г', 'Яготинське', 89.9, null, 'UAH', 'АТБ', 6),
  sample('6b2a9e7d-3c1f-4a8e-b5d0-4f7c2e9a1d09', 'Банани, 1 кг', null, 59.9, null, 'UAH', 'Сільпо', 8),
  sample('d4e1a7c9-8b3f-4e2d-a6c5-0b9e3f7d2a10', 'Сік апельсиновий 1 л', 'Sandora', 69.9, 84.9, 'UAH', 'Novus', 5),
];

export const SAMPLES_DE: LabProduct[] = [
  sample('2c7e9a4f-1b3d-4e6a-8f5c-9d2b7e1a3c11', 'Vollmilch 3,5 % 1 l', 'Weihenstephan', 1.19, 1.39, 'EUR', 'Lidl', 4),
  sample('8a5d3f1c-6e2b-4a9d-b7e0-3c1f9a5d7e12', 'Haferflocken kernig 500 g', 'Kölln', 1.99, null, 'EUR', 'Kaufland', 6),
  sample('f1b7c5e3-9d4a-4c2b-8e6f-7a3d1b9c5e13', 'Mineralwasser still 1,5 l', 'Gerolsteiner', 0.89, null, 'EUR', 'PENNY', 5),
];

/** Товар каталогу → картка лабораторії; без жодної ціни — null */
export function toLab(p: ProductSummaryDto): LabProduct | null {
  const price = p.prices[0];
  if (!price) return null;
  return {
    id: p.id,
    name: splitProductName(p.name, p.brand).title,
    brand: p.brand,
    imageUrl: p.imageUrl,
    images: p.images,
    price: price.min,
    oldPrice: price.minRegular,
    currency: price.currency,
    chain: price.minChain,
    chains: p.chainsCount,
  };
}
