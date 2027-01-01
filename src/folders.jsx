import React, { useState } from "react";
import { fmt, isFailed, sumOf } from "./calc";
import { Field, Switch, useFieldError } from "./fields";
import { inFolder, isSeparate, sameName } from "./folderList";
import { Chevron, PlusIcon, TrashIcon } from "./icons";
import { tr } from "./i18n";
import { Sheet } from "./Sheet";

export const MAX_NAME = 60;

/** Папканын сүрөтү: капталы, ичиндеги барак (бош болбосо), алдыңкы бети. */
const FolderArt = ({ full }) => (
  <svg viewBox="0 0 84 66" aria-hidden="true">
    <path className="back" d="M10 3h17.500a8 8 0 0 1 5.800 2.500l3.400 3.600A8 8 0 0 0 42.500 11.500H74a8 8 0 0 1 8 8V50H2V11a8 8 0 0 1 8-8Z" />
    {full && <rect x="9" y="15.500" width="66" height="30" rx="4" fill="#fff" />}
    <path className="front" d="M9.500 21h65a7.500 7.500 0 0 1 7.500 7.500V55a8.500 8.500 0 0 1-8.500 8.500h-63A8.500 8.500 0 0 1 2 55V28.500A7.500 7.500 0 0 1 9.500 21Z" />
  </svg>
);

// Капталы жана алдыңкы бети. Папканын түсү анын катар санынан чыгат.
const COLORS = [
  ["#1d3c9f", "#2f55d4"], ["#0b5c46", "#137a5d"], ["#8a3a0c", "#b04e14"],
  ["#55239b", "#7235c9"], ["#8c1846", "#b8245f"], ["#0a5568", "#10738c"]
];
const LOOSE = ["#55535f", "#74717f"];

/** Папкалар, эки катар карточка. list — calc.list, name "" — папкасыз тендерлер. */
export function FolderGrid({ names, separate, list, canAdd, onAdd, onOpen }) {
  const loose = list.some((x) => inFolder(x.t, ""));
  const tiles = [...names, ...(loose ? [""] : [])];
  return (
    <div className="folders">
      {tiles.map((name, i) => {
        const inside = list.filter((x) => inFolder(x.t, name) && !isFailed(x.t));
        const share = inside.reduce((s, x) => s + x.share, 0);
        const [back, front] = name ? COLORS[i % COLORS.length] : LOOSE;
        return (
          <button type="button" key={name || "-"} className="folder" style={{ "--back": back, "--front": front }} onClick={() => onOpen(name)}>
            <FolderArt full={inside.length > 0} />
            <span>
              <b>{name || tr("Папкасыз")}</b>
              <small>{inside.length ? fmt(share) : tr("Бош")}</small>
              {isSeparate(separate, name) && <small className="apart">{tr("Өзүнчө эсеп")}</small>}
            </span>
          </button>
        );
      })}
      {canAdd && (
        <button type="button" className="folder folder-add" onClick={onAdd}>
          <PlusIcon />
          <b>{tr("Папка кошуу")}</b>
        </button>
      )}
    </div>
  );
}

/** Башкы бетте: пайдасы өзүнчө эсептелген ар бир папка. list — ишке ашпаганы жок тизме. */
export function ApartFolders({ names, separate, list, onOpen }) {
  const shown = names.map((name, i) => ({ name, i })).filter((x) => isSeparate(separate, x.name));
  if (!shown.length) return null;
  return (
    <section>
      <h2 className="group-title">{tr("Өзүнчө эсептелген пайда")}</h2>
      <div className="apart-list">
        {shown.map(({ name, i }) => {
          const inside = list.filter((x) => inFolder(x.t, name));
          const [back, front] = COLORS[i % COLORS.length];
          return (
            <button type="button" key={name} className="apart-card" style={{ "--back": back, "--front": front }} onClick={() => onOpen(name)}>
              <span className="apart-name"><FolderArt full={inside.length > 0} /><b>{name}</b><Chevron /></span>
              <span className="apart-sums">
                <span><small>{tr("Папканын пайдасы")}</small><b>{fmt(sumOf(inside, "profit"))}</b></span>
                <span><small>{tr("Үлүшүңүз")}</small><b className="mine">{fmt(sumOf(inside, "share"))}</b></span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/** Папка түзүү же атын өзгөртүү. */
export function FolderSheet({ name: old, names, separate, onSave, onDelete, onClose }) {
  const [name, setName] = useState(old ?? "");
  const [apart, setApart] = useState(isSeparate(separate, old));
  const error = useFieldError();
  const submit = (e) => {
    e.preventDefault();
    const next = name.trim();
    if (!next) return error.fail("f-name", tr("Компаниянын атын жазыңыз."));
    if (!sameName(next, old) && names.some((n) => sameName(n, next))) return error.fail("f-name", tr("Мындай папка мурунтан эле бар."));
    onSave(next, apart);
  };
  return (
    <Sheet title={old ? tr("Папканы өзгөртүү") : tr("Папка кошуу")} onClose={onClose}>
      <form onSubmit={submit} onInput={error.clear} className="form" noValidate>
        <Field id="f-name" label={tr("Компаниянын аты")} value={name} onChange={(v) => setName(v.slice(0, MAX_NAME))} placeholder={tr("Мисалы: ОсОО Ала-Тоо")} error={error.of("f-name")} />
        <div className="apart-box">
          <Switch label={tr("Пайдасын өзүнчө эсептөө")} checked={apart} onChange={setApart} />
          <small>{apart ? tr("Бул папканын пайдасы жалпы үлүшкө кошулбайт, папканын ичинде өзүнчө көрүнөт.") : tr("Бул папканын үлүшү жалпы эсепке кошулат.")}</small>
        </div>
        <div className="sheet-actions">
          <button className="btn secondary" type="button" onClick={onClose}>{tr("Жабуу")}</button>
          <button className="btn primary" type="submit">{old ? tr("Сактоо") : tr("Түзүү")}</button>
        </div>
        {old && <button className="btn danger full with-icon" type="button" onClick={onDelete}><TrashIcon />{tr("Папканы өчүрүү")}</button>}
      </form>
    </Sheet>
  );
}

/** Тендер кошуп жатканда папканы тандоо; жаңысын ошол жерден эле түзсө болот. */
export function FolderPicker({ names, value, onChange, error }) {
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
      <div className={`picks ${error ? "wrong" : ""}`} id="t-company" tabIndex={-1} role="group" aria-label={tr("Папка (компания)")}>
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
      {error && <span className="field-hint bad" role="alert">{error}</span>}
    </div>
  );
}
