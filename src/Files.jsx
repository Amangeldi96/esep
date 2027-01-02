import React, { useState } from "react";
import { DownloadButton } from "./DownloadButton";
import { FileViewer } from "./FileViewer";
import { CloseIcon, PlusIcon, RetryIcon, TrashIcon } from "./icons";
import { tr } from "./i18n";
import { extOf, MAX_MB, pickFiles, sizeText, thumbOf } from "./upload";

export const uploadProblem = (code) => {
  if (code === "big") return tr("Файл өтө чоң, {n} МБдан ашпасын.", { n: MAX_MB });
  if (code === "net") return tr("Интернет жок, жүктөлгөн жок.");
  return tr("Cloudinary бул файлды кабыл алган жок.");
};

export function Badge({ file }) {
  const thumb = thumbOf(file);
  const ext = extOf(file.name);
  return (
    <span className={`file-badge ${ext}`} aria-hidden="true">
      {ext.slice(0, 4).toUpperCase() || "•"}
      {thumb && <img src={thumb} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />}
    </span>
  );
}

/** Тендердин файлдары: басканда ачылат, жаңысы ылдыйкы саптан кошулат. */
export function Files({ files, jobs, canEdit, onAdd, onRetry, onDrop, onDelete }) {
  const [viewing, setViewing] = useState(null);
  const [failed, setFailed] = useState({}); // id → ката тексти
  if (!canEdit && !files.length) return null;
  return (
    <section>
      <h2 className="group-title">{tr("Файлдар")}</h2>
      <div className="group files">
        {files.map((f) => (
          <div className="file" key={f.id}>
            <button type="button" className="file-main" onClick={() => setViewing(f)}>
              <Badge file={f} />
              <span><b>{f.name}</b>{failed[f.id] ? <small className="bad" role="alert">{failed[f.id]}</small> : <small>{sizeText(f.size)}</small>}</span>
            </button>
            <DownloadButton file={f} className="file-tool" label={tr("«{name}» файлын жүктөп алуу", { name: f.name })} onProblem={(text) => setFailed((all) => ({ ...all, [f.id]: text }))} />
            {canEdit && <button type="button" className="file-tool quiet" aria-label={tr("«{name}» файлын өчүрүү", { name: f.name })} onClick={() => onDelete(f)}><TrashIcon /></button>}
          </div>
        ))}
        {jobs.map((j) => (
          <div className="file" key={j.id}>
            <div className="file-main">
              <Badge file={{ name: j.file.name }} />
              <span>
                <b>{j.file.name}</b>
                {j.error
                  ? <small className="bad" role="alert">{uploadProblem(j.error)}</small>
                  : <><small>{tr("Жүктөлүүдө, {n}%", { n: Math.round(j.part * 100) })}</small><i className="file-bar"><i style={{ width: `${j.part * 100}%` }} /></i></>}
              </span>
            </div>
            {j.error && j.error !== "big" && <button type="button" className="file-tool quiet" aria-label={tr("Кайра жүктөө")} onClick={() => onRetry(j)}><RetryIcon /></button>}
            <button type="button" className="file-tool quiet" aria-label={tr("Жүктөөнү токтотуу")} onClick={() => onDrop(j.id)}><CloseIcon /></button>
          </div>
        ))}
        {canEdit && (
          <button type="button" className="file-add" onClick={() => pickFiles(onAdd)}>
            <span className="file-badge add"><PlusIcon /></span>
            {tr("Файл кошуу")}
          </button>
        )}
      </div>
      {viewing && <FileViewer file={viewing} onClose={() => setViewing(null)} />}
    </section>
  );
}
