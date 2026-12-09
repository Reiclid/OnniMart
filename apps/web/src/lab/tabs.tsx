'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import type { LabProduct } from './card';
import type { IconName } from './icons';
import { active, AlertsRoot, CatalogRoot, HomeRoot, ProfileRoot } from './screens';
import { G, Stage7 } from './wireframe';

/**
 * Перехід між вкладками, коло 2. Власник (09.12): з першого кола ближчі A, B, D, але жоден не вразив;
 * анімації таб-бару не підійшли всі. Тут — сміливіші переходи сторінок на основі A, B, D і чотири нові
 * анімації таб-бару. Таб-бар обирається згори й однаковий на всіх чотирьох телефонах.
 */

type Fx = 'cube' | 'cascade' | 'depth' | 'spring' | 'focus' | 'table' | 'tunnel' | 'tf' | 'calm' | 'vanish' | 'layers';
type Bar = 'jump' | 'roll' | 'keys' | 'ink';

const N = 8;
const stagger = (sel: string, base: number, step: number) =>
  Array.from({ length: N }, (_, i) => `${sel}:nth-child(${i + 1}){animation-delay:calc(${(base + i * step).toFixed(3)}s*var(--slow))}`).join('\n');

const CSS = `
.omt{--slow:1}
.omt[data-slow]{--slow:4}
.omt-pg{position:absolute;inset:0;background:#fff;overflow:hidden;backface-visibility:hidden}
.omt-in{z-index:2}.omt-out{z-index:1;pointer-events:none}

/* Куб: сторінки — грані куба, що повертається в бік вкладки; камера на мить відступає */
.omt[data-fx=cube] .omt-view{perspective:1100px;background:#e9e9ee}
.omt[data-fx=cube] .omt-cam{transform-style:preserve-3d;animation:omt-cam calc(.62s*var(--slow)) cubic-bezier(.45,.05,.25,1)}
@keyframes omt-cam{50%{transform:scale(.86)}}
.omt[data-fx=cube] .omt-in{transform-origin:var(--o-in);animation:omt-cube-in calc(.62s*var(--slow)) cubic-bezier(.45,.05,.25,1) both}
.omt[data-fx=cube] .omt-out{transform-origin:var(--o-out);animation:omt-cube-out calc(.62s*var(--slow)) cubic-bezier(.45,.05,.25,1) both}
@keyframes omt-cube-in{from{transform:translateX(calc(var(--d)*100%)) rotateY(calc(var(--d)*90deg));filter:brightness(.7)}to{transform:none}}
@keyframes omt-cube-out{to{transform:translateX(calc(var(--d)*-100%)) rotateY(calc(var(--d)*-90deg));filter:brightness(.6)}}

/* Каскад: блоки старої сторінки падають по черзі, нові підіймаються — як стовпчики знижки */
.omt[data-fx=cascade] .omt-out{animation:omt-hold calc(.5s*var(--slow)) both}
.omt[data-fx=cascade] .omt-out .omx-stack>*{animation:omt-fall calc(.34s*var(--slow)) cubic-bezier(.55,0,.8,.4) both;transform-origin:calc(50% + var(--d)*40%) 0}
${stagger('.omt[data-fx=cascade] .omt-out .omx-stack>*', 0, 0.035)}
@keyframes omt-fall{to{transform:translateY(120px) rotate(calc(var(--d)*-7deg));opacity:0}}
.omt[data-fx=cascade] .omt-in{background:transparent;animation:omt-hold calc(.9s*var(--slow)) both}
.omt[data-fx=cascade] .omt-in .omx-stack>*{animation:omt-rise calc(.46s*var(--slow)) cubic-bezier(.3,1.3,.5,1) both}
${stagger('.omt[data-fx=cascade] .omt-in .omx-stack>*', 0.3, 0.05)}
@keyframes omt-rise{from{transform:translateY(60px);opacity:0}}
@keyframes omt-hold{to{opacity:1}}

/* З глибини: стара сторінка тоне й розмивається, блоки нової прилітають з глибини по черзі */
.omt[data-fx=depth] .omt-view{perspective:700px}
.omt[data-fx=depth] .omt-out{animation:omt-sink calc(.4s*var(--slow)) cubic-bezier(.4,0,.6,1) both}
@keyframes omt-sink{to{transform:translateZ(-220px);filter:blur(6px);opacity:0}}
.omt[data-fx=depth] .omt-in{background:transparent;transform-style:preserve-3d;animation:omt-hold calc(.8s*var(--slow)) both}
.omt[data-fx=depth] .omt-in .omx-stack{transform-style:preserve-3d}
.omt[data-fx=depth] .omt-in .omx-stack>*{animation:omt-fly calc(.5s*var(--slow)) cubic-bezier(.2,.9,.25,1) both}
${stagger('.omt[data-fx=depth] .omt-in .omx-stack>*', 0.08, 0.055)}
@keyframes omt-fly{from{transform:translateZ(-360px) translateY(-30px);opacity:0}}

/* Пружний зсув: сторінка приїжджає з перельотом, а блоки всередині запізнюються — як гума */
.omt[data-fx=spring] .omt-in{animation:omt-sp-in calc(.5s*var(--slow)) cubic-bezier(.25,1.25,.4,1) both}
.omt[data-fx=spring] .omt-out{animation:omt-sp-out calc(.4s*var(--slow)) cubic-bezier(.4,0,.6,1) both}
.omt[data-fx=spring] .omt-in .omx-stack>*{animation:omt-lag calc(.6s*var(--slow)) cubic-bezier(.25,1.4,.4,1) both}
${Array.from({ length: N }, (_, i) => `.omt[data-fx=spring] .omt-in .omx-stack>:nth-child(${i + 1}){--lag:${18 + i * 14}px}`).join('\n')}
@keyframes omt-sp-in{from{transform:translateX(calc(var(--d)*100%))}}
@keyframes omt-sp-out{to{transform:translateX(calc(var(--d)*-35%)) scale(.94);filter:brightness(.85)}}
@keyframes omt-lag{from{transform:translateX(calc(var(--d)*var(--lag)))}}

/* ——— Коло 3: «з глибини», доробки (власник обрав 3, 10.12) ——— */
/* Різкість: блоки старої відпливають углиб і розмиваються, нові пливуть з глибини, з тінню, що стискається, і різкість наводиться */
.omt[data-fx=focus] .omt-out{background:transparent;animation:omt-hold calc(.5s*var(--slow)) both}
.omt[data-fx=focus] .omt-out .omx-stack,.omt[data-fx=focus] .omt-in .omx-stack{perspective:800px;perspective-origin:50% 25%}
.omt[data-fx=focus] .omt-out .omx-stack>*{animation:omt-f-out calc(.32s*var(--slow)) cubic-bezier(.5,0,.75,0) both}
${stagger('.omt[data-fx=focus] .omt-out .omx-stack>*', 0, 0.025)}
@keyframes omt-f-out{to{transform:translateZ(-280px) translateX(calc(var(--d)*-40px));filter:blur(8px);opacity:0}}
.omt[data-fx=focus] .omt-in{background:transparent;animation:omt-hold calc(.85s*var(--slow)) both}
.omt[data-fx=focus] .omt-in .omx-stack>*{animation:omt-f-in calc(.55s*var(--slow)) cubic-bezier(.25,1,.35,1) both}
${stagger('.omt[data-fx=focus] .omt-in .omx-stack>*', 0.14, 0.05)}
@keyframes omt-f-in{0%{transform:translateZ(-440px) translateX(calc(var(--d)*70px));filter:blur(10px) drop-shadow(0 40px 22px rgba(0,0,40,.35));opacity:0}55%{opacity:1}78%{transform:translateZ(16px);filter:blur(0) drop-shadow(0 8px 8px rgba(0,0,40,.18))}100%{transform:none;filter:blur(0) drop-shadow(0 0 0 rgba(0,0,40,0))}}

/* Стіл: стара сторінка лягає назад, нова нахилена, блоки опускаються на неї, як картки на стіл, і сторінка випрямляється */
.omt[data-fx=table] .omt-cam{perspective:900px;perspective-origin:50% 100%}
.omt[data-fx=table] .omt-out{transform-origin:50% 100%;animation:omt-t-out calc(.42s*var(--slow)) cubic-bezier(.5,0,.75,0) both}
@keyframes omt-t-out{to{transform:rotateX(60deg) translateZ(-140px);opacity:0}}
.omt[data-fx=table] .omt-in{background:transparent;perspective:900px;perspective-origin:50% 0;animation:omt-hold calc(.9s*var(--slow)) both}
.omt[data-fx=table] .omt-in .omx-stack{transform-style:preserve-3d;transform-origin:50% 0;animation:omt-t-cam calc(.85s*var(--slow)) cubic-bezier(.3,.8,.3,1) both}
@keyframes omt-t-cam{from{transform:rotateX(34deg) translateY(30px)}to{transform:none}}
.omt[data-fx=table] .omt-in .omx-stack>*{animation:omt-t-drop calc(.42s*var(--slow)) cubic-bezier(.5,0,.6,1) both}
${stagger('.omt[data-fx=table] .omt-in .omx-stack>*', 0.08, 0.06)}
@keyframes omt-t-drop{0%{transform:translateZ(240px) translateY(-30px);opacity:0;filter:drop-shadow(0 50px 20px rgba(0,0,40,.3))}40%{opacity:1}82%{transform:translateZ(-4px);filter:drop-shadow(0 2px 2px rgba(0,0,40,.2))}100%{transform:none;filter:drop-shadow(0 0 0 rgba(0,0,40,0))}}

/* Тунель: уперед — старі блоки пролітають повз камеру, нові підлітають з глибини; назад — навпаки */
.omt[data-fx=tunnel] .omt-out{background:transparent;animation:omt-hold calc(.5s*var(--slow)) both}
.omt[data-fx=tunnel] .omt-out .omx-stack,.omt[data-fx=tunnel] .omt-in .omx-stack{perspective:520px;perspective-origin:50% 40%}
.omt[data-fx=tunnel] .omt-out .omx-stack>*{animation:omt-n-out calc(.38s*var(--slow)) cubic-bezier(.55,0,.8,.3) both}
${stagger('.omt[data-fx=tunnel] .omt-out .omx-stack>*', 0, 0.03)}
@keyframes omt-n-out{to{transform:translateZ(calc(var(--d)*380px));opacity:0;filter:blur(3px)}}
.omt[data-fx=tunnel] .omt-in{background:transparent;animation:omt-hold calc(.85s*var(--slow)) both}
.omt[data-fx=tunnel] .omt-in .omx-stack>*{animation:omt-n-in calc(.5s*var(--slow)) cubic-bezier(.2,.9,.3,1) both}
${stagger('.omt[data-fx=tunnel] .omt-in .omx-stack>*', 0.12, 0.045)}
@keyframes omt-n-in{from{transform:translateZ(calc(var(--d)*-700px));opacity:0;filter:blur(6px)}40%{opacity:1}to{transform:none;filter:blur(0)}}

/* ——— Коло 4 (10.12): власник обрав 3, 3а, 3в і таб-бар Т1 ——— */
/* 4а · тунель + різкість: напрям від 3в, наведення різкості й тінь від 3а; блоки сідають з маленьким перельотом */
.omt[data-fx=tf] .omt-out{background:transparent;animation:omt-hold calc(.5s*var(--slow)) both}
.omt[data-fx=tf] .omt-out .omx-stack,.omt[data-fx=tf] .omt-in .omx-stack{perspective:560px;perspective-origin:50% 40%}
.omt[data-fx=tf] .omt-out .omx-stack>*{animation:omt-tf-out calc(.34s*var(--slow)) cubic-bezier(.55,0,.8,.3) both}
${stagger('.omt[data-fx=tf] .omt-out .omx-stack>*', 0, 0.025)}
@keyframes omt-tf-out{to{transform:translateZ(calc(var(--d)*360px));opacity:0;filter:blur(7px)}}
.omt[data-fx=tf] .omt-in{background:transparent;animation:omt-hold calc(1.15s*var(--slow)) both}
.omt[data-fx=tf] .omt-in .omx-stack>*{animation:omt-tf-in calc(.5s*var(--slow)) cubic-bezier(.22,1,.36,1) both,omt-tf-fx calc(.75s*var(--slow)) cubic-bezier(.2,.7,.3,1) both}
${stagger('.omt[data-fx=tf] .omt-in .omx-stack>*', 0.1, 0.04)}
/* Тінь і різкість — окрема, довша анімація: тінь стискається плавно до нуля, а не обривається разом з рухом */
@keyframes omt-tf-in{0%{transform:translateZ(calc(var(--d)*-620px));opacity:0}45%{opacity:1}80%{transform:translateZ(calc(var(--d)*10px))}100%{transform:none}}
@keyframes omt-tf-fx{0%{filter:blur(10px) drop-shadow(0 36px 20px rgba(0,0,40,.32))}40%{filter:blur(0) drop-shadow(0 16px 12px rgba(0,0,40,.2));animation-timing-function:cubic-bezier(.45,0,.55,1)}100%{filter:blur(0) drop-shadow(0 0 0 rgba(0,0,40,0))}}

/* 4б · глибина, щодня: 3 швидше й тихіше — для частих перемикань; два кроки замість восьми, без перельоту */
.omt[data-fx=calm] .omt-out{animation:omt-calm-out calc(.2s*var(--slow)) cubic-bezier(.4,0,1,1) both}
@keyframes omt-calm-out{to{transform:scale(.94);filter:blur(4px);opacity:0}}
.omt[data-fx=calm] .omt-in{background:transparent;animation:omt-hold calc(.48s*var(--slow)) both}
.omt[data-fx=calm] .omt-in .omx-stack{perspective:700px}
.omt[data-fx=calm] .omt-in .omx-stack>*{animation:omt-calm-in calc(.36s*var(--slow)) cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(.12s*var(--slow))}
.omt[data-fx=calm] .omt-in .omx-stack>:first-child{animation-delay:calc(.08s*var(--slow))}
@keyframes omt-calm-in{from{transform:translateZ(-160px);opacity:0;filter:blur(4px)}}

/* 4в · з вкладки: точка сходу — натиснута вкладка; блоки виходять із неї вгору й углиб, а стара сторінка втягується назад у неї */
.omt[data-fx=vanish] .omt-out{background:transparent;animation:omt-hold calc(.5s*var(--slow)) both}
.omt[data-fx=vanish] .omt-out .omx-stack,.omt[data-fx=vanish] .omt-in .omx-stack{perspective:600px;perspective-origin:var(--x) 140%}
.omt[data-fx=vanish] .omt-out .omx-stack>*{animation:omt-v-out calc(.3s*var(--slow)) cubic-bezier(.55,0,.8,.3) both}
${stagger('.omt[data-fx=vanish] .omt-out .omx-stack>*', 0, 0.02)}
@keyframes omt-v-out{to{transform:translateZ(-500px);opacity:0;filter:blur(5px)}}
.omt[data-fx=vanish] .omt-in{background:transparent;animation:omt-hold calc(.75s*var(--slow)) both}
.omt[data-fx=vanish] .omt-in .omx-stack>*{animation:omt-v-in calc(.48s*var(--slow)) cubic-bezier(.22,1,.36,1) both}
${Array.from({ length: N }, (_, i) => `.omt[data-fx=vanish] .omt-in .omx-stack>:nth-last-child(${i + 1}){animation-delay:calc(${(0.1 + i * 0.04).toFixed(3)}s*var(--slow))}`).join('\n')}
@keyframes omt-v-in{0%{transform:translateZ(-600px);opacity:0;filter:blur(8px)}45%{opacity:1}100%{transform:none;filter:blur(0)}}

/* 4г · шари: заголовок лишається на місці й лише змінюється, глибиною рухається тільки вміст — орієнтир не губиться */
.omt[data-fx=layers] .omt-out{background:transparent;animation:omt-hold calc(.45s*var(--slow)) both}
.omt[data-fx=layers] .omt-out .omx-stack,.omt[data-fx=layers] .omt-in .omx-stack{perspective:600px;perspective-origin:50% 30%}
.omt[data-fx=layers] .omt-out .omx-stack>*{animation:omt-tf-out calc(.32s*var(--slow)) cubic-bezier(.55,0,.8,.3) both}
.omt[data-fx=layers] .omt-out .omx-stack>:first-child{animation:omt-l-out calc(.16s*var(--slow)) linear both}
${stagger('.omt[data-fx=layers] .omt-out .omx-stack>*', 0, 0.025)}
@keyframes omt-l-out{to{opacity:0;transform:translateY(-6px)}}
.omt[data-fx=layers] .omt-in{background:transparent;animation:omt-hold calc(1.15s*var(--slow)) both}
.omt[data-fx=layers] .omt-in .omx-stack>*{animation:omt-tf-in calc(.5s*var(--slow)) cubic-bezier(.22,1,.36,1) both,omt-tf-fx calc(.75s*var(--slow)) cubic-bezier(.2,.7,.3,1) both}
${stagger('.omt[data-fx=layers] .omt-in .omx-stack>*', 0.08, 0.04)}
.omt[data-fx=layers] .omt-in .omx-stack>:first-child{animation:omt-l-in calc(.24s*var(--slow)) cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(.12s*var(--slow))}
@keyframes omt-l-in{from{opacity:0;transform:translateY(8px)}}

/* ——— Таб-бар ——— */
.omt-bar{position:relative;display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid #cfcfcf;background:#fff}
.omt-tab{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 0;font-size:11px;color:#8a8a8a;transition:color .2s}
.omt-tab[aria-current]{color:var(--acc-text,#111);font-weight:600}
.omt-ic{position:relative;display:flex;width:36px;height:28px;align-items:center;justify-content:center}

/* Стрибок: іконка підскакує, тягнеться в польоті й сплющується при приземленні; підпис підтягується */
.omt-bar[data-bar=jump] .omt-tab[aria-current] .omt-ic{animation:omt-jump calc(.55s*var(--slow)) cubic-bezier(.3,.7,.4,1)}
@keyframes omt-jump{0%{transform:none}20%{transform:translateY(2px) scale(1.2,.8)}45%{transform:translateY(-12px) scale(.88,1.15)}70%{transform:translateY(1px) scale(1.18,.84)}85%{transform:translateY(-2px) scale(.96,1.04)}100%{transform:none}}
.omt-bar[data-bar=jump] .omt-tab[aria-current] .omt-lb{animation:omt-lb calc(.4s*var(--slow)) .1s cubic-bezier(.3,1.4,.5,1) both}
@keyframes omt-lb{from{transform:translateY(5px);opacity:0}}

/* Кубик: котиться по верхньому краю таб-бару до нової вкладки */
.omt-roll{position:absolute;top:-17px;left:0;width:25%;height:16px;display:flex;justify-content:center;pointer-events:none;transform:translateX(calc(var(--t)*100%));transition:transform calc(.7s*var(--slow)) cubic-bezier(.3,1.1,.5,1)}
.omt-roll>span{perspective:200px}
.omt-rot{transition:rotate calc(.7s*var(--slow)) cubic-bezier(.3,1.1,.5,1);rotate:z calc(var(--t)*630deg)}

/* Клавіші: кожна вкладка — піднята клавіша, вибрана натиснута й пофарбована */
.omt-bar[data-bar=keys]{gap:6px;padding:6px 6px 8px;background:#f4f4f4}
.omt-bar[data-bar=keys] .omt-tab{border:1.5px solid #555;background:#fff;box-shadow:0 3px 0 #555;padding:5px 0;transition:transform calc(.12s*var(--slow)) ease-out,box-shadow calc(.12s*var(--slow)) ease-out,background-color .2s,color .2s}
.omt-bar[data-bar=keys] .omt-tab:active{transform:translateY(2px);box-shadow:0 1px 0 #555}
.omt-bar[data-bar=keys] .omt-tab[aria-current]{transform:translateY(3px);box-shadow:0 0 0 #555;border-color:var(--acc,#000);background:var(--acc,#000);color:var(--on-acc,#fff)}

/* Чорнило: іконка наливається акцентом знизу вгору, хвиля на поверхні; стара зливається */
.omt-ink{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:var(--acc,#000);clip-path:inset(100% 0 0 0);transition:clip-path calc(.25s*var(--slow)) ease-in}
.omt-bar[data-bar=ink] .omt-tab[aria-current] .omt-ink{clip-path:inset(0 0 0 0);transition:clip-path calc(.55s*var(--slow)) cubic-bezier(.3,.8,.4,1)}
.omt-bar[data-bar=ink] .omt-tab[aria-current] .omt-ic{background:color-mix(in srgb,var(--acc,#000) 12%,white);transition:background-color calc(.5s*var(--slow))}
.omt-bar[data-bar=ink] .omt-tab[aria-current] .omt-ic::after{content:'';position:absolute;left:0;right:0;bottom:0;height:2px;background:var(--acc,#000);animation:omt-line calc(.5s*var(--slow)) cubic-bezier(.3,.8,.4,1) both}
@keyframes omt-line{from{transform:scaleX(0)}}

@media (prefers-reduced-motion: reduce){.omt *,.omt-bar *{animation:none!important;transition:none!important}}
`;

