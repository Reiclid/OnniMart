'use client';

import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { FoilLayer } from './foil';
import { boards, Playground, PlaygroundControls, type Board, type PlaygroundState } from './boards';
import type { LabProduct } from './card';
import { ConceptCards, ConceptHomes, ConceptKit, PhotoVariants } from './concept';
import { OrbBoard } from './orb';
import { HomeDesktop, HomeMobile, ProductDesktop, ProductMobile, STAGES } from './wireframe';
import { IconSet } from './icons';
import { PaletteBoard } from './accent';
import { SnapshotBoard } from './snapshot';
import { WheelBoard } from './wheel';
import { GlyphsBoard, PAIRS_2, TypePairsBoard } from './type';
import { ACCENT_2, MedeoBoard, RolesBoard, WORK_2 } from './roles';
import { MenusBoard } from './menus';
import { ShapesBoard } from './shapes';
import { ScreensBoard, TabMotionBoard } from './screens';
import { Controls2Board, ControlsBoard } from './controls';
import { TabMotion2Board, TabMotion3Board, TabMotion4Board } from './tabs';
import { PathMap, StatusChip } from './path';
import { PHOTO_MODES, type PhotoMode } from './photo';
import { EditionsBoard, HarmonyBoard, HarmonyControls, type Tune } from './harmony';
import { LIKED_HUE } from './palette';

interface View {
  x: number;
  y: number;
  k: number;
}
const STORE = 'onnimart-lab-view';
const MIN_K = 0.1, MAX_K = 8;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const INTERACTIVE = 'button, input, select, textarea, a, label, [data-no-pan]';

/**
 * Лабораторія дизайну: полотно як у Figma (пан, масштаб, фрейми), але фрейми — справжні
 * компоненти вітрини, тож шейдери, шрифти й дані ті самі, що на сайті. Посилання на фрейм —
 * `/lab#<id>`: так його зручно надіслати.
 *
 * Керування: тягнути — пан; колесо/тачпад — пан; Ctrl/⌘ + колесо чи щипок — масштаб;
 * 1 — вмістити все, 2 — вибраний фрейм, клік по назві фрейму — вибрати.
 */
