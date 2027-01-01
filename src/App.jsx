import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile
} from "firebase/auth";
import { auth } from "./firebase";
import { DELIVERED, DELIVERING, fmt, parseMoney, parsePercent, summarize } from "./calc";
import { useLedger } from "./useLedger";
import { AddIcon, BrandLogo, Chevron, MoreIcon, TabIcon } from "./icons";

const NAV_ITEMS = [
  { id: "overview", label: "Башкы" },
  { id: "tenders", label: "Тендерлер" },
  { id: "debt", label: "Карыз" },
  { id: "profile", label: "Профиль" }
];

const nowDateLabel = () => {
  try {
    return new Date().toLocaleString("ky-KG", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  } catch {
    return new Date().toISOString().slice(0, 16).replace("T", " ");
  }
};

function getAuthErrorMessage(code) {
  switch (code) {
    case "auth/invalid-email":
      return "Email дареги туура эмес жазылды.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Email же сырсөз туура эмес.";
    case "auth/email-already-in-use":
      return "Бул email менен аккаунт мурунтан эле бар.";
    case "auth/weak-password":
      return "Сырсөз кеминде 6 белгиден турушу керек.";
    case "auth/too-many-requests":
      return "Өтө көп аракет болду. Бир аздан кийин кайра кириңиз.";
    case "auth/network-request-failed":
      return "Интернет байланышын текшериңиз.";
    default:
      return "Кирүү ишке ашкан жок. Кайра аракет кылып көрүңүз.";
  }
}

function Sheet({ title, onClose, children }) {
  const ref = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const before = document.activeElement;
    const box = ref.current;
    (box.querySelector("input, select") || box.querySelector("button"))?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") close.current();
      if (e.key !== "Tab") return;
      const items = [...box.querySelectorAll("button, input, select")].filter((el) => !el.disabled);
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      before?.focus?.();
    };
  }, []);

  return (
    <div className="backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}

function MoneyField({ id, label, value, onChange, placeholder, required }) {
  const parsed = parseMoney(value);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="text" inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} required={required} />
      {value.trim() && (
        <span className={`field-hint ${Number.isNaN(parsed) ? "bad" : ""}`}>
          {Number.isNaN(parsed) ? "Сумманы цифра менен жазыңыз, мисалы 1350000" : fmt(parsed)}
        </span>
      )}
    </div>
  );
}

