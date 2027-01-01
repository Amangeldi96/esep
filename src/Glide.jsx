import React, { useEffect, useLayoutEffect, useRef } from "react";
import { createGlass } from "./glass";
import { clamp, mix, reduced, spring } from "./motion";

const H = 52; // тилкенин бийиктиги
const PAD = 4;
const SPREAD = 26; // көтөрүлгөндө линза уячадан канчага кенен

/**
 * Айнек тандагыч: линза тандалган сөздүн үстүндө турат, басканда көтөрүлүп, манжа менен жылат.
 * options: [{ id, label, lang }]
 */
export function Glide({ label, value, options, onChange }) {
  const count = options.length;
  const index = Math.max(0, options.findIndex((o) => o.id === value));
  const track = useRef(null);
  const lens = useRef(null);
  const canvas = useRef(null);
  const glass = useRef(undefined); // undefined — түзүлө элек, null — WebGL жок
  const drag = useRef(null);
  const skipClick = useRef(false);
  const m = useRef({ x: [0, 0], p: [0, 0], finger: null, index, w: 0, raf: 0, last: 0 }).current;

  const cell = () => (m.w - PAD * 2) / count;
  const centre = (i) => PAD + cell() * (i + 0.5);
  const box = () => ({ w: Math.ceil(cell() + SPREAD + 40), h: 88 });

  const paint = () => {
    const p = clamp(m.p[0], -0.1, 1.15);
    const near = clamp(p, 0, 1);
    const pull = Math.min(Math.abs(m.x[1]) * 0.01, 12) * near;
    const w = mix(cell(), cell() + SPREAD, p) + pull;
    const h = mix(H - PAD * 2, 62, p) - pull * 0.35;
    const left = m.x[0] - w / 2;
    const el = lens.current;
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    el.style.transform = `translate3d(${left}px, ${(H - h) / 2}px, 0)`;
    for (const [k, v] of [["--p", near.toFixed(3)], ["--row", `${m.w}px`], ["--dx", `${-left}px`], ["--dy", `${(h - H) / 2}px`], ["--ox", `${m.x[0]}px`]]) el.style.setProperty(k, v);
    const size = box();
    const drawn = near > 0.01 && glass.current?.draw(m.x[0], H / 2, w, h, near);
    canvas.current.style.opacity = drawn ? clamp(near * 4, 0, 1) : 0;
    canvas.current.style.transform = `translate3d(${m.x[0] - size.w / 2}px, ${(H - size.h) / 2}px, 0)`;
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
    const still = !held && Math.abs(to - m.x[0]) < 0.1 && Math.abs(m.x[1]) < 1 && Math.abs(m.p[0]) < 0.002 && Math.abs(m.p[1]) < 0.02;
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
      // WebGL биринчи басканда гана түзүлөт: тандагыч көп, контекст аз.
      if (glass.current === undefined) {
        try {
          glass.current = createGlass(canvas.current, box());
        } catch {
          glass.current = null;
        }
      }
      glass.current?.captureRow(track.current, box(), getComputedStyle(lens.current).color);
      m.last = performance.now();
      m.raf = requestAnimationFrame(tick);
    }
  };

  useLayoutEffect(() => {
    const measure = () => {
      if (!track.current.offsetWidth) return;
      m.w = track.current.offsetWidth;
      const size = box();
      canvas.current.style.width = `${size.w}px`;
      canvas.current.style.height = `${size.h}px`;
      if (m.finger === null) m.x = [centre(m.index), 0];
      paint();
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(track.current);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(m.raf);
      m.raf = 0;
      glass.current?.free();
      glass.current = undefined;
    };
  }, []);

  useEffect(() => {
    if (m.index === index) return;
    m.index = index;
    if (m.w) run();
  }, [index]);

  const at = (e) => {
    const b = track.current.getBoundingClientRect();
    return clamp(((e.clientX - b.left) * m.w) / b.width, centre(0), centre(count - 1));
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
      track.current.setPointerCapture(e.pointerId);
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
      const i = clamp(Math.floor((x - PAD) / cell()), 0, count - 1);
      m.index = i;
      if (d.moved) {
        skipClick.current = true;
        if (options[i].id !== value) onChange(options[i].id);
      }
    }
    run();
  };
  const click = (id) => {
    if (skipClick.current) skipClick.current = false;
    else if (id !== value) onChange(id);
  };

  return (
    <div
      className={`segmented ${count > 2 ? "tight" : ""}`}
      role="group"
      aria-label={label}
      ref={track}
      style={{ "--count": count }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(e) => end(e, true)}
      onPointerCancel={(e) => end(e, false)}
      onPointerLeave={(e) => drag.current && !drag.current.moved && end(e, false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {options.map((o) => (
        <button key={o.id} type="button" lang={o.lang} aria-pressed={value === o.id} onClick={() => click(o.id)}>{o.label}</button>
      ))}
      <span className="seg-lens" ref={lens} aria-hidden="true">
        <span className="seg-body">
          <span className="seg-row">{options.map((o) => <span key={o.id}>{o.label}</span>)}</span>
        </span>
      </span>
      <canvas className="seg-glass" ref={canvas} aria-hidden="true" />
    </div>
  );
}

/** Айнек которгуч: басса да, сүйрөсө да которулат. */
export function GlassToggle({ label, checked, onChange }) {
  const knob = useRef(null);
  const drag = useRef(null);
  const skipClick = useRef(false);
  const TRAVEL = 22;
  const down = (e) => {
    if (!e.isPrimary || e.button > 0) return;
    skipClick.current = false;
    drag.current = { from: e.clientX, moved: false, k: checked ? 1 : 0 };
  };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.from;
    if (!d.moved && Math.abs(dx) < 6) return;
    if (!d.moved) e.currentTarget.setPointerCapture(e.pointerId);
    d.moved = true;
    d.k = clamp((checked ? 1 : 0) + dx / TRAVEL, 0, 1);
    knob.current.style.setProperty("--k", d.k);
  };
  const end = (commit) => {
    const d = drag.current;
    drag.current = null;
    knob.current.style.removeProperty("--k");
    if (!d?.moved) return;
    skipClick.current = true;
    if (commit && d.k > 0.5 !== checked) onChange(!checked);
  };
  const click = () => {
    if (skipClick.current) skipClick.current = false;
    else onChange(!checked);
  };
  return (
    <button type="button" role="switch" aria-checked={checked} className="switch" onClick={click} onPointerDown={down} onPointerMove={move} onPointerUp={() => end(true)} onPointerCancel={() => end(false)}>
      <span>{label}</span>
      <i ref={knob} aria-hidden="true"><b /></i>
    </button>
  );
}
