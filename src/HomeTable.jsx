import React from "react";
import { fmt, isFailed, isWaiting, statusOf } from "./calc";
import { CopyButton } from "./CopyButton";
import { dayText, tenderDay } from "./dates";
import { getLang, tr } from "./i18n";
import { tenderName } from "./records";
import { Sign } from "./Status";

/** Компьютердеги башкы беттин акыркы тендерлери: чоң таблицанын кыскасы. whoOf — админге гана: тендер кимдики. */
export function HomeTable({ list, whoOf, onOpen }) {
  return (
    <table className="even home-table" style={whoOf && { "--cols": 8 }}>
      <thead>
        <tr>
          <th scope="col">{tr("Статус")}</th>
          <th scope="col">{tr("Тендер номер")}</th>
          {whoOf && <th scope="col">{tr("Колдонуучу")}</th>}
          <th scope="col">{tr("Компания")}</th>
          <th scope="col">{tr("Лот аталышы")}</th>
          <th scope="col">{tr("Күнү")}</th>
          <th scope="col" className="end">{tr("Суммасы")}</th>
          <th scope="col" className="end">{tr("Үлүшүңүз")}</th>
        </tr>
      </thead>
      <tbody>
        {list.map((x) => {
          const { t, share } = x;
          const status = tr(statusOf(t));
          return (
            <tr key={x.key ?? t.num}>
              <td><span role="img" aria-label={status} title={status}><Sign status={statusOf(t)} /></span></td>
              <td><span className="tt-code"><button type="button" className="code" onClick={() => onOpen(x)}>{tenderName(t)}</button>{t.code && <CopyButton text={t.code} />}</span></td>
              {whoOf && <td className="home-who">{whoOf(x.who)}</td>}
              <td className="home-company">{t.company || tr("Папкасыз")}</td>
              <td className="home-lot" title={t.goods || undefined}><span>{t.goods || "—"}</span></td>
              <td className="quiet">{dayText(getLang(), tenderDay(t)) || "—"}</td>
              <td className="end">{fmt(t.won)}</td>
              <td className="end share">{isFailed(t) || isWaiting(t) ? "—" : fmt(share)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
