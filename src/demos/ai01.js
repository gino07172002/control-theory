// 小型神經網路：D 個輸入、一層 H 個 tanh 神經元、1 個輸出，用 Adam 整批訓練。
function mlp(D, H, seed) {
  const R = rng(seed), n = H * D + 2 * H + 1, P = new Float64Array(n);
  for (let i = 0; i < H; i++) { for (let d = 0; d < D; d++) P[i * D + d] = R.n() * 1.5; P[H * D + i] = R.n(); P[H * D + H + i] = R.n() / sqrt(H); }
  return { D, H, P, m: new Float64Array(n), s: new Float64Array(n), t: 0 };
}
function nnf(N, x) {
  const { D, H, P } = N; let y = P[H * D + 2 * H];
  for (let i = 0; i < H; i++) { let z = P[H * D + i]; for (let d = 0; d < D; d++) z += P[i * D + d] * x[d]; y += P[H * D + H + i] * Math.tanh(z); }
  return y;
}
const mse = (N, X, Y) => X.reduce((a, x, k) => a + (nnf(N, x) - Y[k]) ** 2, 0) / X.length;
function nnTrain(N, X, Y, steps, lr = .02) {
  const { D, H, P, m, s } = N, n = P.length, g = new Float64Array(n), h = new Float64Array(H), B = H * D;
  for (let it = 0; it < steps; it++) {
    g.fill(0);
    for (let k = 0; k < X.length; k++) {
      const x = X[k]; let y = P[B + 2 * H];
      for (let i = 0; i < H; i++) { let z = P[B + i]; for (let d = 0; d < D; d++) z += P[i * D + d] * x[d]; h[i] = Math.tanh(z); y += P[B + H + i] * h[i]; }
      const e = 2 * (y - Y[k]) / X.length; g[B + 2 * H] += e;
      for (let i = 0; i < H; i++) { g[B + H + i] += e * h[i]; const dz = e * P[B + H + i] * (1 - h[i] * h[i]); g[B + i] += dz; for (let d = 0; d < D; d++) g[i * D + d] += dz * x[d]; }
    }
    N.t++; const c1 = 1 - .9 ** N.t, c2 = 1 - .999 ** N.t;
    for (let j = 0; j < n; j++) { m[j] = .9 * m[j] + .1 * g[j]; s[j] = .999 * s[j] + .001 * g[j] * g[j]; P[j] -= lr * (m[j] / c1) / (sqrt(s[j] / c2) + 1e-8); }
  }
}

D('A1.2', '一個神經元：乘、加、再彎一下', '神經元把輸入乘上權重 w、加上偏差 b，再經過激發函數。拉拉看，曲線會怎麼動。', u => {
  const w = u.range('權重 w', -3, 3, .1, 1.5), b = u.range('偏差 b', -3, 3, .1, 0), a = u.select('激發函數', ['tanh', 'ReLU', '不用（直線）']), g = u.cv(300);
  const f = z => a.v === 0 ? Math.tanh(z) : a.v === 1 ? max(0, z) : z;
  u.draw(() => { const P = g.plot({ ...wide(g), xr: [-3, 3], yr: [-3, 3], xl: '輸入 x', yl: '輸出 y' }); P.fn(x => w.v * x + b.v, C.axis, '只有乘和加', 1.5, [5, 4]); P.fn(x => f(w.v * x + b.v), C.b, '經過激發函數'); P.pt(1, f(w.v + b.v), C.o, 6); u.say(`x = 1 時：先算 ${f1(w.v)} × 1 + ${f1(b.v)} = ${f2(w.v + b.v)}，再經過激發函數得到 ${f2(f(w.v + b.v))}。`); });
});

