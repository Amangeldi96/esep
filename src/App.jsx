import React, { useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "./firebase";
import { DELIVERED, DELIVERING, fmt, parseMoney, parsePercent, summarize } from "./calc";
import { useLedger } from "./useLedger";
import { Dock } from "./Dock";
import { AuthScreen } from "./AuthScreen";
import { ClearSheet, PasswordSheet, SettingsSheet } from "./Settings";
import { CopyButton } from "./CopyButton";
import { Sheet } from "./Sheet";
import { BrandLogo, Chevron, ExitIcon, GearIcon, TabIcon } from "./icons";
import { getLang, tr, useLang } from "./i18n";

const NAV_ITEMS = [
  { id: "overview", label: "Башкы" },
  { id: "tenders", label: "Тендерлер" },
  { id: "debt", label: "Карыз" },
  { id: "profile", label: "Профиль" }
];

const nowDateLabel = () => {
  try {
    return new Date().toLocaleString(getLang() === "ru" ? "ru-RU" : "ky-KG", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  } catch {
    return new Date().toISOString().slice(0, 16).replace("T", " ");
  }
};

function MoneyField({ id, label, value, onChange, placeholder, required }) {
  const parsed = parseMoney(value);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="text" inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} required={required} />
      {value.trim() && (
        <span className={`field-hint ${Number.isNaN(parsed) ? "bad" : ""}`}>
          {Number.isNaN(parsed) ? tr("Сумманы цифра менен жазыңыз, мисалы 1350000") : fmt(parsed)}
        </span>
      )}
    </div>
  );
}

// num — программанын ичиндеги катар саны, code — сайттагы узун номери (саптар катары сакталат).
const digits = (text) => String(text ?? "").replace(/\D/g, "");
const tenderName = (t) => t.code || tr("{n}-тендер", { n: t.num });
const tenderAbout = (t) => [t.company, t.goods].filter(Boolean).join(", ");

