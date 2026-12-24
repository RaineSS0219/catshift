// 兩隻貓：固定骨架 + 平滑外皮。頭、胸腔、骨盆和每段腿骨的尺寸都不變，只有關節在動，所以換姿勢不會變形
// 座標以「坐墊接觸點」為原點，貓面向 +x（面向中間的窗框）；右邊的貓整隻左右翻轉
'use strict';
const COATS = {
  black: { fill: '#1b1a23', line: null, ear: null },                 // 純黑剪影，身上沒有任何線條
  white: { fill: '#f6f0e4', line: '#4b4459', ear: '#efbcb8' }        // 一圈輪廓線，身上只留必要的一兩筆
};
const LINE = 5;                                      // 白貓輪廓線的粗細

// 骨架尺寸（以頭長 82 為基準，比例量自真貓側面照片）
const BONE = { arm: 76, fore: 74, thigh: 76, shin: 80, foot: 62 };
const R = { pelvis: 50, waist: 45, chest: 49, neck0: 41, neck1: 30, skull: 35, muzzle: 17 };

// pl 骨盆、m 腰、c 胸腔、h 頭；fn/ff 近側與遠側前腳掌、hn/hf 後腳掌；mt 後腳掌（腳跟到腳趾）立起的角度
// 從背線分出來，貼著屁股的弧度繞到前面，尾尖停在前腳旁邊
const FLOOR_TAIL = [[-107, -101], [-128, -54], [-95, -12], [6, -8.5], [104, -7.5]];
const POSE = {
  sit: { pl: [-68, -53], m: [-24, -118], c: [38, -164], h: [70, -254], roll: 0, fn: [80, -11], ff: [80, -11], hn: [26, -11], hf: [26, -11], mt: 3.14, mf: 3.14, kn: .62, el: .16, wr: 14, be: 0, ta: 1,
    tail: [[-98, -24], [-152, -11], [-196, -28], [-214, -74], [-200, -118]], tf: 0 },
  loaf: { pl: [-86, -50], m: [-14, -70], c: [72, -66], h: [128, -142], roll: 0, fn: [164, -11], ff: [164, -11], hn: [-6, -11], hf: [-6, -11], mt: 3.14, mf: 3.14, kn: .7, el: 1, wr: 3, be: 28, ta: 1, tail: FLOOR_TAIL, tf: 1 },
  curl: { pl: [-86, -50], m: [-22, -70], c: [62, -48], h: [140, -41], roll: .22, fn: [162, -11], ff: [162, -11], hn: [-6, -11], hf: [-6, -11], mt: 3.14, mf: 3.14, kn: .7, el: 1, wr: 3, be: 28, ta: 1, tail: FLOOR_TAIL, tf: 1 },
  stand: { pl: [-50, -154], m: [48, -156], c: [146, -156], h: [210, -226], roll: 0, fn: [160, -11], ff: [186, -11], hn: [-38, -11], hf: [-8, -11], mt: 4.3, mf: 4.3, kn: .8, el: .3, wr: 14, be: -30, ta: 0,
    tail: [[-88, -172], [-132, -176], [-172, -204], [-182, -248], [-162, -286]], tf: 0 },
  stretch: { pl: [-76, -178], m: [12, -140], c: [98, -78], h: [168, -96], roll: 0, fn: [286, -11], ff: [262, -11], hn: [-38, -11], hf: [-8, -11], mt: 4.3, mf: 4.3, kn: .8, el: .3, wr: 5, be: -30, ta: 0,
    tail: [[-106, -204], [-138, -238], [-148, -284], [-128, -324], [-88, -340]], tf: 0 },
  // 前搖：重心往後坐、頭壓低、尾巴放下
  wind: { pl: [-82, -138], m: [16, -136], c: [112, -128], h: [182, -170], roll: .2, fn: [160, -11], ff: [186, -11], hn: [-38, -11], hf: [-8, -11], mt: 4.3, mf: 4.3, kn: .9, el: .5, wr: 14, be: -30, ta: 0,
    tail: [[-106, -162], [-146, -146], [-184, -122], [-222, -112], [-254, -124]], tf: 0 },
  // 壓到最深：胸口更低、屁股更高、下巴抬起
  deep: { pl: [-88, -186], m: [2, -140], c: [92, -68], h: [164, -94], roll: -.2, fn: [294, -11], ff: [272, -11], hn: [-38, -11], hf: [-8, -11], mt: 4.45, mf: 4.45, kn: .6, el: .15, wr: 4, be: -30, ta: 0,
    tail: [[-116, -214], [-146, -252], [-150, -300], [-122, -334], [-82, -336]], tf: 0 },
  // 重心往前送：身體越過前腳，一條後腿往後拉長
  pull: { pl: [8, -138], m: [98, -128], c: [186, -148], h: [246, -218], roll: -.22, fn: [294, -11], ff: [272, -11], hn: [-122, -11], hf: [-8, -11], mt: 5.5, mf: 4.7, kn: .5, el: .2, wr: 14, be: -30, ta: 0,
    tail: [[-30, -156], [-76, -150], [-120, -128], [-164, -118], [-204, -134]], tf: 0 },
  // 走路時的上半身：頭往前伸、和背差不多高，尾巴放低、尾尖微翹
  walk: { pl: [-52, -150], m: [46, -146], c: [148, -148], h: [226, -200], roll: .06, fn: [160, -11], ff: [186, -11], hn: [-38, -11], hf: [-8, -11], mt: 4.3, mf: 4.3, kn: .9, el: .62, wr: 14, be: -30, ta: 0,
    tail: [[-92, -166], [-136, -150], [-178, -126], [-220, -116], [-256, -134]], tf: 0 },
  groom: { pl: [-68, -53], m: [-44, -122], c: [34, -160], h: [122, -146], roll: .74, kn: .62, be: 0 }
};
// 尾巴用「根部 + 每一節的角度與長度」來記，捲起來時才會繞過去，而不是縮成一根棍子
for (const k in POSE) {
  const p = POSE[k]; if (!p.tail) continue; const T = p.tail, a = [], l = [];
  for (let i = 0; i < 4; i++) { const dx = T[i + 1][0] - T[i][0], dy = T[i + 1][1] - T[i][1]; let q = Math.atan2(dy, dx); if (!p.tf && q < 0) q += TAU; a.push(q); l.push(Math.hypot(dx, dy)); }
  p.tail = { o: T[0], a, l }; p.sw = p.tf ? .05 : 1;                     // sw = 尾巴擺動的幅度
}
function unfold(T) { let [x, y] = T.o; const o = [[x, y]]; T.a.forEach((a, i) => { x += Math.cos(a) * T.l[i]; y = Math.min(-6, y + Math.sin(a) * T.l[i]); o.push([x, y]); }); return o; }
const mix = (a, b, t) => Array.isArray(a) ? a.map((v, i) => mix(v, b[i], t)) : a + (b - a) * t;
const FEET = { hn: [0, .5], fn: [.18, .68], hf: [.34, .84], ff: [.5, 1] };                       // 四隻腳輪流踏步
const LAG = { c: [0, .9], m: [.04, .95], pl: [.08, 1], h: [.05, 1], roll: [.12, 1] };             // 身體各部位先後帶動，不是整塊一起移
function blend(A, B, t) {                            // t 是 0～1 的線性進度，緩急在這裡處理
  if (t <= 0) return A; if (t >= 1) return B; const o = {}, e = ramp(t, 0, 1);
  for (const k in A) {
    if (FEET[k]) { const q = ramp(t, ...FEET[k]), d = Math.abs(B[k][0] - A[k][0]); o[k] = mix(A[k], B[k], q); o[k][1] -= Math.sin(q * Math.PI) * Math.min(12, d * .16); }
    else if (k === 'tail') { const q = ramp(t, .15, 1); o[k] = { o: mix(A.tail.o, B.tail.o, ramp(t, ...LAG.pl)), a: mix(A.tail.a, B.tail.a, q), l: mix(A.tail.l, B.tail.l, q) };
      if (A.tf !== B.tf) A.tail.a.forEach((a, i) => { const v = A.tf ? 1 - t : t, z = i ? [.4, .95, 0, .5] : [0, .5, .3, .9], w = q => A.tf ? 1 - q : q, X = w(ramp(v, z[0], z[1])), Y = w(ramp(v, z[2], z[3])), x = lerp(Math.cos(a) * A.tail.l[i], Math.cos(B.tail.a[i]) * B.tail.l[i], X), y = lerp(Math.sin(a) * A.tail.l[i], Math.sin(B.tail.a[i]) * B.tail.l[i], Y); o[k].a[i] = Math.atan2(y, x); o[k].l[i] = Math.hypot(x, y); }); }   // 趴下時尾巴從旁邊掃到身前
    else o[k] = mix(A[k], B[k], LAG[k] ? ramp(t, ...LAG[k]) : e);
  }
  return o;
}
// 一連串姿勢：[開始秒, 結束秒, 姿勢, 頭的俯仰]
function play(list, u, f) { let p = list[0][2]; f.pitch = list[0][3]; for (let i = 1; i < list.length; i++) { const [a, b, q, h] = list[i]; if (u <= a) break; const t = Math.min(1, (u - a) / (b - a)); p = blend(p, POSE[q], t); f.pitch = lerp(f.pitch, h, ramp(t, 0, 1)); } return p; }
const WAKE = [[0, 0, POSE.curl, -.1], [2.6, 5.4, 'loaf', .2], [6.8, 9, 'stand', .2], [9.1, 10.3, 'wind', -.1], [10.2, 12.6, 'stretch', 0], [12.5, 14.6, 'deep', .2], [14.8, 17, 'pull', .3], [17.6, 19.4, 'stand', .15], [19.4, 21.6, 'sit', .1], [28.5, 31, 'sit', .5]];
const REST = [[0, 0, POSE.sit, .5], [13, 15, 'sit', .1], [29.4, 31.4, 'stand', .15], [31.5, 32.7, 'wind', -.1], [32.6, 35, 'stretch', 0], [34.9, 37, 'deep', .2], [37.2, 39.2, 'pull', .3], [39.7, 41.4, 'stand', .15], [41.4, 43.6, 'loaf', .1], [44.6, 48, 'curl', -.1]];

