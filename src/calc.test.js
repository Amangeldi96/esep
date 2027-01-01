import test from "node:test";
import assert from "node:assert/strict";
import { calcTender, FAILED, statusOf, parseMoney, parsePercent, summarize } from "./calc.js";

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
  assert.deepEqual(r, { tax: 5000, afterTax: 995000, profit: 195000, share30: 58500, rest70: 136500 });
  assert.equal(calcTender({ won: 100, taxRate: 0, expense: 500 }).share30, 0);
});

test("эсептешилген тендер карызга каршы кошулбайт", () => {
  const tenders = [
    { num: 1, won: 1000, taxRate: 0, expense: 0, closedInCash: true },
    { num: 2, won: 2000, taxRate: 0, expense: 0, closedInCash: false }
  ];
  const s = summarize(tenders, [{ amount: 500 }]);
  assert.equal(s.totalShare, 900);
  assert.equal(s.openShare, 600);
  assert.equal(s.left, 100);
  assert.equal(s.cleared, true);
});

test("ишке ашпаган тендердин үлүшү эсепке кирбейт", () => {
  const ok = { num: 1, won: 1000, taxRate: 0, expense: 0 };
  const s = summarize([ok, { num: 2, won: 5000, taxRate: 0, expense: 0, status: FAILED }], [{ amount: 100 }]);
  assert.equal(s.list.length, 2);
  assert.equal(s.totalShare, 300);
  assert.equal(s.openShare, 300);
  assert.equal(s.left, 200);
  assert.equal(statusOf({}), "Жеткирилүүдө");
  assert.equal(statusOf({ status: FAILED }), FAILED);
});
