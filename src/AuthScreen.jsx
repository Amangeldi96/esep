import React, { useEffect, useRef, useState } from "react";
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword, updateProfile } from "firebase/auth";
import { auth } from "./firebase";
import { EyeIcon, LockIcon, MailIcon, PersonIcon } from "./icons";
import { getLang, LANGS, setLang, tr, useLang } from "./i18n";

function getAuthErrorMessage(code, resetting) {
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
      return resetting
        ? tr("Кат жөнөтүлгөн жок. Кайра аракет кылып көрүңүз.")
        : tr("Кирүү ишке ашкан жок. Кайра аракет кылып көрүңүз.");
  }
}

/** Иконкадагы үч катмар. Катталууда ажырайт, сырсөздү калыбына келтирүүдө үстүнкүсү көтөрүлөт. */
const Layers = ({ id, className }) => (
  <svg className={className} viewBox="0 0 300 300" aria-hidden="true">
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff" />
        <stop offset="1" stopColor="#c9b4ff" />
      </linearGradient>
    </defs>
    {["low", "mid", "high"].map((name) => (
      <path key={name} className={name} fill={`url(#${id})`} d="M138 76 31 130q-13 7 0 14l107 54q12 6 24 0l107-54q13-7 0-14L162 76q-12-6-24 0Z" />
    ))}
  </svg>
);

function AuthField({ id, icon, label, children, ...input }) {
  return (
    <div className="auth-field">
      {icon}
      <div>
        <label htmlFor={id}>{label}</label>
        <input id={id} {...input} onChange={(e) => input.onChange(e.target.value)} />
      </div>
      {children}
    </div>
  );
}

const MIN_PASS = 6;

export function AuthScreen({ onName }) {
  useLang();
  const [mode, setMode] = useState("login"); // "login" | "register" | "reset"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const panel = useRef(null);
  const joining = mode === "register";
  const resetting = mode === "reset";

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

  const fail = (text) => {
    setError(text);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    panel.current?.animate?.(
      [0, -9, 8, -5, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })),
      { duration: 380, easing: "ease-out" }
    );
  };

  const submit = async (e) => {
    e.preventDefault();
    if (joining && !name.trim()) return fail(tr("Атыңызды жазыңыз."));
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return fail(tr("Email'иңизди толук жазыңыз, мисалы: example@mail.com"));
    if (!resetting && !pass) return fail(tr("Сырсөзүңүздү жазыңыз."));
    if (joining && pass.length < MIN_PASS) return fail(tr("Сырсөз кеминде 6 белгиден турушу керек."));
    setError("");
    setBusy(true);
    try {
      if (resetting) {
        auth.languageCode = "ru"; // каттын тили: Firebase'де кыргызча үлгү жок болушу мүмкүн
        await sendPasswordResetEmail(auth, email.trim());
        setSent(true);
      } else if (joining) {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), pass);
        onName(name.trim());
        await updateProfile(cred.user, { displayName: name.trim() });
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), pass);
      }
    } catch (err) {
      // Катталбаган email'ди ачыкка чыгарбайбыз: бирдей жооп берилет.
      if (resetting && err?.code === "auth/user-not-found") setSent(true);
      else fail(getAuthErrorMessage(err?.code, resetting));
    } finally {
      setBusy(false);
    }
  };

  const choose = (next) => {
    setMode(next);
    setError("");
    setSent(false);
    setShow(false);
  };

  const mail = (
    <AuthField id="a-email" icon={<MailIcon />} label="Email" type="text" inputMode="email" autoComplete={joining ? "email" : "username"} autoCapitalize="off" autoCorrect="off" spellCheck="false" placeholder="example@mail.com" value={email} onChange={setEmail} />
  );

  return (
    <main className={`auth ${joining ? "joining" : ""} ${resetting ? "resetting" : ""}`}>
      <Layers id="layer-back" className="auth-back" />
      <div className="auth-lang" role="group" aria-label={tr("Тил")}>
        {LANGS.map((l) => (
          <button key={l.id} type="button" lang={l.id} aria-pressed={getLang() === l.id} aria-label={l.label} onClick={() => { setLang(l.id); setError(""); }}>{l.short}</button>
        ))}
      </div>

      <div className="auth-stage">
        <Layers id="layer" className="auth-layers" />
        <h1>ЭСЕП</h1>
        <p>{tr("Тендер. Пайда. Көзөмөл.")}</p>
      </div>

      <div className="auth-glass" ref={panel}>
        {resetting ? (
          <div className="auth-title">
            <h2>{sent ? tr("Кат жөнөтүлдү") : tr("Сырсөздү калыбына келтирүү")}</h2>
            <p>
              {sent
                ? tr("{email} дареги менен аккаунт болсо, кат бир нече мүнөттө келет. Ичиндеги шилтемеден жаңы сырсөз коёсуз. Келбесе, спамды караңыз.", { email: email.trim() })
                : tr("Email'иңизди жазыңыз, жаңы сырсөз коё турган шилтеме жөнөтөбүз.")}
            </p>
          </div>
        ) : (
          <div className="auth-tabs">
            <button type="button" aria-pressed={!joining} onClick={() => choose("login")}>{tr("Кирүү")}</button>
            <button type="button" aria-pressed={joining} onClick={() => choose("register")}>{tr("Катталуу")}</button>
          </div>
        )}

        {sent ? (
          <div className="auth-form">
            <button className="auth-go" type="button" onClick={() => choose("login")}>{tr("Кирүүгө кайтуу")}</button>
            <button className="auth-link" type="button" onClick={() => setSent(false)}>{tr("Башка email жазуу")}</button>
          </div>
        ) : (
          <form onSubmit={submit} onInput={() => setError("")} className="auth-form" noValidate>
            {joining && (
              <AuthField id="a-name" icon={<PersonIcon />} label={tr("Атыңыз")} type="text" autoComplete="name" value={name} onChange={setName} />
            )}
            {mail}
            {!resetting && (
              <AuthField id="a-pass" icon={<LockIcon />} label={tr("Сырсөз")} type={show ? "text" : "password"} autoComplete={joining ? "new-password" : "current-password"} autoCapitalize="off" autoCorrect="off" spellCheck="false" value={pass} onChange={setPass}>
                <button type="button" className="auth-eye" aria-label={show ? tr("Сырсөздү жашыруу") : tr("Сырсөздү көрсөтүү")} onClick={() => setShow((v) => !v)}><EyeIcon off={show} /></button>
              </AuthField>
            )}
            {joining && (
              <div className={`auth-meter ${pass.length >= MIN_PASS ? "full" : ""}`}>
                <span aria-hidden="true">{Array.from({ length: MIN_PASS }, (_, i) => <i key={i} className={i < pass.length ? "on" : ""} />)}</span>
                {pass.length >= MIN_PASS ? tr("Узундугу жетет") : tr("Кеминде 6 белги")}
              </div>
            )}
            {error && <div className="auth-error" role="alert">{error}</div>}
            <button className="auth-go" type="submit" disabled={busy}>
              {busy ? tr("Күтө туруңуз...") : resetting ? tr("Кат жөнөтүү") : joining ? tr("Аккаунт түзүү") : tr("Аккаунтка кирүү")}
            </button>
            {resetting && <button className="auth-link" type="button" onClick={() => choose("login")}>{tr("Кирүүгө кайтуу")}</button>}
            {mode === "login" && <button className="auth-link" type="button" onClick={() => choose("reset")}>{tr("Сырсөздү унуттум")}</button>}
          </form>
        )}
      </div>
    </main>
  );
}
