import { Link } from 'react-router-dom';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import NightCanvas from '../components/NightCanvas.jsx';
import Scene from '../components/Scene.jsx';
import { openShowreel } from '../components/Showreel.jsx';
import { drawReeds, ignite, span, LIGHT_COLORS } from '../lib/night.js';
import { prefersReducedMotion, useActProgress, useMedia, useSeams } from '../lib/scroll.js';
import { getProjects } from '../lib/api.js';
import useLightOn from '../lib/useLightOn.js';
import { categoryLabel } from '../lib/labels.js';

// One night, in seven scenes: dusk, the empty place, lights on (the peak), the nights we built,
// what we do, a place you light yourself, and dawn, when everything is gone again.

export default function Home() {
  const reduced = useMemo(prefersReducedMotion, []);
  const root = useRef(null);
  useSeams(root);
  return (
    <div className={`night ${reduced ? 'is-still' : ''}`} ref={root}>
      <Dusk reduced={reduced} />
      <Empty reduced={reduced} />
      <LightsOn reduced={reduced} />
      <Nights reduced={reduced} />
      <WhatWeDo reduced={reduced} />
      <YourPlace />
      <Dawn reduced={reduced} />
    </div>
  );
}

/* Each letter of the name is a bulb: a wave of light runs through them, then they go dark
   for a moment, like a rig being tested. A few letters lag and flicker, as filaments do. */
const FLICKER = [0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0];

