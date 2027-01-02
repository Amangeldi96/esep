import { doc, setDoc } from "firebase/firestore";
import { sharedCopy } from "./admin";
import { db } from "./firebase";

const keyOf = (uid) => `esep_shared_${uid}`;

/** Көчүрмөнүн кыска белгиси: браузерде бүт эсепти экинчи жолу сактабас үчүн. */
function markOf(text) {
  let a = 5381;
  let b = 52711;
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    a = (a * 33) ^ c;
    b = (b * 33) ^ c;
  }
  return `${text.length}.${a >>> 0}.${b >>> 0}`;
}

/**
 * Админге көрүнө турган көчүрмөнү shared/{uid} документине жазат. Админ users/{uid} документин окуй албайт,
 * ошондуктан «Өзүнчө эсеп» папкалары түзмөктөн башка эч кимге чыкпайт. Өзгөрбөсө кайра жазбайт.
 * Жазылбай калса false: чакырган жер бир аздан кийин кайталайт.
 */
export async function saveShared(user, name, ledger) {
  const copy = sharedCopy({ email: user.email ?? "", name, joinedAt: user.metadata?.creationTime ?? "", ...ledger });
  const mark = markOf(JSON.stringify(copy));
  try {
    if (localStorage.getItem(keyOf(user.uid)) === mark) return true;
    // merge жок: папка жашырылса, эски көчүрмөсү да толук жоголот.
    await setDoc(doc(db, "shared", user.uid), { ...copy, updatedAt: ledger.updatedAt ?? "" });
  } catch (error) {
    console.error("Админ үчүн көчүрмө жазылган жок:", error?.code ?? error);
    return false;
  }
  try {
    localStorage.setItem(keyOf(user.uid), mark);
  } catch {} // белги сакталбаса, кийинки ачылганда кайра жазылат
  return true;
}
