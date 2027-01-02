import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { fmt, GUARANTEES, guaranteeState, isFailed, lotsOf, packLots, parseMoney, parsePercent, shareRate, statusOf } from "./calc";
import { CopyButton } from "./CopyButton";
import { DateField } from "./DateField";
import { monthTitle, tenderDay } from "./dates";
import { inFolder, sameName } from "./folderList";
import { BuildingIcon, CalendarIcon, CheckIcon, Chevron, CloseIcon, FolderIcon, PencilIcon, PlusIcon, RetryIcon, SaveIcon, TenderListIcon, TrashIcon } from "./icons";
import { getLang, tr } from "./i18n";
import { CODE_LENGTH, tenderName } from "./records";
import { Sheet } from "./Sheet";
import { Sign, StatusButtons } from "./Status";
import { Totals } from "./Totals";

const WIDE = "(min-width: 1000px)";
const watch = (fn) => {
  const media = window.matchMedia(WIDE);
  media.addEventListener("change", fn);
  return () => media.removeEventListener("change", fn);
};
/** Экран таблицага жетеби; телефондо жана планшетте карточкалар калат. */
export const useWide = () => useSyncExternalStore(watch, () => window.matchMedia(WIDE).matches);

const COLUMNS = 15;
const editable = (n) => (n ? String(n).replace(".", ",") : "");
const None = () => <span className="pill none">{tr("Жок")}</span>;

/** Күрөөнүн суммасы, түсү абалын билдирет. */
function Guarantee({ tender, id, onPick }) {
  if (!(tender[id] > 0)) return <None />;
  const state = guaranteeState(tender, id);
  const Tag = onPick ? "button" : "span";
  return <Tag {...(onPick && { type: "button", onClick: onPick })} className={`pill ${state.id}`} title={tr(state.label)}>{fmt(tender[id])}<span className="unseen">, {tr(state.label)}</span></Tag>;
}

/** Абалы белги менен гана, аты чычканды алып барганда чыгат. */
function Status({ tender, onPick }) {
  const label = tr(statusOf(tender));
  if (!onPick) return <span className="tt-status" role="img" aria-label={label} title={label}><Sign status={statusOf(tender)} /></span>;
  return <button type="button" className="tt-status" aria-label={`${tr("Статус")}: ${label}`} title={label} onClick={onPick}><Sign status={statusOf(tender)} /></button>;
}

/** Абалын тандоо: басканда дароо коюлат да, терезе жабылат. */
export function StatusSheet({ tender, onPick, onClose }) {
  return (
    <Sheet title={`${tr("Статус")}: ${tenderName(tender)}`} onClose={onClose}>
      <StatusButtons label={tr("Статус")} value={statusOf(tender)} onPick={onPick} />
      <button className="btn secondary full" type="button" onClick={onClose}>{tr("Жабуу")}</button>
    </Sheet>
  );
}

/** Төлөнгөн сумма: кызыл — төлөнө элек, сары — бир бөлүгү, жашыл — толук. */
function Paid({ tender, onSave }) {
  const paid = tender.paid || 0;
  const [text, setText] = useState(null); // null — жабык, болбосо жазылып жаткан сумма
  const [wrong, setWrong] = useState(false);
  const pill = useRef(null);
  const tone = !(paid > 0) ? "unpaid" : paid >= tender.won ? "returned" : "paid";
  const body = <>{tone === "unpaid" && <CloseIcon />}{fmt(paid)}</>;
  if (!onSave) return <span className={`pill ${tone}`}>{body}</span>;

  const close = () => {
    setText(null);
    setWrong(false);
    requestAnimationFrame(() => pill.current?.focus({ preventScroll: true }));
  };
  if (text === null) return <button type="button" ref={pill} className={`pill ${tone}`} title={tr("Төлөнгөн сумманы жазуу")} onClick={() => setText(editable(paid))}>{body}</button>;

  const changed = text.trim() !== editable(paid);
  const save = () => {
    if (!changed) return close();
    const sum = text.trim() ? parseMoney(text) : 0;
    if (Number.isNaN(sum)) return setWrong(true);
    onSave({ paid: sum });
    close();
  };
  return (
    <div className="tt-paid">
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        autoFocus
        aria-label={tr("Төлөнгөн суммалар")}
        aria-invalid={wrong || undefined}
        placeholder="0"
        value={text}
        onFocus={(e) => e.target.select()}
        onChange={(e) => { setText(e.target.value); setWrong(false); }}
        onKeyDown={(e) => {
          if (e.key === "Enter") save();
          if (e.key === "Escape") close();
        }}
      />
      <button type="button" className={`tt-tool ${changed ? "save" : "cancel"}`} aria-label={changed ? tr("Сактоо") : tr("Жабуу")} title={changed ? tr("Сактоо") : tr("Жабуу")} onClick={save}>{changed ? <SaveIcon /> : <CloseIcon />}</button>
      {wrong && <small role="alert">{tr("Сумманы цифра менен жазыңыз, мисалы 1350000")}</small>}
    </div>
  );
}

