'use client';

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { ProductImage } from '@/components/ProductImage';
import type { LabProduct } from './card';
import type { Palette } from './concept';

/**
 * Як вписати фото товару в пласке креслення.
 * Читабельні: фото в справжніх кольорах на плашці кольору «паперу» палітри; фото множиться
 * (multiply), тож його біле тло стає папером і плашка з товаром — одне ціле. Дизеринг — лише
 * в тіні й в анімації появи.
 * Графічні (для декору, анімацій, порожніх станів): SVG-фільтри перефарбовують фото у фарби
 * палітри. Фільтр не читає пікселі (на відміну від canvas), тож працює з фото будь-якого сайту.
 */

export type PhotoMode = 'plate' | 'shadow' | 'disc' | 'reveal' | 'photo' | 'silhouette' | 'poster' | 'dither' | 'halftone' | 'contour';

/** Читабельні — для карток; решта — графіка */
export const READABLE: PhotoMode[] = ['plate', 'shadow', 'disc', 'reveal'];

export const PHOTO_MODES: Record<PhotoMode, string> = {
  plate: 'Плашка-папір',
  shadow: 'Папір + тінь дизерингом',
  disc: 'Кругле вікно',
  reveal: 'Поява дизерингом',
  photo: 'Оригінал на білому',
  silhouette: 'Силует',
  poster: 'Постер у дві фарби',
  dither: 'Дизеринг у дві фарби',
  halftone: 'Растр',
  contour: 'Контур',
};

const hex = (c: string) => [1, 3, 5].map((i) => (parseInt(c.slice(i, i + 2), 16) / 255).toFixed(3));

/** Матриця порогів 4×4 (Байєр): сусідні пороги рознесені якнайдалі — рівномірний «шум» */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Растр 8×8: пороги ростуть від центру клітинки — крапка збільшується, як у друці */
const CLUSTER = (() => {
  const cells = Array.from({ length: 64 }, (_, i) => ({ i, d: Math.hypot((i % 8) + 0.5 - 4, Math.floor(i / 8) + 0.5 - 4) + i * 1e-4 }));
  const rank = new Array<number>(64);
  [...cells].sort((a, b) => a.d - b.d).forEach((c, r) => (rank[c.i] = r));
  return rank;
})();

