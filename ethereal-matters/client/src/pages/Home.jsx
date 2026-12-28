import { Link } from 'react-router-dom';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import NightCanvas from '../components/NightCanvas.jsx';
import Scene from '../components/Scene.jsx';
import { openShowreel } from '../components/Showreel.jsx';
import { drawDay, drawReeds, ignite, span, LIGHT_COLORS } from '../lib/night.js';
import { prefersReducedMotion, useActProgress, useMedia, useSeams } from '../lib/scroll.js';
import { getProjects } from '../lib/api.js';
import useLightOn from '../lib/useLightOn.js';
import { categoryLabel } from '../lib/labels.js';

// One night, in seven scenes: dusk, the empty place and lights on (the peak) share one lake that
// stays on screen while the light changes (Story); then the nights we built,
// what we do, a place you light yourself, and dawn, when everything is gone again.

export default function Home() {
  const reduced = useMemo(prefersReducedMotion, []);
  const root = useRef(null);
  useSeams(root);
  return (
    <div className={`night ${reduced ? 'is-still' : ''}`} ref={root}>
      {reduced ? (
        <>
          <DuskStill />
          <Empty />
          <LightsOn />
        </>
      ) : (
        <Story />
      )}
      <Nights reduced={reduced} />
      <WhatWeDo reduced={reduced} />
      <YourPlace />
      <Dawn reduced={reduced} />
    </div>
  );
}

const DAY = 0.85;
const EMPTY_WORDS = 'A place is not only walls. At night, light decides where a room begins and where it ends.'.split(' ');
const PEAK_CAPTIONS = [
  { a: 0, b: 0.17, pos: 'tl', text: 'We come at night and walk the place in the dark.' },
  { a: 0.2, b: 0.38, pos: 'r', text: 'Then we switch it on.' },
  { a: 0.42, b: 0.6, pos: 'bl', text: 'One light at a time, until the water answers.' },
  { a: 0.63, b: 0.78, pos: 'r', text: 'And people walk in.' },
];
const LAKE = 'One lake: evening falls over it, then its lights come on. Rings of light float on the water, strings of bulbs hang between the trees, people gather on the shore';
const peakState = (p) => ({
  level: (f) => ignite(p, f.at),
  rigging: span(p, 0.02, 0.2),
  crowd: span(p, 0.6, 0.86),
  fan: span(p, 0.78, 0.9),
  shore: true,
});

/* 1 to 3. One pinned lake. Its share of the scroll: daylight falls (0 to .26), the words light up
   (.26 to .46), the installation comes on (.46 to 1). Until the lights start, scrolling only
   changes opacity and transforms, so the lake itself is never repainted. */
