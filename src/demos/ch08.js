D('8.11', '同一個目標，兩種走法', '藍：偽逆，末端走直線。橘：Jacobian 轉置，不用解反矩陣，但路線會彎，有些方向走得很慢。兩者用同樣的增益。點一下圖換目標；線上的點每 0.25 秒一個。', u => {
  const g = u.cv(360), L1 = 1, L2 = .8, q0 = [.3, 1.6]; let T = [1.4, .9];
  const O = () => { const s = min((g.W - 30) / 3.8, (g.H - 60) / 1.9); return [g.W / 2, g.H - 36, s]; };
  u.drag((x, y) => { const [ox, oy, s] = O(); let p = [(x - ox) / s, max(0, (oy - y) / s)]; const r = hypot(...p) || 1; p = p.map(v => v * clamp(r, .3, 1.75) / r); T = p; u.change(); }, true);
  u.draw(() => {
    const [ox, oy, s] = O(), X = p => [ox + p[0] * s, oy - p[1] * s];
    const fk = q => [L1 * cos(q[0]) + L2 * cos(q[0] + q[1]), L1 * sin(q[0]) + L2 * sin(q[0] + q[1])];
    const run = tr => {
      let q = [...q0], p = fk(q), len = 0, t1 = 0; const pts = [p], dots = [], dt = .002, k = 4;
      for (let i = 1; i <= 3000; i++) {
        const e = [T[0] - p[0], T[1] - p[1]], s1 = sin(q[0]), c1 = cos(q[0]), s12 = sin(q[0] + q[1]), c12 = cos(q[0] + q[1]), a = -L1 * s1 - L2 * s12, b = -L2 * s12, c = L1 * c1 + L2 * c12, d = L2 * c12; let dq;
        if (tr) dq = [k * (a * e[0] + c * e[1]), k * (b * e[0] + d * e[1])];
        else { const A = a * a + b * b + 1e-4, B = a * c + b * d, D = c * c + d * d + 1e-4, det = A * D - B * B, y0 = k * (D * e[0] - B * e[1]) / det, y1 = k * (A * e[1] - B * e[0]) / det; dq = [a * y0 + c * y1, b * y0 + d * y1]; }
        q = [q[0] + dq[0] * dt, q[1] + dq[1] * dt]; const n = fk(q); len += hypot(n[0] - p[0], n[1] - p[1]); p = n;
        if (i % 5 === 0) pts.push(p); if (i % 125 === 0) dots.push(p); if (!t1 && hypot(T[0] - p[0], T[1] - p[1]) < .001) t1 = i * dt;
      }
      return { q, p, pts, dots, len, t1, err: hypot(T[0] - p[0], T[1] - p[1]) };
    };
    const P = run(false), J = run(true), arm = q => [[0, 0], [L1 * cos(q[0]), L1 * sin(q[0])], fk(q)].map(X);
    g.ln(ox - 1.9 * s, oy, ox + 1.9 * s, oy, C.axis, 1); g.circ(ox, oy, 1.8 * s, C.grid, 1);
    g.path(arm(q0), C.pale, 6); g.path(arm(J.q), C.o, 4); g.path(arm(P.q), C.b, 4);
    g.path(J.pts.map(X), C.o, 2.5); g.path(P.pts.map(X), C.b, 2.5);
    J.dots.forEach(p => g.dot(...X(p), 3.5, C.o, false)); P.dots.forEach(p => g.dot(...X(p), 3.5, C.b, false));
    g.dot(...X(fk(q0)), 5, C.ink); g.circ(...X(T), 9, C.r, 2.5); g.dot(ox, oy, 6, C.ink);
    g.txt('起點', X(fk(q0))[0] + 8, X(fk(q0))[1] - 10, { z: 12, c: C.mute }); g.txt('藍：偽逆　橘：轉置', 8, 14, { z: 12, c: C.mute });
    const d = hypot(T[0] - fk(q0)[0], T[1] - fk(q0)[1]), w = o => `路線 ${f2(o.len)} m，` + (o.t1 ? `${f1(o.t1)} 秒到 1 mm 內` : `6 秒內還沒到（還差 ${round(o.err * 1000)} mm）`);
    u.say(`直線距離 ${f2(d)} m。偽逆：${w(P)}。轉置：${w(J)}。`);
  });
});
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
D('8.36', '兩件事做不到時，誰讓誰', '三節手臂要同時做到「手碰到紅圈」和「最後一節保持水平」。紅圈在灰色圈裡，兩件都做得到；跑到圈外，就得選一件讓步。優先的那件一定做到，另一件只用剩下的自由度盡量做。拖動紅圈試試。', u => {
  const M = u.select('優先順序', ['手的位置優先', '保持水平優先', '不分優先（一起算）'], 0), g = u.cv(360), L = [1, .8, .4]; let T = [.4, 2];
  const O = () => { const s = min((g.W - 30) / 4.5, (g.H - 50) / 2.25); return [g.W / 2, g.H - 30, s]; };
  u.drag((x, y) => { const [ox, oy, s] = O(); let p = [(x - ox) / s, max(0, (oy - y) / s)]; const r = hypot(...p) || 1; T = p.map(v => v * clamp(r, .3, 2.15) / r); u.change(); }, true);
  u.draw(() => {
    const [ox, oy, s] = O(), X = p => [ox + p[0] * s, oy - p[1] * s];
    const fk = q => { let x = 0, y = 0, a = 0; const P = [[0, 0]]; for (let i = 0; i < 3; i++) { a += q[i]; x += L[i] * cos(a); y += L[i] * sin(a); P.push([x, y]); } return { P, a }; };
    const jac = q => { const J = [[0, 0, 0], [0, 0, 0], [1, 1, 1]]; for (let j = 0; j < 3; j++) { let a = 0; for (let i = 0; i < 3; i++) { a += q[i]; if (i >= j) { J[0][j] -= L[i] * sin(a); J[1][j] += L[i] * cos(a); } } } return J; };
    const inv = A => { const n = A.length; if (n === 1) return [[1 / A[0][0]]]; if (n === 2) { const d = A[0][0] * A[1][1] - A[0][1] * A[1][0]; return [[A[1][1] / d, -A[0][1] / d], [-A[1][0] / d, A[0][0] / d]]; } const W = A.map((r, i) => [...r, ...[0, 1, 2].map(j => +(i === j))]); for (let c = 0; c < 3; c++) { let p = c; for (let r = c + 1; r < 3; r++) if (abs(W[r][c]) > abs(W[p][c])) p = r; [W[c], W[p]] = [W[p], W[c]]; const v = W[c][c]; W[c] = W[c].map(x => x / v); for (let r = 0; r < 3; r++) if (r !== c) { const f = W[r][c]; W[r] = W[r].map((x, k) => x - f * W[c][k]); } } return W.map(r => r.slice(3)); };
    // 阻尼偽逆：J^T (J J^T + λI)^-1
    const pinv = (J, lam) => { const A = J.map(r => J.map(t => r.reduce((z, v, k) => z + v * t[k], 0))); A.forEach((r, i) => r[i] += lam); const Ai = inv(A); return [0, 1, 2].map(k => J.map((_, c) => J.reduce((z, r, i) => z + r[k] * Ai[i][c], 0))); };
    const mulv = (A, v) => A.map(r => r.reduce((z, x, k) => z + x * v[k], 0));
    // 主任務的偽逆幾乎不加阻尼，N 才是真正的投影；次任務加阻尼，衝突時（J2N 趨近 0）才不會暴衝
    const pri = (J1, v1, J2, v2) => { const P1 = pinv(J1, 1e-8), d1 = mulv(P1, v1), N = [0, 1, 2].map(r => [0, 1, 2].map(c => +(r === c) - J1.reduce((z, row, m) => z + P1[r][m] * row[c], 0))), J2N = J2.map(r => [0, 1, 2].map(c => r.reduce((z, x, k) => z + x * N[k][c], 0))), r2 = v2.map((v, m) => v - J2[m].reduce((z, x, c) => z + x * d1[c], 0)), d2 = mulv(pinv(J2N, .05), r2); return d1.map((v, c) => v + N[c].reduce((z, x, m) => z + x * d2[m], 0)); };
    let q = [1.2, -.6, -.6];
    for (let i = 0; i < 1500; i++) {
      const f = fk(q), J = jac(q), h = f.P[3], eP = [3 * (T[0] - h[0]), 3 * (T[1] - h[1])], eA = [-3 * atan2(sin(f.a), cos(f.a))], JP = [J[0], J[1]], JA = [J[2]];
      const dq = M.v === 0 ? pri(JP, eP, JA, eA) : M.v === 1 ? pri(JA, eA, JP, eP) : mulv(pinv(J, 1e-3), [...eP, ...eA]);
      q = q.map((v, c) => v + dq[c] * .01);
    }
    const f = fk(q), err = hypot(T[0] - f.P[3][0], T[1] - f.P[3][1]) * 1000, tilt = atan2(sin(f.a), cos(f.a)) * 180 / PI, ok = hypot(T[0] - .4, T[1]) <= 1.8;
    g.ln(ox - 2.25 * s, oy, ox + 2.25 * s, oy, C.axis, 1); g.circ(ox + .4 * s, oy, 1.8 * s, C.grid, 1.5, 'rgba(0,0,0,.035)'); g.circ(ox, oy, 2.2 * s, C.grid, 1);
    const H = X(f.P[3]); g.ln(H[0] - 40, H[1], H[0] + 40, H[1], C.axis, 1, [4, 4]);
    g.arm(f.P.map(X), C.b); g.circ(...X(T), 9, C.r, 2.5);
    g.txt('灰圈：兩件都做得到', 8, 14, { z: 12, c: C.mute }); g.txt('外圈：手最遠到這裡', 8, 32, { z: 12, c: C.mute });
    u.say(`手離紅圈 ${round(err)} mm；最後一節傾斜 ${f1(abs(tilt) < .05 ? 0 : tilt)}°。` + (ok ? '紅圈在灰圈裡，兩件都做得到。' : ''));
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
