// ROS 2 篇第三章：QoS、佇列、executor
// R3.2：50 Hz 的資料走無線網路，有的封包會掉。簡化模型：送到要 5 ms；Reliable 掉了就重送，每次重送多等 100 ms，
// 而且資料要照順序交給程式（後面的資料要等前面那筆補到）；Best Effort 掉了就算了。控制程式每 1 ms 看一次「手上最新的資料多舊」。
const R3P = .02, R3N = 1000, R3RT = .1;
function r3Net(loss, rel, seed = 3) {
  const R = rng(seed), arr = [];
  for (let k = 0; k < R3N; k++) { let d = .005; if (R() < loss) { if (!rel) { arr.push(null); continue; } d += R3RT; while (R() < loss) d += R3RT; } arr.push(k * R3P + d); }
  if (rel) for (let k = 1; k < R3N; k++) arr[k] = max(arr[k], arr[k - 1]);
  const ev = arr.map((a, k) => [a, k]).filter(x => x[0] !== null).sort((a, b) => a[0] - b[0]), tr = [];
  let j = 0, last = 0;
  for (let i = 500; i < (R3N * R3P - .5) * 1000; i++) { const t = i / 1000; while (j < ev.length && ev[j][0] <= t) { last = max(last, ev[j][1]); j++; } tr.push([t, (t - last * R3P) * 1000]); }
  const a = tr.map(p => p[1]).sort((x, y) => x - y);
  return { tr, avg: a.reduce((s, x) => s + x, 0) / a.length, p99: a[floor(a.length * .99)], over: a.filter(x => x > 100).length / a.length };
}
D('R3.2', '掉封包時：Reliable 和 Best Effort 誰的資料比較新', '50 Hz 的資料走無線網路。Reliable 掉了會重送，而且照順序交給程式；Best Effort 掉了就不補。圖是控制程式手上最新的資料有多舊。（簡化模型：每次重送多等 100 ms）', u => {
  const rl = u.select('可靠度', ['Reliable（掉了重送）', 'Best Effort（掉了不補）'], 0), ls = u.range('掉封包', 0, 30, 5, 5, '%'), g = u.cv(280);
  u.draw(() => {
    const r = r3Net(ls.v / 100, rl.v === 0), P = g.plot({ ...wide(g), xr: [.5, 4.5], yr: [0, 400], xl: '時間 (s)', yl: '資料多舊 (ms)' });
    P.hl(100, '100 ms'); P.line(r.tr.filter(p => p[0] <= 4.5), rl.v === 0 ? C.b : C.o, rl.v === 0 ? 'Reliable' : 'Best Effort', 1.5);
    u.say(`20 秒內：資料平均 ${round(r.avg)} ms 舊；最舊的 1% 超過 ${round(r.p99)} ms；有 ${f1(r.over * 100)}% 的時間，手上的資料超過 100 ms 舊。`);
  });
});

// R3.3：感測 100 Hz，訂閱者照順序一筆一筆處理，每筆要 p 秒；Keep Last 深度 N，滿了丟最舊的。
function r3Queue(p, N, T = 6) {
  const dt = .0005, Q = [], tr = []; let busy = 0, next = 0, used = 0;
  for (let i = 0; i * dt < T; i++) {
    const t = i * dt;
    if (t >= next - 1e-9) { Q.push(next); if (Q.length > N) Q.shift(); next += .01; }
    if (t >= busy - 1e-9 && Q.length) { const s = Q.shift(); busy = t + p; tr.push([t + p, (t + p - s) * 1000]); if (t >= T - 1) used++; }
  }
  const end = tr.filter(q => q[0] >= T - 1);
  return { tr, used, age: end.reduce((s, q) => s + q[1], 0) / end.length };
}
D('R3.3', '佇列越深，資料越舊', '感測器每秒送 100 筆（每 10 ms 一筆）。訂閱者照順序一筆一筆處理。處理得比 10 ms 慢時，佇列會排滿，排在後面的資料要等很久才輪到。圖是「正在處理的那筆資料」有多舊。', u => {
  const pt = u.range('每筆處理時間', 5, 40, 1, 15, ' ms'), dp = u.select('佇列深度', ['1', '10', '100'], 1), g = u.cv(280);
  u.draw(() => {
    const N = [1, 10, 100][dp.v], r = r3Queue(pt.v / 1000, N), P = g.plot({ ...wide(g), xr: [0, 6], yr: [0, max(50, Math.ceil(max(...r.tr.map(q => q[1])) / 50) * 50 + 50)], xl: '時間 (s)', yl: '資料多舊 (ms)' });
    P.line(r.tr, C.b, '深度 ' + N, 2);
    u.say(`每秒進來 100 筆，處理了 ${r.used} 筆。最後 1 秒，正在處理的資料平均已經 ${round(r.age)} ms 舊。${pt.v <= 10 ? '處理得比資料進來快，佇列不會排起來。' : N === 1 ? '深度 1：一定拿最新的那筆，其他的丟掉。' : '佇列排滿了，每筆都要先等前面的處理完。'}`);
  });
});

