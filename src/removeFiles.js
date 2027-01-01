import { auth } from "./firebase";

/** Файлдарды Cloudinary'ден өчүрөт. Баары өчмөйүнчө ката берет, ошондо тендердеги жазуу да калат. */
export async function removeFiles(files) {
  const ids = files.map((f) => f.id);
  for (let i = 0; i < ids.length; i += 100) {
    let res;
    try {
      res = await fetch("/api/delete-files", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${await auth.currentUser.getIdToken()}` },
        body: JSON.stringify({ ids: ids.slice(i, i + 100) })
      });
    } catch {
      throw new Error("files-net");
    }
    if (!res.ok) throw new Error(res.status === 503 ? "files-setup" : "files-refused");
  }
}
