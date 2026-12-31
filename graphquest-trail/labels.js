/**
 * GRAPH QUEST — where the name of each vertex goes
 * ------------------------------------------------------------------
 * A name used to sit straight under its vertex, so a corridor or road
 * leaving downwards ran through the word. Here every name gets the
 * nearest free spot around its own vertex instead: never on an edge, a
 * vertex, a weight or another name. Only the name moves — a vertex stays
 * exactly where the level data puts it.
 *
 *   GQLabels.layout(spec) → { at: { id: { x, y } }, vb: 'x y w h', portrait }
 *       x = middle of the word, y = text baseline. vb = the viewBox: on a phone
 *       it is cut to the drawing, so the graph is as big as the screen allows.
 *
 * spec: { portrait, nodes:[{id,x,y,text}] (as drawn), segs:[[x1,y1,x2,y2]…],
 *         boxes:[{x,y,w,h}…] (weights: never covered),
 *         soft:[{x,y,w,h,cost}…] (better left free, e.g. where a marker stands),
 *         reserve:{l,r,t,b} room kept around every vertex when the phone view is cut }
 *
 * Pure geometry: no DOM, no state, the same answer every time for the
 * same map — so a name does not jump while a level is being played.
 * Loaded before the worlds; also runs under node for the label check.
 */
