D('7.10', '梯形速度：加速、等速、煞車', '距離太短時還沒到最高速就得煞車，梯形會變成三角形。', u => {
  const L = u.range('距離', .5, 10, .1, 6, ' m'), V = u.range('最高速度', .5, 4, .1, 2, ' m/s'), A0 = u.range('加速度', .5, 6, .1, 2, ' m/s²'), g = u.cv(380); let p = 0; u.onch = () => { p = 0; };
  u.loop(dt => { const v = min(V.v, sqrt(L.v * A0.v)), ta = v / A0.v, T = L.v / v + ta, f = t => t < 0 || t > T ? 0 : t < ta ? A0.v * t : t < T - ta ? v : A0.v * (T - t), s = t => t < ta ? A0.v * t * t / 2 : t < T - ta ? v * (t - ta / 2) : t < T ? L.v - A0.v * (T - t) ** 2 / 2 : L.v, e = T * 1.1; p += dt; if (p > T + 1) p = 0; const tt = min(p, T), k = (g.W - 70) / 10.5, X = x => 40 + x * k, cp = X(s(tt));
    g.ln(X(0), 74, X(10.5), 74, C.axis, 2); for (let i = 0; i <= 10; i += 2) g.txt(i + ' m', X(i), 88, { a: 'center', z: 11, c: C.mute }); g.ln(X(L.v), 18, X(L.v), 74, C.g, 2); g.path([[X(L.v), 18], [X(L.v) + 16, 24], [X(L.v), 30]], null, 0, null, C.g, true); g.rect(cp - 36, 46, 36, 20, C.b); g.dot(cp - 28, 70, 4, C.ink, false); g.dot(cp - 8, 70, 4, C.ink, false); g.txt(f2(f(tt)) + ' m/s', cp - 18, 36, { a: 'center', z: 12 });
    const A = g.plot({ ...pane(g, 0, 2, { y: 120 }), xr: [0, e], yr: [0, 4.2], xl: '時間 (s)', yl: '速度' }); A.hl(V.v, '上限'); A.fn(f, C.b, '速度'); A.vl(tt); A.pt(tt, f(tt), C.b); const B = g.plot({ ...pane(g, 1, 2, { y: 120 }), xr: [0, e], yr: [0, 10.5], xl: '時間 (s)', yl: '位置' }); B.fn(s, C.o, '位置'); B.vl(tt); B.pt(tt, s(tt), C.o); u.say(`總時間 ${f2(T)} s，${v < V.v - 1e-9 ? '三角形：最高只到 ' + f2(v) + ' m/s' : '梯形：等速 ' + f2(T - 2 * ta) + ' s'}`); });
});
D('7.12', 'S 曲線：讓加速度慢慢變，比較不會震', '右圖是末端裝了一支軟桿的晃動。加加速度（Jerk）上限越小，越平順但越慢。', u => {
  const J = u.range('Jerk 上限', 4, 200, 1, 40, ' m/s³'), g = u.cv(430); let p = 0, key, r; u.onch = () => { p = 0; };
  u.loop(dt => { const am = 4, vm = 2, ta = vm / am, tj = min(am / J.v, 2), Lc = 2, e = 4; if (J.v !== key) { key = J.v; const f = t => t < 0 ? 0 : t < ta ? am : t < Lc / vm ? 0 : t < Lc / vm + ta ? -am : 0, n = max(1, round(tj / .002)), q = []; let sm = 0; r = sim(e, .002, [0, 0, 0, 0], (x, t, dt) => { const a = f(t); q.push(a); sm += a; if (q.length > n) sm -= q.shift(); const s = sm / n; x[1] += dt * (-s - 900 * x[0] - 1.2 * x[1]); x[0] += dt * x[1]; x[3] += s * dt; x[2] += x[3] * dt; return [s, x[0] * 1000, x[2]]; }); }
    p += dt; if (p > e + .8) p = 0; const tt = min(p, e), o = r[min(r.length - 1, round(tt / .002))], X = x => 60 + x * (g.W - 120) / Lc, cp = X(o[3]), dx = o[2] * 4;
    g.ln(X(0) - 30, 102, X(Lc) + 30, 102, C.axis, 2); g.txt('起點', X(0), 116, { a: 'center', z: 11, c: C.mute }); g.txt('終點', X(Lc), 116, { a: 'center', z: 11, c: C.mute }); g.path(seq(11, i => [cp + dx * (i / 10) ** 2, 76 - 60 * i / 10]), C.ink, 3); g.dot(cp + dx, 16, 6, C.o); g.rect(cp - 24, 76, 48, 20, C.b); g.dot(cp - 14, 98, 4, C.ink, false); g.dot(cp + 14, 98, 4, C.ink, false);
    const A = g.plot({ ...pane(g, 0, 2, { y: 150 }), xr: [0, e], yr: [-5, 5], xl: '時間 (s)', yl: '加速度' }); A.line(col(r, 1), C.b, '加速度'); A.vl(tt); A.pt(tt, o[1], C.b); const B = g.plot({ ...pane(g, 1, 2, { y: 150 }), xr: [0, e], yr: [-10, 10], xl: '時間 (s)', yl: '軟桿彎曲 (mm)' }); B.line(col(r, 2), C.o, '晃動', 1.5); B.vl(tt); B.pt(tt, o[2], C.o); const T = Lc / vm + ta + tj; u.say(`動作時間 ${f2(T)} s，停下後最大晃動 ${f2(max(...r.filter(a => a[0] > T).map(a => abs(a[2]))))} mm（加速度緩衝 ${round(tj * 1000)} ms）`); });
});
D('7.15', '三次與五次多項式差在哪', '都能從 0 走到 1 且頭尾停住。三次在起點和終點的加速度會突然跳動，五次從 0 開始。', u => {
  const T = u.range('時間', .5, 3, .1, 1.5, ' s'), g = u.cv(320);
  u.draw(() => { const t = T.v, A = g.plot({ ...pane(g, 0), xr: [0, t], yr: [0, 2.1 / t], xl: '時間 (s)', yl: '速度' }); A.fn(x => { const s = x / t; return 6 * s * (1 - s) / t; }, C.o, '三次'); A.fn(x => { const s = x / t; return 30 * s * s * (1 - s) ** 2 / t; }, C.b, '五次'); const m = 7 / t / t, B = g.plot({ ...pane(g, 1), xr: [0, t], yr: [-m, m], xl: '時間 (s)', yl: '加速度' }); B.fn(x => (6 - 12 * x / t) / t / t, C.o, '三次'); B.fn(x => { const s = x / t; return (60 * s - 180 * s * s + 120 * s ** 3) / t / t; }, C.b, '五次'); u.say(`最大加速度：三次 ${f2(6 / t / t)}，五次 ${f2(5.7735 / t / t)}。三次一開始就跳到 ${f2(6 / t / t)}。`); });
});
D('7.21', 'Bézier 曲線：拖動控制點', '曲線通過頭尾兩點，中間兩點只是「拉」它。灰線示範曲線上一點如何一層一層內插出來。', u => {
  const t = u.range('t', 0, 1, .01, .4), g = u.cv(340); let P = [[.08, .8], [.25, .12], [.7, .1], [.92, .75]], k = -1; u.drag((x, y, e) => { x /= g.W; y /= g.H; if (e === 'down') { k = 0; P.forEach((p, i) => { if (hypot((p[0] - x) * g.W, (p[1] - y) * g.H) < hypot((P[k][0] - x) * g.W, (P[k][1] - y) * g.H)) k = i; }); } P[k] = [clamp(x, .02, .98), clamp(y, .04, .96)]; u.change(); }, true);
  u.draw(() => { const S = P.map(p => [p[0] * g.W, p[1] * g.H]), mid = (a, q) => a.slice(1).map((b, i) => [lerp(a[i][0], b[0], q), lerp(a[i][1], b[1], q)]); g.path(S, C.axis, 1, [4, 4]); g.path(seq(101, i => mid(mid(mid(S, i / 100), i / 100), i / 100)[0]), C.b, 3); const a = mid(S, t.v), b = mid(a, t.v), c = mid(b, t.v); g.path(a, '#bbb', 1.5); g.path(b, C.g, 1.5); S.forEach((p, i) => g.dot(p[0], p[1], 8, i % 3 ? C.axis : C.ink)); g.dot(...c[0], 8, C.o); u.say('橘點是 t 時刻的位置。'); });
});
D('7.34', 'A* 與 Dijkstra：有方向感就少走冤枉路', '點或拖格子畫牆。兩種方法找到一樣短的路，但 A* 會先往目標方向找，展開的格子較少。', u => {
  const m = u.select('方法', ['A*', 'Dijkstra'], 0), g = u.cv(340), nx = 24, ny = 14; let wall = new Set(); for (let y = 2; y < 12; y++) wall.add(11 * 100 + y); for (let x = 5; x < 11; x++) wall.add(x * 100 + 11); const S = [2, 7], T = [21, 7]; let put = true; u.btn('清空牆', () => wall.clear()); const z = () => min((g.W - 10) / nx, 24); u.drag((px, py, e) => { const x = floor((px - 5) / z()), y = floor(py / z()); if (x < 0 || y < 0 || x >= nx || y >= ny || (x === S[0] && y === S[1]) || (x === T[0] && y === T[1])) return; const k = x * 100 + y; if (e === 'down') put = !wall.has(k); put ? wall.add(k) : wall.delete(k); u.change(); }, true);
  const run = as => { const h = (x, y) => as ? abs(x - T[0]) + abs(y - T[1]) : 0, G0 = new Map([[S[0] * 100 + S[1], 0]]), from = new Map(), op = [[h(...S), 0, S[0], S[1]]], cl = new Set(); while (op.length) { let b = 0; for (let i = 1; i < op.length; i++) if (op[i][0] < op[b][0] || (op[i][0] === op[b][0] && op[i][1] > op[b][1])) b = i; const [, c, x, y] = op.splice(b, 1)[0], k = x * 100 + y; if (cl.has(k)) continue; cl.add(k); if (x === T[0] && y === T[1]) { const p = [k]; while (from.has(p[0])) p.unshift(from.get(p[0])); return { cl, p }; } for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, d = y + dy, q = a * 100 + d; if (a < 0 || d < 0 || a >= nx || d >= ny || wall.has(q)) continue; if (c + 1 < (G0.get(q) ?? 1e9)) { G0.set(q, c + 1); from.set(q, k); op.push([c + 1 + h(a, d), c + 1, a, d]); } } } return { cl, p: null }; };
  u.draw(() => { const r = [run(true), run(false)], q = r[m.v], s = z(); for (let x = 0; x < nx; x++)for (let y = 0; y < ny; y++) { const k = x * 100 + y; g.rect(5 + x * s, y * s, s - 2, s - 2, wall.has(k) ? '#444' : q.cl.has(k) ? '#b6d5f8' : '#f2f2f2'); } if (q.p) g.path(q.p.map(k => [5 + (floor(k / 100) + .5) * s - 1, (k % 100 + .5) * s - 1]), C.o, 4); for (const [p, n, c] of [[S, '起', C.g], [T, '終', C.r]]) { g.rect(5 + p[0] * s, p[1] * s, s - 2, s - 2, c); g.txt(n, 5 + (p[0] + .5) * s - 1, (p[1] + .5) * s, { a: 'center', z: 12, c: '#fff' }); } u.say(`展開格子：A* ${r[0].cl.size}，Dijkstra ${r[1].cl.size}。` + (q.p ? `路長 ${q.p.length - 1} 格` : '沒有路可走')); });
});
// 7.37：往左平移 1 m、車頭方向不變；三種機器人各自怎麼走
const NH_D = 1, NH_CAR = { L: .5, dm: 35 * PI / 180 };
function nhPlan(kind) {
  if (kind === 0) return [{ v: 0, vy: .5, w: 0, T: 2 }];
  if (kind === 1) return [{ v: 0, vy: 0, w: 1, T: PI / 2 }, { v: .5, vy: 0, w: 0, T: 2 }, { v: 0, vy: 0, w: -1, T: PI / 2 }];
  const R = NH_CAR.L / Math.tan(NH_CAR.dm), th = Math.acos(1 - NH_D / (2 * R)), w = .5 / R;
  return [{ v: .5, vy: 0, w, T: th / w }, { v: .5, vy: 0, w: -w, T: th / w }, { v: -.5, vy: 0, w: 0, T: 2 * R * sin(th) / .5 }];
}
const nhSim = kind => {
  const P = nhPlan(kind), out = [[0, 0, 0]]; let x = 0, y = 0, a = 0, len = 0, side = 0, sw = 0, rot = 0, last = 0; const dt = .005;
  for (const s of P) {
    if (s.v && last && sign(s.v) !== last) sw++; if (s.v) last = sign(s.v); if (!s.v && !s.vy && s.w) rot++;
    const n = round(s.T / dt);
    for (let i = 0; i < n; i++) { const h = s.T / n; x += (s.v * cos(a) - s.vy * sin(a)) * h; y += (s.v * sin(a) + s.vy * cos(a)) * h; a += s.w * h; len += hypot(s.v, s.vy) * h; side = max(side, abs(s.vy)); if (i % 4 === 3) out.push([x, y, a]); }
  }
  out.push([x, y, a]);
  return { out, len, side, sw, rot, err: hypot(x, y - NH_D) };
};
D('7.37', '非完整約束：往旁邊移 1 公尺要怎麼走', '三種機器人都要往左平移 1 公尺，車頭方向不變。差速輪和汽車的輪子不能側滑，機身永遠只能沿著車頭方向前進或後退，所以要繞路。', u => {
  const m = u.select('機器人', ['全向輪平台', '差速輪機器人', '汽車（Ackermann）'], 1), g = u.cv(310); let t = 0, S = null, key = -1;
  u.onch = () => { t = 0; };
  u.btn('重播', () => { t = 0; });
  u.loop(dt => {
    if (key !== m.v) { key = m.v; S = nhSim(m.v); t = 0; }
    t += dt * 60; const N = S.out.length, i = min(N - 1, floor(t)); if (t > N + 90) t = 0;
    const k = min((g.W - 30) / 3.9, 260 / 2), ox = (g.W - 3.9 * k) / 2 + 1.65 * k, oy = 32 + 1.6 * k, X = x => ox + x * k, Y = y => oy - y * k;
    for (let gx = -.5; gx <= 2.01; gx += .5) g.ln(X(gx), Y(-.4), X(gx), Y(1.6), C.grid, 1);
    for (let gy = -.5; gy <= 1.51; gy += .5) g.ln(X(-.65), Y(gy), X(2.15), Y(gy), C.grid, 1);
    const car = m.v === 2, bl = car ? .7 : .34, bw = car ? .32 : .28;
    const body = (p, col, w, dash, fill) => { const [x, y, a] = p, c = cos(a), s = sin(a), pts = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]].map(([u1, v1]) => { const px = (car ? .25 : 0) + u1 * bl, py = v1 * bw; return [X(x + px * c - py * s), Y(y + px * s + py * c)]; }); g.path(pts, col, w, dash, fill, true); };
    const wheels = p => { const [x, y, a] = p, c = cos(a), s = sin(a), W = car ? [[0, .19], [0, -.19], [.5, .19], [.5, -.19]] : [[0, .17], [0, -.17]]; W.forEach(([u1, v1]) => { const px = x + u1 * c - v1 * s, py = y + u1 * s + v1 * c; g.ln(X(px - .07 * c), Y(py - .07 * s), X(px + .07 * c), Y(py + .07 * s), C.ink, 5); }); };
    body([0, 0, 0], C.mute, 1.5, [4, 4]); body([0, NH_D, 0], C.g, 2, [6, 4]); g.txt('起點', X(-.3), Y(0) + 4, { a: 'right', z: 12, c: C.mute }); g.txt('目標', X(-.3), Y(NH_D) - 6, { a: 'right', z: 12, c: C.g }); g.txt('往左 1 m', X(-.3), Y(NH_D) + 10, { a: 'right', z: 12, c: C.g });
    g.path(S.out.slice(0, i + 1).map(p => [X(p[0]), Y(p[1])]), C.b, 2.5);
    const p = S.out[i]; body(p, C.b, 2, null, 'rgba(47,111,214,.15)'); if (m.v) wheels(p);
    g.arrow(X(p[0]), Y(p[1]), X(p[0] + .3 * cos(p[2])), Y(p[1] + .3 * sin(p[2])), C.o, 2.5);
    const sx = X(-1.25), sy = Y(.25); g.arrow(sx, sy, sx, sy - .5 * k, m.v ? C.r : C.g, 2.5); if (m.v) { g.ln(sx - 9, sy - .25 * k - 9, sx + 9, sy - .25 * k + 9, C.r, 3); g.ln(sx - 9, sy - .25 * k + 9, sx + 9, sy - .25 * k - 9, C.r, 3); }
    g.txt('直接往旁邊', sx, sy + 18, { a: 'center', z: 12, c: m.v ? C.r : C.g }); g.txt(m.v ? '輪子要側滑，做不到' : '做得到', sx, sy + 34, { a: 'center', z: 12, c: m.v ? C.r : C.g });
    u.say(`走了 ${f2(S.len)} m，前進／倒車切換 ${S.sw} 次，原地轉向 ${S.rot} 次；機身側向速度最大 ${f2(S.side)} m/s；終點誤差 ${f1(S.err * 100)} cm`);
  });
});
D('7.42', 'RRT：隨機長出一棵樹找路', '每次隨機挑一點，從最近的樹枝往那裡長一小步。RRT* 還會回頭改接更短的路。', u => {
  const star = u.check('RRT*（會改善路徑）'), st = u.range('每步長度', 8, 40, 1, 20), g = u.cv(340), O = [[.35, .3, .11], [.5, .75, .13], [.65, .35, .12], [.22, .72, .07]]; let T, R, best, seed = 1; const rs = () => { R = rng(seed++); T = [{ x: g.W * .06, y: 170, p: -1, c: 0 }]; best = -1; }; u.btn('重新開始', rs); u.onch = () => { seed = max(1, seed - 1); rs(); };
  const bad = (x, y) => x < 3 || y < 3 || x > g.W - 3 || y > 337 || O.some(o => hypot(x - o[0] * g.W, y - o[1] * 340) < o[2] * 340 + 4), hit = (a, b) => { for (let i = 1; i <= 8; i++) if (bad(lerp(a.x, b.x, i / 8), lerp(a.y, b.y, i / 8))) return true; return false; }; rs();
  u.loop(() => {
    const goal = { x: g.W * .94, y: 170 }; for (let n = 0; n < 12 && T.length < (star.v ? 1400 : 900) && (star.v || best < 0); n++) { const q = R() < .06 ? goal : { x: R() * g.W, y: R() * 340 }; let i = 0, b = 1e9; T.forEach((t, j) => { const d = hypot(t.x - q.x, t.y - q.y); if (d < b) { b = d; i = j; } }); if (b < 1) continue; const s = min(st.v, b), nd = { x: T[i].x + (q.x - T[i].x) / b * s, y: T[i].y + (q.y - T[i].y) / b * s, p: i, c: T[i].c + s }; if (hit(T[i], nd)) continue; const near = star.v ? T.map((t, j) => j).filter(j => hypot(T[j].x - nd.x, T[j].y - nd.y) < 55) : []; for (const j of near) { const c = T[j].c + hypot(T[j].x - nd.x, T[j].y - nd.y); if (c < nd.c && !hit(T[j], nd)) { nd.c = c; nd.p = j; } } T.push(nd); const id = T.length - 1; for (const j of near) { const c = nd.c + hypot(T[j].x - nd.x, T[j].y - nd.y); if (c < T[j].c - 1e-6 && !hit(nd, T[j])) { const dc = T[j].c - c; T[j].p = id; const q2 = [j]; while (q2.length) { const a = q2.pop(); T[a].c -= dc; T.forEach((t, m) => { if (t.p === a) q2.push(m); }); } } } const gd = j => hypot(T[j].x - goal.x, T[j].y - goal.y); if (gd(id) < st.v && (best < 0 || nd.c + gd(id) < T[best].c + gd(best))) best = id; }
    O.forEach(o => g.circ(o[0] * g.W, o[1] * 340, o[2] * 340, null, 0, '#ccc')); T.forEach(t => t.p >= 0 && g.ln(t.x, t.y, T[t.p].x, T[t.p].y, C.pale, 1)); let L = 0; if (best >= 0) { const p = [[goal.x, goal.y]]; let j = best; while (j >= 0) { p.push([T[j].x, T[j].y]); j = T[j].p; } g.path(p, C.o, 4); L = T[best].c + hypot(T[best].x - goal.x, T[best].y - goal.y); } g.dot(g.W * .06, 170, 8, C.g); g.dot(goal.x, goal.y, 9, C.r); u.say(`樹上有 ${T.length} 點，` + (best >= 0 ? `路長 ${round(L)}` : '還在找路'));
  });
});
D('7.45', 'Informed RRT*：只在橢圓裡找更短的路', '已經找到一條長度 c 的路之後，更短的路經過的每一點，都必須滿足「到起點 + 到終點 < c」，這些點剛好圍成一個橢圓。點一下地圖，看經過那一點最少要走多遠。', u => {
  const cb = u.range('目前最佳路徑長度', 4.2, 10, .1, 6, ' m'), g = u.cv(320), R = rng(8), pts = seq(500, () => [R() * 10, R() * 6]), S = [3, 3], T = [7, 3], d = (p, q) => hypot(p[0] - q[0], p[1] - q[1]); let pk = null, M = null;
  u.drag((x, y) => { if (M) pk = [clamp((x - M.ox) / M.k, 0, 10), clamp((y - 20) / M.k, 0, 6)]; });
  u.draw(() => {
    const k = min((g.W - 40) / 10, 46), ox = (g.W - 10 * k) / 2, X = x => ox + x * k, Y = y => 20 + y * k, c = cb.v, n = pts.filter(p => d(p, S) + d(p, T) < c).length; M = { k, ox };
    g.rect(X(0), Y(0), 10 * k, 6 * k, '#fafafa', C.axis); pts.forEach(p => g.dot(X(p[0]), Y(p[1]), 2.5, d(p, S) + d(p, T) < c ? C.b : '#ccc', false)); g.ell(X(5), Y(3), c / 2 * k, sqrt(c * c - 16) / 2 * k, 0, C.o, 2);
    g.dot(X(S[0]), Y(S[1]), 7, C.g); g.txt('起點', X(S[0]), Y(S[1]) + 16, { a: 'center', z: 12 }); g.dot(X(T[0]), Y(T[1]), 7, C.r); g.txt('終點', X(T[0]), Y(T[1]) + 16, { a: 'center', z: 12 });
    let tail = ''; if (pk) { const L = d(pk, S) + d(pk, T); g.path([[X(S[0]), Y(S[1])], [X(pk[0]), Y(pk[1])], [X(T[0]), Y(T[1])]], C.ink, 1.5, [5, 4]); g.dot(X(pk[0]), Y(pk[1]), 6, C.ink); tail = `經過你點的位置，至少要走 ${f2(L)} m，${L < c ? '有機會比目前更短。' : '不可能比目前更短，不必在那裡取樣。'}`; }
    u.say(`直線距離 4 m。橢圓裡的取樣點 ${n} / 500（約 ${round(n / 5)}%），其他點都不可能讓路變短。` + tail);
  });
});
// 7.46：同一張地圖連續做好幾次查詢，RRT 每次重長一棵樹，PRM 只建一次路網
const PR_O = [[2, 0, .6, 3.6], [4.6, 2.4, .6, 3.6], [7.2, 0, .6, 3.6]];
const PR_Q = [[[.6, .6], [9.4, .6]], [[.6, 5.4], [9.4, 5.4]], [[3.4, 1], [8.6, 5]], [[1, 3], [6.2, 1]], [[9.2, 1.2], [3.4, 5.2]], [[.8, 5], [8.6, 2]]];
const prFree = (x, y) => x > 0 && y > 0 && x < 10 && y < 6 && !PR_O.some(([a, b, w, h]) => x > a - .08 && x < a + w + .08 && y > b - .08 && y < b + h + .08);
const prEdge = (p, q) => { const n = Math.ceil(hypot(q[0] - p[0], q[1] - p[1]) / .05); for (let i = 1; i <= n; i++) if (!prFree(lerp(p[0], q[0], i / n), lerp(p[1], q[1], i / n))) return false; return true; };
const prDij = (P, adj, s, t) => { const d = P.map(() => 1e9), pv = P.map(() => -1), done = P.map(() => false); d[s] = 0; for (;;) { let u = -1; for (let i = 0; i < P.length; i++) if (!done[i] && (u < 0 || d[i] < d[u])) u = i; if (u < 0 || d[u] >= 1e9) return null; if (u === t) break; done[u] = true; for (const [v, w] of adj[u]) if (d[u] + w < d[v]) { d[v] = d[u] + w; pv[v] = u; } } const path = []; for (let u = t; u >= 0; u = pv[u]) path.unshift(P[u]); return { path, len: d[t] }; };
let PR_MAP = null;
function prRoadmap() {
  if (PR_MAP) return PR_MAP;
  const R = rng(11), P = [], N = 150, K = 8; while (P.length < N) { const p = [R() * 10, R() * 6]; if (prFree(...p)) P.push(p); }
  const adj = P.map(() => []), tried = new Set(); let checks = 0;
  P.forEach((p, i) => P.map((q, j) => [j, hypot(q[0] - p[0], q[1] - p[1])]).filter(([j]) => j !== i).sort((a, b) => a[1] - b[1]).slice(0, K).forEach(([j, d]) => { const key = min(i, j) * 1000 + max(i, j); if (tried.has(key)) return; tried.add(key); checks++; if (prEdge(p, P[j])) { adj[i].push([j, d]); adj[j].push([i, d]); } }));
  return PR_MAP = { P, adj, checks };
}
function prQuery(qi) {
  const M = prRoadmap(), [s, t] = PR_Q[qi], P = [...M.P, s, t], adj = M.adj.map(a => a.slice()); adj.push([], []); let checks = 0;
  for (const idx of [P.length - 2, P.length - 1]) { const p = P[idx]; M.P.map((q, j) => [j, hypot(q[0] - p[0], q[1] - p[1])]).sort((a, b) => a[1] - b[1]).slice(0, 8).forEach(([j, d]) => { checks++; if (prEdge(p, P[j])) { adj[idx].push([j, d]); adj[j].push([idx, d]); } }); }
  return { checks, ...(prDij(P, adj, P.length - 2, P.length - 1) || { path: null, len: 0 }) };
}
function rrtQuery(qi) {
  const [s, t] = PR_Q[qi], R = rng(100 + qi), T = [{ p: s, a: -1 }], st = .5; let checks = 0, end = -1;
  for (let it = 0; it < 6000 && end < 0; it++) {
    const q = R() < .1 ? t : [R() * 10, R() * 6]; let b = 0, bd = 1e9; T.forEach((n, i) => { const d = hypot(n.p[0] - q[0], n.p[1] - q[1]); if (d < bd) { bd = d; b = i; } }); if (bd < 1e-6) continue;
    const f = min(1, st / bd), np = [lerp(T[b].p[0], q[0], f), lerp(T[b].p[1], q[1], f)]; checks++; if (!prEdge(T[b].p, np)) continue; T.push({ p: np, a: b });
    if (hypot(np[0] - t[0], np[1] - t[1]) < st) { checks++; if (prEdge(np, t)) { T.push({ p: t, a: T.length - 1 }); end = T.length - 1; } }
  }
  const path = []; for (let i = end; i >= 0; i = T[i].a) path.unshift(T[i].p); let len = 0; for (let i = 1; i < path.length; i++) len += hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  return { T, checks, path: end < 0 ? null : path, len };
}
D('7.46', 'PRM 與 RRT：同一張地圖查好幾次', '同一張地圖連續做 6 次不同起終點的查詢。RRT 每次都從頭長一棵樹；PRM 第一次先花工夫建路網，之後每次只要把起點和終點接上路網，再在網上找路。下面的圖是累計的碰撞檢查次數，規劃時最花時間的就是這一步。', u => {
  const g = u.cv(450); let j = 0, n = 0; const A = [], B = [];
  const get = i => { if (!A[i]) { A[i] = rrtQuery(i); B[i] = prQuery(i); } return [A[i], B[i]]; };
  u.btn('下一個查詢', () => { j = (j + 1) % PR_Q.length; n = 0; });
  u.btn('從第 1 次重來', () => { j = 0; n = 0; });
  u.loop(() => {
    const M = prRoadmap(), [a, b] = get(j); n = min(a.T.length, n + 3);
    const gap = 14, mw = (g.W - 3 * gap) / 2, k = mw / 10, mh = 6 * k, top = 26;
    const map = (ox, title, draw) => { const X = x => ox + x * k, Y = y => top + (6 - y) * k; g.rect(ox, top, mw, mh, '#fafafa', C.axis); PR_O.forEach(([x, y, w, h]) => g.rect(X(x), Y(y + h), w * k, h * k, '#ccc')); g.txt(title, ox, top - 9, { z: 13, b: true }); draw(X, Y); const [s, t] = PR_Q[j]; g.dot(X(s[0]), Y(s[1]), 6, C.g); g.dot(X(t[0]), Y(t[1]), 6, C.r); };
    map(gap, 'RRT：每次重長一棵樹', (X, Y) => { a.T.slice(1, n).forEach(t => g.ln(X(t.p[0]), Y(t.p[1]), X(a.T[t.a].p[0]), Y(a.T[t.a].p[1]), C.pale, 1.2)); if (n >= a.T.length && a.path) g.path(a.path.map(p => [X(p[0]), Y(p[1])]), C.o, 3); });
    map(2 * gap + mw, 'PRM：路網只建一次', (X, Y) => { M.adj.forEach((e, i) => e.forEach(([v]) => v > i && g.ln(X(M.P[i][0]), Y(M.P[i][1]), X(M.P[v][0]), Y(M.P[v][1]), '#d6d6d6', 1))); M.P.forEach(p => g.dot(X(p[0]), Y(p[1]), 1.8, C.axis, false)); if (b.path) g.path(b.path.map(p => [X(p[0]), Y(p[1])]), C.o, 3); });
    let cr = 0, cp = M.checks; const lr = [[0, 0]], lp = [[0, M.checks]];
    for (let i = 0; i <= j; i++) { const [x, y] = get(i); cr += x.checks; cp += y.checks; lr.push([i + 1, cr]); lp.push([i + 1, cp]); }
    const P = g.plot({ x: 60, y: top + mh + 42, w: g.W - 80, h: g.H - top - mh - 42 - 40, xr: [0, PR_Q.length], xs: 1, yr: [0, 1200], xl: '第幾次查詢', yl: '累計碰撞檢查' });
    P.line(lr, C.b, 'RRT', 2.5); P.line(lp, C.v, 'PRM', 2.5);
    u.say(`第 ${j + 1} 次查詢（共 ${PR_Q.length} 次）：RRT 這次做了 ${a.checks} 次碰撞檢查，PRM 這次 ${b.checks} 次${j ? '' : `，另外建路網用了 ${M.checks} 次`}。累計：RRT ${cr} 次，PRM ${cp} 次。`);
  });
});
D('7.61', '位能場：簡單，但會卡住', '目標像谷底、障礙物像山峰，機器人往低處走。拖動橘色目標，試著讓它卡在半路的小凹洞。', u => {
  const kr = u.range('排斥強度', 0, 4, .1, 1.5), O = [[0, .6], [0, -.6]], s = u.scene(360, { yaw: -80, pitch: 52, rx: 5.3, ry: 2.9, at: [0, 0, .6] }); let x = [-3, 0], T = [3, 0], tr = []; u.btn('回到起點', () => { x = [-3, 0]; tr = []; });
  const U = (a, b) => { const n = hypot(T[0] - a, T[1] - b); let h = n > 1 ? 1.2 * n - .6 : .6 * n * n; for (const o of O) { const q = max(.05, hypot(a - o[0], b - o[1]) - .4); if (q < 1.2) h += min(6, kr.v * .125 * (1 / q - 1 / 1.2) ** 2); } return min(h * .22, 2.6); };
  s.grab = (a, b) => s.near([...T, .12], a, b) && ((a, b) => { const p = s.pick(a, b, .12); if (p) T = [clamp(p[0], -4, 4), clamp(p[1], -2, 2)]; });
  u.loop(dt => {
    const d = [T[0] - x[0], T[1] - x[1]], n = hypot(...d); let F = n > 1 ? d.map(v => v / n * 1.2) : d.map(v => v * 1.2); for (const o of O) { const e = [x[0] - o[0], x[1] - o[1]], q = max(.05, hypot(...e) - .4); if (q < 1.2) { const s = kr.v * (1 / q - 1 / 1.2) / q / q * .25; F = F.map((v, i) => v + e[i] / hypot(...e) * s); } } const m = hypot(...F), c = m > 1.5 ? 1.5 / m : 1; x = x.map((v, i) => v + F[i] * c * dt); tr.push(x.slice()); if (tr.length > 600) tr.shift();
    s.begin(); const nx = 54, ny = 28, h = 1 / 6, V = seq(nx + 1, i => seq(ny + 1, j => { const a = -4.5 + i * h, b = -2.33 + j * h; return [a, b, U(a, b)]; })), N = V.map((r, i) => r.map((p, j) => unit(cross3(add(V[min(nx, i + 1)][j], V[max(0, i - 1)][j], -1), add(r[min(ny, j + 1)], r[max(0, j - 1)], -1)))));
    const co = (p, i, j) => { const k = clamp(p[2] / 2.2, 0, 1), g = (i + j) % 2 ? 1 : .965; return O.some(o => hypot(p[0] - o[0], p[1] - o[1]) < .4) ? [.62, .62, .62] : [lerp(.93, .35, k) * g, lerp(.97, .62, k) * g, g]; };
    s.two = true; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = V[i][j], b = V[i + 1][j], e = V[i + 1][j + 1], f = V[i][j + 1], k = co(add(a, add(e, a, -1), .5), i, j); s.tri([a, b, e], [N[i][j], N[i + 1][j], N[i + 1][j + 1]], k); s.tri([a, e, f], [N[i][j], N[i + 1][j + 1], N[i][j + 1]], k); } s.two = false;
    s.line(tr.filter((_, i) => i % 5 === 0).map(p => [...p, U(...p) + .04]), C.v, .03); s.ball([...T, .12], .16, C.o); s.txt('目標', [...T, .3], { z: 12, dy: -10, a: 'center' }); s.ball([...x, U(...x) + .15], .17, C.b); s.end();
    const old = tr[max(0, tr.length - 60)], mv0 = hypot(x[0] - old[0], x[1] - old[1]); u.say(n < .15 ? '到達目標。' : tr.length > 90 && mv0 < .05 ? '卡住了：這裡是局部最小值。把目標往旁邊拖一點試試。' : `距離目標 ${f2(n)} m`);
  });
});
D('7.63', 'DWA：試很多種走法，挑最好的', '每一刻列出做得到的速度組合，預測短時間內的弧線，再依距離、方向與速度打分數。紅線會撞到。太怕障礙就會停在原地不敢走。', u => {
  const wh = u.range('朝目標', 0, 3, .1, 1), wc = u.range('離障礙', 0, 3, .1, .5), wv = u.range('開快點', 0, 3, .1, 1.2), g = u.cv(340), O = [[-.8, .3], [.6, -.5], [1.2, 1], [-1, -1.4], [2.4, .2]], k = 58, r = .35; let s; const rs = () => s = [-4, -.2, 0, 0, 0]; rs(); u.btn('重來', rs); const sx = v => g.W / 2 + v * k, sy = v => 170 - v * k;
  u.loop(dt => { const T = [4, .3], cand = []; if (hypot(s[0] - T[0], s[1] - T[1]) > .3) { for (let i = 0; i < 6; i++)for (let j = 0; j < 15; j++) { const v = clamp(s[3] + (i / 5 - .5) * 1, 0, 1.2), w = clamp(s[4] + (j / 14 - .5) * 2.4, -1.8, 1.8); let [x, y, a] = s, dm = 9; const p = [[x, y]]; for (let t = 0; t < 12; t++) { a += w * .12; x += v * cos(a) * .12; y += v * sin(a) * .12; p.push([x, y]); for (const o of O) dm = min(dm, hypot(x - o[0], y - o[1]) - r); } const ang = abs(atan2(sin(atan2(T[1] - y, T[0] - x) - a), cos(atan2(T[1] - y, T[0] - x) - a))); cand.push({ p, v, w, hit: dm < .12, sc: wh.v * (1 - ang / PI) + wc.v * min(dm, 1.2) / 1.2 + wv.v * v / 1.2 }); } } const ok = cand.filter(c => !c.hit), b = ok.reduce((a, c) => !a || c.sc > a.sc ? c : a, null); if (b) { s[3] += clamp(b.v - s[3], -2 * dt, 2 * dt); s[4] += clamp(b.w - s[4], -6 * dt, 6 * dt); } else { s[3] = 0; s[4] = cand.length ? .8 : 0; } s[2] += s[4] * dt; s[0] += s[3] * cos(s[2]) * dt; s[1] += s[3] * sin(s[2]) * dt; O.forEach(o => g.circ(sx(o[0]), sy(o[1]), r * k, null, 0, '#bbb')); cand.forEach(c => g.path(c.p.map(p => [sx(p[0]), sy(p[1])]), c.hit ? 'rgba(208,59,59,.35)' : C.pale, 1)); if (b) g.path(b.p.map(p => [sx(p[0]), sy(p[1])]), C.o, 3); g.circ(sx(T[0]), sy(T[1]), 10, C.g, 3); g.dot(sx(s[0]), sy(s[1]), 8, C.b); u.say(!cand.length ? '到達。' : b ? `速度 ${f2(s[3])} m/s，${ok.length} 條安全、${cand.length - ok.length} 條會撞` : '所有走法都會撞：停下來轉向。'); });
});
D('7.65', 'MPPI：先試很多種走法，再加權平均', '每 0.1 秒隨機產生很多組「未來 2 秒的控制序列」，預測各自的軌跡並算成本（撞到障礙、離目標遠都扣分）。成本越低權重越大，加權平均後只執行第一步。λ 越小越只相信最好的幾條。', u => {
  const lm = u.range('λ（10 的幾次方）', -1, 2, .1, 0), Kn = u.range('樣本數', 5, 80, 5, 40), sg = u.range('雜訊大小', .2, 2, .1, 1), g = u.cv(270), O = [[2, .2, .45], [3.4, -.6, .4], [3.6, .9, .35]], G = [5, 0], H = 20, dt = .1; let S, R;
  const reset = () => { R = rng(4); S = { st: [0, 0, 0], U: seq(H, () => [.5, 0]), tr: [[0, 0]], end: '', t: 0, acc: 0, sm: [], neff: 0, md: 9 }; }; reset(); u.btn('重來', reset);
  const step = () => { const lam = 10 ** lm.v, K = Kn.v, eps = [], cost = [], paths = [];
    for (let k = 0; k < K; k++) { let [x, y, a] = S.st, c = 0; const e = [], p = [[x, y]]; for (let h = 0; h < H; h++) { const v = clamp(S.U[h][0] + sg.v * .5 * R.n(), 0, 1.2), w = clamp(S.U[h][1] + sg.v * 2 * R.n(), -2, 2); e.push([v, w]); a += w * dt; x += v * cos(a) * dt; y += v * sin(a) * dt; p.push([x, y]); for (const o of O) { const q = hypot(x - o[0], y - o[1]) - o[2]; if (q < 0) c += 1000; else if (q < .3) c += 20 * (.3 - q); } c += .02 * w * w; } c += 10 * hypot(x - G[0], y - G[1]); eps.push(e); cost.push(c); paths.push(p); }
    const mn = min(...cost), wt = cost.map(c => exp(-(c - mn) / lam)), sw = wt.reduce((a, b) => a + b); S.neff = sw * sw / wt.reduce((a, b) => a + b * b, 0); S.sm = paths.map((p, i) => [p, wt[i] / max(...wt)]);
    S.U = S.U.map((_, h) => [0, 1].map(j => eps.reduce((a, e, i) => a + wt[i] * e[h][j], 0) / sw)); const [v, w] = S.U[0]; S.st[2] += w * dt; S.st[0] += v * cos(S.st[2]) * dt; S.st[1] += v * sin(S.st[2]) * dt; S.U = [...S.U.slice(1), S.U[H - 1]]; S.t += dt; S.tr.push([S.st[0], S.st[1]]);
    for (const o of O) { const q = hypot(S.st[0] - o[0], S.st[1] - o[1]) - o[2]; S.md = min(S.md, q); if (q < 0) S.end = 'hit'; }
    if (!S.end && hypot(S.st[0] - G[0], S.st[1] - G[1]) < .2) S.end = 'ok'; if (!S.end && (S.st[0] > 6.3 || S.st[0] < -.8 || abs(S.st[1]) > 2.2 || S.t > 40)) S.end = 'lost'; };
  u.loop(df => {
    S.acc = min(S.acc + df, .3); while (S.acc >= dt - 1e-9 && !S.end) { S.acc -= dt; step(); }
    const k = min((g.W - 40) / 7, 70), ox = (g.W - 7 * k) / 2, X = x => ox + (x + .8) * k, Y = y => 132 - y * k;
    O.forEach(o => g.circ(X(o[0]), Y(o[1]), o[2] * k, null, 0, '#bbb')); S.sm.forEach(([p, w]) => g.path(p.map(q => [X(q[0]), Y(q[1])]), `rgba(37,125,224,${(.06 + .7 * w).toFixed(2)})`, 1)); g.path(S.tr.map(q => [X(q[0]), Y(q[1])]), C.ink, 1.5); g.circ(X(G[0]), Y(G[1]), 10, C.g, 3); g.dot(X(S.st[0]), Y(S.st[1]), 7, C.o);
    g.txt('藍線越深＝權重越大', 12, 262, { z: 11, c: C.mute });
    u.say(S.end === 'ok' ? `${f1(S.t)} 秒到達目標，離障礙最近 ${f2(S.md)} m。` : S.end === 'hit' ? '撞到障礙了。' : S.end === 'lost' ? '偏離太遠：λ 太大時，好壞樣本幾乎一樣重，平均出來的走法沒有方向。' : `第 ${f1(S.t)} 秒：${Kn.v} 條樣本裡，真正有份量的大約 ${f1(S.neff)} 條。`);
  });
});
