// Папка — компаниянын аты. Тендер папкага өзүнүн company талаасы менен байланат,
// ошондуктан мурда жазылган компаниялар өзү эле папка болуп чыгат.
export const sameName = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();

/** Түзүлгөн папкалар + тендерлердеги компаниялар, кайталанбай. */
export function folderNames(folders, tenders) {
  const names = [];
  for (const raw of [...folders, ...tenders.map((t) => t.company)]) {
    const name = String(raw || "").trim();
    if (name && !names.some((n) => sameName(n, name))) names.push(name);
  }
  return names;
}

export const inFolder = (tender, name) => sameName(tender.company, name);

export function renameFolder({ folders, tenders }, from, to) {
  return {
    folders: folderNames(folders, tenders).map((n) => (sameName(n, from) ? to : n)),
    tenders: tenders.map((t) => (inFolder(t, from) ? { ...t, company: to } : t))
  };
}

/** Папка өчөт, ичиндеги тендерлер калат — папкасыз болуп. */
export function removeFolder({ folders, tenders }, name) {
  return {
    folders: folderNames(folders, tenders).filter((n) => !sameName(n, name)),
    tenders: tenders.map((t) => (inFolder(t, name) ? { ...t, company: "" } : t))
  };
}
