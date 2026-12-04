// 結論測試：確認示範真的演出它說的道理。
import path from 'node:path';
import { chromium } from 'playwright';
import { pathToFileURL, fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1280, height: 900 } });
let cur = '', bad = 0, n = 0;
async function open(id) {
  const k = id.split('.')[0], ch = k[0] === 'A' ? 'ai' + k.slice(1).padStart(2, '0') : 'ch' + k.padStart(2, '0');
  if (cur !== ch) { await pg.goto(pathToFileURL(path.join(ROOT, `docs/${ch}.html`)).href); cur = ch; }
  const el = await pg.$(`[data-demo="${id}"]`); await el.scrollIntoViewIfNeeded(); await pg.waitForFunction(e => e._ui && e._ui.vis, el);
  // 停掉自動播放，改成測試自己推進時間，結果才可重複
  await el.evaluate(e => { if (!e._ui.manual) { e._ui.manual = true; const f = e._ui.fn; e._ui.step = s => { for (let i = 0; i < s * 60; i++) { e._ui.g.clear(); f(1 / 60); } }; if (e._ui.anim) e._ui.fn = () => { }; } });
  return {
    set: (i, v) => el.evaluate((e, [i, v]) => { const x = e.querySelectorAll('input[type=range]')[i]; x.value = v; x.dispatchEvent(new Event('input')); }, [i, v]),
    chk: (i, v) => el.evaluate((e, [i, v]) => { const x = e.querySelectorAll('input[type=checkbox]')[i]; x.checked = v; x.dispatchEvent(new Event('change')); }, [i, v]),
    sel: v => el.evaluate((e, v) => { const x = e.querySelector('select'); x.value = v; x.dispatchEvent(new Event('change')); }, v),
    btn: t => el.evaluate((e, t) => { const x = [...e.querySelectorAll('button')].find(q => q.textContent.startsWith(t)); if (!x) throw Error('無按鈕 ' + t); x.click(); }, t),
    say: (s = 1 / 60) => el.evaluate((e, s) => { if (e._ui.anim) e._ui.step(s); else { e._ui.g.clear(); e._ui.fn(0); } return e._ui.out.textContent; }, s),
    reset: () => { cur = ''; }
  };
}
const num = (s, k = 0) => +(s.match(/-?\d+\.?\d*/g) || [])[k];
async function T(name, f) { n++; try { const r = await f(); if (r !== true) throw Error(JSON.stringify(r)); console.log('✓', name); } catch (e) { bad++; console.log('✗', name, e.message); } cur = ''; }

