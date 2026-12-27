/* Forma: turns a picture into what the bench can make.
   open(file)         any picture the browser can draw (PNG, JPG, SVG, WebP, GIF, BMP), as a canvas
   ink(src, opt)      what to carve or burn, as a white-on-clear canvas: line work, or tones for a photograph
   outline(src)       a closed outline for the piece itself, traced from the picture's silhouette
   heart(), oval()    the same kind of outline, for the built-in shapes; board(ar) is a plain one in any proportions
   Everything runs in the browser on a scaled-down copy; the picture is never uploaded. */
(function () {
'use strict';
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* A scaled copy of the picture, as pixels. SVGs with no stated size get a square to live in. */
function raster(img, max) {
  const iw = img.naturalWidth || img.width || 600, ih = img.naturalHeight || img.height || 600;
  const k = Math.min(1, max / Math.max(iw, ih)), w = Math.max(2, Math.round(iw * k)), h = Math.max(2, Math.round(ih * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, w, h);
  return { w, h, a: x.getImageData(0, 0, w, h).data };   // throws if the browser refuses to read this image
}
const lumAt = (a, i) => (a[i] * .299 + a[i + 1] * .587 + a[i + 2] * .114) / 255;
/* What is "paper" in this picture: clear pixels if it has any, otherwise the colour its frame mostly has.
   flat says how much of the frame agrees with that colour; a photograph has no paper and scores low. */
function ground(a, w, h) {
  let clear = 0;
  for (let i = 3; i < a.length; i += 4) if (a[i] < 128) clear++;
  if (clear > w * h * .02) return { alpha: true };
  const hr = new Uint32Array(256), hg = new Uint32Array(256), hb = new Uint32Array(256), ix = [];
  const add = (x, y) => { const i = (y * w + x) * 4; hr[a[i]]++; hg[a[i + 1]]++; hb[a[i + 2]]++; ix.push(i); };
  for (let x = 0; x < w; x++) { add(x, 0); add(x, h - 1); }
  for (let y = 1; y < h - 1; y++) { add(0, y); add(w - 1, y); }
  const mid = (H) => { let s = 0; for (let v = 0; v < 256; v++) { s += H[v]; if (s * 2 >= ix.length) return v; } return 255; };
  const r = mid(hr), g = mid(hg), b = mid(hb);
  let same = 0;
  for (const i of ix) if (Math.abs(a[i] - r) + Math.abs(a[i + 1] - g) + Math.abs(a[i + 2] - b) < 96) same++;
  return { alpha: false, r, g, b, lum: (r * .299 + g * .587 + b * .114) / 255, flat: same / ix.length };
}

/* The drawing itself: how strongly each pixel should be cut, trimmed to where there is something to cut.
   A picture is read in one of two ways:
     lines  each pixel is either drawing or ground: line art, lettering, a logo in flat colours
     tones  each pixel is cut by degree, darker for darker: a photograph, a shaded illustration
   opt.as asks for 'line' or 'tone'; left to itself the picture decides (auto in the result says which it chose).
   The ground is told apart from the picture alone: clear pixels, a plain colour round the frame, or none at all.
   opt.level (0 to 1) moves the line between drawing and ground, or lightens and darkens the tones;
   opt.relief swaps the two, so the ground is cut away and the drawing is left standing. */
function ink(img, opt) {
  const relief = !!(opt && opt.relief), level = opt && opt.level != null ? opt.level : .5, want = (opt && opt.as) || 'auto';
  const { w, h, a } = raster(img, 720), gr = ground(a, w, h), n = w * h;
  const kind = gr.alpha ? 'clear' : gr.flat < .6 ? 'none' : 'paper';
  const edge = (base) => { const c = Math.max(.05, Math.min(.92, base - (level - .5) * .5)); return [Math.max(.01, c - .16), Math.min(.99, c + .16)]; };
  const there = new Float32Array(n), line = new Float32Array(n), tone = new Float32Array(n), lum = new Float32Array(n);
  /* the tones present, between the darkest and the lightest three in a hundred */
  const range = (use) => { const H = new Uint32Array(256); let m = 0;
    for (let i = 0; i < n; i++) if (use(i)) { H[Math.round(lum[i] * 255)]++; m++; }
    const at = (f) => { let s = 0; for (let k = 0; k < 256; k++) { s += H[k]; if (s >= m * f) return k / 255; } return 1; };
    return m ? [at(.03), at(.97)] : [0, 1]; };
  for (let i = 0; i < n; i++) lum[i] = lumAt(a, i * 4);
  let plain = false;
  if (kind === 'clear') {
    /* on a clear ground everything drawn counts, except white, which stands for bare material (line art exported with white fills) */
    const [p, q] = edge(.3); let opaque = 0, kept = 0;
    for (let i = 0; i < n; i++) { const j = i * 4; there[i] = a[j + 3] / 255; line[i] = there[i] * smooth(p, q, Math.min(1, (765 - a[j] - a[j + 1] - a[j + 2]) / 765 * 1.6)); if (there[i] > .5) opaque++; if (line[i] > .5) kept++; }
    if (kept < opaque * .03 || kept > opaque * .97) { plain = true; line.set(there); }
    const [L0, L1] = range((i) => there[i] > .5), sp = L1 - L0;
    for (let i = 0; i < n; i++) tone[i] = there[i] * (sp < .12 ? 1 : Math.max(0, Math.min(1, (L1 - lum[i]) / sp)));
  } else if (kind === 'paper') {
    const [p, q] = edge(.3), dark = gr.lum < .45; let top = 0; const far = new Float32Array(n), H = new Uint32Array(101); let m = 0;
    for (let i = 0; i < n; i++) {
      const j = i * 4, byTone = dark ? (lum[i] - gr.lum) / (1 - gr.lum) : (gr.lum - lum[i]) / gr.lum;
      const byColour = (Math.abs(a[j] - gr.r) + Math.abs(a[j + 1] - gr.g) + Math.abs(a[j + 2] - gr.b)) / 765 * 1.6;
      there[i] = 1; line[i] = smooth(p, q, Math.max(byTone, Math.min(1, byColour)));
      far[i] = Math.max(0, Math.min(1, Math.max(byTone, byColour * .6)));
      if (far[i] > .14) { H[Math.round(far[i] * 100)]++; m++; }
    }
    for (let k = 0, s = 0; k <= 100; k++) { s += H[k]; if (s >= m * .97) { top = k / 100; break; } }
    for (let i = 0; i < n; i++) tone[i] = far[i] < .06 ? 0 : Math.min(1, far[i] / Math.max(top, .2));
  } else {
    const [L0, L1] = range(() => true), sp = Math.max(L1 - L0, .08), [p, q] = edge(.5);
    for (let i = 0; i < n; i++) { there[i] = 1; tone[i] = Math.max(0, Math.min(1, (L1 - lum[i]) / sp)); line[i] = smooth(p, q, tone[i]); }
  }
  /* which reading suits the picture: many different tones over a good part of it mean shading, not line work */
  let x0 = w, x1 = -1, y0 = h, y1 = -1, on = 0; const B = new Uint32Array(16);
  for (let i = 0; i < n; i++) if (line[i] > .5) { on++; B[Math.min(15, (lum[i] * 16) | 0)]++; const x = i % w, y = (i / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const shades = B.reduce((s, c) => s + (c > on * .04 ? 1 : 0), 0), spread = on ? on / ((x1 - x0 + 1) * (y1 - y0 + 1)) : 0;
  const auto = kind === 'none' || (shades >= 6 && spread >= .2) ? 'tone' : 'line', asTone = want === 'tone' || (want !== 'line' && auto === 'tone');
  const v = asTone ? tone : line;
  if (asTone) { const g = Math.pow(2, (.5 - level) * 3); x0 = w; x1 = -1; y0 = h; y1 = -1;
    for (let i = 0; i < n; i++) { v[i] = Math.pow(v[i], g); if (v[i] > .1) { const x = i % w, y = (i / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } }
  if (x1 < 0) return null;   // nothing stands out from the ground
  if (relief) { x0 = y0 = 0; x1 = w - 1; y1 = h - 1; }
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1, c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const cx = c.getContext('2d'), d = cx.createImageData(cw, ch); let sum = 0;
  for (let y = 0; y < ch; y++) for (let xx = 0; xx < cw; xx++) {
    let s = v[(y + y0) * w + xx + x0]; if (relief) s = 1 - s;
    const o = (y * cw + xx) * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = 255; d.data[o + 3] = Math.round(s * 255); sum += s;
  }
  cx.putImageData(d, 0, 0);
  return { canvas: c, w: cw, h: ch, cover: sum / (cw * ch), tone: asTone, auto, ground: kind, plain: plain && !asTone };
}

/* ---- outlines ---- */
const G = 384, PAD = 14, BLUR = 2;   // working grid (longest side), clear margin around it, softening radius
function boxBlur(src, w, h, r) {
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h), n = 2 * r + 1;
  for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x <= r; x++) s += src[y * w + Math.max(0, Math.min(w - 1, x))];
    for (let x = 0; x < w; x++) { tmp[y * w + x] = s / n; s += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)]; } }
  for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += tmp[Math.max(0, Math.min(h - 1, y)) * w + x];
    for (let y = 0; y < h; y++) { out[y * w + x] = s / n; s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; } }
  return out;
}
/* Marching squares: every closed line where the field crosses one half. */
function loops(F, W, H) {
  const pts = new Map(), link = new Map(), iso = .5;
  const key = (x, y, flat) => (y * (W + 1) + x) * 2 + (flat ? 0 : 1);
  const join = (p, q) => { pts.set(p[0], p[1]); pts.set(q[0], q[1]);
    (link.get(p[0]) || link.set(p[0], []).get(p[0])).push(q[0]); (link.get(q[0]) || link.set(q[0], []).get(q[0])).push(p[0]); };
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const a = F[y * W + x], b = F[y * W + x + 1], c = F[(y + 1) * W + x + 1], d = F[(y + 1) * W + x];
    const m = (a > iso ? 8 : 0) | (b > iso ? 4 : 0) | (c > iso ? 2 : 0) | (d > iso ? 1 : 0);
    if (m === 0 || m === 15) continue;
    const T = () => [key(x, y, true), [x + (iso - a) / (b - a), y]], R = () => [key(x + 1, y, false), [x + 1, y + (iso - b) / (c - b)]];
    const B = () => [key(x, y + 1, true), [x + (iso - d) / (c - d), y + 1]], L = () => [key(x, y, false), [x, y + (iso - a) / (d - a)]];
    if (m === 1 || m === 14) join(L(), B()); else if (m === 2 || m === 13) join(B(), R()); else if (m === 3 || m === 12) join(L(), R());
    else if (m === 4 || m === 11) join(T(), R()); else if (m === 6 || m === 9) join(T(), B()); else if (m === 7 || m === 8) join(L(), T());
    else if (m === 5) { join(L(), T()); join(B(), R()); } else { join(L(), B()); join(T(), R()); }
  }
  const out = [], seen = new Set();
  for (const k0 of link.keys()) {
    if (seen.has(k0)) continue;
    const loop = []; let k = k0, prev = -1;
    while (k !== undefined && !seen.has(k)) { seen.add(k); loop.push(pts.get(k)); const n = link.get(k); const nx = n[0] !== prev ? n[0] : n[1]; prev = k; k = nx; }
    if (loop.length > 8) out.push(loop);
  }
  return out;
}
const areaOf = (p) => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += (p[j][0] + p[i][0]) * (p[j][1] - p[i][1]); return s / 2; };
/* Drop the points a straight line already covers (Ramer-Douglas-Peucker). */
function thin(p, eps) {
  const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1;
  const st = [[0, p.length - 1]];
  while (st.length) {
    const [i, j] = st.pop(); let far = -1, fd = eps;
    const ax = p[i][0], ay = p[i][1], bx = p[j][0] - ax, by = p[j][1] - ay, len = Math.hypot(bx, by) || 1;
    for (let k = i + 1; k < j; k++) { const d = Math.abs((p[k][0] - ax) * by - (p[k][1] - ay) * bx) / len; if (d > fd) { fd = d; far = k; } }
    if (far > 0) { keep[far] = 1; st.push([i, far], [far, j]); }
  }
  return p.filter((_, i) => keep[i]);
}
/* The biggest box for text and drawings that stays inside the outline: tried at several proportions, a few places. */
function roomIn(cov, W, H) {
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H && cov[(y | 0) * W + (x | 0)] > .5;
  let sx = 0, sy = 0, n = 0;
  for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) if (cov[y * W + x] > .5) { sx += x; sy += y; n++; }
  if (!n) return { x: 0, y: 0, w: .7, h: .7 };
  const cx = sx / n, cy = sy / n, edge = Math.max(W, H) * .035, spots = [[cx, cy], [W / 2, H / 2], [cx, cy - H * .06], [cx, cy + H * .06]];
  const fits = (px, py, hw, hh) => { const a = hw + edge, b = hh + edge;
    for (let t = 0; t <= 1.0001; t += 1 / 12) { const u = -a + 2 * a * t, v = -b + 2 * b * t; if (!inside(px + u, py - b) || !inside(px + u, py + b) || !inside(px - a, py + v) || !inside(px + a, py + v)) return false; }
    return true; };
  let best = null;
  for (const [px, py] of spots) for (const ar of [3, 2.2, 1.6, 1.15, .8]) {
    let lo = 0, hi = Math.max(W, H);
    for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; fits(px, py, m * ar, m) ? lo = m : hi = m; }
    const score = lo * lo * ar * (ar >= 1.15 ? 1 : .8);
    if (lo > 2 && (!best || score > best.score)) best = { score, x: px, y: py, hw: lo * ar, hh: lo };
  }
  if (!best) return { x: 0, y: 0, w: .5, h: .5 };
  return { x: best.x / W - .5, y: best.y / H - .5, w: 2 * best.hw / W, h: 2 * best.hh / H };   // centre and size, as fractions of the piece
}
/* From a filled silhouette drawn into the working grid: the soft field the shader reads, the outline as points, and room for the design. */
function build(draw, gw, gh) {
  const W = gw + PAD * 2, H = gh + PAD * 2, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#000'; x.translate(PAD, PAD); draw(x, gw, gh); x.setTransform(1, 0, 0, 1, 0, 0);
  const a = x.getImageData(0, 0, W, H).data, cov = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) cov[i] = a[i * 4 + 3] / 255;
  let F = cov; for (let i = 0; i < 3; i++) F = boxBlur(F, W, H, BLUR);
  const all = loops(F, W, H); if (!all.length) return null;
  let line = all.reduce((p, q) => (Math.abs(areaOf(q)) > Math.abs(areaOf(p)) ? q : p));
  { let far = 0, fd = 0;   // a closed line is thinned in two halves, split at the point farthest from its start
    line.forEach((q, i) => { const d = Math.hypot(q[0] - line[0][0], q[1] - line[0][1]); if (d > fd) { fd = d; far = i; } });
    line = thin(line.slice(0, far + 1), .22).slice(0, -1).concat(thin(line.slice(far).concat([line[0]]), .22).slice(0, -1)); }
  const ar = gh / gw;
  let poly = line.map(([px, py]) => [(px - PAD) / gw - .5, -((py - PAD) / gh - .5) * ar]);   // x across the piece, y up, in widths
  if (areaOf(poly) < 0) poly.reverse();
  /* what the shader samples: the field over the piece's own rectangle */
  const t = document.createElement('canvas'); t.width = gw; t.height = gh;
  const tx = t.getContext('2d'), d = tx.createImageData(gw, gh), inner = new Float32Array(gw * gh);
  let covered = 0; const rows = [];
  for (let y = 0; y < gh; y++) { let lo = gw, hi = -1;
    for (let xx = 0; xx < gw; xx++) { const f = F[(y + PAD) * W + xx + PAD], o = (y * gw + xx) * 4, q = Math.round(f * 255);
      d.data[o] = d.data[o + 1] = d.data[o + 2] = q; d.data[o + 3] = 255; inner[y * gw + xx] = f;
      if (f > .5) { covered++; if (xx < lo) lo = xx; if (xx > hi) hi = xx; } }
    rows.push(hi < 0 ? null : [lo / gw - .5, (hi + 1) / gw - .5]); }
  tx.putImageData(d, 0, 0);
  return { tex: t, poly, ar, rows, cover: covered / (gw * gh), box: roomIn(inner, gw, gh) };
}

