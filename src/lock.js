// Программанын кулпусу: 4 сандуу код жана Face ID же манжа изи. Ар бир түзмөктө жана аккаунтта өзүнчө.
export const PIN = 4;
export const AWAY_MS = 60_000; // ушунча убакытка чыгып кетсе, кайра сурайт
const FREE_TRIES = 5;
const keyOf = (uid) => `esep_lock_${uid}`;
const SEEN = "esep_seen";

const toText = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const toBytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const random = (n) => crypto.getRandomValues(new Uint8Array(n));

/** face — iPhone, touch — Android, code — калганы. */
export function deviceKind(agent = navigator.userAgent) {
  if (/iPhone|iPod/.test(agent)) return "face";
  return /Android/.test(agent) ? "touch" : "code";
}

export async function hashPin(pin, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  return toText(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: toBytes(salt), iterations: 150_000 }, key, 256));
}

/** Кезектеги туура эмес коддон кийин канча күтүү керек, мс. */
export const waitAfter = (fails) => (fails < FREE_TRIES ? 0 : Math.min(30_000 * 2 ** (fails - FREE_TRIES), 900_000));

export function readLock(uid) {
  try {
    const lock = JSON.parse(localStorage.getItem(keyOf(uid)) || "null");
    return lock?.hash && lock?.salt ? lock : null;
  } catch {
    return null;
  }
}
const writeLock = (uid, lock) => localStorage.setItem(keyOf(uid), JSON.stringify(lock));
export const dropLock = (uid) => {
  try {
    localStorage.removeItem(keyOf(uid));
  } catch {}
};

/** Код туура болсо { ok: true }, болбосо { ok: false, until } — качанга чейин күтүү керек. */
export async function checkPin(uid, pin) {
  const lock = readLock(uid);
  if (!lock) return { ok: true };
  if (lock.until > Date.now()) return { ok: false, until: lock.until };
  if ((await hashPin(pin, lock.salt)) === lock.hash) {
    writeLock(uid, { ...lock, fails: 0, until: 0 });
    return { ok: true };
  }
  const fails = (lock.fails || 0) + 1;
  const wait = waitAfter(fails);
  const until = wait ? Date.now() + wait : 0;
  writeLock(uid, { ...lock, fails, until });
  return { ok: false, until };
}

/** Түзмөктө Face ID же манжа изи күйгүзүлгөнбү. Алдын ала суралат: сактоодо күтүү болбосун. */
export async function hasBio() {
  try {
    return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

/** Face ID же манжа изин каттайт; адам баш тартса же түзмөктө жок болсо null. */
async function makeBio(user) {
  if (!window.PublicKeyCredential) return null;
  try {
    const made = await navigator.credentials.create({
      publicKey: {
        challenge: random(32),
        rp: { name: "ESEP" },
        user: { id: random(16), name: user.email || "ESEP", displayName: user.displayName || user.email || "ESEP" },
        pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" },
        timeout: 60_000
      }
    });
    return toText(made.rawId);
  } catch {
    return null;
  }
}

/** Кодду сактайт. Биометрия баскычты басканда дароо суралат, ошондуктан эң биринчи турат. */
export async function makeLock(user, pin, withBio = true) {
  const bio = withBio ? await makeBio(user) : null;
  const salt = toText(random(16));
  writeLock(user.uid, { salt, hash: await hashPin(pin, salt), bio, fails: 0, until: 0 });
  return Boolean(bio);
}

/** Түзмөк ээсин тааныса true. */
export async function askBio(uid) {
  const id = readLock(uid)?.bio;
  if (!id || !window.PublicKeyCredential) return false;
  try {
    const got = await navigator.credentials.get({
      publicKey: { challenge: random(32), allowCredentials: [{ type: "public-key", id: toBytes(id), transports: ["internal"] }], userVerification: "required", timeout: 60_000 }
    });
    // 3-бит: түзмөк адамды чындап текшерди.
    return Boolean(new Uint8Array(got.response.authenticatorData)[32] & 4);
  } catch {
    return false;
  }
}

/** Программа акыркы жолу качан көрүнүп турган: бат кайтса, кайра сурабайт. */
export const markSeen = () => {
  try {
    sessionStorage.setItem(SEEN, String(Date.now()));
  } catch {}
};
export const seenLately = () => {
  try {
    const at = Number(sessionStorage.getItem(SEEN));
    return at > 0 && Date.now() - at >= 0 && Date.now() - at < AWAY_MS;
  } catch {
    return false;
  }
};
