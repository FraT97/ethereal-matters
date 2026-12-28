import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { buildWorld, drawScene } from '../lib/night.js';
import { prefersReducedMotion } from '../lib/scroll.js';

/**
 * A canvas that holds one night world and repaints it while it is on screen.
 * frame(world, t) returns the drawScene state for this moment; paint(ctx, world, t) can replace drawScene entirely.
 * pace: 'live' repaints on every scroll frame; 'calm' is for scenes that don't depend on the scroll
 * (they hold still while the page moves); 'once' paints a still picture and never animates.
 * live() can wake a calm scene while the scroll does change it.
 * Rebuilds the world when its size, setting or seed changes.
 */
const NightCanvas = forwardRef(function NightCanvas(
  { setting = 'lake', seed = 7, fixtures = 'peak', frame, paint, pace = 'live', live, className = '', label, ...rest },
  ref
) {
  const canvas = useRef(null);
  const world = useRef(null);
  const frameRef = useRef(frame);
  const paintRef = useRef(paint);
  frameRef.current = frame;
  paintRef.current = paint;
  const liveRef = useRef(live);
  liveRef.current = live;
  const drawNow = useRef(() => {});

  useImperativeHandle(ref, () => ({
    world: () => world.current,
    redraw: () => drawNow.current(),
    el: () => canvas.current,
  }));

  useEffect(() => {
    const c = canvas.current;
    const ctx = c.getContext('2d');
    const still = prefersReducedMotion();
    let visible = false;
    let raf = 0;
    let dirty = true;
    const t0 = performance.now();

    const resize = () => {
      const w = c.clientWidth, h = c.clientHeight;
      if (!w || !h) return;
      // soft night scenes don't need retina density; this keeps each frame cheap
      const dpr = Math.min(window.devicePixelRatio || 1, w > 1100 ? 1 : 1.25);
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      world.current = buildWorld({ w, h, seed, setting, fixtures, portrait: h > w * 1.1 });
      dirty = true;
      draw();
    };
    const draw = () => {
      if (!world.current) return;
      const t = still ? 0 : (performance.now() - t0) / 1000;
      ctx.clearRect(0, 0, world.current.w, world.current.h);
      if (paintRef.current) paintRef.current(ctx, world.current, t);
      else drawScene(ctx, world.current, { t, ...(frameRef.current ? frameRef.current(world.current, t) : {}) });
    };
    drawNow.current = draw;
    // repaint straight away when the page scrolls; otherwise the gentle idle motion
    // (ripples, sway, flicker) only needs ~30 frames a second
    let last = 0;
    let scrolledAt = -1e9;
    let wasLive = false;
    const loop = (now) => {
      const gap = pace === 'calm' && now - scrolledAt < 160 ? Infinity : 33;
      if (dirty || now - last > gap) {
        draw();
        last = now;
        dirty = false;
      }
      raf = visible && !still && pace !== 'once' ? requestAnimationFrame(loop) : 0;
    };
    // only animate while the scene is really on screen: a scene still under the dark seam at the
    // bottom (or leaving at the top) keeps its last frame and costs nothing
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) { dirty = true; raf = requestAnimationFrame(loop); }
    }, { rootMargin: '-14% 0px -14% 0px' });
    const ro = new ResizeObserver(resize);
    io.observe(c);
    ro.observe(c);
    resize();
    // with motion reduced, still repaint when the page scrolls (progress-driven frames)
    const onScroll = () => {
      if (pace === 'once') return;
      if (still) draw();
      else if (pace === 'calm') {
        const isLive = Boolean(liveRef.current?.());
        if (isLive || wasLive) dirty = true; // one more frame after it goes quiet, to clear the lights
        else scrolledAt = performance.now();
        wasLive = isLive;
      }
      else dirty = true;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [setting, seed, fixtures, pace]);

  return <canvas ref={canvas} className={`night-canvas ${className}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} {...rest} />;
});

export default NightCanvas;
