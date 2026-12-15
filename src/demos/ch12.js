D('12.12', '靈敏度：晃動經過回授，還剩幾成', '手持雲台：手在晃（灰色虛線），沒有回授時鏡頭就跟著這樣晃。藍線是有回授之後鏡頭實際的晃動。換不同快慢的晃動，看回授壓掉多少；下圖是 |S| 曲線，橘點是目前的快慢。', u => {
  const PER = [10, 2, 1, .5, .2, .1], T = u.select('手晃一次來回要', PER.map(v => v + ' 秒'), 1), K = u.range('控制器多用力 k', 5, 20, 5, 10), g = u.cv(360);
  u.draw(() => {
    const per = PER[T.v], k = K.v, w = 2 * PI / per, dt = .0005, tEnd = 3 + 5 * per, n = round(tEnd / dt), keep = 3 * per;
    const Sabs = w => { const q = 1 + .01 * w * w, a = 1 - k * .1 / q, b = -k / (w * q); return 1 / hypot(a, b); };
    let p = 0, v = 0, A = 0; const yd = [], dd = [];
    for (let i = 0; i < n; i++) { const t = i * dt, d = sin(w * t), y = p + d;
      if (t > tEnd - keep) { if (t > tEnd - 2 * per) A = max(A, abs(y)); if (i % max(1, round(per / 300 / dt)) === 0) { yd.push([t - (tEnd - keep), y]); dd.push([t - (tEnd - keep), d]); } }
      v += (-k * y - v) / .1 * dt; p += v * dt; }
    const P = g.plot({ ...wide(g, 30, 140), xr: [0, keep], yr: [-1.8, 1.8], xl: '時間 (s)', yl: '鏡頭角度' });
    P.line(dd, C.mute, '手晃（沒有回授時）', 1.5, [5, 4]); P.line(yd, C.b, '有回授', 2.5);
    const Q = g.plot({ ...wide(g, 222, 102), log: true, xr: [.05, 20], yr: [0, 2], xl: '晃動有多快（每秒來回幾次，對數）', yl: '|S|' });
    Q.fn(f => Sabs(2 * PI * f), C.ink, null, 2); Q.hl(1, '1：沒效果'); Q.pt(1 / per, Sabs(w), C.o, 6);
    const s = Sabs(w), msg = s > 1.15 ? '反而被放大了：控制器慢半拍，等它出力時晃動已經轉向，等於幫倒忙。' : s > .9 ? '差不多原封不動：晃得太快，控制器根本來不及反應。' : s < .5 ? '晃得慢，控制器來得及反應，大部分被壓掉。' : '壓掉了一部分。';
    u.say(`手晃 ±1；有回授後鏡頭晃 ±${f2(A)}，剩 ${round(A * 100)}%（|S| = ${f2(s)}）。${msg}`);
  });
});
D('12.13', '互補靈敏度：命令和假讀數，有幾成變成真的動作', '同一個雲台。灰色虛線是你給的命令（或勾選後：陀螺儀多報的假角度），藍線是鏡頭真正的動作。雲台分不出命令和假讀數，只看得到誤差，所以兩者傳過去的比例一樣，都是 |T|。', u => {
  const PER = [10, 2, 1, .5, .2, .1], T = u.select('一次來回要', PER.map(v => v + ' 秒'), 1), K = u.range('控制器多用力 k', 5, 20, 5, 10), N = u.check('改看感測器的假讀數'), g = u.cv(360);
  u.draw(() => {
    const per = PER[T.v], k = K.v, w = 2 * PI / per, dt = .0005, tEnd = 3 + 5 * per, n = round(tEnd / dt), keep = 3 * per;
    const LL = w => { const q = 1 + .01 * w * w; return [-k * .1 / q, -k / (w * q)]; }, Sabs = w => { const [a, b] = LL(w); return 1 / hypot(1 + a, b); }, Tabs = w => { const [a, b] = LL(w); return hypot(a, b) / hypot(1 + a, b); };
    let p = 0, v = 0, A = 0; const yd = [], dd = [];
    for (let i = 0; i < n; i++) { const t = i * dt, s = sin(w * t), r = N.v ? 0 : s, meas = N.v ? p + s : p;
      if (t > tEnd - keep) { if (t > tEnd - 2 * per) A = max(A, abs(p)); if (i % max(1, round(per / 300 / dt)) === 0) { yd.push([t - (tEnd - keep), p]); dd.push([t - (tEnd - keep), s]); } }
      v += (k * (r - meas) - v) / .1 * dt; p += v * dt; }
    const P = g.plot({ ...wide(g, 30, 140), xr: [0, keep], yr: [-1.8, 1.8], xl: '時間 (s)', yl: '鏡頭角度' });
    P.line(dd, C.mute, N.v ? '陀螺儀多報的假角度' : '命令', 1.5, [5, 4]); P.line(yd, C.b, '鏡頭真正的動作', 2.5);
    const Q = g.plot({ ...wide(g, 222, 102), log: true, xr: [.05, 20], yr: [0, 2], xl: '有多快（每秒來回幾次，對數）', yl: '' });
    Q.fn(f => Sabs(2 * PI * f), C.pale, '|S|', 2); Q.fn(f => Tabs(2 * PI * f), C.ink, '|T|', 2); Q.hl(1); Q.pt(1 / per, Tabs(w), C.o, 6);
    const t = Tabs(w), msg = N.v ? (t > 1.1 ? '假讀數變成比它還大的真偏差：雲台認真地去修正一個不存在的偏差，還修過頭。' : t > .9 ? '假讀數幾乎整個變成真的偏差：雲台認真地去修正一個不存在的偏差。' : t < .3 ? '假讀數太快，雲台來不及理，鏡頭不受影響。' : '假讀數有一部分變成真的偏差。') : (t > 1.1 ? '跟過頭了：鏡頭轉得比命令還大。' : t > .9 ? '雲台跟得上這個命令。' : t < .3 ? '命令太快，雲台跟不上，鏡頭幾乎不動。' : '只跟上一部分，而且慢半拍。');
    u.say(`${N.v ? '假讀數' : '命令'} ±1；鏡頭真正動了 ±${f2(A)}，是 ${round(A * 100)}%（|T| = ${f2(t)}，同一個快慢下 |S| = ${f2(Sabs(w))}）。${msg}`);
  });
});
D('12.16', '水床效應：這邊壓下去，那邊就凸起來', '想在低頻更能抵抗干擾（曲線壓低），高頻某處就一定會變差（凸起超過 0 dB）。', u => {
  const k = u.range('控制頻寬', .5, 20, .5, 4, ' rad/s'), t = u.range('延遲', 0, .1, .005, .03, ' s'), g = u.cv(310);
  u.draw(() => { const S = w => { const L = cmul(cdiv(cx(k.v), cmul([0, w], [1, w * .02])), [cos(w * t.v), -sin(w * t.v)]); return 20 * log10(1 / cabs(cadd(cx(1), L))); }, P = g.plot({ ...wide(g), xr: [.1, 200], log: 1, yr: [-40, 20], xl: '干擾頻率 (rad/s)', yl: '干擾剩下多少 (dB)' }); const px = seq(241, i => P.x + P.w * i / 240); P.clip(() => { for (const s of [1, -1]) g.path([[px[0], P.Y(0)], ...px.map(x => [x, P.Y(s > 0 ? max(0, S(P.iX(x))) : min(0, S(P.iX(x))))]), [px.at(-1), P.Y(0)]], null, 0, null, s > 0 ? 'rgba(244,114,48,.25)' : 'rgba(37,125,224,.15)', true); }); P.hl(0); P.fn(S, C.b, '靈敏度 |S|'); const m = max(...px.map(x => S(P.iX(x)))); u.say(`最糟的頻率會把干擾放大 ${f2(10 ** (m / 20))} 倍` + (k.v * (t.v + .02) > 1 ? '，裕度已經很小' : '')); });
});
D('12.22', '干擾觀測器：猜出外力，直接抵消', '有一個突然的固定力加上正弦力。打開 DOB，比較位置誤差；Q 濾波頻寬越高抵消越快，但雜訊也越多。', u => {
  const on = u.check('DOB', true), q = u.range('Q 濾波頻寬', 1, 100, 1, 25, ' rad/s'), n = u.range('量測雜訊', 0, 3, .1, .5), g = u.cv(330);
  u.draw(() => { const R = rng(2); let dh = 0, uu = 0, z = 0; const r = sim(8, .002, [0, 0], (x, t, dt) => { const d = (t > 1 ? 4 : 0) + (t > 3 ? 2 * sin(3 * t) : 0), vm = x[1] + n.v * .01 * R.n(); dh = on.v ? q.v * vm - z : 0; z += dt * q.v * (uu + dh); uu = -25 * x[0] - 10 * vm - dh; x[1] += dt * (uu + d); x[0] += dt * x[1]; return [x[0] * 100, d, dh]; }).filter((_, i) => i % 5 === 0); const A = g.plot({ ...pane(g, 0), xr: [0, 8], yr: [-15, 30], xl: '時間 (s)', yl: '位置誤差 (cm)' }); A.line(col(r, 1), C.b, '誤差'); const B = g.plot({ ...pane(g, 1), xr: [0, 8], yr: [-4, 10], xl: '時間 (s)', yl: '外力 (N)' }); B.line(col(r, 3), C.o, '估計', 1.5); B.line(col(r, 2), C.ink, '真實', 1.5, [5, 4]); u.say(`最大誤差 ${f1(max(...r.map(a => abs(a[1]))))} cm`); });
});
D('12.44', 'LuGre：真的滑動之前，摩擦像一個小彈簧', '用位移控制把物體來回推（每秒一次），畫出摩擦力和位置的關係。幅度很小時接觸面只有彈性變形（預滑動），摩擦和位移成正比；幅度大了才真正滑動。只看速度的靜態模型，一動就跳到最大。', u => {
  const A = u.range('來回幅度', 1, 60, 1, 5, ' μm'), md = u.select('模型', ['LuGre（多一個內部狀態）', '靜態模型（只看速度）'], 0), g = u.cv(320);
  u.draw(() => {
    const s0 = 1e5, s1 = 300, s2 = .4, Fc = 1, Fs = 1.5, vs = .001, w = 2 * PI, h = 1e-4, Am = A.v * 1e-6, r = []; let z = 0, mx = 0;
    for (let i = 0; i <= 20000; i++) { const t = i * h, x = Am * sin(w * t), v = Am * w * cos(w * t); let F; if (md.v) F = (v > 1e-12 ? Fc : v < -1e-12 ? -Fc : 0) + s2 * v; else { const gv = (Fc + (Fs - Fc) * exp(-((v / vs) ** 2))) / s0, dz = v - abs(v) * z / gv; z += dz * h; F = s0 * z + s1 * dz + s2 * v; } if (t >= 1) { mx = max(mx, abs(F)); if (i % 10 === 0) r.push([x * 1e6, F]); } }
    const P = g.plot({ ...wide(g), xr: [-A.v * 1.1, A.v * 1.1], yr: [-1.8, 1.8], xl: '位置 (μm)', yl: '摩擦力 (N)' }); P.hl(Fc, '動摩擦 Fc'); P.hl(-Fc); P.line(r, C.b, '摩擦力');
    u.say(`最大摩擦 ${f2(mx)} N。` + (md.v ? '靜態模型一動就跳到 ±Fc，不管幅度多小，也沒有預滑動。' : mx < .9 * Fc ? '幅度小：只有預滑動，摩擦像彈簧，來回幾乎走同一條斜線。' : '幅度夠大：真的滑動了，摩擦在上限附近變平，圖形變成一個框。'));
  });
});
D('12.52', 'ILC：同一個動作做很多次，越做越準', '機器人每次走同一條軌跡，中間 0.6～1.2 秒有一段固定的負載拖住它。每做完一次，就用這次的誤差修正下一次的前饋。一開始先自動做 6 次；改學習增益會從頭重新學。', u => {
  const Lg = u.range('學習增益 L', .2, 3, .1, 1), rd = u.check('每次再加不一樣的隨機外力'), g = u.cv(320), dt = .005, N = 400, R = rng(5), rf = t => (1 - cos(PI * t)) / 2; let uff, hist, last, prev, rv = false, lv = 1;
  const run = () => { const ph = [R() * 6, R() * 6, R() * 6], y = [], e = []; let x = 0; for (let k = 0; k <= N; k++) { const t = k * dt, r = rf(t); y.push([t, x]); e.push(r - x); const d = (t > .6 && t < 1.2 ? -.5 : 0) + (rd.v ? .8 * (sin(3 * t + ph[0]) + sin(7 * t + ph[1]) + sin(11 * t + ph[2])) / 3 : 0); x += dt * (-x + 3 * (r - x) + uff[k] + d) / .1; } prev = last; last = y; hist.push(sqrt(e.reduce((s, v) => s + v * v, 0) / (N + 1))); uff = uff.map((q, k) => q + Lg.v * e[min(N, k + 10)]); };
  const reset = () => { uff = seq(N + 1, () => 0); hist = []; last = prev = null; for (let i = 0; i < 6; i++) run(); }; reset();
  u.btn('再做一次', run); u.btn('連做 5 次', () => { for (let i = 0; i < 5; i++) run(); }); u.btn('重來', reset);
  u.draw(() => {
    if (rd.v !== rv || Lg.v !== lv) { rv = rd.v; lv = Lg.v; reset(); } const n = hist.length, A = g.plot({ ...pane(g, 0), xr: [0, 2], yr: [-.1, 1.2], xl: '時間 (s)', yl: '位置' }); A.vl(.6, '負載'); A.vl(1.2); A.fn(rf, C.axis, '目標', 2, [5, 4]); if (prev) A.line(prev, C.pale, '上一次'); A.line(last, C.b, `第 ${n} 次`);
    const B = g.plot({ ...pane(g, 1), xr: [1, max(10, n)], yr: [0, max(.25, ...hist) * 1.1], xl: '第幾次', yl: '誤差' }); B.line(hist.map((v, i) => [i + 1, v]), C.o, '每次的誤差'); hist.forEach((v, i) => B.pt(i + 1, v, C.o, 3));
    u.say(`第 ${n} 次：誤差 ${f3(hist[n - 1])}（第 1 次是 ${f3(hist[0])}）${n > 3 && hist[n - 1] > hist[n - 2] * 1.05 ? '。誤差又變大了：學習增益太大' : ''}`);
  });
});
D('12.63', '陷波濾波：只挖掉那個討厭的頻率', '馬達在 80 Hz 震動。陷波對準它，就能幾乎只消掉震動；低通則連有用訊號也延遲。', u => {
  const f0 = u.range('陷波頻率', 40, 140, 1, 60, ' Hz'), Q = u.range('Q（越大越窄）', .5, 10, .1, 2), m = u.select('濾波器', ['陷波', '低通 30 Hz'], 0), g = u.cv(330);
  u.draw(() => { const fs = 2000, w = 2 * PI * f0.v / fs, al = sin(w) / 2 / Q.v, a0 = 1 + al, b = [1 / a0, -2 * cos(w) / a0, 1 / a0], a = [-2 * cos(w) / a0, (1 - al) / a0]; let x1 = 0, x2 = 0, y1 = 0, y2 = 0, lp = 0; const k = 1 - exp(-2 * PI * 30 / fs), r = seq(1001, i => { const t = i / fs, s = sin(2 * PI * 4 * t), x = s + .6 * sin(2 * PI * 80 * t); let y; if (m.v) { lp += k * (x - lp); y = lp; } else { y = b[0] * x + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; } return [t, x, y, s]; }); const A = g.plot({ ...pane(g, 0), xr: [0, .5], yr: [-2, 2], xl: '時間 (s)', yl: '訊號' }); A.line(col(r, 1), '#ddd', '量測', 1); A.line(col(r, 3), C.ink, '真實', 1.5, [5, 4]); A.line(col(r, 2), C.b, '濾波後'); const H = f => { if (m.v) return -10 * log10(1 + (f / 30) ** 2); const z = [cos(2 * PI * f / fs), -sin(2 * PI * f / fs)], z2 = cmul(z, z), n = cadd(cadd(cx(b[0]), cmul(cx(b[1]), z)), cmul(cx(b[2]), z2)), d = cadd(cadd(cx(1), cmul(cx(a[0]), z)), cmul(cx(a[1]), z2)); return 20 * log10(max(1e-3, cabs(cdiv(n, d)))); }, B = g.plot({ ...pane(g, 1), xr: [1, 300], log: 1, yr: [-50, 10], xl: '頻率 (Hz)', yl: '增益 (dB)' }); B.fn(H, C.o, '濾波器'); B.vl(80, '震動'); const e = r.slice(400); u.say(`濾波後誤差 ${f3(sqrt(e.reduce((s, q) => s + (q[2] - q[3]) ** 2, 0) / e.length))}，80 Hz 衰減 ${f1(H(80))} dB`); });
});
D('12.66', '動態陷波：跟著轉速移動的濾波器', '陀螺儀量到的 = 機身真正的慢動作 + 螺旋槳的振動。這 2 秒內轉速從 80 Hz 加到 200 Hz。固定的陷波只擋得住 100 Hz 附近；動態陷波依照轉速估測移動中心頻率。', u => {
  const m = u.select('濾波方式', ['不濾波', '固定陷波 100 Hz', '動態陷波（跟著轉速）'], 2), er = u.range('轉速估測誤差', -30, 30, 1, 0, ' %'), g = u.cv(320);
  u.draw(() => {
    const fs = 2000, Q = 4, r = [], fr = [], nc = []; let x1 = 0, x2 = 0, y1 = 0, y2 = 0, ph = 0, s = 0, c = 0;
    for (let i = 0; i < 4000; i++) { const t = i / fs, fv = 80 + 60 * t, tr = .5 * sin(2 * PI * 2 * t); ph += 2 * PI * fv / fs; const xin = tr + .4 * sin(ph); let y = xin, f0 = 0;
      if (m.v) { f0 = m.v === 1 ? 100 : fv * (1 + er.v / 100); const w0 = 2 * PI * f0 / fs, al = sin(w0) / (2 * Q), a0 = 1 + al, k = -2 * cos(w0) / a0; y = (xin + x2) / a0 + k * x1 - k * y1 - (1 - al) / a0 * y2; x2 = x1; x1 = xin; y2 = y1; y1 = y; }
      if (t > .1) { s += (y - tr) ** 2; c++; } if (i % 4 === 0) { r.push([t, y]); fr.push([t, fv]); nc.push([t, f0]); } }
    const A = g.plot({ ...pane(g, 0), xr: [0, 2], yr: [-1.2, 1.2], xl: '時間 (s)', yl: '陀螺儀訊號' }); A.line(r, C.b, m.v ? '濾波後' : '原始', 1); A.fn(t => .5 * sin(2 * PI * 2 * t), C.ink, '機身真正的動作', 2, [5, 4]);
    const B = g.plot({ ...pane(g, 1), xr: [0, 2], yr: [0, 260], xl: '時間 (s)', yl: '頻率 (Hz)' }); B.line(fr, C.o, '螺旋槳振動'); if (m.v) B.line(nc, C.b, '陷波中心', 2, [5, 4]);
    u.say(`殘留振動（濾波後和真正動作的差）約 ${f3(sqrt(s / c))}` + (m.v === 2 && er.v ? '。轉速估錯，陷波就對不準振動。' : '。'));
  });
});
D('12.75', '調諧質量阻尼器：用小重物幫大樓止晃', '在主體上加一個調好頻率的小重物，它會代替主體晃。頻率沒調準就沒效果。', u => {
  const mu = u.range('小重物比例', 0, .2, .01, .05), f = u.range('小重物頻率 / 主體頻率', .6, 1.4, .01, .95), z = u.range('小重物阻尼比', .01, .4, .01, .13), w0 = u.range('外力頻率 / 主體頻率', .5, 1.5, .01, 1), g = u.cv(440); let ph = 0;
  u.loop(dt => { const Xc = w => { const a = [1 - w * w, 2 * .01 * w]; if (mu.v < 1e-9) return [cdiv(cx(1), a), null]; const kz = [f.v ** 2, 2 * z.v * f.v * w], den = [kz[0] - w * w, kz[1]], X = cdiv(cx(1), cadd(a, cmul(cx(mu.v), cdiv(cmul(cx(-w * w), kz), den)))); return [X, cmul(X, cdiv(kz, den))]; }, H = w => { const a = [1 - w * w, 2 * .01 * w]; if (mu.v < 1e-9) return 1 / cabs(a); const kz = [f.v ** 2, 2 * z.v * f.v * w], den = [kz[0] - w * w, kz[1]], add = cmul(cx(mu.v), cdiv(cmul(cx(-w * w), kz), den)); return 1 / cabs(cadd(a, add)); }, P = g.plot({ ...wide(g, 180), xr: [.5, 1.5], yr: [0, 25], xl: '外力頻率 / 主體頻率', yl: '晃動倍數' }); P.fn(w => 1 / cabs([1 - w * w, .02 * w]), C.axis, '沒有小重物', 2, [5, 4]); P.fn(H, C.b, '有小重物'); P.vl(w0.v, '外力頻率'); P.pt(w0.v, min(25, H(w0.v)), C.b);
    ph += dt * 2 * PI * .8 * w0.v; const re = q => cabs(q) * cos(ph + carg(q)), [X1, Y1] = Xc(w0.v), X0 = cdiv(cx(1), [1 - w0.v ** 2, .02 * w0.v]); g.ln(20, 125, g.W - 20, 125, C.axis, 2);
    [[X0, null, '沒有小重物'], [X1, Y1, '有小重物']].forEach(([X, Y, n], i) => { const bx = g.W * (i ? .7 : .3), d = clamp(re(X) * .8, -60, 60); g.path([[bx - 18, 125], [bx + 18, 125], [bx + 18 + d, 40], [bx - 18 + d, 40]], C.ink, 1.5, null, '#e8eef6', true); if (Y) g.rect(bx + clamp(re(Y) * .8, -70, 70) - 9, 22, 18, 18, C.o); g.txt(`${n}：晃 ${f1(cabs(X))} 倍`, bx, 142, { a: 'center', z: 12 }); }); u.say(`最大晃動 ${f1(max(...seq(501, i => H(.5 + i / 500))))} 倍（沒裝時 50 倍）`); });
});
D('12.79', 'ZV 整形：分兩步走，晃動互相抵消', '吊車急停會讓貨物晃。把一次動作拆成相隔半個週期的兩次，後一次的晃動剛好抵消前一次。', u => {
  const on = u.check('啟用 ZV 整形'), er = u.range('頻率估計誤差', -40, 40, 1, 0, '%'), g = u.cv(380); let t = 0; u.btn('再走一次', () => t = 0); const W = 2 * PI * .5;
  const sh = () => PI / (W * (1 + er.v / 100)), bas = x => x < 0 ? 0 : x < 1 ? x / 1 : 1, cart = x => on.v ? .5 * bas(x) + .5 * bas(x - sh()) : bas(x);
  u.loop(dt => { t += dt; if (t > 9) t = 0; const r = sim(8, .01, [0, 0], (x, q, h) => { const a = (cart(q + h) - 2 * cart(q) + cart(q - h)) / h / h; x[1] += h * (-W * W * x[0] - a * .6); x[0] += h * x[1]; return [cart(q), x[0]]; }), i = min(800, floor(t * 100)), X = 80 + r[i][1] * (g.W - 160), a = clamp(r[i][2] * 1.2, -1, 1); g.ln(20, 24, g.W - 20, 24, C.axis, 3); g.rect(X - 25, 14, 50, 20, C.b); const lx = X + 140 * sin(a), ly = 34 + 140 * cos(a); g.ln(X, 34, lx, ly, C.ink, 2); g.rect(lx - 16, ly, 32, 26, C.o); const P = g.plot({ ...wide(g, 240, 100), xr: [0, 8], yr: [-.6, .6], xl: '時間 (s)', yl: '擺動' }); P.line(col(r, 2), C.b, '貨物擺動'); P.vl(min(8, t)); const e = r.filter(q => q[0] > 3); u.say(`停下後最大擺動 ${f3(max(...e.map(q => abs(q[2]))))}`); });
});
D('12.94', '抖振：控制器切換太快', '理想的滑模會不停左右切換。用一個小的邊界層換成平滑控制，會少抖很多，但留下一點誤差。', u => {
  const ph = u.range('邊界層厚度', 0, .5, .01, 0), d = u.range('致動器延遲', 0, 40, 2, 10, ' ms'), g = u.cv(320);
  u.draw(() => { const q = Array(d.v + 1).fill(0), r = sim(3, .001, [1, 0], (x, t, dt) => { const s = x[1] + 3 * x[0], c = -8 * (ph.v > 0 ? clamp(s / ph.v, -1, 1) : sign(s)); q.push(c); const a = q.shift(); x[1] += dt * (a + 2); x[0] += dt * x[1]; return [x[0], a]; }).filter((_, i) => i % 2 === 0), A = g.plot({ ...pane(g, 0), xr: [0, 3], yr: [-.3, 1.1], xl: '時間 (s)', yl: '誤差' }); A.line(col(r, 1), C.b, '誤差'); const B = g.plot({ ...pane(g, 1), xr: [0, 3], yr: [-10, 10], xl: '時間 (s)', yl: '控制' }); B.line(col(r, 2), C.o, 'u', 1); let n = 0; for (let i = 1; i < r.length; i++) if (r[i][2] * r[i - 1][2] < 0) n++; u.say(`3 秒內方向切換 ${n} 次，最後誤差 ${f3(r.at(-1)[1])}`); });
});
D('12.143', '蒙地卡羅：隨機換參數試 200 次', '真實機器人每台都有差。讓質量、阻尼、延遲隨機變動，看同一組控制器有幾次失敗。', u => {
  const kp = u.range('Kp', 2, 40, 1, 16), kd = u.range('Kd', 1, 20, .5, 5), v = u.range('參數變動', 0, 60, 1, 30, '%'); let sd = 1; u.btn('重新抽樣', () => sd++); const g = u.cv(320);
  u.draw(() => { const R = rng(sd); let bad = 0, os = [], A = g.plot({ ...wide(g), xr: [0, 5], yr: [-.5, 2.5], xl: '時間 (s)', yl: '步階響應' }); A.hl(1); for (let k = 0; k < 200; k++) { const j = () => 1 + v.v / 100 * (2 * R() - 1), m = j(), b = .5 * j(), n = round(8 * j()), q = Array(n + 1).fill(0), r = sim(5, .01, [0, 0], (x, t, dt) => { q.push(kp.v * (1 - x[0]) - kd.v * x[1]); x[1] += dt * (q.shift() - b * x[1]) / m; x[0] += dt * x[1]; return x[0]; }); const o = max(...r.map(a => a[1])) - 1, ok = isFinite(r.at(-1)[1]) && o < .5 && max(...r.slice(-100).map(a => abs(a[1] - 1))) < .05; if (!ok) bad++; os.push(o); A.clip(() => g.path(r.filter((_, i) => i % 3 === 0).map(a => [A.X(a[0]), A.Y(clamp(a[1], -9, 9))]), ok ? 'rgba(37,125,224,.18)' : 'rgba(208,59,59,.35)', 1)); } os.sort((a, b) => a - b); u.say(`200 次中失敗 ${bad} 次（紅線：超調超過 50% 或沒停穩）；95% 的情況超調小於 ${os[190] > 10 ? '極大' : round(max(0, os[190]) * 100) + '%'}`); });
});
