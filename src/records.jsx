import React, { useState } from "react";
import { GUARANTEES, lotsOf, packLots, parseMoney, parsePercent, shareRate, statusOf, withStatus } from "./calc";
import { DateField } from "./DateField";
import { debtDay, tenderDay, todayIso } from "./dates";
import { Field, MoneyCheck, MoneyField, Switch, useFieldError } from "./fields";
import { FolderPicker } from "./folders";
import { CloseIcon, PlusIcon } from "./icons";
import { tr } from "./i18n";
import { Sheet } from "./Sheet";
import { StatusButtons } from "./Status";
import { Totals } from "./Totals";

// num — программанын ичиндеги катар саны, code — сайттагы узун номери (саптар катары сакталат).
export const CODE_LENGTH = 14;
const digits = (text) => String(text ?? "").replace(/\D/g, "");
export const editable = (n) => (n ? String(n).replace(".", ",") : "");
export const tenderName = (t) => t.code || tr("{n}-тендер", { n: t.num });
export const tenderAbout = (t) => [t.company, t.goods].filter(Boolean).join(", ");

const Actions = ({ onClose }) => (
  <div className="sheet-actions">
    <button className="btn secondary" type="button" onClick={onClose}>{tr("Жабуу")}</button>
    <button className="btn primary" type="submit">{tr("Сактоо")}</button>
  </div>
);

