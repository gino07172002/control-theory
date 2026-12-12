// 真瀏覽器測試：每個示範逐一操作所有控制項，檢查錯誤、空白畫布、NaN 文字與版面溢出。
// 以子目錄方式提供網站（和 GitHub Pages 相同），確認相對路徑正確。
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), shots = process.argv[2];
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, 'docs', u.replace(/^\/control-theory\//, '')); if (!u.startsWith('/control-theory/') || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
await new Promise(d => srv.listen(0, d)); const base = `http://localhost:${srv.address().port}/control-theory/`;
const b = await chromium.launch(); let fails = [], n = 0, ops = 0;
const pages = fs.readdirSync(path.join(ROOT, 'docs')).filter(f => f.endsWith('.html')).sort();
for (const vp of [{ width: 1280, height: 900 }, { width: 375, height: 800 }]) {
  const ctx = await b.newContext({ viewport: vp, hasTouch: vp.width < 500 });
  for (const f of pages) {
    const pg = await ctx.newPage(); const tag = `${f}@${vp.width}`;
    pg.on('pageerror', e => fails.push(`${tag} 程式錯誤 ${e.message} ${(e.stack || '').split('\n')[1] || ''}`)); pg.on('console', m => m.type() === 'error' && fails.push(`${tag} console ${m.text()}`)); pg.on('response', r => r.status() >= 400 && fails.push(`${tag} ${r.status()} ${r.url()}`));
    await pg.goto(base + f); await pg.waitForTimeout(150);
    const over = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 1) fails.push(`${tag} 版面超出 ${over}px`);
    const broken = await pg.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].filter(a => !document.getElementById(decodeURIComponent(a.hash.slice(1)))).map(a => a.hash)); if (broken.length) fails.push(`${tag} 失效連結 ${broken}`);
    for (const el of await pg.$$('[data-demo]')) {
      const id = await el.getAttribute('data-demo'); await el.scrollIntoViewIfNeeded(); await pg.waitForFunction(e => e._ui && e._ui.vis, el); await pg.waitForTimeout(60); n++;
      const state = () => el.evaluate(e => { const c = e.querySelector('canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0, h = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3]) s++; h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7 + d[i + 3]) | 0; } return { ink: s / d.length * 4, h: h + '|' + e.querySelector('.say').textContent, say: e.querySelector('.say').textContent }; });
      const chk = async w => { const s = await state(); if (s.ink < .003) fails.push(`${tag} ${id} ${w} 畫面空白`); if (/NaN|undefined|Infinity/.test(s.say)) fails.push(`${tag} ${id} ${w} 文字異常：${s.say}`); return s; };
      const first = await chk('初始'); if (!first.say && id !== '7.21') fails.push(`${tag} ${id} 沒有說明文字`);
      if (shots) { await el.screenshot({ path: path.join(shots, `${id}-${vp.width}.png`) }); }
      const anim = await el.evaluate(e => !!e._ui.anim);
      // 每個控制項都要真的改變畫面（動畫類只查錯誤）
      for (const i of await el.$$('input[type=range]')) { const name = await i.evaluate(e => e.parentElement.textContent); const v0 = await i.inputValue(), before = await state(); let moved = false; for (const k of ['min', 'max']) { await i.evaluate((e, k) => { e.value = e[k]; e.dispatchEvent(new Event('input')); }, k); await pg.waitForTimeout(30); ops++; const s = await chk(`${name}=${k}`); if (s.h !== before.h) moved = true; } if (!moved && !anim) fails.push(`${tag} ${id} 滑桿「${name}」沒作用`); await i.evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, v0); }
      for (const i of await el.$$('input[type=checkbox]')) { await i.click(); ops++; await pg.waitForTimeout(40); await chk('勾選'); await i.click(); }
      for (const s of await el.$$('select')) for (const v of await s.$$eval('option', o => o.map(x => x.value))) { await s.selectOption(v); ops++; await pg.waitForTimeout(30); await chk('選項' + v); }
      for (const t of await el.$$('button')) { await t.click(); ops++; await pg.waitForTimeout(30); await chk('按鈕'); }
      if (await el.$('canvas.drag')) { const c = await el.$('canvas'); await c.scrollIntoViewIfNeeded(); const bx = await c.boundingBox(); for (const [p, q] of [[.2, .3], [.5, .5], [.8, .6], [.05, .95]]) { await pg.mouse.move(bx.x + bx.width * p, bx.y + bx.height * q); await pg.mouse.down(); await pg.mouse.move(bx.x + bx.width * q, bx.y + bx.height * p, { steps: 4 }); await pg.mouse.up(); ops++; await pg.waitForTimeout(30); await chk('拖動'); } }
    }
    const qz = await pg.$('.quiz button'); if (f !== 'index.html' && f !== 'ro-lab.html') { if (!qz) fails.push(`${tag} 沒有複習按鈕`); else await qz.click(); }
    await pg.close();
  }
  await ctx.close();
}
await b.close(); srv.close();
[...new Set(fails)].forEach(x => console.log('✗', x));
console.log(`示範檢查 ${n} 次（含手機寬度），操作 ${ops} 次，問題 ${new Set(fails).size} 個`);
process.exit(fails.length ? 1 : 0);