const TABS: [string, IconName][] = [
  ['Головна', 'home'],
  ['Каталог', 'catalog'],
  ['Сповіщення', 'bell'],
  ['Профіль', 'user'],
];

const FACES = ['translateZ(7px)', 'rotateY(180deg) translateZ(7px)', 'rotateY(90deg) translateZ(7px)', 'rotateY(-90deg) translateZ(7px)', 'rotateX(90deg) translateZ(7px)', 'rotateX(-90deg) translateZ(7px)'];

/** Кубик 14 px для таб-бару «кубик»: грані акцентом і світлішим відтінком, щоб читалось обертання */
function MiniCube() {
  return (
    <span className="block" style={{ transformStyle: 'preserve-3d', transform: 'rotateX(-24deg) rotateY(-30deg)' }}>
      <span className="omt-rot relative block h-[14px] w-[14px]" style={{ transformStyle: 'preserve-3d' }}>
        {FACES.map((t, i) => (
          <span
            key={t}
            className="absolute inset-0"
            style={{ transform: t, background: i % 2 ? 'var(--acc,#000)' : 'color-mix(in srgb, var(--acc,#000) 35%, white)', boxShadow: 'inset 0 0 0 1.5px var(--acc,#000)' }}
          />
        ))}
      </span>
    </span>
  );
}