function TenderSheet({ tender, tenders, onSave, onClose }) {
  const [num, setNum] = useState(tender ? String(tender.num) : String(Math.max(0, ...tenders.map((t) => t.num)) + 1));
  const [tax, setTax] = useState(tender ? String(tender.taxRate).replace(".", ",") : "0,5");
  const [won, setWon] = useState(tender ? String(tender.won).replace(".", ",") : "");
  const [expense, setExpense] = useState(tender?.expense ? String(tender.expense).replace(".", ",") : "");
  const [status, setStatus] = useState(tender?.status === DELIVERED ? DELIVERED : DELIVERING);
  const [error, setError] = useState("");

  const submit = (e) => {
    e.preventDefault();
    const n = /^\d+$/.test(num.trim()) ? Number(num) : 0;
    const taxRate = parsePercent(tax || "0");
    const wonSum = parseMoney(won);
    const expenseSum = expense.trim() ? parseMoney(expense) : 0;
    if (!n) return setError("Тендердин номерин бүтүн сан менен жазыңыз.");
    if (n !== tender?.num && tenders.some((t) => t.num === n)) return setError(`${n}-тендер мурунтан эле бар. Башка номер жазыңыз.`);
    if (!(taxRate >= 0 && taxRate <= 100)) return setError("Салык 0дөн 100гө чейин болушу керек.");
    if (!(wonSum > 0)) return setError("Уткан сумманы текшериңиз.");
    if (Number.isNaN(expenseSum)) return setError("Чыгымды текшериңиз.");
    onSave({ ...tender, num: n, taxRate, won: wonSum, expense: expenseSum, status, closedInCash: tender?.closedInCash ?? false });
  };

  return (
    <Sheet title={tender ? `${tender.num}-тендерди өзгөртүү` : "Тендер кошуу"} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <div className="row-2">
          <div className="field">
            <label htmlFor="t-num">Номери</label>
            <input id="t-num" type="text" inputMode="numeric" value={num} onChange={(e) => setNum(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="t-tax">Салык, %</label>
            <input id="t-tax" type="text" inputMode="decimal" value={tax} onChange={(e) => setTax(e.target.value)} />
          </div>
        </div>
        <MoneyField id="t-won" label="Канчага уттуңуз" value={won} onChange={setWon} placeholder="1 350 000" required />
        <MoneyField id="t-exp" label="Чыгым" value={expense} onChange={setExpense} placeholder="0" />
        <div className="field">
          <label htmlFor="t-status">Абалы</label>
          <select id="t-status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value={DELIVERING}>{DELIVERING}</option>
            <option value={DELIVERED}>{DELIVERED}</option>
          </select>
        </div>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="sheet-actions">
          <button className="btn secondary" type="button" onClick={onClose}>Жабуу</button>
          <button className="btn primary" type="submit">Сактоо</button>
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
    if (!(sum > 0)) return setError("Карыздын суммасын текшериңиз.");
    if (!reason.trim()) return setError("Себебин же күнүн жазыңыз.");
    onSave({ amount: sum, label: reason.trim() });
  };

  return (
    <Sheet title={debt ? "Карызды өзгөртүү" : "Карыз кошуу"} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <MoneyField id="d-sum" label="Сумма" value={amount} onChange={setAmount} placeholder="20 000" required />
        <div className="field">
          <label htmlFor="d-why">Себеби же күнү</label>
          <input id="d-why" type="text" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Мисалы: 25-декабрь" required />
        </div>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="sheet-actions">
          <button className="btn secondary" type="button" onClick={onClose}>Жабуу</button>
          <button className="btn primary" type="submit">Сактоо</button>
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
        <button className="btn secondary" type="button" onClick={onClose}>Жок, калсын</button>
        <button className="btn danger" type="button" onClick={onConfirm}>{action}</button>
      </div>
    </Sheet>
  );
}

function AuthScreen({ onName }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") {
        await signInWithEmailAndPassword(auth, email.trim(), pass);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), pass);
        if (name.trim()) {
          onName(name.trim());
          await updateProfile(cred.user, { displayName: name.trim() });
        }
      }
    } catch (err) {
      setError(getAuthErrorMessage(err?.code));
    } finally {
      setBusy(false);
    }
  };

  const choose = (next) => {
    setMode(next);
    setError("");
  };

  return (
    <main className="auth-wrap">
      <div className="auth-card">
        <div className="auth-brand">
          <BrandLogo />
          <div>
            <h1 className="brand-name">ЭСЕП</h1>
            <div className="brand-tag">Тендер. Пайда. Көзөмөл.</div>
          </div>
        </div>
        <div className="auth-tabs">
          <button type="button" aria-pressed={mode === "login"} onClick={() => choose("login")}>Кирүү</button>
          <button type="button" aria-pressed={mode === "register"} onClick={() => choose("register")}>Катталуу</button>
        </div>
        <form onSubmit={submit} className="form">
          {mode === "register" && (
            <div className="field">
              <label htmlFor="a-name">Атыңыз</label>
              <input id="a-name" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
          )}
          <div className="field">
            <label htmlFor="a-email">Email</label>
            <input id="a-email" type="email" autoComplete="email" placeholder="example@mail.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="a-pass">Сырсөз</label>
            <input id="a-pass" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder="Кеминде 6 белги" value={pass} onChange={(e) => setPass(e.target.value)} required />
          </div>
          {error && <div className="form-error" role="alert">{error}</div>}
          <button className="btn primary full" type="submit" disabled={busy}>
            {busy ? "Күтө туруңуз..." : mode === "login" ? "Кирүү" : "Аккаунт түзүү"}
          </button>
        </form>
      </div>
    </main>
  );
}

function Notices({ ledger }) {
  const { load, save, conflict, reload, retrySave, dismissConflict } = ledger;
  return (
    <div className="notices" aria-live="polite">
      {load === "offline" && (
        <div className="notice">
          <span>Булуттагы эсеп ачылган жок. Акыркы көчүрмө көрүнүп турат, өзгөртүү үчүн интернет керек.</span>
          <button type="button" onClick={reload}>Кайра жүктөө</button>
        </div>
      )}
      {load === "local" && (
        <div className="notice"><span>Булутка сакталбай жатат: базада уруксат жок. Эсеп ушул түзмөктө гана турат.</span></div>
      )}
      {save === "waiting" && (
        <div className="notice"><span>Интернет жай же жок. Байланыш келгенде өзү сакталат.</span></div>
      )}
      {save === "error" && (
        <div className="notice bad">
          <span>Акыркы өзгөртүү булутка сакталган жок.</span>
          <button type="button" onClick={retrySave}>Кайра сактоо</button>
        </div>
      )}
      {conflict && (
        <div className="notice">
          <span>Башка түзмөктө жаңыраак эсеп бар экен, ошол ачылды. Бул түзмөктөгү сакталбай калган өзгөртүү кошулган жок.</span>
          <button type="button" onClick={dismissConflict}>Түшүндүм</button>
        </div>
      )}
    </div>
  );
}

