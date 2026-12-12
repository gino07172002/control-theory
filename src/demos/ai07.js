// AI 篇第七章：世界模型（進階）。擺錘沿用第六章（0 是正下方）。
// 相機：16×16 的小圖。擺錘長 5 格，畫成有點模糊的圓點加一根細桿。
const PX = 16;
function pImg(q, noise = 0, R = null) {
  const c = 7.5, bx = c + 5 * sin(q), by = c + 5 * cos(q), a = new Float64Array(PX * PX);
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
    let v = exp(-((x - bx) ** 2 + (y - by) ** 2) / 3.4);
    for (let k = 0; k <= 10; k++) { const px = c + (bx - c) * k / 10, py = c + (by - c) * k / 10; v = max(v, .5 * exp(-((x - px) ** 2 + (y - py) ** 2) / .5)); }
    a[y * PX + x] = v + (R ? noise * R.n() : 0);
  }
  return a;
}
// 主成分分析：找出最能代表一堆圖差別的 k 個方向（反覆乘共變異矩陣，並和前面的方向保持垂直）。
function pca(X, k = 2, seed = 1) {
  const D = X[0].length, M = X.length, mu = new Float64Array(D), R = rng(seed), P = [];
  X.forEach(a => a.forEach((v, j) => { mu[j] += v / M; }));
  const Xc = X.map(a => a.map((v, j) => v - mu[j])), dot = (a, b) => { let s = 0; for (let j = 0; j < D; j++) s += a[j] * b[j]; return s; };
  for (let n = 0; n < k; n++) {
    let v = new Float64Array(D).map(() => R() - .5);
    for (let it = 0; it < 120; it++) { const w = new Float64Array(D); for (const a of Xc) { const s = dot(a, v); for (let j = 0; j < D; j++) w[j] += s * a[j]; } for (const p of P) { const d = dot(w, p); for (let j = 0; j < D; j++) w[j] -= d * p[j]; } const l = sqrt(dot(w, w)); v = w.map(x => x / l); }
    P.push(v);
  }
  return a => P.map(p => { let s = 0; for (let j = 0; j < D; j++) s += (a[j] - mu[j]) * p[j]; return s; });
}
// 用 120 張轉一圈的圖做壓縮；再記下「圓上的相位」和角度怎麼對應，才能反推角度。
let P7;
function p7() {
  if (P7) return P7;
  const qs = seq(120, i => -PI + 2 * PI * i / 120), enc = pca(qs.map(q => pImg(q))), Z = qs.map(q => enc(pImg(q))), ph = z => atan2(z[1], z[0]);
  const s = sign(sin(ph(Z[1]) - ph(Z[0]))), o = ph(enc(pImg(0)));
  const ang = z => { let d = s * (ph(z) - o); while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; return d; };
  return P7 = { enc, Z, ang };
}

D('A7.1', '把畫面壓成兩個數字', '左邊是相機看到的 16×16 小圖。把它壓縮成兩個數字，畫在右邊（灰點是轉一圈的 120 張圖）。只看這兩個數字，能不能說出擺錘的角度？', u => {
  const q = u.range('擺錘角度', -180, 180, 1, 40, '°'), nz = u.range('相機雜訊', 0, .3, .01, 0), g = u.cv(320);
  u.draw(() => {
    const { enc, Z, ang } = p7(), th = q.v * PI / 180, im = pImg(th, nz.v, rng(7)), z = enc(im), est = ang(z) * 180 / PI;
    const s = min(14, (g.W * .42 - 20) / PX), x0 = 16, y0 = 40; g.txt('相機看到的畫面', x0, 22, { z: 12, c: C.mute });
    for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) { const v = clamp(round(255 * (1 - clamp(im[y * PX + x], 0, 1))), 0, 255); g.rect(x0 + x * s, y0 + y * s, s, s, `rgb(${v},${v},${v})`); }
    g.rect(x0, y0, s * PX, s * PX, null, C.axis);
    const m = 1.15 * max(...Z.map(a => hypot(a[0], a[1]))), sz = min(250, g.W * .42 - 10), P = g.plot({ x: g.W - sz - 12, y: 30, w: sz, h: sz, xr: [-m, m], yr: [-m, m], xl: '數字 1', yl: '數字 2' });
    Z.forEach(a => P.pt(a[0], a[1], '#ccc', 2.5)); P.pt(z[0], z[1], C.o, 7);
    let d = est - q.v; while (d > 180) d -= 360; while (d < -180) d += 360;
    u.say(`壓縮成 (${f2(z[0])}, ${f2(z[1])})。從這兩個數字反推角度：${round(est)}°（真正是 ${q.v}°，差 ${f1(abs(d))}°）`);
  });
});

