// 成功率統計共用
const wilson = (k, n, z = 1.96) => { const p = k / n, d = 1 + z * z / n, c = (p + z * z / 2 / n) / d, h = z * sqrt(max(0, p * (1 - p) / n + z * z / 4 / n / n)) / d; return [max(0, c - h), min(1, c + h)]; };
const pct = (x, d = 0) => (x * 100).toFixed(d) + '%';
// 二項分布：n 次成功 0..n 次的機率
const bin = (n, p) => { const q = [1]; for (let i = 0; i < n; i++) { q.push(0); for (let j = i + 1; j >= 0; j--) q[j] = q[j] * (1 - p) + (j ? q[j - 1] * p : 0); } return q; };
const hits = (R, n, p) => { let k = 0; for (let i = 0; i < n; i++) if (R() < p) k++; return k; };
// 直方圖：vals 落在 [a,b] 分 m 格，回傳比例
const histo = (vals, a, b, m) => { const h = Array(m).fill(0); vals.forEach(v => h[clamp(floor((v - a) / (b - a) * m + 1e-9), 0, m - 1)] += 1 / vals.length); return h; };
const bars = (g, P, h, a, b, color) => h.forEach((v, i) => { if (v) { const s = (b - a) / h.length, x = P.X(a + i * s), y = P.Y(v); g.rect(x + 1, y, max(1, P.X(a + (i + 1) * s) - x - 2), P.Y(0) - y, color); } });

D('A4.4', '同一個 AI 一直重考，成績會差多少', '這個 AI 的真實成功率固定不變。每按一次就重新考一次，看成績散得多開。', u => {
  const p = u.range('真實成功率', 5, 95, 1, 70, '%'), n = u.range('每次考幾題', 5, 200, 5, 20); let R = rng(1), v = []; const rs = () => { R = rng(1); v = []; }; let key = ''; u.onch = () => { const k = p.v + ',' + n.v; if (k !== key) { key = k; rs(); } };
  const add = m => { for (let i = 0; i < m; i++) v.push(hits(R, n.v, p.v / 100) / n.v * 100); }; key = p.v + ',' + n.v; add(30); u.btn('再考 1 次', () => add(1)); u.btn('再考 200 次', () => add(200)); u.btn('清空', rs); const g = u.cv(300);
  u.draw(() => { const q = bin(n.v, p.v / 100), m = min(n.v, 40), bw = 100 / m, tot = v.length, h = Array(m + 1).fill(0), th = Array(m + 1).fill(0); v.forEach(x => h[round(x / bw)]++); q.forEach((c, k) => th[round(k / n.v * m)] += c); const top = max(.05, ...th, ...h.map(c => tot ? c / tot : 0)) * 1.15, P = g.plot({ ...wide(g), xr: [-5, 105], yr: [0, top], xl: '考出來的成績 (%)', yl: '出現比例' }), w = P.w / 110 * bw; P.clip(() => h.forEach((c, i) => { if (c) g.rect(P.X(i * bw) - w / 2 + 1, P.Y(c / tot), max(1, w - 2), P.Y(0) - P.Y(c / tot), C.b); })); th.forEach((c, i) => { if (c > .0005) g.dot(P.X(i * bw), P.Y(c), 3, C.o, false); }); P.vl(p.v, '真實'); if (!tot) { u.say('還沒有成績，按「再考」開始。'); return; } u.say(`考了 ${tot} 次，最低 ${f1(min(...v))}%，最高 ${f1(max(...v))}%。最近一次 ${f1(v.at(-1))}%。藍柱是實際成績，橘點是理論值。`); });
});

D('A4.5', '測得越多，誤差範圍越窄', '藍色是誤差範圍。一直按「再測」，看它慢慢縮小。', u => {
  const p = u.range('真實成功率', 5, 95, 1, 80, '%'); let R = rng(7), k = 0, n = 0, log = []; const rs = () => { R = rng(7); k = n = 0; log = []; }, add = m => { for (let i = 0; i < m && n < 1000; i++) { n++; if (R() < p.v / 100) k++; log.push([n, k]); } }; let key = p.v; u.onch = () => { if (p.v !== key) { key = p.v; rs(); } }; add(10); u.btn('再測 1 次', () => add(1)); u.btn('再測 10 次', () => add(10)); u.btn('再測 100 次', () => add(100)); u.btn('重來', rs); const g = u.cv(320);
  u.draw(() => { const P = g.plot({ ...wide(g), xr: [0, max(20, n)], yr: [0, 100], xl: '測試次數', yl: '成功率 (%)' }); P.hl(p.v, '真實'); if (!n) { u.say('還沒測，按「再測」開始。'); return; } const iv = log.map(([a, b]) => [a, ...wilson(b, a)]); g.path([...iv.map(q => [P.X(q[0]), P.Y(q[2] * 100)]), ...iv.slice().reverse().map(q => [P.X(q[0]), P.Y(q[1] * 100)])], null, 0, null, 'rgba(37,125,224,.18)', true); P.line(iv.map(q => [q[0], q[2] * 100]), C.b, '上限', 1.5); P.line(iv.map(q => [q[0], q[1] * 100]), C.b, '下限', 1.5); P.line(log.map(q => [q[0], q[1] / q[0] * 100]), C.o, '測到的成功率'); const w = wilson(k, n); u.say(`測 ${n} 次成功 ${k} 次 = ${pct(k / n)}，95% 信賴區間 ${pct(w[0], 1)}～${pct(w[1], 1)}（寬 ${f1((w[1] - w[0]) * 100)} 個百分點）${n >= 1000 ? '。已到 1000 次上限。' : ''}`); });
});

