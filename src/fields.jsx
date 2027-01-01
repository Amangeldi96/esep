import React, { useEffect, useRef, useState } from "react";
import { fmt, parseMoney } from "./calc";
import { GlassToggle, Glide } from "./Glide";
import { CheckIcon, Chevron } from "./icons";
import { tr } from "./i18n";

// Бардык талаалар ушул жерден: браузердин өз тизмеси, белгиси жана билдирүүсү колдонулбайт.

/** Ката талаанын астында чыгат, курсор ошол талаага барат. */
export function useFieldError() {
  const [error, setError] = useState({ id: "", text: "" });
  const fail = (id, text) => {
    setError({ id, text });
    const el = document.getElementById(id);
    el?.focus({ preventScroll: true });
    el?.closest(".field")?.scrollIntoView({ block: "center", behavior: "smooth" });
  };
  const clear = () => setError({ id: "", text: "" });
  return { of: (id) => (error.id === id ? error.text : ""), fail, clear };
}

export function Field({ id, label, value, onChange, error, hint, hintClass = "", className = "", children, ...input }) {
  return (
    <div className={`field ${error ? "wrong" : ""}`}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        className={className}
        type="text"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        {...input}
      />
      {(error || hint) && (
        <span id={`${id}-note`} className={`field-hint ${error ? "bad" : hintClass}`} role={error ? "alert" : undefined}>{error || hint}</span>
      )}
      {children}
    </div>
  );
}

export function MoneyField(props) {
  const parsed = parseMoney(props.value);
  const hint = !props.value.trim()
    ? ""
    : Number.isNaN(parsed) ? tr("Сумманы цифра менен жазыңыз, мисалы 1350000") : fmt(parsed);
  return <Field inputMode="decimal" {...props} hint={hint} hintClass={Number.isNaN(parsed) ? "bad" : ""} />;
}

/** Жыйылма сап: азыркы абалы көрүнүп турат, басканда айнек тандагыч ачылат, тандаганда өзү жабылат. */
export function StatusFold({ label, value, options, bad, onChange }) {
  const [open, setOpen] = useState(false);
  const head = useRef(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const choose = (id) => {
    onChange(id);
    clearTimeout(timer.current);
    // Айнек тандалган сөзгө жетип үлгүрсүн.
    timer.current = setTimeout(() => {
      setOpen(false);
      head.current?.focus({ preventScroll: true });
    }, 280);
  };
  return (
    <div className={`fold ${open ? "open" : ""}`}>
      <button type="button" className="fold-head" ref={head} aria-expanded={open} onClick={() => { clearTimeout(timer.current); setOpen(!open); }}>
        <span>{label}</span>
        <b className={value === bad ? "bad" : ""}>{options.find((o) => o.id === value)?.label}</b>
        <Chevron />
      </button>
      {open && <div className="fold-body"><Glide label={label} value={value} options={options} onChange={choose} /></div>}
    </div>
  );
}

export function Segmented({ label, value, options, onChange }) {
  return (
    <div className="field">
      <span className="field-name">{label}</span>
      <Glide label={label} value={value} options={options} onChange={onChange} />
    </div>
  );
}

export { GlassToggle as Switch };

/** Белги койгондо астынан суммасын жаза турган талаа ачылат. */
export function MoneyCheck({ id, label, on, onToggle, value, onChange, error }) {
  return (
    <div className="money-check">
      <button type="button" role="checkbox" aria-checked={on} onClick={() => onToggle(!on)}>
        <i aria-hidden="true"><CheckIcon /></i>
        <span>{label}</span>
      </button>
      {on && <MoneyField id={id} label={tr("{name} суммасы", { name: label })} value={value} onChange={onChange} placeholder="50 000" error={error} />}
    </div>
  );
}
