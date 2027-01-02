import React, { useEffect, useRef, useState } from "react";
import { fmt, parseMoney } from "./calc";
import { DateField } from "./DateField";
import { debtDay } from "./dates";
import { CalendarIcon, CheckIcon, CloseIcon, PencilIcon, PlusIcon, SaveIcon, TabIcon, TrashIcon } from "./icons";
import { tr } from "./i18n";
import { editable } from "./records";
import { Sheet } from "./Sheet";

const draftOf = (d) => ({ label: d.label ?? "", amount: editable(d.amount), day: debtDay(d) });

/** Карызды ордунда оңдоо: эч нерсе өзгөрө электе баскыч жабат, өзгөрсө сактайт. */
function EditRow({ d, at, total, onSave, onClose }) {
  const [draft, setDraft] = useState(() => draftOf(d));
  const [error, setError] = useState({});
  const [dating, setDating] = useState(false);
  const row = useRef(null);
  useEffect(() => row.current?.querySelector("input")?.focus(), []);
  const set = (patch) => {
    setDraft((now) => ({ ...now, ...patch }));
    setError({});
  };
  const changed = JSON.stringify(draft) !== JSON.stringify(draftOf(d));
  const fail = (field, text) => {
    setError({ field, text });
    row.current?.querySelector(`[data-field="${field}"]`)?.focus();
  };
  const save = () => {
    if (!changed) return onClose();
    const amount = parseMoney(draft.amount);
    if (!draft.label.trim()) return fail("label", tr("Карыздын себебин жазыңыз."));
    if (!(amount > 0)) return fail("amount", tr("Карыздын суммасын жазыңыз."));
    return onSave({ amount, label: draft.label.trim(), day: draft.day });
  };
  const onKeyDown = (e) => {
    if (e.target.tagName !== "INPUT") return;
    if (e.key === "Enter") {
      e.preventDefault();
      save();
    }
    if (e.key === "Escape") onClose();
  };
  const input = (field, label, more) => (
    <input type="text" autoComplete="off" data-field={field} aria-label={label} placeholder={label} aria-invalid={error.field === field || undefined} value={draft[field]} onChange={(e) => set({ [field]: e.target.value })} {...more} />
  );
  const action = changed ? tr("Сактоо") : tr("Жабуу");
  return (
    <>
      <tr className="tt-edit" ref={row} onKeyDown={onKeyDown}>
        <td className="quiet">{at}</td>
        <td>{input("label", tr("Себеби"))}</td>
        <td><button type="button" className="tt-date" aria-label={`${tr("Күнү")}: ${draft.day}`} onClick={() => setDating(true)}>{draft.day || "—"}<CalendarIcon /></button></td>
        <td><Part amount={d.amount} total={total} /></td>
        <td className="end">{input("amount", tr("Суммасы"), { inputMode: "decimal" })}</td>
        <td className="debt-tools">
          <button type="button" className={`tt-tool ${changed ? "save" : "cancel"}`} aria-label={action} title={action} onClick={save}>{changed ? <SaveIcon /> : <CloseIcon />}</button>
        </td>
      </tr>
      {(error.text || dating) && (
        <tr className="tt-error">
          <td>
            {error.text && <span role="alert">{error.text}</span>}
            {dating && (
              <Sheet title={tr("Күнү")} onClose={() => setDating(false)}>
                <DateField id="debt-day" label={tr("Күнү")} value={draft.day} onChange={(day) => { set({ day }); setDating(false); }} />
              </Sheet>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

/** Өйдөдөгү түстүү карта: белгиси, аты, суммасы. */
const Sum = ({ tone, icon, label, sum }) => (
  <div className={tone}><i aria-hidden="true">{icon}</i><span><small>{label}</small><b>{fmt(sum)}</b></span></div>
);

/** Жалпы карыздын канча пайызы экени. */
function Part({ amount, total }) {
  const part = total > 0 ? (amount / total) * 100 : 0;
  const text = part > 0 && part < 1 ? "<1%" : `${Math.round(part)}%`;
  return <span className="debt-part"><i aria-hidden="true"><b style={{ width: `${part}%` }} /></i>{text}</span>;
}

/** Компьютердеги карыздар: өйдөсүндө жалпы сандар, астында таблица. picked — башкы беттен басып келген карыз.
 * canChange(d) — ушул карызды оңдосо болобу; onEdit болсо, оңдоо саптын ичинде эмес, терезеде ачылат. */
export function DebtTable({ list, calc, when, picked, canEdit, canChange, onEdit, onAdd, onSave, onDelete }) {
  const [editing, setEditing] = useState(null);
  const short = calc.left < 0;
  return (
    <div className="debt-board">
      <div className="debt-sums">
        <Sum tone="owed" icon={<TabIcon id="debt" />} label={tr("Карыз")} sum={calc.debt} />
        <Sum tone="whole" icon={<TabIcon id="tenders" />} label={tr("Жалпы үлүш")} sum={calc.totalShare} />
        <Sum tone={short ? "lack" : "free"} icon={short ? <CloseIcon /> : <CheckIcon />} label={short ? tr("Карызды жабууга жетпейт") : tr("Таза калдык")} sum={Math.abs(calc.left)} />
      </div>
      <div className="tt-card">
        <div className="tt-bar">
          <h2><TabIcon id="debt" />{tr("Карыздардын таблицасы")}</h2>
          <div className="tt-tools">
            {canEdit && <button type="button" className="tt-act add" onClick={onAdd}><PlusIcon />{tr("Карыз кошуу")}</button>}
            <span className="tt-count">{list.length}</span>
          </div>
        </div>
        {list.length ? (
          <table className="even debt-table">
            <thead>
              <tr>
                <th scope="col">№</th>
                <th scope="col">{tr("Себеби")}</th>
                <th scope="col">{tr("Күнү")}</th>
                <th scope="col">{tr("Жалпы карыздан")}</th>
                <th scope="col" className="end">{tr("Суммасы")}</th>
                <th scope="col" className="end">{canEdit && tr("Оңдоо")}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((d, i) => (editing === d.id && canChange(d) ? (
                <EditRow key={d.id} d={d} at={i + 1} total={calc.debt} onSave={(rec) => { onSave(d, rec); setEditing(null); }} onClose={() => setEditing(null)} />
              ) : (
                <tr key={d.id} className={picked === d.id ? "on" : undefined}>
                  <td className="quiet">{i + 1}</td>
                  <td className="debt-why">{d.label}{d.given && <small className="debt-given">{tr("Админ кошкон")}</small>}</td>
                  <td className="quiet">{when(d) || "—"}</td>
                  <td><Part amount={d.amount} total={calc.debt} /></td>
                  <td className="end">{fmt(d.amount)}</td>
                  <td className="debt-tools">
                    {canChange(d) && <button type="button" className="tt-tool" aria-label={`${tr("Өзгөртүү")}: ${d.label}`} title={tr("Өзгөртүү")} onClick={() => (onEdit ? onEdit(d) : setEditing(d.id))}><PencilIcon /></button>}
                    {canChange(d) && <button type="button" className="tt-tool remove" aria-label={`${tr("Өчүрүү")}: ${d.label}`} title={tr("Өчүрүү")} onClick={() => onDelete(d)}><TrashIcon /></button>}
                  </td>
                </tr>
              )))}
            </tbody>
          </table>
        ) : <div className="empty">{tr("Карыз жазылган эмес.")}</div>}
      </div>
    </div>
  );
}
