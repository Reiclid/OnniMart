'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useTransition, type MouseEvent, type PointerEvent } from 'react';
import { useT } from '@/i18n/client';
import { reducedMotion } from '@/lib/spring';

/** Скільки разів повторено коло назв: стрічка нескінченна, стоїмо завжди на середньому колі */
const COPIES = 5;
const MIDDLE = 2;
/** Куди докотиться кинута стрічка: швидкість × стільки мс */
const FLICK = 110;

/**
 * Стрічка категорій E3: нескінченна, вибрана — посередині; краї розмиті. Рухається одним шаром
 * (transform стрічки, без рендерів React), доїжджає анімацією композитора — не фризить, поки сервер малює
 * нову сторінку. Дотик — вибір; потягнули й відпустили — вибирається та, що докотилась до середини.
 * `current` — номер вибраної.
 */
export function CategoryStrip({ items, current }: { items: { label: string; href: string }[]; current: number }) {
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const nav = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const n = items.length;
  const st = useRef({
    /** Точка стрічки, що стоїть посередині, px */
    p: 0,
    /** Довжина одного кола й середини назв у першому колі */
    loop: 1,
    centers: [] as number[],
    sel: -1,
    /** Категорія, яку вже просимо в сервера */
    want: null as number | null,
    anim: null as Animation | null,
    drag: null as { id: number; x0: number; p0: number; moved: boolean; samples: { t: number; x: number }[] } | null,
    dragged: false,
  });

  const place = (p: number) => {
    const s = st.current;
    const { loop } = s;
    s.p = loop * MIDDLE + (((p % loop) + loop) % loop);
    if (track.current) track.current.style.transform = `translateX(${-s.p}px)`;
  };
  /** Зупинити там, де стрічка зараз на екрані */
  const halt = () => {
    const s = st.current;
    if (!s.anim || !track.current) return;
    const p = -new DOMMatrix(getComputedStyle(track.current).transform).m41;
    s.anim.cancel();
    s.anim = null;
    place(p);
  };
  /** Найкоротша відстань від середини до категорії */
  const distance = (i: number, p = st.current.p) => {
    const { loop, centers } = st.current;
    const d = (((centers[i] - p) % loop) + loop) % loop;
    return d > loop / 2 ? d - loop : d;
  };
  const nearest = (p: number) => {
    let best = 0;
    for (let i = 1; i < n; i++) if (Math.abs(distance(i, p)) < Math.abs(distance(best, p))) best = i;
    return best;
  };
  const mark = (i: number) => {
    st.current.sel = i;
    track.current?.querySelectorAll('a').forEach((a, k) => {
      a.toggleAttribute('data-on', k % n === i);
      if (k === MIDDLE * n + i) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  };
  /** Доїхати на `d` px і позначити категорію */
  const glide = (d: number, i: number) => {
    const s = st.current;
    halt();
    mark(i);
    const from = s.p;
    place(from + d);
    if (Math.abs(d) < 1 || reducedMotion() || !track.current) return;
    const anim = track.current.animate([{ transform: `translateX(${-(s.p - d)}px)` }, { transform: `translateX(${-s.p}px)` }], {
      duration: Math.min(520, 260 + Math.abs(d) * 0.5),
      easing: 'cubic-bezier(.2,.85,.25,1)',
    });
    s.anim = anim;
    anim.onfinish = () => {
      if (s.anim === anim) s.anim = null;
    };
  };
  const open = (i: number) => {
    if (i === (st.current.want ?? current)) return;
    st.current.want = i;
    startTransition(() => router.push(items[i].href, { scroll: false }));
  };
  const settle = (p: number) => {
    const i = nearest(p);
    glide(distance(i), i);
    open(i);
  };

  // Розміри назв: після монтування, появи шрифту й зміни мови
  useLayoutEffect(() => {
    const measure = () => {
      const s = st.current;
      const links = [...(track.current?.querySelectorAll('a') ?? [])];
      if (links.length <= n) return;
      s.centers = links.slice(0, n).map((a) => a.offsetLeft + a.offsetWidth / 2);
      s.loop = links[n].offsetLeft - links[0].offsetLeft;
      s.anim?.cancel();
      s.anim = null;
      mark(s.sel < 0 || s.sel >= n ? current : s.sel);
      place(s.centers[s.sel]);
      track.current!.dataset.ready = '';
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (track.current) observer.observe(track.current);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- current веде ефект нижче
  }, [n]);

  // Сторінка відповіла або фільтр змінили не тут («Скинути», «Назад») — стрічка їде слідом
  useEffect(() => {
    const s = st.current;
    if (s.want !== null && s.want !== current) return;
    s.want = null;
    if (s.sel !== current && !s.drag) glide(distance(current), current);
  }, [current]); // eslint-disable-line react-hooks/exhaustive-deps

  // Тачпад убік — свій слухач: React вішає wheel пасивним і не дає preventDefault
  useEffect(() => {
    const el = nav.current;
    let timer: ReturnType<typeof setTimeout>;
    const wheel = (e: WheelEvent) => {
      const d = e.deltaX || (e.shiftKey ? e.deltaY : 0);
      if (Math.abs(d) <= Math.abs(e.shiftKey ? 0 : e.deltaY)) return;
      e.preventDefault();
      halt();
      place(st.current.p + d);
      mark(nearest(st.current.p));
      clearTimeout(timer);
      timer = setTimeout(() => settle(st.current.p), 160);
    };
    el?.addEventListener('wheel', wheel, { passive: false });
    return () => {
      clearTimeout(timer);
      el?.removeEventListener('wheel', wheel);
    };
  });

  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    st.current.dragged = false;
    st.current.drag = { id: e.pointerId, x0: e.clientX, p0: 0, moved: false, samples: [] };
  };
  const move = (e: PointerEvent<HTMLElement>) => {
    const s = st.current;
    const g = s.drag;
    if (!g || g.id !== e.pointerId) return;
    if (!g.moved) {
      if (Math.abs(e.clientX - g.x0) < 6) return;
      // Захоплення ще й забирає клік у посилання під пальцем
      e.currentTarget.setPointerCapture(e.pointerId);
      halt();
      Object.assign(g, { moved: true, x0: e.clientX, p0: s.p });
    }
    g.samples.push({ t: e.timeStamp, x: e.clientX });
    while (g.samples.length > 2 && e.timeStamp - g.samples[0].t > 90) g.samples.shift();
    place(g.p0 - (e.clientX - g.x0));
    const i = nearest(s.p);
    if (i !== s.sel) mark(i);
  };
  const up = (e: PointerEvent) => {
    const s = st.current;
    const g = s.drag;
    s.drag = null;
    if (!g?.moved) return;
    s.dragged = true;
    const [a, b] = [g.samples[0], g.samples[g.samples.length - 1]];
    // Палець зупинився перед відпусканням — без інерції
    const v = b.t > a.t && e.timeStamp - b.t < 60 ? (a.x - b.x) / (b.t - a.t) : 0;
    settle(s.p + Math.max(-200, Math.min(200, v * FLICK)));
  };
  const click = (e: MouseEvent) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    const s = st.current;
    const a = (e.target as Element).closest('a');
    if (a) e.preventDefault();
    if (s.dragged || !a || !nav.current) {
      s.dragged = false;
      return;
    }
    // До тієї копії назви, на яку натиснули
    const [to, mid] = [a.getBoundingClientRect(), nav.current.getBoundingClientRect()];
    const i = Number(a.dataset.i);
    glide(to.left + to.width / 2 - (mid.left + mid.width / 2), i);
    open(i);
  };

  return (
    <nav
      ref={nav}
      aria-label={t('filters.categories')}
      data-pending={pending || undefined}
      className="cat-strip relative -mx-4 h-11.5 cursor-grab touch-pan-y overflow-clip select-none active:cursor-grabbing"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onClick={click}
      onKeyDown={(e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const i = (st.current.sel + (e.key === 'ArrowRight' ? 1 : -1) + n) % n;
        glide(distance(i), i);
        open(i);
      }}
    >
      <div ref={track} className="cat-track absolute top-0 left-1/2 flex h-full w-max">
        {Array.from({ length: COPIES * n }, (_, k) => {
          const { label, href } = items[k % n];
          // Для клавіатури й читача екрана кожна категорія — одна
          const copy = Math.floor(k / n) !== MIDDLE;
          return (
            <a key={k} href={href} data-i={k % n} data-label={label} draggable={false} aria-hidden={copy || undefined} tabIndex={copy ? -1 : undefined}>
              <span>{label}</span>
            </a>
          );
        })}
      </div>
      <span aria-hidden className="cat-line absolute bottom-1 left-1/2 h-0.75 w-4 -translate-x-1/2 bg-brand" />
    </nav>
  );
}