/** Бир лот болсо аты, бир нече болсо ачылма тизме. */
function Lots({ lots }) {
  const [open, setOpen] = useState(false);
  if (lots.length < 2) return lots[0].name || "—";
  return (
    <div className={`tt-lots ${open ? "open" : ""}`}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        <b>{lots[0].name || "—"}</b><small>{tr("{n} лот", { n: lots.length })}</small><Chevron />
      </button>
      {open && <ul>{lots.map((l, i) => <li key={i}><span>{l.name || "—"}</span><b>{fmt(l.sum)}</b></li>)}</ul>}
    </div>
  );
}

const Tick = ({ on, label, onClick }) => (
  <button type="button" className="tt-tick" role="checkbox" aria-checked={on} aria-label={label} onClick={onClick}><i aria-hidden="true"><CheckIcon /></i></button>
);

/** Ачылма чыпка. options: [{ id, label }] */
export function Pick({ icon, label, value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !box.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  const now = options.find((o) => o.id === value) ?? options[0];
  return (
    <div className={`tt-pick ${open ? "open" : ""}`} ref={box}>
      <button type="button" aria-expanded={open} aria-label={`${label}: ${now.label}`} onClick={() => setOpen(!open)}>{icon}<span>{now.label}</span><Chevron /></button>
      {open && (
        <div className="tt-menu" role="group" aria-label={label}>
          {options.map((o) => (
            <button key={String(o.id)} type="button" aria-pressed={o.id === now.id} onClick={() => { setOpen(false); onChange(o.id); }}>{o.label}</button>
          ))}
        </div>
      )}
    </div>
  );
}

const draftOf = (t) => ({
  code: t.code ?? "",
  company: t.company ?? "",
  org: t.org ?? "",
  lots: lotsOf(t).map((l) => ({ name: l.name, sum: editable(l.sum) })),
  paid: editable(t.paid),
  expense: editable(t.expense),
  tax: String(t.taxRate ?? 0).replace(".", ","),
  share: String(shareRate(t)).replace(".", ","),
  gopp: editable(t.gopp),
  goik: editable(t.goik),
  priceTable: Boolean(t.priceTable),
  day: tenderDay(t)
});

/** Саптагы жазууну текшерет: { patch } же { field, text }. */
function readDraft(d, t, { tenders, names }) {
  const bad = (field, text) => ({ field, text });
  if ((t.code || d.code) && d.code.length !== CODE_LENGTH && d.code !== t.code) return bad("code", tr("Номерде {all} цифра болушу керек, азыр {n}.", { n: d.code.length, all: CODE_LENGTH }));
  if (d.code && tenders.some((x) => x.code === d.code && x.num !== t.num)) return bad("code", tr("Бул номердеги тендер мурунтан эле бар."));
  const company = d.company.trim();
  if (!company && t.company) return bad("company", tr("Компаниянын атын жазыңыз."));
  const lots = d.lots.map((l) => ({ name: l.name.trim(), sum: parseMoney(l.sum) }));
  const wrong = lots.findIndex((l) => !(l.sum > 0));
  if (wrong >= 0) return bad(`sum${wrong}`, tr("Уткан сумманы жазыңыз."));
  const sums = {};
  for (const id of ["paid", "expense", ...GUARANTEES.map((g) => g.id)]) {
    sums[id] = d[id].trim() ? parseMoney(d[id]) : 0;
    if (Number.isNaN(sums[id])) return bad(id, tr("Сумманы цифра менен жазыңыз, мисалы 1350000"));
  }
  const taxRate = parsePercent(d.tax || "0");
  if (!(taxRate >= 0 && taxRate <= 100)) return bad("tax", tr("Салык 0дөн 100гө чейин болушу керек."));
  const ownShare = parsePercent(d.share);
  if (!(ownShare >= 0 && ownShare <= 100)) return bad("share", tr("Үлүш 0дөн 100гө чейин болушу керек."));
  for (const g of GUARANTEES) if (!sums[g.id]) sums[`${g.id}State`] = "unpaid";
  return {
    patch: {
      ...packLots(lots),
      ...sums,
      taxRate,
      shareRate: ownShare,
      code: d.code,
      company: names.find((n) => sameName(n, company)) ?? company,
      org: d.org.trim(),
      priceTable: d.priceTable,
      day: d.day
    }
  };
}

/** Ордунда оңдолуп жаткан сап. */
function EditRow({ t, at, tick, status, tenders, names, files, onSave, onFull, onClose }) {
  const [draft, setDraft] = useState(() => draftOf(t));
  const [error, setError] = useState({});
  const [dating, setDating] = useState(false);
  const row = useRef(null);
  useEffect(() => row.current?.querySelector("input")?.focus(), []);
  const set = (patch) => {
    setDraft((d) => ({ ...d, ...patch }));
    setError({});
  };
  const setLot = (i, patch) => set({ lots: draft.lots.map((l, k) => (k === i ? { ...l, ...patch } : l)) });
  // Эч нерсе өзгөрө электе баскыч жабат, өзгөрсө ошол эле жерде «Сактоо» болот.
  const changed = JSON.stringify(draft) !== JSON.stringify(draftOf(t));
  const save = () => {
    if (!changed) return onClose();
    const { patch, ...wrong } = readDraft(draft, t, { tenders, names });
    if (patch) return onSave(patch);
    setError(wrong);
    row.current?.parentNode.querySelector(`[data-field="${wrong.field}"]`)?.focus();
  };
  const onKeyDown = (e) => {
    if (e.target.tagName !== "INPUT") return;
    if (e.key === "Enter") {
      e.preventDefault();
      save();
    }
    if (e.key === "Escape") onClose();
  };
  const input = (field, label, value, onChange, more) => (
    <input type="text" autoComplete="off" data-field={field} aria-label={label} placeholder={label} aria-invalid={error.field === field || undefined} value={value} onChange={(e) => onChange(e.target.value)} {...more} />
  );
  const money = { inputMode: "decimal", placeholder: "0" };
  return (
    <>
      <tr className="tt-edit" ref={row} onKeyDown={onKeyDown}>
        <td>{tick}</td>
        <td className="quiet">{at}</td>
        <td className="mid">{status}</td>
        <td>
          {input("code", tr("Тендердин номери"), draft.code, (v) => set({ code: v.replace(/\D/g, "").slice(0, 30) }), { inputMode: "numeric" })}
          <button type="button" className="tt-more" onClick={onFull}><PencilIcon />{tr("Бардык талаалар")}</button>
        </td>
        <td>{input("company", tr("Компаниянын аты"), draft.company, (v) => set({ company: v.slice(0, 60) }))}</td>
        <td>{input("org", tr("Мекеме"), draft.org, (v) => set({ org: v }))}</td>
        <td>
          <div className="tt-stack">
            {draft.lots.map((l, i) => (
              <div className="tt-lot-line" key={i}>
                {input(`lot${i}`, tr("Лот аталышы"), l.name, (v) => setLot(i, { name: v }))}
                {draft.lots.length > 1 && <button type="button" aria-label={tr("Лотту алып салуу")} onClick={() => set({ lots: draft.lots.filter((_, k) => k !== i) })}><CloseIcon /></button>}
              </div>
            ))}
            <button type="button" className="tt-more" onClick={() => set({ lots: [...draft.lots, { name: "", sum: "" }] })}><PlusIcon />{tr("Лот кошуу")}</button>
          </div>
        </td>
        <td>
          <div className="tt-stack">
            {draft.lots.map((l, i) => <div key={i}>{input(`sum${i}`, tr("Суммасы"), l.sum, (v) => setLot(i, { sum: v }), money)}</div>)}
            <span className="tt-more" aria-hidden="true" />
          </div>
        </td>
        <td>{input("paid", tr("Төлөнгөн суммалар"), draft.paid, (v) => set({ paid: v }), money)}</td>
        {GUARANTEES.map((g) => <td key={g.id}>{input(g.id, g.label, draft[g.id], (v) => set({ [g.id]: v }), money)}</td>)}
        <td className="mid">
          <button type="button" className={`pill ${draft.priceTable ? "returned" : "none"}`} aria-pressed={draft.priceTable} aria-label={tr("Таблица цен")} onClick={() => set({ priceTable: !draft.priceTable })}>{draft.priceTable ? tr("Бар") : tr("Жок")}</button>
        </td>
        <td><button type="button" className="tt-date" aria-label={`${tr("Срок вскрытия")}: ${draft.day}`} onClick={() => setDating(true)}>{draft.day || "—"}<CalendarIcon /></button></td>
        <td className="mid">{files}</td>
        <td className="mid">
          <button type="button" className={`tt-tool ${changed ? "save" : "cancel"}`} aria-label={changed ? tr("Сактоо") : tr("Жабуу")} title={changed ? tr("Сактоо") : tr("Жабуу")} onClick={save}>{changed ? <SaveIcon /> : <CloseIcon />}</button>
        </td>
      </tr>
      <tr className="tt-calc" onKeyDown={onKeyDown}>
        <td colSpan={COLUMNS}>
          <div className="tt-calc-line">
            <label><small>{tr("Канча чыгым кетти")}</small>{input("expense", tr("Канча чыгым кетти"), draft.expense, (v) => set({ expense: v }), money)}</label>
            <label><small>{tr("Салык, %")}</small>{input("tax", tr("Салык, %"), draft.tax, (v) => set({ tax: v }), money)}</label>
            <label><small>{tr("Үлүшүңүз, %")}</small>{input("share", tr("Үлүшүңүз, %"), draft.share, (v) => set({ share: v }), money)}</label>
            <Totals sums={draft.lots.map((l) => l.sum)} expense={draft.expense} tax={draft.tax} share={draft.share} />
          </div>
        </td>
      </tr>
      {(error.text || dating) && (
        <tr className="tt-error">
          <td colSpan={COLUMNS}>
            {error.text && <span role="alert">{error.text}</span>}
            {dating && (
              <Sheet title={tr("Срок вскрытия")} onClose={() => setDating(false)}>
                <DateField id="tt-day" label={tr("Күнү")} value={draft.day} onChange={(day) => { set({ day }); setDating(false); }} />
              </Sheet>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

/**
 * Компьютердеги тизме. Сапты басканда эч нерсе ачылбайт; күрөөнүн суммасы абалын тандатат.
 * folder — ачык папка, null болсо бардык тендерлер; filter — { company, month }.
 */
export function TenderTable({ list, tenders, names, folder, filter, onFilter, onFolder, canEdit, onStatus, onFiles, onGuarantee, onEdit, onAdd, onSave, onDelete, onFail, onRestore }) {
  const [picked, setPicked] = useState([]);
  const [editing, setEditing] = useState(null);

  const inCompany = list.filter((x) => folder !== null || filter.company == null || inFolder(x.t, filter.company));
  const months = [...new Set(inCompany.map((x) => tenderDay(x.t).slice(0, 7)).filter(Boolean))].sort().reverse();
  const month = months.includes(filter.month) ? filter.month : null;
  const shown = inCompany.filter((x) => !month || tenderDay(x.t).startsWith(month));
  const chosen = shown.map((x) => x.t).filter((t) => picked.includes(t.num));
  const all = shown.length > 0 && chosen.length === shown.length;
  const company = folder ?? filter.company ?? null;

  const folderOptions = [
    { id: null, label: tr("Бардык папкалар") },
    ...names.map((n) => ({ id: n, label: n })),
    ...(tenders.some((t) => inFolder(t, "")) ? [{ id: "", label: tr("Папкасыз") }] : [])
  ];
  const monthOptions = [
    { id: null, label: tr("Бардык даталар") },
    ...months.map((id) => ({ id, label: monthTitle(getLang(), +id.slice(0, 4), +id.slice(5) - 1) }))
  ];
  const toggle = (num) => setPicked((now) => (now.includes(num) ? now.filter((n) => n !== num) : [...now, num]));

  return (
    <div className="tt-card">
      <div className="tt-bar">
        <h2><TenderListIcon />{tr("Тендерлердин таблицасы")}{company !== null && ` — ${company || tr("Папкасыз")}`}</h2>
        <div className="tt-tools">
          <Pick
            icon={<FolderIcon />}
            label={tr("Папка (компания)")}
            value={folderOptions.find((o) => o.id === company || (o.id && company && sameName(o.id, company)))?.id}
            options={folderOptions}
            onChange={(id) => (folder === null ? onFilter({ ...filter, company: id }) : onFolder(id))}
          />
          <Pick icon={<CalendarIcon />} label={tr("Күнү")} value={month} options={monthOptions} onChange={(id) => onFilter({ ...filter, month: id })} />
          {canEdit && <button type="button" className="tt-act add" onClick={onAdd}><PlusIcon />{tr("Тендер кошуу")}</button>}
          {canEdit && chosen.length > 0 && <button type="button" className="tt-act delete" onClick={() => onDelete(chosen)}><TrashIcon />{tr("Өчүрүү")} ({chosen.length})</button>}
          {canEdit && chosen.some((t) => !isFailed(t)) && (
            <button type="button" className="tt-act fail" onClick={() => onFail(chosen.filter((t) => !isFailed(t)), () => setPicked([]))}><CloseIcon />{tr("Тендер не состоялся")}</button>
          )}
          {canEdit && chosen.some(isFailed) && (
            <button type="button" className="tt-act restore" onClick={() => { onRestore(chosen.filter(isFailed)); setPicked([]); }}><RetryIcon />{tr("Кайра кайтаруу")}</button>
          )}
          <span className="tt-count" role="status">{shown.length}</span>
        </div>
      </div>
      <div className="tt-wrap">
        <table className="tt">
          <thead>
            <tr>
              <th scope="col">{canEdit && <Tick on={all ? true : chosen.length ? "mixed" : false} label={tr("Баарын белгилөө")} onClick={() => setPicked(all ? [] : shown.map((x) => x.t.num))} />}</th>
              <th scope="col">№</th>
              <th scope="col" className="mid">{tr("Статус")}</th>
              <th scope="col">{tr("Тендер номер")}</th>
              <th scope="col">{tr("Компания")}</th>
              <th scope="col">{tr("Мекемелер")}</th>
              <th scope="col">{tr("Лот аталышы")}</th>
              <th scope="col">{tr("Суммасы")}</th>
              <th scope="col">{tr("Төлөнгөн суммалар")}</th>
              {GUARANTEES.map((g) => <th scope="col" className="mid" key={g.id}>{g.label}</th>)}
              <th scope="col" className="mid">{tr("Таблица цен")}</th>
              <th scope="col">{tr("Срок вскрытия")}</th>
              <th scope="col" className="mid">{tr("Файлдар")}</th>
              <th scope="col" className="mid">{canEdit && tr("Оңдоо")}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map(({ t }, i) => {
              const lots = lotsOf(t);
              const tick = canEdit && <Tick on={picked.includes(t.num)} label={tenderName(t)} onClick={() => toggle(t.num)} />;
              const status = <Status tender={t} onPick={canEdit ? () => onStatus(t) : undefined} />;
              const files = (
                <button type="button" className="tt-files" aria-label={`${tr("Файлдар")}: ${t.files?.length ?? 0}`} onClick={() => onFiles(t)}>
                  <FolderIcon />({t.files?.length ?? 0})
                </button>
              );
              if (canEdit && editing === t.num) {
                return (
                  <EditRow
                    key={t.num}
                    t={t}
                    at={i + 1}
                    tick={tick}
                    status={status}
                    tenders={tenders}
                    names={names}
                    files={files}
                    onSave={(patch) => { onSave(t.num, patch); setEditing(null); }}
                    onFull={() => { setEditing(null); onEdit(t); }}
                    onClose={() => setEditing(null)}
                  />
                );
              }
              return (
                <tr key={t.num} className={picked.includes(t.num) ? "on" : undefined}>
                  <td>{tick}</td>
                  <td className="quiet">{i + 1}</td>
                  <td className="mid">{status}</td>
                  <td>
                    <span className="tt-code"><span className="code">{tenderName(t)}</span>{t.code && <CopyButton text={t.code} />}</span>
                    {canEdit && isFailed(t) && <button type="button" className="tt-back" onClick={() => onRestore([t])}>{tr("Кайра кайтаруу")}</button>}
                  </td>
                  <td className="tt-org"><span className="tt-company"><BuildingIcon />{t.company || tr("Папкасыз")}</span></td>
                  <td className="tt-org">{t.org || "—"}</td>
                  <td className="tt-lot"><Lots lots={lots} /></td>
                  <td className="tt-sum">{fmt(t.won)}{lots.length > 1 && <small>{tr("{n} лоттун жалпы суммасы", { n: lots.length })}</small>}</td>
                  <td><Paid tender={t} onSave={canEdit ? (patch) => onSave(t.num, patch) : undefined} /></td>
                  {GUARANTEES.map((g) => <td className="mid" key={g.id}><Guarantee tender={t} id={g.id} onPick={canEdit ? () => onGuarantee(t, g) : undefined} /></td>)}
                  <td className="mid">{t.priceTable ? <span className="pill returned">{tr("Бар")}</span> : <None />}</td>
                  <td className="quiet">{tenderDay(t) || "—"}</td>
                  <td className="mid">{files}</td>
                  <td className="mid">{canEdit && <button type="button" className="tt-tool" aria-label={`${tr("Оңдоо")}: ${tenderName(t)}`} onClick={() => setEditing(t.num)}><PencilIcon /></button>}</td>
                </tr>
              );
            })}
            {!shown.length && <tr><td colSpan={COLUMNS}><div className="empty">{tr("Эч нерсе табылган жок.")}</div></td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
