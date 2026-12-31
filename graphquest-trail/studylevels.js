/**
 * GRAPH QUEST — the two study-only levels (added for the 2027 study route)
 * ------------------------------------------------------------------
 *   World 3 'draw'  Draw the road map   — represent information as a network
 *   World 4 'sub'   Part of the map     — subgraphs
 *
 * Like World 2's SUM_LEVEL they are not in the normal LEVELS arrays: normal
 * play keeps its 5 levels per world, and STUDY.trim() puts these into the
 * study route (study.js ROUTE keys 'draw' and 'sub').
 *
 * Both run on the shared play screen (play.js). Each level is a short list
 * of steps; a wrong answer logs one attempt row with the step's mistake tag
 * and can be tried again. Score, hint, Learn, timer and stars follow the
 * world's usual pattern: 60 for the task, 20 for the choice question right
 * first time, 10 without help, 10 inside the target time, −10 for Learn.
 *
 * Every answer is worked out from the level's own graph data (see answers()
 * and check()); nothing is marked against a typed-in list.
 *
 * Loaded after play.js; uses the shell's helpers (T, tt, st, $, save,
 * logAttempt, finishLevel, giveBadges, SFX) only when called.
 */
(function (root) {
  'use strict';

  const n = (id, x, y) => ({ id, x, y });
  const key = (a, b) => [a, b].sort().join('|');
  const same = (s, t) => s.size === t.size && [...s].every(x => t.has(x));

  /* ============================================================
     Content
     ============================================================ */
  const POSTS = ['A', 'B', 'C', 'D', 'E'];
  const postName = id => T('Post ', 'Pos ') + id;

  const DRAW_LEVEL = {
    slv: 'draw', title: ['Draw the road map', 'Lukis peta jalan'], target: 120,
    story: ['The radio brings news of the open roads, but there is no map. Turn the list into a <b class="ink">network</b>: each post is a <b class="ink">vertex</b>, each road is an <b class="ink">edge</b>, and each distance is its <b class="ink">weight</b>.',
      'Radio membawa berita tentang jalan yang dibuka, tetapi tiada peta. Tukar senarai itu kepada <b class="ink">rangkaian</b>: setiap pos ialah <b class="ink">bucu</b>, setiap jalan ialah <b class="ink">tepi</b>, dan setiap jarak ialah <b class="ink">pemberatnya</b>.'],
    terms: [['network', 'rangkaian'], ['weight', 'pemberat']],
    nodes: [n('A', 80, 200), n('B', 230, 90), n('C', 230, 310), n('D', 430, 90), n('E', 430, 310)],
    table: [['A', 'B', 4], ['A', 'C', 7], ['B', 'C', 3], ['B', 'D', 6], ['C', 'E', 5]],
    weights: [3, 4, 5, 6, 7],
    type: {
      q: ['The roads can be used both ways. What kind of graph did you draw?', 'Jalan ini boleh digunakan dari dua arah. Apakah jenis graf yang anda lukis?'],
      // [key, text, directed?, weighted?] — the right one is found from the data: roads have no direction, each has a distance
      opts: [['a', ['Undirected and weighted', 'Tak terarah dan berpemberat'], false, true],
        ['b', ['Directed and weighted', 'Terarah dan berpemberat'], true, true],
        ['c', ['Undirected and unweighted', 'Tak terarah dan tak berpemberat'], false, false]],
      why: ['the roads have no direction, and each one has a distance.', 'Jalan itu tidak mempunyai arah, dan setiap jalan mempunyai jarak.']
    }
  };

  const PLACES = { Z: ['Exchange', 'Pusat Telco'], A: ['Kg. Batu', 'Kg. Batu'], B: ['Kg. Paya', 'Kg. Paya'], C: ['Kg. Durian', 'Kg. Durian'], D: ['Kg. Sungai', 'Kg. Sungai'] };
  const place = id => tt(PLACES[id]);

  const SUB_LEVEL = {
    slv: 'sub', title: ['Part of the map', 'Sebahagian peta'], target: 90,
    story: ['Your team will build the network in parts. A <b class="ink">subgraph</b> uses only places and cable routes that are already on the map, and every route keeps the places at both ends.',
      'Pasukan anda akan membina rangkaian secara berperingkat. <b class="ink">Subgraf</b> hanya menggunakan tempat dan laluan kabel yang sudah ada pada peta, dan setiap laluan mengekalkan tempat di kedua-dua hujungnya.'],
    terms: [['subgraph', 'subgraf']],
    g: {
      nodes: [n('Z', 90, 200), n('A', 250, 80), n('B', 250, 320), n('C', 430, 90), n('D', 430, 310)],
      edges: [['Z', 'A'], ['Z', 'B'], ['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D']].map(p => ({ a: p[0], b: p[1] }))
    },
    plans: [['a', [['Z', 'A'], ['A', 'C']]], ['b', [['Z', 'A'], ['A', 'D']]], ['c', [['A', 'B'], ['B', 'C']]]],
    keep: ['Z', 'A', 'B'],      // step 2: the subgraph on these places, with every route between them
    drop: 'B'                   // step 3: this place is removed
  };

  /* ---------- the answers, from the data ---------- */
  function answers() {
    const D = DRAW_LEVEL, S = SUB_LEVEL, g = S.g;
    const onMap = new Set(g.edges.map(e => key(e.a, e.b)));
    return {
      roads: new Map(D.table.map(r => [key(r[0], r[1]), r[2]])),
      type: D.type.opts.filter(o => o[2] === false && o[3] === true).map(o => o[0]),
      plans: S.plans.filter(p => p[1].every(e => onMap.has(key(e[0], e[1])))).map(p => p[0]),
      keep: new Set(g.edges.map((e, i) => i).filter(i => S.keep.includes(g.edges[i].a) && S.keep.includes(g.edges[i].b))),
      drop: new Set(g.edges.map((e, i) => i).filter(i => g.edges[i].a === S.drop || g.edges[i].b === S.drop))
    };
  }

  /** Self-check of the level data: one right answer per step, every table row usable. */
  function check() {
    const out = [], a = answers(), D = DRAW_LEVEL, S = SUB_LEVEL, ids = new Set(D.nodes.map(v => v.id));
    if (a.roads.size !== D.table.length) out.push('draw: a road is listed twice');
    D.table.forEach(r => {
      if (!ids.has(r[0]) || !ids.has(r[1]) || r[0] === r[1]) out.push('draw: bad road ' + r[0] + r[1]);
      if (!D.weights.includes(r[2])) out.push('draw: no button for ' + r[2] + ' km');
    });
    if (a.type.length !== 1) out.push('draw: the graph-type question needs exactly one right choice');
    if (a.plans.length !== 1) out.push('sub: exactly one plan must be a subgraph');
    if (!a.keep.size || a.keep.size === S.g.edges.length) out.push('sub: step 2 has no real choice');
    if (!a.drop.size || a.drop.size === S.g.edges.length) out.push('sub: step 3 has no real choice');
    if (!S.keep.every(v => S.g.nodes.some(x => x.id === v)) || !S.g.nodes.some(x => x.id === S.drop)) out.push('sub: unknown place');
    return out;
  }

  /* ============================================================
     Play
     ============================================================ */
  let c = null;

  function start(w, i, levels) {
    const L = levels[i];
    c = { w, i, L, k: 0, hints: 0, learn: 0, wrong: 0, firstTry: true, aid: null, phase: 'play', ans: answers(),
      roads: [], pick: null, sel: null, picked: new Set(), tried: null };
    PLAY.open({ world: w, i, levels, title: L.title, story: L.story, terms: L.terms, target: L.target, onTap, render, fit: true });
    fitTop();
    render();
  }

  /* On a phone these levels sit in one screen (trail.css, [data-fit]): the map takes the room left
     between the question and the buttons, so nothing lies on top of it. This tells the CSS where the screen starts. */
  function fitTop() {
    const el = $('screen-play');
    el.dataset.step = c.phase === 'play' ? step() : '';
    if (c.phase !== 'play') el.dataset.fit = '';
    el.style.setProperty('--slv-top', Math.round(el.getBoundingClientRect().top + (window.scrollY || 0)) + 'px');
  }

  const steps = () => c.L.slv === 'draw' ? ['roads', 'type'] : ['plan', 'keep', 'drop'];
  const step = () => steps()[c.k];

  function logWrong(tag) {
    c.wrong++;
    logAttempt({ world: c.w, level: c.i + 1, correct: false, optimal: false, score_xp: 0, mistake_tag: tag, hints_used: c.hints, learn_used: c.learn, time_s: PLAY.secs() });
    save();
  }
  /* A message under the map. It is kept as [English, Malay], so that a change of language redraws it. */
  const P = (en, bm) => [en, bm];
  function say(m, warn) { c.msg = m ? { m, warn: !!warn } : null; PLAY.say(m ? tt(m) : '', warn); }
  function wrong(tag, msg) { logWrong(tag); say(msg, true); render(); }
  function right(msg) {
    SFX.play('right');
    if (root.LEARNOFFER && LEARNOFFER.cancel) LEARNOFFER.cancel();   // the answer is right: no "want to see how?" card after it
    c.k++; c.aid = null; c.pick = null; c.sel = null; c.picked = new Set(); c.tried = null;
    if (c.k >= steps().length) { c.phase = 'xp'; c.time = PLAY.stopClock(); award(); }
    say(msg);
    render();
  }

  function award() {
    const label = c.L.slv === 'draw' ? T('Network drawn', 'Rangkaian dilukis') : T('Subgraph built', 'Subgraf dibina');
    c.xp = finishLevel(c.w, c.i, PLAY.parts(label, c.firstTry, c.hints, c.learn, c.time, c.L.target), c.time, c.hints, c.learn);
    giveBadges(['first_connection']);
  }

  /* ---------- drawing ---------- */
  function render() {
    if (!c) return;
    const draw = c.L.slv === 'draw', s = step(), play = c.phase === 'play';
    fitTop();
    if (draw) {
      PLAY.draw({ nodes: c.L.nodes, edges: c.roads.map(r => ({ a: r.a, b: r.b })) }, {
        name: postName,
        edgeCls: i => c.sel === i && s === 'roads' ? 'hl' : '',
        label: i => c.roads[i].w ? c.roads[i].w + ' km' : '?',
        nodeCls: id => c.pick === id ? 'picked' : '',
        tag: id => id
      });
      $('p-trail').innerHTML = '';
      $('p-total').innerHTML = c.roads.length + '<small> ' + T(c.roads.length === 1 ? 'road' : 'roads', 'jalan') + '</small>';
    } else {
      const g = c.L.g, gone = s === 'drop' ? c.L.drop : null;
      PLAY.draw(g, {
        name: place,
        edgeCls: i => c.picked.has(i) ? 'on' : '',
        nodeCls: id => (id === gone ? 'slv-out' : '') + (c.pick === id ? ' picked' : '') + (s === 'keep' && c.L.keep.includes(id) ? ' visited' : ''),
        tag: id => id === gone ? '✕' : id === 'Z' ? '📡' : ''
      });
      $('p-trail').innerHTML = '';
      $('p-total').innerHTML = s === 'plan' || !play ? '' : c.picked.size + '<small> ' + T(c.picked.size === 1 ? 'route' : 'routes', 'laluan') + '</small>';
    }
    const list = [];
    if (s === 'roads') list.push({ id: 'slv-clear', label: T('Clear all', 'Kosongkan'), on: () => { c.roads = []; c.pick = null; c.sel = null; say(''); render(); }, disabled: !play || !c.roads.length });
    if (s === 'keep' || s === 'drop') list.push({ id: 'slv-clear', label: T('Clear all', 'Kosongkan'), on: () => { c.picked = new Set(); say(''); render(); }, disabled: !play || !c.picked.size });
    list.push({ id: 'slv-hint', label: T('Hint', 'Petunjuk'), on: hint, disabled: !play });
    list.push({ id: c.w === 4 ? 'w4-learn' : 'slv-learn', label: T('Learn', 'Belajar'), on: learn, disabled: !play });
    if (s === 'roads' || s === 'keep' || s === 'drop') {
      list.push(null);
      list.push({ id: 'slv-check', label: T('Check', 'Semak'), on: submit, disabled: !play || (s === 'roads' ? !c.roads.length : !c.picked.size), primary: true });
    }
    PLAY.controls(list);
    renderAsk(); renderAid();
    if (c.msg) $('p-say').textContent = tt(c.msg.m);       // same message, in the language now chosen
    if (c.phase === 'xp') PLAY.xp(doneHead(), c.w, c.i, c.xp); else $('p-panel').innerHTML = '';
  }

  const count = () => '<div class="kicker" style="margin-bottom:4px;">' + T('Question ', 'Soalan ') + (c.k + 1) + T(' of ', ' daripada ') + steps().length + '</div>';
  const optBtn = (k, html, cls) => '<button class="opt' + (c.tried === k ? ' wrong' : '') + (cls || '') + '" data-slv="' + k + '">' + html + '</button>';

  function renderAsk() {
    const el = $('p-ask'), s = step();
    if (c.phase !== 'play') { el.innerHTML = ''; return; }
    let html = '';
    if (s === 'roads') {
      const r = c.sel != null ? c.roads[c.sel] : null;
      html = '<div class="note ask slv-ask">' + count() +
        '<p>' + T('Tap two posts to draw a road, then choose its distance below the map. Draw every road in the list.', 'Ketik dua pos untuk melukis jalan, kemudian pilih jaraknya di bawah peta. Lukis setiap jalan dalam senarai.') + '</p>' +
        '<table class="slv-table"><tr><th scope="row">' + T('Road', 'Jalan') + '</th>' + c.L.table.map(x => '<td>' + x[0] + '–' + x[1] + '</td>').join('') + '</tr>' +
        '<tr><th scope="row">' + T('Distance', 'Jarak') + '</th>' + c.L.table.map(x => '<td>' + x[2] + ' km</td>').join('') + '</tr></table>' +
        '</div>';
      // the distance buttons sit in the dock under the map, so the road stays in view while choosing
      $('p-trail').innerHTML = r ? '<div class="slv-pick" role="group" aria-label="' + T('Distance', 'Jarak') + '"><b><span class="slv-word">' + T('Road ', 'Jalan ') + '</span>' + r.a + '–' + r.b + '</b>' +
        '<button class="btn ghost sm" id="slv-remove" aria-label="' + T('Remove road', 'Buang jalan') + '" title="' + T('Remove road', 'Buang jalan') + '"><span class="slv-x" aria-hidden="true">✕</span><span class="slv-word">' + T('Remove road', 'Buang jalan') + '</span></button><span class="slv-kms">' +
        c.L.weights.map(w => '<button class="btn ghost sm' + (r.w === w ? ' slv-on' : '') + '" data-km="' + w + '"' + (r.w === w ? ' aria-pressed="true"' : '') + '>' + w + ' km</button>').join('') + '</span></div>' : '';
    } else if (s === 'type') {
      const q = c.L.type;
      html = '<div class="note ask slv-ask">' + count() + '<p>' + tt(q.q) + '</p><div class="opts">' + q.opts.map(o => optBtn(o[0], tt(o[1]))).join('') + '</div></div>';
    } else if (s === 'plan') {
      html = '<div class="note ask slv-ask">' + count() + '<p>' + T('Which plan is a <b>subgraph</b> of the map?', 'Pelan yang manakah merupakan <b>subgraf</b> bagi peta ini?') + '</p>' +
        '<div class="opts slv-plans">' + c.L.plans.map((p, j) => optBtn(p[0], planSvg(p[1]) + '<span><b>' + T('Plan ', 'Pelan ') + (j + 1) + '</b><br>' +
          p[1].map(e => place(e[0]) + ' – ' + place(e[1])).join('<br>') + '</span>')).join('') + '</div></div>';
    } else if (s === 'keep') {
      html = '<div class="note ask slv-ask">' + count() + '<p>' + T('Build the subgraph with the ' + c.L.keep.map(place).join(', ').replace(/, ([^,]*)$/, ' and $1') + ', and every route between them. Tap the routes, then Check.',
        'Bina subgraf yang mempunyai ' + c.L.keep.map(place).join(', ').replace(/, ([^,]*)$/, ' dan $1') + ', serta setiap laluan antara tempat itu. Ketik laluan, kemudian tekan Semak.') + '</p></div>';
    } else {
      html = '<div class="note ask slv-ask">' + count() + '<p>' + T(place(c.L.drop) + ' is removed from the map. Tap every route that must go too, then Check.',
        place(c.L.drop) + ' dibuang daripada peta. Ketik setiap laluan yang mesti dibuang juga, kemudian tekan Semak.') + '</p></div>';
    }
    el.innerHTML = html;
    el.querySelectorAll('[data-slv]').forEach(b => b.addEventListener('click', () => choose(b.dataset.slv)));
    $('p-trail').querySelectorAll('[data-km]').forEach(b => b.addEventListener('click', () => { if (c.sel != null && c.roads[c.sel]) { c.roads[c.sel].w = +b.dataset.km; SFX.play('step', 1); say(''); render(); } }));
    const rm = $('slv-remove');
    if (rm) rm.addEventListener('click', () => { c.roads.splice(c.sel, 1); c.sel = null; say(''); render(); });
  }

  /** A small drawing of a plan: its places where they sit on the map, and its routes. */
  function planSvg(edges) {
    const g = SUB_LEVEL.g, used = new Set([].concat.apply([], edges));
    const p = id => { const v = g.nodes.find(x => x.id === id); return { x: 12 + (v.x - 90) * 0.2, y: 8 + (v.y - 80) * 0.2 }; };
    return '<svg class="slv-mini" viewBox="0 0 92 64" aria-hidden="true">' +
      edges.map(e => { const A = p(e[0]), B = p(e[1]); return '<line x1="' + A.x + '" y1="' + A.y + '" x2="' + B.x + '" y2="' + B.y + '"/>'; }).join('') +
      g.nodes.filter(v => used.has(v.id)).map(v => { const q = p(v.id); return '<circle cx="' + q.x + '" cy="' + q.y + '" r="5"/>'; }).join('') + '</svg>';
  }

  /* ---------- taps ---------- */
  function onTap(t) {
    if (c.phase !== 'play') return;
    const s = step();
    if (s === 'type' || s === 'plan') return say(P('Choose your answer above the map.', 'Pilih jawapan anda di atas peta.'));
    if (s === 'roads') {
      if (t.edge != null) { c.sel = c.sel === t.edge ? null : t.edge; c.pick = null; say(''); return render(); }
      if (!c.pick) { c.pick = t.node; c.sel = null; say(P('Now tap the post at the other end of the road.', 'Sekarang ketik pos di hujung jalan yang satu lagi.')); return render(); }
      if (c.pick === t.node) { c.pick = null; say(''); return render(); }
      const k = key(c.pick, t.node); c.pick = null;
      let i = c.roads.findIndex(r => key(r.a, r.b) === k);
      if (i < 0) { const ends = k.split('|'); c.roads.push({ a: ends[0], b: ends[1], w: 0 }); i = c.roads.length - 1; SFX.play('step', c.roads.length); }
      c.sel = i;
      say('');
      return render();
    }
    // keep / drop: routes are switched on and off; two places tapped in turn pick the route between them
    let i = t.edge;
    if (i == null) {
      if (!c.pick) { c.pick = t.node; say(P('Now tap the place at the other end of the route.', 'Sekarang ketik tempat di hujung laluan yang satu lagi.')); return render(); }
      if (c.pick === t.node) { c.pick = null; say(''); return render(); }
      const from = c.pick; c.pick = null;
      i = c.L.g.edges.findIndex(e => key(e.a, e.b) === key(from, t.node));
      if (i < 0) { PLAY.shake('p-n' + t.node); render(); return say(P('There’s no cable route between ' + place(from) + ' and ' + place(t.node) + '.', 'Tiada laluan kabel antara ' + place(from) + ' dan ' + place(t.node) + '.'), true); }
    }
    if (c.picked.has(i)) c.picked.delete(i); else { c.picked.add(i); SFX.play('step', c.picked.size); }
    say('');
    render();
  }

  function choose(k) {
    if (c.phase !== 'play') return;
    const s = step();
    if (s === 'type') {
      if (c.ans.type.includes(k)) return right(P('Right — ' + c.L.type.why[0], 'Betul. ' + c.L.type.why[1]));
      c.firstTry = false; c.tried = k;
      const o = c.L.type.opts.find(x => x[0] === k);
      return wrong('graph_type_wrong', o[2] ? P('Look at the roads again: can a lorry use them in one direction only?', 'Lihat jalan itu sekali lagi: adakah lori hanya boleh melaluinya dalam satu arah?')
        : P('Look at each road again: does it carry a number?', 'Lihat setiap jalan sekali lagi: adakah ia mempunyai nombor?'));
    }
    if (s === 'plan') {
      if (c.ans.plans.includes(k)) return right(P('Right — every route in that plan is already on the map.', 'Betul. Setiap laluan dalam pelan itu sudah ada pada peta.'));
      c.firstTry = false; c.tried = k;
      return wrong('edge_not_in_graph', P('One route in that plan is not on the map. A subgraph can only use routes the map already has.', 'Satu laluan dalam pelan itu tiada pada peta. Subgraf hanya boleh menggunakan laluan yang sudah ada pada peta.'));
    }
  }

  function submit() {
    if (c.phase !== 'play') return;
    const s = step();
    if (s === 'roads') {
      const want = c.ans.roads, have = new Map(c.roads.map(r => [key(r.a, r.b), r.w]));
      if ([...have.keys()].some(k => !want.has(k))) return wrong('network_extra_edge', P('Your map has a road that is not in the list. Every road you draw needs its own row.', 'Peta anda mempunyai jalan yang tiada dalam senarai. Setiap jalan yang dilukis mesti ada barisnya sendiri.'));
      if ([...want.keys()].some(k => !have.has(k))) return wrong('network_missing_edge', P('A road from the list is still missing on your map. Count the rows, then count your roads.', 'Satu jalan daripada senarai masih belum ada pada peta anda. Kira baris, kemudian kira jalan anda.'));
      if ([...want].some(p => have.get(p[0]) !== p[1])) return wrong('network_wrong_weight', P('The roads are right, but a distance does not match the list. Check each number.', 'Semua jalan betul, tetapi ada jarak yang tidak sepadan dengan senarai. Semak setiap nombor.'));
      return right(P('The network matches the list: 5 vertices, 5 edges, each with its weight.', 'Rangkaian itu sepadan dengan senarai: 5 bucu, 5 tepi, setiap satu dengan pemberatnya.'));
    }
    const g = c.L.g;
    if (s === 'keep') {
      if (same(c.picked, c.ans.keep)) return right(P('Right — those places and every route between them make a subgraph.', 'Betul. Tempat itu dan setiap laluan antaranya membentuk subgraf.'));
      const outside = [...c.picked].some(i => !c.ans.keep.has(i));
      return wrong('subgraph_wrong_edges', outside ? P('One of your routes reaches a place that is not in this subgraph.', 'Satu daripada laluan anda sampai ke tempat yang tiada dalam subgraf ini.')
        : P('A route between those places is still missing.', 'Satu laluan antara tempat itu masih belum dipilih.'));
    }
    if (same(c.picked, c.ans.drop)) return right(P('Right — a route cannot stay when a place at one of its ends is gone.', 'Betul. Laluan tidak boleh kekal apabila tempat di salah satu hujungnya sudah tiada.'));
    const stray = [...c.picked].some(i => !c.ans.drop.has(i));
    return wrong(stray ? 'edge_removed_wrongly' : 'edge_without_vertex', stray ? P('One route you tapped does not touch ' + place(c.L.drop) + ', so it can stay.', 'Satu laluan yang anda ketik tidak menyentuh ' + place(c.L.drop) + ', jadi laluan itu boleh kekal.')
      : P('A route that touches ' + place(c.L.drop) + ' is still on the map. It has lost the place at one end.', 'Satu laluan yang menyentuh ' + place(c.L.drop) + ' masih ada pada peta. Laluan itu sudah kehilangan tempat di satu hujungnya.'));
  }

  /* ---------- hint & learn ---------- */
  const showAid = () => { const a = $('p-aid'); if (a && a.scrollIntoView) a.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  function hint() { c.hints = 1; c.aid = 'hint'; render(); showAid(); }
  function learn() { c.learn = 1; c.aid = 'learn'; render(); showAid(); }

  function renderAid() {
    if (c.phase !== 'play' || !c.aid) { $('p-aid').innerHTML = ''; return; }
    const s = step();
    if (c.aid === 'hint') {
      const txt = s === 'roads' ? T('Read the list one column at a time: the two letters are the posts to join, and the number is the distance. The list has ' + c.L.table.length + ' roads; your map has ' + c.roads.length + '.',
        'Baca senarai itu satu lajur demi satu lajur: dua huruf itu ialah pos yang perlu disambung, dan nombor itu ialah jaraknya. Senarai itu mempunyai ' + c.L.table.length + ' jalan; peta anda mempunyai ' + c.roads.length + '.')
        : s === 'type' ? T('Ask two things. Do the roads have arrows? Does each road have a number?', 'Tanya dua perkara. Adakah jalan itu mempunyai anak panah? Adakah setiap jalan mempunyai nombor?')
          : s === 'plan' ? T('Check each route of a plan against the map: are those two places joined directly on the map?', 'Semak setiap laluan dalam pelan dengan peta: adakah dua tempat itu disambung terus pada peta?')
            : s === 'keep' ? T('The three places are shaded. Take each pair of them in turn: is there a route between that pair on the map?', 'Tiga tempat itu dilorekkan. Ambil setiap pasangan tempat secara bergilir: adakah laluan antara pasangan itu pada peta?')
              : T('Look only at ' + place(c.L.drop) + ' (marked ✕). Follow each route that touches it.', 'Lihat ' + place(c.L.drop) + ' sahaja (bertanda ✕). Ikut setiap laluan yang menyentuhnya.');
      $('p-aid').innerHTML = '<div class="note warn"><h3>' + T('Hint', 'Petunjuk') + ' <span class="pill part">' + T('no-hint bonus lost', 'bonus tanpa petunjuk hilang') + '</span></h3><p>' + txt + '</p></div>';
      return;
    }
    const body = c.L.slv === 'draw'
      ? T('A <b class="ink">network</b> is a graph drawn from information, with at least one pair of its vertices joined by an edge. Take one road from the list, for example ' + c.L.table[0][0] + '–' + c.L.table[0][1] + ', ' + c.L.table[0][2] + ' km: tap Post ' + c.L.table[0][0] + ', tap Post ' + c.L.table[0][1] + ', then choose ' + c.L.table[0][2] + ' km. The road is an edge and ' + c.L.table[0][2] + ' is its weight. Do the same for every road in the list, and draw no others.',
        '<b class="ink">Rangkaian</b> ialah graf yang dilukis daripada maklumat, dengan sekurang-kurangnya sepasang bucunya disambungkan oleh tepi. Ambil satu jalan daripada senarai, contohnya ' + c.L.table[0][0] + '–' + c.L.table[0][1] + ', ' + c.L.table[0][2] + ' km: ketik Pos ' + c.L.table[0][0] + ', ketik Pos ' + c.L.table[0][1] + ', kemudian pilih ' + c.L.table[0][2] + ' km. Jalan itu ialah tepi dan ' + c.L.table[0][2] + ' ialah pemberatnya. Buat perkara yang sama bagi setiap jalan dalam senarai, dan jangan lukis jalan lain.')
      : T('A <b class="ink">subgraph</b> is part of a graph: some or all of its vertices and edges. Every edge of a subgraph must already be in the graph, and the vertices at both its ends must be in the subgraph too.',
        '<b class="ink">Subgraf</b> ialah sebahagian daripada graf, iaitu sebahagian atau semua bucu dan tepinya. Setiap tepi subgraf mesti sudah ada dalam graf, dan bucu di kedua-dua hujungnya mesti ada dalam subgraf itu juga.');
    $('p-aid').innerHTML = '<div class="note"><h3>' + (c.L.slv === 'draw' ? T('Learn: from a list to a network', 'Belajar: daripada senarai kepada rangkaian') : T('Learn: subgraph', 'Belajar: subgraf')) +
      ' <span class="pill alert">−10 XP</span></h3><p>' + body + '</p></div>';
  }

  function doneHead() {
    return '<div class="note ok"><h3>' + (c.L.slv === 'draw' ? T('The road map is drawn!', 'Peta jalan sudah dilukis!') : T('The plan is ready!', 'Pelan sudah siap!')) + '</h3></div>';
  }

  const api = { DRAW_LEVEL, SUB_LEVEL, start, answers, check };
  root.SLV = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
