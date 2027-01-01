import React, { useState } from "react";
import { fmt, GUARANTEES, GUARANTEE_STATES, guaranteeState, isFailed, STATUSES, statusOf } from "./calc";
import { CopyButton } from "./CopyButton";
import { Segmented, Switch } from "./fields";
import { Files } from "./Files";
import { BackIcon, CheckIcon, Chevron, NoIcon } from "./icons";
import { dayText, tenderDay } from "./dates";
import { getLang, tr } from "./i18n";
import { tenderName } from "./records";
import { Sheet } from "./Sheet";

/** ГОПП же ГОИКтин абалын тандоо: басканда дароо коюлат да, терезе жабылат. */
function GuaranteeSheet({ guarantee, tender, onPick, onClose }) {
  const now = guaranteeState(tender, guarantee.id);
  return (
    <Sheet title={`${guarantee.label}: ${fmt(tender[guarantee.id])}`} onClose={onClose}>
      <div className="states" role="group" aria-label={tr("Абалы")}>
        {GUARANTEE_STATES.map((s) => (
          <button key={s.id} type="button" className={`state ${s.id}`} aria-pressed={s.id === now.id} onClick={() => onPick(s.id)}>
            <span>{tr(s.label)}</span>
            {s.id === now.id && <CheckIcon />}
          </button>
        ))}
      </div>
      <button className="btn secondary full" type="button" onClick={onClose}>{tr("Жабуу")}</button>
    </Sheet>
  );
}

/** Бир тендердин өзүнчө барагы. item — summarize() тизмесинин бир сабы. */
export function TenderPage({ item, canEdit, onBack, onPatch, onEdit, onDelete, uploads, onDeleteFile }) {
  const { t, tax, afterTax, profit, share30, rest70 } = item;
  const [asking, setAsking] = useState(null);
  const failed = isFailed(t);
  const held = GUARANTEES.filter((g) => t[g.id] > 0);
  return (
    <>
      <div className="folder-head">
        <button type="button" className="round glass" aria-label={tr("Артка")} onClick={onBack}><BackIcon /></button>
        <div className="page-head">
          <div className="tender-title">
            <h1 className="code">{tenderName(t)}</h1>
            {t.code && <CopyButton text={t.code} />}
          </div>
          <p>{[t.company || tr("Папкасыз"), t.goods].filter(Boolean).join(", ")}</p>
        </div>
      </div>

      <div className="group">
        <table className="tbl">
          <tbody>
            {tenderDay(t) && <tr><td>{tr("Качан болгон")}</td><td>{dayText(getLang(), tenderDay(t))}</td></tr>}
            <tr><td>{tr("Уткан сумма")}</td><td>{fmt(t.won)}</td></tr>
            {!failed && <tr><td>{tr("Салык")} ({String(t.taxRate).replace(".", ",")}%)</td><td>−{fmt(tax)}</td></tr>}
            {!failed && <tr><td>{tr("Салыктан кийин")}</td><td>{fmt(afterTax)}</td></tr>}
            <tr><td>{tr("Чыгым")}</td><td>−{fmt(t.expense)}</td></tr>
            {!failed && <tr className={`total ${profit < 0 ? "loss" : ""}`}><td>{profit < 0 ? tr("Зыян") : tr("Пайда")}</td><td>{fmt(Math.abs(profit))}</td></tr>}
            {!failed && <tr className="mine"><td>{tr("Үлүшүңүз (30%)")}</td><td>{fmt(share30)}</td></tr>}
            {!failed && <tr><td>{tr("Калганы (70%)")}</td><td>{fmt(rest70)}</td></tr>}
          </tbody>
        </table>
      </div>

      {failed && <p className="failed-note"><NoIcon />{tr("Тендер ишке ашкан жок: пайдасы жана үлүшү эсепке кошулбайт.")}</p>}

      {held.length > 0 && (
        <div>
          <div className="states">
            {held.map((g) => {
              const state = guaranteeState(t, g.id);
              return (
                <button key={g.id} type="button" className={`state guarantee ${state.id}`} disabled={!canEdit} onClick={() => setAsking(g)}>
                  <span><b>{g.label}</b><small>{tr(state.label)}</small></span>
                  <strong>{fmt(t[g.id])}</strong>
                  {canEdit && <Chevron />}
                </button>
              );
            })}
          </div>
          <p className="group-note">{tr("Бул суммалар пайдадан кемитилбейт.")}</p>
        </div>
      )}

      <Files
        files={t.files ?? []}
        jobs={uploads.jobs.filter((j) => j.num === t.num)}
        canEdit={canEdit}
        onAdd={(picked) => uploads.add(t.num, picked)}
        onRetry={uploads.retry}
        onDrop={uploads.drop}
        onDelete={onDeleteFile}
      />

      {canEdit ? (
        <>
          <div className="group panel">
            <Segmented
              label={tr("Абалы")}
              value={statusOf(t)}
              onChange={(status) => onPatch({ status })}
              options={STATUSES.map((id) => ({ id, label: tr(id) }))}
            />
            {!failed && <Switch label={tr("Үлүш эсептешилди")} checked={Boolean(t.closedInCash)} onChange={(closedInCash) => onPatch({ closedInCash })} />}
            {!failed && <small>{tr("Эсептешилген үлүш карызга каршы кошулбайт.")}</small>}
          </div>
          <div className="page-actions">
            <button className="btn primary" type="button" onClick={onEdit}>{tr("Өзгөртүү")}</button>
            <button className="btn danger" type="button" onClick={onDelete}>{tr("Өчүрүү")}</button>
          </div>
        </>
      ) : (
        <p className="group-note">{tr(statusOf(t))}</p>
      )}
      {asking && (
        <GuaranteeSheet
          guarantee={asking}
          tender={t}
          onPick={(state) => {
            onPatch({ [`${asking.id}State`]: state });
            setAsking(null);
          }}
          onClose={() => setAsking(null)}
        />
      )}
    </>
  );
}