/* The piece's outline from a picture: everything the paper does not reach from the edges, so a closed line counts as a filled shape. */
function outline(img) {
  const { w, h, a } = raster(img, 640), gr = ground(a, w, h), n = w * h;
  if (!gr.alpha && gr.flat < .6) return { why: 'cheio', ar: h / w };   // a photograph: no plain ground to tell a shape from
  const mark = new Uint8Array(n), paper = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (gr.alpha) mark[i] = a[i * 4 + 3] < 64 ? 0 : 1;
    else mark[i] = Math.abs(a[i * 4] - gr.r) + Math.abs(a[i * 4 + 1] - gr.g) + Math.abs(a[i * 4 + 2] - gr.b) < 96 ? 0 : 1;
  }
  /* a line one pixel thicker, so a hairline with a small gap still closes its shape */
  for (let i = 0; i < n; i++) { const x = i % w; paper[i] = mark[i] || (x > 0 && mark[i - 1]) || (x < w - 1 && mark[i + 1]) || (i >= w && mark[i - w]) || (i < n - w && mark[i + w]) ? 0 : 1; }
  const out = new Uint8Array(n), st = [];
  const seed = (i) => { if (paper[i] && !out[i]) { out[i] = 1; st.push(i); } };
  for (let x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }
  while (st.length) { const i = st.pop(), x = i % w; if (x > 0) seed(i - 1); if (x < w - 1) seed(i + 1); if (i >= w) seed(i - w); if (i < n - w) seed(i + w); }
  /* keep the largest solid part: specks and stray marks do not make a piece */
  const lab = new Int32Array(n); let best = 0, bestN = 0, id = 0;
  for (let i = 0; i < n; i++) if (!out[i] && !lab[i]) {
    id++; let cnt = 0; lab[i] = id; const q = [i];
    while (q.length) { const j = q.pop(), x = j % w; cnt++; for (const m of [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) if (m >= 0 && m < n && !out[m] && !lab[m]) { lab[m] = id; q.push(m); } }
    if (cnt > bestN) { bestN = cnt; best = id; }
  }
  if (bestN < n * .004) return { why: 'vazio' };
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let i = 0; i < n; i++) if (lab[i] === best) { const x = i % w, y = (i / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  /* It has to take in most of what is drawn, and be a shape a piece could have: one bar of a chart, or the dot of an i, is not the outline of the picture. */
  let mx0 = w, mx1 = -1, my0 = h, my1 = -1;
  for (let i = 0; i < n; i++) if (mark[i]) { const x = i % w, y = (i / w) | 0; if (x < mx0) mx0 = x; if (x > mx1) mx1 = x; if (y < my0) my0 = y; if (y > my1) my1 = y; }
  if (bw < (mx1 - mx0 + 1) * .55 || bh < (my1 - my0 + 1) * .55 || bw > bh * 6 || bh > bw * 6) return { why: 'parte' };
  const m = document.createElement('canvas'); m.width = bw; m.height = bh;
  const mx = m.getContext('2d'), d = mx.createImageData(bw, bh);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) if (lab[(y + y0) * w + x + x0] === best) d.data[(y * bw + x) * 4 + 3] = 255;
  mx.putImageData(d, 0, 0);
  const k = G / Math.max(bw, bh), gw = Math.max(24, Math.round(bw * k)), gh = Math.max(24, Math.round(bh * k));
  const o = build((x, W, H) => { x.imageSmoothingQuality = 'high'; x.drawImage(m, 0, 0, W, H); }, gw, gh);
  return o || { why: 'vazio' };
}
const made = {};
const heart = () => made.h || (made.h = build((x, W, H) => { const X = (u) => u * W, Y = (v) => v * H;
  x.beginPath(); x.moveTo(X(.5), Y(.27));
  x.bezierCurveTo(X(.5), Y(.11), X(.38), Y(.02), X(.265), Y(.02)); x.bezierCurveTo(X(.11), Y(.02), X(0), Y(.15), X(0), Y(.32));
  x.bezierCurveTo(X(0), Y(.58), X(.27), Y(.78), X(.5), Y(1)); x.bezierCurveTo(X(.73), Y(.78), X(1), Y(.58), X(1), Y(.32));
  x.bezierCurveTo(X(1), Y(.15), X(.89), Y(.02), X(.735), Y(.02)); x.bezierCurveTo(X(.62), Y(.02), X(.5), Y(.11), X(.5), Y(.27)); x.closePath(); x.fill(); }, G, Math.round(G * .92)));
