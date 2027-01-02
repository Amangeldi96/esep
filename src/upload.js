// Тендердин файлдары Cloudinary'де турат. Бул эки ат жашыруун эмес; API Secret бул жерге эч качан жазылбайт.
const CLOUD = "dl2c5vaas";
const PRESET = "tenderfile";
const MB = 1024 * 1024;
export const MAX_MB = 10;
const SHRINK_FROM = 3 * MB;
const SHRINK_SIDE = 3000;

export const extOf = (name) => (/\.([a-z0-9]{1,5})$/i.exec(name ?? "")?.[1] ?? "").toLowerCase();
export const isTooBig = (size) => size > MAX_MB * MB;

/** 2,4 МБ сыяктуу жазуу; бирдиктери эки тилде бирдей. */
export const sizeText = (bytes) =>
  bytes >= MB ? `${(bytes / MB).toFixed(1).replace(".", ",")} МБ` : `${Math.max(1, Math.round(bytes / 1024))} КБ`;

/** Cloudinary жообунан тендерге сакталчу жазуу. Firestore undefined кабыл албайт. */
export function toRecord(res, name, size) {
  const heic = /^(heic|heif)$/.test(res.format ?? "");
  const image = res.resource_type === "image" && res.format !== "pdf";
  return {
    id: res.public_id,
    name,
    size: res.bytes || size || 0,
    url: heic ? res.secure_url.replace(/\.\w+$/, ".jpg") : res.secure_url,
    image,
    ...(res.format === "pdf" && res.pages > 0 && { pages: res.pages })
  };
}
// Ачпай, түзмөккө сактоочу шилтеме; аты Cloudinary'де сакталган баштапкы ат болот.
export const downloadOf = (file) => file.url.replace("/upload/", "/upload/fl_attachment/");
/** Жүктөлгөн файлдын аты: сүрөт JPG болуп сакталса, аты да .jpg болот. */
export function saveName(file) {
  const now = extOf(file.url);
  return file.image && now === "jpg" && !/^jpe?g$/.test(extOf(file.name)) ? `${file.name.replace(/\.\w{1,5}$/, "")}.jpg` : file.name;
}
/** Бетти алмаштырбай эле файлды түзмөккө сактайт. */
export async function saveFile(file) {
  const res = await fetch(downloadOf(file));
  if (!res.ok) throw new Error("refused");
  const url = URL.createObjectURL(await res.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = saveName(file);
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export const thumbOf = (file) => (file.image ? file.url.replace("/upload/", "/upload/c_fill,w_132,h_132,q_auto/") : null);

/** Файл терезесиндеги чоңураак сүрөтү: сүрөттүн өзү же PDF'тин биринчи барагы. */
export function coverOf(file) {
  const sized = (page) => file.url.replace("/upload/", `/upload/${page}c_fill,g_north,w_480,h_300,q_auto/`);
  if (file.image) return sized("");
  return /\/image\/upload\/.*\.pdf$/i.test(file.url) ? sized("pg_1,").replace(/\.pdf$/i, ".jpg") : null;
}

const OFFICE = /^(docx?|xlsx?|pptx?)$/;
/**
 * Терезеде кантип көрсөтүлөт. PDF'тин ар бир барагын Cloudinary сүрөт кылып берет:
 * iPhone терезенин ичинде PDF'тин биринчи барагын гана көрсөтөт.
 */
export function previewOf(file) {
  const sized = (extra) => file.url.replace("/upload/", `/upload/${extra}c_limit,w_1600,q_auto/`);
  if (file.image) return { kind: "image", pages: 1, page: () => sized("") };
  if (/\/image\/upload\/.*\.pdf$/i.test(file.url)) {
    return { kind: "pdf", pages: file.pages ?? 0, page: (n) => sized(`pg_${n},`).replace(/\.pdf$/i, ".jpg") };
  }
  if (OFFICE.test(extOf(file.url))) return { kind: "office", src: `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(file.url)}` };
  return { kind: "none" };
}

/** Телефондун файл тандоосун ачат. Браузердин өз баскычы экранда көрүнбөйт. */
export function pickFiles(onPick) {
  document.getElementById("file-pick")?.remove();
  const input = document.createElement("input");
  input.type = "file";
  input.id = "file-pick";
  input.multiple = true;
  input.hidden = true;
  input.onchange = () => {
    const files = [...input.files];
    input.remove();
    if (files.length) onPick(files);
  };
  document.body.append(input);
  input.click();
}

/** Чоң сүрөттү кичирейтет; болбой калса, түп нускасын кайтарат. */
async function shrink(file) {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type) || file.size < SHRINK_FROM) return file;
  try {
    const pic = await createImageBitmap(file);
    const k = Math.min(1, SHRINK_SIDE / Math.max(pic.width, pic.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(pic.width * k);
    canvas.height = Math.round(pic.height * k);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(pic, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((done) => canvas.toBlob(done, "image/jpeg", 0.86));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

/** Ката коддору: "big" | "net" | "refused" */
export async function sendFile(file, { onProgress, signal }) {
  const body = await shrink(file);
  if (isTooBig(body.size)) throw new Error("big");
  return new Promise((done, fail) => {
    if (signal.aborted) return fail(new Error("stop"));
    const form = new FormData();
    form.append("upload_preset", PRESET);
    form.append("file", body, body === file ? file.name : `${file.name.replace(/\.\w+$/, "")}.jpg`);
    const xhr = new XMLHttpRequest();
    signal.addEventListener("abort", () => xhr.abort());
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${CLOUD}/auto/upload`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onerror = () => fail(new Error("net"));
    xhr.onabort = () => fail(new Error("stop"));
    xhr.onload = () => {
      try {
        const res = JSON.parse(xhr.responseText);
        if (xhr.status === 200 && res.secure_url) return done(toRecord(res, file.name, body.size));
      } catch {}
      return fail(new Error("refused"));
    };
    xhr.send(form);
  });
}
