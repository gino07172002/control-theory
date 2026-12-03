D('5.12', '小偏差，積分後變成大錯誤', '陀螺儀完全沒轉，但有一點偏差與雜訊。把角速度加總成角度，錯誤就一直長大。', u => {
  const b = u.range('固定偏差', -1, 1, .05, .3, ' °/s'), n = u.range('雜訊', 0, 5, .1, 1, ' °/s'); let sd = 1; u.btn('換一組雜訊', () => sd++); const g = u.cv(300);
  u.draw(() => { const R = rng(sd); let a = 0; const r = seq(601, i => { const w = b.v + n.v * R.n(), o = [i * .1, w, a]; a += w * .1; return o; }); const A = g.plot({ ...pane(g, 0), xr: [0, 60], yr: [-15, 15], xl: '時間 (s)', yl: '角速度 (°/s)' }); A.line(col(r, 1), C.b, '量到的', 1); const B = g.plot({ ...pane(g, 1), xr: [0, 60], yr: [-60, 60], xl: '時間 (s)', yl: '角度 (°)' }); B.line(col(r, 2), C.o, '積分結果'); B.hl(0, '真實角度'); u.say(`60 秒後誤差 ${f1(a)}°，其中約 ${f1(b.v * 60)}° 來自固定偏差。`); });
});
D('5.19', '低通濾波：雜訊少了，但反應慢了', '截止頻率越低越平滑，也越落後。找找看你能接受的平衡點。', u => {
  const fc = u.range('截止頻率', .2, 20, .1, 3, ' Hz'), n = u.range('雜訊', 0, .6, .01, .25), g = u.cv(310);
  u.draw(() => { const R = rng(5); let y = 0, e1 = 0, e2 = 0; const s = t => (t > 1 ? 1 : 0) + .3 * sin(2 * PI * .5 * t), dt = .005, a = 1 - exp(-2 * PI * fc.v * dt); const r = seq(801, i => { const t = i * dt, m = s(t) + n.v * R.n(); y += a * (m - y); e1 += (m - s(t)) ** 2; e2 += (y - s(t)) ** 2; return [t, m, y, s(t)]; }); const P = g.plot({ ...wide(g), xr: [0, 4], yr: [-1.2, 2.2], xl: '時間 (s)' , yl:'訊號' }); P.line(col(r, 1), C.pale, '量測', 1); P.line(col(r, 3), C.ink, '真實', 1.5, [5, 4]); P.line(col(r, 2), C.b, '濾波後'); u.say(`平均誤差：原始 ${f3(sqrt(e1 / 801))}，濾波後 ${f3(sqrt(e2 / 801))}。時間常數約 ${round(1000 / (2 * PI * fc.v))} ms`); });
});
D('5.22', '互補濾波：各取所長', '陀螺儀短時間準但會漂；加速度計不會漂但很抖。α 決定要多相信陀螺儀。', u => {
  const a = u.range('α', .8, 1, .001, .98), b = u.range('陀螺偏差', 0, 8, .5, 4, ' °/s'), n = u.range('加速度計雜訊', 0, 20, 1, 8, '°'), g = u.cv(320);
  u.draw(() => { const R = rng(3), dt = .02; let y = 0, gy = 0, e = 0; const th = t => 30 * sin(.8 * t), r = seq(751, i => { const t = i * dt, w = 24 * cos(.8 * t) + b.v + R.n(), ac = th(t) + n.v * R.n(); gy += w * dt; y = a.v * (y + w * dt) + (1 - a.v) * ac; e += (y - th(t)) ** 2; return [t, th(t), gy, ac, y]; }); const P = g.plot({ ...wide(g), xr: [0, 15], yr: [-60, 80], xl: '時間 (s)', yl: '角度 (°)' }); P.line(col(r, 3), '#ddd', '加速度計', 1); P.line(col(r, 2), C.o, '只用陀螺', 2); P.line(col(r, 1), C.ink, '真實', 1.5, [5, 4]); P.line(col(r, 4), C.b, '融合'); u.say(`融合結果平均誤差 ${f2(sqrt(e / 751))}°`); });
});
D('5.27', '卡爾曼濾波：Q 和 R 就是「信誰多一點」', 'R 大：不太信量測，曲線平滑但慢。Q 大：不太信模型，跟得快但抖。藍帶是它自己估計的誤差範圍。', u => {
  const q = u.range('Q（模型不可靠度）', -4, 1, .1, -1.5), r = u.range('R（量測不可靠度）', -2, 2, .1, 0), off = u.check('5–7 秒沒有量測'), g = u.cv(330);
  u.draw(() => {
    const Rn = rng(11), dt = .05, Q = 10 ** q.v, Rr = 10 ** r.v; let x = [0, 0], P = [[1, 0], [0, 1]], e = 0; const tr = t => 3 * sin(.6 * t), out = seq(241, i => {
      const t = i * dt, z = tr(t) + .8 * Rn.n(); x = [x[0] + dt * x[1], x[1]]; P = [[P[0][0] + dt * (P[1][0] + P[0][1]) + dt * dt * P[1][1] + Q * dt ** 3 / 3, P[0][1] + dt * P[1][1] + Q * dt * dt / 2], [P[1][0] + dt * P[1][1] + Q * dt * dt / 2, P[1][1] + Q * dt]]; const has = !(off.v && t > 5 && t < 7);
      if (has) { const S = P[0][0] + Rr, K = [P[0][0] / S, P[1][0] / S], d = z - x[0]; x = [x[0] + K[0] * d, x[1] + K[1] * d]; P = [[(1 - K[0]) * P[0][0], (1 - K[0]) * P[0][1]], [P[1][0] - K[1] * P[0][0], P[1][1] - K[1] * P[0][1]]]; } e += (x[0] - tr(t)) ** 2; return [t, tr(t), has ? z : NaN, x[0], 2 * sqrt(P[0][0])];
    });
    const p = g.plot({ ...wide(g), xr: [0, 12], yr: [-6, 6], xl: '時間 (s)', yl: '位置' }); p.clip(() => { g.path([...out.map(o => [p.X(o[0]), p.Y(o[3] + o[4])]), ...out.slice().reverse().map(o => [p.X(o[0]), p.Y(o[3] - o[4])])], null, 0, null, 'rgba(37,125,224,.15)', true); out.forEach(o => isFinite(o[2]) && g.dot(p.X(o[0]), p.Y(o[2]), 2, '#aaa', false)); }); p.line(col(out, 1), C.ink, '真實', 1.5, [5, 4]); p.line(col(out, 3), C.b, '估計'); u.say(`Q = 10^${f1(q.v)}，R = 10^${f1(r.v)}，平均誤差 ${f2(sqrt(e / 241))}（單次量測雜訊 0.80）`);
  });
});
D('5.32', '粒子濾波：用一群猜測找出自己在哪', '走廊上有三扇一樣的門，機器人只會知道「旁邊有沒有門」。按「往前走」，看猜測如何慢慢集中。', u => {
  const doors = [2, 3.5, 7.5]; let x, ps, R; const reset = () => { R = rng(7); x = 1; ps = seq(400, () => R() * 10); }; reset(); const near = p => exp(-(min(...doors.map(d => abs(d - p))) ** 2) / .08);
  const sense = () => { const z = near(x) > .5, w = ps.map(p => z ? .05 + near(p) : 1.05 - near(p)), S = w.reduce((a, b) => a + b), n = []; let c = w[0], j = 0; const s0 = R() / 400; for (let i = 0; i < 400; i++) { const t = (s0 + i / 400) * S; while (c < t && j < 399) c += w[++j]; n.push(ps[j]); } ps = n; };
  u.btn('往前走 0.5 m 並感測', () => { if (x > 9) return; x += .5; ps = ps.map(p => p + .5 + .08 * R.n()); sense(); }); u.btn('重來', reset); const g = u.cv(250);
  u.draw(() => { const X = v => 30 + v / 10 * (g.W - 60); g.ln(X(0), 190, X(10), 190, C.ink, 3); doors.forEach(d => { g.rect(X(d) - 14, 130, 28, 60, '#eee', C.axis); g.txt('門', X(d), 160, { a: 'center' }); }); const h = Array(50).fill(0); ps.forEach(p => { const i = floor(p * 5); if (i >= 0 && i < 50) h[i]++; }); h.forEach((c, i) => c && g.rect(X(i / 5) + 1, 120 - c * .6, (g.W - 60) / 50 - 2, c * .6, C.b)); g.dot(X(x), 190, 9, C.o); g.txt('真實位置', X(x), 212, { a: 'center', z: 12 }); g.txt('長條：猜測的數量', 30, 14, { z: 12 }); const m = ps.reduce((a, b) => a + b) / 400, s = sqrt(ps.reduce((a, b) => a + (b - m) ** 2, 0) / 400); u.say(`感測：${near(x) > .5 ? '旁邊有門' : '沒有門'}。平均猜測 ${f2(m)} m，分散程度 ${f2(s)} m，真實 ${f2(x)} m`); });
});
D('5.47', '該不該相信這筆怪資料', '有幾筆量測明顯跑掉。用「和預測差太多就丟掉」的門檻擋下來；門檻太小連好的也丟。', u => {
  const gate = u.range('門檻', .5, 10, .1, 3, ' σ'), use = u.check('啟用檢查', true), g = u.cv(310);
  u.draw(() => { const R = rng(21); let x = 0, P = 1, k = 0, e = 0, good = 0; const pts = seq(121, i => { const tr = 2 * sin(i * .05), bad = i % 17 === 9, z = tr + .3 * R.n() + (bad ? (i % 2 ? 5 : -5) : 0); P += .02; const S = P + .09, rej = use.v && abs(z - x) > gate.v * sqrt(S); if (!rej) { const K = P / S; x += K * (z - x); P *= 1 - K; } else { k++; if (!bad) good++; } e += (x - tr) ** 2; return [i * .1, tr, z, x, rej]; }); const p = g.plot({ ...wide(g), xr: [0, 12], yr: [-8, 8], xl: '時間 (s)', yl: '位置' }); pts.forEach(o => g.dot(p.X(o[0]), p.Y(clamp(o[2], -8, 8)), o[4] ? 5 : 3, o[4] ? C.r : '#aaa', false)); p.line(col(pts, 1), C.ink, '真實', 1.5, [5, 4]); p.line(col(pts, 3), C.b, '估計'); u.say(`紅點是被丟掉的 ${k} 筆（其中誤丟正常資料 ${good} 筆）。平均誤差 ${f2(sqrt(e / 121))}`); });
});