// A7.2：背景（畫面最上面 3 排）每一刻隨機亮暗，無法預測。好模型猜對擺錘、壞模型角度偏一點；背景兩者都只能猜平均。
D('A7.2', '用整張畫面打分數，分不出好壞', '比較兩個世界模型預測的下一張畫面：好模型把擺錘猜對，壞模型的角度偏一點。背景閃爍越強，「整張畫面差多少」就越分不出誰好；只比壓縮後的兩個數字（A7.1）就分得出來。', u => {
  const fl = u.range('背景閃爍', 0, 2, .1, 1), bd = u.range('壞模型偏多少', 2, 30, 1, 10, '°'), g = u.cv(230);
  const shot = (q, f, R) => { const a = pImg(q); for (let j = 0; j < 3 * PX; j++) a[j] += R ? f * R() : f / 2; return a; };
  u.draw(() => {
    const { enc } = p7(), R = rng(11), n = 200, b = bd.v * PI / 180; let pg = 0, pb = 0, kg = 0, kb = 0, show;
    for (let i = 0; i < n; i++) {
      const q = (R() * 2 - 1) * 2, real = shot(q, fl.v, R), good = shot(q, fl.v), bad = shot(q + b, fl.v), zr = enc(real), zg = enc(good), zb = enc(bad);
      for (let j = 0; j < PX * PX; j++) { pg += (real[j] - good[j]) ** 2; pb += (real[j] - bad[j]) ** 2; }
      kg += hypot(zr[0] - zg[0], zr[1] - zg[1]); kb += hypot(zr[0] - zb[0], zr[1] - zb[1]); if (!i) show = [real, good, bad];
    }
    pg /= n; pb /= n; kg /= n; kb /= n;
    const s = min(7, (g.W - 60) / 3 / PX), w = s * PX, gap = (g.W - 3 * w) / 4;
    ['真正的下一張', '好模型預測', '壞模型預測'].forEach((t, k) => { const x0 = gap + k * (w + gap); g.txt(t, x0 + w / 2, 14, { a: 'center', z: 12, c: C.mute }); for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) { const v = clamp(round(255 * (1 - clamp(show[k][y * PX + x], 0, 1))), 0, 255); g.rect(x0 + x * s, 24 + y * s, s, s, `rgb(${v},${v},${v})`); } g.rect(x0, 24, w, w, null, C.axis); });
    const y0 = 40 + w, bar = (lab, a, c, row) => { const y = y0 + row * 34, L = 120, W = g.W - L - 90, m = max(a, c) || 1; g.txt(lab, 8, y + 14, { z: 12 }); g.rect(L, y + 2, W * a / m, 12, C.b); g.rect(L, y + 16, W * c / m, 12, C.o); g.txt('好 ' + f2(a), L + W * a / m + 6, y + 8, { z: 11 }); g.txt('壞 ' + f2(c), L + W * c / m + 6, y + 22, { z: 11 }); };
    bar('整張畫面差多少', pg, pb, 0); bar('兩個數字差多少', kg, kb, 1);
    const r1 = pb / max(pg, 1e-9), r2 = kb / max(kg, 1e-9), t = r => r > 99 ? '100 倍以上' : f1(r) + ' 倍';
    u.say(`200 張畫面平均：整張畫面的誤差，壞模型是好模型的 ${t(r1)}；壓縮後兩個數字的誤差，壞模型是好模型的 ${t(r2)}。`);
  });
});