function TabBar({ bar, cur, pick, n }: { bar: Bar; cur: number; pick: (i: number) => void; n: number }) {
  return (
    <div className="omt-bar" data-bar={bar} style={{ '--t': cur } as CSSProperties}>
      {bar === 'roll' && (
        <span aria-hidden className="omt-roll">
          <span>
            <MiniCube />
          </span>
        </span>
      )}
      {TABS.map(([t, g], i) => (
        <button key={t} type="button" data-no-pan aria-current={i === cur ? 'page' : undefined} onClick={() => pick(i)} className="omt-tab">
          {/* key з n — анімація стрибка й лінії починається заново при кожному виборі */}
          <span key={i === cur ? n : 'idle'} className="omt-ic">
            <G name={g} size={22} />
            {bar === 'ink' && (
              <span className="omt-ink">
                <G name={g} size={22} />
              </span>
            )}
          </span>
          <span key={i === cur ? `l${n}` : 'l'} className="omt-lb">
            {t}
          </span>
        </button>
      ))}
    </div>
  );
}

type FxSpec = { fx: Fx; name: string; what: string; dur: number };

const FX: FxSpec[] = [
  { fx: 'cube', name: '1 · куб', what: 'З A: сторінки — грані куба, що повертається в бік вкладки; камера на мить відступає, щоб було видно ребро. 620 мс.', dur: 0.62 },
  { fx: 'cascade', name: '2 · каскад', what: 'З B і D: блоки старої сторінки падають по черзі, ніби зриваються, нові підіймаються з пружиною — як стовпчики знижки. ~900 мс.', dur: 0.9 },
  { fx: 'depth', name: '3 · з глибини', what: 'З D: стара сторінка тоне й розмивається, блоки нової прилітають з глибини один за одним. ~750 мс.', dur: 0.75 },
  { fx: 'spring', name: '4 · пружний зсув', what: 'З A: сторінка приїжджає з перельотом, блоки всередині запізнюються й наздоганяють, як гума. 600 мс.', dur: 0.6 },
];

