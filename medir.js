/* Medir: measures STL, OBJ, SVG and DXF files in the browser. Nothing leaves the device.
   3D results are in file units (shown as millimetres unless the visitor says otherwise).
   2D results carry mmPer, the millimetres in one file unit, and say whether that scale is exact. */
(function () {
  const NS = 'http://www.w3.org/2000/svg';

  /* ───── 3D: triangles ───── */
  function triangles(pos, up) {
    const o = [pos[0] || 0, pos[1] || 0, pos[2] || 0]; // measure volume from the first vertex, to keep precision
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    let vol = 0, area = 0;
    for (let i = 0; i < pos.length; i += 9) {
      const ax = pos[i] - o[0], ay = pos[i + 1] - o[1], az = pos[i + 2] - o[2];
      const bx = pos[i + 3] - o[0], by = pos[i + 4] - o[1], bz = pos[i + 5] - o[2];
      const cx = pos[i + 6] - o[0], cy = pos[i + 7] - o[1], cz = pos[i + 8] - o[2];
      vol += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;
      const ux = bx - ax, uy = by - ay, uz = bz - az, wx = cx - ax, wy = cy - ay, wz = cz - az;
      area += Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) / 2;
      for (let k = 0; k < 9; k++) { const d = k % 3, v = pos[i + k]; if (v < min[d]) min[d] = v; if (v > max[d]) max[d] = v; }
    }
    const n = pos.length / 9;
    const size = [max[0] - min[0], max[1] - min[1], max[2] - min[2]], edges = openEdges(pos, n, Math.max(...size));
    return { kind: '3d', pos, up, n, size, vol: Math.abs(vol), area, open: edges ? edges[0] : null, shared: edges ? edges[1] : null };
  }
  // A closed mesh has every edge shared by exactly two triangles. Returns [edges with one triangle, edges with more than two];
  // null when the mesh is too big to check quickly. Vertices closer than a millionth of the model's size count as one.
  function openEdges(pos, n, extent) {
    if (n > 250000) return null;
    const tol = (extent || 1) * 1e-6, ids = new Map(), idx = new Uint32Array(n * 3);
    for (let i = 0; i < n * 3; i++) {
      const k = Math.round(pos[i * 3] / tol) + ',' + Math.round(pos[i * 3 + 1] / tol) + ',' + Math.round(pos[i * 3 + 2] / tol);
      let id = ids.get(k); if (id === undefined) { id = ids.size; ids.set(k, id); } idx[i] = id;
    }
    const edges = new Map(), V = ids.size;
    for (let t = 0; t < n; t++) for (let e = 0; e < 3; e++) {
      const a = idx[t * 3 + e], b = idx[t * 3 + (e + 1) % 3]; if (a === b) continue;
      const k = a < b ? a * V + b : b * V + a; edges.set(k, (edges.get(k) || 0) + 1);
    }
    let open = 0, shared = 0; for (const c of edges.values()) { if (c === 1) open++; else if (c > 2) shared++; }
    return [open, shared];
  }
  function stl(buf) {
    const dv = new DataView(buf), n = buf.byteLength >= 84 ? dv.getUint32(80, true) : 0;
    if (n > 0 && buf.byteLength === 84 + n * 50) { // binary
      const pos = new Float32Array(n * 9);
      for (let i = 0; i < n; i++) { const o = 84 + i * 50 + 12; for (let k = 0; k < 9; k++) pos[i * 9 + k] = dv.getFloat32(o + k * 4, true); }
      return triangles(pos, 'z');
    }
    const m = new TextDecoder().decode(buf).match(/vertex\s+\S+\s+\S+\s+\S+/g); // ASCII
    if (!m || m.length % 3) throw new Error('stl');
    const pos = new Float32Array(m.length * 3);
    m.forEach((l, i) => { const p = l.trim().split(/\s+/); pos[i * 3] = +p[1]; pos[i * 3 + 1] = +p[2]; pos[i * 3 + 2] = +p[3]; });
    return triangles(pos, 'z');
  }
  function obj(txt) {
    const v = [], out = [];
    for (const line of txt.split('\n')) {
      const p = line.trim().split(/\s+/);
      if (p[0] === 'v') v.push(+p[1], +p[2], +p[3]);
      else if (p[0] === 'f') {
        const ix = p.slice(1).map((s) => { const i = parseInt(s, 10); return (i < 0 ? v.length / 3 + i : i - 1) * 3; });
        for (let k = 1; k < ix.length - 1; k++) for (const j of [ix[0], ix[k], ix[k + 1]]) out.push(v[j], v[j + 1], v[j + 2]);
      }
    }
    if (!out.length || out.some(Number.isNaN)) throw new Error('obj');
    return triangles(new Float32Array(out), 'y');
  }

  /* ───── 2D: contours ───── */
  // Open pieces that meet end to end form one contour (CAD files often draw a rectangle as four separate lines).
  // A contour counts as open only when it has a loose end. pieces: [{ a: [x, y], b: [x, y] }]
  function chain(pieces, extent) {
    const tol = Math.max(extent * 1e-4, 1e-9), nodes = new Map(); let count = 0;
    const node = ([x, y]) => {
      const cx = Math.round(x / tol), cy = Math.round(y / tol);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const id = nodes.get((cx + dx) + ',' + (cy + dy)); if (id !== undefined) return id; }
      nodes.set(cx + ',' + cy, count); return count++;
    };
    const ends = pieces.map((p) => [node(p.a), node(p.b)]), deg = new Array(count).fill(0), up = pieces.map((_, i) => i), first = new Map();
    const find = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
    ends.forEach(([a, b], i) => { deg[a]++; deg[b]++; for (const n of [a, b]) { if (first.has(n)) up[find(i)] = find(first.get(n)); else first.set(n, i); } });
    const loose = new Set(), all = new Set();
    ends.forEach(([a, b], i) => { all.add(find(i)); if (deg[a] === 1 || deg[b] === 1) loose.add(find(i)); });
    return { closed: all.size - loose.size, open: loose.size, isOpen: pieces.map((_, i) => loose.has(find(i))) };
  }

  /* ───── 2D: SVG ───── */
  const SHAPES = new Set(['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon']);
  const KEEP = ['d', 'x', 'y', 'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r', 'x1', 'y1', 'x2', 'y2', 'points', 'transform'];
  const SKIP = new Set(['defs', 'clipPath', 'mask', 'symbol', 'pattern', 'marker', 'style', 'script', 'metadata', 'title', 'desc', 'filter', 'linearGradient', 'radialGradient', 'foreignObject']);
  const MM = { mm: 1, cm: 10, in: 25.4, pt: 25.4 / 72, pc: 25.4 / 6 };
  const length = (v) => { const m = /^\s*([\d.eE+-]+)\s*([a-z%]*)\s*$/i.exec(v || ''); return m ? { n: +m[1], u: m[2].toLowerCase() } : null; };
  const hidden = (el) => el.getAttribute('display') === 'none' || /display\s*:\s*none/.test(el.getAttribute('style') || '');

  const NUM = /[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g, NUM_AT = /[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/y;
  const PLAIN = { rect: ['x', 'y', 'width', 'height', 'rx', 'ry'], circle: ['cx', 'cy', 'r'], ellipse: ['cx', 'cy', 'rx', 'ry'], line: ['x1', 'y1', 'x2', 'y2'] };
  // Path data with every length multiplied by K. Arc flags and rotations are left alone.
  function scalePath(d, K) {
    const out = []; let i = 0, arc = false, arg = 0;
    while (i < d.length) {
      const ch = d[i];
      if (/[a-df-zA-DF-Z]/.test(ch)) { arc = ch === 'a' || ch === 'A'; arg = 0; out.push(ch); i++; continue; }
      if (ch === ' ' || ch === ',' || ch === '\n' || ch === '\t' || ch === '\r') { i++; continue; }
      if (arc && (arg % 7 === 3 || arg % 7 === 4)) { if (ch !== '0' && ch !== '1') return null; out.push(ch); i++; arg++; continue; }
      NUM_AT.lastIndex = i; const m = NUM_AT.exec(d); if (!m) return null;
      out.push(arc && arg % 7 === 2 ? +m[0] : +m[0] * K); i += m[0].length; arg++;
    }
    return out.join(' ');
  }
  // Length of a shape, measured on a copy K times larger. Null when the shape uses units we do not rescale.
  function twinLength(el, K, host) {
    const tag = el.localName, t = document.createElementNS(NS, tag);
    if (tag === 'path') { const d = scalePath(el.getAttribute('d') || '', K); if (d === null) return null; t.setAttribute('d', d); }
    else if (tag === 'polyline' || tag === 'polygon') t.setAttribute('points', (el.getAttribute('points') || '').replace(NUM, (m) => +m * K));
    else for (const a of PLAIN[tag]) { const v = el.getAttribute(a); if (v === null) continue; if (!/^\s*[-+\d.eE]+\s*$/.test(v)) return null; t.setAttribute(a, +v * K); }
    host.append(t); let l = null; try { l = t.getTotalLength() / K; } catch (e) { /* fall back to the plain measure */ }
    t.remove(); return l || null;
  }

  // scale: 96, 90 or 72 (pixels per inch) or 'mm' (one unit is one millimetre). Used only when the file does not fix its own scale.
  function svg(txt, scale = 96) {
    const doc = new DOMParser().parseFromString(txt, 'image/svg+xml'), root = doc.documentElement;
    if (!root || root.localName !== 'svg' || doc.querySelector('parsererror')) throw new Error('svg');
    const vb = (root.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    const w = length(root.getAttribute('width')), hasVb = vb.length === 4 && vb[2] > 0;
    const px = scale === 'mm' ? 1 : 25.4 / scale;
    let mmPer, exact = false;
    if (w && MM[w.u] && hasVb) { mmPer = w.n * MM[w.u] / vb[2]; exact = true; }   // real width and a viewBox: the file fixes its scale
    else if (w && hasVb && w.u !== '%') mmPer = w.n / vb[2] * px;                 // width in pixels
    else mmPer = px;                                                              // units are pixels (or unknown)
    // Rebuild only the geometry in a hidden drawing of our own: no scripts, styles or event handlers are copied.
    const host = document.createElementNS(NS, 'svg'), g0 = document.createElementNS(NS, 'g');
    host.setAttribute('style', 'position:absolute;left:-9999px;top:0;width:8px;height:8px;visibility:hidden;pointer-events:none');
    host.append(g0); document.body.append(host);
    const seen = { texts: 0, images: 0, uses: 0 };
    (function copy(src, dst) {
      for (const el of src.children) {
        const tag = el.localName;
        if (SKIP.has(tag) || hidden(el)) continue;
        if (tag === 'g' || tag === 'a' || tag === 'switch' || tag === 'svg') {
          const g = document.createElementNS(NS, 'g'), tr = el.getAttribute('transform');
          if (tr) g.setAttribute('transform', tr);
          dst.append(g); copy(el, g);
        } else if (SHAPES.has(tag)) {
          const n = document.createElementNS(NS, tag);
          for (const a of KEEP) if (el.hasAttribute(a)) n.setAttribute(a, el.getAttribute(a));
          dst.append(n);
        } else if (tag === 'text') seen.texts++;
        else if (tag === 'image') seen.images++;
        else if (tag === 'use') seen.uses++;
      }
    })(root, g0);
    const shapes = [...g0.querySelectorAll([...SHAPES].join(','))].filter((el) => {
      let l = 0; try { l = el.getTotalLength(); } catch (e) { /* empty shape */ }
      if (!l) el.remove();
      return l;
    });
    if (!shapes.length) { host.remove(); throw new Error('empty'); }
    const bb = g0.getBBox(), base = g0.getCTM().inverse();
    // Browsers measure curves to within about half a unit, which is coarse for drawings in millimetres. Measure an enlarged twin instead.
    const K = 20000 / Math.max(bb.width, bb.height, 1e-6);
    let len = 0, closed = 0, open = 0;
    const pieces = [], owners = [];
    for (const el of shapes) {
      const m = base.multiply(el.getCTM()), raw = el.getTotalLength();
      len += (twinLength(el, K, host) ?? raw) * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
      const tag = el.localName, subs = tag === 'path' ? (el.getAttribute('d') || '').match(/[Mm][^Mm]*/g) || [] : [];
      const single = tag === 'line' || tag === 'polyline' || (subs.length === 1 && !/[Zz]/.test(subs[0]));
      if (single) {   // one open piece: it may close with its neighbours
        const at = (l) => { const p = el.getPointAtLength(l); return [p.x * m.a + p.y * m.c + m.e, p.x * m.b + p.y * m.d + m.f]; };
        pieces.push({ a: at(0), b: at(raw) }); owners.push(el);
      } else if (tag === 'path') {
        let loose = 0;
        for (const sub of subs) /[Zz]/.test(sub) ? closed++ : loose++;
        open += loose; if (loose) el.setAttribute('class', 'open');
      } else closed++;
    }
    const joined = chain(pieces, Math.max(bb.width, bb.height));
    closed += joined.closed; open += joined.open;
    joined.isOpen.forEach((o, i) => { if (o) owners[i].setAttribute('class', 'open'); });
    const count = shapes.length;
    host.remove();
    return { kind: '2d', mmPer, exact, w: bb.width, h: bb.height, len, closed, open, count, ...seen, box: [bb.x, bb.y, bb.width, bb.height], draw: g0 };
  }

  /* ───── 2D: DXF (text format) ───── */
  const DXF_UNITS = { 1: 25.4, 2: 304.8, 4: 1, 5: 10, 6: 1000 };
  function dxf(txt) {
    const L = txt.split(/\r?\n/), P = [];
    for (let i = 0; i + 1 < L.length; i += 2) P.push([parseInt(L[i], 10), L[i + 1].trim()]);
    let unit = 0;
    for (let j = 0; j < P.length - 1; j++) if (P[j][0] === 9 && P[j][1] === '$INSUNITS') { unit = +P[j + 1][1]; break; }
    const s = P.findIndex((p, j) => p[0] === 2 && p[1] === 'ENTITIES' && j > 0 && P[j - 1][1] === 'SECTION');
    if (s < 0) throw new Error('dxf');
    const ents = []; let cur = null;
    for (let j = s + 1; j < P.length; j++) {
      const [c, v] = P[j];
      if (c === 0) { if (v === 'ENDSEC') break; cur = { t: v, g: [] }; ents.push(cur); } else if (cur) cur.g.push([c, v]);
    }
    const num = (e, c, d = 0) => { const g = e.g.find((x) => x[0] === c); return g ? +g[1] : d; };
    const paths = []; let len = 0, texts = 0, blocks = 0, approx = 0;
    const add = (pts, l, closed) => { if (pts.length > 1) { paths.push({ pts, closed }); len += l; } };
    const arc = (cx, cy, r, a0, sweep, out) => { const n = Math.max(2, Math.ceil(Math.abs(sweep) / (Math.PI / 36))); for (let i = 0; i <= n; i++) { const a = a0 + sweep * i / n; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
    // Polyline with optional bulges: a bulge is the tangent of a quarter of the arc's angle, positive for counter-clockwise.
    const poly = (V, closed) => {
      const pts = [[V[0][0], V[0][1]]]; let l = 0;
      const n = closed ? V.length : V.length - 1;
      for (let i = 0; i < n; i++) {
        const p = V[i], q = V[(i + 1) % V.length], b = p[2] || 0, dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy);
        if (!b || !d) { pts.push([q[0], q[1]]); l += d; continue; }
        const th = 4 * Math.atan(b), r = d / (2 * Math.sin(Math.abs(th) / 2)), k = r * Math.cos(th / 2) * Math.sign(b);
        const cx = (p[0] + q[0]) / 2 - dy / d * k, cy = (p[1] + q[1]) / 2 + dx / d * k, seg = [];
        arc(cx, cy, r, Math.atan2(p[1] - cy, p[0] - cx), th, seg); pts.push(...seg.slice(1)); l += r * Math.abs(th);
      }
      add(pts, l, closed);
    };
    let old = null; // POLYLINE … VERTEX … SEQEND
    for (const e of ents) {
      if (old && e.t === 'VERTEX') { old.V.push([num(e, 10), num(e, 20), num(e, 42)]); continue; }
      if (old) { if (old.V.length > 1) poly(old.V, old.closed); old = null; }
      if (e.t === 'LINE') { const a = [num(e, 10), num(e, 20)], b = [num(e, 11), num(e, 21)]; add([a, b], Math.hypot(b[0] - a[0], b[1] - a[1]), false); }
      else if (e.t === 'CIRCLE') { const r = num(e, 40), pts = []; arc(num(e, 10), num(e, 20), r, 0, 2 * Math.PI, pts); add(pts, 2 * Math.PI * r, true); }
      else if (e.t === 'ARC') { const r = num(e, 40), a0 = num(e, 50) * Math.PI / 180, sw = (((num(e, 51) - num(e, 50)) % 360) + 360) % 360 || 360, pts = []; arc(num(e, 10), num(e, 20), r, a0, sw * Math.PI / 180, pts); add(pts, r * sw * Math.PI / 180, false); }
      else if (e.t === 'ELLIPSE') {
        const cx = num(e, 10), cy = num(e, 20), mx = num(e, 11), my = num(e, 21), ratio = num(e, 40, 1), t0 = num(e, 41, 0), t1 = num(e, 42, 2 * Math.PI), sw = t1 > t0 ? t1 - t0 : t1 - t0 + 2 * Math.PI, pts = []; let l = 0;
        for (let i = 0; i <= 96; i++) { const t = t0 + sw * i / 96; pts.push([cx + mx * Math.cos(t) - my * ratio * Math.sin(t), cy + my * Math.cos(t) + mx * ratio * Math.sin(t)]); if (i) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); }
        add(pts, l, Math.abs(sw - 2 * Math.PI) < 1e-6);
      }
      else if (e.t === 'LWPOLYLINE') {
        const V = []; for (const [c, v] of e.g) { if (c === 10) V.push([+v, 0, 0]); else if (c === 20 && V.length) V[V.length - 1][1] = +v; else if (c === 42 && V.length) V[V.length - 1][2] = +v; }
        if (V.length > 1) poly(V, !!(num(e, 70) & 1));
      }
      else if (e.t === 'POLYLINE') old = { V: [], closed: !!(num(e, 70) & 1) };
      else if (e.t === 'SPLINE') { // drawn through its control points: a close but not exact length
        const xs = e.g.filter((g) => g[0] === 10).map((g) => +g[1]), ys = e.g.filter((g) => g[0] === 20).map((g) => +g[1]), pts = xs.map((x, i) => [x, ys[i] || 0]); let l = 0;
        for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        add(pts, l, !!(num(e, 70) & 1)); approx++;
      }
      else if (e.t === 'TEXT' || e.t === 'MTEXT') texts++;
      else if (e.t === 'INSERT') blocks++;
    }
    if (old && old.V.length > 1) poly(old.V, old.closed);
    if (!paths.length) throw new Error('empty');
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of paths) for (const [x, y] of p.pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const loose = paths.filter((p) => !p.closed), joined = chain(loose.map((p) => ({ a: p.pts[0], b: p.pts[p.pts.length - 1] })), Math.max(x1 - x0, y1 - y0));
    loose.forEach((p, i) => { p.open = joined.isOpen[i]; });
    const draw = document.createElementNS(NS, 'g');
    for (const p of paths) { // DXF y points up; screens point down
      const el = document.createElementNS(NS, 'path');
      el.setAttribute('d', p.pts.map(([x, y], i) => (i ? 'L' : 'M') + (x - x0).toFixed(3) + ' ' + (y1 - y).toFixed(3)).join('') + (p.closed ? 'Z' : ''));
      if (p.open) el.setAttribute('class', 'open');
      draw.append(el);
    }
    return { kind: '2d', mmPer: DXF_UNITS[unit] || 1, exact: !!DXF_UNITS[unit], w: x1 - x0, h: y1 - y0, len, closed: paths.length - loose.length + joined.closed, open: joined.open, count: paths.length, texts, images: 0, uses: blocks, approx, box: [0, 0, x1 - x0, y1 - y0], draw };
  }

  const ext = (name) => (/\.([a-z0-9]+)$/i.exec(name) || [, ''])[1].toLowerCase();
  // Reads a File and measures it. Formats we accept but cannot measure here resolve to { kind: 'other' }.
  async function file(f, scale) {
    const e = ext(f.name);
    if (e === 'stl') return stl(await f.arrayBuffer());
    if (e === 'obj') return obj(await f.text());
    if (e === 'svg') { const text = await f.text(); return Object.assign(svg(text, scale), { text }); }
    if (e === 'dxf') return dxf(await f.text());
    return { kind: 'other' };
  }
  window.Medir = { file, stl, obj, svg, dxf, ext };
})();