/* 1. Dusk: four planes. Sky and water, mist, the name, reeds in front. */
function Dusk({ reduced }) {
  const ref = useRef(null);
  const planes = useRef({});
  const pointer = useRef({ x: 0, y: 0 });
  const apply = (p) => {
    const { x, y } = pointer.current;
    const P = planes.current;
    if (P.back) P.back.style.transform = `translate3d(${x * -6}px, ${p * 6 + y * -4}vh, 0) scale(${1.04 + p * 0.04})`;
    if (P.mist) P.mist.style.transform = `translate3d(${x * -12}px, ${p * -8}vh, 0)`;
    if (P.title) {
      P.title.style.transform = `translate3d(${x * -18}px, ${p * -16}vh, 0)`;
      P.title.style.opacity = String(Math.max(0, 1 - p * 1.25));
    }
    if (P.front) P.front.style.transform = `translate3d(${x * -30}px, ${p * -24}vh, 0) scale(${1 + p * 0.18})`;
  };
  const progress = useActProgress(ref, reduced ? undefined : apply);

  useEffect(() => {
    if (reduced || !window.matchMedia('(pointer: fine)').matches) return;
    const onMove = (e) => {
      pointer.current = { x: e.clientX / window.innerWidth - 0.5, y: e.clientY / window.innerHeight - 0.5 };
      apply(progress.current);
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  return (
    <section className="act act-dusk" ref={ref} aria-labelledby="dusk-title">
      <div className="stage">
        <div className="plane" ref={(el) => (planes.current.back = el)}>
          <NightCanvas fixtures="none" seed={11} frame={() => ({ shore: false })} label="A dark lake at dusk, with a line of trees on the far shore" />
        </div>
        <div className="plane mist" ref={(el) => (planes.current.mist = el)} aria-hidden="true" />
        <div className="dusk-copy" ref={(el) => (planes.current.title = el)}>
          <h1 id="dusk-title" className="dusk-title" aria-label="Ethereal Matters">
            {['Ethereal', 'Matters'].map((word, w) => (
              <span className="dusk-word" key={word} aria-hidden="true">
                {[...word].map((ch, i) => (
                  <span className="bulb-letter" key={i} style={{ '--i': i + w * 8, '--f': FLICKER[(i + w * 8) % FLICKER.length] }}>
                    {ch}
                  </span>
                ))}
              </span>
            ))}
          </h1>
          <p className="dusk-lede">We build places out of light, by lakes, in woods and in parks, for one night at a time.</p>
          <div className="dusk-actions">
            <button className="btn btn-solid" onClick={openShowreel}>Play the showreel</button>
            <Link className="btn btn-ghost" to="/contact">Plan an event</Link>
          </div>
        </div>
        <div className="plane front" ref={(el) => (planes.current.front = el)}>
          <NightCanvas fixtures="none" seed={11} paint={(ctx, world, t) => drawReeds(ctx, world, t)} />
        </div>
      </div>
    </section>
  );
}

/* 2. The empty place: the frame holds still, the words light up. */
const EMPTY_TEXT = 'A place is not only walls. At night, light decides where a room begins and where it ends.';
function Empty({ reduced }) {
  const ref = useRef(null);
  useActProgress(ref);
  const words = EMPTY_TEXT.split(' ');
  return (
    <section className="act act-empty" ref={ref} style={reduced ? { '--p': 1 } : undefined}>
      <div className="stage">
        <NightCanvas fixtures="peak" seed={7} frame={() => ({ shore: true })} className="dim" />
        <p className="empty-text" style={{ '--n': words.length }}>
          {words.map((w, i) => (
            <span key={i} className="lit-word" style={{ '--w': i }}>{w} </span>
          ))}
        </p>
      </div>
    </section>
  );
}

/* 3. Lights on: the peak. Scroll is the switch. */
const PEAK_CAPTIONS = [
  { a: -0.1, b: 0.17, pos: 'tl', text: 'We come at night and walk the place in the dark.' },
  { a: 0.2, b: 0.38, pos: 'r', text: 'Then we switch it on.' },
  { a: 0.42, b: 0.6, pos: 'bl', text: 'One light at a time, until the water answers.' },
  { a: 0.63, b: 0.78, pos: 'r', text: 'And people walk in.' },
];
function LightsOn({ reduced }) {
  const ref = useRef(null);
  const progress = useActProgress(ref);
  const frame = () => {
    const p = reduced ? 1 : progress.current;
    return {
      level: (f) => ignite(p, f.at),
      rigging: span(p, 0.02, 0.2),
      crowd: span(p, 0.6, 0.86),
      fan: span(p, 0.78, 0.9),
      shore: true,
    };
  };
  return (
    <section className="act act-peak" ref={ref} aria-label="Lights on" style={reduced ? { '--p': 1 } : undefined}>
      <div className="stage">
        <NightCanvas fixtures="peak" seed={7} frame={frame} label="The lake lights up: rings of light float on the water, strings of bulbs hang between the trees, people gather on the shore" />
        {PEAK_CAPTIONS.map((c) => (
          <p key={c.text} className={`cap cap-${c.pos}`} style={{ '--a': c.a, '--b': c.b }}>{c.text}</p>
        ))}
        <div className="peak-hold">
          <h2>A room with no walls.</h2>
        </div>
      </div>
    </section>
  );
}

/* 4. Nights we built: sideways, like walking the shore. Native swipe on phones. */
function Nights({ reduced }) {
  const ref = useRef(null);
  const track = useRef(null);
  const [items, setItems] = useState([]);
  const phone = useMedia('(max-width: 760px)');
  const native = reduced || phone;
  const [height, setHeight] = useState(null);
  const room = useRef(0);

  useEffect(() => {
    getProjects({}, { limit: 6 }).then((r) => setItems(r.items)).catch(() => setItems([]));
  }, []);

  useLayoutEffect(() => {
    if (native) return setHeight(null);
    const measure = () => {
      const el = track.current;
      if (!el) return;
      room.current = Math.max(0, el.scrollWidth - window.innerWidth);
      // the row moves a little faster than the scroll, so this act stays shorter than the peak
      setHeight(room.current * 0.6 + window.innerHeight * 1.1);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [native, items.length]);

  useLightOn(ref, '.night-card', [items.length]);
  useActProgress(ref, native ? undefined : (p) => {
    if (track.current) track.current.style.transform = `translate3d(${-Math.min(1, p * 1.08) * room.current}px,0,0)`;
  });

  return (
    <section className={`act act-nights ${native ? 'is-native' : ''}`} ref={ref} style={height ? { height } : undefined} aria-labelledby="nights-title">
      <div className="stage">
        <div className="nights-track" ref={track}>
          <div className="nights-intro">
            <h2 id="nights-title">Nights we built</h2>
            <p>Festivals by the water, parties in the woods, a greenhouse at midnight.</p>
          </div>
          {items.map((p) => (
            <Link key={p.slug} to={`/works/${p.slug}`} className="night-card">
              <div className="night-card-media"><Scene project={p} /></div>
              <h3>{p.title}</h3>
              <p className="night-card-meta">{categoryLabel(p.category)}, {p.region}, {p.year}</p>
              <p>{p.summary}</p>
            </Link>
          ))}
          <Link to="/works" className="night-card night-card-all">
            <span>All works</span>
            <small>Filter by place, light and year</small>
          </Link>
        </div>
      </div>
    </section>
  );
}

/* 5. What we do: each service cut open by a fan of rays, like the logo. */
const SERVICES = [
  { title: 'Installations', text: 'Light objects made for one place: rings on a lake, lit clearings, lines through the reeds.' },
  { title: 'Stage and dance floor', text: 'Lasers, haze and light that follows the music, out into the trees.' },
  { title: 'Projection mapping', text: 'Moving images fitted to walls, tunnels, trees and water.' },
  { title: 'Private nights', text: 'Weddings and dinners in gardens and greenhouses. Faces stay visible.' },
];
function WhatWeDo({ reduced }) {
  const ref = useRef(null);
  useActProgress(ref);
  return (
    <section className="act act-what" ref={ref} style={reduced ? { '--p': 1 } : undefined} aria-labelledby="what-title">
      <div className="stage">
        <div className="what-head">
          <h2 id="what-title">What we do</h2>
          <p>Every project starts the same way: we visit your place after dark, at the hour your event happens.</p>
          <Link className="text-link" to="/services">All services</Link>
        </div>
        <ul className="what-list">
          {SERVICES.map((s, i) => (
            <li key={s.title} style={{ '--s': 0.08 + i * 0.19 }}>
              <svg className="what-rays" viewBox="0 0 40 40" aria-hidden="true">
                {[0, 15, 30, 45, 60, 75, 90].map((d) => (
                  <line key={d} x1="2" y1="38" x2={2 + 34 * Math.sin((d * Math.PI) / 180)} y2={38 - 34 * Math.cos((d * Math.PI) / 180)} />
                ))}
              </svg>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* 6. Light your place: the signature move. Tap the dark, then send us what you made. */
const PLACES = [
  { key: 'lake', world: 'lake', label: 'Lake' },
  { key: 'forest', world: 'forest', label: 'Woods' },
  { key: 'park', world: 'park', label: 'Park' },
  { key: 'urban', world: 'city', label: 'City' },
];
const MAX_LIGHTS = 40;
function YourPlace() {
  const canvas = useRef(null);
  const lights = useRef([]);
  const [place, setPlace] = useState(PLACES[0]);
  const [count, setCount] = useState(0);
  const colorIx = useRef(0);

  const add = (x, y) => {
    const world = canvas.current?.world();
    if (!world) return;
    const { H, h, unit, setting } = world;
    const col = LIGHT_COLORS[colorIx.current++ % 3];
    let light;
    if (y < H - 4) light = { type: 'orb', x, y, R: 9 * unit + 5, col };
    else if (setting === 'lake' || setting === 'city') {
      const depth = y - H;
      light = { type: 'ring', x, y, R: 10 + depth * 0.3, col };
    } else light = { type: 'beam', x, y, R: (h - y) * 0.6 + world.skyAt(x) * 1.6 + 40 * unit, col };
    light.born = performance.now();
    lights.current = [...lights.current, light].slice(-MAX_LIGHTS);
    setCount(lights.current.length);
    canvas.current.redraw();
  };

  const onPointerDown = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    add(e.clientX - r.left, e.clientY - r.top);
  };
  const addRandom = () => {
    const world = canvas.current?.world();
    if (!world) return;
    add(world.w * (0.1 + Math.random() * 0.8), world.H * (0.55 + Math.random() * 0.75));
  };
  const clear = () => {
    lights.current = [];
    setCount(0);
    canvas.current?.redraw();
  };
  // lights stay put when the place changes size; clearing on a new place keeps the sketch honest
  const choose = (p) => {
    setPlace(p);
    clear();
  };

  const frame = () => {
    const now = performance.now();
    return {
      user: lights.current.map((l) => ({ ...l, a: ignite(Math.min(1, (now - l.born) / 900), 0) })),
      shore: false,
      reeds: place.world !== 'city',
      sway: 0.6,
    };
  };

  return (
    <section className="act act-yours" aria-labelledby="yours-title">
      <NightCanvas
        ref={canvas}
        fixtures="none"
        seed={23}
        setting={place.world}
        frame={frame}
        className="yours-canvas"
        onClick={onPointerDown}
        label={`A dark ${place.label.toLowerCase()} at night with ${count} lights you placed`}
      />
      {count === 0 && <p className="yours-hint" aria-hidden="true">Tap the dark</p>}
      <div className="yours-panel">
        <h2 id="yours-title">Light your place</h2>
        <p>Pick a place. Tap anywhere in the dark to put a light there. Then send it to us.</p>
        <div className="chips" role="radiogroup" aria-label="Kind of place">
          {PLACES.map((p) => (
            <button key={p.key} role="radio" aria-checked={place.key === p.key} className={`chip-choice ${place.key === p.key ? 'is-on' : ''}`} onClick={() => choose(p)}>
              {p.label}
            </button>
          ))}
        </div>
        <p className="yours-count" aria-live="polite">{count === 0 ? 'No lights yet.' : `${count} ${count === 1 ? 'light' : 'lights'} placed.`}</p>
        <div className="yours-actions">
          <button className="btn btn-ghost" onClick={addRandom}>Add a light</button>
          <button className="btn btn-ghost" onClick={clear} disabled={!count}>Switch them off</button>
        </div>
        <Link className="btn btn-solid yours-cta" to={`/contact?setting=${place.key}${count ? `&lights=${count}` : ''}`}>
          Plan this night
        </Link>
      </div>
    </section>
  );
}

/* 7. Dawn: lights off in reverse, the sky pales, nothing is left. */
function Dawn({ reduced }) {
  const ref = useRef(null);
  const progress = useActProgress(ref);
  const frame = () => {
    const p = reduced ? 1 : progress.current;
    return {
      // last on, first off
      level: (f) => 1 - ignite(p, 0.1 + ((0.8 - f.at) / 0.58) * 0.42),
      fan: 1 - span(p, 0.02, 0.12),
      crowd: 1 - span(p, 0.12, 0.42),
      rigging: 1 - span(p, 0.55, 0.72),
      dawn: span(p, 0.3, 0.82),
      shore: true,
    };
  };
  return (
    <section className="act act-dawn" ref={ref} style={reduced ? { '--p': 1 } : undefined} aria-labelledby="dawn-title">
      <div className="stage">
        <NightCanvas fixtures="peak" seed={7} frame={frame} label="Dawn over the lake. The lights are switched off and taken away." />
        <p className="cap cap-tl dawn-cap" style={{ '--a': 0.04, '--b': 0.42 }}>By morning, it is gone.</p>
        <div className="dawn-close">
          <h2 id="dawn-title">We leave every place as dark as we found it.</h2>
          <p>Tell us where your night happens. We will come and look at it after sunset.</p>
          <div className="dawn-actions">
            <Link className="btn btn-dark" to="/contact">Plan an event with us</Link>
            <a className="text-link" href="mailto:hello@etherealmatters.com">hello@etherealmatters.com</a>
          </div>
        </div>
      </div>
    </section>
  );
}
