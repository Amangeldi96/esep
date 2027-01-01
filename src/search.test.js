import test from "node:test";
import assert from "node:assert/strict";
import { matches } from "./search.js";

const words = ["26100828660638", "ЭтноСервис", "Сетка мак", "15-октябрь, 2026", "Жеткирилди"];
test("издөө: номер, компания, товар, дата жана абалы боюнча", () => {
  for (const q of ["", "  ", "0638", "2610 0828 6606", "этно", "СЕТКА", "сетка этно", "октябрь", "15-окт", "жеткирилди"]) assert.ok(matches(q, words), q);
  for (const q of ["9999", "сетка кагаз", "утулган"]) assert.ok(!matches(q, words), q);
  assert.ok(matches("елка", ["Ёлка", undefined, null]));
});
