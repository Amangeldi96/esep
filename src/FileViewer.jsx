import React, { useState } from "react";
import { DownloadButton } from "./DownloadButton";
import { CloseIcon } from "./icons";
import { tr } from "./i18n";
import { Sheet } from "./Sheet";
import { previewOf } from "./upload";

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

/** Файлдын өзү: сүрөт, PDF, Word, Excel, PowerPoint. Басканда чоңоёт. */
export function FileBody({ file, onProblem }) {
  const [zoom, setZoom] = useState(false);
  const preview = previewOf(file);
  if (preview.kind === "image" || preview.kind === "pdf") {
    return (
      <div className="viewer-body" onClick={() => setZoom(!zoom)}>
        <Pages preview={preview} zoom={zoom} name={file.name} />
      </div>
    );
  }
  if (preview.kind === "office") {
    return (
      <div className="viewer-body">
        <p className="viewer-note">{tr("Ачылууда...")}</p>
        <iframe src={preview.src} title={file.name} />
      </div>
    );
  }
  return (
    <div className="viewer-body">
      <p className="viewer-note">{tr("Бул түрдөгү файл терезеде ачылбайт. Жүктөп алып ачыңыз.")}</p>
      <DownloadButton file={file} className="btn primary viewer-get" onProblem={onProblem}>{tr("Жүктөп алуу")}</DownloadButton>
    </div>
  );
}

/** Файлды өзүнчө терезеде көрсөтөт (телефондо). */
export function FileViewer({ file, onClose }) {
  const [problem, setProblem] = useState("");
  return (
    <Sheet
      title={file.name}
      className="viewer"
      onClose={onClose}
      tools={(
        <>
          <DownloadButton file={file} className="viewer-tool get" label={tr("Жүктөп алуу")} onProblem={setProblem} />
          <button className="viewer-tool" type="button" aria-label={tr("Жабуу")} onClick={onClose}><CloseIcon /></button>
        </>
      )}
    >
      {problem && <div className="form-error viewer-error" role="alert">{problem}</div>}
      <FileBody file={file} onProblem={setProblem} />
    </Sheet>
  );
}