export function TenderSheet({ tender, tenders, folders, folder, onSave, onClose }) {
  const [code, setCode] = useState(tender?.code ?? "");
  const [company, setCompany] = useState(tender?.company ?? folder ?? "");
  const [lots, setLots] = useState(() => (tender ? lotsOf(tender) : [{ name: "", sum: 0 }]).map((l) => ({ name: l.name, sum: editable(l.sum) })));
  const [org, setOrg] = useState(tender?.org ?? "");
  const [paid, setPaid] = useState(editable(tender?.paid));
  const [priceTable, setPriceTable] = useState(Boolean(tender?.priceTable));
  const [day, setDay] = useState(tender ? tenderDay(tender) : todayIso());
  const [expense, setExpense] = useState(editable(tender?.expense));
  const [tax, setTax] = useState(tender ? String(tender.taxRate).replace(".", ",") : "0,5");
  const [share, setShare] = useState(String(shareRate(tender)).replace(".", ","));
  const [held, setHeld] = useState(() => Object.fromEntries(GUARANTEES.map((g) => [g.id, { on: tender?.[g.id] > 0, sum: editable(tender?.[g.id]) }])));
  const [status, setStatus] = useState(statusOf(tender));
  const error = useFieldError();

  // Номер киргизилгенге чейин кошулган эски тендерди номерсиз да оңдосо болот.
  const codeNeeded = !tender || Boolean(tender.code) || code !== "";

  const setLot = (at, patch) => setLots((all) => all.map((l, i) => (i === at ? { ...l, ...patch } : l)));
  const setOne = (id, patch) => setHeld((all) => ({ ...all, [id]: { ...all[id], ...patch } }));
  const toggle = (id, on) => {
    setOne(id, { on });
    error.clear();
    if (on) setTimeout(() => document.getElementById(`t-${id}`)?.focus(), 0);
  };

  const submit = (e) => {
    e.preventDefault();
    const taxRate = parsePercent(tax || "0");
    const parsed = lots.map((l) => ({ name: l.name.trim(), sum: parseMoney(l.sum) }));
    const wrongLot = parsed.findIndex((l) => !(l.sum > 0));
    const paidSum = paid.trim() ? parseMoney(paid) : 0;
    const expenseSum = expense.trim() ? parseMoney(expense) : 0;
    if (codeNeeded && !code) return error.fail("t-num", tr("Тендердин номерин жазыңыз."));
    if (codeNeeded && code.length !== CODE_LENGTH) {
      const counts = { n: code.length, all: CODE_LENGTH };
      return error.fail("t-num", code.length < CODE_LENGTH
        ? tr("Номер толук эмес: {n} цифра, {all} болушу керек.", counts)
        : tr("Номер ашыкча узун: {n} цифра, {all} болушу керек.", counts));
    }
    if (code && tenders.some((t) => t.code === code && t.num !== tender?.num)) return error.fail("t-num", tr("Бул номердеги тендер мурунтан эле бар."));
    // Мурда папкасыз калган эски тендерди ошол бойдон оңдосо болот.
    if (!company.trim() && (!tender || tender.company)) return error.fail("t-company", tr("Компанияны тандаңыз же жаңысын кошуңуз."));
    if (wrongLot >= 0) return error.fail(wrongLot ? `t-won-${wrongLot}` : "t-won", tr("Уткан сумманы жазыңыз."));
    if (Number.isNaN(paidSum)) return error.fail("t-paid", tr("Сумманы цифра менен жазыңыз, мисалы 1350000"));
    if (Number.isNaN(expenseSum)) return error.fail("t-exp", tr("Чыгымды текшериңиз."));
    if (!(taxRate >= 0 && taxRate <= 100)) return error.fail("t-tax", tr("Салык 0дөн 100гө чейин болушу керек."));
    const ownShare = parsePercent(share);
    if (!(ownShare >= 0 && ownShare <= 100)) return error.fail("t-share", tr("Үлүш 0дөн 100гө чейин болушу керек."));
    const sums = {};
    for (const g of GUARANTEES) {
      sums[g.id] = held[g.id].on ? parseMoney(held[g.id].sum) : 0;
      if (!held[g.id].on) sums[`${g.id}State`] = "unpaid";
      if (held[g.id].on && !(sums[g.id] > 0)) return error.fail(`t-${g.id}`, tr("{name} суммасын жазыңыз же белгисин алып салыңыз.", { name: g.label }));
    }
    onSave({
      ...withStatus(tender ?? {}, status),
      ...sums,
      num: tender?.num ?? Math.max(0, ...tenders.map((t) => t.num)) + 1,
      code,
      company: company.trim(),
      ...packLots(parsed),
      org: org.trim(),
      paid: paidSum,
      priceTable,
      day,
      taxRate,
      shareRate: ownShare,
      expense: expenseSum
    });
  };

  return (
    <Sheet title={tender ? tr("Тендерди өзгөртүү") : tr("Тендер кошуу")} onClose={onClose} className="tender-sheet">
      <form onSubmit={submit} onInput={error.clear} className="form" noValidate>
        <div className="tf-id">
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
          <FolderPicker names={folders} value={company} onChange={(name) => { setCompany(name); error.clear(); }} error={error.of("t-company")} />
        </div>
        <div className="calc-box">
          <div className="calc-pair">
            <MoneyField id="t-won" label={lots.length > 1 ? tr("{n}-лоттун суммасы", { n: 1 }) : tr("Канчага уттуңуз")} value={lots[0].sum} onChange={(sum) => setLot(0, { sum })} placeholder="1 350 000" error={error.of("t-won")} />
            <MoneyField id="t-exp" label={tr("Канча чыгым кетти")} value={expense} onChange={setExpense} placeholder="0" error={error.of("t-exp")} />
          </div>
          <div className="row-2">
            <Field id="t-tax" label={tr("Салык, %")} inputMode="decimal" value={tax} onChange={setTax} error={error.of("t-tax")} />
            <Field id="t-share" label={tr("Үлүшүңүз, %")} inputMode="decimal" value={share} onChange={setShare} error={error.of("t-share")} />
          </div>
          <Totals sums={lots.map((l) => l.sum)} expense={expense} tax={tax} share={share} />
        </div>
        <div className="tf-more">
          <Field id="t-org" label={tr("Мекеме")} value={org} onChange={setOrg} placeholder={tr("Тендерди жарыялаган мекеме")} />
          <Field id="t-goods" label={tr("Кандай товар жеткирилет")} value={lots[0].name} onChange={(name) => setLot(0, { name })} placeholder={tr("Мисалы: кеңсе эмереги")} />
          <DateField id="t-day" label={tr("Качан болгон")} value={day} onChange={setDay} />
          {lots.slice(1).map((l, k) => {
            const i = k + 1;
            return (
              <div className="lot-box" key={i}>
                <div className="lot-head"><b>{tr("{n}-лот", { n: i + 1 })}</b><button type="button" aria-label={tr("Лотту алып салуу")} onClick={() => { error.clear(); setLots(lots.filter((_, x) => x !== i)); }}><CloseIcon /></button></div>
                <Field id={`t-goods-${i}`} label={tr("Лот аталышы")} value={l.name} onChange={(name) => setLot(i, { name })} />
                <MoneyField id={`t-won-${i}`} label={tr("Суммасы")} value={l.sum} onChange={(sum) => setLot(i, { sum })} placeholder="1 350 000" error={error.of(`t-won-${i}`)} />
              </div>
            );
          })}
          <button className="btn secondary with-icon" type="button" onClick={() => setLots([...lots, { name: "", sum: "" }])}><PlusIcon />{tr("Лот кошуу")}</button>
          <MoneyField id="t-paid" label={tr("Төлөнгөн суммалар")} value={paid} onChange={setPaid} placeholder="0" error={error.of("t-paid")} />
          {GUARANTEES.map((g) => (
            <MoneyCheck
              key={g.id}
              id={`t-${g.id}`}
              label={g.label}
              on={held[g.id].on}
              onToggle={(on) => toggle(g.id, on)}
              value={held[g.id].sum}
              onChange={(sum) => setOne(g.id, { sum })}
              error={error.of(`t-${g.id}`)}
            />
          ))}
          <div className="apart-box"><Switch label={tr("Таблица цен")} checked={priceTable} onChange={setPriceTable} /></div>
        </div>
        <StatusButtons pair label={tr("Абалы")} value={status} onPick={setStatus} />
        <Actions onClose={onClose} />
      </form>
    </Sheet>
  );
}

