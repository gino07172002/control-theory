// ROS 2 篇第二章：機器人描述、TF2、座標的時間
// R2.3：URDF 裡光達的安裝角度或位置寫錯一點。機器人在房間中央原地轉一圈，把每一圈的光達點畫在地圖上。
const R2X = 2.5, R2Y = 1.5, R2L = .25; // 房間半寬、半高（m）；光達裝在底盤前方 0.25 m
function r2Ray(ox, oy, a) { // 從 (ox,oy) 沿角度 a 打到牆的距離
  const c = cos(a), s = sin(a); let d = 1e9;
  if (c > 1e-9) d = min(d, (R2X - ox) / c); if (c < -1e-9) d = min(d, (-R2X - ox) / c);
  if (s > 1e-9) d = min(d, (R2Y - oy) / s); if (s < -1e-9) d = min(d, (-R2Y - oy) / s);
  return d;
}
function r2Scan(dYaw, dPos) {
  const pts = [], bin = {}; let errMax = 0;
  for (let h = 0; h < 24; h++) {
    const psi = h / 24 * 2 * PI, cp = cos(psi), sp = sin(psi), lx = R2L * cp, ly = R2L * sp, bl = R2L + dPos, bx = bl * cp, by = bl * sp;
    for (let j = 0; j < 120; j++) {
      const a = j / 120 * 2 * PI, d = r2Ray(lx, ly, psi + a), tx = lx + d * cos(psi + a), ty = ly + d * sin(psi + a);
      const ex = bx + d * cos(psi + a + dYaw), ey = by + d * sin(psi + a + dYaw);
      pts.push([ex, ey]); errMax = max(errMax, hypot(ex - tx, ey - ty));
      if (tx > R2X - 1e-6) { const b = bin[round(ty * 10)] || (bin[round(ty * 10)] = [1e9, -1e9]); b[0] = min(b[0], ex); b[1] = max(b[1], ex); }
    }
  }
  return { pts, errMax, thick: max(...Object.values(bin).map(b => b[1] - b[0])) };
}
D('R2.3', '光達裝歪一點：地圖會跑掉，也會變糊', '機器人在房間中央原地轉一圈。URDF 裡寫的光達安裝角度或位置和實際差一點，算出來的牆就不在原來的地方。藍點是算出來的牆，灰線是真正的牆。', u => {
  const ya = u.range('安裝角度寫錯', 0, 5, .5, 2, '°'), po = u.range('安裝位置寫錯', 0, 10, 1, 0, ' cm'), g = u.cv(300);
  u.draw(() => {
    const r = r2Scan(ya.v * PI / 180, po.v / 100), S = min((g.W - 40) / (2 * R2X + .6), 250 / (2 * R2Y + .6)), X = x => g.W / 2 + x * S, Y = y => 145 - y * S;
    g.path([[X(-R2X), Y(-R2Y)], [X(R2X), Y(-R2Y)], [X(R2X), Y(R2Y)], [X(-R2X), Y(R2Y)]], C.axis, 2, null, null, true);
    r.pts.forEach(p => g.dot(X(p[0]), Y(p[1]), 1.6, C.b, false));
    g.circ(X(0), Y(0), .3 * S, C.ink, 1.5, '#fff'); g.circ(X(0), Y(0), R2L * S, C.mute, 1, null); g.txt('原地轉一圈', X(0), Y(0) + .3 * S + 12, { a: 'center', z: 11, c: C.mute });
    u.say(`算出來的牆點最多偏了 ${f1(r.errMax * 100)} cm；右邊那面牆的點散開成 ${f1(r.thick * 100)} cm 厚。${ya.v + po.v === 0 ? '描述正確時，牆是一條細線。' : po.v > 0 ? '位置寫錯，誤差跟著機器人轉，牆變糊。' : '角度寫錯，越遠的牆偏越多。'}`);
  });
});

