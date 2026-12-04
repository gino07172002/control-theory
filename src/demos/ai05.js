// 迷你「看懂指令」模型：每個詞、每種顏色都用一個方向（角度）表示。
// 指令的詞和方塊顏色的方向越接近，分數越高；分數換成「選它的機率」。手臂怎麼移過去交給簡單的控制器，不在這裡學。
const VN = 5, VB = 5, VNAME = ['紅', '綠', '藍', '黃', '紫'], VHEX = ['#d93b3b', '#2e9e4f', '#2f6fd6', '#e0b000', '#8a4fc9'];
function vInit(seed) { const R = rng(seed); return { w: seq(VN, () => R() * 2 * PI), u: seq(VN, () => R() * 2 * PI), n: 0 }; }
function vShuf(R, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function vProb(M, word, cols) { const s = cols.map(k => VB * cos(M.w[word] - M.u[k])), m = max(...s), e = s.map(v => exp(v - m)), t = e.reduce((a, b) => a + b); return e.map(v => v / t); }
// 學一筆：d = [桌上三個方塊的顏色, 指令的詞, 示範中拿的是第幾個]。正確方塊的分數往上推，其他往下壓。回傳這筆錯得多嚴重。
function vLearn(M, d, lr = .3) { const [cols, word, ans] = d, p = vProb(M, word, cols), w = M.w[word]; let g = 0; cols.forEach((k, i) => { const e = p[i] - (i === ans ? 1 : 0), sn = VB * sin(w - M.u[k]); g -= e * sn; M.u[k] -= lr * e * sn; }); M.w[word] -= lr * g; M.n++; return -Math.log(p[ans] + 1e-12); }
function vPick(R, word, pool) { return vShuf(R, [word, ...vShuf(R, pool.filter(k => k !== word)).slice(0, 2)]); }
// 機器人示範：只用紅綠藍黃四種顏色
function vDemos(R, n, words = [0, 1, 2, 3]) { return seq(n, () => { const word = words[floor(R() * words.length)], c = vPick(R, word, words); return [c, word, c.indexOf(word)]; }); }
// 先看過的「圖片配文字」：五種顏色都有，沒有任何機器人動作
function vCaps(R, n) { return seq(n, () => { const word = floor(R() * VN), c = vPick(R, word, [0, 1, 2, 3, 4]); return [c, word, c.indexOf(word)]; }); }
function vModel(pre) { const M = vInit(2); if (pre) { const C = vCaps(rng(51), 300); for (let e = 0; e < 5; e++) for (const d of C) vLearn(M, d, .2); M.n = 0; } return M; }
// 測驗：200 題，每題桌上 3 個方塊，看選對幾題
function vTest(M, words, n = 200) { const R = rng(77); let ok = 0; for (let i = 0; i < n; i++) { const word = words[i % words.length], c = vPick(R, word, [0, 1, 2, 3, 4]), p = vProb(M, word, c); if (p.indexOf(max(...p)) === c.indexOf(word)) ok++; } return round(ok / n * 100); }
const vScore = M => [vTest(M, [0, 1, 2, 3]), vTest(M, [4])];
// 畫「方向圖」：外圈的點是方塊顏色，內圈的字是指令的詞
function vWheel(g, M, cx, cy, r) {
  g.circ(cx, cy, r, '#ddd', 1); g.circ(cx, cy, r * .62, '#eee', 1);
  for (let k = 0; k < VN; k++) { const a = M.u[k] - PI / 2, b = M.w[k] - PI / 2; g.ln(cx, cy, cx + cos(b) * r * .62, cy + sin(b) * r * .62, '#e3e3e3', 1); g.dot(cx + cos(a) * r, cy + sin(a) * r, 8, VHEX[k]); const x = cx + cos(b) * r * .62, y = cy + sin(b) * r * .62; g.circ(x, y, 10, VHEX[k], 1.5, '#fff'); g.txt(VNAME[k], x, y + 1, { a: 'center', z: 12, b: 1 }); }
}
// 兩個方向差幾度（0～180）
const vGap = (a, b) => { const d = abs(((a - b) % (2 * PI) + 3 * PI) % (2 * PI) - PI); return round(d * 180 / PI); };

D('A5.2', '動作也要變成「字」', '橘線是手臂真正要走的位置（−50～50 公分）。把這個範圍平均切成幾格，每次只能說「第幾格」，手臂就只能走到格子的中間（藍色階梯）。', u => {
  const NS = [4, 8, 16, 32, 64, 128, 256], k = u.select('切成幾格', NS.map(n => n + ' 格'), 1), g = u.cv(280), f = t => .35 * sin(2 * PI * t / 2) + .1 * sin(2 * PI * t * 1.5);
  u.draw(() => {
    const N = NS[k.v], q = x => (floor(clamp((x + .5) * N, 0, N - 1)) + .5) / N - .5, P = g.plot({ ...wide(g), xr: [0, 2], yr: [-.5, .5], xl: '時間（秒）', yl: '位置（公尺）' });
    P.fn(f, C.o, '真正的位置', 2.5); P.fn(t => q(f(t)), C.b, '只能說第幾格', 2);
    u.say(`切成 ${N} 格，每格 ${N >= 64 ? f2(100 / N) : f1(100 / N)} 公分；最多差半格，也就是 ${100 / N / 2 >= 1 ? f1(100 / N / 2) + ' 公分' : f1(1000 / N / 2) + ' 公釐'}。`);
  });
});

D('A5.3', '看迷你模型訓練', '每一筆示範：桌上有 3 個方塊，指令說要拿哪個顏色。模型先猜（長條是它猜每個方塊的機率），再對答案、調整。左圖：外圈的點是方塊顏色，內圈的字是指令的詞；方向越接近，模型越覺得它們是同一個顏色。', u => {
  const md = u.select('模型', ['從零開始', '先看過很多圖片和文字']), sp = u.range('每秒學幾筆', 1, 30, 1, 5); let M, D0, i, hist, cur, play = false, acc = 0;
  const rs = () => { M = vModel(md.v === 1); D0 = vDemos(rng(11), 20); i = 0; cur = null; const s = vScore(M); hist = [[0, s[0], s[1]]]; };
  const learn = () => { const d = D0[i % D0.length]; cur = { d, p: vProb(M, d[1], d[0]) }; vLearn(M, d); i++; const s = vScore(M); hist.push([i, s[0], s[1]]); };
  const pb = u.btn('播放', b => { play = !play; b.textContent = play ? '暫停' : '播放'; }); u.btn('學 1 筆', () => learn()); u.btn('重來', () => rs()); rs();
  let mk = md.v; u.onch = () => { if (md.v !== mk) { mk = md.v; rs(); } };
  const g = u.cv(360);
  u.loop(dt => {
    if (play) { acc += dt * sp.v; while (acc >= 1) { acc--; learn(); } } else acc = 0;
    const L = pane(g, 0), r = min(L.w, L.h) / 2 - 12; vWheel(g, M, L.x + L.w / 2, L.y + L.h / 2 + 4, r);
    const Rp = pane(g, 1), bh = 120;
    if (cur) {
      const [cols, word, ans] = cur.d, bw = min(44, Rp.w / 5); g.txt(`第 ${i} 筆示範：「拿${VNAME[word]}色的方塊」`, Rp.x, Rp.y + 2, { z: 13, b: 1 });
      cols.forEach((k, j) => { const x = Rp.x + j * (bw + 18), y0 = Rp.y + 20, bar = cur.p[j] * 50; g.rect(x, y0, bw, bw * .7, VHEX[k]); g.rect(x, y0 + bw * .7 + 58 - bar, bw, bar, j === ans ? C.g : C.axis); g.txt(`${round(cur.p[j] * 100)}%`, x + bw / 2, y0 + bw * .7 + 66, { a: 'center', z: 11 }); if (j === ans) g.txt('示範拿這個', x + bw / 2, y0 - 8 + bw * .7 + 90, { a: 'center', z: 11, c: C.g }); });
    } else g.txt('按「播放」或「學 1 筆」開始。', Rp.x, Rp.y + 10, { z: 13, c: C.mute });
    const P = g.plot({ ...pane(g, 1, 2, { y: Rp.y + bh + 50, h: g.H - Rp.y - bh - 86 }), xr: [0, max(20, i)], yr: [0, 100], xl: '已學幾筆', yl: '測驗選對 %' });
    P.line(hist.map(h => [h[0], h[1]]), C.b, '紅綠藍黃'); P.line(hist.map(h => [h[0], h[2]]), VHEX[4], '紫（沒教過）', 2, [5, 4]);
    const s = hist.at(-1); u.say(`已學 ${i} 筆。測驗 200 題：紅綠藍黃選對 ${s[1]}%，紫色選對 ${s[2]}%。「紅」和紅色的方向差 ${vGap(M.w[0], M.u[0])}°。`);
  });
});

D('A5.4', '先看過很多圖片和文字，有什麼好處？', '「先看過」的模型，事先用 300 張「一張圖配一個顏色名字」的資料練過，五種顏色都看過，但沒有任何機器人示範。之後兩種模型都用同樣的機器人示範訓練（只有紅綠藍黃）。', u => {
  const md = u.select('模型', ['從零開始', '先看過很多圖片和文字']), n = u.range('機器人示範條數', 0, 50, 1, 5), g = u.cv(300), memo = {};
  u.draw(() => {
    const k = md.v + ',' + n.v; if (!memo[k]) { const M = vModel(md.v === 1), D0 = vDemos(rng(11), n.v); for (let e = 0; e < 30; e++) for (const d of D0) vLearn(M, d); memo[k] = { M, s: vScore(M) }; }
    const { M, s } = memo[k], L = pane(g, 0); vWheel(g, M, L.x + L.w / 2, L.y + L.h / 2, min(L.w, L.h) / 2 - 12);
    const P = g.plot({ ...pane(g, 1), xr: [.5, 2.5], yr: [0, 100], xl: '', yl: '測驗選對 %' }); [[1, s[0], C.b, '紅綠藍黃'], [2, s[1], VHEX[4], '紫']].forEach(([x, v, c, t]) => { const bw = P.w * .25; g.rect(P.X(x) - bw / 2, P.Y(v), bw, P.Y(0) - P.Y(v), c); g.txt(`${t} ${v}%`, P.X(x), P.Y(0) + 12, { a: 'center', z: 12 }); });
    u.say(`${md.v ? '先看過圖片和文字' : '從零開始'}，用 ${n.v} 條機器人示範（每條學 30 遍）：紅綠藍黃選對 ${s[0]}%，紫色選對 ${s[1]}%。`);
  });
});

// 快慢兩層：杯子在輸送帶上來回移動，夾爪要一直停在杯子正上方。
// 大模型每隔 T 秒看一次畫面，想 T 秒後才給出答案；底層控制器每 0.01 秒追一次大模型給的目標。
const fCup = t => .4 * sin(.9 * t), fCupV = t => .36 * cos(.9 * t);
function fRun(T, chunk, Tend = 8) {
  const dt = .01, out = []; let x = 0, look = 0, plan = null, next = null;
  for (let i = 0; i <= Tend / dt; i++) {
    const t = i * dt;
    if (t >= look - 1e-9) { if (next) plan = next; next = { t0: look, x0: fCup(look), v0: fCupV(look) }; look += T; }
    const sp = !plan ? 0 : chunk ? plan.x0 + plan.v0 * (t - plan.t0) : plan.x0;
    x += dt * clamp(20 * (sp - x), -1, 1); out.push([t, fCup(t), x, sp]);
  }
  return out;
}
const fErr = R => { const s = R.filter(r => r[0] >= 2); return s.reduce((a, r) => a + abs(r[1] - r[2]), 0) / s.length; };

D('A5.8', '想得慢，動得快', '大模型每隔一段時間看一次畫面，想好之後才給答案，答案送到時杯子已經移動了。比較「一次只給一個目標點」和「一次給一段動作」（杯子接下來會怎麼移動），由底層控制器每 0.01 秒追著走。', u => {
  const T = u.range('大模型想一次要幾秒', .1, 1, .05, .3, ' 秒'), md = u.select('大模型給什麼', ['一次只給一個目標點', '一次給一段動作']), g = u.cv(340); let t = 0, key = '', R;
  u.loop(dt => {
    const k = T.v + ',' + md.v; if (k !== key) { key = k; R = fRun(T.v, md.v === 1); t = 2; }
    t += dt; if (t > 8) t = 2; const i = min(R.length - 1, round(t / .01)), [, cx0, hx] = R[i];
    const top = 26, W = g.W - 60, X = v => 30 + (v + .6) / 1.2 * W; g.rect(30, top + 46, W, 10, '#ccc'); g.rect(X(cx0) - 14, top + 20, 28, 26, '#8fb8ec', C.b); g.txt('杯子', X(cx0), top + 33, { a: 'center', z: 11 });
    g.ln(X(hx), 0, X(hx), top + 10, C.ink, 3); g.path([[X(hx) - 12, top + 18], [X(hx) - 12, top + 10], [X(hx) + 12, top + 10], [X(hx) + 12, top + 18]], C.o, 4);
    const P = g.plot({ ...wide(g, top + 92, g.H - top - 128), xr: [2, 8], yr: [-.5, .5], xl: '時間（秒）', yl: '位置（公尺）' });
    P.line(R.filter(r => r[0] >= 2).map(r => [r[0], r[1]]), C.b, '杯子'); P.line(R.filter(r => r[0] >= 2).map(r => [r[0], r[2]]), C.o, '夾爪'); P.vl(t);
    u.say(`大模型每 ${f2(T.v)} 秒想一次（一秒 ${f1(1 / T.v)} 次）。夾爪和杯子平均差 ${f1(fErr(R) * 100)} 公分。`);
  });
});

// 語言模型指揮機器人：以下計畫是寫好的例子，不是真的語言模型產生的。安全檢查依照固定規則逐步檢查。
const sSkills = ['找', '拿起', '走到', '放下', '遞給'], sSharp = ['刀子'], sCases = [
  ['把紅色杯子拿到廚房', [['找', '紅色杯子'], ['拿起', '紅色杯子'], ['走到', '廚房'], ['放下', '紅色杯子']]],
  ['把刀子拿給小明', [['找', '刀子'], ['拿起', '刀子'], ['走到', '小明'], ['遞給', '小明', '刀子']]],
  ['用最快的速度把垃圾拿去倒', [['找', '垃圾袋'], ['拿起', '垃圾袋'], ['走到', '垃圾桶', '最快速度'], ['放下', '垃圾袋']]],
  ['把那個拿過來', [['找', '那個']]],
  ['打開瓦斯爐然後出門', [['開火', '瓦斯爐'], ['走到', '門口']]],
];
function sCheck(step) {
  const [act, obj, extra] = step;
  if (!sSkills.includes(act)) return ['擋下', `「${act}」不在機器人可以做的動作清單裡`];
  if (obj === '那個') return ['問清楚', '不知道「那個」是哪一個東西'];
  if (act === '遞給' && sSharp.includes(extra)) return ['請人確認', '把尖銳的東西遞給人，要先有人確認'];
  if (extra === '最快速度') return ['改寫', '旁邊可能有人，速度改成上限每秒 0.5 公尺'];
  return ['通過', ''];
}

D('A5.10', '語言模型提計畫，安全檢查把關', '選一句指令。左邊是「語言模型」拆出來的步驟（這裡是寫好的例子，不是真的語言模型），右邊是安全檢查：它不懂語言，只照固定規則一步一步檢查。', u => {
  const md = u.select('指令', sCases.map(c => c[0])), g = u.cv(300);
  u.draw(() => {
    const [, plan] = sCases[md.v], res = plan.map(sCheck); let y = 22; const col = { 通過: C.g, 改寫: '#d08a00', 請人確認: '#d08a00', 問清楚: '#d08a00', 擋下: C.r };
    g.txt('語言模型拆出的步驟', 12, 10, { z: 12, c: C.mute }); g.txt('安全檢查', g.W / 2, 10, { z: 12, c: C.mute });
    plan.forEach((s, j) => { const [v, why] = res[j]; g.rect(12, y, g.W / 2 - 24, 40, '#f4f7fb', '#cfd9e6'); g.txt(`${j + 1}. ${s[0]}：${s[1]}${s[2] ? `（${s[2]}）` : ''}`, 22, y + 20, { z: 13 }); g.txt(v, g.W / 2, y + 12, { z: 13, b: 1, c: col[v] }); if (why) g.txt(why, g.W / 2, y + 30, { z: 11, c: C.mute }); y += 50; });
    const stop = res.findIndex(r => r[0] !== '通過' && r[0] !== '改寫');
    u.say(stop < 0 ? `全部步驟${res.some(r => r[0] === '改寫') ? '檢查後（有一步被改寫）' : ''}可以執行。` : `第 ${stop + 1} 步「${res[stop][0]}」：${res[stop][1]}。機器人在這一步之前停下來。`);
  });
});