D('A1.6', '梯度下降：沿著斜坡往下走', '曲線代表「錯得多嚴重」。每一步先看腳下的斜率，再往下坡走一小步。可以拖動圖上的起點，或調整步伐大小。', u => {
  const lr = u.range('學習率（步伐）', .02, 5, .01, .2), w0 = u.range('起點', -4, 6, .1, -3), K = u.range('走幾步', 1, 60, 1, 30), g = u.cv(320);
  const L = w => .25 * (w - 2) ** 2 + .8 * sin(2 * w) + 1.5, dL = w => .5 * (w - 2) + 1.6 * cos(2 * w);
  let best = 0; for (let w = -4; w <= 6; w += .001) if (L(w) < L(best)) best = w;
  u.draw(() => { const P = g.plot({ ...wide(g), xr: [-4, 6], yr: [0, 8], xl: '權重 w', yl: '損失 L' }); P.fn(L, C.ink, '損失曲線'); let w = w0.v; const path = [w]; for (let i = 0; i < K.v; i++) { w -= lr.v * dL(w); path.push(w); if (abs(w) > 1e3) break; } P.clip(() => { for (let i = 1; i < path.length; i++) g.arrow(P.X(path[i - 1]), P.Y(L(path[i - 1])), P.X(path[i]), P.Y(L(path[i])), C.o, 2); }); P.pt(path[0], L(path[0]), C.b, 7); const e = path.at(-1); if (abs(e) < 50) P.pt(e, L(e), C.o, 6);
    const last = path.slice(-6), spread = max(...last) - min(...last); u.say(abs(e) > 20 ? '步伐太大：越跳越遠，飛出畫面了。' : spread > .05 ? `走了 ${path.length - 1} 步還在來回跳，目前 w = ${f2(e)}。` : abs(e - best) < .05 ? `停在 w = ${f2(e)}，這是最低的谷底。` : `停在 w = ${f2(e)}，這是一個小山谷，不是最低的谷底（最低在 w = ${f2(best)}）。`); });
  u.drag((x, y) => { const P = g.plots[0]; if (P) w0.set(round(P.iX(x) * 10) / 10); }, true);
});

D('A1.8', '反向傳播：從結果一路往回算', '上排從左往右算出答案和損失；下排從右往左，算出「每個數字對損失的影響」。最後和實際改一點點的結果比對。', u => {
  const x = u.range('輸入 x', -2, 2, .1, 1), w = u.range('權重 w', -2, 2, .1, .8), b = u.range('偏差 b', -2, 2, .1, .2), t = u.range('正確答案 t', -1, 1, .1, .5), g = u.cv(250);
  u.draw(() => { const z = w.v * x.v + b.v, y = Math.tanh(z), L = (y - t.v) ** 2, dy = 2 * (y - t.v), dz = dy * (1 - y * y), dw = dz * x.v, db = dz, h = 1e-4, num = (((Math.tanh((w.v + h) * x.v + b.v) - t.v) ** 2) - ((Math.tanh((w.v - h) * x.v + b.v) - t.v) ** 2)) / (2 * h);
    const W = g.W, bx = (i, n) => 12 + i * (W - 24) / n, bw = (W - 24) / 4 - 18, box = (i, top, a, c) => { const X = bx(i, 4); g.rect(X, 20, bw, 70, '#eef5fd', C.b); g.txt(top, X + bw / 2, 42, { a: 'center', z: 13, b: 1 }); g.txt(a, X + bw / 2, 68, { a: 'center', z: 13 }); g.rect(X, 140, bw, 70, '#fdf1ea', C.o); g.txt(c, X + bw / 2, 175, { a: 'center', z: 13 }); if (i < 3) { g.arrow(X + bw + 2, 55, bx(i + 1, 4) - 2, 55, C.b, 2); g.arrow(bx(i + 1, 4) - 2, 175, X + bw + 2, 175, C.o, 2); } };
    box(0, '輸入', `w=${f1(w.v)}, x=${f1(x.v)}`, `∂L/∂w = ${f3(dw)}`); box(1, 'z = wx + b', `z = ${f3(z)}`, `∂L/∂z = ${f3(dz)}`); box(2, 'y = tanh(z)', `y = ${f3(y)}`, `∂L/∂y = ${f3(dy)}`); box(3, 'L = (y − t)²', `L = ${f3(L)}`, '從 1 開始');
    g.txt('往前算（得到答案）→', 12, 108, { c: C.b, z: 12 }); g.txt('← 往回算（每一步乘上這一步的斜率）', W - 12, 228, { a: 'right', c: C.o, z: 12 });
    u.say(`反向傳播算出 ∂L/∂w = ${f3(dw)}；把 w 加減 0.0001 實際量到 ${f3(num)}。${abs(dw - num) < 1e-3 ? '兩者相同。' : ''} ∂L/∂b = ${f3(db)}。`); });
});

