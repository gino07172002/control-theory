// AI 篇第七章：世界模型（進階）。擺錘沿用第六章（0 是正下方）。
// 相機：16×16 的小圖。擺錘長 5 格，畫成有點模糊的圓點加一根細桿。
const PX = 16;
function pImg(q, noise = 0, R = null) {
  const c = 7.5, bx = c + 5 * sin(q), by = c + 5 * cos(q), a = new Float64Array(PX * PX);
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
    let v = exp(-((x - bx) ** 2 + (y - by) ** 2) / 3.4);
    for (let k = 0; k <= 10; k++) { const px = c + (bx - c) * k / 10, py = c + (by - c) * k / 10; v = max(v, .5 * exp(-((x - px) ** 2 + (y - py) ** 2) / .5)); }
    a[y * PX + x] = v + (R ? noise * R.n() : 0);
  }
  return a;
}
// 主成分分析：找出最能代表一堆圖差別的 k 個方向（反覆乘共變異矩陣，並和前面的方向保持垂直）。
function pca(X, k = 2, seed = 1) {
  const D = X[0].length, M = X.length, mu = new Float64Array(D), R = rng(seed), P = [];
  X.forEach(a => a.forEach((v, j) => { mu[j] += v / M; }));
  const Xc = X.map(a => a.map((v, j) => v - mu[j])), dot = (a, b) => { let s = 0; for (let j = 0; j < D; j++) s += a[j] * b[j]; return s; };
  for (let n = 0; n < k; n++) {
    let v = new Float64Array(D).map(() => R() - .5);
    for (let it = 0; it < 120; it++) { const w = new Float64Array(D); for (const a of Xc) { const s = dot(a, v); for (let j = 0; j < D; j++) w[j] += s * a[j]; } for (const p of P) { const d = dot(w, p); for (let j = 0; j < D; j++) w[j] -= d * p[j]; } const l = sqrt(dot(w, w)); v = w.map(x => x / l); }
    P.push(v);
  }
  return a => P.map(p => { let s = 0; for (let j = 0; j < D; j++) s += (a[j] - mu[j]) * p[j]; return s; });
}
// 用 120 張轉一圈的圖做壓縮；再記下「圓上的相位」和角度怎麼對應，才能反推角度。
let P7;
function p7() {
  if (P7) return P7;
  const qs = seq(120, i => -PI + 2 * PI * i / 120), enc = pca(qs.map(q => pImg(q))), Z = qs.map(q => enc(pImg(q))), ph = z => atan2(z[1], z[0]);
  const s = sign(sin(ph(Z[1]) - ph(Z[0]))), o = ph(enc(pImg(0)));
  const ang = z => { let d = s * (ph(z) - o); while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; return d; };
  return P7 = { enc, Z, ang };
}

D('A7.1', '把畫面壓成兩個數字', '左邊是相機看到的 16×16 小圖。把它壓縮成兩個數字，畫在右邊（灰點是轉一圈的 120 張圖）。只看這兩個數字，能不能說出擺錘的角度？', u => {
  const q = u.range('擺錘角度', -180, 180, 1, 40, '°'), nz = u.range('相機雜訊', 0, .3, .01, 0), g = u.cv(320);
  u.draw(() => {
    const { enc, Z, ang } = p7(), th = q.v * PI / 180, im = pImg(th, nz.v, rng(7)), z = enc(im), est = ang(z) * 180 / PI;
    const s = min(14, (g.W * .42 - 20) / PX), x0 = 16, y0 = 40; g.txt('相機看到的畫面', x0, 22, { z: 12, c: C.mute });
    for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) { const v = clamp(round(255 * (1 - clamp(im[y * PX + x], 0, 1))), 0, 255); g.rect(x0 + x * s, y0 + y * s, s, s, `rgb(${v},${v},${v})`); }
    g.rect(x0, y0, s * PX, s * PX, null, C.axis);
    const m = 1.15 * max(...Z.map(a => hypot(a[0], a[1]))), sz = min(250, g.W * .42 - 10), P = g.plot({ x: g.W - sz - 12, y: 30, w: sz, h: sz, xr: [-m, m], yr: [-m, m], xl: '數字 1', yl: '數字 2' });
    Z.forEach(a => P.pt(a[0], a[1], '#ccc', 2.5)); P.pt(z[0], z[1], C.o, 7);
    let d = est - q.v; while (d > 180) d -= 360; while (d < -180) d += 360;
    u.say(`壓縮成 (${f2(z[0])}, ${f2(z[1])})。從這兩個數字反推角度：${round(est)}°（真正是 ${q.v}°，差 ${f1(abs(d))}°）`);
  });
});