D('A4.6', '100 個誤差範圍，有幾個抓到真相', '每條橫線是一次實驗的誤差範圍。紅色表示沒有包住真實成功率。', u => {
  const p = u.range('真實成功率', 5, 98, 1, 90, '%'), n = u.range('每次測幾題', 5, 100, 1, 15), m = u.select('算法', ['Wilson', '簡單算法']); let sd = 3; u.btn('換一批實驗', () => sd++); const g = u.cv(360);
  const iv = (k, n) => { if (!m.v) return wilson(k, n); const q = k / n, h = 1.96 * sqrt(q * (1 - q) / n); return [max(0, q - h), min(1, q + h)]; };
  u.draw(() => { const R = rng(sd), t = p.v / 100, P = g.plot({ ...wide(g), xr: [0, 100], yr: [0, 100], xl: '成功率 (%)', yl: '第幾個實驗' }); let ok = 0; for (let i = 0; i < 100; i++) { const [a, b] = iv(hits(R, n.v, t), n.v), y = P.Y(i + .5), hit = a <= t && t <= b; if (hit) ok++; if (b - a < .004) g.dot(P.X(a * 100), y, 2, hit ? C.b : C.r, false); else g.ln(P.X(a * 100), y, P.X(b * 100), y, hit ? C.pale : C.r, 2); } P.vl(p.v, '', C.ink); const q = bin(n.v, t); let cov = 0; q.forEach((c, k) => { const [a, b] = iv(k, n.v); if (a <= t && t <= b) cov += c; }); u.say(`這批 100 個裡有 ${ok} 個包住真相；重複無限多批的話，平均 ${pct(cov, 1)}（目標 95%）。`); });
});

D('A4.7', '零失敗之後，失敗率可能還有多高', '測 n 次全部成功。曲線是「有 95% 信心，失敗率低於多少」。', u => {
  const n = u.range('連續成功次數', 1, 400, 1, 30), f = u.range('假設真實失敗率', 0.5, 20, .5, 5, '%'), g = u.cv(300);
  u.draw(() => { const P = g.plot({ ...wide(g), xr: [1, 400], yr: [0, 100], xl: '連續成功次數', yl: '百分比 (%)' }); P.fn(x => (1 - .05 ** (1 / x)) * 100, C.b, '失敗率上限'); P.fn(x => (1 - f.v / 100) ** x * 100, C.o, '這種 AI 全部成功的機會'); const U = (1 - .05 ** (1 / n.v)) * 100, q = (1 - f.v / 100) ** n.v * 100; P.pt(n.v, U, C.b); P.pt(n.v, q, C.o); u.say(`連續成功 ${n.v} 次，失敗率仍可能高達 ${f1(U)}%（3÷n 的估計是 ${f1(min(100, 300 / n.v))}%）。真實失敗率 ${f1(f.v)}% 的 AI，有 ${q < .05 ? '不到 0.1' : f1(q)}% 的機會剛好全部成功。`); });
});

D('A4.9', '比較強的 AI，考試會輸嗎', '乙真的比較強。調整測試次數，看較弱的甲有多少機會反而成績較高。', u => {
  const a = u.range('甲的真實成功率', 5, 95, 1, 70, '%'), d = u.range('乙比甲多', 0, 30, 1, 10, ' 個百分點'), n = u.range('各測幾次', 5, 200, 5, 10), g = u.cv(300);
  u.draw(() => { const pb = min(.99, (a.v + d.v) / 100), A = bin(n.v, a.v / 100), B = bin(n.v, pb), xs = k => k / n.v * 100, top = max(...A, ...B) * 1.15, P = g.plot({ ...wide(g), xr: [0, 100], yr: [0, top], xl: '考出來的成績 (%)', yl: '機率' }); P.line(A.map((c, k) => [xs(k), c]), C.o, '甲'); P.line(B.map((c, k) => [xs(k), c]), C.b, '乙'); let w = 0, t = 0, cum = 0; for (let k = 0; k <= n.v; k++) { w += A[k] * cum; t += A[k] * B[k]; cum += B[k]; } u.say(`各測 ${n.v} 次：甲成績較高 ${pct(w, 1)}，平手 ${pct(t, 1)}，乙成績較高 ${pct(1 - w - t, 1)}${d.v ? '' : '。兩者其實一樣強'}。（乙的真實成功率 ${pct(pb)}）`); });
});

