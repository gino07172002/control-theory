// ROS 2 篇第五章：估測、Nav2、MoveIt 2
// R5.3：底盤繞 4 × 4 m 走一圈（直走 0.5 m/s、原地轉 0.5 rad/s）。轉彎時輪子打滑，輪子算出的轉向少 15%。
// IMU 的轉向誤差 0.02 rad/s（照實際填）。融合時，兩邊依「訊息裡填的誤差」分配信任：誤差填得越小，越被相信。
const R5SO = [.001, .01, .05, .1];
function r5Loop(so, seed = 7) {
  const R = rng(seed), gn = () => { let a = 0; for (let i = 0; i < 12; i++) a += R(); return a - 6; };
  const dt = .02, segs = [], tr = [], es = []; for (let k = 0; k < 4; k++) { segs.push([.5, 0, 8]); segs.push([0, .5, PI / 2 / .5]); }
  let x = 0, y = 0, th = 0, ex = 0, ey = 0, et = 0; const wo = 1 / (so * so), wi = 1 / (.02 * .02);
  for (const [v, w, T] of segs) for (let t = 0; t < T - 1e-9; t += dt) {
    x += v * cos(th) * dt; y += v * sin(th) * dt; th += w * dt;
    const wf = (w * .85 * wo + (w + .02 * gn() + .0005) * wi) / (wo + wi);
    ex += v * cos(et) * dt; ey += v * sin(et) * dt; et += wf * dt;
    tr.push([x, y]); es.push([ex, ey]);
  }
  return { tr, es, pe: hypot(ex - x, ey - y), he: (et - th) * 180 / PI };
}
D('R5.3', '訊息裡的誤差填錯：融合定位相信了打滑的輪子', '底盤繞 4 × 4 公尺走一圈，轉彎時輪子打滑，輪子算出的轉向少了 15%。IMU 比較準。融合節點會照「訊息裡填的誤差」決定相信誰。輪子的驅動程式把誤差填成多少？', u => {
  const so = u.select('輪子里程計填的轉向誤差', ['0.001 rad/s（填太小）', '0.01 rad/s', '0.05 rad/s', '0.1 rad/s（照實際）'], 0), g = u.cv(300);
  u.draw(() => {
    const r = r5Loop(R5SO[so.v]), S = min((g.W - 60) / 7.5, 240 / 5.5), X = x => g.W / 2 - 2 * S + x * S, Y = y => 260 - y * S;
    g.path(r.tr.map(p => [X(p[0]), Y(p[1])]), C.axis, 3); g.path(r.es.map(p => [X(p[0]), Y(p[1])]), C.b, 2);
    g.dot(X(0), Y(0), 5, C.ink); g.txt('起點', X(0) - 8, Y(0) + 4, { a: 'right', z: 11, c: C.mute });
    const e = r.es[r.es.length - 1]; g.dot(X(e[0]), Y(e[1]), 5, C.r); g.txt('融合結果認為的終點', X(e[0]) + 8, Y(e[1]) + 12, { z: 11, c: C.r });
    g.ln(14, 16, 34, 16, C.axis, 3); g.txt('真正走的路', 40, 16, { z: 11, c: C.mute }); g.ln(120, 16, 140, 16, C.b, 2); g.txt('融合定位算出的路', 146, 16, { z: 11, c: C.mute });
    u.say(`走完一圈：融合定位認為的位置偏了 ${round(r.pe * 100)} cm，方向偏了 ${f1(abs(r.he))}°。${so.v === 0 ? '輪子說自己很準，融合節點就幾乎只相信輪子。' : so.v === 3 ? '輪子照實際填誤差，融合節點主要相信 IMU 的轉向。' : '誤差填得越小，輪子的打滑越被當真。'}`);
  });
});

