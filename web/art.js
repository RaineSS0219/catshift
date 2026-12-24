// 畫圖工具：紙紋、色鉛筆、水粉
'use strict';
const TAU = Math.PI * 2;
const W = 1920, H = 1080;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const ramp = (t, a, b) => smooth((t - a) / (b - a));

// 固定種子的亂數：兩個螢幕、每次啟動都會畫出一樣的房間
function RNG(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.r = (a, b) => a + f() * (b - a);
  f.pick = a => a[(f() * a.length) | 0];
  return f;
}
const hash = n => RNG(Math.imul(n | 0, 2654435761) ^ 0x5bd1e995)();

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// 可以無縫拼接的雜訊
function noiseField(size, cells, rnd) {
  const g = Array.from({ length: cells * cells }, () => rnd());
  return (x, y) => {
    const u = x / size * cells, v = y / size * cells, i = Math.floor(u), j = Math.floor(v);
    const a = smooth(u - i), b = smooth(v - j), at = (p, q) => g[((q % cells + cells) % cells) * cells + ((p % cells + cells) % cells)];
    return lerp(lerp(at(i, j), at(i + 1, j), a), lerp(at(i, j + 1), at(i + 1, j + 1), a), b);
  };
}

const Tex = {};
function makeTextures() {
  const S = 512, r = RNG(7);
  // 紙紋：深淺兩種小顆粒
  {
    const c = canvas(S, S), g = c.getContext('2d'), im = g.createImageData(S, S);
    const n1 = noiseField(S, 170, r), n2 = noiseField(S, 64, r), n3 = noiseField(S, 9, r);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const v = (n1(x, y) - .5) * .9 + (n2(x, y) - .5) * .6 + (n3(x, y) - .5) * .08 + (r() - .5) * .4;
      const k = (y * S + x) * 4, a = Math.abs(v);
      im.data[k] = v > 0 ? 255 : 18; im.data[k + 1] = v > 0 ? 244 : 20; im.data[k + 2] = v > 0 ? 224 : 40;
      im.data[k + 3] = clamp(a * (v > 0 ? 20 : 24), 0, 24);
    }
    g.putImageData(im, 0, 0); Tex.paper = c;
  }
  // 色鉛筆的斷續顆粒（當作遮罩用）
  {
    const c = canvas(S, S), g = c.getContext('2d'), im = g.createImageData(S, S), n = noiseField(S, 210, r), m = noiseField(S, 100, r);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const v = n(x, y) * .6 + m(x, y) * .4 + (r() - .5) * .22, k = (y * S + x) * 4;
      im.data[k + 3] = clamp((v - .30) * 5) * 255;
    }
    g.putImageData(im, 0, 0); Tex.tooth = c;
  }
  Tex.cache = {};
}

// 某個顏色的鉛筆筆觸：可以當 fillStyle 或 strokeStyle
function pencil(ctx, color) {
  let c = Tex.cache['p' + color];
  if (!c) {
    c = canvas(512, 512); const g = c.getContext('2d');
    g.fillStyle = color; g.fillRect(0, 0, 512, 512);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(Tex.tooth, 0, 0);
    Tex.cache['p' + color] = c;
  }
  return patternFor(ctx, c, 'p' + color);
}
// 一片斜斜的色鉛筆排線
function hatch(ctx, color, density = 1, angle = -.95, seed = 3) {
  const key = 'h' + color + density + angle + seed;
  let c = Tex.cache[key];
  if (!c) {
    const S = 512; c = canvas(S, S); const g = c.getContext('2d'), r = RNG(seed);
    g.strokeStyle = color; g.lineCap = 'round';
    for (let i = 0; i < 520 * density; i++) {
      const x = r() * S, y = r() * S, l = r.r(26, 90), a = angle + r.r(-.10, .10), b = r.r(-6, 6);
      g.globalAlpha = r.r(.10, .55); g.lineWidth = r.r(1, 2.8);
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
        const X = x + ox, Y = y + oy; if (X < -100 || X > S + 100 || Y < -100 || Y > S + 100) continue;
        g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + Math.cos(a) * l / 2 + b, Y + Math.sin(a) * l / 2 + b, X + Math.cos(a) * l, Y + Math.sin(a) * l); g.stroke();
      }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(Tex.tooth, 0, 0);
    Tex.cache[key] = c;
  }
  return patternFor(ctx, c, key);
}
const patStore = new WeakMap();
function patternFor(ctx, c, key) {
  let m = patStore.get(ctx); if (!m) patStore.set(ctx, m = {});
  return m[key] || (m[key] = ctx.createPattern(c, 'repeat'));
}

