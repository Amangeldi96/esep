import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { ru } from "./ru.js";

const files = readdirSync("src").filter((f) => f.endsWith(".jsx"));
const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();

test("ар бир сөздүн орусчасы бар", () => {
  for (const f of files) {
    const code = readFileSync(`src/${f}`, "utf8");
    for (const [, key] of code.matchAll(/\btr\("([^"]+)"/g)) assert.ok(key in ru, `${f}: «${key}»`);
  }
});

test("которулган сапта ошол эле орундар бар", () => {
  for (const [ky, text] of Object.entries(ru)) assert.equal(holes(text), holes(ky), ky);
});

test("которулбай калган кыргызча сап жок", () => {
  for (const f of files) {
    const code = readFileSync(`src/${f}`, "utf8")
      .replace(/const NAV_ITEMS = \[[\s\S]*?\];/, "")
      .replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/ .*$/gm, "")
      .replace(/\btr\("[^"]*"/g, "").replace(/ЭСЕП/g, "");
    assert.equal(code.match(/.*[А-Яа-яӨөҮүҢң].*/)?.[0], undefined, f);
  }
});