// R5.6：8 × 5 m 的兩個房間，中間的牆有一道 0.4 m 的窄縫和一道 0.8 m 的門。真正的機器人半徑 0.25 m。
// 代價地圖：離障礙物比「設定的半徑」近的格子不能走；從設定的半徑到膨脹半徑之間，代價隨距離指數下降（係數 10）。
// 規劃器：8 方向的 Dijkstra，每一步的成本 = 長度 ×（1 + 代價 / 50）。這是簡化的規劃器，不是 Nav2 的原始碼。
const R5C = .05, R5W = 160, R5H = 100, R5REAL = .25;
let r5M = null;
const r5Map = () => r5M || (r5M = (() => {
  const occ = new Uint8Array(R5W * R5H), set = (x0, y0, x1, y1) => { for (let i = floor(x0 / R5C + 1e-9); i < Math.ceil(x1 / R5C - 1e-9); i++) for (let j = floor(y0 / R5C + 1e-9); j < Math.ceil(y1 / R5C - 1e-9); j++) if (i >= 0 && j >= 0 && i < R5W && j < R5H) occ[j * R5W + i] = 1; };
  set(0, 0, 8, .05); set(0, 4.95, 8, 5); set(0, 0, .05, 5); set(7.95, 0, 8, 5);
  set(3.95, 0, 4.05, 2.3); set(3.95, 2.7, 4.05, 3.8); set(3.95, 4.6, 4.05, 5); set(1.5, 3.2, 2.6, 3.6);
  const obs = []; for (let k = 0; k < R5W * R5H; k++) if (occ[k]) obs.push([k % R5W, floor(k / R5W)]);
  const dist = new Float32Array(R5W * R5H);
  for (let j = 0; j < R5H; j++) for (let i = 0; i < R5W; i++) { let m = 99; for (const [a, b] of obs) { const d = (a - i) * (a - i) + (b - j) * (b - j); if (d < m) m = d; } dist[j * R5W + i] = sqrt(m) * R5C; }
  return { occ, dist };
})());
const r5Memo = {};
function r5Plan(rad, infl) {
  const key = rad + '/' + infl; if (r5Memo[key]) return r5Memo[key];
  const { dist } = r5Map(), N = R5W * R5H, cost = new Float32Array(N);
  for (let q = 0; q < N; q++) { const d = dist[q]; cost[q] = d < rad - 1e-6 ? Infinity : d <= infl ? 252 * exp(-10 * (d - rad)) : 0; }
  const si = round(1.5 / R5C) * R5W + round(1 / R5C), gi = round(1.5 / R5C) * R5W + round(7 / R5C), D = new Float64Array(N).fill(Infinity), P = new Int32Array(N).fill(-1), hp = [[0, si]]; D[si] = 0;
  const push = x => { hp.push(x); let i = hp.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (hp[p][0] <= hp[i][0]) break; [hp[p], hp[i]] = [hp[i], hp[p]]; i = p; } };
  const pop = () => { const t = hp[0], l = hp.pop(); if (hp.length) { hp[0] = l; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < hp.length && hp[a][0] < hp[m][0]) m = a; if (b < hp.length && hp[b][0] < hp[m][0]) m = b; if (m === i) break; [hp[m], hp[i]] = [hp[i], hp[m]]; i = m; } } return t; };
  while (hp.length) {
    const [d, q] = pop(); if (d > D[q]) continue; const qi = q % R5W, qj = floor(q / R5W);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue; const vi = qi + di, vj = qj + dj; if (vi < 0 || vj < 0 || vi >= R5W || vj >= R5H) continue;
      const v = vj * R5W + vi; if (cost[v] === Infinity) continue; const nd = d + hypot(di, dj) * (1 + cost[v] / 50); if (nd < D[v]) { D[v] = nd; P[v] = q; push([nd, v]); }
    }
  }
  let res;
  if (D[gi] === Infinity) res = { path: null, cost };
  else {
    const path = []; for (let v = gi; v >= 0; v = P[v]) path.push(v); path.reverse();
    const md = min(...path.map(v => dist[v])), mo = min(...path.filter(v => abs((v % R5W) * R5C - 4) > .3).map(v => dist[v]));
    res = { path, cost, gap: path.some(v => abs((v % R5W) * R5C - 4) < .1 && floor(v / R5W) * R5C < 2.8), md, mo, len: path.length };
  }
  return (r5Memo[key] = res);
}
const R5RAD = [.15, .25, .45];
D('R5.6', '代價地圖：機器人半徑與膨脹半徑設錯會怎樣', '機器人要從左邊房間開到右邊房間。中間的牆有一道 0.4 m 的窄縫和一道 0.8 m 的門；真正的機器人直徑 0.5 m。紅色是不能走的格子，橘色是代價高、盡量不走的格子。（簡化的規劃器）', u => {
  const rd = u.select('設定的機器人半徑', ['0.15 m（寫小了）', '0.25 m（正確）', '0.45 m（寫大了）'], 1), inf = u.range('膨脹半徑', .25, .8, .05, .55, ' m'), g = u.cv(320);
  u.draw(() => {
    const rad = R5RAD[rd.v], r = r5Plan(rad, max(rad, round(inf.v * 100) / 100)), S = min((g.W - 20) / 8, 290 / 5), ox = (g.W - 8 * S) / 2, X = i => ox + i * R5C * S, Y = j => 300 - j * R5C * S, cs = R5C * S + .5;
    for (let j = 0; j < R5H; j++) for (let i = 0; i < R5W; i++) {
      const q = j * R5W + i, c = r.cost[q];
      if (r5Map().occ[q]) g.rect(X(i), Y(j + 1), cs, cs, C.ink); else if (c === Infinity) g.rect(X(i), Y(j + 1), cs, cs, '#f3b6b6'); else if (c > 1) g.rect(X(i), Y(j + 1), cs, cs, `rgba(244,114,48,${min(.55, c / 252 * .55 + .05)})`);
    }
    if (r.path) g.path(r.path.map(v => [X((v % R5W) + .5), Y(floor(v / R5W) + .5)]), r.gap ? C.r : C.b, 3);
    g.dot(X(20.5), Y(30.5), 6, C.g); g.txt('起點', X(20.5), Y(30.5) + 16, { a: 'center', z: 11 }); g.dot(X(140.5), Y(30.5), 6, C.g); g.txt('終點', X(140.5), Y(30.5) + 16, { a: 'center', z: 11 });
    g.txt('窄縫 0.4 m →', X(76), Y(50), { a: 'right', z: 11, c: C.ink }); g.txt('門 0.8 m →', X(76), Y(84), { a: 'right', z: 11, c: C.ink });
    const m = r.path ? round((r.mo - R5REAL) * 100) : 0;
    u.say(!r.path ? '結果：找不到路。半徑寫大了，連 0.8 m 的門都被當成過不去。' : r.gap ? '結果：規劃走窄縫，但真正的機器人比設定的大，會卡在窄縫撞牆。' : `結果：從門通過。門以外的地方，機器人邊緣離牆最近 ${m} cm。${m < 10 ? '膨脹半徑太小，路徑貼著障礙物走，定位差一點就會擦到。' : ''}`);
  });
});
