import { tendersByDay } from "./dates.js";
import { isSeparate } from "./folderList.js";

// Акча эсептери жана сандарды окуу. Бул жерде React да, Firebase да жок.
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

export const DELIVERED = "Жеткирилди";
export const DELIVERING = "Жеткирилүүдө";
export const FAILED = "Ишке ашпады";
export const STATUSES = [DELIVERING, DELIVERED, FAILED];
export const statusOf = (t) => (STATUSES.includes(t?.status) ? t.status : DELIVERING);
/** Абалдын түсү: стилдеги класстын аты. */
export const toneOf = (t) => ({ [DELIVERED]: "done", [FAILED]: "failed" })[statusOf(t)] ?? "going";
/** Башкы беттеги санактын бөлүктөрү. */
export const TONES = [
  { tone: "done", label: "Бүткөндөр" },
  { tone: "going", label: "Жеткирилүүдө" },
  { tone: "failed", label: "Болбой калгандар" }
];
export const isFailed = (t) => statusOf(t) === FAILED;

// Тендер боюнча кармалып турган күрөө суммалары. 0 — жок дегенди билдирет.
export const GUARANTEES = [
  { id: "gopp", label: "ГОПП" },
  { id: "goik", label: "ГОИК" }
];

// Күрөөнүн абалы тендерде «goppState», «goikState» болуп сакталат.
export const GUARANTEE_STATES = [
  { id: "unpaid", label: "Төлөнө элек" },
  { id: "paid", label: "Төлөндү" },
  { id: "returned", label: "Кайтарылды" }
];
export const guaranteeState = (tender, id) =>
  GUARANTEE_STATES.find((s) => s.id === tender[`${id}State`]) ?? GUARANTEE_STATES[0];

export const fmt = (n) =>
  `${Number(n || 0).toLocaleString("ru-RU", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} сом`;

const clean = (val) => String(val ?? "").replace(/сом/gi, "").replace(/[\s\u00a0\u202f']/g, "");
const toNumber = (s) => (/^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN);

/**
 * Сумманы окуйт: «1 350 000», «1.350.000», «1,350,000», «1350000,50», «1.350.000,50».
 * Бир белгиден кийин так үч цифра турса — ал миңдиктерди бөлөт («1.350» = 1350).
 * Түшүнүксүз болсо NaN кайтарат.
 */
export function parseMoney(val) {
  if (typeof val === "number") return Number.isFinite(val) ? val : NaN;
  const s = clean(val);
  if (!/^\d[\d.,]*$/.test(s)) return NaN;
  const marks = s.match(/[.,]/g) || [];
  if (!marks.length) return Number(s);

  const last = marks[marks.length - 1];
  const mixed = new Set(marks).size > 1;
  const lastCount = marks.filter((m) => m === last).length;
  const at = s.lastIndexOf(last);
  const head = s.slice(0, at);
  const tail = s.slice(at + 1);
  const grouped = (text) => /^\d{1,3}([.,]\d{3})*$/.test(text);

  if (mixed) {
    if (lastCount > 1 || !grouped(head)) return NaN;
    return toNumber(`${head.replace(/[.,]/g, "")}.${tail}`);
  }
  if (lastCount > 1) return grouped(s) ? Number(s.replace(/[.,]/g, "")) : NaN;
  if (tail.length === 3 && /^[1-9]\d{0,2}$/.test(head)) return Number(head + tail);
  return toNumber(`${head}.${tail}`);
}

/** Пайыз: «0,5» жана «0.5» бирдей. */
export function parsePercent(val) {
  return toNumber(clean(val).replace("%", "").replace(",", "."));
}

const safe = (val) => {
  const n = parseMoney(val);
  return Number.isFinite(n) ? n : 0;
};

// Үлүш ар бир тендерде өзүнчө жазылат; мурда кошулгандарында жок, алар 30% болчу.
export const DEFAULT_SHARE = 30;
export const shareRate = (t) => (Number.isFinite(t?.shareRate) ? t.shareRate : DEFAULT_SHARE);

export function calcTender(t) {
  const won = safe(t.won);
  const rate = typeof t.taxRate === "number" ? t.taxRate : parsePercent(t.taxRate) || 0;
  const tax = round2(won * (rate / 100));
  const afterTax = round2(won - tax);
  const profit = round2(afterTax - safe(t.expense));
  const share = round2(Math.max(0, profit) * (shareRate(t) / 100));
  const rest = round2(Math.max(0, profit) - share);
  return { tax, afterTax, profit, share, rest };
}

export const sumOf = (items, key) => round2(items.reduce((sum, x) => sum + x[key], 0));

/** separate — пайдасы өзүнчө эсептелген папкалар: алардын үлүшү жалпы эсепке жана карызга кошулбайт. */
export function summarize(tenders, debts, separate = []) {
  const list = tendersByDay(tenders).map((t) => {
    const item = { t, ...calcTender(t) };
    // Ишке ашпаган тендерден үлүш жок. Суммалары өзүндө калат: абалы кайтарылса, эсеп да кайтат.
    return isFailed(t) ? { ...item, share: 0, rest: 0 } : item;
  });
  const sum = (items) => round2(items.reduce((s, x) => s + x.share, 0));
  const apart = list.filter((x) => isSeparate(separate, x.t.company));
  const totalShare = sum(list.filter((x) => !apart.includes(x)));
  const debt = round2(debts.reduce((s, d) => s + safe(d.amount), 0));
  return {
    list,
    totalShare,
    apartShare: sum(apart),
    debt,
    remainingDebt: round2(Math.max(0, debt - totalShare)),
    cleared: totalShare >= debt,
    left: round2(totalShare - debt)
  };
}
