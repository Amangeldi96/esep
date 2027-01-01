import React, { useEffect, useLayoutEffect, useRef } from "react";
import { AddIcon, TabIcon } from "./icons";

const H = 62; // менюнун бийиктиги
const R = H / 2;
const PAD = 9; // уячалардын эки четиндеги боштук
// Экөө кошулганда (multiply) кайра көк чыгат, жылган жери гана көгүлтүр жана кызгылт болот.
const EDGE_TINTS = ["#2fc4ff", "#ff6ad5"];

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Пружина: [абал, ылдамдык]
const spring = (s, to, stiffness, damping, dt) => {
  s[1] += (stiffness * (to - s[0]) - damping * s[1]) * dt;
  s[0] += s[1] * dt;
};

/** Меню менен тегерек баскычтын контуру. r чоңойгон сайын экөө суудай биригет. */
function outline(w, gap, r) {
  const c1 = w - R;
  const c2 = w + gap + R;
  const mid = (c1 + c2) / 2;
  const lift = Math.sqrt(Math.max(0, (R + r) ** 2 - ((c2 - c1) / 2) ** 2));
  if (lift <= r) {
    return `M${R} 0H${c1}A${R} ${R} 0 0 1 ${c1} ${H}H${R}A${R} ${R} 0 0 1 ${R} 0Z` +
      `M${c2} 0A${R} ${R} 0 0 1 ${c2} ${H}A${R} ${R} 0 0 1 ${c2} 0Z`;
  }
  const k = R / (R + r);
  const ax = c1 + (mid - c1) * k;
  const bx = c2 + (mid - c2) * k;
  const top = R - lift * k;
  const low = R + lift * k;
  return `M${R} 0H${c1}A${R} ${R} 0 0 1 ${ax} ${top}A${r} ${r} 0 0 0 ${bx} ${top}` +
    `A${R} ${R} 0 1 1 ${bx} ${low}A${r} ${r} 0 0 0 ${ax} ${low}A${R} ${R} 0 0 1 ${c1} ${H}` +
    `H${R}A${R} ${R} 0 0 1 ${R} 0Z`;
}

const Items = ({ items }) => items.map((item) => (
  <span key={item.id} className="dock-item">
    <TabIcon id={item.id} />
    <span>{item.label}</span>
  </span>
));

