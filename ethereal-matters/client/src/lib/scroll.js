import { useEffect, useRef, useState } from 'react';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function useMedia(query) {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setMatch(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [query]);
  return match;
}

/**
 * Progress of a tall section through the viewport: 0 when its top reaches the top of the screen,
 * 1 when its bottom reaches the bottom. Written to ref.current and to the CSS variable --p,
 * so canvases and CSS read it without React re-rendering on every scroll event.
 */
export function useActProgress(sectionRef, onChange) {
  const progress = useRef(0);
  const cb = useRef(onChange);
  cb.current = onChange;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    // motion reduced: every scene is shown finished, nothing follows the scroll
    if (prefersReducedMotion()) {
      progress.current = 1;
      el.style.setProperty('--p', '1');
      cb.current?.(1);
      return;
    }
    let raf = 0;
    const measure = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const room = r.height - window.innerHeight;
      const p = room > 0 ? Math.min(1, Math.max(0, -r.top / room)) : r.top < 0 ? 1 : 0;
      if (p !== progress.current) {
        progress.current = p;
        el.style.setProperty('--p', p.toFixed(4));
        cb.current?.(p);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    el.style.setProperty('--p', progress.current.toFixed(4));
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [sectionRef]);

  return progress;
}
