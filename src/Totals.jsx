import React from "react";
import { calcTender, fmt, parseMoney, parsePercent } from "./calc";
import { tr } from "./i18n";

const number = (n) => (Number.isFinite(n) ? n : 0);

/** Жазылып жаткан сандардан пайданы жана үлүштү дароо эсептеп көрсөтөт. sums — лоттордун суммалары, баары талаадагы жазуу. */
export function Totals({ sums, expense, tax, share }) {
  const won = sums.reduce((all, s) => all + number(parseMoney(s)), 0);
  const spent = number(parseMoney(expense));
  const rate = number(parsePercent(share));
  const c = calcTender({ won, expense: spent, taxRate: number(parsePercent(tax)), shareRate: rate });
  const loss = c.profit < 0;
  return (
    <div className="totals" role="status">
      <div><small>{tr("Уткан сумма")}</small><b>{fmt(won)}</b></div>
      <div><small>{tr("Салык")}</small><b>−{fmt(c.tax)}</b></div>
      <div><small>{tr("Чыгым")}</small><b>−{fmt(spent)}</b></div>
      <div className={loss ? "loss" : "gain"}><small>{loss ? tr("Зыян") : tr("Пайда")}</small><b>{fmt(Math.abs(c.profit))}</b></div>
      <div className="mine"><small>{tr("Үлүшүңүз ({n}%)", { n: String(rate).replace(".", ",") })}</small><b>{fmt(c.share)}</b></div>
      {won > 0 && !(spent > 0) && <p>{tr("Чыгым жазыла элек: пайда чыгымсыз эсептелди.")}</p>}
    </div>
  );
}
