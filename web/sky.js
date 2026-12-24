// 窗外：天光跟著電腦的時間走，天氣每小時隨機一次。全部只看時鐘算，兩台螢幕不必溝通就會一致
'use strict';
const WEATHER = { hold: 3600, change: 240, clear: .38, cloudy: .30 };      // 多久換一次天氣（秒）、換天氣時的漸變（秒）、晴天與陰天的機率（剩下的是雨天）
const LAT = 24;                                      // 緯度，用來算日出日落（台灣約 24）
const TONE = {                                       // 天空上、中、下，遠樓、近樓，雲；day：多亮，lamp：多少窗戶亮著
  night: { c: ['#2b3a66', '#44578a', '#6a78a6', '#4a5a8b', '#36446f', '#687aa8'], day: 0, lamp: 1 },
  dawn: { c: ['#7587bd', '#dcb0b8', '#f8d3a8', '#9a94ba', '#77739f', '#f7dcd2'], day: .75, lamp: .4 },
  day: { c: ['#7db3dc', '#a9d1ea', '#dcedf1', '#a5bfd2', '#829fba', '#ffffff'], day: 1, lamp: 0 },
  dusk: { c: ['#5f649f', '#d98f88', '#f7bd80', '#8d749b', '#625884', '#f3bfa8'], day: .6, lamp: .85 },
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), css = c => `rgb(${c.map(Math.round)})`;
for (const k in TONE) TONE[k].c = TONE[k].c.map(rgb);

function sunTimes(d) {                               // 當天的日出與日落（小時）
  const n = (d - new Date(d.getFullYear(), 0, 0)) / 864e5, dec = -.4093 * Math.cos(TAU * (n + 10) / 365), half = Math.acos(clamp(-Math.tan(LAT * Math.PI / 180) * Math.tan(dec), -1, 1)) / Math.PI * 12 + .07;
  return [11.95 - half, 11.95 + half];
}
const weatherOf = i => { const h = hash(i * 7 + 11); return h < WEATHER.clear ? 0 : h < WEATHER.clear + WEATHER.cloudy ? 1 : 2; };
// fix：預覽和測試用，{ hour: 幾點, sky: 0 晴 / 1 陰 / 2 雨 }
function skyState(t, fix = {}) {
  const d = new Date(t * 1000), h = fix.hour ?? d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600, [up, down] = sunTimes(d);
  const keys = [[up - 1.3, 'night'], [up - .1, 'dawn'], [up + 1.4, 'day'], [down - 1.6, 'day'], [down - .05, 'dusk'], [down + 1.2, 'night']];
  let a = 'night', b = 'night', m = 0; for (let i = 0; i < keys.length - 1; i++) if (h >= keys[i][0] && h < keys[i + 1][0]) { a = keys[i][1]; b = keys[i + 1][1]; m = ramp(h, keys[i][0], keys[i + 1][0]); }
  const A = TONE[a], B = TONE[b], day = lerp(A.day, B.day, m), w = [0, 0, 0];
  if (fix.sky != null) w[fix.sky] = 1; else { const i = Math.floor(t / WEATHER.hold), e = ramp(t - i * WEATHER.hold, 0, WEATHER.change); w[weatherOf(i - 1)] += 1 - e; w[weatherOf(i)] += e; }
  const grey = day * (w[1] * .7 + w[2] * .8), dim = 1 - day * (w[1] * .07 + w[2] * .24);
  const c = A.c.map((v, i) => { const q = mix(v, B.c[i], m), L = q[0] * .3 + q[1] * .59 + q[2] * .11; return mix(q, [L * .97, L, L * 1.05], grey).map(x => Math.min(255, x * dim)); });
  const night = (h - down - .6 + 24) % 24 / (24 - down + up - 1.2);
  return { c, day, w, lamp: Math.max(lerp(A.lamp, B.lamp, m), w[2] * .45 * day), sun: (h - up) / (down - up), moon: night };
}

