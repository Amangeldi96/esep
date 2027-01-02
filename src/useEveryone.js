import { useEffect, useState } from "react";
import { collection, getDocsFromServer } from "firebase/firestore";
import { auth, db } from "./firebase";
import { givenOf } from "./admin";
import { changeGiven } from "./given";

/** Email ырасталганга чейин алынган токен бир саатка чейин «ырасталган эмес» деп турат, база ошого ишенет: андайда жаңысын алат. */
async function readAll() {
  const user = auth.currentUser;
  const { claims } = await user.getIdTokenResult();
  if (!claims.email_verified) await user.getIdToken(true);
  // Серверден гана: getDocs байланыш жокто ката бербей, бош тизме кайтарат.
  const [shared, given] = await Promise.all([getDocsFromServer(collection(db, "shared")), getDocsFromServer(collection(db, "given"))]);
  const debts = new Map(given.docs.map((d) => [d.id, givenOf(d.data())]));
  // Админдин өзү тизмеге да, жалпы эсепке да кирбейт.
  return shared.docs.filter((d) => d.id !== user.uid).map((d) => ({ id: d.id, data: d.data(), given: debts.get(d.id) ?? [] }));
}

/**
 * Админ үчүн бардык колдонуучулардын көчүрмөлөрү (shared.js) жана аларга кошкон карыздары (given.js).
 * Алардын өз документтери админге жабык.
 * status: "off" | "verify" | "loading" | "denied" | "net" | "ready"
 */
export function useEveryone(user, on) {
  const [state, setState] = useState({ status: "off", docs: [] });
  const [attempt, setAttempt] = useState(0);
  const uid = user?.uid;
  useEffect(() => {
    if (!on) {
      setState({ status: "off", docs: [] });
      return undefined;
    }
    if (!auth.currentUser?.emailVerified) {
      setState({ status: "verify", docs: [] });
      return undefined;
    }
    let alive = true;
    // Кайра окуганда мурунку тизме көрүнүп турат.
    setState((now) => (now.status === "ready" ? now : { status: "loading", docs: [] }));
    readAll()
      .then((docs) => alive && setState({ status: "ready", docs }))
      .catch((error) => alive && setState({ status: error?.code === "permission-denied" ? "denied" : "net", docs: [] }));
    return () => { alive = false; };
  }, [uid, on, attempt]);

  const give = async (id, change) => {
    const given = await changeGiven(id, change);
    setState((now) => ({ ...now, docs: now.docs.map((d) => (d.id === id ? { ...d, given } : d)) }));
  };
  return { ...state, give, reload: () => setAttempt((n) => n + 1) };
}