D('A1.10', '看神經網路學會一條曲線', '按「訓練」讓網路一步一步修正權重。神經元太少，就學不會彎太多次的曲線。', u => {
  const H = u.range('神經元數量', 1, 20, 1, 8), tg = u.select('要學的曲線', ['波浪', '階梯', '尖角']), g = u.cv(320), F = [x => sin(4 * x), x => x < 0 ? -.8 : .8, x => 1.6 * abs(x) - .8], X = seq(41, i => [-1 + i / 20]);
  let N, hist, key = ''; const rs = () => { N = mlp(1, H.v, 3); hist = [[0, mse(N, X, X.map(x => F[tg.v](x[0])))]]; }; const go = k => { const Y = X.map(x => F[tg.v](x[0])); for (let i = 0; i < k; i += 50) { nnTrain(N, X, Y, 50); hist.push([N.t, mse(N, X, Y)]); } };
  u.onch = () => { const k = H.v + ',' + tg.v; if (k !== key) { key = k; rs(); } }; key = H.v + ',' + tg.v; rs();
  u.btn('訓練 100 步', () => go(100)); u.btn('訓練 1000 步', () => go(1000)); u.btn('重來', rs);
  u.draw(() => { const A = g.plot({ ...pane(g, 0), xr: [-1, 1], yr: [-1.5, 1.5], xl: '輸入', yl: '輸出' }); A.fn(F[tg.v], C.axis, '正確答案', 2, [5, 4]); A.fn(x => nnf(N, [x]), C.b, '網路'); X.forEach(x => A.pt(x[0], F[tg.v](x[0]), C.ink, 2.5)); const B = g.plot({ ...pane(g, 1), xr: [0, max(1000, N.t)], yr: [-4, 0], xl: '訓練步數', yl: '誤差（10 的幾次方）' }); B.line(hist.map(q => [q[0], log10(max(1e-4, q[1]))]), C.o, '誤差'); u.say(`已訓練 ${N.t} 步，平均平方誤差 ${hist.at(-1)[1].toFixed(4)}。`); });
});