const oval = () => made.o || (made.o = build((x, W, H) => { x.beginPath(); x.ellipse(W / 2, H / 2, W / 2, H / 2, 0, 0, Math.PI * 2); x.fill(); }, G, Math.round(G * .66)));

/* A board in given proportions (height over width): what a picture with no outline of its own is put on. */
function board(ar) {
  ar = Math.max(.2, Math.min(5, ar || 1));
  const gw = ar > 1 ? Math.round(G / ar) : G, gh = ar > 1 ? G : Math.round(G * ar);
  const o = build((x, W, H) => { const r = Math.min(W, H) * .02; x.beginPath(); x.moveTo(r, 0); x.arcTo(W, 0, W, H, r); x.arcTo(W, H, 0, H, r); x.arcTo(0, H, 0, 0, r); x.arcTo(0, 0, W, 0, r); x.closePath(); x.fill(); }, gw, gh);
  o.box = { x: 0, y: 0, w: .9, h: .9 };   // the picture fills the board, less a margin
  return o;
}

/* Any picture the browser can draw, as a canvas no longer than 1200 px.
   An SVG is redrawn large first, whatever size it states: a 24 px icon still gives a clean outline.
   Bitmaps are decoded straight from the file; an SVG goes through an image element, by object address or, failing that, as a data address. */
