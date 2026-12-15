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