// ---------- 走路與轉身 ----------
const STROLL = .75;                                  // 醒來後走下坐墊、到長椅上坐的機率（0 = 永遠待在坐墊上）
const EDGE = 260, DROP = 19;                         // 坐墊邊緣離貓的位置、坐墊比長椅高多少
const STEPS = 1.5, STRIDE = 256, WALK = 2.6, TURN = 3, PIVOT = 24;      // 一步的長度約是肩高的兩倍，和真貓一樣
const goes = (k, side) => hash(k * 13 + side * 5 + 3) < STROLL;
const ground = (X, w) => DROP * ramp(X, EDGE - w, EDGE + w);                                     // 走過坐墊邊緣時，地面的高度
// 上半身從站姿慢慢換成走路的樣子（e：0～1），腳另外算
function gait(e) { const A = POSE.stand, B = POSE.walk, p = {}; for (const k in A) p[k] = FEET[k] ? [...A[k]] : k === 'tail' ? { o: mix(A.tail.o, B.tail.o, e), a: mix(A.tail.a, B.tail.a, e), l: mix(A.tail.l, B.tail.l, e) } : mix(A[k], B[k], e); p.land = {}; p.fx = {}; p.sb = [0, 0]; return p; }
// 離地的一步：前半腳掌往後折，後半伸直準備落地
const fold = e => Math.sin(Math.min(1, e * 1.25) * Math.PI) * (e < 1 ? 1 : 0);
function walk(q, e0, e1) {                           // q：0～1。腳踩定了就不滑動，身體等速往前
  const V = lerp(-.45, STEPS + .45, q), T = STEPS + .9, A = .9, x = q * T, s = x < A ? x * x / A / 2 : x > T - A ? STEPS - (T - x) ** 2 / A / 2 : x - A / 2;
  const go = ramp(q, 0, .2) * (1 - ramp(q, .8, 1)), p = gait(Math.max(go, lerp(e0, e1, ramp(q, 0, 1))));
  const foot = (k, o, high) => {
    let X = 0, up = 0, from = 0, to = 0, m = 0, f = 0;
    for (let n = -1; n <= 2; n++) { const a = Math.max(0, Math.min(STEPS, n + o - .5)), b = Math.max(0, Math.min(STEPS, n + o + .5)), e = Math.max(0, Math.min(1, (V - n - o + .19) / .38)), z = smooth(e); if (b <= a) continue; X += (b - a) * z; if (e > 0) { from = a; to = b; m = z; } if (e > 0 && e < 1) { up = Math.sin(e * Math.PI) * Math.min(1, (b - a) * 1.6); f = fold(e) * Math.min(1, (b - a) * 1.6); } }
    const d = (X - s) * STRIDE, h = p[k][0]; p.land[k] = [h + (from - s) * STRIDE, h + (to - s) * STRIDE, m]; p[k][0] += d; p[k][1] -= up * high; p.fx[k] = f; return [d, f];
  };
  const heel = ([d, f]) => 4.25 - Math.min(0, d) * .0095 - Math.max(0, d) * .0035 + f * .35;
  p.mt = heel(foot('hn', 0, 15)); const [a] = foot('fn', .25, 20); p.mf = heel(foot('hf', .5, 15)); const [b] = foot('ff', .75, 20);
  p.sb = [a, b];                                      // 肩胛骨跟著前腳前後滑
  const w = V * TAU * 2; p.pl[1] += Math.sin(w) * 3 * go; p.c[1] += Math.sin(w + 1.6) * 3 * go; p.m[1] += Math.sin(w + .8) * 2 * go; p.h[1] += Math.sin(w + 2.4) * 2.5 * go; p.h[0] += Math.cos(w + 1.6) * 3 * go;
  return { p, x: s * STRIDE };
}
// 轉身：從正上方看，脊椎每一點各自轉向，頭最先、屁股最後，所以中途身體會彎成 C 形，不是整隻翻面
const lagAt = x => .40 * (1 - Math.max(0, Math.min(1, (x + 90) / 310)));
function spinePlan(t) {
  const N = 34, x0 = -90, st = 10, th = [], X = [0], Z = [0]; for (let i = 0; i <= N; i++) { const L = lagAt(x0 + i * st); th.push(Math.PI * ramp(t, L, L + .60)); }
  for (let i = 0; i < N; i++) { const a = (th[i] + th[i + 1]) / 2; X.push(X[i] + Math.cos(a) * st); Z.push(Z[i] + Math.sin(a) * st); }
  const at = x => { const u = Math.max(0, Math.min(N - .001, (x - x0) / st)), i = Math.floor(u), f = u - i; return { x: lerp(X[i], X[i + 1], f), z: lerp(Z[i], Z[i + 1], f), a: lerp(th[i], th[i + 1], f) }; }, o = at(PIVOT);
  return x => { const v = at(x); return { x: v.x - o.x + PIVOT, z: v.z - o.z, a: v.a }; };
}
const STEP_AT = { fn: [.02, .27, .52, .77], ff: [.145, .395, .645], hn: [.26, .52, .78], hf: [.39, .65, .87] }, STEP_T = .125;
function turn(q, e0, e1) {
  const p = gait(lerp(e0, e1, ramp(q, 0, 1))), S = POSE.stand, other = { fn: 'ff', ff: 'fn', hn: 'hf', hf: 'hn' }, plan = spinePlan(q), cache = {};
  const ideal = (k, t) => { const f = k[0] === 'f', b = f ? S.c[0] : S.pl[0], v = (cache[t] = cache[t] || spinePlan(t))(b), u = lerp(S[k][0], S[other[k]][0], t) - b, l = (k[1] === 'n' ? 1 : -1) * 15 * Math.sin(Math.PI * Math.min(1, Math.max(0, t))); return [v.x + u * Math.cos(v.a) - l * Math.sin(v.a), v.z + u * Math.sin(v.a) + l * Math.cos(v.a)]; };
  p.plan = plan; p.foot = {};
  for (const k in STEP_AT) {
    const W = STEP_AT[k]; let P = ideal(k, 0), up = 0, fx = 0, from = P, to = P, m = 0;
    W.forEach((w, i) => { const e = Math.max(0, Math.min(1, (q - w) / STEP_T)); if (e <= 0) return; const L = i === W.length - 1 ? ideal(k, 1) : ideal(k, (w + STEP_T + W[i + 1]) / 2 + .03); from = P; to = L; m = smooth(e); P = mix(P, L, m); up = Math.sin(e * Math.PI); fx = fold(e); });
    const f = k[0] === 'f', b = f ? p.c[0] : p.pl[0], v = plan(b), dx = P[0] - v.x, dz = P[1] - v.z, c = Math.cos(v.a), n = Math.sin(v.a);
    p.foot[k] = { x: P[0], z: P[1], lat: -dx * n + dz * c }; p[k] = [b + dx * c + dz * n, -11 - up * (f ? 18 : 13)]; p.land[k] = [from[0], to[0], m]; p.fx[k] = fx * .8;
    if (!f) p[k === 'hn' ? 'mt' : 'mf'] = 4.25 - Math.min(0, p[k][0] - S[k][0]) * .0095 + fx * .3;
  }
  return p;
}
const clone = p => JSON.parse(JSON.stringify(p));