const NIGHTFALL = 0.26;
const SWITCH_ON = 0.46;
const part = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
function Story() {
  const ref = useRef(null);
  const el = useRef({});
  const peak = useRef(0);
  const keep = (name) => (node) => { el.current[name] = node; };
  const apply = (p) => {
    const E = el.current;
    const dusk = part(p, 0, NIGHTFALL);
    const words = part(p, NIGHTFALL, SWITCH_ON);
    const lights = part(p, SWITCH_ON, 1);
    peak.current = lights;
    const show = (node, o) => {
      node.style.opacity = o.toFixed(3);
      node.style.visibility = o > 0.004 ? 'visible' : 'hidden';
    };
    // day over night, as one slow move closer to the water's level
    const day = 1 - span(dusk, 0.05, 0.8);
    show(E.day, day * DAY);
    E.back.style.transform = `scale(${(1.08 - 0.08 * span(p, 0, SWITCH_ON)).toFixed(4)})`;
    // the reeds sink out of the frame, roots and all
    E.reeds.style.transform = `translate3d(0, ${(dusk * dusk * 55).toFixed(2)}vh, 0) scale(${(1 + dusk * 0.12).toFixed(4)})`;
    // the name: dark ink on the daylight, pale once it is dark
    const ink = part(day, 0.42, 0.58);
    E.copy.style.transform = `translate3d(0, ${(dusk * -12).toFixed(2)}vh, 0)`;
    show(E.copy, 1 - part(dusk, 0.62, 0.86));
    E.ink.style.opacity = ink.toFixed(3);
    E.pale.style.opacity = (1 - ink).toFixed(3);
    E.copy.classList.toggle('is-dark', ink < 0.5);
    // the words, on a slightly darker lake
    const wordsOn = span(dusk, 0.9, 1) * (1 - span(words, 0.86, 1));
    show(E.words, wordsOn);
    show(E.veil, 0.45 * span(dusk, 0.7, 1) * (1 - span(words, 0.86, 1)));
    if (wordsOn > 0) E.words.style.setProperty('--p', words.toFixed(3));
    // the lights
    show(E.captions, lights > 0 ? 1 : 0);
    if (lights > 0) E.captions.style.setProperty('--p', lights.toFixed(4));
  };
  const progress = useActProgress(ref, apply, { cssVar: false });
  // paint the opening state at once, before any scroll
  useLayoutEffect(() => {
    apply(progress.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="act act-dusk act-story" ref={ref} aria-labelledby="dusk-title">
      <div className="stage">
        <div className="lake" ref={keep('back')}>
          <NightCanvas pace="calm" live={() => peak.current > 0} fixtures="peak" seed={7} frame={() => peakState(peak.current)} label={LAKE} />
          {/* the same lake in daylight, laid on top and faded out as you scroll */}
          <div className="day-layer" ref={keep('day')}>
            <NightCanvas pace="once" fixtures="peak" seed={7} paint={drawDay} />
          </div>
        </div>
        <div className="veil" ref={keep('veil')} aria-hidden="true" />
        <DuskCopy keep={keep} />
        <div className="plane front" ref={keep('reeds')}>
          <NightCanvas pace="calm" fixtures="none" seed={11} paint={(ctx, world, t) => drawReeds(ctx, world, t)} />
        </div>
        <EmptyText innerRef={keep('words')} />
        <div className="captions" ref={keep('captions')}><Captions /></div>
      </div>
    </section>
  );
}

function DuskCopy({ keep = () => undefined, dark = false }) {
  return (
    <div className={`dusk-copy ${dark ? 'is-dark' : ''}`} ref={keep('copy')}>
      <p className="dusk-lede">We build places out of light, by lakes, in woods and in parks, for one night at a time.</p>
      <div className="dusk-center">
        <h1 id="dusk-title" className="dusk-title" aria-label="Ethereal Matters">
          {/* two still copies, crossfaded: nothing is repainted while scrolling */}
          <span className="title-night" ref={keep('pale')} aria-hidden="true"><span>Ethereal</span><span>Matters</span></span>
          <span className="title-day" ref={keep('ink')} aria-hidden="true"><span>Ethereal</span><span>Matters</span></span>
        </h1>
        <div className="dusk-actions">
          <button className="btn btn-solid" onClick={openShowreel}>Play the showreel</button>
          <Link className="btn btn-ghost" to="/contact">Plan an event</Link>
        </div>
      </div>
    </div>
  );
}

function EmptyText({ innerRef }) {
  return (
    <p className="empty-text" ref={innerRef} style={{ '--n': EMPTY_WORDS.length }}>
      {EMPTY_WORDS.map((w, i) => (
        <span key={i} className="lit-word" style={{ '--w': i }}>{w} </span>
      ))}
    </p>
  );
}

function Captions() {
  return (
    <>
      {PEAK_CAPTIONS.map((c) => (
        <p key={c.text} className={`cap cap-${c.pos}`} style={{ '--a': c.a, '--b': c.b }}>{c.text}</p>
      ))}
      <div className="peak-hold">
        <h2>A room with no walls.</h2>
      </div>
    </>
  );
}

/* With "reduce motion" on, the same three moments are separate, finished pictures. */
function DuskStill() {
  return (
    <section className="act act-dusk" aria-labelledby="dusk-title">
      <div className="stage">
        <NightCanvas fixtures="none" seed={11} frame={() => ({ shore: false })} label="A lake at night, with a line of trees on the far shore" />
        <DuskCopy dark />
        <div className="plane front"><NightCanvas fixtures="none" seed={11} paint={(ctx, world, t) => drawReeds(ctx, world, t)} /></div>
      </div>
    </section>
  );
}
function Empty() {
  return (
    <section className="act act-empty" style={{ '--p': 1 }}>
      <div className="stage">
        <NightCanvas fixtures="peak" seed={7} frame={() => ({ shore: true })} className="dim" />
        <EmptyText />
      </div>
    </section>
  );
}
function LightsOn() {
  return (
    <section className="act act-peak" aria-label="Lights on" style={{ '--p': 1 }}>
      <div className="stage">
        <NightCanvas fixtures="peak" seed={7} frame={() => peakState(1)} label={LAKE} />
        <Captions />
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
  // every screen uses the featured night with strips (the Sila Sveta reference); no sideways pan
  const native = true;
  const [height, setHeight] = useState(null);
  const room = useRef(0);

  useEffect(() => {
    getProjects({}, { limit: 6 }).then((r) => setItems(r.items)).catch(() => setItems([]));
  }, []);

  useLayoutEffect(() => {
    if (native) {
      // the row first renders with only "All works" while projects load, and the browser keeps
      // that card in view when the others arrive; start the swipe row at the first night instead
      if (track.current) track.current.scrollLeft = 0;
      return setHeight(null);
    }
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

  const intro = (
    <div className="nights-intro">
      <h2 id="nights-title">Nights we built</h2>
      <ul className="nights-lines">
        <li style={{ '--c': 'var(--cyan)' }}><span>Festivals</span> by the water</li>
        <li style={{ '--c': 'var(--moss)' }}><span>Parties</span> in the woods</li>
        <li style={{ '--c': '#f4fbf8' }}><span>A greenhouse</span> at midnight</li>
      </ul>
    </div>
  );

  return (
    <section className={`act act-nights ${native ? 'is-native' : ''}`} ref={ref} style={height ? { height } : undefined} aria-labelledby="nights-title">
      <div className="stage">
        {/* on phones the text sits above the row, so the first night starts right under it
            and the next one peeks in from the edge: the row visibly carries on to the right */}
        {native && intro}
        {native ? <NightsStack items={items} /> : (
        <div className="nights-track" ref={track}>
          {!native && intro}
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
        )}
      </div>
    </section>
  );
}

/* Phones: one featured night and the next ones as slim lit strips beside it, like a
   row of doors left ajar. Tap a strip, or swipe, to bring that night forward. */
function NightsStack({ items }) {
  const [active, setActive] = useState(0);
  const touch = useRef(null);
  const wide = useMedia('(min-width: 761px)');
  if (!items.length) return null;
  const SHOWN = wide ? 5 : 4;
  const start = Math.max(0, Math.min(active, items.length - SHOWN));
  const shown = items.slice(start, start + SHOWN);
  const go = (i) => setActive(Math.max(0, Math.min(items.length - 1, i)));
  return (
    <div className="nights-stack-wrap">
      <div
        className="nights-stack"
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touch.current == null) return;
          const dx = e.changedTouches[0].clientX - touch.current;
          touch.current = null;
          if (Math.abs(dx) > 40) go(active + (dx < 0 ? 1 : -1));
        }}
      >
        {shown.map((p, k) => {
          const i = start + k;
          const on = i === active;
          return on ? (
            <Link key={p.slug} to={`/works/${p.slug}`} className="stack-card is-on">
              <Scene project={p} />
              <span className="stack-tag">{categoryLabel(p.category)}</span>
              <div className="stack-info">
                <small>{i === 0 ? 'Featured' : `${p.region}, ${p.year}`}</small>
                <h3>{p.title}</h3>
                <span className="stack-more">More</span>
              </div>
            </Link>
          ) : (
            <button key={p.slug} type="button" className="stack-card" onClick={() => go(i)} aria-label={`Show ${p.title}`}>
              <Scene project={p} />
            </button>
          );
        })}
      </div>
      <div className="stack-foot">
        <span className="stack-count" aria-live="polite">{active + 1} / {items.length}</span>
        <Link to="/works" className="text-link">All works</Link>
      </div>
    </div>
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
