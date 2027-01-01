import React, { useEffect, useRef } from "react";

/** Ылдыйдан чыккан терезе: Escape жабат, Tab ичинде айланат. */
export function Sheet({ title, onClose, className = "", tools, children }) {
  const ref = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const before = document.activeElement;
    const box = ref.current;
    (box.querySelector("input, select") || box.querySelector("button"))?.focus();
    const onKey = (e) => {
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
      before?.focus?.();
    };
  }, []);

  return (
    <div className="backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`sheet ${className}`} role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        {tools ? <div className="sheet-top"><h2>{title}</h2>{tools}</div> : <h2>{title}</h2>}
        {children}
      </div>
    </div>
  );
}
