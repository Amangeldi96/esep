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

/** Пайдасы жалпы эсепке кошулбай, өзүнчө эсептелген папкабы. */
export const isSeparate = (separate, name) => Boolean(name) && separate.some((n) => sameName(n, name));
export const setSeparate = (separate, name, on) => [...separate.filter((n) => !sameName(n, name)), ...(on ? [name] : [])];

export function renameFolder({ folders, tenders, separate = [] }, from, to) {
  return {
    folders: folderNames(folders, tenders).map((n) => (sameName(n, from) ? to : n)),
    tenders: tenders.map((t) => (inFolder(t, from) ? { ...t, company: to } : t)),
    separate: separate.map((n) => (sameName(n, from) ? to : n))
  };
}

/** Папка өчөт, ичиндеги тендерлер калат — папкасыз болуп. */
export function removeFolder({ folders, tenders, separate = [] }, name) {
  return {
    folders: folderNames(folders, tenders).filter((n) => !sameName(n, name)),
    tenders: tenders.map((t) => (inFolder(t, name) ? { ...t, company: "" } : t)),
    separate: setSeparate(separate, name, false)
  };
}
