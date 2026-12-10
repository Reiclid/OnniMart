'use client';

import { Component, type RefObject } from 'react';

/** Вкладка, на яку натиснули, і напрям: 1 — праворуч (углиб), −1 — ліворуч (назад) */
export type TabMove = { to: string; d: 1 | -1 };
type Block = { el: HTMLElement; rect: DOMRect };
type Old = { clone: HTMLElement; rect: DOMRect; scrolled: [number, number][] };

/** «Камера» переходу: точка сходу — посередині екрана, на 40 % висоти */
const PERSPECTIVE = 560;
const vanish = (rect: DOMRect) => `${window.innerWidth / 2 - rect.left}px ${window.innerHeight * 0.4 - rect.top}px`;
const depth = (z: number) => `perspective(${PERSPECTIVE}px) translateZ(${z}px)`;
/** Далі цього блока черга не росте: усе, що нижче, сідає разом */
const LAST = 9;

/** Видимі блоки сторінки згори вниз; вищий за 60 % екрана ділиться на свої частини */
function visibleBlocks(main: HTMLElement): Block[] {
  const out: Block[] = [];
  const visit = (el: Element, level: number) => {
    if (!(el instanceof HTMLElement) || el.matches('script, style, link, template, dialog')) return;
    const { display, position } = getComputedStyle(el);
    if (display === 'none' || position === 'fixed') return;
    const rect = el.getBoundingClientRect();
    if (display !== 'contents' && (rect.height === 0 || rect.bottom <= 0 || rect.top >= window.innerHeight)) return;
    if (el.childElementCount > 0 && (level === 0 || display === 'contents' || (level < 6 && rect.height > window.innerHeight * 0.6))) {
      for (const child of el.children) visit(child, level + 1);
    } else out.push({ el, rect });
  };
  for (const child of main.children) visit(child, 0);
  return out.sort((a, b) => a.rect.top - b.rect.top || a.rect.left - b.rect.left);
}

const copy = ({ el, rect }: Block): Old => {
  const clone = el.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('[id], [name]').forEach((x) => {
    x.removeAttribute('id');
    x.removeAttribute('name');
  });
  // Прокручене вбік (карусель) у копії починається з нуля — пам'ятаємо, де стояло
  const scrolled: [number, number][] = [];
  [el, ...el.querySelectorAll('*')].forEach((x, i) => x.scrollLeft > 0 && scrolled.push([i, x.scrollLeft]));
  return { clone, rect, scrolled };
};

let stop: (() => void) | null = null;

function play(main: HTMLElement, old: Old[], d: 1 | -1) {
  stop?.();
  const layer = document.createElement('div');
  layer.className = 'tab-depth pointer-events-none fixed inset-0 overflow-hidden';
  layer.inert = true;
  // Уперед старі блоки пролітають повз камеру — над новою сторінкою; назад ідуть углиб — під нею
  layer.style.zIndex = d > 0 ? '9' : '-1';
  for (const { clone, rect } of old) {
    Object.assign(clone.style, {
      position: 'absolute',
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      margin: '0',
      transformOrigin: vanish(rect),
    });
    layer.append(clone);
  }
  document.body.append(layer);
  for (const { clone, scrolled } of old) {
    const all = [clone, ...clone.querySelectorAll('*')];
    for (const [i, left] of scrolled) all[i].scrollLeft = left;
  }

  const leaving = old.map(({ clone }, i) =>
    clone.animate([{ easing: 'cubic-bezier(.55,0,.8,.3)' }, { transform: depth(d * 360), opacity: 0, filter: 'blur(7px)' }], {
      duration: 340,
      delay: Math.min(i, LAST) * 25,
      fill: 'forwards',
    }),
  );

  const fresh = visibleBlocks(main);
  for (const { el, rect } of fresh) el.style.transformOrigin = vanish(rect);
  const easing = 'cubic-bezier(.22,1,.36,1)';
  const coming = fresh.map(({ el }, i) =>
    el.animate(
      [
        // Тінь — у тих самих кадрах, що й рух: пропорційна відстані й зникає в мить, коли блок сідає
        { offset: 0, easing, transform: depth(d > 0 ? -620 : 460), opacity: 0, filter: 'blur(10px) drop-shadow(0 36px 20px rgba(0,0,40,.32))' },
        { offset: 0.45, easing, opacity: 1 },
        { offset: 0.8, easing, transform: depth(d * 10), filter: 'blur(0px) drop-shadow(0 .6px .4px rgba(0,0,40,.01))' },
        { offset: 1, transform: depth(0), opacity: 1, filter: 'blur(0px) drop-shadow(0 0 0 rgba(0,0,40,0))' },
      ],
      { duration: 500, delay: 100 + Math.min(i, LAST) * 40, fill: 'backwards' },
    ),
  );

  // Блоки, що летять на камеру, ширші за екран — без бічної смуги прокрутки
  main.style.overflowX = 'clip';
  const done = () => {
    if (stop !== done) return;
    stop = null;
    for (const a of [...leaving, ...coming]) a.cancel();
    for (const { el } of fresh) el.style.transformOrigin = '';
    layer.remove();
    main.style.overflowX = '';
  };
  stop = done;
  void Promise.allSettled([...leaving, ...coming].map((a) => a.finished)).then(done);
}

/**
 * Перехід 4а між вкладками (docs/07-motion.md §5): блоки старої сторінки пролітають повз камеру, нові
 * підлітають з глибини, наводячись на різкість. Класовий компонент — заради getSnapshotBeforeUpdate:
 * стара сторінка копіюється в останню мить перед тим, як React її прибере, тож прокручування й дані — свіжі.
 */
export class TabDepth extends Component<{ pathname: string; move: RefObject<TabMove | null> }> {
  getSnapshotBeforeUpdate(prev: { pathname: string }): { old: Old[]; d: 1 | -1 } | null {
    const { pathname, move } = this.props;
    const main = document.querySelector('main');
    if (prev.pathname === pathname || !main) return null;
    const next = move.current;
    move.current = null;
    if (next?.to !== pathname || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
    return { old: visibleBlocks(main).map(copy), d: next.d };
  }

  componentDidUpdate(_props: unknown, _state: unknown, snapshot: { old: Old[]; d: 1 | -1 } | null) {
    const main = document.querySelector('main');
    if (!snapshot || !main) return;
    // Нова вкладка — згори (Next прокрутить туди ж): блоки рахуємо вже там
    window.scrollTo(0, 0);
    play(main, snapshot.old, snapshot.d);
  }

  render() {
    return null;
  }
}
