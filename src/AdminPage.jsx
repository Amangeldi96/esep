import React, { useState } from "react";
import { sendEmailVerification } from "firebase/auth";
import { auth } from "./firebase";
import { findUsers } from "./admin";
import { dayText } from "./dates";
import { CloseIcon, SearchIcon } from "./icons";
import { getLang, tr } from "./i18n";
import { useWide } from "./TenderTable";
import { sizeText } from "./upload";

/** Email ырасталмайынча база админге ачылбайт: бөтөн киши ушул дарек менен катталып алса да кире албайт. */
function Verify({ onDone }) {
  const [state, setState] = useState("idle"); // idle | busy | sent | waiting | failed
  const send = async () => {
    setState("busy");
    try {
      auth.languageCode = "ru";
      await sendEmailVerification(auth.currentUser);
      setState("sent");
    } catch {
      setState("failed");
    }
  };
  const check = async () => {
    setState("busy");
    try {
      await auth.currentUser.reload();
      if (!auth.currentUser.emailVerified) return setState("waiting");
      await auth.currentUser.getIdToken(true); // эрежелер ырасталганын жаңы токенден көрөт
      return onDone();
    } catch {
      return setState("failed");
    }
  };
  const note = {
    sent: tr("Кат жөнөтүлдү. Ичиндеги шилтемени басып, ушул жерге кайтыңыз. Келбесе, спамды караңыз."),
    waiting: tr("Email азырынча ырасталган жок. Каттагы шилтемени басыңыз."),
    failed: tr("Ишке ашкан жок. Кайра аракет кылып көрүңүз.")
  }[state];
  return (
    <div className="group admin-gate">
      <h2>{tr("Email'иңизди ырастаңыз")}</h2>
      <p>{tr("Админ панель ырасталган email менен гана ачылат: {email}", { email: auth.currentUser.email })}</p>
      {note && <p role="status"><b>{note}</b></p>}
      <div className="admin-acts">
        <button type="button" className="btn primary" disabled={state === "busy"} onClick={send}>{tr("Кат жөнөтүү")}</button>
        <button type="button" className="btn secondary" disabled={state === "busy"} onClick={check}>{tr("Ырастадым, текшерүү")}</button>
      </div>
    </div>
  );
}

/** Админге база ачылбай турганда: email ырастоо же эмне болгону. status — useEveryone'дон. */
export function AdminGate({ status, onRetry }) {
  if (status === "verify") return <Verify onDone={onRetry} />;
  if (status === "empty") {
    return (
      <div className="group admin-gate">
        <h2>{tr("Азырынча колдонуучу көрүнбөйт")}</h2>
        <p>{tr("Колдонуучу ЭСЕПтин жаңы версиясын бир жолу ачканда ушул жерге өзү кошулат. Мурунку жазуулары сакталуу.")}</p>
        <div className="admin-acts">
          <button type="button" className="btn primary" onClick={onRetry}>{tr("Кайра жүктөө")}</button>
        </div>
      </div>
    );
  }
  const denied = status === "denied";
  return (
    <div className="group admin-gate" role="alert">
      <h2>{denied ? tr("База админге ачыла элек") : tr("Тизме жүктөлгөн жок")}</h2>
      <p>{denied ? tr("Firebase эрежелерине админдин уруксаты кошулушу керек.") : tr("Интернет байланышын текшериңиз.")}</p>
      <div className="admin-acts"><button type="button" className="btn primary" onClick={onRetry}>{tr("Кайра жүктөө")}</button></div>
    </div>
  );
}

export const nameOf = (r) => r.name || r.email || tr("Аты белгисиз");
const underOf = (r) => (r.name && r.email ? r.email : r.id);
const day = (iso) => dayText(getLang(), iso) || "—";

function UserTable({ rows, onOpen }) {
  return (
    <table className="even admin-table">
      <thead>
        <tr>
          <th scope="col">№</th>
          <th scope="col">{tr("Колдонуучу")}</th>
          <th scope="col">{tr("Катталган күнү")}</th>
          <th scope="col">{tr("Акыркы өзгөртүү")}</th>
          <th scope="col" className="end">{tr("Тендерлер")}</th>
          <th scope="col" className="end">{tr("Карыздар")}</th>
          <th scope="col" className="end">{tr("Файлдар")}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={r.id}>
            <td className="quiet">{i + 1}</td>
            <td className="admin-who"><b><button type="button" onClick={() => onOpen(r.id)}>{nameOf(r)}</button></b><small>{underOf(r)}</small></td>
            <td className="quiet">{day(r.joined)}</td>
            <td className="quiet">{day(r.changed)}</td>
            <td className="end">{r.tenders}</td>
            <td className="end">{r.debts}</td>
            <td className="end">{r.files}{r.bytes > 0 && <small>{sizeText(r.bytes)}</small>}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const UserCards = ({ rows, onOpen }) => (
  <div className="group">
    {rows.map((r) => (
      <button type="button" className="row" key={r.id} onClick={() => onOpen(r.id)}>
        <span>
          <b>{nameOf(r)}</b>
          <small>{underOf(r)}</small>
          <small>{tr("{t} тендер, {d} карыз, {f} файл", { t: r.tenders, d: r.debts, f: r.files })}</small>
          <small>{tr("Акыркы өзгөртүү")}: {day(r.changed)}</small>
        </span>
      </button>
    ))}
  </div>
);

/** Катталгандардын тизмеси, админдин «Профилинде». */
export function PeopleList({ rows, onOpen }) {
  const wide = useWide();
  const [query, setQuery] = useState("");
  const found = findUsers(rows, query);
  return (
    <section className="admin-list">
      <div className="page-head">
        <h2>{tr("Катталгандар")}</h2>
        <p role="status">{query.trim() ? tr("Табылды: {n}", { n: found.length }) : tr("{n} колдонуучу", { n: rows.length })}</p>
      </div>
      <div className="search">
        <SearchIcon />
        <input type="text" inputMode="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck="false" aria-label={tr("Колдонуучу издөө")} placeholder={tr("Аты же email")} value={query} onChange={(e) => setQuery(e.target.value)} />
        {query && <button type="button" aria-label={tr("Тазалоо")} onClick={() => setQuery("")}><CloseIcon /></button>}
      </div>
      {!found.length && <div className="group"><div className="empty">{tr("Эч нерсе табылган жок.")}</div></div>}
      {found.length > 0 && (wide ? <div className="tt-card"><UserTable rows={found} onOpen={onOpen} /></div> : <UserCards rows={found} onOpen={onOpen} />)}
    </section>
  );
}
