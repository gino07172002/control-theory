// 模仿學習示範共用：從上往下看的小車，每步前進 0.1 公尺，動作是這一步方向盤轉多少（最多 ±0.15 弧度）。
// 狀態：位置 x（左右）、y（前進的距離）與車頭方向 h（0 是正前方）。開到 y = 10 就算到終點。
const IA = .15, IV = .1, IMAX = 160, IK = 5;
const roadW = { c: y => .8 * sin(2 * PI * y / 10), hw: .5 };
const rockW = { c: () => 0, hw: 2, rock: [0, 5, .7] };
function iHit(W, x, y) { if (abs(x - W.c(y)) > W.hw) return true; const k = W.rock; return !!k && hypot(x - k[0], y - k[1]) < k[2]; }
// 專家：朝前方 0.6 公尺處的目標線開。side 是 −1 或 +1 時，在 y = 4～7 之間從石頭的一邊繞過。
function iExpert(W, side = 0) {
  const T = y => W.c(y) + side * 1.3 * (y < 4 || y > 7 ? 0 : sin(PI * (y - 4) / 3));
  return (x, y, h) => { const ly = y + .6; return clamp(atan2(T(ly) - x, ly - y) - h, -IA, IA); };
}
function iMove(s, a, R, sig) { const h = s[2] + a + sig * R.n(); return [s[0] + IV * sin(h), s[1] + IV * cos(h), h]; }
// 開一趟：pol(x, y, h) 給動作，sig 是每一步方向的小誤差。
function iRun(W, pol, s0, R, sig = .03) {
  let s = s0; const path = [s];
  for (let k = 0; k < IMAX && s[1] < 10; k++) { s = iMove(s, clamp(pol(...s), -IA, IA), R, sig); path.push(s); if (iHit(W, s[0], s[1])) return { path, ok: false }; }
  return { path, ok: s[1] >= 10 };
}
// 收集一條示範，記下每一步的（狀態, 專家動作）。push 不是 0 時，實際執行的方向盤會被故意推偏，但記下的仍是專家當下的動作。
function iDemo(W, ex, s0, R, push = 0, sig = .005) {
  let s = s0; const D = [];
  for (let k = 0; k < IMAX && s[1] < 10; k++) { const a = ex(...s); D.push([...s, a]); s = iMove(s, clamp(a + push * R.n(), -IA, IA), R, sig); if (iHit(W, s[0], s[1])) break; }
  return D;
}
// 模仿：在示範資料裡找 5 筆最像現在的情況，把它們的動作平均。
const iIn = (x, y, h) => [x / 2, y / 5, h * 2];
function iNear(D, x, y, h, k = IK) {
  const q = iIn(x, y, h), best = [];
  for (let i = 0; i < D.length; i++) {
    const p = iIn(D[i][0], D[i][1], D[i][2]), d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
    if (best.length < k || d < best[best.length - 1][0]) { best.push([d, i]); best.sort((a, b) => a[0] - b[0]); if (best.length > k) best.pop(); }
  }
  return best.map(b => b[1]);
}
const iKnn = D => (x, y, h) => { const n = iNear(D, x, y, h); return n.reduce((s, i) => s + D[i][3], 0) / n.length; };
const iStart = (W, R, off = .3, hd = .3) => [W.c(0) + (R() * 2 - 1) * off, 0, (R() * 2 - 1) * hd];
// 測試：固定的 20 個起點，起點位置與車頭方向都有一點偏差。
function iTest(W, pol) { const R = rng(7); return seq(20, () => iRun(W, pol, iStart(W, R), R)); }
// 收集 n 條示範。push 是故意推偏的大小；推偏時起點也隨機，否則每次都從正中間、正前方出發。
function iDemos(W, n, push, seed, side = () => 0) { const R = rng(seed); return seq(n, i => iDemo(W, iExpert(W, side(i)), push ? iStart(W, R, .2, .2) : [W.c(0), 0, 0], R, push)); }
// 把一筆筆資料接成線：每條示範是一個陣列
const iFlat = Ds => Ds.flat();
const iOk = rs => rs.filter(r => r.ok).length;
// 地圖畫成橫的：小車從左往右開。回傳把世界座標換成畫面座標的函式。
function iMap(g, W, x0, y0, w, h) {
  const half = W.rock ? 2.2 : 1.5, sc = min(w / 10.8, h / (2 * half)), L = x0 + (w - 10.8 * sc) / 2 + .4 * sc, M = y0 + h / 2;
  const P = (x, y) => [L + y * sc, M + x * sc];
  g.rect(L - .4 * sc, M - half * sc, 10.8 * sc, 2 * half * sc, '#d9d9d9');
  const top = seq(109, i => P(W.c(i / 10 - .4) - W.hw, i / 10 - .4)), bot = seq(109, i => P(W.c(i / 10 - .4) + W.hw, i / 10 - .4)).reverse();
  g.path([...top, ...bot], null, 0, null, '#fff', true);
  if (W.rock) { const [rx, ry, rr] = W.rock, p = P(rx, ry); g.circ(p[0], p[1], rr * sc, '#777', 1.5, '#999'); g.txt('石頭', p[0], p[1], { a: 'center', z: 12, c: '#fff', b: 1 }); }
  g.ln(...P(-half, 10), ...P(half, 10), C.g, 3); g.txt('終點', ...P(-half + .25, 10.15), { z: 11, c: C.g });
  g.txt('起點', ...P(-half + .25, -.35), { z: 11, c: C.mute });
  return { P, sc, line: (path, col, w = 2) => g.path(path.map(s => P(s[0], s[1])), col, w) };
}
// 畫示範（藍）與 AI 的 20 趟（綠：到終點，紅：撞出去）
function iShow(m, g, Ds, rs) {
  for (const D of Ds) if (D.length > 1) m.line(D, 'rgba(37,125,224,.55)', 2);
  for (const r of rs || []) { m.line(r.path, r.ok ? 'rgba(0,184,148,.8)' : 'rgba(208,59,59,.8)', 1.5); if (!r.ok) { const e = r.path.at(-1), p = m.P(e[0], e[1]); g.dot(p[0], p[1], 3, C.r, false); } }
}
const iSayRuns = rs => `AI 從 20 個稍微偏一點的起點出發，${iOk(rs)} 次開到終點。`;
// 把滑鼠畫的線變成一條示範：小車沿著這條線開，記下每一步的（狀態, 方向盤）。
function iFollow(W, pts) {
  const P = [pts[0]]; for (const p of pts) { while (hypot(p[0] - P.at(-1)[0], p[1] - P.at(-1)[1]) >= IV) { const q = P.at(-1), d = hypot(p[0] - q[0], p[1] - q[1]); P.push([q[0] + (p[0] - q[0]) * IV / d, q[1] + (p[1] - q[1]) * IV / d]); } }
  if (P.length < 8) return [];
  const T = j => P[min(P.length - 1, j)], h0 = atan2(T(4)[0] - P[0][0], T(4)[1] - P[0][1]); let s = [P[0][0], P[0][1], h0], j = 0; const D = [];
  for (let k = 0; k < IMAX * 2 && j < P.length - 2 && s[1] < 10; k++) {
    let bj = j; for (let i = j; i < min(P.length, j + 12); i++) if (hypot(P[i][0] - s[0], P[i][1] - s[1]) < hypot(P[bj][0] - s[0], P[bj][1] - s[1])) bj = i; j = bj;
    const t = T(j + 6), a = clamp(atan2(t[0] - s[0], t[1] - s[1]) - s[2], -IA, IA); D.push([...s, a]);
    const h = s[2] + a; s = [s[0] + IV * sin(h), s[1] + IV * cos(h), h]; if (iHit(W, s[0], s[1])) break;
  }
  return D;
}