D('A1.11', '背答案：訓練誤差越來越小，新題目卻越錯越多', '黑點是訓練題，灰點是沒給它看過的驗證題。資料少、雜訊多、神經元多時，網路會開始「背」雜訊。', u => {
  const H = u.range('神經元數量', 2, 40, 1, 30), nz = u.range('雜訊大小', 0, .5, .01, .3), n = u.range('訓練題數', 5, 40, 1, 12); u.btn('重新開始', () => rs()); const g = u.cv(320);
  let N, D0, hist, key = ''; const rs = () => { const R = rng(11); const mk = k => seq(k, () => { const x = R() * 2 - 1; return [[x], sin(2.5 * x) + nz.v * R.n()]; }); D0 = { tr: mk(n.v), va: mk(60) }; N = mlp(1, H.v, 5); hist = []; };
  u.onch = () => { const k = [H.v, nz.v, n.v].join(); if (k !== key) { key = k; rs(); } }; key = [H.v, nz.v, n.v].join(); rs();
  const L = d => mse(N, d.map(q => q[0]), d.map(q => q[1])), step = () => { if (N.t >= 6000) return; nnTrain(N, D0.tr.map(q => q[0]), D0.tr.map(q => q[1]), 40); hist.push([N.t, L(D0.tr), L(D0.va)]); };
  u.loop(() => { step(); step(); const A = g.plot({ ...pane(g, 0), xr: [-1, 1], yr: [-2, 2], xl: '輸入', yl: '輸出' }); D0.va.forEach(q => A.pt(q[0][0], q[1], '#bbb', 3)); D0.tr.forEach(q => A.pt(q[0][0], q[1], C.ink, 4)); A.fn(x => sin(2.5 * x), C.axis, '真正的規律', 1.5, [5, 4]); A.fn(x => nnf(N, [x]), C.b, '網路'); const B = g.plot({ ...pane(g, 1), xr: [0, 6000], yr: [-3, 1], xl: '訓練步數', yl: '誤差（10 的幾次方）' }); if (!hist.length) return; B.line(hist.map(q => [q[0], log10(max(1e-3, q[1]))]), C.ink, '訓練題'); B.line(hist.map(q => [q[0], log10(max(1e-3, q[2]))]), C.o, '驗證題'); const bi = hist.reduce((a, q, i) => q[2] < hist[a][2] ? i : a, 0); B.vl(hist[bi][0], '驗證最好'); const e = hist.at(-1); u.say(`第 ${N.t} 步：訓練題誤差 ${e[1].toFixed(3)}，驗證題誤差 ${e[2].toFixed(3)}。驗證題誤差最低在第 ${hist[bi][0]} 步（${hist[bi][2].toFixed(3)}）。`); });
});

D('A1.13', '輸入大小差太多，學起來就繞遠路', '兩個權重要一起找到中心點。其中一個輸入的數值比較大時，損失的形狀會被拉長，梯度下降只能用小步伐，走得很慢。', u => {
  const s = u.range('兩個輸入的大小差幾倍', 1, 10, .5, 6), nz = u.check('先把輸入縮放到差不多大小', false), g = u.cv(320);
  u.draw(() => { const k = nz.v ? 1 : s.v, lr = .9 / (k * k), P = g.plot({ ...wide(g), xr: [-6, 6], yr: [-3, 3], xl: '權重 1', yl: '權重 2' }); for (const r of [.5, 1.5, 3, 4.5, 6]) P.line(seq(73, i => { const t = i / 72 * 2 * PI; return [r * cos(t), r * sin(t) / k]; }), '#ddd', '', 1); let p = [-5, 2], n = 0; const path = [p]; while (n < 20000 && (p[0] * p[0] + k * k * p[1] * p[1]) / 2 > 1e-4) { p = [p[0] - lr * p[0], p[1] - lr * k * k * p[1]]; n++; if (n <= 300) path.push(p); } P.line(path, C.o, '', 2); P.pt(-5, 2, C.b, 6); P.pt(0, 0, C.ink, 4); u.say(`為了不讓陡的方向來回彈，學習率最大只能用 ${lr.toFixed(3)}；走了 ${n} 步才接近中心。${nz.v ? '縮放後兩個方向一樣陡，很快就到。' : ''}`); });
});

