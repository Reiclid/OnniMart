import Link from 'next/link';
import type { ReactNode } from 'react';
import { Glyph, type IconName } from './Glyph';

/** Дрібні примітиви дизайн-системи (docs/06-design-system.md): прямі кути, тонкі рамки, жодних пігулок */

export const buttonStyles = {
  primary: 'press inline-flex items-center justify-center gap-2 bg-brand px-5 py-3 text-body font-semibold text-white hover:bg-[color-mix(in_oklch,var(--color-brand),black_10%)] active:bg-[color-mix(in_oklch,var(--color-brand),black_10%)]',
  secondary: 'press inline-flex items-center justify-center gap-2 border border-brand bg-surface px-5 py-3 text-body font-semibold text-brand hover:bg-selected active:bg-selected',
};

/** Списки налаштувань: підпис капітеллю, рамка з рядками, підказка під нею */
export const listStyles = {
  heading: 'px-1 text-caption font-semibold tracking-[0.06em] uppercase text-fg-muted',
  card: 'divide-y divide-line border border-line-medium bg-surface',
  row: 'flex min-h-12 w-full items-center gap-3 px-3 py-2.5 text-left text-body',
  link: 'transition-colors duration-(--duration-fast) hover:bg-selected active:bg-selected',
  value: 'max-w-[55%] truncate text-body-sm text-fg-muted',
  hint: 'px-1 text-body-sm text-fg-muted',
};

export { ProductImage } from './ProductImage';

type IconProps = { width?: number; height?: number; className?: string };
/** Іконка з відгуком на натискання своєї кнопки чи посилання */
const icon = (name: IconName) =>
  function Icon({ width = 20, className }: IconProps) {
    return <Glyph name={name} size={width} className={className} live />;
  };

export const SearchIcon = icon('search');
export const ScanIcon = icon('scan');
export const HomeIcon = icon('home');
export const GridIcon = icon('catalog');
export const BellIcon = icon('bell');
export const UserIcon = icon('user');
export const CheckIcon = icon('check');
export const EyeIcon = icon('eye');
export const EyeOffIcon = icon('eyeOff');
export const ChevronLeftIcon = icon('back');
export const ChevronRightIcon = icon('next');
export const ChevronDownIcon = icon('down');
export const ClockIcon = icon('clock');
export const ArrowUpLeftIcon = icon('fill');
export const CloseIcon = icon('close');

/** Верхній рядок вкладеної сторінки: «Назад», заголовок, дія праворуч */
export function PageHeader({ back, backLabel, title, action }: { back: string; backLabel: string; title: string; action?: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <Link href={back} aria-label={backLabel} className="press grid size-11 shrink-0 place-items-center border border-line-medium bg-surface text-icon">
        <ChevronLeftIcon width={22} />
      </Link>
      <h1 className="heading flex-1 text-title">{title}</h1>
      {action}
    </div>
  );
}

/** Рядок-посилання списку: іконка, назва, значення сіре праворуч, стрілка */
export function RowLink({ href, icon: name, label, value }: { href: string; icon?: IconName; label: string; value?: string }) {
  return (
    <Link href={href} className={`${listStyles.row} ${listStyles.link}`}>
      {name && <Glyph name={name} size={20} className="text-fg-muted" live />}
      <span className="flex-1">{label}</span>
      {value && <span className={`${listStyles.value} tabular-nums`}>{value}</span>}
      <ChevronRightIcon width={16} className="text-icon-muted" />
    </Link>
  );
}

/** Порожня сторінка: 3D-сцена, заголовок, пояснення, дія */
export function EmptyState({ scene, title, children }: { scene: ReactNode; title?: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-sm space-y-2 pb-8 text-center">
      {scene}
      {title && <p className="heading text-title">{title}</p>}
      <div className="text-body text-fg-muted">{children}</div>
    </div>
  );
}