export function Dock({ items, tab, onSelect, onAdd, canAdd }) {
  const index = items.findIndex((n) => n.id === tab);
  const pill = useRef(null);
  const lens = useRef(null);
  const shape = useRef(null);
  const add = useRef(null);
  const m = useRef({ x: [0, 0], p: [0, 0], n: [0, 0], finger: null, index, w: 0, gap: 7, raf: 0, last: 0 }).current;
  const drag = useRef(null);
  const skipClick = useRef(false);

  const cell = () => (m.w - PAD * 2) / items.length;
  const centre = (i) => PAD + cell() * (i + 0.5);

  const paint = () => {
    const p = clamp(m.p[0], -0.1, 1.15);
    const pull = Math.min(Math.abs(m.x[1]) * 0.012, 16) * clamp(p, 0, 1);
    const w = mix(cell() + 10, Math.max(cell() + 38, 100), p) + pull;
    const h = mix(54, 74, p) - pull * 0.35;
    const el = lens.current;
    const left = m.x[0] - w / 2;
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    el.style.transform = `translate3d(${left}px, ${(H - h) / 2}px, 0)`;
    el.style.setProperty("--p", clamp(p, 0, 1).toFixed(3));
    el.style.setProperty("--row", `${m.w}px`);
    el.style.setProperty("--dx", `${-left}px`);
    el.style.setProperty("--dy", `${(h - H) / 2}px`);
    el.style.setProperty("--ox", `${m.x[0]}px`);
    const d = outline(m.w, m.gap, mix(3, 8, clamp(m.n[0], 0, 1.2)));
    for (const path of shape.current.querySelectorAll("path")) path.setAttribute("d", d);
    shape.current.style.setProperty("--p", clamp(p, 0, 1).toFixed(3));
  };

  const tick = (now) => {
    const held = m.finger !== null;
    const to = held ? m.finger : centre(m.index);
    let dt = Math.min(0.034, (now - m.last) / 1000);
    m.last = now;
    for (; dt > 0; dt -= 0.004) {
      const step = Math.min(dt, 0.004);
      const glass = held || Math.abs(to - m.x[0]) > 5 ? 1 : 0;
      spring(m.x, to, held ? 700 : 340, held ? 46 : 30, step);
      spring(m.p, glass, glass ? 520 : 260, glass ? 32 : 26, step);
      spring(m.n, glass, 240, 24, step);
    }
    const still = !held && Math.abs(to - m.x[0]) < 0.1 && Math.abs(m.x[1]) < 1 &&
      [m.p, m.n].every((s) => Math.abs(s[0]) < 0.002 && Math.abs(s[1]) < 0.02);
    if (still) {
      m.x = [to, 0];
      m.p = [0, 0];
      m.n = [0, 0];
      m.raf = 0;
    } else {
      m.raf = requestAnimationFrame(tick);
    }
    paint();
  };

  const run = () => {
    if (reduced()) {
      m.x = [centre(m.index), 0];
      paint();
    } else if (!m.raf) {
      m.last = performance.now();
      m.raf = requestAnimationFrame(tick);
    }
  };

  useLayoutEffect(() => {
    const measure = () => {
      if (!pill.current.offsetWidth) return; // компьютерде меню жашырылган
      m.w = pill.current.offsetWidth;
      m.gap = add.current.offsetLeft - pill.current.offsetLeft - m.w;
      shape.current.style.left = `${pill.current.offsetLeft}px`;
      if (m.finger === null) m.x = [centre(m.index), 0];
      paint();
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(pill.current);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(m.raf);
      m.raf = 0;
    };
  }, []);

  useEffect(() => {
    if (m.index === index) return;
    m.index = index;
    if (m.w) run();
  }, [index]);

  const at = (e) => clamp(e.clientX - pill.current.getBoundingClientRect().left, centre(0) - 6, centre(items.length - 1) + 6);

  const down = (e) => {
    if (!e.isPrimary || e.button > 0) return;
    skipClick.current = false;
    drag.current = { id: e.pointerId, from: e.clientX, moved: false };
    m.finger = at(e);
    run();
  };
  const move = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.moved && Math.abs(e.clientX - d.from) > 6) {
      d.moved = true;
      pill.current.setPointerCapture(e.pointerId);
    }
    m.finger = at(e);
  };
  const end = (e, commit) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const x = m.finger;
    drag.current = null;
    m.finger = null;
    if (commit) {
      // Сүйрөп коё берсе — жакынкы бөлүк; жөн басса — баскычтын өз click'и да ушуга алып келет.
      const i = clamp(Math.floor((x - PAD) / cell()), 0, items.length - 1);
      m.index = i;
      if (d.moved) {
        skipClick.current = true;
        onSelect(items[i].id);
      }
    }
    run();
  };
  const click = (id) => {
    if (skipClick.current) skipClick.current = false;
    else onSelect(id);
  };

  return (
    <div className="dock">
      <svg className="dock-shape" ref={shape} aria-hidden="true">
        <defs>
          <linearGradient id="dock-fill" x1="0" y1="0" x2="0" y2={H} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#fff" />
            <stop offset="0.14" stopColor="#f5f4f9" />
            <stop offset="0.9" stopColor="#fbfaff" />
            <stop offset="1" stopColor="#fff" />
          </linearGradient>
        </defs>
        <path className="base" fill="url(#dock-fill)" />
        <path className="lit" />
      </svg>
      <nav
        className="dock-pill"
        ref={pill}
        aria-label="Мобилдик меню"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => end(e, true)}
        onPointerCancel={(e) => end(e, false)}
        onPointerLeave={(e) => drag.current && !drag.current.moved && end(e, false)}
        onContextMenu={(e) => e.preventDefault()}
      >
        {items.map((item) => (
          <button key={item.id} type="button" className="dock-item" aria-current={tab === item.id ? "page" : undefined} onClick={() => click(item.id)}>
            <TabIcon id={item.id} />
            <span>{item.label}</span>
          </button>
        ))}
        <span className="lens" ref={lens} aria-hidden="true">
          <span className="lens-body">
            <span className="lens-row main"><Items items={items} /></span>
            <span className="lens-edge">
              {EDGE_TINTS.map((color, i) => (
                <span key={color} className="lens-row" style={{ color, "--shift": `${(i - 0.5) * 5}px` }}><Items items={items} /></span>
              ))}
            </span>
          </span>
        </span>
      </nav>
      <button type="button" className="dock-add" ref={add} onClick={onAdd} disabled={!canAdd} aria-label="Кошуу">
        <AddIcon />
      </button>
    </div>
  );
}
