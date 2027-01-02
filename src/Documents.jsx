import React, { useEffect, useRef, useState } from "react";
import { DownloadButton } from "./DownloadButton";
import { FileBody } from "./FileViewer";
import { Badge, uploadProblem } from "./Files";
import { BackIcon, CloseIcon, FolderIcon, NextIcon, PaperIcon, PlusIcon, RetryIcon, SearchIcon, TrashIcon } from "./icons";
import { tr } from "./i18n";
import { tenderName } from "./records";
import { matches } from "./search";
import { Sheet } from "./Sheet";
import { Pick } from "./TenderTable";
import { coverOf, pickFiles, sizeText } from "./upload";

const ALL = null; // «Бардык файлдар»; "" — папкасы жоктор
const folderOf = (f) => f.folder || "";
const same = (a, b) => a.toLowerCase() === b.toLowerCase();

const MovePick = ({ file, folders, onMove }) => (
  <Pick
    icon={<FolderIcon />}
    label={tr("Папкага жылдыруу")}
    value={folderOf(file)}
    options={[{ id: "", label: tr("Папкасыз") }, ...folders.map((n) => ({ id: n, label: n }))]}
    onChange={onMove}
  />
);

function Card({ file, folders, canEdit, onView, onMove, onDelete }) {
  const [problem, setProblem] = useState("");
  const cover = coverOf(file);
  return (
    <li className="doc">
      <button type="button" className="doc-open" onClick={onView}>
        <span className="doc-cover"><Badge file={{ name: file.name }} />{cover && <img src={cover} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />}</span>
        <b title={file.name}>{file.name}</b>
        <small>{[sizeText(file.size), folderOf(file)].filter(Boolean).join(" · ")}</small>
      </button>
      {problem && <small className="doc-bad" role="alert">{problem}</small>}
      <div className="doc-tools">
        {canEdit && folders.length > 0 && <MovePick file={file} folders={folders} onMove={onMove} />}
        <DownloadButton file={file} className="doc-tool" label={tr("«{name}» файлын жүктөп алуу", { name: file.name })} onProblem={setProblem} />
        {canEdit && <button type="button" className="doc-tool bad" aria-label={tr("«{name}» файлын өчүрүү", { name: file.name })} onClick={onDelete}><TrashIcon /></button>}
      </div>
    </li>
  );
}

/** Ачык файл: папкалар сол жакта калат. onNext жок болсо кийинки файл жок. */
function OpenFile({ file, folders, canEdit, onBack, onNext, onMove, onDelete }) {
  const [problem, setProblem] = useState("");
  return (
    <section className="docs-view">
      <header>
        <button type="button" className="doc-tool" aria-label={tr("Артка")} title={tr("Артка")} onClick={onBack}><BackIcon /></button>
        <Badge file={{ name: file.name }} />
        <div><b title={file.name}>{file.name}</b><small>{[folderOf(file), sizeText(file.size)].filter(Boolean).join(" · ")}</small></div>
        <div className="doc-tools">
          {canEdit && folders.length > 0 && <MovePick file={file} folders={folders} onMove={onMove} />}
          <DownloadButton file={file} className="doc-tool" label={tr("Жүктөп алуу")} onProblem={setProblem} />
          {onNext && <button type="button" className="doc-tool" aria-label={tr("Кийинки файл")} title={tr("Кийинки файл")} onClick={onNext}><NextIcon /></button>}
          {canEdit && <button type="button" className="doc-tool bad" aria-label={tr("Өчүрүү")} title={tr("Өчүрүү")} onClick={onDelete}><TrashIcon /></button>}
        </div>
      </header>
      {problem && <div className="form-error viewer-error" role="alert">{problem}</div>}
      <FileBody file={file} onProblem={setProblem} />
    </section>
  );
}

