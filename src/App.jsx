import React, { useEffect, useMemo, useState } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "./firebase";

const NAV_ITEMS = [
  { id: "overview", label: "Башкы" },
  { id: "tenders", label: "Тендерлер" },
  { id: "debt", label: "Карыз" },
  { id: "profile", label: "Профиль" }
];

const SEED_DATA = {
  tenders: [
    { num: 1, won: 1350000, taxRate: 0.5, expense: 937150, status: "Жеткирилди", closedInCash: true },
    { num: 2, won: 460000, taxRate: 0.5, expense: 333460, status: "Жеткирилди", closedInCash: true },
    { num: 3, won: 1584000, taxRate: 0.5, expense: 1299995, status: "Жеткирилүүдө", closedInCash: false }
  ],
  debts: [
    { id: "d1", label: "Баштапкы карыз (1 жана 2 тендерден)", date: "", amount: 38398, isBase: true },
    { id: "d2", label: "19-декабрь", date: "", amount: 20000, isBase: false },
    { id: "d3", label: "21-декабрь (3 айлык обед)", date: "", amount: 20000, isBase: false },
    { id: "d4", label: "24-декабрь", date: "", amount: 1000, isBase: false }
  ]
};

const fmt = (n) =>
  `${Number(n || 0).toLocaleString("ru-RU", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} сом`;

const parseNum = (val, fallback = 0) => {
  if (typeof val === "number") return Number.isFinite(val) ? val : fallback;
  const cleaned = String(val ?? "").replace(/\s+/g, "").replace(",", ".").trim();
  if (!cleaned) return fallback;
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : fallback;
};

const nowDateLabel = () => {
  try {
    return new Date().toLocaleString("ky-KG", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return new Date().toISOString().slice(0, 16).replace("T", " ");
  }
};

function calcTender(t) {
  const won = parseNum(t.won, 0);
  const taxRate = parseNum(t.taxRate, 0);
  const expense = parseNum(t.expense, 0);
  const tax = +(won * (taxRate / 100)).toFixed(2);
  const afterTax = +(won - tax).toFixed(2);
  const profit = +(afterTax - expense).toFixed(2);
  const share30 = +(Math.max(0, profit) * 0.3).toFixed(2);
  const rest70 = +(Math.max(0, profit) * 0.7).toFixed(2);
  return { tax, afterTax, profit, share30, rest70 };
}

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
    case "auth/network-request-failed":
      return "Интернет байланышын текшериңиз.";
    default:
      return "Ката кетти. Кайра аракет кылып көрүңүз.";
  }
}

