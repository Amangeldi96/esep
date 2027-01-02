import test from "node:test";
import assert from "node:assert/strict";
import { summarizeAll } from "./calc.js";
import { byChange, findUsers, givenOf, isAdminEmail, ledgerOf, userRow, sharedCopy } from "./admin.js";

test("башка email админ эмес", async () => {
  for (const email of ["", null, undefined, "someone@example.com"]) assert.equal(await isAdminEmail(email), false);
});

test("сапта сандар гана, тендердин мазмуну жок", () => {
  const row = userRow("u1", {
    name: "Азамат", email: "a@example.com", joinedAt: "Fri, 02 Jan 2026 06:00:00 GMT", updatedAt: "2026-12-30T06:00:00.000Z",
    tenders: [{ num: 1, won: 777, files: [{ id: "a", size: 100 }, { id: "b" }] }, { num: 2 }], debts: [{ id: "d" }]
  });
  assert.deepEqual([row.tenders, row.debts, row.files, row.bytes], [2, 1, 2, 100]);
  assert.equal(row.joined, "2026-01-02");
  assert.equal(row.changed, "2026-12-30");
  assert.ok(!JSON.stringify(row).includes("777"));
});

test("бош же бузук документ барактын ишин токтотпойт", () => {
  for (const data of [undefined, {}, { tenders: "x", debts: null, name: 5, updatedAt: "бузук" }, { tenders: [null] }]) {
    const row = userRow("u2", data);
    assert.equal(row.name, "");
    assert.equal(row.files, 0);
  }
});

test("акыркы өзгөрткөнү өйдөдө, издөө аты менен email'ден", () => {
  const rows = byChange([
    userRow("old", { email: "old@example.com", updatedAt: "2026-01-01T00:00:00.000Z" }),
    userRow("none", {}),
    userRow("new", { name: "Айгүл", updatedAt: "2026-12-01T00:00:00.000Z", tenders: [{}] })
  ]);
  assert.deepEqual(rows.map((r) => r.id), ["new", "old", "none"]);
  assert.deepEqual(findUsers(rows, "айгүл").map((r) => r.id), ["new"]);
  assert.deepEqual(findUsers(rows, "OLD@").map((r) => r.id), ["old"]);
});

test("жалпы эсеп: ар кимиси өзүнчө эсептелип кошулат, бирдей номерлер аралашпайт", () => {
  const t = (won, company) => ({ num: 1, won, company, taxRate: 0, expense: 0, shareRate: 50 });
  const all = summarizeAll([
    ledgerOf({ id: "a", data: { tenders: [t(1000, "Х"), null], debts: [{ id: "d", amount: 100 }], separate: ["Х"] } }),
    ledgerOf({ id: "b", data: { tenders: [t(400, "Х")], debts: [{ id: "d", amount: 50 }] } }),
    ledgerOf({ id: "c", data: undefined })
  ]);
  // «Х» папкасы a'да гана өзүнчө: b'нын ошондой эле аттагы папкасы жалпыга кирет.
  assert.deepEqual([all.totalShare, all.apartShare, all.debt, all.left], [200, 500, 150, 50]);
  assert.deepEqual(all.list.map((x) => x.key).sort(), ["a:1", "b:1"]);
  assert.deepEqual(all.debts.map((d) => d.key), ["a:d", "b:d"]);
  assert.equal(all.each.get("c").debt, 0);
});

test("өзүнчө эсептелген папка админдин көчүрмөсүнө кирбейт", () => {
  const data = {
    name: "Азамат", email: "a@example.com",
    tenders: [{ num: 1, won: 100, company: "Ачык" }, { num: 2, won: 999, company: " жашыруун ", goods: "Сыр", files: [{ id: "f", size: 5 }] }, { num: 3, won: 50 }],
    debts: [{ id: "d", amount: 10 }], folders: ["Ачык", "Жашыруун", "Жашыруун 2"], separate: ["Жашыруун", "жашыруун 2"]
  };
  const copy = sharedCopy(data);
  assert.deepEqual(copy.tenders.map((t) => t.num), [1, 3]);
  assert.deepEqual(copy.folders, ["Ачык"]);
  assert.ok(!("separate" in copy));
  assert.ok(!/жашыруун|Сыр|999/i.test(JSON.stringify(copy)));
  const row = userRow("a", copy);
  assert.deepEqual([row.tenders, row.files, row.debts], [2, 0, 1]);
  assert.equal(data.tenders.length, 3);
  // Firestore undefined кабыл албайт.
  assert.ok(Object.values(sharedCopy({})).every((v) => v !== undefined));
});

test("админ кошкон карыз колдонуучунун эсебине кошулат, белгиси менен", () => {
  const given = givenOf({ debts: [{ id: "a_1", label: "Насыя", amount: 300, day: "2026-12-01", башка: 1 }, null] });
  assert.deepEqual(given, [{ id: "a_1", label: "Насыя", amount: 300, day: "2026-12-01", given: true }]);
  const ledger = ledgerOf({ id: "u", data: { debts: [{ id: "d", amount: 100 }] }, given });
  assert.equal(summarizeAll([ledger]).debt, 400);
  assert.equal(userRow("u", { debts: [{ id: "d" }] }, given).debts, 2);
  assert.deepEqual(givenOf(undefined), []);
});
