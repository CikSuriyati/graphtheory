/**
 * GRAPH QUEST — Delivery Company (the daily job, beside My Islands, the long-term map)
 * ------------------------------------------------------------------
 * The student runs a small delivery company on a weighted graph of Pahang
 * towns. Every order is a shortest-route puzzle:
 *   - Tap roads (or towns) to plan a route from a depot to the customer,
 *     then dispatch. The shortest route earns the full fee; every extra km
 *     costs fuel, and the best route is shown, so the lesson comes with
 *     the money.
 *   - With a second depot, the best route is the shortest from EITHER
 *     depot, so students compare totals from two starting points.
 * Money (RM) comes from deliveries, plus RM 5 for every star the student
 * holds (learning in the worlds funds the company too). It buys a van and
 * a lorry (more orders at once, bigger fees), a second depot, and bigger
 * depot buildings. New orders arrive on a timer, a reason to come back.
 *
 * Everything stays on this device; nothing is sent to the results Sheet.
 * Uses the shell's helpers (T, tt, st, save, $, show, renderMap, current,
 * SFX, FUN, giveBadges) and GraphEngine (graph.js) only when called.
 */
(function (root) {
  'use strict';

  /* ---------- the map (landscape 800 × 520) ---------- */
  const N = (id, name, x, y) => ({ id, name, x, y });
  /* Made-up distances, not to scale. Chosen (and checked by computer) so that every best route is
     unique and the traps are real: from Temerloh, 4 of 8 orders have a fewest-roads route that is
     longer (Kerdau, Bera, Maran, Kuantan). With the Maran depot, Kerdau and Triang look closer to
     Maran but are shorter from Temerloh, and Kuantan keeps a fewest-roads trap. */
  const G = {
    nodes: [N('T0', 'Temerloh', 100, 300), N('T1', 'Mentakab', 245, 160), N('T2', 'Lanchang', 215, 440), N('T3', 'Kerdau', 390, 310),
      N('T4', 'Bera', 560, 450), N('T5', 'Jerantut', 450, 85), N('T6', 'Maran', 620, 215), N('T7', 'Kuantan', 750, 340), N('T8', 'Triang', 395, 470)],
    edges: [['T0', 'T1', 9], ['T0', 'T2', 8], ['T0', 'T3', 26], ['T1', 'T3', 13], ['T2', 'T3', 16], ['T1', 'T5', 24], ['T3', 'T5', 19], ['T3', 'T6', 23],
      ['T5', 'T6', 12], ['T3', 'T4', 21], ['T2', 'T8', 9], ['T8', 'T4', 10], ['T3', 'T8', 11], ['T4', 'T6', 14], ['T6', 'T7', 28], ['T4', 'T7', 12]]
      .map(([a, b, w]) => ({ a, b, w }))
  };
  const HOME = 'T0', SECOND = 'T6';
  const ORDER_EVERY = 90 * 1000;                    // a new order every 90 s, up to the fleet's slots
  const STAR_GRANT = 5, FUEL = 2;                   // RM per star · RM per extra km
  const FLEET = [
    { k: 'bike', icon: '🛵', name: ['Motorbike', 'Motosikal'], cost: 0, mult: 1 },
    { k: 'van', icon: '🚐', name: ['Van', 'Van'], cost: 120, mult: 1.5 },
    { k: 'lorry', icon: '🚚', name: ['Lorry', 'Lori'], cost: 300, mult: 2 }
  ];
  const DEPOT_LOOK = ['🏠', '🏪', '🏬', '🏢'], DEPOT_UP = [0, 80, 160, 260], SECOND_COST = 200;
  const RANKS = [[0, ['Small trader', 'Peniaga kecil']], [5, ['Courier', 'Kurier']], [15, ['Delivery company', 'Syarikat penghantaran']], [30, ['Logistics boss', 'Bos logistik']], [60, ['Logistics empire', 'Empayar logistik']]];
  const node = id => G.nodes.find(v => v.id === id);
  const E = () => root.GraphEngine;

  /* ---------- state ---------- */
  function S() {
    if (!st.depot) st.depot = { cash: 0, fleet: ['bike'], depots: [HOME], look: 0, orders: [], last: 0, done: 0, perfect: 0, seq: 0 };
    return st.depot;
  }
  const starCount = () => Object.values(st.stars || {}).reduce((t, n) => t + (+n || 0), 0) + Object.values(st.daily || {}).reduce((t, n) => t + (+n || 0), 0);
  const balance = () => S().cash + STAR_GRANT * starCount();
  const slots = () => S().fleet.length + 1;
  const mult = () => Math.max.apply(null, S().fleet.map(k => FLEET.find(f => f.k === k).mult));
  const rank = () => { const d = S().done; let r = RANKS[0]; RANKS.forEach(x => { if (d >= x[0]) r = x; }); return r; };
  /** The shortest route to `to` from any depot the company owns. */
  function bestFrom(to) {
    return S().depots.map(d => ({ d, sol: E().solve(G, d, to, 'w') })).filter(x => x.sol.best).sort((a, b) => a.sol.best.cost - b.sol.best.cost)[0];
  }

  /** Orders arrive while the student is away too (up to the fleet's slots). */
  function fill() {
    const s = S(), now = Date.now(), before = JSON.stringify([s.orders.length, s.last]);
    if (!s.last) s.last = now - ORDER_EVERY * 2;
    s.last = Math.min(s.last, now);                 // a clock moved back mustn't stall orders
    while (s.orders.length < slots() && now - s.last >= ORDER_EVERY) {
      s.last += ORDER_EVERY;
      const spots = G.nodes.filter(v => !s.depots.includes(v.id) && !s.orders.some(o => o.to === v.id));
      if (!spots.length) break;
      const to = spots[Math.floor(Math.random() * spots.length)].id, km = E().solve(G, HOME, to, 'w').best.cost;  // fee: from Temerloh, whatever depots you own
      s.orders.push({ id: ++s.seq, to, fee: Math.round((10 + km * 1.2) * mult()), item: ['📦', '🍱', '💊', '📚', '🧺', '🎁'][s.seq % 6] });
    }
    if (s.orders.length >= slots()) s.last = now;      // a full board doesn't bank time
    if (JSON.stringify([s.orders.length, s.last]) !== before) save();
  }
  const nextIn = () => S().orders.length >= slots() ? null : Math.max(0, Math.ceil((S().last + ORDER_EVERY - Date.now()) / 1000));

  /* ---------- drawing ---------- */
  let portrait = false, plan = null, driving = false, ticker = null, showBest = null, result = null;   // showBest: the shortest route, drawn after a long-way delivery · result: the feedback on screen
  const P = p => portrait ? { x: p.y, y: p.x } : { x: p.x, y: p.y };
  const endOf = () => plan.nodes[plan.nodes.length - 1];

  function draw() {
    const svg = $('depot-svg'); if (!svg) return;
    portrait = svg.parentElement.clientWidth < 560;
    svg.setAttribute('viewBox', portrait ? '0 0 520 800' : '0 0 800 520');
    svg.classList.toggle('portrait', portrait);
    const s = S(), on = new Set(plan ? plan.edges : []), k = portrait ? 1.3 : 1, hint = new Set(showBest || []);
    const wanted = new Set(s.orders.map(o => o.to));
    let roads = '', labels = '', towns = '';
    G.edges.forEach((e, i) => {
      const A = P(node(e.a)), B = P(node(e.b)), xy = 'x1="' + A.x + '" y1="' + A.y + '" x2="' + B.x + '" y2="' + B.y + '"';
      roads += '<g class="road' + (on.has(i) ? ' on' : '') + '" data-road="' + i + '"><line class="hit" ' + xy + '/><line class="tar" ' + xy + '/>' +
        (on.has(i) ? '<line class="go" ' + xy + '/>' : '') + (hint.has(i) ? '<line class="best" ' + xy + '/>' : '') + '</g>';
      const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
      labels += '<g class="km' + (on.has(i) ? ' on' : '') + '" data-road="' + i + '"><rect x="' + (mx - 22 * k) + '" y="' + (my - 12 * k) + '" width="' + (44 * k) + '" height="' + (24 * k) + '" rx="' + (8 * k) + '"/>' +
        '<text x="' + mx + '" y="' + (my + 4.5 * k) + '" text-anchor="middle" style="font-size:' + (13 * k) + 'px">' + e.w + ' km</text></g>';
    });
    G.nodes.forEach(v => {
      const p = P(v), depot = s.depots.includes(v.id), order = s.orders.find(o => o.to === v.id);
      const target = plan && plan.order.to === v.id, inRoute = plan && plan.nodes.includes(v.id), end = plan && endOf() === v.id;
      const roadsHere = G.edges.filter(e => e.a === v.id || e.b === v.id).map(e => node(e.a === v.id ? e.b : e.a).name + ' ' + e.w + ' km').join(', ');
      towns += '<g class="town' + (depot ? ' depot' : '') + (target ? ' target' : '') + (inRoute ? ' in' : '') + '" data-town="' + v.id + '" tabindex="0" role="button" aria-label="' +
        v.name + (depot ? T(', your depot', ', depoh anda') : '') + (target ? T(', the customer', ', pelanggan') : order ? T(', order waiting', ', pesanan menunggu') : '') +
        (inRoute ? T(', on your route', ', dalam laluan anda') : '') + T('. Roads: ', '. Jalan: ') + roadsHere + '">' +
        '<circle class="hitn" cx="' + p.x + '" cy="' + p.y + '" r="34" fill="transparent"/>' +
        (end && !driving ? '<circle class="ring" cx="' + p.x + '" cy="' + p.y + '" r="25"/>' : '') +
        '<circle class="dot" cx="' + p.x + '" cy="' + p.y + '" r="' + (depot ? 22 : 17) + '"/>' +
        (depot ? '<text class="bld" x="' + p.x + '" y="' + (p.y + 8) + '" text-anchor="middle">' + (v.id === HOME ? DEPOT_LOOK[s.look] : '🏪') + '</text>' : '') +
        (order && !depot ? '<text class="parcel' + (target ? ' bounce' : '') + '" x="' + p.x + '" y="' + (p.y - 24) + '" text-anchor="middle">' + order.item + '</text>' : '') +
        '<text class="tname" x="' + p.x + '" y="' + (p.y + (depot ? 42 : 36)) + '" text-anchor="middle">' + v.name + '</text></g>';
    });
    const routed = plan && plan.nodes.length, vp = routed ? P(node(endOf())) : P(node(HOME));
    const van = '<text id="depot-van" class="van" x="' + (vp.x + (routed ? 0 : 26)) + '" y="' + (vp.y - (routed ? 26 : -4)) + '" text-anchor="middle">' + FLEET.find(f => f.mult === mult()).icon + '</text>';
    svg.innerHTML = roads + labels + towns + van;
  }

  function stats() {
    const s = S(), r = rank();
    $('depot-stats').innerHTML =
      '<div class="kpi cash"><b>RM ' + balance() + '</b><span>' + T('to spend · RM ' + STAR_GRANT + ' per ★ included', 'untuk dibelanja · termasuk RM ' + STAR_GRANT + ' setiap ★') + '</span></div>' +
      '<div class="kpi"><b>' + s.done + '</b><span>' + T('deliveries · ' + s.perfect + ' on the shortest route', 'penghantaran · ' + s.perfect + ' ikut laluan terpendek') + '</span></div>' +
      '<div class="kpi"><b>' + tt(r[1]) + '</b><span>' + s.fleet.map(k => FLEET.find(f => f.k === k).icon).join(' ') + '</span></div>';
  }

  function panel(html, stay) {
    const el = $('depot-panel'); el.innerHTML = html;
    if (html && !stay) el.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function focusPanel() { const b = $('depot-panel').querySelector('button:not([disabled])'); if (b) b.focus({ preventScroll: true }); }

  /* ---------- the office: orders + shop ---------- */
  function office() {
    plan = null; showBest = null; result = null; fill(); draw(); stats();
    const s = S(), n = nextIn();
    const orders = s.orders.map(o => '<button class="order" data-order="' + o.id + '"><span class="oi">' + o.item + '</span><span><b>' + node(o.to).name + '</b><small>' +
      T('Pays up to RM ' + o.fee, 'Bayaran sehingga RM ' + o.fee) + '</small></span><span class="go">' + T('Plan route →', 'Rancang laluan →') + '</span></button>').join('');
    const shop = [];
    const nextFleet = FLEET.find(f => !s.fleet.includes(f.k));
    if (nextFleet) shop.push(['fleet', nextFleet.icon + ' ' + T('Buy a ', 'Beli ') + tt(nextFleet.name).toLowerCase(), T('+1 order at a time · fees ×' + nextFleet.mult, '+1 pesanan serentak · bayaran ×' + nextFleet.mult), nextFleet.cost]);
    if (!s.depots.includes(SECOND)) shop.push(['depot2', '🏪 ' + T('Open a depot in Maran', 'Buka depoh di Maran'), T('Start deliveries from Temerloh or Maran — pick the shorter', 'Hantar dari Temerloh atau Maran — pilih yang lebih dekat'), SECOND_COST]);
    if (s.look < DEPOT_LOOK.length - 1) shop.push(['look', DEPOT_LOOK[s.look + 1] + ' ' + T('Grow the Temerloh depot', 'Besarkan depoh Temerloh'), T('A bigger home for your company', 'Rumah lebih besar untuk syarikat anda'), DEPOT_UP[s.look + 1]]);
    panel('<div class="note"><h3>' + T('Orders waiting', 'Pesanan menunggu') + ' <span class="pill part">' + s.orders.length + ' / ' + slots() + '</span></h3>' +
      (orders ? '<div class="orders">' + orders + '</div>' : '<p class="muted">' + T('No orders right now.', 'Tiada pesanan sekarang.') + '</p>') +
      '<p class="muted" id="depot-next" aria-live="off">' + nextText(n) + '</p></div>' +
      (shop.length ? '<div class="note"><h3>' + T('Grow the company', 'Besarkan syarikat') + '</h3><div class="shop">' + shop.map(([k, h, p, c]) =>
        '<div class="shop-item"><span><b>' + h + '</b><small>' + p + '</small></span><button class="btn sm" data-buy="' + k + '" aria-label="' + h.replace(/^\S+ /, '') + ', RM ' + c + '"' + (balance() >= c ? '' : ' disabled') + '>RM ' + c + '</button></div>').join('') +
        '</div><p class="muted">' + T('Money comes from deliveries, plus RM ' + STAR_GRANT + ' for every star you earn in the worlds.', 'Wang datang daripada penghantaran, serta RM ' + STAR_GRANT + ' untuk setiap bintang yang anda kumpul di dunia.') + '</p></div>' : ''));
    $('depot-panel').querySelectorAll('[data-order]').forEach(b => b.addEventListener('click', () => startPlan(+b.dataset.order)));
    $('depot-panel').querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => buy(b.dataset.buy)));
  }
  /** Back to the office from a button: keep keyboard focus on the first order. */
  function backToOffice() { office(); focusPanel(); }
  function nextText(n) {
    return n == null ? T('Your fleet is full — deliver an order to make room for new ones.', 'Armada anda penuh — hantar satu pesanan untuk memberi ruang.')
      : T('Next order in ', 'Pesanan seterusnya dalam ') + Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  }

  function buy(k) {
    const s = S();
    const cost = k === 'fleet' ? FLEET.find(f => !s.fleet.includes(f.k)).cost : k === 'depot2' ? SECOND_COST : DEPOT_UP[s.look + 1];
    if (balance() < cost) return;
    if (k === 'fleet') s.fleet.push(FLEET.find(f => !s.fleet.includes(f.k)).k);
    else if (k === 'depot2') { s.depots.push(SECOND); s.orders = s.orders.filter(o => o.to !== SECOND); }
    else s.look++;
    s.cash -= cost; save();
    SFX.play('badge'); FUN.confetti(1);
    office();
  }

  /* ---------- planning a delivery ---------- */
  function startPlan(id) {
    const s = S(), order = s.orders.find(o => o.id === id); if (!order) return;
    const from = s.depots.length > 1 ? null : HOME;
    plan = { order, from, nodes: from ? [from] : [], edges: [] };
    if (!from) {                                   // two depots: choose where the parcel leaves from
      draw();
      panel('<div class="note"><h3>' + order.item + ' ' + T('To ', 'Ke ') + node(order.to).name + '</h3><p>' +
        T('Which depot should the parcel leave from? Think about the total distance, not just the closer-looking one.', 'Dari depoh mana bungkusan ini patut bertolak? Fikirkan jumlah jarak, bukan yang nampak dekat sahaja.') + '</p>' +
        '<div class="row">' + s.depots.filter(d => d !== order.to).map(d => '<button class="btn sm" data-from="' + d + '">' + node(d).name + '</button>').join('') +
        '<button class="btn ghost sm" id="depot-cancel">' + T('Back', 'Kembali') + '</button></div></div>');
      $('depot-panel').querySelectorAll('[data-from]').forEach(b => b.addEventListener('click', () => { plan.from = b.dataset.from; plan.nodes = [plan.from]; planning(); focusStart(); }));
      $('depot-cancel').addEventListener('click', backToOffice);
      return focusPanel();
    }
    planning(); focusStart();
  }
  function focusStart() { const t = $('depot-svg').querySelector('[data-town="' + plan.from + '"]'); if (t) t.focus({ preventScroll: true }); }

  function planning(msg, stay) {
    draw();
    const km = plan.edges.reduce((t, i) => t + G.edges[i].w, 0), arrived = endOf() === plan.order.to;
    panel('<div class="note"><h3>' + plan.order.item + ' ' + node(plan.from).name + ' → ' + node(plan.order.to).name + '</h3><p>' +
      (msg ? '<span class="warn-text">' + msg + '</span> ' : '') +
      (arrived ? T('Arrived! Dispatch it, or undo a road to try another way.', 'Sudah sampai! Hantar, atau buat asal satu jalan untuk cuba laluan lain.')
        : T('Tap the roads (or towns) one by one from ', 'Ketik jalan (atau pekan) satu demi satu dari ') + node(endOf()).name + '.') +
      '</p><div class="trail"><span>' + plan.nodes.map(id => node(id).name).join(' → ') + '</span><b>' + km + ' km</b></div>' +
      '<div class="row"><button class="btn' + (arrived ? ' pulse' : '') + '" id="depot-go"' + (arrived ? '' : ' disabled') + '>' + T('Dispatch', 'Hantar') + '</button>' +
      '<button class="btn ghost sm" id="depot-undo"' + (plan.edges.length ? '' : ' disabled') + '>' + T('Undo', 'Buat asal') + '</button>' +
      '<button class="btn ghost sm" id="depot-cancel">' + T('Back to orders', 'Kembali ke pesanan') + '</button></div></div>', stay);
    $('depot-go').addEventListener('click', dispatch);
    $('depot-undo').addEventListener('click', () => { plan.edges.pop(); plan.nodes.pop(); planning(); });
    $('depot-cancel').addEventListener('click', backToOffice);
    if (msg) SFX.play('wrong');
  }

  function tapRoad(i) {
    if (!plan || driving || !plan.nodes.length) return;
    const e = G.edges[i], end = endOf();
    if (plan.edges.length && plan.edges[plan.edges.length - 1] === i) { plan.edges.pop(); plan.nodes.pop(); return planning('', true); }
    if (end === plan.order.to) return planning(T('You’re already there.', 'Anda sudah sampai.'), true);
    if (e.a !== end && e.b !== end) return planning(T('That road doesn’t start from ' + node(end).name + '.', 'Jalan itu tidak bermula dari ' + node(end).name + '.'), true);
    const to = e.a === end ? e.b : e.a;
    if (plan.nodes.includes(to)) return planning(T('Your route already passed ' + node(to).name + '.', 'Laluan anda sudah melalui ' + node(to).name + '.'), true);
    plan.edges.push(i); plan.nodes.push(to); SFX.play('tap');
    planning('', true);
  }
  function tapTown(id) {
    if (!plan || driving || !plan.nodes.length) return;
    const end = endOf();
    if (plan.nodes.length > 1 && plan.nodes[plan.nodes.length - 2] === id) { plan.edges.pop(); plan.nodes.pop(); return planning('', true); }
    const i = G.edges.findIndex(e => (e.a === end && e.b === id) || (e.b === end && e.a === id));
    if (i < 0) return id === end ? null : planning(T('No road from ' + node(end).name + ' straight to ' + node(id).name + '.', 'Tiada jalan terus dari ' + node(end).name + ' ke ' + node(id).name + '.'), true);
    tapRoad(i);
  }

  function dispatch() {
    if (!plan.edges.length || driving) return;
    const res = E().checkRoute(G, plan.from, plan.order.to, 'w', null, plan.edges);
    if (!res.valid) return;
    driving = true; draw();
    $('depot-panel').querySelectorAll('button').forEach(b => { b.disabled = true; });
    const p = plan;
    FUN.drive($('depot-van'), p.nodes.map(id => P(node(id))), () => {
      driving = false;
      if (current !== 'depot') return;               // left mid-drive: nothing is paid, the order stays
      if (plan !== p) { if (!plan) office(); return; }
      deliver(p, res);
    });
  }

  function deliver(p, res) {
    const s = S(), best = bestFrom(p.order.to), bestKm = best.sol.best.cost, extra = res.cost - bestKm;
    const pay = extra <= 0 ? p.order.fee : Math.max(5, p.order.fee - FUEL * extra);
    s.cash += pay; s.done++; if (extra <= 0) s.perfect++;
    s.orders = s.orders.filter(o => o.id !== p.order.id);
    save();
    if (s.perfect >= 10) giveBadges(['logistics_pro']);
    plan = null; showBest = extra > 0 ? best.sol.best.edges : null;
    result = { cost: res.cost, bestKm, extra, pay, fee: p.order.fee, from: p.from, bestD: best.d, names: best.sol.best.nodes.map(id => node(id).name).join(' → ') };
    if (extra <= 0) { SFX.play('win'); FUN.confetti(2); } else { SFX.play('right'); FUN.bump($('depot-svg').parentElement); }
    showResult(); focusPanel();
  }
  /** The delivery feedback (kept until "Back to the office", and redrawn on a language switch). */
  function showResult() {
    const r = result, wrongDepot = S().depots.length > 1 && r.bestD !== r.from && r.extra > 0;
    draw(); stats();
    panel('<div class="note ' + (r.extra <= 0 ? 'ok' : 'warn') + '"><h3>' + (r.extra <= 0 ? T('Delivered on the shortest route! ', 'Dihantar ikut laluan terpendek! ') : T('Delivered — but the long way ', 'Dihantar — tetapi ikut jalan jauh ')) + '+RM ' + r.pay + '</h3><p>' +
      T('Your route: <b class="ink">' + r.cost + ' km</b>. Shortest possible: <b class="ink">' + r.bestKm + ' km</b> (' + r.names + (r.extra > 0 ? ', the blue dashes on the map' : '') + ').',
        'Laluan anda: <b class="ink">' + r.cost + ' km</b>. Terpendek: <b class="ink">' + r.bestKm + ' km</b> (' + r.names + (r.extra > 0 ? ', garis biru pada peta' : '') + ').') +
      (r.extra > 0 ? T(' The extra ' + r.extra + ' km cost RM ' + (r.fee - r.pay) + ' in fuel.', ' Lebihan ' + r.extra + ' km: kos minyak RM ' + (r.fee - r.pay) + '.') : '') +
      (wrongDepot ? T(' Starting from ' + node(r.bestD).name + ' would have been shorter — the depot that looks closer isn’t always the nearer one by road.',
        ' Bermula dari ' + node(r.bestD).name + ' lebih dekat — depoh yang nampak dekat tidak semestinya paling dekat ikut jalan.')
        : r.extra > 0 ? T(' Compare the totals of each route, not single roads.', ' Bandingkan jumlah setiap laluan, bukan satu-satu jalan.') : '') +
      '</p><div class="row"><button class="btn sm" id="depot-ok">' + T('Back to the office', 'Kembali ke pejabat') + '</button></div></div>');
    $('depot-ok').addEventListener('click', backToOffice);
  }

  /* ---------- open ---------- */
  let wired = false;
  function render() {
    S();
    $('depot-svg').setAttribute('aria-label', T('Map of towns and roads for your deliveries', 'Peta pekan dan jalan untuk penghantaran anda'));
    $('depot-kicker').textContent = T('GRAPH QUEST · DELIVERY COMPANY', 'GRAPH QUEST · SYARIKAT PENGHANTARAN');
    $('depot-title').innerHTML = T('Your <span class="script">delivery company</span>', 'Syarikat <span class="script">penghantaran</span> anda');
    $('depot-lede').textContent = T('Every order is a shortest-route puzzle. Deliver the shortest way for the full fee, then grow your fleet. (A made-up map: distances are not to scale.)',
      'Setiap pesanan ialah teka-teki laluan terpendek. Hantar ikut laluan terpendek untuk bayaran penuh, kemudian besarkan armada anda. (Peta rekaan: jarak tidak mengikut skala.)');
    $('depot-back').textContent = T('← Map', '← Peta');
    if (driving) { draw(); stats(); }
    else if (result) showResult();
    else if (plan && plan.from) planning('', true);
    else if (plan) startPlan(plan.order.id);
    else office();
  }
  function open() {
    show('depot');
    plan = null; render();
    clearInterval(ticker);
    ticker = setInterval(() => {
      if (current !== 'depot') return clearInterval(ticker);
      const before = S().orders.length; fill();
      if (S().orders.length !== before && !plan && !driving && !result) { SFX.play('tap'); office(); return; }
      if ($('depot-next')) $('depot-next').textContent = nextText(nextIn());
    }, 1000);
    if (!wired) {
      wired = true;
      const svg = $('depot-svg');
      svg.addEventListener('click', ev => {
        const t = ev.target.closest('[data-town]'), r = ev.target.closest('[data-road]');
        if (t) return tapTown(t.dataset.town);
        if (r) return tapRoad(+r.dataset.road);
      });
      svg.addEventListener('keydown', ev => {
        const t = ev.target.closest('[data-town]');
        if (t && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); tapTown(t.dataset.town); const f = svg.querySelector('[data-town="' + t.dataset.town + '"]'); if (f) f.focus(); }
      });
      $('depot-back').addEventListener('click', () => { renderMap(); show('map'); });
      let rt = null;
      root.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (current === 'depot') draw(); }, 150); });
    }
  }

  function card() {
    const any = starCount() > 0 || (st.depot && st.depot.done);
    if (any) fill();
    const s = S(), waiting = s.orders.length;
    return '<div class="depot-card' + (any ? '' : ' locked') + '"><div class="isles-art" aria-hidden="true">🏪<span>' + FLEET.find(f => f.mult === mult()).icon + '</span></div><div><div class="kicker">' +
      T('DELIVERY COMPANY', 'SYARIKAT PENGHANTARAN') + '</div>' +
      '<h2>' + (any ? tt(rank()[1]) + ' · RM ' + balance() : T('Start a delivery company', 'Mulakan syarikat penghantaran')) + '</h2>' +
      '<p>' + (any ? T('Every order is a shortest-route puzzle. Grow from one motorbike to a fleet.', 'Setiap pesanan ialah teka-teki laluan terpendek. Berkembang dari satu motosikal ke satu armada.')
        : T('Earn your first star to open the company.', 'Kumpul bintang pertama untuk membuka syarikat.')) + '</p></div>' +
      (any ? '<div class="isles-go"><div class="kpi-mini">📦 <b>' + waiting + '</b> ' + T(waiting === 1 ? 'order waiting' : 'orders waiting', 'pesanan menunggu') + '</div><button class="btn' + (waiting ? ' pulse' : ' ghost sm') + '" id="btn-depot">' + T('Open the office →', 'Buka pejabat →') + '</button></div>' : '') + '</div>';
  }

  root.DEPOT = { open, render, card };
})(typeof window !== 'undefined' ? window : globalThis);
