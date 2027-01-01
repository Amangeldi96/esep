import React, { useState } from "react";
import { DELIVERED, DELIVERING, parseMoney, parsePercent } from "./calc";
import { DateField } from "./DateField";
import { debtDay, todayIso } from "./dates";
import { Field, MoneyField, Segmented, SuggestField, useFieldError } from "./fields";
import { tr } from "./i18n";
import { Sheet } from "./Sheet";

// num — программанын ичиндеги катар саны, code — сайттагы узун номери (саптар катары сакталат).
export const CODE_LENGTH = 14;
const digits = (text) => String(text ?? "").replace(/\D/g, "");
const editable = (n) => (n ? String(n).replace(".", ",") : "");
export const tenderName = (t) => t.code || tr("{n}-тендер", { n: t.num });
export const tenderAbout = (t) => [t.company, t.goods].filter(Boolean).join(", ");

const Actions = ({ onClose }) => (
  <div className="sheet-actions">
    <button className="btn secondary" type="button" onClick={onClose}>{tr("Жабуу")}</button>
    <button className="btn primary" type="submit">{tr("Сактоо")}</button>
  </div>
);

export function TenderSheet({ tender, tenders, onSave, onClose }) {
  const [code, setCode] = useState(tender?.code ?? "");
  const [company, setCompany] = useState(tender?.company ?? "");
  const [goods, setGoods] = useState(tender?.goods ?? "");
  const [won, setWon] = useState(editable(tender?.won));
  const [expense, setExpense] = useState(editable(tender?.expense));
  const [tax, setTax] = useState(tender ? String(tender.taxRate).replace(".", ",") : "0,5");
  const [status, setStatus] = useState(tender?.status === DELIVERED ? DELIVERED : DELIVERING);
  const error = useFieldError();

  const companies = [...new Set(tenders.map((t) => t.company).filter(Boolean))];
  // Номер киргизилгенге чейин кошулган эски тендерди номерсиз да оңдосо болот.
  const codeNeeded = !tender || Boolean(tender.code) || code !== "";

  const submit = (e) => {
    e.preventDefault();
    const taxRate = parsePercent(tax || "0");
    const wonSum = parseMoney(won);
    const expenseSum = expense.trim() ? parseMoney(expense) : 0;
    if (codeNeeded && !code) return error.fail("t-num", tr("Тендердин номерин жазыңыз."));
    if (codeNeeded && code.length !== CODE_LENGTH) {
      const counts = { n: code.length, all: CODE_LENGTH };
      return error.fail("t-num", code.length < CODE_LENGTH
        ? tr("Номер толук эмес: {n} цифра, {all} болушу керек.", counts)
        : tr("Номер ашыкча узун: {n} цифра, {all} болушу керек.", counts));
    }
    if (code && tenders.some((t) => t.code === code && t.num !== tender?.num)) return error.fail("t-num", tr("Бул номердеги тендер мурунтан эле бар."));
    if (!(wonSum > 0)) return error.fail("t-won", tr("Уткан сумманы жазыңыз."));
    if (Number.isNaN(expenseSum)) return error.fail("t-exp", tr("Чыгымды текшериңиз."));
    if (!(taxRate >= 0 && taxRate <= 100)) return error.fail("t-tax", tr("Салык 0дөн 100гө чейин болушу керек."));
    onSave({
      ...tender,
      num: tender?.num ?? Math.max(0, ...tenders.map((t) => t.num)) + 1,
      code,
      company: company.trim(),
      goods: goods.trim(),
      taxRate,
      won: wonSum,
      expense: expenseSum,
      status,
      closedInCash: tender?.closedInCash ?? false
    });
  };

  return (
    <Sheet title={tender ? tr("Тендерди өзгөртүү") : tr("Тендер кошуу")} onClose={onClose}>
      <form onSubmit={submit} onInput={error.clear} className="form" noValidate>
        <Field
          id="t-num"
          className="code"
          label={tr("Тендердин номери")}
          inputMode="numeric"
          value={code}
          onChange={(text) => setCode(digits(text).slice(0, 30))}
          placeholder="26122231270149"
          error={error.of("t-num")}
          hint={code ? tr("{n} / {all} цифра", { n: code.length, all: CODE_LENGTH }) : ""}
          hintClass={code.length === CODE_LENGTH ? "good" : code.length > CODE_LENGTH ? "bad" : ""}
        />
        <SuggestField id="t-company" label={tr("Кайсы компания менен")} options={companies} value={company} onChange={setCompany} placeholder={tr("Компаниянын аты")} />
        <Field id="t-goods" label={tr("Кандай товар жеткирилет")} value={goods} onChange={setGoods} placeholder={tr("Мисалы: кеңсе эмереги")} />
        <MoneyField id="t-won" label={tr("Канчага уттуңуз")} value={won} onChange={setWon} placeholder="1 350 000" error={error.of("t-won")} />
        <div className="row-2">
          <MoneyField id="t-exp" label={tr("Чыгым")} value={expense} onChange={setExpense} placeholder="0" error={error.of("t-exp")} />
          <Field id="t-tax" label={tr("Салык, %")} inputMode="decimal" value={tax} onChange={setTax} error={error.of("t-tax")} />
        </div>
        <Segmented
          label={tr("Абалы")}
          value={status}
          onChange={setStatus}
          options={[DELIVERING, DELIVERED].map((id) => ({ id, label: tr(id) }))}
        />
        <Actions onClose={onClose} />
      </form>
    </Sheet>
  );
}

export function DebtSheet({ debt, onSave, onClose }) {
  const [amount, setAmount] = useState(editable(debt?.amount));
  const [reason, setReason] = useState(debt?.label ?? "");
  const [day, setDay] = useState(debt ? debtDay(debt) : todayIso());
  const error = useFieldError();

  const submit = (e) => {
    e.preventDefault();
    const sum = parseMoney(amount);
    if (!(sum > 0)) return error.fail("d-sum", tr("Карыздын суммасын жазыңыз."));
    if (!reason.trim()) return error.fail("d-why", tr("Карыздын себебин жазыңыз."));
    onSave({ amount: sum, label: reason.trim(), day });
  };

  return (
    <Sheet title={debt ? tr("Карызды өзгөртүү") : tr("Карыз кошуу")} onClose={onClose}>
      <form onSubmit={submit} onInput={error.clear} className="form" noValidate>
        <MoneyField id="d-sum" label={tr("Сумма")} value={amount} onChange={setAmount} placeholder="20 000" error={error.of("d-sum")} />
        <Field id="d-why" label={tr("Себеби")} value={reason} onChange={setReason} placeholder={tr("Мисалы: азык-түлүк")} error={error.of("d-why")} />
        <DateField id="d-day" label={tr("Күнү")} value={day} onChange={setDay} />
        <Actions onClose={onClose} />
      </form>
    </Sheet>
  );
}