// ---------- 交班時間表：只看時鐘算，兩台螢幕不必互相溝通就會同步 ----------
const SLOT = 240;                                    // 平均 4 分鐘，加上亂數後每次間隔 3～5 分鐘
const shiftAt = k => k * SLOT + (hash(k) - .5) * 60;
const shiftIndex = t => { let k = Math.floor(t / SLOT) + 1; while (shiftAt(k) > t) k--; return k; };
const INTRO = 50;                                    // 一次交班從頭到尾的秒數

function acting(side, t) {
  const k = shiftIndex(t), u = t - shiftAt(k), len = shiftAt(k + 1) - shiftAt(k), waking = (k & 1) === side;
  const f = { pitch: .5, front: 0, eyeN: 1 }, seed = side * 100 + k * 7, breath = Math.sin(t * TAU / 4.6 + side * 2);
  let p, awake = 1, gx = 0, d = 1, intro = INTRO; const S = STEPS * STRIDE;
  if (waking) {                                       // 醒來：抬頭 → 站起來 → 伸懶腰 → 坐好 → 看對方
    p = play(WAKE, u, f); awake = ramp(u, 2.6, 5.4);
    if (goes(k, side) && u > INTRO) {                 // 走下坐墊，到長椅上坐著看雨
      const v = u - INTRO; intro = INTRO + 9;
      if (v < 2) p = play([[0, 0, POSE.sit, .5], [0, 2, 'stand', .15]], v, f);
      else if (v < 2 + WALK) { const w = walk((v - 2) / WALK, 0, 0); p = w.p; gx = w.x; f.pitch = .15; }
      else { gx = S; p = play([[0, 0, POSE.stand, .15], [.1, 2.4, 'sit', .5]], v - 2 - WALK, f); }
    }
  } else {                                            // 去睡：注意到對方 → 對看 → 站起來伸懶腰 → 趴下 → 睡著
    let v = u;
    if (goes(k - 1, side)) {                          // 上一班走下了坐墊：伸完懶腰，轉身走回去，在坐墊上轉一圈才躺下
      const a = 41.4, b = a + TURN, c = b + WALK, e = c + TURN; gx = u < e ? S : 0; v = u < a ? u : u < e ? a : u - (e - a);
      if (u >= a && u < e) {
        f.pitch = .15;
        if (u < b) p = turn((u - a) / TURN, 0, 1);
        else if (u < c) { const w = walk((u - b) / WALK, 1, 1); p = w.p; d = -1; gx = S + 2 * PIVOT - w.x; }
        else { p = turn((u - c) / TURN, 1, 0); d = -1; gx = 2 * PIVOT; }
      }
    }
    if (!p) p = play(REST, v, f); awake = 1 - ramp(v, 44, 47);
  }
  f.eyeN = awake;
  const plan = p.plan; p = clone(p); p.plan = plan; p.tail = unfold(p.tail);
  { const d = waking ? 13 : 35.4, sh = ramp(u, d, d + .8) * (1 - ramp(u, d + 1.1, d + 1.7)) * Math.sin(u * 50); p.c[1] += sh * .9; p.m[1] += sh * .6; p.h[1] += sh * 1.1; }   // 伸到底時微微顫一下

  // ---- 醒著時的小動作 ----
  if (waking && u > intro) {
    const D = 14, n = Math.floor((u - intro) / D), s = u - intro - n * D;
    if (intro + (n + 1) * D <= len) {
      const q = hash(seed * 31 + n * 17 + 5), e = ramp(s, .8, 2.6) * (1 - ramp(s, D - 2.6, D - .8));
      if (q < .3) lickPaw(p, f, s, e);
      else if (q < .5) { f.pitch = lerp(f.pitch, .02, e); p.h[0] += 8 * e; }                 // 看看對方
      else if (q < .74) { f.front = e; f.pitch = lerp(f.pitch, 0, e); }                       // 轉頭看向房間裡的你
      else f.pitch += (hash(seed + n * 5) - .5) * .5 * e;
    }
  }
  // 耳朵抖動、尾巴、呼吸
  f.ear1 = twitch(t, seed + 1, awake > .5 ? 7 : 19); f.ear2 = twitch(t, seed + 9, awake > .5 ? 11 : 27);
  const sw = p.sw;
  p.tail = p.tail.map(([x, y], i) => { const w = i / 4, a = Math.sin(t * .95 - i * .55 + side) * .7 + Math.sin(t * .37 - i * .3) * .5; return [x + a * 26 * w * w * sw, y + Math.cos(t * .95 - i * .6) * 15 * w * w * sw]; });
  p.br = breath * (awake > .5 ? .8 : 1.8); p.h[1] -= p.br * .6;
  p.h[0] += Math.sin(t * .43 + side) * 2 * awake; p.roll += Math.sin(t * .31 + side * 2) * .025 * awake;
  // 站到地面上：每隻腳踩在自己下面的高度，身體跟著
  p.gx = gx; p.d = d; const at = (x, w) => ground(gx + d * x, w);
  const step = q => p.land ? lerp(at(p.land[q][0], 14), at(p.land[q][1], 14), p.land[q][2]) : at(p[q][0], 14);   // 跨過坐墊邊緣時，高度跟著這一步慢慢變
  for (const q of ['hn', 'hf', 'fn']) p[q][1] += step(q); p.ff[1] += lerp(step('ff'), at(p.c[0], 70), p.arm || 0);
  p.gh = at(plan ? plan(-23).x : -23, 70); p.gf = at(plan ? plan(p.c[0] + 20).x : p.c[0] + 20, 70); const tr = plan && plan(-88); p.pl[1] += p.gh; p.m[1] += (p.gh + p.gf) / 2; p.c[1] += p.gf; p.h[1] += p.gf; p.tail = p.tail.map(([x, y]) => [x, y + at(tr ? tr.x + (x + 88) * Math.cos(tr.a) : x, 90)]);
  return { p, f, waking, u, k, gx, d };
}
function twitch(t, seed, D) { const n = Math.floor(t / D), s = t - n * D - hash(n * 29 + seed) * (D - 1); return s > 0 && s < .5 ? Math.sin(s / .5 * Math.PI) * Math.sin(s * 40) : 0; }
// 理毛（照真貓側面照片）：近側的腳撐地，遠側的前臂從胸口往前伸一小段、腳掌往下垂，頭低下去舔；手肘藏在胸口後面
function groom(p, f, e, paw) { for (const k of ['pl', 'm', 'c', 'h', 'roll', 'kn', 'be']) p[k] = mix(p[k], POSE.groom[k], e); p.arm = e; p.ff = mix(p.ff, paw, e); f.pitch = lerp(f.pitch, 0, e); }
function lickPaw(p, f, s, e) { const L = Math.sin(s * TAU / 1.1); groom(p, f, e, [158, -85]); p.h[0] -= L * 5 * e; p.h[1] += (L * 2.5 - 1) * e; p.roll += L * .1 * e; }

