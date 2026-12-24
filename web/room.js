// 房間：座標用「整個世界」3840 寬，左螢幕看 0~1920，右螢幕看 1920~3840
'use strict';
const WIN = { l: 1010, r: 2830, t: 74, b: 474 };     // 窗戶：掛在牆的中間，橫跨兩台螢幕
const SEAT = 868;                                    // 坐墊頂端（貓坐的高度）
const HOME = [1200, 2640], PAD = 270;                  // 兩個坐墊的中心、坐墊寬度的一半
const LAMP = { x: 3120, y: 560 };
const INK = '#5b4650';                               // 家具的線條顏色

// ---------- 房間（窗戶的地方是透明的） ----------
const WOOD = { fill: '#c08f66', dark: '#8a5a44', light: '#f0c898', line: INK };
function plank(g, x, y, w, h, o = {}) { paint(g, rrect(x, y, w, h, 7), { ...WOOD, ang: w > h ? -.06 : -1.52, ang2: w > h ? .04 : -1.62, lw: 4, ...o }); }

function curtain(g, x0, x1, dir) {                   // 短窗簾；x0 靠牆、x1 靠窗
  const w = x1 - x0, p = new Path2D(); p.moveTo(x0, 40); p.lineTo(x1, 40);
  p.bezierCurveTo(x1 + 6 * dir, 200, x1 - 18 * dir, 400, x1 - 4 * dir, 552);
  for (let i = 0; i < 4; i++) { const a = x1 - w * (i + .5) / 4, b = x1 - w * (i + 1) / 4; p.quadraticCurveTo(a, 576 - (i % 2) * 8, b, 554); }
  p.closePath();
  paint(g, p, { fill: '#7480ad', dark: '#48527f', light: '#b4bcdf', ang: -1.5, ang2: -1.6, line: INK, lw: 4 });
  g.strokeStyle = '#5a659a'; g.lineWidth = 4; g.lineCap = 'round';
  for (let i = 1; i < 4; i++) { const x = x0 + w * i / 4; g.beginPath(); g.moveTo(x, 70); g.quadraticCurveTo(x - 6 * dir, 300, x + 2 * dir, 520 - i * 18); g.stroke(); }
}

function leaf(g, x, y, s, a, tone) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  const p = new Path2D(); p.moveTo(0, 0); p.bezierCurveTo(-20, -4, -22, 24, 0, 42); p.bezierCurveTo(22, 24, 20, -4, 0, 0);
  paint(g, p, { fill: tone, line: '#3b5a56', lw: 3 }); g.restore();
}
function vine(g, pts, r, n) {
  g.strokeStyle = '#4d7468'; g.lineWidth = 4; g.lineCap = 'round'; g.stroke(blob(pts, false));
  const L = pts.length - 1;
  for (let i = 0; i <= n; i++) {
    const u = i / n * L, k = Math.min(L - 1, Math.floor(u)), f = u - k, x = lerp(pts[k][0], pts[k + 1][0], f), y = lerp(pts[k][1], pts[k + 1][1], f);
    leaf(g, x, y, r.r(.7, .98) * (1 - i / n * .25), (i % 2 ? 1 : -1) * r.r(.35, 1.0), r.pick(['#7fa88c', '#93b795', '#6f9a84']));
  }
}

