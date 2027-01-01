import React, { useEffect, useLayoutEffect, useRef } from "react";
import { createGlass, TOGGLE } from "./glass";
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

// iPhone'дун өз которгучунун өлчөмдөрү.
const TRACK = { w: 63, h: 28 };
const KNOB = { w: 37, h: 24 };
const DROP = { w: 59, h: 39 }; // көтөрүлгөндөгү айнек
const TOGGLE_BOX = { w: 96, h: 64 };
const FROM = 2 + KNOB.w / 2;
const TRAVEL = TRACK.w - FROM * 2;
const OFF = [197, 196, 200];
const ON = [101, 196, 102];

/** Астындагы биринчи тунук эмес фон: айнек ошону көрсөтөт. */
const paperUnder = (el) => {
  for (let e = el.parentElement; e; e = e.parentElement) {
    const color = getComputedStyle(e).backgroundColor;
    if (color && !/^(transparent|rgba\(.*, 0\))$/.test(color)) return color;
  }
  return "#fff";
};

/** Которгуч: басканда тунук айнек болуп көтөрүлөт, басса да, сүйрөсө да которулат. */
export function GlassToggle({ label, checked, onChange }) {
  const track = useRef(null);
  const knob = useRef(null);
  const canvas = useRef(null);
  const glass = useRef(undefined);
  const drag = useRef(null);
  const skipClick = useRef(false);
  const m = useRef({ k: [checked ? 1 : 0, 0], p: [0, 0], tone: checked ? 1 : 0, to: checked ? 1 : 0, held: false, paper: "#fff", raf: 0, last: 0 }).current;

  const paint = () => {
    const p = clamp(m.p[0], -0.1, 1.12);
    const near = clamp(p, 0, 1);
    const k = m.k[0];
    const pull = Math.min(Math.abs(m.k[1]) * 0.45, 7) * near;
    const w = mix(KNOB.w, DROP.w, p) + pull;
    const h = mix(KNOB.h, DROP.h, p) - pull * 0.4;
    const x = FROM + TRAVEL * k + (k - 0.5) * 11 * near;
    const color = `rgb(${OFF.map((c, i) => Math.round(mix(c, ON[i], m.tone))).join(",")})`;
    track.current.style.background = color;
    const el = knob.current;
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    el.style.transform = `translate3d(${x - w / 2}px, ${(TRACK.h - h) / 2}px, 0)`;
    el.style.setProperty("--p", near.toFixed(3));
    let drawn = false;
    if (near > 0.01 && glass.current) {
      glass.current.captureTrack(TRACK.w, TRACK.h, m.paper, color);
      drawn = glass.current.draw(x, TRACK.h / 2, w, h, near);
    }
    canvas.current.style.opacity = drawn ? clamp(near * 3, 0, 1) : 0;
    canvas.current.style.transform = `translate3d(${x - TOGGLE_BOX.w / 2}px, ${(TRACK.h - TOGGLE_BOX.h) / 2}px, 0)`;
  };

  const tick = (now) => {
    let dt = Math.min(0.034, (now - m.last) / 1000);
    m.last = now;
    for (; dt > 0; dt -= 0.004) {
      const step = Math.min(dt, 0.004);
      const lifted = m.held || Math.abs(m.to - m.k[0]) > 0.12 ? 1 : 0;
      spring(m.k, m.to, m.held ? 1200 : 420, m.held ? 62 : 34, step);
      spring(m.p, lifted, lifted ? 900 : 380, lifted ? 46 : 31, step);
      m.tone += ((m.k[0] > 0.5 ? 1 : 0) - m.tone) * Math.min(1, step * 16);
    }
    const end = m.k[0] > 0.5 ? 1 : 0;
    if (!m.held && Math.abs(m.to - m.k[0]) < 0.003 && Math.abs(m.k[1]) < 0.03 && Math.abs(m.p[0]) < 0.003 && Math.abs(m.p[1]) < 0.03 && Math.abs(end - m.tone) < 0.01) {
      m.k = [m.to, 0];
      m.p = [0, 0];
      m.tone = end;
      m.raf = 0;
    } else {
      m.raf = requestAnimationFrame(tick);
    }
    paint();
  };

  const run = () => {
    if (reduced()) {
      if (m.held) return;
      m.k = [m.to, 0];
      m.tone = m.to;
      paint();
    } else if (!m.raf) {
      if (glass.current === undefined) {
        try {
          glass.current = createGlass(canvas.current, TOGGLE_BOX, TOGGLE);
        } catch {
          glass.current = null;
        }
      }
      m.paper = paperUnder(track.current);
      m.last = performance.now();
      m.raf = requestAnimationFrame(tick);
    }
  };

  useLayoutEffect(() => {
    paint();
    return () => {
      cancelAnimationFrame(m.raf);
      m.raf = 0;
      glass.current?.free();
      glass.current = undefined;
    };
  }, []);
  useEffect(() => {
    const to = checked ? 1 : 0;
    if (m.held || m.to === to) return;
    m.to = to;
    run();
  }, [checked]);

  const down = (e) => {
    if (!e.isPrimary || e.button > 0) return;
    skipClick.current = false;
    drag.current = { id: e.pointerId, from: e.clientX, moved: false };
    m.held = true;
    run();
  };
  const move = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.from;
    if (!d.moved && Math.abs(dx) < 5) return;
    if (!d.moved) e.currentTarget.setPointerCapture(e.pointerId);
    d.moved = true;
    m.to = clamp((checked ? 1 : 0) + dx / TRAVEL, 0, 1);
  };
  const end = (e, commit) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    m.held = false;
    const next = d.moved && commit ? m.to > 0.5 : checked;
    m.to = next ? 1 : 0;
    if (d.moved) {
      skipClick.current = true;
      if (next !== checked) onChange(next);
    }
    run();
  };
  const click = () => {
    if (skipClick.current) skipClick.current = false;
    else onChange(!checked);
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className="switch"
      onClick={click}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(e) => end(e, true)}
      onPointerCancel={(e) => end(e, false)}
      onPointerLeave={(e) => drag.current && !drag.current.moved && end(e, false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span>{label}</span>
      <i ref={track} aria-hidden="true">
        <b ref={knob} />
        <canvas ref={canvas} style={{ width: TOGGLE_BOX.w, height: TOGGLE_BOX.h }} />
      </i>
    </button>
  );
}
