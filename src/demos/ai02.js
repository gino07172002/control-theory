// 強化學習示範共用：拉霸機、格子迷宮、小車倒立擺
function bRun(eps, R, T = 500) {
  const P = [.3, .5, .7], Q = [0, 0, 0], N = [0, 0, 0]; let tot = 0;
  for (let t = 0; t < T; t++) {
    let a; if (R() < eps) a = floor(R() * 3); else { const m = max(...Q), cs = [0, 1, 2].filter(i => Q[i] === m); a = cs[floor(R() * cs.length)]; }
    const w = R() < P[a] ? 1 : 0; N[a]++; Q[a] += (w - Q[a]) / N[a]; tot += w;
  }
  return { Q, N, tot };
}
function bAvg(eps, runs) { let tot = 0, best = 0; for (let r = 0; r < runs; r++) { const o = bRun(eps, rng(1000 + r)); tot += o.tot / 500; if (o.N[2] === max(...o.N)) best++; } return [tot / runs, round(best * 1000 / runs) / 10]; }

const GM = ['...#..G', '.#.#.XX', '.#...#.', '.###.#.', 'S....X.'], GH = GM.length, GW = GM[0].length, GDIR = [[-1, 0], [0, 1], [1, 0], [0, -1]], gStart = [4, 0];
const gAt = s => GM[s[0]][s[1]], gMan = s => abs(s[0]) + abs(s[1] - 6);
function gStep(s, a) { const r = s[0] + GDIR[a][0], c = s[1] + GDIR[a][1]; return r < 0 || c < 0 || r >= GH || c >= GW || GM[r][c] === '#' ? s : [r, c]; }
// mode 0：只有終點給分；1：靠近終點 +0.2；2：靠近 +0.2、遠離 −0.2
function qAgent(o) { return { ...o, Q: seq(GH * GW, () => [0, 0, 0, 0]), R: rng(o.seed), ep: 0, steps: [] }; }
function qTrain(A, n) {
  const { Q, R } = A;
  for (let e = 0; e < n; e++) {
    let s = gStart, t = 0;
    for (; t < 100; t++) {
      const q = Q[s[0] * GW + s[1]]; let a;
      if (R() < A.eps) a = floor(R() * 4); else { const m = max(...q), cs = [0, 1, 2, 3].filter(i => q[i] === m); a = cs[floor(R() * cs.length)]; }
      const s2 = gStep(s, a), ch = gAt(s2), done = ch === 'G' || ch === 'X', d0 = gMan(s), d1 = gMan(s2);
      let r = ch === 'G' ? 1 : ch === 'X' ? -1 : 0;
      if (A.mode === 1 && d1 < d0) r += .2;
      if (A.mode === 2) r += d1 < d0 ? .2 : d1 > d0 ? -.2 : 0;
      q[a] += .5 * (r + (done ? 0 : A.gamma * max(...Q[s2[0] * GW + s2[1]])) - q[a]); s = s2; if (done) break;
    }
    A.ep++; A.steps.push([A.ep, min(t + 1, 100)]);
  }
}
function qGreedy(A) {
  let s = gStart; const seen = new Set(), path = [s];
  for (let t = 0; t < 60; t++) {
    const k = s[0] * GW + s[1], q = A.Q[k], m = max(...q);
    if (q.every(v => v === m)) return { end: 'unknown', path };
    const a = q.indexOf(m); if (seen.has(k * 4 + a)) return { end: 'loop', path }; seen.add(k * 4 + a);
    s = gStep(s, a); path.push(s); if (gAt(s) === 'G') return { end: 'goal', path }; if (gAt(s) === 'X') return { end: 'pit', path };
  }
  return { end: 'loop', path };
}
function gDraw(g, A, X0, Y0, cs, path) {
  for (let r = 0; r < GH; r++) for (let c = 0; c < GW; c++) {
    const x = X0 + c * cs, y = Y0 + r * cs, ch = GM[r][c], q = A.Q[r * GW + c], v = max(...q), cx0 = x + cs / 2, cy0 = y + cs / 2;
    if (ch === '#') { g.rect(x, y, cs, cs, '#666'); continue; }
    g.rect(x, y, cs, cs, ch === 'X' ? '#f6c9c9' : ch === 'G' ? '#c8eedd' : v > 0 ? `rgba(37,125,224,${min(.55, .04 + v * .5)})` : '#fff', '#ddd');
    if (ch === 'X') { g.txt('坑', cx0, cy0, { a: 'center', z: 13, c: C.r, b: 1 }); continue; }
    if (ch === 'G') { g.txt('終點', cx0, cy0, { a: 'center', z: 12, b: 1 }); continue; }
    if (ch === 'S') g.txt('起點', x + 3, y + 9, { z: 10, c: C.mute });
    if (!q.every(w => w === v)) { const a = q.indexOf(v); g.arrow(cx0 - GDIR[a][1] * cs * .14, cy0 - GDIR[a][0] * cs * .14, cx0 + GDIR[a][1] * cs * .3, cy0 + GDIR[a][0] * cs * .3, '#8a8a8a', 1.5); }
  }
  if (path && path.length > 1) g.path(path.map(([r, c]) => [X0 + c * cs + cs / 2, Y0 + r * cs + cs / 2]), C.o, 3);
}
const gSay = (o, n = o.path.length - 1) => o.end === 'goal' ? `走 ${n} 步到終點。` : o.end === 'pit' ? `走 ${n} 步掉進坑裡。` : o.end === 'loop' ? `走 ${n} 步之後開始來回繞圈，到不了終點。` : n === 0 ? '在起點就不知道該往哪走（四個方向的分數一樣）。' : `走 ${n} 步之後不知道該往哪走。`;

