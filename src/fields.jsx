import React, { useRef, useState } from "react";
import { fmt, parseMoney } from "./calc";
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

/** Мурда жазылгандардан сунуш: талаанын астында баскыч болуп чыгат. */
export function SuggestField({ options, ...props }) {
  const [near, setNear] = useState(false);
  const input = useRef(null);
  const typed = props.value.trim().toLowerCase();
  const list = options.filter((o) => o.toLowerCase().includes(typed) && o.toLowerCase() !== typed).slice(0, 4);
  return (
    <div onFocus={() => setNear(true)} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setNear(false)} ref={input}>
      <Field {...props}>
        {near && list.length > 0 && (
          <span className="suggest">
            {list.map((o) => (
              <button key={o} type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => props.onChange(o)}>{o}</button>
            ))}
          </span>
        )}
      </Field>
    </div>
  );
}

export function Segmented({ label, value, options, onChange }) {
  return (
    <div className="field">
      <span className="field-name">{label}</span>
      <div className="segmented" role="group" aria-label={label}>
        {options.map((o) => (
          <button key={o.id} type="button" lang={o.lang} aria-pressed={value === o.id} onClick={() => onChange(o.id)}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}

export function Switch({ label, checked, onChange }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className="switch" onClick={() => onChange(!checked)}>
      <span>{label}</span>
      <i aria-hidden="true" />
    </button>
  );
}