// R2.10、R2.11：機器人每秒轉 w 弧度，手臂上的相機看到桌上的杯子。
// 影像在 ti 拍下，偵測花 det 秒；把杯子從相機座標換到地面座標時，要用某一個時間的底盤座標。
const R2CUP = [.9, .3], R2CAM = .2;
const r2Cam = (t, w) => { const y = w * t, c = cos(y), s = sin(y), dx = R2CUP[0] - c * R2CAM, dy = R2CUP[1] - s * R2CAM; return [c * dx + s * dy, -s * dx + c * dy]; };
const r2Odom = (p, y) => { const c = cos(y), s = sin(y), q = [p[0] + R2CAM, p[1]]; return [c * q[0] - s * q[1], s * q[0] + c * q[1]]; };
const r2Err = (p, y) => { const e = r2Odom(p, y); return hypot(e[0] - R2CUP[0], e[1] - R2CUP[1]); };
D('R2.10', '查座標時，要用哪一個時間', '機器人原地轉，相機在某一刻拍到杯子；影像處理完，才把杯子的位置換算到地面座標。換算時用「現在」的底盤方向，還是「拍照那一刻」的方向？', u => {
  const qt = u.select('換算時用', ['最新的座標（現在）', '拍照那一刻的座標'], 0), w = u.range('機器人轉速', 0, 1, .1, .6, ' rad/s'), dl = u.range('影像處理時間', 0, 300, 10, 200, ' ms'), g = u.cv(300);
  u.draw(() => {
    const ti = 1, tq = ti + dl.v / 1000, p = r2Cam(ti, w.v), yq = qt.v ? w.v * ti : w.v * tq, est = r2Odom(p, yq), err = r2Err(p, yq);
    const S = min(g.W * .55, 250), X = x => g.W * .3 + x * S, Y = y => 190 - y * S;
    const robot = (y, col, fill) => { g.circ(X(0), Y(0), .18 * S, col, 1.5, fill); g.ln(X(0), Y(0), X(cos(y) * R2CAM), Y(sin(y) * R2CAM), col, 3); g.dot(X(cos(y) * R2CAM), Y(sin(y) * R2CAM), 4, col); };
    robot(w.v * ti, C.axis, '#f4f4f4'); robot(w.v * tq, C.ink, null);
    const c0 = [cos(w.v * ti) * R2CAM, sin(w.v * ti) * R2CAM]; g.ln(X(c0[0]), Y(c0[1]), X(R2CUP[0]), Y(R2CUP[1]), C.axis, 1, [4, 3]);
    g.circ(X(R2CUP[0]), Y(R2CUP[1]), 9, C.g, 2.5, '#dff7ef'); g.txt('杯子（真的）', X(R2CUP[0]) + 14, Y(R2CUP[1]) + 6, { z: 11, c: C.g });
    g.ln(X(est[0]) - 7, Y(est[1]) - 7, X(est[0]) + 7, Y(est[1]) + 7, C.r, 2.5); g.ln(X(est[0]) - 7, Y(est[1]) + 7, X(est[0]) + 7, Y(est[1]) - 7, C.r, 2.5);
    if (err > .005) g.txt('手臂要去抓的位置', X(est[0]) - 12, Y(est[1]) - 10, { a: 'right', z: 11, c: C.r });
    g.txt('灰色：拍照那一刻　黑色：處理完的現在', 12, 285, { z: 11, c: C.mute });
    u.say(`手臂要去抓的位置和真正的杯子差 ${f1(err * 100)} cm。${qt.v ? '用拍照那一刻的座標，機器人怎麼轉都對得上。' : w.v === 0 ? '機器人沒在動，用哪個時間都一樣。' : '處理影像的這段時間，機器人又轉了一點，用「現在」的方向去換算就偏了。'}`);
  });
});

