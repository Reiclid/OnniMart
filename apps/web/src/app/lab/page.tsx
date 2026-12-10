import type { Metadata } from 'next';
import { getProducts } from '@/api/generated/catalog/catalog';
import { Lab } from '@/lab/Lab';
import type { LabProduct } from '@/lab/card';
import { SAMPLES_DE, SAMPLES_UA, toLab } from '@/lab/data';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'OnniMart · лабораторія дизайну', robots: { index: false } };

async function load(country: 'UA' | 'DE'): Promise<LabProduct[] | null> {
  try {
    const { data } = await getProducts({ multiChain: true, country, pageSize: 24 }, { signal: AbortSignal.timeout(4000) });
    const items = data.items.map(toLab).filter((p): p is LabProduct => p !== null && p.imageUrl !== null);
    return items.length ? items : null;
  } catch (error) {
    console.warn(`Лабораторія: API не віддало товари (${country}), показую зразки`, error);
    return null;
  }
}

/** Лабораторія дизайну (`/lab`): полотно зі справжніми компонентами вітрини й шейдерами наклейок */
export default async function LabPage() {
  const [ua, de] = await Promise.all([load('UA'), load('DE')]);
  return <Lab products={ua ?? SAMPLES_UA} euro={de ?? SAMPLES_DE} live={ua !== null} />;
}
