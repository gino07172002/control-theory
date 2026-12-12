// 逐字比對：網頁移除插入的示範與圖之後，每章文字必須與原稿完全相同（順序也相同）。
// 兩邊各自獨立取字：原稿用自己的小解析器，網頁用瀏覽器 DOM。
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const squash = s => s.replace(/\s+/g, '').replace(/&nbsp;/g, '');

function plain(src) {
  const out = []; let code = false;
  for (let l of src.split('\n')) {
    if (/^```/.test(l)) { code = !code; continue; }
    if (code) { out.push(l); continue; }
    if (/^:::/.test(l) || /^-{3,}\s*$/.test(l) || /^\|[\s:|-]+\|\s*$/.test(l)) continue;
    out.push(l);
  }
  // 以一整份處理公式，再去掉記號（程式區塊內的字不受影響，因為裡面沒有這些記號；有的話比對會失敗）
  return out;
}
function sourceText(src) {
  let code = false; const blocks = []; let buf = [];
  const flush = () => { if (buf.length) blocks.push([code, buf.join('\n')]); buf = []; };
  for (const l of src.split('\n')) { if (/^```/.test(l)) { flush(); code = !code; } else buf.push(l); }
  flush();
  return blocks.map(([c, t]) => {
    if (c) return t;
    t = plain(t).join('\n');
    const keep = [];
    const hold = x => { keep.push(x); return `${keep.length - 1}`; };
    t = t.replace(/\\\[([\s\S]+?)\\\]/g, (_, x) => hold('⟦' + x + '⟧')).replace(/\\\(([\s\S]+?)\\\)/g, (_, x) => hold('⟦' + x + '⟧'))
      .replace(/`([^`\n]+)`/g, (_, x) => hold(x));
    t = t.replace(/\[([^\]\n]+)\]\((https?:[^)\s]+)(?: "[^"]*")?\)/g, '$1')
      .replace(/^\s*#{1,6} /gm, '').replace(/^\s*>\s?/gm, '').replace(/^\s*[-*] /gm, '')
      .replace(/^\s*\d+[.)] /gm, '').replace(/\*\*/g, '').replace(/^\*([^*\n]+)\*$/gm, '$1').replace(/\\([|_*#])/g, '$1');
    t = t.split('\n').map(l => /^\s*\|/.test(l) ? l.replace(/\|/g, '') : l).join('\n');
    return t.replace(/(\d+)/g, (_, i) => keep[i]);
  }).join('\n');
}
const b = await chromium.launch(), pg = await b.newPage({ javaScriptEnabled: true });
let bad = 0, total = 0;
for (const f of fs.readdirSync(path.join(ROOT, 'content')).filter(f => /^(ch|ai|ro)\d+\.md$|^ro-lab\.md$/.test(f)).sort()) {
  const src = fs.readFileSync(path.join(ROOT, 'content', f), 'utf8').replace(/\r\n/g, '\n');
  await pg.route('**/*.js', r => r.abort());
  await pg.goto(pathToFileURL(path.join(ROOT, 'docs', f.replace('.md', '.html'))).href);
  const r = await pg.evaluate(() => {
    const a = document.querySelector('article').cloneNode(true);
    a.querySelectorAll('.demo,figure,details>summary').forEach(e => e.remove());
    const tex = [];
    a.querySelectorAll('.katex').forEach(e => { e.replaceWith('⟦' + e.querySelector('annotation').textContent + '⟧'); });
    return { text: a.textContent, err: document.querySelectorAll('.katex-error').length, stars: (a.textContent.match(/\*\*/g) || []).length, h: a.querySelectorAll('h1,h2').length, t: a.querySelectorAll('table').length, pre: a.querySelectorAll('pre').length, li: a.querySelectorAll('li').length };
  });
  const s = squash(sourceText(src)), h = squash(r.text); total += s.length;
  const nc = src.replace(/^```[\s\S]*?^```/gm, '');
  const want = { h: (nc.match(/^#{1,2} /gm) || []).length, t: (nc.match(/^\|[\s:|-]*-{3}[\s:|-]*\|$/gm) || []).length, pre: (src.match(/^```/gm) || []).length / 2 };
  const same = s === h, shape = want.h === r.h && want.t === r.t && want.pre === r.pre;
  console.log(`${f} ${same ? '文字相同' : '文字不同!!'} ${s.length} 字 | 標題 ${r.h}/${want.h} 表格 ${r.t}/${want.t} 圖塊 ${r.pre}/${want.pre} | 公式錯誤 ${r.err} 殘留** ${r.stars} | sha256 ${createHash('sha256').update(src).digest('hex').slice(0, 12)}`);
  if (!same) { let i = 0; while (s[i] === h[i]) i++; console.log('  原稿:', JSON.stringify(s.slice(max0(i - 40), i + 80)), '\n  網頁:', JSON.stringify(h.slice(max0(i - 40), i + 80))); }
  if (!same || !shape || r.err || r.stars) bad++;
}
function max0(x) { return Math.max(0, x); }
await b.close();
console.log(bad ? `失敗：${bad} 章` : `全部通過，共 ${total} 字`);
process.exit(bad ? 1 : 0);
