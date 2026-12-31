/**
 * GRAPH QUEST — My Islands (the world that grows as you learn)
 * ------------------------------------------------------------------
 * A fogged archipelago that is a weighted graph: islands are vertices,
 * crossings (ferries and bridges) are edges, and each crossing costs pearls.
 *
 *   Pearls come only from learning: 1 pearl for every star a student holds
 *   (best stars per level + each day's first Daily Challenge clear). So
 *   replaying a level for its third star, or coming back for the daily,
 *   is what funds the islands.
 *
 * The maths is built into the rules, not bolted on:
 *   - You can only build a crossing out from islands you have reached
 *     (growing one connected network — Prim's idea).
 *   - A crossing between two islands you can already reach is refused:
 *     it would make a cycle (kitaran), and a spanning tree never needs one.
 *     Not "loop": World 2 teaches loop (gelung) as an edge from a vertex
 *     to itself, as KSSM does (see world4.js).
 *   - If a cheaper way out of your network existed, a tip says so.
 *   - When all 9 are linked, your total is compared with the cheapest
 *     possible network (a minimum spanning tree). Match it: Master Builder.
 *   - "Plan again" takes the crossings down (pearls back) to try again.
 *
 * Everything stays on this device; nothing is sent to the results Sheet.
 * Uses the shell's helpers (T, st, save, $, show, renderMap, SFX, FUN,
 * giveBadges) only when called.
 */
