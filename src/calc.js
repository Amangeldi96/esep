import { tenderDay, tendersByDay } from "./dates.js";
import { isSeparate } from "./folderList.js";

// Акча эсептери жана сандарды окуу. Бул жерде React да, Firebase да жок.
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

export const WAITING = "Күтүлүүдө";
export const DELIVERED = "Жеткирилди";
export const DELIVERING = "Жеткирилүүдө";
export const FAILED = "Ишке ашпады";
export const STATUSES = [WAITING, DELIVERING, DELIVERED, FAILED];
export const statusOf = (t) => (STATUSES.includes(t?.status) ? t.status : DELIVERING);
/** Абалдын түсү: стилдеги класстын аты. */
export const toneOf = (t) => ({ [WAITING]: "waiting", [DELIVERED]: "done", [FAILED]: "failed" })[statusOf(t)] ?? "going";
/** Башкы беттеги санактын бөлүктөрү. */
export const TONES = [
  { tone: "done", label: "Бүткөндөр" },
  { tone: "going", label: "Жеткирилүүдө" },
  { tone: "waiting", label: "Күтүлүүдө" },
  { tone: "failed", label: "Утулгандар" }
];
export const isFailed = (t) => statusOf(t) === FAILED;
/** Жыйынтыгы чыга элек: утулган эмес, бирок акчасы эсепке азырынча кирбейт. */
export const isWaiting = (t) => statusOf(t) === WAITING;

/** Абалын алмаштырат. Ишке ашпай калганда мурунку абалы «statusBefore» болуп эсте калат. */
export function withStatus(t, status) {
  const now = statusOf(t);
  if (status === now) return { ...t, status };
  return { ...t, status, statusBefore: status === FAILED ? now : "" };
}
/** Ишке ашпаган тендерди мурунку абалына кайтарат; мурунку абалы белгисиз болсо — «Жеткирилүүдө». */
export const restored = (t) => (isFailed(t) ? withStatus(t, [WAITING, DELIVERED].includes(t.statusBefore) ? t.statusBefore : DELIVERING) : t);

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

/**
 * Бир нече лот «lots» болуп сакталат, goods менен won болсо алардын жыйындысы: эсептер жана карточкалар ошолорду окуйт.
 * Бир лоттуу (жана эски) тендерде lots бош.
 */
export function packLots(lots) {
  return {
    goods: lots.map((l) => l.name).filter(Boolean).join("; "),
    won: round2(lots.reduce((sum, l) => sum + l.sum, 0)),
    lots: lots.length > 1 ? lots : []
  };
}
/** Тендердин лоттору, эң аз дегенде бирөө. Жыйындысына дал келбеген эски lots эске алынбайт. */
export function lotsOf(t) {
  if (Array.isArray(t.lots) && t.lots.length > 1) {
    const { goods, won } = packLots(t.lots);
    if (won === safe(t.won) && goods === (t.goods || "")) return t.lots;
  }
  return [{ name: t.goods || "", sum: safe(t.won) }];
}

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
    // Ишке ашпаган жана жыйынтыгы күтүлгөн тендерден үлүш жок. Суммалары өзүндө калат: абалы кайтарылса, эсеп да кайтат.
    return isFailed(t) || isWaiting(t) ? { ...item, share: 0, rest: 0 } : item;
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

/**
 * Админдин башкы бети: бардык колдонуучулардын эсебинин жыйындысы. Ар кимиси өз папкалары менен өзүнчө эсептелип, анан кошулат.
 * who — кимдики экени, key — тизмеде кайталанбас аты: тендердин num'у ар бир колдонуучуда 1ден башталат.
 */
export function summarizeAll(ledgers) {
  const each = ledgers.map((l) => ({ l, calc: summarize(l.tenders, l.debts, l.separate) }));
  const items = each.flatMap(({ l, calc }) => calc.list.map((x) => ({ ...x, who: l.id, key: `${l.id}:${x.t.num}` })));
  const [totalShare, apartShare, debt] = ["totalShare", "apartShare", "debt"].map((key) => sumOf(each.map((x) => x.calc), key));
  return {
    list: items.sort((a, b) => tenderDay(b.t).localeCompare(tenderDay(a.t))),
    debts: each.flatMap(({ l }) => l.debts.map((d) => ({ ...d, who: l.id, key: `${l.id}:${d.id}` }))),
    each: new Map(each.map(({ l, calc }) => [l.id, calc])),
    totalShare,
    apartShare,
    debt,
    remainingDebt: round2(Math.max(0, debt - totalShare)),
    cleared: totalShare >= debt,
    left: round2(totalShare - debt)
  };
}
