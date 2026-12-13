// ROS 2 篇第六章：模擬時間、重播
// R6.2：模擬器跑得比真實慢（每 1 秒真實時間只模擬 RTF 秒）。位置 PID 每 0.01 秒（模擬時間）執行一次。
// 控制器算積分與微分用的 dt：用模擬時間就是 0.01；用電腦時間，量到的是 0.01 / RTF。
function r6Pid(rtf, wall) {
  const dt = .01, dtc = wall ? dt / rtf : dt, tr = []; let x = 0, v = 0, I = 0, ep = 1, mx = 0, bad = false;
  for (let k = 0; k < 1000; k++) {
    const e = 1 - x; I += e * dtc; const d = (e - ep) / dtc; ep = e; const u = 8 * e + 4 * I + 3 * d;
    for (let s = 0; s < 10; s++) { v += (u - .5 * v) * dt / 10; x += v * dt / 10; }
    mx = max(mx, x); tr.push([(k + 1) * dt, x]); if (abs(x) > 50) { bad = true; break; }
  }
  const tail = tr.slice(-200), settled = !bad && tail.every(p => abs(p[1] - 1) < .05);
  return { tr, os: (mx - 1) * 100, bad, settled };
}
const R6RTF = [1, .5, .25, .1];
D('R6.2', '模擬跑得比真實慢：控制器用錯時鐘', '模擬器算不過來時，1 秒真實時間只模擬了一部分。控制器用「電腦時間」算 dt，會以為每一步過了比較久：積分變大、微分變小，等於偷偷改了 PID 增益。', u => {
  const ck = u.select('控制器算 dt 用', ['模擬時間（/clock）', '電腦時間'], 1), rt = u.select('模擬速度（相對真實時間）', ['1 倍', '0.5 倍', '0.25 倍', '0.1 倍'], 1), g = u.cv(280);
  u.draw(() => {
    const rtf = R6RTF[rt.v], r = r6Pid(rtf, ck.v === 1), ref = r6Pid(1, false), P = g.plot({ ...wide(g), xr: [0, 10], yr: [-.5, 2.5], xl: '模擬時間 (s)', yl: '位置' });
    P.hl(1); P.line(ref.tr, C.axis, '模擬速度 1 倍時', 1.5, [5, 4]); P.line(r.tr, ck.v ? C.r : C.b, ck.v ? '用電腦時間' : '用模擬時間', 2);
    u.say(r.bad ? '結果：失控。' : `結果：最多超出目標 ${round(r.os)}%${r.settled ? '，最後穩定下來' : '，10 秒內沒有穩定下來'}。${ck.v === 0 ? '用模擬時間，模擬快或慢都一樣。' : rtf === 1 ? '模擬速度剛好 1 倍時，兩種時鐘一樣，錯誤看不出來。' : '模擬越慢，積分被放大、微分被縮小得越多。'}`);
  });
});

// R6.6：記錄下來的光達 20 次／秒。重播時，節點每筆要花 30 ms（電腦的真實時間，不會跟著重播速度變），佇列深度 10。
function r6Replay(rate, T = 20) {
  const per = .05 / rate, p = .03, N = 10, Q = [], age = []; let busy = 0, next = 0, done = 0, tot = 0;
  for (let i = 0; i * .0005 < T / rate; i++) {
    const t = i * .0005;
    if (t >= next - 1e-9) { Q.push(next); tot++; if (Q.length > N) Q.shift(); next += per; }
    if (t >= busy - 1e-9 && Q.length) { const s = Q.shift(); busy = t + p; done++; age.push([t * rate, (t + p - s) * rate * 1000]); }
  }
  const h = age.slice(floor(age.length / 2));
  return { age, used: done / tot * 100, avg: h.reduce((a, q) => a + q[1], 0) / h.length };
}
const R6RATE = [.5, 1, 2, 4];
D('R6.6', '重播得太快：結果和現場不一樣', '把現場錄下的光達資料（每秒 20 筆）重播給一個節點，節點每筆要花 30 ms。重播速度加倍時，資料來得比較快，但節點處理一筆的時間沒有變。', u => {
  const rr = u.select('重播速度', ['0.5 倍', '1 倍', '2 倍', '4 倍'], 2), g = u.cv(280);
  u.draw(() => {
    const r = r6Replay(R6RATE[rr.v]), P = g.plot({ ...wide(g), xr: [0, 20], yr: [0, 800], xl: '記錄裡的時間 (s)', yl: '處理的資料多舊 (ms)' });
    P.line(r.age, C.b, '重播 ' + ['0.5', '1', '2', '4'][rr.v] + ' 倍', 2);
    u.say(`處理了 ${round(r.used)}% 的資料；後半段，每筆處理完時已經是 ${round(r.avg)} ms 前（記錄裡的時間）的資料。${r.used > 99 ? '重播速度節點跟得上，結果和現場一樣。' : '節點跟不上，佇列排滿、資料被丟掉，結果和現場不一樣。'}`);
  });
});
