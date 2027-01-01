import React, { useEffect, useRef, useState } from "react";
import { BackspaceIcon, BrandLogo, FaceIcon, FingerIcon } from "./icons";
import { tr } from "./i18n";
import { askBio, checkPin, deviceKind, hasBio, makeLock, PIN, readLock } from "./lock";
import { Sheet } from "./Sheet";

export const lockName = () => ({ face: "Face ID", touch: tr("Манжа изи"), code: tr("Код менен кирүү") })[deviceKind()];
const BioIcon = () => (deviceKind() === "face" ? <FaceIcon /> : <FingerIcon />);

function Dots({ count, bad }) {
  return (
    <div className={`dots ${bad ? "bad" : ""}`} role="img" aria-label={tr("{n} / {all} сан", { n: count, all: PIN })}>
      {Array.from({ length: PIN }, (_, i) => <i key={i} className={i < count ? "on" : ""} />)}
    </div>
  );
}

/** Өзүбүздүн сан баскычтар. Компьютерде клавиатурадан да жазылат. */
function Keypad({ disabled, onDigit, onErase, onBio }) {
  const act = useRef({});
  act.current = { disabled, onDigit, onErase };
  useEffect(() => {
    const onKey = (e) => {
      if (act.current.disabled) return;
      if (/^\d$/.test(e.key)) act.current.onDigit(e.key);
      if (e.key === "Backspace") act.current.onErase();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  return (
    <div className="keypad">
      {[..."123456789"].map((d) => <button key={d} type="button" disabled={disabled} onClick={() => onDigit(d)}>{d}</button>)}
      {onBio ? <button type="button" className="plain" aria-label={lockName()} onClick={onBio}><BioIcon /></button> : <span />}
      <button type="button" disabled={disabled} onClick={() => onDigit("0")}>0</button>
      <button type="button" className="plain" aria-label={tr("Өчүрүү")} disabled={disabled} onClick={onErase}><BackspaceIcon /></button>
    </div>
  );
}

/** Код жазуу: 4 сан толгондо onFull чакырылат. */
function usePin(onFull) {
  const [pin, setPin] = useState("");
  const now = useRef("");
  const put = (next) => {
    now.current = next;
    setPin(next);
  };
  return {
    pin,
    clear: () => put(""),
    digit: (d) => {
      if (now.current.length >= PIN) return;
      put(now.current + d);
      if (now.current.length === PIN) onFull(now.current);
    },
    erase: () => put(now.current.slice(0, -1))
  };
}

/** Туура эмес код: чекиттер титирейт, көп жолу болсо күттүрөт. */
function useCheck(uid, onOk) {
  const [bad, setBad] = useState(false);
  const [until, setUntil] = useState(() => readLock(uid)?.until || 0);
  const [busy, setBusy] = useState(false);
  const [, tick] = useState(0);
  const left = Math.max(0, Math.ceil((until - Date.now()) / 1000));
  useEffect(() => {
    if (!left) return undefined;
    const t = setTimeout(() => tick((n) => n + 1), 500);
    return () => clearTimeout(t);
  });
  const entry = usePin(async (pin) => {
    setBusy(true);
    const res = await checkPin(uid, pin);
    setBusy(false);
    if (res.ok) return onOk();
    setBad(true);
    setUntil(res.until || 0);
    setTimeout(() => {
      entry.clear();
      setBad(false);
    }, 450);
    return undefined;
  });
  return { entry, bad, left, off: busy || bad || left > 0 };
}

const waitText = (left) => tr("Көп жолу туура эмес жазылды. {n} секунд күтүңүз.", { n: left });

/** Программаны ачканда чыгат: Face ID же код. */
export function LockScreen({ uid, name, onOpen, onForgot }) {
  const { entry, bad, left, off } = useCheck(uid, onOpen);
  const bio = Boolean(readLock(uid)?.bio);
  const asking = useRef(false);
  const open = useRef(onOpen);
  open.current = onOpen;
  const ask = async () => {
    if (asking.current) return;
    asking.current = true;
    const ok = await askBio(uid);
    asking.current = false;
    if (ok) open.current();
  };
  useEffect(() => {
    document.activeElement?.blur?.();
    if (bio) ask();
  }, []);
  return (
    <div className="lock" role="dialog" aria-modal="true" aria-label={tr("Кодду жазыңыз")}>
      <div className="lock-head">
        <BrandLogo />
        <b>{name}</b>
        <p role={left || bad ? "alert" : undefined} className={left || bad ? "bad" : ""}>{left ? waitText(left) : bad ? tr("Код туура эмес.") : tr("Кодду жазыңыз")}</p>
        <Dots count={entry.pin.length} bad={bad} />
      </div>
      <Keypad disabled={off} onDigit={entry.digit} onErase={entry.erase} onBio={bio ? ask : undefined} />
      <button type="button" className="lock-forgot" onClick={onForgot}>{tr("Кодду унуттум")}</button>
    </div>
  );
}

/** Күйгүзүү: 4 сан, өзү эле кайталоого өтөт, анан «Сактоо». */
export function LockSetup({ user, onDone, onClose }) {
  const [first, setFirst] = useState("");
  const [bad, setBad] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // null | "bio" | "code" | "error"
  const able = useRef(true);
  useEffect(() => {
    hasBio().then((yes) => {
      able.current = yes;
    });
  }, []);
  const entry = usePin((pin) => {
    if (!first) {
      setTimeout(() => {
        setFirst(pin);
        entry.clear();
      }, 180);
    } else if (pin !== first) {
      setBad(true);
      setTimeout(() => {
        setFirst("");
        entry.clear();
      }, 500);
    }
  });
  const ready = first && entry.pin === first;
  const save = async () => {
    setBusy(true);
    try {
      setResult((await makeLock(user, first, able.current)) ? "bio" : "code");
      onDone();
    } catch {
      setResult("error");
    }
  };
  if (result) {
    const title = result === "error" ? tr("Сакталган жок") : tr("Код сакталды");
    const text = {
      bio: tr("Эми программа ачылганда {name} сурайт. Ал иштебесе, кодду жазасыз.", { name: lockName() }),
      code: tr("Эми программа ачылганда код сурайт. {name} кошулган жок: аны кошуу үчүн өчүрүп, кайра күйгүзүңүз.", { name: lockName() }),
      error: tr("Бул браузер кодду сактай албайт. Жеке режимди өчүрүп, кайра аракет кылыңыз.")
    }[result];
    return (
      <Sheet key="done" title={title} onClose={onClose}>
        <p className="confirm-text">{deviceKind() === "code" && result === "code" ? tr("Эми программа ачылганда код сурайт.") : text}</p>
        <button className="btn primary full" type="button" onClick={onClose}>{tr("Түшүндүм")}</button>
      </Sheet>
    );
  }
  return (
    <Sheet key="form" title={lockName()} onClose={() => !busy && onClose()}>
      <div className="lock-head">
        <p role="status" className={bad ? "bad" : ""}>
          {first ? (bad && !ready ? tr("Код дал келген жок.") : tr("Кодду кайра жазыңыз")) : bad ? tr("Код дал келген жок. Башынан 4 сан жазыңыз.") : tr("4 сан жазыңыз")}
        </p>
        <Dots count={entry.pin.length} bad={bad && entry.pin.length === PIN} />
      </div>
      <Keypad
        disabled={busy || entry.pin.length >= PIN}
        onDigit={(d) => {
          setBad(false);
          entry.digit(d);
        }}
        onErase={entry.erase}
      />
      <div className="sheet-actions">
        <button className="btn secondary" type="button" disabled={busy} onClick={onClose}>{tr("Жабуу")}</button>
        <button className="btn primary" type="button" disabled={!ready || busy} onClick={save}>{busy ? tr("Күтө туруңуз...") : tr("Сактоо")}</button>
      </div>
    </Sheet>
  );
}

/** Өчүрүү үчүн азыркы код суралат. */
export function LockOff({ uid, onDone, onClose }) {
  const { entry, bad, left, off } = useCheck(uid, onDone);
  return (
    <Sheet title={tr("Кулпуну өчүрүү")} onClose={onClose}>
      <div className="lock-head">
        <p role={left || bad ? "alert" : undefined} className={left || bad ? "bad" : ""}>{left ? waitText(left) : bad ? tr("Код туура эмес.") : tr("Азыркы кодду жазыңыз")}</p>
        <Dots count={entry.pin.length} bad={bad} />
      </div>
      <Keypad disabled={off} onDigit={entry.digit} onErase={entry.erase} />
      <button className="btn secondary full" type="button" onClick={onClose}>{tr("Жабуу")}</button>
    </Sheet>
  );
}