(function (root) {
  'use strict';

  /* Vertices are the same size everywhere; on a phone the words are a little bigger. */
  const R = 19;
  const fontFor = portrait => portrait ? 15 : 13;

  /* A careful (slightly wide) width for DM Sans Bold, so the real word always fits its box. */
  const NARROW = "iIjl.,:;'|!", MID = 'tfr()- ', WIDE = 'mwMW@';
  function textW(s, px) {
    let em = 0;
    for (const ch of String(s)) {
      em += WIDE.indexOf(ch) >= 0 ? 0.95 : NARROW.indexOf(ch) >= 0 ? 0.34 : MID.indexOf(ch) >= 0 ? 0.44
        : (ch >= 'A' && ch <= 'Z') ? 0.74 : (ch >= '0' && ch <= '9') ? 0.64 : ch.charCodeAt(0) > 0x2000 ? 1.1 : 0.63;
    }
    return em * px + 4;
  }

  /* ---------- geometry ---------- */
  function segHitsRect(s, b, m) {
    // Liang–Barsky against the box grown by m
    const x0 = b.x - m, y0 = b.y - m, x1 = b.x + b.w + m, y1 = b.y + b.h + m;
    const dx = s[2] - s[0], dy = s[3] - s[1];
    let t0 = 0, t1 = 1;
    const p = [-dx, dx, -dy, dy], q = [s[0] - x0, x1 - s[0], s[1] - y0, y1 - s[1]];
    for (let i = 0; i < 4; i++) {
      if (p[i] === 0) { if (q[i] < 0) return false; }
      else {
        const t = q[i] / p[i];
        if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
        else { if (t < t0) return false; if (t < t1) t1 = t; }
      }
    }
    return t0 <= t1;
  }
  function circleHitsRect(cx, cy, r, b) {
    const nx = Math.max(b.x, Math.min(cx, b.x + b.w)), ny = Math.max(b.y, Math.min(cy, b.y + b.h));
    return (cx - nx) * (cx - nx) + (cy - ny) * (cy - ny) < r * r;
  }
  function rectsHit(a, b, m) {
    return a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m;
  }

  /* Every spot around the vertex is tried (a fine grid), and scored: close to its own vertex is best,
     straight below is the usual place, then the sides, then above. */
  function distToBox(px, py, b) {
    const nx = Math.max(b.x, Math.min(px, b.x + b.w)), ny = Math.max(b.y, Math.min(py, b.y + b.h));
    return Math.hypot(px - nx, py - ny);
  }

  function place(spec) {
    const r = spec.r, font = spec.font, pad = 3;
    const nodes = spec.nodes, segs = spec.segs || [], boxes = spec.boxes || [], soft = spec.soft || [];
    const items = nodes.map(function (v) { return { v: v, lines: [String(v.text)], font: font, w: textW(v.text, font), h: Math.round(font * 1.25), pick: null, cands: [] }; });
    /* A long name with nowhere to go is written on two lines; one long word is written a little smaller. */
    function reshape(it) {
      const t = String(it.v.text), sp = [];
      for (let i = 0; i < t.length; i++) if (t[i] === ' ') sp.push(i);
      if (it.lines.length === 1 && sp.length) {
        const mid = sp.reduce(function (a, b) { return Math.abs(b - t.length / 2) < Math.abs(a - t.length / 2) ? b : a; });
        it.lines = [t.slice(0, mid), t.slice(mid + 1)];
      } else if (it.font === font) it.font = Math.round(font * 0.86);
      else return false;
      it.w = Math.max.apply(null, it.lines.map(function (l) { return textW(l, it.font); }));
      it.h = Math.round(it.font * 1.25) + (it.lines.length - 1) * Math.round(it.font * 1.12);
      return true;
    }

    /** May a name stand here? Not on an edge, a vertex or a weight, and inside the map. */
    function free(box) {
      if (box.x < pad || box.y < pad || box.x + box.w > spec.W - pad || box.y + box.h > spec.H - pad) return false;
      for (let i = 0; i < nodes.length; i++) if (circleHitsRect(nodes[i].x, nodes[i].y, r + 4, box)) return false;
      for (let i = 0; i < boxes.length; i++) if (rectsHit(box, boxes[i], 3)) return false;
      for (let i = 0; i < segs.length; i++) if (segHitsRect(segs[i], box, 4)) return false;
      return true;
    }
    function build(it, reach) {
      const v = it.v, w = it.w, h = it.h, out = [];
      const X = w / 2 + r + reach, Y = h / 2 + r + reach;
      for (let dy = -Y; dy <= Y; dy += 3) for (let dx = -X; dx <= X; dx += 3) {
        const box = { x: v.x + dx - w / 2, y: v.y + dy - h / 2, w: w, h: h };
        const gap = distToBox(v.x, v.y, box) - r;
        if (gap < 4 || gap > reach || !free(box)) continue;
        const ang = Math.atan2(dy, dx);                       // screen: +y is down
        let cost = gap * 1.2 + 5 * (1 - Math.sin(ang)) + (dx > 0 ? 0 : 0.6) + Math.abs(dx) * (dy > 0 ? 0.05 : 0.02);
        for (let i = 0; i < nodes.length; i++) {              // a name must look like it belongs to its own vertex
          if (nodes[i] !== v && distToBox(nodes[i].x, nodes[i].y, box) - r < gap + 8) cost += 45;
        }
        for (let i = 0; i < soft.length; i++) if (rectsHit(box, soft[i], 0)) cost += soft[i].cost || 20;
        out.push({ box: box, cost: cost });
      }
      out.sort(function (a, b) { return a.cost - b.cost; });
      it.cands = out.slice(0, 500);
    }
    items.forEach(function (it) { build(it, 46); if (it.cands.length < 12) build(it, 110); });

    function clash(it, c) {
      let n = 0;
      items.forEach(function (o) { if (o !== it && o.pick && rectsHit(c.box, o.pick.box, 4)) n++; });
      return n;
    }
    function choose(it) {
      let best = null, bestCost = Infinity;
      for (let i = 0; i < it.cands.length; i++) {
        const c = it.cands[i];
        if (c.cost >= bestCost) break;                        // sorted: nothing cheaper follows
        const cost = c.cost + clash(it, c) * 1000;
        if (cost < bestCost) { bestCost = cost; best = c; }
      }
      // nowhere free at all (never seen in the checks): fall back to the old place under the vertex
      it.pick = best || { box: { x: it.v.x - it.w / 2, y: it.v.y + r + 9, w: it.w, h: it.h }, cost: 5000, stuck: true };
      return best ? bestCost : 5000;
    }
    // the most hemmed-in names choose first; then rounds where each may move again
    const order = items.slice().sort(function (a, b) { return a.cands.length - b.cands.length; });
    order.forEach(choose);
    for (let round = 0; round < 8; round++) {
      let worst = 0;
      order.forEach(function (it) { worst = Math.max(worst, choose(it)); });
      if (worst < 1000) break;
      if (round === 3) order.forEach(function (it) { if (it.pick.stuck || clash(it, it.pick)) build(it, 110); });
    }
    // still in the way of something: change the shape of that name and settle again
    for (let tries = 0; tries < 3; tries++) {
      const stuck = items.filter(function (it) { return it.pick.stuck || clash(it, it.pick); });
      if (!stuck.length) break;
      // the longest name gives way first
      stuck.sort(function (a, b) { return b.w - a.w; });
      let changed = false;
      stuck.forEach(function (it, k) { if (k === 0 || it.pick.stuck) { if (reshape(it)) { build(it, 110); changed = true; } } });
      if (!changed) break;
      for (let round = 0; round < 5; round++) { let worst = 0; order.forEach(function (it) { worst = Math.max(worst, choose(it)); }); if (worst < 1000) break; }
    }

    const out = {};
    items.forEach(function (it) {
      const b = it.pick.box;
      out[it.v.id] = { x: +(b.x + b.w / 2).toFixed(1), y: +(b.y + Math.round(it.font * 1.25) / 2 + it.font * 0.35).toFixed(1), box: b,
        lines: it.lines, font: it.font, lh: Math.round(it.font * 1.12), clash: (it.pick.stuck ? 1 : 0) + clash(it, it.pick) };
    });
    return out;
  }

  /** Phone view: cut to the drawing (with room for markers), never narrower than 300 so a small graph is not blown up. */
  function frame(spec, placed) {
    const rs = spec.reserve || {}, L = rs.l == null ? 26 : rs.l, Rr = rs.r == null ? 26 : rs.r, Tp = rs.t == null ? 52 : rs.t, B = rs.b == null ? 28 : rs.b;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const grow = (ax, ay, bx, by) => { x0 = Math.min(x0, ax); y0 = Math.min(y0, ay); x1 = Math.max(x1, bx); y1 = Math.max(y1, by); };
    spec.nodes.forEach(function (v) { grow(v.x - L, v.y - Tp, v.x + Rr, v.y + B); });
    Object.keys(placed).forEach(function (id) { const b = placed[id].box; grow(b.x - 6, b.y - 6, b.x + b.w + 6, b.y + b.h + 8); });
    (spec.boxes || []).forEach(function (b) { grow(b.x - 6, b.y - 6, b.x + b.w + 6, b.y + b.h + 6); });
    (spec.segs || []).forEach(function (s) { grow(Math.min(s[0], s[2]) - 8, Math.min(s[1], s[3]) - 8, Math.max(s[0], s[2]) + 8, Math.max(s[1], s[3]) + 8); });
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(spec.W, Math.ceil(x1)); y1 = Math.min(spec.H, Math.ceil(y1));
    if (x1 - x0 < 300) { const c = (x0 + x1) / 2; x0 = Math.max(0, Math.min(spec.W - 300, Math.round(c - 150))); x1 = x0 + 300; }
    return [x0, y0, x1 - x0, y1 - y0];
  }

  /* The same map always gets the same answer (kept, so a level is not worked out again on every tap). */
  const cache = new Map();
  function layout(spec) {
    const portrait = !!spec.portrait;
    const crop = portrait || !!spec.crop;      // crop: cut a landscape board to the drawing too (levels fitted to a phone screen)
    const full = { W: portrait ? 400 : 640, H: portrait ? 640 : 400, r: R, font: spec.font || fontFor(portrait),
      nodes: spec.nodes, segs: spec.segs || [], boxes: spec.boxes || [], soft: spec.soft || [], reserve: spec.reserve };
    const key = JSON.stringify([portrait, full.nodes.map(v => [v.id, v.x, v.y, v.text]), full.segs.map(s => s.map(Math.round)), full.boxes.map(b => [Math.round(b.x), Math.round(b.y), b.w, b.h]), full.soft.length, spec.reserve || 0, crop, full.font]);
    if (cache.has(key)) return cache.get(key);
    const placed = place(full), at = {};
    let clash = 0;
    Object.keys(placed).forEach(function (id) { const q = placed[id]; at[id] = { x: q.x, y: q.y, box: q.box, lines: q.lines, size: q.font === full.font ? 0 : q.font, lh: q.lh }; clash += q.clash; });
    const vb = crop ? frame(full, placed) : [0, 0, full.W, full.H];
    const out = { at: at, vb: vb.join(' '), frame: vb, portrait: portrait, font: full.font, clash: clash };
    if (cache.size > 60) cache.clear();
    cache.set(key, out);
    return out;
  }

  /** The <text class="name"> for one vertex. `html` is the name exactly as the level writes it. */
  function nameSvg(lay, id, html) {
    const q = lay.at[id], size = q.size ? ' style="font-size:' + q.size + 'px"' : '';
    if (q.lines.length < 2) return '<text class="name" x="' + q.x + '" y="' + q.y + '" text-anchor="middle"' + size + '>' + html + '</text>';
    return '<text class="name" x="' + q.x + '" y="' + q.y + '" text-anchor="middle"' + size + '>' +
      q.lines.map(function (l, k) { return '<tspan x="' + q.x + '"' + (k ? ' dy="' + q.lh + '"' : '') + '>' + l.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</tspan>'; }).join('') + '</text>';
  }

  /** A curve as short straight pieces, for the checks above. pts(t) → [x, y], t from 0 to 1. */
  function sample(fn, n) {
    const out = []; let p = fn(0);
    for (let i = 1; i <= n; i++) { const q = fn(i / n); out.push([p[0], p[1], q[0], q[1]]); p = q; }
    return out;
  }

  const api = { R: R, textW: textW, place: place, layout: layout, nameSvg: nameSvg, sample: sample, _: { segHitsRect: segHitsRect, circleHitsRect: circleHitsRect, rectsHit: rectsHit } };
  root.GQLabels = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