/** Плитка порогів як SVG data URL: сірий (v + 0,5) / n */
function tile(values: number[]): { url: string; side: number } {
  const side = Math.sqrt(values.length);
  const rects = values.map((v, i) => {
    const g = Math.round(((v + 0.5) / values.length) * 255);
    return `<rect x="${i % side}" y="${Math.floor(i / side)}" width="1" height="1" fill="rgb(${g},${g},${g})"/>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}" shape-rendering="crispEdges">${rects.join('')}</svg>`;
  return { url: `data:image/svg+xml,${encodeURIComponent(svg)}`, side };
}
const BAYER_TILE = tile(BAYER), CLUSTER_TILE = tile(CLUSTER);

const svgUrl = (body: string, side: number) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}" shape-rendering="crispEdges">${body}</svg>`)}")`;

/** Маски розчинення: рівень k (0…16) відкриває клітинки Байєра з порогом < k */
const DISSOLVE = Array.from({ length: 17 }, (_, k) =>
  svgUrl(
    BAYER.map((v, i) => (v < k ? `<rect x="${i % 4}" y="${Math.floor(i / 4)}" width="1" height="1" fill="#fff"/>` : '')).join(''),
    4,
  ),
);

/** Заливка дизерингом для CSS: частка `level` (0…1) клітинок кольору `color`, крок 4 px */
export function ditherFill(color: string, level: number): CSSProperties {
  const k = Math.round(level * 16);
  const body = BAYER.map((v, i) => (v < k ? `<rect x="${i % 4}" y="${Math.floor(i / 4)}" width="1" height="1" fill="${color}"/>` : '')).join('');
  return { backgroundImage: svgUrl(body, 4), backgroundSize: '4px 4px' };
}

const LUM = '0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0 0 0 1 0';
/** Маска в каналі R → колір фарби з прозорістю = маска */
const paint = (c: string) => {
  const [r, g, b] = hex(c);
  return `0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} 1 0 0 0 0`;
};
/** Таблиця discrete з `bins` кошиків: 1 там, де яскравість у [from; to) */
const band = (from: number, to: number, bins = 30) => Array.from({ length: bins }, (_, i) => (i / bins >= from && i / bins < to ? 1 : 0)).join(' ');

/**
 * Порогова обробка плиткою порогів. Біле тло фото відрізаємо маскою. Темне тло: темні частини
 * товару — акцентом, світлі — чорнилом (`duo`, як ризографія у дві фарби) або лише темні —
 * чорнилом. Світле тло: темне — чорнилом, біле зникає саме.
 */
function Threshold({ p, t, cell, duo = false, color = p.ink }: { p: Palette; t: { url: string; side: number }; cell: number; duo?: boolean; color?: string }) {
  const tiles = (
    <>
      <feImage href={t.url} x={0} y={0} width={t.side * cell} height={t.side * cell} preserveAspectRatio="none" result="t" />
      <feTile in="t" result="tt" />
      <feComponentTransfer in="tt" result="itt">
        <feFuncR type="linear" slope={-1} intercept={1} />
      </feComponentTransfer>
    </>
  );
  // Фарба там, де покриття більше за поріг. Різницю рахуємо як a + b − 1 з доповненням порогу:
  // так альфа результату лишається 1 (з k4 = 0,5 вона б стала 0,5, і браузер обрізав би колір)
  const dots = (cover: string, thr: string, color: string, result: string) => (
    <>
      <feComposite in={cover} in2={thr} operator="arithmetic" k2={1} k3={1} k4={-1} />
      <feComponentTransfer>
        <feFuncR type="linear" slope={255} intercept={0} />
      </feComponentTransfer>
      <feColorMatrix type="matrix" values={paint(color)} result={result} />
    </>
  );
  return (
    <>
      <feColorMatrix type="matrix" values={LUM} result="g" />
      <feComponentTransfer in="g" result="m">
        <feFuncR type="discrete" tableValues={band(0, 0.93)} />
      </feComponentTransfer>
      <feComponentTransfer in="g" result="ig">
        <feFuncR type="linear" slope={-1} intercept={1} />
      </feComponentTransfer>
      <feComposite in="ig" in2="m" operator="arithmetic" k1={1} result="dark" />
      <feComposite in="g" in2="m" operator="arithmetic" k1={1.1} result="light" />
      {tiles}
      {duo && !p.light ? (
        <>
          {dots('dark', 'itt', p.accent, 'a')}
          {dots('light', 'tt', p.ink, 'b')}
          <feMerge>
            <feMergeNode in="a" />
            <feMergeNode in="b" />
          </feMerge>
        </>
      ) : (
        dots('dark', 'itt', color, 'a')
      )}
    </>
  );
}

/** Фільтри для всіх палітр; id — `ph-<режим>-<палітра>` */
export function PhotoDefs({ palettes }: { palettes: Palette[] }) {
  return (
    <svg width={0} height={0} className="absolute" aria-hidden>
      {palettes.map((p) => {
        const id = (m: PhotoMode) => `ph-${m}-${p.id}`;
        const f = { x: '0', y: '0', width: '100%', height: '100%', colorInterpolationFilters: 'sRGB' } as const;
        return (
          <g key={p.id}>
            <filter id={id('silhouette')} {...f}>
              <feColorMatrix type="matrix" values={LUM} />
              <feComponentTransfer>
                <feFuncR type="discrete" tableValues={band(0, 0.93)} />
              </feComponentTransfer>
              <feColorMatrix type="matrix" values={paint(p.ink)} />
            </filter>
            <filter id={id('poster')} {...f}>
              <feColorMatrix type="matrix" values={LUM} result="g" />
              <feComponentTransfer in="g">
                <feFuncR type="discrete" tableValues={p.light ? band(0, 0.32) : band(0.6, 0.93)} />
              </feComponentTransfer>
              <feColorMatrix type="matrix" values={paint(p.ink)} result="ink" />
              <feComponentTransfer in="g">
                <feFuncR type="discrete" tableValues={p.light ? band(0.32, 0.72) : band(0.25, 0.6)} />
              </feComponentTransfer>
              <feColorMatrix type="matrix" values={paint(p.accent)} result="acc" />
              <feMerge>
                <feMergeNode in="acc" />
                <feMergeNode in="ink" />
              </feMerge>
            </filter>
            <filter id={id('dither')} {...f}>
              <Threshold p={p} t={BAYER_TILE} cell={1} duo />
            </filter>
            <filter id={id('halftone')} {...f}>
              <Threshold p={p} t={CLUSTER_TILE} cell={1} />
            </filter>
            <filter id={id('reveal')} {...f}>
              <Threshold p={p} t={BAYER_TILE} cell={1} color={p.accent} />
            </filter>
            <filter id={id('shadow')} {...f}>
              <feColorMatrix type="matrix" values={LUM} />
              <feComponentTransfer result="half">
                <feFuncR type="discrete" tableValues={band(0, 0.93).replaceAll('1', '0.5')} />
              </feComponentTransfer>
              <feImage href={BAYER_TILE.url} x={0} y={0} width={4} height={4} preserveAspectRatio="none" result="t" />
              <feTile in="t" result="tt" />
              <feComponentTransfer in="tt" result="itt">
                <feFuncR type="linear" slope={-1} intercept={1} />
              </feComponentTransfer>
              <feComposite in="half" in2="itt" operator="arithmetic" k2={1} k3={1} k4={-1} />
              <feComponentTransfer>
                <feFuncR type="linear" slope={255} intercept={0} />
              </feComponentTransfer>
              <feColorMatrix type="matrix" values={paint(p.accent)} />
              <feOffset dx={6} dy={5} />
            </filter>
            <filter id={id('contour')} {...f}>
              <feColorMatrix type="saturate" values="0" />
              <feConvolveMatrix order={3} kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" preserveAlpha />
              <feColorMatrix type="matrix" values={`0 0 0 0 ${hex(p.ink).join(' 0 0 0 0 ')} 2.6 2.6 2.6 0 -0.12`} />
            </filter>
          </g>
        );
      })}
    </svg>
  );
}

const CHAMFER = 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)';

/** Плашка кольору паперу: кут зрізаний, як у кнопок, або коло */
function Plate({ p, round, className, children }: { p: Palette; round?: boolean; className: string; children: ReactNode }) {
  return (
    <div className={`absolute isolate overflow-hidden ${className}`} style={{ background: p.paper, ...(round ? { borderRadius: '50%' } : { clipPath: CHAMFER }) }}>
      {children}
    </div>
  );
}

/** Поява: друк дизерингом акцентом розчиняється у фото за 16 кроків Байєра; повторюється в лабораторії */
function Reveal({ img, p }: { img: (cls: string) => ReactNode; p: Palette }) {
  const [k, setK] = useState(16);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0, timer = 0;
    const run = () => {
      const start = performance.now();
      const step = (now: number) => {
        const v = Math.max(0, Math.min(16, Math.floor((now - start - 500) / 50)));
        setK(v);
        if (v < 16) raf = requestAnimationFrame(step);
        else timer = window.setTimeout(run, 2600);
      };
      raf = requestAnimationFrame(step);
    };
    timer = window.setTimeout(run, 400);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, []);
  const mask = k < 16 ? { maskImage: DISSOLVE[k], WebkitMaskImage: DISSOLVE[k], maskSize: '4px 4px', WebkitMaskSize: '4px 4px' } : {};
  return (
    <>
      <div className="absolute inset-2" style={{ filter: `url(#ph-reveal-${p.id})` }}>
        {img('bg-transparent!')}
      </div>
      <div className="absolute inset-2" style={{ mixBlendMode: 'multiply', ...mask }}>
        {img('bg-transparent!')}
      </div>
    </>
  );
}