class Outside {
  constructor(side, light) {
    this.ox = side ? 0 : WIN.l - 6; this.oy = WIN.t - 6; this.w = W - WIN.l + 6; this.h = WIN.b - WIN.t + 12; this.wx = side * W + this.ox;   // wx：畫布左邊在整個世界的位置
    const mk = (w = this.w, h = this.h + 40) => canvas(w, h);
    this.c = mk(this.w, this.h); this.g = this.c.getContext('2d'); this.back = mk(); this.front = mk(); this.tmp = mk();
    this.light = mk(this.w, this.h); this.light.getContext('2d').drawImage(light, -this.ox, -this.oy);
    const r = RNG(41);
    this.haze = Array.from({ length: 12 }, () => [r.r(1000, 2840), r.r(80, 260), r.r(160, 360), r.r(.12, .26), r.r(30, 60)]);
    this.rows = [[120, 230, .26, 120], [50, 130, .4, 140]].map(([lo, hi, win, step]) => {
      const L = []; let x = 940;
      while (x < 2880) {
        const w = r.r(step * .7, step * 1.5), h = r.r(lo, hi), y = WIN.b - h, roof = r(), nx = Math.max(1, Math.floor(w / 36)), ny = Math.floor(h / 40), lit = [];
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (r() < win) { const col = r.pick(['#ffd08a', '#ffc070', '#ffdca4']), al = r.r(.5, .95); lit.push([x + (i + .5) * w / nx - 7, y + 22 + j * 40, col, al, hash(x * 31 + i * 7 + j)]); }
        L.push({ p: roof < .35 ? poly([x, WIN.b + 40], [x, y], [x + w / 2, y - w * .26], [x + w, y], [x + w, WIN.b + 40]) : rrect(x, y, w, h + 40, 8), lit });
        x += w + r.r(-8, 20);
      }
      return L;
    });
    const s = RNG(77); this.stars = Array.from({ length: 46 }, () => [s.r(WIN.l, WIN.r), s.r(WIN.t + 12, WIN.t + 215), s.r(1.2, 2.6), s.r(.4, .95)]);
    // 三種雲的形狀，執行時換顏色、慢慢飄
    this.puff = [[[70, 96, 50, 34], [140, 66, 66, 50], [222, 84, 58, 40], [286, 104, 44, 26]], [[60, 104, 42, 26], [126, 82, 56, 42], [206, 62, 64, 52], [284, 92, 52, 36]], [[80, 98, 56, 32], [168, 78, 74, 44], [262, 98, 62, 32]]].map(o => { const c = canvas(350, 150), g = c.getContext('2d'); g.filter = 'blur(2px)'; const p = new Path2D(); for (const [x, y, a, b] of o) p.addPath(oval(x, y, a, b)); p.addPath(rrect(24, 94, 300, 36, 18)); g.fillStyle = '#fff'; g.fill(p); return c; });
    this.tint = this.puff.map(() => canvas(350, 150));
    this.clouds = Array.from({ length: 10 }, (_, i) => ({ x: i * 251 % 2300 + s.r(-40, 40), y: s.r(WIN.t - 34, WIN.t + 120), s: s.r(.75, 1.25), v: s.r(4, 7), k: i % 3 }));
    const n = this.r = RNG((Date.now() & 0xffffff) + side * 77);
    this.streaks = Array.from({ length: 34 }, () => ({ x: n.r(0, this.w), y: n.r(0, this.h), l: n.r(22, 50), v: n.r(420, 640), a: n.r(.3, .62), w: n.r(2, 3.2) }));
    this.at = -1e9; this.key = '';
  }
  // 天色變了才重畫底圖（天空、星星、日月、房子）
  repaint(S) {
    const [top, mid, low, far, near, cloud] = S.c, g = this.back.getContext('2d'), H2 = this.h + 40, clear = S.w[0];
    g.setTransform(1, 0, 0, 1, -this.wx, -this.oy);
    const sky = g.createLinearGradient(0, WIN.t, 0, WIN.b); sky.addColorStop(0, css(top)); sky.addColorStop(.6, css(mid)); sky.addColorStop(1, css(low)); g.fillStyle = sky; g.fillRect(this.wx, this.oy, this.w, H2);
    const star = clear * (1 - clamp(S.day * 2.2)); if (star > .01) for (const [x, y, r, a] of this.stars) { g.globalAlpha = a * star; g.fillStyle = '#f3f0dc'; g.fill(oval(x, y, r, r)); } g.globalAlpha = 1;
    const disc = (f, r, col, halo, a) => { if (f <= 0 || f >= 1 || a < .01) return; const x = lerp(WIN.l + 70, WIN.r - 70, f), y = WIN.b - 70 - Math.sin(f * Math.PI) * 235; g.globalAlpha = a; glow(g, x, y, r * 4.2, halo, .42); g.fillStyle = col; g.fill(oval(x, y, r, r)); g.globalAlpha = 1; };
    const lowSun = 1 - Math.sin(clamp(S.sun) * Math.PI); disc(S.sun, 32, css(mix([255, 244, 200], [255, 190, 120], lowSun)), '255,236,180', clear); disc(S.moon, 25, '#f5f0d9', '214,220,240', clear * (1 - clamp(S.day * 1.6)));
    for (const [x, y, r, a, ry] of this.haze) glow(g, x, y, r, cloud.map(Math.round).join(), a, ry);
    const f = this.front.getContext('2d'), q = this.tmp.getContext('2d'); f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, this.w, H2);
    this.rows.forEach((row, n) => {
      q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, this.w, H2); q.setTransform(1, 0, 0, 1, -this.wx, -this.oy); const wall = n ? near : far, pane = css(wall.map(v => v * .84));
      for (const b of row) { q.fillStyle = css(wall); q.fill(b.p); for (const [x, y, col, al, on] of b.lit) { const e = clamp((S.lamp * 1.15 - on) / .15); q.globalAlpha = .55 * S.day * (1 - e); q.fillStyle = pane; q.fillRect(x, y, 13, 17); q.globalAlpha = al * e; q.fillStyle = col; q.fillRect(x, y, 13, 17); q.globalAlpha = 1; } }
      f.filter = `blur(${n ? 4 : 5}px)`; f.drawImage(this.tmp, 0, 0); f.filter = 'none';
    });
    this.puff.forEach((p, i) => { const c = this.tint[i].getContext('2d'); c.globalCompositeOperation = 'copy'; c.drawImage(p, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = css(mix(cloud, mid, .35 * (1 - S.day))); c.fillRect(0, 0, 350, 150); });
  }
  step(dt, t, fix) {
    if (Math.abs(t - this.at) > 5 || fix !== this.fix) { this.at = t; this.fix = fix; const S = this.S = skyState(t, fix), k = JSON.stringify([S.c.map(c => c.map(Math.round)), S.w.map(v => +v.toFixed(2)), +S.lamp.toFixed(2), +S.sun.toFixed(3), +S.moon.toFixed(3)]); if (k !== this.key) { this.key = k; this.repaint(S); } }
    const S = this.S, g = this.g, r = this.r, cover = 3 + 8 * (S.w[1] + S.w[2]);
    g.globalAlpha = 1; g.drawImage(this.back, 0, 0);
    this.clouds.forEach((c, i) => { const a = clamp(cover - i); if (a < .01) return; const x = ((c.x + t * c.v) % 2300) + WIN.l - 440 - this.wx; if (x > this.w || x < -450) return; g.globalAlpha = a; g.drawImage(this.tint[c.k], x, c.y - this.oy, 350 * c.s, 150 * c.s); });
    g.globalAlpha = 1; g.drawImage(this.front, 0, 0); g.drawImage(this.light, 0, 0);
    if (S.w[2] > .01) {                               // 雨絲
      g.lineCap = 'round'; g.strokeStyle = pencil(g, S.day > .5 ? '#f2f7ff' : '#c3d2ef');
      for (const s of this.streaks) { s.y += s.v * dt; s.x -= s.v * dt * .10; if (s.y > this.h + 40) { s.y = r.r(-60, -10); s.x = r.r(0, this.w + 60); } g.globalAlpha = s.a * S.w[2]; g.lineWidth = s.w; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x + s.l * .10, s.y - s.l); g.stroke(); }
      g.globalAlpha = 1;
    }
  }
}