// 小車倒立擺（擺長的一半 l、控制延遲 delay 步、每步 0.02 秒）。傾斜超過 12 度或跑出 ±2.4 公尺就算倒。
function cpRun(k, s0, p = {}, rec) {
  const l = p.l ?? .5, mp = .1, mc = 1, dt = .02, d = p.delay ?? 0, buf = Array(d).fill(0); let [x, v, th, w] = s0;
  for (let t = 0; t < 500; t++) {
    let F = clamp(k[0] * x + k[1] * v + k[2] * th + k[3] * w, -10, 10); if (d) { buf.push(F); F = buf.shift(); }
    const ct = cos(th), st = sin(th), tmp = (F + mp * l * w * w * st) / (mc + mp), a = (9.8 * st - ct * tmp) / (l * (4 / 3 - mp * ct * ct / (mc + mp))), xa = tmp - mp * l * a * ct / (mc + mp);
    x += dt * v; v += dt * xa; th += dt * w; w += dt * a; if (rec) rec.push([x, th, F]);
    if (abs(x) > 2.4 || abs(th) > .2095) return t + 1;
  }
  return 500;
}
const cpStarts = (R, n) => seq(n, () => [0, 0, 0, 0].map(() => (R() * 2 - 1) * .05));
function cpScore(k, S, P) { let s = 0; for (const p of P) for (const s0 of S) s += cpRun(k, s0, p); return s / (S.length * P.length); }
// 隨機搜尋：把參數往隨機方向推一點，比較兩邊的分數，往分數高的那邊走
function arsInit(seed, rand) { return { k: [0, 0, 0, 0], R: rng(seed), it: 0, rand, sim: 0 }; }
function arsStep(A) {
  const { R } = A, S = cpStarts(R, 3), Ps = A.rand ? seq(6, () => ({ l: .25 + R(), delay: floor(R() * 4) })) : [{}], rs = [], up = [0, 0, 0, 0];
  const dirs = seq(8, () => A.k.map(() => R.n()));
  for (const d of dirs) { const a = cpScore(A.k.map((v, i) => v + .5 * d[i]), S, Ps), b = cpScore(A.k.map((v, i) => v - .5 * d[i]), S, Ps); rs.push(a, b); d.r = a - b; }
  const m = rs.reduce((a, b) => a + b) / rs.length, sd = sqrt(rs.reduce((a, b) => a + (b - m) ** 2, 0) / rs.length) || 1;
  for (const d of dirs) for (let i = 0; i < 4; i++) up[i] += d.r * d[i];
  A.k = A.k.map((v, i) => v + .5 / (8 * sd) * up[i]); A.it++; A.sim += rs.reduce((a, b) => a + b) * S.length * Ps.length * .02;
}
const cpTest = cpStarts(rng(999), 20);

