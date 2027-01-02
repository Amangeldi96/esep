import { useCallback, useEffect, useRef, useState } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "./firebase";

const EMPTY = { tenders: [], debts: [], folders: [], separate: [] };
const SLOW_MS = 8000;
const keyOf = (uid) => `esep_user_${uid}`;
const hasLedger = (d) => Array.isArray(d?.tenders) || Array.isArray(d?.debts);
const pick = (d) => ({
  tenders: Array.isArray(d?.tenders) ? d.tenders : [],
  debts: Array.isArray(d?.debts) ? d.debts : [],
  folders: Array.isArray(d?.folders) ? d.folders : [],
  separate: Array.isArray(d?.separate) ? d.separate : [] // пайдасы өзүнчө эсептелген папкалар
});

const readLocal = (uid) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(keyOf(uid)) || "null");
    return hasLedger(parsed) ? parsed : null;
  } catch {
    return null;
  }
};
const writeLocal = (uid, value) => {
  try {
    localStorage.setItem(keyOf(uid), JSON.stringify(value));
  } catch {}
};

/**
 * Колдонуучунун эсеби.
 * load: "loading" | "ready" | "offline" | "local"
 *   offline — булуттагы эсеп окулган жок: өзгөртүү жабык, болбосо эски маалымат жаңысын басып калат.
 *   local   — Firebase эрежелери уруксат бербейт: эсеп ушул түзмөктө гана сакталат.
 * save: "idle" | "saving" | "waiting" | "error"
 */
export function useLedger(uid) {
  const [data, setData] = useState(EMPTY);
  const [load, setLoad] = useState("loading");
  const [save, setSave] = useState("idle");
  const [conflict, setConflict] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const base = useRef(null);
  const turn = useRef(0);
  const current = useRef(EMPTY);

  const show = (next) => {
    current.current = next;
    setData(next);
  };

  const push = useCallback(async (next) => {
    const mine = ++turn.current;
    const updatedAt = new Date().toISOString();
    writeLocal(uid, { ...next, pending: true, base: base.current });
    setSave("saving");
    // Интернет жокто setDoc ката бербейт, жөн эле күтөт.
    const slow = setTimeout(() => mine === turn.current && setSave("waiting"), SLOW_MS);
    try {
      await setDoc(doc(db, "users", uid), { ...next, updatedAt }, { merge: true });
      if (mine !== turn.current) return;
      base.current = updatedAt;
      writeLocal(uid, { ...next, pending: false, base: updatedAt });
      setSave("idle");
    } catch (error) {
      if (mine !== turn.current) return;
      if (error?.code === "permission-denied") {
        setLoad("local");
        setSave("idle");
      } else {
        setSave("error");
      }
    } finally {
      clearTimeout(slow);
    }
  }, [uid]);

  useEffect(() => {
    let alive = true;
    turn.current += 1;
    base.current = null;
    show(EMPTY);
    setSave("idle");
    setConflict(false);
    setLoad("loading");
    if (!uid) return undefined;

    const local = readLocal(uid);
    getDoc(doc(db, "users", uid))
      .then((snap) => {
        if (!alive) return;
        const cloud = snap.exists() ? snap.data() : null;
        base.current = cloud?.updatedAt ?? null;
        const unsent = local && (!hasLedger(cloud) || (local.pending && (local.base ?? null) === base.current));
        if (unsent) {
          show(pick(local));
          setLoad("ready");
          push(pick(local));
          return;
        }
        if (local?.pending) setConflict(true);
        const next = pick(cloud);
        show(next);
        setLoad("ready");
        if (hasLedger(cloud)) writeLocal(uid, { ...next, pending: false, base: base.current });
      })
      .catch((error) => {
        if (!alive) return;
        show(pick(local));
        setLoad(error?.code === "permission-denied" ? "local" : "offline");
      });
    return () => {
      alive = false;
      turn.current += 1;
    };
  }, [uid, attempt, push]);

  /** Экранды тазалабай туруп, булуттагы акыркы эсепти алат. Ката болсо false. */
  const refresh = async () => {
    if (load === "offline" || load === "local") {
      setAttempt((n) => n + 1);
      return true;
    }
    if (load !== "ready") return true;
    if (save === "error" || save === "waiting") await push(current.current);
    else if (save === "idle") {
      const mine = turn.current;
      try {
        const snap = await getDoc(doc(db, "users", uid));
        const cloud = snap.exists() ? snap.data() : null;
        // Күтүп жатканда бир нерсе өзгөртүлсө, аны баспайбыз.
        if (mine === turn.current && hasLedger(cloud) && (cloud.updatedAt ?? null) !== base.current) {
          base.current = cloud.updatedAt ?? null;
          show(pick(cloud));
          writeLocal(uid, { ...pick(cloud), pending: false, base: base.current });
        }
      } catch {
        return false;
      }
    }
    return true;
  };

  // patch функция болсо, эң акыркы эсепти алат: файл жүктөлгөнчө башка өзгөртүү кирип кетиши мүмкүн.
  const update = (change) => {
    if (load !== "ready" && load !== "local") return;
    const patch = typeof change === "function" ? change(current.current) : change;
    const next = { ...current.current, ...patch };
    show(next);
    if (load === "local") writeLocal(uid, { ...next, pending: true, base: base.current });
    else push(next);
  };

  return {
    ...data,
    updatedAt: base.current,
    load,
    save,
    conflict,
    canEdit: load === "ready" || load === "local",
    update,
    refresh,
    reload: () => setAttempt((n) => n + 1),
    retrySave: () => push(current.current),
    dismissConflict: () => setConflict(false)
  };
}
