D('9.2', '硬碰硬：位置控制遇到牆', '目標放在牆裡面一點點。位置控制越「硬」，推牆的力越大，因為它一直想到達那個到不了的位置。', u => {
  const dp = u.range('目標超過牆面', 0, 10, .1, 3, ' mm'), kp = u.range('控制器剛性', .5, 50, .5, 20, ' N/mm'), ke = u.range('牆的剛性', 5, 500, 5, 200, ' N/mm'), g = u.cv(240); let p = 0; u.onch = () => { p = 0; };
  u.loop(dt => { const x = kp.v * dp.v / (kp.v + ke.v), F = ke.v * x, X = g.W * .55; p += dt; if (p > 4) p = 0; const xc = p < 1 ? -10 + 10 * p : x * (1 - exp(-(p - 1) / .15)), Fc = ke.v * max(0, xc); g.rect(X, 30, 150, 150, '#ddd'); g.txt('牆', X + 75, 105, { a: 'center' }); const t = X + dp.v * 12; g.ln(t, 25, t, 185, C.o, 2, [5, 4]); g.txt('目標位置', t, 16, { a: 'center', z: 12 }); g.rect(X - 130 + xc * 12, 80, 130, 50, C.b); g.arrow(X + 10 + xc * 12, 160, X + 10 + xc * 12 - min(280, Fc * .8), 160, C.r, 4); g.txt(`牆的反作用力 ${f1(Fc)} N`, X + xc * 12 - 20, 202, { a: 'right' }); g.txt(p < 1 ? '往目標移動，還沒碰到牆' : '碰到牆了：控制器還是一直想往目標推', 12, 228, { z: 12, c: C.mute }); u.say(`實際壓進 ${f2(x)} mm。目標誤差看起來只有 ${f1(dp.v)} mm，力卻有 ${f1(F)} N。`); });
});
D('9.7', '摩擦錐：推得太斜就會滑', '力的方向在錐形裡面就不會滑。錐有多寬由摩擦係數決定。', u => {
  const mu = u.range('摩擦係數 μ', .1, 1.5, .05, .5), a = u.range('力的角度', -70, 70, 1, 20, '°'), az = u.range('從哪個方向推', 0, 360, 1, 30, '°'), s = u.scene(360, { yaw: -60, pitch: 20, rx: 2.1, ry: 1.35, at: [0, 0, .85] });
  u.draw(() => {
    const t = Math.atan(mu.v), q = a.v * PI / 180, f = az.v * PI / 180, ok = abs(q) <= t, L = 1.7, e = [cos(f) * sin(q) * L, sin(f) * sin(q) * L, cos(q) * L], R = 1.7, O = [0, 0, 0], top = [0, 0, R * cos(t)];
    s.begin(); s.ground(6, .5); s.shade = null; s.two = true; s.alpha = .22; s.rod(O, top, 0, C.b, R * sin(t), 48, false); s.alpha = 1; s.two = false; s.in(I3, top, () => s.ring(R * sin(t), C.b, .014, 2));
    s.arrow(e, O, ok ? C.b : C.r, .04); s.dash(e, [e[0], e[1], 0], C.mute, .01, 14); s.dash(e, [0, 0, e[2]], C.mute, .01, 10); s.arrow([e[0], e[1], .02], [0, 0, .02], C.o, .022); s.arrow([0, 0, e[2]], O, C.g, .022);
    s.txt('正向力', [0, 0, e[2]], { z: 12, dy: -12, a: 'center' }); if (abs(a.v) > 8) s.txt('切向力', [e[0] * .6, e[1] * .6, 0], { z: 12, dy: 14, a: 'center' }); s.end();
    u.say(`${ok ? '✓ 不會滑' : '✗ 會滑'}：切向力 / 正向力 = ${f2(abs(Math.tan(q)))}，上限 μ = ${f2(mu.v)}（錐的半角 ${f1(t * 180 / PI)}°）`);
  });
});
D('9.25', '阻抗控制：把手臂變成彈簧', '用游標拖動末端然後放開。改變剛性、阻尼和虛擬質量，手感完全不同。', u => {
  const k = u.range('剛性 K', 0, 200, 1, 60, ' N/m'), b = u.range('阻尼 B', 0, 60, 1, 8), m = u.range('虛擬質量 M', .3, 5, .1, 1, ' kg'), g = u.cv(270); let x = [1, 0], hand = null, hist = []; const sx = v => g.W / 2 + v * 130; u.drag((a, _, e) => { hand = (a - g.W / 2) / 130; }, true); u.btn('推一下', () => { x[1] += 4; });
  u.loop(dt => { let F = 0; if (!u.hold) hand = null; const n = 20, h = dt / n; for (let i = 0; i < n; i++) { F = hand === null ? 0 : 300 * (clamp(hand, -2.4, 2.4) - x[0]) - 15 * x[1]; x[1] += h * (F - k.v * x[0] - b.v * x[1]) / m.v; x[0] += h * x[1]; } if (abs(x[0]) > 3) x = [sign(x[0]) * 3, 0]; hist.push(x[0]); if (hist.length > 240) hist.shift(); g.ln(sx(0), 10, sx(0), 110, C.axis, 1, [4, 4]); g.txt('平衡點', sx(0) + 4, 16, { z: 12 }); const l = 20, r = sx(x[0]) - 24; g.path(seq(25, i => [l + (r - l) * i / 24, 60 + (i && i < 24 ? (i % 2 ? 12 : -12) : 0)]), C.mute, 2); g.rect(sx(x[0]) - 24, 36, 48, 48, C.b); if (F) g.arrow(sx(x[0]), 60, sx(x[0]) + clamp(F, -150, 150), 60, C.o); const P = g.plot({ ...wide(g, 140, 95), xr: [0, 4], yr: [-2, 2], xl: '最近幾秒' }); P.line(hist.map((v, i) => [i / 60, v]), C.b); const z = b.v / 2 / sqrt(max(.01, k.v) * m.v); u.say(`位移 ${f2(x[0])} m，外力 ${f1(F)} N，阻尼比 ζ = ${k.v ? f2(z) : '—'}${k.v === 0 ? '（剛性 0：放手停在哪就在哪，像零力控制）' : ''}`); });
});
D('9.37', '阻抗與導納：接觸硬的或軟的，誰比較好用', '這裡的阻抗是「量位置、給力」，導納是「量力、給位置」。加上延遲，看誰在硬環境先晃起來。', u => {
  const ke = u.range('環境剛性（10 的次方）', 1, 4.5, .05, 2.5), d = u.range('延遲', 0, 20, 1, 10, ' ms'), g = u.cv(310);
  u.draw(() => {
    const K = 10 ** ke.v, dt = .0005, n = round(d.v / 1000 / dt), mk = adm => { const q = Array(n + 1).fill(0); let c = 0, cv = 0; return sim(1.5, dt, [-.01, .05], (x, t) => { const fe = x[0] > 0 ? K * x[0] + 20 * max(0, x[1]) : 0; let a; if (adm) { q.push(fe); const f = q.shift(); cv += dt * (-f - 40 * cv - 200 * (c - .01)) / 2; c += cv * dt; a = 10000 * (c - x[0]) + 200 * (cv - x[1]) - fe; } else { q.push(200 * (.01 - x[0]) - 30 * x[1]); a = q.shift() - fe; } x[1] += a * dt; x[0] += x[1] * dt; return fe; }).filter((_, i) => i % 4 === 0); };
    const a = mk(false), b = mk(true), P = g.plot({ ...wide(g), xr: [0, 1.5], yr: [0, 12], xl: '時間 (s)', yl: '接觸力 (N)' }); P.line(b, C.o, '導納'); P.line(a, C.b, '阻抗'); const ws = r => { const z = r.slice(-250).map(p => p[1]), w = max(...z) - min(...z); return w > .5 ? '持續彈跳' : '穩定'; }; u.say(`環境剛性 ${round(K)} N/m：阻抗${ws(a)}，導納${ws(b)}。`);
  });
});
D('9.40', '混合控制：一個方向管位置，一個方向管力', '擦桌子：沿桌面控制位置，垂直桌面控制力。桌面不平時，純位置控制會壓太重或離開桌面。', u => {
  const m = u.select('垂直方向', ['控制力', '控制位置'], 0), am = u.range('桌面起伏', 0, 20, 1, 8, ' mm'), fd = u.range('想要的力', 2, 20, 1, 8, ' N'), g = u.cv(340);
  u.draw(() => { const s = x => am.v * sin(x * .6) * .5 + am.v * .4 * sin(x * 1.7); let z = 0, I = 0; const r = seq(1201, i => { const t = i / 100, ke = 2, F = max(0, ke * (s(t) - z)); if (m.v === 0) { const e = fd.v - F; z -= e * .01 * 12 / ke; } else z = -fd.v / ke; return [t, F, s(t), z]; }); const p = wide(g), A = g.plot({ ...p, h: 110, xr: [0, 12], yr: [-25, 25], yl: '高度 (mm)' }); A.line(col(r, 2), C.mute, '桌面'); A.line(col(r, 3), C.b, '工具目標', 2, [5, 4]); const B = g.plot({ ...p, y: 190, h: 110, xr: [0, 12], yr: [0, 45], xl: '時間 (s)', yl: '接觸力 (N)' }); B.hl(fd.v, '目標'); B.line(col(r, 1), C.o, '實際力'); const w = r.slice(200).map(a => a[1]); u.say(`接觸力 ${f1(min(...w))}～${f1(max(...w))} N` + (min(...w) < .01 ? '：有時完全離開桌面。' : '')); });
});
D('9.48', '環境越硬，力控制越容易晃', '同一組力控制增益，碰軟的沒問題，碰硬的就跳起來，因為整圈的增益也被環境剛性放大了。', u => {
  const ke = u.range('環境剛性', .5, 250, .5, 5, ' N/mm'), ki = u.range('力控制增益', .02, 1, .02, .3), d = u.range('延遲', 0, 60, 2, 20, ' ms'), g = u.cv(300);
  u.draw(() => { const dt = .001, q = Array(d.v + 1).fill(0); let x = 0, v = 0; const r = sim(3, dt, [0], () => { const F = max(0, ke.v * x); q.push(F); const f = q.shift(); v += dt * 60 * (ki.v * (10 - f) - v); x += v * dt; x = clamp(x, -5, 60); return F; }), P = g.plot({ ...wide(g), xr: [0, 3], yr: [0, 40], xl: '時間 (s)', yl: '接觸力 (N)' }); P.hl(10, '目標'); P.line(r, C.b, '實際力'); const z = r.slice(-800).map(a => a[1]), w = max(...z) - min(...z); u.say(`環境剛性 × 增益 = ${f2(ke.v * ki.v)} /s：` + (w > 4 ? '持續振盪或彈跳' : abs(z.at(-1) - 10) > 1 ? '很慢，還沒到' : '穩定')); });
});
D('9.77', '雙向遙操作：延遲讓力回授變得不穩', '操作者慢慢往前推主控端，遠端機器人跟著走，碰到牆後再壓 3 cm。牆的接觸力經過通訊延遲才傳回操作者手上。延遲大時，兩邊會互相推來推去。', u => {
  const dl = u.range('通訊延遲', 0, 100, 5, 30, ' ms'), bm = u.range('主控端虛擬阻尼', 0, 80, 5, 0, ' N·s/m'), g = u.cv(320);
  u.draw(() => {
    const h = 1e-4, n = round(dl.v / 1000 / h), qm = [], qf = [], r = [], fl = []; let xm = 0, vm = 0, xs = 0, vs = 0, bad = false;
    for (let i = 0; i < 40000; i++) { const t = i * h, tg = min(.13, .05 * t); qm.push([xm, vm]); const md = qm.length > n ? qm.shift() : [0, 0], Fe = xs > .1 ? 5000 * (xs - .1) : 0; qf.push(Fe); const Fd = qf.length > n ? qf.shift() : 0, am = 300 * (tg - xm) - 20 * vm - Fd - bm.v * vm, as = 400 * (md[0] - xs) + 40 * (md[1] - vs) - Fe; vm += am * h; xm += vm * h; vs += as * h; xs += vs * h; if (t > 3) fl.push(Fe); if (i % 50 === 0) r.push([t, xm * 100, xs * 100, Fe, Fd + bm.v * vm]); if (abs(xs) > 1) { bad = true; break; } }
    const A = g.plot({ ...pane(g, 0), xr: [0, 4], yr: [0, 16], xl: '時間 (s)', yl: '位置 (cm)' }); A.hl(10, '牆'); A.line(col(r, 1), C.b, '主控端'); A.line(col(r, 2), C.o, '機器人'); const B = g.plot({ ...pane(g, 1), xr: [0, 4], yr: [0, 60], xl: '時間 (s)', yl: '力 (N)' }); B.line(col(r, 3), C.o, '牆的接觸力', 1.5); B.line(col(r, 4), C.b, '操作者感到的力', 1.5, [5, 4]);
    const a = bad ? 0 : min(...fl), b = bad ? 0 : max(...fl); u.say((bad ? '失控了。' : b - a < 2 ? `接觸力穩定在 ${f1((a + b) / 2)} N。` : `最後 1 秒接觸力在 ${f1(a)}～${f1(b)} N 之間跳動：不穩定。`) + (bm.v ? `代價是手感變重：以 5 cm/s 移動時，手上要多出 ${f1(bm.v * .05)} N。` : ''));
  });
});
