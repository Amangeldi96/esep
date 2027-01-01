import test from "node:test";
import assert from "node:assert/strict";
import { folderNames, inFolder, removeFolder, renameFolder } from "./folderList.js";

const data = { folders: ["Альфа", "Бош"], tenders: [{ num: 1, company: "альфа " }, { num: 2, company: "Бета" }, { num: 3 }] };

test("папкалар кайталанбайт, эски компаниялар да чыгат", () => {
  assert.deepEqual(folderNames(data.folders, data.tenders), ["Альфа", "Бош", "Бета"]);
  assert.ok(inFolder(data.tenders[0], "Альфа"));
  assert.ok(inFolder(data.tenders[2], ""));
});

test("атын өзгөртүү ичиндеги тендерлерди кошо алып барат", () => {
  const next = renameFolder(data, "Альфа", "Гамма");
  assert.deepEqual(next.folders, ["Гамма", "Бош", "Бета"]);
  assert.equal(next.tenders[0].company, "Гамма");
  assert.equal(next.tenders[1].company, "Бета");
});

test("папка өчсө, тендерлер жоголбойт", () => {
  const next = removeFolder(data, "Бета");
  assert.deepEqual(next.folders, ["Альфа", "Бош"]);
  assert.equal(next.tenders.length, 3);
  assert.equal(next.tenders[1].company, "");
});