/** Фото в обраній обробці; у графічних наведення показує оригінал */
export function Treated({ product, p, mode, className }: { product: LabProduct; p: Palette; mode: PhotoMode; className: string }) {
  const img = (cls: string) => <ProductImage src={product.imageUrl} fallbacks={product.images} className={`absolute! inset-0 rounded-none! ${cls}`} />;
  const paper = <div className="absolute inset-2" style={{ mixBlendMode: 'multiply' }}>{img('bg-transparent!')}</div>;
  if (mode === 'plate') return <Plate p={p} className={className}>{paper}</Plate>;
  if (mode === 'disc') return <Plate p={p} round className={className}><div className="absolute inset-[14%]" style={{ mixBlendMode: 'multiply' }}>{img('bg-transparent!')}</div></Plate>;
  if (mode === 'reveal') return <Plate p={p} className={className}><Reveal img={img} p={p} /></Plate>;
  if (mode === 'shadow')
    return (
      <Plate p={p} className={className}>
        <div className="absolute inset-2" style={{ filter: `url(#ph-shadow-${p.id})` }}>
          {img('bg-transparent!')}
        </div>
        {paper}
      </Plate>
    );
  if (mode === 'photo') return <div className={`absolute ${className}`}>{img('bg-surface!')}</div>;
  return (
    <div className={`group absolute ${className}`}>
      <div className="absolute inset-0" style={{ filter: `url(#ph-${mode}-${p.id})` }}>
        {img('bg-transparent!')}
      </div>
      <div className="absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100 motion-reduce:transition-none">{img('bg-surface!')}</div>
    </div>
  );
}
