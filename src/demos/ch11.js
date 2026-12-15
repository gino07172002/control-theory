D('11.17', 'Chirp：從低音掃到高音，問出系統的脾氣', '輸入頻率慢慢升高。系統在某個頻率會反應特別大，那就是共振。', u => {
  const fn = u.range('共振頻率', 1, 8, .1, 4, ' Hz'), z = u.range('阻尼比', .01, .5, .01, .08), fe = u.range('掃到幾 Hz', 2, 15, .5, 10), g = u.cv(330);
  u.draw(() => { const w = 2 * PI * fn.v, r = sim(20, .002, [0, 0], (x, t, dt) => { const q = sin(2 * PI * (.5 * t + (fe.v - .5) * t * t / 40)); x[1] += dt * (w * w * (q - x[0]) - 2 * z.v * w * x[1]); x[0] += dt * x[1]; return [q, x[0]]; }).filter((_, i) => i % 3 === 0), p = wide(g), A = g.plot({ ...p, h: 75, xr: [0, 20], yr: [-1.2, 1.2], yl: '輸入' }); A.line(col(r, 1), C.b, '', 1); const m = max(1.2, ...r.map(a => abs(a[2]))) * 1.1, B = g.plot({ ...p, y: 150, h: 140, xr: [0, 20], yr: [-m, m], xl: '時間 (s)', yl: '輸出' }); B.line(col(r, 2), C.o, '', 1); const tc = (fn.v - .5) / (fe.v - .5) * 20; if (tc < 20) B.vl(tc, '掃到共振頻率'); else u.say(''); u.say(tc < 20 ? `在 ${f1(tc)} s 掃到 ${fn.v.toFixed(1)} Hz，最大輸出 ${f1(m / 1.1)} 倍` : '掃描範圍沒有涵蓋共振，這次實驗看不到它。'); });
});
D('11.23', '從階躍響應讀出 K、T、L', '灰點是一次階躍測試（輸入 1 V）的量測。調三個數字，讓藍線貼住灰點。打開輔助線，可以照內文的方法直接讀出答案。', u => {
  const K = u.range('K（最後變多少）', .5, 3, .05, 1.5), T = u.range('T（變得多快）', .05, .6, .01, .4, ' s'), L = u.range('L（多久才開始變）', 0, .2, .005, 0, ' s'), hp = u.check('顯示讀法輔助線'), g = u.cv(300), R = rng(23), data = seq(121, i => { const t = i * .01; return [t, (t < .05 ? 0 : 2 * (1 - exp(-(t - .05) / .2))) + .03 * R.n()]; });
  u.draw(() => {
    const m = t => t < L.v ? 0 : K.v * (1 - exp(-(t - L.v) / T.v)), e = sqrt(data.reduce((s, p) => s + (m(p[0]) - p[1]) ** 2, 0) / data.length), P = g.plot({ ...wide(g), xr: [0, 1.2], yr: [-.2, 3], xl: '時間 (s)', yl: '輸出' });
    if (hp.v) { P.hl(2, '最後停在 2，所以 K = 2'); P.hl(1.264, '63.2%：1.264'); P.vl(.05, 'L = 0.05'); P.vl(.25, '到 63.2%：0.25 s'); }
    data.forEach(p => P.pt(p[0], p[1], '#aaa', 3)); P.fn(m, C.b, '模型');
    u.say(`和量測的平均差距 ${f3(e)}${e < .05 ? '，貼得很好' : ''}。L / T = ${f2(L.v / T.v)}${L.v / T.v > .5 ? '，延遲相對大，比較難控制' : ''}。`);
  });
});
D('11.26', '從超越量反推阻尼比', '藍線是量到的階躍響應。程式找出最高點，用超越量反推 ζ。三種情況真實的 ζ 都是 0.3：純二階系統推得準；加了摩擦或多一個共振，公式就被騙了。', u => {
  const K = u.select('系統', ['純二階', '加庫侖摩擦', '多一個共振模態'], 0), n = u.range('量測雜訊', 0, .05, .005, 0), g = u.cv(300);
  u.draw(() => {
    const wn = 2 * PI, w2 = 3 * wn, dt = .0005, R = rng(4), ys = []; let x = 0, v = 0, x2 = 0, v2 = 0;
    for (let i = 0; i <= 6000; i++) {
      const a = wn * wn * (1 - x) - 2 * .3 * wn * v - (K.v === 1 ? .12 * wn * wn * Math.tanh(v / .01) : 0); v += a * dt; x += v * dt;
      if (K.v === 2) { v2 += (w2 * w2 * (1 - x2) - 2 * .03 * w2 * v2) * dt; x2 += v2 * dt; }
      if (i % 10 === 0) ys.push([i * dt, (K.v === 2 ? .7 * x + .3 * x2 : x) + n.v * R.n()]);
    }
    const fin = ys.slice(-100).reduce((s, p) => s + p[1], 0) / 100, top = ys.reduce((b, p) => p[1] > b[1] ? p : b), Mp = (top[1] - fin) / fin, L = Math.log(Mp), ze = Mp > 0 ? -L / sqrt(PI * PI + L * L) : 1;
    const P = g.plot({ ...wide(g), xr: [0, 3], yr: [0, 1.6], xl: '時間 (s)', yl: '位置' });
    P.line(ys, C.b, '量到的', 1.5); P.hl(fin, '最後的值'); P.hl(top[1], '最高點'); P.pt(top[0], top[1], C.o, 5);
    u.say(`超越量 ${f1(Mp * 100)}%，反推 ζ ≈ ${f2(ze)}（真實 0.30）。` + (K.v === 1 ? `而且停在 ${f3(fin)}，沒回到 1。` : ''));
  });
});
D('11.38', '混疊：取樣太慢，會看到假訊號', '藍線是真的，橘點是取樣。取樣頻率不到訊號頻率的 2 倍時，橘點連起來像另一個慢訊號。', u => {
  const f = u.range('訊號頻率', 1, 30, .5, 9, ' Hz'), fs = u.range('取樣頻率', 4, 60, 1, 10, ' Hz'), g = u.cv(290);
  u.draw(() => { const P = g.plot({ ...wide(g), xr: [0, 1], yr: [-1.2, 1.2], xl: '時間 (s)', yl: '訊號' }); P.line(seq(1001, i => [i / 1000, sin(2 * PI * f.v * i / 1000 + .6)]), C.pale, '真實', 1.5); const s = seq(floor(fs.v) + 1, i => [i / fs.v, sin(2 * PI * f.v * i / fs.v + .6)]); P.line(s, C.o, '取樣看到的'); s.forEach(a => P.pt(...a, C.o, 4)); const al = abs(f.v - round(f.v / fs.v) * fs.v); u.say(fs.v > 2 * f.v ? '取樣夠快，頻率正確。' : `取樣不足：${f.v} Hz 看起來像 ${f1(al)} Hz。`); });
});
D('11.43', '最小平方法：找出最合的直線', '拖動點，或放一個離譜的點。虛線是每點的誤差，直線會讓「誤差平方」總和最小。', u => {
  const rb = u.check('抗離群值（Huber 加權）'), g = u.cv(330); let pts = [], k = 0; const rs = () => { const R = rng(4); pts = seq(9, i => [.6 + i, 1 + .55 * (i + .6) + .4 * R.n()]); }; rs(); u.btn('加入離譜的點', () => { pts[7][1] = .5; }); u.btn('重來', rs); const o = () => ({ ...wide(g), xr: [0, 10], yr: [0, 8] }); u.drag((x, y, e) => { const p = o(), a = [(x - p.x) / p.w * 10, (p.y + p.h - y) / p.h * 8]; if (e === 'down') { k = 0; pts.forEach((q, i) => { if (hypot(q[0] - a[0], q[1] - a[1]) < hypot(pts[k][0] - a[0], pts[k][1] - a[1])) k = i; }); } pts[k] = [clamp(a[0], 0, 10), clamp(a[1], 0, 8)]; u.change(); }, true);
  u.draw(() => { let w = pts.map(() => 1), a = 0, b = 0; for (let n = 0; n < (rb.v ? 40 : 1); n++) { const S = w.reduce((s, v) => s + v, 0), mx = pts.reduce((s, p, i) => s + w[i] * p[0], 0) / S, my = pts.reduce((s, p, i) => s + w[i] * p[1], 0) / S; b = pts.reduce((s, p, i) => s + w[i] * (p[0] - mx) * (p[1] - my), 0) / (pts.reduce((s, p, i) => s + w[i] * (p[0] - mx) ** 2, 0) || 1); a = my - b * mx; w = pts.map(p => { const e = abs(p[1] - a - b * p[0]); return e < .4 ? 1 : .4 / e; }); } const P = g.plot({ ...o(), xl: '輸入', yl: '輸出' }); pts.forEach(p => g.ln(P.X(p[0]), P.Y(p[1]), P.X(p[0]), P.Y(a + b * p[0]), C.o, 1.5, [3, 3])); P.fn(x => a + b * x, C.b); pts.forEach(p => P.pt(...p, C.ink, 7)); u.say(`y = ${f2(a)} + ${f2(b)}x，誤差平方和 ${f2(pts.reduce((s, p) => s + (p[1] - a - b * p[0]) ** 2, 0))}`); });
});
D('11.49', '遺忘因子：要不要記得很久以前的資料', '第 10 秒質量突然改變。λ 越接近 1 記得越久，比較穩但反應慢。', u => {
  const l = u.range('遺忘因子 λ', .85, 1, .005, .97), n = u.range('量測雜訊', 0, 3, .1, 1), g = u.cv(310);
  u.draw(() => { const R = rng(8); let m = 1, P = 100; const r = seq(401, i => { const t = i * .05, tr = t < 10 ? 2 : 3, a = 2 * sin(1.7 * t) + sin(4.1 * t), F = tr * a + n.v * R.n(), K = P * a / (l.v + a * P * a); m += K * (F - m * a); P = min(1e5, (P - K * a * P) / l.v); return [t, tr, m]; }), p = g.plot({ ...wide(g), xr: [0, 20], yr: [0, 5], xl: '時間 (s)', yl: '質量 (kg)' }); p.line(col(r, 1), C.ink, '真實', 1.5, [5, 4]); p.line(col(r, 2), C.b, '估計'); u.say(`最後估計 ${f2(m)} kg（真實 3.00）。大約記得最近 ${l.v >= 1 ? '全部' : round(1 / (1 - l.v)) + ' 筆'}資料。`); });
});
D('11.86', 'Ziegler–Nichols：先調到剛好一直晃', '加大增益，找到振幅不變的那一點（臨界增益 Ku），再用公式換算 PID。', u => {
  const k = u.range('P 增益', .5, 12, .1, 3); let pid = false; u.btn('套用 ZN 公式 / 回到只用 P', () => pid = !pid); const g = u.cv(310), Ku = 8, Tu = 2 * PI / sqrt(3);
  u.draw(() => { const Kp = pid ? .6 * Ku : k.v, Ki = pid ? 1.2 * Ku / Tu : 0, Kd = pid ? .075 * Ku * Tu : 0, r = sim(20, .005, [0, 0, 0, 0], (x, t, dt) => { const e = 1 - x[0]; x[3] += e * dt; const q = Kp * e + Ki * x[3] - Kd * (x[1] - x[0]); x[2] += dt * (q - x[2]); x[1] += dt * (x[2] - x[1]); x[0] += dt * (x[1] - x[0]); return x[0]; }), P = g.plot({ ...wide(g), xr: [0, 20], yr: [-1, 3], xl: '時間 (s)', yl: '輸出' }); P.hl(1); P.line(r, C.b, '輸出'); u.say(pid ? `ZN 結果：Kp=${f2(Kp)}、Ki=${f2(Ki)}、Kd=${f2(Kd)}。通常反應快但超調偏大，還要再微調。` : k.v < 7.8 ? '晃動會慢慢消失，再加大。' : k.v <= 8.2 ? `找到了：Ku ≈ 8，週期 Tu ≈ ${f2(Tu)} s` : '晃動越來越大：超過臨界增益。'); });
});
D('11.87', '繼電器自動調參：讓系統自己晃給你看', '控制器只輸出 +d 或 −d，系統就會穩定地來回振盪。量出振幅 a 和週期 Pu，算出 Ku = 4d ÷ (πa)，再套公式得到 PID。這個系統真正的 Ku = 8、Pu = 3.63 s。', u => {
  const d = u.range('繼電器大小 d', .2, 2, .1, 1), rl = u.select('調參公式', ['Ziegler–Nichols（積極）', 'Tyreus–Luyben（保守）'], 0), g = u.cv(320);
  u.draw(() => {
    const h = .002, s = [], x = [0, 0, 0], ups = []; let uu = -d.v, hi = -9, lo = 9;
    for (let i = 0; i <= 15000; i++) { const t = i * h, y = x[2], nu = y < 0 ? d.v : -d.v; if (nu > 0 && uu < 0) ups.push(t); uu = nu; x[0] += h * (-x[0] + uu); x[1] += h * (-x[1] + x[0]); x[2] += h * (-x[2] + x[1]); if (t > 15) { hi = max(hi, y); lo = min(lo, y); } if (i % 10 === 0) s.push([t, y]); }
    const Pu = (ups.at(-1) - ups.at(-5)) / 4, a = (hi - lo) / 2, Ku = 4 * d.v / PI / a, [Kp, Ti, Td] = rl.v ? [Ku / 2.2, 2.2 * Pu, Pu / 6.3] : [.6 * Ku, Pu / 2, Pu / 8], z = [0, 0, 0], st = []; let I = 0, yp = 0, mx = 0;
    for (let i = 0; i <= 10000; i++) { const y = z[2], e = 1 - y; I += e * h; const q = Kp * (e + I / Ti - Td * (y - yp) / h); yp = y; z[0] += h * (-z[0] + q); z[1] += h * (-z[1] + z[0]); z[2] += h * (-z[2] + z[1]); mx = max(mx, y); if (i % 10 === 0) st.push([i * h, y]); }
    const A = g.plot({ ...pane(g, 0), xr: [0, 30], yr: [-.4, .4], xl: '時間 (s)', yl: '繼電器測試' }); A.line(s, C.o, '輸出 y'); A.hl(a, '振幅 a'); const B = g.plot({ ...pane(g, 1), xr: [0, 20], yr: [0, 1.8], xl: '時間 (s)', yl: '用算出的 PID' }); B.hl(1, '目標'); B.line(st, C.b, '階躍響應');
    u.say(`振幅 a = ${f3(a)}，週期 Pu = ${f2(Pu)} s → Ku = ${f2(Ku)}。得到 Kp = ${f2(Kp)}、Ti = ${f2(Ti)} s、Td = ${f2(Td)} s，階躍超調 ${f1(max(0, mx - 1) * 100)}%。`);
  });
});
D('11.117', '過度擬合：背答案不等於學會', '多項式次數太高會穿過每個訓練點，但在新資料上錯得離譜。', u => {
  const d = u.range('多項式次數', 1, 11, 1, 3), g = u.cv(330), R = rng(12), F = x => sin(2.2 * x) + .3 * x, tr = seq(12, i => { const x = -2 + 4 * (i + .5) / 12; return [x, F(x) + .25 * R.n()]; }), te = seq(60, i => { const x = -2 + 4 * (i + .5) / 60; return [x, F(x) + .25 * R.n()]; });
  // 用 Chebyshev 基底與正交化最小平方
  const bas = (x, n) => { const z = x / 2, T = [1, z]; for (let k = 2; k <= n; k++) T.push(2 * z * T[k - 1] - T[k - 2]); return T.slice(0, n + 1); };
  const fit = n => { const A = tr.map(p => bas(p[0], n)), m = n + 1, Q = [], Rr = seq(m, () => Array(m).fill(0)); for (let j = 0; j < m; j++) { let v = A.map(r => r[j]); for (let k = 0; k < j; k++) { Rr[k][j] = Q[k].reduce((s, q, i) => s + q * v[i], 0); v = v.map((a, i) => a - Rr[k][j] * Q[k][i]); } Rr[j][j] = hypot(...v); Q.push(v.map(a => a / Rr[j][j])); } const c = Q.map(q => q.reduce((s, a, i) => s + a * tr[i][1], 0)), w = Array(m).fill(0); for (let j = m - 1; j >= 0; j--) { w[j] = c[j]; for (let k = j + 1; k < m; k++) w[j] -= Rr[j][k] * w[k]; w[j] /= Rr[j][j]; } return x => bas(x, n).reduce((s, b, i) => s + b * w[i], 0); };
  const rm = (f, a) => sqrt(a.reduce((s, p) => s + (f(p[0]) - p[1]) ** 2, 0) / a.length), E = seq(11, i => { const f = fit(i + 1); return [i + 1, rm(f, tr), rm(f, te)]; });
  u.draw(() => { const f = fit(d.v), A = g.plot({ ...pane(g, 0), xr: [-2, 2], yr: [-3, 3], xl: '輸入', yl: '輸出' }); te.forEach(p => A.pt(...p, '#ddd', 4)); A.fn(f, C.b, '模型'); tr.forEach(p => A.pt(...p, C.ink, 5)); const B = g.plot({ ...pane(g, 1), xr: [1, 11], yr: [0, 1.2], xl: '次數', yl: '誤差' }); B.line(col(E, 1), C.b, '訓練'); B.line(col(E, 2), C.o, '新資料'); B.vl(d.v); u.say(`訓練誤差 ${f2(E[d.v - 1][1])}，新資料誤差 ${f2(E[d.v - 1][2])}`); });
});
