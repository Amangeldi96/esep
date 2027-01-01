import React, { useState } from "react";
import { DownloadIcon } from "./icons";
import { tr } from "./i18n";
import { extOf, saveFile } from "./upload";

/** Басканда дароо жүктөйт: жаңы бет ачылбайт. onProblem — ката тексти, же "". */
export function DownloadButton({ file, className, label, onProblem, children }) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    onProblem("");
    try {
      await saveFile(file);
    } catch {
      onProblem(navigator.onLine && /^(pdf|zip)$/.test(extOf(file.url))
        ? tr("Cloudinary уруксат бербейт: Settings, Security бөлүгүнөн PDF and ZIP дегенди күйгүзүңүз.")
        : tr("Жүктөлгөн жок. Интернетти текшериңиз."));
    }
    setBusy(false);
  };
  return (
    <button type="button" className={className} aria-label={label} aria-busy={busy} disabled={busy} onClick={run}>
      {children ?? (busy ? <i className="ring" /> : <DownloadIcon />)}
    </button>
  );
}
