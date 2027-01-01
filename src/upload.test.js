import test from "node:test";
import assert from "node:assert/strict";
import { downloadOf, extOf, isTooBig, sizeText, thumbOf, toRecord } from "./upload.js";

test("файлдын өлчөмү жана түрү", () => {
  assert.equal(sizeText(213), "1 КБ");
  assert.equal(sizeText(2.4 * 1024 * 1024), "2,4 МБ");
  assert.equal(extOf("Келишим.v2.PDF"), "pdf");
  assert.equal(extOf("атсыз"), "");
  assert.equal(isTooBig(10 * 1024 * 1024), false);
  assert.equal(isTooBig(10 * 1024 * 1024 + 1), true);
});

test("Cloudinary жообу: undefined жок, HEIC ачылчу түргө өтөт", () => {
  const u = "https://res.cloudinary.com/x/image/upload/v1/a.";
  const pdf = toRecord({ public_id: "a", resource_type: "image", format: "pdf", secure_url: `${u}pdf`, bytes: 5 }, "К.pdf", 5);
  assert.equal(pdf.image, false);
  assert.equal(thumbOf(pdf), null);
  const heic = toRecord({ public_id: "a", resource_type: "image", format: "heic", secure_url: `${u}heic`, bytes: 5 }, "IMG.heic", 5);
  assert.equal(heic.url, `${u}jpg`);
  assert.match(thumbOf(heic), /upload\/c_fill/);
  assert.equal(downloadOf(pdf), "https://res.cloudinary.com/x/image/upload/fl_attachment/v1/a.pdf");
  const raw = toRecord({ public_id: "b.docx", resource_type: "raw", secure_url: "https://x/raw/upload/b.docx" }, "b.docx", 7);
  assert.ok(Object.values({ ...raw, ...pdf }).every((v) => v !== undefined));
});