D('A2.2', '拉霸機：試新的，還是選已知最好的？', '三台機器的中獎率是 30%、50%、70%，但 AI 不知道。它每次先擲骰子：小於 ε 就隨便挑一台試試，否則選目前估計最好的那台。', u => {
  const e = u.range('ε（隨便試的比例）', 0, 1, .01, .1); let seed = 1; u.btn('再玩一次', () => seed++); const g = u.cv(300); let curve, key = -1, avg;
  u.draw(() => {
    if (!curve) curve = seq(21, i => [i / 20, bAvg(i / 20, 400)[0]]);
    if (key !== e.v) { key = e.v; avg = bAvg(e.v, 2000); }
    const o = bRun(e.v, rng(seed)), P = g.plot({ ...pane(g, 0), xr: [.5, 3.5], yr: [0, 1], xl: '第幾台', yl: '中獎率' }); P.line([], C.axis, '真正的'); P.line([], C.b, 'AI 的估計', 6);
    [.3, .5, .7].forEach((p, i) => { const bw = P.w / 3 * .5, x = P.X(i + 1) - bw / 2; g.rect(x, P.Y(p), bw, P.Y(0) - P.Y(p), null, C.axis); g.rect(x + bw * .2, P.Y(o.Q[i]), bw * .6, P.Y(0) - P.Y(o.Q[i]), C.b); g.txt(`拉 ${o.N[i]} 次`, P.X(i + 1), P.Y(max(p, o.Q[i])) - 10, { a: 'center', z: 11, c: C.mute }); });
    const Q = g.plot({ ...pane(g, 1), xr: [0, 1], yr: [.45, .75], xl: 'ε', yl: '平均每次得分' }); Q.line(curve, C.o, '不同 ε 的平均'); Q.hl(.7, '一直拉最好那台'); Q.pt(e.v, avg[0], C.o, 6);
    const most = o.N.indexOf(max(...o.N)) + 1;
    u.say(`這一局拉了 500 次，最常拉第 ${most} 台${most === 3 ? '（正是最好的那台）' : '（最好的其實是第 3 台）'}。重複 2000 局的平均：每次得 ${f2(avg[0])} 分，${avg[1].toFixed(1)}% 的局找到了最好的那台。`);
  });
});

D('A2.3', '折扣：越晚拿到的分數，算得越少', '每根長條代表「第幾步以後拿到的 1 分，現在算多少分」。γ 越小，AI 越只在乎眼前。', u => {
  const ga = u.range('γ（折扣）', 0, .99, .01, .9), g = u.cv(260);
  u.draw(() => {
    const P = g.plot({ ...wide(g), xr: [-.5, 40.5], yr: [0, 1], xl: '幾步以後', yl: '現在算幾分' });
    for (let k = 0; k <= 40; k++) { const h = ga.v ** k, bw = P.w / 41 * .7; g.rect(P.X(k) - bw / 2, P.Y(h), bw, P.Y(0) - P.Y(h), k === 10 ? C.o : C.b); }
    u.say(ga.v === 0 ? 'γ = 0：只在乎這一步拿到的分數，下一步以後的分數都算 0。' : `γ = ${f2(ga.v)}：10 步以後拿到的 1 分，現在只算 ${ga.v ** 10 < .01 ? f3(ga.v ** 10) : f2(ga.v ** 10)} 分。大約只看得到 ${round(1 / (1 - ga.v))} 步以內的事。`);
  });
});

