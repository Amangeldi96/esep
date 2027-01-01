import React, { useEffect, useRef, useState } from "react";
import { CheckIcon, CopyIcon } from "./icons";
import { tr } from "./i18n";

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Эски браузерлер үчүн
    const area = document.createElement("textarea");
    area.value = text;
    area.readOnly = true;
    area.style.cssText = "position:fixed;top:0;opacity:0;font-size:16px";
    document.body.append(area);
    area.select();
    area.setSelectionRange(0, text.length);
    let done = false;
    try {
      done = document.execCommand("copy");
    } catch {}
    area.remove();
    return done;
  }
}

export function CopyButton({ text }) {
  const [state, setState] = useState("idle"); // "idle" | "done" | "fail"
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    const done = await copyText(text);
    setState(done ? "done" : "fail");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 1800);
  };

  return (
    <button type="button" className={`copy ${state}`} onClick={copy} aria-label={tr("Номерди көчүрүү")}>
      {state === "done" ? <CheckIcon /> : <CopyIcon />}
      <span aria-live="polite">{state === "done" ? tr("Көчүрүлдү") : state === "fail" ? tr("Көчүрүлгөн жок") : ""}</span>
    </button>
  );
}
