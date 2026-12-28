import { useEffect } from 'react';

// Adds the class "is-lit" to elements matching `selector` inside `ref`
// whenever they are in view, and removes it when they leave, so the light comes back each time. Everything is lit straight away with reduced motion.
export default function useLightOn(ref, selector, deps = []) {
  useEffect(() => {
    const els = ref.current?.querySelectorAll(selector) || [];
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      els.forEach((e) => e.classList.add('is-lit'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          en.target.classList.toggle('is-lit', en.isIntersecting);
        }),
      { threshold: 0.35, rootMargin: '0px 0px -10% 0px' }
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