const viaTag = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('cannot draw this file')); i.src = src; });
async function viaImage(blob) {
  const url = URL.createObjectURL(blob);
  try { return await viaTag(url); }
  catch (e) { return await viaTag(await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => no(f.error); f.readAsDataURL(blob); })); }
  finally { URL.revokeObjectURL(url); }
}
async function open(file) {
  const name = file.name || 'imagem', isSvg = file.type === 'image/svg+xml' || /\.svg$/i.test(name);
  let pic = null;
  if (isSvg) {
    const doc = new DOMParser().parseFromString(await file.text(), 'image/svg+xml'), el = doc.documentElement;
    if (!el || el.nodeName.toLowerCase() !== 'svg') throw new Error('not an svg');
    const px = (s) => { const m = /^\s*([\d.]+)\s*(px|mm|cm|in|pt|pc)?\s*$/.exec(s || ''); return m ? +m[1] * ({ mm: 96 / 25.4, cm: 96 / 2.54, in: 96, pt: 96 / 72, pc: 16 }[m[2]] || 1) : 0; };
    let vb = (el.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    if (vb.length !== 4 || !(vb[2] > 0) || !(vb[3] > 0)) { vb = [0, 0, px(el.getAttribute('width')) || 600, px(el.getAttribute('height')) || 600]; el.setAttribute('viewBox', vb.join(' ')); }
    const k = 1200 / Math.max(vb[2], vb[3]);
    el.setAttribute('width', Math.max(2, Math.round(vb[2] * k))); el.setAttribute('height', Math.max(2, Math.round(vb[3] * k)));
    pic = await viaImage(new Blob([new XMLSerializer().serializeToString(el)], { type: 'image/svg+xml' }));
  } else {
    /* a phone's photograph says which way up it is: ask for that to be applied, and ask plainly where the request is not understood */
    if (self.createImageBitmap) { try { pic = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { try { pic = await createImageBitmap(file); } catch (e2) { pic = null; } } }
    if (!pic) pic = await viaImage(file);
  }
  const iw = pic.naturalWidth || pic.width || 1200, ih = pic.naturalHeight || pic.height || 1200, big = Math.max(iw, ih), k = big < 480 ? 480 / big : Math.min(1, 1200 / big);   // a small icon is enlarged, so its edges come out smooth
  const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(iw * k)); c.height = Math.max(2, Math.round(ih * k));
  const cx = c.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(pic, 0, 0, c.width, c.height);
  if (pic.close) pic.close();
  cx.getImageData(0, 0, 1, 1);   // throws here, not later, if the browser will not let the picture be read
  return { src: c, name, vector: isSvg, w0: isSvg ? 0 : iw, h0: isSvg ? 0 : ih };
}
/* The outline as an SVG path, for the small picture on the shape button. */
const pathOf = (o) => o.poly.map(([x, y], i) => (i ? 'L' : 'M') + ((x + .5) * 100).toFixed(1) + ' ' + ((.5 * o.ar - y) * 100).toFixed(1)).join('') + 'Z';

window.Forma = { open, ink, outline, heart, oval, board, pathOf };
})();