const BARS: { bar: Bar; name: string; what: string }[] = [
  { bar: 'jump', name: 'Т1 · стрибок (обрано)', what: 'іконка підскакує, тягнеться в польоті й сплющується при приземленні' },
  { bar: 'roll', name: 'Т2 · кубик', what: 'кубик котиться верхнім краєм до нової вкладки' },
  { bar: 'keys', name: 'Т3 · клавіші', what: 'вкладки — підняті клавіші, вибрана натиснута й пофарбована' },
  { bar: 'ink', name: 'Т4 · чорнило', what: 'іконка наливається акцентом знизу, під нею проростає лінія' },
];

function Phone({ fx, name, what, dur, bar, slow, products }: FxSpec & { bar: Bar; slow: boolean; products: LabProduct[] }) {
  const [s, set] = useState({ cur: 0, prev: -1, d: 1, n: 0 });
  useEffect(() => {
    if (s.prev < 0) return;
    const n = s.n;
    const t = setTimeout(() => set((x) => (x.n === n ? { ...x, prev: -1 } : x)), (slow ? 4 : 1) * dur * 1000 + 80);
    return () => clearTimeout(t);
  }, [s.n, s.prev, slow, dur]);
  const pick = (i: number) => set((x) => (i === x.cur ? x : { cur: i, prev: x.cur, d: i > x.cur ? 1 : -1, n: x.n + 1 }));
  const page = (i: number) => [<HomeRoot key="h" products={products} />, <CatalogRoot key="c" products={products} />, <AlertsRoot key="a" products={products} />, <ProfileRoot key="p" />][i];
  const vars = { '--x': `${s.cur * 25 + 12.5}%`, '--d': s.d, '--o-in': s.d > 0 ? '0% 50%' : '100% 50%', '--o-out': s.d > 0 ? '100% 50%' : '0% 50%' } as CSSProperties;
  return (
    <div className="w-[390px] shrink-0 space-y-3">
      <div className="min-h-[84px] space-y-1">
        <div className="text-[17px] font-bold text-[#111]">{name}</div>
        <div className="text-[12px] leading-snug text-[#666]">{what}</div>
      </div>
      <div className="omt flex h-[760px] flex-col overflow-hidden bg-white font-sans text-[#111] shadow-[0_0_0_1px_#cfcfcf]" data-fx={fx} data-slow={slow || undefined}>
        <div className="omt-view relative min-h-0 flex-1 bg-white" style={vars}>
          <div key={`c${s.n}`} className="omt-cam absolute inset-0">
            {s.prev >= 0 && (
              <div key={`o${s.n}`} className="omt-pg omt-out">
                {page(s.prev)}
              </div>
            )}
            <div key={`i${s.n}`} className={`omt-pg ${s.n ? 'omt-in' : ''}`}>
              {page(s.cur)}
            </div>
          </div>
        </div>
        <div className="relative z-[3]" data-slow={slow || undefined} style={{ '--slow': slow ? 4 : 1 } as CSSProperties}>
          <TabBar bar={bar} cur={s.cur} pick={pick} n={s.n} />
        </div>
      </div>
    </div>
  );
}

