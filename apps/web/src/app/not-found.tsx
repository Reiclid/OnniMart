import Link from 'next/link';
import { SpinTopScene } from '@/components/scenes';
import { buttonStyles } from '@/components/ui';
import { getT } from '@/i18n/server';

/** 404: дзига на весь екран; тап розкручує, лежачу — піднімає */
export default async function NotFound() {
  const t = await getT();
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-8">
      <h1 className="heading text-[56px] leading-none tabular-nums">404</h1>
      <p className="mt-2 text-body text-fg-muted">{t('notFound.text')}</p>
      <SpinTopScene label={t('notFound.spin')} />
      <Link href="/" className={`${buttonStyles.primary} w-full`}>
        {t('notFound.home')}
      </Link>
    </main>
  );
}
