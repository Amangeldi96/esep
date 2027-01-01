import React, { useState } from "react";
import { CloseIcon, DownloadIcon } from "./icons";
import { tr } from "./i18n";
import { Sheet } from "./Sheet";
import { downloadOf, previewOf } from "./upload";

/** PDF барактары бирден ачылат: мурунку барак көрүнгөндө кийинкиси суралат, аягы жетсе токтойт. */
function Pages({ preview, zoom, name }) {
  const [count, setCount] = useState(1);
  const [state, setState] = useState("loading"); // loading | ok | bad
  const total = preview.pages;
  const shown = total ? Math.min(count, total) : count;
  return (
    <>
      {Array.from({ length: shown }, (_, i) => (
        <img
          key={i}
          src={preview.page(i + 1)}
          alt={total > 1 ? `${name}, ${i + 1}` : name}
          className={zoom ? "zoom" : ""}
          onLoad={() => {
            setState("ok");
            if (i + 1 === count && preview.kind === "pdf" && (!total || count < total)) setCount(count + 1);
          }}
          onError={(e) => {
            if (i === 0) setState("bad");
            e.currentTarget.hidden = true;
          }}
        />
      ))}
      {state === "loading" && <p className="viewer-note">{tr("Ачылууда...")}</p>}
      {state === "bad" && <p className="viewer-note">{tr("Файл ачылган жок. Интернетти текшериңиз же жүктөп алыңыз.")}</p>}
    </>
  );
}

/** Файлды программанын ичинде көрсөтөт: сүрөт, PDF, Word, Excel, PowerPoint. */
export function FileViewer({ file, onClose }) {
  const [zoom, setZoom] = useState(false);
  const preview = previewOf(file);
  const paged = preview.kind === "image" || preview.kind === "pdf";
  return (
    <Sheet
      title={file.name}
      className="viewer"
      onClose={onClose}
      tools={(
        <>
          <a className="viewer-tool" href={downloadOf(file)} target="_blank" rel="noopener noreferrer" aria-label={tr("Жүктөп алуу")}><DownloadIcon /></a>
          <button className="viewer-tool" type="button" aria-label={tr("Жабуу")} onClick={onClose}><CloseIcon /></button>
        </>
      )}
    >
      {paged && (
        <div className="viewer-body" onClick={() => setZoom(!zoom)}>
          <Pages preview={preview} zoom={zoom} name={file.name} />
        </div>
      )}
      {preview.kind === "office" && (
        <div className="viewer-body">
          <p className="viewer-note">{tr("Ачылууда...")}</p>
          <iframe src={preview.src} title={file.name} />
        </div>
      )}
      {preview.kind === "none" && (
        <div className="viewer-body">
          <p className="viewer-note">{tr("Бул түрдөгү файл терезеде ачылбайт. Жүктөп алып, телефондон ачыңыз.")}</p>
          <a className="btn primary viewer-get" href={downloadOf(file)} target="_blank" rel="noopener noreferrer">{tr("Жүктөп алуу")}</a>
        </div>
      )}
    </Sheet>
  );
}
