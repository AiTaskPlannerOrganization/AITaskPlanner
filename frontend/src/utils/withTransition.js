import { flushSync } from 'react-dom';

/**
 * Плавна зміна сторінки через View Transitions API.
 * flushSync — щоб React оновив DOM усередині колбека, поки браузер робить «новий» знімок.
 * Без підтримки API або з prefers-reduced-motion — звичайна зміна.
 */
export function withTransition(update) {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduced) {
    update();
    return;
  }
  document.startViewTransition(() => flushSync(update));
}
