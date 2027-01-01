import test from "node:test";
import assert from "node:assert/strict";
import { lensPixel } from "./clearLens.js";

const lens = { x: 48, w: 59, h: 39, p: 1, track: { w: 63, h: 28 }, paper: [241, 240, 245], color: [101, 196, 102], dpr: 3 };

test("тунук айнек: тилкенин үстү жашыл, сырты ак, сары эч жерде жок", () => {
  const [r, g, b, a] = lensPixel(-10, 0, lens);
  assert.ok(g > r + 60 && g > b + 60 && a === 255);
  const out = lensPixel(20, 0, lens);
  assert.ok(Math.min(...out.slice(0, 3)) > 220);
  assert.equal(lensPixel(0, 30, lens), null);
  const grey = { ...lens, color: [197, 196, 200] };
  for (let x = -29; x < 30; x += 1) for (let y = -19; y < 20; y += 1) {
    const c = lensPixel(x, y, grey);
    if (c) assert.ok(Math.max(...c.slice(0, 3)) - Math.min(...c.slice(0, 3)) < 8);
  }
});
