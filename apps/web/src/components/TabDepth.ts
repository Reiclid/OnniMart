/**
 * Перехід 4а між вкладками (docs/07-motion.md §5): блоки старої сторінки пролітають повз камеру, нові
 * підлітають з глибини, наводячись на різкість. Порядок — щоб не губились кадри на телефоні:
 * дотик → `prepare` (блоки стають шарами), клік → `leave` (старі летять), адреса змінилась → `arrive`.
 * React малює нову сторінку, коли старої вже не видно, тож його пауза непомітна.
 *
 * Анімуються лише transform і opacity: їх веде відеочип. Анімований `filter` рахував би процесор щокадру, тому
 * розфокус — один скляний шар на весь екран, що проявляється й тане.
 */

/** 1 — вкладка праворуч (углиб), −1 — ліворуч (назад) */
export type TabMove = 1 | -1;
type Block = { el: HTMLElement; rect: DOMRect };

/** Через скільки після дотику просити нову сторінку: старі блоки вже майже зникли, мс */
export const LEAVE_MS = 170;
/** Сервер мовчить довше — повертаємо стару сторінку на місце, мс */
const PATIENCE_MS = 700;
/** «Камера» переходу: точка сходу — посередині екрана, на 40 % висоти */
const PERSPECTIVE = 560;
const vanish = (rect: DOMRect) => `${window.innerWidth / 2 - rect.left}px ${window.innerHeight * 0.4 - rect.top}px`;
/**
 * Блок на глибині `z`. Блоки пласкі, тож перспектива — це масштаб від точки сходу. Справжнім 3D не можна:
 * у ньому Chrome кидає маску під backdrop-filter, і краї стрічки категорій стрибають наприкінці польоту.
 */
const depth = (z: number) => `scale(${PERSPECTIVE / (PERSPECTIVE - z)})`;
/** Звідки прилітають і куди відлітають блоки. Ближче до камери — дорого: блок удвічі більший за екран */
const FAR = 620;
const NEAR = 220;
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

let blocks: Block[] = [];
let anims: Animation[] = [];
let glass: HTMLElement | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

function reset() {
  clearTimeout(timer);
  for (const a of anims) a.cancel();
  for (const { el } of blocks) el.style.willChange = el.style.transformOrigin = el.style.opacity = '';
  const main = document.querySelector('main');
  if (main) main.style.overflowX = '';
  glass?.remove();
  glass = null;
  anims = [];
  blocks = [];
}

/** Блоки — окремими шарами: відеочип малює їх наперед, поки палець ще на екрані */
function lift(main: HTMLElement) {
  blocks = visibleBlocks(main);
  for (const { el, rect } of blocks) {
    el.style.willChange = 'transform, opacity';
    el.style.transformOrigin = vanish(rect);
  }
  // Блоки, що летять на камеру, ширші за екран — без бічної смуги прокрутки
  main.style.overflowX = 'clip';
}

function frost(from: number, to: number, time: KeyframeAnimationOptions) {
  if (!glass) {
    glass = document.createElement('div');
    // Під таб-баром: він стоїть на місці
    glass.className = 'pointer-events-none fixed inset-0 z-[9] backdrop-blur-[6px]';
    document.body.append(glass);
  }
  anims.push(glass.animate([{ opacity: from }, { opacity: to }], { fill: 'both', ...time }));
}

/** Палець торкнувся вкладки */
export function prepare() {
  const main = document.querySelector('main');
  if (!main || anims.length > 0) return;
  reset();
  lift(main);
  timer = setTimeout(reset, 1000);
}

/** Стара сторінка відлітає */
export function leave(d: TabMove) {
  const main = document.querySelector('main');
  if (!main) return;
  reset();
  lift(main);
  blocks.forEach(({ el }, i) =>
    anims.push(
      el.animate([{ easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: depth(d * NEAR), opacity: 0 }], {
        duration: 160,
        delay: Math.min(i, LAST) * 7,
        fill: 'forwards',
      }),
    ),
  );
  frost(0, 1, { duration: 140 });
  timer = setTimeout(() => anims.forEach((a) => a.reverse()), LEAVE_MS + PATIENCE_MS);
}

/** Нова сторінка прилітає: викликати, щойно вона в DOM */
export function arrive(d: TabMove) {
  const main = document.querySelector('main');
  reset();
  if (!main) return;
  // Нова вкладка — згори (Next прокрутить туди ж): блоки рахуємо вже там
  window.scrollTo(0, 0);
  lift(main);
  const mine = blocks;
  for (const { el } of mine) el.style.opacity = '0';
  // Два кадри — щоб відеочип намалював нові шари; інакше перші кадри польоту губляться
  requestAnimationFrame(() => requestAnimationFrame(() => blocks === mine && land(d)));
}

function land(d: TabMove) {
  const easing = 'cubic-bezier(.22,1,.36,1)';
  blocks.forEach(({ el }, i) => {
    el.style.opacity = '';
    const time = { duration: 480, delay: Math.min(i, LAST) * 30, fill: 'backwards' as const };
    anims.push(
      el.animate([{ transform: depth(d > 0 ? -FAR : NEAR), easing }, { transform: depth(0) }], time),
      el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.35 }, { opacity: 1 }], time),
    );
  });
  frost(1, 0, { duration: 300, delay: 60, easing: 'ease-out' });
  const mine = anims;
  void Promise.allSettled(mine.map((a) => a.finished)).then(() => anims === mine && reset());
}
