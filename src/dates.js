// Күндөр «2026-12-31» түрүндө сакталат: убакыт алкагы алмашса да жылбайт.
const NAMES = {
  ky: {
    months: ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"],
    week: ["Дш", "Шш", "Шр", "Бш", "Жм", "Иш", "Жш"],
    day: (d, m, y) => `${d}-${NAMES.ky.months[m].toLowerCase()}, ${y}`
  },
  ru: {
    months: ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"],
    week: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
    genitive: ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"],
    day: (d, m, y) => `${d} ${NAMES.ru.genitive[m]} ${y}`
  }
};

const pad = (n) => String(n).padStart(2, "0");
export const isoOf = (y, m, d) => {
  const at = new Date(y, m, d);
  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
};
export const isoFrom = (date) => isoOf(date.getFullYear(), date.getMonth(), date.getDate());
export const todayIso = (shift = 0) => {
  const now = new Date();
  return isoOf(now.getFullYear(), now.getMonth(), now.getDate() + shift);
};
export const partsOf = (iso) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  return match ? { y: +match[1], m: +match[2] - 1, d: +match[3] } : null;
};

export const weekNames = (lang) => NAMES[lang].week;
export const monthTitle = (lang, y, m) => `${NAMES[lang].months[m]} ${y}`;
export function dayText(lang, iso) {
  const p = partsOf(iso);
  return p ? NAMES[lang].day(p.d, p.m, p.y) : "";
}

/** Күндүн кичинекей белгиси: { d: 21, m: "дек" } */
export function dayBadge(lang, iso) {
  const p = partsOf(iso);
  return p ? { d: p.d, m: NAMES[lang].months[p.m].slice(0, 3).toLowerCase() } : null;
}

/** Айдын торчосу: дүйшөмбүдөн башталат, айга кирбеген уячалар null. */
export function monthCells(y, m) {
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;
  const count = new Date(y, m + 1, 0).getDate();
  return [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => isoOf(y, m, i + 1))];
}

/** Карыздын күнү: тандалганы, болбосо эски жазуунун түзүлгөн убактысынан. */
export function debtDay(debt) {
  if (partsOf(debt?.day)) return debt.day;
  const made = /^d_(\d{13})$/.exec(debt?.id || "");
  return made ? isoFrom(new Date(Number(made[1]))) : "";
}

/** Тендердин күнү; мурда кошулгандарында жок болушу мүмкүн. */
export const tenderDay = (t) => (partsOf(t?.day) ? t.day : "");

/** Жаңысы өйдөдө. Күнү бирдей болсо кийин кошулганы өйдө, күнү жоктор эң ылдыйда. */
const newestFirst = (items, dayOf) => items
  .map((item, at) => ({ item, at, day: dayOf(item) }))
  .sort((a, b) => b.day.localeCompare(a.day) || b.at - a.at)
  .map((x) => x.item);
export const debtsByDay = (debts) => newestFirst(debts, debtDay);
export const tendersByDay = (tenders) => newestFirst([...tenders].sort((a, b) => a.num - b.num), tenderDay);