// R3.9：倒立擺（a=30，PD 90／12，控制 100 Hz）和 10 Hz 的影像處理放在同一個程式。
// 「同一個 callback group」：executor 一次只執行一個 callback，影像處理時控制要等；「分開」：控制在另一條執行緒，照常每 10 ms 算一次。
// 在影像處理剛開始時推一下（最壞的時機）。
function r3Exec(Cms, sep) {
  const dt = .0002, tr = [], a = 30, kp = 90, kd = 12; let x = 0, v = 0, uq = 0, busy = 0, nC = 0, nK = .5, pend = 0, mx = 0, pushed = 0, lastC = 0, gap = 0, imgs = [];
  for (let i = 0; i * dt < 2; i++) {
    const t = i * dt;
    if (t >= nK - 1e-9) { pend++; nK += .1; }
    const due = t >= nC - 1e-9, fire = () => { uq = -kp * x - kd * v; if (t > .45) gap = max(gap, t - lastC); lastC = t; nC += .01; while (nC <= t) nC += .01; };
    if (sep) { if (due) fire(); if (t >= busy - 1e-9 && pend) { pend--; busy = t + Cms / 1000; imgs.push([t, busy]); } }
    else if (t >= busy - 1e-9) { if (due) { fire(); busy = t + .0003; } else if (pend) { pend--; busy = t + Cms / 1000; imgs.push([t, busy]); } }
    if (!pushed && t >= .501) { v += .5; pushed = 1; }
    v += (a * x + uq) * dt; x += v * dt; mx = max(mx, abs(x));
    if (i % 10 === 0) tr.push([t, x * 180 / PI]);
  }
  return { tr, mx: mx * 180 / PI, gap: gap * 1000, imgs };
}
D('R3.9', '影像處理卡住控制：推一下就看得出來', '倒立擺的控制每 10 ms 要算一次，同一個程式裡還有每秒 10 次的影像處理。在影像處理剛開始的那一刻推一下。控制和影像放在同一個 callback group 時，控制要等影像處理完才能算。', u => {
  const md = u.select('執行方式', ['同一個 callback group', '控制分開（另一個 group）'], 0), cb = u.range('影像處理時間', 0, 99, 1, 80, ' ms'), g = u.cv(280);
  u.draw(() => {
    const r = r3Exec(cb.v, md.v === 1), P = g.plot({ ...wide(g), xr: [.3, 2], yr: [-4, 4], xl: '時間 (s)', yl: '傾角 (°)' });
    r.imgs.forEach(([s, e]) => { if (e > s + 1e-6 && s < 2) g.rect(P.X(s), P.y + P.h - 10, max(1, P.X(min(e, 2)) - P.X(s)), 10, '#fde3d4'); });
    P.vl(.501, '推一下'); P.hl(0); P.line(r.tr.filter(p => p[0] >= .3), md.v ? C.g : C.b, md.v ? '控制分開' : '同一個 callback group', 2);
    g.txt('底部色塊：影像處理在執行', P.x + P.w, P.y + P.h - 18, { a: 'right', z: 11, c: C.o });
    u.say(`推一下之後，最大傾角 ${f1(r.mx)}°。控制本來每 10 ms 算一次，最久隔了 ${round(r.gap)} ms 才算到。`);
  });
});
