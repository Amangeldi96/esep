import React, { useEffect, useRef } from "react";

let openSheets = 0;
const stack = []; // үстүдөгү терезе гана баскычтарды угат

/** Терезе ачык турганда артындагы барак жылбайт. iPhone үчүн overflow жетпейт, манжанын кыймылы да токтотулат. */
function usePageLock(ref) {
  useEffect(() => {
    const back = ref.current;
    const root = document.documentElement;
    openSheets += 1;
    root.classList.add("page-locked");
    const onMove = (e) => {
      if (e.touches.length > 1) return; // эки манжа менен чоңойтуу
      for (let el = e.target; el && el !== back; el = el.parentElement) {
        const { overflowX, overflowY } = getComputedStyle(el);
        const scrolls = (flow, full, seen) => /auto|scroll/.test(flow) && full > seen;
        if (scrolls(overflowY, el.scrollHeight, el.clientHeight) || scrolls(overflowX, el.scrollWidth, el.clientWidth)) return;
      }
      if (e.cancelable) e.preventDefault();
    };
    back.addEventListener("touchmove", onMove, { passive: false });
    return () => {
      back.removeEventListener("touchmove", onMove);
      openSheets -= 1;
      if (!openSheets) root.classList.remove("page-locked");
    };
  }, []);
}

/** Ылдыйдан чыккан терезе: Escape жабат, Tab ичинде айланат. */
export function Sheet({ title, onClose, className = "", backClass = "", tools, head, children }) {
  const ref = useRef(null);
  const back = useRef(null);
  const pressed = useRef(false); // басуу күңүрт жерден башталганбы: сүйрөө терезени жаппайт
  usePageLock(back);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const before = document.activeElement;
    const box = ref.current;
    (box.querySelector("input, select") || box.querySelector("button"))?.focus();
    const me = {};
    stack.push(me);
    const onKey = (e) => {
      if (stack[stack.length - 1] !== me) return;
      if (e.key === "Escape") close.current();
      if (e.key !== "Tab") return;
      const items = [...box.querySelectorAll("button, input, select, a[href]")].filter((el) => !el.disabled);
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      stack.splice(stack.indexOf(me), 1);
      before?.focus?.();
    };
  }, []);

  return (
    <div
      className={`backdrop ${backClass}`}
      ref={back}
      onPointerDown={(e) => { pressed.current = e.target === e.currentTarget; }}
      onClick={(e) => pressed.current && e.target === e.currentTarget && onClose()}
    >
      <div className={`sheet ${className}`} role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        {head ?? (tools ? <div className="sheet-top"><h2>{title}</h2>{tools}</div> : <h2>{title}</h2>)}
        {children}
      </div>
    </div>
  );
}
