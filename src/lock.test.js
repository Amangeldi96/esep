import test from "node:test";
import assert from "node:assert/strict";

const box = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), dump: () => [...m.values()].join() };
};
globalThis.localStorage = box();
globalThis.sessionStorage = box();
globalThis.window = {};
const { checkPin, deviceKind, dropLock, makeLock, readLock, waitAfter } = await import("./lock.js");

test("код: туурасы ачат, катасы ачпайт, өзү ачык сакталбайт", async () => {
  assert.equal(await makeLock({ uid: "u", email: "a@b" }, "4812"), false);
  assert.ok(!localStorage.dump().includes("4812"));
  assert.equal((await checkPin("u", "4812")).ok, true);
  assert.equal((await checkPin("u", "4813")).ok, false);
  assert.equal(readLock("башка"), null);
});

test("беш катадан кийин күттүрөт, ал убакта туура код да өтпөйт", async () => {
  for (let i = 0; i < 4; i += 1) assert.equal((await checkPin("u", "0000")).ok, false);
  const held = await checkPin("u", "4812");
  assert.equal(held.ok, false);
  assert.ok(held.until > Date.now());
  assert.deepEqual([4, 5, 6, 20].map(waitAfter), [0, 30000, 60000, 900000]);
  dropLock("u");
  assert.equal((await checkPin("u", "0000")).ok, true);
});

test("түзмөктүн түрү", () => {
  assert.equal(deviceKind("Mozilla/5.0 (iPhone; CPU iPhone OS 26_0)"), "face");
  assert.equal(deviceKind("Mozilla/5.0 (Linux; Android 15)"), "touch");
  assert.equal(deviceKind("Mozilla/5.0 (Windows NT 10.0)"), "code");
});
