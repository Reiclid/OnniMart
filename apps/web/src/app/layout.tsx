import type { Metadata } from "next";
import localFont from "next/font/local";
import { I18nProvider } from "@/i18n/client";
import { getI18n } from "@/i18n/server";
import "./globals.css";

// Medeo Sans (DNF Studio, OFL — fonts/Medeo-LICENSE.txt) лежить у репозиторії: збірка не залежить від Google Fonts
const medeo = localFont({ src: "./fonts/MedeoSansVariable.woff2", variable: "--font-medeo", weight: "100 900" });

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t("meta.title"),
    description: t("meta.description"),
    icons: { icon: "/pwa-icon/192", apple: "/pwa-icon/180" },
    // З головного екрана iPhone — окреме вікно без панелей Safari; лише так iOS дозволяє push
    appleWebApp: { capable: true, title: "OnniMart" },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale } = await getI18n();
  return (
    <html lang={locale} className={`${medeo.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {/* Без JS фото не дочекаються decode() — показуємо одразу */}
        <noscript>
          <style>{'.photo{opacity:1!important}'}</style>
        </noscript>
        <I18nProvider locale={locale}>{children}</I18nProvider>
      </body>
    </html>
  );
}