// A7.3～A7.4：任務是把擺錘從正下方抬到 1.2 弧度並停住（和 A6.4 同一個目標）。
// 控制器 u = a·(1.2 − q) − b·w + c，限制在 ±12；要學的是 a、b、c 三個數字。
const QT7 = 1.2, K70 = [5, 1, 0];
const iPol = (k, q, w) => clamp(k[0] * (QT7 - q) - k[1] * w + k[2], -12, 12);
// 一次真實嘗試：從正下方靜止出發 4 秒，成本＝平均離目標幾弧度；ex 是收資料時加的隨機出力
function iEp(step, k, data, R, ex = 0) { let q = 0, w = 0, c = 0; for (let i = 0; i < 80; i++) { const u = clamp(iPol(k, q, w) + (ex ? ex * R.n() : 0), -12, 12), s = step(q, w, u); if (data) data.push([q, w, u, s[0], s[1]]); [q, w] = s; if (!isFinite(q)) return 9; c += abs(q - QT7); } return min(9, c / 80); }
// 世界模型（同 A6.2）：kind 0 直線模型，kind 1 多給 sin 特徵
function iFit(data, kind) { const F = d => kind ? [sin(d[0]), d[0], d[1], d[2], 1] : [d[0], d[1], d[2], 1], m = kind ? 5 : 4, A = seq(m, () => Array(m).fill(0)), B = [Array(m).fill(0), Array(m).fill(0)]; for (const d of data) { const f = F(d); for (let i = 0; i < m; i++) { for (let j = 0; j < m; j++) A[i][j] += f[i] * f[j] + (i === j ? 1e-9 : 0); B[0][i] += f[i] * d[3]; B[1][i] += f[i] * d[4]; } } const co = B.map(b => wSolve(A, b)); return (q, w, u) => { const f = F([q, w, u]); return co.map(c => c.reduce((a, v, i) => a + v * f[i], 0)); }; }
// 在想像裡打分數：從資料裡挑 20 個真的出現過的狀態出發，用模型往前想 H 步
function iImag(model, k, st, H) { let c = 0; for (const s0 of st) { let [q, w] = s0; for (let i = 0; i < H; i++) { [q, w] = model(q, w, iPol(k, q, w)); if (!isFinite(q) || abs(q) > 50) { c += 9 * (H - i); break; } c += abs(q - QT7); } } return c / st.length / H; }
// 想像練習的完整循環：每一輪 1 次真實嘗試收資料 → 學模型 → 在想像裡試 200 種控制器 → 換成最好的
function iLoop(kind, rounds, H, seed) { const R = rng(seed), out = []; let k = K70, data = []; for (let r = 0; r < rounds; r++) { iEp(wTrue, k, data, R, 3); const M = iFit(data, kind), st = seq(10, () => data[floor(R() * data.length)]); let bc = iImag(M, k, st, H); for (let i = 0; i < 200; i++) { const c0 = k.map((v, j) => max(0, v + [8, 2, 4][j] * R.n())), c = iImag(M, c0, st, H); if (c < bc) { bc = c; k = c0; } } out.push(k); } return out; }
// 只在真實世界練：每試一種控制器，就用掉一次真實嘗試
function iReal(n, seed) { const R = rng(seed); let k = K70, bc = iEp(wTrue, k); const out = [k]; for (let i = 1; i < n; i++) { const c0 = k.map((v, j) => max(0, v + [8, 2, 4][j] * R.n())), c = iEp(wTrue, c0); if (c < bc) { bc = c; k = c0; } out.push(k); } return out; }
const iTraj = k => { let q = 0, w = 0; const o = [[0, 0]]; for (let i = 0; i < 80; i++) { [q, w] = wTrue(q, w, iPol(k, q, w)); o.push([(i + 1) * WDT, q]); } return o; };

D('A7.3', '在想像裡練習', '每一輪：用目前的控制器在真實世界試 1 次並收資料 → 用全部資料學世界模型 → 在模型想像的世界裡試 200 種控制器，換成最好的。和「每試一種就用掉一次真實嘗試」比，同樣的真實嘗試次數誰學得好？', u => {
  const n = u.range('真實嘗試次數', 1, 30, 1, 3, ' 次'); let sd = 1; u.btn('換一組亂數', () => sd++); const g = u.cv(360), memo = {};
  u.draw(() => {
    const m = memo[sd] ||= { im: iLoop(1, 30, 20, sd), re: iReal(30, sd) }, ci = m.im.map(k => iEp(wTrue, k)), cr = m.re.map(k => iEp(wTrue, k)), a = cr[n.v - 1], b = ci[n.v - 1];
    const A = g.plot({ ...pane(g, 0), xr: [1, 30], yr: [0, 1], xl: '真實嘗試次數', yl: '離目標平均（弧度）' }); A.line(cr.map((c, i) => [i + 1, min(1, c)]), C.axis, '只在真實世界練', 2.5); A.line(ci.map((c, i) => [i + 1, min(1, c)]), C.b, '在想像裡練'); A.vl(n.v);
    const B = g.plot({ ...pane(g, 1), xr: [0, 4], yr: [-.5, 2], xl: '時間（秒）', yl: '角度（弧度）' }); B.hl(QT7, '目標'); B.line(iTraj(m.re[n.v - 1]), C.axis, '只在真實世界練', 2.5); B.line(iTraj(m.im[n.v - 1]), C.b, '在想像裡練');
    u.say(`用了 ${n.v} 次真實嘗試：只在真實世界練，離目標平均 ${f2(a)} 弧度；在想像裡練，${f2(b)} 弧度。`);
  });
});

