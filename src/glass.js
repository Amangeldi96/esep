// Айнек линза: менюнун сүрөтүн текстура кылып алып, жарык сынуусун WebGL'де эсептейт.
// WebGL жок болсо null кайтарат — анда CSS линзасы гана иштейт.
const M = 24; // сценанын четиндеги боштук, px
export const LENS_BOX = { w: 168, h: 104 };

const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const FRAG = `
precision highp float;
uniform sampler2D scene;
uniform vec2 box, sceneSize, centre, halfSize;
uniform float dpr, p, margin, zoom, bevel, bow, fall, rich;

vec3 look(vec2 at) { return texture2D(scene, (at + margin) / sceneSize).rgb; }

void main() {
  vec2 v = vec2(gl_FragCoord.x, box.y * dpr - gl_FragCoord.y) / dpr - box * 0.5;
  float r = halfSize.y;
  vec2 q = abs(v) - vec2(halfSize.x - r, 0.0);
  float len = length(max(q, 0.0));
  float d = len - r;                       // < 0 ичинде
  vec2 n = sign(v) * max(q, 0.0) / max(len, 0.001);

  float cover = clamp(0.5 - d * dpr, 0.0, 1.0);
  if (cover <= 0.0) { gl_FragColor = vec4(0.0); return; }

  // Ортосу жалпак, чети тоголок: четке жакындаган сайын нур ичкери көбүрөөк сынат.
  float t = clamp(1.0 + d / bevel, 0.0, 1.0);
  float bend = (1.0 - sqrt(max(0.0, 1.0 - t * t))) * bow * p;
  // Үстү-астында аз сынат, болбосо сөздөр тескери чагылып калат.
  vec2 push = n * vec2(1.0, fall) * bend;
  vec2 base = centre + v / mix(1.0, zoom, p);
  vec3 c;
  c.r = look(base - push * (1.0 - 0.2 * rich)).r;
  c.g = look(base - push).g;
  c.b = look(base - push * (1.0 + 0.2 * rich)).b;
  // Сынган түстөр четке жакын агарып, айнекке сиңет.
  c = mix(c, vec3(0.992, 0.992, 1.0), smoothstep(0.6, 1.0, t) * 0.34 * p * rich);
  // Тунук айнек: ичи бир аз агарат, жогорку ички чети жумшак көлөкө берет.
  float clear = (1.0 - rich) * p;
  c = mix(c, vec3(1.0), (0.05 + 0.75 * smoothstep(0.82, 0.92, min(c.r, min(c.g, c.b)))) * clear);
  c -= vec3(0.085) * clear * smoothstep(13.0, 3.0, -d) * smoothstep(0.5, 3.5, -d) * (0.35 + 0.65 * max(-n.y, 0.0));

  // Жогорку жана ылдыйкы ички көлөкө тилкеси
  float cap = smoothstep(0.86, 0.95, abs(n.y)) * smoothstep(5.9, 5.0, -d) * smoothstep(0.6, 4.2, -d);
  c -= cap * vec3(0.115, 0.115, 0.10) * p * rich;
  // Каптал четтердеги өтө жумшак түс
  float side = smoothstep(6.0, 1.0, -d) * (1.0 - abs(n.y)) * p * rich;
  c -= side * vec3(0.045, 0.03, 0.01);
  // Сол жак ылдыйында жылуу, оң жагында муздак жарык
  float glow = smoothstep(13.0, 2.0, -d) * (1.0 - abs(n.y) * 0.6) * p * rich;
  c -= glow * max(-n.x, 0.0) * smoothstep(-0.5, 0.7, n.y) * vec3(0.0, 0.025, 0.11);
  c -= glow * max(n.x, 0.0) * smoothstep(-0.5, 0.7, n.y) * vec3(0.06, 0.015, 0.0);
  // Чачтай контур, жогору-ылдый жагы ачыгыраак
  float hair = 1.0 - smoothstep(0.1, 0.6, abs(d + 0.3));
  c = mix(c, vec3(0.45, 0.45, 0.50), hair * mix(0.36, 0.55, rich));

  gl_FragColor = vec4(c, 1.0) * cover;
}`;

