D('1.4', '開迴路與閉迴路差在哪', '馬達在第 4 秒突然變重。看看哪一種控制會發現轉速掉了，並把它拉回來。', u => {
  const load = u.range('負載大小', 0, 1, .05, .5), kp = u.range('回授增益', 0, 10, .5, 4), ki = u.range('積分增益', 0, 10, .5, 4), g = u.cv(410); let p = 0, an = [0, 0], key = '', o, c; u.onch = () => { p = 0; an = [0, 0]; };
  u.loop(dt => {
    const go = cl => sim(10, .01, [0, 0], (x, t, dt) => { const e = 1 - x[0]; x[1] += e * dt; const q = 1 + (cl ? kp.v * e + ki.v * x[1] : 0); x[0] += dt * (-x[0] + q - (t > 4 ? load.v : 0)) / .6; return x[0]; });
    const q = load.v + ',' + kp.v + ',' + ki.v; if (q !== key) { key = q; o = go(0); c = go(1); }
    p += dt * 2; if (p > 12) { p = 0; an = [0, 0]; } const tt = min(p, 10), i = min(o.length - 1, round(tt / .01)), w = [o[i][1], c[i][1]];
    [0, 1].forEach(j => { const x0 = g.W * (j ? .7 : .3), y0 = 62, cl = j ? C.b : C.o; an[j] += w[j] * PI * dt * 2; g.circ(x0, y0, 36, C.ink, 2, '#fff'); for (let k = 0; k < 3; k++) { const b = an[j] + k * 2 * PI / 3; g.ln(x0, y0, x0 + 32 * cos(b), y0 + 32 * sin(b), cl, 3); } g.dot(x0, y0, 5, C.ink, false); g.txt(`${j ? '閉迴路' : '開迴路'}　轉速 ${f2(w[j])}`, x0, 14, { a: 'center', z: 12 }); if (tt > 4) { g.rect(x0 + 38, y0 - 14, 22, 28, '#888'); g.txt('負載', x0 + 49, y0 + 26, { a: 'center', z: 11, c: C.mute }); } });
    g.txt(`時間 ${f1(tt)} s`, g.W / 2, 62, { a: 'center', z: 12, c: C.mute });
    const P = g.plot({ ...wide(g, 140), xr: [0, 10], yr: [0, 1.6], xl: '時間 (s)', yl: '轉速' });
    P.hl(1, '目標'); P.vl(4, '加上負載'); P.line(o, C.o, '開迴路'); P.line(c, C.b, '閉迴路'); P.vl(tt); P.pt(tt, w[0], C.o); P.pt(tt, w[1], C.b);
    u.say(`10 秒時的誤差：開迴路 ${f2(1 - o.at(-1)[1])}，閉迴路 ${f2(1 - c.at(-1)[1])}`);
  });
});
D('1.6', 'P、I、D 各自做了什麼', '推動一個帶彈簧的質量到位置 1。先只用 P，再加 D 壓住晃動，最後加 I 消掉剩下的誤差。', u => {
  const p = u.range('Kp', 0, 60, 1, 15), i = u.range('Ki', 0, 60, 1, 0), d = u.range('Kd', 0, 15, .5, 0), g = u.cv(300);
  u.draw(() => {
    const r = sim(8, .002, [0, 0, 0], (x, t, dt) => { const e = 1 - x[0]; x[2] += e * dt; const a = p.v * e + i.v * x[2] - d.v * x[1] - x[1] - 5 * x[0]; x[1] += a * dt; x[0] += x[1] * dt; return x[0]; });
    const P = g.plot({ ...wide(g), xr: [0, 8], yr: [0, 2], xl: '時間 (s)', yl: '位置' }); P.hl(1, '目標'); P.line(r, C.b, '實際位置');
    const top = max(...r.map(a => a[1])), end = r.at(-1)[1], wild = !isFinite(end) || abs(end) > 5 || max(...r.slice(-800).map(a => abs(a[1] - 1))) > .6;
    u.say(wild ? '已經大幅晃動或失控：Ki 太大，需要更多 Kd 或 Kp。' : `超調 ${f1(max(0, top - 1) * 100)}%，最後誤差 ${f3(1 - end)}`);
  });
});
D('1.12', '拖動極點，看反應怎麼變', '在左圖拖動極點。越往左收得越快；離橫軸越遠晃得越快；跑到右半邊就會失控。', u => {
  const g = u.cv(320); let re = -1, im = 3; const L = () => pane(g, 0), pl = () => ({ ...L(), xr: [-4, 1], yr: [-6, 6] });
  u.drag((x, y) => { const o = pl(); re = clamp(o.xr[0] + (x - o.x) / o.w * 5, -4, 1); im = abs(clamp(o.yr[0] + (o.y + o.h - y) / o.h * 12, -6, 6)); u.change(); }, true);
  u.draw(() => {
    const A = g.plot({ ...pl(), xl: '實部', yl: '虛部' }); g.rect(A.X(0), A.y, A.x + A.w - A.X(0), A.h, 'rgba(208,59,59,.08)'); A.vl(0, '不穩定 →');
    for (const s of [1, -1]) { const x = A.X(re), y = A.Y(s * im); g.ln(x - 6, y - 6, x + 6, y + 6, C.b, 3); g.ln(x - 6, y + 6, x + 6, y - 6, C.b, 3); }
    const w2 = re * re + im * im, r = sim(8, .005, [0, 0], (x, t, dt) => { x[1] += dt * (w2 * (1 - x[0]) + 2 * re * x[1]); x[0] += dt * x[1]; return x[0]; });
    const B = g.plot({ ...pane(g, 1), xr: [0, 8], yr: [-.5, 2.5], xl: '時間 (s)', yl: '步階響應' }); B.hl(1); B.line(r, C.b, '輸出');
    u.say(re >= 0 ? '實部 ≥ 0：晃動不會消失。' : `極點 ${f2(re)} ± ${f2(im)}j，阻尼比 ζ = ${f2(-re / sqrt(w2))}`);
  });
});
D('1.19', '致動器有極限：要求再大也沒用', '把目標加大，看命令（虛線）超過上限後，實際輸出被切平，反應就變慢了。', u => {
  const tg = u.range('目標', .2, 5, .1, 1), lim = u.range('輸出上限', .5, 10, .5, 3), g = u.cv(340);
  u.draw(() => {
    const r = sim(6, .005, [0, 0], (x, t, dt) => { const q = 12 * (tg.v - x[0]) - 5 * x[1], s = clamp(q, -lim.v, lim.v); x[1] += s * dt; x[0] += x[1] * dt; return [x[0], q, s]; });
    const A = g.plot({ ...pane(g, 0), xr: [0, 6], yr: [0, 6], xl: '時間 (s)', yl: '位置' }); A.hl(tg.v); A.line(col(r, 1), C.b, '位置');
    const B = g.plot({ ...pane(g, 1), xr: [0, 6], yr: [-12, 12], xl: '時間 (s)', yl: '控制輸出' }); B.line(col(r, 2), C.o, '命令', 2, [5, 4]); B.line(col(r, 3), C.b, '實際');
    u.say(`有 ${round(r.filter(a => abs(a[2]) > lim.v).length / r.length * 100)}% 的時間被切到上限。`);
  });
});
D('1.20', '控制更新太慢會怎樣', '控制器每隔一段時間才算一次，中間輸出保持不變。間隔拉長到一定程度，就會開始晃甚至失控。', u => {
  const Ts = u.range('更新間隔', .01, .5, .01, .05, ' s'), g = u.cv(300);
  u.draw(() => {
    let q = 0, next = 0; const r = sim(6, .002, [0, 0], (x, t, dt) => { if (t >= next - 1e-9) { q = 16 * (1 - x[0]) - 6 * x[1]; next += Ts.v; } x[1] += q * dt; x[0] += x[1] * dt; return [x[0], q]; });
    const A = g.plot({ ...pane(g, 0), xr: [0, 6], yr: [0, 2], xl: '時間 (s)', yl: '位置' }); A.hl(1); A.line(col(r, 1), C.b, '位置');
    const B = g.plot({ ...pane(g, 1), xr: [0, 2], yr: [-16, 20], xl: '時間 (s)', yl: '控制輸出' }); B.line(col(r, 2), C.o, '輸出（階梯狀）');
    const w = max(...r.slice(-500).map(a => abs(a[1] - 1))); u.say(w > .5 ? '已經失控。' : w > .02 ? '還在晃動。' : '穩定到達目標。');
  });
});
