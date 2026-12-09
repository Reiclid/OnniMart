import {
  Alumni_Sans,
  Climate_Crisis,
  Commissioner,
  Cormorant_Garamond,
  Geologica,
  Handjet,
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  Inter_Tight,
  JetBrains_Mono,
  Martian_Mono,
  Podkova,
  Rubik,
  Science_Gothic,
  Sofia_Sans,
  Sofia_Sans_Extra_Condensed,
  Tektur,
  Ubuntu_Sans,
  Unbounded,
  Wix_Madefor_Text,
  Yeseva_One,
} from 'next/font/google';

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

// Друге коло — навколо «Етикетки»: кути, вузькі цифри цінника, моноширинні ціни, крапкова матриця чека
export const tektur = Tektur({ subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'], axes: ['wdth'], variable: '--f-tektur', display: 'swap' });
export const plexSans = IBM_Plex_Sans({ subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'], axes: ['wdth'], variable: '--f-plex-sans', display: 'swap' });
export const plexMono = IBM_Plex_Mono({ subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'], weight: ['400', '500', '600', '700'], variable: '--f-plex-mono', display: 'swap' });
export const sofiaSans = Sofia_Sans({ subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'], variable: '--f-sofia', display: 'swap' });
export const sofiaCond = Sofia_Sans_Extra_Condensed({ subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'], variable: '--f-sofia-xc', display: 'swap' });
export const handjet = Handjet({ subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'], axes: ['ELGR', 'ELSH'], variable: '--f-handjet', display: 'swap' });

// Третє коло — окремо за ролями: робочий шрифт (інформація, ціни, пояснення) і акцентний (заголовки, візуал)
export const wixText = Wix_Madefor_Text({ subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'], variable: '--f-wix', display: 'swap' });
export const rubik = Rubik({ subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'], variable: '--f-rubik', display: 'swap' });
export const ubuntuSans = Ubuntu_Sans({ subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'], axes: ['wdth'], variable: '--f-ubuntu', display: 'swap' });
export const climateCrisis = Climate_Crisis({ subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'], axes: ['YEAR'], variable: '--f-climate', display: 'swap' });
export const yeseva = Yeseva_One({ subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'], weight: '400', variable: '--f-yeseva', display: 'swap' });
export const cormorant = Cormorant_Garamond({ subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'], variable: '--f-cormorant', display: 'swap' });
export const podkova = Podkova({ subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'], variable: '--f-podkova', display: 'swap' });
export const alumni = Alumni_Sans({ subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'], variable: '--f-alumni', display: 'swap' });

/** Класи з CSS-змінними всіх кандидатів — на корінь фреймів зі шрифтами */
export const FONT_VARS = [scienceGothic, geologica, commissioner, unbounded, jetbrainsMono, martianMono, interTight, tektur, plexSans, plexMono, sofiaSans, sofiaCond, handjet, wixText, rubik, ubuntuSans, climateCrisis, yeseva, cormorant, podkova, alumni].map((f) => f.variable).join(' ');
