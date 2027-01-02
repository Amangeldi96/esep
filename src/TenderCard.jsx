import React from "react";
import { fmt, isFailed, isWaiting, statusOf, toneOf, TONES } from "./calc";
import { CopyButton } from "./CopyButton";
import { dayText, tenderDay } from "./dates";
import { BackIcon, CloseIcon, SearchIcon, SIGNS } from "./icons";
import { getLang, tr } from "./i18n";
import { tenderAbout, tenderName } from "./records";
import { matches } from "./search";
import { TenderTable, useWide } from "./TenderTable";

/** Канчасы бүттү, жолдо, болбой калды. Басканда астындагы тизме ошолорду гана көрсөтөт, кайра басканда баарын. */
export function TenderCounts({ list, value, onChange }) {
  return (
    <div className="counts" role="group" aria-label={tr("Тендерлер")}>
      {TONES.map(({ tone, label }) => {
        const Sign = SIGNS[tone];
        return (
          <button key={tone} type="button" className={tone} aria-pressed={value === tone} onClick={() => onChange(value === tone ? null : tone)}>
            <span><i aria-hidden="true"><Sign /></i><b>{list.filter((x) => toneOf(x.t) === tone).length}</b></span>
            <small>{tr(label)}</small>
          </button>
        );
      })}
    </div>
  );
}

/** Тендердин картасы: жолу ал кайсы жерге келгенин көрсөтөт. about — номердин астындагы сөз. */
export function TenderCard({ item, about, onOpen }) {
  const { t, share } = item;
  const tone = toneOf(t);
  const Sign = SIGNS[tone];
  return (
    <div className={`tender-row ${tone}`}>
      <div className="tender-top">
        <div>
          <span className="tender-code">
            <button type="button" className="row-hit code" onClick={onOpen}>{tenderName(t)}</button>
            {t.code && <CopyButton text={t.code} />}
          </span>
          {about && <small>{about}</small>}
        </div>
        {!isFailed(t) && !isWaiting(t) && <span className="sum">{fmt(share)}</span>}
      </div>
      <div className="road" aria-hidden="true"><i><Sign /></i></div>
      <div className="tender-foot">
        <small>{dayText(getLang(), tenderDay(t))}</small>
        <small className="state-text">{tr(statusOf(t))}</small>
      </div>
    </div>
  );
}

/** Тендерлердин тизмеси: компьютерде таблица, телефондо карточкалар. board — таблицанын баскычтары жана чыпкалары. about(t) — карточкада номердин астындагы сөз. */
export function TenderList({ list, about, onOpen, board }) {
  if (useWide()) return <TenderTable list={list} {...board} />;
  return (
    <div className="tender-list">
      {list.map((x) => <TenderCard key={x.t.num} item={x} about={about(x.t)} onOpen={() => onOpen(x.t)} />)}
    </div>
  );
}

/** Бардык тендерлер, ишке ашпагандары да, өйдөсүндө издөө. */
export function AllTenders({ list, query, onQuery, onOpen, onBack, board }) {
  const found = list.filter(({ t }) => matches(query, [tenderName(t), t.company, t.org, t.goods, dayText(getLang(), tenderDay(t)), tr(statusOf(t))]));
  return (
    <>
      <div className="folder-head">
        <button type="button" className="round glass" aria-label={tr("Артка")} onClick={onBack}><BackIcon /></button>
        <div className="page-head">
          <h1>{tr("Бардык тендерлер")}</h1>
          <p role="status">{query.trim() ? tr("Табылды: {n}", { n: found.length }) : tr("{n} тендер", { n: list.length })}</p>
        </div>
      </div>
      <div className="search">
        <SearchIcon />
        <input
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck="false"
          aria-label={tr("Тендер издөө")}
          placeholder={tr("Номер, компания же товар")}
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        />
        {query && <button type="button" aria-label={tr("Тазалоо")} onClick={() => onQuery("")}><CloseIcon /></button>}
      </div>
      {found.length
        ? <TenderList list={found} about={tenderAbout} onOpen={onOpen} board={board} />
        : <div className="group"><div className="empty">{tr("Эч нерсе табылган жок.")}</div></div>}
    </>
  );
}