D('A2.6', '走迷宮：看 Q 表一格一格學起來', '按「訓練」讓 AI 從起點出發，一次走一回合。格子越藍，表示從那裡出發越有希望拿到分數；灰色箭頭是目前覺得最好的方向；橘色線是照目前學到的走。', u => {
  const ga = u.range('γ（折扣）', 0, .99, .01, .9), ep = u.range('ε（隨便試的比例）', 0, .5, .01, .1); let seed = 1, A, key = '';
  const rs = () => { A = qAgent({ gamma: ga.v, eps: ep.v, mode: 0, seed }); }; rs(); key = ga.v + ',' + ep.v;
  u.onch = () => { const k = ga.v + ',' + ep.v; if (k !== key) { key = k; rs(); } };
  u.btn('訓練 10 回合', () => qTrain(A, 10)); u.btn('訓練 100 回合', () => qTrain(A, 100)); u.btn('重來', () => { seed++; rs(); }); const g = u.cv(300);
  u.draw(() => {
    const P0 = pane(g, 0), cs = min((P0.w + 40) / GW, (g.H - 50) / GH), o = qGreedy(A); gDraw(g, A, 8, 30, cs, o.path);
    const P = g.plot({ ...pane(g, 1), xr: [0, max(10, A.ep)], yr: [0, 101], xl: '回合', yl: '這回合走了幾步' }); if (A.steps.length) P.line(A.steps, C.o, '每回合步數'); P.hl(10, '最短 10 步');
    u.say(A.ep === 0 ? `γ = ${f2(ga.v)}、ε = ${f2(ep.v)}，還沒訓練。按「訓練」開始；改變 γ 或 ε 會從頭訓練。` : `γ = ${f2(ga.v)}、ε = ${f2(ep.v)}，已訓練 ${A.ep} 回合。照目前學到的走：${gSay(o)}`);
  });
});

D('A2.8', '獎勵設計：AI 會鑽漏洞', '三種給分方式都訓練 300 回合（γ = 0.95）。橘色線是 AI 學會的走法。', u => {
  const md = u.select('給分方式', ['只有到終點給分', '靠近終點就加 0.2 分', '靠近加 0.2 分，遠離扣 0.2 分']); let seed = 1; u.btn('換一組亂數重新訓練', () => { seed = seed % 5 + 1; }); const g = u.cv(280), memo = {};
  u.draw(() => {
    const k = md.v + ',' + seed; if (!memo[k]) { const A = qAgent({ gamma: .95, eps: .1, mode: md.v, seed }); qTrain(A, 300); memo[k] = A; } const A = memo[k], o = qGreedy(A);
    const cs = min((g.W - 24) / GW, (g.H - 20) / GH); gDraw(g, A, (g.W - cs * GW) / 2, 10, cs, o.path);
    u.say(`第 ${seed} 組亂數，訓練 300 回合後：${gSay(o)}`);
  });
});

D('A2.10', '看小車學會平衡', '左邊是目前學到的控制器在跑。按「訓練」，AI 會把四個增益往隨機方向推一點，看哪邊撐得比較久，就往那邊改。', u => {
  let A = arsInit(1, false), hist = [[0, cpScore(A.k, cpTest, [{}]) / 50]]; const tr = n => { for (let i = 0; i < n; i++) { arsStep(A); hist.push([A.it, cpScore(A.k, cpTest, [{}]) / 50]); } };
  u.btn('訓練 1 輪', () => tr(1)); u.btn('訓練 10 輪', () => tr(10)); u.btn('重來', () => { A = arsInit(1, false); hist = [[0, cpScore(A.k, cpTest, [{}]) / 50]]; }); const g = u.cv(300);
  let st = null, kk = null, t = 0, wait = 0;
  u.loop(dt => {
    if (kk !== A.k) { kk = A.k; st = null; }
    if (!st || wait > .8) { st = { s: [0, 0, .05, 0], rec: [], i: 0 }; cpRun(A.k, st.s, {}, st.rec); t = 0; wait = 0; }
    t += dt; st.i = min(st.rec.length - 1, floor(t / .02)); if (st.i === st.rec.length - 1) wait += dt;
    const P0 = pane(g, 0), [x, th, F] = st.rec[st.i], sc = P0.w / 5.2, X = xx => P0.x + P0.w / 2 + xx * sc, gy = P0.y + P0.h - 30;
    g.ln(X(-2.4), gy, X(2.4), gy, C.axis, 2); g.ln(X(-2.4), gy - 8, X(-2.4), gy + 8, C.r, 2); g.ln(X(2.4), gy - 8, X(2.4), gy + 8, C.r, 2);
    const cx0 = X(x), top = gy - 22; g.rect(cx0 - .25 * sc, top, .5 * sc, 18, '#ddd', C.ink); g.ln(cx0, top, cx0 + sin(th) * sc, top - cos(th) * sc, C.b, 5); g.dot(cx0, top, 4, C.ink);
    if (abs(F) > .05) g.arrow(cx0, top + 9, cx0 + F * 3, top + 9, C.o, 2);
    const fell = st.rec.length < 500 && st.i === st.rec.length - 1; g.txt(fell ? `倒了（撐了 ${f1(st.rec.length * .02)} 秒）` : `${f1((st.i + 1) * .02)} 秒`, P0.x, P0.y, { z: 13, c: fell ? C.r : C.ink });
    const P = g.plot({ ...pane(g, 1), xr: [0, max(10, A.it)], yr: [0, 10], xl: '訓練輪數', yl: '平均撐幾秒' }); P.line(hist, C.o, '20 次測試的平均');
    const s = hist.at(-1)[1], sg = (v, n, first) => (v < 0 ? (first ? '−' : ' − ') : first ? '' : ' + ') + f1(abs(v)) + n, kt = `u = ${sg(A.k[0], 'x', 1)}${sg(A.k[1], 'v')}${sg(A.k[2], 'θ')}${sg(A.k[3], 'ω')}`;
    u.say(A.it === 0 ? `還沒訓練：四個增益都是 0，小車不會動，擺一下就倒了。平均撐 ${f1(s)} 秒（滿分 10 秒）。` : `已訓練 ${A.it} 輪，共試了 ${A.it * 48} 回合（約 ${round(A.sim / 60)} 分鐘的模擬時間）。平均撐 ${f1(s)} 秒（滿分 10 秒）。學到的控制器：${kt}。`);
  });
});