export function TabMotion2Board({ products: all, fxs = FX }: { products: LabProduct[]; fxs?: FxSpec[] }) {
  const products = active(all);
  const [bar, setBar] = useState<Bar>('jump');
  const [slow, setSlow] = useState(false);
  return (
    <Stage7>
      <style>{CSS}</style>
      <div className="w-[1980px] space-y-6 bg-[#f4f4f4] p-10">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[14px] font-semibold text-[#111]">Таб-бар:</span>
          {BARS.map((b) => (
            <button
              key={b.bar}
              type="button"
              data-no-pan
              onClick={() => setBar(b.bar)}
              className={`border-[1.5px] px-3 py-1.5 text-left text-[13px] ${bar === b.bar ? 'border-[var(--acc,#000)] bg-[var(--acc,#000)] text-[var(--on-acc,#fff)]' : 'border-[#9a9a9a] bg-white'}`}
            >
              <b>{b.name}</b> — {b.what}
            </button>
          ))}
          <button type="button" data-no-pan onClick={() => setSlow(!slow)} className={`flex items-center gap-2 border-[1.5px] px-3 py-1.5 text-[13px] font-semibold ${slow ? 'border-[var(--acc,#000)] bg-[var(--acc,#000)] text-[var(--on-acc,#fff)]' : 'border-[#9a9a9a] bg-white'}`}>
            <G name="clock" size={16} />
            Повільно ×4
          </button>
        </div>
        <div className="flex gap-[60px]">
          {fxs.map((f) => (
            <Phone key={f.fx} {...f} bar={bar} slow={slow} products={products} />
          ))}
        </div>
      </div>
    </Stage7>
  );
}

/** Коло 3: «з глибини» (обрано 10.12) і три доробки поруч */
const DEPTH: FxSpec[] = [
  { fx: 'depth', name: '3 · як було', what: 'Коло 2: стара сторінка тоне й розмивається, блоки нової прилітають з глибини. Для порівняння.', dur: 0.75 },
  { fx: 'focus', name: '3а · різкість', what: 'Старі блоки відпливають углиб по черзі, нові пливуть з глибини збоку вкладки, трохи перелітають і сідають; тінь під ними стискається, різкість наводиться. ~850 мс.', dur: 0.85 },
  { fx: 'table', name: '3б · стіл', what: 'Стара сторінка лягає назад. Нова нахилена, як стіл: блоки опускаються на неї згори, як картки, й сторінка випрямляється. ~900 мс.', dur: 0.9 },
  { fx: 'tunnel', name: '3в · тунель', what: 'Рух має напрям: до вкладки праворуч старі блоки пролітають повз камеру, нові підлітають з глибини; ліворуч — навпаки, ніби крок назад. ~850 мс.', dur: 0.85 },
];

export function TabMotion3Board({ products }: { products: LabProduct[] }) {
  return <TabMotion2Board products={products} fxs={DEPTH} />;
}

/** Коло 4: власник обрав 3, 3а, 3в і таб-бар Т1 (10.12) — поєднання й доведення */
const ROUND4: FxSpec[] = [
  { fx: 'tf', name: '4а · тунель + різкість', what: 'Напрям від 3в (уперед — повз камеру, назад — углиб) і наведення різкості з тінню від 3а; блоки сідають з ледь помітним перельотом. ~650 мс.', dur: 1.15 },
  { fx: 'calm', name: '4б · глибина щодня', what: '3, але для частих перемикань: стара сторінка гасне за 200 мс, нова випливає з глибини двома кроками (заголовок, решта), без перельоту. ~480 мс.', dur: 0.48 },
  { fx: 'vanish', name: '4в · з вкладки', what: 'Точка сходу — натиснута вкладка: блоки виходять з неї вгору й углиб (нижні першими), стара сторінка втягується назад. Разом зі стрибком Т1 — одна дія. ~650 мс.', dur: 0.75 },
  { fx: 'layers', name: '4г · шари', what: 'Заголовок лишається на місці й лише змінюється, глибиною рухається тільки вміст — як 4а, але орієнтир не губиться. ~650 мс.', dur: 1.15 },
];

export function TabMotion4Board({ products }: { products: LabProduct[] }) {
  return <TabMotion2Board products={products} fxs={ROUND4} />;
}