D('A3.3', '你示範，AI 學', '在地圖上從左邊的起點往右邊畫一條路線，就是一條示範；畫在白色的路上。也可以按「加一條電腦示範」。AI 會在示範裡找 5 筆最像現在的情況，照它們的平均來轉方向盤。', u => {
  let Ds = [], stroke = null, rs = null, key = '', nb = 0; const g = u.cv(260);
  u.btn('加一條電腦示範', () => { nb++; Ds.push(...iDemos(roadW, 1, .1, nb)); }); u.btn('全部清除', () => { Ds = []; nb = 0; });
  let m = null;
  u.drag((px, py, t) => { if (!m) return; const y = (px - m.P(0, 0)[0]) / m.sc, x = (py - m.P(0, 0)[1]) / m.sc; if (t === 'down') stroke = [[x, y]]; else if (stroke) stroke.push([x, y]); }, true);
  u.loop(() => {
    if (stroke && !u.hold) { const D = iFollow(roadW, stroke); if (D.length > 1) Ds.push(D); stroke = null; }
    const k = Ds.length + ',' + Ds.reduce((a, D) => a + D.length, 0); if (k !== key) { key = k; rs = Ds.length ? iTest(roadW, iKnn(iFlat(Ds))) : null; }
    m = iMap(g, roadW, 8, 8, g.W - 16, g.H - 16); iShow(m, g, Ds, rs); if (stroke) g.path(stroke.map(p => m.P(p[0], p[1])), C.o, 3);
    u.say(Ds.length ? `已有 ${Ds.length} 條示範，共 ${iFlat(Ds).length} 筆資料。${iSayRuns(rs)}` : '還沒有示範。從左邊的起點，沿著白色的路往右畫一條線；或按「加一條電腦示範」。');
  });
});

D('A3.5', '示範要包含「偏了怎麼拉回來」', '藍線是示範，綠線和紅線是 AI 自己開的 20 趟。比較兩種示範方式，再改改示範條數。', u => {
  const md = u.select('示範方式', ['每次都從正中間出發，開得很穩', '起點不固定，開的時候故意偏一點再拉回來']), n = u.range('示範條數', 1, 20, 1, 3), g = u.cv(260), memo = {};
  u.draw(() => {
    const k = md.v + ',' + n.v; if (!memo[k]) { const Ds = iDemos(roadW, n.v, md.v ? .1 : 0, 1); memo[k] = { Ds, rs: iTest(roadW, iKnn(iFlat(Ds))) }; }
    const M = memo[k]; iShow(iMap(g, roadW, 8, 8, g.W - 16, g.H - 16), g, M.Ds, M.rs);
    u.say(`${n.v} 條示範，共 ${iFlat(M.Ds).length} 筆資料。${iSayRuns(M.rs)}`);
  });
});

