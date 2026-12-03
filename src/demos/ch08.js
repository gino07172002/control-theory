D('8.16', '奇異點附近：阻尼能避免關節暴衝', '末端沿直線往外走到手臂幾乎伸直。阻尼 λ = 0 時關節速度會爆衝；加一點阻尼就溫和，但末端會落後。', u => {
  const l = u.range('阻尼 λ', 0, 60, 1, 0), g = u.cv(330);
  const run = lam => { let q = ik(60, 60), a = [q[0], q[1]]; const d = [cos(.6), sin(.6)], P0 = fk(...a)[2]; return sim(4, .004, [0], (x, t, dt) => { const tg = [P0[0] + d[0] * min(t, 3) * 45, P0[1] + d[1] * min(t, 3) * 45], P = fk(...a), e = P[2], v = [(tg[0] - e[0]) * 8 + (t < 3 ? d[0] * 45 : 0), (tg[1] - e[1]) * 8 + (t < 3 ? d[1] * 45 : 0)], J = [[-e[1], P[1][1] - e[1]], [e[0], e[0] - P[1][0]]], A = J[0][0] ** 2 + J[0][1] ** 2 + lam * lam, B = J[0][0] * J[1][0] + J[0][1] * J[1][1], D0 = J[1][0] ** 2 + J[1][1] ** 2 + lam * lam, det = A * D0 - B * B, y = det < 1e-3 ? [0, 0] : [(D0 * v[0] - B * v[1]) / det, (A * v[1] - B * v[0]) / det], w = [J[0][0] * y[0] + J[1][0] * y[1], J[0][1] * y[0] + J[1][1] * y[1]]; a[0] += w[0] * dt; a[1] += w[1] * dt; return [max(abs(w[0]), abs(w[1])), hypot(tg[0] - e[0], tg[1] - e[1])]; }); };
  u.draw(() => { const r = run(l.v), A = g.plot({ ...pane(g, 0), xr: [0, 4], yr: [0, 20], xl: '時間 (s)', yl: '最大關節速度 (rad/s)' }); A.line(col(r, 1), C.b, '速度', 1.5); const B = g.plot({ ...pane(g, 1), xr: [0, 4], yr: [0, 60], xl: '時間 (s)', yl: '末端誤差 (mm)' }); B.line(col(r, 2), C.o, '誤差'); u.say(`最大關節速度 ${f1(max(...r.map(a => a[1])))} rad/s。目標最後超出手臂能到的範圍。`); });
});
D('8.18', '速度橢球與力橢球', '轉動三個關節。能動得快的方向，出力就小；能出大力的方向，就動得慢。像腳踏車換檔。', u => {
  const a0 = u.range('底座', -180, 180, 1, 20, '°'), a1 = u.range('肩', -20, 120, 1, 65, '°'), a2 = u.range('肘', -150, 0, 1, -75, '°'), sh = u.select('顯示', ['兩個都看', '只看速度', '只看力'], 0), s = u.scene(400, { yaw: -70, pitch: 18, rx: 2.3, ry: 1.75, at: [.3, 0, 1.2] }), H = .5;
  u.draw(() => {
    const d = PI / 180, b = a0.v * d, P = fk(a1.v * d, a2.v * d).map(p => [p[0] / 100, p[1] / 100]), e = P[2], rv = [cos(b), sin(b), 0], th = [-sin(b), cos(b), 0], up = [0, 0, 1], W = p => [p[0] * rv[0], p[0] * rv[1], H + p[1]];
    // 手臂所在平面內是 2×2，水平側向由底座負責
    const J = [[-e[1], P[1][1] - e[1]], [e[0], e[0] - P[1][0]]], a = J[0][0] ** 2 + J[0][1] ** 2, bb = J[0][0] * J[1][0] + J[0][1] * J[1][1], c = J[1][0] ** 2 + J[1][1] ** 2, t = atan2(2 * bb, a - c) / 2, m = (a + c) / 2, r = hypot((a - c) / 2, bb), sg = [sqrt(m + r), sqrt(max(0, m - r)), abs(e[0])], dir = [add(add([0, 0, 0], rv, cos(t)), up, sin(t)), add(add([0, 0, 0], rv, -sin(t)), up, cos(t)), th], ax = f => dir.map((v, i) => add([0, 0, 0], v, f(sg[i])));
    s.begin(); s.ground(6, .5); s.rod([0, 0, 0], [0, 0, .1], .3, '#8a9199'); s.rod([0, 0, .1], [0, 0, H], .12, '#8a9199'); s.arm(P.map(W), '#6f7b87');
    if (sh.v !== 2) s.ell(W(e), ax(x => max(.015, x * .38)), C.b, .34, 28); if (sh.v !== 1) s.ell(W(e), ax(x => min(.95, .2 / max(.01, x))), C.o, .34, 28); s.end();
    const g = s.g; g.rect(14, 12, 20, 11, C.b); g.txt('速度橢球', 40, 18); g.rect(120, 12, 20, 11, C.o); g.txt('力橢球', 146, 18);
    const k = max(...sg) / max(.001, min(...sg)); u.say(k > 50 ? '接近奇異點：有個方向幾乎動不了，速度橢球扁成一片。' : `速度橢球長短比 ${f1(k)}（越接近 1，各方向越平均）`);
  });
});
D('8.22', '零空間：手不動，手肘可以動', '四個關節只要三個就能決定手的位置，多出來的一個能讓手肘繞圈。拖動橘球移動手，再用滑桿移動手肘，手不會跑。', u => {
  const n = u.range('零空間動作', -1, 1, .02, 0), hz = u.range('手的高度', .3, 1.9, .05, 1), s = u.scene(400, { yaw: -50, pitch: 18, rx: 2, ry: 1.5, at: [.2, 0, 1.05] }), l1 = .9, l2 = .85, S = [0, 0, 1.3]; let q = [.1, .5, .3, 1.5], T = [.95, .25], el = [], first = true; u.btn('停住', () => n.set(0));
  // 關節：肩偏航、肩俯仰、上臂扭轉、肘
  const F = q => { const A = mm(mm(R3.z(q[0]), R3.y(q[1])), R3.x(q[2])), B = mm(A, R3.y(-q[3])), E = add(S, mv(A, [l1, 0, 0])); return { P: [S, E, add(E, mv(B, [l2, 0, 0]))], ax: [[0, 0, 1], mv(R3.z(q[0]), [0, 1, 0]), mv(A, [1, 0, 0]), mv(A, [0, -1, 0])], o: [S, S, S, E] }; };
  s.grab = (x, y) => s.near([...T, hz.v], x, y) && ((x, y) => { const p = s.pick(x, y, hz.v); if (p) T = [p[0], p[1]]; });
  const solve = (A, b) => { const D0 = M => dot3(M[0], cross3(M[1], M[2])), k = D0(A); return [0, 1, 2].map(i => D0(A.map((r, a) => r.map((v, c) => c === i ? b[a] : v))) / k); };
  u.loop(dt => {
    // 目標限制在手臂碰得到的範圍：高度不變，只縮放水平距離
    const dz = hz.v - S[2], hl = hypot(...T) || 1e-6, k = clamp(hl, sqrt(max(.01, .4 ** 2 - dz * dz)), sqrt(1.62 ** 2 - dz * dz)) / hl; T = [T[0] * k, T[1] * k]; const tg = [...T, hz.v]; let f; const N = first ? 400 : 8, h = first ? .005 : dt / N; first = false;
    for (let i = 0; i < N; i++) { f = F(q); const J = f.ax.map((a, j) => cross3(a, add(f.P[2], f.o[j], -1))), A = [0, 1, 2].map(a => [0, 1, 2].map(b => J.reduce((s, c) => s + c[a] * c[b], a === b ? 1e-3 : 0))), pin = v => { const y = solve(A, v); return J.map(c => dot3(c, y)); }; let v = add(tg, f.P[2], -1).map(x => x * 8); const sp = hypot(...v); if (sp > 2.5) v = v.map(x => x * 2.5 / sp); const z0 = [0, 0, n.v * 2.2, 0], Jz = J.reduce((s, c, j) => add(s, c, z0[j]), [0, 0, 0]), main = pin(v), bk = pin(Jz); q = q.map((a, j) => a + (main[j] + z0[j] - bk[j]) * h); }
    f = F(q); if (abs(n.v) > .01) el.push(f.P[1]); else el = []; if (el.length > 400) el.shift();
    s.begin(); s.ground(6, .5); s.rod([0, 0, 0], [0, 0, 1.3], .09, '#8a9199'); s.rod([0, 0, 0], [0, 0, .06], .3, '#8a9199'); if (el.length > 2) s.line(el.filter((_, i) => i % 3 === 0), C.v, .015); s.dash(S, f.P[2], '#9aa1a8', .01, 16); s.arm(f.P, C.b, .07, C.b); s.ball(tg, .11, C.o); s.txt('手肘', add(f.P[1], [0, 0, .16]), { z: 12 }); s.end();
    u.say(`末端誤差 ${f2(hypot(...add(tg, f.P[2], -1)) * 1000)} mm，關節角 ${q.map(a => round(atan2(sin(a), cos(a)) * 180 / PI) + '°').join('、')}`);
  });
});
D('8.45', '四顆馬達怎麼分工', '要求升力、滾轉、俯仰、偏航，換算成四顆馬達的推力。紅色代表該馬達超出 0 到 100%。機身傾斜表示它接下來會往哪邊轉。', u => {
  const T = u.range('升力', 0, 100, 1, 50, '%'), r = u.range('滾轉', -40, 40, 1, 0), p = u.range('俯仰', -40, 40, 1, 0), y = u.range('偏航', -40, 40, 1, 0), s = u.scene(350, { yaw: 215, pitch: 30, rx: 1.75, ry: 1.3, at: [0, 0, .12] }); let sp = [0, 0, 0, 0];
  u.loop(dt => {
    const M = [['前右', 1], ['後左', 1], ['前左', -1], ['後右', -1]], d = PI / 180 * .5; let sat = 0; s.begin(); s.ground(6, .5, [0, 0], -.5);
    s.in(mm(R3.z(y.v * d), mm(R3.y(-p.v * d), R3.x(r.v * d))), [0, 0, 0], () => {
      s.box(.5, .32, .16, '#59636e');
      M.forEach(([nm, dir], i) => { const left = nm.includes('左'), fr = nm.includes('前'), v = T.v + (left ? 1 : -1) * r.v + (fr ? 1 : -1) * p.v + dir * y.v, bad = v < 0 || v > 100, e = [fr ? .72 : -.72, left ? .72 : -.72, 0], k = clamp(v, 0, 100) / 100; sat += bad; sp[i] += dir * dt * 14 * sqrt(k); s.rod([0, 0, 0], e, .04, '#8a9199'); s.rod(add(e, [0, 0, -.06]), add(e, [0, 0, .12]), .07, '#3a3f45'); s.in(R3.z(sp[i]), add(e, [0, 0, .14]), () => s.box(.78, .08, .02, bad ? C.r : '#519ced')); s.in(I3, add(e, [0, 0, .14]), () => s.ring(.4, bad ? '#e9a5a5' : C.pale, .012, 2)); s.arrow(add(e, [0, 0, .16]), add(e, [0, 0, .16 + k * .75]), bad ? C.r : C.o, .026); s.txt(`${nm} ${dir > 0 ? '↺' : '↻'} ${round(v)}%`, add(e, [0, 0, -.1]), { a: 'center', z: 12, dy: 14, b: 1 }); });
      s.arrow([.25, 0, 0], [.72, 0, 0], C.g, .02); s.txt('機頭', [.78, 0, 0], { z: 12, a: 'center' });
    }); s.end();
    u.say(sat ? `有 ${sat} 顆超出範圍：這組命令無法完全做到。` : '可以做到。正滾轉＝左邊加力；正俯仰＝前面加力；正偏航＝↺ 那一對加力。');
  });
});
D('8.48', '不夠用時，先保住什麼', '同一組過大的命令。直接切掉會讓三個姿態命令一起走樣；依優先順序，可先保滾轉俯仰，犧牲偏航與升力。', u => {
  const T = u.range('升力', 10, 100, 1, 80, '%'), r = u.range('滾轉', -50, 50, 1, 35), p = u.range('俯仰', -50, 50, 1, 10), y = u.range('偏航', -50, 50, 1, 30), m = u.select('方式', ['直接切掉', '優先保滾轉俯仰'], 0), g = u.cv(300);
  u.draw(() => { const S = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], want = [T.v, r.v, p.v, y.v]; let a; if (m.v === 0) a = S.map(s => clamp(T.v + s[0] * r.v + s[1] * p.v + s[2] * y.v, 0, 100)); else { const rp = S.map(s => s[0] * r.v + s[1] * p.v), sp = max(...rp) - min(...rp), k = sp > 100 ? 100 / sp : 1; let yk = 1; for (; yk > 0; yk -= .01) { const z = S.map((s, i) => rp[i] * k + s[2] * y.v * yk); if (max(...z) - min(...z) <= 100) break; } const z = S.map((s, i) => rp[i] * k + s[2] * y.v * max(0, yk)), t = clamp(T.v, -min(...z), 100 - max(...z)); a = z.map(v => v + t); } const got = [a.reduce((s, v) => s + v) / 4, ...[0, 1, 2].map(k => a.reduce((s, v, i) => s + v * S[i][k], 0) / 4)], P = g.plot({ ...wide(g), xr: [-.6, 3.6], yr: [-60, 110], yl: '要求（淺）與實際（深）' }); g.rect(P.x - 1, P.y + P.h + 2, P.w + 4, 20, '#fff');['升力', '滾轉', '俯仰', '偏航'].forEach((n, i) => { const z = P.Y(0), w = 30, bar = (x, v, c) => g.rect(x, min(z, P.Y(v)), w, abs(P.Y(v) - z), c); bar(P.X(i) - w - 1, want[i], C.pale); bar(P.X(i) + 1, got[i], C.b); g.txt(n, P.X(i), P.y + P.h + 14, { a: 'center' }); }); u.say('馬達：' + a.map(v => round(v) + '%').join('、') + `。滾轉做到 ${r.v ? round(got[1] / r.v * 100) : 100}%`); });
});
D('8.62', '兩隻腳怎麼分擔體重', '拖動質心。用兩個支撐點撐住重量；重心跑到腳外側時，有一隻腳必須「往下拉」，但地面拉不住，所以會倒。', u => {
  const g = u.cv(330); let x = 0; const fx = u.range('水平推力', -200, 200, 5, 60, ' N'), mu = u.range('摩擦係數', .1, 1, .05, .6), X = v => g.W / 2 + v * 160; u.drag(a => { x = clamp((a - g.W / 2) / 160, -1.3, 1.3); u.change(); }, true);
  u.draw(() => { const m = 500, h = .9, d = .8, M = m * x - fx.v * -h, R = (M / d + m) / 2, L = m - R, rx = fx.v, tot = L + R; g.rect(0, 270, g.W, 4, C.axis); g.path([[X(-d), 270], [X(x), 270 - h * 160], [X(d), 270]], C.ink, 5); g.dot(X(x), 270 - h * 160, 16, C.o); g.arrow(X(x), 270 - h * 160, X(x), 270 - h * 160 + 60, C.mute); if (fx.v) g.arrow(X(x), 126, X(x) + fx.v * .35, 126, C.v); [[-d, L], [d, R]].forEach(([p, f]) => { const c = f < 0 ? C.r : C.b, s = f > 0 ? f / tot : 0; g.arrow(X(p), 270, X(p) - rx * s * .2, 270 - abs(f) * .2, c, 4); g.txt(`${round(f)} N`, X(p), 298, { a: 'center' }); }); const tip = L < 0 || R < 0, slip = abs(rx) > mu.v * tot; u.say(tip ? '有一隻腳需要負的支撐力：會翻倒。' : slip ? '水平力超過摩擦能提供的：會打滑。' : '站得住：兩腳支撐力相加 = 重量 500 N。'); });
});
