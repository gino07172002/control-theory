D('4.9', 'PWM：快速開關，做出想要的平均電壓', '占空比越大，平均電壓越高。馬達線圈像個緩衝，開關夠快時電流就幾乎是平的。', u => {
  const d = u.range('占空比', 0, 100, 1, 40, '%'), f = u.range('開關頻率', 1, 40, 1, 4, ' kHz'), g = u.cv(340);
  u.draw(() => {
    const T = 1 / f.v, v = t => (t % T) < T * d.v / 100 ? 24 : 0; let i = 24 * d.v / 100; for (let k = 0; k < 4000; k++) i += (v(k * .001) - i) / .3 * .001; const t0 = 4; const a = seq(2001, k => k * .001), I = a.map(t => { const o = i; i += (v(t + t0) - i) / .3 * .001; return [t, o]; }), V = a.map(t => [t, v(t + t0)]);
    const p = wide(g), A = g.plot({ ...p, h: 110, xr: [0, 2], yr: [0, 26], yl: '電壓 (V)' }); A.line(V, C.b, '開關輸出', 1.5); A.hl(24 * d.v / 100, '平均'); const B = g.plot({ ...p, y: 190, h: 110, xr: [0, 2], yr: [0, 26], xl: '時間 (ms)', yl: '電流 (A)' }); B.line(I, C.o, '電流');
    const w = I.map(x => x[1]); u.say(`平均電壓 ${f1(24 * d.v / 100)} V，電流起伏 ${f2(max(...w) - min(...w))} A`);
  });
});
// 4.11：用「每個週期數格數」算轉速，解析度決定速度的最小刻度
function encSpeed(cpr, rpm, avg) {
  const Ts = .001, N = 200, rev = t => rpm / 60 * t, cnt = t => floor(rev(t) * cpr + .37), est = [], tru = [];
  for (let k = 0; k < N; k++) {
    const t = k * Ts, w = avg ? 10 : 1, c0 = cnt(t - w * Ts), c1 = cnt(t);
    est.push([t * 1000, (c1 - c0) / cpr / (w * Ts) * 60]);
    tru.push([t * 1000, (rev(t + 1e-6) - rev(t - 1e-6)) / 2e-6 * 60]);
  }
  const v = est.slice(20).map(p => p[1]), lsb = 60 / (cpr * Ts * (avg ? 10 : 1));
  return { est, tru, lo: min(...v), hi: max(...v), lsb };
}
const ENC = [100, 1000, 4096, 65536];
D('4.11', '編碼器解析度：轉得慢時，速度一格一格跳', '控制器每 1 ms 讀一次編碼器，用「這 1 ms 走了幾格」算轉速。一格代表的速度是 60 ÷（每圈格數 × 讀取間隔秒數）rpm，轉得比這個慢，算出來的速度只能在 0 和一格之間跳。', u => {
  const E = u.select('編碼器每圈格數', ENC.map(String), 1), R = u.range('真實轉速', 1, 120, 1, 10, ' rpm'), A = u.check('改用最近 10 ms 平均'), g = u.cv(300);
  u.draw(() => {
    const r = encSpeed(ENC[E.v], R.v, A.v), top = max(R.v * 1.6, r.hi * 1.15, 5);
    const P = g.plot({ ...wide(g, 30), xr: [0, 200], yr: [0, top], xl: '時間 (ms)', yl: '轉速 (rpm)' });
    P.line(r.tru, C.axis, '真實', 2, [5, 4]); P.line(r.est, C.b, '算出來的', 2);
    u.say(`一格代表 ${r.lsb < 10 ? f2(r.lsb) : f1(r.lsb)} rpm；算出來的轉速在 ${f1(r.lo)}～${f1(r.hi)} rpm 之間跳`);
  });
});
D('4.15', '三相電流變成兩個固定數字', '三相電流一直在變，但站在轉子上看（Park 轉換），它是不動的：Id 與 Iq。轉得再快，Iq 也是定值。', u => {
  const id = u.range('Id', -1, 1, .05, 0), iq = u.range('Iq', -1, 1, .05, .8), w = u.range('轉速', 0, 6, .1, 1.5), er = u.range('角度量測誤差', -60, 60, 1, 0, '°'), g = u.cv(340); let th = 0;
  u.loop(dt => {
    th += w.v * dt; const ab = t => [id.v * cos(t) - iq.v * sin(t), id.v * sin(t) + iq.v * cos(t)], abc = t => { const [a, b] = ab(t); return [a, -a / 2 + sqrt(3) / 2 * b, -a / 2 - sqrt(3) / 2 * b]; };
    const A = g.plot({ ...pane(g, 0), xr: [0, 2 * PI], yr: [-1.5, 1.5], xl: '往前的電氣角 (rad)', yl: '電流' });['a', 'b', 'c'].forEach((n, k) => A.fn(x => abc(th + x)[k], [C.b, C.o, C.g][k], '相 ' + n));
    const x = g.W * .77, y = 175, s = 85, e = th + er.v * PI / 180, I = ab(th); g.circ(x, y, s, C.grid, 1); g.arrow(x, y, x + 110 * cos(th), y - 110 * sin(th), C.b); g.txt('d 軸', x + 118 * cos(th), y - 118 * sin(th), { a: 'center', z: 12 }); g.arrow(x, y, x - 110 * sin(th), y - 110 * cos(th), C.g); g.txt('q 軸', x - 122 * sin(th), y - 122 * cos(th), { a: 'center', z: 12 }); g.arrow(x, y, x + s * I[0], y - s * I[1], C.o, 4); g.txt('橘色：電流', x, 330, { a: 'center', z: 12 });
    const D0 = I[0] * cos(e) + I[1] * sin(e), Q = -I[0] * sin(e) + I[1] * cos(e), z = v => f2(abs(v) < .005 ? 0 : v); u.say(`控制器看到：Id = ${z(D0)}，Iq = ${z(Q)}` + (er.v ? '（角度有誤差，看到的數字就不對）' : ''));
  });
});
D('4.24', '三層控制：位置 → 速度 → 電流', '內層要比外層快很多才行。把速度環調慢到接近位置環，就會看到位置衝過頭。', u => {
  const a = u.range('位置環頻寬', 1, 30, 1, 8, ' rad/s'), b = u.range('速度環頻寬', 4, 200, 1, 80, ' rad/s'), c = u.range('電流環頻寬', 20, 1500, 10, 800, ' rad/s'), g = u.cv(310);
  u.draw(() => {
    const r = sim(1.5, .0002, [0, 0, 0], (x, t, dt) => { const v = a.v * (1 - x[0]), q = b.v * (v - x[1]); x[2] += c.v * (q - x[2]) * dt; x[1] += x[2] * dt; x[0] += x[1] * dt; return [x[0], x[1]]; }).filter((_, i) => i % 10 === 0);
    const A = g.plot({ ...pane(g, 0), xr: [0, 1.5], yr: [0, 1.6], xl: '時間 (s)', yl: '位置' }); A.hl(1); A.line(col(r, 1), C.b, '位置'); const m = max(1, ...r.map(x => abs(x[2]))); const B = g.plot({ ...pane(g, 1), xr: [0, 1.5], yr: [-m / 2, m * 1.1], xl: '時間 (s)', yl: '速度' }); B.line(col(r, 2), C.o, '速度');
    const o = max(...r.map(x => x[1])) - 1; u.say(`速度環是位置環的 ${f1(b.v / a.v)} 倍，電流環是速度環的 ${f1(c.v / b.v)} 倍；` + (!(o < 5) ? '已失控' : `位置超調 ${f1(max(0, o) * 100)}%`));
  });
});
D('4.36', '馬達做得到的範圍', '轉越快，反電動勢越大，能給的力矩越少。藍區可長時間使用，橘線以內只能短時間使用。', u => {
  const V = u.range('電壓', 12, 60, 1, 24, ' V'), Im = u.range('最大電流', 5, 40, 1, 20, ' A'), n = u.range('工作轉速', 0, 600, 5, 150, ' rad/s'), q = u.range('需要力矩', 0, 4, .05, .8, ' N·m'), g = u.cv(310);
  u.draw(() => {
    const K = .1, R = .4, pk = w => max(0, min(K * Im.v, K * (V.v - K * w) / R)), ct = w => min(pk(w), K * Im.v * .4), P = g.plot({ ...wide(g), xr: [0, 600], yr: [0, 4.2], xl: '轉速 (rad/s)', yl: '力矩 (N·m)' }); P.clip(() => g.path([[P.X(0), P.Y(0)], ...seq(121, i => [P.X(i * 5), P.Y(ct(i * 5))]), [P.X(600), P.Y(0)]], null, 0, null, 'rgba(37,125,224,.15)', true)); P.fn(pk, C.o, '短時間上限'); P.fn(ct, C.b, '連續上限'); P.pt(n.v, q.v, C.ink, 7);
    u.say(q.v <= ct(n.v) ? '✓ 可以長時間運轉。' : q.v <= pk(n.v) ? '△ 只能短時間，久了會過熱。' : '✗ 做不到：超過電流或電壓極限。');
  });
});
D('4.37', '馬達發熱：不是馬上熱，也不是馬上涼', '銅損與電流平方成正比。電流變 2 倍，發熱變 4 倍。試試短時間衝刺再休息。', u => {
  const i = u.range('衝刺電流', 2, 40, 1, 20, ' A'), on = u.range('衝刺時間', 5, 200, 5, 60, ' s'), off = u.range('休息時間', 0, 200, 5, 60, ' s'), g = u.cv(300);
  u.draw(() => { const r = sim(1200, 1, [25], (x, t) => { const I = t % (on.v + off.v) < on.v ? i.v : 0; x[0] += (I * I * .1 * (1 + .004 * (x[0] - 25)) - (x[0] - 25) / 1.6) / 120; return x[0]; }); const P = g.plot({ ...wide(g), xr: [0, 1200], yr: [0, 160], xl: '時間 (s)', yl: '溫度 (°C)' }); P.hl(120, '溫度上限', C.r); P.line(r, C.o, '繞組溫度'); const m = max(...r.map(a => a[1])); u.say(`平均電流平方的根 ${f1(i.v * sqrt(on.v / (on.v + off.v)))} A，最高 ${m > 999 ? '超過 999' : round(m)} °C${m > 120 ? '：過熱！' : ''}`); });
});