const Job = ({ job, onRetry, onDrop }) => (
  <li className="doc">
    <span className="doc-cover"><Badge file={{ name: job.file.name }} /></span>
    <b title={job.file.name}>{job.file.name}</b>
    {job.error
      ? <small className="doc-bad" role="alert">{uploadProblem(job.error)}</small>
      : <><small>{tr("Жүктөлүүдө, {n}%", { n: Math.round(job.part * 100) })}</small><i className="file-bar"><i style={{ width: `${job.part * 100}%` }} /></i></>}
    <div className="doc-tools">
      {job.error && job.error !== "big" && <button type="button" className="doc-tool" aria-label={tr("Кайра жүктөө")} onClick={onRetry}><RetryIcon /></button>}
      <button type="button" className="doc-tool" aria-label={tr("Жүктөөнү токтотуу")} onClick={onDrop}><CloseIcon /></button>
    </div>
  </li>
);

/**
 * Компьютердеги файлдар терезеси. Файлдын папкасы өзүндө «folder» болуп, бош папкалар тендерде «fileFolders» болуп сакталат.
 * onChange(fn) — fn тендердин { files, fileFolders } жаңы маанисин кайтарат.
 */
export function Documents({ tender, uploads, canEdit, onChange, onDelete, onClose }) {
  const [at, setAt] = useState(ALL);
  const [query, setQuery] = useState("");
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const [viewing, setViewing] = useState(null); // ачык файлдын id'си
  const [over, setOver] = useState(false);
  const depth = useRef(0); // сүйрөлгөн файл ички элементтерден өткөндө да эсептен чыкпасын

  const files = tender.files ?? [];
  const jobs = uploads.jobs.filter((j) => j.num === tender.num);
  const folders = [];
  for (const n of [...(tender.fileFolders ?? []), ...files.map(folderOf), ...jobs.map(folderOf)]) if (n && !folders.some((x) => same(x, n))) folders.push(n);
  const inside = (f) => at === ALL || same(folderOf(f), at);
  const found = files.filter((f) => inside(f) && matches(query, [f.name, folderOf(f)]));
  const loose = files.filter((f) => !folderOf(f)).length;
  const open = files.find((f) => f.id === viewing);
  const next = found[(found.indexOf(open) + 1) % found.length];
  const move = (id, folder) => onChange((t) => ({ files: (t.files ?? []).map((x) => (x.id === id ? { ...x, folder } : x)) }));
  const title = at === ALL ? tr("Бардык файлдар") : at || tr("Папкасыз");

  useEffect(() => {
    if (at && !folders.some((n) => same(n, at))) setAt(ALL);
  });

  const add = (picked) => {
    setViewing(null); // жүктөлүп жатканы тизмеден көрүнсүн
    uploads.add(tender.num, picked, at || "");
  };
  const accept = () => {
    const next = name.trim();
    if (next) {
      const old = folders.find((n) => same(n, next));
      if (!old) onChange((t) => ({ fileFolders: [...(t.fileFolders ?? []), next] }));
      setAt(old ?? next);
      setViewing(null);
    }
    setName("");
    setNaming(false);
  };
  const dropFolder = () => {
    jobs.filter((j) => same(folderOf(j), at)).forEach((j) => uploads.drop(j.id));
    onChange((t) => ({
      files: (t.files ?? []).map((f) => (same(folderOf(f), at) ? { ...f, folder: "" } : f)),
      fileFolders: (t.fileFolders ?? []).filter((n) => !same(n, at))
    }));
    setAt(ALL);
  };
  const hasFiles = (e) => canEdit && [...e.dataTransfer.types].includes("Files");
  const drag = {
    onDragEnter: (e) => { if (hasFiles(e)) { e.preventDefault(); depth.current += 1; setOver(true); } },
    onDragOver: (e) => hasFiles(e) && e.preventDefault(),
    onDragLeave: (e) => { if (hasFiles(e) && --depth.current <= 0) { depth.current = 0; setOver(false); } },
    onDrop: (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth.current = 0;
      setOver(false);
      const dropped = [...e.dataTransfer.files];
      if (dropped.length) add(dropped);
    }
  };
  const Side = ({ id, icon, label, count }) => (
    <button type="button" className="docs-side" aria-pressed={at === id} onClick={() => { setAt(id); setViewing(null); }}>{icon}<span>{label}</span><i>{count}</i></button>
  );

  return (
    <Sheet
      title={`${tr("Документтер")}: ${tenderName(tender)}`}
      className="docs"
      onClose={() => (open ? setViewing(null) : onClose())}
      head={(
        <header className="docs-head">
          <div>
            <h2>{tr("Документтер")}<span className="code">{tenderName(tender)}</span></h2>
            <p>{[tender.company, tender.goods].filter(Boolean).join(" · ") || "—"}</p>
          </div>
          {canEdit && <button type="button" className="tt-act add" onClick={() => pickFiles(add)}><PlusIcon />{tr("Файл кошуу")}</button>}
          <button type="button" className="docs-close" aria-label={tr("Жабуу")} onClick={onClose}><CloseIcon /></button>
        </header>
      )}
    >
      <div className="docs-body">
        <nav className="docs-nav" aria-label={tr("Папкалар")}>
          <div className="docs-search">
            <SearchIcon />
            <input type="text" autoComplete="off" aria-label={tr("Файл издөө")} placeholder={tr("Файл издөө")} value={query} onChange={(e) => { setQuery(e.target.value); setViewing(null); }} />
          </div>
          {Side({ id: ALL, icon: <PaperIcon />, label: tr("Бардык файлдар"), count: files.length })}
          {folders.map((n) => <React.Fragment key={n}>{Side({ id: n, icon: <FolderIcon />, label: n, count: files.filter((f) => same(folderOf(f), n)).length })}</React.Fragment>)}
          {folders.length > 0 && loose > 0 && Side({ id: "", icon: <FolderIcon />, label: tr("Папкасыз"), count: loose })}
          {canEdit && (naming
            ? (
              <input
                className="docs-name"
                type="text"
                autoComplete="off"
                autoFocus
                aria-label={tr("Папканын аты")}
                placeholder={tr("Папканын аты")}
                value={name}
                onChange={(e) => setName(e.target.value.slice(0, 60))}
                onKeyDown={(e) => e.key === "Enter" && accept()}
                onBlur={accept}
              />
            )
            : <button type="button" className="docs-new" onClick={() => setNaming(true)}><PlusIcon />{tr("Жаңы папка")}</button>)}
        </nav>
        {open ? (
          <OpenFile
            key={open.id}
            file={open}
            folders={folders}
            canEdit={canEdit}
            onBack={() => setViewing(null)}
            onNext={next && next !== open ? () => setViewing(next.id) : undefined}
            onMove={(folder) => move(open.id, folder)}
            onDelete={() => onDelete(open)}
          />
        ) : <section className={`docs-main ${over ? "over" : ""}`} {...drag}>
          <div className="docs-title">
            <h3>{title}</h3>
            <span>{tr("{n} файл", { n: found.length })}</span>
            {canEdit && at && <button type="button" onClick={dropFolder}>{tr("Папканы алып салуу")}</button>}
          </div>
          <ul className="docs-grid">
            {jobs.filter(inside).map((j) => <Job key={j.id} job={j} onRetry={() => uploads.retry(j)} onDrop={() => uploads.drop(j.id)} />)}
            {found.map((f) => (
              <Card
                key={f.id}
                file={f}
                folders={folders}
                canEdit={canEdit}
                onView={() => setViewing(f.id)}
                onMove={(folder) => move(f.id, folder)}
                onDelete={() => onDelete(f)}
              />
            ))}
          </ul>
          {query.trim() && !found.length
            ? <p className="docs-empty">{tr("Эч нерсе табылган жок.")}</p>
            : canEdit
              ? <button type="button" className="docs-drop" onClick={() => pickFiles(add)}><PlusIcon />{tr("Файлды ушул жерге сүйрөп келиңиз же басып тандаңыз")}</button>
              : !found.length && <p className="docs-empty">{tr("Файл жок.")}</p>}
        </section>}
      </div>
    </Sheet>
  );
}
