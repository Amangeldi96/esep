import React, { useEffect, useRef, useState } from "react";
import { dayText, isoOf, monthCells, monthTitle, partsOf, todayIso, weekNames } from "./dates";
import { CalendarIcon, Chevron } from "./icons";
import { getLang, tr } from "./i18n";

/** Өзүбүздүн календарь: форманын ичинде ачылат, браузердики колдонулбайт. */
export function DateField({ id, label, value, onChange }) {
  const lang = getLang();
  const today = todayIso();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => partsOf(value) || partsOf(today));
  const box = useRef(null);

  useEffect(() => {
    if (open) box.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [open]);

  const toggle = () => {
    if (!open) setView(partsOf(value) || partsOf(today));
    setOpen(!open);
  };
  const step = (n) => setView((v) => partsOf(isoOf(v.y, v.m + n, 1)));
  const choose = (iso) => {
    onChange(iso);
    setOpen(false);
  };
  const quick = [
    { iso: today, label: tr("Бүгүн") },
    { iso: todayIso(-1), label: tr("Кечээ") }
  ];

  return (
    <div className="field">
      <span className="field-name" id={`${id}-name`}>{label}</span>
      <div className="date-line">
        <button id={id} type="button" className={`date-open ${open ? "on" : ""}`} aria-expanded={open} aria-labelledby={`${id}-name ${id}`} onClick={toggle}>
          <CalendarIcon />
          <span>{dayText(lang, value) || tr("Күнүн тандаңыз")}</span>
        </button>
        {quick.map((q) => (
          <button key={q.iso} type="button" className="date-quick" aria-pressed={value === q.iso} onClick={() => choose(q.iso)}>{q.label}</button>
        ))}
      </div>
      {open && (
        <div className="calendar" ref={box}>
          <div className="calendar-head">
            <button type="button" className="prev" aria-label={tr("Мурунку ай")} onClick={() => step(-1)}><Chevron /></button>
            <b aria-live="polite">{monthTitle(lang, view.y, view.m)}</b>
            <button type="button" className="next" aria-label={tr("Кийинки ай")} onClick={() => step(1)}><Chevron /></button>
          </div>
          <div className="calendar-week" aria-hidden="true">{weekNames(lang).map((w) => <span key={w}>{w}</span>)}</div>
          <div className="calendar-days">
            {monthCells(view.y, view.m).map((iso, i) => (iso
              ? (
                <button key={iso} type="button" className={iso === today ? "today" : ""} aria-label={dayText(lang, iso)} aria-pressed={iso === value} onClick={() => choose(iso)}>
                  {partsOf(iso).d}
                </button>
              )
              : <span key={`gap${i}`} />))}
          </div>
        </div>
      )}
    </div>
  );
}