D('A1.14', '沒看過的範圍，網路只能亂猜', '網路只在藍色範圍內看過資料。範圍外面它沒有學過，答案常常是錯的。', u => {
  const W = u.range('訓練資料的範圍 ±', .5, 4, .5, 2), g = u.cv(300), F = x => sin(1.5 * x); let N, key = -1;
  u.draw(() => { if (key !== W.v) { key = W.v; N = mlp(1, 12, 7); const X = seq(41, i => [-W.v + i / 40 * 2 * W.v]); nnTrain(N, X.map(x => [x[0] / 2]), X.map(x => F(x[0])), 2500); } const f = x => nnf(N, [x / 2]), P = g.plot({ ...wide(g), xr: [-6, 6], yr: [-2.5, 2.5], xl: '輸入', yl: '輸出' }); g.rect(P.X(-W.v), P.y, P.X(W.v) - P.X(-W.v), P.h, 'rgba(37,125,224,.10)'); P.fn(F, C.axis, '正確答案', 2, [5, 4]); P.fn(f, C.b, '網路'); const err = (a, b) => { let m = 0; for (let x = a; x <= b; x += .02) m = max(m, abs(f(x) - F(x))); return m; }; const ins = err(-W.v, W.v), out = max(err(-6, -W.v - .5), err(W.v + .5, 6)); u.say(`範圍內最大誤差 ${f2(ins)}；範圍外（離邊界 0.5 以上）最大誤差 ${f2(out)}。`); });
});

D('A1.15', '用神經網路模仿控制器', '專家控制器把倒立擺扶正，網路只學它在藍色範圍內的動作。右圖是兩者在各角度給的力量，紅線是扶住擺最少需要的力量。超出範圍後，網路的力量可能不夠。', u => {
  const R0 = u.range('訓練資料的角度範圍 ±', .2, 1.2, .1, .2, ' rad'), x0 = u.range('起始角度', 0, 1.2, .05, .15, ' rad'), g = u.cv(300); let N, key = -1;
  const G = 25, LIM = 40, expert = (q, v) => -(60 * q + 12 * v), net = (q, v) => 25 * nnf(N, [q / R0.v, v / (3 * R0.v)]);
  u.draw(() => { if (key !== R0.v) { key = R0.v; N = mlp(2, 16, 2); const X = [], Y = []; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) { const q = (-1 + i / 6) * R0.v, v = (-1 + j / 6) * 3 * R0.v; X.push([q / R0.v, v / (3 * R0.v)]); Y.push(expert(q, v) / 25); } nnTrain(N, X, Y, 2500, .03); }
    const run = pol => sim(3, .002, [x0.v, 0], (s, t, dt) => { const a = clamp(pol(s[0], s[1]), -LIM, LIM); s[1] += dt * (G * sin(s[0]) + a); s[0] += dt * s[1]; if (abs(s[0]) > 1.6) { s[0] = sign(s[0]) * 1.6; s[1] = 0; } return [s[0], a]; }).filter((_, i) => i % 10 === 0), A = run(expert), B = run(net);
    const P = g.plot({ ...pane(g, 0), xr: [0, 3], yr: [-1.6, 1.6], xl: '時間 (s)', yl: '角度 (rad)' }); g.rect(P.x, P.Y(R0.v), P.w, P.Y(-R0.v) - P.Y(R0.v), 'rgba(37,125,224,.10)'); P.line(col(A, 1), C.axis, '專家', 2, [5, 4]); P.line(col(B, 1), C.b, '網路');
    const Q = g.plot({ ...pane(g, 1), xr: [0, 1.4], yr: [-80, 0], xl: '角度 (rad)', yl: '靜止時給的力量' }); g.rect(Q.X(0), Q.y, Q.X(R0.v) - Q.X(0), Q.h, 'rgba(37,125,224,.10)'); Q.fn(q => expert(q, 0), C.axis, '專家', 2, [5, 4]); Q.fn(q => net(q, 0), C.b, '網路'); Q.fn(q => -G * sin(q), C.r, '', 1.5); Q.vl(x0.v);
    const fin = B.at(-1)[1], ok = abs(fin) < .05, fall = abs(fin) > 1.5; u.say(`起點 ${f2(x0.v)} rad，${x0.v <= R0.v + 1e-9 ? '在' : '超出'}訓練範圍。專家${abs(A.at(-1)[1]) < .05 ? '扶正了' : '沒扶正'}；網路${ok ? '也扶正了' : fall ? '讓它倒下了' : `停在 ${f2(fin)} rad，沒有回到中間`}。`); });
});
