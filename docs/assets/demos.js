(function(){'use strict';
// 示範共用工具：控制項、畫布、圖表。
const REG = {};
function D(id, title, hint, fn) { REG[id] = { title, hint, fn }; }
const C = { b: '#257de0', o: '#f47230', g: '#00b894', v: '#6a4ce2', r: '#d03b3b', ink: '#191919', mute: '#666', grid: '#ececec', axis: '#aaa', pale: '#b6d5f8' };
const { sin, cos, PI, abs, min, max, sqrt, exp, hypot, atan2, sign, floor, round, log10 } = Math;
const clamp = (x, a, b) => max(a, min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const f1 = x => x.toFixed(1), f2 = x => x.toFixed(2), f3 = x => x.toFixed(3);
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
function rng(s) { s = s >>> 0; const u = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; u.n = () => sqrt(-2 * Math.log(1 - u())) * cos(2 * PI * u()); return u; }
// 複數（頻率響應用）
const cx = (a, b = 0) => [a, b], cmul = (p, q) => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]], cadd = (p, q) => [p[0] + q[0], p[1] + q[1]];
const cdiv = (p, q) => { const d = q[0] * q[0] + q[1] * q[1]; return [(p[0] * q[0] + p[1] * q[1]) / d, (p[1] * q[0] - p[0] * q[1]) / d]; };
const cabs = p => hypot(p[0], p[1]), carg = p => atan2(p[1], p[0]);
const poly = (cs, s) => cs.reduce((a, c) => cadd(cmul(a, s), cx(c)), cx(0));

function nice(r, n) { const s = r / n, m = Math.pow(10, floor(log10(s))), k = s / m; return (k < 1.5 ? 1 : k < 3.5 ? 2 : k < 7.5 ? 5 : 10) * m; }

class G {
  constructor(c, H) { this.c = c; this.k = c.getContext('2d'); this.H = H; this.hover = null; this.fit(); }
  fit() {
    const cw = this.c.clientWidth || 720; this.W = cw < 560 ? 480 : 720;
    const s = min(3, max(1, cw / this.W * (window.devicePixelRatio || 1)));
    this.c.width = this.W * s; this.c.height = this.H * s; this.s = s;
    this.c.style.aspectRatio = this.W + '/' + this.H;
  }
  clear() { const k = this.k; k.setTransform(this.s, 0, 0, this.s, 0, 0); k.clearRect(0, 0, this.W, this.H); k.lineJoin = k.lineCap = 'round'; this.plots = []; }
  path(pts, col = C.ink, w = 2, dash, fill, close) {
    if (!pts.length) return; const k = this.k; k.beginPath(); let up = true;
    for (const [x, y] of pts) { if (!isFinite(x) || !isFinite(y)) { up = true; continue; } if (up) k.moveTo(x, y); else k.lineTo(x, y); up = false; }
    if (close) k.closePath(); if (fill) { k.fillStyle = fill; k.fill(); }
    if (col) { k.setLineDash(dash || []); k.strokeStyle = col; k.lineWidth = w; k.stroke(); k.setLineDash([]); }
  }
  ln(x1, y1, x2, y2, col, w, dash) { this.path([[x1, y1], [x2, y2]], col, w, dash); }
  dot(x, y, r = 5, col = C.b, ring = true) { const k = this.k; k.beginPath(); k.arc(x, y, r, 0, 7); k.fillStyle = col; k.fill(); if (ring) { k.strokeStyle = '#fff'; k.lineWidth = 2; k.stroke(); } }
  circ(x, y, r, col = C.ink, w = 2, fill) { const k = this.k; k.beginPath(); k.arc(x, y, max(0, r), 0, 7); if (fill) { k.fillStyle = fill; k.fill(); } if (col) { k.strokeStyle = col; k.lineWidth = w; k.stroke(); } }
  ell(x, y, a, b, t, col, w = 2) { const k = this.k; k.beginPath(); k.ellipse(x, y, a, b, t, 0, 7); k.strokeStyle = col; k.lineWidth = w; k.stroke(); }
  rect(x, y, w, h, fill, col) { const k = this.k; if (fill) { k.fillStyle = fill; k.fillRect(x, y, w, h); } if (col) { k.strokeStyle = col; k.lineWidth = 1.5; k.strokeRect(x, y, w, h); } }
  txt(s, x, y, o = {}) { const k = this.k; k.font = (o.b ? '600 ' : '') + (o.z || 13) + 'px system-ui,"Microsoft JhengHei",sans-serif'; k.textAlign = o.a || 'left'; k.textBaseline = o.v || 'middle'; k.fillStyle = o.c || C.ink; k.fillText(s, x, y); }
  arrow(x1, y1, x2, y2, col = C.o, w = 3) { const d = hypot(x2 - x1, y2 - y1); if (d < 1) return; const t = atan2(y2 - y1, x2 - x1), h = min(10, d); this.ln(x1, y1, x2 - cos(t) * h * .6, y2 - sin(t) * h * .6, col, w); this.path([[x2, y2], [x2 - h * cos(t - .45), y2 - h * sin(t - .45)], [x2 - h * cos(t + .45), y2 - h * sin(t + .45)]], null, 0, null, col, true); }
  arm(pts, col = C.b) { this.path(pts, col, 8); pts.forEach((p, i) => this.dot(p[0], p[1], i === pts.length - 1 ? 6 : 7, i === pts.length - 1 ? C.o : C.ink)); }
  // 座標圖：x,y,w,h 是繪圖區；xr,yr 是數值範圍
  plot(o) {
    const g = this, k = this.k, P = { ...o, s: [], g }; P.lg = o.x;
    const lx = o.log ? log10(o.xr[0]) : o.xr[0], lX = o.log ? log10(o.xr[1]) : o.xr[1];
    P.X = v => o.x + ((o.log ? log10(v) : v) - lx) / (lX - lx) * o.w;
    P.Y = v => o.y + o.h - (v - o.yr[0]) / (o.yr[1] - o.yr[0]) * o.h;
    P.iX = px => { const v = lx + (px - o.x) / o.w * (lX - lx); return o.log ? Math.pow(10, v) : v; };
    P.iY = py => o.yr[0] + (o.y + o.h - py) / o.h * (o.yr[1] - o.yr[0]);
    const ys = nice(o.yr[1] - o.yr[0], max(2, o.h / 45)), dec = v => { const d = max(0, -floor(log10(ys) + 1e-9)); return v.toFixed(min(d, 4)); };
    for (let v = Math.ceil(o.yr[0] / ys - 1e-9) * ys; v <= o.yr[1] + ys * 1e-6; v += ys) { const y = P.Y(v); g.ln(o.x, y, o.x + o.w, y, abs(v) < ys * 1e-6 ? C.axis : C.grid, 1); g.txt(dec(abs(v) < ys * 1e-6 ? 0 : v), o.x - 6, y, { a: 'right', z: 11, c: C.mute }); }
    if (o.log) { for (let e = Math.ceil(lx); e <= lX + 1e-9; e++) { const x = P.X(Math.pow(10, e)); g.ln(x, o.y, x, o.y + o.h, C.grid, 1); g.txt(String(+Math.pow(10, e).toPrecision(1)), x, o.y + o.h + 11, { a: 'center', z: 11, c: C.mute }); } }
    else { const xs = o.xs ?? nice(o.xr[1] - o.xr[0], max(2, o.w / 75)), dx = max(0, -floor(log10(xs) + 1e-9)); for (let v = Math.ceil(o.xr[0] / xs - 1e-9) * xs; v <= o.xr[1] + xs * 1e-6; v += xs) g.txt((abs(v) < xs * 1e-6 ? 0 : v).toFixed(dx), P.X(v), o.y + o.h + 11, { a: 'center', z: 11, c: C.mute }); }
    g.ln(o.x, o.y + o.h, o.x + o.w, o.y + o.h, C.axis, 1);
    if (o.xl) g.txt(o.xl, o.x + o.w, o.y + o.h + 26, { a: 'right', z: 11, c: C.mute });
    if (o.yl) g.txt(o.yl, o.x - 34, o.y - 12, { z: 11, c: C.mute });
    P.lg = o.x + (o.yl ? k.measureText(o.yl).width - 18 : 0);
    P.clip = f => { k.save(); k.beginPath(); k.rect(o.x, o.y - 1, o.w, o.h + 2); k.clip(); f(); k.restore(); };
    P.line = (pts, col, label, w = 2, dash) => { P.clip(() => g.path(pts.map(p => [P.X(p[0]), P.Y(p[1])]), col, w, dash)); if (label) { P.s.push({ pts, col, label }); g.ln(P.lg, o.y - 12, P.lg + 16, o.y - 12, col, w, dash); g.txt(label, P.lg + 21, o.y - 12, { z: 12 }); P.lg += 34 + k.measureText(label).width; } return P; };
    P.fn = (f, col, label, w, dash) => P.line(seq(241, i => { const x = P.iX(o.x + o.w * i / 240); return [x, f(x)]; }), col, label, w, dash);
    P.vl = (v, label, col = C.axis) => { g.ln(P.X(v), o.y, P.X(v), o.y + o.h, col, 1, [4, 4]); if (label) g.txt(label, P.X(v) + 4, o.y + 8, { z: 11, c: C.mute }); };
    P.hl = (v, label, col = C.axis) => { g.ln(o.x, P.Y(v), o.x + o.w, P.Y(v), col, 1, [4, 4]); if (label) g.txt(label, o.x + o.w - 4, P.Y(v) - 8, { z: 11, c: C.mute, a: 'right' }); };
    P.pt = (x, y, col, r) => g.dot(P.X(x), P.Y(y), r || 5, col);
    g.plots.push(P); return P;
  }
  cross() {
    const h = this.hover; if (!h) return;
    for (const P of this.plots) {
      if (!P.s.length || h[0] < P.x || h[0] > P.x + P.w || h[1] < P.y || h[1] > P.y + P.h) continue;
      const xv = P.iX(h[0]), rows = [];
      for (const s of P.s) { let lo = 0, hi = s.pts.length - 1; if (hi < 1 || s.pts[hi][0] <= s.pts[0][0] || xv < s.pts[0][0] || xv > s.pts[hi][0]) continue; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (s.pts[m][0] <= xv) lo = m; else hi = m; } const a = s.pts[lo], b = s.pts[hi], v = a[1] + (b[1] - a[1]) * (b[0] > a[0] ? (xv - a[0]) / (b[0] - a[0]) : 0); if (isFinite(v)) rows.push([s, v]); }
      if (!rows.length) continue;
      this.ln(h[0], P.y, h[0], P.y + P.h, C.axis, 1); const num = v => String(+v.toPrecision(3));
      const L = [(P.xl || 'x') + ' ' + num(xv), ...rows.map(r => r[0].label + '  ' + num(r[1]))];
      this.txt('', 0, 0, { z: 12 }); const w = max(...L.map(s => this.k.measureText(s).width)) + 16, x = h[0] + w + 14 > this.W ? h[0] - w - 8 : h[0] + 8, y = min(P.y + 4, this.H - L.length * 17 - 8);
      this.rect(x, y, w, L.length * 17 + 6, 'rgba(255,255,255,.94)', C.axis); L.forEach((s, i) => this.txt(s, x + 8, y + 12 + i * 17, { z: 12 }));
      rows.forEach(r => { const yy = P.Y(r[1]); if (yy >= P.y && yy <= P.y + P.h) this.dot(h[0], yy, 4, r[0].col); });
    }
  }
}

class UI {
  constructor(el, id) {
    const d = REG[id]; this.el = el; el.id = 'demo-' + id.replace('.', '-');
    const mk = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s) e.textContent = s; el.appendChild(e); return e; };
    mk('h3', '', '動手試：' + d.title); mk('p', '', d.hint); this.ctl = mk('div', 'ctl'); this.cbox = mk('div'); this.out = mk('p', 'say'); this.out.setAttribute('aria-live', 'off');
    this.title = d.title; this.dirty = true; this.vis = false;
  }
  put(e) { this.ctl.appendChild(e); return e; }
  change() { this.dirty = true; if (this.onch) this.onch(); kick(); }
  range(label, a, b, st, v, unit = '') {
    const o = { v }, l = this.put(document.createElement('label')), i = document.createElement('input'), t = document.createElement('output');
    i.type = 'range'; i.min = a; i.max = b; i.step = st; i.value = v; const dec = (String(st).split('.')[1] || '').length, show = () => t.textContent = o.v.toFixed(dec) + unit;
    i.oninput = () => { o.v = +i.value; show(); this.change(); }; o.set = x => { o.v = clamp(x, a, b); i.value = o.v; show(); };
    l.append(label, i, t); show(); return o;
  }
  check(label, v = false) { const o = { v }, l = this.put(document.createElement('label')), i = document.createElement('input'); i.type = 'checkbox'; i.checked = v; i.onchange = () => { o.v = i.checked; this.change(); }; l.append(i, label); return o; }
  select(label, opts, v = 0) { const o = { v }, l = this.put(document.createElement('label')), s = document.createElement('select'); opts.forEach((t, i) => { const e = document.createElement('option'); e.value = i; e.textContent = t; s.append(e); }); s.value = v; s.onchange = () => { o.v = +s.value; this.change(); }; l.append(label, s); return o; }
  btn(label, fn) { const b = this.put(document.createElement('button')); b.type = 'button'; b.textContent = label; b.onclick = () => { fn(b); this.change(); }; return b; }
  cv(H) {
    const c = document.createElement('canvas'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', this.title + '的示意圖'); this.cbox.append(c); const g = this.g = new G(c, H);
    const at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * g.W, (e.clientY - r.top) / r.height * g.H]; };
    c.addEventListener('pointermove', e => { g.hover = at(e); if (this.hold && this.dg) { this.dg(...g.hover, 'move'); } this.dirty = true; kick(); });
    c.addEventListener('pointerleave', () => { g.hover = null; this.dirty = true; kick(); });
    c.addEventListener('pointerdown', e => { if (!this.dg) return; this.hold = true; try { c.setPointerCapture(e.pointerId); } catch (_) { } this.dg(...at(e), 'down'); if (!this.orbit) this.change(); });
    const up = () => { this.hold = false; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    return g;
  }
  drag(fn, free) { this.dg = fn; this.g.c.classList.add('drag'); if (free) this.g.c.style.touchAction = 'none'; }
  say(s) { if (this.out.textContent !== s) this.out.textContent = s; }
  draw(fn) { this.fn = fn; }
  // 每個動畫都有播放／暫停鈕。系統設定「減少動態效果」時一開始是暫停，改由讀者按鈕開始。
  // 不用 btn()：btn 會觸發 change()，許多示範在 onch 裡重播，按暫停就會跳回開頭。
  loop(fn) {
    this.fn = fn; this.anim = true; this.paused = RM; this.played = !RM;
    const b = document.createElement('button'); b.type = 'button'; const set = () => { b.textContent = this.paused ? '▶ 播放動畫' : '⏸ 暫停動畫'; b.setAttribute('aria-pressed', String(!this.paused)); };
    b.onclick = () => { this.paused = !this.paused; this.played = true; set(); this.dirty = true; kick(); }; set(); this.ctl.prepend(b);
  }
  // 還沒按過播放時（u.paused && !u.played），時間軸類示範可直接畫出完整結果。
  // 暫停時只在畫面需要更新時重畫，並傳 dt = 0，讓時間不往前走。
  tick(dt) { if (!this.vis || !this.fn) return; const run = this.anim && !this.paused; if (!(run || this.dirty)) return; this.dirty = false; this.g.clear(); this.fn(run ? dt : 0); this.g.cross(); }
}
const RM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ALL = []; let raf = 0, last = 0;
function frame(t) { raf = 0; const dt = min(.05, (t - last) / 1000 || .016); last = t; let live = false; for (const u of ALL) { u.tick(dt); if (u.vis && u.anim && !u.paused) live = true; } if (live) raf = requestAnimationFrame(frame); }
function kick() { if (!raf) raf = requestAnimationFrame(frame); }
function mount(el) { const id = el.dataset.demo, u = new UI(el, id); el._ui = u; REG[id].fn(u); ALL.push(u); return u; }
function start() {
  const els = [...document.querySelectorAll('[data-demo]')];
  els.forEach(el => el.id = 'demo-' + el.dataset.demo.replace('.', '-'));
  const io = new IntersectionObserver(es => es.forEach(e => { const el = e.target; if (e.isIntersecting && !el._ui) mount(el); if (el._ui) { el._ui.vis = e.isIntersecting; el._ui.dirty = true; } kick(); }), { rootMargin: '200px' });
  els.forEach(e => io.observe(e));
  addEventListener('resize', () => { ALL.forEach(u => { u.g.fit(); u.dirty = true; }); kick(); });
  addEventListener('beforeprint', () => els.forEach(el => { const u = el._ui || mount(el); u.vis = true; u.dirty = true; u.tick(.016); }));
  if (location.hash.startsWith('#demo-')) { const e = document.getElementById(location.hash.slice(1)); if (e) e.scrollIntoView(); }
  quiz();
}
// 章末「觀念複習」表：可先遮住答案自己想
function quiz() {
  const h = [...document.querySelectorAll('.body h1')].find(e => /本章觀念複習/.test(e.textContent)); if (!h) return;
  let t = h.nextElementSibling; while (t && t.tagName !== 'H1' && !t.querySelector('table')) t = t.nextElementSibling;
  const tb = t && t.querySelector('table'); if (!tb) return;
  const cells = [...tb.querySelectorAll('tbody tr')].map(r => r.lastElementChild), box = document.createElement('div'); box.className = 'demo quiz'; let on = false;
  const b = document.createElement('button'); b.type = 'button'; const set = () => { b.textContent = on ? '顯示全部答案' : '遮住答案，自己想想看'; cells.forEach(c => { c.style.color = on ? 'transparent' : ''; c.style.cursor = on ? 'pointer' : ''; c.onclick = on ? () => { c.style.color = ''; } : null; }); };
  b.onclick = () => { on = !on; set(); }; set(); box.append(b, ' 遮住後，點一格就看那一題的答案。'); t.before(box);
}
// 常用模擬：回傳 [t,y] 串列
function sim(T, dt, x0, step) { const x = x0.slice(), out = []; const n = round(T / dt); for (let i = 0; i <= n; i++) { const t = i * dt, y = step(x, t, dt); out.push([t, ...[].concat(y)]); } return out; }
const col = (a, i) => a.map(r => [r[0], r[i]]);
// 左右兩塊版面
const pane = (g, i, n = 2, o = {}) => { const gap = 58, L = 46, w = (g.W - L - 12 - gap * (n - 1)) / n; return { x: L + i * (w + gap), y: o.y ?? 30, w, h: o.h ?? g.H - (o.y ?? 30) - 36 }; };
const wide = (g, y = 30, h) => ({ x: 46, y, w: g.W - 60, h: h ?? g.H - y - 36 });

// 3D 共用工具：世界座標 z 朝上。先算好三角形，再交給 WebGL 畫；沒有 WebGL 時由遠到近填色。
const R3 = { x: t => [[1, 0, 0], [0, cos(t), -sin(t)], [0, sin(t), cos(t)]], y: t => [[cos(t), 0, sin(t)], [0, 1, 0], [-sin(t), 0, cos(t)]], z: t => [[cos(t), -sin(t), 0], [sin(t), cos(t), 0], [0, 0, 1]] };
const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const mm = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0))), mv = (A, v) => A.map(r => r.reduce((s, a, k) => s + a * v[k], 0));
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const n = hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
const perp = d => unit(cross3(d, abs(d[2]) < .9 ? [0, 0, 1] : [1, 0, 0]));
const rgb = c => (c.length === 4 ? [1, 2, 3].map(i => parseInt(c[i] + c[i], 16)) : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))).map(v => v / 255);
const LIGHT = unit([.35, -.45, .85]);

// 全頁共用一個 WebGL 畫布
const GLS = (() => {
  let o, dead = false;
  return () => {
    if (o || dead) return o;
    const c = document.createElement('canvas'), gl = c.getContext('webgl', { alpha: true, antialias: true });
    if (!gl) { dead = true; return; }
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec4 p,c;varying vec4 v;void main(){gl_Position=p;v=c;}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec4 v;void main(){gl_FragColor=vec4(v.rgb*v.a,v.a);}'));
    gl.bindAttribLocation(p, 0, 'p'); gl.bindAttribLocation(p, 1, 'c'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { dead = true; return; }
    gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    c.addEventListener('webglcontextlost', () => { dead = true; o = null; ALL.forEach(u => u.dirty = true); kick(); });
    return o = { c, gl };
  };
})();

class S3 {
  // yaw、pitch：視角（度）；rx、ry：畫面左右、上下各要看到多遠；at：看向哪裡
  constructor(u, g, o) { this.u = u; this.g = g; this.o = o; this.sun = [.22, .12]; this.reset(); }
  reset() { this.yaw = (this.o.yaw ?? -60) * PI / 180; this.pitch = (this.o.pitch ?? 22) * PI / 180; }
  turn(dx, dy) { this.yaw -= dx * .009; this.pitch = clamp(this.pitch + dy * .007, .1, 1.5); }
  begin(v, at = this.o.at || [0, 0, 0]) {
    const g = this.g, a = this.yaw, b = this.pitch, rx = this.o.rx, ry = this.o.ry; this.v = v || [0, 0, g.W, g.H];
    this.dir = [cos(b) * cos(a), cos(b) * sin(a), sin(b)]; this.rt = [-sin(a), cos(a), 0]; this.up = [-sin(b) * cos(a), -sin(b) * sin(a), cos(b)];
    this.dist = max(rx, ry) * 3.2; this.f = min(this.v[2] / 2 / rx, this.v[3] / 2 / ry) * this.dist; this.eye = add(at, this.dir, this.dist);
    this.A = []; this.B = []; this.L = []; this.tx = []; this.M = I3; this.T = [0, 0, 0]; this.shade = null; this.alpha = 1; this.two = this.under = false;
  }
  cam(p) { const q = add(p, this.eye, -1); return [dot3(q, this.rt), dot3(q, this.up), -dot3(q, this.dir)]; }
  px(p) { const [x, y, d] = this.cam(p); return [this.v[0] + this.v[2] / 2 + this.f * x / d, this.v[1] + this.v[3] / 2 - this.f * y / d]; }
  // 畫面上的點落在高度 z 的水平面哪裡
  pick(x, y, z = 0) { const r = add(add(add([0, 0, 0], this.dir, -this.f), this.rt, x - this.v[0] - this.v[2] / 2), this.up, this.v[1] + this.v[3] / 2 - y), k = (z - this.eye[2]) / r[2]; return r[2] < -1e-6 && k > 0 ? add(this.eye, r, k) : null; }
  near(p, x, y, r = 34) { const q = this.px(p); return hypot(q[0] - x, q[1] - y) < r; }
  // 在 f 裡畫的東西都先轉 R、再移到 t
  in(R, t, f) { const M = this.M, T = this.T; this.T = add(T, mv(M, t)); this.M = mm(M, R); f(); this.M = M; this.T = T; }
  w(p) { return add(mv(this.M, p), this.T); }
  // 世界座標三角形；n 為三個頂點的法線，null 表示不打光
  tri(p, n, color, al = this.alpha) {
    const C0 = typeof color === 'string' ? rgb(color) : color;
    const V = p.map((q, i) => { let k = 1; if (n) { let d = dot3(n[i], LIGHT); if (this.two && dot3(n[i], this.dir) < 0) d = -d; k = .66 + .36 * max(0, d) - .08 * max(0, -d); } const c = this.cam(q); return [c[0], c[1], c[2], min(1, C0[0] * k), min(1, C0[1] * k), min(1, C0[2] * k), al]; });
    (this.under ? this.L : al < 1 ? this.B : this.A).push(V);
    const z = this.shade; if (z !== null && n && al === 1 && p.every(q => q[2] >= z - 1e-6)) this.L.push(p.map(q => [...this.cam([q[0] - (q[2] - z) * this.sun[0], q[1] - (q[2] - z) * this.sun[1], z]), .875, .885, .9, 1]));
  }
  flat(p, color, al = 1) { for (let i = 1; i + 1 < p.length; i++) this.tri([p[0], p[i], p[i + 1]], null, color, al); }
  poly(p, color, al) { const q = p.map(v => this.w(v)), n = unit(cross3(add(q[1], q[0], -1), add(q[2], q[0], -1))); for (let i = 1; i + 1 < q.length; i++) this.tri([q[0], q[i], q[i + 1]], [n, n, n], color, al); }
  box(sx, sy, sz, color, c = [0, 0, 0]) {
    const P = (a, b, d) => [c[0] + a * sx / 2, c[1] + b * sy / 2, c[2] + d * sz / 2];
    for (const q of [[[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]], [[-1, 1, -1], [-1, -1, -1], [-1, -1, 1], [-1, 1, 1]], [[1, 1, -1], [-1, 1, -1], [-1, 1, 1], [1, 1, 1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[-1, 1, -1], [1, 1, -1], [1, -1, -1], [-1, -1, -1]]]) this.poly(q.map(v => P(...v)), color);
  }
  // 圓柱或圓錐：兩端半徑可不同
  rod(a, b, r, color, r2 = r, n = 14, cap = true) {
    a = this.w(a); b = this.w(b); const h = hypot(...add(b, a, -1)); if (h < 1e-9) return;
    const d = unit(add(b, a, -1)), e = perp(d), f = cross3(d, e), k = (r - r2) / h, m = add([0, 0, 0], d, -1), U = seq(n + 1, i => { const t = i / n * 2 * PI; return add(add([0, 0, 0], e, cos(t)), f, sin(t)); }), N = U.map(v => unit(add(v, d, k)));
    for (let i = 0; i < n; i++) { const j = i + 1, p = add(a, U[i], r), q = add(a, U[j], r), s = add(b, U[i], r2), t = add(b, U[j], r2); if (r) this.tri([p, q, t], [N[i], N[j], N[j]], color); if (r2) this.tri([p, t, s], [N[i], N[j], N[i]], color); if (cap && r) this.tri([a, q, p], [m, m, m], color); if (cap && r2) this.tri([b, s, t], [d, d, d], color); }
  }
  // 橢球：ax 是三個半軸向量
  ell(c, ax, color, al, n = 18) {
    c = this.w(c); ax = ax.map(v => mv(this.M, v)); const m = n >> 1, g = (i, j) => { const t = i / m * PI, p = j / n * 2 * PI, k = [sin(t) * cos(p), sin(t) * sin(p), cos(t)]; let q = c, v = [0, 0, 0]; ax.forEach((x, l) => { q = add(q, x, k[l]); v = add(v, x, k[l] / max(1e-9, dot3(x, x))); }); return [q, unit(v)]; };
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = g(i, j), b = g(i + 1, j), d = g(i + 1, j + 1), e = g(i, j + 1); if (i < m - 1) this.tri([a[0], b[0], d[0]], [a[1], b[1], d[1]], color, al); if (i) this.tri([a[0], d[0], e[0]], [a[1], d[1], e[1]], color, al); }
  }
  ball(p, r, color, al, n = 16) { this.ell(p, [[r, 0, 0], [0, r, 0], [0, 0, r]], color, al, n); }
  arrow(a, b, color, r = .03) { const d = add(b, a, -1), l = hypot(...d); if (l < r * .5) return; const h = min(l, r * 7), m = add(b, d, -h / l); if (l > h) this.rod(a, m, r, color); this.rod(m, b, r * 2.8, color, 0); }
  line(p, color, r = .015) { for (let i = 1; i < p.length; i++) this.rod(p[i - 1], p[i], r, color, r, 6, false); }
  dash(a, b, color, r = .012, n = 12) { const d = add(b, a, -1); for (let i = 0; i < n; i++) this.rod(add(a, d, i / n), add(a, d, (i + .55) / n), r, color, r, 6); }
  // 圓環；ax 是圓環面朝的軸（0、1、2 = x、y、z）
  ring(r, color, w = .03, ax = 2) { const [i, j] = [[1, 2], [0, 2], [0, 1]][ax]; this.line(seq(49, k => { const t = k / 48 * 2 * PI, v = [0, 0, 0]; v[i] = r * cos(t); v[j] = r * sin(t); return v; }), color, w); }
  arm(P, color = C.b, r = .07, tip = C.o) { for (let i = 1; i < P.length; i++) { this.rod(P[i - 1], P[i], r, color); this.ball(P[i - 1], r * 1.5, C.ink); } this.ball(P.at(-1), r * 1.35, tip); }
  // 地面格線；之後畫的實心物體會有影子
  ground(n, st = 1, o = [0, 0], z = 0) {
    const c = '#e4e6e8', r = st * n, w = this.dist * .0014, q = (a, b, d, e) => this.flat([[a, b, z], [d, b, z], [d, e, z], [a, e, z]], c), ox = floor(o[0] / st) * st, oy = floor(o[1] / st) * st;
    this.under = true; for (let i = -n; i <= n; i++) { q(ox + i * st - w, oy - r, ox + i * st + w, oy + r); q(ox - r, oy + i * st - w, ox + r, oy + i * st + w); }
    this.under = false; this.shade = z + this.dist * .0006;
  }
  // 貼地色帶
  strip(P, w, color, z) { for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) continue; const x = -(b[1] - a[1]) / l * w, y = (b[0] - a[0]) / l * w; this.flat([[a[0] + x, a[1] + y, z], [a[0] - x, a[1] - y, z], [b[0] - x, b[1] - y, z], [b[0] + x, b[1] + y, z]], color); } }
  txt(s, p, o = {}) { const q = this.px(this.w(p)); this.tx.push([s, q[0] + (o.dx || 0), q[1] + (o.dy || 0), o]); }
  end() {
    const g = this.g, k = g.k, [vx, vy, vw, vh] = this.v, zs = t => t[0][2] + t[1][2] + t[2][2], N = this.dist * .15; this.B.sort((a, b) => zs(b) - zs(a)); const G0 = GLS();
    if (G0) {
      const { c, gl } = G0, W = round(vw * g.s), H = round(vh * g.s); if (c.width < W || c.height < H) { c.width = max(W, c.width); c.height = max(H, c.height); }
      const F = this.dist * 4, S = [...this.L, ...this.A, ...this.B], d = new Float32Array(S.length * 24), kx = this.f / vw * 2, ky = this.f / vh * 2; let i = 0;
      for (const t of S) for (const v of t) { d[i] = v[0] * kx; d[i + 1] = v[1] * ky; d[i + 2] = ((F + N) * v[2] - 2 * F * N) / (F - N); d[i + 3] = v[2]; d[i + 4] = v[3]; d[i + 5] = v[4]; d[i + 6] = v[5]; d[i + 7] = v[6]; i += 8; }
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW);
      const a = (this.L.length + this.A.length) * 3; gl.drawArrays(gl.TRIANGLES, 0, a); if (this.B.length) { gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, a, this.B.length * 3); }
      k.drawImage(c, 0, c.height - H, W, H, vx, vy, vw, vh);
    } else {
      const P = v => [vx + vw / 2 + this.f * v[0] / v[2], vy + vh / 2 - this.f * v[1] / v[2]]; k.save(); k.beginPath(); k.rect(vx, vy, vw, vh); k.clip();
      for (const t of [...this.L, ...[...this.A, ...this.B].sort((a, b) => zs(b) - zs(a))]) { if (t.some(v => v[2] < N)) continue; const f = `rgba(${[3, 4, 5].map(i => round((t[0][i] + t[1][i] + t[2][i]) / 3 * 255))},${t[0][6]})`; g.path(t.map(P), t[0][6] < 1 ? null : f, .7, null, f, true); }
      k.restore();
    }
    for (const [s, x, y, o] of this.tx) { k.font = (o.b ? '600 ' : '') + (o.z || 13) + 'px system-ui,"Microsoft JhengHei",sans-serif'; k.textAlign = o.a || 'left'; k.textBaseline = 'middle'; k.strokeStyle = 'rgba(255,255,255,.9)'; k.lineWidth = 4; k.strokeText(s, x, y); g.txt(s, x, y, o); }
  }
}
// 建立 3D 畫面：空白處拖動＝轉視角；s.grab(x, y) 可回傳「拖動物體」的函式
UI.prototype.scene = function (H, o) {
  const g = this.cv(H), s = this.s3 = new S3(this, g, o), b = document.createElement('button'); let mvf = null, p = null; this.orbit = true; s.begin();
  b.type = 'button'; b.textContent = '視角還原'; b.onclick = () => { s.reset(); this.dirty = true; kick(); }; this.put(b);
  this.el.querySelector('p').append('（拖動空白處可轉視角）');
  this.drag((x, y, e) => { if (e === 'down') { mvf = s.grab ? s.grab(x, y) : null; p = [x, y]; } else if (mvf) { mvf(x, y); this.change(); } else if (p) { s.turn(x - p[0], y - p[1]); p = [x, y]; } this.dirty = true; kick(); });
  g.c.style.cursor = 'grab';
  // 手機：按到可拖的物體時才攔住捲動
  g.c.addEventListener('touchstart', e => { if (!s.grab || e.touches.length > 1) return; const r = g.c.getBoundingClientRect(), t = e.touches[0]; if (s.grab((t.clientX - r.left) / r.width * g.W, (t.clientY - r.top) / r.height * g.H)) e.preventDefault(); }, { passive: false });
  return s;
};

// 小型神經網路：D 個輸入、一層 H 個 tanh 神經元、1 個輸出，用 Adam 整批訓練。
function mlp(D, H, seed) {
  const R = rng(seed), n = H * D + 2 * H + 1, P = new Float64Array(n);
  for (let i = 0; i < H; i++) { for (let d = 0; d < D; d++) P[i * D + d] = R.n() * 1.5; P[H * D + i] = R.n(); P[H * D + H + i] = R.n() / sqrt(H); }
  return { D, H, P, m: new Float64Array(n), s: new Float64Array(n), t: 0 };
}
function nnf(N, x) {
  const { D, H, P } = N; let y = P[H * D + 2 * H];
  for (let i = 0; i < H; i++) { let z = P[H * D + i]; for (let d = 0; d < D; d++) z += P[i * D + d] * x[d]; y += P[H * D + H + i] * Math.tanh(z); }
  return y;
}
const mse = (N, X, Y) => X.reduce((a, x, k) => a + (nnf(N, x) - Y[k]) ** 2, 0) / X.length;
function nnTrain(N, X, Y, steps, lr = .02) {
  const { D, H, P, m, s } = N, n = P.length, g = new Float64Array(n), h = new Float64Array(H), B = H * D;
  for (let it = 0; it < steps; it++) {
    g.fill(0);
    for (let k = 0; k < X.length; k++) {
      const x = X[k]; let y = P[B + 2 * H];
      for (let i = 0; i < H; i++) { let z = P[B + i]; for (let d = 0; d < D; d++) z += P[i * D + d] * x[d]; h[i] = Math.tanh(z); y += P[B + H + i] * h[i]; }
      const e = 2 * (y - Y[k]) / X.length; g[B + 2 * H] += e;
      for (let i = 0; i < H; i++) { g[B + H + i] += e * h[i]; const dz = e * P[B + H + i] * (1 - h[i] * h[i]); g[B + i] += dz; for (let d = 0; d < D; d++) g[i * D + d] += dz * x[d]; }
    }
    N.t++; const c1 = 1 - .9 ** N.t, c2 = 1 - .999 ** N.t;
    for (let j = 0; j < n; j++) { m[j] = .9 * m[j] + .1 * g[j]; s[j] = .999 * s[j] + .001 * g[j] * g[j]; P[j] -= lr * (m[j] / c1) / (sqrt(s[j] / c2) + 1e-8); }
  }
}

D('A1.2', '一個神經元：乘、加、再彎一下', '神經元把輸入乘上權重 w、加上偏差 b，再經過激發函數。拉拉看，曲線會怎麼動。', u => {
  const w = u.range('權重 w', -3, 3, .1, 1.5), b = u.range('偏差 b', -3, 3, .1, 0), a = u.select('激發函數', ['tanh', 'ReLU', '不用（直線）']), g = u.cv(300);
  const f = z => a.v === 0 ? Math.tanh(z) : a.v === 1 ? max(0, z) : z;
  u.draw(() => { const P = g.plot({ ...wide(g), xr: [-3, 3], yr: [-3, 3], xl: '輸入 x', yl: '輸出 y' }); P.fn(x => w.v * x + b.v, C.axis, '只有乘和加', 1.5, [5, 4]); P.fn(x => f(w.v * x + b.v), C.b, '經過激發函數'); P.pt(1, f(w.v + b.v), C.o, 6); u.say(`x = 1 時：先算 ${f1(w.v)} × 1 + ${f1(b.v)} = ${f2(w.v + b.v)}，再經過激發函數得到 ${f2(f(w.v + b.v))}。`); });
});

D('A1.6', '梯度下降：沿著斜坡往下走', '曲線代表「錯得多嚴重」。每一步先看腳下的斜率，再往下坡走一小步。可以拖動圖上的起點，或調整步伐大小。', u => {
  const lr = u.range('學習率（步伐）', .02, 5, .01, .2), w0 = u.range('起點', -4, 6, .1, -3), K = u.range('走幾步', 1, 60, 1, 30), g = u.cv(320);
  const L = w => .25 * (w - 2) ** 2 + .8 * sin(2 * w) + 1.5, dL = w => .5 * (w - 2) + 1.6 * cos(2 * w);
  let best = 0; for (let w = -4; w <= 6; w += .001) if (L(w) < L(best)) best = w;
  u.draw(() => { const P = g.plot({ ...wide(g), xr: [-4, 6], yr: [0, 8], xl: '權重 w', yl: '損失 L' }); P.fn(L, C.ink, '損失曲線'); let w = w0.v; const path = [w]; for (let i = 0; i < K.v; i++) { w -= lr.v * dL(w); path.push(w); if (abs(w) > 1e3) break; } P.clip(() => { for (let i = 1; i < path.length; i++) g.arrow(P.X(path[i - 1]), P.Y(L(path[i - 1])), P.X(path[i]), P.Y(L(path[i])), C.o, 2); }); P.pt(path[0], L(path[0]), C.b, 7); const e = path.at(-1); if (abs(e) < 50) P.pt(e, L(e), C.o, 6);
    const last = path.slice(-6), spread = max(...last) - min(...last); u.say(abs(e) > 20 ? '步伐太大：越跳越遠，飛出畫面了。' : spread > .05 ? `走了 ${path.length - 1} 步還在來回跳，目前 w = ${f2(e)}。` : abs(e - best) < .05 ? `停在 w = ${f2(e)}，這是最低的谷底。` : `停在 w = ${f2(e)}，這是一個小山谷，不是最低的谷底（最低在 w = ${f2(best)}）。`); });
  u.drag((x, y) => { const P = g.plots[0]; if (P) w0.set(round(P.iX(x) * 10) / 10); }, true);
});

D('A1.8', '反向傳播：從結果一路往回算', '上排從左往右算出答案和損失；下排從右往左，算出「每個數字對損失的影響」。最後和實際改一點點的結果比對。', u => {
  const x = u.range('輸入 x', -2, 2, .1, 1), w = u.range('權重 w', -2, 2, .1, .8), b = u.range('偏差 b', -2, 2, .1, .2), t = u.range('正確答案 t', -1, 1, .1, .5), g = u.cv(250);
  u.draw(() => { const z = w.v * x.v + b.v, y = Math.tanh(z), L = (y - t.v) ** 2, dy = 2 * (y - t.v), dz = dy * (1 - y * y), dw = dz * x.v, db = dz, h = 1e-4, num = (((Math.tanh((w.v + h) * x.v + b.v) - t.v) ** 2) - ((Math.tanh((w.v - h) * x.v + b.v) - t.v) ** 2)) / (2 * h);
    const W = g.W, bx = (i, n) => 12 + i * (W - 24) / n, bw = (W - 24) / 4 - 18, box = (i, top, a, c) => { const X = bx(i, 4); g.rect(X, 20, bw, 70, '#eef5fd', C.b); g.txt(top, X + bw / 2, 42, { a: 'center', z: 13, b: 1 }); g.txt(a, X + bw / 2, 68, { a: 'center', z: 13 }); g.rect(X, 140, bw, 70, '#fdf1ea', C.o); g.txt(c, X + bw / 2, 175, { a: 'center', z: 13 }); if (i < 3) { g.arrow(X + bw + 2, 55, bx(i + 1, 4) - 2, 55, C.b, 2); g.arrow(bx(i + 1, 4) - 2, 175, X + bw + 2, 175, C.o, 2); } };
    box(0, '輸入', `w=${f1(w.v)}, x=${f1(x.v)}`, `∂L/∂w = ${f3(dw)}`); box(1, 'z = wx + b', `z = ${f3(z)}`, `∂L/∂z = ${f3(dz)}`); box(2, 'y = tanh(z)', `y = ${f3(y)}`, `∂L/∂y = ${f3(dy)}`); box(3, 'L = (y − t)²', `L = ${f3(L)}`, '從 1 開始');
    g.txt('往前算（得到答案）→', 12, 108, { c: C.b, z: 12 }); g.txt('← 往回算（每一步乘上這一步的斜率）', W - 12, 228, { a: 'right', c: C.o, z: 12 });
    u.say(`反向傳播算出 ∂L/∂w = ${f3(dw)}；把 w 加減 0.0001 實際量到 ${f3(num)}。${abs(dw - num) < 1e-3 ? '兩者相同。' : ''} ∂L/∂b = ${f3(db)}。`); });
});

D('A1.10', '看神經網路學會一條曲線', '按「訓練」讓網路一步一步修正權重。神經元太少，就學不會彎太多次的曲線。', u => {
  const H = u.range('神經元數量', 1, 20, 1, 8), tg = u.select('要學的曲線', ['波浪', '階梯', '尖角']), g = u.cv(320), F = [x => sin(4 * x), x => x < 0 ? -.8 : .8, x => 1.6 * abs(x) - .8], X = seq(41, i => [-1 + i / 20]);
  let N, hist, key = ''; const rs = () => { N = mlp(1, H.v, 3); hist = [[0, mse(N, X, X.map(x => F[tg.v](x[0])))]]; }; const go = k => { const Y = X.map(x => F[tg.v](x[0])); for (let i = 0; i < k; i += 50) { nnTrain(N, X, Y, 50); hist.push([N.t, mse(N, X, Y)]); } };
  u.onch = () => { const k = H.v + ',' + tg.v; if (k !== key) { key = k; rs(); } }; key = H.v + ',' + tg.v; rs();
  u.btn('訓練 100 步', () => go(100)); u.btn('訓練 1000 步', () => go(1000)); u.btn('重來', rs);
  u.draw(() => { const A = g.plot({ ...pane(g, 0), xr: [-1, 1], yr: [-1.5, 1.5], xl: '輸入', yl: '輸出' }); A.fn(F[tg.v], C.axis, '正確答案', 2, [5, 4]); A.fn(x => nnf(N, [x]), C.b, '網路'); X.forEach(x => A.pt(x[0], F[tg.v](x[0]), C.ink, 2.5)); const B = g.plot({ ...pane(g, 1), xr: [0, max(1000, N.t)], yr: [-4, 0], xl: '訓練步數', yl: '誤差（10 的幾次方）' }); B.line(hist.map(q => [q[0], log10(max(1e-4, q[1]))]), C.o, '誤差'); u.say(`已訓練 ${N.t} 步，平均平方誤差 ${hist.at(-1)[1].toFixed(4)}。`); });
});

D('A1.11', '背答案：訓練誤差越來越小，新題目卻越錯越多', '黑點是訓練題，灰點是沒給它看過的驗證題。資料少、雜訊多、神經元多時，網路會開始「背」雜訊。', u => {
  const H = u.range('神經元數量', 2, 40, 1, 30), nz = u.range('雜訊大小', 0, .5, .01, .3), n = u.range('訓練題數', 5, 40, 1, 12); u.btn('重新開始', () => rs()); const g = u.cv(320);
  let N, D0, hist, key = ''; const rs = () => { const R = rng(11); const mk = k => seq(k, () => { const x = R() * 2 - 1; return [[x], sin(2.5 * x) + nz.v * R.n()]; }); D0 = { tr: mk(n.v), va: mk(60) }; N = mlp(1, H.v, 5); hist = []; };
  u.onch = () => { const k = [H.v, nz.v, n.v].join(); if (k !== key) { key = k; rs(); } }; key = [H.v, nz.v, n.v].join(); rs();
  const L = d => mse(N, d.map(q => q[0]), d.map(q => q[1])), step = () => { if (N.t >= 6000) return; nnTrain(N, D0.tr.map(q => q[0]), D0.tr.map(q => q[1]), 40); hist.push([N.t, L(D0.tr), L(D0.va)]); };
  u.loop(() => { step(); step(); const A = g.plot({ ...pane(g, 0), xr: [-1, 1], yr: [-2, 2], xl: '輸入', yl: '輸出' }); D0.va.forEach(q => A.pt(q[0][0], q[1], '#bbb', 3)); D0.tr.forEach(q => A.pt(q[0][0], q[1], C.ink, 4)); A.fn(x => sin(2.5 * x), C.axis, '真正的規律', 1.5, [5, 4]); A.fn(x => nnf(N, [x]), C.b, '網路'); const B = g.plot({ ...pane(g, 1), xr: [0, 6000], yr: [-3, 1], xl: '訓練步數', yl: '誤差（10 的幾次方）' }); if (!hist.length) return; B.line(hist.map(q => [q[0], log10(max(1e-3, q[1]))]), C.ink, '訓練題'); B.line(hist.map(q => [q[0], log10(max(1e-3, q[2]))]), C.o, '驗證題'); const bi = hist.reduce((a, q, i) => q[2] < hist[a][2] ? i : a, 0); B.vl(hist[bi][0], '驗證最好'); const e = hist.at(-1); u.say(`第 ${N.t} 步：訓練題誤差 ${e[1].toFixed(3)}，驗證題誤差 ${e[2].toFixed(3)}。驗證題誤差最低在第 ${hist[bi][0]} 步（${hist[bi][2].toFixed(3)}）。`); });
});

D('A1.13', '輸入大小差太多，學起來就繞遠路', '兩個權重要一起找到中心點。其中一個輸入的數值比較大時，損失的形狀會被拉長，梯度下降只能用小步伐，走得很慢。', u => {
  const s = u.range('兩個輸入的大小差幾倍', 1, 10, .5, 6), nz = u.check('先把輸入縮放到差不多大小', false), g = u.cv(320);
  u.draw(() => { const k = nz.v ? 1 : s.v, lr = .9 / (k * k), P = g.plot({ ...wide(g), xr: [-6, 6], yr: [-3, 3], xl: '權重 1', yl: '權重 2' }); for (const r of [.5, 1.5, 3, 4.5, 6]) P.line(seq(73, i => { const t = i / 72 * 2 * PI; return [r * cos(t), r * sin(t) / k]; }), '#ddd', '', 1); let p = [-5, 2], n = 0; const path = [p]; while (n < 20000 && (p[0] * p[0] + k * k * p[1] * p[1]) / 2 > 1e-4) { p = [p[0] - lr * p[0], p[1] - lr * k * k * p[1]]; n++; if (n <= 300) path.push(p); } P.line(path, C.o, '', 2); P.pt(-5, 2, C.b, 6); P.pt(0, 0, C.ink, 4); u.say(`為了不讓陡的方向來回彈，學習率最大只能用 ${lr.toFixed(3)}；走了 ${n} 步才接近中心。${nz.v ? '縮放後兩個方向一樣陡，很快就到。' : ''}`); });
});

D('A1.14', '沒看過的範圍，網路只能亂猜', '網路只在藍色範圍內看過資料。範圍外面它沒有學過，答案常常是錯的。', u => {
  const W = u.range('訓練資料的範圍 ±', .5, 4, .5, 2), g = u.cv(300), F = x => sin(1.5 * x); let N, key = -1;
  u.draw(() => { if (key !== W.v) { key = W.v; N = mlp(1, 12, 7); const X = seq(41, i => [-W.v + i / 40 * 2 * W.v]); nnTrain(N, X.map(x => [x[0] / 2]), X.map(x => F(x[0])), 2500); } const f = x => nnf(N, [x / 2]), P = g.plot({ ...wide(g), xr: [-6, 6], yr: [-2.5, 2.5], xl: '輸入', yl: '輸出' }); g.rect(P.X(-W.v), P.y, P.X(W.v) - P.X(-W.v), P.h, 'rgba(37,125,224,.10)'); P.fn(F, C.axis, '正確答案', 2, [5, 4]); P.fn(f, C.b, '網路'); const err = (a, b) => { let m = 0; for (let x = a; x <= b; x += .02) m = max(m, abs(f(x) - F(x))); return m; }; const ins = err(-W.v, W.v), out = max(err(-6, -W.v - .5), err(W.v + .5, 6)); u.say(`範圍內最大誤差 ${f2(ins)}；範圍外（離邊界 0.5 以上）最大誤差 ${f2(out)}。`); });
});

D('A1.15', '用神經網路模仿控制器', '專家控制器把倒立擺扶正，網路只學它在藍色範圍內的動作。右圖是兩者在各角度給的力量，紅線是扶住擺最少需要的力量。超出範圍後，網路的力量可能不夠。', u => {
  const R0 = u.range('訓練資料的角度範圍 ±', .2, 1.2, .1, .2, ' rad'), x0 = u.range('起始角度', 0, 1.2, .05, .15, ' rad'), g = u.cv(300); let N, key = -1;
  const G = 25, LIM = 40, expert = (q, v) => -(60 * q + 12 * v), net = (q, v) => 25 * nnf(N, [q / R0.v, v / (3 * R0.v)]);
  u.draw(() => { if (key !== R0.v) { key = R0.v; N = mlp(2, 16, 2); const X = [], Y = []; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) { const q = (-1 + i / 6) * R0.v, v = (-1 + j / 6) * 3 * R0.v; X.push([q / R0.v, v / (3 * R0.v)]); Y.push(expert(q, v) / 25); } nnTrain(N, X, Y, 2500, .03); }
    const run = pol => sim(3, .002, [x0.v, 0], (s, t, dt) => { const a = clamp(pol(s[0], s[1]), -LIM, LIM); s[1] += dt * (G * sin(s[0]) + a); s[0] += dt * s[1]; if (abs(s[0]) > 1.6) { s[0] = sign(s[0]) * 1.6; s[1] = 0; } return [s[0], a]; }).filter((_, i) => i % 10 === 0), A = run(expert), B = run(net);
    const P = g.plot({ ...pane(g, 0), xr: [0, 3], yr: [-1.6, 1.6], xl: '時間 (s)', yl: '角度 (rad)' }); g.rect(P.x, P.Y(R0.v), P.w, P.Y(-R0.v) - P.Y(R0.v), 'rgba(37,125,224,.10)'); P.line(col(A, 1), C.axis, '專家', 2, [5, 4]); P.line(col(B, 1), C.b, '網路');
    const Q = g.plot({ ...pane(g, 1), xr: [0, 1.4], yr: [-80, 0], xl: '角度 (rad)', yl: '靜止時給的力量' }); g.rect(Q.X(0), Q.y, Q.X(R0.v) - Q.X(0), Q.h, 'rgba(37,125,224,.10)'); Q.fn(q => expert(q, 0), C.axis, '專家', 2, [5, 4]); Q.fn(q => net(q, 0), C.b, '網路'); Q.fn(q => -G * sin(q), C.r, '', 1.5); Q.vl(x0.v);
    const fin = B.at(-1)[1], ok = abs(fin) < .05, fall = abs(fin) > 1.5; u.say(`起點 ${f2(x0.v)} rad，${x0.v <= R0.v + 1e-9 ? '在' : '超出'}訓練範圍。專家${abs(A.at(-1)[1]) < .05 ? '扶正了' : '沒扶正'}；網路${ok ? '也扶正了' : fall ? '讓它倒下了' : `停在 ${f2(fin)} rad，沒有回到中間`}。`); });
});

// 強化學習示範共用：拉霸機、格子迷宮、小車倒立擺
function bRun(eps, R, T = 500) {
  const P = [.3, .5, .7], Q = [0, 0, 0], N = [0, 0, 0]; let tot = 0;
  for (let t = 0; t < T; t++) {
    let a; if (R() < eps) a = floor(R() * 3); else { const m = max(...Q), cs = [0, 1, 2].filter(i => Q[i] === m); a = cs[floor(R() * cs.length)]; }
    const w = R() < P[a] ? 1 : 0; N[a]++; Q[a] += (w - Q[a]) / N[a]; tot += w;
  }
  return { Q, N, tot };
}
function bAvg(eps, runs) { let tot = 0, best = 0; for (let r = 0; r < runs; r++) { const o = bRun(eps, rng(1000 + r)); tot += o.tot / 500; if (o.N[2] === max(...o.N)) best++; } return [tot / runs, round(best * 1000 / runs) / 10]; }

const GM = ['...#..G', '.#.#.XX', '.#...#.', '.###.#.', 'S....X.'], GH = GM.length, GW = GM[0].length, GDIR = [[-1, 0], [0, 1], [1, 0], [0, -1]], gStart = [4, 0];
const gAt = s => GM[s[0]][s[1]], gMan = s => abs(s[0]) + abs(s[1] - 6);
function gStep(s, a) { const r = s[0] + GDIR[a][0], c = s[1] + GDIR[a][1]; return r < 0 || c < 0 || r >= GH || c >= GW || GM[r][c] === '#' ? s : [r, c]; }
// mode 0：只有終點給分；1：靠近終點 +0.2；2：靠近 +0.2、遠離 −0.2
function qAgent(o) { return { ...o, Q: seq(GH * GW, () => [0, 0, 0, 0]), R: rng(o.seed), ep: 0, steps: [] }; }
function qTrain(A, n) {
  const { Q, R } = A;
  for (let e = 0; e < n; e++) {
    let s = gStart, t = 0;
    for (; t < 100; t++) {
      const q = Q[s[0] * GW + s[1]]; let a;
      if (R() < A.eps) a = floor(R() * 4); else { const m = max(...q), cs = [0, 1, 2, 3].filter(i => q[i] === m); a = cs[floor(R() * cs.length)]; }
      const s2 = gStep(s, a), ch = gAt(s2), done = ch === 'G' || ch === 'X', d0 = gMan(s), d1 = gMan(s2);
      let r = ch === 'G' ? 1 : ch === 'X' ? -1 : 0;
      if (A.mode === 1 && d1 < d0) r += .2;
      if (A.mode === 2) r += d1 < d0 ? .2 : d1 > d0 ? -.2 : 0;
      q[a] += .5 * (r + (done ? 0 : A.gamma * max(...Q[s2[0] * GW + s2[1]])) - q[a]); s = s2; if (done) break;
    }
    A.ep++; A.steps.push([A.ep, min(t + 1, 100)]);
  }
}
function qGreedy(A) {
  let s = gStart; const seen = new Set(), path = [s];
  for (let t = 0; t < 60; t++) {
    const k = s[0] * GW + s[1], q = A.Q[k], m = max(...q);
    if (q.every(v => v === m)) return { end: 'unknown', path };
    const a = q.indexOf(m); if (seen.has(k * 4 + a)) return { end: 'loop', path }; seen.add(k * 4 + a);
    s = gStep(s, a); path.push(s); if (gAt(s) === 'G') return { end: 'goal', path }; if (gAt(s) === 'X') return { end: 'pit', path };
  }
  return { end: 'loop', path };
}
function gDraw(g, A, X0, Y0, cs, path) {
  for (let r = 0; r < GH; r++) for (let c = 0; c < GW; c++) {
    const x = X0 + c * cs, y = Y0 + r * cs, ch = GM[r][c], q = A.Q[r * GW + c], v = max(...q), cx0 = x + cs / 2, cy0 = y + cs / 2;
    if (ch === '#') { g.rect(x, y, cs, cs, '#666'); continue; }
    g.rect(x, y, cs, cs, ch === 'X' ? '#f6c9c9' : ch === 'G' ? '#c8eedd' : v > 0 ? `rgba(37,125,224,${min(.55, .04 + v * .5)})` : '#fff', '#ddd');
    if (ch === 'X') { g.txt('坑', cx0, cy0, { a: 'center', z: 13, c: C.r, b: 1 }); continue; }
    if (ch === 'G') { g.txt('終點', cx0, cy0, { a: 'center', z: 12, b: 1 }); continue; }
    if (ch === 'S') g.txt('起點', x + 3, y + 9, { z: 10, c: C.mute });
    if (!q.every(w => w === v)) { const a = q.indexOf(v); g.arrow(cx0 - GDIR[a][1] * cs * .14, cy0 - GDIR[a][0] * cs * .14, cx0 + GDIR[a][1] * cs * .3, cy0 + GDIR[a][0] * cs * .3, '#8a8a8a', 1.5); }
  }
  if (path && path.length > 1) g.path(path.map(([r, c]) => [X0 + c * cs + cs / 2, Y0 + r * cs + cs / 2]), C.o, 3);
}
const gSay = (o, n = o.path.length - 1) => o.end === 'goal' ? `走 ${n} 步到終點。` : o.end === 'pit' ? `走 ${n} 步掉進坑裡。` : o.end === 'loop' ? `走 ${n} 步之後開始來回繞圈，到不了終點。` : n === 0 ? '在起點就不知道該往哪走（四個方向的分數一樣）。' : `走 ${n} 步之後不知道該往哪走。`;

// 小車倒立擺（擺長的一半 l、控制延遲 delay 步、每步 0.02 秒）。傾斜超過 12 度或跑出 ±2.4 公尺就算倒。
function cpRun(k, s0, p = {}, rec) {
  const l = p.l ?? .5, mp = .1, mc = 1, dt = .02, d = p.delay ?? 0, buf = Array(d).fill(0); let [x, v, th, w] = s0;
  for (let t = 0; t < 500; t++) {
    let F = clamp(k[0] * x + k[1] * v + k[2] * th + k[3] * w, -10, 10); if (d) { buf.push(F); F = buf.shift(); }
    const ct = cos(th), st = sin(th), tmp = (F + mp * l * w * w * st) / (mc + mp), a = (9.8 * st - ct * tmp) / (l * (4 / 3 - mp * ct * ct / (mc + mp))), xa = tmp - mp * l * a * ct / (mc + mp);
    x += dt * v; v += dt * xa; th += dt * w; w += dt * a; if (rec) rec.push([x, th, F]);
    if (abs(x) > 2.4 || abs(th) > .2095) return t + 1;
  }
  return 500;
}
const cpStarts = (R, n) => seq(n, () => [0, 0, 0, 0].map(() => (R() * 2 - 1) * .05));
function cpScore(k, S, P) { let s = 0; for (const p of P) for (const s0 of S) s += cpRun(k, s0, p); return s / (S.length * P.length); }
// 隨機搜尋：把參數往隨機方向推一點，比較兩邊的分數，往分數高的那邊走
function arsInit(seed, rand) { return { k: [0, 0, 0, 0], R: rng(seed), it: 0, rand, sim: 0 }; }
function arsStep(A) {
  const { R } = A, S = cpStarts(R, 3), Ps = A.rand ? seq(6, () => ({ l: .25 + R(), delay: floor(R() * 4) })) : [{}], rs = [], up = [0, 0, 0, 0];
  const dirs = seq(8, () => A.k.map(() => R.n()));
  for (const d of dirs) { const a = cpScore(A.k.map((v, i) => v + .5 * d[i]), S, Ps), b = cpScore(A.k.map((v, i) => v - .5 * d[i]), S, Ps); rs.push(a, b); d.r = a - b; }
  const m = rs.reduce((a, b) => a + b) / rs.length, sd = sqrt(rs.reduce((a, b) => a + (b - m) ** 2, 0) / rs.length) || 1;
  for (const d of dirs) for (let i = 0; i < 4; i++) up[i] += d.r * d[i];
  A.k = A.k.map((v, i) => v + .5 / (8 * sd) * up[i]); A.it++; A.sim += rs.reduce((a, b) => a + b) * S.length * Ps.length * .02;
}
const cpTest = cpStarts(rng(999), 20);

D('A2.2', '拉霸機：試新的，還是選已知最好的？', '三台機器的中獎率是 30%、50%、70%，但 AI 不知道。它每次先擲骰子：小於 ε 就隨便挑一台試試，否則選目前估計最好的那台。', u => {
  const e = u.range('ε（隨便試的比例）', 0, 1, .01, .1); let seed = 1; u.btn('再玩一次', () => seed++); const g = u.cv(300); let curve, key = -1, avg;
  u.draw(() => {
    if (!curve) curve = seq(21, i => [i / 20, bAvg(i / 20, 400)[0]]);
    if (key !== e.v) { key = e.v; avg = bAvg(e.v, 2000); }
    const o = bRun(e.v, rng(seed)), P = g.plot({ ...pane(g, 0), xr: [.5, 3.5], yr: [0, 1], xl: '第幾台', yl: '中獎率' }); P.line([], C.axis, '真正的'); P.line([], C.b, 'AI 的估計', 6);
    [.3, .5, .7].forEach((p, i) => { const bw = P.w / 3 * .5, x = P.X(i + 1) - bw / 2; g.rect(x, P.Y(p), bw, P.Y(0) - P.Y(p), null, C.axis); g.rect(x + bw * .2, P.Y(o.Q[i]), bw * .6, P.Y(0) - P.Y(o.Q[i]), C.b); g.txt(`拉 ${o.N[i]} 次`, P.X(i + 1), P.Y(max(p, o.Q[i])) - 10, { a: 'center', z: 11, c: C.mute }); });
    const Q = g.plot({ ...pane(g, 1), xr: [0, 1], yr: [.45, .75], xl: 'ε', yl: '平均每次得分' }); Q.line(curve, C.o, '不同 ε 的平均'); Q.hl(.7, '一直拉最好那台'); Q.pt(e.v, avg[0], C.o, 6);
    const most = o.N.indexOf(max(...o.N)) + 1;
    u.say(`這一局拉了 500 次，最常拉第 ${most} 台${most === 3 ? '（正是最好的那台）' : '（最好的其實是第 3 台）'}。重複 2000 局的平均：每次得 ${f2(avg[0])} 分，${avg[1].toFixed(1)}% 的局找到了最好的那台。`);
  });
});

D('A2.3', '折扣：越晚拿到的分數，算得越少', '每根長條代表「第幾步以後拿到的 1 分，現在算多少分」。γ 越小，AI 越只在乎眼前。', u => {
  const ga = u.range('γ（折扣）', 0, .99, .01, .9), g = u.cv(260);
  u.draw(() => {
    const P = g.plot({ ...wide(g), xr: [-.5, 40.5], yr: [0, 1], xl: '幾步以後', yl: '現在算幾分' });
    for (let k = 0; k <= 40; k++) { const h = ga.v ** k, bw = P.w / 41 * .7; g.rect(P.X(k) - bw / 2, P.Y(h), bw, P.Y(0) - P.Y(h), k === 10 ? C.o : C.b); }
    u.say(ga.v === 0 ? 'γ = 0：只在乎這一步拿到的分數，下一步以後的分數都算 0。' : `γ = ${f2(ga.v)}：10 步以後拿到的 1 分，現在只算 ${ga.v ** 10 < .01 ? f3(ga.v ** 10) : f2(ga.v ** 10)} 分。大約只看得到 ${round(1 / (1 - ga.v))} 步以內的事。`);
  });
});

D('A2.6', '走迷宮：看 Q 表一格一格學起來', '按「訓練」讓 AI 從起點出發，一次走一回合。格子越藍，表示從那裡出發越有希望拿到分數；灰色箭頭是目前覺得最好的方向；橘色線是照目前學到的走。', u => {
  const ga = u.range('γ（折扣）', 0, .99, .01, .9), ep = u.range('ε（隨便試的比例）', 0, .5, .01, .1); let seed = 1, A, key = '';
  const rs = () => { A = qAgent({ gamma: ga.v, eps: ep.v, mode: 0, seed }); }; rs(); key = ga.v + ',' + ep.v;
  u.onch = () => { const k = ga.v + ',' + ep.v; if (k !== key) { key = k; rs(); } };
  u.btn('訓練 10 回合', () => qTrain(A, 10)); u.btn('訓練 100 回合', () => qTrain(A, 100)); u.btn('重來', () => { seed++; rs(); }); const g = u.cv(300);
  u.draw(() => {
    const P0 = pane(g, 0), cs = min((P0.w + 40) / GW, (g.H - 50) / GH), o = qGreedy(A); gDraw(g, A, 8, 30, cs, o.path);
    const P = g.plot({ ...pane(g, 1), xr: [0, max(10, A.ep)], yr: [0, 101], xl: '回合', yl: '這回合走了幾步' }); if (A.steps.length) P.line(A.steps, C.o, '每回合步數'); P.hl(10, '最短 10 步');
    u.say(A.ep === 0 ? `γ = ${f2(ga.v)}、ε = ${f2(ep.v)}，還沒訓練。按「訓練」開始；改變 γ 或 ε 會從頭訓練。` : `γ = ${f2(ga.v)}、ε = ${f2(ep.v)}，已訓練 ${A.ep} 回合。照目前學到的走：${gSay(o)}`);
  });
});

D('A2.8', '獎勵設計：AI 會鑽漏洞', '三種給分方式都訓練 300 回合（γ = 0.95）。橘色線是 AI 學會的走法。', u => {
  const md = u.select('給分方式', ['只有到終點給分', '靠近終點就加 0.2 分', '靠近加 0.2 分，遠離扣 0.2 分']); let seed = 1; u.btn('換一組亂數重新訓練', () => { seed = seed % 5 + 1; }); const g = u.cv(280), memo = {};
  u.draw(() => {
    const k = md.v + ',' + seed; if (!memo[k]) { const A = qAgent({ gamma: .95, eps: .1, mode: md.v, seed }); qTrain(A, 300); memo[k] = A; } const A = memo[k], o = qGreedy(A);
    const cs = min((g.W - 24) / GW, (g.H - 20) / GH); gDraw(g, A, (g.W - cs * GW) / 2, 10, cs, o.path);
    u.say(`第 ${seed} 組亂數，訓練 300 回合後：${gSay(o)}`);
  });
});

D('A2.10', '看小車學會平衡', '左邊是目前學到的控制器在跑。按「訓練」，AI 會把四個增益往隨機方向推一點，看哪邊撐得比較久，就往那邊改。', u => {
  let A = arsInit(1, false), hist = [[0, cpScore(A.k, cpTest, [{}]) / 50]]; const tr = n => { for (let i = 0; i < n; i++) { arsStep(A); hist.push([A.it, cpScore(A.k, cpTest, [{}]) / 50]); } };
  u.btn('訓練 1 輪', () => tr(1)); u.btn('訓練 10 輪', () => tr(10)); u.btn('重來', () => { A = arsInit(1, false); hist = [[0, cpScore(A.k, cpTest, [{}]) / 50]]; }); const g = u.cv(300);
  let st = null, kk = null, t = 0, wait = 0;
  u.loop(dt => {
    if (kk !== A.k) { kk = A.k; st = null; }
    if (!st || wait > .8) { st = { s: [0, 0, .05, 0], rec: [], i: 0 }; cpRun(A.k, st.s, {}, st.rec); t = 0; wait = 0; }
    t += dt; st.i = min(st.rec.length - 1, floor(t / .02)); if (st.i === st.rec.length - 1) wait += dt;
    const P0 = pane(g, 0), [x, th, F] = st.rec[st.i], sc = P0.w / 5.2, X = xx => P0.x + P0.w / 2 + xx * sc, gy = P0.y + P0.h - 30;
    g.ln(X(-2.4), gy, X(2.4), gy, C.axis, 2); g.ln(X(-2.4), gy - 8, X(-2.4), gy + 8, C.r, 2); g.ln(X(2.4), gy - 8, X(2.4), gy + 8, C.r, 2);
    const cx0 = X(x), top = gy - 22; g.rect(cx0 - .25 * sc, top, .5 * sc, 18, '#ddd', C.ink); g.ln(cx0, top, cx0 + sin(th) * sc, top - cos(th) * sc, C.b, 5); g.dot(cx0, top, 4, C.ink);
    if (abs(F) > .05) g.arrow(cx0, top + 9, cx0 + F * 3, top + 9, C.o, 2);
    const fell = st.rec.length < 500 && st.i === st.rec.length - 1; g.txt(fell ? `倒了（撐了 ${f1(st.rec.length * .02)} 秒）` : `${f1((st.i + 1) * .02)} 秒`, P0.x, P0.y, { z: 13, c: fell ? C.r : C.ink });
    const P = g.plot({ ...pane(g, 1), xr: [0, max(10, A.it)], yr: [0, 10], xl: '訓練輪數', yl: '平均撐幾秒' }); P.line(hist, C.o, '20 次測試的平均');
    const s = hist.at(-1)[1], sg = (v, n, first) => (v < 0 ? (first ? '−' : ' − ') : first ? '' : ' + ') + f1(abs(v)) + n, kt = `u = ${sg(A.k[0], 'x', 1)}${sg(A.k[1], 'v')}${sg(A.k[2], 'θ')}${sg(A.k[3], 'ω')}`;
    u.say(A.it === 0 ? `還沒訓練：四個增益都是 0，小車不會動，擺一下就倒了。平均撐 ${f1(s)} 秒（滿分 10 秒）。` : `已訓練 ${A.it} 輪，共試了 ${A.it * 48} 回合（約 ${round(A.sim / 60)} 分鐘的模擬時間）。平均撐 ${f1(s)} 秒（滿分 10 秒）。學到的控制器：${kt}。`);
  });
});

D('A2.12', '換一台機器人，還站得住嗎？', '先在模擬器裡訓練 80 輪，再拿到 35 種不同的「真實世界」測試：擺的長度不同、馬達命令晚一點才生效。綠色代表 20 次都撐滿 10 秒；紅色寫的是 20 次的平均秒數。', u => {
  const md = u.select('訓練方式', ['只在一種設定下訓練', '每輪隨機換 6 種設定訓練']), g = u.cv(320), memo = {}, Ls = [.25, .5, .75, 1, 1.25, 1.5, 2], Ds = [0, 1, 2, 3, 4];
  u.draw(() => {
    if (!memo[md.v]) { const A = arsInit(1, md.v === 1); for (let i = 0; i < 80; i++) arsStep(A); memo[md.v] = { k: A.k, cell: Ls.map(l => Ds.map(d => cpScore(A.k, cpTest, [{ l, delay: d }]) / 50)) }; }
    const M = memo[md.v], L0 = 92, T0 = 46, cw = (g.W - L0 - 12) / Ds.length, ch = (g.H - T0 - 12) / Ls.length; let pass = 0;
    g.txt('馬達延遲 →', L0, 12, { z: 12, c: C.mute }); g.txt('擺長', 8, T0 - 10, { z: 12, c: C.mute });
    Ds.forEach((d, j) => g.txt(`${d * 20} ms`, L0 + (j + .5) * cw, 32, { a: 'center', z: 12 }));
    Ls.forEach((l, i) => { g.txt(`${f1(2 * l)} m`, 8, T0 + (i + .5) * ch, { z: 12 }); Ds.forEach((d, j) => { const v = M.cell[i][j], ok = v >= 10; if (ok) pass++; const x = L0 + j * cw, y = T0 + i * ch; g.rect(x + 2, y + 2, cw - 4, ch - 4, ok ? '#c8eedd' : '#f6d5d5'); g.txt(ok ? "站住" : `平均 ${f1(v)} 秒`, x + cw / 2, y + ch / 2, { a: 'center', z: 12, c: ok ? C.ink : C.r }); }); });
    if (md.v === 0) g.rect(L0 + 2, T0 + 1 * ch + 2, cw - 4, ch - 4, null, C.ink); else g.rect(L0 + 1, T0 + 1, cw * 4 - 2, ch * 5 - 2, null, C.ink);
    u.say(`黑框是訓練時用過的設定。35 種情況裡，${pass} 種站得住。`);
  });
});

// 模仿學習示範共用：從上往下看的小車，每步前進 0.1 公尺，動作是這一步方向盤轉多少（最多 ±0.15 弧度）。
// 狀態：位置 x（左右）、y（前進的距離）與車頭方向 h（0 是正前方）。開到 y = 10 就算到終點。
const IA = .15, IV = .1, IMAX = 160, IK = 5;
const roadW = { c: y => .8 * sin(2 * PI * y / 10), hw: .5 };
const rockW = { c: () => 0, hw: 2, rock: [0, 5, .7] };
function iHit(W, x, y) { if (abs(x - W.c(y)) > W.hw) return true; const k = W.rock; return !!k && hypot(x - k[0], y - k[1]) < k[2]; }
// 專家：朝前方 0.6 公尺處的目標線開。side 是 −1 或 +1 時，在 y = 4～7 之間從石頭的一邊繞過。
function iExpert(W, side = 0) {
  const T = y => W.c(y) + side * 1.3 * (y < 4 || y > 7 ? 0 : sin(PI * (y - 4) / 3));
  return (x, y, h) => { const ly = y + .6; return clamp(atan2(T(ly) - x, ly - y) - h, -IA, IA); };
}
function iMove(s, a, R, sig) { const h = s[2] + a + sig * R.n(); return [s[0] + IV * sin(h), s[1] + IV * cos(h), h]; }
// 開一趟：pol(x, y, h) 給動作，sig 是每一步方向的小誤差。
function iRun(W, pol, s0, R, sig = .03) {
  let s = s0; const path = [s];
  for (let k = 0; k < IMAX && s[1] < 10; k++) { s = iMove(s, clamp(pol(...s), -IA, IA), R, sig); path.push(s); if (iHit(W, s[0], s[1])) return { path, ok: false }; }
  return { path, ok: s[1] >= 10 };
}
// 收集一條示範，記下每一步的（狀態, 專家動作）。push 不是 0 時，實際執行的方向盤會被故意推偏，但記下的仍是專家當下的動作。
function iDemo(W, ex, s0, R, push = 0, sig = .005) {
  let s = s0; const D = [];
  for (let k = 0; k < IMAX && s[1] < 10; k++) { const a = ex(...s); D.push([...s, a]); s = iMove(s, clamp(a + push * R.n(), -IA, IA), R, sig); if (iHit(W, s[0], s[1])) break; }
  return D;
}
// 模仿：在示範資料裡找 5 筆最像現在的情況，把它們的動作平均。
const iIn = (x, y, h) => [x / 2, y / 5, h * 2];
function iNear(D, x, y, h, k = IK) {
  const q = iIn(x, y, h), best = [];
  for (let i = 0; i < D.length; i++) {
    const p = iIn(D[i][0], D[i][1], D[i][2]), d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
    if (best.length < k || d < best[best.length - 1][0]) { best.push([d, i]); best.sort((a, b) => a[0] - b[0]); if (best.length > k) best.pop(); }
  }
  return best.map(b => b[1]);
}
const iKnn = D => (x, y, h) => { const n = iNear(D, x, y, h); return n.reduce((s, i) => s + D[i][3], 0) / n.length; };
const iStart = (W, R, off = .3, hd = .3) => [W.c(0) + (R() * 2 - 1) * off, 0, (R() * 2 - 1) * hd];
// 測試：固定的 20 個起點，起點位置與車頭方向都有一點偏差。
function iTest(W, pol) { const R = rng(7); return seq(20, () => iRun(W, pol, iStart(W, R), R)); }
// 收集 n 條示範。push 是故意推偏的大小；推偏時起點也隨機，否則每次都從正中間、正前方出發。
function iDemos(W, n, push, seed, side = () => 0) { const R = rng(seed); return seq(n, i => iDemo(W, iExpert(W, side(i)), push ? iStart(W, R, .2, .2) : [W.c(0), 0, 0], R, push)); }
// 把一筆筆資料接成線：每條示範是一個陣列
const iFlat = Ds => Ds.flat();
const iOk = rs => rs.filter(r => r.ok).length;
// 地圖畫成橫的：小車從左往右開。回傳把世界座標換成畫面座標的函式。
function iMap(g, W, x0, y0, w, h) {
  const half = W.rock ? 2.2 : 1.5, sc = min(w / 10.8, h / (2 * half)), L = x0 + (w - 10.8 * sc) / 2 + .4 * sc, M = y0 + h / 2;
  const P = (x, y) => [L + y * sc, M + x * sc];
  g.rect(L - .4 * sc, M - half * sc, 10.8 * sc, 2 * half * sc, '#d9d9d9');
  const top = seq(109, i => P(W.c(i / 10 - .4) - W.hw, i / 10 - .4)), bot = seq(109, i => P(W.c(i / 10 - .4) + W.hw, i / 10 - .4)).reverse();
  g.path([...top, ...bot], null, 0, null, '#fff', true);
  if (W.rock) { const [rx, ry, rr] = W.rock, p = P(rx, ry); g.circ(p[0], p[1], rr * sc, '#777', 1.5, '#999'); g.txt('石頭', p[0], p[1], { a: 'center', z: 12, c: '#fff', b: 1 }); }
  g.ln(...P(-half, 10), ...P(half, 10), C.g, 3); g.txt('終點', ...P(-half + .25, 10.15), { z: 11, c: C.g });
  g.txt('起點', ...P(-half + .25, -.35), { z: 11, c: C.mute });
  return { P, sc, line: (path, col, w = 2) => g.path(path.map(s => P(s[0], s[1])), col, w) };
}
// 畫示範（藍）與 AI 的 20 趟（綠：到終點，紅：撞出去）
function iShow(m, g, Ds, rs) {
  for (const D of Ds) if (D.length > 1) m.line(D, 'rgba(37,125,224,.55)', 2);
  for (const r of rs || []) { m.line(r.path, r.ok ? 'rgba(0,184,148,.8)' : 'rgba(208,59,59,.8)', 1.5); if (!r.ok) { const e = r.path.at(-1), p = m.P(e[0], e[1]); g.dot(p[0], p[1], 3, C.r, false); } }
}
const iSayRuns = rs => `AI 從 20 個稍微偏一點的起點出發，${iOk(rs)} 次開到終點。`;
// 把滑鼠畫的線變成一條示範：小車沿著這條線開，記下每一步的（狀態, 方向盤）。
function iFollow(W, pts) {
  const P = [pts[0]]; for (const p of pts) { while (hypot(p[0] - P.at(-1)[0], p[1] - P.at(-1)[1]) >= IV) { const q = P.at(-1), d = hypot(p[0] - q[0], p[1] - q[1]); P.push([q[0] + (p[0] - q[0]) * IV / d, q[1] + (p[1] - q[1]) * IV / d]); } }
  if (P.length < 8) return [];
  const T = j => P[min(P.length - 1, j)], h0 = atan2(T(4)[0] - P[0][0], T(4)[1] - P[0][1]); let s = [P[0][0], P[0][1], h0], j = 0; const D = [];
  for (let k = 0; k < IMAX * 2 && j < P.length - 2 && s[1] < 10; k++) {
    let bj = j; for (let i = j; i < min(P.length, j + 12); i++) if (hypot(P[i][0] - s[0], P[i][1] - s[1]) < hypot(P[bj][0] - s[0], P[bj][1] - s[1])) bj = i; j = bj;
    const t = T(j + 6), a = clamp(atan2(t[0] - s[0], t[1] - s[1]) - s[2], -IA, IA); D.push([...s, a]);
    const h = s[2] + a; s = [s[0] + IV * sin(h), s[1] + IV * cos(h), h]; if (iHit(W, s[0], s[1])) break;
  }
  return D;
}

D('A3.3', '你示範，AI 學', '在地圖上從左邊的起點往右邊畫一條路線，就是一條示範；畫在白色的路上。也可以按「加一條電腦示範」。AI 會在示範裡找 5 筆最像現在的情況，照它們的平均來轉方向盤。', u => {
  let Ds = [], stroke = null, rs = null, key = '', nb = 0; const g = u.cv(260);
  u.btn('加一條電腦示範', () => { nb++; Ds.push(...iDemos(roadW, 1, .1, nb)); }); u.btn('全部清除', () => { Ds = []; nb = 0; });
  let m = null;
  u.drag((px, py, t) => { if (!m) return; const y = (px - m.P(0, 0)[0]) / m.sc, x = (py - m.P(0, 0)[1]) / m.sc; if (t === 'down') stroke = [[x, y]]; else if (stroke) stroke.push([x, y]); }, true);
  u.loop(() => {
    if (stroke && !u.hold) { const D = iFollow(roadW, stroke); if (D.length > 1) Ds.push(D); stroke = null; }
    const k = Ds.length + ',' + Ds.reduce((a, D) => a + D.length, 0); if (k !== key) { key = k; rs = Ds.length ? iTest(roadW, iKnn(iFlat(Ds))) : null; }
    m = iMap(g, roadW, 8, 8, g.W - 16, g.H - 16); iShow(m, g, Ds, rs); if (stroke) g.path(stroke.map(p => m.P(p[0], p[1])), C.o, 3);
    u.say(Ds.length ? `已有 ${Ds.length} 條示範，共 ${iFlat(Ds).length} 筆資料。${iSayRuns(rs)}` : '還沒有示範。從左邊的起點，沿著白色的路往右畫一條線；或按「加一條電腦示範」。');
  });
});

D('A3.5', '示範要包含「偏了怎麼拉回來」', '藍線是示範，綠線和紅線是 AI 自己開的 20 趟。比較兩種示範方式，再改改示範條數。', u => {
  const md = u.select('示範方式', ['每次都從正中間出發，開得很穩', '起點不固定，開的時候故意偏一點再拉回來']), n = u.range('示範條數', 1, 20, 1, 3), g = u.cv(260), memo = {};
  u.draw(() => {
    const k = md.v + ',' + n.v; if (!memo[k]) { const Ds = iDemos(roadW, n.v, md.v ? .1 : 0, 1); memo[k] = { Ds, rs: iTest(roadW, iKnn(iFlat(Ds))) }; }
    const M = memo[k]; iShow(iMap(g, roadW, 8, 8, g.W - 16, g.H - 16), g, M.Ds, M.rs);
    u.say(`${n.v} 條示範，共 ${iFlat(M.Ds).length} 筆資料。${iSayRuns(M.rs)}`);
  });
});

D('A3.6', 'DAgger：讓 AI 自己開，專家在旁邊補答案', '一開始只有 3 條「開得很穩」的示範。每按一次，AI 自己開 3 趟（橘線），專家替它經過的每個位置補上「這時候該怎麼轉」，加進資料後再測 20 趟。', u => {
  let D, R, hist, last; const rs0 = () => { D = iFlat(iDemos(roadW, 3, 0, 1)); R = rng(501); last = []; hist = [iOk(iTest(roadW, iKnn(D)))]; }; rs0();
  const ex = iExpert(roadW);
  u.btn('讓 AI 開 3 趟，專家補答案', () => { const pol = iKnn(D); last = seq(3, () => iRun(roadW, pol, iStart(roadW, R), R)); for (const o of last) for (const s of o.path.slice(0, -1)) D.push([...s, ex(...s)]); hist.push(iOk(iTest(roadW, iKnn(D)))); });
  u.btn('重來', rs0); const g = u.cv(260); let memo = null;
  u.draw(() => {
    if (!memo || memo.n !== D.length) memo = { n: D.length, rs: iTest(roadW, iKnn(D)) };
    const m = iMap(g, roadW, 8, 8, g.W - 16, g.H - 16); iShow(m, g, [], memo.rs); for (const o of last) m.line(o.path, C.o, 2.5);
    u.say(`第 ${hist.length - 1} 輪，資料共 ${D.length} 筆。20 趟到終點的次數：${hist.map((v, i) => `第 ${i} 輪 ${v} 次`).join('、')}。`);
  });
});

D('A3.8', '同一個地方，兩種做法', '10 條示範都在石頭前才決定往哪邊繞。左右各半時，AI 找到的 5 筆示範裡可能有左也有右，平均之後就直直往前。', u => {
  const md = u.select('示範', ['5 條往左繞、5 條往右繞', '10 條都往左繞']), g = u.cv(280), memo = {};
  u.draw(() => {
    if (!memo[md.v]) { const Ds = iDemos(rockW, 10, .1, 1, i => md.v ? -1 : i % 2 ? 1 : -1), D = iFlat(Ds), nb = iNear(D, 0, 4.4, 0); memo[md.v] = { Ds, rs: iTest(rockW, iKnn(D)), L: nb.filter(i => D[i][3] < -.01).length, Rt: nb.filter(i => D[i][3] > .01).length, avg: iKnn(D)(0, 4.4, 0) }; }
    const M = memo[md.v]; iShow(iMap(g, rockW, 8, 8, g.W - 16, g.H - 16), g, M.Ds, M.rs);
    u.say(`${iSayRuns(M.rs)}車子開到石頭正前方時，最像的 5 筆示範裡，${M.L} 筆往左轉、${M.Rt} 筆往右轉；平均起來往${M.avg < 0 ? "左" : "右"}轉 ${f1(abs(M.avg) * 180 / PI)}°（每一步最多可以轉 9°）。`);
  });
});

D('A3.9', '動作和畫面的時間要對齊', '每一步是 0.1 秒。如果記錄時，動作和當時的狀態差了幾步，AI 學到的就是「早了」或「晚了」的動作。下圖是第一條示範的前 3 秒：灰線是當時真正的動作，橘線是記下來的。', u => {
  const sh = u.range('動作記錄晚了（負的是早了）', -.3, .3, .1, 0, ' 秒'), g = u.cv(380), memo = {}, base = iDemos(roadW, 10, .1, 1);
  u.draw(() => {
    const d = round(sh.v * 10), k = d; if (!memo[k]) { const Ds = base.map(D => D.map((p, i) => [p[0], p[1], p[2], D[clamp(i - d, 0, D.length - 1)][3]])); memo[k] = { Ds, rs: iTest(roadW, iKnn(iFlat(Ds))) }; }
    const M = memo[k], mh = g.H * .55; iShow(iMap(g, roadW, 8, 6, g.W - 16, mh - 12), g, [], M.rs);
    const P = g.plot({ ...wide(g, mh + 24, g.H - mh - 60), xr: [0, 3], yr: [-10, 10], xl: '時間（秒）', yl: '這一步轉幾度' }), deg = D => D.slice(0, 31).map((p, i) => [i * .1, p[3] * 180 / PI]);
    P.line(deg(base[0]), C.axis, '真正的動作', 2); P.line(deg(M.Ds[0]), C.o, '記下來的', 2, [5, 4]);
    u.say(`${d === 0 ? '時間對齊。' : `動作記錄${d > 0 ? '晚' : '早'}了 ${f1(abs(d) * .1)} 秒。`}${iSayRuns(M.rs)}`);
  });
});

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

// 擺錘：角度 q（0 是正下方）、角速度 w。真正的物理：q'' = −10 sin q − 0.1 w + u。
// 每 0.05 秒記一次；真正的模擬在這 0.05 秒內再切成 10 小步。
const WDT = .05;
function wTrue(q, w, u) { for (let i = 0; i < 10; i++) { w += .005 * (-10 * sin(q) - .1 * w + u); q += .005 * w; } return [q, w]; }
// 世界模型：用資料學「下一步的角度、角速度」＝ 幾個特徵的加權和（最小平方法）。
// kind 0：直線模型（特徵 q、w、u、1）；kind 1：多給一個 sin q 特徵。
const wFeat = (kind, q, w, u) => kind ? [sin(q), q, w, u, 1] : [q, w, u, 1];
function wSolve(A, b) { const n = b.length, M = A.map((r, i) => [...r, b[i]]); for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (abs(M[r][c]) > abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]]; for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; } } return M.map((r, i) => r[n] / r[i]); }
function wFit(kind, range = .5, seed = 3, n = 300) {
  const R = rng(seed), X = [], Y = [];
  for (let i = 0; i < n; i++) { const q = (R() * 2 - 1) * range, w = (R() * 2 - 1) * 2 * range, u = (R() * 2 - 1) * 2, s = wTrue(q, w, u); X.push(wFeat(kind, q, w, u)); Y.push(s); }
  const m = X[0].length, AtA = seq(m, i => seq(m, j => X.reduce((a, x) => a + x[i] * x[j], 0) + (i === j ? 1e-9 : 0)));
  const co = [0, 1].map(o => wSolve(AtA, seq(m, i => X.reduce((a, x, k) => a + x[i] * Y[k][o], 0))));
  return (q, w, u) => { const f = wFeat(kind, q, w, u); return co.map(c => c.reduce((a, v, i) => a + v * f[i], 0)); };
}
// 從 (q0, 0) 放手，真實與模型各走 n 步
function wRoll(step, q0, n, u = 0) { let s = [q0, 0]; const out = [s]; for (let i = 0; i < n; i++) { s = step(s[0], s[1], u); out.push(s); } return out; }
// 在腦中試很多種做法：隨機產生 N 種「接下來 1 秒的出力」（每 0.25 秒換一次），用模型預測，挑離目標最近的。
const PU = 12, PH = 20;
function wPlan(model, s, target, R, N = 200) {
  let best = null, bc = Infinity;
  for (let n = 0; n < N; n++) {
    const us = seq(4, () => (R() * 2 - 1) * PU); let q = s[0], w = s[1], c = 0;
    for (let k = 0; k < PH; k++) { [q, w] = model(q, w, us[floor(k / 5)]); c += (q - target) ** 2 + .05 * w * w; }
    if (c < bc) { bc = c; best = us; }
  }
  return best;
}
// 執行 4 秒：每隔 every 步重新規劃一次，中間照著計畫走
function wMPC(model, target, every, seed = 5, T = 80) {
  const R = rng(seed); let s = [0, 0], plan = null, k0 = 0; const out = [[0, ...s, 0]], imag = [];
  for (let k = 0; k < T; k++) { if (k % every === 0) { plan = wPlan(model, s, target, R); k0 = k; let p = s.slice(); const im = [[k * WDT, p[0]]]; for (let j = 0; j < PH; j++) { p = model(p[0], p[1], plan[floor(j / 5)]); im.push([(k + j + 1) * WDT, p[0]]); } imag.push(im); } const j = k - k0, u = plan[min(3, floor(j / 5))]; s = wTrue(s[0], s[1], u); out.push([(k + 1) * WDT, ...s, u]); }
  out.imag = imag; return out;
}
const wHoldErr = (out, target) => { const t = out.filter(o => o[0] >= 2); return t.reduce((a, o) => a + abs(o[1] - target), 0) / t.length; };
// 5 個模型一起猜：同樣的資料，不同的起始亂數。意見越分歧，表示越沒把握。
const eF = x => sin(1.5 * x);
function eModels(W, k = 5) { const X = seq(41, i => [(-W + i / 40 * 2 * W) / 2]), Y = X.map(x => eF(x[0] * 2)); return seq(k, j => { const N = mlp(1, 12, 20 + j); nnTrain(N, X, Y, 2500); return x => nnf(N, [x / 2]); }); }
function eSpread(F, a, b) { let m = 0; for (let x = a; x <= b + 1e-9; x += .05) { const v = F.map(f => f(x)); m = max(m, max(...v) - min(...v)); } return m; }
function eErr(F, a, b) { let m = 0; for (let x = a; x <= b + 1e-9; x += .05) { const v = F.reduce((s, f) => s + f(x), 0) / F.length; m = max(m, abs(v - eF(x))); } return m; }

// 倒立擺（0 是正上方）：q'' = 10 sin q − 0.1 w + u，馬達出力最多 ±umax。控制器 u = −(30 q + 8 w)，超過上限就被截掉。
const LK = [30, 8];
const lF = (q, w, um) => { const u = clamp(-(LK[0] * q + LK[1] * w), -um, um); return [w, 10 * sin(q) - .1 * w + u]; };
// 「能量」V = [q w] P [q w]ᵀ，P 解自 AᵀP + PA = −I，A 是不考慮上限時、在正上方附近的直線近似。
const lP = (() => { const a = 10 - LK[0], b = -.1 - LK[1]; // A = [[0,1],[a,b]]
  // 未知數 p11, p12, p22：2a·p12 = −1；p11 + b·p12 + a·p22 = 0；2p12 + 2b·p22 = −1
  const p12 = -1 / (2 * a), p22 = (-1 - 2 * p12) / (2 * b), p11 = -b * p12 - a * p22; return [p11, p12, p22]; })();
const lV = (q, w) => lP[0] * q * q + 2 * lP[1] * q * w + lP[2] * w * w;
const lVd = (q, w, um) => { const [dq, dw] = lF(q, w, um); return 2 * ((lP[0] * q + lP[1] * w) * dq + (lP[1] * q + lP[2] * w) * dw); };
// 在格子點上找：V 小於多少時，每一點的能量都在下降。回傳這個值（保證範圍的邊界）。
function lLevel(um, n = 161) { let c = Infinity; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = -PI + 2 * PI * i / (n - 1), w = -8 + 16 * j / (n - 1); if (abs(q) + abs(w) < 1e-6) continue; if (lVd(q, w, um) >= 0) c = min(c, lV(q, w)); } return c; }
// 真的模擬 5 秒，看能不能扶正
function lSim(q, w, um, T = 5, rec) { const dt = .002; for (let t = 0; t < T; t += dt) { const [dq, dw] = lF(q, w, um); q += dt * dq; w += dt * dw; if (rec && round(t / dt) % 10 === 0) rec.push([q, w]); if (abs(q) > 4) return false; } return abs(q) < .05 && abs(w) < .2; }
// 從靜止放手時：保證範圍內最大的角度，與實際能扶正的最大角度
function lMaxAngle(um, c) { let g = 0, r = 0; for (let q = 0; q <= PI; q += .005) { if (lV(q, 0) < c) g = q; } for (let q = 0; q <= PI; q += .005) { if (lSim(q, 0, um)) r = q; else break; } return [g, r]; }
const wDeg = r => round(r * 180 / PI);

D('A6.2', '預測越遠，錯越多', '世界模型只看過擺動在 ±0.5 弧度以內（淡藍色範圍）的資料。從不同角度放手，比較模型預測的擺動（橘色）和真正的擺動（灰色）。', u => {
  const md = u.select('世界模型', ['直線模型', '多給一個 sin 特徵的模型']), q0 = u.range('放手的角度', .2, 2.8, .1, 1, ' 弧度'), g = u.cv(300), memo = {};
  u.draw(() => {
    if (!memo[md.v]) memo[md.v] = wFit(md.v); const T = wRoll(wTrue, q0.v, 100), Pd = wRoll(memo[md.v], q0.v, 100), e = k => { let m = 0; for (let i = 0; i <= k; i++) m = max(m, abs(T[i][0] - Pd[i][0])); return m; };
    const P = g.plot({ ...wide(g), xr: [0, 5], yr: [-3.2, 3.2], xl: '時間（秒）', yl: '角度（弧度）' }); g.rect(P.x, P.Y(.5), P.w, P.Y(-.5) - P.Y(.5), 'rgba(37,125,224,.10)');
    P.line(T.map((s, i) => [i * WDT, s[0]]), C.axis, '真正的', 2.5); P.line(Pd.map((s, i) => [i * WDT, clamp(s[0], -3.3, 3.3)]), C.o, '模型預測', 2, [5, 4]);
    u.say(`從 ${f1(q0.v)} 弧度放手。前 1 秒內，預測最多差 ${f2(e(20))} 弧度；前 5 秒內，最多差 ${f2(e(100))} 弧度。`);
  });
});

D('A6.4', '先在腦中試，再動手', '目標：把擺錘抬到 1.2 弧度並停住。每次要動之前，機器人先用世界模型在腦中試 200 種出力方式（每種 1 秒），挑預測最接近目標的那種。灰色虛線是每次「腦中想像」的結果，藍線是實際發生的。', u => {
  const md = u.select('世界模型', ['直線模型（只看過小擺動）', '多給一個 sin 特徵的模型']), ev = u.select('多久重新想一次', ['每 0.05 秒', '每 1 秒']); let seed = 1; u.btn('換一組亂數', () => { seed = seed % 10 + 1; });
  const g = u.cv(300), memo = {};
  u.draw(() => {
    const k = [md.v, ev.v, seed].join(); if (!memo[k]) { const M = memo['m' + md.v] || (memo['m' + md.v] = wFit(md.v)); memo[k] = wMPC(M, 1.2, ev.v ? 20 : 1, seed); }
    const O = memo[k], P = g.plot({ ...wide(g), xr: [0, 4], yr: [-1, 4], xl: '時間（秒）', yl: '角度（弧度）' }); P.hl(1.2, '目標 1.2');
    O.imag.forEach((im, i) => { if (ev.v || i % 4 === 0) P.line(im.map(p => [p[0], clamp(p[1], -1.1, 4.1)]), '#b5b5b5', '', 1, [3, 3]); });
    P.line(O.map(o => [o[0], clamp(o[1], -1.1, 4.1)]), C.b, '實際', 2.5); const over = O.some(o => abs(o[1]) > PI);
    u.say(`第 ${seed} 組亂數。2～4 秒之間，平均離目標 ${f2(wHoldErr(O, 1.2))} 弧度。${over ? '擺錘甩過了最高點！' : ''}`);
  });
});

D('A6.6', '5 個模型一起猜：意見不一，就是沒把握', '同樣的資料，訓練 5 個起始亂數不同的小網路（AI 篇第一章）。淡藍色是有資料的範圍；5 條藍線分得越開，表示越沒把握。灰色虛線是正確答案。', u => {
  const W = u.range('資料的範圍 ±', 1, 3, .5, 2), g = u.cv(300), memo = {};
  u.draw(() => {
    if (!memo[W.v]) { const F = eModels(W.v); memo[W.v] = { F, si: eSpread(F, -W.v, W.v), so: eSpread(F, W.v + .5, 6), ei: eErr(F, -W.v, W.v), eo: eErr(F, W.v + .5, 6) }; } const M = memo[W.v];
    const P = g.plot({ ...wide(g), xr: [-6, 6], yr: [-3, 3], xl: '輸入', yl: '輸出' }); g.rect(P.X(-W.v), P.y, P.X(W.v) - P.X(-W.v), P.h, 'rgba(37,125,224,.10)');
    P.fn(eF, C.axis, '正確答案', 2, [5, 4]); M.F.forEach((f, i) => P.fn(x => clamp(f(x), -3.1, 3.1), 'rgba(37,125,224,.7)', i ? '' : '5 個模型', 1.5));
    u.say(`範圍內：5 個模型最多差 ${f2(M.si)}，平均答案最多錯 ${f2(M.ei)}。範圍外（右邊離邊界 0.5 以上）：最多差 ${f2(M.so)}，平均答案最多錯 ${f2(M.eo)}。`);
  });
});

D('A6.9', '能量一直下降，就一定扶得起來', '倒立擺：橫軸是角度，縱軸是轉動的速度，正中間是「正立、不動」。紅色的地方，能量會上升；綠色橢圓裡每一點的能量都在下降，所以從裡面出發一定扶得起來。拖動圖上的點，看從那裡出發會怎樣。', u => {
  const um = u.range('馬達最大出力', 5, 40, 1, 10), g = u.cv(340); let st = [.6, 0], memo = {};
  u.draw(() => {
    if (!memo[um.v]) { const c = lLevel(um.v); memo[um.v] = { c, ma: lMaxAngle(um.v, c) }; } const { c, ma } = memo[um.v];
    const P = g.plot({ ...wide(g), xr: [-PI, PI], yr: [-8, 8], xl: '角度（弧度）', yl: '轉動速度（弧度/秒）' }), nx = 64, ny = 40, cw = P.w / nx, ch = P.h / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const q = -PI + (i + .5) * 2 * PI / nx, w = 8 - (j + .5) * 16 / ny; if (lVd(q, w, um.v) >= 0) g.rect(P.x + i * cw, P.y + j * ch, cw + .5, ch + .5, 'rgba(208,59,59,.22)'); }
    const ell = seq(181, k => { const t = k / 180 * 2 * PI, d = [cos(t), sin(t)], v = lV(d[0], d[1]), r = sqrt(c / v); return [P.X(d[0] * r), P.Y(clamp(d[1] * r, -8, 8))]; }); g.path(ell, C.g, 2.5, null, 'rgba(0,184,148,.15)', true);
    const rec = [], ok = lSim(st[0], st[1], um.v, 5, rec); P.line(rec.map(p => [clamp(p[0], -PI, PI), clamp(p[1], -8, 8)]), ok ? C.b : C.r, '', 2); P.pt(st[0], st[1], C.o, 7); P.pt(0, 0, C.ink, 4);
    const inside = lV(st[0], st[1]) < c;
    u.say(`保證範圍：靜止放手時 ${wDeg(ma[0])}° 以內；實際模擬能扶正的是 ${wDeg(ma[1])}° 以內。你選的起點${inside ? '在' : '不在'}保證範圍內，模擬結果：${ok ? '扶正了' : '沒扶正'}。`);
  });
  u.drag((x, y) => { const P = g.plots[0]; if (P) st = [clamp(P.iX(x), -PI, PI), clamp(P.iY(y), -8, 8)]; }, true);
});

// AI 篇第七章：世界模型（進階）。擺錘沿用第六章（0 是正下方）。
// 相機：16×16 的小圖。擺錘長 5 格，畫成有點模糊的圓點加一根細桿。
const PX = 16;
function pImg(q, noise = 0, R = null) {
  const c = 7.5, bx = c + 5 * sin(q), by = c + 5 * cos(q), a = new Float64Array(PX * PX);
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
    let v = exp(-((x - bx) ** 2 + (y - by) ** 2) / 3.4);
    for (let k = 0; k <= 10; k++) { const px = c + (bx - c) * k / 10, py = c + (by - c) * k / 10; v = max(v, .5 * exp(-((x - px) ** 2 + (y - py) ** 2) / .5)); }
    a[y * PX + x] = v + (R ? noise * R.n() : 0);
  }
  return a;
}
// 主成分分析：找出最能代表一堆圖差別的 k 個方向（反覆乘共變異矩陣，並和前面的方向保持垂直）。
function pca(X, k = 2, seed = 1) {
  const D = X[0].length, M = X.length, mu = new Float64Array(D), R = rng(seed), P = [];
  X.forEach(a => a.forEach((v, j) => { mu[j] += v / M; }));
  const Xc = X.map(a => a.map((v, j) => v - mu[j])), dot = (a, b) => { let s = 0; for (let j = 0; j < D; j++) s += a[j] * b[j]; return s; };
  for (let n = 0; n < k; n++) {
    let v = new Float64Array(D).map(() => R() - .5);
    for (let it = 0; it < 120; it++) { const w = new Float64Array(D); for (const a of Xc) { const s = dot(a, v); for (let j = 0; j < D; j++) w[j] += s * a[j]; } for (const p of P) { const d = dot(w, p); for (let j = 0; j < D; j++) w[j] -= d * p[j]; } const l = sqrt(dot(w, w)); v = w.map(x => x / l); }
    P.push(v);
  }
  return a => P.map(p => { let s = 0; for (let j = 0; j < D; j++) s += (a[j] - mu[j]) * p[j]; return s; });
}
// 用 120 張轉一圈的圖做壓縮；再記下「圓上的相位」和角度怎麼對應，才能反推角度。
let P7;
function p7() {
  if (P7) return P7;
  const qs = seq(120, i => -PI + 2 * PI * i / 120), enc = pca(qs.map(q => pImg(q))), Z = qs.map(q => enc(pImg(q))), ph = z => atan2(z[1], z[0]);
  const s = sign(sin(ph(Z[1]) - ph(Z[0]))), o = ph(enc(pImg(0)));
  const ang = z => { let d = s * (ph(z) - o); while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; return d; };
  return P7 = { enc, Z, ang };
}

D('A7.1', '把畫面壓成兩個數字', '左邊是相機看到的 16×16 小圖。把它壓縮成兩個數字，畫在右邊（灰點是轉一圈的 120 張圖）。只看這兩個數字，能不能說出擺錘的角度？', u => {
  const q = u.range('擺錘角度', -180, 180, 1, 40, '°'), nz = u.range('相機雜訊', 0, .3, .01, 0), g = u.cv(320);
  u.draw(() => {
    const { enc, Z, ang } = p7(), th = q.v * PI / 180, im = pImg(th, nz.v, rng(7)), z = enc(im), est = ang(z) * 180 / PI;
    const s = min(14, (g.W * .42 - 20) / PX), x0 = 16, y0 = 40; g.txt('相機看到的畫面', x0, 22, { z: 12, c: C.mute });
    for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) { const v = clamp(round(255 * (1 - clamp(im[y * PX + x], 0, 1))), 0, 255); g.rect(x0 + x * s, y0 + y * s, s, s, `rgb(${v},${v},${v})`); }
    g.rect(x0, y0, s * PX, s * PX, null, C.axis);
    const m = 1.15 * max(...Z.map(a => hypot(a[0], a[1]))), sz = min(250, g.W * .42 - 10), P = g.plot({ x: g.W - sz - 12, y: 30, w: sz, h: sz, xr: [-m, m], yr: [-m, m], xl: '數字 1', yl: '數字 2' });
    Z.forEach(a => P.pt(a[0], a[1], '#ccc', 2.5)); P.pt(z[0], z[1], C.o, 7);
    let d = est - q.v; while (d > 180) d -= 360; while (d < -180) d += 360;
    u.say(`壓縮成 (${f2(z[0])}, ${f2(z[1])})。從這兩個數字反推角度：${round(est)}°（真正是 ${q.v}°，差 ${f1(abs(d))}°）`);
  });
});

// A7.2：背景（畫面最上面 3 排）每一刻隨機亮暗，無法預測。好模型猜對擺錘、壞模型角度偏一點；背景兩者都只能猜平均。
D('A7.2', '用整張畫面打分數，分不出好壞', '比較兩個世界模型預測的下一張畫面：好模型把擺錘猜對，壞模型的角度偏一點。背景閃爍越強，「整張畫面差多少」就越分不出誰好；只比壓縮後的兩個數字（A7.1）就分得出來。', u => {
  const fl = u.range('背景閃爍', 0, 2, .1, 1), bd = u.range('壞模型偏多少', 2, 30, 1, 10, '°'), g = u.cv(230);
  const shot = (q, f, R) => { const a = pImg(q); for (let j = 0; j < 3 * PX; j++) a[j] += R ? f * R() : f / 2; return a; };
  u.draw(() => {
    const { enc } = p7(), R = rng(11), n = 200, b = bd.v * PI / 180; let pg = 0, pb = 0, kg = 0, kb = 0, show;
    for (let i = 0; i < n; i++) {
      const q = (R() * 2 - 1) * 2, real = shot(q, fl.v, R), good = shot(q, fl.v), bad = shot(q + b, fl.v), zr = enc(real), zg = enc(good), zb = enc(bad);
      for (let j = 0; j < PX * PX; j++) { pg += (real[j] - good[j]) ** 2; pb += (real[j] - bad[j]) ** 2; }
      kg += hypot(zr[0] - zg[0], zr[1] - zg[1]); kb += hypot(zr[0] - zb[0], zr[1] - zb[1]); if (!i) show = [real, good, bad];
    }
    pg /= n; pb /= n; kg /= n; kb /= n;
    const s = min(7, (g.W - 60) / 3 / PX), w = s * PX, gap = (g.W - 3 * w) / 4;
    ['真正的下一張', '好模型預測', '壞模型預測'].forEach((t, k) => { const x0 = gap + k * (w + gap); g.txt(t, x0 + w / 2, 14, { a: 'center', z: 12, c: C.mute }); for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) { const v = clamp(round(255 * (1 - clamp(show[k][y * PX + x], 0, 1))), 0, 255); g.rect(x0 + x * s, 24 + y * s, s, s, `rgb(${v},${v},${v})`); } g.rect(x0, 24, w, w, null, C.axis); });
    const y0 = 40 + w, bar = (lab, a, c, row) => { const y = y0 + row * 34, L = 120, W = g.W - L - 90, m = max(a, c) || 1; g.txt(lab, 8, y + 14, { z: 12 }); g.rect(L, y + 2, W * a / m, 12, C.b); g.rect(L, y + 16, W * c / m, 12, C.o); g.txt('好 ' + f2(a), L + W * a / m + 6, y + 8, { z: 11 }); g.txt('壞 ' + f2(c), L + W * c / m + 6, y + 22, { z: 11 }); };
    bar('整張畫面差多少', pg, pb, 0); bar('兩個數字差多少', kg, kb, 1);
    const r1 = pb / max(pg, 1e-9), r2 = kb / max(kg, 1e-9), t = r => r > 99 ? '100 倍以上' : f1(r) + ' 倍';
    u.say(`200 張畫面平均：整張畫面的誤差，壞模型是好模型的 ${t(r1)}；壓縮後兩個數字的誤差，壞模型是好模型的 ${t(r2)}。`);
  });
});

// A7.3～A7.4：任務是把擺錘從正下方抬到 1.2 弧度並停住（和 A6.4 同一個目標）。
// 控制器 u = a·(1.2 − q) − b·w + c，限制在 ±12；要學的是 a、b、c 三個數字。
const QT7 = 1.2, K70 = [5, 1, 0];
const iPol = (k, q, w) => clamp(k[0] * (QT7 - q) - k[1] * w + k[2], -12, 12);
// 一次真實嘗試：從正下方靜止出發 4 秒，成本＝平均離目標幾弧度；ex 是收資料時加的隨機出力
function iEp(step, k, data, R, ex = 0) { let q = 0, w = 0, c = 0; for (let i = 0; i < 80; i++) { const u = clamp(iPol(k, q, w) + (ex ? ex * R.n() : 0), -12, 12), s = step(q, w, u); if (data) data.push([q, w, u, s[0], s[1]]); [q, w] = s; if (!isFinite(q)) return 9; c += abs(q - QT7); } return min(9, c / 80); }
// 世界模型（同 A6.2）：kind 0 直線模型，kind 1 多給 sin 特徵
function iFit(data, kind) { const F = d => kind ? [sin(d[0]), d[0], d[1], d[2], 1] : [d[0], d[1], d[2], 1], m = kind ? 5 : 4, A = seq(m, () => Array(m).fill(0)), B = [Array(m).fill(0), Array(m).fill(0)]; for (const d of data) { const f = F(d); for (let i = 0; i < m; i++) { for (let j = 0; j < m; j++) A[i][j] += f[i] * f[j] + (i === j ? 1e-9 : 0); B[0][i] += f[i] * d[3]; B[1][i] += f[i] * d[4]; } } const co = B.map(b => wSolve(A, b)); return (q, w, u) => { const f = F([q, w, u]); return co.map(c => c.reduce((a, v, i) => a + v * f[i], 0)); }; }
// 在想像裡打分數：從資料裡挑 20 個真的出現過的狀態出發，用模型往前想 H 步
function iImag(model, k, st, H) { let c = 0; for (const s0 of st) { let [q, w] = s0; for (let i = 0; i < H; i++) { [q, w] = model(q, w, iPol(k, q, w)); if (!isFinite(q) || abs(q) > 50) { c += 9 * (H - i); break; } c += abs(q - QT7); } } return c / st.length / H; }
// 想像練習的完整循環：每一輪 1 次真實嘗試收資料 → 學模型 → 在想像裡試 200 種控制器 → 換成最好的
function iLoop(kind, rounds, H, seed) { const R = rng(seed), out = []; let k = K70, data = []; for (let r = 0; r < rounds; r++) { iEp(wTrue, k, data, R, 3); const M = iFit(data, kind), st = seq(10, () => data[floor(R() * data.length)]); let bc = iImag(M, k, st, H); for (let i = 0; i < 200; i++) { const c0 = k.map((v, j) => max(0, v + [8, 2, 4][j] * R.n())), c = iImag(M, c0, st, H); if (c < bc) { bc = c; k = c0; } } out.push(k); } return out; }
// 只在真實世界練：每試一種控制器，就用掉一次真實嘗試
function iReal(n, seed) { const R = rng(seed); let k = K70, bc = iEp(wTrue, k); const out = [k]; for (let i = 1; i < n; i++) { const c0 = k.map((v, j) => max(0, v + [8, 2, 4][j] * R.n())), c = iEp(wTrue, c0); if (c < bc) { bc = c; k = c0; } out.push(k); } return out; }
const iTraj = k => { let q = 0, w = 0; const o = [[0, 0]]; for (let i = 0; i < 80; i++) { [q, w] = wTrue(q, w, iPol(k, q, w)); o.push([(i + 1) * WDT, q]); } return o; };

D('A7.3', '在想像裡練習', '每一輪：用目前的控制器在真實世界試 1 次並收資料 → 用全部資料學世界模型 → 在模型想像的世界裡試 200 種控制器，換成最好的。和「每試一種就用掉一次真實嘗試」比，同樣的真實嘗試次數誰學得好？', u => {
  const n = u.range('真實嘗試次數', 1, 30, 1, 3, ' 次'); let sd = 1; u.btn('換一組亂數', () => sd++); const g = u.cv(360), memo = {};
  u.draw(() => {
    const m = memo[sd] ||= { im: iLoop(1, 30, 20, sd), re: iReal(30, sd) }, ci = m.im.map(k => iEp(wTrue, k)), cr = m.re.map(k => iEp(wTrue, k)), a = cr[n.v - 1], b = ci[n.v - 1];
    const A = g.plot({ ...pane(g, 0), xr: [1, 30], yr: [0, 1], xl: '真實嘗試次數', yl: '離目標平均（弧度）' }); A.line(cr.map((c, i) => [i + 1, min(1, c)]), C.axis, '只在真實世界練', 2.5); A.line(ci.map((c, i) => [i + 1, min(1, c)]), C.b, '在想像裡練'); A.vl(n.v);
    const B = g.plot({ ...pane(g, 1), xr: [0, 4], yr: [-.5, 2], xl: '時間（秒）', yl: '角度（弧度）' }); B.hl(QT7, '目標'); B.line(iTraj(m.re[n.v - 1]), C.axis, '只在真實世界練', 2.5); B.line(iTraj(m.im[n.v - 1]), C.b, '在想像裡練');
    u.say(`用了 ${n.v} 次真實嘗試：只在真實世界練，離目標平均 ${f2(a)} 弧度；在想像裡練，${f2(b)} 弧度。`);
  });
});

D('A7.4', '想像幾步才好？', '在想像裡打分數時，從真的出現過的狀態出發，用模型往前想幾步。想太短看不到後果；模型不準時，想太長會被模型的錯誤帶歪。藍線是 3 組亂數的平均。', u => {
  const HS = [1, 3, 5, 10, 20, 40, 80], h = u.select('想像幾步', HS.map(v => `${v} 步（${f2(v * WDT)} 秒）`), 4), md = u.select('世界模型', ['直線模型', '多給一個 sin 特徵']), rd = u.range('回真實世界收資料', 1, 5, 1, 1, ' 輪'), g = u.cv(330), memo = {};
  u.draw(() => {
    // 跑一次 5 輪，就有第 1～5 輪各自學到的控制器；同一個模型只算一次
    const all = memo[md.v] ||= HS.map(H => [1, 2, 3].map(s => iLoop(md.v, 5, H, s))), m = HS.map((H, i) => { const ks = all[i].map(o => o[rd.v - 1]); return [H, ks.reduce((a, k) => a + iEp(wTrue, k), 0) / 3, ks[0]]; }), cur = m[h.v];
    const P = g.plot({ ...pane(g, 0), xr: [1, 80], log: 1, yr: [0, 1], xl: '想像幾步', yl: '真實世界離目標（弧度）' }); P.line(m.map(r => [r[0], min(1, r[1])]), C.b, '3 組平均'); m.forEach(r => P.pt(r[0], min(1, r[1]), C.b, 4)); P.pt(cur[0], min(1, cur[1]), C.o, 7);
    const B = g.plot({ ...pane(g, 1), xr: [0, 4], yr: [-.5, 2], xl: '時間（秒）', yl: '角度（弧度）' }); B.hl(QT7, '目標'); B.line(iTraj(cur[2]), C.o, '第 1 組學到的');
    const best = m.reduce((a, r) => r[1] < a[1] ? r : a);
    u.say(`想像 ${cur[0]} 步：真實世界平均離目標 ${f2(cur[1])} 弧度。這個設定下最好的是想像 ${best[0]} 步（${f2(best[1])} 弧度）。`);
  });
});

// A7.7：12 個控制器，用世界模型「考試」和真的考試比。成功＝2～4 秒平均離目標不到 0.06 弧度（先說清楚什麼叫成功，A4.2）。
const I7P = [[5, 1, 0], [10, 1, 5], [20, 2, 9.3], [30, 3, 9.3], [40, 4, 9], [20, 2, 11.5], [30, 3, 11.5], [15, 2, 7], [25, 3, 7], [40, 4, 6], [50, 5, 9.3], [10, 1, 11.5]], I7OK = .06;
function iHold(step, k) { let q = 0, w = 0, c = 0; for (let i = 0; i < 80; i++) { [q, w] = step(q, w, iPol(k, q, w)); if (!isFinite(q)) return 9; if (i >= 40) c += abs(q - QT7); } return min(9, c / 40); }
D('A7.7', '用世界模型考控制器', '12 個控制器，每個都在世界模型裡考一次、在真實世界考一次。成功的標準：2～4 秒之間平均離目標不到 0.06 弧度。左上角的紅區是「模型說成功、真的卻失敗」。', u => {
  const md = u.select('世界模型', ['直線模型', '多給一個 sin 特徵']), rg = u.select('學模型的資料範圍', ['±0.5 弧度', '±1.5 弧度', '±2.5 弧度']), g = u.cv(340), memo = {};
  u.draw(() => {
    const R = [.5, 1.5, 2.5][rg.v], M = memo[md.v + ',' + rg.v] ||= wFit(md.v, R), S = I7P.map(k => [iHold(M, k), iHold(wTrue, k)]), top = .3, c = v => min(top, v);
    const P = g.plot({ ...wide(g, 30, 270), xr: [0, top], yr: [0, top], xl: '世界模型裡的成績（離目標，弧度）', yl: '真實世界的成績' });
    g.rect(P.X(0), P.Y(top), P.X(I7OK) - P.X(0), P.Y(I7OK) - P.Y(top), 'rgba(208,59,59,.12)'); P.vl(I7OK, '模型說成功 ←'); P.hl(I7OK, '↓ 真的成功');
    S.forEach(([m, r]) => P.pt(c(m), c(r), m < I7OK && r >= I7OK ? C.r : m < I7OK === r < I7OK ? C.b : C.o, 6));
    const say = S.filter(s => s[0] < I7OK).length, fake = S.filter(s => s[0] < I7OK && s[1] >= I7OK).length, miss = S.filter(s => s[0] >= I7OK && s[1] < I7OK).length, real = S.filter(s => s[1] < I7OK).length;
    u.say(`真的成功 ${real} 個；世界模型說成功 ${say} 個，其中 ${fake} 個其實失敗（想像中的成功），另外漏掉 ${miss} 個真的成功的。`);
  });
});

D('1.4', '開迴路與閉迴路差在哪', '馬達在第 4 秒突然變重。看看哪一種控制會發現轉速掉了，並把它拉回來。', u => {
  const load = u.range('負載大小', 0, 1, .05, .5), kp = u.range('回授增益', 0, 10, .5, 4), ki = u.range('積分增益', 0, 10, .5, 4), g = u.cv(410); let p = 0, an = [0, 0], key = '', o, c; u.onch = () => { p = 0; an = [0, 0]; };
  u.loop(dt => {
    const go = cl => sim(10, .01, [0, 0], (x, t, dt) => { const e = 1 - x[0]; x[1] += e * dt; const q = 1 + (cl ? kp.v * e + ki.v * x[1] : 0); x[0] += dt * (-x[0] + q - (t > 4 ? load.v : 0)) / .6; return x[0]; });
    const q = load.v + ',' + kp.v + ',' + ki.v; if (q !== key) { key = q; o = go(0); c = go(1); }
    p += dt * 2; if (p > 12) { p = 0; an = [0, 0]; } const tt = min(p, 10), i = min(o.length - 1, round(tt / .01)), w = [o[i][1], c[i][1]];
    [0, 1].forEach(j => { const x0 = g.W * (j ? .7 : .3), y0 = 62, cl = j ? C.b : C.o; an[j] += w[j] * PI * dt * 2; g.circ(x0, y0, 36, C.ink, 2, '#fff'); for (let k = 0; k < 3; k++) { const b = an[j] + k * 2 * PI / 3; g.ln(x0, y0, x0 + 32 * cos(b), y0 + 32 * sin(b), cl, 3); } g.dot(x0, y0, 5, C.ink, false); g.txt(`${j ? '閉迴路' : '開迴路'}　轉速 ${f2(w[j])}`, x0, 14, { a: 'center', z: 12 }); if (tt > 4) { g.rect(x0 + 38, y0 - 14, 22, 28, '#888'); g.txt('負載', x0 + 49, y0 + 26, { a: 'center', z: 11, c: C.mute }); } });
    g.txt(`時間 ${f1(tt)} s`, g.W / 2, 62, { a: 'center', z: 12, c: C.mute });
    const P = g.plot({ ...wide(g, 140), xr: [0, 10], yr: [0, 1.6], xl: '時間 (s)', yl: '轉速' });
    P.hl(1, '目標'); P.vl(4, '加上負載'); P.line(o, C.o, '開迴路'); P.line(c, C.b, '閉迴路'); P.vl(tt); P.pt(tt, w[0], C.o); P.pt(tt, w[1], C.b);
    u.say(`10 秒時的誤差：開迴路 ${f2(1 - o.at(-1)[1])}，閉迴路 ${f2(1 - c.at(-1)[1])}`);
  });
});
D('1.6', 'P、I、D 各自做了什麼', '推動一個帶彈簧的質量到位置 1。先只用 P，再加 D 壓住晃動，最後加 I 消掉剩下的誤差。', u => {
  const p = u.range('Kp', 0, 60, 1, 15), i = u.range('Ki', 0, 60, 1, 0), d = u.range('Kd', 0, 15, .5, 0), g = u.cv(300);
  u.draw(() => {
    const r = sim(8, .002, [0, 0, 0], (x, t, dt) => { const e = 1 - x[0]; x[2] += e * dt; const a = p.v * e + i.v * x[2] - d.v * x[1] - x[1] - 5 * x[0]; x[1] += a * dt; x[0] += x[1] * dt; return x[0]; });
    const P = g.plot({ ...wide(g), xr: [0, 8], yr: [0, 2], xl: '時間 (s)', yl: '位置' }); P.hl(1, '目標'); P.line(r, C.b, '實際位置');
    const top = max(...r.map(a => a[1])), end = r.at(-1)[1], wild = !isFinite(end) || abs(end) > 5 || max(...r.slice(-800).map(a => abs(a[1] - 1))) > .6;
    u.say(wild ? '已經大幅晃動或失控：Ki 太大，需要更多 Kd 或 Kp。' : `超調 ${f1(max(0, top - 1) * 100)}%，最後誤差 ${f3(1 - end)}`);
  });
});
D('1.12', '拖動極點，看反應怎麼變', '在左圖拖動極點。越往左收得越快；離橫軸越遠晃得越快；跑到右半邊就會失控。', u => {
  const g = u.cv(320); let re = -1, im = 3; const L = () => pane(g, 0), pl = () => ({ ...L(), xr: [-4, 1], yr: [-6, 6] });
  u.drag((x, y) => { const o = pl(); re = clamp(o.xr[0] + (x - o.x) / o.w * 5, -4, 1); im = abs(clamp(o.yr[0] + (o.y + o.h - y) / o.h * 12, -6, 6)); u.change(); }, true);
  u.draw(() => {
    const A = g.plot({ ...pl(), xl: '實部', yl: '虛部' }); g.rect(A.X(0), A.y, A.x + A.w - A.X(0), A.h, 'rgba(208,59,59,.08)'); A.vl(0, '不穩定 →');
    for (const s of [1, -1]) { const x = A.X(re), y = A.Y(s * im); g.ln(x - 6, y - 6, x + 6, y + 6, C.b, 3); g.ln(x - 6, y + 6, x + 6, y - 6, C.b, 3); }
    const w2 = re * re + im * im, r = sim(8, .005, [0, 0], (x, t, dt) => { x[1] += dt * (w2 * (1 - x[0]) + 2 * re * x[1]); x[0] += dt * x[1]; return x[0]; });
    const B = g.plot({ ...pane(g, 1), xr: [0, 8], yr: [-.5, 2.5], xl: '時間 (s)', yl: '步階響應' }); B.hl(1); B.line(r, C.b, '輸出');
    u.say(re >= 0 ? '實部 ≥ 0：晃動不會消失。' : `極點 ${f2(re)} ± ${f2(im)}j，阻尼比 ζ = ${f2(-re / sqrt(w2))}`);
  });
});
D('1.19', '致動器有極限：要求再大也沒用', '把目標加大，看命令（虛線）超過上限後，實際輸出被切平，反應就變慢了。', u => {
  const tg = u.range('目標', .2, 5, .1, 1), lim = u.range('輸出上限', .5, 10, .5, 3), g = u.cv(340);
  u.draw(() => {
    const r = sim(6, .005, [0, 0], (x, t, dt) => { const q = 12 * (tg.v - x[0]) - 5 * x[1], s = clamp(q, -lim.v, lim.v); x[1] += s * dt; x[0] += x[1] * dt; return [x[0], q, s]; });
    const A = g.plot({ ...pane(g, 0), xr: [0, 6], yr: [0, 6], xl: '時間 (s)', yl: '位置' }); A.hl(tg.v); A.line(col(r, 1), C.b, '位置');
    const B = g.plot({ ...pane(g, 1), xr: [0, 6], yr: [-12, 12], xl: '時間 (s)', yl: '控制輸出' }); B.line(col(r, 2), C.o, '命令', 2, [5, 4]); B.line(col(r, 3), C.b, '實際');
    u.say(`有 ${round(r.filter(a => abs(a[2]) > lim.v).length / r.length * 100)}% 的時間被切到上限。`);
  });
});
D('1.20', '控制更新太慢會怎樣', '控制器每隔一段時間才算一次，中間輸出保持不變。間隔拉長到一定程度，就會開始晃甚至失控。', u => {
  const Ts = u.range('更新間隔', .01, .5, .01, .05, ' s'), g = u.cv(300);
  u.draw(() => {
    let q = 0, next = 0; const r = sim(6, .002, [0, 0], (x, t, dt) => { if (t >= next - 1e-9) { q = 16 * (1 - x[0]) - 6 * x[1]; next += Ts.v; } x[1] += q * dt; x[0] += x[1] * dt; return [x[0], q]; });
    const A = g.plot({ ...pane(g, 0), xr: [0, 6], yr: [0, 2], xl: '時間 (s)', yl: '位置' }); A.hl(1); A.line(col(r, 1), C.b, '位置');
    const B = g.plot({ ...pane(g, 1), xr: [0, 2], yr: [-16, 20], xl: '時間 (s)', yl: '控制輸出' }); B.line(col(r, 2), C.o, '輸出（階梯狀）');
    const w = max(...r.slice(-500).map(a => abs(a[1] - 1))); u.say(w > .5 ? '已經失控。' : w > .02 ? '還在晃動。' : '穩定到達目標。');
  });
});

// 小飛機：機頭朝 x、左翼朝 y、尾翼朝 z
function plane3(s, k) {
  const b = '#519ced', w = '#9dc8f7'; s.rod([-.75 * k, 0, 0], [-.2 * k, 0, 0], .04 * k, b, .13 * k); s.rod([-.2 * k, 0, 0], [.5 * k, 0, 0], .13 * k, b, .12 * k); s.rod([.5 * k, 0, 0], [.85 * k, 0, 0], .12 * k, C.o, 0);
  s.box(.3 * k, 1.7 * k, .035 * k, w, [.1 * k, 0, 0]); s.box(.16 * k, .6 * k, .03 * k, w, [-.66 * k, 0, 0]); s.box(.2 * k, .03 * k, .32 * k, C.o, [-.66 * k, 0, .17 * k]);
}

D('2.8', '三個角度轉出一個姿態，以及「卡住」的瞬間', '先把俯仰調到 90°，再分別動滾轉與偏航：兩個滑桿會讓飛機繞同一條軸轉，這就是萬向鎖。', u => {
  const r = u.range('滾轉', -180, 180, 1, 20, '°'), p = u.range('俯仰', -90, 90, 1, 15, '°'), y = u.range('偏航', -180, 180, 1, 30, '°'); u.btn('俯仰設為 90°', () => p.set(90)); const s = u.scene(380, { yaw: -50, pitch: 22, rx: 1.75, ry: 1.75 });
  u.draw(() => {
    const d = PI / 180, Z = R3.z(y.v * d), ZY = mm(Z, R3.y(p.v * d)), R = mm(ZY, R3.x(r.v * d)), O = [0, 0, 0]; s.begin();
    // 外環跟著偏航轉，中環再加俯仰，飛機最後加滾轉
    s.in(Z, O, () => { s.ring(1.4, '#b9bec4', .028, 0); for (const k of [1, -1]) s.rod([0, 1.16 * k, 0], [0, 1.4 * k, 0], .03, C.g); s.txt('俯仰軸', [0, 1.46, 0], { z: 12 }); });
    s.in(ZY, O, () => s.ring(1.16, '#b7dccf', .028, 2));
    s.in(R, O, () => { plane3(s, .95); s.dash([-1.16, 0, 0], [-.7, 0, 0], C.v, .022, 5); s.dash([.8, 0, 0], [1.16, 0, 0], C.v, .022, 5); s.txt('滾轉軸', [1.22, 0, 0], { z: 12 }); });
    s.dash([0, 0, -1.6], [0, 0, 1.55], C.o, .02, 18); s.txt('偏航軸', [0, 0, 1.55], { z: 12, dx: 8 }); s.end();
    const roll = mv(R, [1, 0, 0]), al = Math.acos(clamp(abs(roll[2]), 0, 1)) / d;
    u.say(`滾轉軸與偏航軸的夾角：${f1(al)}°` + (al < 3 ? '。兩軸重合，少了一個能轉的方向：萬向鎖！' : ''));
  });
});
D('2.12', '兩個姿態之間，走哪條路', '同樣的起點和終點。四元數的 SLERP 走最短弧、轉速固定；直接內插歐拉角可能繞路。', u => {
  const t = u.range('進度', 0, 1, .01, .5), py = u.range('終點俯仰', -80, 80, 1, 70, '°'), yw = u.range('終點偏航', -170, 170, 1, 150, '°'), s = u.scene(340, { yaw: -50, pitch: 22, rx: 1.3, ry: 1.3 }), g = s.g;
  const E = (a, b, c) => mm(mm(R3.z(c), R3.y(b)), R3.x(a));
  const q = M => { const tr = M[0][0] + M[1][1] + M[2][2]; let v; if (tr > 0) { const s = sqrt(tr + 1) * 2; v = [s / 4, (M[2][1] - M[1][2]) / s, (M[0][2] - M[2][0]) / s, (M[1][0] - M[0][1]) / s]; } else { const i = M[0][0] > M[1][1] && M[0][0] > M[2][2] ? 0 : M[1][1] > M[2][2] ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, s = sqrt(1 + M[i][i] - M[j][j] - M[k][k]) * 2; v = [0, 0, 0, 0]; v[0] = (M[k][j] - M[j][k]) / s; v[i + 1] = s / 4; v[j + 1] = (M[j][i] + M[i][j]) / s; v[k + 1] = (M[k][i] + M[i][k]) / s; } return v; };
  const m = ([w, x, y, z]) => [[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]];
  const slerp = (a, b, t) => { let c = a.reduce((s, v, i) => s + v * b[i], 0); if (c < 0) { b = b.map(v => -v); c = -c; } if (c > .9999) { const v = a.map((x, i) => lerp(x, b[i], t)), n = hypot(...v); return v.map(x => x / n); } const o = Math.acos(c); return a.map((v, i) => (sin((1 - t) * o) * v + sin(t * o) * b[i]) / sin(o)); };
  u.draw(() => {
    const d = PI / 180, A = [0, -20 * d, 0], B = [120 * d, py.v * d, yw.v * d], qa = q(E(...A)), qb = q(E(...B)), es = k => E(...A.map((a, i) => lerp(a, B[i], k))), ss = k => m(slerp(qa, qb, k));
    [[0, es, '歐拉角內插', C.o], [g.W / 2, ss, '四元數 SLERP', C.b]].forEach(([x, f, name, c]) => {
      let len = 0; const pts = seq(61, i => mv(f(i / 60), [1.08, 0, 0])); for (let i = 1; i <= 60; i++) { const M = mm(f(i / 60), [0, 1, 2].map(r => [0, 1, 2].map(k => f((i - 1) / 60)[k][r]))); len += Math.acos(clamp((M[0][0] + M[1][1] + M[2][2] - 1) / 2, -1, 1)); }
      s.begin([x, 0, g.W / 2, 305]); s.ball([0, 0, 0], 1.08, '#8fa3b5', .13, 48); s.line(pts, c, .025); s.ball(pts[0], .06, C.ink); s.ball(pts[60], .06, C.ink); s.in(f(t.v), [0, 0, 0], () => plane3(s, .88)); s.end(); g.txt(`${name}：總共轉了 ${round(len / d)}°`, x + g.W / 4, 322, { a: 'center' });
    });
    u.say('彩色線是機頭走過的軌跡。');
  });
});
const L1 = 110, L2 = 90;
const fk = (a, b) => [[0, 0], [L1 * cos(a), L1 * sin(a)], [L1 * cos(a) + L2 * cos(a + b), L1 * sin(a) + L2 * sin(a + b)]];
const ik = (x, y, s = 1) => { const r = hypot(x, y), k = clamp(r, abs(L1 - L2) + .01, L1 + L2 - .01); if (r > 0) { x *= k / r; y *= k / r; } else x = k; const c = clamp((x * x + y * y - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1), b = s * Math.acos(c); return [atan2(y, x) - atan2(L2 * sin(b), L1 + L2 * cos(b)), b, abs(r - k) < .5]; };
const at2 = (pts, ox, oy) => pts.map(p => [ox + p[0], oy - p[1]]);
D('2.19', '正運動學：關節角度決定手在哪裡', '轉動兩個關節，觀察末端位置如何由兩段手臂相加得到。', u => {
  const a = u.range('θ1', -180, 180, 1, 40, '°'), b = u.range('θ2', -180, 180, 1, 50, '°'), g = u.cv(420);
  u.draw(() => {
    const d = PI / 180, P = fk(a.v * d, b.v * d), ox = g.W / 2, oy = 210; g.circ(ox, oy, L1 + L2, C.grid, 1.5); g.circ(ox, oy, L1 - L2, C.grid, 1.5); g.ln(ox - 215, oy, ox + 215, oy, C.grid, 1); g.arm(at2(P, ox, oy));
    g.ln(ox + P[2][0], oy, ox + P[2][0], oy - P[2][1], C.o, 1.5, [4, 4]); g.ln(ox, oy, ox + P[2][0], oy, C.o, 1.5, [4, 4]);
    u.say(`x = l1·cos θ1 + l2·cos(θ1+θ2) = ${f1(P[2][0])}　y = l1·sin θ1 + l2·sin(θ1+θ2) = ${f1(P[2][1])}`);
  });
});
D('2.21', '逆運動學：手要到那裡，關節怎麼轉', '拖動橘球在水平方向移動，用滑桿改高度。同一個點常有「肘上」「肘下」兩種解；拉太遠就無解。', u => {
  const hz = u.range('目標高度', .1, 2.6, .05, .9), s = u.scene(400, { yaw: -60, pitch: 18, rx: 2.3, ry: 1.85, at: [0, 0, 1] }); let T = [1.1, .5]; const H = .8;
  s.grab = (x, y) => s.near([...T, hz.v], x, y) && ((x, y) => { const p = s.pick(x, y, hz.v); if (p) T = [clamp(p[0], -2.6, 2.6), clamp(p[1], -2.6, 2.6)]; });
  u.draw(() => {
    const base = atan2(T[1], T[0]), rr = hypot(...T) * 100, zz = (hz.v - H) * 100, s1 = ik(rr, zz, -1), s2 = ik(rr, zz, 1), P = q => fk(q[0], q[1]).map(p => [p[0] / 100 * cos(base), p[0] / 100 * sin(base), H + p[1] / 100]), A = P(s1), B = P(s2);
    s.begin(); s.ground(6, .5); s.rod([0, 0, 0], [0, 0, .12], .3, '#8a9199'); s.rod([0, 0, .12], [0, 0, H], .12, '#8a9199'); s.dash([...T, 0], [...T, hz.v], C.o, .012, 14);
    s.arm(B, C.pale, .06, C.pale); s.arm(A, C.b, .07, C.b); s.ball([...T, hz.v], .11, s1[2] ? C.o : C.r); s.end();
    const q = v => round(atan2(sin(v), cos(v)) * 180 / PI) + '°', hit = [A, B].map(a => a[1][2] < .06 || a[2][2] < .06), un = hit[0] && hit[1] ? '。兩組都會碰到地面' : hit[0] ? '。深藍會碰到地面' : hit[1] ? '。淺藍會碰到地面' : '';
    u.say(s1[2] ? `底座 ${q(base)}　深藍解：θ1=${q(s1[0])}, θ2=${q(s1[1])}　淺藍解：θ1=${q(s2[0])}, θ2=${q(s2[1])}${un}` : '目標超出工作空間，只能靠到最近的地方。');
  });
});
D('2.25', '奇異點：手臂伸直時，有個方向動不了', '拖動末端。橢圓表示關節用同樣力氣轉時，末端往各方向能多快。手臂伸直或完全折回，橢圓就扁成一條線。', u => {
  const g = u.cv(420); let q = ik(90, 110); const o = () => [g.W / 2, 220]; u.drag((x, y) => { q = ik(x - o()[0], o()[1] - y); u.change(); }, true);
  u.draw(() => {
    const [ox, oy] = o(), P = fk(q[0], q[1]), e = P[2], J = [[-e[1], -(e[1] - P[1][1])], [e[0], e[0] - P[1][0]]], a = J[0][0] ** 2 + J[0][1] ** 2, b = J[0][0] * J[1][0] + J[0][1] * J[1][1], c = J[1][0] ** 2 + J[1][1] ** 2, t = atan2(2 * b, a - c) / 2, m = (a + c) / 2, r = sqrt(((a - c) / 2) ** 2 + b * b), s1 = sqrt(m + r), s2 = sqrt(max(0, m - r)), w = abs(L1 * L2 * sin(q[1])), near = s2 / s1 < .1;
    g.circ(ox, oy, L1 + L2, C.grid, 1.5); g.arm(at2(P, ox, oy)); g.ell(ox + e[0], oy - e[1], s1 * .4, s2 * .4, -t, near ? C.r : C.o, 2.5);
    u.say(`可操作度 = ${round(w)}，最慢方向只有最快方向的 ${f1(s2 / s1 * 100)}%` + (near ? '（接近奇異點）' : ''));
  });
});
D('2.29', '差速輪：兩個輪子就能轉彎', '改變左右輪速度。一樣快就直走，不一樣就轉彎，相反就原地打轉。', u => {
  const l = u.range('左輪', -1, 1, .05, .5, ' m/s'), r = u.range('右輪', -1, 1, .05, .8, ' m/s'); let p = [0, 0, 0], tr = [], wh = [0, 0]; u.btn('重來', () => { p = [0, 0, 0]; tr = []; }); const s = u.scene(360, { yaw: -120, pitch: 35, rx: 1.9, ry: 1.1, at: [0, 0, .1] });
  u.loop(dt => {
    const v = (l.v + r.v) / 2, w = (r.v - l.v) / .5; p[2] += w * dt; p[0] += v * cos(p[2]) * dt; p[1] += v * sin(p[2]) * dt; tr.push([p[0], p[1]]); if (tr.length > 900) tr.shift(); wh[0] += l.v * dt / .12; wh[1] += r.v * dt / .12;
    s.begin(null, [p[0], p[1], .1]); s.ground(10, .5, p); s.strip(tr, .025, C.pale, .003);
    s.in(R3.z(p[2]), [p[0], p[1], 0], () => { s.box(.6, .42, .16, C.b, [0, 0, .17]); s.box(.1, .3, .05, C.o, [.26, 0, .27]); s.ball([.22, 0, .05], .05, C.ink); [.25, -.25].forEach((y, i) => { s.rod([0, y - .035, .12], [0, y + .035, .12], .12, '#3a3f45', .12, 20); const a = wh[i], o = y + (y > 0 ? .037 : -.037), k = i ? r.v : l.v; s.rod([0, o, .12], [.1 * sin(a), o, .12 + .1 * cos(a)], .015, '#ffffff', .015, 6); s.arrow([0, y * 1.55, .12], [k * .7, y * 1.55, .12], C.g, .016); }); }); s.end();
    u.say(`前進速度 v = ${f2(v)} m/s，轉彎速度 ω = ${f2(w)} rad/s` + (abs(w) > .01 ? `，轉彎半徑 ${f2(abs(v / w))} m` : '，直線'));
  });
});

D('3.5', '同樣的重量，離軸越遠越難轉', '兩個系統受同樣的力矩。把重物往外移，右邊那個就轉得比較慢。', u => {
  const r = u.range('右邊重物的距離', .3, 1, .05, .8, ' m'), s = u.scene(300, { yaw: -90, pitch: 24, rx: 2.5, ry: 1.1, at: [0, 0, .32] }), g = s.g; let a = [0, 0], w = [0, 0], t = 0; const rs = () => { a = [0, 0]; w = [0, 0]; t = 0; }; u.btn('重新開始', rs); u.onch = rs;
  u.loop(dt => {
    const R = [.3, r.v], I = R.map(q => 2 * 1 * q * q + .05); t += dt; if (t > 8) rs(); s.begin(); s.ground(6, .5);
    R.forEach((q, i) => { w[i] += .4 / I[i] * dt; a[i] += w[i] * dt; const x = i ? 1.2 : -1.2; s.rod([x, 0, 0], [x, 0, .06], .28, '#8a9199', .28, 24); s.rod([x, 0, .06], [x, 0, .75], .045, '#8a9199'); s.in(R3.z(a[i]), [x, 0, .62], () => { s.rod([-q, 0, 0], [q, 0, 0], .03, C.ink); for (const k of [1, -1]) s.ball([k * q, 0, 0], .13, i ? C.o : C.b); }); s.txt(`I = ${f2(I[i])}，轉速 ${f1(w[i])} rad/s`, [x, 0, 1], { a: 'center', dy: -6 }); });
    s.end(); u.say('I = 2mr² + 中心部分（單位 kg·m²）：距離變成 2 倍，重物的轉動慣量變成 4 倍。');
  });
});
D('3.9', '彈簧與阻尼：晃幾下才停', '調整質量、彈簧與阻尼。阻尼比 ζ 小於 1 會來回晃，等於 1 最快且不晃，大於 1 會慢慢爬。', u => {
  const m = u.range('m', .5, 4, .1, 1), k = u.range('k', 5, 80, 1, 30), c = u.range('c', 0, 25, .5, 2), g = u.cv(360); let t = 0, key = '', r; u.onch = () => { t = 0; }; u.btn('重新放手', () => { });
  u.loop(dt => {
    const q = m.v + ',' + k.v + ',' + c.v; if (q !== key) { key = q; r = sim(6, .002, [1, 0], (x, t, dt) => { x[1] += (-k.v * x[0] - c.v * x[1]) / m.v * dt; x[0] += x[1] * dt; return x[0]; }); } const z = c.v / 2 / sqrt(k.v * m.v), w = sqrt(k.v / m.v);
    t += dt; if (t > 7) t = 0; const tt = min(t, 6), x = r[min(r.length - 1, round(tt / .002))][1], A = min(110, g.W * .15), X0 = 24, e0 = X0 + 2 * A + 90, bl = e0 + x * A, p = bl - 40, c0 = X0 + A + 40, c1 = X0 + 3 * A + 60;
    g.rect(X0 - 12, 18, 12, 82, '#ddd'); g.ln(X0, 18, X0, 100, C.ink, 2); g.ln(X0, 82, g.W - 20, 82, C.axis, 1); g.ln(e0 + 25, 22, e0 + 25, 100, C.axis, 1, [4, 4]); g.txt('平衡點', e0 + 29, 14, { z: 11, c: C.mute });
    g.path(seq(17, i => [X0 + (bl - X0) * i / 16, 47 + (i && i < 16 ? (i % 2 ? -7 : 7) : 0)]), C.mute, 2); g.ln(X0, 70, c0, 70, C.mute, 2); g.path([[c1, 62], [c0, 62], [c0, 78], [c1, 78]], C.mute, 2); g.ln(p, 64, p, 76, C.ink, 3); g.ln(p, 70, bl, 70, C.ink, 2);
    g.rect(bl, 35, 50, 46, C.b); g.txt('m', bl + 25, 58, { a: 'center', c: '#fff', b: 1 }); g.txt('彈簧 k', X0 + 8, 30, { z: 11, c: C.mute }); g.txt('阻尼 c', X0 + 8, 94, { z: 11, c: C.mute });
    const P = g.plot({ ...wide(g, 150), xr: [0, 6], yr: [-1, 1], xl: '時間 (s)', yl: '位置' }); P.line(r, C.b, '放手後的位置'); P.vl(tt); P.pt(tt, x, C.o); u.say(`自然頻率 ωn = ${f2(w)} rad/s，阻尼比 ζ = ${f2(z)}：${z < .98 ? '會來回晃' : z < 1.03 ? '臨界阻尼' : '不晃但較慢'}`);
  });
});
D('3.16', '先抵消重力，控制就輕鬆了', '手臂要停在目標角度。沒有重力補償時，只靠 PD 會被重力往下拉；加上補償就能停準。', u => {
  const tg = u.range('目標', -80, 80, 1, 30, '°'), kp = u.range('Kp', 5, 80, 1, 20), gc = u.check('重力補償'), ms = u.range('估計質量 / 實際質量', .5, 1.5, .05, 1), g = u.cv(320); let x = [0, 0];
  u.loop(dt => {
    const T = tg.v * PI / 180, n = 10, h = dt / n; let q; for (let i = 0; i < n; i++) { q = kp.v * (T - x[0]) - 6 * x[1] + (gc.v ? 9.8 * ms.v * cos(x[0]) : 0); x[1] += (q - 9.8 * cos(x[0])) * h; x[0] += x[1] * h; }
    const X = g.W / 2 - 60, Y = 160, L = 130; g.ln(X, Y, X + L * cos(T), Y - L * sin(T), C.o, 3, [6, 5]); g.arm([[X, Y], [X + L * cos(x[0]), Y - L * sin(x[0])]]); g.arrow(X + L * cos(x[0]), Y - L * sin(x[0]), X + L * cos(x[0]), Y - L * sin(x[0]) + 45, C.mute); g.txt('重力', X + L * cos(x[0]) + 8, Y - L * sin(x[0]) + 40, { z: 12 });
    u.say(`目標 ${tg.v}°，實際 ${f1(x[0] * 180 / PI)}°，差 ${f1(tg.v - x[0] * 180 / PI)}°`);
  });
});
D('3.17', '摩擦力不是一個固定數字', '慢速時摩擦最大（靜摩擦），開始動之後先變小，再隨速度變大。這就是低速容易「一頓一頓」的原因。', u => {
  const fs = u.range('最大靜摩擦', 1, 4, .1, 2.5), fc = u.range('動摩擦', .5, 3, .1, 1.5), fv = u.range('黏滯係數', 0, 2, .05, .4), vs = u.range('拉動速度', .05, 1.5, .05, .2, ' m/s'), g = u.cv(320);
  u.draw(() => {
    const F0 = max(fs.v, fc.v), S = v => fc.v + (F0 - fc.v) * exp(-((v / .15) ** 2)) + fv.v * v, A = g.plot({ ...pane(g, 0), xr: [-2, 2], yr: [-5, 5], xl: '速度', yl: '摩擦力' }); A.line(seq(241, i => { const v = -2 + i / 60; return [v, abs(v) < 1e-9 ? NaN : sign(v) * S(abs(v))]; }), C.b, 'Stribeck 曲線');
    // 用彈簧等速拉一個物體
    let x = 0, v = 0; const r = sim(8, .001, [0], (_, t, dt) => { const f = 12 * (vs.v * t - x); if (abs(v) < 1e-3 && abs(f) <= F0) v = 0; else { const s = v !== 0 ? sign(v) : sign(f); const nv = v + (f - s * S(abs(v))) * dt; v = v !== 0 && sign(nv) !== sign(v) ? 0 : nv; } x += v * dt; return v; });
    const B = g.plot({ ...pane(g, 1), xr: [0, 8], yr: [0, 3], xl: '時間 (s)', yl: '物體速度' }); B.line(r, C.o, '實際'); B.hl(vs.v, '拉動速度');
    u.say(r.slice(4000).some(a => a[1] < .001) ? '低速黏滑：停一下、衝一下。' : '平順移動。');
  });
});
D('3.18', '減速比：太小沒力，太大自己拖自己', '馬達力矩固定。減速比 N 讓力矩變 N 倍，但馬達轉子的慣量在關節端會變成 N² 倍，所以有個最佳點。', u => {
  const jm = u.range('轉子慣量', .5, 5, .1, 1, '×10⁻⁴'), jl = u.range('負載慣量', .1, 4, .1, 1), n = u.range('減速比 N', 1, 300, 1, 50), g = u.cv(300);
  u.draw(() => {
    const A = N => N * .5 / (jl.v + N * N * jm.v * 1e-4), b = sqrt(jl.v / (jm.v * 1e-4)), y = A(b) * 1.15, P = g.plot({ ...wide(g), xr: [1, 300], yr: [0, y], xl: '減速比 N', yl: '關節最大加速度' }); P.fn(A, C.b, '加速度'); if (b < 300) P.vl(b, '最佳 N'); P.pt(n.v, A(n.v), C.o, 6);
    u.say(`N = ${n.v}：加速度 ${f1(A(n.v))} rad/s²，反射慣量 N²Jm = ${f2(n.v ** 2 * jm.v * 1e-4)}。最佳 N ≈ ${round(b)}`);
  });
});
// 3.19：彈性傳動與背隙。控制器只看馬達端編碼器。
function twoMass(k, gapDeg) {
  const Jm = .01, JL = .05, bL = .003, Fc = .03, Kp = 300, Kd = 6, dt = 5e-5, gap = gapDeg * PI / 180;
  const s = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), ref = t => s(t / .25) - s((t - 1.5) / .25);
  let tm = 0, wm = 0, tl = 0, wl = 0, sm = 0, sl = 0; const out = [], tol = .5 * PI / 180;
  for (let i = 0; i <= 3 / dt; i++) {
    const t = i * dt, r = ref(t), tau = clamp(Kp * (r - tm) - Kd * wm, -5, 5), d = tm - tl, h = gap / 2;
    const df = d > h ? d - h : d < -h ? d + h : 0, ts = df ? k * df + .02 * (wm - wl) : 0;
    const fr = abs(wl) > 1e-4 ? Fc * sign(wl) : clamp(ts, -Fc, Fc);
    wm += (tau - ts) / Jm * dt; tm += wm * dt; wl += (ts - fr - bL * wl) / JL * dt; tl += wl * dt;
    if (abs(wl) < 1e-4 && abs(ts) <= Fc) wl = 0;
    if (t < 1.5) { if (abs(tm - 1) > tol) sm = t; if (abs(tl - 1) > tol) sl = t; }
    if (i % 200 === 0) out.push([t, tm * 180 / PI, tl * 180 / PI, r * 180 / PI]);
  }
  return { out, sm, sl, endL: tl * 180 / PI, endM: tm * 180 / PI };
}
D('3.19', '彈性傳動與背隙：馬達到了，手臂還沒到', '馬達透過一段有彈性、有間隙的減速機帶動手臂，控制器只看馬達端的編碼器。先轉到 57.3°（1 rad），1.5 秒時轉回 0。', u => {
  const K = u.range('傳動剛性', 10, 500, 10, 100, ' N·m/rad'), G = u.range('背隙', 0, 3, .5, 0, '°'), g = u.cv(320); let memo = {};
  u.draw(() => {
    const key = K.v + '/' + G.v, r = memo[key] ??= twoMass(K.v, G.v);
    const P = g.plot({ ...wide(g, 30), xr: [0, 3], yr: [-15, 80], xl: '時間 (s)', yl: '角度 (°)' });
    P.line(r.out.map(p => [p[0], p[3]]), C.axis, '命令', 1.5, [5, 4]); P.line(r.out.map(p => [p[0], p[1]]), C.b, '馬達端', 2); P.line(r.out.map(p => [p[0], p[2]]), C.o, '手臂（負載端）', 2.5);
    const tm = r.sm < 1.49 ? `${f2(r.sm)} 秒` : '1.5 秒內沒有', tl = r.sl < 1.49 ? `${f2(r.sl)} 秒` : '1.5 秒內沒有';
    u.say(`到位（之後誤差都小於 0.5°）：馬達 ${tm}，手臂 ${tl}；轉回 0 之後，手臂停在 ${f2(abs(r.endL) < .005 ? 0 : r.endL)}°，馬達停在 ${f2(abs(r.endM) < .005 ? 0 : r.endM)}°`);
  });
});
D('3.31', '兩顆螺旋槳怎麼讓飛機往旁邊飛', '無人機只能往「機身上方」推。想往右，得先右傾，讓推力分一部分去橫向。', u => {
  const L = u.range('左推力', 0, 10, .1, 4.9, ' N'), R = u.range('右推力', 0, 10, .1, 4.9, ' N'), au = u.check('自動穩住姿態', true), td = u.range('想要的傾角', -30, 30, 1, 0, '°'); let s; const rs = () => s = [0, 0, 0, 0, 0, 0]; rs(); u.btn('回到中央', rs); const g = u.cv(340);
  u.loop(dt => {
    let l = L.v, r = R.v; if (au.v) { const m = 1.2 * (td.v * PI / 180 - s[2]) - .5 * s[5], T = 9.8 / max(.5, cos(s[2])) - 1.2 * s[4] - s[1]; l = clamp(T / 2 + m * 2, 0, 10); r = clamp(T / 2 - m * 2, 0, 10); }
    const F = l + r; s[5] += (l - r) * .2 / .1 * dt; s[3] += (F * sin(s[2]) - .4 * s[3]) * dt; s[4] += (F * cos(s[2]) - 9.8) * dt; s[0] += s[3] * dt; s[1] += s[4] * dt; s[2] += s[5] * dt;
    if (abs(s[0]) > 5 || abs(s[1]) > 3) { const keep = s[2]; rs(); if (au.v) s[2] = keep; }
    const x = g.W / 2 + s[0] * g.W / 11, y = 175 - s[1] * 50, c = cos(s[2]), q = sin(s[2]), p = (a, b) => [x + a * c + b * q, y + a * q - b * c]; g.ln(...p(-60, 0), ...p(60, 0), C.ink, 6); for (const [a, f] of [[-60, l], [60, r]]) { g.ln(...p(a - 22, 8), ...p(a + 22, 8), C.b, 4); g.arrow(...p(a, 10), ...p(a, 10 + f * 9), C.o); } g.arrow(x, y, x, y + 70, C.mute); g.txt('重力', x + 6, y + 66, { z: 12 });
    u.say(`總推力 ${f1(F)} N，傾角 ${f1(s[2] * 180 / PI)}°，水平分力 ${f2(F * sin(s[2]))} N，垂直分力 ${f2(F * cos(s[2]))} N（重力 9.8 N）`);
  });
});

D('4.9', 'PWM：快速開關，做出想要的平均電壓', '占空比越大，平均電壓越高。馬達線圈像個緩衝，開關夠快時電流就幾乎是平的。', u => {
  const d = u.range('占空比', 0, 100, 1, 40, '%'), f = u.range('開關頻率', 1, 40, 1, 4, ' kHz'), g = u.cv(340);
  u.draw(() => {
    const T = 1 / f.v, v = t => (t % T) < T * d.v / 100 ? 24 : 0; let i = 24 * d.v / 100; for (let k = 0; k < 4000; k++) i += (v(k * .001) - i) / .3 * .001; const t0 = 4; const a = seq(2001, k => k * .001), I = a.map(t => { const o = i; i += (v(t + t0) - i) / .3 * .001; return [t, o]; }), V = a.map(t => [t, v(t + t0)]);
    const p = wide(g), A = g.plot({ ...p, h: 110, xr: [0, 2], yr: [0, 26], yl: '電壓 (V)' }); A.line(V, C.b, '開關輸出', 1.5); A.hl(24 * d.v / 100, '平均'); const B = g.plot({ ...p, y: 190, h: 110, xr: [0, 2], yr: [0, 26], xl: '時間 (ms)', yl: '電流 (A)' }); B.line(I, C.o, '電流');
    const w = I.map(x => x[1]); u.say(`平均電壓 ${f1(24 * d.v / 100)} V，電流起伏 ${f2(max(...w) - min(...w))} A`);
  });
});
// 4.11：用「每個週期數格數」算轉速，解析度決定速度的最小刻度
function encSpeed(cpr, rpm, avg) {
  const Ts = .001, N = 200, rev = t => rpm / 60 * t, cnt = t => floor(rev(t) * cpr + .37), est = [], tru = [];
  for (let k = 0; k < N; k++) {
    const t = k * Ts, w = avg ? 10 : 1, c0 = cnt(t - w * Ts), c1 = cnt(t);
    est.push([t * 1000, (c1 - c0) / cpr / (w * Ts) * 60]);
    tru.push([t * 1000, (rev(t + 1e-6) - rev(t - 1e-6)) / 2e-6 * 60]);
  }
  const v = est.slice(20).map(p => p[1]), lsb = 60 / (cpr * Ts * (avg ? 10 : 1));
  return { est, tru, lo: min(...v), hi: max(...v), lsb };
}
const ENC = [100, 1000, 4096, 65536];
D('4.11', '編碼器解析度：轉得慢時，速度一格一格跳', '控制器每 1 ms 讀一次編碼器，用「這 1 ms 走了幾格」算轉速。一格代表的速度是 60 ÷（每圈格數 × 讀取間隔秒數）rpm，轉得比這個慢，算出來的速度只能在 0 和一格之間跳。', u => {
  const E = u.select('編碼器每圈格數', ENC.map(String), 1), R = u.range('真實轉速', 1, 120, 1, 10, ' rpm'), A = u.check('改用最近 10 ms 平均'), g = u.cv(300);
  u.draw(() => {
    const r = encSpeed(ENC[E.v], R.v, A.v), top = max(R.v * 1.6, r.hi * 1.15, 5);
    const P = g.plot({ ...wide(g, 30), xr: [0, 200], yr: [0, top], xl: '時間 (ms)', yl: '轉速 (rpm)' });
    P.line(r.tru, C.axis, '真實', 2, [5, 4]); P.line(r.est, C.b, '算出來的', 2);
    u.say(`一格代表 ${r.lsb < 10 ? f2(r.lsb) : f1(r.lsb)} rpm；算出來的轉速在 ${f1(r.lo)}～${f1(r.hi)} rpm 之間跳`);
  });
});
D('4.15', '三相電流變成兩個固定數字', '三相電流一直在變，但站在轉子上看（Park 轉換），它是不動的：Id 與 Iq。轉得再快，Iq 也是定值。', u => {
  const id = u.range('Id', -1, 1, .05, 0), iq = u.range('Iq', -1, 1, .05, .8), w = u.range('轉速', 0, 6, .1, 1.5), er = u.range('角度量測誤差', -60, 60, 1, 0, '°'), g = u.cv(340); let th = 0;
  u.loop(dt => {
    th += w.v * dt; const ab = t => [id.v * cos(t) - iq.v * sin(t), id.v * sin(t) + iq.v * cos(t)], abc = t => { const [a, b] = ab(t); return [a, -a / 2 + sqrt(3) / 2 * b, -a / 2 - sqrt(3) / 2 * b]; };
    const A = g.plot({ ...pane(g, 0), xr: [0, 2 * PI], yr: [-1.5, 1.5], xl: '往前的電氣角 (rad)', yl: '電流' });['a', 'b', 'c'].forEach((n, k) => A.fn(x => abc(th + x)[k], [C.b, C.o, C.g][k], '相 ' + n));
    const x = g.W * .77, y = 175, s = 85, e = th + er.v * PI / 180, I = ab(th); g.circ(x, y, s, C.grid, 1); g.arrow(x, y, x + 110 * cos(th), y - 110 * sin(th), C.b); g.txt('d 軸', x + 118 * cos(th), y - 118 * sin(th), { a: 'center', z: 12 }); g.arrow(x, y, x - 110 * sin(th), y - 110 * cos(th), C.g); g.txt('q 軸', x - 122 * sin(th), y - 122 * cos(th), { a: 'center', z: 12 }); g.arrow(x, y, x + s * I[0], y - s * I[1], C.o, 4); g.txt('橘色：電流', x, 330, { a: 'center', z: 12 });
    const D0 = I[0] * cos(e) + I[1] * sin(e), Q = -I[0] * sin(e) + I[1] * cos(e), z = v => f2(abs(v) < .005 ? 0 : v); u.say(`控制器看到：Id = ${z(D0)}，Iq = ${z(Q)}` + (er.v ? '（角度有誤差，看到的數字就不對）' : ''));
  });
});
D('4.24', '三層控制：位置 → 速度 → 電流', '內層要比外層快很多才行。把速度環調慢到接近位置環，就會看到位置衝過頭。', u => {
  const a = u.range('位置環頻寬', 1, 30, 1, 8, ' rad/s'), b = u.range('速度環頻寬', 4, 200, 1, 80, ' rad/s'), c = u.range('電流環頻寬', 20, 1500, 10, 800, ' rad/s'), g = u.cv(310);
  u.draw(() => {
    const r = sim(1.5, .0002, [0, 0, 0], (x, t, dt) => { const v = a.v * (1 - x[0]), q = b.v * (v - x[1]); x[2] += c.v * (q - x[2]) * dt; x[1] += x[2] * dt; x[0] += x[1] * dt; return [x[0], x[1]]; }).filter((_, i) => i % 10 === 0);
    const A = g.plot({ ...pane(g, 0), xr: [0, 1.5], yr: [0, 1.6], xl: '時間 (s)', yl: '位置' }); A.hl(1); A.line(col(r, 1), C.b, '位置'); const m = max(1, ...r.map(x => abs(x[2]))); const B = g.plot({ ...pane(g, 1), xr: [0, 1.5], yr: [-m / 2, m * 1.1], xl: '時間 (s)', yl: '速度' }); B.line(col(r, 2), C.o, '速度');
    const o = max(...r.map(x => x[1])) - 1; u.say(`速度環是位置環的 ${f1(b.v / a.v)} 倍，電流環是速度環的 ${f1(c.v / b.v)} 倍；` + (!(o < 5) ? '已失控' : `位置超調 ${f1(max(0, o) * 100)}%`));
  });
});
D('4.36', '馬達做得到的範圍', '轉越快，反電動勢越大，能給的力矩越少。藍區可長時間使用，橘線以內只能短時間使用。', u => {
  const V = u.range('電壓', 12, 60, 1, 24, ' V'), Im = u.range('最大電流', 5, 40, 1, 20, ' A'), n = u.range('工作轉速', 0, 600, 5, 150, ' rad/s'), q = u.range('需要力矩', 0, 4, .05, .8, ' N·m'), g = u.cv(310);
  u.draw(() => {
    const K = .1, R = .4, pk = w => max(0, min(K * Im.v, K * (V.v - K * w) / R)), ct = w => min(pk(w), K * Im.v * .4), P = g.plot({ ...wide(g), xr: [0, 600], yr: [0, 4.2], xl: '轉速 (rad/s)', yl: '力矩 (N·m)' }); P.clip(() => g.path([[P.X(0), P.Y(0)], ...seq(121, i => [P.X(i * 5), P.Y(ct(i * 5))]), [P.X(600), P.Y(0)]], null, 0, null, 'rgba(37,125,224,.15)', true)); P.fn(pk, C.o, '短時間上限'); P.fn(ct, C.b, '連續上限'); P.pt(n.v, q.v, C.ink, 7);
    u.say(q.v <= ct(n.v) ? '✓ 可以長時間運轉。' : q.v <= pk(n.v) ? '△ 只能短時間，久了會過熱。' : '✗ 做不到：超過電流或電壓極限。');
  });
});
D('4.37', '馬達發熱：不是馬上熱，也不是馬上涼', '銅損與電流平方成正比。電流變 2 倍，發熱變 4 倍。試試短時間衝刺再休息。', u => {
  const i = u.range('衝刺電流', 2, 40, 1, 20, ' A'), on = u.range('衝刺時間', 5, 200, 5, 60, ' s'), off = u.range('休息時間', 0, 200, 5, 60, ' s'), g = u.cv(300);
  u.draw(() => { const r = sim(1200, 1, [25], (x, t) => { const I = t % (on.v + off.v) < on.v ? i.v : 0; x[0] += (I * I * .1 * (1 + .004 * (x[0] - 25)) - (x[0] - 25) / 1.6) / 120; return x[0]; }); const P = g.plot({ ...wide(g), xr: [0, 1200], yr: [0, 160], xl: '時間 (s)', yl: '溫度 (°C)' }); P.hl(120, '溫度上限', C.r); P.line(r, C.o, '繞組溫度'); const m = max(...r.map(a => a[1])); u.say(`平均電流平方的根 ${f1(i.v * sqrt(on.v / (on.v + off.v)))} A，最高 ${m > 999 ? '超過 999' : round(m)} °C${m > 120 ? '：過熱！' : ''}`); });
});

D('5.12', '小偏差，積分後變成大錯誤', '陀螺儀完全沒轉，但有一點偏差與雜訊。把角速度加總成角度，錯誤就一直長大。', u => {
  const b = u.range('固定偏差', -1, 1, .05, .3, ' °/s'), n = u.range('雜訊', 0, 5, .1, 1, ' °/s'); let sd = 1; u.btn('換一組雜訊', () => sd++); const g = u.cv(300);
  u.draw(() => { const R = rng(sd); let a = 0; const r = seq(601, i => { const w = b.v + n.v * R.n(), o = [i * .1, w, a]; a += w * .1; return o; }); const A = g.plot({ ...pane(g, 0), xr: [0, 60], yr: [-15, 15], xl: '時間 (s)', yl: '角速度 (°/s)' }); A.line(col(r, 1), C.b, '量到的', 1); const B = g.plot({ ...pane(g, 1), xr: [0, 60], yr: [-60, 60], xl: '時間 (s)', yl: '角度 (°)' }); B.line(col(r, 2), C.o, '積分結果'); B.hl(0, '真實角度'); u.say(`60 秒後誤差 ${f1(a)}°，其中約 ${f1(b.v * 60)}° 來自固定偏差。`); });
});
D('5.14', '共變異數：橢圓的胖瘦和歪斜', '每個點是一次定位誤差。σx、σy 決定橢圓多寬多高；ρ 不是 0 時，X 誤差大的時候 Y 誤差也傾向大（或傾向小），橢圓就斜了。', u => {
  const sx = u.range('σx', .2, 2, .1, 1.2, ' m'), sy = u.range('σy', .2, 2, .1, .6, ' m'), rho = u.range('相關係數 ρ', -.95, .95, .05, .6), g = u.cv(320);
  u.draw(() => {
    const s = min(g.W - 40, g.H - 40) / 8, cx = g.W / 2, cy = g.H / 2 + 8, X = x => cx + x * s, Y = y => cy - y * s;
    for (let k = -4; k <= 4; k++) { g.ln(X(k), Y(-4), X(k), Y(4), k ? C.grid : C.axis, 1); g.ln(X(-4), Y(k), X(4), Y(k), k ? C.grid : C.axis, 1); }
    g.txt('X (m)', X(4) + 4, cy, { z: 11, c: C.mute }); g.txt('Y (m)', cx, Y(4) - 8, { z: 11, c: C.mute, a: 'center' });
    const a = sx.v ** 2, c = sy.v ** 2, b = rho.v * sx.v * sy.v, det = a * c - b * b, dd = sqrt(((a - c) / 2) ** 2 + b * b), l1 = (a + c) / 2 + dd, l2 = (a + c) / 2 - dd, th = .5 * atan2(2 * b, a - c), R = rng(11);
    let n = 0;
    for (let i = 0; i < 300; i++) { const z1 = R.n(), z2 = R.n(), x = sx.v * z1, y = sy.v * (rho.v * z1 + sqrt(1 - rho.v ** 2) * z2); if ((c * x * x - 2 * b * x * y + a * y * y) / det <= 4) n++; g.dot(X(x), Y(y), 2.5, C.b, false); }
    g.ell(cx, cy, 2 * sqrt(l1) * s, 2 * sqrt(l2) * s, -th, C.ink, 1.5); g.ell(cx, cy, sqrt(l1) * s, sqrt(l2) * s, -th, C.o, 2.5);
    g.txt('橘：1σ 橢圓　黑：2σ 橢圓', 8, 12, { z: 12, c: C.mute });
    const deg = round(th * 180 / PI) || 0;
    u.say(`σxy = ρ·σx·σy = ${f2(b)} m²。長軸朝 ${deg}°；1σ 橢圓長半軸 ${f2(sqrt(l1))} m、短半軸 ${f2(sqrt(l2))} m。300 個點有 ${n} 個在 2σ 橢圓裡（理論約 86%）。`);
  });
});
D('5.19', '低通濾波：雜訊少了，但反應慢了', '截止頻率越低越平滑，也越落後。找找看你能接受的平衡點。', u => {
  const fc = u.range('截止頻率', .2, 20, .1, 3, ' Hz'), n = u.range('雜訊', 0, .6, .01, .25), g = u.cv(310);
  u.draw(() => { const R = rng(5); let y = 0, e1 = 0, e2 = 0; const s = t => (t > 1 ? 1 : 0) + .3 * sin(2 * PI * .5 * t), dt = .005, a = 1 - exp(-2 * PI * fc.v * dt); const r = seq(801, i => { const t = i * dt, m = s(t) + n.v * R.n(); y += a * (m - y); e1 += (m - s(t)) ** 2; e2 += (y - s(t)) ** 2; return [t, m, y, s(t)]; }); const P = g.plot({ ...wide(g), xr: [0, 4], yr: [-1.2, 2.2], xl: '時間 (s)' , yl:'訊號' }); P.line(col(r, 1), C.pale, '量測', 1); P.line(col(r, 3), C.ink, '真實', 1.5, [5, 4]); P.line(col(r, 2), C.b, '濾波後'); u.say(`平均誤差：原始 ${f3(sqrt(e1 / 801))}，濾波後 ${f3(sqrt(e2 / 801))}。時間常數約 ${round(1000 / (2 * PI * fc.v))} ms`); });
});
D('5.21', '微分會把雜訊放大', '位置只差零點幾毫米，用「這次減上次，再除以時間」算速度，誤差卻變成幾百 mm/s。取樣越快，除的時間越短，放大越多。', u => {
  const n = u.range('位置雜訊', 0, 2, .1, .5, ' mm'), T = u.select('取樣間隔', ['1 ms', '10 ms'], 0), L = u.check('算完再低通（10 Hz）'), g = u.cv(340);
  u.draw(() => {
    const dt = T.v ? .01 : .001, N = round(2 / dt), R = rng(7), a = 1 - exp(-2 * PI * 10 * dt), r = [];
    let pm = 0, v = 0, e = 0, m = 0;
    for (let i = 0; i <= N; i++) {
      const t = i * dt, p = 100 * sin(PI * t), vt = 100 * PI * cos(PI * t), q = p + n.v * R.n();
      if (i) { const d = (q - pm) / dt; v = L.v && i > 1 ? v + a * (d - v) : d; if (t >= .5) { e += (v - vt) ** 2; m++; } r.push([t, p, q, v, vt]); }
      pm = q;
    }
    const A = g.plot({ ...wide(g, 30, 100), xr: [0, 2], yr: [-120, 120], xl: '', yl: '位置 (mm)' }); A.line(col(r, 2), C.b, '量到的位置', 2); A.line(col(r, 1), C.ink, '真實', 1.5, [5, 4]);
    const B = g.plot({ ...wide(g, 178, 126), xr: [0, 2], yr: [-1200, 1200], xl: '時間 (s)', yl: '速度 (mm/s)' }); B.line(col(r, 3), C.b, '算出的速度', 1); B.line(col(r, 4), C.ink, '真實', 1.5, [5, 4]);
    u.say(`速度誤差（均方根）${round(sqrt(e / m))} mm/s；真實速度最大 314 mm/s。` + (L.v ? `低通的代價：約慢 ${round(1000 / (2 * PI * 10))} ms。` : ''));
  });
});
D('5.22', '互補濾波：各取所長', '陀螺儀短時間準但會漂；加速度計不會漂但很抖。α 決定要多相信陀螺儀。', u => {
  const a = u.range('α', .8, 1, .001, .98), b = u.range('陀螺偏差', 0, 8, .5, 4, ' °/s'), n = u.range('加速度計雜訊', 0, 20, 1, 8, '°'), g = u.cv(320);
  u.draw(() => { const R = rng(3), dt = .02; let y = 0, gy = 0, e = 0; const th = t => 30 * sin(.8 * t), r = seq(751, i => { const t = i * dt, w = 24 * cos(.8 * t) + b.v + R.n(), ac = th(t) + n.v * R.n(); gy += w * dt; y = a.v * (y + w * dt) + (1 - a.v) * ac; e += (y - th(t)) ** 2; return [t, th(t), gy, ac, y]; }); const P = g.plot({ ...wide(g), xr: [0, 15], yr: [-60, 80], xl: '時間 (s)', yl: '角度 (°)' }); P.line(col(r, 3), '#ddd', '加速度計', 1); P.line(col(r, 2), C.o, '只用陀螺', 2); P.line(col(r, 1), C.ink, '真實', 1.5, [5, 4]); P.line(col(r, 4), C.b, '融合'); u.say(`融合結果平均誤差 ${f2(sqrt(e / 751))}°`); });
});
D('5.27', '卡爾曼濾波：Q 和 R 就是「信誰多一點」', 'R 大：不太信量測，曲線平滑但慢。Q 大：不太信模型，跟得快但抖。藍帶是它自己估計的誤差範圍。', u => {
  const q = u.range('Q（模型不可靠度）', -4, 1, .1, -1.5), r = u.range('R（量測不可靠度）', -2, 2, .1, 0), off = u.check('5–7 秒沒有量測'), g = u.cv(330);
  u.draw(() => {
    const Rn = rng(11), dt = .05, Q = 10 ** q.v, Rr = 10 ** r.v; let x = [0, 0], P = [[1, 0], [0, 1]], e = 0; const tr = t => 3 * sin(.6 * t), out = seq(241, i => {
      const t = i * dt, z = tr(t) + .8 * Rn.n(); x = [x[0] + dt * x[1], x[1]]; P = [[P[0][0] + dt * (P[1][0] + P[0][1]) + dt * dt * P[1][1] + Q * dt ** 3 / 3, P[0][1] + dt * P[1][1] + Q * dt * dt / 2], [P[1][0] + dt * P[1][1] + Q * dt * dt / 2, P[1][1] + Q * dt]]; const has = !(off.v && t > 5 && t < 7);
      if (has) { const S = P[0][0] + Rr, K = [P[0][0] / S, P[1][0] / S], d = z - x[0]; x = [x[0] + K[0] * d, x[1] + K[1] * d]; P = [[(1 - K[0]) * P[0][0], (1 - K[0]) * P[0][1]], [P[1][0] - K[1] * P[0][0], P[1][1] - K[1] * P[0][1]]]; } e += (x[0] - tr(t)) ** 2; return [t, tr(t), has ? z : NaN, x[0], 2 * sqrt(P[0][0])];
    });
    const p = g.plot({ ...wide(g), xr: [0, 12], yr: [-6, 6], xl: '時間 (s)', yl: '位置' }); p.clip(() => { g.path([...out.map(o => [p.X(o[0]), p.Y(o[3] + o[4])]), ...out.slice().reverse().map(o => [p.X(o[0]), p.Y(o[3] - o[4])])], null, 0, null, 'rgba(37,125,224,.15)', true); out.forEach(o => isFinite(o[2]) && g.dot(p.X(o[0]), p.Y(o[2]), 2, '#aaa', false)); }); p.line(col(out, 1), C.ink, '真實', 1.5, [5, 4]); p.line(col(out, 3), C.b, '估計'); u.say(`Q = 10^${f1(q.v)}，R = 10^${f1(r.v)}，平均誤差 ${f2(sqrt(e / 241))}（單次量測雜訊 0.80）`);
  });
});
D('5.32', '粒子濾波：用一群猜測找出自己在哪', '走廊上有三扇一樣的門，機器人只會知道「旁邊有沒有門」。按「往前走」，看猜測如何慢慢集中。', u => {
  const doors = [2, 3.5, 7.5]; let x, ps, R; const reset = () => { R = rng(7); x = 1; ps = seq(400, () => R() * 10); }; reset(); const near = p => exp(-(min(...doors.map(d => abs(d - p))) ** 2) / .08);
  const sense = () => { const z = near(x) > .5, w = ps.map(p => z ? .05 + near(p) : 1.05 - near(p)), S = w.reduce((a, b) => a + b), n = []; let c = w[0], j = 0; const s0 = R() / 400; for (let i = 0; i < 400; i++) { const t = (s0 + i / 400) * S; while (c < t && j < 399) c += w[++j]; n.push(ps[j]); } ps = n; };
  u.btn('往前走 0.5 m 並感測', () => { if (x > 9) return; x += .5; ps = ps.map(p => p + .5 + .08 * R.n()); sense(); }); u.btn('重來', reset); const g = u.cv(250);
  u.draw(() => { const X = v => 30 + v / 10 * (g.W - 60); g.ln(X(0), 190, X(10), 190, C.ink, 3); doors.forEach(d => { g.rect(X(d) - 14, 130, 28, 60, '#eee', C.axis); g.txt('門', X(d), 160, { a: 'center' }); }); const h = Array(50).fill(0); ps.forEach(p => { const i = floor(p * 5); if (i >= 0 && i < 50) h[i]++; }); h.forEach((c, i) => c && g.rect(X(i / 5) + 1, 120 - c * .6, (g.W - 60) / 50 - 2, c * .6, C.b)); g.dot(X(x), 190, 9, C.o); g.txt('真實位置', X(x), 212, { a: 'center', z: 12 }); g.txt('長條：猜測的數量', 30, 14, { z: 12 }); const m = ps.reduce((a, b) => a + b) / 400, s = sqrt(ps.reduce((a, b) => a + (b - m) ** 2, 0) / 400); u.say(`感測：${near(x) > .5 ? '旁邊有門' : '沒有門'}。平均猜測 ${f2(m)} m，分散程度 ${f2(s)} m，真實 ${f2(x)} m`); });
});
D('5.47', '該不該相信這筆怪資料', '有幾筆量測明顯跑掉。用「和預測差太多就丟掉」的門檻擋下來；門檻太小連好的也丟。', u => {
  const gate = u.range('門檻', .5, 10, .1, 3, ' σ'), use = u.check('啟用檢查', true), g = u.cv(310);
  u.draw(() => { const R = rng(21); let x = 0, P = 1, k = 0, e = 0, good = 0; const pts = seq(121, i => { const tr = 2 * sin(i * .05), bad = i % 17 === 9, z = tr + .3 * R.n() + (bad ? (i % 2 ? 5 : -5) : 0); P += .02; const S = P + .09, rej = use.v && abs(z - x) > gate.v * sqrt(S); if (!rej) { const K = P / S; x += K * (z - x); P *= 1 - K; } else { k++; if (!bad) good++; } e += (x - tr) ** 2; return [i * .1, tr, z, x, rej]; }); const p = g.plot({ ...wide(g), xr: [0, 12], yr: [-8, 8], xl: '時間 (s)', yl: '位置' }); pts.forEach(o => g.dot(p.X(o[0]), p.Y(clamp(o[2], -8, 8)), o[4] ? 5 : 3, o[4] ? C.r : '#aaa', false)); p.line(col(pts, 1), C.ink, '真實', 1.5, [5, 4]); p.line(col(pts, 3), C.b, '估計'); u.say(`紅點是被丟掉的 ${k} 筆（其中誤丟正常資料 ${good} 筆）。平均誤差 ${f2(sqrt(e / 121))}`); });
});

D('6.9', '積分飽和：到了目標還煞不住', '輸出有上限時，積分會一直累積。打開 Anti-windup，看它能不能早點收手。', u => {
  const lim = u.range('輸出上限', 1.1, 5, .1, 1.5), ki = u.range('Ki', .2, 4, .1, 2), aw = u.check('Anti-windup'), g = u.cv(410); let p = 0, key = '', r; u.onch = () => { p = 0; };
  u.loop(dt => { const k0 = lim.v + ',' + ki.v + ',' + aw.v; if (k0 !== key) { key = k0; r = sim(20, .01, [0, 0], (x, t, dt) => { const e = (t < 14 ? 1 : .3) - x[0], q = 2 * e + x[1], s = clamp(q, -lim.v, lim.v); x[1] += dt * (ki.v * e + (aw.v ? 3 * (s - q) : 0)); x[0] += dt * (s - x[0]) / 2; return [x[0], q, s, x[1]]; }); }
    p += dt * 3; if (p > 22) p = 0; const tt = min(p, 20), o = r[min(r.length - 1, round(tt / .01))], L = 110, R = g.W - 20, V = v => L + (clamp(v, -3, 6) + 3) / 9 * (R - L);
    [['算出的命令', o[2], C.o], ['實際輸出', o[3], C.b], ['積分累積', o[4], C.v]].forEach(([n, v, cl], i) => { const y = 14 + i * 26; g.txt(n, 12, y + 7, { z: 12 }); g.rect(L, y, R - L, 14, '#f2f2f2'); g.rect(min(V(0), V(v)), y, abs(V(v) - V(0)), 14, cl); }); g.ln(V(0), 8, V(0), 84, C.axis, 1); g.ln(V(lim.v), 8, V(lim.v), 84, C.r, 1.5, [4, 3]); g.ln(V(-lim.v), 8, V(-lim.v), 84, C.r, 1.5, [4, 3]); g.txt(`輸出上限 ±${f1(lim.v)}`, V(lim.v) + 4, 96, { z: 11, c: C.r });
    const A = g.plot({ ...pane(g, 0, 2, { y: 130 }), xr: [0, 20], yr: [0, 2], xl: '時間 (s)', yl: '輸出' }); A.line([[0, 1], [14, 1], [14, .3], [20, .3]], C.axis, '目標', 1.5, [4, 4]); A.line(col(r, 1), C.b, '實際'); A.vl(tt); A.pt(tt, o[1], C.b); const B = g.plot({ ...pane(g, 1, 2, { y: 130 }), xr: [0, 20], yr: [-3, 6], xl: '時間 (s)', yl: '控制' }); B.line(col(r, 2), C.o, '算出的命令', 2, [5, 4]); B.line(col(r, 3), C.b, '實際輸出'); B.vl(tt); B.pt(tt, clamp(o[2], -3, 6), C.o); u.say(`最大超調 ${f1(max(0, max(...r.map(a => a[1])) - 1) * 100)}%`); });
});
D('6.11', '數位 PD：控制週期與編碼器解析度', '電腦每隔一個控制週期才看一次、算一次。週期太長會晃，甚至失控；週期很短時，編碼器每跳一格，微分項就猛跳一下。（為了看清楚 D 項，這裡只用 P 和 D。）', u => {
  const ts = u.range('控制週期', .1, 40, .1, 1, ' ms'), qs = u.select('編碼器解析度', ['無限細', '0.001 rad', '0.01 rad'], 1), fl = u.check('D 項先濾波'), g = u.cv(320);
  u.draw(() => {
    const q = [0, .001, .01][qs.v], h = .00005, n = max(1, round(ts.v / 1000 / h)), Ts = n * h, Kp = 400, Kd = 40, N = round(1.5 / h), r = []; let th = 0, w = 0, uc = 0, yp = 0, df = 0, mx = 0, s = 0, c = 0, um = 0;
    for (let i = 0; i <= N; i++) { if (i % n === 0) { const y = q ? round(th / q) * q : th, dr = i ? -Kd * (y - yp) / Ts : 0; df = fl.v ? df + (dr - df) * Ts / (.003 + Ts) : dr; uc = Kp * (1 - y) + df; yp = y; if (i * h < .5) { s += (df + Kd * w) ** 2; c++; } } if (abs(uc) > abs(um)) um = uc; w += uc * h; th += w * h; mx = max(mx, th); if (i % 20 === 19) { r.push([i * h, th, um]); um = 0; } if (abs(th) > 50) break; }
    const A = g.plot({ ...pane(g, 0), xr: [0, 1.5], yr: [0, 1.6], xl: '時間 (s)', yl: '位置 (rad)' }); A.hl(1, '目標'); A.line(col(r, 1), C.b, '位置'); const B = g.plot({ ...pane(g, 1), xr: [0, 1.5], yr: [-300, 500], xl: '時間 (s)', yl: '命令' }); B.line(col(r, 2), C.o, '命令 u', 1.5);
    u.say(mx > 2 ? `控制週期 ${f1(ts.v)} ms 太長：系統失控。` : `超調 ${f1(max(0, mx - 1) * 100)}%。前 0.5 秒，D 項和用真正速度算的差（雜訊）約 ${f1(sqrt(s / c))}。`);
  });
});
D('6.15', '二階系統：ζ 決定晃不晃，ωn 決定快不快', '分別只調一個，看哪個改變形狀、哪個只改變時間快慢。', u => {
  const z = u.range('阻尼比 ζ', .05, 2, .01, .5), w = u.range('自然頻率 ωn', .5, 6, .1, 2), g = u.cv(300);
  u.draw(() => { const r = sim(10, .005, [0, 0], (x, t, dt) => { x[1] += dt * (w.v ** 2 * (1 - x[0]) - 2 * z.v * w.v * x[1]); x[0] += dt * x[1]; return x[0]; }); const P = g.plot({ ...wide(g), xr: [0, 10], yr: [0, 2], xl: '時間 (s)', yl: '輸出' }); P.hl(1.02); P.hl(.98); P.line(r, C.b, '步階響應'); let k = r.length - 1; while (k > 0 && abs(r[k][1] - 1) < .02) k--; const tb = z.v < 1 ? exp(-PI * z.v / sqrt(1 - z.v ** 2)) * 100 : 0; u.say(`理論超調 ${f1(tb)}%，模擬超調 ${f1(max(0, max(...r.map(a => a[1])) - 1) * 100)}%，` + (k >= r.length - 1 ? '10 秒內還沒停到 ±2%' : `進入 ±2% 要 ${f2(r[k][0])} s`)); });
});
D('6.20', 'Bode 圖與裕度：離失控還有多遠', '系統是 K / [s(s+1)(0.2s+1)]，再加時間延遲。相位裕度變成 0 的那一刻，步階響應也開始不收斂。', u => {
  const K = u.range('增益 K', .1, 12, .1, 1), td = u.range('延遲', 0, .5, .01, 0, ' s'), g = u.cv(430);
  u.draw(() => {
    const G0 = w => { const s = [0, w], d = cmul(cmul(s, [1, w]), [1, .2 * w]); return cdiv(cx(K.v), d); }, mg = w => 20 * log10(cabs(G0(w))), ph = w => (-90 - Math.atan(w) * 180 / PI - Math.atan(.2 * w) * 180 / PI - w * td.v * 180 / PI);
    const bis = f => { let a = .001, b = 1000; for (let i = 0; i < 80; i++) { const m = sqrt(a * b); if (f(m) > 0) a = m; else b = m; } return a; }, wc = bis(mg), wp = bis(w => ph(w) + 180), pm = 180 + ph(wc), gm = -mg(wp);
    const p = { x: 46, w: g.W * .5 - 60 }, A = g.plot({ ...p, y: 30, h: 150, xr: [.05, 50], log: 1, yr: [-60, 40], yl: '增益 (dB)' }); A.fn(mg, C.b, 'K 的增益'); A.hl(0); A.vl(wc); const B = g.plot({ ...p, y: 235, h: 150, xr: [.05, 50], log: 1, yr: [-360, -60], xl: '頻率 (rad/s)', yl: '相位 (°)' }); B.fn(ph, C.o, '相位'); B.hl(-180); B.vl(wc, '穿越頻率');
    const dl = Array(round(td.v / .002) + 1).fill(0); const r = sim(15, .002, [0, 0, 0], (x, t, dt) => { dl.push(K.v * (1 - x[0])); const q = dl.shift(); x[2] += dt * 5 * (q - x[2]); x[1] += dt * (x[2] - x[1]); x[0] += dt * x[1]; return x[0]; }).filter((_, i) => i % 5 === 0); const D0 = g.plot({ x: g.W * .5 + 46, w: g.W * .5 - 60, y: 30, h: 355, xr: [0, 15], yr: [-1, 3], xl: '時間 (s)', yl: '步階響應' }); D0.hl(1); D0.line(r, C.b, '輸出');
    u.say(`相位裕度 ${f1(pm)}°，增益裕度 ${f1(gm)} dB：` + (pm <= 0 || gm <= 0 ? '不穩定' : pm < 30 ? '勉強穩定，很會晃' : '穩定'));
  });
});
D('6.22', '根軌跡：增益變大，極點往哪跑', '開迴路極點在 0、−1、−5。慢慢加大 K，兩個極點會先靠近、再分開成一對，最後跑進右半邊。', u => {
  const K = u.range('K', 0, 60, .5, 2), g = u.cv(340);
  const roots = k => { let z = [[.4, .9], [-.65, .72], [-5, .1]]; const c = [1, 6, 5, k]; for (let n = 0; n < 200; n++) z = z.map((a, i) => { let d = cx(1); z.forEach((b, j) => { if (j !== i) d = cmul(d, [a[0] - b[0], a[1] - b[1]]); }); if (cabs(d) < 1e-9) d = [1e-9, 0]; const q = cdiv(poly(c, a), d); return [a[0] - q[0], a[1] - q[1]]; }); return z; };
  const trail = seq(301, i => roots(i * .2)).flat();
  u.draw(() => { const A = g.plot({ ...pane(g, 0), xr: [-8, 2], yr: [-5, 5], xl: '實部', yl: '虛部' }); g.rect(A.X(0), A.y, A.x + A.w - A.X(0), A.h, 'rgba(208,59,59,.08)'); A.clip(() => trail.forEach(z => g.dot(A.X(z[0]), A.Y(z[1]), 1.3, C.axis, false))); const z = roots(K.v); A.clip(() => z.forEach(q => g.dot(A.X(q[0]), A.Y(q[1]), 6, C.b))); const r = sim(15, .005, [0, 0, 0], (x, t, dt) => { const a = K.v * (1 - x[0]) - 5 * x[1] - 6 * x[2]; x[2] += a * dt; x[1] += x[2] * dt; x[0] += x[1] * dt; return x[0]; }); const B = g.plot({ ...pane(g, 1), xr: [0, 15], yr: [-1, 3], xl: '時間 (s)', yl: '步階響應' }); B.hl(1); B.line(r, C.b, '輸出'); u.say(`最右邊的極點實部 ${f2(max(...z.map(q => q[0])))}。K 超過 30 就會不穩定。`); });
});
D('6.30', 'LQR：用權重表達「你比較在乎什麼」', 'Q 大：想快點到位，不在乎用力。R 大：想省力，慢一點沒關係。增益是解 Riccati 方程算出來的。', u => {
  const q = u.range('位置權重 Q', -1, 3, .1, 1), r = u.range('控制權重 R', -2, 2, .1, 0), g = u.cv(310);
  u.draw(() => { const Q = 10 ** q.v, R = 10 ** r.v, k1 = sqrt(Q / R), k2 = sqrt(2 * k1 + .1 / R); let c1 = 0, c2 = 0; const s = sim(8, .001, [1, 0], (x, t, dt) => { const a = -k1 * x[0] - k2 * x[1]; x[1] += a * dt; x[0] += x[1] * dt; c1 += x[0] ** 2 * dt; c2 += a * a * dt; return [x[0], a]; }).filter((_, i) => i % 10 === 0); const A = g.plot({ ...pane(g, 0), xr: [0, 8], yr: [-.3, 1.1], xl: '時間 (s)', yl: '位置誤差' }); A.line(col(s, 1), C.b, '誤差'); const m = max(1, k1) * 1.1, B = g.plot({ ...pane(g, 1), xr: [0, 8], yr: [-m, m * .5], xl: '時間 (s)', yl: '控制力' }); B.line(col(s, 2), C.o, 'u'); u.say(`u = −${f2(k1)}·位置 − ${f2(k2)}·速度；誤差累積 ${f2(c1)}，用力累積 ${f2(c2)}`); });
});
D('6.38', '滑模控制：先衝到線上，再沿線滑回原點', '左圖橫軸是誤差、縱軸是誤差速度。邊界層太小，控制會高速來回切換（抖振）。', u => {
  const l = u.range('滑動面斜率 λ', .5, 4, .1, 1.5), k = u.range('切換強度', 1, 10, .5, 5), ph = u.range('邊界層', 0, 1, .02, 0), d = u.range('未知干擾', 0, 4, .1, 1), g = u.cv(330);
  u.draw(() => { const r = sim(6, .004, [1.5, 0], (x, t, dt) => { const s = x[1] + l.v * x[0], sw = ph.v > 0 ? clamp(s / ph.v, -1, 1) : sign(s), a = -l.v * x[1] - k.v * sw; x[1] += (a + d.v * sin(3 * t)) * dt; x[0] += x[1] * dt; return [x[0], x[1], a]; }); const A = g.plot({ ...pane(g, 0), xr: [-1, 2], yr: [-3, 2], xl: '誤差', yl: '誤差速度' }); A.fn(x => -l.v * x, C.o, '滑動面', 1.5, [5, 4]); A.clip(() => g.path(r.map(a => [A.X(a[1]), A.Y(a[2])]), C.b, 2)); const B = g.plot({ ...pane(g, 1), xr: [0, 6], yr: [-14, 14], xl: '時間 (s)', yl: '控制' }); B.line(col(r, 3), C.b, 'u', 1); u.say(`最後 1 秒最大誤差 ${max(...r.slice(-250).map(a => abs(a[1]))).toFixed(4)}` + (d.v * 1 > k.v ? '；切換強度小於干擾，壓不住' : '')); });
});
D('6.50', 'MPC：先看未來，再決定現在', '車子要停在 0，並盡量不超過速度上限（這裡是軟限制，會有一點點超出）。煞車力很小時，預測步數太少會太晚才煞車。', u => {
  const N = u.range('預測步數', 2, 30, 1, 15), um = u.range('加速度上限', .5, 4, .1, .5), vm = u.range('速度上限', .5, 4, .1, 2), g = u.cv(330), dt = .2; let x, log, plan; const rs = () => { x = [5, 0]; log = [[0, 5, 0, 0]]; plan = []; go(); };
  // 以投影梯度法解有限步的最佳控制，速度限制用懲罰
  const solve = s => { let U = Array(N.v).fill(0), M = U.slice(), m = 1; const cost = new Array(N.v), step = .9 / (N.v ** 3 * dt ** 4 * .34 + N.v ** 2 * dt ** 2 * 40 + .4); for (let it = 0; it < 900; it++) { let p = s[0], v = s[1]; const g0 = []; for (let k = 0; k < N.v; k++) { p += v * dt + .5 * M[k] * dt * dt; v += M[k] * dt; g0.push([2 * p * 1, .4 * v + 40 * max(0, abs(v) - vm.v) * sign(v)]); } let lp = 0, lv = 0; for (let k = N.v - 1; k >= 0; k--) { lv = lv + g0[k][1]; lp = lp + g0[k][0]; cost[k] = lp * .5 * dt * dt + lv * dt + .02 * M[k]; lv = lv + lp * dt; } const nU = M.map((a, k) => clamp(a - step * cost[k], -um.v, um.v)), nm = (1 + sqrt(1 + 4 * m * m)) / 2; M = nU.map((a, k) => a + (m - 1) / nm * (a - U[k])); U = nU; m = nm; } return U; };
  const go = () => { for (let i = 0; i < 50; i++) { const U = solve(x); if (i === 6) { let p = x[0], v = x[1]; plan = [[i * dt, p]]; U.forEach((a, k) => { p += v * dt + .5 * a * dt * dt; v += a * dt; plan.push([(i + k + 1) * dt, p]); }); } x = [x[0] + x[1] * dt + .5 * U[0] * dt * dt, x[1] + U[0] * dt]; log.push([(i + 1) * dt, x[0], x[1], U[0]]); } };
  u.onch = rs; rs();
  u.draw(() => { const A = g.plot({ ...pane(g, 0), xr: [0, 10], yr: [-3, 6], xl: '時間 (s)', yl: '位置' }); A.hl(0, '停車點'); A.line(col(log, 1), C.b, '實際'); A.line(plan, C.o, '1.2 秒時的預測', 2, [5, 4]); const B = g.plot({ ...pane(g, 1), xr: [0, 10], yr: [-4, 4], xl: '時間 (s)', yl: '速度/加速度' }); B.hl(-vm.v, '速度上限'); B.line(col(log, 2), C.b, '速度'); B.line(col(log, 3), C.o, '加速度', 1.5); u.say(`10 秒時離停車點 ${f2(abs(log.at(-1)[1]))} m，衝過頭 ${f2(max(0, -min(...log.map(a => a[1]))))} m，最高速度 ${f2(max(...log.map(a => abs(a[2]))))}`); });
});
D('6.60', '控制屏障函數：到邊界前自動收手', '拖動橘點當目標，機器人直直衝過去。打開安全濾波後，它只在快撞上時才改變方向。', u => {
  const on = u.check('安全濾波', true), al = u.range('α（多晚才介入）', .2, 8, .1, 2), g = u.cv(340); let x = [-3, .2], T = [3, 0], tr = []; const k = 48, sx = v => g.W / 2 + v * k, sy = v => 170 - v * k; u.drag((a, b) => { T = [(a - g.W / 2) / k, (170 - b) / k]; }, true); u.btn('回到起點', () => { x = [-3, .2]; tr = []; });
  u.loop(dt => { const d = [T[0] - x[0], T[1] - x[1]], n = hypot(...d), sp = min(1.5, 1.5 * n), un = n > .01 ? d.map(v => v / n * sp) : [0, 0]; let uu = un.slice(); const h = x[0] ** 2 + x[1] ** 2 - 1, a = [2 * x[0], 2 * x[1]], v = a[0] * un[0] + a[1] * un[1] + al.v * h; let act = false; if (on.v && v < 0) { const q = a[0] ** 2 + a[1] ** 2; uu = un.map((z, i) => z - v / q * a[i]); act = true; } x = x.map((z, i) => z + uu[i] * dt); tr.push(x.slice()); if (tr.length > 800) tr.shift(); g.circ(sx(0), sy(0), k, C.r, 2, 'rgba(208,59,59,.12)'); g.txt('禁區', sx(0), sy(0), { a: 'center' }); g.path(tr.map(p => [sx(p[0]), sy(p[1])]), C.pale, 3); g.circ(sx(T[0]), sy(T[1]), 10, C.o, 3); g.arrow(sx(x[0]), sy(x[1]), sx(x[0] + un[0] * .6), sy(x[1] + un[1] * .6), C.axis); g.arrow(sx(x[0]), sy(x[1]), sx(x[0] + uu[0] * .6), sy(x[1] + uu[1] * .6), C.b); g.dot(sx(x[0]), sy(x[1]), 8, C.b); u.say(`h = ${f2(h)}${h < -.01 ? '：已進入禁區！' : act ? '：濾波器正在修改命令（灰箭頭→藍箭頭）' : ''}`); });
});

D('7.10', '梯形速度：加速、等速、煞車', '距離太短時還沒到最高速就得煞車，梯形會變成三角形。', u => {
  const L = u.range('距離', .5, 10, .1, 6, ' m'), V = u.range('最高速度', .5, 4, .1, 2, ' m/s'), A0 = u.range('加速度', .5, 6, .1, 2, ' m/s²'), g = u.cv(380); let p = 0; u.onch = () => { p = 0; };
  u.loop(dt => { const v = min(V.v, sqrt(L.v * A0.v)), ta = v / A0.v, T = L.v / v + ta, f = t => t < 0 || t > T ? 0 : t < ta ? A0.v * t : t < T - ta ? v : A0.v * (T - t), s = t => t < ta ? A0.v * t * t / 2 : t < T - ta ? v * (t - ta / 2) : t < T ? L.v - A0.v * (T - t) ** 2 / 2 : L.v, e = T * 1.1; p += dt; if (p > T + 1) p = 0; const tt = min(p, T), k = (g.W - 70) / 10.5, X = x => 40 + x * k, cp = X(s(tt));
    g.ln(X(0), 74, X(10.5), 74, C.axis, 2); for (let i = 0; i <= 10; i += 2) g.txt(i + ' m', X(i), 88, { a: 'center', z: 11, c: C.mute }); g.ln(X(L.v), 18, X(L.v), 74, C.g, 2); g.path([[X(L.v), 18], [X(L.v) + 16, 24], [X(L.v), 30]], null, 0, null, C.g, true); g.rect(cp - 36, 46, 36, 20, C.b); g.dot(cp - 28, 70, 4, C.ink, false); g.dot(cp - 8, 70, 4, C.ink, false); g.txt(f2(f(tt)) + ' m/s', cp - 18, 36, { a: 'center', z: 12 });
    const A = g.plot({ ...pane(g, 0, 2, { y: 120 }), xr: [0, e], yr: [0, 4.2], xl: '時間 (s)', yl: '速度' }); A.hl(V.v, '上限'); A.fn(f, C.b, '速度'); A.vl(tt); A.pt(tt, f(tt), C.b); const B = g.plot({ ...pane(g, 1, 2, { y: 120 }), xr: [0, e], yr: [0, 10.5], xl: '時間 (s)', yl: '位置' }); B.fn(s, C.o, '位置'); B.vl(tt); B.pt(tt, s(tt), C.o); u.say(`總時間 ${f2(T)} s，${v < V.v - 1e-9 ? '三角形：最高只到 ' + f2(v) + ' m/s' : '梯形：等速 ' + f2(T - 2 * ta) + ' s'}`); });
});
D('7.12', 'S 曲線：讓加速度慢慢變，比較不會震', '右圖是末端裝了一支軟桿的晃動。加加速度（Jerk）上限越小，越平順但越慢。', u => {
  const J = u.range('Jerk 上限', 4, 200, 1, 40, ' m/s³'), g = u.cv(430); let p = 0, key, r; u.onch = () => { p = 0; };
  u.loop(dt => { const am = 4, vm = 2, ta = vm / am, tj = min(am / J.v, 2), Lc = 2, e = 4; if (J.v !== key) { key = J.v; const f = t => t < 0 ? 0 : t < ta ? am : t < Lc / vm ? 0 : t < Lc / vm + ta ? -am : 0, n = max(1, round(tj / .002)), q = []; let sm = 0; r = sim(e, .002, [0, 0, 0, 0], (x, t, dt) => { const a = f(t); q.push(a); sm += a; if (q.length > n) sm -= q.shift(); const s = sm / n; x[1] += dt * (-s - 900 * x[0] - 1.2 * x[1]); x[0] += dt * x[1]; x[3] += s * dt; x[2] += x[3] * dt; return [s, x[0] * 1000, x[2]]; }); }
    p += dt; if (p > e + .8) p = 0; const tt = min(p, e), o = r[min(r.length - 1, round(tt / .002))], X = x => 60 + x * (g.W - 120) / Lc, cp = X(o[3]), dx = o[2] * 4;
    g.ln(X(0) - 30, 102, X(Lc) + 30, 102, C.axis, 2); g.txt('起點', X(0), 116, { a: 'center', z: 11, c: C.mute }); g.txt('終點', X(Lc), 116, { a: 'center', z: 11, c: C.mute }); g.path(seq(11, i => [cp + dx * (i / 10) ** 2, 76 - 60 * i / 10]), C.ink, 3); g.dot(cp + dx, 16, 6, C.o); g.rect(cp - 24, 76, 48, 20, C.b); g.dot(cp - 14, 98, 4, C.ink, false); g.dot(cp + 14, 98, 4, C.ink, false);
    const A = g.plot({ ...pane(g, 0, 2, { y: 150 }), xr: [0, e], yr: [-5, 5], xl: '時間 (s)', yl: '加速度' }); A.line(col(r, 1), C.b, '加速度'); A.vl(tt); A.pt(tt, o[1], C.b); const B = g.plot({ ...pane(g, 1, 2, { y: 150 }), xr: [0, e], yr: [-10, 10], xl: '時間 (s)', yl: '軟桿彎曲 (mm)' }); B.line(col(r, 2), C.o, '晃動', 1.5); B.vl(tt); B.pt(tt, o[2], C.o); const T = Lc / vm + ta + tj; u.say(`動作時間 ${f2(T)} s，停下後最大晃動 ${f2(max(...r.filter(a => a[0] > T).map(a => abs(a[2]))))} mm（加速度緩衝 ${round(tj * 1000)} ms）`); });
});
D('7.15', '三次與五次多項式差在哪', '都能從 0 走到 1 且頭尾停住。三次在起點和終點的加速度會突然跳動，五次從 0 開始。', u => {
  const T = u.range('時間', .5, 3, .1, 1.5, ' s'), g = u.cv(320);
  u.draw(() => { const t = T.v, A = g.plot({ ...pane(g, 0), xr: [0, t], yr: [0, 2.1 / t], xl: '時間 (s)', yl: '速度' }); A.fn(x => { const s = x / t; return 6 * s * (1 - s) / t; }, C.o, '三次'); A.fn(x => { const s = x / t; return 30 * s * s * (1 - s) ** 2 / t; }, C.b, '五次'); const m = 7 / t / t, B = g.plot({ ...pane(g, 1), xr: [0, t], yr: [-m, m], xl: '時間 (s)', yl: '加速度' }); B.fn(x => (6 - 12 * x / t) / t / t, C.o, '三次'); B.fn(x => { const s = x / t; return (60 * s - 180 * s * s + 120 * s ** 3) / t / t; }, C.b, '五次'); u.say(`最大加速度：三次 ${f2(6 / t / t)}，五次 ${f2(5.7735 / t / t)}。三次一開始就跳到 ${f2(6 / t / t)}。`); });
});
D('7.21', 'Bézier 曲線：拖動控制點', '曲線通過頭尾兩點，中間兩點只是「拉」它。灰線示範曲線上一點如何一層一層內插出來。', u => {
  const t = u.range('t', 0, 1, .01, .4), g = u.cv(340); let P = [[.08, .8], [.25, .12], [.7, .1], [.92, .75]], k = -1; u.drag((x, y, e) => { x /= g.W; y /= g.H; if (e === 'down') { k = 0; P.forEach((p, i) => { if (hypot((p[0] - x) * g.W, (p[1] - y) * g.H) < hypot((P[k][0] - x) * g.W, (P[k][1] - y) * g.H)) k = i; }); } P[k] = [clamp(x, .02, .98), clamp(y, .04, .96)]; u.change(); }, true);
  u.draw(() => { const S = P.map(p => [p[0] * g.W, p[1] * g.H]), mid = (a, q) => a.slice(1).map((b, i) => [lerp(a[i][0], b[0], q), lerp(a[i][1], b[1], q)]); g.path(S, C.axis, 1, [4, 4]); g.path(seq(101, i => mid(mid(mid(S, i / 100), i / 100), i / 100)[0]), C.b, 3); const a = mid(S, t.v), b = mid(a, t.v), c = mid(b, t.v); g.path(a, '#bbb', 1.5); g.path(b, C.g, 1.5); S.forEach((p, i) => g.dot(p[0], p[1], 8, i % 3 ? C.axis : C.ink)); g.dot(...c[0], 8, C.o); u.say('橘點是 t 時刻的位置。'); });
});
D('7.34', 'A* 與 Dijkstra：有方向感就少走冤枉路', '點或拖格子畫牆。兩種方法找到一樣短的路，但 A* 會先往目標方向找，展開的格子較少。', u => {
  const m = u.select('方法', ['A*', 'Dijkstra'], 0), g = u.cv(340), nx = 24, ny = 14; let wall = new Set(); for (let y = 2; y < 12; y++) wall.add(11 * 100 + y); for (let x = 5; x < 11; x++) wall.add(x * 100 + 11); const S = [2, 7], T = [21, 7]; let put = true; u.btn('清空牆', () => wall.clear()); const z = () => min((g.W - 10) / nx, 24); u.drag((px, py, e) => { const x = floor((px - 5) / z()), y = floor(py / z()); if (x < 0 || y < 0 || x >= nx || y >= ny || (x === S[0] && y === S[1]) || (x === T[0] && y === T[1])) return; const k = x * 100 + y; if (e === 'down') put = !wall.has(k); put ? wall.add(k) : wall.delete(k); u.change(); }, true);
  const run = as => { const h = (x, y) => as ? abs(x - T[0]) + abs(y - T[1]) : 0, G0 = new Map([[S[0] * 100 + S[1], 0]]), from = new Map(), op = [[h(...S), 0, S[0], S[1]]], cl = new Set(); while (op.length) { let b = 0; for (let i = 1; i < op.length; i++) if (op[i][0] < op[b][0] || (op[i][0] === op[b][0] && op[i][1] > op[b][1])) b = i; const [, c, x, y] = op.splice(b, 1)[0], k = x * 100 + y; if (cl.has(k)) continue; cl.add(k); if (x === T[0] && y === T[1]) { const p = [k]; while (from.has(p[0])) p.unshift(from.get(p[0])); return { cl, p }; } for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, d = y + dy, q = a * 100 + d; if (a < 0 || d < 0 || a >= nx || d >= ny || wall.has(q)) continue; if (c + 1 < (G0.get(q) ?? 1e9)) { G0.set(q, c + 1); from.set(q, k); op.push([c + 1 + h(a, d), c + 1, a, d]); } } } return { cl, p: null }; };
  u.draw(() => { const r = [run(true), run(false)], q = r[m.v], s = z(); for (let x = 0; x < nx; x++)for (let y = 0; y < ny; y++) { const k = x * 100 + y; g.rect(5 + x * s, y * s, s - 2, s - 2, wall.has(k) ? '#444' : q.cl.has(k) ? '#b6d5f8' : '#f2f2f2'); } if (q.p) g.path(q.p.map(k => [5 + (floor(k / 100) + .5) * s - 1, (k % 100 + .5) * s - 1]), C.o, 4); for (const [p, n, c] of [[S, '起', C.g], [T, '終', C.r]]) { g.rect(5 + p[0] * s, p[1] * s, s - 2, s - 2, c); g.txt(n, 5 + (p[0] + .5) * s - 1, (p[1] + .5) * s, { a: 'center', z: 12, c: '#fff' }); } u.say(`展開格子：A* ${r[0].cl.size}，Dijkstra ${r[1].cl.size}。` + (q.p ? `路長 ${q.p.length - 1} 格` : '沒有路可走')); });
});
// 7.37：往左平移 1 m、車頭方向不變；三種機器人各自怎麼走
const NH_D = 1, NH_CAR = { L: .5, dm: 35 * PI / 180 };
function nhPlan(kind) {
  if (kind === 0) return [{ v: 0, vy: .5, w: 0, T: 2 }];
  if (kind === 1) return [{ v: 0, vy: 0, w: 1, T: PI / 2 }, { v: .5, vy: 0, w: 0, T: 2 }, { v: 0, vy: 0, w: -1, T: PI / 2 }];
  const R = NH_CAR.L / Math.tan(NH_CAR.dm), th = Math.acos(1 - NH_D / (2 * R)), w = .5 / R;
  return [{ v: .5, vy: 0, w, T: th / w }, { v: .5, vy: 0, w: -w, T: th / w }, { v: -.5, vy: 0, w: 0, T: 2 * R * sin(th) / .5 }];
}
const nhSim = kind => {
  const P = nhPlan(kind), out = [[0, 0, 0]]; let x = 0, y = 0, a = 0, len = 0, side = 0, sw = 0, rot = 0, last = 0; const dt = .005;
  for (const s of P) {
    if (s.v && last && sign(s.v) !== last) sw++; if (s.v) last = sign(s.v); if (!s.v && !s.vy && s.w) rot++;
    const n = round(s.T / dt);
    for (let i = 0; i < n; i++) { const h = s.T / n; x += (s.v * cos(a) - s.vy * sin(a)) * h; y += (s.v * sin(a) + s.vy * cos(a)) * h; a += s.w * h; len += hypot(s.v, s.vy) * h; side = max(side, abs(s.vy)); if (i % 4 === 3) out.push([x, y, a]); }
  }
  out.push([x, y, a]);
  return { out, len, side, sw, rot, err: hypot(x, y - NH_D) };
};
D('7.37', '非完整約束：往旁邊移 1 公尺要怎麼走', '三種機器人都要往左平移 1 公尺，車頭方向不變。差速輪和汽車的輪子不能側滑，機身永遠只能沿著車頭方向前進或後退，所以要繞路。', u => {
  const m = u.select('機器人', ['全向輪平台', '差速輪機器人', '汽車（Ackermann）'], 1), g = u.cv(310); let t = 0, S = null, key = -1;
  u.onch = () => { t = 0; };
  u.btn('重播', () => { t = 0; });
  u.loop(dt => {
    if (key !== m.v) { key = m.v; S = nhSim(m.v); t = 0; }
    t += dt * 60; const N = S.out.length, i = min(N - 1, floor(t)); if (t > N + 90) t = 0;
    const k = min((g.W - 30) / 3.9, 260 / 2), ox = (g.W - 3.9 * k) / 2 + 1.65 * k, oy = 32 + 1.6 * k, X = x => ox + x * k, Y = y => oy - y * k;
    for (let gx = -.5; gx <= 2.01; gx += .5) g.ln(X(gx), Y(-.4), X(gx), Y(1.6), C.grid, 1);
    for (let gy = -.5; gy <= 1.51; gy += .5) g.ln(X(-.65), Y(gy), X(2.15), Y(gy), C.grid, 1);
    const car = m.v === 2, bl = car ? .7 : .34, bw = car ? .32 : .28;
    const body = (p, col, w, dash, fill) => { const [x, y, a] = p, c = cos(a), s = sin(a), pts = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]].map(([u1, v1]) => { const px = (car ? .25 : 0) + u1 * bl, py = v1 * bw; return [X(x + px * c - py * s), Y(y + px * s + py * c)]; }); g.path(pts, col, w, dash, fill, true); };
    const wheels = p => { const [x, y, a] = p, c = cos(a), s = sin(a), W = car ? [[0, .19], [0, -.19], [.5, .19], [.5, -.19]] : [[0, .17], [0, -.17]]; W.forEach(([u1, v1]) => { const px = x + u1 * c - v1 * s, py = y + u1 * s + v1 * c; g.ln(X(px - .07 * c), Y(py - .07 * s), X(px + .07 * c), Y(py + .07 * s), C.ink, 5); }); };
    body([0, 0, 0], C.mute, 1.5, [4, 4]); body([0, NH_D, 0], C.g, 2, [6, 4]); g.txt('起點', X(-.3), Y(0) + 4, { a: 'right', z: 12, c: C.mute }); g.txt('目標', X(-.3), Y(NH_D) - 6, { a: 'right', z: 12, c: C.g }); g.txt('往左 1 m', X(-.3), Y(NH_D) + 10, { a: 'right', z: 12, c: C.g });
    g.path(S.out.slice(0, i + 1).map(p => [X(p[0]), Y(p[1])]), C.b, 2.5);
    const p = S.out[i]; body(p, C.b, 2, null, 'rgba(47,111,214,.15)'); if (m.v) wheels(p);
    g.arrow(X(p[0]), Y(p[1]), X(p[0] + .3 * cos(p[2])), Y(p[1] + .3 * sin(p[2])), C.o, 2.5);
    const sx = X(-1.25), sy = Y(.25); g.arrow(sx, sy, sx, sy - .5 * k, m.v ? C.r : C.g, 2.5); if (m.v) { g.ln(sx - 9, sy - .25 * k - 9, sx + 9, sy - .25 * k + 9, C.r, 3); g.ln(sx - 9, sy - .25 * k + 9, sx + 9, sy - .25 * k - 9, C.r, 3); }
    g.txt('直接往旁邊', sx, sy + 18, { a: 'center', z: 12, c: m.v ? C.r : C.g }); g.txt(m.v ? '輪子要側滑，做不到' : '做得到', sx, sy + 34, { a: 'center', z: 12, c: m.v ? C.r : C.g });
    u.say(`走了 ${f2(S.len)} m，前進／倒車切換 ${S.sw} 次，原地轉向 ${S.rot} 次；機身側向速度最大 ${f2(S.side)} m/s；終點誤差 ${f1(S.err * 100)} cm`);
  });
});
D('7.42', 'RRT：隨機長出一棵樹找路', '每次隨機挑一點，從最近的樹枝往那裡長一小步。RRT* 還會回頭改接更短的路。', u => {
  const star = u.check('RRT*（會改善路徑）'), st = u.range('每步長度', 8, 40, 1, 20), g = u.cv(340), O = [[.35, .3, .11], [.5, .75, .13], [.65, .35, .12], [.22, .72, .07]]; let T, R, best, seed = 1; const rs = () => { R = rng(seed++); T = [{ x: g.W * .06, y: 170, p: -1, c: 0 }]; best = -1; }; u.btn('重新開始', rs); u.onch = () => { seed = max(1, seed - 1); rs(); };
  const bad = (x, y) => x < 3 || y < 3 || x > g.W - 3 || y > 337 || O.some(o => hypot(x - o[0] * g.W, y - o[1] * 340) < o[2] * 340 + 4), hit = (a, b) => { for (let i = 1; i <= 8; i++) if (bad(lerp(a.x, b.x, i / 8), lerp(a.y, b.y, i / 8))) return true; return false; }; rs();
  u.loop(() => {
    const goal = { x: g.W * .94, y: 170 }; for (let n = 0; n < 12 && T.length < (star.v ? 1400 : 900) && (star.v || best < 0); n++) { const q = R() < .06 ? goal : { x: R() * g.W, y: R() * 340 }; let i = 0, b = 1e9; T.forEach((t, j) => { const d = hypot(t.x - q.x, t.y - q.y); if (d < b) { b = d; i = j; } }); if (b < 1) continue; const s = min(st.v, b), nd = { x: T[i].x + (q.x - T[i].x) / b * s, y: T[i].y + (q.y - T[i].y) / b * s, p: i, c: T[i].c + s }; if (hit(T[i], nd)) continue; const near = star.v ? T.map((t, j) => j).filter(j => hypot(T[j].x - nd.x, T[j].y - nd.y) < 55) : []; for (const j of near) { const c = T[j].c + hypot(T[j].x - nd.x, T[j].y - nd.y); if (c < nd.c && !hit(T[j], nd)) { nd.c = c; nd.p = j; } } T.push(nd); const id = T.length - 1; for (const j of near) { const c = nd.c + hypot(T[j].x - nd.x, T[j].y - nd.y); if (c < T[j].c - 1e-6 && !hit(nd, T[j])) { const dc = T[j].c - c; T[j].p = id; const q2 = [j]; while (q2.length) { const a = q2.pop(); T[a].c -= dc; T.forEach((t, m) => { if (t.p === a) q2.push(m); }); } } } const gd = j => hypot(T[j].x - goal.x, T[j].y - goal.y); if (gd(id) < st.v && (best < 0 || nd.c + gd(id) < T[best].c + gd(best))) best = id; }
    O.forEach(o => g.circ(o[0] * g.W, o[1] * 340, o[2] * 340, null, 0, '#ccc')); T.forEach(t => t.p >= 0 && g.ln(t.x, t.y, T[t.p].x, T[t.p].y, C.pale, 1)); let L = 0; if (best >= 0) { const p = [[goal.x, goal.y]]; let j = best; while (j >= 0) { p.push([T[j].x, T[j].y]); j = T[j].p; } g.path(p, C.o, 4); L = T[best].c + hypot(T[best].x - goal.x, T[best].y - goal.y); } g.dot(g.W * .06, 170, 8, C.g); g.dot(goal.x, goal.y, 9, C.r); u.say(`樹上有 ${T.length} 點，` + (best >= 0 ? `路長 ${round(L)}` : '還在找路'));
  });
});
D('7.45', 'Informed RRT*：只在橢圓裡找更短的路', '已經找到一條長度 c 的路之後，更短的路經過的每一點，都必須滿足「到起點 + 到終點 < c」，這些點剛好圍成一個橢圓。點一下地圖，看經過那一點最少要走多遠。', u => {
  const cb = u.range('目前最佳路徑長度', 4.2, 10, .1, 6, ' m'), g = u.cv(320), R = rng(8), pts = seq(500, () => [R() * 10, R() * 6]), S = [3, 3], T = [7, 3], d = (p, q) => hypot(p[0] - q[0], p[1] - q[1]); let pk = null, M = null;
  u.drag((x, y) => { if (M) pk = [clamp((x - M.ox) / M.k, 0, 10), clamp((y - 20) / M.k, 0, 6)]; });
  u.draw(() => {
    const k = min((g.W - 40) / 10, 46), ox = (g.W - 10 * k) / 2, X = x => ox + x * k, Y = y => 20 + y * k, c = cb.v, n = pts.filter(p => d(p, S) + d(p, T) < c).length; M = { k, ox };
    g.rect(X(0), Y(0), 10 * k, 6 * k, '#fafafa', C.axis); pts.forEach(p => g.dot(X(p[0]), Y(p[1]), 2.5, d(p, S) + d(p, T) < c ? C.b : '#ccc', false)); g.ell(X(5), Y(3), c / 2 * k, sqrt(c * c - 16) / 2 * k, 0, C.o, 2);
    g.dot(X(S[0]), Y(S[1]), 7, C.g); g.txt('起點', X(S[0]), Y(S[1]) + 16, { a: 'center', z: 12 }); g.dot(X(T[0]), Y(T[1]), 7, C.r); g.txt('終點', X(T[0]), Y(T[1]) + 16, { a: 'center', z: 12 });
    let tail = ''; if (pk) { const L = d(pk, S) + d(pk, T); g.path([[X(S[0]), Y(S[1])], [X(pk[0]), Y(pk[1])], [X(T[0]), Y(T[1])]], C.ink, 1.5, [5, 4]); g.dot(X(pk[0]), Y(pk[1]), 6, C.ink); tail = `經過你點的位置，至少要走 ${f2(L)} m，${L < c ? '有機會比目前更短。' : '不可能比目前更短，不必在那裡取樣。'}`; }
    u.say(`直線距離 4 m。橢圓裡的取樣點 ${n} / 500（約 ${round(n / 5)}%），其他點都不可能讓路變短。` + tail);
  });
});
// 7.46：同一張地圖連續做好幾次查詢，RRT 每次重長一棵樹，PRM 只建一次路網
const PR_O = [[2, 0, .6, 3.6], [4.6, 2.4, .6, 3.6], [7.2, 0, .6, 3.6]];
const PR_Q = [[[.6, .6], [9.4, .6]], [[.6, 5.4], [9.4, 5.4]], [[3.4, 1], [8.6, 5]], [[1, 3], [6.2, 1]], [[9.2, 1.2], [3.4, 5.2]], [[.8, 5], [8.6, 2]]];
const prFree = (x, y) => x > 0 && y > 0 && x < 10 && y < 6 && !PR_O.some(([a, b, w, h]) => x > a - .08 && x < a + w + .08 && y > b - .08 && y < b + h + .08);
const prEdge = (p, q) => { const n = Math.ceil(hypot(q[0] - p[0], q[1] - p[1]) / .05); for (let i = 1; i <= n; i++) if (!prFree(lerp(p[0], q[0], i / n), lerp(p[1], q[1], i / n))) return false; return true; };
const prDij = (P, adj, s, t) => { const d = P.map(() => 1e9), pv = P.map(() => -1), done = P.map(() => false); d[s] = 0; for (;;) { let u = -1; for (let i = 0; i < P.length; i++) if (!done[i] && (u < 0 || d[i] < d[u])) u = i; if (u < 0 || d[u] >= 1e9) return null; if (u === t) break; done[u] = true; for (const [v, w] of adj[u]) if (d[u] + w < d[v]) { d[v] = d[u] + w; pv[v] = u; } } const path = []; for (let u = t; u >= 0; u = pv[u]) path.unshift(P[u]); return { path, len: d[t] }; };
let PR_MAP = null;
function prRoadmap() {
  if (PR_MAP) return PR_MAP;
  const R = rng(11), P = [], N = 150, K = 8; while (P.length < N) { const p = [R() * 10, R() * 6]; if (prFree(...p)) P.push(p); }
  const adj = P.map(() => []), tried = new Set(); let checks = 0;
  P.forEach((p, i) => P.map((q, j) => [j, hypot(q[0] - p[0], q[1] - p[1])]).filter(([j]) => j !== i).sort((a, b) => a[1] - b[1]).slice(0, K).forEach(([j, d]) => { const key = min(i, j) * 1000 + max(i, j); if (tried.has(key)) return; tried.add(key); checks++; if (prEdge(p, P[j])) { adj[i].push([j, d]); adj[j].push([i, d]); } }));
  return PR_MAP = { P, adj, checks };
}
function prQuery(qi) {
  const M = prRoadmap(), [s, t] = PR_Q[qi], P = [...M.P, s, t], adj = M.adj.map(a => a.slice()); adj.push([], []); let checks = 0;
  for (const idx of [P.length - 2, P.length - 1]) { const p = P[idx]; M.P.map((q, j) => [j, hypot(q[0] - p[0], q[1] - p[1])]).sort((a, b) => a[1] - b[1]).slice(0, 8).forEach(([j, d]) => { checks++; if (prEdge(p, P[j])) { adj[idx].push([j, d]); adj[j].push([idx, d]); } }); }
  return { checks, ...(prDij(P, adj, P.length - 2, P.length - 1) || { path: null, len: 0 }) };
}
function rrtQuery(qi) {
  const [s, t] = PR_Q[qi], R = rng(100 + qi), T = [{ p: s, a: -1 }], st = .5; let checks = 0, end = -1;
  for (let it = 0; it < 6000 && end < 0; it++) {
    const q = R() < .1 ? t : [R() * 10, R() * 6]; let b = 0, bd = 1e9; T.forEach((n, i) => { const d = hypot(n.p[0] - q[0], n.p[1] - q[1]); if (d < bd) { bd = d; b = i; } }); if (bd < 1e-6) continue;
    const f = min(1, st / bd), np = [lerp(T[b].p[0], q[0], f), lerp(T[b].p[1], q[1], f)]; checks++; if (!prEdge(T[b].p, np)) continue; T.push({ p: np, a: b });
    if (hypot(np[0] - t[0], np[1] - t[1]) < st) { checks++; if (prEdge(np, t)) { T.push({ p: t, a: T.length - 1 }); end = T.length - 1; } }
  }
  const path = []; for (let i = end; i >= 0; i = T[i].a) path.unshift(T[i].p); let len = 0; for (let i = 1; i < path.length; i++) len += hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  return { T, checks, path: end < 0 ? null : path, len };
}
D('7.46', 'PRM 與 RRT：同一張地圖查好幾次', '同一張地圖連續做 6 次不同起終點的查詢。RRT 每次都從頭長一棵樹；PRM 第一次先花工夫建路網，之後每次只要把起點和終點接上路網，再在網上找路。下面的圖是累計的碰撞檢查次數，規劃時最花時間的就是這一步。', u => {
  const g = u.cv(450); let j = 0, n = 0; const A = [], B = [];
  const get = i => { if (!A[i]) { A[i] = rrtQuery(i); B[i] = prQuery(i); } return [A[i], B[i]]; };
  u.btn('下一個查詢', () => { j = (j + 1) % PR_Q.length; n = 0; });
  u.btn('從第 1 次重來', () => { j = 0; n = 0; });
  u.loop(() => {
    const M = prRoadmap(), [a, b] = get(j); n = min(a.T.length, n + 3);
    const gap = 14, mw = (g.W - 3 * gap) / 2, k = mw / 10, mh = 6 * k, top = 26;
    const map = (ox, title, draw) => { const X = x => ox + x * k, Y = y => top + (6 - y) * k; g.rect(ox, top, mw, mh, '#fafafa', C.axis); PR_O.forEach(([x, y, w, h]) => g.rect(X(x), Y(y + h), w * k, h * k, '#ccc')); g.txt(title, ox, top - 9, { z: 13, b: true }); draw(X, Y); const [s, t] = PR_Q[j]; g.dot(X(s[0]), Y(s[1]), 6, C.g); g.dot(X(t[0]), Y(t[1]), 6, C.r); };
    map(gap, 'RRT：每次重長一棵樹', (X, Y) => { a.T.slice(1, n).forEach(t => g.ln(X(t.p[0]), Y(t.p[1]), X(a.T[t.a].p[0]), Y(a.T[t.a].p[1]), C.pale, 1.2)); if (n >= a.T.length && a.path) g.path(a.path.map(p => [X(p[0]), Y(p[1])]), C.o, 3); });
    map(2 * gap + mw, 'PRM：路網只建一次', (X, Y) => { M.adj.forEach((e, i) => e.forEach(([v]) => v > i && g.ln(X(M.P[i][0]), Y(M.P[i][1]), X(M.P[v][0]), Y(M.P[v][1]), '#d6d6d6', 1))); M.P.forEach(p => g.dot(X(p[0]), Y(p[1]), 1.8, C.axis, false)); if (b.path) g.path(b.path.map(p => [X(p[0]), Y(p[1])]), C.o, 3); });
    let cr = 0, cp = M.checks; const lr = [[0, 0]], lp = [[0, M.checks]];
    for (let i = 0; i <= j; i++) { const [x, y] = get(i); cr += x.checks; cp += y.checks; lr.push([i + 1, cr]); lp.push([i + 1, cp]); }
    const P = g.plot({ x: 60, y: top + mh + 42, w: g.W - 80, h: g.H - top - mh - 42 - 40, xr: [0, PR_Q.length], xs: 1, yr: [0, 1200], xl: '第幾次查詢', yl: '累計碰撞檢查' });
    P.line(lr, C.b, 'RRT', 2.5); P.line(lp, C.v, 'PRM', 2.5);
    u.say(`第 ${j + 1} 次查詢（共 ${PR_Q.length} 次）：RRT 這次做了 ${a.checks} 次碰撞檢查，PRM 這次 ${b.checks} 次${j ? '' : `，另外建路網用了 ${M.checks} 次`}。累計：RRT ${cr} 次，PRM ${cp} 次。`);
  });
});
D('7.61', '位能場：簡單，但會卡住', '目標像谷底、障礙物像山峰，機器人往低處走。拖動橘色目標，試著讓它卡在半路的小凹洞。', u => {
  const kr = u.range('排斥強度', 0, 4, .1, 1.5), O = [[0, .6], [0, -.6]], s = u.scene(360, { yaw: -80, pitch: 52, rx: 5.3, ry: 2.9, at: [0, 0, .6] }); let x = [-3, 0], T = [3, 0], tr = []; u.btn('回到起點', () => { x = [-3, 0]; tr = []; });
  const U = (a, b) => { const n = hypot(T[0] - a, T[1] - b); let h = n > 1 ? 1.2 * n - .6 : .6 * n * n; for (const o of O) { const q = max(.05, hypot(a - o[0], b - o[1]) - .4); if (q < 1.2) h += min(6, kr.v * .125 * (1 / q - 1 / 1.2) ** 2); } return min(h * .22, 2.6); };
  s.grab = (a, b) => s.near([...T, .12], a, b) && ((a, b) => { const p = s.pick(a, b, .12); if (p) T = [clamp(p[0], -4, 4), clamp(p[1], -2, 2)]; });
  u.loop(dt => {
    const d = [T[0] - x[0], T[1] - x[1]], n = hypot(...d); let F = n > 1 ? d.map(v => v / n * 1.2) : d.map(v => v * 1.2); for (const o of O) { const e = [x[0] - o[0], x[1] - o[1]], q = max(.05, hypot(...e) - .4); if (q < 1.2) { const s = kr.v * (1 / q - 1 / 1.2) / q / q * .25; F = F.map((v, i) => v + e[i] / hypot(...e) * s); } } const m = hypot(...F), c = m > 1.5 ? 1.5 / m : 1; x = x.map((v, i) => v + F[i] * c * dt); tr.push(x.slice()); if (tr.length > 600) tr.shift();
    s.begin(); const nx = 54, ny = 28, h = 1 / 6, V = seq(nx + 1, i => seq(ny + 1, j => { const a = -4.5 + i * h, b = -2.33 + j * h; return [a, b, U(a, b)]; })), N = V.map((r, i) => r.map((p, j) => unit(cross3(add(V[min(nx, i + 1)][j], V[max(0, i - 1)][j], -1), add(r[min(ny, j + 1)], r[max(0, j - 1)], -1)))));
    const co = (p, i, j) => { const k = clamp(p[2] / 2.2, 0, 1), g = (i + j) % 2 ? 1 : .965; return O.some(o => hypot(p[0] - o[0], p[1] - o[1]) < .4) ? [.62, .62, .62] : [lerp(.93, .35, k) * g, lerp(.97, .62, k) * g, g]; };
    s.two = true; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = V[i][j], b = V[i + 1][j], e = V[i + 1][j + 1], f = V[i][j + 1], k = co(add(a, add(e, a, -1), .5), i, j); s.tri([a, b, e], [N[i][j], N[i + 1][j], N[i + 1][j + 1]], k); s.tri([a, e, f], [N[i][j], N[i + 1][j + 1], N[i][j + 1]], k); } s.two = false;
    s.line(tr.filter((_, i) => i % 5 === 0).map(p => [...p, U(...p) + .04]), C.v, .03); s.ball([...T, .12], .16, C.o); s.txt('目標', [...T, .3], { z: 12, dy: -10, a: 'center' }); s.ball([...x, U(...x) + .15], .17, C.b); s.end();
    const old = tr[max(0, tr.length - 60)], mv0 = hypot(x[0] - old[0], x[1] - old[1]); u.say(n < .15 ? '到達目標。' : tr.length > 90 && mv0 < .05 ? '卡住了：這裡是局部最小值。把目標往旁邊拖一點試試。' : `距離目標 ${f2(n)} m`);
  });
});
D('7.63', 'DWA：試很多種走法，挑最好的', '每一刻列出做得到的速度組合，預測短時間內的弧線，再依距離、方向與速度打分數。紅線會撞到。太怕障礙就會停在原地不敢走。', u => {
  const wh = u.range('朝目標', 0, 3, .1, 1), wc = u.range('離障礙', 0, 3, .1, .5), wv = u.range('開快點', 0, 3, .1, 1.2), g = u.cv(340), O = [[-.8, .3], [.6, -.5], [1.2, 1], [-1, -1.4], [2.4, .2]], k = 58, r = .35; let s; const rs = () => s = [-4, -.2, 0, 0, 0]; rs(); u.btn('重來', rs); const sx = v => g.W / 2 + v * k, sy = v => 170 - v * k;
  u.loop(dt => { const T = [4, .3], cand = []; if (hypot(s[0] - T[0], s[1] - T[1]) > .3) { for (let i = 0; i < 6; i++)for (let j = 0; j < 15; j++) { const v = clamp(s[3] + (i / 5 - .5) * 1, 0, 1.2), w = clamp(s[4] + (j / 14 - .5) * 2.4, -1.8, 1.8); let [x, y, a] = s, dm = 9; const p = [[x, y]]; for (let t = 0; t < 12; t++) { a += w * .12; x += v * cos(a) * .12; y += v * sin(a) * .12; p.push([x, y]); for (const o of O) dm = min(dm, hypot(x - o[0], y - o[1]) - r); } const ang = abs(atan2(sin(atan2(T[1] - y, T[0] - x) - a), cos(atan2(T[1] - y, T[0] - x) - a))); cand.push({ p, v, w, hit: dm < .12, sc: wh.v * (1 - ang / PI) + wc.v * min(dm, 1.2) / 1.2 + wv.v * v / 1.2 }); } } const ok = cand.filter(c => !c.hit), b = ok.reduce((a, c) => !a || c.sc > a.sc ? c : a, null); if (b) { s[3] += clamp(b.v - s[3], -2 * dt, 2 * dt); s[4] += clamp(b.w - s[4], -6 * dt, 6 * dt); } else { s[3] = 0; s[4] = cand.length ? .8 : 0; } s[2] += s[4] * dt; s[0] += s[3] * cos(s[2]) * dt; s[1] += s[3] * sin(s[2]) * dt; O.forEach(o => g.circ(sx(o[0]), sy(o[1]), r * k, null, 0, '#bbb')); cand.forEach(c => g.path(c.p.map(p => [sx(p[0]), sy(p[1])]), c.hit ? 'rgba(208,59,59,.35)' : C.pale, 1)); if (b) g.path(b.p.map(p => [sx(p[0]), sy(p[1])]), C.o, 3); g.circ(sx(T[0]), sy(T[1]), 10, C.g, 3); g.dot(sx(s[0]), sy(s[1]), 8, C.b); u.say(!cand.length ? '到達。' : b ? `速度 ${f2(s[3])} m/s，${ok.length} 條安全、${cand.length - ok.length} 條會撞` : '所有走法都會撞：停下來轉向。'); });
});
D('7.65', 'MPPI：先試很多種走法，再加權平均', '每 0.1 秒隨機產生很多組「未來 2 秒的控制序列」，預測各自的軌跡並算成本（撞到障礙、離目標遠都扣分）。成本越低權重越大，加權平均後只執行第一步。λ 越小越只相信最好的幾條。', u => {
  const lm = u.range('λ（10 的幾次方）', -1, 2, .1, 0), Kn = u.range('樣本數', 5, 80, 5, 40), sg = u.range('雜訊大小', .2, 2, .1, 1), g = u.cv(270), O = [[2, .2, .45], [3.4, -.6, .4], [3.6, .9, .35]], G = [5, 0], H = 20, dt = .1; let S, R;
  const reset = () => { R = rng(4); S = { st: [0, 0, 0], U: seq(H, () => [.5, 0]), tr: [[0, 0]], end: '', t: 0, acc: 0, sm: [], neff: 0, md: 9 }; }; reset(); u.btn('重來', reset);
  const step = () => { const lam = 10 ** lm.v, K = Kn.v, eps = [], cost = [], paths = [];
    for (let k = 0; k < K; k++) { let [x, y, a] = S.st, c = 0; const e = [], p = [[x, y]]; for (let h = 0; h < H; h++) { const v = clamp(S.U[h][0] + sg.v * .5 * R.n(), 0, 1.2), w = clamp(S.U[h][1] + sg.v * 2 * R.n(), -2, 2); e.push([v, w]); a += w * dt; x += v * cos(a) * dt; y += v * sin(a) * dt; p.push([x, y]); for (const o of O) { const q = hypot(x - o[0], y - o[1]) - o[2]; if (q < 0) c += 1000; else if (q < .3) c += 20 * (.3 - q); } c += .02 * w * w; } c += 10 * hypot(x - G[0], y - G[1]); eps.push(e); cost.push(c); paths.push(p); }
    const mn = min(...cost), wt = cost.map(c => exp(-(c - mn) / lam)), sw = wt.reduce((a, b) => a + b); S.neff = sw * sw / wt.reduce((a, b) => a + b * b, 0); S.sm = paths.map((p, i) => [p, wt[i] / max(...wt)]);
    S.U = S.U.map((_, h) => [0, 1].map(j => eps.reduce((a, e, i) => a + wt[i] * e[h][j], 0) / sw)); const [v, w] = S.U[0]; S.st[2] += w * dt; S.st[0] += v * cos(S.st[2]) * dt; S.st[1] += v * sin(S.st[2]) * dt; S.U = [...S.U.slice(1), S.U[H - 1]]; S.t += dt; S.tr.push([S.st[0], S.st[1]]);
    for (const o of O) { const q = hypot(S.st[0] - o[0], S.st[1] - o[1]) - o[2]; S.md = min(S.md, q); if (q < 0) S.end = 'hit'; }
    if (!S.end && hypot(S.st[0] - G[0], S.st[1] - G[1]) < .2) S.end = 'ok'; if (!S.end && (S.st[0] > 6.3 || S.st[0] < -.8 || abs(S.st[1]) > 2.2 || S.t > 40)) S.end = 'lost'; };
  u.loop(df => {
    S.acc = min(S.acc + df, .3); while (S.acc >= dt - 1e-9 && !S.end) { S.acc -= dt; step(); }
    const k = min((g.W - 40) / 7, 70), ox = (g.W - 7 * k) / 2, X = x => ox + (x + .8) * k, Y = y => 132 - y * k;
    O.forEach(o => g.circ(X(o[0]), Y(o[1]), o[2] * k, null, 0, '#bbb')); S.sm.forEach(([p, w]) => g.path(p.map(q => [X(q[0]), Y(q[1])]), `rgba(37,125,224,${(.06 + .7 * w).toFixed(2)})`, 1)); g.path(S.tr.map(q => [X(q[0]), Y(q[1])]), C.ink, 1.5); g.circ(X(G[0]), Y(G[1]), 10, C.g, 3); g.dot(X(S.st[0]), Y(S.st[1]), 7, C.o);
    g.txt('藍線越深＝權重越大', 12, 262, { z: 11, c: C.mute });
    u.say(S.end === 'ok' ? `${f1(S.t)} 秒到達目標，離障礙最近 ${f2(S.md)} m。` : S.end === 'hit' ? '撞到障礙了。' : S.end === 'lost' ? '偏離太遠：λ 太大時，好壞樣本幾乎一樣重，平均出來的走法沒有方向。' : `第 ${f1(S.t)} 秒：${Kn.v} 條樣本裡，真正有份量的大約 ${f1(S.neff)} 條。`);
  });
});

D('8.11', '同一個目標，兩種走法', '藍：偽逆，末端走直線。橘：Jacobian 轉置，不用解反矩陣，但路線會彎，有些方向走得很慢。兩者用同樣的增益。點一下圖換目標；線上的點每 0.25 秒一個。', u => {
  const g = u.cv(360), L1 = 1, L2 = .8, q0 = [.3, 1.6]; let T = [1.4, .9];
  const O = () => { const s = min((g.W - 30) / 3.8, (g.H - 60) / 1.9); return [g.W / 2, g.H - 36, s]; };
  u.drag((x, y) => { const [ox, oy, s] = O(); let p = [(x - ox) / s, max(0, (oy - y) / s)]; const r = hypot(...p) || 1; p = p.map(v => v * clamp(r, .3, 1.75) / r); T = p; u.change(); }, true);
  u.draw(() => {
    const [ox, oy, s] = O(), X = p => [ox + p[0] * s, oy - p[1] * s];
    const fk = q => [L1 * cos(q[0]) + L2 * cos(q[0] + q[1]), L1 * sin(q[0]) + L2 * sin(q[0] + q[1])];
    const run = tr => {
      let q = [...q0], p = fk(q), len = 0, t1 = 0; const pts = [p], dots = [], dt = .002, k = 4;
      for (let i = 1; i <= 3000; i++) {
        const e = [T[0] - p[0], T[1] - p[1]], s1 = sin(q[0]), c1 = cos(q[0]), s12 = sin(q[0] + q[1]), c12 = cos(q[0] + q[1]), a = -L1 * s1 - L2 * s12, b = -L2 * s12, c = L1 * c1 + L2 * c12, d = L2 * c12; let dq;
        if (tr) dq = [k * (a * e[0] + c * e[1]), k * (b * e[0] + d * e[1])];
        else { const A = a * a + b * b + 1e-4, B = a * c + b * d, D = c * c + d * d + 1e-4, det = A * D - B * B, y0 = k * (D * e[0] - B * e[1]) / det, y1 = k * (A * e[1] - B * e[0]) / det; dq = [a * y0 + c * y1, b * y0 + d * y1]; }
        q = [q[0] + dq[0] * dt, q[1] + dq[1] * dt]; const n = fk(q); len += hypot(n[0] - p[0], n[1] - p[1]); p = n;
        if (i % 5 === 0) pts.push(p); if (i % 125 === 0) dots.push(p); if (!t1 && hypot(T[0] - p[0], T[1] - p[1]) < .001) t1 = i * dt;
      }
      return { q, p, pts, dots, len, t1, err: hypot(T[0] - p[0], T[1] - p[1]) };
    };
    const P = run(false), J = run(true), arm = q => [[0, 0], [L1 * cos(q[0]), L1 * sin(q[0])], fk(q)].map(X);
    g.ln(ox - 1.9 * s, oy, ox + 1.9 * s, oy, C.axis, 1); g.circ(ox, oy, 1.8 * s, C.grid, 1);
    g.path(arm(q0), C.pale, 6); g.path(arm(J.q), C.o, 4); g.path(arm(P.q), C.b, 4);
    g.path(J.pts.map(X), C.o, 2.5); g.path(P.pts.map(X), C.b, 2.5);
    J.dots.forEach(p => g.dot(...X(p), 3.5, C.o, false)); P.dots.forEach(p => g.dot(...X(p), 3.5, C.b, false));
    g.dot(...X(fk(q0)), 5, C.ink); g.circ(...X(T), 9, C.r, 2.5); g.dot(ox, oy, 6, C.ink);
    g.txt('起點', X(fk(q0))[0] + 8, X(fk(q0))[1] - 10, { z: 12, c: C.mute }); g.txt('藍：偽逆　橘：轉置', 8, 14, { z: 12, c: C.mute });
    const d = hypot(T[0] - fk(q0)[0], T[1] - fk(q0)[1]), w = o => `路線 ${f2(o.len)} m，` + (o.t1 ? `${f1(o.t1)} 秒到 1 mm 內` : `6 秒內還沒到（還差 ${round(o.err * 1000)} mm）`);
    u.say(`直線距離 ${f2(d)} m。偽逆：${w(P)}。轉置：${w(J)}。`);
  });
});
D('8.16', '奇異點附近：阻尼能避免關節暴衝', '末端沿直線往外走到手臂幾乎伸直。阻尼 λ = 0 時關節速度會爆衝；加一點阻尼就溫和，但末端會落後。', u => {
  const l = u.range('阻尼 λ', 0, 60, 1, 0), g = u.cv(330);
  const run = lam => { let q = ik(60, 60), a = [q[0], q[1]]; const d = [cos(.6), sin(.6)], P0 = fk(...a)[2]; return sim(4, .004, [0], (x, t, dt) => { const tg = [P0[0] + d[0] * min(t, 3) * 45, P0[1] + d[1] * min(t, 3) * 45], P = fk(...a), e = P[2], v = [(tg[0] - e[0]) * 8 + (t < 3 ? d[0] * 45 : 0), (tg[1] - e[1]) * 8 + (t < 3 ? d[1] * 45 : 0)], J = [[-e[1], P[1][1] - e[1]], [e[0], e[0] - P[1][0]]], A = J[0][0] ** 2 + J[0][1] ** 2 + lam * lam, B = J[0][0] * J[1][0] + J[0][1] * J[1][1], D0 = J[1][0] ** 2 + J[1][1] ** 2 + lam * lam, det = A * D0 - B * B, y = det < 1e-3 ? [0, 0] : [(D0 * v[0] - B * v[1]) / det, (A * v[1] - B * v[0]) / det], w = [J[0][0] * y[0] + J[1][0] * y[1], J[0][1] * y[0] + J[1][1] * y[1]]; a[0] += w[0] * dt; a[1] += w[1] * dt; return [max(abs(w[0]), abs(w[1])), hypot(tg[0] - e[0], tg[1] - e[1])]; }); };
  u.draw(() => { const r = run(l.v), A = g.plot({ ...pane(g, 0), xr: [0, 4], yr: [0, 20], xl: '時間 (s)', yl: '最大關節速度 (rad/s)' }); A.line(col(r, 1), C.b, '速度', 1.5); const B = g.plot({ ...pane(g, 1), xr: [0, 4], yr: [0, 60], xl: '時間 (s)', yl: '末端誤差 (mm)' }); B.line(col(r, 2), C.o, '誤差'); u.say(`最大關節速度 ${f1(max(...r.map(a => a[1])))} rad/s。目標最後超出手臂能到的範圍。`); });
});
D('8.18', '速度橢球與力橢球', '轉動三個關節。能動得快的方向，出力就小；能出大力的方向，就動得慢。像腳踏車換檔。', u => {
  const a0 = u.range('底座', -180, 180, 1, 20, '°'), a1 = u.range('肩', -20, 120, 1, 65, '°'), a2 = u.range('肘', -150, 0, 1, -75, '°'), sh = u.select('顯示', ['兩個都看', '只看速度', '只看力'], 0), s = u.scene(400, { yaw: -70, pitch: 18, rx: 2.3, ry: 1.75, at: [.3, 0, 1.2] }), H = .5;
  u.draw(() => {
    const d = PI / 180, b = a0.v * d, P = fk(a1.v * d, a2.v * d).map(p => [p[0] / 100, p[1] / 100]), e = P[2], rv = [cos(b), sin(b), 0], th = [-sin(b), cos(b), 0], up = [0, 0, 1], W = p => [p[0] * rv[0], p[0] * rv[1], H + p[1]];
    // 手臂所在平面內是 2×2，水平側向由底座負責
    const J = [[-e[1], P[1][1] - e[1]], [e[0], e[0] - P[1][0]]], a = J[0][0] ** 2 + J[0][1] ** 2, bb = J[0][0] * J[1][0] + J[0][1] * J[1][1], c = J[1][0] ** 2 + J[1][1] ** 2, t = atan2(2 * bb, a - c) / 2, m = (a + c) / 2, r = hypot((a - c) / 2, bb), sg = [sqrt(m + r), sqrt(max(0, m - r)), abs(e[0])], dir = [add(add([0, 0, 0], rv, cos(t)), up, sin(t)), add(add([0, 0, 0], rv, -sin(t)), up, cos(t)), th], ax = f => dir.map((v, i) => add([0, 0, 0], v, f(sg[i])));
    s.begin(); s.ground(6, .5); s.rod([0, 0, 0], [0, 0, .1], .3, '#8a9199'); s.rod([0, 0, .1], [0, 0, H], .12, '#8a9199'); s.arm(P.map(W), '#6f7b87');
    if (sh.v !== 2) s.ell(W(e), ax(x => max(.015, x * .38)), C.b, .34, 28); if (sh.v !== 1) s.ell(W(e), ax(x => min(.95, .2 / max(.01, x))), C.o, .34, 28); s.end();
    const g = s.g; g.rect(14, 12, 20, 11, C.b); g.txt('速度橢球', 40, 18); g.rect(120, 12, 20, 11, C.o); g.txt('力橢球', 146, 18);
    const k = max(...sg) / max(.001, min(...sg)); u.say(k > 50 ? '接近奇異點：有個方向幾乎動不了，速度橢球扁成一片。' : `速度橢球長短比 ${f1(k)}（越接近 1，各方向越平均）`);
  });
});
D('8.22', '零空間：手不動，手肘可以動', '四個關節只要三個就能決定手的位置，多出來的一個能讓手肘繞圈。拖動橘球移動手，再用滑桿移動手肘，手不會跑。', u => {
  const n = u.range('零空間動作', -1, 1, .02, 0), hz = u.range('手的高度', .3, 1.9, .05, 1), s = u.scene(400, { yaw: -50, pitch: 18, rx: 2, ry: 1.5, at: [.2, 0, 1.05] }), l1 = .9, l2 = .85, S = [0, 0, 1.3]; let q = [.1, .5, .3, 1.5], T = [.95, .25], el = [], first = true; u.btn('停住', () => n.set(0));
  // 關節：肩偏航、肩俯仰、上臂扭轉、肘
  const F = q => { const A = mm(mm(R3.z(q[0]), R3.y(q[1])), R3.x(q[2])), B = mm(A, R3.y(-q[3])), E = add(S, mv(A, [l1, 0, 0])); return { P: [S, E, add(E, mv(B, [l2, 0, 0]))], ax: [[0, 0, 1], mv(R3.z(q[0]), [0, 1, 0]), mv(A, [1, 0, 0]), mv(A, [0, -1, 0])], o: [S, S, S, E] }; };
  s.grab = (x, y) => s.near([...T, hz.v], x, y) && ((x, y) => { const p = s.pick(x, y, hz.v); if (p) T = [p[0], p[1]]; });
  const solve = (A, b) => { const D0 = M => dot3(M[0], cross3(M[1], M[2])), k = D0(A); return [0, 1, 2].map(i => D0(A.map((r, a) => r.map((v, c) => c === i ? b[a] : v))) / k); };
  u.loop(dt => {
    // 目標限制在手臂碰得到的範圍：高度不變，只縮放水平距離
    const dz = hz.v - S[2], hl = hypot(...T) || 1e-6, k = clamp(hl, sqrt(max(.01, .4 ** 2 - dz * dz)), sqrt(1.62 ** 2 - dz * dz)) / hl; T = [T[0] * k, T[1] * k]; const tg = [...T, hz.v]; let f; const N = first ? 400 : 8, h = first ? .005 : dt / N; first = false;
    for (let i = 0; i < N; i++) { f = F(q); const J = f.ax.map((a, j) => cross3(a, add(f.P[2], f.o[j], -1))), A = [0, 1, 2].map(a => [0, 1, 2].map(b => J.reduce((s, c) => s + c[a] * c[b], a === b ? 1e-3 : 0))), pin = v => { const y = solve(A, v); return J.map(c => dot3(c, y)); }; let v = add(tg, f.P[2], -1).map(x => x * 8); const sp = hypot(...v); if (sp > 2.5) v = v.map(x => x * 2.5 / sp); const z0 = [0, 0, n.v * 2.2, 0], Jz = J.reduce((s, c, j) => add(s, c, z0[j]), [0, 0, 0]), main = pin(v), bk = pin(Jz); q = q.map((a, j) => a + (main[j] + z0[j] - bk[j]) * h); }
    f = F(q); if (abs(n.v) > .01) el.push(f.P[1]); else el = []; if (el.length > 400) el.shift();
    s.begin(); s.ground(6, .5); s.rod([0, 0, 0], [0, 0, 1.3], .09, '#8a9199'); s.rod([0, 0, 0], [0, 0, .06], .3, '#8a9199'); if (el.length > 2) s.line(el.filter((_, i) => i % 3 === 0), C.v, .015); s.dash(S, f.P[2], '#9aa1a8', .01, 16); s.arm(f.P, C.b, .07, C.b); s.ball(tg, .11, C.o); s.txt('手肘', add(f.P[1], [0, 0, .16]), { z: 12 }); s.end();
    u.say(`末端誤差 ${f2(hypot(...add(tg, f.P[2], -1)) * 1000)} mm，關節角 ${q.map(a => round(atan2(sin(a), cos(a)) * 180 / PI) + '°').join('、')}`);
  });
});
D('8.36', '兩件事做不到時，誰讓誰', '三節手臂要同時做到「手碰到紅圈」和「最後一節保持水平」。紅圈在灰色圈裡，兩件都做得到；跑到圈外，就得選一件讓步。優先的那件一定做到，另一件只用剩下的自由度盡量做。拖動紅圈試試。', u => {
  const M = u.select('優先順序', ['手的位置優先', '保持水平優先', '不分優先（一起算）'], 0), g = u.cv(360), L = [1, .8, .4]; let T = [.4, 2];
  const O = () => { const s = min((g.W - 30) / 4.5, (g.H - 50) / 2.25); return [g.W / 2, g.H - 30, s]; };
  u.drag((x, y) => { const [ox, oy, s] = O(); let p = [(x - ox) / s, max(0, (oy - y) / s)]; const r = hypot(...p) || 1; T = p.map(v => v * clamp(r, .3, 2.15) / r); u.change(); }, true);
  u.draw(() => {
    const [ox, oy, s] = O(), X = p => [ox + p[0] * s, oy - p[1] * s];
    const fk = q => { let x = 0, y = 0, a = 0; const P = [[0, 0]]; for (let i = 0; i < 3; i++) { a += q[i]; x += L[i] * cos(a); y += L[i] * sin(a); P.push([x, y]); } return { P, a }; };
    const jac = q => { const J = [[0, 0, 0], [0, 0, 0], [1, 1, 1]]; for (let j = 0; j < 3; j++) { let a = 0; for (let i = 0; i < 3; i++) { a += q[i]; if (i >= j) { J[0][j] -= L[i] * sin(a); J[1][j] += L[i] * cos(a); } } } return J; };
    const inv = A => { const n = A.length; if (n === 1) return [[1 / A[0][0]]]; if (n === 2) { const d = A[0][0] * A[1][1] - A[0][1] * A[1][0]; return [[A[1][1] / d, -A[0][1] / d], [-A[1][0] / d, A[0][0] / d]]; } const W = A.map((r, i) => [...r, ...[0, 1, 2].map(j => +(i === j))]); for (let c = 0; c < 3; c++) { let p = c; for (let r = c + 1; r < 3; r++) if (abs(W[r][c]) > abs(W[p][c])) p = r; [W[c], W[p]] = [W[p], W[c]]; const v = W[c][c]; W[c] = W[c].map(x => x / v); for (let r = 0; r < 3; r++) if (r !== c) { const f = W[r][c]; W[r] = W[r].map((x, k) => x - f * W[c][k]); } } return W.map(r => r.slice(3)); };
    // 阻尼偽逆：J^T (J J^T + λI)^-1
    const pinv = (J, lam) => { const A = J.map(r => J.map(t => r.reduce((z, v, k) => z + v * t[k], 0))); A.forEach((r, i) => r[i] += lam); const Ai = inv(A); return [0, 1, 2].map(k => J.map((_, c) => J.reduce((z, r, i) => z + r[k] * Ai[i][c], 0))); };
    const mulv = (A, v) => A.map(r => r.reduce((z, x, k) => z + x * v[k], 0));
    // 主任務的偽逆幾乎不加阻尼，N 才是真正的投影；次任務加阻尼，衝突時（J2N 趨近 0）才不會暴衝
    const pri = (J1, v1, J2, v2) => { const P1 = pinv(J1, 1e-8), d1 = mulv(P1, v1), N = [0, 1, 2].map(r => [0, 1, 2].map(c => +(r === c) - J1.reduce((z, row, m) => z + P1[r][m] * row[c], 0))), J2N = J2.map(r => [0, 1, 2].map(c => r.reduce((z, x, k) => z + x * N[k][c], 0))), r2 = v2.map((v, m) => v - J2[m].reduce((z, x, c) => z + x * d1[c], 0)), d2 = mulv(pinv(J2N, .05), r2); return d1.map((v, c) => v + N[c].reduce((z, x, m) => z + x * d2[m], 0)); };
    let q = [1.2, -.6, -.6];
    for (let i = 0; i < 1500; i++) {
      const f = fk(q), J = jac(q), h = f.P[3], eP = [3 * (T[0] - h[0]), 3 * (T[1] - h[1])], eA = [-3 * atan2(sin(f.a), cos(f.a))], JP = [J[0], J[1]], JA = [J[2]];
      const dq = M.v === 0 ? pri(JP, eP, JA, eA) : M.v === 1 ? pri(JA, eA, JP, eP) : mulv(pinv(J, 1e-3), [...eP, ...eA]);
      q = q.map((v, c) => v + dq[c] * .01);
    }
    const f = fk(q), err = hypot(T[0] - f.P[3][0], T[1] - f.P[3][1]) * 1000, tilt = atan2(sin(f.a), cos(f.a)) * 180 / PI, ok = hypot(T[0] - .4, T[1]) <= 1.8;
    g.ln(ox - 2.25 * s, oy, ox + 2.25 * s, oy, C.axis, 1); g.circ(ox + .4 * s, oy, 1.8 * s, C.grid, 1.5, 'rgba(0,0,0,.035)'); g.circ(ox, oy, 2.2 * s, C.grid, 1);
    const H = X(f.P[3]); g.ln(H[0] - 40, H[1], H[0] + 40, H[1], C.axis, 1, [4, 4]);
    g.arm(f.P.map(X), C.b); g.circ(...X(T), 9, C.r, 2.5);
    g.txt('灰圈：兩件都做得到', 8, 14, { z: 12, c: C.mute }); g.txt('外圈：手最遠到這裡', 8, 32, { z: 12, c: C.mute });
    u.say(`手離紅圈 ${round(err)} mm；最後一節傾斜 ${f1(abs(tilt) < .05 ? 0 : tilt)}°。` + (ok ? '紅圈在灰圈裡，兩件都做得到。' : ''));
  });
});
D('8.45', '四顆馬達怎麼分工', '要求升力、滾轉、俯仰、偏航，換算成四顆馬達的推力。紅色代表該馬達超出 0 到 100%。機身傾斜表示它接下來會往哪邊轉。', u => {
  const T = u.range('升力', 0, 100, 1, 50, '%'), r = u.range('滾轉', -40, 40, 1, 0), p = u.range('俯仰', -40, 40, 1, 0), y = u.range('偏航', -40, 40, 1, 0), s = u.scene(350, { yaw: 215, pitch: 30, rx: 1.75, ry: 1.3, at: [0, 0, .12] }); let sp = [0, 0, 0, 0];
  u.loop(dt => {
    const M = [['前右', 1], ['後左', 1], ['前左', -1], ['後右', -1]], d = PI / 180 * .5; let sat = 0; s.begin(); s.ground(6, .5, [0, 0], -.5);
    s.in(mm(R3.z(y.v * d), mm(R3.y(-p.v * d), R3.x(r.v * d))), [0, 0, 0], () => {
      s.box(.5, .32, .16, '#59636e');
      M.forEach(([nm, dir], i) => { const left = nm.includes('左'), fr = nm.includes('前'), v = T.v + (left ? 1 : -1) * r.v + (fr ? 1 : -1) * p.v + dir * y.v, bad = v < 0 || v > 100, e = [fr ? .72 : -.72, left ? .72 : -.72, 0], k = clamp(v, 0, 100) / 100; sat += bad; sp[i] += dir * dt * 14 * sqrt(k); s.rod([0, 0, 0], e, .04, '#8a9199'); s.rod(add(e, [0, 0, -.06]), add(e, [0, 0, .12]), .07, '#3a3f45'); s.in(R3.z(sp[i]), add(e, [0, 0, .14]), () => s.box(.78, .08, .02, bad ? C.r : '#519ced')); s.in(I3, add(e, [0, 0, .14]), () => s.ring(.4, bad ? '#e9a5a5' : C.pale, .012, 2)); s.arrow(add(e, [0, 0, .16]), add(e, [0, 0, .16 + k * .75]), bad ? C.r : C.o, .026); s.txt(`${nm} ${dir > 0 ? '↺' : '↻'} ${round(v)}%`, add(e, [0, 0, -.1]), { a: 'center', z: 12, dy: 14, b: 1 }); });
      s.arrow([.25, 0, 0], [.72, 0, 0], C.g, .02); s.txt('機頭', [.78, 0, 0], { z: 12, a: 'center' });
    }); s.end();
    u.say(sat ? `有 ${sat} 顆超出範圍：這組命令無法完全做到。` : '可以做到。正滾轉＝左邊加力；正俯仰＝前面加力；正偏航＝↺ 那一對加力。');
  });
});
D('8.48', '不夠用時，先保住什麼', '同一組過大的命令。直接切掉會讓三個姿態命令一起走樣；依優先順序，可先保滾轉俯仰，犧牲偏航與升力。', u => {
  const T = u.range('升力', 10, 100, 1, 80, '%'), r = u.range('滾轉', -50, 50, 1, 35), p = u.range('俯仰', -50, 50, 1, 10), y = u.range('偏航', -50, 50, 1, 30), m = u.select('方式', ['直接切掉', '優先保滾轉俯仰'], 0), g = u.cv(300);
  u.draw(() => { const S = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], want = [T.v, r.v, p.v, y.v]; let a; if (m.v === 0) a = S.map(s => clamp(T.v + s[0] * r.v + s[1] * p.v + s[2] * y.v, 0, 100)); else { const rp = S.map(s => s[0] * r.v + s[1] * p.v), sp = max(...rp) - min(...rp), k = sp > 100 ? 100 / sp : 1; let yk = 1; for (; yk > 0; yk -= .01) { const z = S.map((s, i) => rp[i] * k + s[2] * y.v * yk); if (max(...z) - min(...z) <= 100) break; } const z = S.map((s, i) => rp[i] * k + s[2] * y.v * max(0, yk)), t = clamp(T.v, -min(...z), 100 - max(...z)); a = z.map(v => v + t); } const got = [a.reduce((s, v) => s + v) / 4, ...[0, 1, 2].map(k => a.reduce((s, v, i) => s + v * S[i][k], 0) / 4)], P = g.plot({ ...wide(g), xr: [-.6, 3.6], yr: [-60, 110], yl: '要求（淺）與實際（深）' }); g.rect(P.x - 1, P.y + P.h + 2, P.w + 4, 20, '#fff');['升力', '滾轉', '俯仰', '偏航'].forEach((n, i) => { const z = P.Y(0), w = 30, bar = (x, v, c) => g.rect(x, min(z, P.Y(v)), w, abs(P.Y(v) - z), c); bar(P.X(i) - w - 1, want[i], C.pale); bar(P.X(i) + 1, got[i], C.b); g.txt(n, P.X(i), P.y + P.h + 14, { a: 'center' }); }); u.say('馬達：' + a.map(v => round(v) + '%').join('、') + `。滾轉做到 ${r.v ? round(got[1] / r.v * 100) : 100}%`); });
});
D('8.62', '兩隻腳怎麼分擔體重', '拖動質心。用兩個支撐點撐住重量；重心跑到腳外側時，有一隻腳必須「往下拉」，但地面拉不住，所以會倒。', u => {
  const g = u.cv(330); let x = 0; const fx = u.range('水平推力', -200, 200, 5, 60, ' N'), mu = u.range('摩擦係數', .1, 1, .05, .6), X = v => g.W / 2 + v * 160; u.drag(a => { x = clamp((a - g.W / 2) / 160, -1.3, 1.3); u.change(); }, true);
  u.draw(() => { const m = 500, h = .9, d = .8, M = m * x - fx.v * -h, R = (M / d + m) / 2, L = m - R, rx = fx.v, tot = L + R; g.rect(0, 270, g.W, 4, C.axis); g.path([[X(-d), 270], [X(x), 270 - h * 160], [X(d), 270]], C.ink, 5); g.dot(X(x), 270 - h * 160, 16, C.o); g.arrow(X(x), 270 - h * 160, X(x), 270 - h * 160 + 60, C.mute); if (fx.v) g.arrow(X(x), 126, X(x) + fx.v * .35, 126, C.v); [[-d, L], [d, R]].forEach(([p, f]) => { const c = f < 0 ? C.r : C.b, s = f > 0 ? f / tot : 0; g.arrow(X(p), 270, X(p) - rx * s * .2, 270 - abs(f) * .2, c, 4); g.txt(`${round(f)} N`, X(p), 298, { a: 'center' }); }); const tip = L < 0 || R < 0, slip = abs(rx) > mu.v * tot; u.say(tip ? '有一隻腳需要負的支撐力：會翻倒。' : slip ? '水平力超過摩擦能提供的：會打滑。' : '站得住：兩腳支撐力相加 = 重量 500 N。'); });
});

D('9.2', '硬碰硬：位置控制遇到牆', '目標放在牆裡面一點點。位置控制越「硬」，推牆的力越大，因為它一直想到達那個到不了的位置。', u => {
  const dp = u.range('目標超過牆面', 0, 10, .1, 3, ' mm'), kp = u.range('控制器剛性', .5, 50, .5, 20, ' N/mm'), ke = u.range('牆的剛性', 5, 500, 5, 200, ' N/mm'), g = u.cv(240); let p = 0; u.onch = () => { p = 0; };
  u.loop(dt => { const x = kp.v * dp.v / (kp.v + ke.v), F = ke.v * x, X = g.W * .55; p += dt; if (p > 4) p = 0; const xc = p < 1 ? -10 + 10 * p : x * (1 - exp(-(p - 1) / .15)), Fc = ke.v * max(0, xc); g.rect(X, 30, 150, 150, '#ddd'); g.txt('牆', X + 75, 105, { a: 'center' }); const t = X + dp.v * 12; g.ln(t, 25, t, 185, C.o, 2, [5, 4]); g.txt('目標位置', t, 16, { a: 'center', z: 12 }); g.rect(X - 130 + xc * 12, 80, 130, 50, C.b); g.arrow(X + 10 + xc * 12, 160, X + 10 + xc * 12 - min(280, Fc * .8), 160, C.r, 4); g.txt(`牆的反作用力 ${f1(Fc)} N`, X + xc * 12 - 20, 202, { a: 'right' }); g.txt(p < 1 ? '往目標移動，還沒碰到牆' : '碰到牆了：控制器還是一直想往目標推', 12, 228, { z: 12, c: C.mute }); u.say(`實際壓進 ${f2(x)} mm。目標誤差看起來只有 ${f1(dp.v)} mm，力卻有 ${f1(F)} N。`); });
});
D('9.7', '摩擦錐：推得太斜就會滑', '力的方向在錐形裡面就不會滑。錐有多寬由摩擦係數決定。', u => {
  const mu = u.range('摩擦係數 μ', .1, 1.5, .05, .5), a = u.range('力的角度', -70, 70, 1, 20, '°'), az = u.range('從哪個方向推', 0, 360, 1, 30, '°'), s = u.scene(360, { yaw: -60, pitch: 20, rx: 2.1, ry: 1.35, at: [0, 0, .85] });
  u.draw(() => {
    const t = Math.atan(mu.v), q = a.v * PI / 180, f = az.v * PI / 180, ok = abs(q) <= t, L = 1.7, e = [cos(f) * sin(q) * L, sin(f) * sin(q) * L, cos(q) * L], R = 1.7, O = [0, 0, 0], top = [0, 0, R * cos(t)];
    s.begin(); s.ground(6, .5); s.shade = null; s.two = true; s.alpha = .22; s.rod(O, top, 0, C.b, R * sin(t), 48, false); s.alpha = 1; s.two = false; s.in(I3, top, () => s.ring(R * sin(t), C.b, .014, 2));
    s.arrow(e, O, ok ? C.b : C.r, .04); s.dash(e, [e[0], e[1], 0], C.mute, .01, 14); s.dash(e, [0, 0, e[2]], C.mute, .01, 10); s.arrow([e[0], e[1], .02], [0, 0, .02], C.o, .022); s.arrow([0, 0, e[2]], O, C.g, .022);
    s.txt('正向力', [0, 0, e[2]], { z: 12, dy: -12, a: 'center' }); if (abs(a.v) > 8) s.txt('切向力', [e[0] * .6, e[1] * .6, 0], { z: 12, dy: 14, a: 'center' }); s.end();
    u.say(`${ok ? '✓ 不會滑' : '✗ 會滑'}：切向力 / 正向力 = ${f2(abs(Math.tan(q)))}，上限 μ = ${f2(mu.v)}（錐的半角 ${f1(t * 180 / PI)}°）`);
  });
});
D('9.25', '阻抗控制：把手臂變成彈簧', '用游標拖動末端然後放開。改變剛性、阻尼和虛擬質量，手感完全不同。', u => {
  const k = u.range('剛性 K', 0, 200, 1, 60, ' N/m'), b = u.range('阻尼 B', 0, 60, 1, 8), m = u.range('虛擬質量 M', .3, 5, .1, 1, ' kg'), g = u.cv(270); let x = [1, 0], hand = null, hist = []; const sx = v => g.W / 2 + v * 130; u.drag((a, _, e) => { hand = (a - g.W / 2) / 130; }, true); u.btn('推一下', () => { x[1] += 4; });
  u.loop(dt => { let F = 0; if (!u.hold) hand = null; const n = 20, h = dt / n; for (let i = 0; i < n; i++) { F = hand === null ? 0 : 300 * (clamp(hand, -2.4, 2.4) - x[0]) - 15 * x[1]; x[1] += h * (F - k.v * x[0] - b.v * x[1]) / m.v; x[0] += h * x[1]; } if (abs(x[0]) > 3) x = [sign(x[0]) * 3, 0]; hist.push(x[0]); if (hist.length > 240) hist.shift(); g.ln(sx(0), 10, sx(0), 110, C.axis, 1, [4, 4]); g.txt('平衡點', sx(0) + 4, 16, { z: 12 }); const l = 20, r = sx(x[0]) - 24; g.path(seq(25, i => [l + (r - l) * i / 24, 60 + (i && i < 24 ? (i % 2 ? 12 : -12) : 0)]), C.mute, 2); g.rect(sx(x[0]) - 24, 36, 48, 48, C.b); if (F) g.arrow(sx(x[0]), 60, sx(x[0]) + clamp(F, -150, 150), 60, C.o); const P = g.plot({ ...wide(g, 140, 95), xr: [0, 4], yr: [-2, 2], xl: '最近幾秒' }); P.line(hist.map((v, i) => [i / 60, v]), C.b); const z = b.v / 2 / sqrt(max(.01, k.v) * m.v); u.say(`位移 ${f2(x[0])} m，外力 ${f1(F)} N，阻尼比 ζ = ${k.v ? f2(z) : '—'}${k.v === 0 ? '（剛性 0：放手停在哪就在哪，像零力控制）' : ''}`); });
});
D('9.37', '阻抗與導納：接觸硬的或軟的，誰比較好用', '這裡的阻抗是「量位置、給力」，導納是「量力、給位置」。加上延遲，看誰在硬環境先晃起來。', u => {
  const ke = u.range('環境剛性（10 的次方）', 1, 4.5, .05, 2.5), d = u.range('延遲', 0, 20, 1, 10, ' ms'), g = u.cv(310);
  u.draw(() => {
    const K = 10 ** ke.v, dt = .0005, n = round(d.v / 1000 / dt), mk = adm => { const q = Array(n + 1).fill(0); let c = 0, cv = 0; return sim(1.5, dt, [-.01, .05], (x, t) => { const fe = x[0] > 0 ? K * x[0] + 20 * max(0, x[1]) : 0; let a; if (adm) { q.push(fe); const f = q.shift(); cv += dt * (-f - 40 * cv - 200 * (c - .01)) / 2; c += cv * dt; a = 10000 * (c - x[0]) + 200 * (cv - x[1]) - fe; } else { q.push(200 * (.01 - x[0]) - 30 * x[1]); a = q.shift() - fe; } x[1] += a * dt; x[0] += x[1] * dt; return fe; }).filter((_, i) => i % 4 === 0); };
    const a = mk(false), b = mk(true), P = g.plot({ ...wide(g), xr: [0, 1.5], yr: [0, 12], xl: '時間 (s)', yl: '接觸力 (N)' }); P.line(b, C.o, '導納'); P.line(a, C.b, '阻抗'); const ws = r => { const z = r.slice(-250).map(p => p[1]), w = max(...z) - min(...z); return w > .5 ? '持續彈跳' : '穩定'; }; u.say(`環境剛性 ${round(K)} N/m：阻抗${ws(a)}，導納${ws(b)}。`);
  });
});
D('9.40', '混合控制：一個方向管位置，一個方向管力', '擦桌子：沿桌面控制位置，垂直桌面控制力。桌面不平時，純位置控制會壓太重或離開桌面。', u => {
  const m = u.select('垂直方向', ['控制力', '控制位置'], 0), am = u.range('桌面起伏', 0, 20, 1, 8, ' mm'), fd = u.range('想要的力', 2, 20, 1, 8, ' N'), g = u.cv(340);
  u.draw(() => { const s = x => am.v * sin(x * .6) * .5 + am.v * .4 * sin(x * 1.7); let z = 0, I = 0; const r = seq(1201, i => { const t = i / 100, ke = 2, F = max(0, ke * (s(t) - z)); if (m.v === 0) { const e = fd.v - F; z -= e * .01 * 12 / ke; } else z = -fd.v / ke; return [t, F, s(t), z]; }); const p = wide(g), A = g.plot({ ...p, h: 110, xr: [0, 12], yr: [-25, 25], yl: '高度 (mm)' }); A.line(col(r, 2), C.mute, '桌面'); A.line(col(r, 3), C.b, '工具目標', 2, [5, 4]); const B = g.plot({ ...p, y: 190, h: 110, xr: [0, 12], yr: [0, 45], xl: '時間 (s)', yl: '接觸力 (N)' }); B.hl(fd.v, '目標'); B.line(col(r, 1), C.o, '實際力'); const w = r.slice(200).map(a => a[1]); u.say(`接觸力 ${f1(min(...w))}～${f1(max(...w))} N` + (min(...w) < .01 ? '：有時完全離開桌面。' : '')); });
});
D('9.48', '環境越硬，力控制越容易晃', '同一組力控制增益，碰軟的沒問題，碰硬的就跳起來，因為整圈的增益也被環境剛性放大了。', u => {
  const ke = u.range('環境剛性', .5, 250, .5, 5, ' N/mm'), ki = u.range('力控制增益', .02, 1, .02, .3), d = u.range('延遲', 0, 60, 2, 20, ' ms'), g = u.cv(300);
  u.draw(() => { const dt = .001, q = Array(d.v + 1).fill(0); let x = 0, v = 0; const r = sim(3, dt, [0], () => { const F = max(0, ke.v * x); q.push(F); const f = q.shift(); v += dt * 60 * (ki.v * (10 - f) - v); x += v * dt; x = clamp(x, -5, 60); return F; }), P = g.plot({ ...wide(g), xr: [0, 3], yr: [0, 40], xl: '時間 (s)', yl: '接觸力 (N)' }); P.hl(10, '目標'); P.line(r, C.b, '實際力'); const z = r.slice(-800).map(a => a[1]), w = max(...z) - min(...z); u.say(`環境剛性 × 增益 = ${f2(ke.v * ki.v)} /s：` + (w > 4 ? '持續振盪或彈跳' : abs(z.at(-1) - 10) > 1 ? '很慢，還沒到' : '穩定')); });
});
D('9.77', '雙向遙操作：延遲讓力回授變得不穩', '操作者慢慢往前推主控端，遠端機器人跟著走，碰到牆後再壓 3 cm。牆的接觸力經過通訊延遲才傳回操作者手上。延遲大時，兩邊會互相推來推去。', u => {
  const dl = u.range('通訊延遲', 0, 100, 5, 30, ' ms'), bm = u.range('主控端虛擬阻尼', 0, 80, 5, 0, ' N·s/m'), g = u.cv(320);
  u.draw(() => {
    const h = 1e-4, n = round(dl.v / 1000 / h), qm = [], qf = [], r = [], fl = []; let xm = 0, vm = 0, xs = 0, vs = 0, bad = false;
    for (let i = 0; i < 40000; i++) { const t = i * h, tg = min(.13, .05 * t); qm.push([xm, vm]); const md = qm.length > n ? qm.shift() : [0, 0], Fe = xs > .1 ? 5000 * (xs - .1) : 0; qf.push(Fe); const Fd = qf.length > n ? qf.shift() : 0, am = 300 * (tg - xm) - 20 * vm - Fd - bm.v * vm, as = 400 * (md[0] - xs) + 40 * (md[1] - vs) - Fe; vm += am * h; xm += vm * h; vs += as * h; xs += vs * h; if (t > 3) fl.push(Fe); if (i % 50 === 0) r.push([t, xm * 100, xs * 100, Fe, Fd + bm.v * vm]); if (abs(xs) > 1) { bad = true; break; } }
    const A = g.plot({ ...pane(g, 0), xr: [0, 4], yr: [0, 16], xl: '時間 (s)', yl: '位置 (cm)' }); A.hl(10, '牆'); A.line(col(r, 1), C.b, '主控端'); A.line(col(r, 2), C.o, '機器人'); const B = g.plot({ ...pane(g, 1), xr: [0, 4], yr: [0, 60], xl: '時間 (s)', yl: '力 (N)' }); B.line(col(r, 3), C.o, '牆的接觸力', 1.5); B.line(col(r, 4), C.b, '操作者感到的力', 1.5, [5, 4]);
    const a = bad ? 0 : min(...fl), b = bad ? 0 : max(...fl); u.say((bad ? '失控了。' : b - a < 2 ? `接觸力穩定在 ${f1((a + b) / 2)} N。` : `最後 1 秒接觸力在 ${f1(a)}～${f1(b)} N 之間跳動：不穩定。`) + (bm.v ? `代價是手感變重：以 5 cm/s 移動時，手上要多出 ${f1(bm.v * .05)} N。` : ''));
  });
});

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

D('11.17', 'Chirp：從低音掃到高音，問出系統的脾氣', '輸入頻率慢慢升高。系統在某個頻率會反應特別大，那就是共振。', u => {
  const fn = u.range('共振頻率', 1, 8, .1, 4, ' Hz'), z = u.range('阻尼比', .01, .5, .01, .08), fe = u.range('掃到幾 Hz', 2, 15, .5, 10), g = u.cv(330);
  u.draw(() => { const w = 2 * PI * fn.v, r = sim(20, .002, [0, 0], (x, t, dt) => { const q = sin(2 * PI * (.5 * t + (fe.v - .5) * t * t / 40)); x[1] += dt * (w * w * (q - x[0]) - 2 * z.v * w * x[1]); x[0] += dt * x[1]; return [q, x[0]]; }).filter((_, i) => i % 3 === 0), p = wide(g), A = g.plot({ ...p, h: 75, xr: [0, 20], yr: [-1.2, 1.2], yl: '輸入' }); A.line(col(r, 1), C.b, '', 1); const m = max(1.2, ...r.map(a => abs(a[2]))) * 1.1, B = g.plot({ ...p, y: 150, h: 140, xr: [0, 20], yr: [-m, m], xl: '時間 (s)', yl: '輸出' }); B.line(col(r, 2), C.o, '', 1); const tc = (fn.v - .5) / (fe.v - .5) * 20; if (tc < 20) B.vl(tc, '掃到共振頻率'); else u.say(''); u.say(tc < 20 ? `在 ${f1(tc)} s 掃到 ${fn.v.toFixed(1)} Hz，最大輸出 ${f1(m / 1.1)} 倍` : '掃描範圍沒有涵蓋共振，這次實驗看不到它。'); });
});
D('11.23', '從階躍響應讀出 K、T、L', '灰點是一次階躍測試（輸入 1 V）的量測。調三個數字，讓藍線貼住灰點。打開輔助線，可以照內文的方法直接讀出答案。', u => {
  const K = u.range('K（最後變多少）', .5, 3, .05, 1.5), T = u.range('T（變得多快）', .05, .6, .01, .4, ' s'), L = u.range('L（多久才開始變）', 0, .2, .005, 0, ' s'), hp = u.check('顯示讀法輔助線'), g = u.cv(300), R = rng(23), data = seq(121, i => { const t = i * .01; return [t, (t < .05 ? 0 : 2 * (1 - exp(-(t - .05) / .2))) + .03 * R.n()]; });
  u.draw(() => {
    const m = t => t < L.v ? 0 : K.v * (1 - exp(-(t - L.v) / T.v)), e = sqrt(data.reduce((s, p) => s + (m(p[0]) - p[1]) ** 2, 0) / data.length), P = g.plot({ ...wide(g), xr: [0, 1.2], yr: [-.2, 3], xl: '時間 (s)', yl: '輸出' });
    if (hp.v) { P.hl(2, '最後停在 2，所以 K = 2'); P.hl(1.264, '63.2%：1.264'); P.vl(.05, 'L = 0.05'); P.vl(.25, '到 63.2%：0.25 s'); }
    data.forEach(p => P.pt(p[0], p[1], '#aaa', 3)); P.fn(m, C.b, '模型');
    u.say(`和量測的平均差距 ${f3(e)}${e < .05 ? '，貼得很好' : ''}。L / T = ${f2(L.v / T.v)}${L.v / T.v > .5 ? '，延遲相對大，比較難控制' : ''}。`);
  });
});
D('11.26', '從超越量反推阻尼比', '藍線是量到的階躍響應。程式找出最高點，用超越量反推 ζ。三種情況真實的 ζ 都是 0.3：純二階系統推得準；加了摩擦或多一個共振，公式就被騙了。', u => {
  const K = u.select('系統', ['純二階', '加庫侖摩擦', '多一個共振模態'], 0), n = u.range('量測雜訊', 0, .05, .005, 0), g = u.cv(300);
  u.draw(() => {
    const wn = 2 * PI, w2 = 3 * wn, dt = .0005, R = rng(4), ys = []; let x = 0, v = 0, x2 = 0, v2 = 0;
    for (let i = 0; i <= 6000; i++) {
      const a = wn * wn * (1 - x) - 2 * .3 * wn * v - (K.v === 1 ? .12 * wn * wn * Math.tanh(v / .01) : 0); v += a * dt; x += v * dt;
      if (K.v === 2) { v2 += (w2 * w2 * (1 - x2) - 2 * .03 * w2 * v2) * dt; x2 += v2 * dt; }
      if (i % 10 === 0) ys.push([i * dt, (K.v === 2 ? .7 * x + .3 * x2 : x) + n.v * R.n()]);
    }
    const fin = ys.slice(-100).reduce((s, p) => s + p[1], 0) / 100, top = ys.reduce((b, p) => p[1] > b[1] ? p : b), Mp = (top[1] - fin) / fin, L = Math.log(Mp), ze = Mp > 0 ? -L / sqrt(PI * PI + L * L) : 1;
    const P = g.plot({ ...wide(g), xr: [0, 3], yr: [0, 1.6], xl: '時間 (s)', yl: '位置' });
    P.line(ys, C.b, '量到的', 1.5); P.hl(fin, '最後的值'); P.hl(top[1], '最高點'); P.pt(top[0], top[1], C.o, 5);
    u.say(`超越量 ${f1(Mp * 100)}%，反推 ζ ≈ ${f2(ze)}（真實 0.30）。` + (K.v === 1 ? `而且停在 ${f3(fin)}，沒回到 1。` : ''));
  });
});
D('11.38', '混疊：取樣太慢，會看到假訊號', '藍線是真的，橘點是取樣。取樣頻率不到訊號頻率的 2 倍時，橘點連起來像另一個慢訊號。', u => {
  const f = u.range('訊號頻率', 1, 30, .5, 9, ' Hz'), fs = u.range('取樣頻率', 4, 60, 1, 10, ' Hz'), g = u.cv(290);
  u.draw(() => { const P = g.plot({ ...wide(g), xr: [0, 1], yr: [-1.2, 1.2], xl: '時間 (s)', yl: '訊號' }); P.line(seq(1001, i => [i / 1000, sin(2 * PI * f.v * i / 1000 + .6)]), C.pale, '真實', 1.5); const s = seq(floor(fs.v) + 1, i => [i / fs.v, sin(2 * PI * f.v * i / fs.v + .6)]); P.line(s, C.o, '取樣看到的'); s.forEach(a => P.pt(...a, C.o, 4)); const al = abs(f.v - round(f.v / fs.v) * fs.v); u.say(fs.v > 2 * f.v ? '取樣夠快，頻率正確。' : `取樣不足：${f.v} Hz 看起來像 ${f1(al)} Hz。`); });
});
D('11.43', '最小平方法：找出最合的直線', '拖動點，或放一個離譜的點。虛線是每點的誤差，直線會讓「誤差平方」總和最小。', u => {
  const rb = u.check('抗離群值（Huber 加權）'), g = u.cv(330); let pts = [], k = 0; const rs = () => { const R = rng(4); pts = seq(9, i => [.6 + i, 1 + .55 * (i + .6) + .4 * R.n()]); }; rs(); u.btn('加入離譜的點', () => { pts[7][1] = .5; }); u.btn('重來', rs); const o = () => ({ ...wide(g), xr: [0, 10], yr: [0, 8] }); u.drag((x, y, e) => { const p = o(), a = [(x - p.x) / p.w * 10, (p.y + p.h - y) / p.h * 8]; if (e === 'down') { k = 0; pts.forEach((q, i) => { if (hypot(q[0] - a[0], q[1] - a[1]) < hypot(pts[k][0] - a[0], pts[k][1] - a[1])) k = i; }); } pts[k] = [clamp(a[0], 0, 10), clamp(a[1], 0, 8)]; u.change(); }, true);
  u.draw(() => { let w = pts.map(() => 1), a = 0, b = 0; for (let n = 0; n < (rb.v ? 40 : 1); n++) { const S = w.reduce((s, v) => s + v, 0), mx = pts.reduce((s, p, i) => s + w[i] * p[0], 0) / S, my = pts.reduce((s, p, i) => s + w[i] * p[1], 0) / S; b = pts.reduce((s, p, i) => s + w[i] * (p[0] - mx) * (p[1] - my), 0) / (pts.reduce((s, p, i) => s + w[i] * (p[0] - mx) ** 2, 0) || 1); a = my - b * mx; w = pts.map(p => { const e = abs(p[1] - a - b * p[0]); return e < .4 ? 1 : .4 / e; }); } const P = g.plot({ ...o(), xl: '輸入', yl: '輸出' }); pts.forEach(p => g.ln(P.X(p[0]), P.Y(p[1]), P.X(p[0]), P.Y(a + b * p[0]), C.o, 1.5, [3, 3])); P.fn(x => a + b * x, C.b); pts.forEach(p => P.pt(...p, C.ink, 7)); u.say(`y = ${f2(a)} + ${f2(b)}x，誤差平方和 ${f2(pts.reduce((s, p) => s + (p[1] - a - b * p[0]) ** 2, 0))}`); });
});
D('11.49', '遺忘因子：要不要記得很久以前的資料', '第 10 秒質量突然改變。λ 越接近 1 記得越久，比較穩但反應慢。', u => {
  const l = u.range('遺忘因子 λ', .85, 1, .005, .97), n = u.range('量測雜訊', 0, 3, .1, 1), g = u.cv(310);
  u.draw(() => { const R = rng(8); let m = 1, P = 100; const r = seq(401, i => { const t = i * .05, tr = t < 10 ? 2 : 3, a = 2 * sin(1.7 * t) + sin(4.1 * t), F = tr * a + n.v * R.n(), K = P * a / (l.v + a * P * a); m += K * (F - m * a); P = min(1e5, (P - K * a * P) / l.v); return [t, tr, m]; }), p = g.plot({ ...wide(g), xr: [0, 20], yr: [0, 5], xl: '時間 (s)', yl: '質量 (kg)' }); p.line(col(r, 1), C.ink, '真實', 1.5, [5, 4]); p.line(col(r, 2), C.b, '估計'); u.say(`最後估計 ${f2(m)} kg（真實 3.00）。大約記得最近 ${l.v >= 1 ? '全部' : round(1 / (1 - l.v)) + ' 筆'}資料。`); });
});
D('11.86', 'Ziegler–Nichols：先調到剛好一直晃', '加大增益，找到振幅不變的那一點（臨界增益 Ku），再用公式換算 PID。', u => {
  const k = u.range('P 增益', .5, 12, .1, 3); let pid = false; u.btn('套用 ZN 公式 / 回到只用 P', () => pid = !pid); const g = u.cv(310), Ku = 8, Tu = 2 * PI / sqrt(3);
  u.draw(() => { const Kp = pid ? .6 * Ku : k.v, Ki = pid ? 1.2 * Ku / Tu : 0, Kd = pid ? .075 * Ku * Tu : 0, r = sim(20, .005, [0, 0, 0, 0], (x, t, dt) => { const e = 1 - x[0]; x[3] += e * dt; const q = Kp * e + Ki * x[3] - Kd * (x[1] - x[0]); x[2] += dt * (q - x[2]); x[1] += dt * (x[2] - x[1]); x[0] += dt * (x[1] - x[0]); return x[0]; }), P = g.plot({ ...wide(g), xr: [0, 20], yr: [-1, 3], xl: '時間 (s)', yl: '輸出' }); P.hl(1); P.line(r, C.b, '輸出'); u.say(pid ? `ZN 結果：Kp=${f2(Kp)}、Ki=${f2(Ki)}、Kd=${f2(Kd)}。通常反應快但超調偏大，還要再微調。` : k.v < 7.8 ? '晃動會慢慢消失，再加大。' : k.v <= 8.2 ? `找到了：Ku ≈ 8，週期 Tu ≈ ${f2(Tu)} s` : '晃動越來越大：超過臨界增益。'); });
});
D('11.87', '繼電器自動調參：讓系統自己晃給你看', '控制器只輸出 +d 或 −d，系統就會穩定地來回振盪。量出振幅 a 和週期 Pu，算出 Ku = 4d ÷ (πa)，再套公式得到 PID。這個系統真正的 Ku = 8、Pu = 3.63 s。', u => {
  const d = u.range('繼電器大小 d', .2, 2, .1, 1), rl = u.select('調參公式', ['Ziegler–Nichols（積極）', 'Tyreus–Luyben（保守）'], 0), g = u.cv(320);
  u.draw(() => {
    const h = .002, s = [], x = [0, 0, 0], ups = []; let uu = -d.v, hi = -9, lo = 9;
    for (let i = 0; i <= 15000; i++) { const t = i * h, y = x[2], nu = y < 0 ? d.v : -d.v; if (nu > 0 && uu < 0) ups.push(t); uu = nu; x[0] += h * (-x[0] + uu); x[1] += h * (-x[1] + x[0]); x[2] += h * (-x[2] + x[1]); if (t > 15) { hi = max(hi, y); lo = min(lo, y); } if (i % 10 === 0) s.push([t, y]); }
    const Pu = (ups.at(-1) - ups.at(-5)) / 4, a = (hi - lo) / 2, Ku = 4 * d.v / PI / a, [Kp, Ti, Td] = rl.v ? [Ku / 2.2, 2.2 * Pu, Pu / 6.3] : [.6 * Ku, Pu / 2, Pu / 8], z = [0, 0, 0], st = []; let I = 0, yp = 0, mx = 0;
    for (let i = 0; i <= 10000; i++) { const y = z[2], e = 1 - y; I += e * h; const q = Kp * (e + I / Ti - Td * (y - yp) / h); yp = y; z[0] += h * (-z[0] + q); z[1] += h * (-z[1] + z[0]); z[2] += h * (-z[2] + z[1]); mx = max(mx, y); if (i % 10 === 0) st.push([i * h, y]); }
    const A = g.plot({ ...pane(g, 0), xr: [0, 30], yr: [-.4, .4], xl: '時間 (s)', yl: '繼電器測試' }); A.line(s, C.o, '輸出 y'); A.hl(a, '振幅 a'); const B = g.plot({ ...pane(g, 1), xr: [0, 20], yr: [0, 1.8], xl: '時間 (s)', yl: '用算出的 PID' }); B.hl(1, '目標'); B.line(st, C.b, '階躍響應');
    u.say(`振幅 a = ${f3(a)}，週期 Pu = ${f2(Pu)} s → Ku = ${f2(Ku)}。得到 Kp = ${f2(Kp)}、Ti = ${f2(Ti)} s、Td = ${f2(Td)} s，階躍超調 ${f1(max(0, mx - 1) * 100)}%。`);
  });
});
D('11.117', '過度擬合：背答案不等於學會', '多項式次數太高會穿過每個訓練點，但在新資料上錯得離譜。', u => {
  const d = u.range('多項式次數', 1, 11, 1, 3), g = u.cv(330), R = rng(12), F = x => sin(2.2 * x) + .3 * x, tr = seq(12, i => { const x = -2 + 4 * (i + .5) / 12; return [x, F(x) + .25 * R.n()]; }), te = seq(60, i => { const x = -2 + 4 * (i + .5) / 60; return [x, F(x) + .25 * R.n()]; });
  // 用 Chebyshev 基底與正交化最小平方
  const bas = (x, n) => { const z = x / 2, T = [1, z]; for (let k = 2; k <= n; k++) T.push(2 * z * T[k - 1] - T[k - 2]); return T.slice(0, n + 1); };
  const fit = n => { const A = tr.map(p => bas(p[0], n)), m = n + 1, Q = [], Rr = seq(m, () => Array(m).fill(0)); for (let j = 0; j < m; j++) { let v = A.map(r => r[j]); for (let k = 0; k < j; k++) { Rr[k][j] = Q[k].reduce((s, q, i) => s + q * v[i], 0); v = v.map((a, i) => a - Rr[k][j] * Q[k][i]); } Rr[j][j] = hypot(...v); Q.push(v.map(a => a / Rr[j][j])); } const c = Q.map(q => q.reduce((s, a, i) => s + a * tr[i][1], 0)), w = Array(m).fill(0); for (let j = m - 1; j >= 0; j--) { w[j] = c[j]; for (let k = j + 1; k < m; k++) w[j] -= Rr[j][k] * w[k]; w[j] /= Rr[j][j]; } return x => bas(x, n).reduce((s, b, i) => s + b * w[i], 0); };
  const rm = (f, a) => sqrt(a.reduce((s, p) => s + (f(p[0]) - p[1]) ** 2, 0) / a.length), E = seq(11, i => { const f = fit(i + 1); return [i + 1, rm(f, tr), rm(f, te)]; });
  u.draw(() => { const f = fit(d.v), A = g.plot({ ...pane(g, 0), xr: [-2, 2], yr: [-3, 3], xl: '輸入', yl: '輸出' }); te.forEach(p => A.pt(...p, '#ddd', 4)); A.fn(f, C.b, '模型'); tr.forEach(p => A.pt(...p, C.ink, 5)); const B = g.plot({ ...pane(g, 1), xr: [1, 11], yr: [0, 1.2], xl: '次數', yl: '誤差' }); B.line(col(E, 1), C.b, '訓練'); B.line(col(E, 2), C.o, '新資料'); B.vl(d.v); u.say(`訓練誤差 ${f2(E[d.v - 1][1])}，新資料誤差 ${f2(E[d.v - 1][2])}`); });
});

D('12.12', '靈敏度：晃動經過回授，還剩幾成', '手持雲台：手在晃（灰色虛線），沒有回授時鏡頭就跟著這樣晃。藍線是有回授之後鏡頭實際的晃動。換不同快慢的晃動，看回授壓掉多少；下圖是 |S| 曲線，橘點是目前的快慢。', u => {
  const PER = [10, 2, 1, .5, .2, .1], T = u.select('手晃一次來回要', PER.map(v => v + ' 秒'), 1), K = u.range('控制器多用力 k', 5, 20, 5, 10), g = u.cv(360);
  u.draw(() => {
    const per = PER[T.v], k = K.v, w = 2 * PI / per, dt = .0005, tEnd = 3 + 5 * per, n = round(tEnd / dt), keep = 3 * per;
    const Sabs = w => { const q = 1 + .01 * w * w, a = 1 - k * .1 / q, b = -k / (w * q); return 1 / hypot(a, b); };
    let p = 0, v = 0, A = 0; const yd = [], dd = [];
    for (let i = 0; i < n; i++) { const t = i * dt, d = sin(w * t), y = p + d;
      if (t > tEnd - keep) { if (t > tEnd - 2 * per) A = max(A, abs(y)); if (i % max(1, round(per / 300 / dt)) === 0) { yd.push([t - (tEnd - keep), y]); dd.push([t - (tEnd - keep), d]); } }
      v += (-k * y - v) / .1 * dt; p += v * dt; }
    const P = g.plot({ ...wide(g, 30, 140), xr: [0, keep], yr: [-1.8, 1.8], xl: '時間 (s)', yl: '鏡頭角度' });
    P.line(dd, C.mute, '手晃（沒有回授時）', 1.5, [5, 4]); P.line(yd, C.b, '有回授', 2.5);
    const Q = g.plot({ ...wide(g, 222, 102), log: true, xr: [.05, 20], yr: [0, 2], xl: '晃動有多快（每秒來回幾次，對數）', yl: '|S|' });
    Q.fn(f => Sabs(2 * PI * f), C.ink, null, 2); Q.hl(1, '1：沒效果'); Q.pt(1 / per, Sabs(w), C.o, 6);
    const s = Sabs(w), msg = s > 1.15 ? '反而被放大了：控制器慢半拍，等它出力時晃動已經轉向，等於幫倒忙。' : s > .9 ? '差不多原封不動：晃得太快，控制器根本來不及反應。' : s < .5 ? '晃得慢，控制器來得及反應，大部分被壓掉。' : '壓掉了一部分。';
    u.say(`手晃 ±1；有回授後鏡頭晃 ±${f2(A)}，剩 ${round(A * 100)}%（|S| = ${f2(s)}）。${msg}`);
  });
});
D('12.13', '互補靈敏度：命令和假讀數，有幾成變成真的動作', '同一個雲台。灰色虛線是你給的命令（或勾選後：陀螺儀多報的假角度），藍線是鏡頭真正的動作。雲台分不出命令和假讀數，只看得到誤差，所以兩者傳過去的比例一樣，都是 |T|。', u => {
  const PER = [10, 2, 1, .5, .2, .1], T = u.select('一次來回要', PER.map(v => v + ' 秒'), 1), K = u.range('控制器多用力 k', 5, 20, 5, 10), N = u.check('改看感測器的假讀數'), g = u.cv(360);
  u.draw(() => {
    const per = PER[T.v], k = K.v, w = 2 * PI / per, dt = .0005, tEnd = 3 + 5 * per, n = round(tEnd / dt), keep = 3 * per;
    const LL = w => { const q = 1 + .01 * w * w; return [-k * .1 / q, -k / (w * q)]; }, Sabs = w => { const [a, b] = LL(w); return 1 / hypot(1 + a, b); }, Tabs = w => { const [a, b] = LL(w); return hypot(a, b) / hypot(1 + a, b); };
    let p = 0, v = 0, A = 0; const yd = [], dd = [];
    for (let i = 0; i < n; i++) { const t = i * dt, s = sin(w * t), r = N.v ? 0 : s, meas = N.v ? p + s : p;
      if (t > tEnd - keep) { if (t > tEnd - 2 * per) A = max(A, abs(p)); if (i % max(1, round(per / 300 / dt)) === 0) { yd.push([t - (tEnd - keep), p]); dd.push([t - (tEnd - keep), s]); } }
      v += (k * (r - meas) - v) / .1 * dt; p += v * dt; }
    const P = g.plot({ ...wide(g, 30, 140), xr: [0, keep], yr: [-1.8, 1.8], xl: '時間 (s)', yl: '鏡頭角度' });
    P.line(dd, C.mute, N.v ? '陀螺儀多報的假角度' : '命令', 1.5, [5, 4]); P.line(yd, C.b, '鏡頭真正的動作', 2.5);
    const Q = g.plot({ ...wide(g, 222, 102), log: true, xr: [.05, 20], yr: [0, 2], xl: '有多快（每秒來回幾次，對數）', yl: '' });
    Q.fn(f => Sabs(2 * PI * f), C.pale, '|S|', 2); Q.fn(f => Tabs(2 * PI * f), C.ink, '|T|', 2); Q.hl(1); Q.pt(1 / per, Tabs(w), C.o, 6);
    const t = Tabs(w), msg = N.v ? (t > 1.1 ? '假讀數變成比它還大的真偏差：雲台認真地去修正一個不存在的偏差，還修過頭。' : t > .9 ? '假讀數幾乎整個變成真的偏差：雲台認真地去修正一個不存在的偏差。' : t < .3 ? '假讀數太快，雲台來不及理，鏡頭不受影響。' : '假讀數有一部分變成真的偏差。') : (t > 1.1 ? '跟過頭了：鏡頭轉得比命令還大。' : t > .9 ? '雲台跟得上這個命令。' : t < .3 ? '命令太快，雲台跟不上，鏡頭幾乎不動。' : '只跟上一部分，而且慢半拍。');
    u.say(`${N.v ? '假讀數' : '命令'} ±1；鏡頭真正動了 ±${f2(A)}，是 ${round(A * 100)}%（|T| = ${f2(t)}，同一個快慢下 |S| = ${f2(Sabs(w))}）。${msg}`);
  });
});
D('12.16', '水床效應：這邊壓下去，那邊就凸起來', '想在低頻更能抵抗干擾（曲線壓低），高頻某處就一定會變差（凸起超過 0 dB）。', u => {
  const k = u.range('控制頻寬', .5, 20, .5, 4, ' rad/s'), t = u.range('延遲', 0, .1, .005, .03, ' s'), g = u.cv(310);
  u.draw(() => { const S = w => { const L = cmul(cdiv(cx(k.v), cmul([0, w], [1, w * .02])), [cos(w * t.v), -sin(w * t.v)]); return 20 * log10(1 / cabs(cadd(cx(1), L))); }, P = g.plot({ ...wide(g), xr: [.1, 200], log: 1, yr: [-40, 20], xl: '干擾頻率 (rad/s)', yl: '干擾剩下多少 (dB)' }); const px = seq(241, i => P.x + P.w * i / 240); P.clip(() => { for (const s of [1, -1]) g.path([[px[0], P.Y(0)], ...px.map(x => [x, P.Y(s > 0 ? max(0, S(P.iX(x))) : min(0, S(P.iX(x))))]), [px.at(-1), P.Y(0)]], null, 0, null, s > 0 ? 'rgba(244,114,48,.25)' : 'rgba(37,125,224,.15)', true); }); P.hl(0); P.fn(S, C.b, '靈敏度 |S|'); const m = max(...px.map(x => S(P.iX(x)))); u.say(`最糟的頻率會把干擾放大 ${f2(10 ** (m / 20))} 倍` + (k.v * (t.v + .02) > 1 ? '，裕度已經很小' : '')); });
});
D('12.22', '干擾觀測器：猜出外力，直接抵消', '有一個突然的固定力加上正弦力。打開 DOB，比較位置誤差；Q 濾波頻寬越高抵消越快，但雜訊也越多。', u => {
  const on = u.check('DOB', true), q = u.range('Q 濾波頻寬', 1, 100, 1, 25, ' rad/s'), n = u.range('量測雜訊', 0, 3, .1, .5), g = u.cv(330);
  u.draw(() => { const R = rng(2); let dh = 0, uu = 0, z = 0; const r = sim(8, .002, [0, 0], (x, t, dt) => { const d = (t > 1 ? 4 : 0) + (t > 3 ? 2 * sin(3 * t) : 0), vm = x[1] + n.v * .01 * R.n(); dh = on.v ? q.v * vm - z : 0; z += dt * q.v * (uu + dh); uu = -25 * x[0] - 10 * vm - dh; x[1] += dt * (uu + d); x[0] += dt * x[1]; return [x[0] * 100, d, dh]; }).filter((_, i) => i % 5 === 0); const A = g.plot({ ...pane(g, 0), xr: [0, 8], yr: [-15, 30], xl: '時間 (s)', yl: '位置誤差 (cm)' }); A.line(col(r, 1), C.b, '誤差'); const B = g.plot({ ...pane(g, 1), xr: [0, 8], yr: [-4, 10], xl: '時間 (s)', yl: '外力 (N)' }); B.line(col(r, 3), C.o, '估計', 1.5); B.line(col(r, 2), C.ink, '真實', 1.5, [5, 4]); u.say(`最大誤差 ${f1(max(...r.map(a => abs(a[1]))))} cm`); });
});
D('12.44', 'LuGre：真的滑動之前，摩擦像一個小彈簧', '用位移控制把物體來回推（每秒一次），畫出摩擦力和位置的關係。幅度很小時接觸面只有彈性變形（預滑動），摩擦和位移成正比；幅度大了才真正滑動。只看速度的靜態模型，一動就跳到最大。', u => {
  const A = u.range('來回幅度', 1, 60, 1, 5, ' μm'), md = u.select('模型', ['LuGre（多一個內部狀態）', '靜態模型（只看速度）'], 0), g = u.cv(320);
  u.draw(() => {
    const s0 = 1e5, s1 = 300, s2 = .4, Fc = 1, Fs = 1.5, vs = .001, w = 2 * PI, h = 1e-4, Am = A.v * 1e-6, r = []; let z = 0, mx = 0;
    for (let i = 0; i <= 20000; i++) { const t = i * h, x = Am * sin(w * t), v = Am * w * cos(w * t); let F; if (md.v) F = (v > 1e-12 ? Fc : v < -1e-12 ? -Fc : 0) + s2 * v; else { const gv = (Fc + (Fs - Fc) * exp(-((v / vs) ** 2))) / s0, dz = v - abs(v) * z / gv; z += dz * h; F = s0 * z + s1 * dz + s2 * v; } if (t >= 1) { mx = max(mx, abs(F)); if (i % 10 === 0) r.push([x * 1e6, F]); } }
    const P = g.plot({ ...wide(g), xr: [-A.v * 1.1, A.v * 1.1], yr: [-1.8, 1.8], xl: '位置 (μm)', yl: '摩擦力 (N)' }); P.hl(Fc, '動摩擦 Fc'); P.hl(-Fc); P.line(r, C.b, '摩擦力');
    u.say(`最大摩擦 ${f2(mx)} N。` + (md.v ? '靜態模型一動就跳到 ±Fc，不管幅度多小，也沒有預滑動。' : mx < .9 * Fc ? '幅度小：只有預滑動，摩擦像彈簧，來回幾乎走同一條斜線。' : '幅度夠大：真的滑動了，摩擦在上限附近變平，圖形變成一個框。'));
  });
});
D('12.52', 'ILC：同一個動作做很多次，越做越準', '機器人每次走同一條軌跡，中間 0.6～1.2 秒有一段固定的負載拖住它。每做完一次，就用這次的誤差修正下一次的前饋。一開始先自動做 6 次；改學習增益會從頭重新學。', u => {
  const Lg = u.range('學習增益 L', .2, 3, .1, 1), rd = u.check('每次再加不一樣的隨機外力'), g = u.cv(320), dt = .005, N = 400, R = rng(5), rf = t => (1 - cos(PI * t)) / 2; let uff, hist, last, prev, rv = false, lv = 1;
  const run = () => { const ph = [R() * 6, R() * 6, R() * 6], y = [], e = []; let x = 0; for (let k = 0; k <= N; k++) { const t = k * dt, r = rf(t); y.push([t, x]); e.push(r - x); const d = (t > .6 && t < 1.2 ? -.5 : 0) + (rd.v ? .8 * (sin(3 * t + ph[0]) + sin(7 * t + ph[1]) + sin(11 * t + ph[2])) / 3 : 0); x += dt * (-x + 3 * (r - x) + uff[k] + d) / .1; } prev = last; last = y; hist.push(sqrt(e.reduce((s, v) => s + v * v, 0) / (N + 1))); uff = uff.map((q, k) => q + Lg.v * e[min(N, k + 10)]); };
  const reset = () => { uff = seq(N + 1, () => 0); hist = []; last = prev = null; for (let i = 0; i < 6; i++) run(); }; reset();
  u.btn('再做一次', run); u.btn('連做 5 次', () => { for (let i = 0; i < 5; i++) run(); }); u.btn('重來', reset);
  u.draw(() => {
    if (rd.v !== rv || Lg.v !== lv) { rv = rd.v; lv = Lg.v; reset(); } const n = hist.length, A = g.plot({ ...pane(g, 0), xr: [0, 2], yr: [-.1, 1.2], xl: '時間 (s)', yl: '位置' }); A.vl(.6, '負載'); A.vl(1.2); A.fn(rf, C.axis, '目標', 2, [5, 4]); if (prev) A.line(prev, C.pale, '上一次'); A.line(last, C.b, `第 ${n} 次`);
    const B = g.plot({ ...pane(g, 1), xr: [1, max(10, n)], yr: [0, max(.25, ...hist) * 1.1], xl: '第幾次', yl: '誤差' }); B.line(hist.map((v, i) => [i + 1, v]), C.o, '每次的誤差'); hist.forEach((v, i) => B.pt(i + 1, v, C.o, 3));
    u.say(`第 ${n} 次：誤差 ${f3(hist[n - 1])}（第 1 次是 ${f3(hist[0])}）${n > 3 && hist[n - 1] > hist[n - 2] * 1.05 ? '。誤差又變大了：學習增益太大' : ''}`);
  });
});
D('12.63', '陷波濾波：只挖掉那個討厭的頻率', '馬達在 80 Hz 震動。陷波對準它，就能幾乎只消掉震動；低通則連有用訊號也延遲。', u => {
  const f0 = u.range('陷波頻率', 40, 140, 1, 60, ' Hz'), Q = u.range('Q（越大越窄）', .5, 10, .1, 2), m = u.select('濾波器', ['陷波', '低通 30 Hz'], 0), g = u.cv(330);
  u.draw(() => { const fs = 2000, w = 2 * PI * f0.v / fs, al = sin(w) / 2 / Q.v, a0 = 1 + al, b = [1 / a0, -2 * cos(w) / a0, 1 / a0], a = [-2 * cos(w) / a0, (1 - al) / a0]; let x1 = 0, x2 = 0, y1 = 0, y2 = 0, lp = 0; const k = 1 - exp(-2 * PI * 30 / fs), r = seq(1001, i => { const t = i / fs, s = sin(2 * PI * 4 * t), x = s + .6 * sin(2 * PI * 80 * t); let y; if (m.v) { lp += k * (x - lp); y = lp; } else { y = b[0] * x + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; } return [t, x, y, s]; }); const A = g.plot({ ...pane(g, 0), xr: [0, .5], yr: [-2, 2], xl: '時間 (s)', yl: '訊號' }); A.line(col(r, 1), '#ddd', '量測', 1); A.line(col(r, 3), C.ink, '真實', 1.5, [5, 4]); A.line(col(r, 2), C.b, '濾波後'); const H = f => { if (m.v) return -10 * log10(1 + (f / 30) ** 2); const z = [cos(2 * PI * f / fs), -sin(2 * PI * f / fs)], z2 = cmul(z, z), n = cadd(cadd(cx(b[0]), cmul(cx(b[1]), z)), cmul(cx(b[2]), z2)), d = cadd(cadd(cx(1), cmul(cx(a[0]), z)), cmul(cx(a[1]), z2)); return 20 * log10(max(1e-3, cabs(cdiv(n, d)))); }, B = g.plot({ ...pane(g, 1), xr: [1, 300], log: 1, yr: [-50, 10], xl: '頻率 (Hz)', yl: '增益 (dB)' }); B.fn(H, C.o, '濾波器'); B.vl(80, '震動'); const e = r.slice(400); u.say(`濾波後誤差 ${f3(sqrt(e.reduce((s, q) => s + (q[2] - q[3]) ** 2, 0) / e.length))}，80 Hz 衰減 ${f1(H(80))} dB`); });
});
D('12.66', '動態陷波：跟著轉速移動的濾波器', '陀螺儀量到的 = 機身真正的慢動作 + 螺旋槳的振動。這 2 秒內轉速從 80 Hz 加到 200 Hz。固定的陷波只擋得住 100 Hz 附近；動態陷波依照轉速估測移動中心頻率。', u => {
  const m = u.select('濾波方式', ['不濾波', '固定陷波 100 Hz', '動態陷波（跟著轉速）'], 2), er = u.range('轉速估測誤差', -30, 30, 1, 0, ' %'), g = u.cv(320);
  u.draw(() => {
    const fs = 2000, Q = 4, r = [], fr = [], nc = []; let x1 = 0, x2 = 0, y1 = 0, y2 = 0, ph = 0, s = 0, c = 0;
    for (let i = 0; i < 4000; i++) { const t = i / fs, fv = 80 + 60 * t, tr = .5 * sin(2 * PI * 2 * t); ph += 2 * PI * fv / fs; const xin = tr + .4 * sin(ph); let y = xin, f0 = 0;
      if (m.v) { f0 = m.v === 1 ? 100 : fv * (1 + er.v / 100); const w0 = 2 * PI * f0 / fs, al = sin(w0) / (2 * Q), a0 = 1 + al, k = -2 * cos(w0) / a0; y = (xin + x2) / a0 + k * x1 - k * y1 - (1 - al) / a0 * y2; x2 = x1; x1 = xin; y2 = y1; y1 = y; }
      if (t > .1) { s += (y - tr) ** 2; c++; } if (i % 4 === 0) { r.push([t, y]); fr.push([t, fv]); nc.push([t, f0]); } }
    const A = g.plot({ ...pane(g, 0), xr: [0, 2], yr: [-1.2, 1.2], xl: '時間 (s)', yl: '陀螺儀訊號' }); A.line(r, C.b, m.v ? '濾波後' : '原始', 1); A.fn(t => .5 * sin(2 * PI * 2 * t), C.ink, '機身真正的動作', 2, [5, 4]);
    const B = g.plot({ ...pane(g, 1), xr: [0, 2], yr: [0, 260], xl: '時間 (s)', yl: '頻率 (Hz)' }); B.line(fr, C.o, '螺旋槳振動'); if (m.v) B.line(nc, C.b, '陷波中心', 2, [5, 4]);
    u.say(`殘留振動（濾波後和真正動作的差）約 ${f3(sqrt(s / c))}` + (m.v === 2 && er.v ? '。轉速估錯，陷波就對不準振動。' : '。'));
  });
});
D('12.75', '調諧質量阻尼器：用小重物幫大樓止晃', '在主體上加一個調好頻率的小重物，它會代替主體晃。頻率沒調準就沒效果。', u => {
  const mu = u.range('小重物比例', 0, .2, .01, .05), f = u.range('小重物頻率 / 主體頻率', .6, 1.4, .01, .95), z = u.range('小重物阻尼比', .01, .4, .01, .13), w0 = u.range('外力頻率 / 主體頻率', .5, 1.5, .01, 1), g = u.cv(440); let ph = 0;
  u.loop(dt => { const Xc = w => { const a = [1 - w * w, 2 * .01 * w]; if (mu.v < 1e-9) return [cdiv(cx(1), a), null]; const kz = [f.v ** 2, 2 * z.v * f.v * w], den = [kz[0] - w * w, kz[1]], X = cdiv(cx(1), cadd(a, cmul(cx(mu.v), cdiv(cmul(cx(-w * w), kz), den)))); return [X, cmul(X, cdiv(kz, den))]; }, H = w => { const a = [1 - w * w, 2 * .01 * w]; if (mu.v < 1e-9) return 1 / cabs(a); const kz = [f.v ** 2, 2 * z.v * f.v * w], den = [kz[0] - w * w, kz[1]], add = cmul(cx(mu.v), cdiv(cmul(cx(-w * w), kz), den)); return 1 / cabs(cadd(a, add)); }, P = g.plot({ ...wide(g, 180), xr: [.5, 1.5], yr: [0, 25], xl: '外力頻率 / 主體頻率', yl: '晃動倍數' }); P.fn(w => 1 / cabs([1 - w * w, .02 * w]), C.axis, '沒有小重物', 2, [5, 4]); P.fn(H, C.b, '有小重物'); P.vl(w0.v, '外力頻率'); P.pt(w0.v, min(25, H(w0.v)), C.b);
    ph += dt * 2 * PI * .8 * w0.v; const re = q => cabs(q) * cos(ph + carg(q)), [X1, Y1] = Xc(w0.v), X0 = cdiv(cx(1), [1 - w0.v ** 2, .02 * w0.v]); g.ln(20, 125, g.W - 20, 125, C.axis, 2);
    [[X0, null, '沒有小重物'], [X1, Y1, '有小重物']].forEach(([X, Y, n], i) => { const bx = g.W * (i ? .7 : .3), d = clamp(re(X) * .8, -60, 60); g.path([[bx - 18, 125], [bx + 18, 125], [bx + 18 + d, 40], [bx - 18 + d, 40]], C.ink, 1.5, null, '#e8eef6', true); if (Y) g.rect(bx + clamp(re(Y) * .8, -70, 70) - 9, 22, 18, 18, C.o); g.txt(`${n}：晃 ${f1(cabs(X))} 倍`, bx, 142, { a: 'center', z: 12 }); }); u.say(`最大晃動 ${f1(max(...seq(501, i => H(.5 + i / 500))))} 倍（沒裝時 50 倍）`); });
});
D('12.79', 'ZV 整形：分兩步走，晃動互相抵消', '吊車急停會讓貨物晃。把一次動作拆成相隔半個週期的兩次，後一次的晃動剛好抵消前一次。', u => {
  const on = u.check('啟用 ZV 整形'), er = u.range('頻率估計誤差', -40, 40, 1, 0, '%'), g = u.cv(380); let t = 0; u.btn('再走一次', () => t = 0); const W = 2 * PI * .5;
  const sh = () => PI / (W * (1 + er.v / 100)), bas = x => x < 0 ? 0 : x < 1 ? x / 1 : 1, cart = x => on.v ? .5 * bas(x) + .5 * bas(x - sh()) : bas(x);
  u.loop(dt => { t += dt; if (t > 9) t = 0; const r = sim(8, .01, [0, 0], (x, q, h) => { const a = (cart(q + h) - 2 * cart(q) + cart(q - h)) / h / h; x[1] += h * (-W * W * x[0] - a * .6); x[0] += h * x[1]; return [cart(q), x[0]]; }), i = min(800, floor(t * 100)), X = 80 + r[i][1] * (g.W - 160), a = clamp(r[i][2] * 1.2, -1, 1); g.ln(20, 24, g.W - 20, 24, C.axis, 3); g.rect(X - 25, 14, 50, 20, C.b); const lx = X + 140 * sin(a), ly = 34 + 140 * cos(a); g.ln(X, 34, lx, ly, C.ink, 2); g.rect(lx - 16, ly, 32, 26, C.o); const P = g.plot({ ...wide(g, 240, 100), xr: [0, 8], yr: [-.6, .6], xl: '時間 (s)', yl: '擺動' }); P.line(col(r, 2), C.b, '貨物擺動'); P.vl(min(8, t)); const e = r.filter(q => q[0] > 3); u.say(`停下後最大擺動 ${f3(max(...e.map(q => abs(q[2]))))}`); });
});
D('12.94', '抖振：控制器切換太快', '理想的滑模會不停左右切換。用一個小的邊界層換成平滑控制，會少抖很多，但留下一點誤差。', u => {
  const ph = u.range('邊界層厚度', 0, .5, .01, 0), d = u.range('致動器延遲', 0, 40, 2, 10, ' ms'), g = u.cv(320);
  u.draw(() => { const q = Array(d.v + 1).fill(0), r = sim(3, .001, [1, 0], (x, t, dt) => { const s = x[1] + 3 * x[0], c = -8 * (ph.v > 0 ? clamp(s / ph.v, -1, 1) : sign(s)); q.push(c); const a = q.shift(); x[1] += dt * (a + 2); x[0] += dt * x[1]; return [x[0], a]; }).filter((_, i) => i % 2 === 0), A = g.plot({ ...pane(g, 0), xr: [0, 3], yr: [-.3, 1.1], xl: '時間 (s)', yl: '誤差' }); A.line(col(r, 1), C.b, '誤差'); const B = g.plot({ ...pane(g, 1), xr: [0, 3], yr: [-10, 10], xl: '時間 (s)', yl: '控制' }); B.line(col(r, 2), C.o, 'u', 1); let n = 0; for (let i = 1; i < r.length; i++) if (r[i][2] * r[i - 1][2] < 0) n++; u.say(`3 秒內方向切換 ${n} 次，最後誤差 ${f3(r.at(-1)[1])}`); });
});
D('12.143', '蒙地卡羅：隨機換參數試 200 次', '真實機器人每台都有差。讓質量、阻尼、延遲隨機變動，看同一組控制器有幾次失敗。', u => {
  const kp = u.range('Kp', 2, 40, 1, 16), kd = u.range('Kd', 1, 20, .5, 5), v = u.range('參數變動', 0, 60, 1, 30, '%'); let sd = 1; u.btn('重新抽樣', () => sd++); const g = u.cv(320);
  u.draw(() => { const R = rng(sd); let bad = 0, os = [], A = g.plot({ ...wide(g), xr: [0, 5], yr: [-.5, 2.5], xl: '時間 (s)', yl: '步階響應' }); A.hl(1); for (let k = 0; k < 200; k++) { const j = () => 1 + v.v / 100 * (2 * R() - 1), m = j(), b = .5 * j(), n = round(8 * j()), q = Array(n + 1).fill(0), r = sim(5, .01, [0, 0], (x, t, dt) => { q.push(kp.v * (1 - x[0]) - kd.v * x[1]); x[1] += dt * (q.shift() - b * x[1]) / m; x[0] += dt * x[1]; return x[0]; }); const o = max(...r.map(a => a[1])) - 1, ok = isFinite(r.at(-1)[1]) && o < .5 && max(...r.slice(-100).map(a => abs(a[1] - 1))) < .05; if (!ok) bad++; os.push(o); A.clip(() => g.path(r.filter((_, i) => i % 3 === 0).map(a => [A.X(a[0]), A.Y(clamp(a[1], -9, 9))]), ok ? 'rgba(37,125,224,.18)' : 'rgba(208,59,59,.35)', 1)); } os.sort((a, b) => a - b); u.say(`200 次中失敗 ${bad} 次（紅線：超調超過 50% 或沒停穩）；95% 的情況超調小於 ${os[190] > 10 ? '極大' : round(max(0, os[190]) * 100) + '%'}`); });
});

D('13.12', '延遲與抖動：晚一點、忽快忽慢，會怎樣', '同一組控制增益，只改時間品質。晃動變大不一定是增益錯，可能是資料來得太晚。', u => {
  const d = u.range('延遲', 0, 60, 1, 5, ' ms'), j = u.range('Jitter', 0, 40, 1, 0, ' ms'), g = u.cv(310);
  u.draw(() => { const R = rng(6), H = []; let uq = 0, next = 0, y0 = 0; const r = sim(4, .001, [0, 0], (x, t, dt) => { H.push(x.slice()); if (t >= next - 1e-9) { const o = H[max(0, H.length - 1 - round(d.v + j.v * R()))]; uq = 225 * (1 - o[0]) - 22 * o[1]; next += .01 + j.v / 1000 * R(); } x[1] += uq * dt; x[0] += x[1] * dt; return [x[0], uq]; }).filter((_, i) => i % 4 === 0), A = g.plot({ ...wide(g), xr: [0, 4], yr: [0, 2], xl: '時間 (s)', yl: '位置' }); A.hl(1); A.line(col(r, 1), C.b, '位置'); const w = max(...r.slice(-250).map(a => abs(a[1] - 1))); u.say(`最後 1 秒的晃動 ${w > 5 ? '已失控' : f3(w)}`); });
});
D('13.37', '排班：誰先用 CPU', '三個工作各有週期與所需時間。RMS 讓週期短的優先；EDF 讓期限最近的優先。紅框代表趕不上期限。', u => {
  const a = u.range('A 所需（週期 4）', .5, 3, .25, 1, ' ms'), b = u.range('B 所需（週期 6）', .5, 4, .25, 2, ' ms'), c = u.range('C 所需（週期 12）', .5, 6, .25, 3, ' ms'), m = u.select('方法', ['RMS', 'EDF'], 0), g = u.cv(250); let pl = 0; u.onch = () => { pl = 0; };
  u.loop(dt => { const T = [4, 6, 12], E = [a.v, b.v, c.v], q = .25, jobs = [], cl = [C.b, C.o, C.g], X = t => 40 + t / 24 * (g.W - 60), miss = []; for (let i = 0; i <= 24; i += 4) { g.ln(X(i), 10, X(i), 205, C.grid, 1); g.txt(i + ' ms', X(i), 220, { a: 'center', z: 11, c: C.mute }); } T.forEach((_, i) => { g.txt('ABC'[i], 16, 40 + i * 65, { b: 1 }); g.ln(40, 65 + i * 65, g.W - 20, 65 + i * 65, C.axis, 1); }); for (let k = 0; k < 24 / q; k++) { const t = k * q; T.forEach((p, i) => { if (abs(t / p - round(t / p)) < 1e-9) { const old = jobs.find(j => j.i === i && j.left > 1e-9); if (old) { miss.push([i, t]); old.left = 0; } jobs.push({ i, left: E[i], dl: t + p }); g.ln(X(t), 65 + i * 65, X(t), 28 + i * 65, cl[i], 2); } }); const rd = jobs.filter(j => j.left > 1e-9).sort((x, y) => m.v ? x.dl - y.dl || x.i - y.i : x.i - y.i); if (rd[0]) { g.rect(X(t), 40 + rd[0].i * 65, X(q) - X(0) + .5, 25, cl[rd[0].i]); rd[0].left -= q; } } jobs.filter(j => j.dl <= 24 && j.left > 1e-9).forEach(j => miss.push([j.i, 24])); miss.forEach(([i, t]) => { g.rect(X(t) - 9, 30 + i * 65, 18, 36, null, C.r); g.txt('✗', X(t), 24 + i * 65, { a: 'center', c: C.r }); }); pl += dt; if (pl > 7.5) pl = 0; const tp = u.paused && !u.played ? 24 : min(24, pl * 4); if (tp < 24) { g.rect(X(tp), 8, X(24) - X(tp) + 12, 200, 'rgba(255,255,255,.8)'); g.ln(X(tp), 8, X(tp), 208, C.ink, 1.5); } const U = E.reduce((s, e, i) => s + e / T[i], 0); u.say(`CPU 使用率 ${round(U * 100)}%，${miss.length ? `有 ${miss.length} 次超過期限` : '全部準時'}。EDF 在 100% 以內都排得下；RMS 只保證約 78%（三個工作）。`); });
});
D('13.39', '優先權反轉：重要的反而等最久', '低優先工作拿著鑰匙，高優先在等它；這時中優先插隊，高優先就被拖累。打開「優先權繼承」解決。', u => {
  const pi = u.check('優先權繼承'), ml = u.range('中優先工作長度', 1, 10, 1, 6, ' ms'), g = u.cv(250); let pl = 0; u.onch = () => { pl = 0; };
  u.loop(dt => { const q = .5, J = [{ n: '高', r: 3, e: [1, 2, 1], c: C.b }, { n: '中', r: 4, e: [ml.v, 0, 0], c: C.o }, { n: '低', r: 0, e: [1, 4, 1], c: C.g }], X = t => 46 + t / 24 * (g.W - 62); let lock = null, fin = null; J.forEach((j, i) => { j.s = 0; j.l = j.e[0]; g.txt(j.n, 16, 40 + i * 65, { b: 1 }); g.ln(46, 60 + i * 65, g.W - 16, 60 + i * 65, C.axis, 1); g.ln(X(j.r), 60 + i * 65, X(j.r), 18 + i * 65, j.c, 2); }); for (let t = 0; t < 24; t += q) { for (const j of J) while (j.s < 3 && j.l <= 1e-9) { if (j.s === 1 && lock === j) lock = null; j.s++; j.l = j.e[j.s] || 0; } if (J[0].s >= 3 && fin === null) fin = t; const rd = J.filter(j => j.r <= t && j.s < 3), blk = j => j.s === 1 && lock && lock !== j, pr = j => pi.v && lock === j && rd.some(h => blk(h) && J.indexOf(h) < J.indexOf(j)) ? -1 : J.indexOf(j); const run = rd.filter(j => !blk(j)).sort((x, y) => pr(x) - pr(y))[0]; rd.filter(blk).forEach(j => g.rect(X(t), 35 + J.indexOf(j) * 65, X(q) - X(0) + .5, 25, '#f3b5b5')); if (run) { if (run.s === 1) lock = run; const i = J.indexOf(run); g.rect(X(t), 35 + i * 65, X(q) - X(0) + .5, 25, run.c); if (run.s === 1) g.rect(X(t), 35 + i * 65, X(q) - X(0) + .5, 6, C.ink); run.l -= q; } } if (fin === null && J[0].s >= 3) fin = 24; pl += dt; if (pl > 7.5) pl = 0; const tp = u.paused && !u.played ? 24 : min(24, pl * 4); if (tp < 24) { g.rect(X(tp), 12, X(24) - X(tp) + 12, 186, 'rgba(255,255,255,.8)'); g.ln(X(tp), 12, X(tp), 198, C.ink, 1.5); } g.txt('黑邊＝拿著鑰匙　淡紅＝被卡住', 46, 232, { z: 12, c: C.mute }); u.say(`高優先工作從第 3 ms 開始，花了 ${f1((fin ?? 24) - 3)} ms 才完成（不受干擾只要 4 ms）。`); });
});
D('13.52', 'CAN 仲裁：數字越小越先講', '三個節點同時送訊息，從最高位元開始比。送 1 卻看到匯流排是 0 的節點就自動退出。', u => {
  const ids = [u.range('節點 A', 0, 2047, 1, 1320), u.range('節點 B', 0, 2047, 1, 1285), u.range('節點 C', 0, 2047, 1, 1289)], g = u.cv(240); let pl = 0; u.onch = () => { pl = 0; }; u.btn('重播', () => { });
  u.loop(dt => { pl += dt; if (pl > 8.6) pl = 0; const sh = u.paused && !u.played ? 11 : min(11, floor(pl / .6)), bits = ids.map(i => seq(11, k => i.v >> (10 - k) & 1)), on = [1, 1, 1], lost = [], w = (g.W - 90) / 11; seq(11, k => { const b = min(...bits.map((x, i) => on[i] ? x[k] : 1)); bits.forEach((x, i) => { const X = 76 + k * w, Y = 20 + i * 48; if (k >= sh) { if (on[i] && x[k] > b) { on[i] = 0; lost[i] = k; } return; } if (!on[i] && k === lost[i] + 1) g.txt('退出', X + 4, Y + 17, { z: 12, c: C.r }); if (on[i]) { g.rect(X, Y, w - 3, 34, x[k] ? '#fff' : C.pale, C.axis); g.txt(x[k], X + w / 2 - 1, Y + 17, { a: 'center' }); if (x[k] > b) { on[i] = 0; lost[i] = k; g.rect(X, Y, w - 3, 34, null, C.r); } } }); if (k >= sh) return; g.rect(76 + k * w, 172, w - 3, 34, b ? '#fff' : C.b, C.axis); g.txt(b, 76 + k * w + w / 2 - 1, 189, { a: 'center', c: b ? C.ink : '#fff' }); if (k === sh - 1 && sh < 11) g.rect(74 + k * w, 14, w + 1, 196, null, C.o); }); g.txt(sh < 11 ? `已比 ${sh} 位（共 11 位）` : '11 位都比完了', 76, 226, { z: 12, c: C.mute });['節點 A', '節點 B', '節點 C'].forEach((n, i) => g.txt(n, 8, 37 + i * 48)); g.txt('匯流排', 8, 189, { b: 1 }); const win = 'ABC'.split('').filter((_, i) => on[i]); u.say(win.length > 1 ? `${win.join('、')} 的 ID 相同：真實系統不允許這樣設定。` : `節點 ${win[0]} 獲勝（ID 最小）。` + lost.map((k, i) => k !== undefined ? ` ${'ABC'[i]} 在第 ${k + 1} 位退出。` : '').join('')); });
});
D('13.67', '環形緩衝區：寫到底就繞回開頭', '一方把資料寫進格子，另一方依序拿走，寫到最後一格就繞回第一格。寫得比讀得快時緩衝區會滿；滿了要怎麼辦，必須事先決定。', u => {
  const wr = u.range('寫入速度', .5, 8, .5, 3, ' 筆/秒'), rr = u.range('讀取速度', .5, 8, .5, 2, ' 筆/秒'), pol = u.select('滿了怎麼辦', ['覆蓋最舊的', '丟掉新的', '報錯並停止'], 0), g = u.cv(270), n = 8; let S;
  const reset = () => { S = { buf: Array(n).fill(null), w: 0, r: 0, cnt: 0, seq: 0, ta: 0, tb: 0, got: 0, lo: 0, ln: 0, err: false, last: null }; }; reset(); u.btn('清空重來', reset);
  u.loop(dt => {
    if (!S.err) { S.ta += dt * wr.v; S.tb += dt * rr.v; while (S.ta >= 1) { S.ta--; S.seq++; if (S.cnt === n) { if (pol.v === 0) { S.r = (S.r + 1) % n; S.cnt--; S.lo++; } else if (pol.v === 1) { S.ln++; continue; } else { S.err = true; break; } } S.buf[S.w] = S.seq; S.w = (S.w + 1) % n; S.cnt++; } while (S.tb >= 1) { S.tb--; if (S.cnt) { S.last = S.buf[S.r]; S.buf[S.r] = null; S.r = (S.r + 1) % n; S.cnt--; S.got++; } } }
    const cx0 = g.W * .27, cy = 135, R0 = 88, at = i => -PI / 2 + i * 2 * PI / n;
    for (let i = 0; i < n; i++) { const x = cx0 + R0 * cos(at(i)), y = cy + R0 * sin(at(i)), v = S.buf[i]; g.rect(x - 22, y - 15, 44, 30, v === null ? '#fff' : C.pale, C.axis); g.txt(v === null ? '' : '#' + v, x, y, { a: 'center', z: 12 }); g.txt(String(i), x, y + (sin(at(i)) > .3 ? 26 : -24), { a: 'center', z: 10, c: C.mute }); }
    const ptr = (i, lab, col, k) => { const x = cx0 + (R0 - 44 - k * 14) * cos(at(i)), y = cy + (R0 - 44 - k * 14) * sin(at(i)); g.arrow(cx0 + (R0 - 70) * cos(at(i)) * (k ? .2 : 1), cy + (R0 - 70) * sin(at(i)) * (k ? .2 : 1), x, y, col, 2); g.txt(lab, x + (k ? -10 : 10), y, { a: 'center', z: 11, b: 1, c: col }); };
    ptr(S.w, '寫', C.o, 0); ptr(S.r, '讀', C.b, 1);
    const X = g.W * .56; [[`已寫入 ${S.seq} 筆`, C.ink], [`已讀出 ${S.got} 筆${S.last ? `（最後讀到 #${S.last}）` : ''}`, C.ink], [`被覆蓋的舊資料 ${S.lo} 筆`, S.lo ? C.r : C.mute], [`被丟掉的新資料 ${S.ln} 筆`, S.ln ? C.r : C.mute], [S.err ? '狀態：已滿，報錯並停止' : `狀態：${S.cnt} / ${n} 格有資料`, S.err ? C.r : C.ink]].forEach(([t, c], i) => g.txt(t, X, 60 + i * 30, { z: 13, c }));
    u.say(`寫入 ${S.seq} 筆、讀出 ${S.got} 筆。` + (S.err ? '緩衝區滿了，系統報錯並停止，要處理後才能再開始。' : pol.v === 0 ? (S.lo ? `讀到的都是比較新的資料，但有 ${S.lo} 筆舊資料還沒被讀就被蓋掉了。` : '目前沒有資料遺失。') : (S.ln ? `緩衝區保留舊資料，新來的 ${S.ln} 筆被丟掉，讀到的資料會越來越舊。` : '目前沒有資料遺失。')));
  });
});
D('13.103', '心跳：還活著，不代表還在正常工作', '三個關節控制器每 0.5 秒送一次心跳給監控端。試試讓 2 號斷線，或讓 3 號程式卡住、心跳照送。', u => {
  const to = u.range('逾時門檻', .6, 3, .1, 1.5, ' s'), fr = u.check('也檢查資料有沒有更新'), g = u.cv(250); let T, md, nx, hb, dc, sq, seen, pk;
  const reset = () => { T = 0; md = [0, 0, 0]; nx = [.1, .27, .43]; hb = [0, 0, 0]; dc = [0, 0, 0]; sq = [0, 0, 0]; seen = [0, 0, 0]; pk = []; }; reset();
  u.btn('2 號斷線', () => { md[1] = 1; }); u.btn('3 號卡住（心跳照送）', () => { md[2] = 2; }); u.btn('全部恢復', () => { md = [0, 0, 0]; });
  u.loop(dt => {
    T += dt; for (let i = 0; i < 3; i++) if (T >= nx[i]) { nx[i] += .5; if (md[i] !== 1) { if (md[i] === 0) sq[i]++; pk.push({ i, t0: T, s: sq[i] }); } }
    pk = pk.filter(p => { if (T - p.t0 < .3) return true; hb[p.i] = T; if (p.s !== seen[p.i]) { seen[p.i] = p.s; dc[p.i] = T; } return false; });
    const sx = g.W - 190, ys = [45, 125, 205], st = [0, 1, 2].map(i => T - hb[i] > to.v ? 2 : fr.v && T - dc[i] > to.v ? 1 : 0), name = ['正常', '有心跳但資料沒更新', '逾時'];
    g.rect(sx, 12, 175, 226, '#f6f6f6', C.axis); g.txt('監控端', sx + 10, 26, { b: 1, z: 12 });
    ys.forEach((y, i) => { g.rect(16, y - 22, 112, 44, '#fff', C.axis); g.txt(`關節控制器 ${i + 1}`, 24, y - 7, { z: 12 }); g.txt(['運作中', '斷線', '程式卡住'][md[i]], 24, y + 10, { z: 11, c: md[i] ? C.r : C.mute }); g.ln(128, y, sx, y, C.grid, 2);
      g.txt(name[st[i]], sx + 10, y - 4, { z: 12, b: 1, c: [C.g, C.o, C.r][st[i]] }); g.txt(`心跳 ${f1(T - hb[i])} s 前${fr.v ? `，資料 ${f1(T - dc[i])} s 前` : ''}`, sx + 10, y + 13, { z: 11, c: C.mute }); });
    pk.forEach(p => g.dot(lerp(128, sx, (T - p.t0) / .3), ys[p.i], 5, p.s === seen[p.i] && md[p.i] === 2 ? C.o : C.b));
    const hid = [0, 1, 2].filter(i => md[i] === 2 && st[i] === 0).map(i => i + 1 + ' 號');
    u.say('監控端判斷：' + st.map((s, i) => i + 1 + ' 號' + name[s]).join('，') + (hid.length ? `。${hid.join('、')}其實卡住了，只看心跳發現不了。` : '。'));
  });
});
D('13.124', '安全狀態機：出事時該怎麼辦', '按按鈕製造事件。注意：有些錯誤只降速，有些要受控停止；停止後必須人工重設才能再動。', u => {
  const S = ['待機', '運轉', '降級', '受控停止', '緊急停止'], P = [[.12, .5], [.36, .5], [.62, .22], [.62, .72], [.88, .5]]; let s = 0, log = '系統待機中。'; const go = (f, t, m) => () => { if (f.includes(s)) { s = t; log = m; } else log = `目前是「${S[s]}」，這個事件不改變狀態。`; };
  u.btn('啟動', go([0], 1, '自檢通過，開始運轉。')); u.btn('溫度偏高', go([1], 2, '降低速度繼續工作。')); u.btn('溫度恢復', go([2], 1, '恢復正常速度。')); u.btn('通訊中斷', go([1, 2], 3, '收不到命令，沿安全軌跡減速停下。')); u.btn('急停', go([0, 1, 2, 3], 4, '按下急停：立刻執行停止程序。')); u.btn('人工檢查後重設', go([3, 4], 0, '確認安全，回到待機。')); const g = u.cv(250), E = [[0, 1], [1, 2], [1, 3], [2, 3], [2, 4], [1, 4], [3, 4]];
  u.draw(() => { const o = i => [P[i][0] * g.W, P[i][1] * 230 + 8]; E.forEach(([a, b]) => { const p = o(a), q = o(b), d = hypot(q[0] - p[0], q[1] - p[1]), k = 46 / d; g.arrow(lerp(p[0], q[0], k), lerp(p[1], q[1], k), lerp(q[0], p[0], k), lerp(q[1], p[1], k), C.axis, 1.5); }); S.forEach((n, i) => { const [x, y] = o(i); g.circ(x, y, 42, i === s ? C.ink : C.axis, i === s ? 3 : 1, i === s ? ['#eee', '#bfe8d9', '#ffe6b3', '#ffd0b5', '#f3b5b5'][i] : '#fff'); g.txt(n, x, y, { a: 'center', b: i === s }); }); u.say(`狀態：${S[s]}。${log}`); });
});
D('13.137', '停止距離：反應時間也要算進去', '速度變 2 倍，煞車距離變 4 倍。還要加上感測與運算延遲那段時間走的路。', u => {
  const v = u.range('速度', .2, 4, .1, 1.5, ' m/s'), a = u.range('煞車能力', .5, 5, .1, 2, ' m/s²'), t = u.range('反應時間', 0, 1, .05, .3, ' s'), d = u.range('障礙距離', .5, 8, .1, 2.5, ' m'), g = u.cv(200); let pl = 0; u.onch = () => { pl = 0; };
  u.loop(dt => { const r = v.v * t.v, b = v.v ** 2 / 2 / a.v, k = (g.W - 110) / 10, X = x => 80 + x * k, ts = v.v / a.v; pl += dt; if (pl > t.v + ts + 1.5) pl = 0; const t2 = clamp(pl - t.v, 0, ts), x = min(d.v, pl < t.v ? v.v * pl : r + v.v * t2 - a.v * t2 * t2 / 2), hit = x >= d.v - 1e-9, sp = hit ? 0 : pl < t.v ? v.v : v.v - a.v * t2; g.ln(20, 110, g.W - 10, 110, C.axis, 2); g.rect(X(0), 118, r * k, 16, C.o); g.rect(X(r), 118, b * k, 16, C.v); if (r * k > 60) g.txt('反應', X(r / 2), 148, { a: 'center', z: 12 }); if (b * k > 30) g.txt('煞車', X(r + b / 2), 148, { a: 'center', z: 12 }); g.rect(X(d.v), 40, 12, 70, '#888'); g.txt('障礙', X(d.v) + 6, 28, { a: 'center', z: 12 }); g.rect(X(x) - 60, 75, 60, 34, C.b); if (hit) g.txt('撞上！', X(d.v) - 4, 62, { a: 'right', c: C.r, b: 1 }); g.txt(`${hit ? '撞上了' : pl < t.v ? '看到障礙，還沒反應過來' : sp > 1e-9 ? '煞車中' : '停住了'}　速度 ${f2(sp)} m/s`, 20, 178, { z: 12, c: C.mute }); u.say(`反應 ${f2(r)} + 煞車 ${f2(b)} = ${f2(r + b)} m：${r + b < d.v ? `停得下來，剩 ${f2(d.v - r - b)} m` : '會撞上！最高只能開 ' + f2(-a.v * t.v + sqrt((a.v * t.v) ** 2 + 2 * a.v * d.v)) + ' m/s'}`); });
});
D('13.141', 'Simplex：平常用快的，快出事時換穩的', '小車要停在牆前 0.5 m。按「讓高性能控制器失常」，它會一直全力往前推。決策模組隨時檢查「現在開始煞車，還停得住嗎」，停不住之前就切換到備援控制器。', u => {
  const on = u.check('啟用 Simplex 切換', true), mg = u.range('安全餘裕', 0, .6, .05, .2, ' m'), g = u.cv(340), W = 5, A = 3; let S;
  const reset = () => { S = { x: 0, v: 0, bk: false, fault: false, crash: false, tr: [], sw: 0 }; }; reset();
  u.btn('讓高性能控制器失常', () => { S.fault = true; }); u.btn('重來', reset);
  u.loop(dt => {
    for (let k = 0; k < 10 && !S.crash; k++) { const h = dt / 10; let a = S.fault ? A : clamp(4 * (4.5 - S.x) - 4 * S.v, -A, A); if (on.v && !S.bk && S.x + S.v * S.v / (2 * A) + S.v * .05 > W - mg.v) { S.bk = true; S.sw = S.x; } if (S.bk) S.v = max(0, S.v - A * h); else S.v += a * h; S.x += S.v * h; if (S.x >= W) { S.x = W; S.crash = true; } }
    if (S.tr.length < 3000) S.tr.push([S.x, S.v, S.bk]);
    const k = (g.W - 80) / 5.4, X = x => 30 + x * k; g.ln(20, 80, g.W - 10, 80, C.axis, 2); g.rect(X(W), 20, 12, 60, '#888'); g.txt('牆', X(W) + 6, 12, { a: 'center', z: 12 }); g.ln(X(4.5), 30, X(4.5), 80, C.g, 2, [4, 3]); g.txt('目標', X(4.5), 92, { a: 'center', z: 11, c: C.mute });
    g.rect(X(S.x) - 40, 52, 40, 26, S.bk ? C.o : C.b); g.txt(S.crash ? '撞牆！' : S.bk ? '備援控制器' : S.fault ? '高性能（失常）' : '高性能控制器', X(S.x) - 20, 40, { a: 'center', z: 12, c: S.crash ? C.r : C.ink, b: S.crash });
    const P = g.plot({ ...wide(g, 140), xr: [0, 5.4], yr: [0, 4], xl: '位置 (m)', yl: '速度 (m/s)' }), L = W - mg.v; P.fn(x => x > L ? NaN : (-.05 + sqrt(.0025 + 4 / 6 * (L - x))) * 3, C.r, '來得及煞住的邊界', 1.5, [5, 4]); P.vl(W, '牆'); P.line(S.tr.filter(p => !p[2]), C.b, '高性能'); const bt = S.tr.filter(p => p[2]); if (bt.length) P.line(bt, C.o, '備援');
    u.say(S.crash ? '撞到牆了。' : S.bk ? `在 ${f2(S.sw)} m 處切換到備援控制器，停在 ${f2(S.x)} m，離牆 ${f2(W - S.x)} m。` : S.fault ? '高性能控制器失常，一直往前推……' : `高性能控制器正常運作，位置 ${f2(S.x)} m。`);
  });
});

D('14.6', '神經網路控制器：只是一個能彎來彎去的函數', '一層三個神經元，輸入誤差、輸出命令。調權重看曲線怎麼變；和 P 控制的直線比較。', u => {
  const w = seq(3, i => u.range('權重 ' + (i + 1), -4, 4, .1, [2, -1, 3][i])), b = seq(3, i => u.range('偏差 ' + (i + 1), -4, 4, .1, [0, 1.5, -2][i])), o = seq(3, i => u.range('輸出 ' + (i + 1), -2, 2, .1, [1, -.4, .6][i])), g = u.cv(300);
  u.draw(() => { const P = g.plot({ ...wide(g), xr: [-2, 2], yr: [-4, 4], xl: '誤差 o', yl: '命令 a' }); P.fn(x => 1.2 * x, C.axis, 'P 控制', 2, [5, 4]); w.forEach((q, i) => P.fn(x => o[i].v * Math.tanh(q.v * x + b[i].v), '#dcdcdc', '', 1.5)); P.fn(x => w.reduce((s, q, i) => s + o[i].v * Math.tanh(q.v * x + b[i].v), 0), C.b, '神經網路'); u.say('灰線是三個神經元各自的輸出，藍線是加總。'); });
});
D('14.14', '折扣因子：眼前的糖，還是之後的大餐', '捷徑每步都有小獎勵；跨過障礙要先吃虧，但之後每步拿更多。γ 改變「划不划算」的答案。', u => {
  const y = u.range('γ', 0, .99, .01, .7), n = u.range('跨越要幾步', 1, 15, 1, 5), g = u.cv(300);
  u.draw(() => { const A = k => .5, B = k => k < n.v ? -.3 : 1.2, N = 40; let a = 0, b = 0, ra = [], rb = []; seq(N, k => { const d = y.v ** k; a += d * A(k); b += d * B(k); ra.push([k, a]); rb.push([k, b]); }); const tail = y.v ** N / (1 - y.v), Ga = a + .5 * tail, Gb = b + 1.2 * tail, m = max(1, ...ra.map(p => p[1]), ...rb.map(p => p[1])) * 1.1, P = g.plot({ ...wide(g), xr: [0, 39], yr: [-3, m], xl: '步數', yl: '累積折扣獎勵' }); P.line(ra, C.o, '留在原路'); P.line(rb, C.b, '跨越障礙'); u.say(`長期回報 G：原路 ${f2(Ga)}，跨越 ${f2(Gb)} → 會選「${Gb > Ga ? '跨越障礙' : '留在原路'}」`); });
});
D('14.17', 'Bellman：價值像水一樣從目標流回來', '點格子放障礙。每按一次「更新」，每格用「這步獎勵 + 鄰居的價值」重算一次。箭頭指向最值得走的方向。', u => {
  const ga = u.range('γ', .5, .99, .01, .9), g = u.cv(300), nx = 10, ny = 6; let V, wall = new Set([32, 33, 34]), it = 0; const rs = () => { V = Array(60).fill(0); it = 0; }; rs(); const id = (x, y) => y * nx + x, T = id(9, 2), step = () => { const o = V.slice(); it++; for (let y = 0; y < ny; y++)for (let x = 0; x < nx; x++) { const k = id(x, y); if (k === T) { V[k] = 1; continue; } if (wall.has(k)) continue; V[k] = -.02 + ga.v * max(...nb(x, y).map(j => o[j])); } }, nb = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => { const p = x + a, q = y + b; return p < 0 || q < 0 || p >= nx || q >= ny || wall.has(id(p, q)) ? id(x, y) : id(p, q); }); for (let i = 0; i < 3; i++) step(); let gl = ga.v; u.onch = () => { if (ga.v !== gl) { gl = ga.v; const n = it; rs(); for (let i = 0; i < n; i++) step(); } }; u.btn('更新一次', step); u.btn('更新 50 次', () => { for (let i = 0; i < 50; i++) step(); }); u.btn('歸零', rs); const z = () => (g.W - 10) / nx; u.drag((x, y, e) => { if (e !== 'down') return; const a = floor((x - 5) / z()), b = floor(y / 48); if (a < 0 || b < 0 || a >= nx || b >= ny || id(a, b) === T) return; const k = id(a, b); wall.has(k) ? wall.delete(k) : wall.add(k); rs(); });
  u.draw(() => { const s = z(); for (let y = 0; y < ny; y++)for (let x = 0; x < nx; x++) { const k = id(x, y), v = V[k]; g.rect(5 + x * s, y * 48, s - 2, 46, wall.has(k) ? '#555' : k === T ? '#bfe8d9' : v > 0 ? `rgba(37,125,224,${(clamp(v, 0, 1) * .6).toFixed(3)})` : '#f4f4f4'); if (wall.has(k)) continue; g.txt(k === T ? '目標' : v.toFixed(2), 5 + x * s + s / 2, y * 48 + 13, { a: 'center', z: 12 }); if (k !== T && it) { const n = nb(x, y), b = n.reduce((a, j) => V[j] > V[a] + 1e-9 ? j : a, k); if (b !== k) { const dx = b % nx - x, dy = floor(b / nx) - y, X = 5 + x * s + s / 2, Y = y * 48 + 32; g.arrow(X - dx * 9, Y - dy * 8, X + dx * 10, Y + dy * 9, C.ink, 2); } } } u.say(`已更新 ${it} 次`); });
});
D('14.23', 'PPO 裁切：不准一次改太多', '橫軸是新策略和舊策略的比例 ρ。超過 1±ε 之後曲線變平，繼續改也沒有額外好處。', u => {
  const e = u.range('ε', .05, .5, .01, .2), A0 = u.range('Advantage', -2, 2, .1, 1), r = u.range('目前 ρ', 0, 2, .01, 1.4), g = u.cv(300);
  u.draw(() => { const L = x => min(x * A0.v, clamp(x, 1 - e.v, 1 + e.v) * A0.v), P = g.plot({ ...wide(g), xr: [0, 2], yr: [-4, 4], xl: '比例 ρ', yl: '目標函數' }); P.vl(1 - e.v, '1−ε'); P.vl(1 + e.v, '1+ε'); P.fn(x => x * A0.v, C.axis, '不裁切', 2, [5, 4]); P.fn(L, C.b, 'PPO-Clip'); P.pt(r.v, L(r.v), C.o, 7); const s = (L(r.v + .001) - L(r.v - .001)) / .002; u.say(abs(s) < .01 ? '這裡是平的：沒有動力再往前改。' : `這裡有斜率 ${f2(s)}：會往 ρ ${s > 0 ? '變大' : '變小'}的方向改。`); });
});
D('14.30', '經驗回放：舊資料能幫忙，也可能扯後腿', '機器人一段時間只在某個範圍探索（藍點是最新的資料）。只用最新一筆學，會忘掉別的範圍；從緩衝區隨機抽舊資料一起學，就記得住。按「硬體改版」，看看舊資料太多時會怎樣。', u => {
  const md = u.select('學習方式', ['只用最新一筆', '回放緩衝區'], 1), cap = u.range('緩衝區大小', 300, 6000, 100, 3000, ' 筆'), g = u.cv(320), fs = [x => sin(2.5 * x), x => .6 * sin(2.5 * x) + .3]; let R, w, buf, T, ver, tot, acc;
  const reset = () => { R = rng(3); w = seq(6, () => 0); buf = []; T = 0; ver = 0; tot = 0; acc = 0; }; reset();
  u.btn('硬體改版', () => { ver = 1; }); u.btn('重來', reset);
  const pr = x => w.reduce((a, v, k) => a + v * x ** k, 0);
  u.loop(dt => {
    acc = min(acc + dt, 4 / 60); while (acc >= 1 / 60 - 1e-9) { acc -= 1 / 60; T += 1 / 60; for (let k = 0; k < 3; k++) { const x = clamp(.85 * sin(2 * PI * T / 20) + .08 * R.n(), -1, 1); buf.push([x, fs[ver](x) + .05 * R.n(), ver]); tot++; } while (buf.length > cap.v) buf.shift(); for (let k = 0; k < 8; k++) { const d = md.v ? buf[floor(R() * buf.length)] : buf.at(-1), e = pr(d[0]) - d[1]; w = w.map((v, j) => v - .15 * e * d[0] ** j); } }
    const err = sqrt(seq(41, i => (pr(-1 + i / 20) - fs[ver](-1 + i / 20)) ** 2).reduce((a, b) => a + b) / 41), old = buf.filter(d => d[2] !== ver).length, P = g.plot({ ...wide(g), xr: [-1, 1], yr: [-1.5, 1.5], xl: '狀態', yl: '結果' }), k = Math.ceil(buf.length / 600);
    if (md.v) buf.forEach((d, i) => { if (i % k === 0) P.pt(d[0], d[1], d[2] !== ver ? '#f4b183' : '#aaa', 2.5); }); buf.slice(-3).forEach(d => P.pt(d[0], d[1], C.b, 4)); P.fn(fs[ver], C.ink, '真正的關係', 1.5, [5, 4]); P.fn(pr, C.b, '模型');
    if (old) g.txt('橘點＝改版前的舊資料', P.x + P.w - 4, P.y + P.h - 10, { a: 'right', z: 11, c: C.mute });
    u.say(`已收到 ${tot} 筆。${md.v ? `緩衝區有 ${buf.length} 筆${old ? `，其中 ${old} 筆是改版前的舊資料` : ''}。` : '只用最新一筆。'}模型在整個範圍的誤差 ${f3(err)}`);
  });
});
D('14.37', 'Action Scale：AI 說的 1，是真實的多少', 'AI 輸出 a（−1 到 1）會乘上 Action Scale 變成關節目標，再由底層 PD 控制去追。', u => {
  const s = u.range('Action Scale', .05, 1.5, .05, .25, ' rad'), kp = u.range('Kp', 5, 150, 5, 40), kd = u.range('Kd', 0, 10, .1, 2), lim = u.range('力矩上限', 2, 40, 1, 15, ' N·m'), g = u.cv(320);
  u.draw(() => { const a = t => floor(t / .5) % 2 ? -.8 : .8, r = sim(3, .001, [0, 0], (x, t, dt) => { const q = s.v * a(t), tau = clamp(kp.v * (q - x[0]) - kd.v * x[1], -lim.v, lim.v); x[1] += dt * tau / .1; x[0] += dt * x[1]; return [q, x[0], tau]; }).filter((_, i) => i % 4 === 0), A = g.plot({ ...pane(g, 0), xr: [0, 3], yr: [-1.6, 1.6], xl: '時間 (s)', yl: '關節角 (rad)' }); A.line(col(r, 1), C.axis, '目標', 1.5, [5, 4]); A.line(col(r, 2), C.b, '實際'); const B = g.plot({ ...pane(g, 1), xr: [0, 3], yr: [-45, 45], xl: '時間 (s)', yl: '力矩 (N·m)' }); B.line(col(r, 3), C.o, '力矩', 1.5); u.say(`力矩有 ${round(r.filter(p => abs(p[3]) > lim.v - .001).length / r.length * 100)}% 的時間頂到上限`); });
});
D('14.38', '觀測值正規化：訓練和部署要用同一把尺', '上面是內文表格的四個數值：原始大小差很多，正規化後都在 1 左右。下面是用正規化數值訓練好的倒單擺策略；部署時如果正規化不一致，同一組權重就變成完全不同的控制器。', u => {
  const md = u.select('部署時', ['和訓練一樣的正規化', '忘了正規化（直接用原始數值）', '角度單位用錯（度，不是弧度）'], 0), g = u.cv(380);
  u.draw(() => {
    const nm = ['關節角度', '關節速度', '馬達電流', '機體位置'], raw = [1, 20, 30, 100], mu = [0, 0, 10, 80], sd = [.8, 15, 15, 20], L = 90, mid = g.W / 2 + 20, w1 = mid - L - 30, w2 = g.W - mid - 70;
    g.txt('原始數值', L, 12, { z: 12, c: C.mute }); g.txt('正規化後', mid, 12, { z: 12, c: C.mute });
    nm.forEach((n, i) => { const y = 26 + i * 24, z = (raw[i] - mu[i]) / sd[i]; g.txt(n, 12, y + 8, { z: 12 }); g.rect(L, y, raw[i] / 100 * w1, 16, C.o); g.txt(String(raw[i]), L + raw[i] / 100 * w1 + 4, y + 8, { z: 11 }); g.rect(mid, y, z / 2 * w2, 16, C.b); g.txt(f2(z), mid + z / 2 * w2 + 4, y + 8, { z: 11 }); });
    const dt = .001, r = []; let th = .1, w = 0, q = 0, fell = false;
    for (let i = 0; i <= 5000; i++) { if (i % 20 === 0) { const a = md.v === 2 ? th * 180 / PI : th, o1 = md.v === 1 ? a : a / .2, o2 = md.v === 1 ? w : w / 2; q = clamp(-(12 * o1 + 20 * o2), -200, 200); } w += dt * (20 * sin(th) + q); th += w * dt; if (i % 10 === 0) r.push([i * dt, th * 180 / PI]); if (abs(th) > PI / 2) { fell = true; break; } }
    const P = g.plot({ ...wide(g, 150), xr: [0, 5], yr: [-90, 90], xl: '時間 (s)', yl: '擺錘傾斜 (°)' }); P.hl(0); P.line(r, C.b, '傾斜角');
    const e = r.at(-1)[1]; u.say(fell ? '擺錘倒了：角度用度，數值大了 57 倍，同一組權重變得太猛，來回越修越大。' : abs(e) < 1 ? `擺錘扶正了（最後 ${f1(e)}°）。` : `沒倒，但歪在 ${f1(e)}° 撐住：沒有除以標準差，角度的影響小了 5 倍，力氣不夠拉回來。`);
  });
});
D('14.46', '動作變化懲罰：不要一直抖', '策略想跟上帶雜訊的理想動作，同時不想變化太大。權重越大越平順，但遇到突發狀況也越慢。', u => {
  const w = u.range('懲罰權重', 0, 60, 1, 0), g = u.cv(300);
  u.draw(() => { const R = rng(9); let a = 0, j = 0, p = 0; const k = 1 / (1 + w.v), r = seq(301, i => { const t = i * .02, s = t > 3 ? 1 : 0, n = s + .25 * R.n(); a = a + k * (n - a); j += (a - p) ** 2; p = a; return [t, n, a, s]; }), P = g.plot({ ...wide(g), xr: [0, 6], yr: [-1, 2], xl: '時間 (s)', yl: '動作' }); P.line(col(r, 1), '#ddd', '無懲罰時的動作', 1); P.line(col(r, 2), C.b, '有懲罰'); P.vl(3, '突然被推'); const h = r.find(x => x[0] > 3 && x[2] > .63); u.say(`動作抖動量 ${f2(j)}；反應到 63% 花了 ${h ? round((h[0] - 3) * 1000) + ' ms' : '超過 3 s'}`); });
});
D('14.48', '獎勵漏洞：你給什麼分，它就鑽什麼', '七種走法的表現都列出來。改變獎勵權重，看分數最高的是不是你真正想要的。', u => {
  const N = [['穩定行走', .7, 1, .3, 1, .2], ['快速小跑', 1, .9, .6, 1, .3], ['向前飛撲跌倒', 1.5, 0, .5, 0, .6], ['站著不動', 0, 1, .02, 1, 0], ['高抬腿亂踢', .5, .8, .9, 1, 1], ['趴著不動', 0, 0, 0, 0, 0], ['破壞性狂奔', 1.4, .5, 1.6, .7, .7]], W = [u.range('速度', 0, 3, .1, 1), u.range('直立', 0, 3, .1, 0), u.range('省力', 0, 3, .1, 0), u.range('不跌倒', 0, 3, .1, 0), u.range('抬腳', 0, 3, .1, 0)], g = u.cv(290);
  u.draw(() => { const S = N.map(n => [n[0], W[0].v * n[1] + W[1].v * n[2] - W[2].v * n[3] + W[3].v * n[4] + W[4].v * n[5]]), b = S.reduce((a, s) => s[1] > a[1] ? s : a), m = max(1, ...S.map(s => abs(s[1]))), neg = min(0, ...S.map(s => s[1])), X0 = 130 - neg / m * 80, sc = (g.W - X0 - 70) / m; S.forEach((s, i) => { const y = 14 + i * 38; g.txt(s[0], 8, y + 12, { b: s === b }); const w = s[1] * (s[1] < 0 ? 80 / m : sc); g.rect(X0 + min(0, w), y, abs(w), 24, s === b ? C.b : C.pale); g.txt(f2(s[1]), X0 + max(0, w) + 6, y + 12, { z: 12 }); }); u.say(`AI 會選：「${b[0]}」${['穩定行走', '快速小跑'].includes(b[0]) ? '。看起來合理！' : '。這真的是你要的嗎？'}`); });
});
D('14.54', '模仿學習會越錯越遠，DAgger 怎麼補救', '學生只看過老師走在路中央的樣子。風把它吹偏後就不會了。按 DAgger：讓老師教它「走偏時該怎麼辦」。', u => {
  let data, round0, runs; const path = t => 60 * sin(t * .8), g = u.cv(320); const wd = u.range('側風', 0, 60, 1, 30), expert = e => -3 * e; const rs = () => { const R = rng(3); data = seq(80, () => { const e = 3 * R.n(); return [e, expert(e)]; }); round0 = 0; roll(); };
  const pol = e => { let a = 0, b = .02; for (const [x, y] of data) { const k = exp(-((x - e) ** 2) / 18); a += k * y; b += k; } return a / b; }, roll = () => { const R = rng(17); let e = 0; runs = seq(301, i => { const t = i * .03, o = [t, e]; const w = wd.v * (sin(t * 1.1) + (t > 3 && t < 5 ? 1.2 : 0)) + 8 * R.n(); e = clamp(e + (pol(e) + w) * .03, -150, 150); return o; }); };
  u.btn('DAgger 一輪', () => { runs.filter((_, i) => i % 5 === 0).forEach(([, e]) => data.push([e, expert(e)])); round0++; roll(); }); u.btn('重來', rs); u.onch = () => roll(); rs();
  u.draw(() => { const A = { ...pane(g, 0) }; const P = g.plot({ ...A, xr: [0, 9], yr: [-150, 150], xl: '時間 (s)', yl: '位置' }); P.fn(path, C.axis, '老師路線', 2, [5, 4]); P.line(runs.map(([t, e]) => [t, path(t) + e]), C.b, '學生'); const B = g.plot({ ...pane(g, 1), xr: [-80, 80], yr: [-200, 200], xl: '偏離多少', yl: '修正動作' }); B.fn(expert, C.axis, '老師', 2, [5, 4]); B.clip(() => data.forEach(d => g.dot(B.X(d[0]), B.Y(d[1]), 3, '#9dc8f7', false))); B.fn(pol, C.o, '學生學到的'); u.say(`DAgger ${round0} 輪，資料 ${data.length} 筆，最大偏離 ${f1(max(...runs.map(r => abs(r[1]))))}`); });
});
D('14.60', '平均兩個對的答案，可能得到錯的', '繞左或繞右都對。只學平均值，就會直直撞上中間。', u => {
  const m = u.select('學習方式', ['平方誤差（學平均）', '學整個分布再抽一個'], 0), bias = u.range('示範中繞左的比例', 0, 100, 5, 50, '%'); let sd = 1; u.btn('再產生一次', () => sd++); const g = u.cv(310);
  u.draw(() => { const R = rng(1), X = s => 50 + s * (g.W - 100), Y = v => 155 - v * 100, sh = (a, s) => a * sin(PI * s), D0 = seq(20, i => (i < bias.v / 5 ? 1 : -1) * (1 + .12 * R.n())); D0.forEach(a => g.path(seq(41, i => [X(i / 40), Y(sh(a, i / 40))]), '#cfe1f8', 1.5)); g.circ(X(.5), 155, 48, null, 0, '#ccc'); g.txt('障礙', X(.5), 155, { a: 'center' }); const q = rng(sd * 31 + 7), a = m.v ? D0[floor(q() * 20)] + .05 * q.n() : D0.reduce((s, v) => s + v) / 20, hit = seq(101, i => hypot((i / 100 - .5) * (g.W - 100), sh(a, i / 100) * 100)).some(d => d < 48); g.path(seq(41, i => [X(i / 40), Y(sh(a, i / 40))]), hit ? C.r : C.b, 4); g.dot(X(0), 155, 8, C.g); g.dot(X(1), 155, 8, C.o); u.say(hit ? '撞上了：平均動作其實沒人示範過。' : '成功繞過。'); });
});
D('14.61', '一次想好多步：執行多少再看一次', '目標在中途突然移動。一次執行太多步才重新觀察，就會繼續走向舊目標。', u => {
  const H = u.range('一次規劃', 2, 40, 1, 20, ' 步'), E = u.range('執行幾步再看', 1, 40, 1, 20), g = u.cv(310);
  u.draw(() => { const tg = t => t < 1.5 ? 1 : -.6; let x = 0, plan = [], n = 0, calls = 0, seen = []; const ex = min(E.v, H.v), r = seq(101, i => { const t = i * .04; if (n % ex === 0) { const g0 = tg(t); plan = seq(H.v, k => x + (g0 - x) * (1 - exp(-(k + 1) / 8))); n = 0; calls++; seen.push([t, x]); } x = plan[n++]; return [t, x, tg(t)]; }), P = g.plot({ ...wide(g), xr: [0, 4], yr: [-1.2, 1.4], xl: '時間 (s)', yl: '位置' }); P.line(col(r, 2), C.axis, '目標', 1.5, [5, 4]); P.line(col(r, 1), C.b, '實際'); seen.forEach(s => P.pt(...s, C.o, 5)); const re = seen.find(s => s[0] >= 1.5 - 1e-9); u.say(`橘點＝重新觀察，共推論 ${calls} 次。目標移動後 ${re ? round((re[0] - 1.5) * 1000) + ' ms' : '一直沒有'}才發現。`); });
});
// 已知資料分布（兩團：繞左 +1、繞右 −1，標準差 σ）時，去雜訊可精確計算
const GEN = { s: .12, post: (x, a, n) => { const v = a * a * GEN.s ** 2 + n * n, l = -((x - a) ** 2) / 2 / v, r = -((x + a) ** 2) / 2 / v, m = max(l, r), p = exp(l - m) / (exp(l - m) + exp(r - m)), q = a * GEN.s ** 2 / v; return p * (1 + q * (x - a)) + (1 - p) * (-1 + q * (x + a)); } };
D('14.64', '擴散：從一團亂，慢慢變成可行動作', '每條線是一串動作。從純雜訊開始一步步去雜訊，最後分成繞左和繞右兩群，不會停在中間。', u => {
  const k = u.range('去雜訊進度', 0, 100, 1, 0, '%'), n = u.range('去雜訊步數', 1, 50, 1, 30); let sd = 1, play = false; u.btn('播放', () => { k.set(0); play = true; }); u.btn('換一組雜訊', () => sd++); const g = u.cv(330);
  u.loop(dt => { if (play) { k.set(k.v + dt * 40); if (k.v >= 100) play = false; } const R = rng(sd), ab = q => cos(q * PI / 2), N = n.v, upto = k.v / 100 * N, X = s => 40 + s * (g.W - 80), Y = v => 165 - v * 95; let up = 0; g.circ(X(.5), 165, 44, null, 0, '#ddd'); g.txt('障礙', X(.5), 165, { a: 'center' }); for (let m = 0; m < 14; m++) { let z = R.n(); const nz = seq(21, () => R.n()); let x = z, a = ab(1), b = sin(PI / 2); for (let i = 0; i < floor(upto); i++) { const t = 1 - i / N, t2 = 1 - (i + 1) / N; a = ab(t); b = sqrt(1 - a * a); const x0 = GEN.post(x, a, b), e = (x - a * x0) / max(b, 1e-6); a = ab(t2); b = sqrt(max(0, 1 - a * a)); x = a * x0 + b * e; } if (floor(upto) === 0) b = 1; const c = floor(upto) >= N ? (x > 0 ? C.b : C.o) : C.axis; up += x > 0; g.path(seq(21, i => [X(i / 20), Y(x * sin(PI * i / 20) + b * nz[i] * .45)]), c, 1.8); } g.dot(X(0), 165, 7, C.g); g.dot(X(1), 165, 7, C.g); u.say(`進度 ${round(k.v)}%：${k.v >= 100 ? `完成，${up} 條繞上方、${14 - up} 條繞下方` : '還在去雜訊'}。（此處用已知分布精確計算，真實系統由神經網路估計）`); });
});
D('14.66', '流匹配：順著箭頭流過去', '每個點從隨機起點出發，順著「速度場」走到兩個可行動作其中之一。橫軸是生成時間，不是機器人的時間。', u => {
  const n = u.range('積分步數', 1, 40, 1, 20); let sd = 1; u.btn('換一組起點', () => sd++); const g = u.cv(320);
  u.draw(() => { const vel = (x, l) => { const a = l, b = max(1 - l, 1e-3), x0 = GEN.post(x, a, b); return (x0 - x) / b; }, P = g.plot({ ...wide(g), xr: [0, 1], yr: [-2.6, 2.6], xl: '生成時間 λ', yl: '動作' }); for (let i = 0; i < 12; i++)for (let j = 0; j < 11; j++) { const l = .04 + i * .08, x = -2.4 + j * .48, v = vel(x, l), dx = .035 * P.w, dy = -v * .035 * P.h / 5.2, s = min(1, 18 / hypot(dx, dy)); g.arrow(P.X(l), P.Y(x), P.X(l) + dx * s, P.Y(x) + dy * s, '#cfcfcf', 1); } const R = rng(sd); let bad = 0; seq(24, () => { let x = R.n(); const tr = [[0, x]]; for (let i = 0; i < n.v; i++) { x += vel(x, i / n.v) / n.v; tr.push([(i + 1) / n.v, x]); } if (abs(abs(x) - 1) > .4) bad++; P.line(tr, x > 0 ? C.b : C.o, '', 1.5); P.pt(1, x, x > 0 ? C.b : C.o, 4); }); P.hl(1, '繞左'); P.hl(-1, '繞右'); u.say(`24 個起點中有 ${bad} 個沒到達可行動作。步數太少會算不準。`); });
});
D('14.78', '高斯程序：沒看過的地方，會老實說不確定', '在圖上點一下新增資料。藍帶是「可能範圍」；離資料越遠越寬。', u => {
  const l = u.range('平滑程度', .2, 3, .1, 1), s = u.range('雜訊', .01, .5, .01, .1), g = u.cv(330); let pts = [[-3, -.5], [-1.5, .8], [0, .3]]; u.btn('清空', () => pts = []); const o = () => ({ ...wide(g), xr: [-5, 5], yr: [-3, 3] }); u.drag((x, y, e) => { if (e !== 'down') return; const p = o(), a = (x - p.x) / p.w * 10 - 5, b = (p.y + p.h - y) / p.h * 6 - 3; if (abs(a) < 5 && abs(b) < 3 && pts.length < 40) pts.push([a, b]); u.change(); });
  u.draw(() => { const k = (a, b) => exp(-((a - b) ** 2) / 2 / l.v ** 2), n = pts.length, L = seq(n, () => Array(n).fill(0)); for (let i = 0; i < n; i++)for (let j = 0; j <= i; j++) { let v = k(pts[i][0], pts[j][0]) + (i === j ? s.v ** 2 + 1e-8 : 0); for (let m = 0; m < j; m++) v -= L[i][m] * L[j][m]; L[i][j] = i === j ? sqrt(max(1e-9, v)) : v / L[j][j]; } const fw = b => { const y = []; for (let i = 0; i < n; i++) { let v = b[i]; for (let j = 0; j < i; j++) v -= L[i][j] * y[j]; y[i] = v / L[i][i]; } return y; }, yv = fw(pts.map(p => p[1])), out = seq(161, i => { const x = -5 + i / 16, v = fw(pts.map(p => k(p[0], x))); return [x, v.reduce((a, q, j) => a + q * yv[j], 0), 2 * sqrt(max(0, 1 - v.reduce((a, q) => a + q * q, 0)))]; }), P = g.plot({ ...o(), xl: '狀態', yl: '未知動態' }); P.clip(() => g.path([...out.map(p => [P.X(p[0]), P.Y(p[1] + p[2])]), ...out.slice().reverse().map(p => [P.X(p[0]), P.Y(p[1] - p[2])])], null, 0, null, 'rgba(37,125,224,.15)', true)); P.line(col(out, 1), C.b); pts.forEach(p => P.pt(...p, C.ink, 5)); const w = out.reduce((a, p) => p[2] > a[2] ? p : a); u.say(`共 ${n} 筆資料。最不確定在狀態 ${f1(w[0])} 附近（±${f2(w[2])}）`); });
});
D('14.88', '域隨機化：練習時多換幾種機器人', '控制器在指定的質量範圍內挑出平均最好的增益，再拿去不同質量測試。範圍太窄換個機器人就變差；太寬則處處普通。', u => {
  const w = u.range('訓練時質量變動', 0, 80, 5, 0, '%'), re = u.range('真實質量', .3, 2.2, .05, 1.5, ' kg'), g = u.cv(310); const cost = (kp, kd, m) => { let x = 0, v = 0, c = 0; const q = [0, 0, 0, 0]; for (let i = 0; i < 150; i++) { q.push(clamp(kp * (1 - x) - kd * v, -25, 25)); const f = q.shift(); v += .02 * (f / m); x += .02 * v; c += .02 * ((1 - x) ** 2 + .0006 * f * f); if (abs(x) > 8) return 8; } return c; }, KP = seq(12, i => 2 + i * 2.5), KD = seq(12, i => .6 + i * .7), cache = {};
  const train = r => cache[r] ||= (() => { const M = r ? seq(7, i => 1 + r / 100 * (i / 3 - 1)) : [1]; let b = [1e9]; for (const p of KP) for (const d of KD) { const c = M.reduce((s, m) => s + cost(p, d, m), 0) / M.length; if (c < b[0]) b = [c, p, d]; } return b; })();
  u.draw(() => { const b = train(w.v), n = train(0), f = t => seq(61, i => { const m = .2 + i * .035; return [m, min(3, cost(t[1], t[2], m))]; }), P = g.plot({ ...wide(g), xr: [.2, 2.3], yr: [0, 2], xl: '真實質量 (kg)', yl: '成本（越低越好）' }); g.rect(P.X(max(.2, 1 - w.v / 100)), P.y, P.X(1 + w.v / 100) - P.X(max(.2, 1 - w.v / 100)), P.h, 'rgba(0,184,148,.12)'); P.line(f(n), C.axis, '只練 1 kg', 2, [5, 4]); P.line(f(b), C.b, '隨機化訓練'); P.vl(re.v, '真實'); u.say(`選出增益 Kp=${f1(b[1])}, Kd=${f1(b[2])}。在 ${f2(re.v)} kg：隨機化 ${f2(cost(b[1], b[2], re.v))}，只練 1 kg ${f2(cost(n[1], n[2], re.v))}。綠區是練過的範圍。`); });
});
D('14.92', '學習式致動器模型：讓模擬器的馬達像真的', '「真實硬體」的馬達驅動器有 20 ms 延遲、力矩上限 12 N·m 和摩擦。先用隨機命令收一段真實資料，再用最近幾筆的角度誤差和速度去預測力矩（這裡用簡單的線性迴歸代替神經網路）。把學到的模型放進模擬器，看它和真實硬體跑同一串命令像不像。', u => {
  const N = u.range('看幾筆歷史', 1, 8, 1, 6, ' 筆'), TA = u.range('收資料時的命令範圍', .1, 1, .05, .3, ' rad'), A = u.range('測試命令大小', .1, 1, .05, .3, ' rad'), g = u.cv(450), dt = .005, DL = 4, TM = 12, cache = {};
  // 真實硬體：PD 力矩延遲 DL 格、一階落後、飽和、摩擦。模擬器不知道這些細節。
  const real = () => { const h = []; let tl = 0; return (qd, q, v) => { h.push([qd, q, v]); const o = h[max(0, h.length - 1 - DL)]; tl += (20 * (o[0] - o[1]) - o[2] - tl) * dt / .005; return clamp(tl, -TM, TM) - Math.tanh(v / .05); }; };
  const ideal = () => (qd, q, v) => 20 * (qd - q) - v;
  const run = (act, cmd, n) => { let q = 0, v = 0; const Q = [], T = [], E = [], V = []; for (let i = 0; i < n; i++) { const qd = cmd(i * dt), t = act(qd, q, v); E.push(qd - q); V.push(v); T.push(t); Q.push(q); v += t / .05 * dt; q += v * dt; } return { Q, T, E, V }; };
  const feat = (E, V, i, n) => { const f = []; for (let k = 0; k < n; k++) f.push(E[max(0, i - k)], V[max(0, i - k)]); f.push(Math.tanh(V[i] / .05), 1); return f; };
  const solve = (M, b) => { const n = b.length; for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (abs(M[r][i]) > abs(M[p][i])) p = r; [M[i], M[p]] = [M[p], M[i]]; [b[i], b[p]] = [b[p], b[i]]; for (let r = i + 1; r < n; r++) { const m = M[r][i] / M[i][i]; for (let c = i; c < n; c++) M[r][c] -= m * M[i][c]; b[r] -= m * b[i]; } } const x = Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < n; c++) s -= M[i][c] * x[c]; x[i] = s / M[i][i]; } return x; };
  const train = (n, ta) => cache[n + ',' + ta] ||= (() => { const R = rng(7), st = []; for (let t = 0; t < 20; t += .2 + .3 * R()) st.push([t, (2 * R() - 1) * ta]); const d = run(real(), s => { let v = 0; for (const p of st) if (p[0] <= s) v = p[1]; return v; }, 4000), m = 2 * n + 2, M = seq(m, () => Array(m).fill(0)), b = Array(m).fill(0); for (let i = 0; i < d.T.length; i++) { const f = feat(d.E, d.V, i, n); for (let r = 0; r < m; r++) { b[r] += f[r] * d.T[i]; for (let c = 0; c < m; c++) M[r][c] += f[r] * f[c]; } } for (let r = 0; r < m; r++) M[r][r] += 1e-6; return solve(M, b); })();
  const learned = (w, n) => { const E = [], V = []; return (qd, q, v) => { E.push(qd - q); V.push(v); return feat(E, V, E.length - 1, n).reduce((a, x, k) => a + x * w[k], 0); }; };
  u.draw(() => {
    const a = A.v, cmd = s => s < .05 ? 0 : s < .55 ? a : s < 1.05 ? -a : s < 1.55 ? a / 2 : 0, n = 400, r = run(real(), cmd, n), i = run(ideal(), cmd, n), l = run(learned(train(N.v, TA.v), N.v), cmd, n);
    const rm = x => sqrt(x.Q.reduce((s, q, k) => s + (q - r.Q[k]) ** 2, 0) / n), ei = rm(i), el = rm(l), pts = (x, k) => x[k].map((y, j) => [j * dt, y]), ym = max(.3, ...r.Q.map(abs), ...l.Q.map(abs)) * 1.15;
    const P = g.plot({ ...wide(g, 30, 180), xr: [0, 2], yr: [-ym, ym], xl: '', yl: '角度 (rad)' }); P.line(seq(n, j => [j * dt, cmd(j * dt)]), C.axis, '命令', 2, [5, 4]); P.line(pts(i, 'Q'), C.o, '理想模型', 1.5); P.line(pts(l, 'Q'), C.b, '學到的模型'); P.line(pts(r, 'Q'), C.ink, '真實硬體', 1.5, [3, 3]);
    const B = g.plot({ ...wide(g, 262, 152), xr: [0, 2], yr: [-30, 30], xl: '時間 (s)', yl: '力矩 (N·m)' }); B.hl(TM, '上限'); B.hl(-TM); B.line(pts(i, 'T').map(p => [p[0], clamp(p[1], -30, 30)]), C.o, undefined, 1.5); B.line(pts(l, 'T').map(p => [p[0], clamp(p[1], -30, 30)]), C.b); B.line(pts(r, 'T'), C.ink, undefined, 1.5, [3, 3]);
    const why = N.v === 1 ? '只看現在這一筆，看不到 20 ms 前送出的命令，等於不知道有延遲。' : N.v - 1 < DL ? `歷史往回看 ${(N.v - 1) * 5} ms，比 20 ms 的延遲短，只能靠速度去推估。` : a > TA.v + 1e-9 ? '測試命令比收資料時大，學到的模型沒見過這麼大的命令。' : a > .3 + 1e-9 ? '命令大到力矩撞上 12 N·m 上限。這裡的線性模型畫不出「撞到上限就變平」的轉折；真正的致動器網路用神經網路，就是為了學這種轉折。' : TA.v > .3 + 1e-9 ? '收資料時命令大，很多資料的力矩撞上 12 N·m 上限。線性模型畫不出這個轉折，為了遷就那些資料，連小命令也學得比較不準；真正的致動器網路用神經網路，就是為了學這種轉折。' : '測試命令在收資料的範圍內，力矩沒撞到上限，歷史也比延遲長。';
    u.say(`和真實硬體的角度誤差（均方根）：理想模型 ${f3(ei)} rad，學到的模型 ${f3(el)} rad。${why}`);
  });
});
D('14.119', 'AI 當助手：飛控照舊，AI 補差額', '側風吹歪無人機。基本控制器留著，AI 只加一點補償，並限制它最多能加多少。', u => {
  const on = u.check('AI 補償', true), lim = u.range('AI 補償上限', 0, 4, .1, 2), wd = u.range('側風', 0, 5, .1, 2), bad = u.check('AI 出錯（方向相反）'), g = u.cv(320);
  u.draw(() => { let h = 0; const r = sim(12, .005, [0, 0], (x, t, dt) => { const d = (t > 2 ? wd.v : 0) * (1 + .3 * sin(2 * t)); h += dt * 4 * (d - h); const ai = on.v ? clamp((bad.v ? 1 : -1) * h * .95, -lim.v, lim.v) : 0, u0 = -5 * x[0] - 3.5 * x[1]; x[1] += dt * (u0 + ai + d); x[0] += dt * x[1]; return [x[0], u0, ai]; }).filter((_, i) => i % 4 === 0), A = g.plot({ ...pane(g, 0), xr: [0, 12], yr: [-1, 2.5], xl: '時間 (s)', yl: '偏離 (m)' }); A.hl(0); A.line(col(r, 1), C.b, '偏離'); const B = g.plot({ ...pane(g, 1), xr: [0, 12], yr: [-10, 6], xl: '時間 (s)', yl: '命令' }); B.line(col(r, 2), C.b, '基本控制'); B.line(col(r, 3), C.o, 'AI 補償'); u.say(`最後偏離 ${f2(r.at(-1)[1])} m。${bad.v ? 'AI 幫倒忙時，上限決定它能造成多大傷害。' : '（這裡用簡單估測代替訓練好的 AI）'}`); });
});
D('14.128', '安全濾波：AI 想衝，濾波器踩煞車', 'AI 一直想全速前進。濾波器用 ḣ + α h ≥ 0 修改加速度，讓車停在牆前 0.3 m 的安全線。', u => {
  const on = u.check('安全濾波', true), al = u.range('α', .3, 5, .1, 1.5), am = u.range('煞車能力', 1, 10, .5, 4, ' m/s²'); let s = [0, 0], hist = [], t = 0; const rs = () => { s = [0, 0]; hist = []; t = 0; }; u.btn('重來', rs); u.onch = rs; const g = u.cv(310);
  u.loop(dt => { if (t < 6) { const n = 5, q = dt / n; for (let i = 0; i < n; i++) { const ai = 2 * (3 - s[1]), d = 7.7 - s[0], dd = max(.001, d), h = sqrt(2 * am.v * dd) * .8 - s[1]; let a = ai; if (on.v) { const lim = al.v * h - .8 * sqrt(am.v / 2 / dd) * s[1]; a = min(ai, lim); } a = clamp(a, -am.v, 4); s[1] = max(0, s[1] + a * q); s[0] += s[1] * q; t += q; if (s[0] >= 8) { s[0] = 8; s[1] = 0; hist.push([t, 0, 1]); t = 99; break; } } if (t < 90) hist.push([t, s[1]]); } const hit = t >= 90, X = 30 + s[0] / 8 * (g.W - 140); g.ln(0, 90, g.W, 90, C.axis, 2); g.rect(X, 55, 60, 30, hit ? C.r : C.b); g.rect(g.W - 48, 20, 16, 70, '#777'); const P = g.plot({ ...wide(g, 140, 125), xr: [0, 6], yr: [0, 4], xl: '時間 (s)', yl: '速度 (m/s)' }); P.hl(3, 'AI 想要'); P.line(hist, C.b); u.say(hit ? '撞牆了！' : `離牆 ${f2(8 - s[0])} m，速度 ${f2(s[1])} m/s`); });
});
D('14.130', '執行期保護：AI 出包就換備援', '左右平衡任務由 AI 控制。按按鈕讓 AI 出錯，看監督器多快換成備援控制器。', u => {
  const sup = u.check('啟用監督器', true), th = u.range('切換角度', 5, 40, 1, 15, '°'); let s = [.05, 0], f = 0, bk = false, why = '', hist = []; const rs = () => { s = [.05, 0]; f = 0; bk = false; why = ''; hist = []; }; const fault = k => () => { f = k; }; u.btn('輸出 NaN', fault(1)); u.btn('推論卡住', fault(2)); u.btn('輸出亂跳', fault(3)); u.btn('重來', rs); const g = u.cv(300), R = rng(5); let t = 0, stuck = 0, age = 0;
  u.loop(dt => { if (dt > 0) { t += dt; let a = -30 * s[0] - 8 * s[1] + .5 * sin(9 * t); if (f === 1) a = NaN; if (f === 2) { a = 5; age += dt; } else age = 0; if (f === 3) a = 40 * sin(3 * t) + 8 * R.n(); if (sup.v && !bk) { if (!isFinite(a)) { bk = true; why = '輸出不是數字'; } else if (age > .1) { bk = true; why = '推論逾時'; } else if (abs(s[0]) > th.v * PI / 180) { bk = true; why = '角度超過範圍'; } } if (bk) a = -35 * s[0] - 9 * s[1]; if (!isFinite(a)) a = 0; a = clamp(a, -25, 25); const n = 5; for (let i = 0; i < n; i++) { s[1] += dt / n * (9.8 * sin(s[0]) + a); s[0] += dt / n * s[1]; if (abs(s[0]) > 1.5) { s[0] = sign(s[0]) * 1.5; s[1] = 0; } } hist.push(s[0] * 180 / PI); if (hist.length > 300) hist.shift(); } const X = g.W * .2, Y = 240; g.ln(X - 90, Y, X + 90, Y, C.axis, 2); g.ln(X, Y, X + 170 * sin(s[0]), Y - 170 * cos(s[0]), bk ? C.o : C.b, 9); const P = g.plot({ x: g.W * .42, y: 30, w: g.W * .55, h: 215, xr: [0, 5], yr: [-90, 90], xl: '最近幾秒', yl: '角度 (°)' }); P.hl(th.v); P.hl(-th.v); P.line(hist.map((v, i) => [i / 60, v]), C.b); u.say(abs(s[0]) > 1.4 ? '倒了。' + (bk ? '切換得太晚，備援也救不回來。' : '沒有監督器保護。') : bk ? `已切換備援（原因：${why}）` : 'AI 控制中。'); });
});
D('14.136', '推論時間：平均快，不代表每次都快', '平均值很漂亮，但只要偶爾有一次太慢，就會錯過更新期限。', u => {
  const m = u.range('平常推論', .5, 8, .1, 2, ' ms'), p = u.range('變慢的機率', 0, 10, .1, 1, '%'), big = u.range('變慢時', 5, 30, 1, 15, ' ms'), dl = u.range('期限', 2, 20, .5, 10, ' ms'), g = u.cv(300);
  u.draw(() => { const R = rng(13), N = 2000, v = seq(N, () => 2 + (R() < p.v / 100 ? big.v * (1 + .1 * R.n()) : max(.2, m.v * (1 + .15 * R.n())))), s = v.slice().sort((a, b) => a - b), h = Array(64).fill(0); v.forEach(x => { const i = floor(x * 2); if (i >= 0 && i < 64) h[i]++; }); const P = g.plot({ ...wide(g), xr: [0, 32], yr: [0, 4], xl: '整條控制鏈時間 (ms)', yl: '次數（10 的幾次方）' }); h.forEach((c, i) => { if (c) { const y = P.Y(min(4, log10(c + 1))); g.rect(P.X(i / 2) + 1, y, P.w / 64 - 2, P.Y(0) - y, i / 2 >= dl.v ? C.r : C.b); } }); P.vl(dl.v, '期限'); const miss = v.filter(x => x > dl.v).length; u.say(`平均 ${f2(v.reduce((a, b) => a + b) / N)} ms，99% 在 ${f1(s[floor(N * .99)])} ms 內，最大 ${f1(s.at(-1))} ms；2000 次中逾時 ${miss} 次（每秒更新 100 次的話，約每 ${miss ? f1(20 / miss) : '∞'} 秒一次）`); });
});

// ROS 2 篇第一章：節點、Topic、受管節點
// R1.2：機器人開到 2.5 m，途中有人走過；第 1 秒關掉一個節點，看兩種保護各擋得住什麼。
// 都是簡化的模擬：光達 10 次／秒、定位 20 次／秒、導航 10 次／秒，底盤用收到的最後一個命令。
const R1G = 2.5, R1W = 3.2, R1P = 1.8, R1P0 = 2.5, R1P1 = 4.5, R1T = 10, R1K = 1;
function r1Run(dead, drvTO, fresh) {
  const dt = .01; let x = 0, v = 0, cmd = 0, cmdT = 0, scanD = 9, scanT = 0, pose = 0, poseT = 0, out = null, stale = false;
  const tr = [], person = t => t >= R1P0 && t < R1P1, ahead = t => (person(t) && x < R1P ? R1P : R1W) - x;
  for (let i = 0; i <= R1T / dt; i++) {
    const t = i * dt, on = n => !(dead === n && t >= R1K), tick = hz => i % round(1 / hz / dt) === 0;
    if (on(1) && tick(10)) { scanD = ahead(t); scanT = t; }
    if (on(2) && tick(20)) { pose = x; poseT = t; }
    if (on(3) && tick(10)) {
      if (fresh && (t - scanT > .3 || t - poseT > .3)) { cmd = 0; stale = true; }
      else cmd = min(.5, max(0, .8 * (R1G - pose)), max(0, 1.2 * (scanD - .5)));
      cmdT = t;
    }
    const want = drvTO && t - cmdT > .5 ? 0 : cmd; v += clamp(want - v, -1 * dt, 1 * dt); x += v * dt;
    tr.push([t, x, v]);
    if (person(t) && x >= R1P - .02 && x < R1P + .3) { out = { k: 'hit', t }; break; }
    if (x >= R1W - .02) { out = { k: 'wall', t }; break; }
  }
  if (!out) out = { k: x > R1G + .1 ? 'over' : x < R1G - .1 ? 'stop' : 'goal', t: R1T };
  return { tr, out, x, stale };
}
const r1Say = r => ({ hit: '撞到人', wall: '撞到牆', over: `超過目標，靠光達停在牆前（${f2(r.x)} m）`, stop: `停下（${f2(r.x)} m）`, goal: `停在目標（${f2(r.x)} m）` })[r.out.k];
D('R1.2', '關掉一個節點：誰還在用舊資料', '第 1 秒時關掉一個節點。導航節點和底盤都不會收到錯誤訊息，只是沒有新資料或新命令。打開兩種保護，看各自擋得住什麼。', u => {
  const dn = u.select('第 1 秒關掉', ['都不關', '光達', '定位', '導航'], 1), to = u.check('底盤：0.5 秒沒收到命令就停'), fr = u.check('導航：資料超過 0.3 秒沒更新就停車'), g = u.cv(300);
  let t = 0; u.onch = () => { t = 0; };
  u.loop(dt => {
    const r = r1Run(dn.v, to.v, fr.v), end = r.tr[r.tr.length - 1][0]; t += dt; if (t > end + 1.5) t = 0;
    const tt = u.paused && !u.played ? end : min(t, end), s = r.tr[min(r.tr.length - 1, round(tt / .01))], gone = tt >= R1K;
    // 節點圖
    const bw = min(104, g.W * .2), N = [['光達', .13, 40], ['定位', .13, 100], ['導航', .5, 70], ['底盤驅動', .86, 70]].map(([n, x, y], i) => ({ n, x: x * g.W, y, d: gone && dn.v === i + 1 }));
    const E = [[0, 2, '/scan'], [1, 2, '/pose'], [2, 3, '/cmd_vel']];
    E.forEach(([a, b, lab]) => { const A = N[a], B = N[b], bad = A.d; g.arrow(A.x + bw / 2, A.y, B.x - bw / 2 - 2, B.y, bad ? C.r : C.axis, 2); g.txt(bad ? lab + '（沒有新資料）' : lab, A.x + (B.x - A.x) * .62, A.y + (B.y - A.y) * .62 - 12, { a: 'center', z: 11, c: bad ? C.r : C.mute }); });
    N.forEach(o => { g.rect(o.x - bw / 2, o.y - 17, bw, 34, o.d ? '#eee' : '#fff', o.d ? C.axis : C.b); g.txt(o.d ? o.n + ' ✗' : o.n, o.x, o.y, { a: 'center', c: o.d ? C.mute : C.ink, b: 1 }); });
    // 跑道
    const X = m => 40 + m / 3.4 * (g.W - 70), Y = 215;
    g.ln(X(0), Y + 22, X(3.4), Y + 22, C.axis, 1); for (let m = 0; m <= 3; m++) g.txt(m + ' m', X(m), Y + 36, { a: 'center', z: 11, c: C.mute });
    g.rect(X(R1W), Y - 40, 8, 62, C.mute); g.txt('牆', X(R1W) + 4, Y - 50, { a: 'center', z: 11, c: C.mute });
    g.ln(X(R1G), Y - 34, X(R1G), Y + 22, C.g, 2, [4, 3]); g.txt('目標', X(R1G), Y - 42, { a: 'center', z: 11, c: C.g });
    if (tt >= R1P0 && tt < R1P1) { g.circ(X(R1P) + 8, Y - 8, 8, C.o, 2, '#fde3d4'); g.txt('人', X(R1P) + 8, Y + 12, { a: 'center', z: 11, c: C.o }); }
    g.rect(X(s[1]) - 30, Y - 16, 30, 24, r.out.k === 'hit' || r.out.k === 'wall' ? (tt >= end ? C.r : C.b) : C.b);
    g.txt(`時間 ${f1(tt)} s　速度 ${f2(s[2])} m/s`, 40, Y - 70, { z: 12, c: C.mute });
    const why = dn.v === 0 ? '' : dn.v === 3 ? (to.v ? '導航不見了，底盤逾時後自己停下。' : '導航不見了，底盤一直用最後一個速度命令。') : fr.v ? '導航發現資料舊了，主動停車。' : to.v ? '導航還活著、還在送命令，底盤的逾時派不上用場。' : `導航一直拿${dn.v === 1 ? '最後一筆光達資料' : '最後一個位置'}來算。`;
    u.say(`結果：${r1Say(r)}。${why}`);
  });
});

// R1.10：三個節點各自要 0.2～1.2 秒準備好。一起開 vs. 受管節點（全部待命後依序 activate）。
function r1Boot(seed, managed) {
  const R = rng(seed), rd = [0, 1, 2].map(() => .2 + R()); // 0 底盤驅動、1 感測器、2 控制器
  if (!managed) return { rd, act: rd, bad: max(rd[0], rd[2]) < rd[1], go: max(...rd) };
  const M = max(...rd), act = [M + .05, M + .1, M + .15];
  return { rd, act, bad: false, go: act[2] };
}
const r1BootStat = m => { const r = seq(20, i => r1Boot(i + 1, m)); return { bad: r.filter(x => x.bad).length, go: r.reduce((a, x) => a + x.go, 0) / 20 }; };
D('R1.10', '開機順序：控制器會不會太早開始', '三個節點準備好的時間各不相同。「一起開」時，每個節點準備好就工作；「受管節點」先讓全部待命，再依序啟動。紅色是控制器在還沒收到感測資料時就送命令給底盤。', u => {
  const md = u.select('開機方式', ['一起開', '受管節點'], 0), g = u.cv(230); let k = 1; u.btn('再開機一次', () => { k = k % 20 + 1; });
  u.draw(() => {
    const r = r1Boot(k, md.v), S = r1BootStat(md.v), X = s => 110 + s / 1.6 * (g.W - 140), names = ['底盤驅動', '感測器', '控制器'];
    for (let s = 0; s <= 1.6 + 1e-9; s += .2) { g.ln(X(s), 20, X(s), 170, C.grid, 1); g.txt(f1(s) + ' s', X(s), 182, { a: 'center', z: 11, c: C.mute }); }
    names.forEach((n, i) => {
      const y = 30 + i * 48; g.txt(n, 12, y + 12, { b: 1 });
      g.rect(X(0), y, X(r.rd[i]) - X(0), 24, '#e6e6e6'); g.rect(X(r.rd[i]), y, X(r.act[i]) - X(r.rd[i]), 24, C.pale); g.rect(X(r.act[i]), y, X(1.6) - X(r.act[i]), 24, C.b);
    });
    if (r.bad) { const a = max(r.rd[0], r.rd[2]), y = 30 + 2 * 48; g.rect(X(a), y, X(r.rd[1]) - X(a), 24, C.r); }
    g.ln(X(r.go), 22, X(r.go), 172, C.ink, 1.5, [4, 3]); g.txt('開始控制', X(r.go) + 4, 14, { z: 11 });
    g.rect(110, 200, 12, 12, '#e6e6e6'); g.txt('準備中', 126, 206, { z: 11, c: C.mute }); g.rect(180, 200, 12, 12, C.pale); g.txt('待命', 196, 206, { z: 11, c: C.mute }); g.rect(236, 200, 12, 12, C.b); g.txt('工作中', 252, 206, { z: 11, c: C.mute });
    u.say(`第 ${k} 次開機${r.bad ? '：控制器先開始送命令，感測資料還沒來' : '：沒有太早送命令'}。20 次開機中，太早送命令 ${S.bad} 次，平均 ${f2(S.go)} 秒後開始控制。`);
  });
});

// ROS 2 篇第二章：機器人描述、TF2、座標的時間
// R2.3：URDF 裡光達的安裝角度或位置寫錯一點。機器人在房間中央原地轉一圈，把每一圈的光達點畫在地圖上。
const R2X = 2.5, R2Y = 1.5, R2L = .25; // 房間半寬、半高（m）；光達裝在底盤前方 0.25 m
function r2Ray(ox, oy, a) { // 從 (ox,oy) 沿角度 a 打到牆的距離
  const c = cos(a), s = sin(a); let d = 1e9;
  if (c > 1e-9) d = min(d, (R2X - ox) / c); if (c < -1e-9) d = min(d, (-R2X - ox) / c);
  if (s > 1e-9) d = min(d, (R2Y - oy) / s); if (s < -1e-9) d = min(d, (-R2Y - oy) / s);
  return d;
}
function r2Scan(dYaw, dPos) {
  const pts = [], bin = {}; let errMax = 0;
  for (let h = 0; h < 24; h++) {
    const psi = h / 24 * 2 * PI, cp = cos(psi), sp = sin(psi), lx = R2L * cp, ly = R2L * sp, bl = R2L + dPos, bx = bl * cp, by = bl * sp;
    for (let j = 0; j < 120; j++) {
      const a = j / 120 * 2 * PI, d = r2Ray(lx, ly, psi + a), tx = lx + d * cos(psi + a), ty = ly + d * sin(psi + a);
      const ex = bx + d * cos(psi + a + dYaw), ey = by + d * sin(psi + a + dYaw);
      pts.push([ex, ey]); errMax = max(errMax, hypot(ex - tx, ey - ty));
      if (tx > R2X - 1e-6) { const b = bin[round(ty * 10)] || (bin[round(ty * 10)] = [1e9, -1e9]); b[0] = min(b[0], ex); b[1] = max(b[1], ex); }
    }
  }
  return { pts, errMax, thick: max(...Object.values(bin).map(b => b[1] - b[0])) };
}
D('R2.3', '光達裝歪一點：地圖會跑掉，也會變糊', '機器人在房間中央原地轉一圈。URDF 裡寫的光達安裝角度或位置和實際差一點，算出來的牆就不在原來的地方。藍點是算出來的牆，灰線是真正的牆。', u => {
  const ya = u.range('安裝角度寫錯', 0, 5, .5, 2, '°'), po = u.range('安裝位置寫錯', 0, 10, 1, 0, ' cm'), g = u.cv(300);
  u.draw(() => {
    const r = r2Scan(ya.v * PI / 180, po.v / 100), S = min((g.W - 40) / (2 * R2X + .6), 250 / (2 * R2Y + .6)), X = x => g.W / 2 + x * S, Y = y => 145 - y * S;
    g.path([[X(-R2X), Y(-R2Y)], [X(R2X), Y(-R2Y)], [X(R2X), Y(R2Y)], [X(-R2X), Y(R2Y)]], C.axis, 2, null, null, true);
    r.pts.forEach(p => g.dot(X(p[0]), Y(p[1]), 1.6, C.b, false));
    g.circ(X(0), Y(0), .3 * S, C.ink, 1.5, '#fff'); g.circ(X(0), Y(0), R2L * S, C.mute, 1, null); g.txt('原地轉一圈', X(0), Y(0) + .3 * S + 12, { a: 'center', z: 11, c: C.mute });
    u.say(`算出來的牆點最多偏了 ${f1(r.errMax * 100)} cm；右邊那面牆的點散開成 ${f1(r.thick * 100)} cm 厚。${ya.v + po.v === 0 ? '描述正確時，牆是一條細線。' : po.v > 0 ? '位置寫錯，誤差跟著機器人轉，牆變糊。' : '角度寫錯，越遠的牆偏越多。'}`);
  });
});

// R2.10、R2.11：機器人每秒轉 w 弧度，手臂上的相機看到桌上的杯子。
// 影像在 ti 拍下，偵測花 det 秒；把杯子從相機座標換到地面座標時，要用某一個時間的底盤座標。
const R2CUP = [.9, .3], R2CAM = .2;
const r2Cam = (t, w) => { const y = w * t, c = cos(y), s = sin(y), dx = R2CUP[0] - c * R2CAM, dy = R2CUP[1] - s * R2CAM; return [c * dx + s * dy, -s * dx + c * dy]; };
const r2Odom = (p, y) => { const c = cos(y), s = sin(y), q = [p[0] + R2CAM, p[1]]; return [c * q[0] - s * q[1], s * q[0] + c * q[1]]; };
const r2Err = (p, y) => { const e = r2Odom(p, y); return hypot(e[0] - R2CUP[0], e[1] - R2CUP[1]); };
D('R2.10', '查座標時，要用哪一個時間', '機器人原地轉，相機在某一刻拍到杯子；影像處理完，才把杯子的位置換算到地面座標。換算時用「現在」的底盤方向，還是「拍照那一刻」的方向？', u => {
  const qt = u.select('換算時用', ['最新的座標（現在）', '拍照那一刻的座標'], 0), w = u.range('機器人轉速', 0, 1, .1, .6, ' rad/s'), dl = u.range('影像處理時間', 0, 300, 10, 200, ' ms'), g = u.cv(300);
  u.draw(() => {
    const ti = 1, tq = ti + dl.v / 1000, p = r2Cam(ti, w.v), yq = qt.v ? w.v * ti : w.v * tq, est = r2Odom(p, yq), err = r2Err(p, yq);
    const S = min(g.W * .55, 250), X = x => g.W * .3 + x * S, Y = y => 190 - y * S;
    const robot = (y, col, fill) => { g.circ(X(0), Y(0), .18 * S, col, 1.5, fill); g.ln(X(0), Y(0), X(cos(y) * R2CAM), Y(sin(y) * R2CAM), col, 3); g.dot(X(cos(y) * R2CAM), Y(sin(y) * R2CAM), 4, col); };
    robot(w.v * ti, C.axis, '#f4f4f4'); robot(w.v * tq, C.ink, null);
    const c0 = [cos(w.v * ti) * R2CAM, sin(w.v * ti) * R2CAM]; g.ln(X(c0[0]), Y(c0[1]), X(R2CUP[0]), Y(R2CUP[1]), C.axis, 1, [4, 3]);
    g.circ(X(R2CUP[0]), Y(R2CUP[1]), 9, C.g, 2.5, '#dff7ef'); g.txt('杯子（真的）', X(R2CUP[0]) + 14, Y(R2CUP[1]) + 6, { z: 11, c: C.g });
    g.ln(X(est[0]) - 7, Y(est[1]) - 7, X(est[0]) + 7, Y(est[1]) + 7, C.r, 2.5); g.ln(X(est[0]) - 7, Y(est[1]) + 7, X(est[0]) + 7, Y(est[1]) - 7, C.r, 2.5);
    if (err > .005) g.txt('手臂要去抓的位置', X(est[0]) - 12, Y(est[1]) - 10, { a: 'right', z: 11, c: C.r });
    g.txt('灰色：拍照那一刻　黑色：處理完的現在', 12, 285, { z: 11, c: C.mute });
    u.say(`手臂要去抓的位置和真正的杯子差 ${f1(err * 100)} cm。${qt.v ? '用拍照那一刻的座標，機器人怎麼轉都對得上。' : w.v === 0 ? '機器人沒在動，用哪個時間都一樣。' : '處理影像的這段時間，機器人又轉了一點，用「現在」的方向去換算就偏了。'}`);
  });
});

// R2.11：座標（TF）每 1/hz 秒發一次，送到要 10 ms。偵測只要 20 ms，常常比座標先到。
const R2DET = .02, R2LAT = .01, R2W = .6, R2N = 200, R2WAIT = .1;
const r2Ti = k => 1 + k * .1 + (k * .0137 % .05);
function r2Img(k, hz, mode) {
  const ti = r2Ti(k), P = 1 / hz, ready = ti + R2DET, p = r2Cam(ti, R2W);
  const need = Math.ceil(ti / P - 1e-9) * P + R2LAT, last = floor((ready - R2LAT) / P + 1e-9) * P; // need：拍照時間之後第一筆座標送到的時間；last：處理完時手上最新一筆座標的時間
  if (need <= ready + 1e-9) return { ti, ready, use: ready, err: r2Err(p, R2W * ti), ok: true, need, last };
  if (mode === 1 && need - ready <= R2WAIT) return { ti, ready, use: need, err: r2Err(p, R2W * ti), ok: true, need, last };
  if (mode === 2) return { ti, ready, use: ready, err: r2Err(p, R2W * last), ok: true, need, last, old: true };
  return { ti, ready, use: ready, ok: false, need, last };
}
function r2ImgStat(hz, mode) {
  const r = seq(R2N, k => r2Img(k, hz, mode)), u = r.filter(x => x.ok), m = (a, f) => a.length ? a.reduce((s, x) => s + f(x), 0) / a.length : 0;
  return { used: u.length, wait: m(u, x => x.use - x.ready), err: m(u, x => x.err) };
}
D('R2.11', '影像到了，座標還沒到', '偵測只花 20 毫秒，處理完時，拍照那一刻的底盤座標常常還在路上。這時候查座標，tf2 會回報「要外插到未來」而查不到。三種處理方法，各有代價。', u => {
  const hz = u.select('底盤座標每秒發布', ['50 次', '10 次'], 0), md = u.select('查不到時', ['丟掉這張影像', '等座標送到（最多 0.1 秒）', '改用手上最新的座標'], 0), g = u.cv(250); let k = 3; u.btn('看下一張影像', () => { k = (k + 1) % R2N; });
  u.draw(() => {
    const H = hz.v ? 10 : 50, r = r2Img(k, H, md.v), S = r2ImgStat(H, md.v), t0 = r.ti - .12, X = t => 90 + (t - t0) / .27 * (g.W - 110);
    for (let m = -100; m <= 150; m += 50) { const x = X(r.ti + m / 1000); g.ln(x, 20, x, 170, C.grid, 1); g.txt((m > 0 ? '+' : '') + m + ' ms', x, 182, { a: 'center', z: 11, c: C.mute }); }
    g.txt('座標', 12, 50, { b: 1 }); g.txt('影像', 12, 125, { b: 1 });
    const P = 1 / H; for (let n = Math.ceil(t0 / P); n * P <= t0 + .27; n++) { const s = n * P, a = s + R2LAT; g.dot(X(s), 42, 4, C.v); g.ln(X(s), 42, X(a), 62, C.v, 1.5); g.ln(X(a), 56, X(a), 68, C.v, 2); }
    g.txt('點：座標的時間　短線：送到的時間', X(t0) + 4, 82, { z: 11, c: C.mute });
    g.dot(X(r.ti), 118, 5, C.o); g.rect(X(r.ti), 128, X(r.ready) - X(r.ti), 12, C.o);
    if (r.ok && r.use > r.ready + 1e-9) g.rect(X(r.ready), 128, X(r.use) - X(r.ready), 12, '#fde3d4', C.o);
    g.ln(X(r.ti), 30, X(r.ti), 160, C.o, 1, [3, 3]); g.txt('拍照', X(r.ti) - 6, 104, { a: 'right', z: 11, c: C.o });
    g.txt(r.ok ? (r.old ? '用了比拍照時間還舊的座標' : r.use > r.ready + 1e-9 ? '等到座標才換算' : '座標已經在手上') : '查不到，丟掉', X(r.use) + 6, 150, { z: 11, c: r.ok ? (r.old ? C.r : C.g) : C.r, b: 1 });
    u.say(`第 ${k + 1} 張影像。200 張影像中：用了 ${S.used} 張、丟掉 ${R2N - S.used} 張；平均多等 ${round(S.wait * 1000)} 毫秒；杯子位置平均偏 ${f1(S.err * 100)} cm。`);
  });
});

// ROS 2 篇第三章：QoS、佇列、executor
// R3.2：50 Hz 的資料走無線網路，有的封包會掉。簡化模型：送到要 5 ms；Reliable 掉了就重送，每次重送多等 100 ms，
// 而且資料要照順序交給程式（後面的資料要等前面那筆補到）；Best Effort 掉了就算了。控制程式每 1 ms 看一次「手上最新的資料多舊」。
const R3P = .02, R3N = 1000, R3RT = .1;
function r3Net(loss, rel, seed = 3) {
  const R = rng(seed), arr = [];
  for (let k = 0; k < R3N; k++) { let d = .005; if (R() < loss) { if (!rel) { arr.push(null); continue; } d += R3RT; while (R() < loss) d += R3RT; } arr.push(k * R3P + d); }
  if (rel) for (let k = 1; k < R3N; k++) arr[k] = max(arr[k], arr[k - 1]);
  const ev = arr.map((a, k) => [a, k]).filter(x => x[0] !== null).sort((a, b) => a[0] - b[0]), tr = [];
  let j = 0, last = 0;
  for (let i = 500; i < (R3N * R3P - .5) * 1000; i++) { const t = i / 1000; while (j < ev.length && ev[j][0] <= t) { last = max(last, ev[j][1]); j++; } tr.push([t, (t - last * R3P) * 1000]); }
  const a = tr.map(p => p[1]).sort((x, y) => x - y);
  return { tr, avg: a.reduce((s, x) => s + x, 0) / a.length, p99: a[floor(a.length * .99)], over: a.filter(x => x > 100).length / a.length };
}
D('R3.2', '掉封包時：Reliable 和 Best Effort 誰的資料比較新', '50 Hz 的資料走無線網路。Reliable 掉了會重送，而且照順序交給程式；Best Effort 掉了就不補。圖是控制程式手上最新的資料有多舊。（簡化模型：每次重送多等 100 ms）', u => {
  const rl = u.select('可靠度', ['Reliable（掉了重送）', 'Best Effort（掉了不補）'], 0), ls = u.range('掉封包', 0, 30, 5, 5, '%'), g = u.cv(280);
  u.draw(() => {
    const r = r3Net(ls.v / 100, rl.v === 0), P = g.plot({ ...wide(g), xr: [.5, 4.5], yr: [0, 400], xl: '時間 (s)', yl: '資料多舊 (ms)' });
    P.hl(100, '100 ms'); P.line(r.tr.filter(p => p[0] <= 4.5), rl.v === 0 ? C.b : C.o, rl.v === 0 ? 'Reliable' : 'Best Effort', 1.5);
    u.say(`20 秒內：資料平均 ${round(r.avg)} ms 舊；最舊的 1% 超過 ${round(r.p99)} ms；有 ${f1(r.over * 100)}% 的時間，手上的資料超過 100 ms 舊。`);
  });
});

// R3.3：感測 100 Hz，訂閱者照順序一筆一筆處理，每筆要 p 秒；Keep Last 深度 N，滿了丟最舊的。
function r3Queue(p, N, T = 6) {
  const dt = .0005, Q = [], tr = []; let busy = 0, next = 0, used = 0;
  for (let i = 0; i * dt < T; i++) {
    const t = i * dt;
    if (t >= next - 1e-9) { Q.push(next); if (Q.length > N) Q.shift(); next += .01; }
    if (t >= busy - 1e-9 && Q.length) { const s = Q.shift(); busy = t + p; tr.push([t + p, (t + p - s) * 1000]); if (t >= T - 1) used++; }
  }
  const end = tr.filter(q => q[0] >= T - 1);
  return { tr, used, age: end.reduce((s, q) => s + q[1], 0) / end.length };
}
D('R3.3', '佇列越深，資料越舊', '感測器每秒送 100 筆（每 10 ms 一筆）。訂閱者照順序一筆一筆處理。處理得比 10 ms 慢時，佇列會排滿，排在後面的資料要等很久才輪到。圖是「正在處理的那筆資料」有多舊。', u => {
  const pt = u.range('每筆處理時間', 5, 40, 1, 15, ' ms'), dp = u.select('佇列深度', ['1', '10', '100'], 1), g = u.cv(280);
  u.draw(() => {
    const N = [1, 10, 100][dp.v], r = r3Queue(pt.v / 1000, N), P = g.plot({ ...wide(g), xr: [0, 6], yr: [0, max(50, Math.ceil(max(...r.tr.map(q => q[1])) / 50) * 50 + 50)], xl: '時間 (s)', yl: '資料多舊 (ms)' });
    P.line(r.tr, C.b, '深度 ' + N, 2);
    u.say(`每秒進來 100 筆，處理了 ${r.used} 筆。最後 1 秒，正在處理的資料平均已經 ${round(r.age)} ms 舊。${pt.v <= 10 ? '處理得比資料進來快，佇列不會排起來。' : N === 1 ? '深度 1：一定拿最新的那筆，其他的丟掉。' : '佇列排滿了，每筆都要先等前面的處理完。'}`);
  });
});

// R3.9：倒立擺（a=30，PD 90／12，控制 100 Hz）和 10 Hz 的影像處理放在同一個程式。
// 「同一個 callback group」：executor 一次只執行一個 callback，影像處理時控制要等；「分開」：控制在另一條執行緒，照常每 10 ms 算一次。
// 在影像處理剛開始時推一下（最壞的時機）。
function r3Exec(Cms, sep) {
  const dt = .0002, tr = [], a = 30, kp = 90, kd = 12; let x = 0, v = 0, uq = 0, busy = 0, nC = 0, nK = .5, pend = 0, mx = 0, pushed = 0, lastC = 0, gap = 0, imgs = [];
  for (let i = 0; i * dt < 2; i++) {
    const t = i * dt;
    if (t >= nK - 1e-9) { pend++; nK += .1; }
    const due = t >= nC - 1e-9, fire = () => { uq = -kp * x - kd * v; if (t > .45) gap = max(gap, t - lastC); lastC = t; nC += .01; while (nC <= t) nC += .01; };
    if (sep) { if (due) fire(); if (t >= busy - 1e-9 && pend) { pend--; busy = t + Cms / 1000; imgs.push([t, busy]); } }
    else if (t >= busy - 1e-9) { if (due) { fire(); busy = t + .0003; } else if (pend) { pend--; busy = t + Cms / 1000; imgs.push([t, busy]); } }
    if (!pushed && t >= .501) { v += .5; pushed = 1; }
    v += (a * x + uq) * dt; x += v * dt; mx = max(mx, abs(x));
    if (i % 10 === 0) tr.push([t, x * 180 / PI]);
  }
  return { tr, mx: mx * 180 / PI, gap: gap * 1000, imgs };
}
D('R3.9', '影像處理卡住控制：推一下就看得出來', '倒立擺的控制每 10 ms 要算一次，同一個程式裡還有每秒 10 次的影像處理。在影像處理剛開始的那一刻推一下。控制和影像放在同一個 callback group 時，控制要等影像處理完才能算。', u => {
  const md = u.select('執行方式', ['同一個 callback group', '控制分開（另一個 group）'], 0), cb = u.range('影像處理時間', 0, 99, 1, 80, ' ms'), g = u.cv(280);
  u.draw(() => {
    const r = r3Exec(cb.v, md.v === 1), P = g.plot({ ...wide(g), xr: [.3, 2], yr: [-4, 4], xl: '時間 (s)', yl: '傾角 (°)' });
    r.imgs.forEach(([s, e]) => { if (e > s + 1e-6 && s < 2) g.rect(P.X(s), P.y + P.h - 10, max(1, P.X(min(e, 2)) - P.X(s)), 10, '#fde3d4'); });
    P.vl(.501, '推一下'); P.hl(0); P.line(r.tr.filter(p => p[0] >= .3), md.v ? C.g : C.b, md.v ? '控制分開' : '同一個 callback group', 2);
    g.txt('底部色塊：影像處理在執行', P.x + P.w, P.y + P.h - 18, { a: 'right', z: 11, c: C.o });
    u.say(`推一下之後，最大傾角 ${f1(r.mx)}°。控制本來每 10 ms 算一次，最久隔了 ${round(r.gap)} ms 才算到。`);
  });
});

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

// ROS 2 篇第五章：估測、Nav2、MoveIt 2
// R5.3：底盤繞 4 × 4 m 走一圈（直走 0.5 m/s、原地轉 0.5 rad/s）。轉彎時輪子打滑，輪子算出的轉向少 15%。
// IMU 的轉向誤差 0.02 rad/s（照實際填）。融合時，兩邊依「訊息裡填的誤差」分配信任：誤差填得越小，越被相信。
const R5SO = [.001, .01, .05, .1];
function r5Loop(so, seed = 7) {
  const R = rng(seed), gn = () => { let a = 0; for (let i = 0; i < 12; i++) a += R(); return a - 6; };
  const dt = .02, segs = [], tr = [], es = []; for (let k = 0; k < 4; k++) { segs.push([.5, 0, 8]); segs.push([0, .5, PI / 2 / .5]); }
  let x = 0, y = 0, th = 0, ex = 0, ey = 0, et = 0; const wo = 1 / (so * so), wi = 1 / (.02 * .02);
  for (const [v, w, T] of segs) for (let t = 0; t < T - 1e-9; t += dt) {
    x += v * cos(th) * dt; y += v * sin(th) * dt; th += w * dt;
    const wf = (w * .85 * wo + (w + .02 * gn() + .0005) * wi) / (wo + wi);
    ex += v * cos(et) * dt; ey += v * sin(et) * dt; et += wf * dt;
    tr.push([x, y]); es.push([ex, ey]);
  }
  return { tr, es, pe: hypot(ex - x, ey - y), he: (et - th) * 180 / PI };
}
D('R5.3', '訊息裡的誤差填錯：融合定位相信了打滑的輪子', '底盤繞 4 × 4 公尺走一圈，轉彎時輪子打滑，輪子算出的轉向少了 15%。IMU 比較準。融合節點會照「訊息裡填的誤差」決定相信誰。輪子的驅動程式把誤差填成多少？', u => {
  const so = u.select('輪子里程計填的轉向誤差', ['0.001 rad/s（填太小）', '0.01 rad/s', '0.05 rad/s', '0.1 rad/s（照實際）'], 0), g = u.cv(300);
  u.draw(() => {
    const r = r5Loop(R5SO[so.v]), S = min((g.W - 60) / 7.5, 240 / 5.5), X = x => g.W / 2 - 2 * S + x * S, Y = y => 260 - y * S;
    g.path(r.tr.map(p => [X(p[0]), Y(p[1])]), C.axis, 3); g.path(r.es.map(p => [X(p[0]), Y(p[1])]), C.b, 2);
    g.dot(X(0), Y(0), 5, C.ink); g.txt('起點', X(0) - 8, Y(0) + 4, { a: 'right', z: 11, c: C.mute });
    const e = r.es[r.es.length - 1]; g.dot(X(e[0]), Y(e[1]), 5, C.r); g.txt('融合結果認為的終點', X(e[0]) + 8, Y(e[1]) + 12, { z: 11, c: C.r });
    g.ln(14, 16, 34, 16, C.axis, 3); g.txt('真正走的路', 40, 16, { z: 11, c: C.mute }); g.ln(120, 16, 140, 16, C.b, 2); g.txt('融合定位算出的路', 146, 16, { z: 11, c: C.mute });
    u.say(`走完一圈：融合定位認為的位置偏了 ${round(r.pe * 100)} cm，方向偏了 ${f1(abs(r.he))}°。${so.v === 0 ? '輪子說自己很準，融合節點就幾乎只相信輪子。' : so.v === 3 ? '輪子照實際填誤差，融合節點主要相信 IMU 的轉向。' : '誤差填得越小，輪子的打滑越被當真。'}`);
  });
});

// R5.6：8 × 5 m 的兩個房間，中間的牆有一道 0.4 m 的窄縫和一道 0.8 m 的門。真正的機器人半徑 0.25 m。
// 代價地圖：離障礙物比「設定的半徑」近的格子不能走；從設定的半徑到膨脹半徑之間，代價隨距離指數下降（係數 10）。
// 規劃器：8 方向的 Dijkstra，每一步的成本 = 長度 ×（1 + 代價 / 50）。這是簡化的規劃器，不是 Nav2 的原始碼。
const R5C = .05, R5W = 160, R5H = 100, R5REAL = .25;
let r5M = null;
const r5Map = () => r5M || (r5M = (() => {
  const occ = new Uint8Array(R5W * R5H), set = (x0, y0, x1, y1) => { for (let i = floor(x0 / R5C + 1e-9); i < Math.ceil(x1 / R5C - 1e-9); i++) for (let j = floor(y0 / R5C + 1e-9); j < Math.ceil(y1 / R5C - 1e-9); j++) if (i >= 0 && j >= 0 && i < R5W && j < R5H) occ[j * R5W + i] = 1; };
  set(0, 0, 8, .05); set(0, 4.95, 8, 5); set(0, 0, .05, 5); set(7.95, 0, 8, 5);
  set(3.95, 0, 4.05, 2.3); set(3.95, 2.7, 4.05, 3.8); set(3.95, 4.6, 4.05, 5); set(1.5, 3.2, 2.6, 3.6);
  const obs = []; for (let k = 0; k < R5W * R5H; k++) if (occ[k]) obs.push([k % R5W, floor(k / R5W)]);
  const dist = new Float32Array(R5W * R5H);
  for (let j = 0; j < R5H; j++) for (let i = 0; i < R5W; i++) { let m = 99; for (const [a, b] of obs) { const d = (a - i) * (a - i) + (b - j) * (b - j); if (d < m) m = d; } dist[j * R5W + i] = sqrt(m) * R5C; }
  return { occ, dist };
})());
const r5Memo = {};
function r5Plan(rad, infl) {
  const key = rad + '/' + infl; if (r5Memo[key]) return r5Memo[key];
  const { dist } = r5Map(), N = R5W * R5H, cost = new Float32Array(N);
  for (let q = 0; q < N; q++) { const d = dist[q]; cost[q] = d < rad - 1e-6 ? Infinity : d <= infl ? 252 * exp(-10 * (d - rad)) : 0; }
  const si = round(1.5 / R5C) * R5W + round(1 / R5C), gi = round(1.5 / R5C) * R5W + round(7 / R5C), D = new Float64Array(N).fill(Infinity), P = new Int32Array(N).fill(-1), hp = [[0, si]]; D[si] = 0;
  const push = x => { hp.push(x); let i = hp.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (hp[p][0] <= hp[i][0]) break; [hp[p], hp[i]] = [hp[i], hp[p]]; i = p; } };
  const pop = () => { const t = hp[0], l = hp.pop(); if (hp.length) { hp[0] = l; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < hp.length && hp[a][0] < hp[m][0]) m = a; if (b < hp.length && hp[b][0] < hp[m][0]) m = b; if (m === i) break; [hp[m], hp[i]] = [hp[i], hp[m]]; i = m; } } return t; };
  while (hp.length) {
    const [d, q] = pop(); if (d > D[q]) continue; const qi = q % R5W, qj = floor(q / R5W);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue; const vi = qi + di, vj = qj + dj; if (vi < 0 || vj < 0 || vi >= R5W || vj >= R5H) continue;
      const v = vj * R5W + vi; if (cost[v] === Infinity) continue; const nd = d + hypot(di, dj) * (1 + cost[v] / 50); if (nd < D[v]) { D[v] = nd; P[v] = q; push([nd, v]); }
    }
  }
  let res;
  if (D[gi] === Infinity) res = { path: null, cost };
  else {
    const path = []; for (let v = gi; v >= 0; v = P[v]) path.push(v); path.reverse();
    const md = min(...path.map(v => dist[v])), mo = min(...path.filter(v => abs((v % R5W) * R5C - 4) > .3).map(v => dist[v]));
    res = { path, cost, gap: path.some(v => abs((v % R5W) * R5C - 4) < .1 && floor(v / R5W) * R5C < 2.8), md, mo, len: path.length };
  }
  return (r5Memo[key] = res);
}
const R5RAD = [.15, .25, .45];
D('R5.6', '代價地圖：機器人半徑與膨脹半徑設錯會怎樣', '機器人要從左邊房間開到右邊房間。中間的牆有一道 0.4 m 的窄縫和一道 0.8 m 的門；真正的機器人直徑 0.5 m。紅色是不能走的格子，橘色是代價高、盡量不走的格子。（簡化的規劃器）', u => {
  const rd = u.select('設定的機器人半徑', ['0.15 m（寫小了）', '0.25 m（正確）', '0.45 m（寫大了）'], 1), inf = u.range('膨脹半徑', .25, .8, .05, .55, ' m'), g = u.cv(320);
  u.draw(() => {
    const rad = R5RAD[rd.v], r = r5Plan(rad, max(rad, round(inf.v * 100) / 100)), S = min((g.W - 20) / 8, 290 / 5), ox = (g.W - 8 * S) / 2, X = i => ox + i * R5C * S, Y = j => 300 - j * R5C * S, cs = R5C * S + .5;
    for (let j = 0; j < R5H; j++) for (let i = 0; i < R5W; i++) {
      const q = j * R5W + i, c = r.cost[q];
      if (r5Map().occ[q]) g.rect(X(i), Y(j + 1), cs, cs, C.ink); else if (c === Infinity) g.rect(X(i), Y(j + 1), cs, cs, '#f3b6b6'); else if (c > 1) g.rect(X(i), Y(j + 1), cs, cs, `rgba(244,114,48,${min(.55, c / 252 * .55 + .05)})`);
    }
    if (r.path) g.path(r.path.map(v => [X((v % R5W) + .5), Y(floor(v / R5W) + .5)]), r.gap ? C.r : C.b, 3);
    g.dot(X(20.5), Y(30.5), 6, C.g); g.txt('起點', X(20.5), Y(30.5) + 16, { a: 'center', z: 11 }); g.dot(X(140.5), Y(30.5), 6, C.g); g.txt('終點', X(140.5), Y(30.5) + 16, { a: 'center', z: 11 });
    g.txt('窄縫 0.4 m →', X(76), Y(50), { a: 'right', z: 11, c: C.ink }); g.txt('門 0.8 m →', X(76), Y(84), { a: 'right', z: 11, c: C.ink });
    const m = r.path ? round((r.mo - R5REAL) * 100) : 0;
    u.say(!r.path ? '結果：找不到路。半徑寫大了，連 0.8 m 的門都被當成過不去。' : r.gap ? '結果：規劃走窄縫，但真正的機器人比設定的大，會卡在窄縫撞牆。' : `結果：從門通過。門以外的地方，機器人邊緣離牆最近 ${m} cm。${m < 10 ? '膨脹半徑太小，路徑貼著障礙物走，定位差一點就會擦到。' : ''}`);
  });
});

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

start();
})();