function BrandLogo() {
  return (
    <svg width="38" height="38" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path d="M20 5L34 12.5L20 20L6 12.5L20 5Z" fill="url(#g1)" />
      <path d="M6 19.5L20 27L34 19.5L29.5 17L20 22L10.5 17L6 19.5Z" fill="url(#g2)" />
      <path d="M6 26.5L20 34L34 26.5L29.5 24L20 29L10.5 24L6 26.5Z" fill="#4338ca" />
      <defs>
        <linearGradient id="g1" x1="6" y1="5" x2="34" y2="20" gradientUnits="userSpaceOnUse">
          <stop stopColor="#a78bfa" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
        <linearGradient id="g2" x1="6" y1="17" x2="34" y2="27" gradientUnits="userSpaceOnUse">
          <stop stopColor="#818cf8" />
          <stop offset="1" stopColor="#6366f1" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function TabIcon({ id }) {
  if (id === "overview") {
    return (
      <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V21h14V9.5" />
      </svg>
    );
  }
  if (id === "tenders") {
    return (
      <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6" />
      </svg>
    );
  }
  if (id === "debt") {
    return (
      <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <line x1="2" y1="10" x2="22" y2="10" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20a8 8 0 0 1 16 0" />
    </svg>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [authMode, setAuthMode] = useState("login");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPass, setAuthPass] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  const [tab, setTab] = useState("overview");
  const [tenders, setTenders] = useState(SEED_DATA.tenders);
  const [debts, setDebts] = useState(SEED_DATA.debts);
  const [openTenderNum, setOpenTenderNum] = useState(null);
  const [openDebtId, setOpenDebtId] = useState(null);
  const [popoverOpen, setPopoverOpen] = useState(false);

  const [tenderModalOpen, setTenderModalOpen] = useState(false);
  const [tNum, setTNum] = useState("");
  const [tTax, setTTax] = useState("0,5");
  const [tWon, setTWon] = useState("");
  const [tExpense, setTExpense] = useState("");
  const [tStatus, setTStatus] = useState("Жеткирилүүдө");

  const [debtModalOpen, setDebtModalOpen] = useState(false);
  const [editingDebtId, setEditingDebtId] = useState(null);
  const [dAmount, setDAmount] = useState("");
  const [dReason, setDReason] = useState("");

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const localKey = `esep_user_${currentUser.uid}`;
        try {
          const snap = await getDoc(doc(db, "users", currentUser.uid));
          if (snap.exists()) {
            const data = snap.data();
            setTenders(Array.isArray(data.tenders) ? data.tenders : SEED_DATA.tenders);
            setDebts(Array.isArray(data.debts) ? data.debts : SEED_DATA.debts);
          } else {
            const raw = localStorage.getItem(localKey);
            if (raw) {
              const parsed = JSON.parse(raw);
              setTenders(Array.isArray(parsed.tenders) ? parsed.tenders : SEED_DATA.tenders);
              setDebts(Array.isArray(parsed.debts) ? parsed.debts : SEED_DATA.debts);
            } else {
              setTenders(SEED_DATA.tenders);
              setDebts(SEED_DATA.debts);
            }
          }
        } catch {
          const raw = localStorage.getItem(localKey);
          if (raw) {
            try {
              const parsed = JSON.parse(raw);
              setTenders(Array.isArray(parsed.tenders) ? parsed.tenders : SEED_DATA.tenders);
              setDebts(Array.isArray(parsed.debts) ? parsed.debts : SEED_DATA.debts);
            } catch {}
          }
        }
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  const persistData = async (nextTenders, nextDebts) => {
    if (!user) return;
    const localKey = `esep_user_${user.uid}`;
    try {
      localStorage.setItem(localKey, JSON.stringify({ tenders: nextTenders, debts: nextDebts }));
    } catch {}
    try {
      await setDoc(
        doc(db, "users", user.uid),
        { tenders: nextTenders, debts: nextDebts, updatedAt: new Date().toISOString() },
        { merge: true }
      );
    } catch {}
  };

  const calc = useMemo(() => {
    const sorted = [...tenders].sort((a, b) => a.num - b.num);
    const list = sorted.map((t) => ({ t, ...calcTender(t) }));
    const totalShare30 = +list.reduce((s, x) => s + x.share30, 0).toFixed(2);
    const activeShare30 = +list
      .filter((x) => !x.t.closedInCash)
      .reduce((s, x) => s + x.share30, 0)
      .toFixed(2);

    const rawDebt = +debts.reduce((s, d) => s + parseNum(d.amount, 0), 0).toFixed(2);
    const isDebtCleared = activeShare30 >= rawDebt && rawDebt > 0;
    const remainingDebt = +Math.max(0, rawDebt - activeShare30).toFixed(2);
    const leftCash = +(activeShare30 - rawDebt).toFixed(2);

    return { list, totalShare30, activeShare30, rawDebt, remainingDebt, isDebtCleared, leftCash };
  }, [tenders, debts]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    setAuthBusy(true);
    try {
      if (authMode === "login") {
        await signInWithEmailAndPassword(auth, authEmail.trim(), authPass);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, authEmail.trim(), authPass);
        if (authName.trim()) {
          await updateProfile(cred.user, { displayName: authName.trim() });
          setUser({ ...cred.user, displayName: authName.trim() });
        }
      }
      setAuthPass("");
    } catch (err) {
      setAuthError(getAuthErrorMessage(err?.code));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    setPopoverOpen(false);
    await signOut(auth);
    setTab("overview");
  };

  const openTenderModal = (t = null) => {
    setPopoverOpen(false);
    setTNum(t ? String(t.num) : "");
    setTTax(t ? String(t.taxRate).replace(".", ",") : "0,5");
    setTWon(t ? String(t.won) : "");
    setTExpense(t && Number(t.expense) ? String(t.expense) : "");
    setTStatus(t?.status === "Жеткирилди" ? "Жеткирилди" : "Жеткирилүүдө");
    setTenderModalOpen(true);
  };

  const saveTender = (e) => {
    e.preventDefault();
    const num = parseInt(parseNum(tNum, 0), 10);
    if (!num) return;
    const existing = tenders.find((x) => x.num === num);
    const rec = {
      num,
      taxRate: parseNum(tTax, 0),
      won: parseNum(tWon, 0),
      expense: parseNum(tExpense, 0),
      status: tStatus,
      closedInCash: existing ? existing.closedInCash : false
    };
    const next = existing
      ? tenders.map((x) => (x.num === num ? rec : x))
      : [...tenders, rec];
    setTenders(next);
    persistData(next, debts);
    setTenderModalOpen(false);
  };

  const toggleTenderDelivery = (num) => {
    const next = tenders.map((t) =>
      t.num === num ? { ...t, status: t.status === "Жеткирилди" ? "Жеткирилүүдө" : "Жеткирилди" } : t
    );
    setTenders(next);
    persistData(next, debts);
  };

  const deleteTender = (num) => {
    const next = tenders.filter((x) => x.num !== num);
    if (openTenderNum === num) setOpenTenderNum(null);
    setTenders(next);
    persistData(next, debts);
  };

  const openDebtModal = (d = null) => {
    setPopoverOpen(false);
    setEditingDebtId(d ? d.id : null);
    setDAmount(d ? String(d.amount) : "");
    setDReason(d ? d.label : "");
    setDebtModalOpen(true);
  };

  const saveDebt = (e) => {
    e.preventDefault();
    const amount = parseNum(dAmount, 0);
    const reason = dReason.trim();
    if (!amount || amount <= 0 || !reason) return;

    let next;
    if (editingDebtId) {
      next = debts.map((d) =>
        d.id === editingDebtId ? { ...d, amount, label: reason } : d
      );
    } else {
      next = [
        ...debts,
        { id: `d_${Date.now()}`, label: reason, date: nowDateLabel(), amount, isBase: false }
      ];
    }
    setDebts(next);
    persistData(tenders, next);
    setEditingDebtId(null);
    setDebtModalOpen(false);
  };

  const deleteDebt = (id) => {
    const next = debts.filter((x) => x.id !== id);
    if (openDebtId === id) setOpenDebtId(null);
    if (editingDebtId === id) setEditingDebtId(null);
    setDebts(next);
    persistData(tenders, next);
  };

  const handleReset = () => {
    setPopoverOpen(false);
    setTenders(SEED_DATA.tenders);
    setDebts(SEED_DATA.debts);
    persistData(SEED_DATA.tenders, SEED_DATA.debts);
  };

  if (authLoading) {
    return <div className="loading-screen">Жүктөлүүдө...</div>;
  }

  if (!user) {
    return (
      <div className="auth-wrap">
        <div className="auth-card">
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
            <BrandLogo />
            <div>
              <div className="brand-name">ЭСЕП</div>
              <div className="brand-tag">Тендер. Пайда. Көзөмөл.</div>
            </div>
          </div>

          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${authMode === "login" ? "active" : ""}`}
              onClick={() => { setAuthMode("login"); setAuthError(""); }}
            >
              Кирүү
            </button>
            <button
              type="button"
              className={`auth-tab ${authMode === "register" ? "active" : ""}`}
              onClick={() => { setAuthMode("register"); setAuthError(""); }}
            >
              Катталуу
            </button>
          </div>

          {authError && <div className="auth-error">{authError}</div>}

          <form onSubmit={handleAuthSubmit} style={{ display: "grid", gap: 12 }}>
            {authMode === "register" && (
              <div className="field">
                <label>Атыңыз</label>
                <input type="text" placeholder="Аты-жөнүңүз" value={authName} onChange={(e) => setAuthName(e.target.value)} required />
              </div>
            )}
            <div className="field">
              <label>Email</label>
              <input type="email" placeholder="example@mail.com" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} required />
            </div>
            <div className="field">
              <label>Сырсөз</label>
              <input type="password" placeholder="Кеминде 6 белги" value={authPass} onChange={(e) => setAuthPass(e.target.value)} required />
            </div>
            <button className="btn primary full" type="submit" disabled={authBusy}>
              {authBusy ? "Күтө туруңуз..." : authMode === "login" ? "Кирүү" : "Аккаунт түзүү"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const ratio = calc.rawDebt > 0 ? Math.min(100, Math.round((calc.activeShare30 / calc.rawDebt) * 100)) : 100;
  const lastTender = calc.list[calc.list.length - 1];
  const lastDebt = debts[debts.length - 1];
  const displayName = user.displayName || user.email?.split("@")[0] || "Колдонуучу";
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="app-shell">
      {/* Header matching the uploaded reference image */}
      <div className="esep-nav-wrap">
        <header className="esep-nav">
          {/* Sweeping lavender curve */}
          <svg className="nav-ribbon" viewBox="0 0 320 90" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 90 L165 90 C225 90, 240 0, 295 0 L248 0 C198 0, 185 90, 125 90 Z" fill="#dcd6fe" />
          </svg>

          <button className="nav-brand" type="button" onClick={() => setTab("overview")}>
            <span className="brand-icon">
              <BrandLogo />
            </span>
            <span className="brand-text">
              <span className="brand-name">ЭСЕП</span>
              <span className="brand-tag">Тендер. Пайда. Көзөмөл.</span>
            </span>
          </button>

          {/* Desktop Centered Pill Navigation */}
          <nav className="nav-center" aria-label="Негизги меню">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`nav-link ${tab === item.id ? "active" : ""}`}
                onClick={() => setTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right CTA + 9-dot menu */}
          <div className="nav-right">
            <button
              type="button"
              className="nav-cta"
              onClick={() => (tab === "debt" ? openDebtModal() : openTenderModal())}
            >
              <span>{tab === "debt" ? "Карыз кошуу" : "Кошуу"}</span>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14" />
                <path d="m13 6 6 6-6 6" />
              </svg>
            </button>

            <button
              type="button"
              className="nav-grid-btn"
              onClick={() => setPopoverOpen((v) => !v)}
              aria-label="Кошумча меню"
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                <circle cx="5" cy="5" r="2" />
                <circle cx="12" cy="5" r="2" />
                <circle cx="19" cy="5" r="2" />
                <circle cx="5" cy="12" r="2" />
                <circle cx="12" cy="12" r="2" />
                <circle cx="19" cy="12" r="2" />
                <circle cx="5" cy="19" r="2" />
                <circle cx="12" cy="19" r="2" />
                <circle cx="19" cy="19" r="2" />
              </svg>
            </button>
          </div>
        </header>
      </div>

      {/* Quick Popover Menu (9-dots) */}
      {popoverOpen && (
        <>
          <div className="popover-backdrop" onClick={() => setPopoverOpen(false)} />
          <div className="nav-popover">
            <button className="pop-item" type="button" onClick={() => openTenderModal()}>
              <span>+ Тендер кошуу</span>
            </button>
            <button className="pop-item" type="button" onClick={() => openDebtModal()}>
              <span>+ Карыз кошуу</span>
            </button>
            <div className="pop-divider" />
            <button className="pop-item" type="button" onClick={handleReset}>
              <span>Баштапкы абалга кайтаруу</span>
            </button>
            <button className="pop-item danger" type="button" onClick={handleLogout}>
              <span>Аккаунттан чыгуу</span>
            </button>
          </div>
        </>
      )}

      {/* Main Content */}
      <main className="container">
        {tab === "overview" && (
          <>
            <section className="kpi-grid">
              <div className="kpi-card hero-kpi">
                <div className="kpi-label">Таза калдык</div>
                <div className="kpi-val">{fmt(calc.leftCash)}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Жалпы үлүш</div>
                <div className="kpi-val" style={{ color: "var(--indigo)" }}>{fmt(calc.totalShare30)}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Карыз</div>
                <div className="kpi-val" style={{ color: calc.isDebtCleared ? "var(--green)" : "var(--red)" }}>
                  {calc.isDebtCleared ? "Жабылды" : fmt(calc.remainingDebt)}
                </div>
              </div>
            </section>

            <section className="two-col">
              <div className="card">
                <div className="card-head">
                  <span className="card-title">{calc.isDebtCleared ? "Карыз толук жабылды" : "Карызды жабуу прогресси"}</span>
                  <span className="badge">{calc.isDebtCleared ? "100%" : `${ratio}%`}</span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${calc.isDebtCleared ? 100 : ratio}%` }} />
                </div>
                <div className="progress-foot">
                  <span>Мурунку карыз: {fmt(calc.rawDebt)}</span>
                  <span>Ачык үлүш: {fmt(calc.activeShare30)}</span>
                </div>
              </div>

              <div className="card">
                <div className="card-head">
                  <span className="card-title">Акыркы кыймылдар</span>
                </div>
                <div className="list">
                  {lastTender && (
                    <div className="list-row">
                      <div>
                        <div className="list-title">{lastTender.t.num}-Тендер</div>
                        <div className="list-sub">{lastTender.t.status || "Жеткирилүүдө"}</div>
                      </div>
                      <div className="list-val indigo">{fmt(lastTender.share30)}</div>
                    </div>
                  )}
                  {lastDebt && (
                    <div className="list-row">
                      <div>
                        <div className="list-title">{lastDebt.label}</div>
                        <div className="list-sub">{lastDebt.date || "Карыз"}</div>
                      </div>
                      <div className="list-val red">+{fmt(lastDebt.amount)}</div>
                    </div>
                  )}
                </div>
              </div>
            </section>
          </>
        )}

        {tab === "tenders" && (
          <>
            <div className="section-bar">
              <div>
                <div style={{ fontWeight: 800, fontSize: 15 }}>Бардыгы: {calc.list.length} тендер</div>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>Жалпы үлүш: {fmt(calc.totalShare30)}</div>
              </div>
              <button className="btn primary" type="button" onClick={() => openTenderModal()}>
                + Тендер
              </button>
            </div>

            {calc.list.length ? (
              calc.list.map(({ t, tax, afterTax, profit, share30, rest70 }) => {
                const isOpen = openTenderNum === t.num;
                const isDelivered = t.status === "Жеткирилди";
                return (
                  <section key={t.num} className={`acc-item ${isOpen ? "open" : ""}`}>
                    <button className="acc-head" type="button" onClick={() => setOpenTenderNum(isOpen ? null : t.num)}>
                      <div>
                        <div className="acc-title">{t.num}-Тендер</div>
                        <div className="acc-sub">{isDelivered ? "Жеткирилди" : "Жеткирилүүдө"}</div>
                      </div>
                      <div className="acc-right">
                        <span className={`badge ${t.closedInCash ? "muted" : ""}`}>{fmt(share30)}</span>
                        <svg className="acc-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                          <path d="m6 9 6 6 6-6" />
                        </svg>
                      </div>
                    </button>
                    <div className="acc-body">
                      <table className="tbl">
                        <tbody>
                          <tr><td>Сумма</td><td>{fmt(t.won)}</td></tr>
                          <tr><td>Салык ({t.taxRate}%)</td><td>-{fmt(tax)}</td></tr>
                          <tr><td>Салыктан кийин</td><td>{fmt(afterTax)}</td></tr>
                          <tr><td>Expense</td><td>-{fmt(t.expense)}</td></tr>
                          <tr className="hl-green"><td>Пайда</td><td>{fmt(profit)}</td></tr>
                          <tr><td>Үлүш (30%)</td><td>{fmt(share30)}</td></tr>
                          <tr><td>Калганы (70%)</td><td>{fmt(rest70)}</td></tr>
                        </tbody>
                      </table>
                      <div className="acc-actions">
                        <button className="btn secondary" type="button" onClick={() => toggleTenderDelivery(t.num)}>
                          {isDelivered ? "Жеткирилүүдө" : "Жеткирилди"}
                        </button>
                        <button className="btn primary" type="button" onClick={() => openTenderModal(t)}>
                          Өзгөртүү
                        </button>
                        <button className="btn danger" type="button" onClick={() => deleteTender(t.num)}>
                          Өчүрүү
                        </button>
                      </div>
                    </div>
                  </section>
                );
              })
            ) : (
              <div className="card" style={{ textAlign: "center", color: "var(--muted)" }}>Тендерлер жок</div>
            )}
          </>
        )}

        {tab === "debt" && (
          <>
            <div className="section-bar">
              <div>
                <div style={{ fontWeight: 800, fontSize: 15 }}>
                  {calc.isDebtCleared ? "Карыз жабылды" : `Калган карыз: ${fmt(calc.remainingDebt)}`}
                </div>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>Баштапкы сумма: {fmt(calc.rawDebt)}</div>
              </div>
              <button className="btn primary" type="button" onClick={() => openDebtModal()}>
                + Карыз
              </button>
            </div>

            {debts.length ? (
              debts.map((d) => {
                const isOpen = openDebtId === d.id;
                return (
                  <section key={d.id} className={`acc-item ${isOpen ? "open" : ""}`}>
                    <button className="acc-head" type="button" onClick={() => setOpenDebtId(isOpen ? null : d.id)}>
                      <div>
                        <div className="acc-title">{d.label}</div>
                        <div className="acc-sub">{d.date || (d.isBase ? "Баштапкы" : "Карыз")}</div>
                      </div>
                      <div className="acc-right">
                        <span className="badge red">{d.isBase ? fmt(d.amount) : `+${fmt(d.amount)}`}</span>
                        <svg className="acc-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                          <path d="m6 9 6 6 6-6" />
                        </svg>
                      </div>
                    </button>
                    <div className="acc-body">
                      <table className="tbl">
                        <tbody>
                          <tr><td>Сумма</td><td>{fmt(d.amount)}</td></tr>
                          {d.date && <tr><td>Убакыт</td><td>{d.date}</td></tr>}
                        </tbody>
                      </table>
                      <div className="acc-actions">
                        <button className="btn primary" type="button" onClick={() => openDebtModal(d)}>
                          Өзгөртүү
                        </button>
                        <button className="btn danger" type="button" onClick={() => deleteDebt(d.id)}>
                          Өчүрүү
                        </button>
                      </div>
                    </div>
                  </section>
                );
              })
            ) : (
              <div className="card" style={{ textAlign: "center", color: "var(--muted)" }}>Карыз жок</div>
            )}
          </>
        )}

        {tab === "profile" && (
          <>
            <div className="profile-head">
              <div className="avatar">{initial}</div>
              <div>
                <div style={{ fontWeight: 800, fontSize: 17 }}>{displayName}</div>
                <div style={{ fontSize: 13, color: "var(--muted)" }}>{user.email}</div>
              </div>
            </div>

            <div className="acc-item open">
              <table className="tbl">
                <tbody>
                  <tr><td>Тендерлер</td><td>{tenders.length}</td></tr>
                  <tr><td>Жалпы үлүш</td><td>{fmt(calc.totalShare30)}</td></tr>
                  <tr><td>Ачык үлүш</td><td>{fmt(calc.activeShare30)}</td></tr>
                  <tr className="hl-red"><td>Мурунку карыз</td><td>{fmt(calc.rawDebt)}</td></tr>
                  <tr><td>Абал</td><td>{calc.isDebtCleared ? "Карыз жабылды" : fmt(calc.remainingDebt)}</td></tr>
                  <tr className="hl-green"><td>Таза калдык</td><td>{fmt(calc.leftCash)}</td></tr>
                </tbody>
              </table>
              <div className="acc-actions">
                <button className="btn danger full" type="button" onClick={handleLogout}>
                  Аккаунттан чыгуу
                </button>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Mobile Bottom Pill Navigation */}
      <nav className="mobile-bottom" aria-label="Мобилдик меню">
        <div className="mobile-pill">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`m-tab ${tab === item.id ? "active" : ""}`}
              onClick={() => setTab(item.id)}
            >
              <TabIcon id={item.id} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Tender Modal */}
      {tenderModalOpen && (
        <div className="backdrop" onPointerDown={(e) => { if (e.target === e.currentTarget) setTenderModalOpen(false); }}>
          <div className="sheet">
            <div className="sheet-head">
              <h2>Тендер</h2>
              <button className="btn secondary" type="button" onClick={() => setTenderModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={saveTender} style={{ display: "grid", gap: 12 }}>
              <div className="row-2">
                <div className="field">
                  <label>Номер тендер</label>
                  <input type="text" inputMode="numeric" value={tNum} onChange={(e) => setTNum(e.target.value)} placeholder="1" required />
                </div>
                <div className="field">
                  <label>Салык %</label>
                  <input type="text" inputMode="decimal" value={tTax} onChange={(e) => setTTax(e.target.value)} placeholder="0,5" />
                </div>
              </div>
              <div className="field">
                <label>Канчага уттум (сом)</label>
                <input type="text" inputMode="decimal" value={tWon} onChange={(e) => setTWon(e.target.value)} placeholder="1350000" required />
              </div>
              <div className="field">
                <label>Expense (сом)</label>
                <input type="text" inputMode="decimal" value={tExpense} onChange={(e) => setTExpense(e.target.value)} placeholder="0" />
              </div>
              <div className="field">
                <label>Статус</label>
                <select value={tStatus} onChange={(e) => setTStatus(e.target.value)}>
                  <option value="Жеткирилүүдө">Жеткирилүүдө</option>
                  <option value="Жеткирилди">Жеткирилди</option>
                </select>
              </div>
              <div className="sheet-actions">
                <button className="btn secondary" type="button" onClick={() => setTenderModalOpen(false)}>Жабуу</button>
                <button className="btn primary" type="submit">Сактоо</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Debt Modal */}
      {debtModalOpen && (
        <div className="backdrop" onPointerDown={(e) => { if (e.target === e.currentTarget) { setDebtModalOpen(false); setEditingDebtId(null); } }}>
          <div className="sheet">
            <div className="sheet-head">
              <h2>{editingDebtId ? "Карызды өзгөртүү" : "Карыз кошуу"}</h2>
              <button className="btn secondary" type="button" onClick={() => { setDebtModalOpen(false); setEditingDebtId(null); }}>✕</button>
            </div>
            <form onSubmit={saveDebt} style={{ display: "grid", gap: 12 }}>
              <div className="field">
                <label>Сумма (сом)</label>
                <input type="text" inputMode="decimal" value={dAmount} onChange={(e) => setDAmount(e.target.value)} placeholder="20000" required />
              </div>
              <div className="field">
                <label>Себеби / күнү</label>
                <input type="text" value={dReason} onChange={(e) => setDReason(e.target.value)} placeholder="Мисалы: 25-декабрь" required />
              </div>
              <div className="sheet-actions">
                <button className="btn secondary" type="button" onClick={() => { setDebtModalOpen(false); setEditingDebtId(null); }}>Жабуу</button>
                <button className="btn primary" type="submit">Сактоо</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
