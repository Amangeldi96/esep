import React, { useState } from "react";
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from "firebase/auth";
import { auth } from "./firebase";
import { Segmented, Switch } from "./fields";
import { Sheet } from "./Sheet";
import { Chevron, CloseIcon } from "./icons";
import { lockName } from "./LockScreen";
import { getLang, LANGS, setLang, tr } from "./i18n";
import { setTheme, useTheme } from "./theme";

/** Сырсөздү Firebase'ден текшерет: туура болсо унчукпайт, болбосо ката берет. */
const checkPassword = (password) =>
  reauthenticateWithCredential(auth.currentUser, EmailAuthProvider.credential(auth.currentUser.email, password));

const messageOf = (code) => {
  switch (code) {
    case "auth/wrong-password":
    case "auth/invalid-credential":
    case "auth/invalid-login-credentials":
      return tr("Азыркы сырсөз туура эмес.");
    case "auth/weak-password":
      return tr("Жаңы сырсөз өтө жөнөкөй. Кеминде 6 белги жазыңыз.");
    case "auth/password-does-not-meet-requirements":
      return tr("Жаңы сырсөз талапка жооп бербейт. Узунураак, тамга менен сан аралаш жазыңыз.");
    case "auth/too-many-requests":
      return tr("Өтө көп аракет болду. Бир аздан кийин кайра аракет кылыңыз.");
    case "auth/network-request-failed":
      return tr("Интернет байланышын текшериңиз.");
    default:
      return tr("Ишке ашкан жок. Кайра аракет кылып көрүңүз.");
  }
};

function PasswordField({ id, label, value, onChange, autoComplete, show }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type={show ? "text" : "password"} autoComplete={autoComplete} autoCapitalize="off" autoCorrect="off" spellCheck="false" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

const ShowToggle = ({ show, onChange }) => <Switch label={tr("Сырсөздү көрсөтүү")} checked={show} onChange={onChange} />;

/** Капталдагы меню турган экранбы: ал жерде жөндөөлөр менюнун жанынан чыгат. */
export const besideMenu = () => window.matchMedia("(min-width: 821px)").matches;

export function SettingsSheet({ canClear, clearHint, lockOn, onLock, onPassword, onClear, closing, onClose }) {
  const [side] = useState(besideMenu);
  const theme = useTheme();
  const cross = side && <button type="button" className="side-close" aria-label={tr("Жабуу")} onClick={onClose}><CloseIcon /></button>;
  return (
    <Sheet title={tr("Жөндөөлөр")} className={side ? "side-sheet" : ""} backClass={side ? `beside ${closing ? "leaving" : ""}` : ""} tools={cross} onClose={onClose}>
      <Segmented label={tr("Тил")} value={getLang()} onChange={setLang} options={LANGS.map((l) => ({ ...l, lang: l.id }))} />
      <Segmented label={tr("Тема")} value={theme} onChange={setTheme} options={[{ id: "light", label: tr("Жарык") }, { id: "dark", label: tr("Караңгы") }]} />
      <div className="apart-box">
        <Switch label={lockName()} checked={lockOn} onChange={onLock} />
        <small>{lockOn ? tr("Программа ачылганда сурайт.") : tr("Күйгүзсөңүз, программа ачылганда сурайт. 4 сандуу код да коёсуз.")}</small>
      </div>
      <div className="options">
        <button className="row" type="button" onClick={onPassword}>
          <span><b>{tr("Сырсөздү өзгөртүү")}</b></span>
          <Chevron />
        </button>
        {onClear && <button className="row danger" type="button" onClick={onClear} disabled={!canClear}>
          <span><b>{tr("Бардык эсепти өчүрүү")}</b><small>{clearHint}</small></span>
          <Chevron />
        </button>}
      </div>
      {!side && <button className="btn secondary full" type="button" onClick={onClose}>{tr("Жабуу")}</button>}
    </Sheet>
  );
}

export function PasswordSheet({ onClose }) {
  const [old, setOld] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!old) return setError(tr("Азыркы сырсөздү жазыңыз."));
    if (next.length < 6) return setError(tr("Жаңы сырсөз кеминде 6 белгиден турушу керек."));
    if (next !== again) return setError(tr("Жаңы сырсөздөр бири-бирине дал келбейт."));
    if (next === old) return setError(tr("Жаңы сырсөз азыркысынан башкача болушу керек."));
    setError("");
    setBusy(true);
    try {
      await checkPassword(old);
      await updatePassword(auth.currentUser, next);
      setDone(true);
    } catch (err) {
      setError(messageOf(err?.code));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <Sheet key="done" title={tr("Сырсөз өзгөрдү")} onClose={onClose}>
        <p className="confirm-text">{tr("Эми ушул аккаунтка жаңы сырсөз менен киресиз.")}</p>
        <button className="btn primary full" type="button" onClick={onClose}>{tr("Түшүндүм")}</button>
      </Sheet>
    );
  }
  return (
    <Sheet key="form" title={tr("Сырсөздү өзгөртүү")} onClose={onClose}>
      <form onSubmit={submit} className="form" noValidate>
        <input type="text" autoComplete="username" value={auth.currentUser?.email ?? ""} readOnly hidden />
        <PasswordField id="p-old" label={tr("Азыркы сырсөз")} value={old} onChange={setOld} autoComplete="current-password" show={show} />
        <PasswordField id="p-new" label={tr("Жаңы сырсөз")} value={next} onChange={setNext} autoComplete="new-password" show={show} />
        <PasswordField id="p-again" label={tr("Жаңы сырсөздү кайталаңыз")} value={again} onChange={setAgain} autoComplete="new-password" show={show} />
        <ShowToggle show={show} onChange={setShow} />
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="sheet-actions">
          <button className="btn secondary" type="button" onClick={onClose}>{tr("Жабуу")}</button>
          <button className="btn primary" type="submit" disabled={busy}>{busy ? tr("Текшерүүдө...") : tr("Өзгөртүү")}</button>
        </div>
      </form>
    </Sheet>
  );
}

export function ClearSheet({ text, onClear, problem, onClose }) {
  const [pass, setPass] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await checkPassword(pass);
      await onClear();
    } catch (err) {
      setError(err?.message?.startsWith("files-") ? problem(err.message) : messageOf(err?.code));
      setBusy(false);
    }
  };

  return (
    <Sheet title={tr("Бардык эсепти өчүрөсүзбү?")} onClose={onClose}>
      <p className="confirm-text">{text}</p>
      <form onSubmit={submit} className="form" noValidate>
        <input type="text" autoComplete="username" value={auth.currentUser?.email ?? ""} readOnly hidden />
        <PasswordField id="c-pass" label={tr("Ырастоо үчүн сырсөзүңүз")} value={pass} onChange={setPass} autoComplete="current-password" show={show} />
        <ShowToggle show={show} onChange={setShow} />
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="sheet-actions">
          <button className="btn secondary" type="button" onClick={onClose}>{tr("Жок, калсын")}</button>
          <button className="btn danger" type="submit" disabled={busy || !pass}>{busy ? tr("Текшерүүдө...") : tr("Баарын өчүрүү")}</button>
        </div>
      </form>
    </Sheet>
  );
}