D('A3.6', 'DAgger：讓 AI 自己開，專家在旁邊補答案', '一開始只有 3 條「開得很穩」的示範。每按一次，AI 自己開 3 趟（橘線），專家替它經過的每個位置補上「這時候該怎麼轉」，加進資料後再測 20 趟。', u => {
  let D, R, hist, last; const rs0 = () => { D = iFlat(iDemos(roadW, 3, 0, 1)); R = rng(501); last = []; hist = [iOk(iTest(roadW, iKnn(D)))]; }; rs0();
  const ex = iExpert(roadW);
  u.btn('讓 AI 開 3 趟，專家補答案', () => { const pol = iKnn(D); last = seq(3, () => iRun(roadW, pol, iStart(roadW, R), R)); for (const o of last) for (const s of o.path.slice(0, -1)) D.push([...s, ex(...s)]); hist.push(iOk(iTest(roadW, iKnn(D)))); });
  u.btn('重來', rs0); const g = u.cv(260); let memo = null;
  u.draw(() => {
    if (!memo || memo.n !== D.length) memo = { n: D.length, rs: iTest(roadW, iKnn(D)) };
    const m = iMap(g, roadW, 8, 8, g.W - 16, g.H - 16); iShow(m, g, [], memo.rs); for (const o of last) m.line(o.path, C.o, 2.5);
    u.say(`第 ${hist.length - 1} 輪，資料共 ${D.length} 筆。20 趟到終點的次數：${hist.map((v, i) => `第 ${i} 輪 ${v} 次`).join('、')}。`);
  });
});

D('A3.8', '同一個地方，兩種做法', '10 條示範都在石頭前才決定往哪邊繞。左右各半時，AI 找到的 5 筆示範裡可能有左也有右，平均之後就直直往前。', u => {
  const md = u.select('示範', ['5 條往左繞、5 條往右繞', '10 條都往左繞']), g = u.cv(280), memo = {};
  u.draw(() => {
    if (!memo[md.v]) { const Ds = iDemos(rockW, 10, .1, 1, i => md.v ? -1 : i % 2 ? 1 : -1), D = iFlat(Ds), nb = iNear(D, 0, 4.4, 0); memo[md.v] = { Ds, rs: iTest(rockW, iKnn(D)), L: nb.filter(i => D[i][3] < -.01).length, Rt: nb.filter(i => D[i][3] > .01).length, avg: iKnn(D)(0, 4.4, 0) }; }
    const M = memo[md.v]; iShow(iMap(g, rockW, 8, 8, g.W - 16, g.H - 16), g, M.Ds, M.rs);
    u.say(`${iSayRuns(M.rs)}車子開到石頭正前方時，最像的 5 筆示範裡，${M.L} 筆往左轉、${M.Rt} 筆往右轉；平均起來往${M.avg < 0 ? "左" : "右"}轉 ${f1(abs(M.avg) * 180 / PI)}°（每一步最多可以轉 9°）。`);
  });
});

D('A3.9', '動作和畫面的時間要對齊', '每一步是 0.1 秒。如果記錄時，動作和當時的狀態差了幾步，AI 學到的就是「早了」或「晚了」的動作。下圖是第一條示範的前 3 秒：灰線是當時真正的動作，橘線是記下來的。', u => {
  const sh = u.range('動作記錄晚了（負的是早了）', -.3, .3, .1, 0, ' 秒'), g = u.cv(380), memo = {}, base = iDemos(roadW, 10, .1, 1);
  u.draw(() => {
    const d = round(sh.v * 10), k = d; if (!memo[k]) { const Ds = base.map(D => D.map((p, i) => [p[0], p[1], p[2], D[clamp(i - d, 0, D.length - 1)][3]])); memo[k] = { Ds, rs: iTest(roadW, iKnn(iFlat(Ds))) }; }
    const M = memo[k], mh = g.H * .55; iShow(iMap(g, roadW, 8, 6, g.W - 16, mh - 12), g, [], M.rs);
    const P = g.plot({ ...wide(g, mh + 24, g.H - mh - 60), xr: [0, 3], yr: [-10, 10], xl: '時間（秒）', yl: '這一步轉幾度' }), deg = D => D.slice(0, 31).map((p, i) => [i * .1, p[3] * 180 / PI]);
    P.line(deg(base[0]), C.axis, '真正的動作', 2); P.line(deg(M.Ds[0]), C.o, '記下來的', 2, [5, 4]);
    u.say(`${d === 0 ? '時間對齊。' : `動作記錄${d > 0 ? '晚' : '早'}了 ${f1(abs(d) * .1)} 秒。`}${iSayRuns(M.rs)}`);
  });
});
