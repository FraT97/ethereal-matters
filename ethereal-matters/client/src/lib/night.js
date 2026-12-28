// The night world: a place after dark, drawn in code until real photos exist.
// buildWorld() makes the geometry once per size/setting; drawScene() paints one frame.
// Everything is deterministic for a given scroll position, so scrolling back plays the night backwards.

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const CYAN = '79,227,218';
const MOSS = '126,224,138';
const WHITE = '226,255,250';
export const LIGHT_COLORS = [CYAN, MOSS, WHITE];

// How strongly each kind of ground mirrors the lights
const REFLECT = { lake: 0.5, city: 0.22, forest: 0, park: 0.08 };

const mix = (a, b, k) => a + (b - a) * k;
const mixRGB = (a, b, k) => `rgb(${Math.round(mix(a[0], b[0], k))},${Math.round(mix(a[1], b[1], k))},${Math.round(mix(a[2], b[2], k))})`;
export const clamp01 = (v) => Math.min(1, Math.max(0, v));
// 0 before a, 1 after b, eased in between
export const span = (p, a, b) => {
  const k = clamp01((p - a) / (b - a));
  return k * k * (3 - 2 * k);
};

export function buildWorld({ w, h, seed = 7, setting = 'lake', portrait = false, fixtures = 'peak' }) {
  const r = rng(seed);
  const H = Math.round(h * (portrait ? 0.5 : 0.6)); // horizon
  const unit = Math.min(w, h * 1.6) / 1000; // scale for sizes, stays sane on phones

  // stars
  const stars = Array.from({ length: Math.round((w * H) / (portrait ? 3200 : 4200)) }, () => ({
    x: r() * w,
    y: r() * H * 0.88,
    s: r() * 1.1 + 0.3,
    a: r() * 0.55 + 0.15,
    tw: r() * 6.28,
  }));

  // skyline: height above the horizon every 2px
  const step = 2;
  const n = Math.ceil(w / step) + 2;
  const sky = new Float32Array(n);
  const windows = [];
  if (setting === 'city') {
    let x = -10;
    while (x < w + 10) {
      const bw = (24 + r() * 60) * unit * 1.4;
      const bh = h * (0.05 + r() * (portrait ? 0.2 : 0.16));
      for (let i = Math.max(0, Math.floor(x / step)); i < Math.min(n, (x + bw) / step); i++) sky[i] = Math.max(sky[i], bh);
      for (let wy = H - bh + 8; wy < H - 6; wy += 9 * unit + 6) {
        for (let wx = x + 5; wx < x + bw - 5; wx += 8 * unit + 5) if (r() < 0.35) windows.push({ x: wx, y: wy, k: r() });
      }
      x += bw + r() * 6;
    }
  } else {
    const tall = setting === 'forest' ? 0.24 : setting === 'park' ? 0.1 : 0.085;
    const gapChance = setting === 'park' ? 0.35 : 0.04;
    let x = -30;
    while (x < w + 30) {
      if (r() < gapChance) {
        x += (40 + r() * 120) * unit;
        continue;
      }
      const R = h * tall * (0.45 + r() * 0.65);
      const pine = setting === 'forest' ? r() < 0.7 : r() < 0.08;
      const trunk = R * (0.15 + r() * 0.2);
      for (let i = Math.max(0, Math.floor((x - R) / step)); i < Math.min(n, (x + R) / step); i++) {
        const dx = Math.abs(i * step - x);
        const hh = pine ? Math.max(0, (R - dx) * (setting === 'forest' ? 2.1 : 1.5)) + trunk : Math.sqrt(Math.max(0, R * R - dx * dx)) * 0.9 + trunk;
        sky[i] = Math.max(sky[i], hh);
      }
      x += R * (setting === 'forest' ? 0.55 : 0.9) + r() * 14 * unit;
    }
  }
  const skyAt = (x) => sky[Math.max(0, Math.min(n - 1, Math.round(x / step)))];

  // foreground reeds (lake, park) or grass (forest)
  const reeds = [];
  if (setting !== 'city') {
    const count = Math.round(w / (portrait ? 7 : 9));
    for (let i = 0; i < count; i++) {
      const x = r() * w;
      const edge = Math.min(x, w - x) / w; // taller at the sides, leaves the middle open
      reeds.push({
        x,
        hgt: h * (0.05 + r() * 0.12 + (0.5 - edge) * 0.22),
        bend: (r() - 0.5) * 40 * unit,
        wid: 1 + r() * 2.2,
        ph: r() * 6.28,
        head: r() < 0.12,
      });
    }
  }

  // near shore with people, appears in the peak
  const crowd = [];
  const shoreY = h * (portrait ? 0.93 : 0.94);
  for (let x = 10; x < w - 10; x += (16 + r() * 18) * Math.max(unit, 0.55)) {
    if (r() < 0.25) continue;
    crowd.push({ x, s: (0.8 + r() * 0.5) * Math.max(unit, 0.6) * 1.6, at: r() });
  }

  const openStars = stars.filter((st) => st.y < H - skyAt(st.x) - 3);
  const world = { w, h, H, unit, setting, portrait, stars: openStars, sky, step, skyAt, windows, reeds, crowd, shoreY, fx: [], cables: [], fan: null };
  if (fixtures === 'peak') addPeakFixtures(world, r);
  return world;
}