function paintRoom(side) {
  const raw = canvas(W, H), g = raw.getContext('2d'); g.translate(-side * W, 0);
  // 米色的牆與地板
  paint(g, rrect(-40, -40, W * 2 + 80, H + 80, 0), { fill: '#e6d3b1', dark: '#c3a67e', light: '#fbefd6' });
  paint(g, rrect(-20, 992, W * 2 + 40, 140, 0), { fill: '#c79f78', dark: '#96694c', light: '#ecc9a0', ang: -.04, ang2: .04 });
  plank(g, -20, 968, W * 2 + 40, 26, { fill: '#f3e6cb', light: null, dark: null });

  // 挖出窗戶、窗框
  g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(rrect(WIN.l, WIN.t, WIN.r - WIN.l, WIN.b - WIN.t, 8)); g.restore();
  plank(g, WIN.l - 24, WIN.t - 30, WIN.r - WIN.l + 48, 36);
  plank(g, WIN.l - 24, WIN.t - 6, 34, WIN.b - WIN.t + 10); plank(g, WIN.r - 10, WIN.t - 6, 34, WIN.b - WIN.t + 10);
  plank(g, 1456, WIN.t, 18, WIN.b - WIN.t); plank(g, 2366, WIN.t, 18, WIN.b - WIN.t);
  plank(g, W - 30, WIN.t - 6, 60, WIN.b - WIN.t + 10);          // 中間的窗框：剛好在兩台螢幕的邊框
  plank(g, WIN.l - 50, WIN.b, WIN.r - WIN.l + 100, 30);          // 小窗台
  plank(g, 830, 28, 2180, 14, { fill: '#a87553' });              // 窗簾桿
  if (side === 0) { curtain(g, 872, 1036, 1); paint(g, oval(826, 35, 14, 14), { fill: '#e0b06e', line: INK, lw: 4 }); }
  else { curtain(g, 2968, 2804, -1); paint(g, oval(3014, 35, 14, 14), { fill: '#e0b06e', line: INK, lw: 4 }); }

  // 牆上的小畫
  if (side === 0) {
    plank(g, 250, 214, 250, 300); g.fillStyle = '#fbf4e2'; g.fill(rrect(274, 238, 202, 252, 4)); g.save(); g.clip(rrect(274, 238, 202, 252, 4));
    g.fillStyle = '#efb665'; g.fill(oval(375, 330, 46, 46)); g.fillStyle = '#7f8fbc'; g.fill(blob([[250, 520], [262, 430], [320, 404], [372, 436], [430, 410], [500, 440], [500, 520]])); g.restore();
  } else {
    plank(g, 3470, 190, 216, 196); g.fillStyle = '#fbf4e2'; g.fill(rrect(3494, 214, 168, 148, 4));
    g.fillStyle = '#7f8fbc'; g.fill(blob([[3538, 340], [3534, 298], [3548, 258], [3562, 276], [3594, 276], [3608, 258], [3622, 298], [3618, 340]]));
  }

  // 長椅：從左螢幕一直接到右螢幕
  for (const x of [690, 1820, 1986, 2870]) plank(g, x, 930, 30, 86, { fill: '#a87553' });
  plank(g, 630, SEAT + 22, 2320, 44);
  for (const x of HOME) {
    const x0 = x - PAD, x1 = x + PAD, p = new Path2D(); p.moveTo(x0 + 14, SEAT); p.quadraticCurveTo(x, SEAT - 8, x1 - 14, SEAT); p.bezierCurveTo(x1 + 10, SEAT + 6, x1 + 8, SEAT + 28, x1 - 12, SEAT + 30); p.lineTo(x0 + 12, SEAT + 30); p.bezierCurveTo(x0 - 8, SEAT + 28, x0 - 10, SEAT + 6, x0 + 14, SEAT); p.closePath();
    paint(g, p, { fill: '#c9786a', dark: '#94484a', light: '#f2b49c', ang: -.05, ang2: .05, line: INK, lw: 4 });
  }

  if (side === 0) {
    // 針織小毯子，披在長椅邊
    const bl = new Path2D(); bl.moveTo(1738, SEAT + 14); bl.lineTo(1868, SEAT + 14); bl.quadraticCurveTo(1874, SEAT + 80, 1866, SEAT + 146); bl.lineTo(1742, SEAT + 146); bl.quadraticCurveTo(1734, SEAT + 80, 1738, SEAT + 14); bl.closePath();
    paint(g, bl, { fill: '#e2b062', dark: '#ad7440', light: '#ffe3a8', line: INK, lw: 4 });
    g.save(); g.clip(bl); g.strokeStyle = '#fbeccb'; g.lineWidth = 7; for (const y of [44, 76, 108]) { g.beginPath(); for (let x = 1730; x < 1880; x += 16) { g.lineTo(x, SEAT + y); g.lineTo(x + 8, SEAT + y + 8); } g.stroke(); } g.restore();
    g.strokeStyle = INK; g.lineWidth = 3.4; g.lineCap = 'round'; for (let x = 1750; x < 1864; x += 14) { g.beginPath(); g.moveTo(x, SEAT + 148); g.lineTo(x, SEAT + 160); g.stroke(); }
    // 黃金葛
    const v = RNG(21), py = SEAT + 22, X = 755;
    vine(g, [[X - 40, py - 92], [X - 92, py - 96], [X - 116, py - 30], [X - 104, py + 50], [X - 122, py + 120]], v, 8);
    paint(g, blob([[X - 52, py - 76], [X + 52, py - 76], [X + 42, py - 20], [X + 32, py - 1], [X - 32, py - 1], [X - 42, py - 20]]), { fill: '#8a9ac4', line: INK, lw: 4 });
    paint(g, rrect(X - 60, py - 92, 120, 24, 10), { fill: '#9dabd2', line: INK, lw: 4 });
    for (const [x, y, a, s] of [[-34, -96, 2.4, 1.2], [34, -96, 3.9, 1.2], [-18, -102, 2.8, 1.35], [18, -102, 3.5, 1.35], [0, -104, 3.14, 1.45]]) leaf(g, X + x, py + y, s, a, v.pick(['#7fa88c', '#93b795', '#6f9a84']));
    basket(g, 330, 876);
  }
  return bakeLight(roughen(raw), side * W, [LAMP.x + 20, LAMP.y + 110]);
}