D('A4.10', '同一份考卷，比較容易看出差別', '乙比甲稍強。左邊是兩個 AI 抽到不同題目，右邊是做同一份題目。圖形越窄，表示結果越穩。', u => {
  const s = u.range('題目難度差異', 0, 5, .1, 3), d = u.range('乙比甲強多少', 0, 2, .1, .8), n = u.range('題數', 10, 100, 5, 40), g = u.cv(300), sg = x => 1 / (1 + exp(-x));
  u.draw(() => { const R = rng(21), M = 1000, run = same => seq(M, () => { let x = 0; for (let i = 0; i < n.v; i++) { const q = s.v * R.n(), r = same ? q : s.v * R.n(); x += (R() < sg(d.v - r) ? 1 : 0) - (R() < sg(-q) ? 1 : 0); } return x / n.v * 100; }), X = [run(false), run(true)], H = X.map(v => histo(v, -60, 60, 24)), top = max(...H.flat()) * 1.1, sd = v => { const m = v.reduce((a, b) => a + b) / M; return sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / M); }, win = v => v.filter(x => x > 0).length / M; X.forEach((v, i) => { const P = g.plot({ ...pane(g, i), xr: [-60, 60], yr: [0, top], xl: '乙減甲 (百分點)', yl: i ? '同一份題目' : '不同題目' }); bars(g, P, H[i], -60, 60, i ? C.b : C.o); P.vl(0, '', C.ink); }); u.say(`成績差的散布：不同題目 ±${f1(sd(X[0]))}，同一份題目 ±${f1(sd(X[1]))}。${d.v ? `乙成績較高的機會：${pct(win(X[0]))} 對 ${pct(win(X[1]))}。` : '兩個其實一樣強。'}`); });
});

D('A4.11', '光線越來越暗，順序就會騙人', '甲和乙其實一樣強，但環境會越來越不利。換測試順序，看誰「看起來」比較強。', u => {
  const m = u.select('順序', ['先測完甲再測乙', '固定輪流甲乙', '每組隨機']), w = u.range('一天下來成功率掉多少', 0, 60, 1, 30, ' 個百分點'), n = u.range('各測幾次', 5, 50, 1, 20), g = u.cv(300);
  u.draw(() => { const R = rng(9), N = 2 * n.v, pr = i => .8 - w.v / 100 * i / (N - 1), ord = () => m.v === 0 ? seq(N, i => i < n.v ? 0 : 1) : seq(n.v, () => m.v === 2 && R() < .5 ? [1, 0] : [0, 1]).flat(); const o1 = ord(), P = g.plot({ ...pane(g, 0), xr: [1, N], yr: [0, 100], xl: '第幾次測試', yl: '當下成功率 (%)' }); o1.forEach((c, i) => P.pt(i + 1, pr(i) * 100, c ? C.b : C.o, 4)); g.txt('● 甲', P.x + 8, P.y + P.h - 28, { c: C.o, z: 12 }); g.txt('● 乙', P.x + 8, P.y + P.h - 12, { c: C.b, z: 12 }); const M = 1500, v = seq(M, () => { const o = ord(), k = [0, 0]; o.forEach((c, i) => { if (R() < pr(i)) k[c]++; }); return (k[0] - k[1]) / n.v * 100; }), h = histo(v, -60, 60, 24), Q = g.plot({ ...pane(g, 1), xr: [-60, 60], yr: [0, max(...h) * 1.15], xl: '甲減乙 (百分點)', yl: '重做很多次' }); bars(g, Q, h, -60, 60, '#8a8a8a'); Q.vl(0, '', C.ink); const av = m.v === 2 ? 0 : seq(N, i => pr(i) * (o1[i] ? -1 : 1)).reduce((a, b) => a + b) / n.v * 100; u.say(`長期平均，甲看起來比乙高 ${f1(av)} 個百分點${abs(av) < .05 ? '：順序沒有偏袒任何一方。' : abs(av) < 2 ? '：只剩一點點偏差。' : '，但其實兩個一樣強！'}`); });
});