// The installation that switches on during the peak: rings on the water, strings of bulbs,
// uplit trees and, last, a fan of beams like the rays in the logo.
function addPeakFixtures(world, r) {
  const { w, h, H, unit, portrait, skyAt } = world;
  const fx = world.fx;
  // cables across the far shore, hung from treetops
  const segs = portrait ? [[0.04, 0.52], [0.46, 0.97]] : [[0.03, 0.38], [0.33, 0.68], [0.62, 0.97]];
  segs.forEach(([a, b], ci) => {
    const x0 = a * w, x1 = b * w;
    const y0 = H - skyAt(x0) * 0.85 - 6, y1 = H - skyAt(x1) * 0.85 - 6;
    const sag = (28 + r() * 26) * unit * (portrait ? 1.3 : 1);
    world.cables.push({ x0, y0, x1, y1, sag });
    const gap = (portrait ? 20 : 15) * unit + 6;
    const count = Math.floor((x1 - x0) / gap);
    for (let i = 1; i < count; i++) {
      const t = i / count;
      fx.push({ type: 'bulb', x: mix(x0, x1, t), y: mix(y0, y1, t) + Math.sin(t * Math.PI) * sag, col: WHITE, R: 9 * unit + 4, at: 0.36 + ci * 0.07 + t * 0.06 });
    }
  });
  // floating rings, far to near
  const rings = portrait ? 5 : 9;
  for (let i = 0; i < rings; i++) {
    // on a phone the rings step down the water instead of crowding one row
    const depth = portrait ? (h - H) * (0.1 + (i % 3) * 0.2 + r() * 0.06) : (h - H) * (0.12 + r() * 0.55);
    const R = portrait ? 10 + depth * 0.17 : 12 + depth * 0.32;
    const x = w * (0.12 + (i / (rings - 1)) * 0.76) + (r() - 0.5) * 30 * unit;
    fx.push({ type: 'ring', x, y: H + depth, R, col: i % 3 === 1 ? MOSS : CYAN, at: 0.22 + (i / rings) * 0.14 + r() * 0.02 });
  }
  // uplit trees along the shore
  const ups = portrait ? 4 : 7;
  for (let i = 0; i < ups; i++) {
    const x = w * (0.1 + (i / (ups - 1)) * 0.8) + (r() - 0.5) * 40 * unit;
    fx.push({ type: 'beam', x, y: H, R: skyAt(x) * 1.9 + 50 * unit, col: MOSS, at: 0.55 + r() * 0.12 });
  }
  world.fan = { x: w * (portrait ? 0.3 : 0.38), y: H - 2, len: h * 0.95, rays: portrait ? 7 : 9 };
}

// intensity of a fixture at scroll position p: off, a short flicker, then on
export function ignite(p, at) {
  const k = (p - at) / 0.035;
  if (k <= 0) return 0;
  if (k >= 1) return 1;
  return k < 0.3 ? 0.85 : k < 0.5 ? 0.15 : k;
}

// A soft light is drawn from one small pre-rendered sprite per colour, scaled into place.
// Building a fresh radial gradient for every light on every frame was the main cost.
const sprites = new Map();
function sprite(col) {
  let c = sprites.get(col);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, `rgba(${col},1)`);
    gr.addColorStop(0.18, `rgba(${col},0.42)`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    sprites.set(col, c);
  }
  return c;
}
function glow(ctx, x, y, rad, col, a) {
  if (a <= 0.003 || rad <= 0) return;
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * Math.min(1, a);
  ctx.drawImage(sprite(col), x - rad, y - rad, rad * 2, rad * 2);
  ctx.globalAlpha = prev;
}

