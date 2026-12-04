// 擺錘：角度 q（0 是正下方）、角速度 w。真正的物理：q'' = −10 sin q − 0.1 w + u。
// 每 0.05 秒記一次；真正的模擬在這 0.05 秒內再切成 10 小步。
const WDT = .05;
function wTrue(q, w, u) { for (let i = 0; i < 10; i++) { w += .005 * (-10 * sin(q) - .1 * w + u); q += .005 * w; } return [q, w]; }
// 世界模型：用資料學「下一步的角度、角速度」＝ 幾個特徵的加權和（最小平方法）。
// kind 0：直線模型（特徵 q、w、u、1）；kind 1：多給一個 sin q 特徵。
const wFeat = (kind, q, w, u) => kind ? [sin(q), q, w, u, 1] : [q, w, u, 1];
function wSolve(A, b) { const n = b.length, M = A.map((r, i) => [...r, b[i]]); for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (abs(M[r][c]) > abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]]; for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; } } return M.map((r, i) => r[n] / r[i]); }
function wFit(kind, range = .5, seed = 3, n = 300) {
  const R = rng(seed), X = [], Y = [];
  for (let i = 0; i < n; i++) { const q = (R() * 2 - 1) * range, w = (R() * 2 - 1) * 2 * range, u = (R() * 2 - 1) * 2, s = wTrue(q, w, u); X.push(wFeat(kind, q, w, u)); Y.push(s); }
  const m = X[0].length, AtA = seq(m, i => seq(m, j => X.reduce((a, x) => a + x[i] * x[j], 0) + (i === j ? 1e-9 : 0)));
  const co = [0, 1].map(o => wSolve(AtA, seq(m, i => X.reduce((a, x, k) => a + x[i] * Y[k][o], 0))));
  return (q, w, u) => { const f = wFeat(kind, q, w, u); return co.map(c => c.reduce((a, v, i) => a + v * f[i], 0)); };
}
// 從 (q0, 0) 放手，真實與模型各走 n 步
function wRoll(step, q0, n, u = 0) { let s = [q0, 0]; const out = [s]; for (let i = 0; i < n; i++) { s = step(s[0], s[1], u); out.push(s); } return out; }
// 在腦中試很多種做法：隨機產生 N 種「接下來 1 秒的出力」（每 0.25 秒換一次），用模型預測，挑離目標最近的。
const PU = 12, PH = 20;
function wPlan(model, s, target, R, N = 200) {
  let best = null, bc = Infinity;
  for (let n = 0; n < N; n++) {
    const us = seq(4, () => (R() * 2 - 1) * PU); let q = s[0], w = s[1], c = 0;
    for (let k = 0; k < PH; k++) { [q, w] = model(q, w, us[floor(k / 5)]); c += (q - target) ** 2 + .05 * w * w; }
    if (c < bc) { bc = c; best = us; }
  }
  return best;
}
// 執行 4 秒：每隔 every 步重新規劃一次，中間照著計畫走
function wMPC(model, target, every, seed = 5, T = 80) {
  const R = rng(seed); let s = [0, 0], plan = null, k0 = 0; const out = [[0, ...s, 0]], imag = [];
  for (let k = 0; k < T; k++) { if (k % every === 0) { plan = wPlan(model, s, target, R); k0 = k; let p = s.slice(); const im = [[k * WDT, p[0]]]; for (let j = 0; j < PH; j++) { p = model(p[0], p[1], plan[floor(j / 5)]); im.push([(k + j + 1) * WDT, p[0]]); } imag.push(im); } const j = k - k0, u = plan[min(3, floor(j / 5))]; s = wTrue(s[0], s[1], u); out.push([(k + 1) * WDT, ...s, u]); }
  out.imag = imag; return out;
}
const wHoldErr = (out, target) => { const t = out.filter(o => o[0] >= 2); return t.reduce((a, o) => a + abs(o[1] - target), 0) / t.length; };
// 5 個模型一起猜：同樣的資料，不同的起始亂數。意見越分歧，表示越沒把握。
const eF = x => sin(1.5 * x);
function eModels(W, k = 5) { const X = seq(41, i => [(-W + i / 40 * 2 * W) / 2]), Y = X.map(x => eF(x[0] * 2)); return seq(k, j => { const N = mlp(1, 12, 20 + j); nnTrain(N, X, Y, 2500); return x => nnf(N, [x / 2]); }); }
function eSpread(F, a, b) { let m = 0; for (let x = a; x <= b + 1e-9; x += .05) { const v = F.map(f => f(x)); m = max(m, max(...v) - min(...v)); } return m; }
function eErr(F, a, b) { let m = 0; for (let x = a; x <= b + 1e-9; x += .05) { const v = F.reduce((s, f) => s + f(x), 0) / F.length; m = max(m, abs(v - eF(x))); } return m; }

