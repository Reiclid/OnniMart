import { Commissioner, Geologica, Inter_Tight, JetBrains_Mono, Martian_Mono, Science_Gothic, Unbounded } from 'next/font/google';

/*
 * Кандидати для пари шрифтів — лише в лабораторії. Усі з кирилицею (і українськими ґ, є, і, ї) та під OFL.
 * Обраний шрифт потім кладемо в репозиторій, як Inter (src/app/fonts), щоб збірка не залежала від Google Fonts.
 * latin-ext — для «ı» без крапки: з нього складаємо «і» з власною крапкою. Параметри — лише літералами:
 * next/font читає їх під час збірки й не приймає змінних.
 */
export const scienceGothic = Science_Gothic({ subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'], axes: ['wdth', 'CTRS'], variable: '--f-science', display: 'swap' });
export const geologica = Geologica({ subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'], axes: ['SHRP', 'CRSV'], variable: '--f-geologica', display: 'swap' });
export const commissioner = Commissioner({ subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'], axes: ['FLAR', 'VOLM'], variable: '--f-commissioner', display: 'swap' });
export const unbounded = Unbounded({ subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'], variable: '--f-unbounded', display: 'swap' });
export const jetbrainsMono = JetBrains_Mono({ subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'], variable: '--f-jetbrains', display: 'swap' });
export const martianMono = Martian_Mono({ subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'], axes: ['wdth'], variable: '--f-martian', display: 'swap' });
export const interTight = Inter_Tight({ subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'], variable: '--f-inter-tight', display: 'swap' });

/** Класи з CSS-змінними всіх кандидатів — на корінь фреймів зі шрифтами */
export const FONT_VARS = [scienceGothic, geologica, commissioner, unbounded, jetbrainsMono, martianMono, interTight].map((f) => f.variable).join(' ');