function Balance({ calc }) {
  const top = Math.max(calc.openShare, calc.debt, 1);
  return (
    <section className="balance">
      <h1>{calc.left < 0 ? "Карызды жабууга жетпейт" : "Таза калдык"}</h1>
      <div className={`balance-sum ${calc.left < 0 ? "minus" : ""}`}>{fmt(Math.abs(calc.left))}</div>
      <dl className="scale">
        <div>
          <dt>Ачык үлүш</dt>
          <dd>{fmt(calc.openShare)}</dd>
          <span className="bar"><i className="share" style={{ width: `${(calc.openShare / top) * 100}%` }} /></span>
        </div>
        <div>
          <dt>Карыз</dt>
          <dd>{fmt(calc.debt)}</dd>
          <span className="bar"><i className="owed" style={{ width: `${(calc.debt / top) * 100}%` }} /></span>
        </div>
      </dl>
    </section>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [tab, setTab] = useState("overview");
  const [openId, setOpenId] = useState(null);
  const [menu, setMenu] = useState(null); // "more" | "add"
  const [sheet, setSheet] = useState(null);

  const ledger = useLedger(user?.uid);
  const { tenders, debts, update, canEdit } = ledger;
  const calc = useMemo(() => summarize(tenders, debts), [tenders, debts]);

  useEffect(() => onAuthStateChanged(auth, (next) => {
    setUser(next);
    setAuthLoading(false);
    if (!next) setNewName("");
  }), []);

  useEffect(() => {
    if (!menu) return undefined;
    const onKey = (e) => e.key === "Escape" && setMenu(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menu]);

  if (authLoading) return <div className="loading-screen">Жүктөлүүдө...</div>;
  if (!user) return <AuthScreen onName={setNewName} />;

  const open = (next) => {
    setMenu(null);
    setSheet(next);
  };
  const closeSheet = () => setSheet(null);
  const goTo = (id) => {
    setTab(id);
    setMenu(null);
    window.scrollTo(0, 0);
  };
  const add = () => {
    if (tab === "debt") open({ type: "debt" });
    else if (tab === "tenders") open({ type: "tender" });
    else setMenu(menu === "add" ? null : "add");
  };
  const logout = async () => {
    setMenu(null);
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
    title: `${t.num}-тендерди өчүрөсүзбү?`,
    text: "Анын үлүшү эсептен чыгат. Кайра калыбына келтирүүгө болбойт.",
    action: "Өчүрүү",
    run: () => update({ tenders: tenders.filter((x) => x.num !== t.num) })
  });
  const askDeleteDebt = (d) => open({
    type: "confirm",
    title: "Карызды өчүрөсүзбү?",
    text: `«${d.label}», ${fmt(d.amount)}. Кайра калыбына келтирүүгө болбойт.`,
    action: "Өчүрүү",
    run: () => update({ debts: debts.filter((x) => x.id !== d.id) })
  });
  const askClear = () => open({
    type: "confirm",
    title: "Бардык эсепти өчүрөсүзбү?",
    text: `${tenders.length} тендер жана ${debts.length} карыз жазуусу биротоло өчөт.`,
    action: "Баарын өчүрүү",
    run: () => update({ tenders: [], debts: [] })
  });

  const name = user.displayName || newName || user.email?.split("@")[0] || "Колдонуучу";
  const loading = ledger.load === "loading";
  const tabIndex = NAV_ITEMS.findIndex((n) => n.id === tab);
  const addItems = (
    <>
      <button className="pop-item" type="button" disabled={!canEdit} onClick={() => open({ type: "tender" })}>Тендер кошуу</button>
      <button className="pop-item" type="button" disabled={!canEdit} onClick={() => open({ type: "debt" })}>Карыз кошуу</button>
    </>
  );

  return (
    <div className="app-shell">
      <header className="top">
        <button className="nav-brand" type="button" onClick={() => goTo("overview")}>
          <BrandLogo />
          <span>
            <span className="brand-name">ЭСЕП</span>
            <span className="brand-tag">Тендер. Пайда. Көзөмөл.</span>
          </span>
        </button>
        <nav className="nav-center glass" aria-label="Негизги меню">
          {NAV_ITEMS.map((item) => (
            <button key={item.id} type="button" aria-current={tab === item.id ? "page" : undefined} onClick={() => goTo(item.id)}>{item.label}</button>
          ))}
        </nav>
        <div className="nav-right">
          <button type="button" className="btn primary nav-cta" disabled={!canEdit} onClick={() => open({ type: tab === "debt" ? "debt" : "tender" })}>
            {tab === "debt" ? "Карыз кошуу" : "Тендер кошуу"}
          </button>
          <button type="button" className="round glass" onClick={() => setMenu(menu === "more" ? null : "more")} aria-label="Кошумча меню" aria-expanded={menu === "more"}>
            <MoreIcon />
          </button>
        </div>
      </header>

      {menu && <div className="popover-backdrop" onClick={() => setMenu(null)} />}
      {menu === "more" && (
        <div className="nav-popover">
          {addItems}
          <hr />
          <button className="pop-item danger" type="button" disabled={!canEdit || !(tenders.length + debts.length)} onClick={askClear}>Бардык эсепти өчүрүү</button>
          <button className="pop-item" type="button" onClick={logout}>Аккаунттан чыгуу</button>
        </div>
      )}
      {menu === "add" && <div className="nav-popover from-bottom">{addItems}</div>}

      <main className="container">
        <Notices ledger={ledger} />
        {loading && <div className="empty">Эсебиңиз жүктөлүүдө...</div>}

        {!loading && tab === "overview" && (
          <>
            <Balance calc={calc} />
            <div className="two-col">
              <section>
                <h2 className="group-title">Акыркы тендерлер</h2>
                <div className="group">
                  {calc.list.slice(-3).reverse().map(({ t, share30 }) => (
                    <button className="row" type="button" key={t.num} onClick={() => { goTo("tenders"); setOpenId(`t${t.num}`); }}>
                      <span><b>{t.num}-тендер</b><small>{t.status || DELIVERING}</small></span>
                      <span className={`sum ${t.closedInCash ? "quiet" : "blue"}`}>{fmt(share30)}</span>
                    </button>
                  ))}
                  {!tenders.length && <div className="empty">Тендер жок. Биринчи тендериңизди кошуңуз.</div>}
                </div>
              </section>
              <section>
                <h2 className="group-title">Акыркы карыздар</h2>
                <div className="group">
                  {debts.slice(-3).reverse().map((d) => (
                    <button className="row" type="button" key={d.id} onClick={() => { goTo("debt"); setOpenId(d.id); }}>
                      <span><b>{d.label}</b>{d.date && <small>{d.date}</small>}</span>
                      <span className="sum">{fmt(d.amount)}</span>
                    </button>
                  ))}
                  {!debts.length && <div className="empty">Карыз жок.</div>}
                </div>
              </section>
            </div>
          </>
        )}

        {!loading && tab === "tenders" && (
          <>
            <div className="page-head">
              <h1>Тендерлер</h1>
              <p>{tenders.length} тендер, жалпы үлүш {fmt(calc.totalShare)}</p>
            </div>
            <div className="group">
              {calc.list.map(({ t, tax, afterTax, profit, share30, rest70 }) => {
                const isOpen = openId === `t${t.num}`;
                const delivered = t.status === DELIVERED;
                return (
                  <section key={t.num} className={`acc-item ${isOpen ? "open" : ""}`}>
                    <button className="row" type="button" aria-expanded={isOpen} onClick={() => setOpenId(isOpen ? null : `t${t.num}`)}>
                      <span><b>{t.num}-тендер</b><small>{delivered ? DELIVERED : DELIVERING}{t.closedInCash ? ", эсептешилди" : ""}</small></span>
                      <span className={`sum ${t.closedInCash ? "quiet" : "blue"}`}>{fmt(share30)}</span>
                      <Chevron />
                    </button>
                    {isOpen && (
                      <div className="acc-body">
                        <table className="tbl">
                          <tbody>
                            <tr><td>Уткан сумма</td><td>{fmt(t.won)}</td></tr>
                            <tr><td>Салык ({String(t.taxRate).replace(".", ",")}%)</td><td>−{fmt(tax)}</td></tr>
                            <tr><td>Салыктан кийин</td><td>{fmt(afterTax)}</td></tr>
                            <tr><td>Чыгым</td><td>−{fmt(t.expense)}</td></tr>
                            <tr className={`total ${profit < 0 ? "loss" : ""}`}><td>{profit < 0 ? "Зыян" : "Пайда"}</td><td>{fmt(Math.abs(profit))}</td></tr>
                            <tr className="mine"><td>Үлүшүңүз (30%)</td><td>{fmt(share30)}</td></tr>
                            <tr><td>Калганы (70%)</td><td>{fmt(rest70)}</td></tr>
                          </tbody>
                        </table>
                        {canEdit && (
                          <div className="acc-actions">
                            <button className="btn secondary" type="button" onClick={() => patchTender(t.num, { status: delivered ? DELIVERING : DELIVERED })}>
                              {delivered ? "Жеткириле элек" : "Жеткирилди"}
                            </button>
                            <button className="btn secondary" type="button" onClick={() => patchTender(t.num, { closedInCash: !t.closedInCash })}>
                              {t.closedInCash ? "Үлүштү кайра ачуу" : "Үлүш эсептешилди"}
                            </button>
                            <button className="btn secondary" type="button" onClick={() => open({ type: "tender", item: t })}>Өзгөртүү</button>
                            <button className="btn danger" type="button" onClick={() => askDeleteTender(t)}>Өчүрүү</button>
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                );
              })}
              {!tenders.length && <div className="empty">Тендер жок. Биринчи тендериңизди кошуңуз.</div>}
            </div>
            {tenders.length > 0 && <p className="foot-note">Эсептешилген үлүш карызга каршы кошулбайт.</p>}
          </>
        )}

        {!loading && tab === "debt" && (
          <>
            <div className="page-head">
              <h1>Карыз</h1>
              <p>{calc.debt === 0 ? "Карыз жок" : calc.cleared ? `Жалпы ${fmt(calc.debt)}, ачык үлүш толук жабат` : `Жалпы ${fmt(calc.debt)}, калганы ${fmt(calc.remainingDebt)}`}</p>
            </div>
            <div className="group">
              {debts.map((d) => {
                const isOpen = openId === d.id;
                return (
                  <section key={d.id} className={`acc-item ${isOpen ? "open" : ""}`}>
                    <button className="row" type="button" aria-expanded={isOpen} onClick={() => setOpenId(isOpen ? null : d.id)}>
                      <span><b>{d.label}</b>{(d.date || d.isBase) && <small>{d.date || "Баштапкы"}</small>}</span>
                      <span className="sum">{fmt(d.amount)}</span>
                      <Chevron />
                    </button>
                    {isOpen && canEdit && (
                      <div className="acc-body">
                        <div className="acc-actions">
                          <button className="btn secondary" type="button" onClick={() => open({ type: "debt", item: d })}>Өзгөртүү</button>
                          <button className="btn danger" type="button" onClick={() => askDeleteDebt(d)}>Өчүрүү</button>
                        </div>
                      </div>
                    )}
                  </section>
                );
              })}
              {!debts.length && <div className="empty">Карыз жазылган эмес.</div>}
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
                  <tr><td>Тендерлер</td><td>{tenders.length}</td></tr>
                  <tr><td>Жалпы үлүш</td><td>{fmt(calc.totalShare)}</td></tr>
                  <tr><td>Ачык үлүш</td><td>{fmt(calc.openShare)}</td></tr>
                  <tr><td>Карыз</td><td>{fmt(calc.debt)}</td></tr>
                  <tr className={`total ${calc.left < 0 ? "loss" : ""}`}><td>{calc.left < 0 ? "Жетпей жатат" : "Таза калдык"}</td><td>{fmt(Math.abs(calc.left))}</td></tr>
                </tbody>
              </table>
            </div>
            <button className="btn danger full" type="button" onClick={logout}>Аккаунттан чыгуу</button>
          </>
        )}
      </main>

      <div className="dock">
        <nav className="dock-pill glass" aria-label="Мобилдик меню" style={{ "--i": tabIndex }}>
          <span className="dock-active" aria-hidden="true" />
          {NAV_ITEMS.map((item) => (
            <button key={item.id} type="button" aria-current={tab === item.id ? "page" : undefined} onClick={() => goTo(item.id)}>
              <TabIcon id={item.id} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <button type="button" className="dock-add glass" onClick={add} disabled={!canEdit} aria-label="Кошуу">
          <AddIcon />
        </button>
      </div>

      {sheet?.type === "tender" && <TenderSheet tender={sheet.item} tenders={tenders} onSave={saveTender} onClose={closeSheet} />}
      {sheet?.type === "debt" && <DebtSheet debt={sheet.item} onSave={saveDebt} onClose={closeSheet} />}
      {sheet?.type === "confirm" && (
        <ConfirmSheet title={sheet.title} text={sheet.text} action={sheet.action} onClose={closeSheet} onConfirm={() => { sheet.run(); closeSheet(); }} />
      )}
    </div>
  );
}
