import React, { useState } from "react";
import { fmt, parseMoney } from "./calc";
import { CheckIcon } from "./icons";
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
