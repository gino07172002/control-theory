D('10.9', '推車平衡桿子', '控制器只能推車子左右移動。調整增益，再按「推一下」看它救不救得回來。', u => {
  const ka = u.range('角度增益', 0, 120, 1, 60), kw = u.range('角速度增益', 0, 30, .5, 12), kx = u.range('位置增益', 0, 10, .5, 3), g = u.cv(310); let s; const rs = () => s = [0, 0, .12, 0]; rs(); u.btn('推一下', () => s[3] += .8); u.btn('扶正', rs);
  u.loop(dt => { const n = 10, h = dt / n; let F = 0; for (let i = 0; i < n; i++) { const [, v, a, w] = s; F = abs(a) < 1.3 ? clamp(ka.v * a + kw.v * w + kx.v * s[0] + kx.v * 1.5 * v, -60, 60) : 0; const M = 1, m = .2, l = .6, c = cos(a), q = sin(a), tmp = (F + m * l * w * w * q) / (M + m), aa = (9.8 * q - c * tmp) / (l * (4 / 3 - m * c * c / (M + m))), xa = tmp - m * l * aa * c / (M + m); s[1] += xa * h; s[0] += s[1] * h; s[3] += aa * h; s[2] += s[3] * h; if (abs(s[2]) > 1.5) { s[2] = sign(s[2]) * 1.5; s[3] = 0; s[1] *= .9; } if (abs(s[0]) > 2.6) { s[0] = sign(s[0]) * 2.6; s[1] = 0; } } const X = g.W / 2 + s[0] * g.W / 6, Y = 235; g.ln(0, Y + 24, g.W, Y + 24, C.axis, 2); g.rect(X - 38, Y - 12, 76, 26, C.b); g.dot(X - 22, Y + 17, 8, C.ink); g.dot(X + 22, Y + 17, 8, C.ink); g.ln(X, Y - 12, X + 180 * sin(s[2]), Y - 12 - 180 * cos(s[2]), C.o, 8); if (abs(F) > .5) g.arrow(X, Y + 45, X + F * 2.5, Y + 45, C.v); u.say(abs(s[2]) > 1.4 ? '倒了！按「扶正」再試。' : `角度 ${f1(s[2] * 180 / PI)}°，推力 ${f1(F)} N，位置 ${f2(s[0])} m`); });
});
D('10.14', '支撐多邊形：重心的影子要落在裡面', '拖動四隻腳或橘色重心。重心投影離邊界越近，越容易倒。抬起一隻腳，支撐範圍就變小。', u => {
  const up = u.select('抬起', ['不抬', '左前', '右前', '右後', '左後'], 0), s = u.scene(380, { yaw: -18, pitch: 30, rx: 62, ry: 42, at: [0, 0, 16] }), Z = 36; let F = [[-19, 26], [19, 26], [19, -26], [-19, -26]], M = [0, -2]; s.sun = [0, 0]; const lift = i => i === up.v - 1 ? 9 : 0;
  s.grab = (x, y) => { const all = [...F.map((p, i) => [...p, lift(i)]), [...M, Z]], D0 = all.map(p => { const q = s.px(p); return hypot(q[0] - x, q[1] - y); }), k = D0.indexOf(min(...D0)); return D0[k] < 34 && ((x, y) => { const p = s.pick(x, y, all[k][2]), t = k === 4 ? M : F[k]; if (p) { t[0] = clamp(p[0], -50, 50); t[1] = clamp(p[1], -40, 40); } }); };
  u.draw(() => {
    const act = F.filter((_, i) => i !== up.v - 1), so = act.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), H = [], cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); for (const pass of [so, so.slice().reverse()]) { const st = []; for (const p of pass) { while (st.length > 1 && cr(st.at(-2), st.at(-1), p) <= 0) st.pop(); st.push(p); } H.push(...st.slice(0, -1)); } let mr = 1e9; H.forEach((a, i) => { const b = H[(i + 1) % H.length]; mr = min(mr, cr(a, b, M) / (hypot(b[0] - a[0], b[1] - a[1]) || 1)); });
    const ok = mr > 0; s.begin(); s.ground(8, 10); s.shade = null; if (H.length > 2) s.flat(H.map(p => [...p, .15]), ok ? '#cfe2fa' : '#f6d4d4'); s.strip([...H, H[0]], .5, ok ? C.b : C.r, .3);
    [[-11, 17], [11, 17], [11, -17], [-11, -17]].forEach((p, i) => { const hip = [M[0] + p[0], M[1] + p[1], Z], ft = [...F[i], lift(i)], kn = add(add(hip, add(ft, hip, -1), .5), [0, -5, 3]); s.rod(hip, kn, 1.6, '#6f7b87'); s.rod(kn, ft, 1.3, '#6f7b87'); s.ball(kn, 1.8, C.ink); s.ball(add(ft, [0, 0, 1]), 3, lift(i) ? '#c9ced3' : C.b); });
    s.in(I3, [...M, Z], () => { s.alpha = .4; s.box(20, 40, 8, '#9dc8f7'); s.box(9, 8, 8, '#9dc8f7', [0, 24, 3]); s.alpha = 1; }); s.ball([...M, Z], 3.6, C.o); s.dash([...M, Z - 3], [...M, .5], C.o, .5, 10); s.in(I3, [...M, .5], () => s.ring(2.6, C.o, .6, 2)); s.txt('重心', [...M, Z + 6], { z: 12, a: 'center', b: 1 }); s.end();
    u.say(mr > 0 ? `穩定，離最近邊界 ${f1(mr)} cm` : `重心投影在外面 ${f1(-mr)} cm：靜止時會倒。`);
  });
});
D('10.22', '捕捉點：被推了，該往哪裡踩', '人被推一下後，有一個「踩下去就能停住」的位置：x + v/ω。按推，再按踏步，看能不能停下來。', u => {
  const h = u.range('重心高度', .4, 1.5, .05, .9, ' m'), g = u.cv(310); let s, p, auto = u.check('自動踩到捕捉點'); const rs = () => { s = [0, 0]; p = 0; }; rs(); u.btn('輕推', () => s[1] += .4); u.btn('重推', () => s[1] += 1); u.btn('踩到捕捉點', () => { p = s[0] + s[1] / sqrt(9.8 / h.v); }); u.btn('重來', rs);
  u.loop(dt => { const w = sqrt(9.8 / h.v), xi = s[0] + s[1] / w; if (auto.v && abs(xi - p) > .06) p = xi; if (abs(s[0] - p) < 1.1) { const n = 6, q = dt / n; const c = p + clamp((xi - p) * 1.6, -.07, .07); for (let i = 0; i < n; i++) { s[1] += w * w * (s[0] - c) * q; s[0] += s[1] * q; } } const fell = abs(s[0] - p) >= 1.1, shift = auto.v || fell ? s[0] : clamp(s[0], -1, 1) === s[0] ? 0 : s[0], k = g.W / 6, X = v => g.W / 2 + (v - shift) * k, Y = 250; g.ln(0, Y, g.W, Y, C.axis, 2); for (let i = floor(shift) - 4; i < shift + 4; i++) g.ln(X(i), Y, X(i), Y + 6, C.axis, 1); g.ln(X(p), Y, X(s[0]), Y - h.v * 130, C.ink, 5); g.rect(X(p) - .07 * k, Y - 7, .14 * k, 7, C.b); g.dot(X(s[0]), Y - h.v * 130, 18, C.o); g.arrow(X(s[0]), Y - h.v * 130, X(s[0]) + s[1] * 60, Y - h.v * 130, C.v); g.ln(X(xi) - 7, Y + 11, X(xi) + 7, Y + 25, C.r, 3); g.ln(X(xi) - 7, Y + 25, X(xi) + 7, Y + 11, C.r, 3); g.txt('捕捉點', X(xi) + 12, Y + 20, { z: 12 }); u.say(fell ? '倒了。按「重來」。' : abs(xi - p) < .07 ? '捕捉點在腳掌範圍內：不用踏步就能站穩。' : `捕捉點離腳 ${f2(xi - p)} m，必須踏步。`); });
});
D('10.29', '步態：四隻腳的踏步節奏', '上方是小狗動畫，下方色條是腳著地的時間。比較不同步態在同一刻有幾隻腳著地。', u => {
  const m = u.select('步態', ['Walk 走', 'Trot 對角小跑', 'Pace 同側', 'Bound 前後跳', 'Gallop 奔跑'], 1), sp = u.range('步頻', .3, 3, .1, 1, ' Hz'), s = u.scene(440, { yaw: -62, pitch: 18, rx: 2.1, ry: 1.02, at: [.1, 0, .5] }), g = s.g; let t = 0, go = 0; const N = ['左前', '右前', '左後', '右後'], PH = [[.5, 0, .75, .25], [0, .5, .5, 0], [0, .5, 0, .5], [0, 0, .5, .5], [.6, .5, .1, 0]], DU = [.75, .5, .5, .4, .35];
  u.loop(dt => {
    t += dt * sp.v; const ph = PH[m.v], d = DU[m.v], at = (i, o = 0) => ((t + o + ph[i]) % 1 + 1) % 1; go += dt * sp.v * .56 / d; let cnt = 0;
    // 身體留在原地，地面往後退
    s.begin([0, 0, g.W, 270]); const off = go % .5, c0 = '#e4e6e8'; for (let i = -6; i <= 6; i++) { const x = i * .5 - off, y = i * .5; s.flat([[x - .008, -1.5, 0], [x + .008, -1.5, 0], [x + .008, 1.5, 0], [x - .008, 1.5, 0]], c0); if (abs(i) <= 3) s.flat([[-3, y - .008, 0], [3, y - .008, 0], [3, y + .008, 0], [-3, y + .008, 0]], c0); } s.shade = .004;
    [0, 1, 2, 3].forEach(i => { const q = at(i), st = q < d, y = i % 2 ? -.27 : .27, hx = i < 2 ? .72 : -.72, fx = hx + (st ? lerp(.28, -.28, q / d) : lerp(-.28, .28, (q - d) / (1 - d))), fz = .07 + (st ? 0 : .24 * sin(PI * (q - d) / (1 - d))), a = hypot(fx - hx, .85 - fz), k = sqrt(max(0, .25 - a * a / 4)), hip = [hx, y, .85], kn = [(hx + fx) / 2 - k * (.85 - fz) / a, y, (.85 + fz) / 2 + k * (fx - hx) / a * -1]; cnt += st; const c = i % 2 ? '#9dc8f7' : C.b; s.rod(hip, kn, .065, c); s.rod(kn, [fx, y, fz], .05, c); s.ball(kn, .07, C.ink); s.ball(hip, .09, C.ink); s.ball([fx, y, fz], .07, st ? C.o : '#c9ced3'); });
    s.box(1.75, .42, .26, '#519ced', [0, 0, .95]); s.box(.34, .28, .26, '#519ced', [1, 0, 1.16]); s.box(.05, .2, .08, C.ink, [1.18, 0, 1.18]); s.end();
    const x0 = 62, w = g.W - 80; N.forEach((n, i) => { const y = 280 + i * 33; g.txt(n, 14, y + 12); g.rect(x0, y, w, 24, '#f2f2f2'); for (let k = 0; k < 120; k++) if (at(i, -(119 - k) / 60) < d) g.rect(x0 + w * k / 120, y, w / 120 + .6, 24, C.b); }); g.txt('← 過去　　　　　現在 →', g.W - 18, 425, { a: 'right', z: 11, c: C.mute }); u.say(`現在 ${cnt} 隻腳著地，每隻腳有 ${d * 100}% 的時間踩在地上。`);
  });
});
D('10.36', '擺動腿軌跡：抬多高、落多快', '腳要離地夠高才不會絆到，又要輕輕落地。', u => {
  const L = u.range('步長', .05, .5, .01, .25, ' m'), h = u.range('抬腳高度', .02, .25, .01, .1, ' m'), ob = u.range('障礙高度', 0, .2, .01, .07, ' m'), T = u.range('擺動時間', .1, .8, .05, .3, ' s'), g = u.cv(310);
  u.draw(() => { const px = s => L.v * (10 * s ** 3 - 15 * s ** 4 + 6 * s ** 5), pz = s => h.v * 64 * s ** 3 * (1 - s) ** 3, vz = s => h.v * 64 * 3 * s * s * (1 - s) ** 2 * (1 - 2 * s) / T.v, r = seq(101, i => [px(i / 100), pz(i / 100)]), A = g.plot({ ...pane(g, 0), xr: [-.05, .55], yr: [0, .3], xl: '前後 (m)', yl: '高度 (m)' }), o = L.v / 2; let hit = false; seq(301, i => { const s = i / 300; if (abs(px(s) - o) < .025 && pz(s) < ob.v) hit = true; }); g.rect(A.X(o - .025), A.Y(ob.v), A.X(o + .025) - A.X(o - .025), A.Y(0) - A.Y(ob.v), hit ? '#f3b5b5' : '#ddd'); A.clip(() => g.path(r.map(p => [A.X(p[0]), A.Y(p[1])]), C.b, 3)); const B = g.plot({ ...pane(g, 1), xr: [0, T.v], yr: [-4, 4], xl: '時間 (s)', yl: '垂直速度 (m/s)' }); B.fn(x => vz(x / T.v), C.o, '速度'); u.say(hit ? '會踢到障礙物！把腳抬高。' : `可以跨過。最快垂直速度 ${f2(max(...seq(101, i => abs(vz(i / 100)))))} m/s，落地瞬間為 0。`); });
});
D('10.42', 'SLIP：彈簧腿跑步', '一個 80 kg 的質點加一根 1 m 的彈簧腿，以 5 m/s 起跑。每次落地前，腿都擺成同樣的角度。落地後腿被壓縮、再伸展彈起。角度只差幾度，就可能越跑越歪而跌倒（慢動作 0.5 倍）。', u => {
  const an = u.range('落地角度（腿和地面的夾角）', 60, 76, 1, 68, '°'), kk = u.range('腿的剛性', 12, 30, 1, 20, ' kN/m'), g = u.cv(300); let S;
  const reset = () => { S = { x: 0, y: 1, vx: 5, vy: 0, st: 0, ft: 0, n: 0, fell: false, ap: 1, acc: 0, tr: [] }; }; reset(); u.onch = reset; u.btn('重來', () => { });
  u.loop(dt => {
    const a = an.v * PI / 180, k = kk.v * 1000, h = 1e-4; S.acc = min(S.acc + dt * .5, .05);
    while (S.acc >= h && !S.fell) { S.acc -= h; if (!S.st) { const vy0 = S.vy; S.vy -= 9.81 * h; S.x += S.vx * h; S.y += S.vy * h; if (vy0 > 0 && S.vy <= 0) S.ap = S.y; if (S.vy < 0 && S.y <= sin(a)) { S.st = 1; S.ft = S.x + cos(a); } } else { const dx = S.x - S.ft, l = hypot(dx, S.y), F = k * (1 - l); S.vx += F * dx / l / 80 * h; S.vy += (F * S.y / l / 80 - 9.81) * h; S.x += S.vx * h; S.y += S.vy * h; if (l >= 1 && S.vy > 0) { S.st = 0; S.n++; } if (S.y < .3 || S.vx < 0) S.fell = true; } }
    S.tr.push([S.x, S.y]); while (S.tr.length && S.tr[0][0] < S.x - 5) S.tr.shift(); const K = 110, gy = 270, X = x => g.W / 2 + (x - S.x) * K, Y = y => gy - y * K; g.path(S.tr.map(q => [X(q[0]), Y(q[1])]), C.pale, 2); g.ln(0, gy, g.W, gy, C.axis, 2); for (let m = Math.floor(S.x - 4); m <= S.x + 4; m++) { g.ln(X(m), gy, X(m), gy + 8, C.axis, 1); g.txt(m + ' m', X(m), gy + 18, { a: 'center', z: 10, c: C.mute }); }
    const fx = S.st ? S.ft : S.x + cos(a), fy = S.st ? 0 : S.y - sin(a), L = hypot(S.x - fx, S.y - fy), ux = (S.x - fx) / L, uy = (S.y - fy) / L, px = -uy, py = ux; g.path(seq(15, i => { const s = i / 14, o = i && i < 14 ? (i % 2 ? 7 : -7) : 0; return [X(fx + ux * L * s) + px * o, Y(fy + uy * L * s) - py * o]; }), S.st ? C.o : C.ink, 2.5); g.dot(X(fx), Y(fy), 4, C.ink, false); g.dot(X(S.x), Y(S.y), 13, S.fell ? C.r : C.b);
    u.say(S.fell ? `跑了 ${S.n} 步就跌倒了。` : `已經跑了 ${S.n} 步，最近一次最高點 ${f2(S.ap)} m，前進速度 ${f2(S.vx)} m/s。`);
  });
});
D('10.44', '單腳跳：落腳點控制速度', '踩在「中立點」會維持速度；踩得比較前面會減速，比較後面會加速。', u => {
  const v = u.range('目標速度', -1.5, 1.5, .1, .6, ' m/s'), kv = u.range('速度修正增益', 0, .2, .005, .06), g = u.cv(320); let s, ft, st, fall, al, hist; const rs = () => { s = [0, 1.15, 0, 0]; ft = 0; st = false; fall = false; al = 0; hist = []; }; rs(); u.btn('重來', rs); const l0 = .8, K = 2200, m = 10;
  u.loop(dt => { if (!fall) { const n = 40, h = dt / n; for (let i = 0; i < n; i++) { if (!st) { const Ts = PI * sqrt(m / K), x = clamp(s[2] * Ts / 2 + kv.v * (s[2] - v.v), -.5, .5); al = Math.asin(x / l0); s[3] -= 9.8 * h; s[0] += s[2] * h; s[1] += s[3] * h; if (s[3] < 0 && s[1] <= l0 * cos(al)) { st = true; ft = s[0] + l0 * sin(al); } } else { const dx = s[0] - ft, l = hypot(dx, s[1]), f = K * (l0 - l) / m; s[2] += f * dx / l * h; s[3] += (f * s[1] / l - 9.8) * h; s[0] += s[2] * h; s[1] += s[3] * h; if (l >= l0 && s[3] > 0) { st = false; const want = sqrt(2 * 9.8 * max(0, 1.15 - s[1])); s[3] = lerp(s[3], want, .5); } } if (s[1] < .25) { fall = true; break; } } hist.push(s[2]); if (hist.length > 360) hist.shift(); } const k = 110, X = x => g.W / 2 + (x - s[0]) * k, Y = 190; g.ln(0, Y, g.W, Y, C.axis, 2); for (let i = floor(s[0]) - 4; i < s[0] + 4; i++) { g.ln(X(i), Y, X(i), Y + 8, C.axis, 2); } const fx = st ? ft : s[0] + l0 * sin(al), fy = st ? 0 : s[1] - l0 * cos(al); g.ln(X(s[0]), Y - s[1] * k, X(fx), Y - fy * k, C.ink, 5); g.dot(X(s[0]), Y - s[1] * k, 20, C.b); g.dot(X(fx), Y - fy * k, 6, C.o); const P = g.plot({ ...wide(g, 225, 60), xr: [0, 6], yr: [-2, 2], yl: '' }); P.hl(v.v, '目標速度'); P.line(hist.map((q, i) => [i / 60, q]), C.b); u.say(fall ? '跌倒了，按「重來」。' : `目前速度 ${f2(s[2])} m/s，目標 ${f1(v.v)} m/s`); });
});
D('10.46', '極限環：不同起點，最後跑同一圈', '這是 Van der Pol 振盪器：離中心太近會被推開，太遠會被拉回，所以最後都繞同一圈。點相平面任一處，加一個新起點。換成一般的阻尼系統，就只會停在中心。', u => {
  const mu = u.range('μ', .2, 3, .1, 1), md = u.select('系統', ['Van der Pol（有極限環）', '一般阻尼系統（停在中心）'], 0), g = u.cv(340), cl = [C.b, C.o, C.g, C.v, C.r]; let T = [], Pl = null, ci = 0;
  const add = (x, v) => { T.push({ s: [x, v], tr: [[x, v]], c: cl[ci++ % 5] }); if (T.length > 5) T.shift(); }; const reset = () => { T = []; ci = 0; add(.1, 0); add(3.5, 3); }; reset();
  u.drag((x, y, e) => { if (e === 'down' && Pl && x > Pl.x && x < Pl.x + Pl.w && y > Pl.y && y < Pl.y + Pl.h) add(Pl.iX(x), Pl.iY(y)); }); u.btn('重來', reset);
  u.loop(dt => {
    const f = (x, v) => [v, md.v ? -.3 * mu.v * v - x : mu.v * (1 - x * x) * v - x], h = .01;
    for (const p of T) { for (let i = 0; i < round(dt * 2 / h); i++) { const [x, v] = p.s, k1 = f(x, v), k2 = f(x + h / 2 * k1[0], v + h / 2 * k1[1]), k3 = f(x + h / 2 * k2[0], v + h / 2 * k2[1]), k4 = f(x + h * k3[0], v + h * k3[1]); p.s = [x + h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), v + h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])]; } p.tr.push(p.s.slice()); if (p.tr.length > 1500) p.tr.shift(); }
    const P = Pl = g.plot({ ...wide(g), xr: [-4, 4], yr: [-6, 6], xl: '位置 x', yl: '速度 v' }); T.forEach(p => { P.line(p.tr, p.c, null, 1.5); P.pt(p.s[0], p.s[1], p.c, 5); });
    const amp = T.map(p => max(...p.tr.slice(-400).map(q => abs(q[0])))); u.say(`每條軌跡最近的最大位置：${amp.map(f2).join('、')}。` + (md.v ? '阻尼系統全部停回中心。' : '不管從哪裡出發，最後都繞著大約 2 的同一圈。'));
  });
});
D('10.65', '傾斜多少，就往前加速多少', '多旋翼靠傾斜把推力的一部分轉到水平。藍色箭頭是推力，拆成往上（撐住重量）和往前（加速）。傾斜越多，要的推力越大；超過推重比，高度就保不住。', u => {
  const th = u.range('傾斜角', 0, 75, 1, 20, '°'), R = u.select('推重比（最大推力 ÷ 重量）', ['1.5', '2', '3'], 1), g = u.cv(300);
  u.draw(() => {
    const t = th.v * PI / 180, tw = [1.5, 2, 3][R.v], need = 1 / cos(t), a = 9.81 * Math.tan(t), lim = Math.acos(1 / tw) * 180 / PI, ok = need <= tw + 1e-9;
    const cx = g.W * .36, cy = 175, s = 70, up = [-sin(t), -cos(t)], side = [cos(t), -sin(t)];
    g.ln(20, 268, g.W - 20, 268, C.axis, 1);
    g.path([[cx - side[0] * 46, cy - side[1] * 46], [cx + side[0] * 46, cy + side[1] * 46]], C.ink, 5);
    [-1, 1].forEach(k => { const x = cx + side[0] * 46 * k, y = cy + side[1] * 46 * k; g.ell(x + up[0] * 6, y + up[1] * 6, 18, 4, -t, C.mute, 2); });
    g.dot(cx, cy, 7, C.ink);
    const T = min(need, tw), tx = cx - sin(t) * T * s, ty = cy - cos(t) * T * s;
    g.arrow(cx, cy, cx, cy + s, C.mute, 2); g.txt('重量', cx + 8, cy + s - 6, { z: 12, c: C.mute });
    g.ln(cx, cy, cx, cy - cos(t) * T * s, C.g, 2, [5, 4]); g.ln(cx, cy - cos(t) * T * s, tx, ty, C.o, 2, [5, 4]);
    g.arrow(cx, cy, tx, ty, ok ? C.b : C.r, 3);
    g.txt('往前', (cx + tx) / 2, cy - cos(t) * T * s - 12, { z: 12, c: C.o, a: 'center' }); g.txt('往上', cx + 8, cy - cos(t) * T * s / 2, { z: 12, c: C.g });
    const bx = g.W * .68, bw = g.W * .24, bh = 22, sc = bw / 3.2;
    g.txt('需要的推力（× 重量）', bx, 40, { z: 12, c: C.mute });
    g.rect(bx, 54, min(need, 3.2) * sc, bh, ok ? C.b : C.r); g.ln(bx + tw * sc, 48, bx + tw * sc, 54 + bh + 6, C.ink, 2); g.txt('上限 ' + tw, bx + tw * sc, 92, { z: 11, c: C.mute, a: 'center' });
    g.txt(`最多傾斜 ${round(lim)}°`, bx, 120, { z: 12, c: C.mute });
    u.say(ok ? `水平加速度 ${f2(a)} m/s²；要 ${f2(need)} 倍重量的推力（上限 ${tw} 倍，最多傾斜 ${round(lim)}°）。` : `要 ${f2(need)} 倍重量的推力，超過上限 ${tw} 倍（最多傾斜 ${round(lim)}°）。全力推時水平加速度 ${f2(9.81 * tw * sin(t))} m/s²，但同時有 ${f2(9.81 * (1 - tw * cos(t)))} m/s² 往下的加速度，高度會掉。`);
  });
});
