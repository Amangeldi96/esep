import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import handler, { sign } from "../api/delete-files.js";

const str = (stringValue) => ({ stringValue });
const arr = (values) => ({ arrayValue: { values } });
const map = (fields) => ({ mapValue: { fields } });
const file = (id, type) => map({ id: str(id), url: str(`https://res.cloudinary.com/dl2c5vaas/${type}/upload/v1/${id}`) });
const ledger = { fields: { tenders: arr([map({ num: { integerValue: "1" } }), map({ files: arr([file("a", "image"), file("b.docx", "raw")]) })]) } };
const token = `x.${Buffer.from(JSON.stringify({ sub: "u1" })).toString("base64url")}.y`;

async function call({ ids = ["a"], auth = `Bearer ${token}`, keys = true, doc = 200, result = "ok" } = {}) {
  process.env.CLOUDINARY_API_KEY = keys ? "123" : "";
  process.env.CLOUDINARY_API_SECRET = keys ? "abcd" : "";
  const sent = [];
  const real = globalThis.fetch;
  const log = console.error;
  console.error = () => {};
  globalThis.fetch = async (url, opt) => {
    if (url.includes("firestore")) return Response.json(ledger, { status: doc });
    sent.push({ url, ...Object.fromEntries(opt.body) });
    return Response.json({ result });
  };
  let status;
  await handler({ method: "POST", headers: { authorization: auth }, body: { ids } }, { status: (s) => ((status = s), { json: () => {} }) });
  globalThis.fetch = real;
  console.error = log;
  return { status, sent };
}

test("файл туура түрү жана кол тамгасы менен өчөт", async () => {
  const { status, sent } = await call({ ids: ["a", "b.docx"] });
  assert.equal(status, 200);
  assert.match(sent[0].url, /\/image\/destroy$/);
  assert.match(sent[1].url, /\/raw\/destroy$/);
  const s = sent[1];
  assert.equal(s.signature, createHash("sha1").update(`invalidate=true&public_id=b.docx&timestamp=${s.timestamp}abcd`).digest("hex"));
  assert.equal(s.signature, sign({ timestamp: s.timestamp, public_id: "b.docx", invalidate: "true" }, "abcd"));
  assert.equal((await call({ result: "not found" })).status, 200);
});

test("бөтөн файл, жасалма кирүү, ачкыч жок: эч нерсе өчпөйт", async () => {
  for (const [opt, want] of [
    [{ ids: ["a", "бөтөн"] }, 403], [{ doc: 401 }, 401], [{ doc: 403 }, 403], [{ auth: "" }, 401],
    [{ ids: [] }, 400], [{ ids: [{}] }, 400], [{ keys: false }, 503]
  ]) {
    const { status, sent } = await call(opt);
    assert.equal(status, want, JSON.stringify(opt));
    assert.equal(sent.length, 0);
  }
  assert.equal((await call({ result: "error" })).status, 502);
});
