import React, { useEffect, useState } from "react";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from "firebase/auth";
import { auth } from "./firebase";
import { tr } from "./i18n";

function getAuthErrorMessage(code) {
  switch (code) {
    case "auth/invalid-email":
      return tr("Email дареги туура эмес жазылды.");
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return tr("Email же сырсөз туура эмес.");
    case "auth/email-already-in-use":
      return tr("Бул email менен аккаунт мурунтан эле бар.");
    case "auth/weak-password":
      return tr("Сырсөз кеминде 6 белгиден турушу керек.");
    case "auth/too-many-requests":
      return tr("Өтө көп аракет болду. Бир аздан кийин кайра кириңиз.");
    case "auth/network-request-failed":
      return tr("Интернет байланышын текшериңиз.");
    default:
      return tr("Кирүү ишке ашкан жок. Кайра аракет кылып көрүңүз.");
  }
}

/** Иконкадагы үч катмар. Катталууда катмарлар ажырайт, кирүүдө жыйылат. */
const Layers = () => (
  <svg className="auth-layers" viewBox="0 0 300 300" aria-hidden="true">
    <defs>
      <linearGradient id="layer" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff" />
        <stop offset="1" stopColor="#c9b4ff" />
      </linearGradient>
    </defs>
    {["low", "mid", "high"].map((name) => (
      <path key={name} className={name} fill="url(#layer)" d="M138 76 31 130q-13 7 0 14l107 54q12 6 24 0l107-54q13-7 0-14L162 76q-12-6-24 0Z" />
    ))}
  </svg>
);

export function AuthScreen({ onName }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const joining = mode === "register";

  // Телефондун жогорку тилкеси да ушул экрандын түсүндө болсун.
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    const before = meta?.content;
    meta?.setAttribute("content", "#4a22ee");
    document.documentElement.classList.add("on-auth");
    return () => {
      meta?.setAttribute("content", before);
      document.documentElement.classList.remove("on-auth");
    };
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (joining) {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), pass);
        if (name.trim()) {
          onName(name.trim());
          await updateProfile(cred.user, { displayName: name.trim() });
        }
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), pass);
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
    <main className={`auth ${joining ? "joining" : ""}`}>
      <div className="auth-stage">
        <Layers />
        <h1>ЭСЕП</h1>
        <p>{tr("Тендер. Пайда. Көзөмөл.")}</p>
      </div>
      <div className="auth-glass">
        <div className="auth-tabs">
          <button type="button" aria-pressed={!joining} onClick={() => choose("login")}>{tr("Кирүү")}</button>
          <button type="button" aria-pressed={joining} onClick={() => choose("register")}>{tr("Катталуу")}</button>
        </div>
        <form onSubmit={submit}>
          {joining && (
            <label>
              <span>{tr("Атыңыз")}</span>
              <input id="a-name" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />
            </label>
          )}
          <label>
            <span>Email</span>
            <input id="a-email" type="email" autoComplete="email" placeholder="example@mail.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            <span>{tr("Сырсөз")}</span>
            <input id="a-pass" type="password" autoComplete={joining ? "new-password" : "current-password"} placeholder={tr("Кеминде 6 белги")} value={pass} onChange={(e) => setPass(e.target.value)} required />
          </label>
          {error && <div className="auth-error" role="alert">{error}</div>}
          <button className="auth-go" type="submit" disabled={busy}>
            {busy ? tr("Күтө туруңуз...") : joining ? tr("Аккаунт түзүү") : tr("Кирүү")}
          </button>
        </form>
      </div>
    </main>
  );
}
