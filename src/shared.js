import { doc, setDoc } from "firebase/firestore";
import { sharedCopy } from "./admin";
import { db } from "./firebase";

// Ушул ачылышта базага жеткен акыркы көчүрмө. Түзмөктө сакталбайт: барак ар ачылганда бир жолу сөзсүз жазылат,
// базадагысы жоголсо же эскирсе, ошондо өзү калыбына келет.
const sent = new Map();

/**
 * Админге көрүнө турган көчүрмөнү shared/{uid} документине жазат. Админ users/{uid} документин окуй албайт,
 * ошондуктан «Өзүнчө эсеп» папкалары түзмөктөн башка эч кимге чыкпайт. Өзгөрбөсө кайра жазбайт.
 * "" — жазылды, болбосо катанын коду: чакырган жер аны көрсөтүп, бир аздан кийин кайталайт.
 */
export async function saveShared(user, name, ledger) {
  const copy = sharedCopy({ email: user.email ?? "", name, joinedAt: user.metadata?.creationTime ?? "", ...ledger });
  const text = JSON.stringify(copy);
  if (sent.get(user.uid) === text) return "";
  try {
    // merge жок: папка жашырылса, эски көчүрмөсү да толук жоголот.
    await setDoc(doc(db, "shared", user.uid), { ...copy, updatedAt: ledger.updatedAt ?? "" });
  } catch (error) {
    console.error("Админ үчүн көчүрмө жазылган жок:", error);
    return error?.code || "unknown";
  }
  sent.set(user.uid, text);
  return "";
}
