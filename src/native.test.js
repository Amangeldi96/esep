import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

test("браузердин өз элементтери колдонулбайт", () => {
  const banned = /<select|<option|<datalist|type="(checkbox|radio|date|time|number|color|file|email)"|\srequired\b|\b(alert|confirm|prompt)\(/;
  for (const f of readdirSync("src").filter((x) => x.endsWith(".jsx"))) {
    const code = readFileSync(`src/${f}`, "utf8");
    assert.equal(code.match(banned)?.[0], undefined, f);
    for (const form of code.match(/<form[^\n]*/g) || []) assert.match(form, /noValidate/, f);
  }
});
