// 小飛機：機頭朝 x、左翼朝 y、尾翼朝 z
function plane3(s, k) {
  const b = '#519ced', w = '#9dc8f7'; s.rod([-.75 * k, 0, 0], [-.2 * k, 0, 0], .04 * k, b, .13 * k); s.rod([-.2 * k, 0, 0], [.5 * k, 0, 0], .13 * k, b, .12 * k); s.rod([.5 * k, 0, 0], [.85 * k, 0, 0], .12 * k, C.o, 0);
  s.box(.3 * k, 1.7 * k, .035 * k, w, [.1 * k, 0, 0]); s.box(.16 * k, .6 * k, .03 * k, w, [-.66 * k, 0, 0]); s.box(.2 * k, .03 * k, .32 * k, C.o, [-.66 * k, 0, .17 * k]);
}

D('2.8', '三個角度轉出一個姿態，以及「卡住」的瞬間', '先把俯仰調到 90°，再分別動滾轉與偏航：兩個滑桿會讓飛機繞同一條軸轉，這就是萬向鎖。', u => {
  const r = u.range('滾轉', -180, 180, 1, 20, '°'), p = u.range('俯仰', -90, 90, 1, 15, '°'), y = u.range('偏航', -180, 180, 1, 30, '°'); u.btn('俯仰設為 90°', () => p.set(90)); const s = u.scene(380, { yaw: -50, pitch: 22, rx: 1.75, ry: 1.75 });
  u.draw(() => {
    const d = PI / 180, Z = R3.z(y.v * d), ZY = mm(Z, R3.y(p.v * d)), R = mm(ZY, R3.x(r.v * d)), O = [0, 0, 0]; s.begin();
    // 外環跟著偏航轉，中環再加俯仰，飛機最後加滾轉
    s.in(Z, O, () => { s.ring(1.4, '#b9bec4', .028, 0); for (const k of [1, -1]) s.rod([0, 1.16 * k, 0], [0, 1.4 * k, 0], .03, C.g); s.txt('俯仰軸', [0, 1.46, 0], { z: 12 }); });
    s.in(ZY, O, () => s.ring(1.16, '#b7dccf', .028, 2));
    s.in(R, O, () => { plane3(s, .95); s.dash([-1.16, 0, 0], [-.7, 0, 0], C.v, .022, 5); s.dash([.8, 0, 0], [1.16, 0, 0], C.v, .022, 5); s.txt('滾轉軸', [1.22, 0, 0], { z: 12 }); });
    s.dash([0, 0, -1.6], [0, 0, 1.55], C.o, .02, 18); s.txt('偏航軸', [0, 0, 1.55], { z: 12, dx: 8 }); s.end();
    const roll = mv(R, [1, 0, 0]), al = Math.acos(clamp(abs(roll[2]), 0, 1)) / d;
    u.say(`滾轉軸與偏航軸的夾角：${f1(al)}°` + (al < 3 ? '。兩軸重合，少了一個能轉的方向：萬向鎖！' : ''));
  });
});
D('2.12', '兩個姿態之間，走哪條路', '同樣的起點和終點。四元數的 SLERP 走最短弧、轉速固定；直接內插歐拉角可能繞路。', u => {
  const t = u.range('進度', 0, 1, .01, .5), py = u.range('終點俯仰', -80, 80, 1, 70, '°'), yw = u.range('終點偏航', -170, 170, 1, 150, '°'), s = u.scene(340, { yaw: -50, pitch: 22, rx: 1.3, ry: 1.3 }), g = s.g;
  const E = (a, b, c) => mm(mm(R3.z(c), R3.y(b)), R3.x(a));
  const q = M => { const tr = M[0][0] + M[1][1] + M[2][2]; let v; if (tr > 0) { const s = sqrt(tr + 1) * 2; v = [s / 4, (M[2][1] - M[1][2]) / s, (M[0][2] - M[2][0]) / s, (M[1][0] - M[0][1]) / s]; } else { const i = M[0][0] > M[1][1] && M[0][0] > M[2][2] ? 0 : M[1][1] > M[2][2] ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, s = sqrt(1 + M[i][i] - M[j][j] - M[k][k]) * 2; v = [0, 0, 0, 0]; v[0] = (M[k][j] - M[j][k]) / s; v[i + 1] = s / 4; v[j + 1] = (M[j][i] + M[i][j]) / s; v[k + 1] = (M[k][i] + M[i][k]) / s; } return v; };
  const m = ([w, x, y, z]) => [[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]];
  const slerp = (a, b, t) => { let c = a.reduce((s, v, i) => s + v * b[i], 0); if (c < 0) { b = b.map(v => -v); c = -c; } if (c > .9999) { const v = a.map((x, i) => lerp(x, b[i], t)), n = hypot(...v); return v.map(x => x / n); } const o = Math.acos(c); return a.map((v, i) => (sin((1 - t) * o) * v + sin(t * o) * b[i]) / sin(o)); };
  u.draw(() => {
    const d = PI / 180, A = [0, -20 * d, 0], B = [120 * d, py.v * d, yw.v * d], qa = q(E(...A)), qb = q(E(...B)), es = k => E(...A.map((a, i) => lerp(a, B[i], k))), ss = k => m(slerp(qa, qb, k));
    [[0, es, '歐拉角內插', C.o], [g.W / 2, ss, '四元數 SLERP', C.b]].forEach(([x, f, name, c]) => {
      let len = 0; const pts = seq(61, i => mv(f(i / 60), [1.08, 0, 0])); for (let i = 1; i <= 60; i++) { const M = mm(f(i / 60), [0, 1, 2].map(r => [0, 1, 2].map(k => f((i - 1) / 60)[k][r]))); len += Math.acos(clamp((M[0][0] + M[1][1] + M[2][2] - 1) / 2, -1, 1)); }
      s.begin([x, 0, g.W / 2, 305]); s.ball([0, 0, 0], 1.08, '#8fa3b5', .13, 48); s.line(pts, c, .025); s.ball(pts[0], .06, C.ink); s.ball(pts[60], .06, C.ink); s.in(f(t.v), [0, 0, 0], () => plane3(s, .88)); s.end(); g.txt(`${name}：總共轉了 ${round(len / d)}°`, x + g.W / 4, 322, { a: 'center' });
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
D('2.21', '逆運動學：手要到那裡，關節怎麼轉', '拖動橘球在水平方向移動，用滑桿改高度。同一個點常有「肘上」「肘下」兩種解；拉太遠就無解。', u => {
  const hz = u.range('目標高度', .1, 2.6, .05, .9), s = u.scene(400, { yaw: -60, pitch: 18, rx: 2.3, ry: 1.85, at: [0, 0, 1] }); let T = [1.1, .5]; const H = .8;
  s.grab = (x, y) => s.near([...T, hz.v], x, y) && ((x, y) => { const p = s.pick(x, y, hz.v); if (p) T = [clamp(p[0], -2.6, 2.6), clamp(p[1], -2.6, 2.6)]; });
  u.draw(() => {
    const base = atan2(T[1], T[0]), rr = hypot(...T) * 100, zz = (hz.v - H) * 100, s1 = ik(rr, zz, -1), s2 = ik(rr, zz, 1), P = q => fk(q[0], q[1]).map(p => [p[0] / 100 * cos(base), p[0] / 100 * sin(base), H + p[1] / 100]), A = P(s1), B = P(s2);
    s.begin(); s.ground(6, .5); s.rod([0, 0, 0], [0, 0, .12], .3, '#8a9199'); s.rod([0, 0, .12], [0, 0, H], .12, '#8a9199'); s.dash([...T, 0], [...T, hz.v], C.o, .012, 14);
    s.arm(B, C.pale, .06, C.pale); s.arm(A, C.b, .07, C.b); s.ball([...T, hz.v], .11, s1[2] ? C.o : C.r); s.end();
    const q = v => round(atan2(sin(v), cos(v)) * 180 / PI) + '°', hit = [A, B].map(a => a[1][2] < .06 || a[2][2] < .06), un = hit[0] && hit[1] ? '。兩組都會碰到地面' : hit[0] ? '。深藍會碰到地面' : hit[1] ? '。淺藍會碰到地面' : '';
    u.say(s1[2] ? `底座 ${q(base)}　深藍解：θ1=${q(s1[0])}, θ2=${q(s1[1])}　淺藍解：θ1=${q(s2[0])}, θ2=${q(s2[1])}${un}` : '目標超出工作空間，只能靠到最近的地方。');
  });
});
D('2.25', '奇異點：手臂伸直時，有個方向動不了', '拖動末端。橢圓表示關節用同樣力氣轉時，末端往各方向能多快。手臂伸直或完全折回，橢圓就扁成一條線。', u => {
  const g = u.cv(420); let q = ik(90, 110); const o = () => [g.W / 2, 220]; u.drag((x, y) => { q = ik(x - o()[0], o()[1] - y); u.change(); }, true);
  u.draw(() => {
    const [ox, oy] = o(), P = fk(q[0], q[1]), e = P[2], J = [[-e[1], -(e[1] - P[1][1])], [e[0], e[0] - P[1][0]]], a = J[0][0] ** 2 + J[0][1] ** 2, b = J[0][0] * J[1][0] + J[0][1] * J[1][1], c = J[1][0] ** 2 + J[1][1] ** 2, t = atan2(2 * b, a - c) / 2, m = (a + c) / 2, r = sqrt(((a - c) / 2) ** 2 + b * b), s1 = sqrt(m + r), s2 = sqrt(max(0, m - r)), w = abs(L1 * L2 * sin(q[1])), near = s2 / s1 < .1;
    g.circ(ox, oy, L1 + L2, C.grid, 1.5); g.arm(at2(P, ox, oy)); g.ell(ox + e[0], oy - e[1], s1 * .4, s2 * .4, -t, near ? C.r : C.o, 2.5);
    u.say(`可操作度 = ${round(w)}，最慢方向只有最快方向的 ${f1(s2 / s1 * 100)}%` + (near ? '（接近奇異點）' : ''));
  });
});
D('2.29', '差速輪：兩個輪子就能轉彎', '改變左右輪速度。一樣快就直走，不一樣就轉彎，相反就原地打轉。', u => {
  const l = u.range('左輪', -1, 1, .05, .5, ' m/s'), r = u.range('右輪', -1, 1, .05, .8, ' m/s'); let p = [0, 0, 0], tr = [], wh = [0, 0]; u.btn('重來', () => { p = [0, 0, 0]; tr = []; }); const s = u.scene(360, { yaw: -120, pitch: 35, rx: 1.9, ry: 1.1, at: [0, 0, .1] });
  u.loop(dt => {
    const v = (l.v + r.v) / 2, w = (r.v - l.v) / .5; p[2] += w * dt; p[0] += v * cos(p[2]) * dt; p[1] += v * sin(p[2]) * dt; tr.push([p[0], p[1]]); if (tr.length > 900) tr.shift(); wh[0] += l.v * dt / .12; wh[1] += r.v * dt / .12;
    s.begin(null, [p[0], p[1], .1]); s.ground(10, .5, p); s.strip(tr, .025, C.pale, .003);
    s.in(R3.z(p[2]), [p[0], p[1], 0], () => { s.box(.6, .42, .16, C.b, [0, 0, .17]); s.box(.1, .3, .05, C.o, [.26, 0, .27]); s.ball([.22, 0, .05], .05, C.ink); [.25, -.25].forEach((y, i) => { s.rod([0, y - .035, .12], [0, y + .035, .12], .12, '#3a3f45', .12, 20); const a = wh[i], o = y + (y > 0 ? .037 : -.037), k = i ? r.v : l.v; s.rod([0, o, .12], [.1 * sin(a), o, .12 + .1 * cos(a)], .015, '#ffffff', .015, 6); s.arrow([0, y * 1.55, .12], [k * .7, y * 1.55, .12], C.g, .016); }); }); s.end();
    u.say(`前進速度 v = ${f2(v)} m/s，轉彎速度 ω = ${f2(w)} rad/s` + (abs(w) > .01 ? `，轉彎半徑 ${f2(abs(v / w))} m` : '，直線'));
  });
});