// 倒立擺（0 是正上方）：q'' = 10 sin q − 0.1 w + u，馬達出力最多 ±umax。控制器 u = −(30 q + 8 w)，超過上限就被截掉。
const LK = [30, 8];
const lF = (q, w, um) => { const u = clamp(-(LK[0] * q + LK[1] * w), -um, um); return [w, 10 * sin(q) - .1 * w + u]; };
// 「能量」V = [q w] P [q w]ᵀ，P 解自 AᵀP + PA = −I，A 是不考慮上限時、在正上方附近的直線近似。
const lP = (() => { const a = 10 - LK[0], b = -.1 - LK[1]; // A = [[0,1],[a,b]]
  // 未知數 p11, p12, p22：2a·p12 = −1；p11 + b·p12 + a·p22 = 0；2p12 + 2b·p22 = −1
  const p12 = -1 / (2 * a), p22 = (-1 - 2 * p12) / (2 * b), p11 = -b * p12 - a * p22; return [p11, p12, p22]; })();
const lV = (q, w) => lP[0] * q * q + 2 * lP[1] * q * w + lP[2] * w * w;
const lVd = (q, w, um) => { const [dq, dw] = lF(q, w, um); return 2 * ((lP[0] * q + lP[1] * w) * dq + (lP[1] * q + lP[2] * w) * dw); };
// 在格子點上找：V 小於多少時，每一點的能量都在下降。回傳這個值（保證範圍的邊界）。
function lLevel(um, n = 161) { let c = Infinity; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = -PI + 2 * PI * i / (n - 1), w = -8 + 16 * j / (n - 1); if (abs(q) + abs(w) < 1e-6) continue; if (lVd(q, w, um) >= 0) c = min(c, lV(q, w)); } return c; }
// 真的模擬 5 秒，看能不能扶正
function lSim(q, w, um, T = 5, rec) { const dt = .002; for (let t = 0; t < T; t += dt) { const [dq, dw] = lF(q, w, um); q += dt * dq; w += dt * dw; if (rec && round(t / dt) % 10 === 0) rec.push([q, w]); if (abs(q) > 4) return false; } return abs(q) < .05 && abs(w) < .2; }
// 從靜止放手時：保證範圍內最大的角度，與實際能扶正的最大角度
function lMaxAngle(um, c) { let g = 0, r = 0; for (let q = 0; q <= PI; q += .005) { if (lV(q, 0) < c) g = q; } for (let q = 0; q <= PI; q += .005) { if (lSim(q, 0, um)) r = q; else break; } return [g, r]; }
const wDeg = r => round(r * 180 / PI);

D('A6.2', '預測越遠，錯越多', '世界模型只看過擺動在 ±0.5 弧度以內（淡藍色範圍）的資料。從不同角度放手，比較模型預測的擺動（橘色）和真正的擺動（灰色）。', u => {
  const md = u.select('世界模型', ['直線模型', '多給一個 sin 特徵的模型']), q0 = u.range('放手的角度', .2, 2.8, .1, 1, ' 弧度'), g = u.cv(300), memo = {};
  u.draw(() => {
    if (!memo[md.v]) memo[md.v] = wFit(md.v); const T = wRoll(wTrue, q0.v, 100), Pd = wRoll(memo[md.v], q0.v, 100), e = k => { let m = 0; for (let i = 0; i <= k; i++) m = max(m, abs(T[i][0] - Pd[i][0])); return m; };
    const P = g.plot({ ...wide(g), xr: [0, 5], yr: [-3.2, 3.2], xl: '時間（秒）', yl: '角度（弧度）' }); g.rect(P.x, P.Y(.5), P.w, P.Y(-.5) - P.Y(.5), 'rgba(37,125,224,.10)');
    P.line(T.map((s, i) => [i * WDT, s[0]]), C.axis, '真正的', 2.5); P.line(Pd.map((s, i) => [i * WDT, clamp(s[0], -3.3, 3.3)]), C.o, '模型預測', 2, [5, 4]);
    u.say(`從 ${f1(q0.v)} 弧度放手。前 1 秒內，預測最多差 ${f2(e(20))} 弧度；前 5 秒內，最多差 ${f2(e(100))} 弧度。`);
  });
});