// ---------- 外皮：把骨架包成一個平滑的形狀 ----------
// 兩根骨頭的關節位置：長度固定，side 決定往前彎（膝）還是往後彎（肘）
function joint(a, b, l1, l2, side, fold, floor) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(1, Math.hypot(dx, dy)), D = Math.min(d, l1 + l2 - .5), x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)) * fold * side, q = x / D;
  return [a[0] + dx * q + dy / d * h, Math.min(floor, a[1] + dy * q - dx / d * h)];
}
const PAW_DROOP = .56;                               // 舔手時腳掌下垂的角度（弧度）
function rig(p, f) {
  const arm = p.arm || 0, c = p.c, pl = p.pl, seg = (a, b, r0, r1) => [a, b, r0, r1];
  // 前腳：手肘到手腕幾乎一樣粗、筆直；腳掌是低低往前伸的一小塊；離地時手腕會彎、腳掌自然下垂
  const front = (paw, dx, lift, fx, sb) => {
    const up = fx !== undefined ? 0 : Math.min(14, Math.max(0, -11 + ground(p.gx + p.d * paw[0], 14) - paw[1])) * (1 - lift), S = [c[0] + 18 + dx + (sb || 0) * .16, c[1] + 10];
    const wa = lerp(Math.atan2(p.wr, 15), PAW_DROOP, lift) + .2 * Math.sin(Math.PI * lift), wl = lerp(Math.hypot(15, p.wr), 27, lift);   // 抬起來時腳掌順著前臂彎成一道淺淺的弧，不是折成直角
    const w = lift > 0 ? [paw[0] - Math.cos(wa) * wl, paw[1] - Math.sin(wa) * wl] : mix([paw[0] - 15 + up * .7, paw[1] - p.wr - up * .9], [paw[0] + 9, paw[1] - 25], fx || 0), E = joint(S, w, BONE.arm, BONE.fore, -1, lerp(p.el, .82, lift), -17 + (p.gf || 0));
    const heel = lift > 0 ? mix([paw[0] - 13, paw[1] + 1], [(w[0] + paw[0]) / 2 + Math.sin(wa) * 4, (w[1] + paw[1]) / 2 - Math.cos(wa) * 4], lift) : mix([paw[0] - 13 + up * .3, paw[1]], [paw[0] + 2, paw[1] - 11], fx || 0);
    return [seg(S, E, 28, 16), seg(E, w, 15.5, 12.5), seg(w, heel, 12.5, lerp(11, 12.5, lift)), seg(heel, [paw[0] + 1, paw[1] + 1.5 * (1 - lift)], lerp(11, 12, lift), lerp(10, 11.5, lift))];
  };
  const hind = (paw, dx, mt) => {
    const S = [pl[0] + lerp(-4, 6, p.ta) + dx, pl[1] + lerp(4, -2, p.ta)], bl = [paw[0] - 14, paw[1]], hk = [bl[0] + Math.cos(mt) * BONE.foot * .85, Math.min(-11 + (p.gh || 0), bl[1] + Math.sin(mt) * BONE.foot * .85)], K = joint(S, hk, BONE.thigh, BONE.shin, 1, p.kn, -28 + (p.gh || 0));
    return [seg(S, K, 45, lerp(29, 24, p.ta)), seg(K, hk, lerp(27, 23, p.ta), 12.5), seg(hk, bl, 11.5, 11.5), seg(bl, [paw[0], paw[1] + 2], 11.5, 9.5)];
  };
  const belly = p.m[1] + 17 - (p.m[1] + 45) * Math.min(1, p.be / 28);               // 趴下時肚子往下貼到地面
  const sb = p.sb || [0, 0], fx = p.fx || {}, blade = d => { const k = Math.min(1, Math.abs(d) / 70), y = c[1] - 22 - (d < 0 ? 13 : 5) * k; return seg([c[0] - 14 + d * .12, y], [c[0] + 4 + d * .16, y + 6], 22, 24); };
  const J = {
    torso: [...spline([pl, p.m, c], 4).slice(0, -1).map((q, i, S) => seg(q, S[i + 1] || c, ...[i, i + 1].map(j => (j < 4 ? lerp(R.pelvis, R.waist, j / 4) : lerp(R.waist, R.chest, j / 4 - 1)) + p.br * Math.sin(j / 8 * Math.PI)))), ...(p.be > 0 ? [seg([pl[0] + 6, belly], [c[0], belly], 28, 28)] : []), seg([c[0], c[1] - 8], p.h, R.neck0, R.neck1)],
    fn: front(p.fn, 0, 0, fx.fn, sb[0]), ff: front(p.ff, 0, arm, fx.ff, sb[1]), hn: hind(p.hn, 0, p.mt), hf: hind(p.hf, 0, p.mf)
  };
  J.neck = J.torso.length - 1; if (p.sb && !p.plan) J.torso.push(blade(sb[0]), blade(sb[1]));
  return p.plan ? bend(J, p) : J;
}
// 把直的骨架沿著彎曲的脊椎擺好，再投影到畫面上（z 是朝觀眾的距離，越近畫得稍微低一點）
function bend(J, p) {
  const V = p.plan, put = (q, r) => { const v = V(q[0]); return [[v.x, q[1] + v.z * .07], r * (1 - .15 * Math.abs(Math.sin(v.a)))]; };
  const leg = (L, k, b, lat) => { const v = V(b), c = Math.cos(v.a), n = Math.sin(v.a), F = p.foot[k], P = (q, l) => [v.x + (q[0] - b) * c - l * n, q[1] + (v.z + (q[0] - b) * n + l * c) * .07]; return L.map(([A, B, r0, r1], i) => [P(A, i ? F.lat : lat), P(B, F.lat), r0, r1]); };
  const o = { neck: J.neck, torso: J.torso.map(([A, B, r0, r1]) => { const a = put(A, r0), b = put(B, r1); return [a[0], b[0], a[1], b[1]]; }) };
  const f = [leg(J.fn, 'fn', p.c[0], 13), leg(J.ff, 'ff', p.c[0], -13)], h = [leg(J.hn, 'hn', p.pl[0], 13), leg(J.hf, 'hf', p.pl[0], -13)], c = V(p.c[0]), l = V(p.pl[0]);
  if (Math.cos(c.a) < 0) f.reverse(); if (Math.cos(l.a) < 0) h.reverse(); [o.fn, o.ff] = f; [o.hn, o.hf] = h; return o;
}
// 頭：側面與正面的耳朵一一對應，轉頭就是在兩者之間變形
const EARS = [[[-33, -14], [-27, -62], [-3, -33]], [[2, -33], [15, -55], [25, -23]]], EARS_F = [[[-34, -12], [-32, -60], [-8, -33]], [[8, -33], [32, -60], [34, -12]]];
const PINK = [[-27, -27], [-24, -50], [-12, -36]], PINK_F = [[-28, -26], [-28, -49], [-15, -35]];