function basket(g, x, y) {
  const ball = (X, Y, R, f, l) => { paint(g, oval(X, Y, R, R), { fill: f, line: INK, lw: 4 }); g.save(); g.clip(oval(X, Y, R - 3, R - 3)); g.strokeStyle = l; g.lineWidth = 4; for (const i of [-.5, 0, .5]) { g.beginPath(); g.ellipse(X + i * R, Y + i * R * .4, R * .95, R * .42, .7, 0, TAU); g.stroke(); } g.restore(); };
  g.strokeStyle = INK; g.lineCap = 'round'; for (const [a, b, c, d] of [[x + 20, y - 60, x + 96, y - 176], [x + 66, y - 60, x + 34, y - 188]]) { g.lineWidth = 12; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); g.strokeStyle = '#f1e2c2'; g.lineWidth = 5; g.stroke(); g.strokeStyle = INK; paint(g, oval(c, d, 10, 10), { fill: '#e0b06e', line: INK, lw: 4 }); }
  ball(x - 58, y - 34, 50, '#d58a7c', '#e9b0a0'); ball(x + 50, y - 40, 54, '#fbf1dc', '#e0cfb4'); ball(x - 4, y - 52, 44, '#8a9ac4', '#b4c0e0');
  const p = new Path2D(); p.moveTo(x - 126, y - 20); p.quadraticCurveTo(x, y - 6, x + 126, y - 20); p.quadraticCurveTo(x + 122, y + 80, x + 96, y + 150); p.lineTo(x - 96, y + 150); p.quadraticCurveTo(x - 122, y + 80, x - 126, y - 20); p.closePath();
  paint(g, p, { fill: '#cb9a68', dark: '#96643f', light: '#f3cd98', line: INK, lw: 4 });
  g.save(); g.clip(p); g.strokeStyle = '#a87749'; g.lineWidth = 4; for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const X = x - 134 + i * 38 + (j % 2) * 19, Y = y + 22 + j * 32; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + 11, Y + 9, X + 22, Y); g.stroke(); } g.restore();
}

