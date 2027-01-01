import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AddIcon, TabIcon } from "./icons";
import { createGlass, LENS_BOX } from "./glass";
import { tr } from "./i18n";

const H = 62; // менюнун бийиктиги
const GROW = 0.026;
const PAD = 9; // уячалардын эки четиндеги боштук

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Пружина: [абал, ылдамдык]
const spring = (s, to, stiffness, damping, dt) => {
  s[1] += (stiffness * (to - s[0]) - damping * s[1]) * dt;
  s[0] += s[1] * dt;
};

const Items = ({ items }) => items.map((item) => (
  <span key={item.id} className="dock-item">
    <TabIcon id={item.id} />
    <span>{item.label}</span>
  </span>
));

export function Dock({ items, tab, onSelect, onAdd, canAdd, adding }) {
  const index = items.findIndex((n) => n.id === tab);
  const pill = useRef(null);
  const lens = useRef(null);
  const glassCanvas = useRef(null);
  const glass = useRef(null);
  const add = useRef(null);
  const m = useRef({ x: [0, 0], p: [0, 0], finger: null, index, w: 0, raf: 0, last: 0 }).current;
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
    const near = clamp(p, 0, 1);
    pill.current.style.setProperty("--p", near.toFixed(3));
    // Басканда меню бүтүндөй бир аз чоңоёт; көбүрөөк солго, ошондуктан баскычка тийбейт.
    pill.current.style.transform = near ? `scale(${1 + near * GROW})` : "";
    const canvas = glassCanvas.current;
    const drawn = near > 0.01 && glass.current?.draw(m.x[0], H / 2, w, h, near);
    canvas.style.opacity = drawn ? clamp(near * 4, 0, 1) : 0;
    canvas.style.transform = `translate3d(${m.x[0] - LENS_BOX.w / 2}px, ${(H - LENS_BOX.h) / 2}px, 0)`;
  };

  const tick = (now) => {
    const held = m.finger !== null;
    const to = held ? m.finger : centre(m.index);
    let dt = Math.min(0.034, (now - m.last) / 1000);
    m.last = now;
    for (; dt > 0; dt -= 0.004) {
      const step = Math.min(dt, 0.004);
      const lifted = held || Math.abs(to - m.x[0]) > 5 ? 1 : 0;
      spring(m.x, to, held ? 1200 : 460, held ? 62 : 35, step);
      spring(m.p, lifted, lifted ? 1300 : 620, lifted ? 52 : 40, step);
    }
    const still = !held && Math.abs(to - m.x[0]) < 0.1 && Math.abs(m.x[1]) < 1 &&
      Math.abs(m.p[0]) < 0.002 && Math.abs(m.p[1]) < 0.02;
    if (still) {
      m.x = [to, 0];
      m.p = [0, 0];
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
      glass.current?.capture(pill.current, add.current, getComputedStyle(lens.current).color);
      m.last = performance.now();
      m.raf = requestAnimationFrame(tick);
    }
  };

  useLayoutEffect(() => {
    try {
      glass.current ??= createGlass(glassCanvas.current);
    } catch {}
    const measure = () => {
      if (!pill.current.offsetWidth) return; // компьютерде меню жашырылган
      m.w = pill.current.offsetWidth;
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

  const at = (e) => {
    const box = pill.current.getBoundingClientRect();
    return clamp(((e.clientX - box.left) * m.w) / box.width, centre(0), centre(items.length - 1));
  };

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
  // Тегерек баскыч: бат басса да чоңоюшу көрүнүп калсын.
  const [lit, setLit] = useState(false);
  const litAt = useRef(0);
  const unlight = useRef(0);
  const press = () => {
    clearTimeout(unlight.current);
    litAt.current = performance.now();
    setLit(true);
  };
  const letGo = () => {
    clearTimeout(unlight.current);
    unlight.current = setTimeout(() => setLit(false), Math.max(0, 150 - (performance.now() - litAt.current)));
  };
  useEffect(() => () => clearTimeout(unlight.current), []);

  const click = (id) => {
    if (skipClick.current) skipClick.current = false;
    else onSelect(id);
  };

  return (
    <div className="dock">
      <nav
        className="dock-pill glass"
        ref={pill}
        aria-label={tr("Мобилдик меню")}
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
            <span className="lens-row"><Items items={items} /></span>
          </span>
        </span>
        <canvas className="lens-glass" ref={glassCanvas} aria-hidden="true" />
      </nav>
      <button type="button" className={`dock-add glass ${adding ? "adding" : ""} ${lit ? "lit" : ""}`} ref={add} onClick={onAdd} onPointerDown={press} onPointerUp={letGo} onPointerLeave={letGo} onPointerCancel={letGo} onContextMenu={(e) => e.preventDefault()} disabled={!canAdd} aria-label={adding ? tr("Жабуу") : tr("Кошуу")} aria-expanded={adding}>
        <AddIcon />
      </button>
    </div>
  );
}
