// ROS 2 篇第一章：節點、Topic、受管節點
// R1.2：機器人開到 2.5 m，途中有人走過；第 1 秒關掉一個節點，看兩種保護各擋得住什麼。
// 都是簡化的模擬：光達 10 次／秒、定位 20 次／秒、導航 10 次／秒，底盤用收到的最後一個命令。
const R1G = 2.5, R1W = 3.2, R1P = 1.8, R1P0 = 2.5, R1P1 = 4.5, R1T = 10, R1K = 1;
function r1Run(dead, drvTO, fresh) {
  const dt = .01; let x = 0, v = 0, cmd = 0, cmdT = 0, scanD = 9, scanT = 0, pose = 0, poseT = 0, out = null, stale = false;
  const tr = [], person = t => t >= R1P0 && t < R1P1, ahead = t => (person(t) && x < R1P ? R1P : R1W) - x;
  for (let i = 0; i <= R1T / dt; i++) {
    const t = i * dt, on = n => !(dead === n && t >= R1K), tick = hz => i % round(1 / hz / dt) === 0;
    if (on(1) && tick(10)) { scanD = ahead(t); scanT = t; }
    if (on(2) && tick(20)) { pose = x; poseT = t; }
    if (on(3) && tick(10)) {
      if (fresh && (t - scanT > .3 || t - poseT > .3)) { cmd = 0; stale = true; }
      else cmd = min(.5, max(0, .8 * (R1G - pose)), max(0, 1.2 * (scanD - .5)));
      cmdT = t;
    }
    const want = drvTO && t - cmdT > .5 ? 0 : cmd; v += clamp(want - v, -1 * dt, 1 * dt); x += v * dt;
    tr.push([t, x, v]);
    if (person(t) && x >= R1P - .02 && x < R1P + .3) { out = { k: 'hit', t }; break; }
    if (x >= R1W - .02) { out = { k: 'wall', t }; break; }
  }
  if (!out) out = { k: x > R1G + .1 ? 'over' : x < R1G - .1 ? 'stop' : 'goal', t: R1T };
  return { tr, out, x, stale };
}
const r1Say = r => ({ hit: '撞到人', wall: '撞到牆', over: `超過目標，靠光達停在牆前（${f2(r.x)} m）`, stop: `停下（${f2(r.x)} m）`, goal: `停在目標（${f2(r.x)} m）` })[r.out.k];
D('R1.2', '關掉一個節點：誰還在用舊資料', '第 1 秒時關掉一個節點。導航節點和底盤都不會收到錯誤訊息，只是沒有新資料或新命令。打開兩種保護，看各自擋得住什麼。', u => {
  const dn = u.select('第 1 秒關掉', ['都不關', '光達', '定位', '導航'], 1), to = u.check('底盤：0.5 秒沒收到命令就停'), fr = u.check('導航：資料超過 0.3 秒沒更新就停車'), g = u.cv(300);
  let t = 0; u.onch = () => { t = 0; };
  u.loop(dt => {
    const r = r1Run(dn.v, to.v, fr.v), end = r.tr[r.tr.length - 1][0]; t += dt; if (t > end + 1.5) t = 0;
    const tt = u.paused && !u.played ? end : min(t, end), s = r.tr[min(r.tr.length - 1, round(tt / .01))], gone = tt >= R1K;
    // 節點圖
    const bw = min(104, g.W * .2), N = [['光達', .13, 40], ['定位', .13, 100], ['導航', .5, 70], ['底盤驅動', .86, 70]].map(([n, x, y], i) => ({ n, x: x * g.W, y, d: gone && dn.v === i + 1 }));
    const E = [[0, 2, '/scan'], [1, 2, '/pose'], [2, 3, '/cmd_vel']];
    E.forEach(([a, b, lab]) => { const A = N[a], B = N[b], bad = A.d; g.arrow(A.x + bw / 2, A.y, B.x - bw / 2 - 2, B.y, bad ? C.r : C.axis, 2); g.txt(bad ? lab + '（沒有新資料）' : lab, A.x + (B.x - A.x) * .62, A.y + (B.y - A.y) * .62 - 12, { a: 'center', z: 11, c: bad ? C.r : C.mute }); });
    N.forEach(o => { g.rect(o.x - bw / 2, o.y - 17, bw, 34, o.d ? '#eee' : '#fff', o.d ? C.axis : C.b); g.txt(o.d ? o.n + ' ✗' : o.n, o.x, o.y, { a: 'center', c: o.d ? C.mute : C.ink, b: 1 }); });
    // 跑道
    const X = m => 40 + m / 3.4 * (g.W - 70), Y = 215;
    g.ln(X(0), Y + 22, X(3.4), Y + 22, C.axis, 1); for (let m = 0; m <= 3; m++) g.txt(m + ' m', X(m), Y + 36, { a: 'center', z: 11, c: C.mute });
    g.rect(X(R1W), Y - 40, 8, 62, C.mute); g.txt('牆', X(R1W) + 4, Y - 50, { a: 'center', z: 11, c: C.mute });
    g.ln(X(R1G), Y - 34, X(R1G), Y + 22, C.g, 2, [4, 3]); g.txt('目標', X(R1G), Y - 42, { a: 'center', z: 11, c: C.g });
    if (tt >= R1P0 && tt < R1P1) { g.circ(X(R1P) + 8, Y - 8, 8, C.o, 2, '#fde3d4'); g.txt('人', X(R1P) + 8, Y + 12, { a: 'center', z: 11, c: C.o }); }
    g.rect(X(s[1]) - 30, Y - 16, 30, 24, r.out.k === 'hit' || r.out.k === 'wall' ? (tt >= end ? C.r : C.b) : C.b);
    g.txt(`時間 ${f1(tt)} s　速度 ${f2(s[2])} m/s`, 40, Y - 70, { z: 12, c: C.mute });
    const why = dn.v === 0 ? '' : dn.v === 3 ? (to.v ? '導航不見了，底盤逾時後自己停下。' : '導航不見了，底盤一直用最後一個速度命令。') : fr.v ? '導航發現資料舊了，主動停車。' : to.v ? '導航還活著、還在送命令，底盤的逾時派不上用場。' : `導航一直拿${dn.v === 1 ? '最後一筆光達資料' : '最後一個位置'}來算。`;
    u.say(`結果：${r1Say(r)}。${why}`);
  });
});

