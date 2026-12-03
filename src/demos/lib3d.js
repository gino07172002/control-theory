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
