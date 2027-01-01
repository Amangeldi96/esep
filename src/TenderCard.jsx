import React from "react";
import { fmt, isFailed, statusOf, toneOf } from "./calc";
import { CopyButton } from "./CopyButton";
import { dayText, tenderDay } from "./dates";
import { CheckIcon, CloseIcon, TruckIcon } from "./icons";
import { getLang, tr } from "./i18n";
import { tenderName } from "./records";

const SIGNS = { going: TruckIcon, done: CheckIcon, failed: CloseIcon };

/** Тендердин картасы: жолу ал кайсы жерге келгенин көрсөтөт. about — номердин астындагы сөз. */
export function TenderCard({ item, about, copy, onOpen }) {
  const { t, share } = item;
  const tone = toneOf(t);
  const Sign = SIGNS[tone];
  return (
    <div className={`tender-row ${tone}`}>
      <div className="tender-top">
        <div>
          <span className="tender-code">
            <button type="button" className="row-hit code" onClick={onOpen}>{tenderName(t)}</button>
            {copy && t.code && <CopyButton text={t.code} />}
          </span>
          {about && <small>{about}</small>}
        </div>
        {!isFailed(t) && <span className="sum">{fmt(share)}</span>}
      </div>
      <div className="road" aria-hidden="true"><i><Sign /></i></div>
      <div className="tender-foot">
        <small>{dayText(getLang(), tenderDay(t))}</small>
        <small className="state-text">{tr(statusOf(t))}</small>
      </div>
    </div>
  );
}
