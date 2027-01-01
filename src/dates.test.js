import test from "node:test";
import assert from "node:assert/strict";
import { byDay, dayText, debtDay, isoOf, monthCells } from "./dates.js";

test("айдын торчосу дүйшөмбүдөн башталат", () => {
  const jan = monthCells(2027, 0); // 1-январь 2027 — жума
  assert.equal(jan.indexOf("2027-01-01"), 4);
  assert.equal(jan.at(-1), "2027-01-31");
  assert.equal(monthCells(2028, 1).at(-1), "2028-02-29");
});

test("ай жана жыл алмашуусу", () => {
  assert.equal(isoOf(2027, 0, 0), "2026-12-31");
  assert.equal(isoOf(2026, 12, 1), "2027-01-01");
});

test("күндүн жазылышы", () => {
  assert.equal(dayText("ky", "2026-12-31"), "31-декабрь, 2026");
  assert.equal(dayText("ru", "2026-12-31"), "31 декабря 2026");
  assert.equal(dayText("ky", ""), "");
});

test("карыздар күнү боюнча иреттелет, эскилери жоголбойт", () => {
  const list = [
    { id: "d1", label: "base" },
    { id: "a", day: "2027-01-02" },
    { id: "b", day: "2026-12-05" },
    { id: `d_${new Date(2026, 11, 20, 12).getTime()}` }
  ];
  assert.equal(debtDay(list[3]), "2026-12-20");
  assert.deepEqual(byDay(list).map((d) => debtDay(d)), ["", "2026-12-05", "2026-12-20", "2027-01-02"]);
});