const compile = (gl, type, source) => {
  const s = gl.createShader(type);
  gl.shaderSource(s, source);
  gl.compileShader(s);
  return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
};

// rich — менюнун түстүү жээктери (0 — тунук айнек).
// zoom — ичиндеги сүрөттү чоңойтуу, bevel — тоголок четинин туурасы, bow — сынуу күчү, fall — үстү-астындагы сынуу.
const MENU = { zoom: 1.13, bevel: 17, bow: 25, fall: 0.36, rich: 1 };
export const TOGGLE = { zoom: 0.8, bevel: 9, bow: 17, fall: 1, rich: 0 };

export function createGlass(canvas, box = LENS_BOX, shape = MENU) {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(prog, 0, "a");
  gl.vertexAttribPointer(gl.getAttribLocation(prog, "a"), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
  ]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  const u = (name) => gl.getUniformLocation(prog, name);
  const loc = Object.fromEntries(["box", "sceneSize", "centre", "halfSize", "dpr", "p", "margin", "zoom", "bevel", "bow", "fall", "rich"].map((k) => [k, u(k)]));
  const scene = document.createElement("canvas");
  const dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
  const fit = (next) => {
    box = next;
    canvas.width = box.w * dpr;
    canvas.height = box.h * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  fit(box);
  let alive = true;
  let size = [1, 1];
  canvas.addEventListener("webglcontextlost", () => { alive = false; });

  /** Менюнун азыркы көрүнүшүн текстурага тартат: фон, контур, көк иконалар жана сөздөр. */
  const capture = (pill, add, ink) => {
    if (!alive) return;
    const zero = pill.getBoundingClientRect();
    const rel = (el) => {
      const b = el.getBoundingClientRect();
      return { x: b.left - zero.left, y: b.top - zero.top, w: b.width, h: b.height };
    };
    const a = { x: add.offsetLeft - pill.offsetLeft, y: 0, w: add.offsetWidth, h: add.offsetHeight };
    size = [a.x + a.w + M * 2, zero.height + M * 2];
    scene.width = Math.round(size[0] * dpr);
    scene.height = Math.round(size[1] * dpr);
    const g = scene.getContext("2d");
    g.scale(dpr, dpr);
    g.fillStyle = getComputedStyle(document.body).backgroundColor;
    g.fillRect(0, 0, size[0], size[1]);
    g.translate(M, M);

    const plate = (b) => {
      const r = b.h / 2;
      g.beginPath();
      g.arc(b.x + r, b.y + r, r, Math.PI / 2, Math.PI * 1.5);
      g.arc(b.x + b.w - r, b.y + r, r, -Math.PI / 2, Math.PI / 2);
      g.closePath();
      g.fillStyle = "#fdfdff";
      g.fill();
      g.lineWidth = 0.6;
      g.strokeStyle = "rgba(13,13,15,0.3)";
      g.stroke();
    };
    const icon = (svg, color, box) => {
      const [, , vw] = svg.getAttribute("viewBox").split(" ").map(Number);
      const k = box.w / vw;
      g.save();
      g.translate(box.x, box.y);
      g.scale(k, k);
      g.fillStyle = g.strokeStyle = color;
      g.lineCap = "round";
      for (const path of svg.querySelectorAll("path")) {
        const shape = new Path2D(path.getAttribute("d"));
        if (svg.getAttribute("fill") === "none") {
          g.lineWidth = Number(path.getAttribute("stroke-width"));
          g.stroke(shape);
        } else {
          g.fill(shape, path.getAttribute("fill-rule") || "nonzero");
        }
      }
      g.restore();
    };

    plate({ x: 0, y: 0, w: zero.width, h: zero.height });
    plate(a);
    const addSvg = add.querySelector("svg");
    const s = addSvg.clientWidth || 27;
    icon(addSvg, getComputedStyle(add).color, { x: a.x + (a.w - s) / 2, y: (a.h - s) / 2, w: s });
    for (const button of pill.querySelectorAll("button")) {
      icon(button.querySelector("svg"), ink, rel(button.querySelector("svg")));
      const label = button.querySelector("span");
      const b = rel(label);
      const css = getComputedStyle(label);
      g.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
      g.fillStyle = ink;
      g.textAlign = "center";
      g.textBaseline = "alphabetic";
      const f = g.measureText(label.textContent);
      const up = f.fontBoundingBoxAscent ?? b.h * 0.76;
      const down = f.fontBoundingBoxDescent ?? b.h * 0.24;
      g.fillText(label.textContent, b.x + b.w / 2, b.y + b.h / 2 + (up - down) / 2);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scene);
  };

  const draw = (x, y, w, h, p) => {
    if (!alive) return false;
    gl.uniform2f(loc.box, box.w, box.h);
    gl.uniform2f(loc.sceneSize, size[0], size[1]);
    gl.uniform2f(loc.centre, x, y);
    gl.uniform2f(loc.halfSize, w / 2, h / 2);
    gl.uniform1f(loc.dpr, dpr);
    gl.uniform1f(loc.p, p);
    gl.uniform1f(loc.margin, M);
    for (const k of ["zoom", "bevel", "bow", "fall", "rich"]) gl.uniform1f(loc[k], shape[k]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  };

  /** Абал тандагычтын сүрөтү: тилке жана сөздөр, баары линзанын түсүндө. */
  const captureRow = (track, next, ink) => {
    if (!alive) return;
    if (next.w !== box.w || next.h !== box.h) fit(next);
    const w = track.offsetWidth;
    const h = track.offsetHeight;
    size = [w + M * 2, h + M * 2];
    scene.width = Math.round(size[0] * dpr);
    scene.height = Math.round(size[1] * dpr);
    const g = scene.getContext("2d");
    g.scale(dpr, dpr);
    g.fillStyle = "#fff";
    g.fillRect(0, 0, size[0], size[1]);
    g.translate(M, M);
    g.beginPath();
    g.arc(h / 2, h / 2, h / 2, Math.PI / 2, Math.PI * 1.5);
    g.arc(w - h / 2, h / 2, h / 2, -Math.PI / 2, Math.PI / 2);
    g.closePath();
    g.fillStyle = "#f6f5f9";
    g.fill();
    g.lineWidth = 0.6;
    g.strokeStyle = "rgba(13,13,15,0.22)";
    g.stroke();
    g.fillStyle = ink;
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    for (const button of track.querySelectorAll("button")) {
      const css = getComputedStyle(button);
      g.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
      if ("letterSpacing" in g) g.letterSpacing = css.letterSpacing === "normal" ? "0px" : css.letterSpacing;
      const f = g.measureText(button.textContent);
      const up = f.fontBoundingBoxAscent ?? 12;
      const low = f.fontBoundingBoxDescent ?? 4;
      g.fillText(button.textContent, button.offsetLeft + button.offsetWidth / 2, h / 2 + (up - low) / 2);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scene);
  };
  /** Которгучтун тилкеси: ар бир кадрда түсү менен кайра тартылат. */
  const captureTrack = (w, h, paper, color) => {
    if (!alive) return;
    size = [w + M * 2, h + M * 2];
    scene.width = Math.round(size[0] * dpr);
    scene.height = Math.round(size[1] * dpr);
    const g = scene.getContext("2d");
    g.scale(dpr, dpr);
    g.fillStyle = paper;
    g.fillRect(0, 0, size[0], size[1]);
    g.translate(M, M);
    g.beginPath();
    g.arc(h / 2, h / 2, h / 2, Math.PI / 2, Math.PI * 1.5);
    g.arc(w - h / 2, h / 2, h / 2, -Math.PI / 2, Math.PI / 2);
    g.closePath();
    g.fillStyle = color;
    g.fill();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scene);
  };
  const free = () => {
    alive = false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };

  return { capture, captureRow, captureTrack, draw, free };
}
