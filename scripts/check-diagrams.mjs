// 檢查文字圖。先執行 npm run build。
// 一、原稿：往下接的線（│ ┌ ┐ ├ ┤ ┬ ┼ ╭ ╮ ↑），下一行同一格卻是空白、旁邊 1～4 格剛好有往上接的線，就是畫歪了。
// 二、網頁：每個格子的實際位置，要等於「第幾格 × 字寬」，桌機與手機寬度都量。
// 環境變數 FONT 可以換程式碼框字型再量一次，例如 FONT='"Courier New"'。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { cells } from './grid.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOWN = new Set('│┌┐├┤┬┼╭╮↑▲'), UP = new Set('│└┘├┤┴┼╰╯↓▼');

let srcBad = 0;
for (const f of fs.readdirSync(path.join(ROOT, 'content')).filter(f => f.endsWith('.md')).sort()) {
  const L = fs.readFileSync(path.join(ROOT, 'content', f), 'utf8').split('\n');
  let inb = false;
  for (let i = 0; i + 1 < L.length; i++) {
    if (/^```/.test(L[i])) { inb = !inb; continue; }
    if (!inb || /^```/.test(L[i + 1])) continue;
    const a = cells(L[i]), b = cells(L[i + 1]), at = (r, c) => r[c] ?? ' ';
    for (let c = 0; c < a.length; c++) {
      if (!DOWN.has(a[c]) || at(b, c) !== ' ') continue;
      const d = [-1, 1, -2, 2, -3, 3, -4, 4].find(d => UP.has(at(b, c + d)) && !DOWN.has(at(a, c + d)));
      if (d === undefined) continue;
      srcBad++;
      console.log(`原稿 ${f}:${i + 1} 第 ${c} 格的「${a[c]}」，下一行的線在第 ${c + d} 格\n  ${L[i]}\n  ${L[i + 1]}`);
    }
  }
}
console.log(`原稿：上下沒接上 ${srcBad} 處`);

const pages = fs.readdirSync(path.join(ROOT, 'docs')).filter(f => /^(ch|ai|ro)\d+\.html$/.test(f)).sort();
const b = await chromium.launch();
let webBad = 0;
for (const w of [1280, 390]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  let n = 0, bad = 0, blocks = 0;
  for (const f of pages) {
    await p.goto(pathToFileURL(path.join(ROOT, 'docs', f)).href);
    if (process.env.FONT) await p.addStyleTag({ content: `pre{font-family:${process.env.FONT}}` });
    const r = await p.evaluate(() => {
      let n = 0, bad = 0, blocks = 0; const ex = [];
      for (const pre of document.querySelectorAll('pre.grid')) {
        blocks++;
        const code = pre.firstChild, probe = document.createElement('span');
        probe.textContent = '0000000000'; code.prepend(probe);
        const ch = probe.getBoundingClientRect().width / 10; probe.remove();
        const x0 = code.getBoundingClientRect().left;
        let col = 0;
        const walk = node => {
          for (const k of node.childNodes) {
            if (k.nodeType === 3) { for (const c of k.data) col = c === '\n' ? 0 : col + 1; continue; }
            if (k.classList.contains('w1') || k.classList.contains('w2')) {
              const off = k.getBoundingClientRect().left - (x0 + col * ch);
              n++; if (Math.abs(off) > 0.6) { bad++; if (ex.length < 3) ex.push(`「${k.textContent}」第 ${col} 格偏了 ${off.toFixed(1)}px`); }
              col += k.classList.contains('w2') ? 2 : 1; continue;
            }
            walk(k);
          }
        };
        walk(code);
      }
      return { n, bad, blocks, ex };
    });
    n += r.n; bad += r.bad; blocks += r.blocks;
    if (r.bad) console.log(`  ${w}px ${f}：${r.bad} 格位置不對；${r.ex.join('；')}`);
  }
  console.log(`網頁 ${w}px：${pages.length} 頁 ${blocks} 個框 ${n} 個格子，位置不對 ${bad}`);
  webBad += bad;
  await p.close();
}
await b.close();
console.log(srcBad || webBad ? '失敗' : '全部通過');
process.exit(srcBad || webBad ? 1 : 0);
