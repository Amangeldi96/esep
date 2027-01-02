import test from "node:test";
import assert from "node:assert/strict";
import { calcTender, lotsOf, packLots, DELIVERED, DELIVERING, FAILED, restored, statusOf, toneOf, WAITING, withStatus, parseMoney, parsePercent, summarize } from "./calc.js";

test("сумманын ар кандай жазылышы", () => {
  const cases = {
    "1350000": 1350000, "1 350 000": 1350000, "1.350.000": 1350000, "1,350,000": 1350000,
    "1350000,50": 1350000.5, "1.350.000,50": 1350000.5, "1,350,000.50": 1350000.5,
    "1.350": 1350, "20000 сом": 20000, "0,125": 0.125, "82825.5": 82825.5, "0": 0
  };
  for (const [text, value] of Object.entries(cases)) assert.equal(parseMoney(text), value, text);
  for (const bad of ["", "abc", "-5", "1.35.000", "1,2.3,4", "12a", "5."]) assert.ok(Number.isNaN(parseMoney(bad)), bad);
});

test("пайыз", () => {
  assert.equal(parsePercent("0,5"), 0.5);
  assert.equal(parsePercent("0.125"), 0.125);
  assert.ok(Number.isNaN(parsePercent("")));
});

test("тендердин үлүшү", () => {
  const r = calcTender({ won: 1000000, taxRate: 0.5, expense: 800000 });
  assert.deepEqual(r, { tax: 5000, afterTax: 995000, profit: 195000, share: 58500, rest: 136500 });
  assert.equal(calcTender({ won: 100, taxRate: 0, expense: 500 }).share, 0);
});

test("баардык үлүш карызга каршы кошулат, эски «эсептешилди» белгиси таасир этпейт", () => {
  const tenders = [
    { num: 1, won: 1000, taxRate: 0, expense: 0, closedInCash: true },
    { num: 2, won: 2000, taxRate: 0, expense: 0, closedInCash: false }
  ];
  const s = summarize(tenders, [{ amount: 500 }]);
  assert.equal(s.totalShare, 900);
  assert.equal(s.left, 400);
  assert.equal(s.cleared, true);
});

test("ишке ашпаган тендердин үлүшү эсепке кирбейт", () => {
  const ok = { num: 1, won: 1000, taxRate: 0, expense: 0 };
  const s = summarize([ok, { num: 2, won: 5000, taxRate: 0, expense: 0, status: FAILED }], [{ amount: 100 }]);
  assert.equal(s.list.length, 2);
  assert.equal(s.totalShare, 300);
  assert.equal(s.left, 200);
  assert.equal(statusOf({}), "Жеткирилүүдө");
  assert.equal(statusOf({ status: FAILED }), FAILED);
});

test("үлүштүн пайызы ар бир тендерде өзүнчө", () => {
  const base = { won: 1000, taxRate: 0, expense: 0 };
  assert.deepEqual([calcTender(base).share, calcTender(base).rest], [300, 700]);
  assert.deepEqual([calcTender({ ...base, shareRate: 50 }).share, calcTender({ ...base, shareRate: 50 }).rest], [500, 500]);
  assert.equal(calcTender({ ...base, shareRate: 0 }).share, 0);
  assert.equal(calcTender({ ...base, shareRate: 12.5 }).share, 125);
  assert.equal(summarize([{ num: 1, ...base }, { num: 2, ...base, shareRate: 50 }], []).totalShare, 800);
});

test("күтүлүп жаткан тендердин үлүшү эсепке кирбейт, абалы алмашса кирет", () => {
  const t = { num: 1, won: 1000, taxRate: 0, expense: 0, status: WAITING };
  assert.equal(toneOf(t), "waiting");
  assert.equal(summarize([t], []).totalShare, 0);
  assert.equal(summarize([withStatus(t, DELIVERING)], []).totalShare, 300);
  assert.equal(restored(withStatus(t, FAILED)).status, WAITING);
});

test("ишке ашпаган тендер мурунку абалына кайтат", () => {
  const t = { num: 1, won: 5, status: DELIVERED };
  const back = restored(withStatus(t, FAILED));
  assert.deepEqual([back.status, back.won, back.statusBefore], [DELIVERED, 5, ""]);
  assert.equal(restored(withStatus(withStatus(t, FAILED), FAILED)).status, DELIVERED);
  assert.equal(restored({ status: FAILED }).status, DELIVERING);
  assert.equal(restored(t), t);
});

test("лоттор: жыйындысы goods менен won'до, эски тендерде бир лот", () => {
  const lots = [{ name: "А", sum: 100.1 }, { name: "Б", sum: 200.2 }];
  const t = packLots(lots);
  assert.deepEqual([t.goods, t.won], ["А; Б", 300.3]);
  assert.deepEqual(lotsOf(t), lots);
  assert.deepEqual(packLots([lots[0]]), { goods: "А", won: 100.1, lots: [] });
  assert.deepEqual(lotsOf({ goods: "В", won: 5 }), [{ name: "В", sum: 5 }]);
  assert.deepEqual(lotsOf({ ...t, won: 999 }), [{ name: "А; Б", sum: 999 }]);
});

test("өзүнчө папканын үлүшү жалпы эсепке кошулбайт", () => {
  const base = { won: 1000, taxRate: 0, expense: 0 };
  const s = summarize([{ num: 1, company: "А", ...base }, { num: 2, company: "Б", ...base }, { num: 3, ...base }], [{ amount: 100 }], ["б"]);
  assert.equal(s.totalShare, 600);
  assert.equal(s.apartShare, 300);
  assert.equal(s.left, 500);
  assert.equal(s.list.length, 3);
});