D('A6.4', '先在腦中試，再動手', '目標：把擺錘抬到 1.2 弧度並停住。每次要動之前，機器人先用世界模型在腦中試 200 種出力方式（每種 1 秒），挑預測最接近目標的那種。灰色虛線是每次「腦中想像」的結果，藍線是實際發生的。', u => {
  const md = u.select('世界模型', ['直線模型（只看過小擺動）', '多給一個 sin 特徵的模型']), ev = u.select('多久重新想一次', ['每 0.05 秒', '每 1 秒']); let seed = 1; u.btn('換一組亂數', () => { seed = seed % 10 + 1; });
  const g = u.cv(300), memo = {};
  u.draw(() => {
    const k = [md.v, ev.v, seed].join(); if (!memo[k]) { const M = memo['m' + md.v] || (memo['m' + md.v] = wFit(md.v)); memo[k] = wMPC(M, 1.2, ev.v ? 20 : 1, seed); }
    const O = memo[k], P = g.plot({ ...wide(g), xr: [0, 4], yr: [-1, 4], xl: '時間（秒）', yl: '角度（弧度）' }); P.hl(1.2, '目標 1.2');
    O.imag.forEach((im, i) => { if (ev.v || i % 4 === 0) P.line(im.map(p => [p[0], clamp(p[1], -1.1, 4.1)]), '#b5b5b5', '', 1, [3, 3]); });
    P.line(O.map(o => [o[0], clamp(o[1], -1.1, 4.1)]), C.b, '實際', 2.5); const over = O.some(o => abs(o[1]) > PI);
    u.say(`第 ${seed} 組亂數。2～4 秒之間，平均離目標 ${f2(wHoldErr(O, 1.2))} 弧度。${over ? '擺錘甩過了最高點！' : ''}`);
  });
});

D('A6.6', '5 個模型一起猜：意見不一，就是沒把握', '同樣的資料，訓練 5 個起始亂數不同的小網路（AI 篇第一章）。淡藍色是有資料的範圍；5 條藍線分得越開，表示越沒把握。灰色虛線是正確答案。', u => {
  const W = u.range('資料的範圍 ±', 1, 3, .5, 2), g = u.cv(300), memo = {};
  u.draw(() => {
    if (!memo[W.v]) { const F = eModels(W.v); memo[W.v] = { F, si: eSpread(F, -W.v, W.v), so: eSpread(F, W.v + .5, 6), ei: eErr(F, -W.v, W.v), eo: eErr(F, W.v + .5, 6) }; } const M = memo[W.v];
    const P = g.plot({ ...wide(g), xr: [-6, 6], yr: [-3, 3], xl: '輸入', yl: '輸出' }); g.rect(P.X(-W.v), P.y, P.X(W.v) - P.X(-W.v), P.h, 'rgba(37,125,224,.10)');
    P.fn(eF, C.axis, '正確答案', 2, [5, 4]); M.F.forEach((f, i) => P.fn(x => clamp(f(x), -3.1, 3.1), 'rgba(37,125,224,.7)', i ? '' : '5 個模型', 1.5));
    u.say(`範圍內：5 個模型最多差 ${f2(M.si)}，平均答案最多錯 ${f2(M.ei)}。範圍外（右邊離邊界 0.5 以上）：最多差 ${f2(M.so)}，平均答案最多錯 ${f2(M.eo)}。`);
  });
});

D('A6.9', '能量一直下降，就一定扶得起來', '倒立擺：橫軸是角度，縱軸是轉動的速度，正中間是「正立、不動」。紅色的地方，能量會上升；綠色橢圓裡每一點的能量都在下降，所以從裡面出發一定扶得起來。拖動圖上的點，看從那裡出發會怎樣。', u => {
  const um = u.range('馬達最大出力', 5, 40, 1, 10), g = u.cv(340); let st = [.6, 0], memo = {};
  u.draw(() => {
    if (!memo[um.v]) { const c = lLevel(um.v); memo[um.v] = { c, ma: lMaxAngle(um.v, c) }; } const { c, ma } = memo[um.v];
    const P = g.plot({ ...wide(g), xr: [-PI, PI], yr: [-8, 8], xl: '角度（弧度）', yl: '轉動速度（弧度/秒）' }), nx = 64, ny = 40, cw = P.w / nx, ch = P.h / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const q = -PI + (i + .5) * 2 * PI / nx, w = 8 - (j + .5) * 16 / ny; if (lVd(q, w, um.v) >= 0) g.rect(P.x + i * cw, P.y + j * ch, cw + .5, ch + .5, 'rgba(208,59,59,.22)'); }
    const ell = seq(181, k => { const t = k / 180 * 2 * PI, d = [cos(t), sin(t)], v = lV(d[0], d[1]), r = sqrt(c / v); return [P.X(d[0] * r), P.Y(clamp(d[1] * r, -8, 8))]; }); g.path(ell, C.g, 2.5, null, 'rgba(0,184,148,.15)', true);
    const rec = [], ok = lSim(st[0], st[1], um.v, 5, rec); P.line(rec.map(p => [clamp(p[0], -PI, PI), clamp(p[1], -8, 8)]), ok ? C.b : C.r, '', 2); P.pt(st[0], st[1], C.o, 7); P.pt(0, 0, C.ink, 4);
    const inside = lV(st[0], st[1]) < c;
    u.say(`保證範圍：靜止放手時 ${wDeg(ma[0])}° 以內；實際模擬能扶正的是 ${wDeg(ma[1])}° 以內。你選的起點${inside ? '在' : '不在'}保證範圍內，模擬結果：${ok ? '扶正了' : '沒扶正'}。`);
  });
  u.drag((x, y) => { const P = g.plots[0]; if (P) st = [clamp(P.iX(x), -PI, PI), clamp(P.iY(y), -8, 8)]; }, true);
});
