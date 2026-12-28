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
export function useActProgress(sectionRef, onChange, { cssVar = true } = {}) {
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
        // an inherited variable restyles the whole scene, so scenes that don't read it opt out
        if (cssVar) el.style.setProperty('--p', p.toFixed(4));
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

/**
 * Scene changes pass through darkness, like a blackout between lighting cues.
 * For every .act under root, writes --seam-in (darkness over its top edge while it is
 * still coming up from below) and --seam-out (darkness over its bottom edge while it
 * leaves). Both are fully dark right at the seam, so two scenes never meet at a hard line.
 */
export function useSeams(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReducedMotion()) return;
    const acts = [...root.querySelectorAll('.act')];
    const smooth = (a, b, x) => {
      const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return k * k * (3 - 2 * k);
    };
    let raf = 0;
    const last = new Map();
    const measure = () => {
      raf = 0;
      const vh = window.innerHeight;
      for (const el of acts) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) continue;
        const enter = Math.min(1, Math.max(0, 1 - r.top / vh)); // 0 = top at screen bottom, 1 = top at screen top
        const leave = Math.min(1, Math.max(0, 1 - r.bottom / vh)); // 0 = bottom at screen bottom, 1 = gone
        const sIn = el === acts[0] ? 0 : 1 - smooth(0.78, 1, enter);
        const sOut = el === acts[acts.length - 1] ? 0 : smooth(0, 0.22, leave);
        const key = `${sIn.toFixed(3)}|${sOut.toFixed(3)}`;
        if (last.get(el) === key) continue;
        last.set(el, key);
        el.style.setProperty('--seam-in', sIn.toFixed(3));
        el.style.setProperty('--seam-out', sOut.toFixed(3));
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [rootRef]);
}
