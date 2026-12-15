D('3.5', '同樣的重量，離軸越遠越難轉', '兩個系統受同樣的力矩。把重物往外移，右邊那個就轉得比較慢。', u => {
  const r = u.range('右邊重物的距離', .3, 1, .05, .8, ' m'), s = u.scene(300, { yaw: -90, pitch: 24, rx: 2.5, ry: 1.1, at: [0, 0, .32] }), g = s.g; let a = [0, 0], w = [0, 0], t = 0; const rs = () => { a = [0, 0]; w = [0, 0]; t = 0; }; u.btn('重新開始', rs); u.onch = rs;
  u.loop(dt => {
    const R = [.3, r.v], I = R.map(q => 2 * 1 * q * q + .05); t += dt; if (t > 8) rs(); s.begin(); s.ground(6, .5);
    R.forEach((q, i) => { w[i] += .4 / I[i] * dt; a[i] += w[i] * dt; const x = i ? 1.2 : -1.2; s.rod([x, 0, 0], [x, 0, .06], .28, '#8a9199', .28, 24); s.rod([x, 0, .06], [x, 0, .75], .045, '#8a9199'); s.in(R3.z(a[i]), [x, 0, .62], () => { s.rod([-q, 0, 0], [q, 0, 0], .03, C.ink); for (const k of [1, -1]) s.ball([k * q, 0, 0], .13, i ? C.o : C.b); }); s.txt(`I = ${f2(I[i])}，轉速 ${f1(w[i])} rad/s`, [x, 0, 1], { a: 'center', dy: -6 }); });
    s.end(); u.say('I = 2mr² + 中心部分（單位 kg·m²）：距離變成 2 倍，重物的轉動慣量變成 4 倍。');
  });
});
D('3.9', '彈簧與阻尼：晃幾下才停', '調整質量、彈簧與阻尼。阻尼比 ζ 小於 1 會來回晃，等於 1 最快且不晃，大於 1 會慢慢爬。', u => {
  const m = u.range('m', .5, 4, .1, 1), k = u.range('k', 5, 80, 1, 30), c = u.range('c', 0, 25, .5, 2), g = u.cv(360); let t = 0, key = '', r; u.onch = () => { t = 0; }; u.btn('重新放手', () => { });
  u.loop(dt => {
    const q = m.v + ',' + k.v + ',' + c.v; if (q !== key) { key = q; r = sim(6, .002, [1, 0], (x, t, dt) => { x[1] += (-k.v * x[0] - c.v * x[1]) / m.v * dt; x[0] += x[1] * dt; return x[0]; }); } const z = c.v / 2 / sqrt(k.v * m.v), w = sqrt(k.v / m.v);
    t += dt; if (t > 7) t = 0; const tt = min(t, 6), x = r[min(r.length - 1, round(tt / .002))][1], A = min(110, g.W * .15), X0 = 24, e0 = X0 + 2 * A + 90, bl = e0 + x * A, p = bl - 40, c0 = X0 + A + 40, c1 = X0 + 3 * A + 60;
    g.rect(X0 - 12, 18, 12, 82, '#ddd'); g.ln(X0, 18, X0, 100, C.ink, 2); g.ln(X0, 82, g.W - 20, 82, C.axis, 1); g.ln(e0 + 25, 22, e0 + 25, 100, C.axis, 1, [4, 4]); g.txt('平衡點', e0 + 29, 14, { z: 11, c: C.mute });
    g.path(seq(17, i => [X0 + (bl - X0) * i / 16, 47 + (i && i < 16 ? (i % 2 ? -7 : 7) : 0)]), C.mute, 2); g.ln(X0, 70, c0, 70, C.mute, 2); g.path([[c1, 62], [c0, 62], [c0, 78], [c1, 78]], C.mute, 2); g.ln(p, 64, p, 76, C.ink, 3); g.ln(p, 70, bl, 70, C.ink, 2);
    g.rect(bl, 35, 50, 46, C.b); g.txt('m', bl + 25, 58, { a: 'center', c: '#fff', b: 1 }); g.txt('彈簧 k', X0 + 8, 30, { z: 11, c: C.mute }); g.txt('阻尼 c', X0 + 8, 94, { z: 11, c: C.mute });
    const P = g.plot({ ...wide(g, 150), xr: [0, 6], yr: [-1, 1], xl: '時間 (s)', yl: '位置' }); P.line(r, C.b, '放手後的位置'); P.vl(tt); P.pt(tt, x, C.o); u.say(`自然頻率 ωn = ${f2(w)} rad/s，阻尼比 ζ = ${f2(z)}：${z < .98 ? '會來回晃' : z < 1.03 ? '臨界阻尼' : '不晃但較慢'}`);
  });
});
D('3.16', '先抵消重力，控制就輕鬆了', '手臂要停在目標角度。沒有重力補償時，只靠 PD 會被重力往下拉；加上補償就能停準。', u => {
  const tg = u.range('目標', -80, 80, 1, 30, '°'), kp = u.range('Kp', 5, 80, 1, 20), gc = u.check('重力補償'), ms = u.range('估計質量 / 實際質量', .5, 1.5, .05, 1), g = u.cv(320); let x = [0, 0];
  u.loop(dt => {
    const T = tg.v * PI / 180, n = 10, h = dt / n; let q; for (let i = 0; i < n; i++) { q = kp.v * (T - x[0]) - 6 * x[1] + (gc.v ? 9.8 * ms.v * cos(x[0]) : 0); x[1] += (q - 9.8 * cos(x[0])) * h; x[0] += x[1] * h; }
    const X = g.W / 2 - 60, Y = 160, L = 130; g.ln(X, Y, X + L * cos(T), Y - L * sin(T), C.o, 3, [6, 5]); g.arm([[X, Y], [X + L * cos(x[0]), Y - L * sin(x[0])]]); g.arrow(X + L * cos(x[0]), Y - L * sin(x[0]), X + L * cos(x[0]), Y - L * sin(x[0]) + 45, C.mute); g.txt('重力', X + L * cos(x[0]) + 8, Y - L * sin(x[0]) + 40, { z: 12 });
    u.say(`目標 ${tg.v}°，實際 ${f1(x[0] * 180 / PI)}°，差 ${f1(tg.v - x[0] * 180 / PI)}°`);
  });
});
D('3.17', '摩擦力不是一個固定數字', '慢速時摩擦最大（靜摩擦），開始動之後先變小，再隨速度變大。這就是低速容易「一頓一頓」的原因。', u => {
  const fs = u.range('最大靜摩擦', 1, 4, .1, 2.5), fc = u.range('動摩擦', .5, 3, .1, 1.5), fv = u.range('黏滯係數', 0, 2, .05, .4), vs = u.range('拉動速度', .05, 1.5, .05, .2, ' m/s'), g = u.cv(320);
  u.draw(() => {
    const F0 = max(fs.v, fc.v), S = v => fc.v + (F0 - fc.v) * exp(-((v / .15) ** 2)) + fv.v * v, A = g.plot({ ...pane(g, 0), xr: [-2, 2], yr: [-5, 5], xl: '速度', yl: '摩擦力' }); A.line(seq(241, i => { const v = -2 + i / 60; return [v, abs(v) < 1e-9 ? NaN : sign(v) * S(abs(v))]; }), C.b, 'Stribeck 曲線');
    // 用彈簧等速拉一個物體
    let x = 0, v = 0; const r = sim(8, .001, [0], (_, t, dt) => { const f = 12 * (vs.v * t - x); if (abs(v) < 1e-3 && abs(f) <= F0) v = 0; else { const s = v !== 0 ? sign(v) : sign(f); const nv = v + (f - s * S(abs(v))) * dt; v = v !== 0 && sign(nv) !== sign(v) ? 0 : nv; } x += v * dt; return v; });
    const B = g.plot({ ...pane(g, 1), xr: [0, 8], yr: [0, 3], xl: '時間 (s)', yl: '物體速度' }); B.line(r, C.o, '實際'); B.hl(vs.v, '拉動速度');
    u.say(r.slice(4000).some(a => a[1] < .001) ? '低速黏滑：停一下、衝一下。' : '平順移動。');
  });
});
D('3.18', '減速比：太小沒力，太大自己拖自己', '馬達力矩固定。減速比 N 讓力矩變 N 倍，但馬達轉子的慣量在關節端會變成 N² 倍，所以有個最佳點。', u => {
  const jm = u.range('轉子慣量', .5, 5, .1, 1, '×10⁻⁴'), jl = u.range('負載慣量', .1, 4, .1, 1), n = u.range('減速比 N', 1, 300, 1, 50), g = u.cv(300);
  u.draw(() => {
    const A = N => N * .5 / (jl.v + N * N * jm.v * 1e-4), b = sqrt(jl.v / (jm.v * 1e-4)), y = A(b) * 1.15, P = g.plot({ ...wide(g), xr: [1, 300], yr: [0, y], xl: '減速比 N', yl: '關節最大加速度' }); P.fn(A, C.b, '加速度'); if (b < 300) P.vl(b, '最佳 N'); P.pt(n.v, A(n.v), C.o, 6);
    u.say(`N = ${n.v}：加速度 ${f1(A(n.v))} rad/s²，反射慣量 N²Jm = ${f2(n.v ** 2 * jm.v * 1e-4)}。最佳 N ≈ ${round(b)}`);
  });
});
// 3.19：彈性傳動與背隙。控制器只看馬達端編碼器。
function twoMass(k, gapDeg) {
  const Jm = .01, JL = .05, bL = .003, Fc = .03, Kp = 300, Kd = 6, dt = 5e-5, gap = gapDeg * PI / 180;
  const s = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), ref = t => s(t / .25) - s((t - 1.5) / .25);
  let tm = 0, wm = 0, tl = 0, wl = 0, sm = 0, sl = 0; const out = [], tol = .5 * PI / 180;
  for (let i = 0; i <= 3 / dt; i++) {
    const t = i * dt, r = ref(t), tau = clamp(Kp * (r - tm) - Kd * wm, -5, 5), d = tm - tl, h = gap / 2;
    const df = d > h ? d - h : d < -h ? d + h : 0, ts = df ? k * df + .02 * (wm - wl) : 0;
    const fr = abs(wl) > 1e-4 ? Fc * sign(wl) : clamp(ts, -Fc, Fc);
    wm += (tau - ts) / Jm * dt; tm += wm * dt; wl += (ts - fr - bL * wl) / JL * dt; tl += wl * dt;
    if (abs(wl) < 1e-4 && abs(ts) <= Fc) wl = 0;
    if (t < 1.5) { if (abs(tm - 1) > tol) sm = t; if (abs(tl - 1) > tol) sl = t; }
    if (i % 200 === 0) out.push([t, tm * 180 / PI, tl * 180 / PI, r * 180 / PI]);
  }
  return { out, sm, sl, endL: tl * 180 / PI, endM: tm * 180 / PI };
}
D('3.19', '彈性傳動與背隙：馬達到了，手臂還沒到', '馬達透過一段有彈性、有間隙的減速機帶動手臂，控制器只看馬達端的編碼器。先轉到 57.3°（1 rad），1.5 秒時轉回 0。', u => {
  const K = u.range('傳動剛性', 10, 500, 10, 100, ' N·m/rad'), G = u.range('背隙', 0, 3, .5, 0, '°'), g = u.cv(320); let memo = {};
  u.draw(() => {
    const key = K.v + '/' + G.v, r = memo[key] ??= twoMass(K.v, G.v);
    const P = g.plot({ ...wide(g, 30), xr: [0, 3], yr: [-15, 80], xl: '時間 (s)', yl: '角度 (°)' });
    P.line(r.out.map(p => [p[0], p[3]]), C.axis, '命令', 1.5, [5, 4]); P.line(r.out.map(p => [p[0], p[1]]), C.b, '馬達端', 2); P.line(r.out.map(p => [p[0], p[2]]), C.o, '手臂（負載端）', 2.5);
    const tm = r.sm < 1.49 ? `${f2(r.sm)} 秒` : '1.5 秒內沒有', tl = r.sl < 1.49 ? `${f2(r.sl)} 秒` : '1.5 秒內沒有';
    u.say(`到位（之後誤差都小於 0.5°）：馬達 ${tm}，手臂 ${tl}；轉回 0 之後，手臂停在 ${f2(abs(r.endL) < .005 ? 0 : r.endL)}°，馬達停在 ${f2(abs(r.endM) < .005 ? 0 : r.endM)}°`);
  });
});
D('3.31', '兩顆螺旋槳怎麼讓飛機往旁邊飛', '無人機只能往「機身上方」推。想往右，得先右傾，讓推力分一部分去橫向。', u => {
  const L = u.range('左推力', 0, 10, .1, 4.9, ' N'), R = u.range('右推力', 0, 10, .1, 4.9, ' N'), au = u.check('自動穩住姿態', true), td = u.range('想要的傾角', -30, 30, 1, 0, '°'); let s; const rs = () => s = [0, 0, 0, 0, 0, 0]; rs(); u.btn('回到中央', rs); const g = u.cv(340);
  u.loop(dt => {
    let l = L.v, r = R.v; if (au.v) { const m = 1.2 * (td.v * PI / 180 - s[2]) - .5 * s[5], T = 9.8 / max(.5, cos(s[2])) - 1.2 * s[4] - s[1]; l = clamp(T / 2 + m * 2, 0, 10); r = clamp(T / 2 - m * 2, 0, 10); }
    const F = l + r; s[5] += (l - r) * .2 / .1 * dt; s[3] += (F * sin(s[2]) - .4 * s[3]) * dt; s[4] += (F * cos(s[2]) - 9.8) * dt; s[0] += s[3] * dt; s[1] += s[4] * dt; s[2] += s[5] * dt;
    if (abs(s[0]) > 5 || abs(s[1]) > 3) { const keep = s[2]; rs(); if (au.v) s[2] = keep; }
    const x = g.W / 2 + s[0] * g.W / 11, y = 175 - s[1] * 50, c = cos(s[2]), q = sin(s[2]), p = (a, b) => [x + a * c + b * q, y + a * q - b * c]; g.ln(...p(-60, 0), ...p(60, 0), C.ink, 6); for (const [a, f] of [[-60, l], [60, r]]) { g.ln(...p(a - 22, 8), ...p(a + 22, 8), C.b, 4); g.arrow(...p(a, 10), ...p(a, 10 + f * 9), C.o); } g.arrow(x, y, x, y + 70, C.mute); g.txt('重力', x + 6, y + 66, { z: 12 });
    u.say(`總推力 ${f1(F)} N，傾角 ${f1(s[2] * 180 / PI)}°，水平分力 ${f2(F * sin(s[2]))} N，垂直分力 ${f2(F * cos(s[2]))} N（重力 9.8 N）`);
  });
});