D('A2.12', '換一台機器人，還站得住嗎？', '先在模擬器裡訓練 80 輪，再拿到 35 種不同的「真實世界」測試：擺的長度不同、馬達命令晚一點才生效。綠色代表 20 次都撐滿 10 秒；紅色寫的是 20 次的平均秒數。', u => {
  const md = u.select('訓練方式', ['只在一種設定下訓練', '每輪隨機換 6 種設定訓練']), g = u.cv(320), memo = {}, Ls = [.25, .5, .75, 1, 1.25, 1.5, 2], Ds = [0, 1, 2, 3, 4];
  u.draw(() => {
    if (!memo[md.v]) { const A = arsInit(1, md.v === 1); for (let i = 0; i < 80; i++) arsStep(A); memo[md.v] = { k: A.k, cell: Ls.map(l => Ds.map(d => cpScore(A.k, cpTest, [{ l, delay: d }]) / 50)) }; }
    const M = memo[md.v], L0 = 92, T0 = 46, cw = (g.W - L0 - 12) / Ds.length, ch = (g.H - T0 - 12) / Ls.length; let pass = 0;
    g.txt('馬達延遲 →', L0, 12, { z: 12, c: C.mute }); g.txt('擺長', 8, T0 - 10, { z: 12, c: C.mute });
    Ds.forEach((d, j) => g.txt(`${d * 20} ms`, L0 + (j + .5) * cw, 32, { a: 'center', z: 12 }));
    Ls.forEach((l, i) => { g.txt(`${f1(2 * l)} m`, 8, T0 + (i + .5) * ch, { z: 12 }); Ds.forEach((d, j) => { const v = M.cell[i][j], ok = v >= 10; if (ok) pass++; const x = L0 + j * cw, y = T0 + i * ch; g.rect(x + 2, y + 2, cw - 4, ch - 4, ok ? '#c8eedd' : '#f6d5d5'); g.txt(ok ? "站住" : `平均 ${f1(v)} 秒`, x + cw / 2, y + ch / 2, { a: 'center', z: 12, c: ok ? C.ink : C.r }); }); });
    if (md.v === 0) g.rect(L0 + 2, T0 + 1 * ch + 2, cw - 4, ch - 4, null, C.ink); else g.rect(L0 + 1, T0 + 1, cw * 4 - 2, ch * 5 - 2, null, C.ink);
    u.say(`黑框是訓練時用過的設定。35 種情況裡，${pass} 種站得住。`);
  });
});