// ---- 形狀 ----
function blob(pts, closed = true) {                 // 通過所有點的圓滑曲線
  const p = new Path2D(), n = pts.length;
  const at = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), k = 1 / 6;
    p.bezierCurveTo(b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k, c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k, c[0], c[1]);
  }
  if (closed) p.closePath();
  return p;
}
function rrect(x, y, w, h, r) { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; }
function oval(x, y, rx, ry, a = 0) { const p = new Path2D(); p.ellipse(x, y, rx, ry, a, 0, TAU); return p; }
function poly(...a) { const p = new Path2D(); a.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); return p; }

const TEXTURE = .22;                                 // 筆觸的明顯程度：0 = 完全平塗，1 = 滿滿的色鉛筆
// 上色：平塗底色 + 淡淡的筆觸 + 乾淨的輪廓線
function paint(ctx, path, o) {
  ctx.fillStyle = o.fill; ctx.fill(path);
  if (o.dark || o.light || o.shade) {
    ctx.save(); ctx.clip(path);
    if (o.shade) o.shade(ctx);
    if (o.dark) { ctx.globalAlpha = (o.darkA ?? .5) * TEXTURE; ctx.fillStyle = hatch(ctx, o.dark, o.den ?? 1, o.ang ?? -.95); ctx.fill(path); }
    if (o.light) { ctx.globalAlpha = (o.lightA ?? .4) * TEXTURE; ctx.fillStyle = hatch(ctx, o.light, o.den2 ?? .6, o.ang2 ?? -1.15, 9); ctx.fill(path); }
    ctx.restore();
  }
  if (o.line) { ctx.save(); ctx.globalAlpha = o.lineA ?? .9; ctx.lineWidth = o.lw ?? 3; ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = o.line; ctx.stroke(path); ctx.restore(); }
}
function glow(ctx, x, y, r, col, a, ry = r) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / r);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.45, `rgba(${col},${a * .42})`); g.addColorStop(1, `rgba(${col},0)`);
  ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore();
}
// 把檯燈的光直接畫進圖層裡（不會蓋到透明的地方）
function bakeLight(c, ox, lamp) {
  const g = c.getContext('2d'), keep = canvas(c.width, c.height); keep.getContext('2d').drawImage(c, 0, 0);
  g.setTransform(1, 0, 0, 1, -ox, 0);
  g.globalCompositeOperation = 'overlay'; glow(g, lamp[0], lamp[1], 1100, '255,196,112', .30, 900); glow(g, lamp[0], lamp[1] + 60, 460, '255,220,150', .34);
  g.globalCompositeOperation = 'screen'; glow(g, lamp[0], lamp[1], 1500, '180,110,50', .13, 1000);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(keep, 0, 0); g.globalCompositeOperation = 'source-over';
  return c;
}
// 讓邊緣像手繪一樣微微不齊（只用在不會動的圖層）
function roughen(src, id = 'rough') {
  const c = canvas(src.width, src.height), g = c.getContext('2d');
  g.filter = `url(#${id})`; g.drawImage(src, 0, 0); g.filter = 'none';
  // 扭曲後四周會露出細縫，用原圖補一圈
  g.globalCompositeOperation = 'destination-over'; for (const [x, y, w, h] of [[0, 0, src.width, 8], [0, src.height - 8, src.width, 8], [0, 0, 8, src.height], [src.width - 8, 0, 8, src.height]]) g.drawImage(src, x, y, w, h, x, y, w, h);
  g.globalCompositeOperation = 'source-over';
  return c;
}