export function Lab({ products, euro, live }: { products: LabProduct[]; euro: LabProduct[]; live: boolean }) {
  const viewport = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const zoomLabel = useRef<HTMLSpanElement>(null);
  const view = useRef<View>({ x: 80, y: 80, k: 0.5 });
  const scaleRef = useRef(0.5);
  const lightRef = useRef<{ x: number; y: number; tilt: number } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [mouseLight, setMouseLight] = useState(true);
  const mouseLightRef = useRef(true);
  const [play, setPlay] = useState<PlaygroundState>({ product: 0, stickers: ['discount', 'cheapest'], locale: 'uk', discount: 25, currency: '' });
  const [tune, setTune] = useState<Tune>({ hue: LIKED_HUE, wear: 0.3 });
  const [photo, setPhoto] = useState<PhotoMode>('shadow');
  const ARCHIVE = new Set(['directions', 'stickers', 'harmony', 'editions', 'playground']);
  const list = boards(products, euro);
  const stickers: Board[] = [
    {
      id: 'harmony',
      title: 'Блискітки + знос + гармонії кольорового кола',
      x: 0,
      y: -1760,
      note: 'Обраний напрям: голо-вініл з блискітками, напис на білій обвідці. Праворуч — базовий відтінок (схеми перераховуються) і знос.',
      node: <HarmonyBoard tune={tune} />,
    },
    {
      id: 'editions',
      title: 'Ефекти як у Balatro — окремі шейдери',
      x: 1000,
      y: -1760,
      note: 'Кожен рядок — окрема програма шейдера поверх того самого матеріалу: фольга, голограма, поліхром, негатив. Ефекти рухаються самі й за мишею. Знос — повзунок у фреймі гармоній.',
      node: <EditionsBoard tune={tune} />,
    },
    ...list,
    { id: 'playground', title: 'Пісочниця — картка з будь-якими наклейками', x: 2480, y: 0, note: 'Оберіть товар, наклейки, мову й валюту праворуч.', node: <Playground products={[...products, ...euro]} state={play} /> },
  ];
  const products2 = [...products, ...euro];
  const concept: Board[] = [
    { id: 'concept-kit', title: 'Концепт «креслення» — набір елементів', x: 0, y: -2700, note: 'Проста форма, перевантажене наповнення: пласке тло, точні тонкі лінії, виноски, лінійки, розмірні лінії, рядки-заглушки, розріджені вузькі капітелі. Кнопки — дужки, зрізаний кут, будівельні лінії, квадрат; жодних таблеток. Шрифт поки системний (Bahnschrift) — для вітрини підберемо вебшрифт з кирилицею.', node: <ConceptKit /> },
    { id: 'concept-cards', title: 'Концепт «креслення» — картки в трьох палітрах', x: 1400, y: -2700, note: 'Справжнє фото на білій плашці в рамці з будівельними лініями, лінійкою й розмірною лінією. Знижка — виноска від товару, мережі — квадратики, внизу — зубчастий край чека.', node: <ConceptCards products={[...products, ...euro]} mode={photo} /> },
    { id: 'concept-home', title: 'Концепт «креслення» — головна на телефоні', x: 0, y: -1700, note: 'Під вмістом — шар приміток: радари, лінійки, дати, координати. Ціни інших мереж у графіку — ілюстративні (у LabProduct є лише мінімальна).', node: <ConceptHomes products={products} mode={photo} /> },
    { id: 'concept-photo', title: 'Концепт «креслення» — як показати фото', x: 2800, y: -2700, note: 'Ліворуч — читабельні для карток: фото в справжніх кольорах на плашці кольору паперу палітри (біле тло фото множиться в папір), тінь дизерингом акцентом, кругле вікно, поява розчиненням Байєра. Праворуч — графіка для декору, анімацій і порожніх станів: SVG-фільтр перефарбовує фото у фарби палітри; наведіть — оригінал. Обробку для карток і головної можна вибрати тут.', node: <PhotoVariants products={[...products, ...euro]} /> },
    { id: 'concept-3d', title: 'Концепт «креслення» — 3D-куля з кільцями, пласкі кольори', x: 1400, y: -1700, note: 'Справжня геометрія (промінь по SDF у шейдері): куля, два бублики й диск. Без світла — суцільні кольори й проміжки на перетинах, тож виглядає намальованим. «Світло дизерингом» — освітлення у дві фарби матрицею Байєра. Тягніть кулю, щоб обертати.', node: <OrbBoard /> },
  ];
  // Каркаси за етапами: кожне додавання — нові фрейми праворуч, стрілка від попередніх. Колонки:
  // 1 · розмітка, 2 · + рух, 3 · + іконки, 4 · живі іконки; головна руху не отримала, тож іде з 1 одразу в 3.
  // Між рядами й колонками — щонайменше 600–700: там ідуть стрілки з підписами й назви фреймів
  const M = [0, 1300, 2600, 3900], D = [0, 2300, 4600, 6900];
  // Гілки кольору після «4»: океан ланцюжком (5 → 6 → 7) прямо, небо — окремо праворуч
  const B = { o5: M[3] + 1300, o6: M[3] + 2600, c7: M[3] + 3900, s5: M[3] + 5200, s6: M[3] + 6500 };
  const Y = { path: -12000, hm: -10300, pm: -8150, hd: -5100, pd: -2850 };
  const P = { icons: 4000, icons2: 5700, palette: 7400, palette2: 9200, wheel: 11000, type: 12800, type2: 15700, roles: 19100, roles2: 21500, medeo: 23900, glyphs: 26300, menus: 29300, shapes: 31800, pages: 34400, tabs: 39300, tabs2: 41980, controls: 44660, tabs3: 46860, controls2: 49540, tabs4: 52460, snapshot: 55200 };
  const S = STAGES;
  const base = 'Лише чорний, білий і сірі: розмітка блоків без стилю. Пояснення — у легенді праворуч.';
  const motionNote = 'Поверх розмітки — рух з Liquid Glass UI: лінза у фасуванні, смаках і періоді історії, барабани порогу ціни, цифри ціни котяться.';
  const iconsNote = 'Поверх руху — іконки з набору: шапка, пошук і сканер, таб-бар, заголовки блоків, «Усі», рядки мереж, поділитися й обране на фото.';
  const liveNote = 'Іконки з набору 2: частини не злипаються, країна й валюта — окремі перемикачі. Тисніть і затискайте таб-бар, шапку, фото; дзвіночок і годинник рухаються й у спокої.';
  const oceanNote = 'Гілка «синій океан»: глибокий синій на кнопках, лінзі, вибраному, таб-барі й лінії найдешевшої мережі. Ціни й текст — чорні.';
  const skyNote = 'Гілка «блакитне небо»: світла блакитна заливка з темним текстом; посилання, радіо й лінія графіка — глибшим блакитним, щоб читались на білому.';
  const ocean2Note = 'Насичений океан: кобальт на кнопках, лінзі, вибраному, таб-барі й лінії найдешевшої мережі.';
  const customNote = 'Свій акцент: колір береться з кола «Палітра 3» — крутіть коло, і цей каркас змінюється наживо. Шрифт — Medeo (09.12): Sans 400 для інформації й цін, Sans 800 дисплейний для заголовків і логотипа.';
  const sky2Note = 'Насичене небо: яскрава лазурна заливка з темним текстом; посилання, радіо й лінія графіка — глибшою лазуррю.';
  const versions: Board[] = [
    { id: 'path', title: 'Шлях змін — гілки й версії', x: 0, y: Y.path, note: 'Карта всіх спроб: що стало тупиком, що беремо частково і звідки розвиваємось далі. Клік по вузлу — до фрейму.', node: <PathMap /> },
    { id: 'icons', title: 'Іконки · набір 1', x: P.icons, y: Y.path, status: 'old', note: 'Усі іконки, які будуть у застосунку. Лінія 1,75 з прямими кінцями, як прямокутні кнопки; колір — від тексту.', node: <IconSet v={1} /> },
    { id: 'icons-2', title: 'Іконки · набір 2 — розділені, живі', x: P.icons2, y: Y.path, from: 'icons', change: '+ зазори, прапор і валюта, рух', status: 'alive', note: 'Частини кожної іконки не торкаються. Глобус замінили прапором (країна) і банкнотою (валюта). Кожна відгукується на натискання й затискання; позначені «у спокої» рухаються й самі.', node: <IconSet v={2} /> },
    { id: 'palette', title: 'Палітра · акцент — океан чи небо', x: P.palette, y: Y.path, status: 'dead', note: 'Тупик: океан вийшов тьмяним, небо — блідим (мала насиченість). Дві гілки акценту з однаковими ролями: заливка, текст на ній, акцент-текст на білому, тло-відтінок. Контраст пораховано за WCAG.', node: <PaletteBoard /> },
    { id: 'palette-2', title: 'Палітра 2 · насичені', x: P.palette2, y: Y.path, from: 'palette', change: '+ насиченість до межі sRGB', status: 'alive', note: 'Кожен крок шкали — майже максимальна насиченість, яку показує екран; тон зсувається від світлих кроків до темних, тож шкала жива, а не сіро-синя.', node: <PaletteBoard names={['ocean2', 'sky2']} title="Палітра 2 · насичені" /> },
    { id: 'wheel', title: 'Палітра 3 · коло', x: P.wheel, y: Y.path, from: 'palette-2', change: '+ коло: будь-який тон, схема', status: 'alive', note: 'Тягніть точку по колу — змінюється тон акценту, до центру — менша насиченість. Схема (протилежний, трикутник, квадрат…) показує, які кольори з ним сполучаються. Каркаси «7 · свій акцент» беруть колір звідси.', node: <WheelBoard /> },
    { id: 'type', title: 'Шрифт · пари', x: P.type, y: Y.path, status: 'partial', note: 'Жодна не сподобалась; найближча — «Етикетка» (гострий заголовок, моноширинні ціни), з неї друге коло. Чотири пари: перший шрифт — характер (заголовки, ціни, капітелі), другий — текст. Ті самі тексти, ціни й мережі, що на вітрині; кольори — з кола.', node: <TypePairsBoard /> },
    { id: 'type-2', title: 'Шрифт · пари 2 — навколо «Етикетки»', x: P.type2, y: Y.path, from: 'type', change: '+ навколо «Етикетки»', status: 'dead', note: 'Тупик (09.12): жодна не сподобалась, і ролі були змішані — характерний шрифт писав і ціни. Кістяк «Етикетки» — гострий заголовок і ціна, як надрукована на ціннику, — з іншими шрифтами: важча Geologica з вузькими моноцифрами, IBM Plex Mono, зрізані кути Tektur, високі цифри цінника Sofia Sans, крапкова матриця чека Handjet.', node: <TypePairsBoard pairs={PAIRS_2} title="Шрифт · пари 2" sub="кістяк «Етикетки»: гострий заголовок + ціна як на ціннику · інші шрифти для обох ролей" /> },
    { id: 'roles', title: 'Шрифт · ролі — робочий і акцентний', x: P.roles, y: Y.path, from: 'type-2', change: '+ окремо за ролями', status: 'partial', note: 'Найближче — Rubik + Unbounded, але «о» в Rubik квадратувате, в Unbounded сплюснуте; закресленого нуля нема в жодному. Два шрифти з різними ролями: робочий пише всю інформацію, ціни й пояснення; акцентний — лише заголовки, бейджі й візуал. Клацніть плитку в кожному ряду — згори видно, як обрані працюють разом.', node: <RolesBoard /> },
    { id: 'roles-2', title: 'Шрифт · ролі 2 — кругле «о»', x: P.roles2, y: Y.path, from: 'roles', change: '+ геометричні: «о» — коло', status: 'partial', note: 'Власник обрав Medeo замість усіх (09.12). Що подобається власнику: кругле «о», закреслений нуль, 6 і 9 з прямими хвостиками. На кожній плитці — «0 О о 6 9» (нуль закреслений, якщо шрифт уміє) і виміряна округлість «о»: ширина до висоти, 1 — коло. Rubik і Unbounded — для порівняння.', node: <RolesBoard work={WORK_2} accent={ACCENT_2} title="Шрифт · ролі 2" /> },
    { id: 'medeo', title: 'Шрифт · Medeo — одна гарнітура на дві ролі', x: P.medeo, y: Y.path, from: 'roles-2', change: '+ Medeo, акцент — налаштуваннями', status: 'alive', note: 'Обрано (09.12): робочий — Sans 400 (ціни жирніші, tabular-nums), акцентний — Sans 800 дисплейний (opsz 32, трекінг −0,035em). Medeo (DNF Studio, OFL; на основі Geist та Inter) — і робочий, і акцентний. Робочий — Sans у текстових насиченостях; акцентний — той самий шрифт з іншими налаштуваннями: насиченість, оптичний розмір, трекінг, капітель, Mono чи Pixel. Стилістичні набори вмикаються галочками; за замовчуванням обрані власником ss03–ss06; нуль без риски (ss09 вимкнено, 09.12). Каркаси етапу 7 уже на Medeo.', node: <MedeoBoard /> },
    { id: 'menus', title: 'Рух · списки, пошук і категорії', x: P.menus, y: Y.path, from: 'medeo', change: '+ випадні списки й перемикання', status: 'alive', note: 'Обрано (09.12): список вибору — C «виростає з кнопки», пошук — B «на весь екран». Категорії A–C не підійшли; з D–G — коло 3: D2 тісний видошукач, E2/E3 нескінченна стрічка з вибраною посередині; обрано E3 — рівна стрічка з розмитими краями, тягнеться пальцем. Як розкриваються списки вибору (країна, валюта), підказки пошуку й як перемикаються категорії. Усе живе: клацайте, друкуйте, тисніть стрілки. Шрифт Medeo, колір — з кола; з «зменшеним рухом» усе міняється миттєво.', node: <MenusBoard /> },
    { id: 'shapes', title: '3D · прості тіла', x: P.shapes, y: Y.path, from: 'menus', change: '+ куб, піраміда, коробка, дзига', status: 'alive', note: 'Обрано (09.12): 1, 3, 4, 5, 6, 8 — власнику подобаються всі; сходинки (2) і тло десктопа (7) не підійшли. Вісім місць, де 3D щось означає: стопка кубів — пакування, сходинки — рейтинг цін, куб, що котиться, — оновлення, розгортка — порожній пошук, картонна коробка — порожнє «Збережене», люк, крізь який провалюється ціна, — знижка, тіла на тлі — глибина, дзига — 404. Нижче — «Куди це стає»: ті самі тіла в каркасах екранів етапу 7 (кобальт на білому, 14–120 px). Чистий CSS 3D, без бібліотек. Усе живе: клацайте, прокручуйте. З «зменшеним рухом» анімації вимкнено. Коло 2 (09.12): коробка з клапанами замість кришки, люк замість октаедра, дзига замість піраміди. Коло 3 (09.12): власнику подобаються 1, 3, 4, 5, 6, 8; сходинки (2) і тло десктопа (7) не підійшли. Знижка — стовпчики історії ціни, у значку лише два товсті. Дзига — справжня фізика (дзига Лагранжа), тінь — проєкція, тап розкручує. Дрібні тіла: менше деталей; лінії — 1,5 px сцени, як були (власник повернув). Дзига падає на ~5-й секунді, у справжньому часі навіть за малої кількості кадрів.', node: <ShapesBoard /> },
    { id: 'pages', title: 'Сторінки · телефон — решта з Фігми', x: P.pages, y: Y.path, from: 'shapes', change: '+ усі сторінки в стилі етапу 7', status: 'alive', note: 'Решта телефонних сторінок із Фігми (Screens: Catalog, Product, Scan, Alerts, Profile & settings, Auth, Onboarding) у стилі етапу 7: Medeo, акцент із кола, сірі плашки замість фото, прямі кути — перемикачі теж квадратні. Головна й товар — у каркасах етапу 7. Мережі — лише активні: Сільпо, NOVUS, METRO. Живе: перемикачі, радіо, галочки, категорії; сканер бігає, курсор блимає.', node: <ScreensBoard products={products} /> },
    { id: 'tabs', title: 'Рух · перехід між вкладками', x: P.tabs, y: Y.path, from: 'pages', change: '+ чотири переходи таб-бару', status: 'partial', note: 'Коло 1 (09.12): ближчі A, B, D, але жоден не вразив; анімації таб-бару не підійшли всі — друге коло праворуч. Як таб-бар перемикає чотири розділи: A — сторінка їде в бік вкладки, B — крізь білий, C — виростає колом з вкладки, D — блоки сходинками. Кожен — зі своїм індикатором вкладки. «Повільно ×4» — щоб роздивитись. Зі «зменшеним рухом» — миттєво.', node: <TabMotionBoard products={products} /> },
    { id: 'tabs-2', title: 'Рух · перехід між вкладками, коло 2', x: P.tabs2, y: Y.path, from: 'tabs', change: '+ куб, каскад, глибина, пружина', status: 'partial', note: 'Коло 2 (10.12): власник обрав 3 «з глибини», але треба доробити — доробки праворуч. Сміливіші переходи на основі A, B, D: 1 — куб, 2 — каскад (блоки падають і підіймаються), 3 — з глибини, 4 — пружний зсув. Таб-бар окремо, згори: Т1 стрибок, Т2 кубик котиться, Т3 клавіші, Т4 чорнило — обраний працює на всіх чотирьох телефонах. «Повільно ×4» — роздивитись.', node: <TabMotion2Board products={products} /> },
    { id: 'controls', title: 'Свої перемикачі, галочки й радіо', x: P.controls, y: Y.path, from: 'pages', change: '+ свої елементи вибору, частина в 3D', status: 'partial', note: 'Коло 1 (10.12): найкращі S2, S3, C2, R3; власник чекає цікавішого 3D — коло 2 праворуч. Замість стандартних: перемикачі S1 кубик, S2 клавіша, S3 гумовий, S4 табличка; галочки C1 кубик, C2 штамп, C3 клавіша; круглий вибір R1 кулька, R2 монета, R3 крапля. Кубик, клавіша, табличка й монета — справжнє CSS 3D. Усе тисниться; зі «зменшеним рухом» — миттєво.', node: <ControlsBoard /> },
    { id: 'tabs-3', title: 'Рух · перехід «з глибини», доробки', x: P.tabs3, y: Y.path, from: 'tabs-2', change: '+ різкість, стіл, тунель', status: 'partial', note: 'Коло 3 (10.12): найкращі 3, 3а, 3в, але ще попрацювати — коло 4 праворуч; таб-бар — Т1. Обрано 3 «з глибини» (10.12), доробляємо: 3 — як було, 3а — різкість (тінь стискається, різкість наводиться, блоки злітають збоку вкладки), 3б — стіл (блоки лягають на нахилену сторінку, як картки), 3в — тунель (напрям: уперед — старі пролітають повз камеру, назад — навпаки). Таб-бар обирається згори. «Повільно ×4» — роздивитись.', node: <TabMotion3Board products={products} /> },
    { id: 'controls-2', title: 'Свої перемикачі, коло 2 — сміливіше 3D', x: P.controls2, y: Y.path, from: 'controls', change: '+ брусок, желе, тумблер, ртуть, печатка, радіокнопки', status: 'partial', note: 'Обрано (10.12): R3 «крапля» остаточно, C2 «штамп» і S3 «гумовий» — підуть; вони вже в сторінках. Ліворуч у кожному ряду — обрані в колі 1 (S2, S3, C2, R3), праворуч — нові на їх основі: S5 брусок-гойдалка з товщиною, S6 желейний кубик, S7 тумблер на нахиленій панелі, S8 ртуть; C4 печатка в 3D, C5 втиснута кнопка, C6 чорнило; R4 ртутна крапля, R5 радіокнопки, як у старому приймачі. Усе тисниться; зі «зменшеним рухом» — миттєво.', node: <Controls2Board /> },
    { id: 'tabs-4', title: 'Рух · перехід між вкладками, коло 4', x: P.tabs4, y: Y.path, from: 'tabs-3', change: '+ поєднання 3, 3а, 3в', status: 'alive', note: 'Обрано (10.12): 4а — уже в застосунку; 4в — запасний. Власник обрав 3, 3а, 3в і таб-бар Т1 «стрибок» (10.12). Тут — поєднання й доведення: 4а тунель + різкість, 4б глибина щодня (швидка), 4в з вкладки (точка сходу — натиснута вкладка), 4г шари (заголовок на місці). Таб-бар за замовчуванням — Т1.', node: <TabMotion4Board products={products} /> },
    { id: 'snapshot', title: 'Зріз 10.12 — що обрали', x: P.snapshot, y: Y.path, from: 'tabs-4', change: '= перенесено в застосунок', status: 'alive', note: 'Підсумок лабораторії: усі обрані рішення одним списком, з посиланнями на фрейми й файли застосунку. Текстом — docs/06-design-system.md і docs/07-motion.md.', node: <SnapshotBoard /> },
    { id: 'glyphs', title: 'Шрифт · свої літери', x: P.glyphs, y: Y.path, from: 'type', change: '+ свої літери', status: 'old', note: 'Відкладено (09.12): повернемось після вибору шрифту. Варіації поверх пари без правки шрифту: знак OnniMart, квадратна крапка над «і» та «ї», своя гривня, ціна як на ціннику, капітелі. Пару перемикайте вгорі фрейму.', node: <GlyphsBoard /> },
    { id: 'wf-home-mobile', title: 'Головна · телефон · 1 розмітка', x: M[0], y: Y.hm, status: 'old', note: base, node: <HomeMobile products={products2} stage={S.base} /> },
    { id: 'wf-home-mobile-3', title: 'Головна · телефон · 3 + іконки', x: M[2], y: Y.hm, from: 'wf-home-mobile', change: '+ іконки (руху тут не додавали)', status: 'old', note: iconsNote, node: <HomeMobile products={products2} stage={S.icons} /> },
    { id: 'wf-home-mobile-4', title: 'Головна · телефон · 4 живі іконки', x: M[3], y: Y.hm, from: 'wf-home-mobile-3', change: '+ живі іконки', status: 'old', note: liveNote, node: <HomeMobile products={products2} stage={S.live} /> },
    { id: 'wf-home-mobile-5o', title: 'Головна · телефон · 5 океан', x: B.o5, y: Y.hm, from: 'wf-home-mobile-4', change: '+ колір: синій океан', status: 'dead', note: oceanNote, node: <HomeMobile products={products2} stage={S.ocean} /> },
    { id: 'wf-home-mobile-5s', title: 'Головна · телефон · 5 небо', x: B.s5, y: Y.hm, from: 'wf-home-mobile-4', change: '+ колір: блакитне небо', status: 'dead', note: skyNote, node: <HomeMobile products={products2} stage={S.sky} /> },
    { id: 'wf-home-mobile-6o', title: 'Головна · телефон · 6 океан насичений', x: B.o6, y: Y.hm, from: 'wf-home-mobile-5o', change: '+ насиченість', status: 'alive', note: ocean2Note, node: <HomeMobile products={products2} stage={S.ocean2} /> },
    { id: 'wf-home-mobile-6s', title: 'Головна · телефон · 6 небо насичене', x: B.s6, y: Y.hm, from: 'wf-home-mobile-5s', change: '+ насиченість', status: 'alive', note: sky2Note, node: <HomeMobile products={products2} stage={S.sky2} /> },
    { id: 'wf-home-mobile-7', title: 'Головна · телефон · 7 свій акцент', x: B.c7, y: Y.hm, from: 'wf-home-mobile-6o', change: '+ свій тон із кола', status: 'alive', note: customNote, node: <HomeMobile products={products2} stage={S.custom} /> },
    { id: 'wf-product-mobile', title: 'Товар · телефон · 1 розмітка', x: M[0], y: Y.pm, status: 'old', note: `${base} Найнижча ціна — справжня; ціни інших мереж, фасування й смаки — приклади.`, node: <ProductMobile products={products2} stage={S.base} /> },
    { id: 'wf-product-mobile-2', title: 'Товар · телефон · 2 + рух', x: M[1], y: Y.pm, from: 'wf-product-mobile', change: '+ рух', status: 'old', note: motionNote, node: <ProductMobile products={products2} stage={S.motion} /> },
    { id: 'wf-product-mobile-3', title: 'Товар · телефон · 3 + іконки', x: M[2], y: Y.pm, from: 'wf-product-mobile-2', change: '+ іконки', status: 'old', note: iconsNote, node: <ProductMobile products={products2} stage={S.icons} /> },
    { id: 'wf-product-mobile-4', title: 'Товар · телефон · 4 живі іконки', x: M[3], y: Y.pm, from: 'wf-product-mobile-3', change: '+ живі іконки', status: 'old', note: liveNote, node: <ProductMobile products={products2} stage={S.live} /> },
    { id: 'wf-product-mobile-5o', title: 'Товар · телефон · 5 океан', x: B.o5, y: Y.pm, from: 'wf-product-mobile-4', change: '+ колір: синій океан', status: 'dead', note: oceanNote, node: <ProductMobile products={products2} stage={S.ocean} /> },
    { id: 'wf-product-mobile-5s', title: 'Товар · телефон · 5 небо', x: B.s5, y: Y.pm, from: 'wf-product-mobile-4', change: '+ колір: блакитне небо', status: 'dead', note: skyNote, node: <ProductMobile products={products2} stage={S.sky} /> },
    { id: 'wf-product-mobile-6o', title: 'Товар · телефон · 6 океан насичений', x: B.o6, y: Y.pm, from: 'wf-product-mobile-5o', change: '+ насиченість', status: 'alive', note: ocean2Note, node: <ProductMobile products={products2} stage={S.ocean2} /> },
    { id: 'wf-product-mobile-6s', title: 'Товар · телефон · 6 небо насичене', x: B.s6, y: Y.pm, from: 'wf-product-mobile-5s', change: '+ насиченість', status: 'alive', note: sky2Note, node: <ProductMobile products={products2} stage={S.sky2} /> },
    { id: 'wf-product-mobile-7', title: 'Товар · телефон · 7 свій акцент', x: B.c7, y: Y.pm, from: 'wf-product-mobile-6o', change: '+ свій тон із кола', status: 'alive', note: customNote, node: <ProductMobile products={products2} stage={S.custom} /> },
    { id: 'wf-home-desktop', title: 'Головна · десктоп · 1 розмітка', x: D[0], y: Y.hd, status: 'old', note: `${base} Та сама структура на 1280 px.`, node: <HomeDesktop products={products2} stage={S.base} /> },
    { id: 'wf-home-desktop-3', title: 'Головна · десктоп · 3 + іконки', x: D[2], y: Y.hd, from: 'wf-home-desktop', change: '+ іконки (руху тут не додавали)', status: 'old', note: iconsNote, node: <HomeDesktop products={products2} stage={S.icons} /> },
    { id: 'wf-home-desktop-4', title: 'Головна · десктоп · 4 живі іконки', x: D[3], y: Y.hd, from: 'wf-home-desktop-3', change: '+ живі іконки', status: 'alive', note: liveNote, node: <HomeDesktop products={products2} stage={S.live} /> },
    { id: 'wf-product-desktop', title: 'Товар · десктоп · 1 розмітка', x: D[0], y: Y.pd, status: 'old', note: `${base} Дві колонки: галерея ліворуч, рішення праворуч; нижче таблиця мереж та історія ціни.`, node: <ProductDesktop products={products2} stage={S.base} /> },
    { id: 'wf-product-desktop-2', title: 'Товар · десктоп · 2 + рух', x: D[1], y: Y.pd, from: 'wf-product-desktop', change: '+ рух', status: 'old', note: motionNote, node: <ProductDesktop products={products2} stage={S.motion} /> },
    { id: 'wf-product-desktop-3', title: 'Товар · десктоп · 3 + іконки', x: D[2], y: Y.pd, from: 'wf-product-desktop-2', change: '+ іконки', status: 'old', note: iconsNote, node: <ProductDesktop products={products2} stage={S.icons} /> },
    { id: 'wf-product-desktop-4', title: 'Товар · десктоп · 4 живі іконки', x: D[3], y: Y.pd, from: 'wf-product-desktop-3', change: '+ живі іконки', status: 'alive', note: liveNote, node: <ProductDesktop products={products2} stage={S.live} /> },
  ];
  const all: Board[] = [
    ...versions,
    ...stickers.filter((b) => !ARCHIVE.has(b.id)),
    // Архіви — далеко від робочих фреймів, щоб не заважали; код лишається
    ...concept.map((b): Board => ({ ...b, x: b.x + 10000, archive: 'Архів: концепт «креслення»', status: 'partial', note: `Тупик як стиль, але дизеринг і 3D беремо для анімацій і графіків. ${b.note ?? ''}` })),
    ...stickers.filter((b) => ARCHIVE.has(b.id)).map((b): Board => ({ ...b, y: b.y + 5200, archive: 'Архів наклейок', status: 'dead' })),
  ];

  // Розміри фреймів для стрілок між версіями: міряємо після рендеру й коли вміст змінюється
  const [rects, setRects] = useState<Record<string, { x: number; y: number; w: number; h: number }>>({});
  useLayoutEffect(() => {
    const measure = () => {
      const next: Record<string, { x: number; y: number; w: number; h: number }> = {};
      world.current?.querySelectorAll<HTMLElement>('[data-board]').forEach((n) => {
        next[n.dataset.board!] = { x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight };
      });
      setRects((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    world.current?.querySelectorAll('[data-board]').forEach((n) => ro.observe(n));
    return () => ro.disconnect();
  }, [products, euro]);

  const apply = () => {
    const v = view.current;
    world.current!.style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.k})`;
    world.current!.style.setProperty('--k', String(v.k));
    viewport.current!.style.backgroundSize = `${24 * v.k}px ${24 * v.k}px`;
    viewport.current!.style.backgroundPosition = `${v.x}px ${v.y}px`;
    scaleRef.current = v.k;
    if (zoomLabel.current) zoomLabel.current.textContent = `${Math.round(v.k * 100)}%`;
  };
  const save = () => localStorage.setItem(STORE, JSON.stringify(view.current));

  const zoomAt = (k: number, cx: number, cy: number) => {
    const v = view.current, nk = clamp(k, MIN_K, MAX_K);
    v.x = cx - ((cx - v.x) * nk) / v.k;
    v.y = cy - ((cy - v.y) * nk) / v.k;
    v.k = nk;
    apply();
  };

  const fit = (ids?: string[]) => {
    const el = viewport.current!, nodes = [...world.current!.querySelectorAll<HTMLElement>('[data-board]')].filter((n) => !ids || ids.includes(n.dataset.board!));
    if (!nodes.length) return;
    const x0 = Math.min(...nodes.map((n) => n.offsetLeft)), y0 = Math.min(...nodes.map((n) => n.offsetTop - 24));
    const x1 = Math.max(...nodes.map((n) => n.offsetLeft + n.offsetWidth)), y1 = Math.max(...nodes.map((n) => n.offsetTop + n.offsetHeight));
    const wide = el.clientWidth >= 768; // бічні панелі видно лише на широкому екрані
    const left = wide ? 260 : 16, W = el.clientWidth - (wide ? 520 : 32), H = el.clientHeight - 120;
    const k = clamp(Math.min(W / (x1 - x0), H / (y1 - y0)), MIN_K, 2);
    view.current = { k, x: left + (W - (x1 - x0) * k) / 2 - x0 * k, y: 60 + (H - (y1 - y0) * k) / 2 - y0 * k };
    apply();
    save();
  };
  const fitRef = useRef(fit);
  useEffect(() => {
    fitRef.current = fit;
  });

  const pick = (id: string | null, zoom = false) => {
    setSelected(id);
    history.replaceState(null, '', id ? `#${id}` : location.pathname);
    if (id && zoom) fit([id]);
  };

  // Посилання #id усередині фреймів (карта шляху) — до фрейму
  useEffect(() => {
    const onHash = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (!id) return;
      setSelected(id);
      fitRef.current([id]);
    };
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

  // Старт: фрейм з адреси або збережений вигляд
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    const saved = localStorage.getItem(STORE);
    if (id) {
      requestAnimationFrame(() => {
        setSelected(id);
        fitRef.current([id]);
      });
    } else if (saved) {
      try {
        view.current = { ...view.current, ...(JSON.parse(saved) as View) };
      } catch {
        // зіпсоване збереження — лишаємо типовий вигляд
      }
      apply();
    } else requestAnimationFrame(() => fitRef.current());
    apply();
  }, []);

  // Колесо: Ctrl/⌘ (і щипок тачпада) — масштаб, інакше пан
  useEffect(() => {
    const el = viewport.current!;
    const onWheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest('[data-panel], [data-wheel]')) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) zoomAt(view.current.k * Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
      else {
        const v = view.current;
        v.x -= e.shiftKey ? e.deltaY : e.deltaX;
        v.y -= e.shiftKey ? 0 : e.deltaY;
        apply();
      }
      save();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      const r = el.getBoundingClientRect();
      if (e.key === '1' && e.shiftKey) fitRef.current();
      else if (e.key === '=' || e.key === '+') zoomAt(view.current.k * 1.25, r.width / 2, r.height / 2);
      else if (e.key === '-') zoomAt(view.current.k / 1.25, r.width / 2, r.height / 2);
      else if (e.key === '0' && e.shiftKey) zoomAt(1, r.width / 2, r.height / 2);
      else return;
      save();
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    addEventListener('keydown', onKey);
    return () => {
      el.removeEventListener('wheel', onWheel);
      removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Пан пальцем/мишею, щипок двома пальцями; клік без руху — вибір фрейму
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ x: number; y: number; moved: boolean; pinch: number } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest(INTERACTIVE) && e.button !== 1) return;
    if ((e.target as HTMLElement).closest('[data-panel]')) return;
    viewport.current!.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    drag.current = { x: e.clientX, y: e.clientY, moved: false, pinch: 0 };
  };
  const onMove = (e: React.PointerEvent) => {
    const r = viewport.current!.getBoundingClientRect();
    lightRef.current = mouseLightRef.current && e.pointerType === 'mouse' ? { x: e.clientX - r.left, y: e.clientY - r.top, tilt: 0 } : null;
    const d = drag.current, prev = pointers.current.get(e.pointerId);
    if (!d || !prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (d.pinch) zoomAt((view.current.k * dist) / d.pinch, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
      d.pinch = dist;
      d.moved = true;
      return;
    }
    const v = view.current;
    v.x += e.clientX - prev.x;
    v.y += e.clientY - prev.y;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 3) d.moved = true;
    apply();
  };
  const onUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    const d = drag.current;
    if (pointers.current.size === 0) drag.current = null;
    else if (d) d.pinch = 0;
    if (!d) return;
    if (!d.moved) {
      const hit = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest<HTMLElement>('[data-board]');
      pick(hit?.dataset.board ?? null);
    }
    save();
  };

  const board = all.find((b) => b.id === selected);

  return (
    <div
      ref={viewport}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerLeave={() => (lightRef.current = null)}
      className="fixed inset-0 touch-none overflow-hidden bg-[#eceff3] select-none"
      style={{ backgroundImage: 'radial-gradient(#c7d0da 1px, transparent 1px)' }}
    >
      <FoilLayer scaleRef={scaleRef} lightRef={lightRef}>
        <div ref={world} className="absolute top-0 left-0 origin-top-left" style={{ ['--k' as string]: 0.5 }}>
          {all.map((b) => (
            <Frame key={b.id} board={b} selected={b.id === selected} onPick={() => pick(b.id, true)}>
              {b.node}
            </Frame>
          ))}
          {/* Стрілки поверх фреймів: ніщо їх не перекриває */}
          <Arrows boards={all} rects={rects} />
        </div>
      </FoilLayer>

      {/* Ліва панель: фрейми */}
      <aside data-panel className="absolute top-3 bottom-3 left-3 hidden w-56 md:flex flex-col gap-0.5 overflow-auto border-[0.5px] border-line-strong bg-surface p-2 text-body-sm">
        <div className="px-2 pt-1 pb-2">
          <div className="font-bold">OnniMart · лабораторія</div>
          <div className="text-caption text-fg-muted">{live ? 'дані з API' : 'API не відповідає — зразки'}</div>
        </div>
        {all.map((b, i) => (
          <Fragment key={b.id}>
            {b.archive && b.archive !== all[i - 1]?.archive && <div className="mt-3 px-2 pb-1 text-caption text-fg-muted">{b.archive}</div>}
            <button type="button" onClick={() => pick(b.id, true)} className={`flex items-center gap-1.5 px-2 py-1 text-left ${b.id === selected ? 'bg-selected text-brand' : 'hover:bg-page'} ${b.archive ? 'text-fg-muted' : ''}`}>
              <span className="truncate">{b.title}</span>
              {b.status && b.status !== 'old' && <StatusChip status={b.status} />}
            </button>
          </Fragment>
        ))}
        <div className="mt-auto border-t-[0.5px] border-line px-2 pt-2 text-caption text-fg-muted">
          Тягнути — пан · Ctrl + колесо — масштаб · Shift+1 — усе
        </div>
      </aside>

      {/* Права панель: властивості вибраного */}
      <aside data-panel className="absolute top-3 right-3 bottom-3 hidden w-64 md:block overflow-auto border-[0.5px] border-line-strong bg-surface p-3 text-body-sm">
        {board ? (
          <div className="space-y-3">
            <div>
              <div className="flex items-center gap-2 font-semibold">
                {board.title}
                {board.status && <StatusChip status={board.status} />}
              </div>
              {board.from && (
                <button type="button" className="text-caption text-fg-muted hover:text-brand" onClick={() => pick(board.from!, true)}>
                  ← з «{all.find((b) => b.id === board.from)?.title}» · {board.change}
                </button>
              )}
              <button type="button" className="font-mono text-caption text-fg-muted hover:text-brand" onClick={() => void navigator.clipboard?.writeText(`${location.origin}/lab#${board.id}`)}>
                /lab#{board.id} · копіювати
              </button>
            </div>
            {board.note && <p className="text-fg-muted">{board.note}</p>}
            {(board.id === 'harmony' || board.id === 'editions') && <HarmonyControls tune={tune} onChange={setTune} />}
            {['concept-cards', 'concept-home', 'concept-photo'].includes(board.id) && (
              <label className="block space-y-1">
                <span className="text-caption text-fg-muted">Фото в картках</span>
                <select className="w-full border-[0.5px] border-line-strong bg-surface px-2 py-1" value={photo} onChange={(e) => setPhoto(e.target.value as PhotoMode)}>
                  {Object.entries(PHOTO_MODES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {board.id === 'playground' && <PlaygroundControls products={[...products, ...euro]} state={play} onChange={setPlay} />}
          </div>
        ) : (
          <p className="text-fg-muted">Клацніть фрейм, щоб побачити його властивості й посилання.</p>
        )}
      </aside>

      {/* Нижня панель: масштаб і світло */}
      <div data-panel className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1 border-[0.5px] border-line-strong bg-surface px-2 py-1 text-body-sm">
        <ToolButton onClick={() => zoomAt(view.current.k / 1.25, innerWidth / 2, innerHeight / 2)}>−</ToolButton>
        <span ref={zoomLabel} className="w-12 text-center tabular-nums">50%</span>
        <ToolButton onClick={() => zoomAt(view.current.k * 1.25, innerWidth / 2, innerHeight / 2)}>+</ToolButton>
        <ToolButton onClick={() => fit()}>Усе</ToolButton>
        <ToolButton
          onClick={() => {
            mouseLightRef.current = !mouseLight;
            setMouseLight(!mouseLight);
          }}
        >
          {mouseLight ? 'Світло: миша' : 'Світло: лампа'}
        </ToolButton>
      </div>
    </div>
  );
}

function ToolButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="min-w-7 px-2 py-1 hover:bg-page">
      {children}
    </button>
  );
}

type Rect = { x: number; y: number; w: number; h: number };

/** Шлях стрілки: прямо, а якщо між фреймами стоїть інший — дугою над ними (гілки з одного фрейму) */
function route(a: Rect, c: Rect, rects: Record<string, Rect>) {
  const y = Math.min(a.y, c.y) + 160;
  const x0 = a.x + a.w + 24, x1 = c.x - 24;
  const blocked = Object.values(rects).some((r) => r !== a && r !== c && r.x > a.x + a.w && r.x + r.w < c.x && r.y < y && r.y + r.h > y);
  if (!blocked) return { d: `M${x0} ${y}H${x1}`, lx: (a.x + a.w + c.x) / 2, ly: y, w: x1 - x0 - 40 };
  const top = Math.min(a.y, c.y) - 300;
  return { d: `M${x0} ${y}H${x0 + 60}V${top}H${x1 - 60}V${y}H${x1}`, lx: (x0 + x1) / 2, ly: top, w: x1 - x0 - 160 };
}

/** Стрілки між версіями фреймів: від попереднього до нового, з підписом, що додали */
function Arrows({ boards, rects }: { boards: Board[]; rects: Record<string, Rect> }) {
  return (
    <>
      <svg className="pointer-events-none absolute top-0 left-0 overflow-visible" width={1} height={1} aria-hidden>
        <defs>
          <marker id="lab-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="22" markerHeight="22" markerUnits="userSpaceOnUse" orient="auto">
            <path d="M0 0L10 5L0 10" fill="none" stroke="#333" strokeWidth={1.5} />
          </marker>
        </defs>
        {boards.map((b) => {
          const a = b.from && rects[b.from], c = rects[b.id];
          if (!a || !c) return null;
          return <path key={b.id} d={route(a, c, rects).d} fill="none" stroke="#333" strokeWidth={2} vectorEffect="non-scaling-stroke" markerEnd="url(#lab-head)" />;
        })}
      </svg>
      {boards.map((b) => {
        const a = b.from && rects[b.from], c = rects[b.id];
        if (!a || !c || !b.change) return null;
        const { lx, ly, w } = route(a, c, rects);
        return (
          <div
            key={b.id}
            title={b.change}
            className="pointer-events-none absolute truncate border border-[#333] bg-white px-2 py-0.5 text-[12px] font-semibold whitespace-nowrap text-[#111]"
            // Не ширше за проміжок між фреймами за будь-якого масштабу — далі обрізається «…»
            style={{ left: lx, top: ly, maxWidth: `calc(${Math.max(0, w)}px * var(--k))`, transform: 'translate(-50%, -50%) scale(calc(1 / var(--k)))' }}
          >
            {b.change}
          </div>
        );
      })}
    </>
  );
}

function Frame({ board, selected, onPick, children }: { board: Board; selected: boolean; onPick: () => void; children: ReactNode }) {
  return (
    <section data-board={board.id} className="absolute w-max" style={{ left: board.x, top: board.y }}>
      {/* Назва фрейму — однакового розміру за будь-якого масштабу, як у Figma */}
      <button
        type="button"
        onClick={onPick}
        className={`absolute bottom-full left-0 mb-1 origin-bottom-left whitespace-nowrap ${selected ? 'text-brand' : 'text-fg-muted'}`}
        // Назва не ширша за свій фрейм за будь-якого масштабу — інакше на віддаленні налазить на сусідні
        style={{ fontSize: 12, maxWidth: 'calc(100% * var(--k))', transform: 'scale(calc(1 / var(--k)))' }}
        title={board.title}
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate">{board.title}</span>
          {board.status && (
            <span className="shrink-0">
              <StatusChip status={board.status} />
            </span>
          )}
        </span>
      </button>
      <div className={selected ? 'outline-2 outline-accent' : ''} style={selected ? { outlineWidth: 'calc(1.5px / var(--k))' } : undefined}>
        {children}
      </div>
    </section>
  );
}