// R1.10：三個節點各自要 0.2～1.2 秒準備好。一起開 vs. 受管節點（全部待命後依序 activate）。
function r1Boot(seed, managed) {
  const R = rng(seed), rd = [0, 1, 2].map(() => .2 + R()); // 0 底盤驅動、1 感測器、2 控制器
  if (!managed) return { rd, act: rd, bad: max(rd[0], rd[2]) < rd[1], go: max(...rd) };
  const M = max(...rd), act = [M + .05, M + .1, M + .15];
  return { rd, act, bad: false, go: act[2] };
}
const r1BootStat = m => { const r = seq(20, i => r1Boot(i + 1, m)); return { bad: r.filter(x => x.bad).length, go: r.reduce((a, x) => a + x.go, 0) / 20 }; };
D('R1.10', '開機順序：控制器會不會太早開始', '三個節點準備好的時間各不相同。「一起開」時，每個節點準備好就工作；「受管節點」先讓全部待命，再依序啟動。紅色是控制器在還沒收到感測資料時就送命令給底盤。', u => {
  const md = u.select('開機方式', ['一起開', '受管節點'], 0), g = u.cv(230); let k = 1; u.btn('再開機一次', () => { k = k % 20 + 1; });
  u.draw(() => {
    const r = r1Boot(k, md.v), S = r1BootStat(md.v), X = s => 110 + s / 1.6 * (g.W - 140), names = ['底盤驅動', '感測器', '控制器'];
    for (let s = 0; s <= 1.6 + 1e-9; s += .2) { g.ln(X(s), 20, X(s), 170, C.grid, 1); g.txt(f1(s) + ' s', X(s), 182, { a: 'center', z: 11, c: C.mute }); }
    names.forEach((n, i) => {
      const y = 30 + i * 48; g.txt(n, 12, y + 12, { b: 1 });
      g.rect(X(0), y, X(r.rd[i]) - X(0), 24, '#e6e6e6'); g.rect(X(r.rd[i]), y, X(r.act[i]) - X(r.rd[i]), 24, C.pale); g.rect(X(r.act[i]), y, X(1.6) - X(r.act[i]), 24, C.b);
    });
    if (r.bad) { const a = max(r.rd[0], r.rd[2]), y = 30 + 2 * 48; g.rect(X(a), y, X(r.rd[1]) - X(a), 24, C.r); }
    g.ln(X(r.go), 22, X(r.go), 172, C.ink, 1.5, [4, 3]); g.txt('開始控制', X(r.go) + 4, 14, { z: 11 });
    g.rect(110, 200, 12, 12, '#e6e6e6'); g.txt('準備中', 126, 206, { z: 11, c: C.mute }); g.rect(180, 200, 12, 12, C.pale); g.txt('待命', 196, 206, { z: 11, c: C.mute }); g.rect(236, 200, 12, 12, C.b); g.txt('工作中', 252, 206, { z: 11, c: C.mute });
    u.say(`第 ${k} 次開機${r.bad ? '：控制器先開始送命令，感測資料還沒來' : '：沒有太早送命令'}。20 次開機中，太早送命令 ${S.bad} 次，平均 ${f2(S.go)} 秒後開始控制。`);
  });
});
