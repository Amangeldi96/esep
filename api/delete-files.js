// Vercel'дин сервер бөлүгү: тендердин файлын Cloudinary'ден өчүрөт.
// API Secret ушул жерде гана, Vercel'дин Environment Variables бөлүгүнөн окулат, браузерге чыкпайт.
import { createHash } from "node:crypto";

const CLOUD = "dl2c5vaas";
const PROJECT = "produk-d38e2";
const MAX = 100;

/** Cloudinary'нин кол тамгасы: параметрлер алфавит боюнча, аягында secret. */
export const sign = (params, secret) =>
  createHash("sha1").update(Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&") + secret).digest("hex");

/** Firestore REST жообунан колдонуучунун бардык файлдары: id → түрү (image, raw, video). */
export function ownFiles(document) {
  const list = (v) => v?.arrayValue?.values ?? [];
  const out = new Map();
  for (const t of list(document?.fields?.tenders)) {
    for (const f of list(t.mapValue?.fields?.files)) {
      const { id, url } = f.mapValue?.fields ?? {};
      const type = new RegExp(`^https://res\\.cloudinary\\.com/${CLOUD}/(image|raw|video)/upload/`).exec(url?.stringValue ?? "")?.[1];
      if (id?.stringValue && type) out.set(id.stringValue, type);
    }
  }
  return out;
}

const uidOf = (token) => {
  try {
    const { sub } = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
    return typeof sub === "string" && /^[\w-]{1,128}$/.test(sub) ? sub : null;
  } catch {
    return null;
  }
};

async function destroy(id, type, key, secret) {
  const params = { invalidate: "true", public_id: id, timestamp: String(Math.floor(Date.now() / 1000)) };
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/${type}/destroy`, {
    method: "POST",
    body: new URLSearchParams({ ...params, api_key: key, signature: sign(params, secret) })
  });
  const { result, error } = await res.json().catch(() => ({}));
  // Мурун эле өчүрүлгөн файл да максатка жетти дегендик.
  if (result === "ok" || result === "not found") return true;
  console.error("cloudinary destroy", res.status, error?.message ?? result);
  return false;
}

export default async function handler(req, res) {
  const reply = (status, body) => res.status(status).json(body);
  if (req.method !== "POST") return reply(405, { error: "method" });
  const key = process.env.CLOUDINARY_API_KEY?.trim();
  const secret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!key || !secret) return reply(503, { error: "setup" });

  const token = /^Bearer (.+)$/.exec(req.headers.authorization ?? "")?.[1] ?? "";
  const uid = uidOf(token);
  const ids = req.body?.ids;
  if (!uid) return reply(401, { error: "auth" });
  if (!Array.isArray(ids) || !ids.length || ids.length > MAX || !ids.every((x) => typeof x === "string")) return reply(400, { error: "ids" });

  try {
    // Токендин чындыгын Firestore өзү текшерет: жасалма болсо 401 кайтарат.
    const doc = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/users/${uid}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!doc.ok) return reply(doc.status === 401 ? 401 : 403, { error: "auth" });
    const own = ownFiles(await doc.json());
    if (!ids.every((id) => own.has(id))) return reply(403, { error: "owner" });
    const results = await Promise.all(ids.map((id) => destroy(id, own.get(id), key, secret)));
    return results.every(Boolean) ? reply(200, { ok: true }) : reply(502, { error: "cloud" });
  } catch (e) {
    console.error(e);
    return reply(502, { error: "cloud" });
  }
}