/** onSave убада кайтарса, ал бүткүчө терезе ачык турат; ишке ашпаса ката ушул жерде чыгат. */
export function DebtSheet({ debt, onSave, onClose }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [amount, setAmount] = useState(editable(debt?.amount));
  const [reason, setReason] = useState(debt?.label ?? "");
  const [day, setDay] = useState(debt ? debtDay(debt) : todayIso());
  const error = useFieldError();

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return undefined;
    const sum = parseMoney(amount);
    if (!(sum > 0)) return error.fail("d-sum", tr("Карыздын суммасын жазыңыз."));
    if (!reason.trim()) return error.fail("d-why", tr("Карыздын себебин жазыңыз."));
    setBusy(true);
    setFailed(false);
    try {
      await onSave({ amount: sum, label: reason.trim(), day });
    } catch {
      setFailed(true);
      setBusy(false);
    }
    return undefined;
  };

  return (
    <Sheet title={debt ? tr("Карызды өзгөртүү") : tr("Карыз кошуу")} onClose={onClose}>
      <form onSubmit={submit} onInput={error.clear} className="form" noValidate>
        <MoneyField id="d-sum" label={tr("Сумма")} value={amount} onChange={setAmount} placeholder="20 000" error={error.of("d-sum")} />
        <Field id="d-why" label={tr("Себеби")} value={reason} onChange={setReason} placeholder={tr("Мисалы: азык-түлүк")} error={error.of("d-why")} />
        <DateField id="d-day" label={tr("Күнү")} value={day} onChange={setDay} />
        {failed && <div className="form-error" role="alert">{tr("Сакталган жок. Интернетти текшерип, кайра аракет кылыңыз.")}</div>}
        <Actions onClose={onClose} />
      </form>
    </Sheet>
  );
}
