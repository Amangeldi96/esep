import React from "react";
import { DELIVERED, DELIVERING, fmt, GUARANTEES } from "./calc";
import { CopyButton } from "./CopyButton";
import { Segmented, Switch } from "./fields";
import { BackIcon } from "./icons";
import { tr } from "./i18n";
import { tenderName } from "./records";

/** Бир тендердин өзүнчө барагы. item — summarize() тизмесинин бир сабы. */
export function TenderPage({ item, canEdit, onBack, onPatch, onEdit, onDelete }) {
  const { t, tax, afterTax, profit, share30, rest70 } = item;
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
            <tr><td>{tr("Уткан сумма")}</td><td>{fmt(t.won)}</td></tr>
            <tr><td>{tr("Салык")} ({String(t.taxRate).replace(".", ",")}%)</td><td>−{fmt(tax)}</td></tr>
            <tr><td>{tr("Салыктан кийин")}</td><td>{fmt(afterTax)}</td></tr>
            <tr><td>{tr("Чыгым")}</td><td>−{fmt(t.expense)}</td></tr>
            <tr className={`total ${profit < 0 ? "loss" : ""}`}><td>{profit < 0 ? tr("Зыян") : tr("Пайда")}</td><td>{fmt(Math.abs(profit))}</td></tr>
            <tr className="mine"><td>{tr("Үлүшүңүз (30%)")}</td><td>{fmt(share30)}</td></tr>
            <tr><td>{tr("Калганы (70%)")}</td><td>{fmt(rest70)}</td></tr>
          </tbody>
        </table>
      </div>

      {held.length > 0 && (
        <div>
          <div className="group">
            <table className="tbl">
              <tbody>
                {held.map((g) => <tr key={g.id}><td>{g.label}</td><td>{fmt(t[g.id])}</td></tr>)}
              </tbody>
            </table>
          </div>
          <p className="group-note">{tr("Бул суммалар пайдадан кемитилбейт.")}</p>
        </div>
      )}

      {canEdit ? (
        <>
          <div className="group panel">
            <Segmented
              label={tr("Абалы")}
              value={t.status === DELIVERED ? DELIVERED : DELIVERING}
              onChange={(status) => onPatch({ status })}
              options={[DELIVERING, DELIVERED].map((id) => ({ id, label: tr(id) }))}
            />
            <Switch label={tr("Үлүш эсептешилди")} checked={Boolean(t.closedInCash)} onChange={(closedInCash) => onPatch({ closedInCash })} />
            <small>{tr("Эсептешилген үлүш карызга каршы кошулбайт.")}</small>
          </div>
          <div className="page-actions">
            <button className="btn primary" type="button" onClick={onEdit}>{tr("Өзгөртүү")}</button>
            <button className="btn danger" type="button" onClick={onDelete}>{tr("Өчүрүү")}</button>
          </div>
        </>
      ) : (
        <p className="group-note">{tr(t.status === DELIVERED ? DELIVERED : DELIVERING)}</p>
      )}
    </>
  );
}