D('A7.4', '想像幾步才好？', '在想像裡打分數時，從真的出現過的狀態出發，用模型往前想幾步。想太短看不到後果；模型不準時，想太長會被模型的錯誤帶歪。藍線是 3 組亂數的平均。', u => {
  const HS = [1, 3, 5, 10, 20, 40, 80], h = u.select('想像幾步', HS.map(v => `${v} 步（${f2(v * WDT)} 秒）`), 4), md = u.select('世界模型', ['直線模型', '多給一個 sin 特徵']), rd = u.range('回真實世界收資料', 1, 5, 1, 1, ' 輪'), g = u.cv(330), memo = {};
  u.draw(() => {
    // 跑一次 5 輪，就有第 1～5 輪各自學到的控制器；同一個模型只算一次
    const all = memo[md.v] ||= HS.map(H => [1, 2, 3].map(s => iLoop(md.v, 5, H, s))), m = HS.map((H, i) => { const ks = all[i].map(o => o[rd.v - 1]); return [H, ks.reduce((a, k) => a + iEp(wTrue, k), 0) / 3, ks[0]]; }), cur = m[h.v];
    const P = g.plot({ ...pane(g, 0), xr: [1, 80], log: 1, yr: [0, 1], xl: '想像幾步', yl: '真實世界離目標（弧度）' }); P.line(m.map(r => [r[0], min(1, r[1])]), C.b, '3 組平均'); m.forEach(r => P.pt(r[0], min(1, r[1]), C.b, 4)); P.pt(cur[0], min(1, cur[1]), C.o, 7);
    const B = g.plot({ ...pane(g, 1), xr: [0, 4], yr: [-.5, 2], xl: '時間（秒）', yl: '角度（弧度）' }); B.hl(QT7, '目標'); B.line(iTraj(cur[2]), C.o, '第 1 組學到的');
    const best = m.reduce((a, r) => r[1] < a[1] ? r : a);
    u.say(`想像 ${cur[0]} 步：真實世界平均離目標 ${f2(cur[1])} 弧度。這個設定下最好的是想像 ${best[0]} 步（${f2(best[1])} 弧度）。`);
  });
});

// A7.7：12 個控制器，用世界模型「考試」和真的考試比。成功＝2～4 秒平均離目標不到 0.06 弧度（先說清楚什麼叫成功，A4.2）。
const I7P = [[5, 1, 0], [10, 1, 5], [20, 2, 9.3], [30, 3, 9.3], [40, 4, 9], [20, 2, 11.5], [30, 3, 11.5], [15, 2, 7], [25, 3, 7], [40, 4, 6], [50, 5, 9.3], [10, 1, 11.5]], I7OK = .06;
function iHold(step, k) { let q = 0, w = 0, c = 0; for (let i = 0; i < 80; i++) { [q, w] = step(q, w, iPol(k, q, w)); if (!isFinite(q)) return 9; if (i >= 40) c += abs(q - QT7); } return min(9, c / 40); }
D('A7.7', '用世界模型考控制器', '12 個控制器，每個都在世界模型裡考一次、在真實世界考一次。成功的標準：2～4 秒之間平均離目標不到 0.06 弧度。左上角的紅區是「模型說成功、真的卻失敗」。', u => {
  const md = u.select('世界模型', ['直線模型', '多給一個 sin 特徵']), rg = u.select('學模型的資料範圍', ['±0.5 弧度', '±1.5 弧度', '±2.5 弧度']), g = u.cv(340), memo = {};
  u.draw(() => {
    const R = [.5, 1.5, 2.5][rg.v], M = memo[md.v + ',' + rg.v] ||= wFit(md.v, R), S = I7P.map(k => [iHold(M, k), iHold(wTrue, k)]), top = .3, c = v => min(top, v);
    const P = g.plot({ ...wide(g, 30, 270), xr: [0, top], yr: [0, top], xl: '世界模型裡的成績（離目標，弧度）', yl: '真實世界的成績' });
    g.rect(P.X(0), P.Y(top), P.X(I7OK) - P.X(0), P.Y(I7OK) - P.Y(top), 'rgba(208,59,59,.12)'); P.vl(I7OK, '模型說成功 ←'); P.hl(I7OK, '↓ 真的成功');
    S.forEach(([m, r]) => P.pt(c(m), c(r), m < I7OK && r >= I7OK ? C.r : m < I7OK === r < I7OK ? C.b : C.o, 6));
    const say = S.filter(s => s[0] < I7OK).length, fake = S.filter(s => s[0] < I7OK && s[1] >= I7OK).length, miss = S.filter(s => s[0] >= I7OK && s[1] < I7OK).length, real = S.filter(s => s[1] < I7OK).length;
    u.say(`真的成功 ${real} 個；世界模型說成功 ${say} 個，其中 ${fake} 個其實失敗（想像中的成功），另外漏掉 ${miss} 個真的成功的。`);
  });
});