function TenderSheet({ tender, tenders, onSave, onClose }) {
  const [code, setCode] = useState(tender?.code ?? "");
  const [company, setCompany] = useState(tender?.company ?? "");
  const [goods, setGoods] = useState(tender?.goods ?? "");
  const [tax, setTax] = useState(tender ? String(tender.taxRate).replace(".", ",") : "0,5");
  const [won, setWon] = useState(tender ? String(tender.won).replace(".", ",") : "");
  const [expense, setExpense] = useState(tender?.expense ? String(tender.expense).replace(".", ",") : "");
  const [status, setStatus] = useState(tender?.status === DELIVERED ? DELIVERED : DELIVERING);
  const [error, setError] = useState("");

  const companies = [...new Set(tenders.map((t) => t.company).filter(Boolean))];

  const submit = (e) => {
    e.preventDefault();
    const clean = digits(code);
    const taxRate = parsePercent(tax || "0");
    const wonSum = parseMoney(won);
    const expenseSum = expense.trim() ? parseMoney(expense) : 0;
    // Номери жок эски тендерди оңдогондо номер талап кылынбайт.
    if (!clean && (!tender || tender.code || code.trim())) return setError(tr("Тендердин номерин цифра менен жазыңыз."));
    if (clean.length > 30) return setError(tr("Номер өтө узун. Текшериңиз."));
    if (clean && tenders.some((t) => t.code === clean && t.num !== tender?.num)) return setError(tr("Бул номердеги тендер мурунтан эле бар."));
    if (!(taxRate >= 0 && taxRate <= 100)) return setError(tr("Салык 0дөн 100гө чейин болушу керек."));
    if (!(wonSum > 0)) return setError(tr("Уткан сумманы текшериңиз."));
    if (Number.isNaN(expenseSum)) return setError(tr("Чыгымды текшериңиз."));
    onSave({
      ...tender,
      num: tender?.num ?? Math.max(0, ...tenders.map((t) => t.num)) + 1,
      code: clean,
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
      <form onSubmit={submit} className="form">
        <div className="field">
          <label htmlFor="t-num">{tr("Тендердин номери")}</label>
          <input id="t-num" className="code" type="text" inputMode="numeric" autoComplete="off" value={code} onChange={(e) => setCode(digits(e.target.value))} placeholder="26122231270149" required={!tender || Boolean(tender.code)} />
          {code && <span className="field-hint">{tr("{n} цифра", { n: code.length })}</span>}
        </div>
        <div className="field">
          <label htmlFor="t-company">{tr("Кайсы компания менен")}</label>
          <input id="t-company" type="text" autoComplete="off" list="companies" value={company} onChange={(e) => setCompany(e.target.value)} placeholder={tr("Компаниянын аты")} />
          <datalist id="companies">{companies.map((c) => <option key={c} value={c} />)}</datalist>
        </div>
        <div className="field">
          <label htmlFor="t-goods">{tr("Кандай товар жеткирилет")}</label>
          <input id="t-goods" type="text" autoComplete="off" value={goods} onChange={(e) => setGoods(e.target.value)} placeholder={tr("Мисалы: кеңсе эмереги")} />
        </div>
        <MoneyField id="t-won" label={tr("Канчага уттуңуз")} value={won} onChange={setWon} placeholder="1 350 000" required />
        <MoneyField id="t-exp" label={tr("Чыгым")} value={expense} onChange={setExpense} placeholder="0" />
        <div className="row-2 tax-status">
          <div className="field">
            <label htmlFor="t-tax">{tr("Салык, %")}</label>
            <input id="t-tax" type="text" inputMode="decimal" value={tax} onChange={(e) => setTax(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="t-status">{tr("Абалы")}</label>
            <select id="t-status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value={DELIVERING}>{tr(DELIVERING)}</option>
              <option value={DELIVERED}>{tr(DELIVERED)}</option>
            </select>
          </div>
        </div>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="sheet-actions">
          <button className="btn secondary" type="button" onClick={onClose}>{tr("Жабуу")}</button>
          <button className="btn primary" type="submit">{tr("Сактоо")}</button>
        </div>
      </form>
    </Sheet>
  );
}

function DebtSheet({ debt, onSave, onClose }) {
  const [amount, setAmount] = useState(debt ? String(debt.amount).replace(".", ",") : "");
  const [reason, setReason] = useState(debt?.label ?? "");
  const [error, setError] = useState("");

  const submit = (e) => {
    e.preventDefault();
    const sum = parseMoney(amount);
    if (!(sum > 0)) return setError(tr("Карыздын суммасын текшериңиз."));
    if (!reason.trim()) return setError(tr("Себебин же күнүн жазыңыз."));
    onSave({ amount: sum, label: reason.trim() });
  };

  return (
    <Sheet title={debt ? tr("Карызды өзгөртүү") : tr("Карыз кошуу")} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <MoneyField id="d-sum" label={tr("Сумма")} value={amount} onChange={setAmount} placeholder="20 000" required />
        <div className="field">
          <label htmlFor="d-why">{tr("Себеби же күнү")}</label>
          <input id="d-why" type="text" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={tr("Мисалы: 25-декабрь")} required />
        </div>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="sheet-actions">
          <button className="btn secondary" type="button" onClick={onClose}>{tr("Жабуу")}</button>
          <button className="btn primary" type="submit">{tr("Сактоо")}</button>
        </div>
      </form>
    </Sheet>
  );
}

function ConfirmSheet({ title, text, action, onConfirm, onClose }) {
  return (
    <Sheet title={title} onClose={onClose}>
      <p className="confirm-text">{text}</p>
      <div className="sheet-actions">
        <button className="btn secondary" type="button" onClick={onClose}>{tr("Жок, калсын")}</button>
        <button className="btn danger" type="button" onClick={onConfirm}>{action}</button>
      </div>
    </Sheet>
  );
}

function AddDial({ open, onClose, onPick }) {
  const first = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    first.current?.focus({ preventScroll: true });
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className={`dial ${open ? "open" : ""}`}>
      <div className="dial-veil" onClick={onClose} />
      <div className="dial-items">
        <button type="button" ref={first} onClick={() => onPick("tender")}>
          <span className="dial-label">{tr("Тендер кошуу")}</span>
          <span className="dial-ball"><TabIcon id="tenders" /></span>
        </button>
        <button type="button" onClick={() => onPick("debt")}>
          <span className="dial-label">{tr("Карыз кошуу")}</span>
          <span className="dial-ball"><TabIcon id="debt" /></span>
        </button>
      </div>
    </div>
  );
}

function Notices({ ledger }) {
  const { load, save, conflict, reload, retrySave, dismissConflict } = ledger;
  return (
    <div className="notices" aria-live="polite">
      {load === "offline" && (
        <div className="notice">
          <span>{tr("Булуттагы эсеп ачылган жок. Акыркы көчүрмө көрүнүп турат, өзгөртүү үчүн интернет керек.")}</span>
          <button type="button" onClick={reload}>{tr("Кайра жүктөө")}</button>
        </div>
      )}
      {load === "local" && (
        <div className="notice"><span>{tr("Булутка сакталбай жатат: базада уруксат жок. Эсеп ушул түзмөктө гана турат.")}</span></div>
      )}
      {save === "waiting" && (
        <div className="notice"><span>{tr("Интернет жай же жок. Байланыш келгенде өзү сакталат.")}</span></div>
      )}
      {save === "error" && (
        <div className="notice bad">
          <span>{tr("Акыркы өзгөртүү булутка сакталган жок.")}</span>
          <button type="button" onClick={retrySave}>{tr("Кайра сактоо")}</button>
        </div>
      )}
      {conflict && (
        <div className="notice">
          <span>{tr("Башка түзмөктө жаңыраак эсеп бар экен, ошол ачылды. Бул түзмөктөгү сакталбай калган өзгөртүү кошулган жок.")}</span>
          <button type="button" onClick={dismissConflict}>{tr("Түшүндүм")}</button>
        </div>
      )}
    </div>
  );
}

function Balance({ calc }) {
  const top = Math.max(calc.openShare, calc.debt, 1);
  return (
    <section className="balance">
      <h1>{calc.left < 0 ? tr("Карызды жабууга жетпейт") : tr("Таза калдык")}</h1>
      <div className={`balance-sum ${calc.left < 0 ? "minus" : ""}`}>{fmt(Math.abs(calc.left))}</div>
      <dl className="scale">
        <div>
          <dt>{tr("Ачык үлүш")}</dt>
          <dd>{fmt(calc.openShare)}</dd>
          <span className="bar"><i className="share" style={{ width: `${(calc.openShare / top) * 100}%` }} /></span>
        </div>
        <div>
          <dt>{tr("Карыз")}</dt>
          <dd>{fmt(calc.debt)}</dd>
          <span className="bar"><i className="owed" style={{ width: `${(calc.debt / top) * 100}%` }} /></span>
        </div>
      </dl>
    </section>
  );
}

export default function App() {
  useLang(); // тил алмашканда бүт экран кайра тартылат
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [tab, setTab] = useState("overview");
  const [openId, setOpenId] = useState(null);
  const [dialOpen, setDialOpen] = useState(false);
  const [sheet, setSheet] = useState(null);

  const ledger = useLedger(user?.uid);
  const { tenders, debts, update, canEdit } = ledger;
  const calc = useMemo(() => summarize(tenders, debts), [tenders, debts]);

  useEffect(() => onAuthStateChanged(auth, (next) => {
    setUser(next);
    setAuthLoading(false);
    if (!next) setNewName("");
  }), []);

  if (authLoading) return <div className="loading-screen">{tr("Жүктөлүүдө...")}</div>;
  if (!user) return <AuthScreen onName={setNewName} />;

  const open = (next) => {
    setDialOpen(false);
    setSheet(next);
  };
  const closeSheet = () => setSheet(null);
  const goTo = (id) => {
    setTab(id);
    setDialOpen(false);
    window.scrollTo(0, 0);
  };
  const logout = async () => {
    setDialOpen(false);
    await signOut(auth);
    setTab("overview");
    setOpenId(null);
  };

  const saveTender = (rec) => {
    const old = sheet.item;
    update({ tenders: old ? tenders.map((t) => (t.num === old.num ? rec : t)) : [...tenders, rec] });
    if (old && openId === `t${old.num}`) setOpenId(`t${rec.num}`);
    closeSheet();
  };
  const patchTender = (num, patch) => update({ tenders: tenders.map((t) => (t.num === num ? { ...t, ...patch } : t)) });
  const saveDebt = (rec) => {
    const old = sheet.item;
    update({
      debts: old
        ? debts.map((d) => (d.id === old.id ? { ...d, ...rec } : d))
        : [...debts, { id: `d_${Date.now()}`, date: nowDateLabel(), isBase: false, ...rec }]
    });
    closeSheet();
  };

  const askDeleteTender = (t) => open({
    type: "confirm",
    title: tr("Тендерди өчүрөсүзбү?"),
    text: tr("«{name}»: үлүшү эсептен чыгат. Кайра калыбына келтирүүгө болбойт.", { name: tenderName(t) }),
    action: tr("Өчүрүү"),
    run: () => update({ tenders: tenders.filter((x) => x.num !== t.num) })
  });
  const askDeleteDebt = (d) => open({
    type: "confirm",
    title: tr("Карызды өчүрөсүзбү?"),
    text: tr("«{label}», {sum}. Кайра калыбына келтирүүгө болбойт.", { label: d.label, sum: fmt(d.amount) }),
    action: tr("Өчүрүү"),
    run: () => update({ debts: debts.filter((x) => x.id !== d.id) })
  });
  const askLogout = () => open({
    type: "confirm",
    title: tr("Аккаунттан чыгасызбы?"),
    text: ledger.save === "idle"
      ? tr("Эсебиңиз булутта сакталып турат. Кайра кирүү үчүн email жана сырсөз керек.")
      : tr("Акыркы өзгөртүү булутка сактала элек. Адегенде интернетке туташып, сакталганын күтүңүз."),
    action: tr("Чыгуу"),
    run: logout
  });

  const nav = NAV_ITEMS.map((item) => ({ ...item, label: tr(item.label) }));
  const name = user.displayName || newName || user.email?.split("@")[0] || tr("Колдонуучу");
  const loading = ledger.load === "loading";

  return (
    <div className="app-shell">
      <header className="top">
        <button className="nav-brand" type="button" onClick={() => goTo("overview")}>
          <BrandLogo />
          <span>
            <span className="brand-name">ЭСЕП</span>
            <span className="brand-tag">{tr("Тендер. Пайда. Көзөмөл.")}</span>
          </span>
        </button>
        <nav className="nav-center glass" aria-label={tr("Негизги меню")}>
          {nav.map((item) => (
            <button key={item.id} type="button" aria-current={tab === item.id ? "page" : undefined} onClick={() => goTo(item.id)}>{item.label}</button>
          ))}
        </nav>
        <div className="nav-right">
          <button type="button" className="btn primary nav-cta" disabled={!canEdit} onClick={() => open({ type: tab === "debt" ? "debt" : "tender" })}>
            {tab === "debt" ? tr("Карыз кошуу") : tr("Тендер кошуу")}
          </button>
          {tab === "profile" && (
            <>
              <button type="button" className="round glass" aria-label={tr("Жөндөөлөр")} onClick={() => open({ type: "settings" })}><GearIcon /></button>
              <button type="button" className="round glass exit" aria-label={tr("Аккаунттан чыгуу")} onClick={askLogout}><ExitIcon /></button>
            </>
          )}
        </div>
      </header>

      <AddDial open={dialOpen} onClose={() => setDialOpen(false)} onPick={(type) => open({ type })} />

      <main className="container">
        <Notices ledger={ledger} />
        {loading && <div className="empty">{tr("Эсебиңиз жүктөлүүдө...")}</div>}

        {!loading && tab === "overview" && (
          <>
            <Balance calc={calc} />
            <div className="two-col">
              <section>
                <h2 className="group-title">{tr("Акыркы тендерлер")}</h2>
                <div className="group">
                  {calc.list.slice(-3).reverse().map(({ t, share30 }) => (
                    <button className="row" type="button" key={t.num} onClick={() => { goTo("tenders"); setOpenId(`t${t.num}`); }}>
                      <span><b className="code">{tenderName(t)}</b><small>{tenderAbout(t) || tr(t.status || DELIVERING)}</small></span>
                      <span className={`sum ${t.closedInCash ? "quiet" : "blue"}`}>{fmt(share30)}</span>
                    </button>
                  ))}
                  {!tenders.length && <div className="empty">{tr("Тендер жок. Биринчи тендериңизди кошуңуз.")}</div>}
                </div>
              </section>
              <section>
                <h2 className="group-title">{tr("Акыркы карыздар")}</h2>
                <div className="group">
                  {debts.slice(-3).reverse().map((d) => (
                    <button className="row" type="button" key={d.id} onClick={() => { goTo("debt"); setOpenId(d.id); }}>
                      <span><b>{d.label}</b>{d.date && <small>{d.date}</small>}</span>
                      <span className="sum">{fmt(d.amount)}</span>
                    </button>
                  ))}
                  {!debts.length && <div className="empty">{tr("Карыз жок.")}</div>}
                </div>
              </section>
            </div>
          </>
        )}

        {!loading && tab === "tenders" && (
          <>
            <div className="page-head">
              <h1>{tr("Тендерлер")}</h1>
              <p>{tr("{n} тендер, жалпы үлүш {sum}", { n: tenders.length, sum: fmt(calc.totalShare) })}</p>
            </div>
            <div className="group">
              {calc.list.map(({ t, tax, afterTax, profit, share30, rest70 }) => {
                const isOpen = openId === `t${t.num}`;
                const delivered = t.status === DELIVERED;
                return (
                  <section key={t.num} className={`acc-item ${isOpen ? "open" : ""}`}>
                    <div className="tender-row">
                      <div className="tender-code">
                        <button type="button" className="row-hit code" aria-expanded={isOpen} onClick={() => setOpenId(isOpen ? null : `t${t.num}`)}>{tenderName(t)}</button>
                        {t.code && <CopyButton text={t.code} />}
                        <Chevron />
                      </div>
                      <div className="tender-info">
                        <span>
                          {tenderAbout(t) && <small>{tenderAbout(t)}</small>}
                          <small>{tr(delivered ? DELIVERED : DELIVERING)}{t.closedInCash ? `, ${tr("эсептешилди")}` : ""}</small>
                        </span>
                        <span className={`sum ${t.closedInCash ? "quiet" : "blue"}`}>{fmt(share30)}</span>
                      </div>
                    </div>
                    {isOpen && (
                      <div className="acc-body">
                        <table className="tbl">
                          <tbody>
                            {t.company && <tr className="about"><td>{tr("Компания")}</td><td>{t.company}</td></tr>}
                            {t.goods && <tr className="about"><td>{tr("Товар")}</td><td>{t.goods}</td></tr>}
                            <tr><td>{tr("Уткан сумма")}</td><td>{fmt(t.won)}</td></tr>
                            <tr><td>{tr("Салык")} ({String(t.taxRate).replace(".", ",")}%)</td><td>−{fmt(tax)}</td></tr>
                            <tr><td>{tr("Салыктан кийин")}</td><td>{fmt(afterTax)}</td></tr>
                            <tr><td>{tr("Чыгым")}</td><td>−{fmt(t.expense)}</td></tr>
                            <tr className={`total ${profit < 0 ? "loss" : ""}`}><td>{profit < 0 ? tr("Зыян") : tr("Пайда")}</td><td>{fmt(Math.abs(profit))}</td></tr>
                            <tr className="mine"><td>{tr("Үлүшүңүз (30%)")}</td><td>{fmt(share30)}</td></tr>
                            <tr><td>{tr("Калганы (70%)")}</td><td>{fmt(rest70)}</td></tr>
                          </tbody>
                        </table>
                        {canEdit && (
                          <div className="acc-actions">
                            <button className="btn secondary" type="button" onClick={() => patchTender(t.num, { status: delivered ? DELIVERING : DELIVERED })}>
                              {delivered ? tr("Жеткириле элек") : tr("Жеткирилди")}
                            </button>
                            <button className="btn secondary" type="button" onClick={() => patchTender(t.num, { closedInCash: !t.closedInCash })}>
                              {t.closedInCash ? tr("Үлүштү кайра ачуу") : tr("Үлүш эсептешилди")}
                            </button>
                            <button className="btn secondary" type="button" onClick={() => open({ type: "tender", item: t })}>{tr("Өзгөртүү")}</button>
                            <button className="btn danger" type="button" onClick={() => askDeleteTender(t)}>{tr("Өчүрүү")}</button>
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                );
              })}
              {!tenders.length && <div className="empty">{tr("Тендер жок. Биринчи тендериңизди кошуңуз.")}</div>}
            </div>
            {tenders.length > 0 && <p className="foot-note">{tr("Эсептешилген үлүш карызга каршы кошулбайт.")}</p>}
          </>
        )}

        {!loading && tab === "debt" && (
          <>
            <div className="page-head">
              <h1>{tr("Карыз")}</h1>
              <p>{calc.debt === 0 ? tr("Карыз жок") : calc.cleared ? tr("Жалпы {sum}, ачык үлүш толук жабат", { sum: fmt(calc.debt) }) : tr("Жалпы {sum}, калганы {left}", { sum: fmt(calc.debt), left: fmt(calc.remainingDebt) })}</p>
            </div>
            <div className="group">
              {debts.map((d) => {
                const isOpen = openId === d.id;
                return (
                  <section key={d.id} className={`acc-item ${isOpen ? "open" : ""}`}>
                    <button className="row" type="button" aria-expanded={isOpen} onClick={() => setOpenId(isOpen ? null : d.id)}>
                      <span><b>{d.label}</b>{(d.date || d.isBase) && <small>{d.date || tr("Баштапкы")}</small>}</span>
                      <span className="sum">{fmt(d.amount)}</span>
                      <Chevron />
                    </button>
                    {isOpen && canEdit && (
                      <div className="acc-body">
                        <div className="acc-actions">
                          <button className="btn secondary" type="button" onClick={() => open({ type: "debt", item: d })}>{tr("Өзгөртүү")}</button>
                          <button className="btn danger" type="button" onClick={() => askDeleteDebt(d)}>{tr("Өчүрүү")}</button>
                        </div>
                      </div>
                    )}
                  </section>
                );
              })}
              {!debts.length && <div className="empty">{tr("Карыз жазылган эмес.")}</div>}
            </div>
          </>
        )}

        {!loading && tab === "profile" && (
          <>
            <div className="profile-head">
              <div className="avatar" aria-hidden="true">{name.charAt(0).toUpperCase()}</div>
              <div className="page-head">
                <h1>{name}</h1>
                <p>{user.email}</p>
              </div>
            </div>
            <div className="group">
              <table className="tbl">
                <tbody>
                  <tr><td>{tr("Тендерлер")}</td><td>{tenders.length}</td></tr>
                  <tr><td>{tr("Жалпы үлүш")}</td><td>{fmt(calc.totalShare)}</td></tr>
                  <tr><td>{tr("Ачык үлүш")}</td><td>{fmt(calc.openShare)}</td></tr>
                  <tr><td>{tr("Карыз")}</td><td>{fmt(calc.debt)}</td></tr>
                  <tr className={`total ${calc.left < 0 ? "loss" : ""}`}><td>{calc.left < 0 ? tr("Жетпей жатат") : tr("Таза калдык")}</td><td>{fmt(Math.abs(calc.left))}</td></tr>
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>

      <Dock items={nav} tab={tab} onSelect={goTo} onAdd={() => setDialOpen((v) => !v)} adding={dialOpen} canAdd={canEdit} />

      {sheet?.type === "tender" && <TenderSheet tender={sheet.item} tenders={tenders} onSave={saveTender} onClose={closeSheet} />}
      {sheet?.type === "debt" && <DebtSheet debt={sheet.item} onSave={saveDebt} onClose={closeSheet} />}
      {sheet?.type === "settings" && (
        <SettingsSheet
          canClear={canEdit && tenders.length + debts.length > 0}
          clearHint={tenders.length + debts.length ? tr("{t} тендер, {d} карыз", { t: tenders.length, d: debts.length }) : tr("Өчүрө турган жазуу жок")}
          onPassword={() => open({ type: "password" })}
          onClear={() => open({ type: "clear" })}
          onClose={closeSheet}
        />
      )}
      {sheet?.type === "password" && <PasswordSheet onClose={closeSheet} />}
      {sheet?.type === "clear" && (
        <ClearSheet
          text={tr("{t} тендер жана {d} карыз жазуусу биротоло өчөт. Аккаунтуңуз калат.", { t: tenders.length, d: debts.length })}
          onClear={() => { update({ tenders: [], debts: [] }); closeSheet(); }}
          onClose={closeSheet}
        />
      )}
      {sheet?.type === "confirm" && (
        <ConfirmSheet title={sheet.title} text={sheet.text} action={sheet.action} onClose={closeSheet} onConfirm={() => { sheet.run(); closeSheet(); }} />
      )}
    </div>
  );
}