// `soft` is a quarter-resolution layer: big blurry light lives there (it looks the same
// and costs a fraction to paint); crisp cores, rims and lines stay on the main canvas.
function drawFixture(ctx, f, a, t, reflect, H, soft = ctx) {
  if (a <= 0) return;
  const wob = Math.sin(t * 1.3 + f.x * 0.05) * 2;
  if (f.type === 'bulb' || f.type === 'orb') {
    glow(soft, f.x, f.y, f.R * (f.type === 'orb' ? 3 : 1.9), f.col, (f.type === 'orb' ? 0.55 : 0.32) * a);
    glow(ctx, f.x, f.y, f.R * 0.45, WHITE, 0.95 * a);
    if (reflect) glow(soft, f.x + wob, H + (H - f.y) * 0.7, f.R * 2.2, f.col, 0.3 * a * reflect);
  } else if (f.type === 'ring') {
    const cy = f.y - f.R;
    ctx.lineWidth = Math.max(5, f.R * 0.22);
    ctx.strokeStyle = `rgba(${f.col},${0.16 * a})`;
    ctx.beginPath(); ctx.ellipse(f.x, cy, f.R, f.R, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = Math.max(1.4, f.R * 0.05);
    ctx.strokeStyle = `rgba(${WHITE},${0.9 * a})`;
    ctx.beginPath(); ctx.ellipse(f.x, cy, f.R, f.R, 0, 0, Math.PI * 2); ctx.stroke();
    glow(soft, f.x, cy, f.R * 1.8, f.col, 0.18 * a);
    if (reflect) {
      ctx.lineWidth = Math.max(3, f.R * 0.12);
      ctx.strokeStyle = `rgba(${f.col},${0.35 * a * reflect})`;
      ctx.beginPath(); ctx.ellipse(f.x + wob, f.y + f.R * 0.92, f.R * 1.04, f.R * 0.9, 0, 0, Math.PI * 2); ctx.stroke();
      // broken shimmer under the ring
      ctx.fillStyle = `rgba(${f.col},${0.22 * a * reflect})`;
      for (let i = 0; i < 6; i++) {
        const yy = f.y + f.R * (0.3 + i * 0.3);
        const ww = f.R * (1.4 - i * 0.15) * (0.7 + 0.3 * Math.sin(t * 2 + i));
        ctx.fillRect(f.x - ww / 2 + Math.sin(t + i) * 3, yy, ww, 1.4);
      }
    }
  } else if (f.type === 'beam') {
    const spread = f.R * 0.2;
    for (const [wid, alpha] of [[1, 0.14], [0.45, 0.2], [0.14, 0.32]]) {
      const g = soft.createLinearGradient(f.x, f.y, f.x, f.y - f.R);
      g.addColorStop(0, `rgba(${f.col},${alpha * a})`);
      g.addColorStop(0.55, `rgba(${f.col},${alpha * 0.35 * a})`);
      g.addColorStop(1, `rgba(${f.col},0)`);
      soft.fillStyle = g;
      soft.beginPath(); soft.moveTo(f.x - 3, f.y); soft.lineTo(f.x - spread * wid, f.y - f.R); soft.lineTo(f.x + spread * wid, f.y - f.R); soft.lineTo(f.x + 3, f.y); soft.fill();
    }
    glow(ctx, f.x, f.y, 22, f.col, 0.5 * a);
    if (reflect) {
      const gr = soft.createLinearGradient(f.x, f.y, f.x, f.y + f.R * 0.45);
      gr.addColorStop(0, `rgba(${f.col},${0.22 * a * reflect})`);
      gr.addColorStop(1, `rgba(${f.col},0)`);
      soft.fillStyle = gr;
      soft.fillRect(f.x - spread * 0.4 + wob, f.y, spread * 0.8, f.R * 0.45);
    }
  }
}

/**
 * Paint one frame.
 * s = { t, level: (fixture) => 0..1, rigging 0..1, crowd 0..1, dawn 0..1, fan 0..1,
 *       user: [{type,x,y,R,col,a}], shore: bool, reeds: bool, sway }
 */
export function drawScene(ctx, world, s = {}) {
  const { w, h, H, setting, sky, step } = world;
  const t = s.t || 0;
  const dawn = s.dawn || 0;
  const reflect = REFLECT[setting] ?? 0.4;
  const level = s.level || (() => 0);
  const lit = world.fx.map((f) => level(f) * (1 - dawn * 0.98));
  const user = s.user || [];
  const total = (lit.reduce((a, b) => a + b, 0) + user.reduce((a, u) => a + (u.a ?? 1) * 4, 0)) / Math.max(12, world.fx.length || 12);

  // still layer, cached per world and redrawn only when the dawn changes noticeably
  const dq = Math.round(dawn * 40) / 40;
  if (!world.base || world.baseDawn !== dq) {
    const scale = ctx.getTransform().a || 1;
    const c = world.base || document.createElement('canvas');
    c.width = Math.round(w * scale);
    c.height = Math.round(h * scale);
    const bctx = c.getContext('2d');
    bctx.setTransform(scale, 0, 0, scale, 0, 0);
    paintStill(bctx, world, dq);
    world.base = c;
    world.baseDawn = dq;
  }
  ctx.drawImage(world.base, 0, 0, w, h);
  // haze from the installation
  if (total > 0.01) {
    const hz = ctx.createLinearGradient(0, H - h * 0.35, 0, H);
    hz.addColorStop(0, `rgba(${CYAN},0)`);
    hz.addColorStop(1, `rgba(${CYAN},${Math.min(0.22, total * 0.18)})`);
    ctx.fillStyle = hz;
    ctx.fillRect(0, H - h * 0.35, w, h * 0.35);
  }
  // stars
  const starA = (1 - dawn) * (1 - Math.min(0.6, total * 0.5));
  if (starA > 0.02) {
    for (const st of world.stars) {
      ctx.fillStyle = `rgba(${WHITE},${st.a * starA * (0.75 + 0.25 * Math.sin(t * 1.5 + st.tw))})`;
      ctx.fillRect(st.x, st.y, st.s, st.s);
    }
  }
  if (reflect >= 0.2) {
    // ripples
    ctx.fillStyle = `rgba(${WHITE},${0.035 + Math.min(0.08, total * 0.08)})`;
    for (let i = 0; i < 70; i++) {
      const yy = H + ((i * 37) % 100) / 100 * (h - H) * 0.9 + 4;
      const xx = ((i * 211 + t * 12 * (1 + (i % 3))) % (w + 200)) - 100;
      ctx.fillRect(xx, yy, 20 + (i % 7) * 12, 1);
    }
  }

  // The installation layer (cables, fixtures, the visitor's lights, the fan) is cached and
  // only repainted when what is lit actually changes; scrolling through a held scene then
  // costs one image copy instead of a hundred glows.
  const q = (v) => Math.round(clamp01(v) * 16);
  const key = [
    q(s.rigging || 0), q(s.fan || 0), Math.round(dawn * 40), Math.round(total * 16),
    lit.map(q).join(''),
    user.map((u) => `${u.x | 0},${u.y | 0},${u.type},${q(u.a ?? 1)}`).join(';'),
  ].join('|');
  const anyLight = (s.rigging || 0) > 0 || (s.fan || 0) > 0 || user.length > 0 || lit.some((v) => v > 0.02) || (world.windows.length && total > 0);
  if (anyLight) {
    if (world.lightsKey !== key && world.prevKey === key) {
      // the lights have held still for two frames: keep a copy of them
      const scale = ctx.getTransform().a || 1;
      const c = world.lights || document.createElement('canvas');
      const cw = Math.round(w * scale), ch = Math.round(h * scale);
      if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
      const lc = c.getContext('2d');
      lc.setTransform(1, 0, 0, 1, 0, 0);
      lc.clearRect(0, 0, cw, ch);
      lc.setTransform(scale, 0, 0, scale, 0, 0);
      lc.globalCompositeOperation = 'lighter';
      paintLights(lc, world, s, lit.map((v) => q(v) / 16), user, 0, reflect, H, dawn, total);
      world.lights = c;
      world.lightsKey = key;
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (world.lightsKey === key) ctx.drawImage(world.lights, 0, 0, w, h);
    else {
      // changing: lights that have finished switching on come from a picture, the rest are drawn
      const done = dawn === 0 && !user.length ? settledLights(ctx, world, lit, reflect) : null;
      if (done) ctx.drawImage(world.settled, 0, 0, w, h);
      paintLights(ctx, world, s, done ? lit.map((v, i) => (done.has(i) ? 0 : v)) : lit, user, t, reflect, H, dawn, total);
    }
    ctx.restore();
  }
  world.prevKey = key;

  // dawn sun, pale, on the horizon
  if (dawn > 0.4) glow(ctx, w * 0.32, H - 4, h * 0.5, '255,246,226', 0.35 * (dawn - 0.4));

  // near shore and the people who came
  if (s.shore) {
    const sy = world.shoreY;
    ctx.fillStyle = mixRGB([0, 4, 5], [16, 30, 28], dawn);
    ctx.beginPath();
    ctx.moveTo(0, sy + 6);
    ctx.quadraticCurveTo(w * 0.5, sy - 8, w, sy + 4);
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
    const c = s.crowd || 0;
    if (c > 0) {
      for (const p of world.crowd) {
        const a = span(c, p.at * 0.7, p.at * 0.7 + 0.3);
        if (a <= 0) continue;
        const k = p.s;
        ctx.fillStyle = `rgba(0,3,4,${a})`;
        ctx.beginPath(); ctx.arc(p.x, sy - 15 * k, 4.2 * k, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(p.x, sy + 2 * k, 8 * k, 11 * k, 0, Math.PI, 0); ctx.fill();
        ctx.fillRect(p.x - 8 * k, sy + 2 * k, 16 * k, h);
      }
    }
  }
  if (s.reeds) drawReeds(ctx, world, t, s.sway ?? 1, dawn);
}


/** Adds each light to one picture as it finishes switching on; starts over when one goes off again. */
function settledLights(ctx, world, lit, reflect) {
  const { w, h, H, fx } = world;
  const scale = ctx.getTransform().a || 1;
  const cw = Math.round(w * scale), ch = Math.round(h * scale);
  const c = world.settled || (world.settled = document.createElement('canvas'));
  let done = world.settledSet;
  const lc = c.getContext('2d');
  if (!done || c.width !== cw || c.height !== ch || [...done].some((i) => lit[i] < 1)) {
    c.width = cw; // also clears it
    c.height = ch;
    done = world.settledSet = new Set();
  }
  lc.setTransform(scale, 0, 0, scale, 0, 0);
  lc.globalCompositeOperation = 'lighter';
  lit.forEach((v, i) => {
    if (v >= 1 && !done.has(i)) {
      drawFixture(lc, fx[i], 1, 0, reflect, H);
      done.add(i);
    }
  });
  return done.size ? done : null;
}

function paintLights(ctx, world, s, lit, user, t, reflect, H, dawn, total) {
  const soft = ctx;
  ctx.globalCompositeOperation = 'lighter';
  // city windows come on with the lights
  if (world.windows.length && total > 0) {
    for (const wd of world.windows) {
      if (wd.k > total * 1.4) continue;
      ctx.fillStyle = `rgba(${wd.k > 0.5 ? CYAN : MOSS},${0.7 * (1 - dawn)})`;
      ctx.fillRect(wd.x, wd.y, 3, 4);
    }
  }
  // rigging: cables drawn in before anything glows
  if (s.rigging > 0) {
    ctx.strokeStyle = `rgba(${WHITE},${0.22 * (1 - dawn)})`;
    ctx.lineWidth = 1;
    for (const c of world.cables) {
      ctx.beginPath();
      const steps = 40;
      const upto = Math.floor(steps * clamp01(s.rigging));
      for (let i = 0; i <= upto; i++) {
        const k = i / steps;
        const x = mix(c.x0, c.x1, k), y = mix(c.y0, c.y1, k) + Math.sin(k * Math.PI) * c.sag;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
  }
  // the installation
  world.fx.forEach((f, i) => drawFixture(ctx, f, lit[i], t, reflect, H, soft));
  // lights the visitor placed
  for (const u of user) {
    if (u.type === 'orb') {
      ctx.strokeStyle = `rgba(${WHITE},${0.18 * (u.a ?? 1)})`;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(u.x, 0); ctx.lineTo(u.x, u.y - u.R * 0.6); ctx.stroke();
    }
    drawFixture(ctx, u, u.a ?? 1, t, reflect, H, soft);
  }
  // the fan of beams, like the rays in the logo
  const fan = world.fan;
  if (fan && s.fan > 0) {
    const a = s.fan * (1 - dawn);
    for (let i = 0; i < fan.rays; i++) {
      const ang = -Math.PI / 2 + 0.06 + (i / (fan.rays - 1)) * (Math.PI * 0.4) * s.fan;
      const ex = fan.x + Math.cos(ang) * fan.len;
      const ey = fan.y + Math.sin(ang) * fan.len;
      const lg = ctx.createLinearGradient(fan.x, fan.y, ex, ey);
      lg.addColorStop(0, `rgba(${i % 2 ? MOSS : CYAN},${0.75 * a})`);
      lg.addColorStop(1, `rgba(${CYAN},0)`);
      ctx.strokeStyle = lg;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(fan.x, fan.y); ctx.lineTo(ex, ey); ctx.stroke();
    }
    glow(soft, fan.x, fan.y, 40, WHITE, 0.8 * a);
  }
}

function paintStill(ctx, world, dawn) {
  const { w, h, H, setting, sky, step } = world;
  const reflect = REFLECT[setting] ?? 0.4;
  // sky
  const sk = ctx.createLinearGradient(0, 0, 0, H);
  sk.addColorStop(0, mixRGB([2, 8, 11], [36, 78, 86], dawn));
  sk.addColorStop(0.7, mixRGB([4, 20, 24], [120, 178, 172], dawn));
  sk.addColorStop(1, mixRGB([7, 34, 36], [214, 236, 222], dawn));
  ctx.fillStyle = sk;
  ctx.fillRect(0, 0, w, H + 1);
  // moon, low and thin
  if (dawn < 0.95) glow(ctx, w * 0.82, H * 0.22, 60 * world.unit + 30, WHITE, 0.08 * (1 - dawn));

  // ground / water
  const gr = ctx.createLinearGradient(0, H, 0, h);
  if (reflect >= 0.2) {
    gr.addColorStop(0, mixRGB([6, 30, 32], [150, 196, 188], dawn));
    gr.addColorStop(1, mixRGB([1, 8, 9], [40, 74, 72], dawn));
  } else {
    gr.addColorStop(0, mixRGB([3, 14, 13], [70, 96, 76], dawn));
    gr.addColorStop(1, mixRGB([1, 5, 5], [28, 44, 34], dawn));
  }
  ctx.fillStyle = gr;
  ctx.fillRect(0, H, w, h - H);
  if (reflect >= 0.2) {
    // mirrored treeline, broken by ripples
    ctx.fillStyle = mixRGB([1, 9, 10], [70, 110, 104], dawn);
    for (let i = 0; i < sky.length; i++) {
      const hh = sky[i] * 0.55;
      if (hh > 1) ctx.fillRect(i * step, H, step + 0.5, hh);
    }
  }
  // skyline / treeline silhouette
  ctx.fillStyle = mixRGB([1, 7, 8], [34, 66, 64], dawn);
  ctx.beginPath();
  ctx.moveTo(0, H + 1);
  for (let i = 0; i < sky.length; i++) ctx.lineTo(i * step, H - sky[i]);
  ctx.lineTo(w, H + 1);
  ctx.closePath();
  ctx.fill();

}

/** The same place in full daylight, as one still picture. Faded over the night scene it gives
 *  dusk for the cost of an opacity change, instead of repainting sky and water at every step. */
export function drawDay(ctx, world) {
  paintStill(ctx, world, 1);
  glow(ctx, world.w * 0.32, world.H - 4, world.h * 0.5, '255,246,226', 0.18);
}

export function drawReeds(ctx, world, t, sway = 1, dawn = 0) {
  const { h } = world;
  ctx.strokeStyle = mixRGB([0, 4, 5], [14, 28, 26], dawn);
  ctx.fillStyle = ctx.strokeStyle;
  ctx.lineCap = 'round';
  for (const r of world.reeds) {
    const sw = Math.sin(t * 0.9 + r.ph) * 6 * sway;
    ctx.lineWidth = r.wid;
    ctx.beginPath();
    ctx.moveTo(r.x, h + 2);
    ctx.quadraticCurveTo(r.x + r.bend * 0.3, h - r.hgt * 0.6, r.x + r.bend + sw, h - r.hgt);
    ctx.stroke();
    if (r.head) {
      ctx.beginPath();
      ctx.ellipse(r.x + r.bend + sw, h - r.hgt + 8, 2.6, 9, r.bend * 0.004, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