D('A4.12', '一直偷看，就會「贏」', '兩個 AI 真的一樣強。每隔幾次就檢查有沒有差別，一旦「有差」就停。看誤判機會怎麼上升。', u => {
  const L = u.range('總共看幾次', 1, 30, 1, 10), s = u.range('每隔幾次看', 5, 40, 5, 10), g = u.cv(300);
  u.draw(() => { const R = rng(17), M = 2000, first = Array(L.v + 1).fill(0); let end = 0; for (let j = 0; j < M; j++) { let a = 0, b = 0, at = 0; for (let k = 1; k <= L.v; k++) { a += hits(R, s.v, .5); b += hits(R, s.v, .5); const n = k * s.v, q = (a + b) / 2 / n, sd = sqrt(2 * q * (1 - q) / n), z = sd ? (a - b) / n / sd : 0; if (abs(z) > 1.96) { if (!at) at = k; if (k === L.v) end++; } } if (at) first[at]++; } let c = 0; const cum = seq(L.v, i => [i + 1, (c += first[i + 1]) / M * 100]), top = max(10, cum.at(-1)[1] * 1.2), P = g.plot({ ...wide(g), xr: [1, max(2, L.v)], yr: [0, top], xl: '已經看了幾次', yl: '誤判機會 (%)' }); P.hl(5, '原本說好的 5%'); P.line(cum, C.r, '看到有差就停'); cum.forEach(q => P.pt(q[0], q[1], C.r, 4)); u.say(`兩個一樣強，卻誤判有差的機會：偷看 ${L.v} 次是 ${f1(c / M * 100)}%；只在最後看一次是 ${f1(end / M * 100)}%。（模擬 ${M} 場）`); });
});

D('A4.13', '挑最好的版本，成績會灌水', '每個版本的真實成功率都一樣。只報告成績最好的那一個，看會高多少。', u => {
  const K = u.range('訓練幾個版本', 1, 30, 1, 10), p = u.range('真實成功率', 10, 90, 1, 60, '%'), n = u.range('每個測幾次', 5, 100, 5, 20); let sd = 4; u.btn('再來一批', () => sd++); const g = u.cv(300);
  u.draw(() => { const R = rng(sd), v = seq(K.v, () => hits(R, n.v, p.v / 100) / n.v * 100), b = v.indexOf(max(...v)), P = g.plot({ ...wide(g), xr: [.5, K.v + .5], yr: [0, 100], xl: '版本', yl: '測到的成績 (%)' }), w = P.w / K.v; v.forEach((x, i) => g.rect(P.X(i + 1) - w * .38, P.Y(x), w * .76, P.Y(0) - P.Y(x), i === b ? C.o : C.pale)); P.hl(p.v, '真實成功率', C.ink); const again = hits(R, n.v, p.v / 100) / n.v * 100; let cdf = 0, e = 0; bin(n.v, p.v / 100).forEach(c => { cdf += c; e += 1 - min(1, cdf) ** K.v; }); u.say(`這批挑到最好的是 ${f1(max(...v))}%，同一個版本重測得到 ${f1(again)}%。長期平均，挑最好的會報告 ${pct(e / n.v, 1)}，真實只有 ${p.v}%。`); });
});

D('A4.15', '每一題都贏，總成績卻輸', '甲在簡單題和困難題都比乙強。只要改變題目比例，總成績就可能反過來。', u => {
  const a = u.range('甲的簡單題比例', 0, 100, 1, 20, '%'), b = u.range('乙的簡單題比例', 0, 100, 1, 80, '%'); u.btn('讓比例相同', () => b.set(a.v)); const g = u.cv(280);
  u.draw(() => { const E = [.95, .9], H = [.6, .5], s = [a.v, b.v], T = s.map((q, i) => q / 100 * E[i] + (1 - q / 100) * H[i]), P = g.plot({ ...wide(g), xr: [0, 3], yr: [0, 100], yl: '成功率 (%)' }); g.rect(P.x - 14, P.y + P.h + 6, P.w + 24, 20, '#fff'); ['簡單題', '困難題', '總成績'].forEach((t, i) => { const v = [E, H, T][i], w = P.w / 3; [0, 1].forEach(j => { const x = P.X(i) + w * (.2 + .31 * j), y = P.Y(v[j] * 100); g.rect(x, y, w * .28, P.Y(0) - y, j ? C.b : C.o); g.txt((j ? '乙 ' : '甲 ') + pct(v[j]), x + w * .14, y - 9, { a: 'center', z: 12 }); }); g.txt(t, P.X(i + .5), P.y + P.h + 14, { a: 'center', z: 13 }); }); const d = T[0] - T[1]; u.say(`總成績：甲 ${pct(T[0], 1)}，乙 ${pct(T[1], 1)} → ${abs(d) < 5e-4 ? '看起來一樣' : d > 0 ? '甲較高，和分項結果一致' : '乙較高，和分項結果相反！'}`); });
});
