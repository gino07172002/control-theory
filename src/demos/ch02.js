// 簡單 3D：旋轉矩陣與投影
const R3 = { x: t => [[1, 0, 0], [0, cos(t), -sin(t)], [0, sin(t), cos(t)]], y: t => [[cos(t), 0, sin(t)], [0, 1, 0], [-sin(t), 0, cos(t)]], z: t => [[cos(t), -sin(t), 0], [sin(t), cos(t), 0], [0, 0, 1]] };
const mm = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0))), mv = (A, v) => A.map(r => r.reduce((s, a, k) => s + a * v[k], 0));
const proj = (v, cx0, cy0, s) => { const a = -.6, b = .42, x = v[0] * cos(a) - v[1] * sin(a), y = v[0] * sin(a) + v[1] * cos(a); return [cx0 + x * s, cy0 - (v[2] * cos(b) + y * sin(b)) * s]; };
function axes3(g, R, x, y, s, names = ['x', 'y', 'z']) { [C.b, C.o, C.g].forEach((c, i) => { const p = proj(mv(R, [0, 1, 2].map(k => k === i ? 1 : 0)), x, y, s); g.arrow(x, y, p[0], p[1], c); g.txt(names[i], p[0] + 6, p[1] - 6, { b: 1 }); }); }
function plane3(g, R, x, y, s) { const P = [[.9, 0, 0], [-.6, .1, 0], [-.6, -.1, 0]], W = [[.15, .7, 0], [-.15, .7, 0], [-.15, -.7, 0], [.15, -.7, 0]], T = [[-.6, 0, 0], [-.45, 0, 0], [-.65, 0, .3]]; for (const [q, c] of [[W, '#9dc8f7'], [P, '#519ced'], [T, '#f47230']]) g.path(q.map(v => proj(mv(R, v), x, y, s)), C.ink, 1.2, null, c, true); }