const GS = 5, GX = -290, GY = -372, GW = 126, GH = 83, FAR = 400;                              // 距離場的格子
const newField = () => new Float32Array(GW * GH), fT = newField(), fL = newField(), fO = newField(), fB = newField();
function bone(F, s, k) {                             // 加上一段骨頭，k = 和既有形狀融合的程度
  const [a, b, r0, r1] = s, m = Math.max(r0, r1) + 34, dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1;
  const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - m - GX) / GS)), i1 = Math.min(GW - 1, Math.ceil((Math.max(a[0], b[0]) + m - GX) / GS)), j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - m - GY) / GS)), j1 = Math.min(GH - 1, Math.ceil((Math.max(a[1], b[1]) + m - GY) / GS));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = GX + i * GS - a[0], y = GY + j * GS - a[1], q = Math.max(0, Math.min(1, (x * dx + y * dy) / L)), ex = x - dx * q, ey = y - dy * q, n = j * GW + i;
    F[n] = smin(F[n], Math.sqrt(ex * ex + ey * ey) - r0 - (r1 - r0) * q, k);
  }
}
function smin(a, b, k) { const d = a > b ? a - b : b - a, m = a < b ? a : b; if (d >= k) return m; const h = 1 - d / k; return m - h * h * k * .25; }
function contour(F) {                                // 沿著距離 0 的地方描出平滑輪廓
  const next = new Map(), pos = new Map(), P = new Path2D(), loops = P.loops = [], pt = (id, i, j, i2, j2) => { if (!pos.has(id)) { const a = F[j * GW + i], b = F[j2 * GW + i2], q = a / (a - b); pos.set(id, [GX + (i + (i2 - i) * q) * GS, GY + (j + (j2 - j) * q) * GS]); } return id; };
  for (let j = 0; j < GH - 1; j++) for (let i = 0; i < GW - 1; i++) {
    const n = j * GW + i, c = (F[n] < 0 ? 1 : 0) | (F[n + 1] < 0 ? 2 : 0) | (F[n + GW + 1] < 0 ? 4 : 0) | (F[n + GW] < 0 ? 8 : 0); if (!c || c === 15) continue;
    const T = () => pt(n * 2, i, j, i + 1, j), B = () => pt((n + GW) * 2, i, j + 1, i + 1, j + 1), L = () => pt(n * 2 + 1, i, j, i, j + 1), Rr = () => pt(n * 2 + 3, i + 1, j, i + 1, j + 1), go = (a, b) => next.set(a, b);
    switch (c) { case 1: go(L(), T()); break; case 2: go(T(), Rr()); break; case 3: go(L(), Rr()); break; case 4: go(Rr(), B()); break; case 5: go(L(), T()); go(Rr(), B()); break; case 6: go(T(), B()); break; case 7: go(L(), B()); break; case 8: go(B(), L()); break; case 9: go(B(), T()); break; case 10: go(T(), Rr()); go(B(), L()); break; case 11: go(B(), Rr()); break; case 12: go(Rr(), L()); break; case 13: go(Rr(), T()); break; case 14: go(T(), L()); break; }
  }
  while (next.size) {
    const s = next.keys().next().value, pts = []; let e = s; while (next.has(e)) { pts.push(pos.get(e)); const q = next.get(e); next.delete(e); e = q; }
    const n = pts.length; if (n < 4) continue;
    let A = 0, my = 0; pts.forEach((q, i) => { const b = pts[(i + 1) % n]; A += q[0] * b[1] - b[0] * q[1]; my += q[1] / n; }); if (Math.abs(A) < 1900) continue;   // 太小的縫隙直接補滿
    const sm = pts.map((q, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n]; return [(a[0] + 2 * q[0] + b[0]) / 4, (a[1] + 2 * q[1] + b[1]) / 4]; }), md = i => [(sm[i % n][0] + sm[(i + 1) % n][0]) / 2, (sm[i % n][1] + sm[(i + 1) % n][1]) / 2];
    loops.push(sm); P.moveTo(...md(0)); for (let i = 1; i <= n; i++) P.quadraticCurveTo(...sm[i % n], ...md(i)); P.closePath();
  }
  return P;
}
// 前半身的輪廓只有真正疊在後半身上面的那幾段要畫；兩端漸細，太短的不畫
function overlap(loops, chain, a) {
  const out = [], depth = ([x, y]) => { const u = Math.max(0, Math.min(GW - 1.01, (x - GX) / GS)), v = Math.max(0, Math.min(GH - 1.01, (y - GY) / GS)), i = u | 0, j = v | 0, f = u - i, n = j * GW + i; return -lerp(lerp(fB[n], fB[n + 1], f), lerp(fB[n + GW], fB[n + GW + 1], f), v - j); };
  const away = ([x, y]) => { let m = 99; for (const [p, q, r0, r1] of chain) for (const u of [0, .5, 1]) m = Math.min(m, Math.hypot(x - lerp(p[0], q[0], u), y - lerp(p[1], q[1], u)) - lerp(r0, r1, u)); return m; };
  for (const L of loops) {
    const n = L.length, w = L.map(q => ramp(depth(q), 7, 15) * ramp(away(q), -2, 8) * a), z = w.findIndex(v => v < .03); if (z < 0) continue; let run = [];
    for (let k = 1; k <= n; k++) { const i = (z + k) % n; if (w[i] >= .03) run.push([L[i][0], L[i][1], w[i]]); else { if (run.length > 8 && Math.max(...run.map(q => q[2])) > .75) out.push(run); run = []; } }
  }
  return out;
}
function spline(pts, m) { const o = [], n = pts.length; for (let i = 0; i < n - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n - 1, i + 2)]; for (let j = 0; j < m; j++) { const t = j / m, t2 = t * t, t3 = t2 * t; o.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); } } o.push(pts[n - 1]); return o; }
function drawTail(g, T, root, extra, color, soft) {         // 一串由粗到細的圓連成尾巴：怎麼彎都圓滑；root = 1 時根部從背線漸漸長出來
  const n = T.length - 1, w = T.map((_, i) => { const u = i / n; return lerp(12, 8, u) * lerp(1, ramp(u, -.03, .3), root) + extra * (soft ? ramp(u, -.02, .16) : 1); }), p = new Path2D();
  for (let i = 0; i <= n; i++) {
    const [x, y] = T[i], k = w[i]; if (i % 2 === 0) { p.moveTo(x + k, y); p.arc(x, y, k, 0, TAU); }
    if (i < n) { const [X, Y] = T[i + 1], K = w[i + 1], d = Math.hypot(X - x, Y - y) || 1, a = (Y - y) / d, b = -(X - x) / d; p.moveTo(x + a * k, y + b * k); p.lineTo(X + a * K, Y + b * K); p.lineTo(X - a * K, Y - b * K); p.lineTo(x - a * k, y - b * k); p.closePath(); }
  }
  g.fillStyle = color; g.fill(p);
}
function tailEdge(T) {
  const n = T.length - 1, k = 12, q = new Path2D(), at = i => { const a = T[i - 1], b = T[Math.min(n, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = lerp(12, 8, i / n) + LINE / 2; return [T[i][0] + (b[1] - a[1]) / d * w, T[i][1] - (b[0] - a[0]) / d * w]; }, e = at(k);
  q.moveTo(T[0][0] + 13, T[0][1] - 13); q.quadraticCurveTo(e[0] - 1, T[0][1] + 6, ...e); for (let i = k + 1; i <= n; i++) q.lineTo(...at(i));
  q.arc(...T[n], 8 + LINE / 2, -Math.PI / 2, Math.PI / 2); return q;
}
const patch = q => { const p = new Path2D(); q.forEach((a, i) => i ? p.lineTo(...a) : p.moveTo(...a)); p.closePath(); return p; };

function skin(p, f) {                                // 回傳：身體輪廓、遠側的腿、耳朵
  const J = rig(p, f); let hs = 1, fold = 0;
  if (p.plan) {                                      // 轉身：頭跟著脊椎的方向轉，尾巴最後才甩過來
    const v = p.plan(p.h[0]), t = p.plan(-88), c = p.plan(p.c[0]), l = p.plan(p.pl[0]), k = Math.cos(t.a); hs = Math.cos(v.a) < 0 ? -1 : 1; f.front = ramp(Math.abs(Math.sin(v.a)), .15, .95);
    p.h = [v.x, p.h[1] + v.z * .07]; p.tail = p.tail.map(([x, y], i) => [t.x + (x + 88) * k - Math.sin(t.a) * 9 * i, y + t.z * .07 - Math.sin(t.a) * ramp(t.a, 1.35, 2.1) * 32 * i]); fold = ramp(c.a - l.a, .5, 1.1) * ramp(c.a, .8, 1.3) * (1 - ramp(l.a, .75, 1.5));
  }
  const fr = f.front, a = (p.roll - f.pitch * .42) * hs, cs = Math.cos(a), sn = Math.sin(a), H = ([x, y]) => [p.h[0] + x * hs * cs - y * sn, p.h[1] + x * hs * sn + y * cs];
  const head = [[H([0, 0]), H([.1, 0]), R.skull, R.skull], [H([lerp(8, 0, fr), 8]), H([lerp(29, 0, fr), lerp(9, 12, fr)]), lerp(24, 26, fr), lerp(R.muzzle, 24, fr)]];
  fT.fill(FAR); J.torso.forEach((s, i) => bone(fT, s, 26));
  fO.set(fT); for (const s of head) bone(fO, s, 16);
  const addLimb = (L, k = 16) => { fL.fill(FAR); for (const s of L) bone(fL, s, 7); for (let n = 0; n < fO.length; n++) if (fL[n] < 40) { const v = smin(fT[n], fL[n], k); if (v < fO[n]) fO[n] = v; } };
  const gr = Array.from({ length: GW }, (_, i) => ground(p.gx + p.d * (GX + i * GS), 12)), floor = () => { for (let j = Math.floor((-10 - GY) / GS); j < GH; j++) for (let i = 0; i < GW; i++) { const n = j * GW + i; fO[n] = Math.max(fO[n], GY + j * GS - 1 - gr[i]); } };
  const fur = w => { const k = ramp(p.arm, .72, .98); return [[p.c[0] + 34, p.c[1] + 50], [w[0] - 14, w[1] - 12], 15 * k, 13 * k]; };   // 舔手時胸口的毛把下巴和前臂之間的縫填滿，才不會像一隻眼睛
  addLimb(J.hn); addLimb(J.fn); floor(); const body = contour(fO); if (fold > 0) fB.set(fO);
  fO.set(fT); addLimb(J.hf); addLimb(p.arm > .5 ? [...J.ff, fur(J.ff[1][1])] : J.ff, lerp(16, 2, p.arm || 0)); floor(); const far = contour(fO);
  let over = null; if (fold > 0) {                    // 前半身繞到身體前面時，補上它蓋住後半身的那條線
    fO.fill(FAR); J.torso.forEach((s, i) => { if (i >= 5) bone(fO, s, 26); }); for (const s of head) bone(fO, s, 16); fT.set(fO); addLimb(J.fn); addLimb(J.ff); floor(); over = overlap(contour(fO).loops, J.torso.slice(2, 6), fold);
  }
  const E = mix(EARS, EARS_F, fr); E[0][1][0] += (f.ear1 || 0) * 7; E[1][1][0] += (f.ear2 || 0) * 7;
  return { J, H, head, body, far, over, ears: E.map(e => patch(e.map(H))) };
}
function drawCat(g, coat, st) {
  const C = COATS[coat], { p, f } = st, K = skin(p, f), { J, H } = K, ft = p.foot && Object.values(p.foot).map(q => q.x), x0 = ft ? Math.min(...ft) - 40 : Math.min(p.pl[0] - 50, p.hn[0]), x1 = ft ? Math.max(...ft) + 30 : Math.max(p.c[0] + 40, p.fn[0], p.arm ? 0 : p.ff[0]);
  g.lineCap = g.lineJoin = 'round';
  glow(g, (x0 + x1) / 2, 4 + (p.gh + p.gf) / 2, (x1 - x0) * .6, '40,18,48', .42, 13);
  const T = spline(p.tail, 12).map(q => p.tf > .35 ? [q[0], Math.min(q[1], p.gh - 8)] : q), put = (paths, tail) => {
    const line = C.line || C.fill, w = C.line ? LINE : 1;
    if (tail) drawTail(g, T, p.tf, w, line); g.strokeStyle = line; g.lineWidth = w * 2; for (const q of paths) g.stroke(q);
    if (tail) drawTail(g, T, p.tf, 0, C.fill); g.fillStyle = C.fill; for (const q of paths) g.fill(q);
  };
  put([K.far]); put([K.body, ...K.ears], true);      // 先描線再填色，重疊的形狀就合成同一個輪廓
  if (!C.line) return;
  g.lineWidth = LINE; g.strokeStyle = C.line;
  const inside = path => { g.save(); g.clip(K.body); g.stroke(path); g.restore(); };
  if (K.over) for (const L of K.over) for (let i = 1; i < L.length; i++) { g.lineWidth = LINE * L[i][2]; g.beginPath(); g.moveTo(L[i - 1][0], L[i - 1][1]); g.lineTo(L[i][0], L[i][1]); g.stroke(); }
  g.lineWidth = LINE;
  if (p.ta > .5) {                                   // 大腿：沿著股骨上緣繞過膝蓋的一筆
    const [S, k, r0, r1] = J.hn[0], d = Math.hypot(k[0] - S[0], k[1] - S[1]) || 1, x = (k[0] - S[0]) / d, y = (k[1] - S[1]) / d, q = new Path2D();
    q.moveTo(lerp(S[0], k[0], .3) + y * r0 * .92, lerp(S[1], k[1], .3) - x * r0 * .92); q.quadraticCurveTo(k[0] + (x + y) * r1, k[1] + (y - x) * r1, k[0] + x * r1, k[1] + y * r1 + r1 * .7);
    g.save(); g.globalAlpha = ramp(p.ta, .5, 1); inside(q); g.restore();
  }
  if (p.tf > .35) {                                  // 尾巴在身體前面
    if (p.tf > .97) inside(tailEdge(T));            // 躺好之後只要一條線：從背線接下來，繞到尾尖
    else { g.save(); g.clip(K.body); drawTail(g, T, p.tf, LINE, C.line, true); const z = ramp(p.tf, .8, 1) * 7; drawTail(g, T.map(([x, y]) => [x - z, y + z]), p.tf, 0, C.fill); g.restore(); drawTail(g, T, p.tf, 0, C.fill); }
  }
  g.fillStyle = C.ear; const pk = mix(PINK, PINK_F, f.front); g.fill(patch(pk.map(H))); if (f.front > .3) { g.save(); g.globalAlpha = (f.front - .3) / .7; g.fill(patch(PINK_F.map(([x, y]) => H([-x, y])))); g.restore(); }
}
