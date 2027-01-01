import React, { useEffect, useRef, useState } from "react";
import { clamp } from "./motion";

const FULL = 76; // ушунча тартылса, жаңырат
const REST = 62; // жаңырып жатканда барактын турган жери
const MIN_MS = 600;

/**
 * Өйдөдөн ылдый тартып жаңыртуу. iPhone экранга кошулган программада муну өзү кылбайт;
 * Safari менен Android'дин өзүндө бар, ошондуктан ал жерде кошулбайт.
 */
export function PullToRefresh({ onRefresh }) {
  const [busy, setBusy] = useState(false);
  const ball = useRef(null);
  const run = useRef(onRefresh);
  run.current = onRefresh;

  useEffect(() => {
    if (!window.navigator.standalone) return undefined;
    const root = document.documentElement;
    root.classList.add("own-pull"); // iPhone'дун өз серпилүүсү биздикине кошулбасын
    let from = null;
    let pull = 0;
    let working = false;

    const place = (y) => {
      pull = y;
      root.style.setProperty("--pull", `${y}px`);
      ball.current.style.setProperty("--part", clamp(y / FULL, 0, 1).toFixed(3));
    };
    const settle = (y) => {
      root.classList.add("pull-settle");
      place(y);
    };
    const finish = () => {
      if (!pull && !working) root.classList.remove("pulling", "pull-settle");
    };

    const start = (e) => {
      from = null;
      if (working || e.touches.length > 1 || window.scrollY > 0 || root.classList.contains("page-locked")) return;
      if (e.target.closest(".dock, .dial, .segmented, .backdrop, .lock")) return;
      from = { x: e.touches[0].clientX, y: e.touches[0].clientY, on: false };
    };
    const move = (e) => {
      if (!from) return;
      const dx = e.touches[0].clientX - from.x;
      const dy = e.touches[0].clientY - from.y;
      if (!from.on) {
        if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
        if (dy <= Math.abs(dx) || window.scrollY > 0) {
          from = null;
          return;
        }
        from.on = true;
        root.classList.remove("pull-settle");
        root.classList.add("pulling");
      }
      if (e.cancelable) e.preventDefault();
      // Канча алыс тартса, ошончо оор жылат.
      place(Math.max(0, dy) ** 0.86 * 0.82);
    };
    const end = async () => {
      const on = from?.on;
      from = null;
      if (!on) return;
      if (pull < FULL) {
        settle(0);
        setTimeout(finish, 320);
        return;
      }
      working = true;
      setBusy(true);
      settle(REST);
      await Promise.all([run.current(), new Promise((done) => setTimeout(done, MIN_MS))]);
      working = false;
      setBusy(false);
      settle(0);
      setTimeout(finish, 320);
    };
    const cancel = () => {
      if (from?.on) {
        settle(0);
        setTimeout(finish, 320);
      }
      from = null;
    };

    document.addEventListener("touchstart", start, { passive: true });
    document.addEventListener("touchmove", move, { passive: false });
    document.addEventListener("touchend", end);
    document.addEventListener("touchcancel", cancel);
    return () => {
      document.removeEventListener("touchstart", start);
      document.removeEventListener("touchmove", move);
      document.removeEventListener("touchend", end);
      document.removeEventListener("touchcancel", cancel);
      root.classList.remove("pulling", "pull-settle", "own-pull");
      root.style.removeProperty("--pull");
    };
  }, []);

  return (
    <div className={`pull-ball glass ${busy ? "busy" : ""}`} ref={ball} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.800" strokeLinecap="round">
        <circle cx="12" cy="12" r="8.500" pathLength="100" />
      </svg>
    </div>
  );
}

/** Сайтта жаңы түрү чыкканбы: башкы барактагы файлдын аты өзгөргөнүнөн билинет. */
export async function hasNewVersion() {
  const mine = document.querySelector('script[src*="/assets/index"]')?.getAttribute("src");
  if (!mine) return false;
  const page = await fetch("/", { cache: "no-store" }).then((r) => (r.ok ? r.text() : ""));
  const fresh = /\/assets\/index[^"]*\.js/.exec(page)?.[0];
  return Boolean(fresh) && !mine.endsWith(fresh);
}
