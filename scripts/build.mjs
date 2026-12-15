// 把 content/chNN.md 轉成 docs/*.html。原文不改，示範與插圖只插在小節末尾。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';
import cjkImport from 'markdown-it-cjk-friendly';
import katex from 'katex';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const p = (...a) => path.join(ROOT, ...a);
const OUT = p('docs');
const cjk = cjkImport.default ?? cjkImport;

export const BOOK = '機器人運動控制：原理、系統架構與工程應用';
export const BOOK_EN = 'Robotic Motion Control: Principles, System Architecture and Engineering Applications';
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 公式先換成代號（避開程式碼區塊），免得被 Markdown 規則破壞
function stashMath(src) {
  const maths = [];
  const put = (tex, display) => { maths.push({ tex, display }); return `${maths.length - 1}`; };
  const parts = src.split(/(^```[\s\S]*?^```[ \t]*$)/m);
  const text = parts.map((s, i) => i % 2 ? s : s
    .split(/(`[^`\n]+`)/).map((t, j) => j % 2 ? t : t
      .replace(/\\\[([\s\S]+?)\\\]/g, (_, x) => put(x.trim(), true))
      .replace(/\\\(([\s\S]+?)\\\)/g, (_, x) => put(x.trim(), false))).join('')).join('');
  return { text, maths };
}
const unstash = (html, maths) => html.replace(/(\d+)/g, (_, i) =>
  katex.renderToString(maths[i].tex, { displayMode: maths[i].display, throwOnError: true, strict: 'ignore', output: 'htmlAndMathml' }));

const md = new MarkdownIt({ html: false, linkify: false }).use(cjk);
md.renderer.rules.table_open = () => '<div class="tbl"><table>';
md.renderer.rules.table_close = () => '</table></div>';

// 原稿的文字圖以「中文、全形 = 2 格，其他 = 1 格」對齊，但網頁字型裡中文不是英文的剛好兩倍寬，
// 缺字的符號又會換字型，所以把每個非 ASCII 字元放進固定寬度的格子，對齊就不依賴字型。
const WIDE = c => (c >= 0x1100 && c <= 0x115f) || (c >= 0x2e80 && c <= 0xa4cf && c !== 0x303f) ||
  (c >= 0xac00 && c <= 0xd7a3) || (c >= 0xf900 && c <= 0xfaff) || (c >= 0xfe30 && c <= 0xfe4f) ||
  (c >= 0xff00 && c <= 0xff60) || (c >= 0xffe0 && c <= 0xffe6) || (c >= 0x20000 && c <= 0x3fffd);
// 線條、轉角、斜線、方塊由 style.css 在格子裡畫出來，上下左右才接得起來
const DRAWN = new Set('─│┌┐└┘╭╮╰╯├┤┬┴┼╲╱╳█▓▒░');
function gridText(s) {
  let out = '';
  for (const [ch] of s.matchAll(/.[̀-ͯ]*/gsu)) {
    const c = ch.codePointAt(0);
    if (c < 128 && ch.length === 1) { out += esc(ch); continue; }
    const cls = WIDE(c) ? 'w2' : DRAWN.has(ch) ? `w1 k k${c.toString(16)}` : 'w1';
    out += `<span class="${cls}">${esc(ch)}</span>`;
  }
  return out;
}
md.renderer.rules.fence = (tokens, i) => {
  const t = tokens[i], lang = t.info.trim().split(/\s+/)[0];
  const body = lang === 'python' ? esc(t.content) : gridText(t.content);
  return `<pre class="grid"><code${lang ? ` class="language-${esc(lang)}"` : ''}>${body}</code></pre>\n`;
};

export function splitSource(raw) {
  // :::writing 是 ChatGPT 的排版標記，不是內文
  const lines = raw.split('\n');
  const a = lines.findIndex(l => l.startsWith(':::writing'));
  const b = lines.findIndex((l, i) => i > a && l.trim() === ':::');
  if (a < 0 || b < 0) return { pre: '', body: raw, post: '' };
  return { pre: lines.slice(0, a).join('\n'), body: lines.slice(a + 1, b).join('\n'), post: lines.slice(b + 1).join('\n') };
}

function render(src, anchors) {
  const { text, maths } = stashMath(src);
  const tokens = md.parse(text, {});
  let n = 0;
  if (anchors) for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].type !== 'heading_open') continue;
    const title = tokens[i + 1].content, tag = tokens[i].tag;
    const m = title.match(/^([AR]?\d+\.\d+)\s/);
    const id = m && tag === 'h1' ? 's' + m[1].replace('.', '-') : 'h' + (++n);
    tokens[i].attrSet('id', id);
    if (tag === 'h1') anchors.push({ id, title: title.replace(/(\d+)/g, (_, k) => maths[k].tex), sec: m?.[1], i });
  }
  return { tokens, maths, html: t => unstash(md.renderer.render(t ?? tokens, md.options, {}), maths) };
}

const demoBox = d => `<section class="demo" data-demo="${d}"></section>\n`;
const figBox = f => `<figure><img src="assets/img/${f.file}" alt="${esc(f.alt)}" loading="lazy" width="${f.w}" height="${f.h}"><figcaption>${esc(f.cap)}（AI 生成示意圖）</figcaption></figure>\n`;

function page({ title, body, side, cls = '', demos = false }) {
  return `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<link rel="icon" href="data:,">
<link rel="stylesheet" href="assets/katex/katex.min.css">
<link rel="stylesheet" href="assets/style.css">
</head>
<body class="${cls}">
<header><button id="menu" type="button" aria-label="開關目錄">☰</button><a href="index.html">${BOOK}</a></header>
<div class="wrap">
<nav id="side">${side}</nav>
<main>
${body}
</main>
</div>
<script src="assets/site.js"></script>
${demos ? '<script src="assets/demos.js"></script>' : ''}
</body>
</html>
`;
}

export function build() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(path.join(OUT, 'assets/katex/fonts'), { recursive: true });
  fs.mkdirSync(path.join(OUT, 'assets/img'), { recursive: true });
  fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
  for (const f of ['style.css', 'site.js']) fs.copyFileSync(p('src', f), path.join(OUT, 'assets', f));
  const kd = p('node_modules/katex/dist');
  fs.copyFileSync(path.join(kd, 'katex.min.css'), path.join(OUT, 'assets/katex/katex.min.css'));
  for (const f of fs.readdirSync(path.join(kd, 'fonts'))) if (f.endsWith('.woff2')) fs.copyFileSync(path.join(kd, 'fonts', f), path.join(OUT, 'assets/katex/fonts', f));
  for (const f of fs.readdirSync(p('src/images'))) fs.copyFileSync(p('src/images', f), path.join(OUT, 'assets/img', f));

  const js = ['lib.js', 'lib3d.js', ...fs.readdirSync(p('src/demos')).filter(f => /^(ch|ai|ro)\d+\.js$/.test(f)).sort()]
    .map(f => fs.readFileSync(p('src/demos', f), 'utf8')).join('\n');
  fs.writeFileSync(path.join(OUT, 'assets/demos.js'), `(function(){'use strict';\n${js}\nstart();\n})();\n`);
  // 示範編號就是小節編號，例如 1.4、1.6b
  const demoIds = [...js.matchAll(/^D\('([AR]?\d+\.\d+)([a-z]?)',\s*'([^']+)'/gm)].map(m => ({ sec: m[1], id: m[1] + m[2], title: m[3] }));
  const figs = JSON.parse(fs.readFileSync(p('src/figures.json'), 'utf8'));

  // 順序：原稿十四章 → AI 篇 → ROS 2 篇（附錄 ro-lab 放在 ROS 2 篇最後）
  const rank = f => f === 'ro-lab.md' ? 3 : f.startsWith('ro') ? 2 : f.startsWith('ai') ? 1 : 0;
  const files = fs.readdirSync(p('content')).filter(f => /^(ch|ai|ro)\d+\.md$|^ro-lab\.md$/.test(f))
    .sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : 1));
  const chapters = files.map(f => {
    const src = fs.readFileSync(p('content', f), 'utf8').replace(/\r\n/g, '\n');
    const parts = splitSource(src);
    const kind = f.slice(0, 2), lab = f === 'ro-lab.md';
    return { f, no: lab ? '' : ({ ai: 'A', ro: 'R' }[kind] || '') + +f.slice(2, 4), ai: kind === 'ai', ro: kind === 'ro', lab, out: f.replace('.md', '.html'), parts, title: parts.body.match(/^# (.+)$/m)[1], en: (parts.body.match(/^## (.+)$/m) || [])[1] };
  });
  const placed = new Set();
  chapters.forEach((c, ci) => {
    const anchors = [];
    const R = render(c.parts.body, anchors);
    // 每個小節的末尾 = 下一個 h1 之前（若前面有分隔線就放在分隔線之前）
    let html = '', from = 0;
    const cut = [];
    anchors.forEach((a, k) => {
      if (!a.sec) return;
      let end = k + 1 < anchors.length ? anchors[k + 1].i : R.tokens.length;
      while (R.tokens[end - 1]?.type === 'hr') end--;
      cut.push({ end, sec: a.sec });
    });
    for (const { end, sec } of cut) {
      html += R.html(R.tokens.slice(from, end)); from = end;
      for (const f of figs.filter(f => f.sec === sec)) { html += figBox(f); placed.add(f.file); }
      for (const d of demoIds.filter(d => d.sec === sec)) { html += demoBox(d.id); placed.add(d.id); }
    }
    html += R.html(R.tokens.slice(from));
    const pre = c.parts.pre.trim() ? `<details class="pre"><summary>原稿前言</summary>\n${render(c.parts.pre).html()}</details>\n` : '';
    const post = c.parts.post.trim() ? `<div class="post">\n${render(c.parts.post).html()}</div>\n` : '';
    const has = new Set(demoIds.map(d => d.sec));
    const side = `<p class="t">${esc(c.title)}</p><ul>` + anchors.slice(1).map(a =>
      `<li${a.sec ? '' : ' class="part"'}><a href="#${a.id}">${esc(a.title)}</a>${has.has(a.sec) ? '<span title="有互動示範"> ●</span>' : ''}</li>`).join('') + '</ul>';
    const prev = chapters[ci - 1], next = chapters[ci + 1];
    const foot = `<nav class="pn">${prev ? `<a href="${prev.out}">← ${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a href="${next.out}">${esc(next.title)} →</a>` : '<span></span>'}</nav>`;
    fs.writeFileSync(path.join(OUT, c.out), page({ title: c.title + '｜' + BOOK, side, demos: true,
      body: `<article>\n${pre}<div class="body">\n${html}</div>\n${post}</article>\n${foot}` }));
  });
  const lost = [...demoIds.map(d => d.id), ...figs.filter(f => f.sec).map(f => f.file)].filter(x => !placed.has(x));
  if (lost.length) throw new Error('找不到擺放位置：' + lost.join(', '));

  const cover = figs.find(f => f.cover);
  const list = cs => cs.map(c => {
    const ds = demoIds.filter(d => d.sec.split('.')[0] === c.no);
    return `<li><a href="${c.out}">${esc(c.title)}</a><small>${esc(c.en || '')}</small>` + (c.lab ? '</li>' :
      `<details><summary>${ds.length} 個互動示範</summary><ul>${ds.map(d => `<li><a href="${c.out}#demo-${d.id.replace('.', '-')}">${d.sec}　${esc(d.title)}</a></li>`).join('')}</ul></details></li>`);
  }).join('\n');
  fs.writeFileSync(path.join(OUT, 'index.html'), page({ title: BOOK, cls: 'home',
    side: '<p class="t">目錄</p><ul>' + chapters.map(c => `<li><a href="${c.out}">${esc(c.title)}</a></li>`).join('') + '</ul>',
    body: `<h1>${BOOK}</h1>\n<p><em>${BOOK_EN}</em></p>\n${cover ? figBox(cover) : ''}
<p>全書十四章，內文保留原稿全文。小節末尾的藍框是可以動手操作的示範；數值只用來說明原理，不代表特定產品。</p>
<ol class="chapters">\n${list(chapters.filter(c => !c.ai && !c.ro))}\n</ol>${chapters.some(c => c.ai) ? `\n<h2>AI 篇</h2>\n<p>這一篇不是原稿，由 Claude 撰寫，數字與來源都附在各章。</p>\n<ul class="chapters">\n${list(chapters.filter(c => c.ai))}\n</ul>` : ''}${chapters.some(c => c.ro) ? `\n<h2>ROS 2 篇</h2>\n<p>這一篇不是原稿，由 Claude 撰寫：講 ROS 2 怎麼影響控制。安裝、指令與程式碼放在附錄，連到另一份 ROS 2 學習筆記。</p>\n<ul class="chapters">\n${list(chapters.filter(c => c.ro))}\n</ul>` : ''}` }));
  console.log(`${chapters.length} 章，${demoIds.length} 個示範，${figs.length} 張圖`);
  return { chapters, demoIds, figs };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) build();
