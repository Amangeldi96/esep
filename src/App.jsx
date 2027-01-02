import React, { useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "./firebase";
import { FAILED, fmt, isFailed, isWaiting, restored, sumOf, summarize, summarizeAll, toneOf, TONES, withStatus } from "./calc";
import { useLedger } from "./useLedger";
import { useUploads } from "./useUploads";
import { LockOff, LockScreen, LockSetup } from "./LockScreen";
import { AWAY_MS, dropLock, markSeen, readLock, seenLately } from "./lock";
import { removeFiles } from "./removeFiles";
import { byChange, isAdminEmail, ledgerOf, userRow } from "./admin";
import { AdminGate, nameOf, PeopleList } from "./AdminPage";
import { useEveryone } from "./useEveryone";
import { saveShared } from "./shared";
import { useGiven } from "./given";
import { Dock } from "./Dock";
import { AuthScreen } from "./AuthScreen";
import { besideMenu, ClearSheet, PasswordSheet, SettingsSheet } from "./Settings";
import { reduced } from "./motion";
import { AllTenders, TenderCard, TenderCounts, TenderList } from "./TenderCard";
import { Documents } from "./Documents";
import { GuaranteeSheet, TenderPage } from "./TenderPage";
import { dayBadge, dayText, debtDay, debtsByDay } from "./dates";
import { DebtSheet, TenderSheet, tenderAbout, tenderName } from "./records";
import { folderNames, inFolder, isSeparate, removeFolder, renameFolder, setSeparate } from "./folderList";
import { hasNewVersion, PullToRefresh } from "./Pull";
import { DebtTable } from "./DebtTable";
import { HomeTable } from "./HomeTable";
import { ApartProfit, FolderGrid, FolderSheet, PeopleGrid } from "./folders";
import { Sheet } from "./Sheet";
import { StatusSheet, useWide } from "./TenderTable";
import { BackIcon, BrandLogo, Chevron, ExitIcon, GearIcon, HeroMark, NoIcon, PencilIcon, TabIcon } from "./icons";
import { getLang, tr, useLang } from "./i18n";

const NAV_ITEMS = [
  { id: "overview", label: "Башкы" },
  { id: "tenders", label: "Тендерлер" },
  { id: "debt", label: "Карыз" },
  { id: "profile", label: "Профиль" }
];

const NOBODY = { tenders: [], debts: [], folders: [], separate: [] };

// Тандалган күнү; күнү жок эски жазууда мурда сакталган жазуусу.
const debtWhen = (d) => dayText(getLang(), debtDay(d)) || d.date || (d.isBase ? tr("Баштапкы") : "");

const removeProblem = (code) => {
  if (code === "given-failed") return tr("Сакталган жок. Интернетти текшерип, кайра аракет кылыңыз.");
  if (code === "files-net") return tr("Интернет жок, эч нерсе өчкөн жок.");
  if (code === "files-setup") return tr("Cloudinary ачкычы Vercel'ге коюла элек, эч нерсе өчкөн жок.");
  return tr("Файл Cloudinary'ден өчпөй койду. Бир аздан кийин кайра аракет кылыңыз.");
};

/** onConfirm бүткүчө терезе жабылбайт; ката болсо ушул жерде көрсөтүлөт. */
function ConfirmSheet({ title, text, action, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const confirm = async () => {
    setError("");
    setBusy(true);
    try {
      await onConfirm();
    } catch (e) {
      setError(removeProblem(e.message));
      setBusy(false);
    }
  };
  return (
    <Sheet title={title} onClose={() => !busy && onClose()}>
      <p className="confirm-text">{text}</p>
      {error && <div className="form-error confirm-error" role="alert">{error}</div>}
      <div className="sheet-actions">
        <button className="btn secondary" type="button" disabled={busy} onClick={onClose}>{tr("Жок, калсын")}</button>
        <button className="btn danger" type="button" disabled={busy} onClick={confirm}>{busy ? tr("Күтө туруңуз...") : action}</button>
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

function Notices({ ledger, stale, unshared }) {
  const { load, save, conflict, reload, retrySave, dismissConflict } = ledger;
  return (
    <div className="notices" aria-live="polite">
      {unshared && load === "ready" && <div className="notice bad"><span>{tr("Эсебиңиз админге жеткен жок, кайра аракет кылып жатабыз. Ката: {code}", { code: unshared })}</span></div>}
      {stale && load === "ready" && <div className="notice"><span>{tr("Жаңырган жок. Интернетти текшериңиз.")}</span></div>}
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

/** Саптын башындагы календарь белгиси; күнү жок эски жазууда сүрөтчө турат. */
function DayMark({ day, icon }) {
  const badge = dayBadge(getLang(), day);
  return <i className="mark day" aria-hidden="true">{badge ? <><b>{badge.d}</b>{badge.m}</> : <TabIcon id={icon} />}</i>;
}

const ListHead = ({ title, onAll }) => (
  <div className="list-head">
    <h2 className="group-title">{title}</h2>
    {onAll && <button type="button" onClick={onAll} aria-label={`${tr("Баары")}: ${title}`}>{tr("Баары")}<Chevron /></button>}
  </div>
);

/** Барактын башы. name болсо (админ колдонуучуну ачканда) — анын аты жана артка баскычы. */
const PersonHead = ({ name, title, onBack, children }) => (name ? (
  <div className="folder-head">
    <button type="button" className="round glass" aria-label={tr("Артка")} onClick={onBack}><BackIcon /></button>
    <div className="page-head"><h1>{name}</h1><p>{title}: {children}</p></div>
  </div>
) : (
  <div className="page-head"><h1>{title}</h1><p>{children}</p></div>
));

/** Башкы эсеп: үлүштүн канчасы карызга кетет, канчасы калат. */
function Balance({ calc }) {
  const short = calc.left < 0;
  const owed = calc.totalShare > 0 ? Math.min(100, (calc.debt / calc.totalShare) * 100) : calc.debt > 0 ? 100 : 0;
  return (
    <section className={`hero ${short ? "short" : ""}`}>
      <HeroMark />
      <h1>{short ? tr("Карызды жабууга жетпейт") : tr("Таза калдык")}</h1>
      <div className="balance-sum">{fmt(Math.abs(calc.left))}</div>
      <div className="hero-bar" aria-hidden="true"><i style={{ width: `${owed}%` }} /></div>
      <div className="hero-legend">
        <span><small>{tr("Жалпы үлүш")}</small><b>{fmt(calc.totalShare)}</b></span>
        <span className="first"><small>{tr("Карыз")}</small><b>{fmt(calc.debt)}</b></span>
      </div>
    </section>
  );
}

export default function App() {
  const wide = useWide();
  useLang(); // тил алмашканда бүт экран кайра тартылат
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [tab, setTab] = useState("overview");
  const [openId, setOpenId] = useState(null);
  const [folder, setFolder] = useState(null); // null — папкалар, "" — папкасыз тендерлер
  const [onlyFailed, setOnlyFailed] = useState(false); // папкада ишке ашпагандары гана көрүнөт
  const [browsing, setBrowsing] = useState(false); // «Баары»: бардык тендер издөө менен
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState({}); // таблицанын чыпкасы: { company, month }
  const [docs, setDocs] = useState(null); // файлдары ачык турган тендердин num'у
  const listTop = useRef(0);
  const [homeTone, setHomeTone] = useState(null); // башкы бетте санакты басканда: done | going | waiting | failed
  const [dialOpen, setDialOpen] = useState(false);
  const [sheet, setSheet] = useState(null);

  const [stale, setStale] = useState(false); // акыркы тартып жаңыртуу ишке ашпай калды

  const [forgetting, setForgetting] = useState(false);
  const own = useLedger(user?.uid);
  const [admin, setAdmin] = useState(null); // null — азырынча белгисиз
  useEffect(() => {
    let alive = true;
    setAdmin(null);
    if (!user) return undefined; // кире электе «админ эмес» деп чечпейт, болбосо админге адегенде кадимки бет көрүнүп кетет
    isAdminEmail(user?.email).catch(() => false).then((yes) => alive && setAdmin(yes));
    return () => { alive = false; };
  }, [user]);
  // Админ: башкы бетте баарынын жыйындысы, «Тендерлер» менен «Карызда» ар бир колдонуучу өзүнчө.
  const everyone = useEveryone(user, admin === true);
  const [person, setPerson] = useState(null); // тандалган колдонуучунун uid'и
  const people = useMemo(() => byChange(everyone.docs.map((d) => userRow(d.id, d.data, d.given))), [everyone.docs]);
  const ledgers = useMemo(() => everyone.docs.map(ledgerOf), [everyone.docs]);
  const total = useMemo(() => summarizeAll(ledgers), [ledgers]);
  const whoOf = (id) => nameOf(people.find((p) => p.id === id) ?? {});
  // Башкалардын эсеби окулат гана: canEdit жок, update эч нерсе жазбайт. Админ карызды гана кошот, ал өзүнчө сакталат.
  const ledger = admin
    ? { ...(ledgers.find((l) => l.id === person) ?? NOBODY), load: everyone.status === "ready" ? "ready" : "loading", save: "idle", conflict: false, canEdit: false, update: () => {} }
    : own;
  const { tenders, debts, folders, separate, update, canEdit } = ledger;
  const changeFiles = (num, change) => own.update((now) => ({
    tenders: now.tenders.map((t) => (t.num === num ? { ...t, files: change(t.files ?? []) } : t))
  }));
  const ownUploads = useUploads(user?.uid, (num, file) => changeFiles(num, (files) => [...files, file]));
  const uploads = admin ? { ...ownUploads, jobs: [] } : ownUploads; // num'дар ар кимде кайталанат: өз файлдары бөтөндүкүндө көрүнбөсүн
  const overall = Boolean(admin) && person === null;
  const given = useGiven(user?.uid, admin === false);
  const shownDebts = useMemo(() => (admin ? debts : [...debts, ...given]), [admin, debts, given]); // өзүнүкү жана админ кошкондору
  const canGive = Boolean(admin) && person !== null && everyone.status === "ready";
  const canChange = (d) => (admin ? canGive : canEdit) && Boolean(d.given) === Boolean(admin);
  const single = useMemo(() => summarize(tenders, shownDebts, separate), [tenders, shownDebts, separate]);
  const calc = overall ? total : single;

  const names = useMemo(() => folderNames(folders, tenders), [folders, tenders]);

  const ownName = user?.displayName || newName;
  const [unshared, setUnshared] = useState(""); // көчүрмө админге жазылбай калса, катанын коду
  useEffect(() => {
    if (!user || admin !== false || own.load !== "ready" || own.save !== "idle") return undefined;
    // Бир аз күтөт: удаа-удаа өзгөртүүлөр бир эле жолу жазылсын.
    let later;
    let alive = true;
    const send = async (again) => {
      const failed = await saveShared(user, ownName, own);
      if (!alive) return;
      setUnshared(failed);
      if (failed) later = setTimeout(() => send(Math.min(again * 2, 600000)), again);
    };
    later = setTimeout(() => send(15000), 1200);
    return () => { alive = false; clearTimeout(later); };
  }, [user, admin, ownName, own.load, own.save, own.tenders, own.debts, own.folders, own.separate]);

  const [locked, setLocked] = useState(false);
  const [lockOn, setLockOn] = useState(false);
  const started = useRef(false);
  useEffect(() => onAuthStateChanged(auth, (next) => {
    const on = Boolean(next && readLock(next.uid));
    setLockOn(on);
    // Сырсөзүн жаңы эле жазып киргенден кайра код сурабайбыз.
    setLocked(on && !started.current && !seenLately());
    started.current = true;
    setUser(next);
    setAuthLoading(false);
    if (!next) setNewName("");
  }), []);

  useEffect(() => {
    if (!lockOn || locked) return undefined;
    let left = 0;
    const onChange = () => {
      if (document.visibilityState === "hidden") {
        left = Date.now();
        markSeen();
      } else if (left && Date.now() - left >= AWAY_MS) {
        setLocked(true);
      }
    };
    const onLeave = () => markSeen();
    document.addEventListener("visibilitychange", onChange);
    window.addEventListener("pagehide", onLeave);
    return () => {
      document.removeEventListener("visibilitychange", onChange);
      window.removeEventListener("pagehide", onLeave);
    };
  }, [lockOn, locked]);

  if (authLoading) return <div className="loading-screen">{tr("Жүктөлүүдө...")}</div>;
  if (!user) return <AuthScreen onName={setNewName} />;
  if (admin === null) return <div className="loading-screen">{tr("Жүктөлүүдө...")}</div>;

  const open = (next) => {
    setDialOpen(false);
    setSheet(next);
  };
  const closeSheet = () => setSheet(null);
  // Компьютерде жөндөөлөр капталга кайра кирип бүткөндө гана жоголот.
  const closeSettings = () => {
    if (!besideMenu() || reduced()) return closeSheet();
    setSheet({ type: "settings", closing: true });
    setTimeout(() => setSheet((now) => (now?.closing ? null : now)), 320);
  };
  const goTo = (id) => {
    setTab(id);
    setPerson(null);
    setFolder(null);
    setOnlyFailed(false);
    setHomeTone(null);
    setBrowsing(false);
    setQuery("");
    setFilter({});
    setDocs(null);
    setOpenId(null);
    setDialOpen(false);
    window.scrollTo(0, 0);
  };
  const logout = async () => {
    setDialOpen(false);
    await signOut(auth);
    goTo("overview");
    setOpenId(null);
  };

  const openFolder = (name) => {
    setFolder(name);
    setOnlyFailed(false);
    setOpenId(null);
    window.scrollTo(0, 0);
  };
  const openFromList = (t) => {
    setOpenId(`t${t.num}`);
    window.scrollTo(0, 0);
  };
  const openPerson = (id) => {
    setPerson(id);
    setFolder(null);
    setBrowsing(false);
    setOpenId(null);
    setQuery("");
    setFilter({});
    window.scrollTo(0, 0);
  };
  const showTender = ({ t, who }) => {
    goTo("tenders");
    if (who) setPerson(who);
    setFolder(t.company || "");
    setOpenId(`t${t.num}`);
  };

  const saveTender = (rec) => {
    const old = sheet.item;
    // Терезе ачык турганда файл жүктөлүп бүтсө, ал жоголбосун.
    const next = old ? tenders.map((t) => (t.num === old.num ? { ...rec, ...(t.files && { files: t.files }) } : t)) : [...tenders, rec];
    update({ tenders: next, folders: folderNames(folders, next) });
    if (tab === "tenders" && !browsing) setFolder(rec.company);
    if (!old) setOnlyFailed(isFailed(rec)); // жаңысы кошулган жеринде дароо көрүнсүн
    if (old && openId === `t${old.num}`) setOpenId(`t${rec.num}`);
    closeSheet();
  };
  const patchTender = (num, patch) => update({ tenders: tenders.map((t) => (t.num === num ? { ...t, ...patch } : t)) });
  const saveDebt = async (rec) => {
    const old = sheet.item;
    if (admin) {
      await everyone.give(person, (list) => (old
        ? list.map((d) => (d.id === old.id ? { ...d, ...rec } : d))
        : [...list, { id: `a_${Date.now()}`, ...rec, given: true }]));
      closeSheet();
      return;
    }
    update({
      debts: old
        ? debts.map((d) => (d.id === old.id ? { ...d, ...rec } : d))
        : [...debts, { id: `d_${Date.now()}`, date: "", isBase: false, ...rec }]
    });
    closeSheet();
  };

  const askDeleteTender = (t) => open({
    type: "confirm",
    title: tr("Тендерди өчүрөсүзбү?"),
    text: t.files?.length
      ? tr("«{name}»: үлүшү эсептен чыгат, {n} файлы Cloudinary'ден да өчөт. Кайра калыбына келтирүүгө болбойт.", { name: tenderName(t), n: t.files.length })
      : tr("«{name}»: үлүшү эсептен чыгат. Кайра калыбына келтирүүгө болбойт.", { name: tenderName(t) }),
    action: tr("Өчүрүү"),
    run: async () => {
      uploads.dropAll(t.num);
      if (t.files?.length) await removeFiles(t.files);
      update((now) => ({ tenders: now.tenders.filter((x) => x.num !== t.num), folders: names }));
      setOpenId(null);
    }
  });
  // Таблицанын ичинде оңдоо: файлдары жана башка талаалары ордунда калат.
  const saveRow = (num, patch) => update((now) => {
    const next = now.tenders.map((t) => (t.num === num ? { ...t, ...patch } : t));
    return { tenders: next, folders: folderNames(now.folders, next) };
  });
  const askDeleteTenders = (chosen) => {
    if (chosen.length === 1) return askDeleteTender(chosen[0]);
    const files = chosen.flatMap((t) => t.files ?? []);
    const nums = chosen.map((t) => t.num);
    return open({
      type: "confirm",
      title: tr("{n} тендерди өчүрөсүзбү?", { n: chosen.length }),
      text: files.length
        ? tr("Тандалган {n} тендер өчөт, {files} файлы Cloudinary'ден да өчөт. Кайра калыбына келтирүүгө болбойт.", { n: chosen.length, files: files.length })
        : tr("Тандалган {n} тендер өчөт. Кайра калыбына келтирүүгө болбойт.", { n: chosen.length }),
      action: tr("Өчүрүү"),
      run: async () => {
        nums.forEach(uploads.dropAll);
        if (files.length) await removeFiles(files);
        update((now) => ({ tenders: now.tenders.filter((t) => !nums.includes(t.num)), folders: names }));
      }
    });
  };
  const askFail = (chosen, done) => {
    const nums = chosen.map((t) => t.num);
    open({
      type: "confirm",
      title: tr("Тендер не состоялся"),
      text: tr("Тандалган {n} тендер «Ишке ашпады» болуп белгиленет: үлүшү эсептен чыгат, маалыматы калат. Кийин кайра кайтарса болот.", { n: chosen.length }),
      action: tr("Белгилөө"),
      run: () => {
        update((now) => ({ tenders: now.tenders.map((t) => (nums.includes(t.num) ? withStatus(t, FAILED) : t)) }));
        done();
      }
    });
  };
  const restoreTenders = (chosen) => {
    const nums = chosen.map((t) => t.num);
    update((now) => ({ tenders: now.tenders.map((t) => (nums.includes(t.num) ? restored(t) : t)) }));
  };
  const askDeleteFile = (t, file) => open({
    type: "confirm",
    title: tr("Файлды өчүрөсүзбү?"),
    text: tr("«{name}» тендерден да, Cloudinary'ден да биротоло өчөт.", { name: file.name }),
    action: tr("Өчүрүү"),
    run: async () => {
      await removeFiles([file]);
      changeFiles(t.num, (files) => files.filter((f) => f.id !== file.id));
    }
  });
  const saveFolder = (name, apart) => {
    const next = sheet.item ? renameFolder({ folders, tenders, separate }, sheet.item, name) : { folders: [...names, name], separate };
    update({ ...next, separate: setSeparate(next.separate, name, apart) });
    openFolder(name);
    closeSheet();
  };
  const askDeleteFolder = (name) => {
    const count = tenders.filter((t) => inFolder(t, name)).length;
    open({
      type: "confirm",
      title: tr("Папканы өчүрөсүзбү?"),
      text: count
        ? tr("«{name}» папкасы өчөт. Ичиндеги {n} тендер өчпөйт, «Папкасыз» дегенге өтөт.", { name, n: count })
        : tr("«{name}» папкасы бош, ал өчөт.", { name }),
      action: tr("Өчүрүү"),
      run: () => {
        update(removeFolder({ folders, tenders, separate }, name));
        setFolder(null);
      }
    });
  };
  const askDeleteDebt = (d) => open({
    type: "confirm",
    title: tr("Карызды өчүрөсүзбү?"),
    text: tr("«{label}», {sum}. Кайра калыбына келтирүүгө болбойт.", { label: d.label, sum: fmt(d.amount) }),
    action: tr("Өчүрүү"),
    run: () => (d.given
      ? everyone.give(person, (list) => list.filter((x) => x.id !== d.id))
      : update({ debts: debts.filter((x) => x.id !== d.id) }))
  });
  const askLogout = () => open({
    type: "confirm",
    title: tr("Аккаунттан чыгасызбы?"),
    text: own.save === "idle"
      ? tr("Эсебиңиз булутта сакталып турат. Кайра кирүү үчүн email жана сырсөз керек.")
      : tr("Акыркы өзгөртүү булутка сактала элек. Адегенде интернетке туташып, сакталганын күтүңүз."),
    action: tr("Чыгуу"),
    run: logout
  });

  const refresh = async () => {
    if (admin) everyone.reload();
    const [data, version] = await Promise.all([own.refresh(), hasNewVersion().catch(() => null)]);
    setStale(!data || version === null);
    // Сакталбай калган өзгөртүү же жүктөлүп жаткан файл болсо, баракты кайра ачпайбыз.
    if (version && data && own.save === "idle" && !ownUploads.jobs.length) window.location.reload();
  };

  const nav = NAV_ITEMS.map((item) => ({ ...item, label: tr(item.label) }));
  const name = user.displayName || newName || user.email?.split("@")[0] || tr("Колдонуучу");
  const shown = folder === null ? [] : calc.list.filter((x) => inFolder(x.t, folder));
  // Ишке ашпагандары жалпы тизмелерде көрүнбөйт, папканын 🚫 баскычында өзүнчө турат.
  const active = calc.list.filter((x) => !isFailed(x.t));
  const recent = homeTone ? calc.list.filter((x) => toneOf(x.t) === homeTone) : active.slice(0, wide ? 5 : 3);
  const failedCount = shown.filter((x) => isFailed(x.t)).length;
  const visible = shown.filter((x) => isFailed(x.t) === onlyFailed);
  const openTender = (browsing ? calc.list : shown).find((x) => `t${x.t.num}` === openId);
  const docsTender = tenders.find((t) => t.num === docs);
  // Колдонуучу жок кезде да бош барактардын ордуна эмне үчүн экенин айткан билдирүү чыгат.
  const gate = everyone.status === "ready" && !people.length ? "empty" : everyone.status;
  const blocked = Boolean(admin) && ["verify", "denied", "net", "empty"].includes(gate);
  const loading = ledger.load === "loading" && !blocked;
  const shownNow = !loading && !blocked;
  const homeDebts = overall ? total.debts : shownDebts;
  const counted = active.filter((x) => !isWaiting(x.t));
  const apart = counted.filter((x) => isSeparate(separate, x.t.company));
  const apartNames = names.filter((n) => isSeparate(separate, n));
  const aside = person !== null && (admin ? whoOf(person) : "");
  const board = {
    tenders,
    names,
    filter,
    canEdit,
    folder: browsing ? null : folder,
    onFilter: setFilter,
    onFolder: (id) => {
      if (id !== null) return openFolder(id);
      goTo("tenders");
      setPerson(person);
      setBrowsing(true);
    },
    onAdd: () => open({ type: "tender" }),
    onFiles: (t) => setDocs(t.num),
    onStatus: (t) => open({ type: "status", item: t }),
    onGuarantee: (t, guarantee) => open({ type: "guarantee", item: t, guarantee }),
    onEdit: (t) => open({ type: "tender", item: t }),
    onSave: saveRow,
    onDelete: askDeleteTenders,
    onFail: askFail,
    onRestore: restoreTenders
  };

  const forgot = async () => {
    dropLock(user.uid);
    setLocked(false);
    setLockOn(false);
    await logout();
  };

  return (
    <>
    {locked && <LockScreen uid={user.uid} name={name} onOpen={() => setLocked(false)} onForgot={() => setForgetting(true)} />}
    {locked && forgetting && (
      <ConfirmSheet
        title={tr("Кодду унуттуңузбу?")}
        text={tr("Аккаунттан чыгасыз да, email жана сырсөз менен кайра киресиз. Тендерлериңиз менен карыздарыңыз булутта калат. Анан жаңы код коёсуз.")}
        action={tr("Чыгуу")}
        onClose={() => setForgetting(false)}
        onConfirm={async () => { await forgot(); setForgetting(false); }}
      />
    )}
    <div className="app-shell" inert={locked ? "" : undefined}>
      <PullToRefresh onRefresh={refresh} />
      <header className="top">
        <button className="nav-brand" type="button" onClick={() => goTo("overview")}>
          <BrandLogo />
          <span>
            <span className="brand-name">ЭСЕП</span>
            <span className="brand-tag">{tr("Тендер. Пайда. Көзөмөл.")}</span>
          </span>
        </button>
        <nav className="nav-center" aria-label={tr("Негизги меню")}>
          {nav.map((item) => (
            <button key={item.id} type="button" aria-current={tab === item.id ? "page" : undefined} onClick={() => goTo(item.id)}><TabIcon id={item.id} /><span>{item.label}</span></button>
          ))}
        </nav>
        <div className="nav-right">
          {(tab === "tenders" || tab === "debt") && (!admin || (canGive && tab === "debt")) && (
            <button type="button" className="btn primary nav-cta" disabled={!canEdit && !canGive} onClick={() => open({ type: tab === "debt" ? "debt" : "tender" })}>
              {tab === "debt" ? tr("Карыз кошуу") : tr("Тендер кошуу")}
            </button>
          )}
          {tab === "profile" && (
            <>
              <button type="button" className={`round glass gear ${sheet?.type === "settings" && !sheet.closing ? "turned" : ""}`} aria-label={tr("Жөндөөлөр")} onClick={() => open({ type: "settings" })}><GearIcon /></button>
              <button type="button" className="round glass exit" aria-label={tr("Аккаунттан чыгуу")} onClick={askLogout}><ExitIcon /></button>
            </>
          )}
        </div>
      </header>

      <AddDial open={dialOpen} onClose={() => setDialOpen(false)} onPick={(type) => open({ type })} />

      <main className="container">
        <Notices ledger={ledger} stale={stale} unshared={admin === false ? unshared : ""} />
        {blocked && <AdminGate status={gate} onRetry={everyone.reload} />}
        {loading && <div className="empty">{tr("Эсебиңиз жүктөлүүдө...")}</div>}

        {shownNow && tab === "overview" && (
          <div className={calc.list.length ? "home" : "home fresh"}>
            <Balance calc={calc} />
            {apartNames.length > 0 && <ApartProfit inside={apart} onOpen={() => { goTo("tenders"); openFolder(apartNames.length === 1 ? apartNames[0] : null); }} />}
            {calc.list.length > 0 && <TenderCounts list={calc.list} value={homeTone} onChange={setHomeTone} />}
            <div className="two-col">
              <section>
                <ListHead title={homeTone ? tr(TONES.find((x) => x.tone === homeTone).label) : tr("Акыркы тендерлер")} onAll={calc.list.length > 0 && (() => { goTo("tenders"); if (!admin) setBrowsing(true); })} />
                <div className={recent.length ? (wide ? "group" : "tender-list") : "group"}>
                  {wide && recent.length > 0 && <HomeTable list={recent} whoOf={overall ? whoOf : undefined} onOpen={showTender} />}
                  {!wide && recent.map((x) => <TenderCard key={x.key ?? x.t.num} item={x} about={[overall && whoOf(x.who), tenderAbout(x.t)].filter(Boolean).join(", ")} onOpen={() => showTender(x)} />)}
                  {!recent.length && <div className="empty">{calc.list.length || admin ? tr("Мындай тендер жок.") : tr("Тендер жок. Биринчи тендериңизди кошуңуз.")}</div>}
                </div>
              </section>
              <section>
                <ListHead title={tr("Акыркы карыздар")} onAll={homeDebts.length > 0 && (() => goTo("debt"))} />
                <div className="group recent">
                  {debtsByDay(homeDebts).slice(0, wide ? 5 : 3).map((d) => {
                    const under = [overall && whoOf(d.who), debtWhen(d)].filter(Boolean).join(", ");
                    return (
                      <button className="row" type="button" key={d.key ?? d.id} onClick={() => { goTo("debt"); if (overall) setPerson(d.who); setOpenId(d.id); }}>
                        <DayMark day={debtDay(d)} icon="debt" />
                        <span className="recent-text"><b>{d.label}</b>{under && <small>{under}</small>}</span>
                        <span className="sum">{fmt(d.amount)}</span>
                      </button>
                    );
                  })}
                  {!homeDebts.length && <div className="empty">{tr("Карыз жок.")}</div>}
                </div>
              </section>
            </div>
          </div>
        )}

        {shownNow && tab === "tenders" && (
          <>
            {overall ? (
              <>
                <div className="page-head">
                  <h1>{tr("Тендерлер")}</h1>
                  <p>{tr("{n} тендер, жалпы үлүш {sum}", { n: active.length, sum: fmt(calc.totalShare) })}</p>
                </div>
                <PeopleGrid
                  people={people.map((p) => ({ id: p.id, name: nameOf(p), full: p.tenders > 0, sum: total.each.get(p.id)?.totalShare, note: tr("{n} тендер", { n: total.each.get(p.id)?.list.filter((x) => !isFailed(x.t)).length }) }))}
                  onOpen={openPerson}
                />
              </>
            ) : openTender ? (
              <TenderPage
                item={openTender}
                canEdit={canEdit}
                onBack={() => {
                  setOpenId(null);
                  const top = browsing ? listTop.current : 0;
                  requestAnimationFrame(() => window.scrollTo(0, top));
                }}
                onPatch={(patch) => patchTender(openTender.t.num, patch)}
                onEdit={() => open({ type: "tender", item: openTender.t })}
                onDelete={() => askDeleteTender(openTender.t)}
                uploads={uploads}
                onDeleteFile={(file) => askDeleteFile(openTender.t, file)}
              />
            ) : browsing ? (
              <AllTenders
                list={calc.list}
                query={query}
                onQuery={setQuery}
                board={board}
                onBack={() => (admin ? openPerson(person) : goTo("overview"))}
                onOpen={(t) => {
                  listTop.current = window.scrollY;
                  openFromList(t);
                }}
              />
            ) : folder === null ? (
              <>
                <PersonHead name={aside} title={tr("Тендерлер")} onBack={() => goTo("tenders")}>{tr("{n} тендер, жалпы үлүш {sum}", { n: active.length, sum: fmt(calc.totalShare) })}</PersonHead>
                <FolderGrid names={names} separate={separate} list={calc.list} canAdd={canEdit} onAdd={() => open({ type: "folder" })} onOpen={openFolder} />
              </>
            ) : (
              <div className="folder-head">
                <button type="button" className="round glass" aria-label={onlyFailed ? tr("Артка") : tr("Папкаларга кайтуу")} onClick={() => (onlyFailed ? setOnlyFailed(false) : openFolder(null))}><BackIcon /></button>
                <div className="page-head">
                  <h1>{folder || tr("Папкасыз")}</h1>
                  {aside && <p><b>{aside}</b></p>}
                  <p>{onlyFailed
                    ? tr("Ишке ашпаган тендерлер: {n}", { n: failedCount })
                    : visible.length ? tr("{n} тендер, {sum}", { n: visible.length, sum: fmt(visible.reduce((sum, x) => sum + x.share, 0)) }) : tr("Бош")}</p>
                </div>
                <div className="folder-tools">
                  <button type="button" className="danger" aria-pressed={onlyFailed} aria-label={tr("Ишке ашпаган тендерлер: {n}", { n: failedCount })} onClick={() => setOnlyFailed(!onlyFailed)}>
                    <NoIcon />
                    {failedCount > 0 && <i>{failedCount}</i>}
                  </button>
                  {folder && canEdit && (
                    <button type="button" aria-label={tr("Папканы өзгөртүү")} onClick={() => open({ type: "folder", item: folder })}><PencilIcon /></button>
                  )}
                </div>
              </div>
            )}
            {/* Компьютерде ар бир папкада, телефондо өзүнчө эсептелгенинде гана */}
            {!browsing && folder !== null && !openTender && !onlyFailed && (wide || isSeparate(separate, folder)) && visible.length > 0 && (
              <div className="group folder-profit">
                <table className="tbl">
                  <tbody>
                    <tr><td>{tr("Папканын пайдасы")}</td><td>{fmt(sumOf(visible.filter((x) => !isWaiting(x.t)), "profit"))}</td></tr>
                    <tr className="mine"><td>{tr("Үлүшүңүз")}</td><td>{fmt(sumOf(visible, "share"))}</td></tr>
                    <tr><td>{tr("Калганы")}</td><td>{fmt(sumOf(visible, "rest"))}</td></tr>
                  </tbody>
                </table>
                {isSeparate(separate, folder) && <p className="apart-note">{tr("Өзүнчө эсеп: жалпы үлүшкө кошулбайт.")}</p>}
              </div>
            )}
            {!browsing && folder !== null && !openTender && visible.length > 0 && (
              <TenderList list={visible} about={(t) => t.goods} onOpen={openFromList} board={board} />
            )}
            {!browsing && folder !== null && !openTender && !visible.length && (
              <div className="group">
                {onlyFailed && !failedCount && <div className="empty">{tr("Ишке ашпаган тендер жок.")}</div>}
                {!onlyFailed && <div className="empty">{admin ? tr("Бош") : tr("Папка бош. Тендерди «+» баскычы менен кошуңуз.")}</div>}
              </div>
            )}
          </>
        )}

        {shownNow && tab === "debt" && (
          <>
            <PersonHead name={aside} title={tr("Карыз")} onBack={() => goTo("debt")}>{calc.debt === 0 ? tr("Карыз жок") : calc.cleared ? tr("Жалпы {sum}, үлүш толук жабат", { sum: fmt(calc.debt) }) : tr("Жалпы {sum}, калганы {left}", { sum: fmt(calc.debt), left: fmt(calc.remainingDebt) })}</PersonHead>
            {overall && (
              <PeopleGrid
                people={people.map((p) => ({ id: p.id, name: nameOf(p), full: p.debts > 0, sum: total.each.get(p.id)?.debt, note: tr("{n} карыз", { n: p.debts }) }))}
                onOpen={openPerson}
              />
            )}
            {wide && !overall && (
              <DebtTable
                list={debtsByDay(shownDebts)}
                calc={calc}
                when={debtWhen}
                picked={openId}
                canEdit={canEdit || canGive}
                canChange={canChange}
                onEdit={admin ? (d) => open({ type: "debt", item: d }) : undefined}
                onAdd={() => open({ type: "debt" })}
                onSave={(d, rec) => update((now) => ({ debts: now.debts.map((x) => (x.id === d.id ? { ...x, ...rec } : x)) }))}
                onDelete={askDeleteDebt}
              />
            )}
            {!wide && !overall && <div className="group">
              {debtsByDay(shownDebts).map((d) => {
                const isOpen = openId === d.id;
                return (
                  <section key={d.id} className={`acc-item ${isOpen ? "open" : ""}`}>
                    <button className="row" type="button" aria-expanded={isOpen} onClick={() => setOpenId(isOpen ? null : d.id)}>
                      <span><b>{d.label}</b>{debtWhen(d) && <small>{debtWhen(d)}</small>}{d.given && <small className="debt-given">{tr("Админ кошкон")}</small>}</span>
                      <span className="sum">{fmt(d.amount)}</span>
                      <Chevron />
                    </button>
                    {isOpen && canChange(d) && (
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
              {!shownDebts.length && <div className="empty">{tr("Карыз жазылган эмес.")}</div>}
            </div>}
          </>
        )}

        {!loading && tab === "profile" && (
          <>
            <div className="profile-head">
              <div className="avatar" aria-hidden="true">{name.charAt(0).toUpperCase()}</div>
              <div className="page-head">
                <h1>{name}</h1>
                <p>{user.email}</p>
                {admin && <p><b>{tr("Админ")}</b></p>}
              </div>
            </div>
            {!blocked && <div className="group">
              <table className="tbl">
                <tbody>
                  <tr><td>{tr("Тендерлер")}</td><td>{active.length}</td></tr>
                  <tr><td>{tr("Жалпы үлүш")}</td><td>{fmt(calc.totalShare)}</td></tr>
                  {calc.apartShare > 0 && <tr><td>{tr("Өзүнчө эсептелген үлүш")}</td><td>{fmt(calc.apartShare)}</td></tr>}
                  <tr><td>{tr("Карыз")}</td><td>{fmt(calc.debt)}</td></tr>
                  <tr className={`total ${calc.left < 0 ? "loss" : ""}`}><td>{calc.left < 0 ? tr("Жетпей жатат") : tr("Таза калдык")}</td><td>{fmt(Math.abs(calc.left))}</td></tr>
                </tbody>
              </table>
            </div>}
            {admin && !blocked && <PeopleList rows={people} onOpen={(id) => { goTo("tenders"); openPerson(id); }} />}
          </>
        )}

      </main>

      <Dock items={nav} tab={tab} onSelect={goTo} onAdd={() => (admin ? open({ type: "debt" }) : setDialOpen((v) => !v))} adding={dialOpen} canAdd={admin ? canGive && tab === "debt" : canEdit} />

      {docsTender && (
        <Documents
          key={docs}
          tender={docsTender}
          uploads={uploads}
          canEdit={canEdit}
          onChange={(change) => update((now) => ({ tenders: now.tenders.map((t) => (t.num === docs ? { ...t, ...change(t) } : t)) }))}
          onDelete={(file) => askDeleteFile(docsTender, file)}
          onClose={() => setDocs(null)}
        />
      )}
      {sheet?.type === "status" && (
        <StatusSheet
          tender={sheet.item}
          onPick={(status) => {
            update((now) => ({ tenders: now.tenders.map((t) => (t.num === sheet.item.num ? withStatus(t, status) : t)) }));
            closeSheet();
          }}
          onClose={closeSheet}
        />
      )}
      {sheet?.type === "guarantee" && (
        <GuaranteeSheet guarantee={sheet.guarantee} tender={sheet.item} onPick={(state) => { patchTender(sheet.item.num, { [`${sheet.guarantee.id}State`]: state }); closeSheet(); }} onClose={closeSheet} />
      )}
      {sheet?.type === "tender" && <TenderSheet tender={sheet.item} tenders={tenders} folders={names} folder={folder} onSave={saveTender} onClose={closeSheet} />}
      {sheet?.type === "folder" && <FolderSheet name={sheet.item} names={names} separate={separate} onSave={saveFolder} onDelete={() => askDeleteFolder(sheet.item)} onClose={closeSheet} />}
      {sheet?.type === "debt" && <DebtSheet debt={sheet.item} onSave={saveDebt} onClose={closeSheet} />}
      {sheet?.type === "settings" && (
        <SettingsSheet
          canClear={canEdit && tenders.length + debts.length > 0}
          clearHint={tenders.length + debts.length ? tr("{t} тендер, {d} карыз", { t: tenders.length, d: debts.length }) : tr("Өчүрө турган жазуу жок")}
          lockOn={lockOn}
          onLock={() => open({ type: lockOn ? "lock-off" : "lock-on" })}
          onPassword={() => open({ type: "password" })}
          onClear={admin ? null : () => open({ type: "clear" })}
          closing={sheet.closing}
          onClose={closeSettings}
        />
      )}
      {sheet?.type === "lock-on" && <LockSetup user={user} onDone={() => setLockOn(true)} onClose={() => open({ type: "settings" })} />}
      {sheet?.type === "lock-off" && (
        <LockOff uid={user.uid} onDone={() => { dropLock(user.uid); setLockOn(false); open({ type: "settings" }); }} onClose={() => open({ type: "settings" })} />
      )}
      {sheet?.type === "password" && <PasswordSheet onClose={closeSheet} />}
      {sheet?.type === "clear" && (
        <ClearSheet
          text={tr("{t} тендер жана {d} карыз жазуусу биротоло өчөт. Аккаунтуңуз калат.", { t: tenders.length, d: debts.length })}
          onClear={async () => {
            const files = tenders.flatMap((t) => t.files ?? []);
            if (files.length) await removeFiles(files);
            uploads.jobs.forEach((j) => uploads.drop(j.id));
            update({ tenders: [], debts: [], folders: [], separate: [] });
            closeSheet();
          }}
          problem={removeProblem}
          onClose={closeSheet}
        />
      )}
      {sheet?.type === "confirm" && (
        <ConfirmSheet title={sheet.title} text={sheet.text} action={sheet.action} onClose={closeSheet} onConfirm={async () => { await sheet.run(); closeSheet(); }} />
      )}
    </div>
    </>
  );
}