// R2.11：座標（TF）每 1/hz 秒發一次，送到要 10 ms。偵測只要 20 ms，常常比座標先到。
const R2DET = .02, R2LAT = .01, R2W = .6, R2N = 200, R2WAIT = .1;
const r2Ti = k => 1 + k * .1 + (k * .0137 % .05);
function r2Img(k, hz, mode) {
  const ti = r2Ti(k), P = 1 / hz, ready = ti + R2DET, p = r2Cam(ti, R2W);
  const need = Math.ceil(ti / P - 1e-9) * P + R2LAT, last = floor((ready - R2LAT) / P + 1e-9) * P; // need：拍照時間之後第一筆座標送到的時間；last：處理完時手上最新一筆座標的時間
  if (need <= ready + 1e-9) return { ti, ready, use: ready, err: r2Err(p, R2W * ti), ok: true, need, last };
  if (mode === 1 && need - ready <= R2WAIT) return { ti, ready, use: need, err: r2Err(p, R2W * ti), ok: true, need, last };
  if (mode === 2) return { ti, ready, use: ready, err: r2Err(p, R2W * last), ok: true, need, last, old: true };
  return { ti, ready, use: ready, ok: false, need, last };
}
function r2ImgStat(hz, mode) {
  const r = seq(R2N, k => r2Img(k, hz, mode)), u = r.filter(x => x.ok), m = (a, f) => a.length ? a.reduce((s, x) => s + f(x), 0) / a.length : 0;
  return { used: u.length, wait: m(u, x => x.use - x.ready), err: m(u, x => x.err) };
}
D('R2.11', '影像到了，座標還沒到', '偵測只花 20 毫秒，處理完時，拍照那一刻的底盤座標常常還在路上。這時候查座標，tf2 會回報「要外插到未來」而查不到。三種處理方法，各有代價。', u => {
  const hz = u.select('底盤座標每秒發布', ['50 次', '10 次'], 0), md = u.select('查不到時', ['丟掉這張影像', '等座標送到（最多 0.1 秒）', '改用手上最新的座標'], 0), g = u.cv(250); let k = 3; u.btn('看下一張影像', () => { k = (k + 1) % R2N; });
  u.draw(() => {
    const H = hz.v ? 10 : 50, r = r2Img(k, H, md.v), S = r2ImgStat(H, md.v), t0 = r.ti - .12, X = t => 90 + (t - t0) / .27 * (g.W - 110);
    for (let m = -100; m <= 150; m += 50) { const x = X(r.ti + m / 1000); g.ln(x, 20, x, 170, C.grid, 1); g.txt((m > 0 ? '+' : '') + m + ' ms', x, 182, { a: 'center', z: 11, c: C.mute }); }
    g.txt('座標', 12, 50, { b: 1 }); g.txt('影像', 12, 125, { b: 1 });
    const P = 1 / H; for (let n = Math.ceil(t0 / P); n * P <= t0 + .27; n++) { const s = n * P, a = s + R2LAT; g.dot(X(s), 42, 4, C.v); g.ln(X(s), 42, X(a), 62, C.v, 1.5); g.ln(X(a), 56, X(a), 68, C.v, 2); }
    g.txt('點：座標的時間　短線：送到的時間', X(t0) + 4, 82, { z: 11, c: C.mute });
    g.dot(X(r.ti), 118, 5, C.o); g.rect(X(r.ti), 128, X(r.ready) - X(r.ti), 12, C.o);
    if (r.ok && r.use > r.ready + 1e-9) g.rect(X(r.ready), 128, X(r.use) - X(r.ready), 12, '#fde3d4', C.o);
    g.ln(X(r.ti), 30, X(r.ti), 160, C.o, 1, [3, 3]); g.txt('拍照', X(r.ti) - 6, 104, { a: 'right', z: 11, c: C.o });
    g.txt(r.ok ? (r.old ? '用了比拍照時間還舊的座標' : r.use > r.ready + 1e-9 ? '等到座標才換算' : '座標已經在手上') : '查不到，丟掉', X(r.use) + 6, 150, { z: 11, c: r.ok ? (r.old ? C.r : C.g) : C.r, b: 1 });
    u.say(`第 ${k + 1} 張影像。200 張影像中：用了 ${S.used} 張、丟掉 ${R2N - S.used} 張；平均多等 ${round(S.wait * 1000)} 毫秒；杯子位置平均偏 ${f1(S.err * 100)} cm。`);
  });
});
