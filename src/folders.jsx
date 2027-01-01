import React, { useState } from "react";
import { fmt } from "./calc";
import { Field, useFieldError } from "./fields";
import { inFolder, sameName } from "./folderList";
import { PlusIcon } from "./icons";
import { tr } from "./i18n";
import { Sheet } from "./Sheet";

export const MAX_NAME = 60;

/** Папкалардын торчосу. list — calc.list, name "" — папкасыз тендерлер. */
export function FolderGrid({ names, list, canAdd, onAdd, onOpen }) {
  const loose = list.some((x) => inFolder(x.t, ""));
  const tiles = [...names, ...(loose ? [""] : [])];
  return (
    <div className="folders">
      {canAdd && (
        <button type="button" className="folder-add" onClick={onAdd}>
          <PlusIcon />
          <span>{tr("Папка кошуу")}</span>
        </button>
      )}
      {tiles.map((name) => {
        const inside = list.filter((x) => inFolder(x.t, name));
        const share = inside.reduce((s, x) => s + x.share30, 0);
        return (
          <button type="button" key={name || "-"} className={`folder ${name ? "" : "loose"}`} onClick={() => onOpen(name)}>
            <span className="folder-front">
              <b>{name || tr("Папкасыз")}</b>
              <span>
                <small>{inside.length ? tr("{n} тендер", { n: inside.length }) : tr("Бош")}</small>
                {inside.length > 0 && <strong>{fmt(share)}</strong>}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Папка түзүү же атын өзгөртүү. */
export function FolderSheet({ name: old, names, onSave, onClose }) {
  const [name, setName] = useState(old ?? "");
  const error = useFieldError();
  const submit = (e) => {
    e.preventDefault();
    const next = name.trim();
    if (!next) return error.fail("f-name", tr("Компаниянын атын жазыңыз."));
    if (!sameName(next, old) && names.some((n) => sameName(n, next))) return error.fail("f-name", tr("Мындай папка мурунтан эле бар."));
    onSave(next);
  };
  return (
    <Sheet title={old ? tr("Папканын атын өзгөртүү") : tr("Папка кошуу")} onClose={onClose}>
      <form onSubmit={submit} onInput={error.clear} className="form" noValidate>
        <Field id="f-name" label={tr("Компаниянын аты")} value={name} onChange={(v) => setName(v.slice(0, MAX_NAME))} placeholder={tr("Мисалы: ОсОО Ала-Тоо")} error={error.of("f-name")} />
        <div className="sheet-actions">
          <button className="btn secondary" type="button" onClick={onClose}>{tr("Жабуу")}</button>
          <button className="btn primary" type="submit">{old ? tr("Сактоо") : tr("Түзүү")}</button>
        </div>
      </form>
    </Sheet>
  );
}

/** Тендер кошуп жатканда папканы тандоо; жаңысын ошол жерден эле түзсө болот. */
export function FolderPicker({ names, value, onChange }) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const shown = value && !names.some((n) => sameName(n, value)) ? [...names, value] : names;

  const accept = () => {
    const next = draft.trim();
    if (next) onChange(names.find((n) => sameName(n, next)) ?? next);
    setDraft("");
    setAdding(false);
  };

  return (
    <div className="field">
      <span className="field-name">{tr("Папка (компания)")}</span>
      <div className="picks" role="group" aria-label={tr("Папка (компания)")}>
        {shown.map((n) => (
          <button key={n} type="button" aria-pressed={sameName(n, value)} onClick={() => onChange(sameName(n, value) ? "" : n)}>{n}</button>
        ))}
        {!adding && <button type="button" className="pick-new" onClick={() => setAdding(true)}><PlusIcon />{tr("Жаңы папка")}</button>}
      </div>
      {adding && (
        <div className="pick-add">
          <input
            id="t-folder"
            type="text"
            autoComplete="off"
            autoFocus
            aria-label={tr("Компаниянын аты")}
            placeholder={tr("Компаниянын аты")}
            value={draft}
            onChange={(e) => setDraft(e.target.value.slice(0, MAX_NAME))}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              accept();
            }}
            onBlur={() => draft.trim() && accept()}
          />
          <button type="button" className="btn primary" onPointerDown={(e) => e.preventDefault()} onClick={accept}>{tr("Кошуу")}</button>
        </div>
      )}
    </div>
  );
}