D('2.8', '三個角度轉出一個姿態，以及「卡住」的瞬間', '先把俯仰調到 90°，再分別動滾轉與偏航：兩個滑桿會讓飛機繞同一條軸轉，這就是萬向鎖。', u => {
  const r = u.range('滾轉', -180, 180, 1, 20, '°'), p = u.range('俯仰', -90, 90, 1, 15, '°'), y = u.range('偏航', -180, 180, 1, 30, '°'); u.btn('俯仰設為 90°', () => p.set(90)); const g = u.cv(320);
  u.draw(() => {
    const d = PI / 180, R = mm(mm(R3.z(y.v * d), R3.y(p.v * d)), R3.x(r.v * d)), x = g.W / 2; axes3(g, [[1, 0, 0], [0, 1, 0], [0, 0, 1]], x, 170, 60); plane3(g, R, x, 160, 140);
    // 兩條控制軸：偏航軸是固定 z，滾轉軸是機身 x
    const roll = mv(R, [1, 0, 0]), al = Math.acos(clamp(abs(roll[2]), 0, 1)) / d; const q = proj(roll, x, 160, 165), z = proj([0, 0, 1], x, 160, 165);
    g.ln(x, 160, q[0], q[1], C.v, 2, [5, 4]); g.txt('滾轉軸', q[0] + 4, q[1], { z: 12 }); g.ln(x, 160, z[0], z[1], C.mute, 2, [5, 4]); g.txt('偏航軸', z[0] + 6, z[1], { z: 12 });
    u.say(`滾轉軸與偏航軸的夾角：${f1(al)}°` + (al < 3 ? '。兩軸重合，少了一個能轉的方向：萬向鎖！' : ''));
  });
});
D('2.12', '兩個姿態之間，走哪條路', '同樣的起點和終點。四元數的 SLERP 走最短弧、轉速固定；直接內插歐拉角可能繞路。', u => {
  const t = u.range('進度', 0, 1, .01, .5), py = u.range('終點俯仰', -80, 80, 1, 70, '°'), yw = u.range('終點偏航', -170, 170, 1, 150, '°'), g = u.cv(330);
  const E = (a, b, c) => mm(mm(R3.z(c), R3.y(b)), R3.x(a));
  const q = M => { const tr = M[0][0] + M[1][1] + M[2][2]; let v; if (tr > 0) { const s = sqrt(tr + 1) * 2; v = [s / 4, (M[2][1] - M[1][2]) / s, (M[0][2] - M[2][0]) / s, (M[1][0] - M[0][1]) / s]; } else { const i = M[0][0] > M[1][1] && M[0][0] > M[2][2] ? 0 : M[1][1] > M[2][2] ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, s = sqrt(1 + M[i][i] - M[j][j] - M[k][k]) * 2; v = [0, 0, 0, 0]; v[0] = (M[k][j] - M[j][k]) / s; v[i + 1] = s / 4; v[j + 1] = (M[j][i] + M[i][j]) / s; v[k + 1] = (M[k][i] + M[i][k]) / s; } return v; };
  const m = ([w, x, y, z]) => [[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]];
  const slerp = (a, b, t) => { let c = a.reduce((s, v, i) => s + v * b[i], 0); if (c < 0) { b = b.map(v => -v); c = -c; } if (c > .9999) { const v = a.map((x, i) => lerp(x, b[i], t)), n = hypot(...v); return v.map(x => x / n); } const o = Math.acos(c); return a.map((v, i) => (sin((1 - t) * o) * v + sin(t * o) * b[i]) / sin(o)); };
  u.draw(() => {
    const d = PI / 180, A = [0, -20 * d, 0], B = [120 * d, py.v * d, yw.v * d], qa = q(E(...A)), qb = q(E(...B)), es = k => E(...A.map((a, i) => lerp(a, B[i], k))), ss = k => m(slerp(qa, qb, k));
    [[g.W * .27, es, '歐拉角內插', C.o], [g.W * .74, ss, '四元數 SLERP', C.b]].forEach(([x, f, name, c]) => {
      let len = 0; const pts = seq(61, i => mv(f(i / 60), [1, 0, 0])); for (let i = 1; i <= 60; i++) { const M = mm(f(i / 60), [0, 1, 2].map(r => [0, 1, 2].map(k => f((i - 1) / 60)[k][r]))); len += Math.acos(clamp((M[0][0] + M[1][1] + M[2][2] - 1) / 2, -1, 1)); }
      g.circ(x, 165, 115, C.grid, 1.5); g.path(pts.map(v => proj(v, x, 165, 115)), c, 3); plane3(g, f(t.v), x, 165, 95); g.txt(`${name}：總共轉了 ${round(len / d)}°`, x, 316, { a: 'center' });
    });
    u.say('彩色線是機頭走過的軌跡。');
  });
});
const L1 = 110, L2 = 90;
const fk = (a, b) => [[0, 0], [L1 * cos(a), L1 * sin(a)], [L1 * cos(a) + L2 * cos(a + b), L1 * sin(a) + L2 * sin(a + b)]];
const ik = (x, y, s = 1) => { const r = hypot(x, y), k = clamp(r, abs(L1 - L2) + .01, L1 + L2 - .01); if (r > 0) { x *= k / r; y *= k / r; } else x = k; const c = clamp((x * x + y * y - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1), b = s * Math.acos(c); return [atan2(y, x) - atan2(L2 * sin(b), L1 + L2 * cos(b)), b, abs(r - k) < .5]; };
const at2 = (pts, ox, oy) => pts.map(p => [ox + p[0], oy - p[1]]);
D('2.19', '正運動學：關節角度決定手在哪裡', '轉動兩個關節，觀察末端位置如何由兩段手臂相加得到。', u => {
  const a = u.range('θ1', -180, 180, 1, 40, '°'), b = u.range('θ2', -180, 180, 1, 50, '°'), g = u.cv(420);
  u.draw(() => {
    const d = PI / 180, P = fk(a.v * d, b.v * d), ox = g.W / 2, oy = 210; g.circ(ox, oy, L1 + L2, C.grid, 1.5); g.circ(ox, oy, L1 - L2, C.grid, 1.5); g.ln(ox - 215, oy, ox + 215, oy, C.grid, 1); g.arm(at2(P, ox, oy));
    g.ln(ox + P[2][0], oy, ox + P[2][0], oy - P[2][1], C.o, 1.5, [4, 4]); g.ln(ox, oy, ox + P[2][0], oy, C.o, 1.5, [4, 4]);
    u.say(`x = l1·cos θ1 + l2·cos(θ1+θ2) = ${f1(P[2][0])}　y = l1·sin θ1 + l2·sin(θ1+θ2) = ${f1(P[2][1])}`);
  });
});
D('2.21', '逆運動學：手要到那裡，關節怎麼轉', '拖動橘色目標。同一個點常有「肘上」「肘下」兩種解；拉到圈外就無解。', u => {
  const g = u.cv(420); let T = [120, 90]; const o = () => [g.W / 2, 210]; u.drag((x, y) => { T = [x - o()[0], o()[1] - y]; u.change(); }, true);
  u.draw(() => {
    const [ox, oy] = o(); g.circ(ox, oy, L1 + L2, C.axis, 1); g.circ(ox, oy, L1 - L2, C.axis, 1);
    const s1 = ik(T[0], T[1], 1), s2 = ik(T[0], T[1], -1); g.arm(at2(fk(s2[0], s2[1]), ox, oy), C.pale); g.arm(at2(fk(s1[0], s1[1]), ox, oy)); g.circ(ox + T[0], oy - T[1], 11, C.o, 3);
    const q = v => round(atan2(sin(v), cos(v)) * 180 / PI) + '°'; u.say(s1[2] ? `深藍解：θ1=${q(s1[0])}, θ2=${q(s1[1])}　淺藍解：θ1=${q(s2[0])}, θ2=${q(s2[1])}` : '目標超出工作空間，只能靠到最近的地方。');
  });
});
D('2.25', '奇異點：手臂伸直時，有個方向動不了', '拖動末端。橢圓表示關節用同樣力氣轉時，末端往各方向能多快。手臂伸直或完全折回，橢圓就扁成一條線。', u => {
  const g = u.cv(420); let q = ik(90, 110); const o = () => [g.W / 2, 220]; u.drag((x, y) => { q = ik(x - o()[0], o()[1] - y); u.change(); }, true);
  u.draw(() => {
    const [ox, oy] = o(), P = fk(q[0], q[1]), e = P[2], J = [[-e[1], -(e[1] - P[1][1])], [e[0], e[0] - P[1][0]]], a = J[0][0] ** 2 + J[0][1] ** 2, b = J[0][0] * J[1][0] + J[0][1] * J[1][1], c = J[1][0] ** 2 + J[1][1] ** 2, t = atan2(2 * b, a - c) / 2, m = (a + c) / 2, r = sqrt(((a - c) / 2) ** 2 + b * b), s1 = sqrt(m + r), s2 = sqrt(max(0, m - r)), w = abs(L1 * L2 * sin(q[1]));
    g.circ(ox, oy, L1 + L2, C.grid, 1.5); g.arm(at2(P, ox, oy)); g.ell(ox + e[0], oy - e[1], s1 * .4, s2 * .4, -t, w < 1800 ? C.r : C.o, 2.5);
    u.say(`可操作度 = ${round(w)}，最慢方向只有最快方向的 ${f1(s2 / s1 * 100)}%` + (w < 1800 ? '（接近奇異點）' : ''));
  });
});
D('2.29', '差速輪：兩個輪子就能轉彎', '改變左右輪速度。一樣快就直走，不一樣就轉彎，相反就原地打轉。', u => {
  const l = u.range('左輪', -1, 1, .05, .5, ' m/s'), r = u.range('右輪', -1, 1, .05, .8, ' m/s'); let s = [0, 0, 0], tr = []; u.btn('重來', () => { s = [0, 0, 0]; tr = []; }); const g = u.cv(340);
  u.loop(dt => {
    const v = (l.v + r.v) / 2, w = (r.v - l.v) / .5; s[2] += w * dt; s[0] += v * cos(s[2]) * dt; s[1] += v * sin(s[2]) * dt; tr.push([s[0], s[1]]); if (tr.length > 900) tr.shift();
    const k = 70, X = g.W / 2, Y = g.H / 2, wr = (a, n) => ((a + n) % (2 * n) + 2 * n) % (2 * n) - n, bx = X / k, by = Y / k; let pv = null; const pts = []; for (const p of tr) { const q = [X + wr(p[0], bx) * k, Y - wr(p[1], by) * k]; if (pv && hypot(q[0] - pv[0], q[1] - pv[1]) > 60) pts.push([NaN, NaN]); pts.push(q); pv = q; } g.path(pts, C.pale, 3);
    const [x, y] = pv, K = g.k; K.save(); K.translate(x, y); K.rotate(-s[2]); g.rect(-18, -14, 36, 28, C.b); g.rect(-9, -20, 18, 6, C.ink); g.rect(-9, 14, 18, 6, C.ink); g.dot(13, 0, 4, C.o); K.restore();
    u.say(`前進速度 v = ${f2(v)} m/s，轉彎速度 ω = ${f2(w)} rad/s` + (abs(w) > .01 ? `，轉彎半徑 ${f2(abs(v / w))} m` : '，直線'));
  });
});
