// ROS 2 篇第四章：ros2_control
// R4.9：一個關節（慣量 0.05、黏滯摩擦 0.05），追 ±0.5 rad、1 Hz 的正弦。
// 每個週期 read → update → write，算出的命令下一個週期才送到驅動器。
// 力矩命令：PD（200、4）在 ros2_control 裡算；位置命令：ros2_control 只送目標，驅動器自己每秒 4000 次做同樣的 PD。
const R4J = .05, R4B = .05, R4KP = 200, R4KD = 4;
function r4Track(effort, f, T = 3) {
  const dt = 1e-5, qd = t => .5 * sin(2 * PI * t), vd = t => PI * cos(2 * PI * t), tr = [];
  let q = 0, v = 0, tau = 0, pend = null, sp = 0, spv = 0, nxt = 0, nd = 0, err = 0, n = 0, bad = false;
  for (let i = 0; i * dt < T; i++) {
    const t = i * dt;
    if (t >= nxt - 1e-12) { if (pend) { if (effort) tau = pend[0]; else { sp = pend[0]; spv = pend[1]; } } pend = effort ? [R4KP * (qd(t) - q) + R4KD * (vd(t) - v)] : [qd(t), vd(t)]; nxt += 1 / f; }
    if (!effort && t >= nd - 1e-12) { tau = R4KP * (sp - q) + R4KD * (spv - v); nd += 1 / 4000; }
    v += (tau - R4B * v) / R4J * dt; q += v * dt;
    if (t > 1) { err += abs(q - qd(t)); n++; }
    if (i % 200 === 0) tr.push([t, q * 180 / PI]);
    if (abs(q) > 3) { bad = true; break; }
  }
  return { tr, bad, err: err / max(1, n) * 180 / PI };
}
const R4F = [1000, 500, 250, 150, 125, 100, 50];
D('R4.9', '命令介面：力矩還是位置，更新頻率的影響不一樣', '關節要追一條正弦。送「力矩」時，控制律在 ros2_control 裡算，每個週期算一次；送「位置」時，ros2_control 只送目標，驅動器自己每秒 4000 次閉迴路。兩種都要等一個週期，命令才送到驅動器。', u => {
  const md = u.select('命令介面', ['力矩（ros2_control 算 PD）', '位置（驅動器自己閉迴路）'], 0), fr = u.select('ros2_control 每秒更新', R4F.map(f => f + ' 次'), 0), g = u.cv(280);
  u.draw(() => {
    const f = R4F[fr.v], r = r4Track(md.v === 0, f), P = g.plot({ ...wide(g), xr: [0, 3], yr: [-45, 45], xl: '時間 (s)', yl: '關節角度 (°)' });
    P.fn(t => .5 * sin(2 * PI * t) * 180 / PI, C.axis, '目標', 1.5, [5, 4]); P.line(r.tr, md.v === 0 ? C.b : C.o, '實際', 2);
    u.say(r.bad ? `每秒更新 ${f} 次：失控。命令晚到的時間太長，力矩迴路不穩定。` : `每秒更新 ${f} 次：第 1 秒以後平均誤差 ${f2(r.err)}°。`);
  });
});

// R4.11：先用速度控制器手動把關節移到 Q（0.8 秒內移完、停住），第 1 秒換成位置控制器。
// 驅動器的位置迴路：二階、自然頻率 40 rad/s、臨界阻尼，最快每秒 3 rad。
function r4Switch(Q, fromNow) {
  const dt = .001, tr = []; let q = 0, v = 0, mxv = 0, travel = 0, target = 0;
  for (let i = 0; i <= 2500; i++) {
    const t = i * dt;
    if (t < 1) { v = t < .8 ? Q / .8 : 0; q += v * dt; }
    else {
      if (abs(t - 1) < dt / 2) target = fromNow ? q : 0;
      const a = 1600 * (target - q) - 80 * v; v = clamp(v + a * dt, -3, 3); const q0 = q; q += v * dt; travel += abs(q - q0); mxv = max(mxv, abs(v));
    }
    tr.push([t, q * 180 / PI, (t < 1 ? NaN : target * 180 / PI)]);
  }
  return { tr, mxv, travel };
}
D('R4.11', '換控制器：新的控制器從哪裡開始', '先用速度控制器把關節手動移到某個位置，第 1 秒換成位置控制器。位置控制器上次停用前的目標是 0°。啟動時沿用舊目標，還是從目前的位置開始？', u => {
  const md = u.select('位置控制器啟動時', ['沿用上次的目標（0°）', '從目前的位置開始'], 0), qq = u.range('切換前手動移了', .2, 1, .1, .8, ' rad'), g = u.cv(280);
  u.draw(() => {
    const r = r4Switch(qq.v, md.v === 1), P = g.plot({ ...wide(g), xr: [0, 2.5], yr: [-10, 60], xl: '時間 (s)', yl: '關節角度 (°)' });
    P.vl(1, '換控制器'); P.line(r.tr.map(p => [p[0], p[2]]), C.axis, '位置控制器的目標', 1.5, [5, 4]); P.line(r.tr.map(p => [p[0], p[1]]), md.v ? C.g : C.r, '實際', 2);
    u.say(`換控制器之後，關節又跑了 ${f1(r.travel * 180 / PI)}°，最快每秒 ${f1(r.mxv)} rad。${md.v ? '從目前的位置開始：停在原地，不會動。' : '沿用舊目標：關節用驅動器允許的最快速度衝回 0°。'}`);
  });
});
