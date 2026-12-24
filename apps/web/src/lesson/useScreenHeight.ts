import { useLayoutEffect, type RefObject } from 'react';

/**
 * Keeps an element as tall as the visible window. CSS alone is not enough on iPhones: when
 * Safari hides its toolbar inside a lesson, a fixed box can keep the old, shorter height and
 * leave an empty strip below the buttons. Safari does not always report the change either,
 * so the height is also checked after every touch, once the toolbar has finished moving.
 */
export function useScreenHeight(target: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    let timer = 0;
    const fit = () => {
      const h = `${window.innerHeight}px`;
      if (target.current && target.current.style.height !== h) target.current.style.height = h;
    };
    const later = () => {
      clearTimeout(timer);
      timer = window.setTimeout(fit, 400);
    };
    const now = () => {
      fit();
      later();
    };
    now();
    const vv = window.visualViewport;
    addEventListener('resize', now);
    addEventListener('scroll', now, { passive: true });
    addEventListener('touchend', later, { passive: true });
    vv?.addEventListener('resize', now);
    return () => {
      clearTimeout(timer);
      removeEventListener('resize', now);
      removeEventListener('scroll', now);
      removeEventListener('touchend', later);
      vv?.removeEventListener('resize', now);
    };
  }, [target]);
}
