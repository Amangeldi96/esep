// Которгучтун тунук айнеги. Пикселдер ушул жерде эсептелет, видеокарта (WebGL) колдонулбайт:
// iPhone'дун видеокартасы ушул эле эсепти сары кылып көрсөткөн.
// glow — четиндеги жарыктын күчү: караңгы темада ак эмес, боз.
import { clamp } from "./motion.js";

const ZOOM = 0.8; // ичиндеги тилке кичирейип көрүнөт
const BEVEL = 9; // тоголок четинин туурасы
const BOW = 17; // четинде нур канча сынат
const step = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Айнектин бир чекитинин түсү. v — борборунан аралыгы; cover — канчасы айнектин ичинде. */
export function lensPixel(vx, vy, { x, w, h, p, track, paper, color, dpr, glow = 255 }) {
  const r = h / 2;
  const qx = Math.max(Math.abs(vx) - (w / 2 - r), 0);
  const qy = Math.abs(vy);
  const len = Math.hypot(qx, qy);
  const d = len - r;
  const cover = clamp(0.5 - d * dpr, 0, 1);
  if (!cover) return null;
  const nx = (Math.sign(vx) * qx) / Math.max(len, 0.001);
  const ny = (Math.sign(vy) * qy) / Math.max(len, 0.001);

  const t = clamp(1 + d / BEVEL, 0, 1);
  const bend = (1 - Math.sqrt(Math.max(0, 1 - t * t))) * BOW * p;
  const zoom = 1 + (ZOOM - 1) * p;
  const sx = x + vx / zoom - nx * bend;
  const sy = vy / zoom - ny * bend;
  // Астындагы тилке: тегерек учтуу тик бурчтук.
  const half = track.h / 2;
  const edge = Math.hypot(Math.max(Math.abs(sx - track.w / 2) - (track.w / 2 - half), 0), sy) - half;
  const inTrack = clamp(0.5 - edge * 1.6, 0, 1);

  const shade = 0.085 * 255 * p * step(13, 3, -d) * step(0.5, 3.5, -d) * (0.35 + 0.65 * Math.max(-ny, 0));
  const hair = (1 - step(0.1, 0.6, Math.abs(d + 0.3))) * 0.36;
  const white = (0.05 + 0.75 * (1 - inTrack)) * p;
  const rgb = [0, 1, 2].map((i) => {
    let c = paper[i] + (color[i] - paper[i]) * inTrack;
    c += (glow - c) * white;
    c -= shade;
    return clamp(c + (118 - c) * hair, 0, 255);
  });
  return [...rgb, cover * 255];
}

export function drawClearLens(canvas, box, lens) {
  const dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
  if (canvas.width !== box.w * dpr) {
    canvas.width = box.w * dpr;
    canvas.height = box.h * dpr;
  }
  const g = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const image = g.createImageData(W, H);
  const reachX = Math.ceil((lens.w / 2 + 1) * dpr);
  const reachY = Math.ceil((lens.h / 2 + 1) * dpr);
  const scene = { ...lens, dpr };
  for (let j = Math.max(0, H / 2 - reachY); j < Math.min(H, H / 2 + reachY); j++) {
    for (let i = Math.max(0, W / 2 - reachX); i < Math.min(W, W / 2 + reachX); i++) {
      const c = lensPixel((i + 0.5 - W / 2) / dpr, (j + 0.5 - H / 2) / dpr, scene);
      if (c) image.data.set(c, (j * W + i) * 4);
    }
  }
  g.putImageData(image, 0, 0);
}
