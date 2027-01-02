import { useEffect, useState } from "react";
import { doc, onSnapshot, runTransaction } from "firebase/firestore";
import { givenOf } from "./admin";
import { db } from "./firebase";

// Админ кошкон карыздар given/{uid} документинде өзүнчө турат: админ колдонуучунун өз жазуусуна тийбейт,
// колдонуучу болсо аларды окуйт гана. Экранда эки тизме бириктирилет, given: true белгиси менен.
const keyOf = (uid) => `esep_given_${uid}`;
const cached = (uid) => {
  try {
    return givenOf(JSON.parse(localStorage.getItem(keyOf(uid)) || "null"));
  } catch {
    return [];
  }
};

/** Колдонуучуга админ кошкон карыздар. Интернет жокто акыркы көргөнү калат. */
export function useGiven(uid, on) {
  const [list, setList] = useState([]);
  useEffect(() => {
    if (!uid || !on) {
      setList([]);
      return undefined;
    }
    setList(cached(uid));
    return onSnapshot(doc(db, "given", uid), (snap) => {
      // Түзмөктүн эсинде жок дегени базада жок дегенди билдирбейт.
      if (!snap.exists() && snap.metadata?.fromCache) return;
      const debts = givenOf(snap.exists() ? snap.data() : null);
      setList(debts);
      try {
        localStorage.setItem(keyOf(uid), JSON.stringify({ debts }));
      } catch {}
    }, () => {});
  }, [uid, on]);
  return list;
}

/** Админ гана: бир колдонуучунун карыздарын өзгөртөт. change — эски тизмеден жаңысын чыгарган функция. Жаңы тизмени кайтарат. */
export async function changeGiven(uid, change) {
  try {
    return await runTransaction(db, async (tx) => {
      const ref = doc(db, "given", uid);
      const snap = await tx.get(ref);
      const debts = change(givenOf(snap.exists() ? snap.data() : null));
      tx.set(ref, { debts: debts.map(({ id, label, amount, day }) => ({ id, label, amount, day })), updatedAt: new Date().toISOString() });
      return debts;
    });
  } catch {
    throw new Error("given-failed");
  }
}
