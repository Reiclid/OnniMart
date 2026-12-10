'use client';

import { useLinkStatus } from 'next/link';

/** Усередині <Link>: сервер ще малює сторінку — посилання блідне (globals.css), щоб дотик не здавався загубленим */
export function LinkPending() {
  return useLinkStatus().pending ? <span hidden data-pending /> : null;
}
