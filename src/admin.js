import { debtDay, isoFrom } from "./dates.js";
import { isSeparate } from "./folderList.js";
import { matches } from "./search.js";

// Админдин email'инин SHA-256 изи: репозиторий ачык, дарек ал жерде көрүнбөсүн.
// Бул баракты гана көрсөтөт. Чыныгы уруксатты Firestore эрежелери берет.
const ADMIN = "bd85867fd051a1b4b955c30487e4a324ea7b1f406b80deee2c4a01c2b2fae10e";

export async function isAdminEmail(email) {
  if (!email || !globalThis.crypto?.subtle) return false;
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(email.trim().toLowerCase()));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("") === ADMIN;
}

const listOf = (v) => (Array.isArray(v) ? v : []);
const textOf = (v) => (typeof v === "string" ? v : "");
const dayOf = (v) => {
  const at = new Date(textOf(v) || NaN);
  return Number.isNaN(at.getTime()) ? "" : isoFrom(at);
};

/** Колдонуучунун документинен таблицанын сабы: сандар гана, тендердин мазмуну менен суммалары жок. */
export function userRow(id, data, given = []) {
  const tenders = listOf(data?.tenders);
  const debts = listOf(data?.debts);
  const files = tenders.flatMap((t) => listOf(t?.files));
  return {
    id,
    name: textOf(data?.name),
    email: textOf(data?.email),
    joined: dayOf(data?.joinedAt),
    changed: dayOf(data?.updatedAt) || debts.map(debtDay).sort().pop() || "",
    changedAt: textOf(data?.updatedAt),
    tenders: tenders.length,
    debts: debts.length + given.length,
    files: files.length,
    bytes: files.reduce((sum, f) => sum + (Number(f?.size) || 0), 0)
  };
}

/**
 * Админге бериле турган көчүрмө. «Өзүнчө эсеп» деп белгиленген папка ээсине гана тиешелүү:
 * аты да, тендерлери да, файлдары да, суммасы да, андай папка бар экени да көчүрмөгө кирбейт.
 */
export function sharedCopy({ email, name, joinedAt, tenders, debts, folders, separate }) {
  const mine = listOf(separate);
  return {
    email: textOf(email),
    name: textOf(name),
    joinedAt: textOf(joinedAt),
    tenders: listOf(tenders).filter((t) => !isSeparate(mine, t?.company)),
    debts: listOf(debts),
    folders: listOf(folders).filter((f) => !isSeparate(mine, f))
  };
}

const objects = (v) => listOf(v).filter((x) => x && typeof x === "object");

/** Админ кошкон карыздардын документинен тизме; given — колдонуучунун өзүнүкүнөн айырмалоочу белги, базага жазылбайт. */
export const givenOf = (data) => objects(data?.debts).map((d) => ({ id: textOf(d.id), label: textOf(d.label), amount: Number(d.amount) || 0, day: textOf(d.day), given: true }));

/** Бир колдонуучунун эсеби, бузук жазуулары жок. */
export const ledgerOf = ({ id, data, given = [] }) => {
  return { id, tenders: objects(data?.tenders), debts: [...objects(data?.debts), ...given], folders: listOf(data?.folders), separate: listOf(data?.separate) };
};

/** Акыркы өзгөрткөнү өйдөдө. */
export const byChange = (rows) => [...rows].sort((a, b) => b.changedAt.localeCompare(a.changedAt) || a.email.localeCompare(b.email));
export const findUsers = (rows, query) => rows.filter((r) => matches(query, [r.name, r.email, r.id]));