(function (root) {
  'use strict';

  /* ---------- the archipelago (landscape coordinates, 800 × 520) ---------- */
  const ISLES = [
    { id: 0, name: 'Pulau Mutiara', x: 130, y: 400, r: 46 },
    { id: 1, name: 'Pulau Penyu', x: 310, y: 445, r: 36 },
    { id: 2, name: 'Pulau Kelapa', x: 215, y: 235, r: 40 },
    { id: 3, name: 'Pulau Karang', x: 425, y: 300, r: 38 },
    { id: 4, name: 'Pulau Camar', x: 380, y: 110, r: 36 },
    { id: 5, name: 'Pulau Bayu', x: 570, y: 430, r: 36 },
    { id: 6, name: 'Pulau Pelangi', x: 590, y: 200, r: 40 },
    { id: 7, name: 'Pulau Lanun', x: 720, y: 330, r: 34 },
    { id: 8, name: 'Pulau Naga', x: 705, y: 85, r: 42 }
  ];
  const CROSS = [
    [0, 1, 3], [0, 2, 4], [1, 2, 5], [1, 3, 4], [2, 3, 3], [2, 4, 5], [3, 4, 4], [1, 5, 6],
    [3, 5, 3], [3, 6, 5], [4, 6, 4], [5, 7, 4], [6, 7, 3], [6, 8, 5], [7, 8, 6], [4, 8, 7]
  ].map(([a, b, w]) => ({ a, b, w }));
  const HOME = 0, UPGRADE = [0, 2, 3, 4];           // pearls to reach level 1, 2, 3
  const LOOKS = ['⛺', '🛖', '🏘️', '🗼'];
  const LEVEL_NAME = [['Camp', 'Khemah'], ['Hut', 'Pondok'], ['Village', 'Kampung'], ['Lighthouse', 'Rumah api']];

  /* What each island teaches when the fog lifts. */
  const FIND = {
    1: ['Sea turtles return to the beach they left. A walk that ends where it began is a <b>closed walk</b> — with no repeated edge, a <b>circuit</b>.',
      'Penyu kembali ke pantai asalnya. Jalan yang berakhir di tempat mula ialah <b>jalan tertutup</b> — tanpa tepi berulang, ia <b>litar</b>.'],
    2: ['Coconut palms everywhere! Here every island is a <b>vertex</b> and every crossing is an <b>edge</b>.',
      'Pokok kelapa di mana-mana! Di sini setiap pulau ialah <b>bucu</b> dan setiap lintasan ialah <b>tepi</b>.'],
    3: ['Karang is a busy hub. Count the crossings that meet at an island: that number is its <b>degree</b>.',
      'Karang ialah hab yang sibuk. Kira lintasan yang bertemu di sesebuah pulau: nombor itu ialah <b>darjah</b>nya.'],
    4: ['Seagulls fly straight; boats can’t. The number on a crossing — its <b>weight</b> — is what it really costs.',
      'Burung camar terbang lurus; bot tidak. Nombor pada lintasan — <b>pemberat</b>nya — ialah kos sebenar.'],
    5: ['Windy Bayu’s secret: the <b>cheapest crossing out of your network</b> is always safe to build. It never wastes pearls.',
      'Rahsia Pulau Bayu: <b>lintasan termurah keluar dari rangkaian anda</b> sentiasa selamat dibina. Ia tidak membazir mutiara.'],
    6: ['Rainbow rule: to link <b>n</b> islands you need exactly <b>n − 1</b> crossings. One more always makes a <b>cycle</b>.',
      'Peraturan pelangi: untuk menghubungkan <b>n</b> pulau anda perlukan tepat <b>n − 1</b> lintasan. Satu lagi pasti membentuk <b>kitaran</b>.'],
    7: ['Pirates’ cove! A network that links every island with no cycle is a <b>spanning tree</b>.',
      'Teluk lanun! Rangkaian yang menghubungkan semua pulau tanpa kitaran ialah <b>pokok rentang</b>.'],
    8: ['The dragon’s island, the far edge of the map. Link all 9 islands for the fewest pearls to become a <b>Master Builder</b>.',
      'Pulau naga, hujung peta. Hubungkan kesemua 9 pulau dengan mutiara paling sedikit untuk menjadi <b>Pembina Agung</b>.']
  };

  /* ---------- state ---------- */
  function S() {
    if (!st.isles) st.isles = { built: [], lvl: {}, seen: [HOME] };
    const s = st.isles;
    s.built = s.built || []; s.lvl = s.lvl || {}; s.seen = s.seen || [HOME];
    return s;
  }
  const lvlOf = id => { const v = S().lvl[id]; return v == null ? (id === HOME ? 1 : 0) : v; };
  function earned() {
    const a = Object.values(st.stars || {}).reduce((t, n) => t + (+n || 0), 0);
    const b = Object.values(st.daily || {}).reduce((t, n) => t + (+n || 0), 0);
    return a + b;
  }
  function spent() {
    const s = S();
    let p = s.built.reduce((t, i) => t + CROSS[i].w, 0);
    ISLES.forEach(I => { for (let l = (I.id === HOME ? 2 : 1); l <= lvlOf(I.id); l++) p += UPGRADE[l]; });
    return p;
  }
  const pearls = () => earned() - spent();

  /** Islands reachable from home over built crossings. */
  function reached() {
    const s = S(), seen = new Set([HOME]), stack = [HOME];
    while (stack.length) {
      const u = stack.pop();
      s.built.forEach(i => {
        const e = CROSS[i], v = e.a === u ? e.b : e.b === u ? e.a : null;
        if (v != null && !seen.has(v)) { seen.add(v); stack.push(v); }
      });
    }
    return seen;
  }
  /** The cheapest possible network (Kruskal). */
  function cheapest() {
    const parent = ISLES.map((_, i) => i), find = x => parent[x] === x ? x : (parent[x] = find(parent[x]));
    return CROSS.map((e, i) => i).sort((x, y) => CROSS[x].w - CROSS[y].w).reduce((t, i) => {
      const ra = find(CROSS[i].a), rb = find(CROSS[i].b);
      if (ra === rb) return t;
      parent[ra] = rb; return t + CROSS[i].w;
    }, 0);
  }
  const MIN = cheapest();

  /* ---------- drawing ---------- */
  let portrait = false, sel = null, flash = '', sailing = false;
  const P = p => portrait ? { x: p.y, y: p.x } : { x: p.x, y: p.y };

  function blob(cx, cy, r, seed) {
    let a = seed * 9301 + 49297;
    const rnd = () => { a = (a * 9301 + 49297) % 233280; return a / 233280; };
    const n = 9, pts = [];
    for (let i = 0; i < n; i++) {
      const t = i / n * Math.PI * 2, k = r * (0.84 + rnd() * 0.3);
      pts.push([cx + Math.cos(t) * k, cy + Math.sin(t) * k * 0.82]);
    }
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    let d = 'M' + mid(pts[n - 1], pts[0]).map(v => v.toFixed(1)).join(' ');
    pts.forEach((p, i) => { const m = mid(p, pts[(i + 1) % n]); d += 'Q' + p.map(v => v.toFixed(1)).join(' ') + ' ' + m.map(v => v.toFixed(1)).join(' '); });
    return d + 'Z';
  }

  function draw() {
    const svg = $('isles-svg'); if (!svg) return;
    portrait = svg.parentElement.clientWidth < 560;
    svg.setAttribute('viewBox', portrait ? '0 0 520 800' : '0 0 800 520');
    svg.classList.toggle('portrait', portrait);
    const had = document.activeElement && svg.contains(document.activeElement) ? document.activeElement.dataset : null;
    const keep = had ? (had.isle != null ? '[data-isle="' + had.isle + '"]' : had.cross != null ? '.cost[data-cross="' + had.cross + '"]' : null) : null;
    const s = S(), R = reached(), seen = new Set(s.seen);
    const spotted = new Set(); // next to the network, fog thinning
    CROSS.forEach(e => { if (R.has(e.a) && !R.has(e.b)) spotted.add(e.b); if (R.has(e.b) && !R.has(e.a)) spotted.add(e.a); });
    const W = portrait ? 520 : 800, H = portrait ? 800 : 520;

    let sea = '<rect class="sea" x="0" y="0" width="' + W + '" height="' + H + '"/>';
    for (let k = 0; k < 9; k++) {
      const y = 40 + k * (H - 60) / 8, x = (k * 97) % (W - 120) + 20;
      sea += '<path class="wave" style="animation-delay:' + (k * 0.4) + 's" d="M' + x + ' ' + y + ' q12 -8 24 0 t24 0 t24 0"/>';
    }

    let roads = '', bubbles = '';
    CROSS.forEach((e, i) => {
      const A = P(ISLES[e.a]), B = P(ISLES[e.b]), built = s.built.includes(i);
      const inA = R.has(e.a), inB = R.has(e.b);
      const known = (seen.has(e.a) || spotted.has(e.a)) && (seen.has(e.b) || spotted.has(e.b));
      if (!built && !(inA || inB)) return;               // both ends still in the fog
      if (!built && !known) return;
      const xy = 'x1="' + A.x + '" y1="' + A.y + '" x2="' + B.x + '" y2="' + B.y + '"';
      const kind = built ? 'built' : (inA && inB) ? 'loop' : 'open';
      roads += '<g class="cross ' + kind + (sel === 'c' + i ? ' sel' : '') + '" data-cross="' + i + '"><line class="hit" ' + xy + '/>' +
        (built ? '<line class="deck-o" ' + xy + '/><line class="deck" ' + xy + '/>' : '<line class="lane" ' + xy + '/>') + '</g>';
      if (kind !== 'loop') {
        const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, k = portrait ? 1.35 : 1;  // phones: bigger to tap
        const nameOf = id => (seen.has(id) || R.has(id)) ? ISLES[id].name.replace('Pulau ', '') : '?';
        bubbles += '<g class="cost ' + kind + '" data-cross="' + i + '" tabindex="0" role="button" aria-label="' +
          T('Crossing ' + nameOf(e.a) + ' – ' + nameOf(e.b) + ', ' + e.w + ' pearls' + (built ? ', built' : ''), 'Lintasan ' + nameOf(e.a) + ' – ' + nameOf(e.b) + ', ' + e.w + ' mutiara' + (built ? ', sudah dibina' : '')) + '">' +
          '<rect x="' + (mx - 21 * k) + '" y="' + (my - 13 * k) + '" width="' + (42 * k) + '" height="' + (26 * k) + '" rx="' + (13 * k) + '"/>' +
          '<circle class="pearl" cx="' + (mx - 8 * k) + '" cy="' + my + '" r="' + (6 * k) + '"/><text x="' + (mx + 8 * k) + '" y="' + (my + 5 * k) + '" text-anchor="middle" style="font-size:' + (14 * k) + 'px">' + e.w + '</text></g>';
      }
    });

    let land = '', fog = '';
    ISLES.forEach(I => {
      const p = P(I), on = R.has(I.id), was = seen.has(I.id), near = spotted.has(I.id);
      if (on || was) {
        const L = lvlOf(I.id);
        land += '<g class="isle' + (on ? '' : ' cut') + (sel === 'i' + I.id ? ' sel' : '') + (flash === 'i' + I.id ? ' pop' : '') + '" data-isle="' + I.id + '" tabindex="0" role="button" aria-label="' + I.name + ', ' + tt(LEVEL_NAME[L]) + (on ? '' : T(', cut off', ', terputus')) + '">' +
          '<path class="sand" d="' + blob(p.x, p.y, I.r + 9, I.id + 3) + '"/><path class="grass" d="' + blob(p.x, p.y, I.r - 4, I.id + 11) + '"/>' +
          '<text class="palm" x="' + (p.x - I.r * 0.55) + '" y="' + (p.y - I.r * 0.05) + '">🌴</text>' +
          '<text class="look" x="' + p.x + '" y="' + (p.y + 9) + '" text-anchor="middle">' + LOOKS[L] + '</text>' +
          '<text class="iname" x="' + p.x + '" y="' + (p.y + I.r + 24) + '" text-anchor="middle">' + I.name.replace('Pulau ', '') + '</text></g>';
      } else if (near) {
        land += '<g class="isle ghost" data-isle="' + I.id + '"><path class="sand" d="' + blob(p.x, p.y, I.r + 9, I.id + 3) + '"/>' +
          '<text class="q" x="' + p.x + '" y="' + (p.y + 10) + '" text-anchor="middle">?</text></g>';
        fog += cloud(p.x, p.y, I.r + 6, 0.55);
      } else {
        fog += cloud(p.x, p.y, I.r + 22, 0.94);
      }
    });
    svg.innerHTML = sea + roads + land + fog + bubbles + '<text id="isles-boat" class="boat" x="-50" y="-50" text-anchor="middle">⛵</text>';
    if (keep && svg.querySelector(keep)) svg.querySelector(keep).focus();
    const rp = $('isles-replan-all'); if (rp) rp.classList.toggle('hidden', !s.built.length);
  }
  function cloud(x, y, r, op) {
    return '<g class="fog" style="opacity:' + op + '">' + [[0, 0, 1], [-0.7, 0.2, 0.7], [0.7, 0.15, 0.75], [-0.25, -0.45, 0.65], [0.35, -0.4, 0.6]]
      .map(([dx, dy, k]) => '<circle cx="' + (x + dx * r) + '" cy="' + (y + dy * r) + '" r="' + (r * k) + '"/>').join('') + '</g>';
  }

  /* ---------- the screen ---------- */
  function stats() {
    const s = S(), R = reached(), cost = s.built.reduce((t, i) => t + CROSS[i].w, 0);
    $('isles-stats').innerHTML =
      '<div class="kpi pearls"><b><span class="pearl-dot"></span>' + pearls() + '</b><span>' + T('pearls to spend', 'mutiara untuk dibelanja') + '</span></div>' +
      '<div class="kpi"><b>' + R.size + ' / ' + ISLES.length + '</b><span>' + T('islands linked', 'pulau dihubungkan') + '</span></div>' +
      '<div class="kpi"><b>' + cost + '</b><span>' + (R.size === ISLES.length ? T('network cost · cheapest ', 'kos rangkaian · termurah ') + MIN : T('pearls in crossings', 'mutiara dalam lintasan')) + '</span></div>';
  }

  function panel(html) {
    const el = $('isles-panel'); el.innerHTML = html;
    if (html) el.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  /** After an action, move keyboard focus to the panel's button so the next step is one key away. */
  function focusPanel() { const b = $('isles-panel').querySelector('button:not([disabled])'); if (b) b.focus({ preventScroll: true }); }
  function idle() {
    const R = reached();
    if (R.size === ISLES.length) return done();
    panel('<div class="note"><h3>' + T('Tap a dashed crossing to sail on', 'Ketik lintasan bertitik untuk belayar') + '</h3><p>' +
      T('Each crossing costs the pearls on it. Tap one of your islands to grow it. Earn pearls by collecting stars — replay levels for 3 ★ and play the Daily Challenge.',
        'Setiap lintasan berharga mutiara yang tertera. Ketik pulau anda untuk membesarkannya. Kumpul mutiara dengan bintang — main semula tahap untuk 3 ★ dan main Cabaran Harian.') + '</p></div>');
  }

  function pickCross(i) {
    const e = CROSS[i], s = S(), R = reached();
    sel = 'c' + i; draw();
    if (s.built.includes(i)) return panel('<div class="note ok"><h3>' + ISLES[e.a].name + ' — ' + ISLES[e.b].name + '</h3><p>' + T('Built for ', 'Dibina dengan ') + e.w + T(' pearls.', ' mutiara.') + '</p></div>');
    if (R.has(e.a) && R.has(e.b)) {
      SFX.play('wrong'); FUN.bump($('isles-svg').parentElement);
      return panel('<div class="note warn"><h3>' + T('That would make a cycle', 'Itu akan membentuk kitaran') + '</h3><p>' +
        T('You can already sail from ' + ISLES[e.a].name + ' to ' + ISLES[e.b].name + ' through your network. A second way there makes a <b>cycle</b> and wastes pearls — a spanning tree never needs one.',
          'Anda sudah boleh belayar dari ' + ISLES[e.a].name + ' ke ' + ISLES[e.b].name + ' melalui rangkaian anda. Jalan kedua membentuk <b>kitaran</b> dan membazir mutiara — pokok rentang tidak memerlukannya.') + '</p></div>');
    }
    const to = R.has(e.a) ? e.b : e.a, can = pearls() >= e.w;
    panel('<div class="note"><h3>' + T('Sail to ', 'Belayar ke ') + (S().seen.includes(to) ? ISLES[to].name : T('the unknown island', 'pulau misteri')) + '</h3><p>' +
      T('This crossing costs <b class="ink">' + e.w + ' pearls</b>. You have ' + pearls() + '.', 'Lintasan ini berharga <b class="ink">' + e.w + ' mutiara</b>. Anda ada ' + pearls() + '.') + '</p>' +
      '<div class="row"><button class="btn" id="isles-build"' + (can ? '' : ' disabled') + '>' + T('Build crossing', 'Bina lintasan') + ' · ' + e.w + '</button>' +
      (can ? '' : '<span class="muted">' + T('Need ' + (e.w - pearls()) + ' more. Earn stars to get pearls.', 'Perlu ' + (e.w - pearls()) + ' lagi. Kumpul bintang untuk mendapat mutiara.') + '</span>') + '</div></div>');
    if (can) $('isles-build').addEventListener('click', () => build(i, to));
    focusPanel();
  }

  function build(i, to) {
    const s = S(), R = reached();
    if (sailing || s.built.includes(i) || R.has(to) || pearls() < CROSS[i].w) return;   // nothing twice
    // Prim's check, before the crossing is added: was there a cheaper way out?
    const outs = CROSS.map((e, k) => ({ e, k })).filter(({ e, k }) => !s.built.includes(k) && R.has(e.a) !== R.has(e.b));
    const low = Math.min.apply(null, outs.map(o => o.e.w));
    const cheaper = CROSS[i].w > low ? outs.find(o => o.e.w === low) : null;
    s.built.push(i);
    const fresh = !s.seen.includes(to);
    if (fresh) s.seen.push(to);
    save();
    sel = null; panel(''); sailing = true;
    sail(CROSS[i], to, () => {
      sailing = false;
      if (current !== 'isles') return;                // left mid-sail: the crossing is built, skip the show
      flash = 'i' + to; draw(); stats(); flash = '';
      SFX.play('discover'); FUN.confetti(1);
      const from = cheaper ? ISLES[R.has(cheaper.e.a) ? cheaper.e.a : cheaper.e.b].name : '';   // the end inside the network: never a hidden island
      const tip = cheaper ? '<p class="muted">' + T('Tip (Prim’s way): the cheapest crossing out of your network cost ' + low + ' pearls, from ' + from + '. Taking the cheapest way out every time always gives a cheapest network.',
        'Tip (cara Prim): lintasan termurah keluar dari rangkaian anda berharga ' + low + ' mutiara, dari ' + from + '. Mengambil jalan keluar termurah setiap kali sentiasa memberi rangkaian termurah.') + '</p>' : '';
      panel('<div class="note ok"><h3>🏝 ' + ISLES[to].name + (fresh ? T(' discovered!', ' ditemui!') : T(' linked again', ' dihubungkan semula')) + '</h3>' +
        (fresh && FIND[to] ? '<p>' + tt(FIND[to]) + '</p>' : '') + tip +
        '<div class="row"><button class="btn sm" id="isles-ok">' + T('Keep exploring', 'Teruskan meneroka') + '</button></div></div>');
      $('isles-ok').addEventListener('click', () => (reached().size === ISLES.length ? done() : idle()));
      focusPanel();
    });
  }

  function sail(e, to, cb) {
    const boat = $('isles-boat'), from = to === e.a ? e.b : e.a, A = P(ISLES[from]), B = P(ISLES[to]);
    if (!boat || matchMedia('(prefers-reduced-motion: reduce)').matches) return cb();
    const t0 = performance.now(), ms = 1100;
    (function f(t) {
      const k = Math.min(1, (t - t0) / ms), q = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      boat.setAttribute('x', A.x + (B.x - A.x) * q);
      boat.setAttribute('y', A.y + (B.y - A.y) * q + Math.sin(t / 90) * 3 + 8);
      if (k < 1) requestAnimationFrame(f); else cb();
    })(t0);
  }

  function pickIsle(id) {
    if (!reached().has(id)) {
      if (S().seen.includes(id)) return panel('<div class="note warn"><h3>' + ISLES[id].name + '</h3><p>' + T('Cut off from your network. Build a crossing to reach it again.', 'Terputus daripada rangkaian anda. Bina lintasan untuk sampai semula.') + '</p></div>');
      return panel('<div class="note"><h3>' + T('Hidden in the fog', 'Tersembunyi dalam kabus') + '</h3><p>' + T('Build a crossing to it to find out what is there.', 'Bina lintasan ke sana untuk melihat apa yang ada.') + '</p></div>');
    }
    sel = 'i' + id; draw();
    const L = lvlOf(id), next = L + 1, cost = UPGRADE[next], can = next < LOOKS.length && pearls() >= cost;
    panel('<div class="note"><h3>' + LOOKS[L] + ' ' + ISLES[id].name + ' · ' + tt(LEVEL_NAME[L]) + '</h3>' +
      (id !== HOME && FIND[id] ? '<p>' + tt(FIND[id]) + '</p>' : '') +
      (next < LOOKS.length
        ? '<div class="row"><button class="btn" id="isles-up"' + (can ? '' : ' disabled') + '>' + T('Grow to ', 'Besarkan ke ') + LOOKS[next] + ' ' + tt(LEVEL_NAME[next]) + ' · ' + cost + '</button>' +
          (can ? '' : '<span class="muted">' + T('Need ' + (cost - pearls()) + ' more pearls.', 'Perlu ' + (cost - pearls()) + ' mutiara lagi.') + '</span>') + '</div>'
        : '<p class="muted">' + T('Fully grown — its lighthouse guides every boat.', 'Sudah besar sepenuhnya — rumah apinya memandu setiap bot.') + '</p>') + '</div>');
    if (can) $('isles-up').addEventListener('click', () => {
      S().lvl[id] = next; save();
      flash = 'i' + id; draw(); stats(); flash = '';
      SFX.play('badge'); FUN.confetti(1);
      pickIsle(id); focusPanel();
    });
  }

  function done() {
    const cost = S().built.reduce((t, i) => t + CROSS[i].w, 0), best = cost === MIN;
    if (best) giveBadges(['master_builder']);
    panel('<div class="note ' + (best ? 'ok' : 'warn') + '"><h3>' + (best ? T('Master Builder! ', 'Pembina Agung! ') : T('All 9 islands linked! ', 'Kesemua 9 pulau dihubungkan! ')) + '</h3><p>' +
      T('Your network: <b class="ink">' + cost + ' pearls</b> with ' + S().built.length + ' crossings. The cheapest possible network costs <b class="ink">' + MIN + '</b> — a <b>minimum spanning tree</b>.',
        'Rangkaian anda: <b class="ink">' + cost + ' mutiara</b> dengan ' + S().built.length + ' lintasan. Rangkaian termurah berharga <b class="ink">' + MIN + '</b> — <b>pokok rentang minimum</b>.') +
      (best ? '' : T(' Plan again (your pearls come back) and try taking the cheapest crossing out of your network every time.', ' Rancang semula (mutiara dikembalikan) dan cuba ambil lintasan keluar termurah setiap kali.')) + '</p>' +
      '<div class="row">' + (best ? '' : '<button class="btn sm" id="isles-replan">' + T('Plan again', 'Rancang semula') + '</button>') + '</div></div>');
    if (!best) $('isles-replan').addEventListener('click', replan);
  }

  function replan() {
    S().built = []; save(); sel = null;
    draw(); stats();
    panel('<div class="note"><h3>' + T('Crossings down, pearls back', 'Lintasan dirobohkan, mutiara dikembalikan') + '</h3><p>' +
      T('Your islands keep their buildings. Start from ' + ISLES[HOME].name + ' and always take the cheapest crossing out of your network.',
        'Pulau anda kekal dengan bangunannya. Mula dari ' + ISLES[HOME].name + ' dan sentiasa ambil lintasan keluar termurah dari rangkaian anda.') + '</p></div>');
  }

  /* ---------- open ---------- */
  let wired = false;
  /** Fill the screen's text and board in the current language (also called by the EN/BM switch). */
  function render() {
    S();
    $('isles-svg').setAttribute('aria-label', T('Map of your islands', 'Peta pulau anda'));
    $('isles-kicker').textContent = T('GRAPH QUEST · MY ISLANDS', 'GRAPH QUEST · PULAU SAYA');
    $('isles-title').innerHTML = T('Your <span class="script">islands</span>', 'Pulau <span class="script">anda</span>');
    $('isles-lede').textContent = T('Every star you earn is a pearl. Spend pearls to sail into the fog, link the islands and grow them.',
      'Setiap bintang yang anda kumpul ialah mutiara. Belanjakan mutiara untuk belayar ke dalam kabus, hubungkan pulau dan besarkannya.');
    $('isles-back').textContent = T('← Map', '← Peta');
    $('isles-replan-all').textContent = T('Plan again', 'Rancang semula');
    sel = null; draw(); stats(); if (!sailing) idle();
  }
  function open() {
    show('isles');
    render();
    if (!wired) {
      wired = true;
      $('isles-svg').addEventListener('click', ev => {
        if (sailing) return;
        const c = ev.target.closest('[data-cross]'), i = ev.target.closest('[data-isle]');
        if (i) return pickIsle(+i.dataset.isle);
        if (c) return pickCross(+c.dataset.cross);
      });
      $('isles-svg').addEventListener('keydown', ev => {
        if (sailing || !(ev.key === 'Enter' || ev.key === ' ')) return;
        const i = ev.target.closest('[data-isle]'), c = ev.target.closest('[data-cross]');
        if (i) { ev.preventDefault(); pickIsle(+i.dataset.isle); }
        else if (c) { ev.preventDefault(); pickCross(+c.dataset.cross); }
      });
      $('isles-back').addEventListener('click', () => { renderMap(); show('map'); });
      $('isles-replan-all').addEventListener('click', () => {
        if (sailing || !S().built.length) return;
        if (confirm(T('Take down all your crossings? Your pearls come back and your islands keep their buildings.', 'Robohkan semua lintasan? Mutiara dikembalikan dan pulau anda kekal dengan bangunannya.'))) replan();
      });
      let t = null;
      root.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (current === 'isles') draw(); }, 150); });
    }
  }

  /** The card on the world map. */
  /** The cheapest thing the student could do now (a crossing out, or growing an island). */
  function cheapestNext() {
    const R = reached(), s = S();
    const outs = CROSS.filter((e, k) => !s.built.includes(k) && R.has(e.a) !== R.has(e.b)).map(e => e.w);
    const ups = [...R].map(id => lvlOf(id) + 1).filter(l => l < LOOKS.length).map(l => UPGRADE[l]);
    return Math.min.apply(null, outs.concat(ups, [Infinity]));
  }
  function card() {
    const R = reached(), n = pearls(), any = earned() > 0;
    return '<div class="isles-card' + (any ? '' : ' locked') + '"><div class="isles-art" aria-hidden="true">🏝<span>⛵</span>☁️</div><div><div class="kicker">' + T('MY ISLANDS', 'PULAU SAYA') + '</div>' +
      '<h2>' + (any ? R.size + ' / ' + ISLES.length + T(' islands linked', ' pulau dihubungkan') : T('An archipelago in the fog', 'Gugusan pulau dalam kabus')) + '</h2>' +
      '<p>' + (any ? T('Every star is a pearl. Sail into the fog and grow your islands.', 'Setiap bintang ialah mutiara. Belayar ke dalam kabus dan besarkan pulau anda.')
        : T('Earn your first star to get pearls.', 'Kumpul bintang pertama untuk mendapat mutiara.')) + '</p></div>' +
      (any ? '<div class="isles-go"><div class="kpi-mini"><span class="pearl-dot"></span><b>' + n + '</b> ' + T('pearls', 'mutiara') + '</div><button class="btn' + (n >= cheapestNext() ? ' pulse' : ' ghost sm') + '" id="btn-isles">' + T('Set sail →', 'Belayar →') + '</button></div>' : '') + '</div>';
  }

  root.ISLES = { open, render, card, pearls, earned, MIN };
})(typeof window !== 'undefined' ? window : globalThis);
