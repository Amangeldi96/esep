import React from "react";
import { STATUSES, toneOf } from "./calc";
import { CheckIcon, SIGNS } from "./icons";
import { tr } from "./i18n";

/** Абалдын тегерек белгиси: башкы беттеги санактардыкындай. */
export function Sign({ status }) {
  const tone = toneOf({ status });
  const Icon = SIGNS[tone];
  return <i className={`sign ${tone}`} aria-hidden="true"><Icon /></i>;
}

/** Абалдын баскычтары, белгиси менен. */
export function StatusButtons({ value, onPick, label, pair = false }) {
  return (
    <div className={pair ? "status-list pair" : "status-list"} role="group" aria-label={label}>
      {STATUSES.map((status) => (
        <button key={status} type="button" aria-pressed={status === value} onClick={() => onPick(status)}><Sign status={status} /><span>{tr(status)}</span>{!pair && status === value && <CheckIcon />}</button>
      ))}
    </div>
  );
}