await T('1.4 閉迴路誤差遠小於開迴路', async () => { const d = await open('1.4'), s = await d.say(), m = s.match(/開迴路 (-?[\d.]+)，閉迴路 (-?[\d.]+)/); return +m[1] > .4 && Math.abs(m[2]) < .02 || s; });
await T('1.6 加 I 後誤差消失', async () => { const d = await open('1.6'); await d.set(2, 6); const a = num((await d.say()).split('最後誤差')[1]); await d.set(1, 20); const c = num((await d.say()).split('最後誤差')[1]); return a > .2 && Math.abs(c) < .03 || [a, c]; });
await T('1.20 更新太慢會失控', async () => { const d = await open('1.20'); const a = await d.say(); await d.set(0, .5); const c = await d.say(); return /穩定/.test(a) && /失控/.test(c) || [a, c]; });
await T('2.8 俯仰 90° 兩軸重合', async () => { const d = await open('2.8'); await d.set(1, 90); return /萬向鎖/.test(await d.say()); });
await T('2.12 SLERP 路徑不比歐拉角長', async () => { const d = await open('2.12'); const r = await pg.evaluate(() => { const e = document.querySelector('[data-demo="2.12"]'), t = [], o = e._ui.g.txt; e._ui.g.txt = function (s) { t.push(s); }; e._ui.g.clear(); e._ui.fn(0); e._ui.g.txt = o; return t; }); const a = num(r[0]), c = num(r[1]); return c <= a || r; });
await T('3.16 重力補償消除誤差', async () => { const d = await open('3.16'); const a = num((await d.say(6)).split('差')[1]); await d.chk(0, true); const c = num((await d.say(6)).split('差')[1]); return a > 5 && Math.abs(c) < .2 || [a, c]; });
await T('3.17 快速拉動就不黏滑', async () => { const d = await open('3.17'); const a = await d.say(); await d.set(3, 1.5); const c = await d.say(); return /黏滑/.test(a) && !/黏滑/.test(c) || [a, c]; });
await T('3.31 右傾產生向右水平力', async () => { const d = await open('3.31'); await d.set(2, 15); return num((await d.say(2)).split('水平分力')[1]) > 1; });
await T('4.24 速度環太慢會超調', async () => { const d = await open('4.24'); const a = await d.say(); await d.set(1, 8); const c = await d.say(); return num(a.split('超調')[1]) < 2 && num(c.split('超調')[1]) > 10 || [a, c]; });
await T('5.22 融合優於只信加速度計', async () => { const d = await open('5.22'); const a = num((await d.say())); await d.set(0, .8); const c = num(await d.say()); await d.set(0, 1); const e = num(await d.say()); return a < e && a < 8 || [a, c, e]; });
await T('5.27 濾波優於單次量測', async () => { const d = await open('5.27'); return num((await d.say()).split('平均誤差')[1]) < .8; });
await T('5.32 粒子會集中到真實位置', async () => { const d = await open('5.32'); for (let i = 0; i < 14; i++) await d.btn('往前走'); const s = await d.say(); const m = s.match(/猜測 ([\d.]+).*真實 ([\d.]+)/); return Math.abs(m[1] - m[2]) < .6 || s; });
await T('5.47 檢查降低誤差', async () => { const d = await open('5.47'); const a = num((await d.say()).split('平均誤差')[1]); await d.chk(0, false); const c = num((await d.say()).split('平均誤差')[1]); return a < c * .6 || [a, c]; });
await T('6.9 Anti-windup 降低超調', async () => { const d = await open('6.9'); const a = num(await d.say()); await d.chk(0, true); const c = num(await d.say()); return c < a || [a, c]; });
await T('6.15 理論與模擬超調一致', async () => { const d = await open('6.15'); for (const z of [.2, .5, .7]) { await d.set(0, z); const s = await d.say(); if (Math.abs(num(s) - num(s, 1)) > 1) return s; } return true; });
await T('6.20 臨界增益 K=6', async () => { const d = await open('6.20'); await d.set(0, 5.8); const a = await d.say(); await d.set(0, 6.2); const c = await d.say(); return !/不穩定/.test(a) && /不穩定/.test(c) || [a, c]; });
await T('6.22 K=30 為界', async () => { const d = await open('6.22'); await d.set(0, 29); const a = num(await d.say()); await d.set(0, 31); const c = num(await d.say()); return a < 0 && c > 0 || [a, c]; });
await T('6.38 邊界層減少誤差以外的抖振（12.94）', async () => { const d = await open('12.94'); const a = num(await d.say(), 1); await d.set(0, .2); await d.set(1, 2); const c = num(await d.say(), 1); return c < a / 3 || [a, c]; });
await T('6.50 預測太短會衝過頭或更差', async () => { const d = await open('6.50'); const o = s => num(s.split('衝過頭')[1]); await d.set(0, 5); const c = o(await d.say()); await d.set(0, 30); const e = o(await d.say()); return c > 1 && e < .4 || [c, e]; });
await T('6.60 濾波不進禁區，關掉會進', async () => { const d = await open('6.60'); let mn = 9; for (let i = 0; i < 60; i++) mn = Math.min(mn, num(await d.say(.1))); await d.chk(0, false); await d.btn('回到起點'); let m2 = 9; for (let i = 0; i < 60; i++) m2 = Math.min(m2, num(await d.say(.1))); return mn > -.01 && m2 < -.5 || [mn, m2]; });
await T('7.12 Jerk 小則殘餘晃動小', async () => { const d = await open('7.12'); await d.set(0, 200); const a = num((await d.say()).split('最大晃動')[1]); await d.set(0, 8); const c = num((await d.say()).split('最大晃動')[1]); return c < a || [a, c]; });
await T('7.34 兩法路長相同且 A* 展開較少', async () => { const d = await open('7.34'); const a = await d.say(); await d.sel(1); const c = await d.say(); return num(a, 0) < num(a, 1) && a.split('路長')[1] === c.split('路長')[1] || [a, c]; });
await T('7.42 RRT 找到路', async () => { const d = await open('7.42'); return /路長/.test(await d.say(8)); });
await T('7.61 正中目標會卡住', async () => { const d = await open('7.61'); await d.set(0, 4); return /卡住/.test(await d.say(15)); });
await T('7.63 DWA 到達且不卡', async () => { const d = await open('7.63'); const s = await d.say(40); return /到達/.test(s) || s; });
await T('8.16 阻尼壓低關節速度', async () => { const d = await open('8.16'); const a = num(await d.say()); await d.set(0, 40); const c = num(await d.say()); return c < a / 5 && c < 8 || [a, c]; });
await T('8.22 零空間動作末端不動', async () => { const d = await open('8.22'); await d.set(0, 1); let m = 0; const q0 = (await d.say(.02)).split('關節角')[1]; for (let i = 0; i < 20; i++) m = Math.max(m, num(await d.say(.1))); const q1 = (await d.say(.02)).split('關節角')[1]; return m < 5 && q0 !== q1 || [m, q0, q1]; });
await T('8.48 優先權保住滾轉', async () => { const d = await open('8.48'); const a = num((await d.say()).split('滾轉做到')[1]); await d.sel(1); const c = num((await d.say()).split('滾轉做到')[1]); return c === 100 && a < 90 || [a, c]; });
await T('9.37 硬環境：阻抗較穩、導納先跳', async () => { const d = await open('9.37'); await d.set(0, 4); const s = await d.say(); return /阻抗穩定/.test(s) && /導納持續/.test(s) || s; });
await T('9.40 力控制起伏較小', async () => { const w = s => { const m = s.match(/([\d.]+)～([\d.]+)/); return m[2] - m[1]; }; const d = await open('9.40'); const a = w(await d.say()); await d.sel(1); const c = w(await d.say()); return a < c / 2 || [a, c]; });
await T('9.48 硬環境振盪', async () => { const d = await open('9.48'); const a = await d.say(); await d.set(0, 250); const c = await d.say(); return /穩定/.test(a) && /振盪/.test(c) || [a, c]; });
await T('10.9 推一下救得回來', async () => { const d = await open('10.9'); await d.say(3); await d.btn('推一下'); const s = await d.say(8); return Math.abs(num(s)) < 2 || s; });
await T('10.22 不踏步會倒、踏步能站', async () => { const d = await open('10.22'); await d.btn('重推'); const a = await d.say(4); await d.btn('重來'); await d.chk(0, true); await d.btn('重推'); const c = await d.say(5); return /倒了/.test(a) && /不用踏步/.test(c) || [a, c]; });
await T('10.44 跳 20 秒不倒且接近目標', async () => { const d = await open('10.44'); const s = await d.say(20); return !/跌倒/.test(s) && Math.abs(num(s) - .6) < .4 || s; });
await T('11.43 Huber 抗離群', async () => { const sl = s => +s.match(/\+ (-?[\d.]+)x/)[1]; const d = await open('11.43'); const o = sl(await d.say()); await d.btn('加入'); const a = sl(await d.say()); await d.chk(0, true); const c = sl(await d.say()); return Math.abs(c - o) < Math.abs(a - o) || [o, a, c]; });
await T('11.49 會遺忘才追得上變化', async () => { const d = await open('11.49'); const a = num(await d.say()); await d.set(0, 1); const c = num(await d.say()); return Math.abs(a - 3) < Math.abs(c - 3) || [a, c]; });
await T('11.117 高次過擬合', async () => { const d = await open('11.117'); const a = await d.say(); await d.set(0, 11); const c = await d.say(); return num(c) < num(a) && num(c, 1) > num(a, 1) || [a, c]; });
await T('12.22 DOB 降低誤差', async () => { const d = await open('12.22'); const a = num(await d.say()); await d.chk(0, false); const c = num(await d.say()); return a < c / 4 || [a, c]; });
await T('12.63 對準 80 Hz 幾乎消除', async () => { const d = await open('12.63'); const a = num(await d.say()); await d.set(0, 80); const c = num(await d.say()); return c < a / 2 || [a, c]; });
await T('12.79 ZV 降低殘餘擺動', async () => { const d = await open('12.79'); const a = num(await d.say(.1)); await d.chk(0, true); const c = num(await d.say(.1)); return c < a / 10 || [a, c]; });
await T('13.12 延遲大會失控', async () => { const d = await open('13.12'); const a = num((await d.say()).split('晃動')[1]); await d.set(0, 60); const s = await d.say(); return a < .01 && (/失控/.test(s) || num(s.split('晃動')[1]) > .1) || [a, s]; });
await T('13.37 100% 時 EDF 準時、RMS 遲到', async () => { const d = await open('13.37'); await d.set(0, 2); await d.set(1, 2); await d.set(2, 2); const a = await d.say(); await d.sel(1); const c = await d.say(); return /準時/.test(c) && /100%/.test(c) || [a, c]; });
await T('13.39 繼承縮短等待', async () => { const d = await open('13.39'); const g = s => num(s.split('花了')[1]); const a = g(await d.say()); await d.chk(0, true); const c = g(await d.say()); return c < a || [a, c]; });
await T('14.14 γ 大才選跨越', async () => { const d = await open('14.14'); await d.set(0, .3); const a = await d.say(); await d.set(0, .95); const c = await d.say(); return /「留在/.test(a) && /「跨越/.test(c) || [a, c]; });
await T('14.17 收斂後出現價值', async () => { const d = await open('14.17'); await d.btn('更新 50'); return /53/.test(await d.say()); });
await T('14.54 DAgger 降低偏離', async () => { const d = await open('14.54'); const a = num((await d.say()).split('最大偏離')[1]); for (let i = 0; i < 4; i++) await d.btn('DAgger'); const c = num((await d.say()).split('最大偏離')[1]); return c < a / 2 || [a, c]; });
await T('14.60 平均會撞、抽樣繞過', async () => { const d = await open('14.60'); const a = await d.say(); await d.sel(1); const c = await d.say(); return /撞上/.test(a) && /成功/.test(c) || [a, c]; });
await T('14.64 去雜訊後分兩群', async () => { const d = await open('14.64'); await d.set(0, 100); const s = await d.say(); const m = s.match(/(\d+) 條繞上方、(\d+)/); return m[1] > 0 && m[2] > 0 || s; });
await T('14.66 全部到達', async () => { const d = await open('14.66'); return /有 0 個/.test(await d.say()); });
await T('14.88 隨機化在偏離質量時較好', async () => { const d = await open('14.88'); await d.set(0, 70); await d.set(1, .35); const s = await d.say(), m = s.match(/隨機化 ([\d.]+)，只練 1 kg ([\d.]+)/); return +m[1] < +m[2] || s; });
await T('14.119 AI 補償降低偏離', async () => { const d = await open('14.119'); const a = Math.abs(num(await d.say())); await d.chk(0, false); const c = Math.abs(num(await d.say())); return a < c || [a, c]; });
await T('14.128 濾波不撞，關掉會撞', async () => { const r = []; const d = await open('14.128'); for (const a of [.3, 1.5, 5]) for (const m of [1, 4, 10]) { await d.set(0, a); await d.set(1, m); r.push([a, m, await d.say(7)]); } await d.chk(0, false); const c = await d.say(7); return r.every(x => !/撞/.test(x[2])) && /撞牆/.test(c) || [r, c]; });
await T('14.130 三種故障都切換且救回', async () => { for (const f of ['輸出 NaN', '推論卡住', '輸出亂跳']) { const d = await open('14.130'); await d.btn('重來'); await d.say(1); await d.btn(f); const s = await d.say(4); if (!/已切換/.test(s)) return [f, s]; } const d = await open('14.130'); await d.btn('重來'); await d.chk(0, false); await d.say(1); await d.btn('推論卡住'); const s = await d.say(5); return /沒有監督器/.test(s) || s; });
// 3D 示範
for (const id of ['2.8', '2.12', '2.21', '2.29', '3.5', '7.61', '8.18', '8.22', '8.45', '9.7', '10.14', '10.29']) await T(`${id} 轉視角畫面會變、還原會回來`, async () => {
  const d = await open(id); await d.say(); const el = await pg.$(`[data-demo="${id}"]`), cam = () => el.evaluate(e => [e._ui.s3.yaw, e._ui.s3.pitch].join()), pix = () => el.evaluate(e => { e._ui.anim ? e._ui.step(1 / 60) : (e._ui.g.clear(), e._ui.fn(0)); return e.querySelector('canvas').toDataURL(); });
  const c = await el.$('canvas'); await c.evaluate(e => e.scrollIntoView({ block: 'center' })); const bx = await c.boundingBox(), a = await cam(), p = await pix();
  await pg.mouse.move(bx.x + 12, bx.y + 12); await pg.mouse.down(); await pg.mouse.move(bx.x + 120, bx.y + 40, { steps: 4 }); await pg.mouse.up(); const m = await cam(), q = await pix(); await d.btn('視角還原'); const z = await cam(); return a !== m && a === z && p !== q || [a, m, z];
});
const dragBall = async (id, P, dx, dy) => { const el = await pg.$(`[data-demo="${id}"]`), c = await el.$('canvas'); await c.evaluate(e => e.scrollIntoView({ block: 'center' })); const bx = await c.boundingBox(), q = await el.evaluate((e, P) => { const p = e._ui.s3.px(P), g = e._ui.g; return [p[0] / g.W, p[1] / g.H]; }, P), x = bx.x + q[0] * bx.width, y = bx.y + q[1] * bx.height; await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x + dx, y + dy, { steps: 5 }); await pg.mouse.up(); };
await T('2.21 拖遠就無解', async () => { const d = await open('2.21'); const a = await d.say(); await dragBall('2.21', [1.1, .5, .9], 330, 0); const c = await d.say(); return /深藍解/.test(a) && /超出/.test(c) || [a, c]; });
await T('8.18 手臂伸直時橢球變扁', async () => { const d = await open('8.18'); const a = num(await d.say()); await d.set(2, 0); return a < 5 && /奇異點/.test(await d.say()); });
await T('8.22 拖動後手跟上', async () => { const d = await open('8.22'); await d.say(1); await dragBall('8.22', [.95, .25, 1], -60, 25); const a = num(await d.say(.02)), c = num(await d.say(3)); return a > 20 && c < 5 || [a, c]; });
await T('9.7 μ 小就滑', async () => { const d = await open('9.7'); const a = await d.say(); await d.set(0, .2); const c = await d.say(); return /不會滑/.test(a) && /✗ 會滑/.test(c); });
await T('10.14 重心拖出去會倒', async () => { const d = await open('10.14'); const a = await d.say(); await dragBall('10.14', [0, -2, 36], 300, 0); const c = await d.say(); return /穩定/.test(a) && /會倒/.test(c) || [a, c]; });
await T('沒有 WebGL 也畫得出 3D', async () => {
  const p2 = await b.newPage(); await p2.addInitScript(() => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : o.call(this, t, ...a); }; }); const er = []; p2.on('pageerror', e => er.push(e.message)); const ink = [];
  for (const id of ['2.8', '7.61', '8.18', '10.29']) { await p2.goto(pathToFileURL(path.join(ROOT, `docs/ch${id.split('.')[0].padStart(2, '0')}.html`)).href); const el = await p2.$(`[data-demo="${id}"]`); await el.scrollIntoViewIfNeeded(); await p2.waitForTimeout(400); if (process.argv[2]) await el.screenshot({ path: path.join(process.argv[2], `nogl-${id}.png`) }); ink.push(await el.evaluate(e => { const c = e.querySelector('canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) s++; return s / d.length * 4; })); }
  await p2.close(); return !er.length && ink.every(v => v > .02) || [er, ink];
});
// AI 篇第一章
await T('A1.2 x=1 時得到 0.91；不用激發函數就是直線', async () => { const d = await open('A1.2'); const a = await d.say(); await d.sel(2); const c = await d.say(); return /得到 0\.91/.test(a) && /得到 1\.50/.test(c) || [a, c]; });
await T('A1.6 小山谷、最低谷底、來回跳、飛走', async () => { const d = await open('A1.6'), r = [await d.say()]; await d.set(1, 2); r.push(await d.say()); await d.set(0, 1); r.push(await d.say()); await d.set(0, 4.5); r.push(await d.say()); return /小山谷/.test(r[0]) && /最低的谷底/.test(r[1]) && /來回跳/.test(r[2]) && /飛出/.test(r[3]) || r; });
await T('A1.8 反向傳播與實測斜率相同', async () => { const d = await open('A1.8'), r = []; for (const [x, w, b, t] of [[1, .8, .2, .5], [-1.5, -2, 1, -.8], [2, 1.3, -.4, 1]]) { await d.set(0, x); await d.set(1, w); await d.set(2, b); await d.set(3, t); const s = await d.say(); r.push(s); if (!/兩者相同/.test(s)) return r; } return true; });
await T('A1.10 一個神經元學不會波浪，八個可以', async () => { const d = await open('A1.10'); const f = async () => { await d.btn('訓練 1000'); await d.btn('訓練 1000'); return +(await d.say()).match(/誤差 ([\d.]+)/)[1]; }; const a = await f(); await d.set(0, 1); const c = await f(); return a < .01 && c > .1 || [a, c]; });
await T('A1.11 驗證誤差先降後升；沒有雜訊就不會', async () => { const d = await open('A1.11'); const f = s => s.match(/訓練題誤差 ([\d.]+)，驗證題誤差 ([\d.]+)。驗證題誤差最低在第 \d+ 步（([\d.]+)）/).slice(1).map(Number); const a = f(await d.say(60)); await d.set(1, 0); const c = f(await d.say(60)); return a[0] * 3 < a[1] && a[1] > a[2] * 1.1 && c[1] < .01 || [a, c]; });
await T('A1.13 差 6 倍約 230 步，縮放後 3 步', async () => { const d = await open('A1.13'); const a = num((await d.say()).split('走了')[1]); await d.chk(0, true); const c = num((await d.say()).split('走了')[1]); return a > 200 && a < 260 && c === 3 || [a, c]; });
await T('A1.14 範圍外誤差遠大於範圍內', async () => { const d = await open('A1.14'), r = []; for (const w of [1, 2, 3]) { await d.set(0, w); const m = (await d.say()).match(/範圍內最大誤差 ([\d.]+).*最大誤差 ([\d.]+)/); r.push([+m[1], +m[2]]); } return r.every(q => q[0] < .05 && q[1] > 10 * q[0] && q[1] > .5) || r; });
await T('A1.15 與內文表格一致', async () => { const d = await open('A1.15'); const a = await d.say(); await d.set(1, 1.1); const c = await d.say(); return /範圍內|在訓練範圍/.test(a) && /專家扶正了；網路也扶正了/.test(a) && /專家扶正了；網路讓它倒下了/.test(c) || [a, c]; });
// AI 篇第二章
await T('A2.2 與內文表格一致', async () => { const d = await open('A2.2'), r = []; for (const [e, v, p] of [[0, .55, 44], [.05, .65, 87.7], [.1, .66, 94.9], [.2, .65, 98.1], [.5, .6, 99.8], [1, .5, 35.5]]) { await d.set(0, e); const m = (await d.say()).match(/每次得 ([\d.]+) 分，([\d.]+)%/); r.push([+m[1] - v, +m[2] - p]); } return r.flat().every(x => Math.abs(x) < 1e-9) || r; });
await T('A2.3 與內文表格一致', async () => { const d = await open('A2.3'), r = []; for (const [g, v, k] of [[.9, '0.35', 10], [.99, '0.90', 100], [.5, '0.001', 2]]) { await d.set(0, g); const s = await d.say(); r.push(s.includes(`只算 ${v} 分`) && s.includes(`${k} 步以內`) || s); } await d.set(0, 0); r.push(/只在乎這一步/.test(await d.say())); return r.every(x => x === true) || r; });
await T('A2.6 練 10 回合還不知道，110 回合走 10 步到終點；γ=0 學不會', async () => { const d = await open('A2.6'), r = []; await d.btn('訓練 10 回合'); r.push(await d.say()); await d.btn('訓練 100 回合'); r.push(await d.say()); await d.set(0, 0); for (let i = 0; i < 3; i++) await d.btn('訓練 100 回合'); r.push(await d.say()); return /已訓練 10 回合.*在起點就不知道/.test(r[0]) && /已訓練 110 回合.*走 10 步到終點/.test(r[1]) && /已訓練 300 回合.*在起點就不知道/.test(r[2]) || r; });
await T('A2.8 與內文表格一致', async () => { const d = await open('A2.8'), r = []; for (const m of [0, 1, 2]) { await d.sel(m); const s = []; for (let i = 0; i < 5; i++) { s.push(await d.say()); await d.btn('換一組'); } r.push(s); } const c = (a, re) => a.filter(s => re.test(s)).length; return c(r[0], /走 10 步到終點/) === 5 && c(r[1], /來回繞圈/) === 5 && c(r[2], /到終點/) === 5 && c(r[2], /走 14 步到終點/) === 2 && new Set(r[1].map(s => s.match(/第 (\d) 組/)[1])).size === 5 || r; });
await T('A2.10 與內文表格一致', async () => { const d = await open('A2.10'), r = [+(await d.say()).match(/平均撐 ([\d.]+) 秒/)[1]]; for (let i = 0; i < 4; i++) { await d.btn('訓練 10 輪'); r.push(+(await d.say()).match(/平均撐 ([\d.]+) 秒/)[1]); } const s = await d.say(), m = +s.match(/約 (\d+) 分鐘/)[1]; return JSON.stringify(r) === JSON.stringify([.8, 3.3, 6.2, 8, 9.7]) && /共試了 1920 回合/.test(s) && m >= 165 && m <= 175 || [r, s]; });
await T('A2.10 第 29 輪 8.7 秒，第 30 輪 8.0 秒', async () => { const d = await open('A2.10'); await d.btn('訓練 10 輪'); await d.btn('訓練 10 輪'); for (let i = 0; i < 9; i++) await d.btn('訓練 1 輪'); const a = await d.say(); await d.btn('訓練 1 輪'); const c = await d.say(); return /已訓練 29 輪.*平均撐 8.7 秒/.test(a) && /已訓練 30 輪.*平均撐 8.0 秒/.test(c) || [a, c]; });
await T('A2.12 固定設定 10 種，隨機換設定 24 種', async () => { const d = await open('A2.12'); const a = await d.say(); await d.sel(1); const c = await d.say(); return /10 種站得住/.test(a) && /24 種站得住/.test(c) || [a, c]; });
// AI 篇第四章
await T('A4.4 考很多次會散開，題數多就收斂', async () => { const d = await open('A4.4'); await d.btn('再考 200'); const w = s => { const m = s.match(/最低 ([\d.]+)%，最高 ([\d.]+)%/); return m[2] - m[1]; }; const a = w(await d.say()); await d.set(1, 200); await d.btn('再考 200'); const c = w(await d.say()); return a > 30 && c < a / 2 || [a, c]; });
await T('A4.5 測 4 倍次數，寬度約減半', async () => { const d = await open('A4.5'); const w = s => +s.match(/寬 ([\d.]+)/)[1]; await d.btn('再測 10 '); for (let i = 0; i < 8; i++) await d.btn('再測 10 '); const a = w(await d.say()); for (let i = 0; i < 3; i++) await d.btn('再測 100'); const c = w(await d.say()); return c / a > .4 && c / a < .6 || [a, c]; });
await T('A4.6 Wilson 比簡單算法更接近 95%', async () => { const d = await open('A4.6'); const f = s => +s.match(/平均 ([\d.]+)%/)[1]; const a = f(await d.say()); await d.sel(1); const c = f(await d.say()); return Math.abs(a - 95) < 3 && c < 85 || [a, c]; });
await T('A4.7 與內文表格一致', async () => { const d = await open('A4.7'), r = []; for (const [n, v] of [[10, 25.9], [30, 9.5], [100, 3], [300, 1]]) { await d.set(0, n); r.push([+(await d.say()).match(/高達 ([\d.]+)%/)[1], v]); } return r.every(q => Math.abs(q[0] - q[1]) < .051) || r; });
await T('A4.9 與內文表格一致', async () => { const d = await open('A4.9'), r = []; for (const [n, v, t] of [[10, 22, 18], [20, 18, 11], [50, 10, 5], [100, 4, 2]]) { await d.set(2, n); const m = (await d.say()).match(/甲成績較高 ([\d.]+)%，平手 ([\d.]+)%/); r.push([Math.round(m[1]) - v, Math.round(m[2]) - t]); } return r.flat().every(x => x === 0) || r; });
await T('A4.10 難度差異大時配對較穩；沒有差異時差不多', async () => { const d = await open('A4.10'); const f = s => { const m = s.match(/不同題目 ±([\d.]+)，同一份題目 ±([\d.]+)/); return m[2] / m[1]; }; const a = f(await d.say()); await d.set(0, 0); const c = f(await d.say()); return a < .8 && c > .9 && c < 1.1 || [a, c]; });
await T('A4.11 先後分開偏差最大，隨機為零', async () => { const d = await open('A4.11'), v = []; for (const i of [0, 1, 2]) { await d.sel(i); v.push(+(await d.say()).match(/高 (-?[\d.]+)/)[1]); } return v[0] > 10 && v[1] > 0 && v[1] < 2 && v[2] === 0 || v; });
await T('A4.12 偷看 10 次約兩成，看一次約 5%', async () => { const d = await open('A4.12'); const m = (await d.say()).match(/次是 ([\d.]+)%；只在最後看一次是 ([\d.]+)%/); return m[1] > 15 && m[1] < 25 && m[2] > 3 && m[2] < 8 || m.slice(1); });
await T('A4.13 與內文表格一致', async () => { const d = await open('A4.13'), r = []; for (const [k, v] of [[1, 60], [5, 72], [10, 76], [20, 80]]) { await d.set(0, k); r.push([+(await d.say()).match(/會報告 ([\d.]+)%/)[1], v]); } return r.every(q => Math.abs(q[0] - q[1]) <= .51) || r; });
await T('A4.15 比例不同會反轉，相同就一致', async () => { const d = await open('A4.15'); const a = await d.say(); await d.btn('讓比例'); const c = await d.say(); return /甲 67.0%，乙 82.0%.*相反/.test(a) && /一致/.test(c) || [a, c]; });
await b.close(); console.log(`結論測試 ${n} 項，失敗 ${bad}`); process.exit(bad ? 1 : 0);