// ---------- 右下角：沙發、檯燈、書、茶杯 ----------
function paintFront(side) {
  const raw = canvas(W, H), g = raw.getContext('2d'); g.translate(-side * W, 0);
  if (side === 1) {
    const A = { fill: '#cf7f63', dark: '#9b4d48', light: '#f7b793', line: INK, lw: 4.5 };
    paint(g, blob([[3400, 1100], [3388, 860], [3402, 700], [3470, 628], [3580, 606], [3694, 626], [3766, 700], [3782, 860], [3770, 1100]]), A);
    for (const [x, y] of [[3510, 730], [3586, 716], [3662, 730]]) { g.fillStyle = INK; g.fill(oval(x, y, 6, 6)); }
    g.save(); g.translate(3650, 872); g.rotate(.16);
    paint(g, blob([[-74, -66], [0, -58], [76, -68], [68, 0], [74, 66], [0, 58], [-72, 68], [-66, 0]]), { fill: '#efc274', dark: '#bd8544', light: '#fff0c4', line: INK, lw: 4 });
    g.strokeStyle = '#fff3d2'; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, -28); g.lineTo(28, 0); g.lineTo(0, 28); g.lineTo(-28, 0); g.closePath(); g.stroke(); g.restore();
    paint(g, blob([[3430, 1100], [3426, 960], [3470, 930], [3590, 922], [3710, 930], [3752, 960], [3748, 1100]]), { ...A, fill: '#dc9073' });
    paint(g, blob([[3340, 1110], [3334, 940], [3346, 874], [3396, 850], [3444, 874], [3456, 940], [3450, 1110]]), { ...A, fill: '#d6876b' });
    paint(g, blob([[3724, 1110], [3718, 940], [3730, 874], [3780, 850], [3828, 874], [3840, 940], [3834, 1110]]), { ...A, fill: '#c3735a' });
    // 小圓桌
    plank(g, 3114, 924, 26, 190, { fill: '#a87553' });
    paint(g, oval(3127, 918, 160, 30), { fill: '#a87553', line: INK, lw: 4 });
    paint(g, oval(3127, 906, 160, 30), { fill: '#d3a377', dark: '#a06f4e', light: '#ffe0ae', line: INK, lw: 4, ang: -.05, ang2: .05 });
    // 書
    const book = (x, y, w, h, f, l) => { paint(g, rrect(x, y, w, h, 6), { fill: f, line: INK, lw: 4 }); g.fillStyle = '#fbf1da'; g.fill(rrect(x + w - 16, y + 4, 12, h - 8, 3)); g.strokeStyle = l; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 18, y + 4); g.lineTo(x + 18, y + h - 4); g.stroke(); };
    book(2990, 872, 122, 27, '#7486b5', '#b4c0e0'); book(3002, 846, 104, 26, '#d58a7c', '#f3c2b0'); book(2986, 822, 114, 24, '#8fb39a', '#c8dcc4');
    // 檯燈
    paint(g, oval(3140, 902, 42, 11), { fill: '#e0b06e', line: INK, lw: 4 });
    paint(g, blob([[3132, 902], [3122, 862], [3110, 822], [3124, 782], [3134, 734], [3146, 734], [3156, 782], [3170, 822], [3158, 862], [3148, 902]]), { fill: '#8a9ac4', dark: '#5a689a', light: '#dbe6fa', line: INK, lw: 4 });
    const sd = new Path2D(); sd.moveTo(3084, 588); sd.quadraticCurveTo(3140, 578, 3196, 588); sd.lineTo(3246, 736); sd.quadraticCurveTo(3140, 760, 3034, 736); sd.closePath();
    paint(g, sd, { fill: '#ffd98c', light: '#fffbe0', lightA: .6, ang2: -1.6, line: INK, lw: 4.5, shade: c => glow(c, 3140, 700, 130, '255,252,226', .9) });
    // 茶杯
    paint(g, oval(3222, 906, 46, 10), { fill: '#f0e3cc', line: INK, lw: 4 });
    g.strokeStyle = INK; g.lineWidth = 13; g.beginPath(); g.ellipse(3252, 880, 13, 12, 0, -1.4, 1.6); g.stroke(); g.strokeStyle = '#fbf3e2'; g.lineWidth = 6; g.stroke();
    paint(g, blob([[3190, 862], [3222, 868], [3254, 862], [3250, 888], [3236, 904], [3208, 904], [3194, 888]]), { fill: '#fbf3e2', line: INK, lw: 4 });
    paint(g, oval(3222, 862, 32, 8), { fill: '#b87a4c', line: INK, lw: 4 });
  }
  return bakeLight(roughen(raw), side * W, [LAMP.x + 20, LAMP.y + 110]);
}

// ---------- 光與紙：蓋在最上面 ----------
function paintLight(side) {
  const c = canvas(W, H), g = c.getContext('2d'); g.translate(-side * W, 0);
  glow(g, LAMP.x + 20, LAMP.y + 110, 760, '255,204,120', .30, 620); glow(g, LAMP.x + 20, LAMP.y + 130, 300, '255,228,160', .34);
  // 離檯燈越遠，牆越安靜（帶一點灰靛），但不壓暗貓的輪廓
  for (const [x, y, r, a] of [[-80, -80, 1500, .34], [-80, H + 80, 1100, .22], [W * 2 + 60, -80, 800, .26], [W, -200, 1700, .16]]) glow(g, x, y, r, '92,84,122', a);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = g.createPattern(Tex.paper, 'repeat'); g.translate(side ? 0 : -(W % 512), 0); g.fillRect(-600, 0, W + 1200, H);
  return c;
}
