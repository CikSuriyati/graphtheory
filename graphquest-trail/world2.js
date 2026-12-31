/**
 * GRAPH QUEST — World 2, Graph Detective (degree and types of graph)
 * ------------------------------------------------------------------
 * Case #007: The Missing Trophy. Places in a school are vertices,
 * corridors are edges, and every clue is about degree.
 *
 * Loaded before the main script. Nothing here runs at load time except
 * defining window.W2, so it can use the shell's helpers (T, tt, st, save,
 * show, $, toast, logAttempt, finishLevel, …) whenever it is called.
 *
 * Graphs here are { nodes:[{id,x,y}], edges:[{a,b}] }; a loop has a === b
 * and two edges with the same ends are multiple edges. Every clue in the
 * fixed levels is checked by checkLevels() — one answer each.
 */
(function (root) {
  'use strict';

  const PLACES = {
    G: ['Gate', 'Pagar'], O: ['Office', 'Pejabat'], C: ['Canteen', 'Kantin'], L: ['Library', 'Perpustakaan'],
    H: ['Hall', 'Dewan'], F: ['Field', 'Padang'], S: ['Surau', 'Surau'], M: ['Science Lab', 'Makmal Sains'],
    K: ['Co-op', 'Koperasi'], B: ['Staffroom', 'Bilik Guru'], W: ['Workshop', 'Bengkel'], A: ['Art Room', 'Bilik Seni']
  };
  const nm = id => tt(PLACES[id]);
  const p = (id, x, y) => ({ id, x, y });
  const e = (a, b) => ({ a, b });

  /* ============================================================
     Graph helpers
     ============================================================ */
  function degree(g, v) {
    return g.edges.reduce((d, ed) => d + (ed.a === v ? 1 : 0) + (ed.b === v ? 1 : 0), 0);
  }
  function adjacent(g, v, u) {
    return v !== u && g.edges.some(ed => (ed.a === v && ed.b === u) || (ed.a === u && ed.b === v));
  }
  const hasLoop = (g, v) => g.edges.some(ed => ed.a === v && ed.b === v);
  const pairKey = ed => [ed.a, ed.b].sort().join('|');
  function isMulti(g, i) {
    const k = pairKey(g.edges[i]);
    return g.edges[i].a !== g.edges[i].b && g.edges.filter(ed => pairKey(ed) === k).length > 1;
  }
  const inMultiPair = (g, v) => g.edges.some((ed, i) => (ed.a === v || ed.b === v) && isMulti(g, i));
  const degSum = g => g.nodes.reduce((s, v) => s + degree(g, v.id), 0);

  function clueHolds(g, v, c) {
    if (c.k === 'deg') return degree(g, v) === c.d;
    if (c.k === 'adj') return adjacent(g, v, c.u);
    return v !== c.u && !adjacent(g, v, c.u);
  }
  const fits = (g, clues) => g.nodes.map(v => v.id).filter(v => clues.every(c => clueHolds(g, v, c)));

  /* ============================================================
     Content — five levels. L5 is generated fresh every time.
     ============================================================ */
  const LEVELS = [
    {
      title: ['Count the corridors', 'Kira koridor'], target: 60, terms: 'basic',
      story: ['<b class="ink">Case #007: The Missing Trophy.</b> The school hockey trophy disappeared overnight. Learn the map first: each place is a <b class="ink">vertex</b>, each corridor is an <b class="ink">edge</b>, and the <b class="ink">degree</b> of a place is the number of corridors that touch it.',
        '<b class="ink">Kes #007: Trofi Yang Hilang.</b> Trofi hoki sekolah hilang pada waktu malam. Kenali peta ini dahulu. Setiap tempat ialah <b class="ink">bucu</b>, setiap koridor ialah <b class="ink">tepi</b>, dan <b class="ink">darjah</b> sesuatu tempat ialah bilangan koridor yang menyentuh tempat itu.'],
      g: {
        nodes: [p('G', 90, 200), p('O', 250, 90), p('C', 250, 310), p('L', 430, 90), p('H', 430, 310)],
        edges: [e('G', 'O'), e('G', 'C'), e('O', 'C'), e('O', 'L'), e('C', 'H'), e('L', 'H')]
      },
      // Pilot (3 Oct 2026): 166 miscounts here, so the first count is guided.
      // Pilot (3 Oct 2026): 166 miscounts here, so a worked example comes first
      // (study build, 18 Nov 2026), then the first count is guided.
      steps: [{ t: 'example' }, { t: 'trace', v: 'O' }, { t: 'count', v: 'G' }, { t: 'count', v: 'C' }],
      qc: {
        q: ['If a new corridor is built between the Canteen and the Library, the Canteen\'s degree becomes…', 'Jika koridor baharu dibina antara Kantin dan Perpustakaan, darjah Kantin menjadi…'],
        opts: [['a', '4'], ['b', '5'], ['c', '3']], answer: 'a',
        why: ['A new corridor adds 1 to each end: the Canteen goes from 3 to 4, and the Library from 2 to 3.', 'Koridor baharu menambah 1 pada setiap hujungnya. Darjah Kantin bertambah daripada 3 menjadi 4, dan darjah Perpustakaan bertambah daripada 2 menjadi 3.']
      }
    },
    {
      title: ['Follow the suspect', 'Jejak suspek'], target: 60,
      story: ['The CCTV shows three places the suspect went to. Each place is described only by its <b class="ink">degree</b>: the number of corridors that touch it. Find each place on the map.',
        'Rakaman CCTV menunjukkan tiga tempat yang dikunjungi suspek. Setiap tempat hanya diterangkan melalui <b class="ink">darjah</b>nya, iaitu bilangan koridor yang menyentuhnya. Cari setiap tempat itu pada peta.'],
      g: {
        nodes: [p('G', 80, 220), p('O', 230, 100), p('C', 230, 320), p('L', 410, 90), p('H', 420, 300), p('F', 570, 300)],
        edges: [e('F', 'H'), e('G', 'O'), e('G', 'C'), e('O', 'C'), e('O', 'L'), e('O', 'H'), e('L', 'H')]
      },
      steps: [{ t: 'find', d: 4, lead: 0 }, { t: 'find', d: 1, lead: 1 }, { t: 'find', d: 3, lead: 2 }],
      qc: {
        q: ['The Field has degree 1. What does that tell you?', 'Padang mempunyai darjah 1. Apakah maksudnya?'],
        opts: [['a', ['Only one corridor leads there — a dead end', 'Hanya satu koridor menuju ke situ, jadi ia jalan mati.']],
          ['b', ['It is the busiest place', 'Ia ialah tempat yang paling sibuk.']],
          ['c', ['It is not connected to anything', 'Ia tidak bersambung dengan mana-mana tempat.']]], answer: 'a',
        why: ['Degree 1 means exactly one edge touches it. Degree 0 would mean nothing reaches it at all.', 'Darjah 1 bermaksud tepat satu tepi menyentuh tempat itu. Darjah 0 pula bermaksud tiada tepi yang sampai ke situ.']
      }
    },
    {
      title: ['Loops and twin corridors', 'Gelung dan koridor berkembar'], target: 90, terms: 'types', intro: true,
      story: ['Near the Field the map looks strange. A running track leaves the Field and comes straight back to it: a <b class="ink">loop</b>. And two separate corridors join the Canteen and the Hall: <b class="ink">multiple edges</b>.',
        'Berhampiran Padang, peta ini kelihatan pelik. Trek larian keluar dari Padang dan terus kembali ke Padang. Ini ialah <b class="ink">gelung</b>. Dua koridor berasingan pula menghubungkan Kantin dan Dewan. Ini ialah <b class="ink">berbilang tepi</b>.'],
      g: {
        nodes: [p('O', 90, 110), p('S', 90, 310), p('L', 260, 300), p('C', 280, 90), p('H', 440, 200), p('F', 580, 210)],
        edges: [e('O', 'C'), e('O', 'L'), e('O', 'S'), e('S', 'L'), e('L', 'H'), e('C', 'H'), e('C', 'H'), e('H', 'F'), e('F', 'F')]
      },
      steps: [{ t: 'loop' }, { t: 'multi' }, { t: 'count', v: 'F' }, { t: 'count', v: 'H' }],
      qc: {
        q: ['Is this map a simple graph?', 'Adakah peta ini graf mudah?'],
        opts: [['a', ['No — it has a loop and a pair of multiple edges', 'Tidak, kerana ia mempunyai gelung dan berbilang tepi.']],
          ['b', ['Yes — every place can be reached', 'Ya, kerana setiap tempat boleh dicapai.']],
          ['c', ['Yes — no place has degree 0', 'Ya, kerana tiada tempat yang berdarjah 0.']]], answer: 'a',
        why: ['A simple graph has no loops and no multiple edges. Whether every place can be reached is a different idea.', 'Graf mudah tidak mempunyai gelung dan tidak mempunyai berbilang tepi. Sama ada setiap tempat boleh dicapai ialah idea yang berbeza.']
      }
    },
    {
      title: ['Three witnesses', 'Tiga saksi'], target: 90,
      story: ['Three witnesses each saw one thing. Only one place fits all three clues, and that is where the trophy is hidden. Check each place against every clue.',
        'Tiga orang saksi masing-masing nampak satu perkara. Hanya satu tempat yang memenuhi ketiga-tiga petunjuk, dan di situlah trofi itu disembunyikan. Semak setiap tempat dengan setiap petunjuk.'],
      g: {
        nodes: [p('G', 70, 200), p('O', 200, 90), p('C', 200, 310), p('L', 350, 70), p('M', 360, 200), p('H', 350, 330), p('F', 520, 300), p('S', 520, 110)],
        edges: [e('G', 'O'), e('G', 'C'), e('O', 'L'), e('O', 'M'), e('C', 'M'), e('C', 'H'), e('L', 'S'), e('M', 'S'), e('M', 'H'), e('H', 'F'), e('S', 'F')]
      },
      steps: [{ t: 'clues', clues: [{ k: 'deg', d: 2 }, { k: 'adj', u: 'S' }, { k: 'nadj', u: 'L' }], ans: 'F' }]
    },
    {
      title: ['Timed case', 'Kes berpemasa'], target: 120, random: true,
      story: ['A new school map every time, with the same steps: count, find, then use every clue. Work fast: the bonus clock is ticking.',
        'Peta sekolah baharu setiap kali bermain, dengan langkah yang sama: kira, cari, kemudian guna setiap petunjuk. Bertindak pantas kerana jam bonus sedang berdetik.']
    }
  ];

  /* Study route, Level 4 (study build, 18 Nov 2026): Sum of degrees. Not in
     normal play (the collector takes levels 1–5 only); study.js puts it in
     place of "Three witnesses" so World 2 goes easy → hard, one idea each:
     degree, find by degree, loops and multiple edges, sum of degrees. */
  const SUM_LEVEL = {
    title: ['Add up the degrees', 'Jumlahkan darjah'], target: 120, terms: 'sum', sumLevel: true,
    story: ['The detective notices a pattern on every map. Add up the <b class="ink">degrees</b> of all the places, count the corridors, and find the rule that links them. Remember: a loop adds 2.',
      'Detektif itu perasan satu pola pada setiap peta. Jumlahkan <b class="ink">darjah</b> semua tempat, kira koridor, dan cari peraturan yang menghubungkan kedua-duanya. Ingat: gelung menambah 2.'],
    g: {
      nodes: [p('G', 90, 200), p('O', 250, 90), p('C', 250, 310), p('L', 440, 90), p('H', 440, 300)],
      edges: [e('G', 'O'), e('G', 'C'), e('O', 'C'), e('O', 'L'), e('C', 'H'), e('L', 'H'), e('H', 'H')]
    },
    steps: [
      { t: 'num', what: 'sum', ans: 14, tag: 'sum_of_degrees_wrong',
        q: ['Tap each place to see its degree. What is the <b>sum of the degrees</b> of all 5 places?', 'Ketik setiap tempat untuk melihat darjahnya. Berapakah <b>hasil tambah darjah</b> kesemua 5 tempat?'] },
      { t: 'num', what: 'edges', ans: 7, tag: 'miscounted_edges',
        q: ['How many <b>corridors</b> (edges) are there? Tap each one to count it. The loop is one corridor.', 'Berapakah bilangan <b>koridor</b> (tepi)? Ketik setiap koridor untuk mengiranya. Gelung ialah satu koridor.'] },
      { t: 'rule', tag: 'sum_rule_wrong',
        q: ['The sum of the degrees is 14 and there are 7 corridors. Which rule fits?', 'Hasil tambah darjah ialah 14 dan terdapat 7 koridor. Peraturan manakah yang sepadan?'],
        opts: [['a', ['Sum of degrees = number of corridors', 'Hasil tambah darjah = bilangan koridor']],
          ['b', ['Sum of degrees = 2 × number of corridors', 'Hasil tambah darjah = 2 × bilangan koridor']],
          ['c', ['Sum of degrees = 2 × number of places', 'Hasil tambah darjah = 2 × bilangan tempat']]], answer: 'b',
        why: ['Each corridor has two ends, and each end adds 1 to a degree — so every corridor adds 2 to the sum.', 'Setiap koridor ada dua hujung, dan setiap hujung menambah 1 kepada darjah. Jadi setiap koridor menambah 2 kepada jumlah.'] },
      { t: 'num', what: 'apply', ans: 16, tag: 'sum_rule_not_applied',
        q: ['Another school map has <b>8 corridors</b>. Without drawing it: what is the sum of the degrees?', 'Peta sekolah lain mempunyai <b>8 koridor</b>. Tanpa melukisnya: berapakah hasil tambah darjahnya?'] }
    ],
    qc: {
      q: ['A new corridor is built between two places. The sum of the degrees goes up by…', 'Satu koridor baharu dibina antara dua tempat. Hasil tambah darjah bertambah sebanyak…'],
      opts: [['a', '1'], ['b', '2'], ['c', '0']], answer: 'b',
      why: ['the new corridor adds 1 to each of its two ends, so the sum goes up by 2.', 'koridor baharu menambah 1 pada setiap hujungnya, jadi jumlah bertambah 2.']
    }
  };

  const LEADS = [
    ['The suspect started at the place with', 'Suspek bermula di tempat yang'],
    ['Then they hid at the place with', 'Kemudian suspek bersembunyi di tempat yang'],
    ['They escaped from the place with', 'Suspek melarikan diri dari tempat yang']
  ];

  /** Every fixed level must have exactly one answer per question. */
  function checkLevels() {
    const problems = [];
    LEVELS.forEach((L, i) => {
      if (!L.g) return;
      if (degSum(L.g) !== 2 * L.g.edges.length) problems.push('L' + (i + 1) + ' degree sum');
      L.steps.forEach(s => {
        if (s.t === 'find' && L.g.nodes.filter(v => degree(L.g, v.id) === s.d).length !== 1) problems.push('L' + (i + 1) + ' find ' + s.d);
        if (s.t === 'clues') {
          const f = fits(L.g, s.clues);
          if (f.length !== 1 || f[0] !== s.ans) problems.push('L' + (i + 1) + ' clues ' + f.join(','));
          s.clues.forEach((_, j) => { if (fits(L.g, s.clues.filter((__, k) => k !== j)).length === 1) problems.push('L' + (i + 1) + ' clue ' + (j + 1) + ' not needed'); });
        }
      });
    });
    return problems;
  }

  /* ---------- random timed case ---------- */
  const POOL = ['G', 'O', 'C', 'L', 'H', 'F', 'S', 'M', 'K', 'B', 'W', 'A'];

  function makeClues(g, R) {
    const ids = shuffled(g.nodes.map(v => v.id), R);
    for (const v of ids) {
      const clues = [{ k: 'deg', d: degree(g, v) }];
      let cand = fits(g, clues);
      if (cand.length < 2) continue;
      for (const u of shuffled(ids, R)) {
        if (!adjacent(g, v, u)) continue;
        const next = cand.filter(x => adjacent(g, x, u));
        if (next.length < cand.length && next.includes(v)) { clues.push({ k: 'adj', u }); cand = next; break; }
      }
      if (cand.length > 1) {
        for (const w of shuffled(ids, R)) {
          if (w === v || adjacent(g, v, w)) continue;
          const next = cand.filter(x => x !== w && !adjacent(g, x, w));
          if (next.length === 1 && next[0] === v) { clues.push({ k: 'nadj', u: w }); cand = next; break; }
        }
      }
      if (cand.length === 1 && clues.length >= 2) return { clues, ans: v };
    }
    return null;
  }

  function randomLevel() {
    for (let tries = 0; tries < 60; tries++) {
      const seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0, R = E.rng(seed);
      const base = E.generate(seed, { n: 7 });
      const keys = shuffled(POOL, R).slice(0, 7), map = {};
      base.nodes.forEach((v, i) => { map[v.id] = keys[i]; });
      const g = {
        nodes: base.nodes.map(v => ({ id: map[v.id], x: v.x, y: v.y })),
        edges: base.edges.map(ed => ({ a: map[ed.a], b: map[ed.b] }))
      };
      const counts = {};
      g.nodes.forEach(v => { const d = degree(g, v.id); counts[d] = (counts[d] || 0) + 1; });
      const unique = Object.keys(counts).filter(d => counts[d] === 1).map(Number);
      if (!unique.length) continue;
      const cl = makeClues(g, R);
      if (!cl) continue;
      const countV = shuffled(g.nodes.map(v => v.id), R).find(v => degree(g, v) >= 2);
      return {
        g, steps: [{ t: 'count', v: countV }, { t: 'find', d: unique[Math.floor(R() * unique.length)], lead: 0 },
          { t: 'clues', clues: cl.clues, ans: cl.ans }]
      };
    }
    throw new Error('Could not build a timed case.');
  }

  /* ============================================================
     Drawing — one SVG builder, used by the case screen and Discover
     ============================================================ */
  let portrait = false;
  const P = v => portrait ? { id: v.id, x: v.y, y: v.x } : v;

  /** A teardrop leaving A in direction (ux, uy) — pointed away from the
   *  place's other corridors so it never sits on top of one. */
  function loopPath(A, ux, uy) {
    const px = -uy, py = ux, pt = (a, b) => (A.x + ux * a + px * b).toFixed(1) + ' ' + (A.y + uy * a + py * b).toFixed(1);
    return 'M ' + pt(17, -9) + ' C ' + pt(82, -48) + ', ' + pt(82, 48) + ', ' + pt(17, 9);
  }
  /** Of 8 directions, the one furthest from the place's corridors that keeps
   *  the loop inside the map and off the name label underneath. */
  function loopDir(g, v, pos) {
    const A = pos(v), W = portrait ? 400 : 640, H = portrait ? 640 : 400;
    const away = [];
    g.edges.forEach(ed => {
      if (ed.a === ed.b) return;
      const o = ed.a === v ? ed.b : ed.b === v ? ed.a : null;
      if (o) { const B = pos(o); away.push(Math.atan2(B.y - A.y, B.x - A.x)); }
    });
    away.push(Math.PI / 2);                       // the label sits straight below
    let best = [0, -1], bestScore = -1;
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, ux = Math.cos(a), uy = Math.sin(a);
      const ax = A.x + ux * 75, ay = A.y + uy * 75;
      if (ax < 12 || ax > W - 12 || ay < 12 || ay > H - 12) continue;
      const score = Math.min(...away.map(b => { const d = Math.abs(a - b) % (2 * Math.PI); return Math.min(d, 2 * Math.PI - d); }));
      if (score > bestScore) { bestScore = score; best = [ux, uy]; }
    }
    return best;
  }

  /* For the name placer (labels.js): every corridor as short straight pieces, curves and loops included. */
  let lastVb = '0 0 640 400';
  function nameLayout(g, pos, shapes) {
    const segs = [], boxes = [], soft = [], S = root.GQLabels.sample;
    shapes.forEach(sh => {
      if (sh.loop) {
        const A = sh.A, ux = sh.u[0], uy = sh.u[1], px = -uy, py = ux, pt = (a, b) => [A.x + ux * a + px * b, A.y + uy * a + py * b];
        const p0 = pt(17, -9), p1 = pt(82, -48), p2 = pt(82, 48), p3 = pt(17, 9);
        segs.push(...S(t => { const m = 1 - t; return [0, 1].map(k => m * m * m * p0[k] + 3 * m * m * t * p1[k] + 3 * m * t * t * p2[k] + t * t * t * p3[k]); }, 14));
      } else if (sh.c) {
        segs.push(...S(t => { const m = 1 - t; return [m * m * sh.A.x + 2 * m * t * sh.c.x + t * t * sh.B.x, m * m * sh.A.y + 2 * m * t * sh.c.y + t * t * sh.B.y]; }, 10));
      } else segs.push([sh.A.x, sh.A.y, sh.B.x, sh.B.y]);
      boxes.push({ x: sh.mid.x - 17, y: sh.mid.y - 12, w: 34, h: 24 });          // where the running count is written
    });
    g.nodes.map(P).forEach(v => {
      soft.push({ x: v.x + 12, y: v.y - 36, w: 36, h: 20, cost: 40 }, { x: v.x - 62, y: v.y - 12, w: 38, h: 24, cost: 40 },   // d= pill, =n pill
        { x: v.x - 80, y: v.y - 36, w: 70, h: 20, cost: 15 }, { x: v.x - 46, y: v.y + 46, w: 92, h: 22, cost: 10 });          // clue tag, ✗ clue
    });
    return root.GQLabels.layout({ portrait, nodes: g.nodes.map(P).map(v => ({ id: v.id, x: v.x, y: v.y, text: nm(v.id) })), segs, boxes, soft, reserve: { l: 64, r: 50, t: 40, b: 70 } });
  }

  function svgFor(g, o) {
    o = o || {};
    const pos = id => P(g.nodes.find(v => v.id === id));
    const shapes = [];
    const total = {}, idx = [];
    g.edges.forEach((ed, i) => { const k = pairKey(ed); total[k] = (total[k] || 0) + 1; idx[i] = total[k]; });
    let roads = '', towns = '', pills = '', marks = '';

    g.edges.forEach((ed, i) => {
      const A = pos(ed.a), B = pos(ed.b);
      let d, mid;
      if (ed.a === ed.b) { const u = loopDir(g, ed.a, pos); d = loopPath(A, u[0], u[1]); mid = { x: A.x + u[0] * 62, y: A.y + u[1] * 62 }; shapes[i] = { loop: true, A, u, mid }; }
      else if (total[pairKey(ed)] === 1) { d = 'M ' + A.x + ' ' + A.y + ' L ' + B.x + ' ' + B.y; mid = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }; shapes[i] = { A, B, mid }; }
      else {
        const off = (idx[i] - (total[pairKey(ed)] + 1) / 2) * 60;
        const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy);
        const cx = (A.x + B.x) / 2 - dy / len * off, cy = (A.y + B.y) / 2 + dx / len * off;
        d = 'M ' + A.x + ' ' + A.y + ' Q ' + cx + ' ' + cy + ' ' + B.x + ' ' + B.y;
        mid = { x: (A.x + 2 * cx + B.x) / 4, y: (A.y + 2 * cy + B.y) / 4 };
        shapes[i] = { A, B, c: { x: cx, y: cy }, mid };
      }
      // the running count on a corridor as it is counted (World 2 rebuild)
      if (o.tally && o.tally.has(i)) {
        const lab = o.tally.get(i), w = lab.length > 2 ? 34 : 24;
        marks += '<g class="tally-mark"><rect x="' + (mid.x - w / 2) + '" y="' + (mid.y - 12) + '" width="' + w + '" height="24" rx="12"/>' +
          '<text x="' + mid.x + '" y="' + (mid.y + 5) + '" text-anchor="middle">' + lab + '</text></g>';
      }
      const cls = (o.hl && o.hl.has(i) ? ' hl' : '') + (o.found && o.found.has(i) ? ' found' : '');
      roads += '<g class="edge' + cls + '" data-edge="' + i + '" id="c-e' + i + '"><path class="hit" d="' + d + '"/><path class="road" d="' + d + '"/></g>';
    });

    const lay = nameLayout(g, pos, shapes), fx0 = lay.frame[0], fx1 = lay.frame[0] + lay.frame[2];
    lastVb = lay.vb;
    g.nodes.map(P).forEach(v => {
      const cls = (o.dim && o.dim.has(v.id) ? ' dim' : '') + (o.done && o.done.has(v.id) ? ' found' : '') + (o.ask === v.id ? ' ask' : '');
      towns += '<g class="town' + cls + '" data-node="' + v.id + '" id="c-n' + v.id + '" tabindex="0" role="button" aria-label="' + nm(v.id) + '">' +
        (o.ask === v.id ? '<circle class="ring" cx="' + v.x + '" cy="' + v.y + '" r="20"/>' : '') +
        '<circle cx="' + v.x + '" cy="' + v.y + '" r="34" fill="transparent"/>' +
        '<circle class="shadow" cx="' + v.x + '" cy="' + (v.y + 3) + '" r="19"/>' +
        '<circle class="dot" cx="' + v.x + '" cy="' + v.y + '" r="19"/>' +
        GQLabels.nameSvg(lay, v.id, nm(v.id)) + '</g>';
      // clue steps: name the places the clues talk about, and show which clue a tapped place failed
      if (o.tags && o.tags.has(v.id)) {
        const t = o.tags.get(v.id), w = 14 + t.length * 6.6;
        let x0 = v.x - 10 - w < fx0 + 4 ? v.x + 10 : v.x - 10 - w;    // near the left edge: tag on the right
        if (x0 + w > fx1 - 4) x0 = Math.max(fx0 + 4, fx1 - 4 - w);
        pills += '<g class="clue-tag"><rect x="' + x0 + '" y="' + (v.y - 36) + '" width="' + w + '" height="20" rx="7"/>' +
          '<text x="' + (x0 + w / 2) + '" y="' + (v.y - 21.5) + '" text-anchor="middle">' + t + '</text></g>';
      }
      if (o.callout && o.callout.id === v.id) pills += '<g class="clue-bad"><rect x="' + (v.x - 46) + '" y="' + (v.y + 46) + '" width="92" height="22" rx="8"/>' +
        '<text x="' + v.x + '" y="' + (v.y + 61.5) + '" text-anchor="middle">' + o.callout.text + '</text></g>';
      if (o.tallyAt && o.tallyAt.id === v.id) pills += '<g class="tally-at"><rect x="' + (v.x - 62) + '" y="' + (v.y - 12) + '" width="38" height="24" rx="9"/>' +
        '<text x="' + (v.x - 43) + '" y="' + (v.y + 5) + '" text-anchor="middle">=' + o.tallyAt.n + '</text></g>';
      if (o.degs || (o.degFor && o.degFor.has(v.id))) pills += '<g class="deg"><rect x="' + (v.x + 12) + '" y="' + (v.y - 36) + '" width="36" height="20" rx="7"/>' +
        '<text x="' + (v.x + 30) + '" y="' + (v.y - 21.5) + '" text-anchor="middle">d=' + degree(g, v.id) + '</text></g>';
    });
    return roads + marks + towns + pills;
  }

  /* ============================================================
     Case state
     ============================================================ */
  let c = null, timer = null;
  const secs2 = () => Math.round((Date.now() - c.t0) / 1000);
  const step = () => c.steps[c.k];
  /** A loop touches its place twice, so counting it adds 2. */
  const ends = (ed, v) => (ed.a === v ? 1 : 0) + (ed.b === v ? 1 : 0);
  /** Corridor → its label in the running count: 1, 2, … and "3+4" for a loop. */
  function tallyMap(v) {
    const m = new Map();
    let n = 0;
    c.order.forEach(i => { const k = ends(c.g.edges[i], v); m.set(i, k === 2 ? (n + 1) + '+' + (n + 2) : String(n + 1)); n += k; });
    return m;
  }
  const tallyOf = v => c.order.reduce((a, i) => a + ends(c.g.edges[i], v), 0);

  function start(i) {
    const L = LEVELS[i];
    const made = L.random ? randomLevel() : { g: L.g, steps: L.steps };
    c = {
      i, L, g: made.g, steps: made.steps, k: 0, t0: Date.now(), hints: 0, learn: 0, wrong: 0,
      phase: 'play', hint: null, learnOn: false, done: new Set(), found: new Set(), dim: new Set(), hl: new Set(),
      // Per-question help state: wrong answers on this question, places already
      // ruled out (with their degree shown), the clue that last failed, traced
      // corridors, and whether Learn was opened by the game rather than the player.
      sw: 0, ruled: new Set(), failClue: -1, traced: new Set(), autoHelp: false, learnAuto: false,
      // World 2 rebuild: the worked example's frame, the order corridors were counted in,
      // and the last place checked against the clues ({ id, res: [true/false per clue] })
      ex: 0, order: [], check: null, peek: new Set()     // peek: places whose degree was revealed (sum level)
    };
    $('c-aid').innerHTML = ''; $('c-panel').innerHTML = ''; say('');
    show('case'); render();
    clearInterval(timer);
    timer = setInterval(tick, 1000);
  }

  function tick() {
    if (current !== 'case' || !c || c.phase !== 'play') return;
    if (step().t === 'example') { $('c-clock').textContent = ''; return; }
    $('c-clock').textContent = '⏱ ' + secs2() + ' / ' + c.L.target + ' s';
  }

  /* ============================================================
     Rendering
     ============================================================ */
  function render() {
    const i = c.i, L = c.L;
    $('c-map').textContent = T('← Map', '← Peta');
    $('c-where').textContent = T('World 2 · Level ', 'Dunia 2 · Tahap ') + (i + 1) + T(' of ', ' daripada ') + LEVELS.length;
    $('c-steps').innerHTML = LEVELS.map((_, k) => {
      const done = st.done['2-' + (k + 1)];
      return '<div class="step ' + (k === i ? 'now' : done ? 'done' : '') + '" style="cursor:default"><b>' + (done && k !== i ? '✓' : k + 1) + '</b></div>';
    }).join('');
    $('c-title').innerHTML = T('Level ', 'Tahap ') + (i + 1) + ' · <span class="script">' + tt(L.title) + '</span>';
    $('c-story').innerHTML = tt(L.story);
    const term = (en, bm) => '<span class="term">' + T(en, bm) + ' <i>· ' + T(bm, en) + '</i></span>';
    $('c-terms').innerHTML = L.terms === 'basic' ? term('vertex', 'bucu') + term('edge', 'tepi') + term('degree', 'darjah')
      : L.terms === 'types' ? term('loop', 'gelung') + term('multiple edges', 'berbilang tepi') + term('simple graph', 'graf mudah')
      : L.terms === 'sum' ? term('degree', 'darjah') + term('sum of degrees', 'hasil tambah darjah') + term('edge', 'tepi') : '';
    $('c-hint').textContent = T('Hint', 'Petunjuk');
    $('c-learn').textContent = T('Learn', 'Belajar');
    $('svg2').setAttribute('aria-label', T('Map of the school', 'Peta sekolah'));
    draw(); renderAsk(); renderAid(); renderPanel(); tick();
  }

  function draw() {
    portrait = $('svg2').parentElement.clientWidth < 560;
    const s = c.phase === 'play' ? step() : null;
    const dim = new Set([...c.dim, ...(s && s.t === 'clues' ? c.ruled : [])]);
    const counting = s && (s.t === 'count' || s.t === 'trace');
    let tags = null, callout = null;
    if (s && s.t === 'clues') {
      tags = new Map();
      s.clues.forEach((cl, j) => { if (cl.u) tags.set(cl.u, (tags.has(cl.u) ? tags.get(cl.u) + ',' : T('clue ', 'petunjuk ')) + (j + 1)); });
      if (c.check && c.failClue >= 0) callout = { id: c.check.id, text: '✗ ' + T('clue ', 'petunjuk ') + (c.failClue + 1) };
    }
    $('svg2').innerHTML = svgFor(c.g, {
      // while counting, only the corridors counted for this place are green (with their numbers)
      hl: c.hl, found: counting ? new Set(c.traced) : new Set([...c.found, ...c.traced]), dim, done: c.done, degs: c.learnOn,
      degFor: s && s.t === 'find' ? c.ruled : s && s.t === 'num' && s.what === 'sum' ? c.peek : null,
      ask: counting ? s.v : null,
      tally: counting && c.order.length ? tallyMap(s.v) : s && s.t === 'num' && s.what === 'edges' && c.order.length ? new Map(c.order.map((i, k) => [i, String(k + 1)])) : null,
      tags, callout, tallyAt: counting && c.order.length ? { id: s.v, n: tallyOf(s.v) } : null
    });
    $('svg2').setAttribute('viewBox', lastVb);
    $('svg2').classList.toggle('gq-phone', portrait);
  }

  function clueText(cl) {
    if (cl.k === 'deg') return T('Its degree is <b>' + cl.d + '</b>: exactly ' + cl.d + ' corridor' + (cl.d === 1 ? ' touches' : 's touch') + ' it.',
      'Darjahnya ialah <b>' + cl.d + '</b>, iaitu tepat ' + cl.d + ' koridor menyentuhnya.');
    if (cl.k === 'adj') return T('It is next to the <b>' + nm(cl.u) + '</b>: one corridor joins them directly.', 'Ia bersebelahan dengan <b>' + nm(cl.u) + '</b>, iaitu satu koridor menghubungkan kedua-duanya secara terus.');
    return T('It is <b>not</b> next to the <b>' + nm(cl.u) + '</b>: no corridor joins them directly.', 'Ia <b>tidak</b> bersebelahan dengan <b>' + nm(cl.u) + '</b>, iaitu tiada koridor yang menghubungkan kedua-duanya secara terus.');
  }

  function renderAsk() {
    if (c.phase !== 'play') { $('c-ask').innerHTML = ''; $('c-ask').classList.add('hidden'); return; }
    $('c-ask').classList.remove('hidden');
    const s = step();
    if (s.t === 'example') return renderExample();
    const qs = c.steps.filter(x => x.t !== 'example'), qn = qs.indexOf(s);
    const count = T('Question ', 'Soalan ') + (qn + 1) + T(' of ', ' daripada ') + qs.length;
    let q = '', body = '';
    const tally = () => {
      const n = tallyOf(s.v), labels = [...tallyMap(s.v).values()];
      return '<p class="tally" style="margin:8px 0 0;font-size:18px;"><b>' + T('Counted: ', 'Dikira: ') + n + '</b>' +
        (labels.length > 1 || n > 1 ? ' <span class="muted">(' + labels.join(', ') + ')</span>' : '') + '</p>';
    };
    if (s.t === 'trace') {
      q = T('<b>Count with me.</b> Tap each corridor that touches the <b>' + nm(s.v) + '</b> (the yellow place). Each one turns green and gets its number.',
        '<b>Kira bersama saya.</b> Ketik setiap koridor yang menyentuh <b>' + nm(s.v) + '</b> (tempat berwarna kuning). Setiap koridor akan bertukar hijau dan diberi nombor.');
      body = tally() +
        '<p class="muted" style="margin:4px 0 0;">' + T('The degree of a place is the number of corridors that touch it.', 'Darjah sesuatu tempat ialah bilangan koridor yang menyentuhnya.') + '</p>';
    } else if (s.t === 'count') {
      q = T('What is the degree of the <b>' + nm(s.v) + '</b>? Tap each corridor that touches it to count it, then choose the number.',
        'Apakah darjah <b>' + nm(s.v) + '</b>? Ketik setiap koridor yang menyentuhnya untuk mengira, kemudian pilih nombor.');
      body = (c.order.length ? tally() : '') +
        '<div class="pad">' + [0, 1, 2, 3, 4, 5, 6].map(x => '<button data-num="' + x + '">' + x + '</button>').join('') + '</div>';
    } else if (s.t === 'find') {
      const lead = LEADS[s.lead];
      q = s.d === 1
        ? T(lead[0] + ' <b>degree 1</b>: only 1 corridor touches it (a dead end).', lead[1] + ' <b>berdarjah 1</b>, iaitu hanya 1 koridor menyentuhnya (jalan mati).')
        : T(lead[0] + ' <b>degree ' + s.d + '</b>: exactly ' + s.d + ' corridors touch it.', lead[1] + ' <b>berdarjah ' + s.d + '</b>, iaitu tepat ' + s.d + ' koridor menyentuhnya.');
      body = '<p class="muted" style="margin:6px 0 0;">' + T('👆 Tap that place on the map.', '👆 Ketik tempat itu pada peta.') + '</p>';
    } else if (s.t === 'num') {
      q = tt(s.q);
      const shown = [...c.peek];
      if (s.what === 'sum' && shown.length) body = '<p class="tally" style="margin:8px 0 0;font-size:18px;"><b>' + shown.map(v => degree(c.g, v)).join(' + ') +
        (shown.length > 1 ? ' = ' + shown.reduce((a, v) => a + degree(c.g, v), 0) : '') + '</b> <span class="muted">(' + shown.length + T(' of ', ' daripada ') + c.g.nodes.length + T(' places', ' tempat') + ')</span></p>';
      if (s.what === 'edges' && c.order.length) body = '<p class="tally" style="margin:8px 0 0;font-size:18px;"><b>' + T('Counted: ', 'Dikira: ') + c.order.length + '</b></p>';
      body += '<div class="row" style="margin-top:10px;gap:8px;flex-wrap:nowrap;"><input type="text" id="c-numin" inputmode="numeric" maxlength="2" autocomplete="off" aria-label="' + T('Your answer', 'Jawapan anda') + '" style="width:84px;padding:9px 12px;border:2px solid var(--line);border-radius:12px;font:inherit;font-size:18px;">' +
        '<button class="btn sm" id="c-numgo">' + T('Check', 'Semak') + '</button></div>';
    } else if (s.t === 'rule') {
      q = tt(s.q);
      body = '<div class="opts" style="margin-top:10px;">' + s.opts.map(o => '<button class="opt" data-rule="' + o[0] + '">' + tt(o[1]) + '</button>').join('') + '</div>';
    } else if (s.t === 'loop') {
      q = T('One place has a <b>loop</b>: a corridor that leaves a place and comes straight back to the same place. Tap the loop or its place.',
        'Satu tempat mempunyai <b>gelung</b>, iaitu koridor yang keluar dari satu tempat dan terus kembali ke tempat yang sama. Ketik gelung itu atau tempatnya.');
    } else if (s.t === 'multi') {
      q = T('Two places are joined by <b>two separate corridors</b> (multiple edges). Tap one of those two corridors.',
        'Dua tempat dihubungkan oleh <b>dua koridor berasingan</b> (berbilang tepi). Ketik salah satu daripada dua koridor itu.');
    } else {
      // the clues stay in view, and the last place tapped is checked against each one (✓ / ✗)
      const chk = c.check;
      q = T('Tap the one place that fits <b>every</b> clue:', 'Ketik satu-satunya tempat yang memenuhi <b>setiap</b> petunjuk:');
      body = '<ol class="clues">' + s.clues.map((cl, j) => '<li' + (j === c.failClue ? ' class="fail"' : '') + '>' + clueText(cl) +
        (chk ? ' <span class="clue-chk ' + (chk.res[j] ? 'ok' : 'no') + '">' + (chk.res[j] ? '✓' : '✗') + ' ' + nm(chk.id) + '</span>' : '') + '</li>').join('') + '</ol>' +
        '<p class="muted" style="margin:4px 0 0;">' + T('The places named in the clues are tagged on the map.', 'Tempat yang disebut dalam petunjuk ditanda pada peta.') +
        (c.ruled.size ? ' ' + T('Greyed-out places are ruled out.', 'Tempat yang dikelabukan sudah disingkirkan.') : '') + '</p>';
    }
    $('c-ask').innerHTML = (c.L.intro ? introHtml() : '') + '<div class="kicker" style="margin-bottom:4px;">' + count + '</div><p style="margin:0;color:var(--ink);font-size:16.5px;">' + q + '</p>' + body;
    $('c-ask').querySelectorAll('[data-num]').forEach(b => b.addEventListener('click', () => answerCount(+b.dataset.num)));
    $('c-ask').querySelectorAll('[data-rule]').forEach(b => b.addEventListener('click', () => answerRule(b.dataset.rule)));
    const ni = $('c-numin');
    if (ni) {
      const go = () => { const x = parseInt(ni.value, 10); if (!isNaN(x)) answerNum(x); };
      ni.addEventListener('input', () => { ni.value = ni.value.replace(/[^0-9]/g, ''); });
      ni.addEventListener('keydown', ev => { if (ev.key === 'Enter') go(); });
      $('c-numgo').addEventListener('click', go);
    }
  }

  /** Sum-of-degrees level: a number typed in. */
  function answerNum(x) {
    if (c.phase !== 'play') return;
    const s = step();
    if (x === s.ans) {
      if (s.what === 'sum') c.g.nodes.forEach(v => c.peek.add(v.id));
      return right(s.what === 'sum' ? T('Yes — the degrees add up to ' + s.ans + '.', 'Ya, jumlah darjah ialah ' + s.ans + '.')
        : s.what === 'edges' ? T('Yes — ' + s.ans + ' corridors, counting the loop once.', 'Ya, ' + s.ans + ' koridor. Gelung dikira sekali.')
          : T('Yes — 2 × 8 = 16. It works for every graph.', 'Ya, 2 × 8 = 16. Ia benar bagi setiap graf.'));
    }
    let msg;
    if (s.what === 'sum') {
      const missing = c.g.nodes.filter(v => !c.peek.has(v.id));
      msg = x === s.ans - 1 ? T('Close. Did the loop at the Hall add 2 to its degree?', 'Hampir. Adakah gelung di Dewan menambah 2 kepada darjahnya?')
        : missing.length ? T('Not quite. Tap every place to see its degree — ' + missing.length + ' still to check.', 'Belum tepat. Ketik setiap tempat untuk melihat darjahnya — ' + missing.length + ' lagi perlu disemak.')
          : T('Not quite. Add up all 5 degrees again.', 'Belum tepat. Jumlahkan semula kelima-lima darjah.');
    } else if (s.what === 'edges') {
      c.hl = new Set(c.g.edges.map((_, i) => i).filter(i => !c.traced.has(i)));      // show the corridors not counted yet
      msg = x === s.ans + 1 ? T('Close. The loop is one corridor, even though it adds 2 to a degree.', 'Hampir. Gelung ialah satu koridor walaupun ia menambah 2 kepada darjah.')
        : T('Not quite. The orange corridors are not counted yet.', 'Belum tepat. Koridor oren belum dikira.');
    } else msg = x === 8 ? T('Each corridor has two ends. What does that do to the sum?', 'Setiap koridor ada dua hujung. Apakah kesannya kepada jumlah?')
      : T('Use the rule you just found: sum of degrees = 2 × corridors.', 'Guna peraturan yang baru anda temui: hasil tambah darjah = 2 × bilangan koridor.');
    wrong(s.tag, msg);
  }
  function answerRule(pick) {
    if (c.phase !== 'play') return;
    const s = step();
    if (pick === s.answer) return right(T('Right — ', 'Betul. ') + tt(s.why));
    wrong(s.tag, pick === 'a' ? T('14 is not 7. Each corridor is counted at both of its ends.', '14 bukan 7. Setiap koridor dikira pada kedua-dua hujungnya.')
      : T('There are 5 places, and 2 × 5 = 10, not 14. It is the corridors that matter.', 'Ada 5 tempat, dan 2 × 5 = 10, bukan 14. Bilangan koridor yang penting.'));
  }

  /* ============================================================
     Worked example before Level 1 (study build, 18 Nov 2026).
     One place, three corridors and a loop. Next lights each corridor in
     turn and adds its ends to the count: the loop adds 2.
     ============================================================ */
  const EX = [
    { add: 0, en: 'This is the <b>Field</b>. Its degree is the number of corridor <b>ends</b> that touch it. Press <b>Next</b> to count them one by one.',
      bm: 'Ini ialah <b>Padang</b>. Darjahnya ialah bilangan <b>hujung</b> koridor yang menyentuhnya. Tekan <b>Seterusnya</b> untuk mengiranya satu demi satu.' },
    { add: 1, en: 'The corridor to the Hall touches the Field once: <b>1</b>.', bm: 'Koridor ke Dewan menyentuh Padang sekali: <b>1</b>.' },
    { add: 1, en: 'The corridor to the Canteen: <b>2</b>.', bm: 'Koridor ke Kantin: <b>2</b>.' },
    { add: 1, en: 'The corridor to the Surau: <b>3</b>.', bm: 'Koridor ke Surau: <b>3</b>.' },
    { add: 2, en: 'The <b>loop</b> leaves the Field and comes back, so both of its ends touch the Field: <b>+2</b>, making <b>5</b>.',
      bm: '<b>Gelung</b> keluar dari Padang dan kembali semula, jadi kedua-dua hujungnya menyentuh Padang: <b>+2</b>, menjadi <b>5</b>.' },
    { add: 0, en: 'So the degree of the Field is <b>5</b>. Count every corridor that touches a place, and count a loop <b>twice</b>.',
      bm: 'Jadi, darjah Padang ialah <b>5</b>. Kira setiap koridor yang menyentuh sesuatu tempat, dan kira gelung <b>dua kali</b>.' }
  ];
  function exampleSvg(k) {
    const on = j => k >= j ? ' on' : '', now = j => k === j ? ' now' : '';
    const road = (j, d) => '<path class="ex-road' + on(j) + now(j) + '" d="' + d + '"/>';
    const lab = (x, y, t) => '<text x="' + x + '" y="' + y + '" text-anchor="middle" class="mini-lab">' + t + '</text>';
    const num = (j, x, y, t) => k >= j ? '<g class="ex-num"><circle cx="' + x + '" cy="' + y + '" r="12"/><text x="' + x + '" y="' + (y + 4.5) + '" text-anchor="middle">' + t + '</text></g>' : '';
    const other = (x, y) => '<circle cx="' + x + '" cy="' + y + '" r="11" class="ex-other"/>';
    return '<svg viewBox="0 0 360 180" class="mini ex" role="img" aria-label="' + T('Worked example: counting the degree of the Field', 'Contoh: mengira darjah Padang') + '">' +
      road(1, 'M 180 105 L 60 105') + road(2, 'M 180 105 L 300 105') + road(3, 'M 180 105 L 180 160') +
      road(4, 'M 170 92 C 120 10, 240 10, 190 92') +
      other(60, 105) + other(300, 105) + other(180, 160) +
      '<circle cx="180" cy="105" r="15" class="mini-dot"/>' +
      lab(60, 136, T('Hall', 'Dewan')) + lab(300, 136, T('Canteen', 'Kantin')) + lab(222, 160, T('Surau', 'Surau')) + lab(148, 132, T('Field', 'Padang')) +
      num(1, 118, 92, '1') + num(2, 242, 92, '2') + num(3, 196, 136, '3') + num(4, 180, 30, '4,5') +
      '</svg>';
  }
  function renderExample() {
    const k = c.ex, f = EX[k], total = EX.slice(0, k + 1).reduce((a, x) => a + x.add, 0), last = k === EX.length - 1;
    $('c-ask').innerHTML = '<div class="kicker" style="margin-bottom:4px;">' + T('Worked example · before Question 1', 'Contoh · sebelum Soalan 1') + '</div>' +
      exampleSvg(k) +
      '<p style="margin:8px 0 0;color:var(--ink);font-size:16.5px;">' + T(f.en, f.bm) + '</p>' +
      '<p class="tally" style="margin:6px 0 0;font-size:18px;"><b>' + T('Degree so far: ', 'Darjah setakat ini: ') + total + '</b></p>' +
      '<div class="row" style="margin-top:10px;">' + (k > 0 ? '<button class="btn ghost sm" id="ex-back">' + T('Back', 'Kembali') + '</button>' : '') +
      '<button class="btn sm" id="ex-next">' + (last ? T('Got it: start the case →', 'Faham: mula kes →') : T('Next', 'Seterusnya')) + '</button></div>';
    if ($('ex-back')) $('ex-back').addEventListener('click', () => { c.ex--; renderExample(); });
    $('ex-next').addEventListener('click', () => {
      if (!last) { c.ex++; return renderExample(); }
      c.t0 = Date.now();                              // the clock starts with the first real question
      right(T('Now the school map. Count the same way.', 'Sekarang peta sekolah. Kira dengan cara yang sama.'), true);
    });
  }

  function say(msg, warn) { if (warn && msg) SFX.play('wrong'); $('c-say').textContent = msg || ''; $('c-say').classList.toggle('warn', !!warn); }
  function shake(id) {
    const el = $(id); if (!el) return;
    el.classList.remove('shake'); void el.getBBox(); el.classList.add('shake');
    el.addEventListener('animationend', () => el.classList.remove('shake'), { once: true });
  }

  /* ============================================================
     Answers
     ============================================================ */
  /** Help opens by itself after repeated wrong answers on one question:
   *  the hint after 2, Learn after 4. In the pilot (3 Oct 2026) students made
   *  a median of 9 wrong answers in World 2 but rarely asked for help. */
  const AUTO_HINT_AT = 2, AUTO_LEARN_AT = 4;

  function wrong(tag, msg, shakeId) {
    c.wrong++; c.sw++;
    logAttempt({
      world: 2, level: c.i + 1, correct: false, optimal: false, score_xp: 0, mistake_tag: tag,
      hints_used: c.hints, learn_used: c.learn, time_s: secs2()
    });
    save();
    if (c.sw >= AUTO_LEARN_AT && !c.learnOn) { learn(); c.learnAuto = !c.learnManual; c.autoHelp = true; }
    else if (c.sw >= AUTO_HINT_AT && c.hint !== c.k) { hint(); c.autoHelp = true; }
    // after a wrong count: the corridors at that place that were not counted turn orange
    if (c.missed && c.missed.size) { c.hl = new Set([...c.hl, ...c.missed]); msg += ' ' + T('The orange corridors were not counted.', 'Koridor oren belum dikira.'); }
    c.missed = null;
    draw(); renderAsk(); renderAid();
    if (shakeId) shake(shakeId);
    say(msg, true);
  }

  function right(msg, quiet) {
    c.k++; c.hint = null; c.hl = new Set(); c.dim = new Set();
    c.sw = 0; c.ruled = new Set(); c.failClue = -1; c.traced = new Set(); c.autoHelp = false; c.order = []; c.check = null;
    if (step() && step().t === 'num' && step().what === 'sum') c.peek = new Set();
    if (!quiet) SFX.play('right');
    say(msg);
    if (c.k === c.steps.length) { c.phase = 'check'; c.solveTime = secs2(); clearInterval(timer); $('c-clock').textContent = c.solveTime + ' s'; }
    draw(); renderAsk(); renderAid(); renderPanel();
    if (c.phase === 'check') $('c-panel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function answerCount(x) {
    if (c.phase !== 'play') return;
    const s = step(), d = degree(c.g, s.v);
    if (x !== d) c.missed = new Set(c.g.edges.map((_, i) => i).filter(i => !c.traced.has(i) && (c.g.edges[i].a === s.v || c.g.edges[i].b === s.v)));
    if (x === d) return right(T('Yes — the ' + nm(s.v) + ' has degree ' + d + '.', 'Ya, ' + nm(s.v) + ' berdarjah ' + d + '.'));
    if (hasLoop(c.g, s.v) && x === d - 1) return wrong('loop_counted_once', T('Close. The loop touches the ' + nm(s.v) + ' at both of its ends, so it adds 2, not 1.', 'Hampir betul. Gelung menyentuh ' + nm(s.v) + ' pada kedua-dua hujungnya, jadi ia menambah 2, bukan 1.'), 'c-n' + s.v);
    if (inMultiPair(c.g, s.v) && x === d - 1) return wrong('multiple_edge_counted_once', T('Close. Two corridors join the same pair of places here — count each one.', 'Hampir betul. Di sini, dua koridor menghubungkan pasangan tempat yang sama. Kira setiap koridor itu.'), 'c-n' + s.v);
    wrong('miscounted_degree', T('Not quite. Trace each corridor that touches the ' + nm(s.v) + ', one at a time.', 'Belum tepat. Jejak setiap koridor yang menyentuh ' + nm(s.v) + ' satu demi satu.'), 'c-n' + s.v);
  }

  /** The corridors (edge indices) a trace step needs: every edge at v. */
  function traceNeed(v) {
    const need = new Set();
    c.g.edges.forEach((ed, i) => { if (ed.a === v || ed.b === v) need.add(i); });
    return need;
  }

  function tapNode(id) {
    if (c.phase !== 'play') return;
    const s = step();
    if (s.t === 'example') return say(T('Follow the worked example above the map first.', 'Ikuti contoh di atas peta dahulu.'));
    if (s.t === 'num' && s.what === 'sum') { c.peek.add(id); SFX.play('step', c.peek.size); draw(); renderAsk(); return say(T('The ' + nm(id) + ' has degree ' + degree(c.g, id) + '.', nm(id) + ' berdarjah ' + degree(c.g, id) + '.')); }
    if (s.t === 'num' || s.t === 'rule') return say(T('Type your answer above the map.', 'Taip jawapan anda di atas peta.'));
    if (s.t === 'trace') return say(T('Tap the corridors (the lines), not the places.', 'Ketik koridor (garisan), bukan tempat.'));
    if (s.t === 'count') return say(T('Tap the corridors to count them, then use the number buttons above the map.', 'Ketik koridor untuk mengira, kemudian gunakan butang nombor di atas peta.'));
    if ((s.t === 'find' || s.t === 'clues') && c.ruled.has(id))
      return say(s.t === 'find'
        ? T('Already checked — the ' + nm(id) + ' has degree ' + degree(c.g, id) + '.', 'Sudah disemak. ' + nm(id) + ' berdarjah ' + degree(c.g, id) + '.')
        : T('The ' + nm(id) + ' is already ruled out.', nm(id) + ' sudah disingkirkan.'));
    if (s.t === 'multi') return say(T('Tap the corridor itself — one of the pair.', 'Ketik koridor itu sendiri, iaitu salah satu daripada pasangan koridor itu.'));
    if (s.t === 'loop') {
      if (hasLoop(c.g, id)) { markLoop(id); return right(T('Found it — the loop at the ' + nm(id) + '.', 'Anda menjumpainya. Gelung itu berada di ' + nm(id) + '.')); }
      return wrong('missed_loop', T('No loop at the ' + nm(id) + '. A loop starts and ends at the same place.', 'Tiada gelung di ' + nm(id) + '. Gelung bermula dan berakhir di tempat yang sama.'), 'c-n' + id);
    }
    if (s.t === 'find') {
      const d = degree(c.g, id);
      if (d === s.d) {
        c.done.add(id);
        return right(s.d === 1
          ? T('Correct — only 1 corridor leads to the ' + nm(id) + '.', 'Betul. Hanya 1 koridor menuju ke ' + nm(id) + '.')
          : T('Correct — ' + s.d + ' corridors meet at the ' + nm(id) + '.', 'Betul. Sebanyak ' + s.d + ' koridor bertemu di ' + nm(id) + '.'));
      }
      c.ruled.add(id);
      return wrong('wrong_vertex_for_degree', T('The ' + nm(id) + ' has degree ' + d + ' — you need ' + s.d + '.', nm(id) + ' berdarjah ' + d + '. Anda perlu mencari tempat yang berdarjah ' + s.d + '.'), 'c-n' + id);
    }
    // clues
    const j = s.clues.findIndex(cl => !clueHolds(c.g, id, cl));
    c.check = { id, res: s.clues.map(cl => clueHolds(c.g, id, cl)) };
    if (j < 0) { c.done.add(id); return right(T('Case closed! The trophy is at the ' + nm(id) + '.', 'Kes selesai! Trofi berada di ' + nm(id) + '.')); }
    const cl = s.clues[j];
    const why = cl.k !== 'deg' && id === cl.u ? T('it is the ' + nm(id) + ' itself', 'ia ialah ' + nm(id) + ' itu sendiri')
      : cl.k === 'deg' ? T('its degree is ' + degree(c.g, id), 'darjahnya ialah ' + degree(c.g, id))
      : cl.k === 'adj' ? T('no corridor joins it to the ' + nm(cl.u), 'tiada koridor menghubungkannya dengan ' + nm(cl.u))
        : T('it is next to the ' + nm(cl.u), 'ia bersebelahan dengan ' + nm(cl.u));
    c.ruled.add(id); c.failClue = j;
    wrong('clue_ignored', T('The ' + nm(id) + ' doesn\'t fit clue ' + (j + 1) + ': ' + why + '.', nm(id) + ' tidak sepadan dengan petunjuk ' + (j + 1) + ': ' + why + '.'), 'c-n' + id);
  }

  function markLoop(id) { c.g.edges.forEach((ed, i) => { if (ed.a === id && ed.b === id) c.found.add(i); }); }

  function tapEdge(i) {
    if (c.phase !== 'play') return;
    const s = step(), ed = c.g.edges[i];
    if (s.t === 'example') return say(T('Follow the worked example above the map first.', 'Ikuti contoh di atas peta dahulu.'));
    if (s.t === 'num' && s.what === 'edges') {
      if (c.traced.has(i)) { c.traced.delete(i); c.order = c.order.filter(x => x !== i); }
      else { c.traced.add(i); c.order.push(i); SFX.play('step', c.order.length); }
      c.hl.delete(i);
      draw(); renderAsk();
      return say(T('Counted: ' + c.order.length + '.', 'Dikira: ' + c.order.length + '.'));
    }
    if (s.t === 'num' && s.what === 'sum') return say(T('Tap the places (circles) to see their degrees.', 'Ketik tempat (bulatan) untuk melihat darjahnya.'));
    if (s.t === 'num' || s.t === 'rule') return say(T('Type your answer above the map.', 'Taip jawapan anda di atas peta.'));
    if (s.t === 'count') {
      // counting on the map: each corridor lights up with its number as it is counted (not marked)
      if (ed.a !== s.v && ed.b !== s.v) { shake('c-e' + i); return say(T('That corridor doesn\'t touch the ' + nm(s.v) + '.', 'Koridor itu tidak menyentuh ' + nm(s.v) + '.')); }
      if (c.traced.has(i)) { c.traced.delete(i); c.order = c.order.filter(x => x !== i); say(T('Uncounted.', 'Tidak dikira.')); }
      else {
        c.traced.add(i); c.order.push(i); SFX.play('step', c.order.length);
        say(ed.a === ed.b ? T('A loop: both ends touch the ' + nm(s.v) + ', so it adds 2.', 'Gelung: kedua-dua hujungnya menyentuh ' + nm(s.v) + ', jadi ia menambah 2.')
          : T('Counted: ' + tallyOf(s.v) + '.', 'Dikira: ' + tallyOf(s.v) + '.'));
      }
      draw(); renderAsk();
      return;
    }
    if (s.t === 'trace') {
      if (c.traced.has(i)) return say(T('Already counted. Find another corridor at the ' + nm(s.v) + '.', 'Sudah dikira. Cari koridor lain di ' + nm(s.v) + '.'));
      if (ed.a !== s.v && ed.b !== s.v)
        return wrong('trace_wrong_corridor', T('That corridor doesn\'t touch the ' + nm(s.v) + '. Start at the yellow place and follow each line out of it.',
          'Koridor itu tidak menyentuh ' + nm(s.v) + '. Mula di tempat berwarna kuning dan ikut setiap garisan yang keluar daripadanya.'), 'c-e' + i);
      c.traced.add(i); c.order.push(i);
      SFX.play('right');
      const need = traceNeed(s.v);
      if (c.traced.size === need.size) {
        need.forEach(j => c.found.add(j));
        const d = degree(c.g, s.v);
        return right(T(d + ' corridors touch the ' + nm(s.v) + ', so its degree is ' + d + '. Now count on your own.',
          d + ' koridor menyentuh ' + nm(s.v) + ', jadi darjahnya ialah ' + d + '. Sekarang kira sendiri.'));
      }
      say(T('That\'s ' + tallyOf(s.v) + '. Keep going.', 'Itu ' + tallyOf(s.v) + '. Teruskan.'));
      draw(); renderAsk();
      return;
    }
    if (s.t === 'loop') {
      if (ed.a === ed.b) { markLoop(ed.a); return right(T('Found it — the loop at the ' + nm(ed.a) + '.', 'Anda menjumpainya. Gelung itu berada di ' + nm(ed.a) + '.')); }
      return wrong('missed_loop', T('That corridor joins two different places. A loop starts and ends at the same place.', 'Koridor itu menghubungkan dua tempat berbeza. Gelung bermula dan berakhir di tempat yang sama.'), 'c-e' + i);
    }
    if (s.t === 'multi') {
      if (isMulti(c.g, i)) {
        const k = pairKey(ed);
        c.g.edges.forEach((x, j) => { if (pairKey(x) === k) c.found.add(j); });
        return right(T('Yes — the ' + nm(ed.a) + ' and the ' + nm(ed.b) + ' are joined by two corridors: multiple edges.', 'Ya. ' + nm(ed.a) + ' dan ' + nm(ed.b) + ' dihubungkan oleh dua koridor. Ini dipanggil berbilang tepi.'));
      }
      return wrong('missed_multiple_edge', T('That corridor has no twin. Look for two corridors joining the same two places.', 'Koridor itu tidak mempunyai kembar. Cari dua koridor yang menghubungkan dua tempat yang sama.'), 'c-e' + i);
    }
    say(T('Tap a place (a circle), not a corridor.', 'Ketik satu tempat (bulatan), bukan koridor.'));
  }

  /* ============================================================
     Hint & Learn
     ============================================================ */
  function hint() {
    if (c.phase !== 'play') return;
    if (step().t === 'example') return say(T('This is a worked example. Press Next to follow it.', 'Ini contoh. Tekan Seterusnya untuk mengikutinya.'));
    c.hints = 1; c.hint = c.k;
    const s = step();
    c.hl = new Set(); c.dim = new Set();
    if (s.t === 'count' || s.t === 'trace') c.g.edges.forEach((ed, i) => { if (ed.a === s.v || ed.b === s.v) c.hl.add(i); });
    if (s.t === 'find') c.g.nodes.forEach(v => { if (Math.abs(degree(c.g, v.id) - s.d) >= 2) c.dim.add(v.id); });
    if (s.t === 'clues') c.g.nodes.forEach(v => { if (!clueHolds(c.g, v.id, s.clues[0])) c.dim.add(v.id); });
    draw(); renderAid();
  }

  function learn() {
    if (c.phase !== 'play') return;
    if (step().t === 'example') return say(T('This is a worked example. Press Next to follow it.', 'Ini contoh. Tekan Seterusnya untuk mengikutinya.'));
    c.learn = 1; c.learnOn = true;
    draw(); renderAid();
  }
  function learnClicked() { if (c && c.phase === 'play' && !c.learnOn) c.learnManual = true; learn(); }

  /** Level 3 explainer, shown above the question so it is read before the
   *  first tap: a loop adds 2, each of two twin corridors adds 1. */
  function introHtml() {
    const dot = (x, y, lab) => '<circle cx="' + x + '" cy="' + y + '" r="13" class="mini-dot"/><text x="' + x + '" y="' + (y + 30) + '" text-anchor="middle" class="mini-lab">' + lab + '</text>';
    const svg = '<svg viewBox="0 0 360 120" class="mini" aria-hidden="true">' +
      '<path d="M 70 60 C 20 0, 120 0, 70 60" class="mini-road"/>' + dot(70, 60, T('Field', 'Padang')) +
      '<text x="112" y="34" text-anchor="middle" class="mini-plus">+2</text>' +
      '<path d="M 220 60 Q 270 20 320 60" class="mini-road"/><path d="M 220 60 Q 270 100 320 60" class="mini-road"/>' +
      dot(220, 60, T('Canteen', 'Kantin')) + dot(320, 60, T('Hall', 'Dewan')) +
      '<text x="270" y="30" text-anchor="middle" class="mini-plus">+1</text><text x="270" y="104" text-anchor="middle" class="mini-plus">+1</text></svg>';
    return '<div class="intro2"><b>' + T('Remember', 'Ingat') + '</b>' + svg +
      '<p style="margin:4px 0 0;">' + T('A <b>loop</b> leaves a place and comes back, so it touches that place <b>twice</b>: it adds <b>2</b> to the degree. ' +
        '<b>Twin corridors</b> (multiple edges) are separate corridors, so <b>each one</b> adds 1.',
        '<b>Gelung</b> keluar dari satu tempat dan kembali semula, jadi ia menyentuh tempat itu <b>dua kali</b>: ia menambah <b>2</b> kepada darjah. ' +
        '<b>Koridor berkembar</b> (berbilang tepi) ialah koridor berasingan, jadi <b>setiap satu</b> menambah 1.') + '</p></div>';  }

  function touchList(v) {
    const out = [];
    c.g.edges.forEach(ed => {
      if (ed.a === v && ed.b === v) out.push(T('itself twice (the loop)', 'dirinya dua kali (gelung)'));
      else if (ed.a === v) out.push(nm(ed.b));
      else if (ed.b === v) out.push(nm(ed.a));
    });
    return out.join(', ');
  }

  function renderAid() {
    if (c.phase !== 'play' || step().t === 'example') { $('c-aid').innerHTML = ''; return; }
    const s = step();
    let html = '';
    const auto = c.autoHelp ? ' <span class="pill new">' + T('opened for you after ' + c.sw + ' tries', 'dibuka untuk anda selepas ' + c.sw + ' cubaan') + '</span>' : '';
    if (c.hint === c.k) {
      // Built lazily: only trace/count steps have a place (s.v). Building every
      // text at once threw on find/clues/loop/multi, so those hints never showed.
      const txt = {
        trace: () => T('The corridors touching the ' + nm(s.v) + ' are highlighted in orange. Tap each one.', 'Koridor yang menyentuh ' + nm(s.v) + ' diserlahkan dengan warna oren. Ketik setiap satu.'),
        count: () => T('The corridors touching the ' + nm(s.v) + ' are highlighted. Count each one' + (hasLoop(c.g, s.v) ? ' — a loop counts twice.' : '.'),
          'Koridor yang menyentuh ' + nm(s.v) + ' telah diserlahkan. Kira setiap satu.' + (hasLoop(c.g, s.v) ? ' Gelung dikira dua kali.' : '')),
        find: () => T('Places far from ' + s.d + ' corridors are greyed out. Count the corridors at the rest.', 'Tempat yang bilangan koridornya jauh berbeza daripada ' + s.d + ' telah dikelabukan. Kira koridor di tempat yang tinggal.'),
        loop: () => T('A loop is drawn as a small closed curve attached to one place.', 'Gelung dilukis sebagai lengkung tertutup kecil yang melekat pada satu tempat.'),
        multi: () => T('Look for two corridors that curve between the same pair of places.', 'Cari dua koridor yang melengkung antara pasangan tempat yang sama.'),
        clues: () => T('Places that fail clue 1 are greyed out. Now test the rest against clues 2 and 3.', 'Tempat yang tidak memenuhi petunjuk 1 telah dikelabukan. Sekarang uji tempat yang tinggal dengan petunjuk 2 dan 3.'),
        num: () => s.what === 'sum' ? T('Tap all 5 places; their degrees appear. The Hall has a loop, so its degree includes 2 for the loop.', 'Ketik kelima-lima tempat; darjahnya akan dipaparkan. Dewan mempunyai gelung, jadi darjahnya termasuk 2 untuk gelung itu.')
          : s.what === 'edges' ? T('Tap each corridor once; each one gets a number. The loop counts as one corridor.', 'Ketik setiap koridor sekali; setiap satu diberi nombor. Gelung dikira sebagai satu koridor.')
            : T('Each corridor adds 2 to the sum of degrees.', 'Setiap koridor menambah 2 kepada hasil tambah darjah.'),
        rule: () => T('Compare 14 with 7. How many times bigger is it?', 'Bandingkan 14 dengan 7. Berapa kali ganda besarnya?')
      }[s.t]();
      html += '<div class="note warn"><h3>' + T('Hint', 'Petunjuk') + ' <span class="pill part">' + T('no-hint bonus lost', 'bonus tanpa petunjuk hilang') + '</span>' + (c.learnOn ? '' : auto) + '</h3><p>' + txt + '</p></div>';
    }
    if (c.learnOn) {
      let txt;
      if (s.t === 'count' || s.t === 'trace') txt = T('The ' + nm(s.v) + ' touches: ' + touchList(s.v) + '. So its degree is ' + degree(c.g, s.v) + '.', nm(s.v) + ' disentuh oleh koridor ke: ' + touchList(s.v) + '. Jadi, darjahnya ialah ' + degree(c.g, s.v) + '.');
      else if (s.t === 'find') txt = T('Every place now shows its degree (d). Find the one with d=' + s.d + '.', 'Setiap tempat kini menunjukkan darjahnya (d). Cari tempat yang mempunyai d=' + s.d + '.');
      else if (s.t === 'loop') txt = T('A loop joins a place to itself. It adds 2 to that place\'s degree — look for d that seems too big.', 'Gelung menghubungkan sesuatu tempat dengan dirinya sendiri. Ia menambah 2 pada darjah tempat itu, jadi cari nilai d yang kelihatan terlalu besar.');
      else if (s.t === 'num' || s.t === 'rule') txt = T('Every place now shows its degree (d): 2 + 3 + 3 + 2 + 4 = 14. There are 7 corridors, and 14 = 2 × 7. Each corridor has two ends, so the sum of degrees is always 2 × the number of corridors.',
        'Setiap tempat kini menunjukkan darjahnya (d): 2 + 3 + 3 + 2 + 4 = 14. Terdapat 7 koridor, dan 14 = 2 × 7. Setiap koridor ada dua hujung, jadi hasil tambah darjah sentiasa 2 × bilangan koridor.');
      else if (s.t === 'multi') txt = T('Multiple edges are two or more edges joining the same two vertices. A graph with no loops and no multiple edges is a simple graph.', 'Berbilang tepi ialah dua atau lebih tepi yang menghubungkan dua bucu yang sama. Graf tanpa gelung dan tanpa berbilang tepi ialah graf mudah.');
      else {
        let cand = c.g.nodes.map(v => v.id);
        txt = s.clues.map((cl, j) => {
          cand = cand.filter(v => clueHolds(c.g, v, cl));
          return T('After clue ', 'Selepas petunjuk ') + (j + 1) + ': ' + cand.map(nm).join(', ');
        }).join('<br>');
      }
      html += '<div class="note"><h3>' + T('Learn', 'Belajar') + (c.learnAuto ? auto : ' <span class="pill alert">−10 XP</span>') + '</h3><p>' + txt + '</p></div>';
    }
    $('c-aid').innerHTML = html;
  }

  /* ============================================================
     Quick check → XP
     ============================================================ */
  function quickCheck() {
    if (c.L.qc) {
      const q = c.L.qc;
      return {
        q: tt(q.q), answer: q.answer, why: () => tt(q.why),
        opts: q.opts.map(o => [o[0], Array.isArray(o[1]) ? tt(o[1]) : o[1]])
      };
    }
    // generated: close one corridor at the answer place
    const v = c.steps[c.steps.length - 1].ans;
    const ed = c.g.edges.find(x => x.a !== x.b && (x.a === v || x.b === v));
    const u = ed.a === v ? ed.b : ed.a, d = degree(c.g, v);
    return {
      q: T('If the corridor between the ' + nm(v) + ' and the ' + nm(u) + ' is closed, the ' + nm(v) + '\'s degree becomes…',
        'Jika koridor antara ' + nm(v) + ' dan ' + nm(u) + ' ditutup, darjah ' + nm(v) + ' menjadi…'),
      opts: [['a', String(d - 1)], ['b', String(d)], ['c', String(d + 1)]], answer: 'a',
      why: () => T('Each corridor adds 1 to each of its two ends. Closing one takes the ' + nm(v) + ' from ' + d + ' to ' + (d - 1) + ', and the ' + nm(u) + ' down by 1 too.',
        'Setiap koridor menambah 1 pada kedua-dua hujungnya. Apabila satu koridor ditutup, darjah ' + nm(v) + ' berkurang daripada ' + d + ' kepada ' + (d - 1) + ', dan darjah ' + nm(u) + ' juga berkurang sebanyak 1.')
    };
  }

  function renderPanel() {
    if (c.phase === 'play') { $('c-panel').innerHTML = ''; return; }
    const head = '<div class="note ok"><h3>' + T('Case solved!', 'Kes selesai!') + '</h3><p>' +
      (c.wrong ? T('You got there with ' + c.wrong + ' wrong answer' + (c.wrong > 1 ? 's' : '') + ' — mistakes cost nothing here.', 'Anda berjaya walaupun ada ' + c.wrong + ' jawapan salah. Kesilapan tidak merugikan anda di sini.')
        : T('Every answer right first time.', 'Semua jawapan betul pada cubaan pertama.')) + '</p></div>';
    if (c.phase === 'check') {
      const qc = quickCheck();
      $('c-panel').innerHTML = head + '<div class="note"><h3>' + T('Quick check', 'Semakan pantas') + ' <span class="pill new">+20 XP</span></h3><p>' + qc.q + '</p>' +
        '<div class="opts">' + qc.opts.map(o => '<button class="opt" data-opt="' + o[0] + '">' + o[1] + '</button>').join('') + '</div><div id="c-qc-out"></div></div>';
      $('c-panel').querySelectorAll('[data-opt]').forEach(b => b.addEventListener('click', () => answerCheck(b.dataset.opt)));
      return;
    }
    $('c-panel').innerHTML = head + xpCardHtml(2, c.i, c.xp);
    wireXp($('c-panel'), 2, c.i);
  }

  function answerCheck(pick) {
    const qc = quickCheck(), ok = pick === qc.answer;
    c.reasoning = ok;
    $('c-panel').querySelectorAll('[data-opt]').forEach(b => {
      b.disabled = true;
      if (b.dataset.opt === qc.answer) b.classList.add('right');
      else if (b.dataset.opt === pick) b.classList.add('wrong');
    });
    $('c-qc-out').innerHTML = '<p style="margin:12px 0;">' + (ok ? T('Right — ', 'Betul. ') : T('Not quite — ', 'Belum tepat. ')) + qc.why() + '</p>' +
      '<button class="btn sm" id="c-score">' + T('See my XP', 'Lihat XP saya') + '</button>';
    $('c-score').addEventListener('click', award);
  }

  function award() {
    const parts = [
      ['correct', T('Case solved', 'Kes selesai'), 60],
      ['reasoning', T('Quick check', 'Semakan pantas'), c.reasoning ? 20 : 0],
      ['nohint', T('No hint or Learn', 'Tanpa petunjuk atau Belajar'), (c.hints || c.learn) ? 0 : 10],
      ['speed', T('Speed · under ', 'Kelajuan · bawah ') + c.L.target + ' s (' + c.solveTime + ' s)', c.solveTime <= c.L.target ? 10 : 0]
    ];
    if (c.learn && !c.learnAuto) parts.push(['learn', T('Used Learn', 'Guna Belajar'), -10]);
    c.xp = finishLevel(2, c.i, parts, c.solveTime, c.hints, c.learn);
    const badges = ['first_connection'];
    if (!c.hints && !c.learn) { st.cleanCases = (st.cleanCases || 0) + 1; if (st.cleanCases >= 5) badges.push('sharp_detective'); }
    giveBadges(badges);
    c.phase = 'xp';
    renderPanel();
  }

  /* ============================================================
     Discover — fill the degree table, then name the rule
     ============================================================ */
  let dz = null;
  function renderDiscover() {
    const g = LEVELS[0].g;
    if (!dz) dz = { deg: {}, edges: null, pick: null };
    const allDeg = g.nodes.every(v => dz.deg[v.id] === degree(g, v.id));
    const edgesOk = dz.edges === g.edges.length;
    const answered = dz.pick !== null || st.discovered[2];
    const pick = dz.pick || (st.discovered[2] ? 'b' : null);

    portrait = false;
    let html = '<div class="badge">' + T('World 2 · Discover', 'Dunia 2 · Temui') + '</div>' +
      '<h1>' + T('What do you <span class="script">notice?</span>', 'Apa yang anda <span class="script">perasan?</span>') + '</h1>' +
      '<p>' + T('This is the map from Level 1. Fill in the degree of each place, then count the corridors.', 'Ini peta daripada Tahap 1. Isikan darjah setiap tempat, kemudian kira koridornya.') + '</p>' +
      '<div class="disc-grid"><div class="board"><svg viewBox="0 0 640 400">' + svgFor(g, {}) + '</svg></div><div>' +
      '<table class="degtab"><tr><th>' + T('Place', 'Tempat') + '</th><th class="num">' + T('Degree', 'Darjah') + '</th></tr>' +
      g.nodes.map(v => {
        const ok = dz.deg[v.id] === degree(g, v.id);
        return '<tr><td>' + nm(v.id) + '</td><td class="num"><input class="cell' + (ok ? ' ok' : '') + '" data-v="' + v.id + '" inputmode="numeric" maxlength="1" value="' + (dz.deg[v.id] != null ? dz.deg[v.id] : '') + '"' + (ok ? ' readonly' : '') + ' aria-label="' + T('Degree of ', 'Darjah ') + nm(v.id) + '"></td></tr>';
      }).join('') +
      '<tr class="sum"><td>' + T('Sum of degrees', 'Hasil tambah darjah') + '</td><td class="num">' + (allDeg ? degSum(g) : '?') + '</td></tr>' +
      '<tr><td>' + T('Number of corridors', 'Bilangan koridor') + '</td><td class="num">' +
      (allDeg ? '<input class="cell' + (edgesOk ? ' ok' : '') + '" data-e="1" inputmode="numeric" maxlength="2" value="' + (dz.edges != null ? dz.edges : '') + '"' + (edgesOk ? ' readonly' : '') + '>' : '?') +
      '</td></tr></table></div></div>';

    if (allDeg && edgesOk) {
      const opts = [
        ['a', T('The sum of degrees equals the number of corridors.', 'Hasil tambah darjah sama dengan bilangan koridor.')],
        ['b', T('The sum of degrees is 2 × the number of corridors.', 'Hasil tambah darjah ialah 2 × bilangan koridor.')],
        ['c', T('The sum of degrees is 2 × the number of places.', 'Hasil tambah darjah ialah 2 × bilangan tempat.')]
      ];
      html += '<div class="sec-title" style="margin-top:24px;">' + T('Which is true?', 'Yang manakah benar?') + '</div>' +
        '<div class="opts">' + opts.map(o => '<button class="opt' + (answered ? (o[0] === 'b' ? ' right' : o[0] === pick ? ' wrong' : '') : '') + '" data-pick="' + o[0] + '"' + (answered ? ' disabled' : '') + '>' + o[1] + '</button>').join('') + '</div>';
    }

    if (answered) {
      const why = pick === 'b' ? T('Exactly. Each corridor has two ends, so it adds 1 to two places — 2 to the total.', 'Tepat sekali. Setiap koridor ada dua hujung, jadi ia menambah 1 pada dua tempat. Ini menambah 2 kepada jumlah.')
        : pick === 'a' ? T('Look again: 12 is not 6. Each corridor is counted at both of its ends.', 'Lihat semula: 12 bukan 6. Setiap koridor dikira pada kedua-dua hujungnya.')
          : T('There are 5 places, and 2 × 5 = 10, not 12. It is the corridors that matter.', 'Ada 5 tempat, dan 2 × 5 = 10, bukan 12. Bilangan koridor yang penting, bukan bilangan tempat.');
      const rows = LEVELS.filter(L => L.g).map((L, k) => '<tr><td>' + T('Level ', 'Tahap ') + (k + 1) + '</td><td class="num">' + degSum(L.g) + '</td><td class="num">' + L.g.edges.length + '</td><td class="num">' + (2 * L.g.edges.length) + '</td></tr>').join('');
      const term = (a, b, d1, d2) => '<div class="tcard"><b>' + T(a, b) + '</b><i>' + T(b, a) + '</i><span>' + T(d1, d2) + '</span></div>';
      html += '<p style="margin-top:16px;"><b class="ink">' + why + '</b></p>';
      if (st.discovered[2]) {
        html += '<p>' + T('It works on every map you solved — even Level 3, where the loop adds 2 to one place:', 'Ia berlaku pada setiap peta yang anda selesaikan. Ini termasuk Tahap 3, iaitu apabila gelung menambah 2 pada satu tempat:') + '</p>' +
          '<table><tr><th>' + T('Map', 'Peta') + '</th><th class="num">' + T('Sum of degrees', 'Hasil tambah darjah') + '</th><th class="num">' + T('Corridors', 'Koridor') + '</th><th class="num">2 × ' + T('corridors', 'koridor') + '</th></tr>' + rows + '</table>' +
          '<div class="sec-title" style="margin-top:22px;">' + T('Now it has a name', 'Kini ia ada nama') + '</div><div class="terms">' +
          term('Degree', 'Darjah', 'The number of edges touching a vertex. A loop counts 2.', 'Darjah ialah bilangan tepi yang menyentuh sesuatu bucu. Gelung dikira 2.') +
          term('Sum of degrees = 2 × edges', 'Hasil tambah darjah = 2 × bilangan tepi', 'True for every graph, because each edge has two ends.', 'Ini benar bagi setiap graf kerana setiap tepi ada dua hujung.') +
          term('Simple graph', 'Graf mudah', 'A graph with no loops and no multiple edges.', 'Graf mudah ialah graf tanpa gelung dan tanpa berbilang tepi.') +
          '</div>';
      }
      html += '<div class="row" style="margin-top:24px;"><button class="btn" id="btn-disc-map">' + T('Back to map', 'Kembali ke peta') + '</button>' +
        '<span class="muted">' + (st.discovered[2] ? T('+20 XP for discovering', '+20 XP kerana menemui') : '') + '</span></div>';
    }

    $('screen-discover').innerHTML = html;
    $('screen-discover').querySelectorAll('input[data-v]').forEach(inp => inp.addEventListener('input', () => {
      const v = inp.dataset.v, x = parseInt(inp.value, 10);
      if (isNaN(x)) return;
      dz.deg[v] = x;
      if (x !== degree(g, v)) { inp.classList.add('bad'); SFX.play('wrong'); return; }
      renderDiscover();
      const nextBox = $('screen-discover').querySelector('input:not([readonly])');
      if (nextBox) nextBox.focus();
    }));
    const ei = $('screen-discover').querySelector('input[data-e]');
    if (ei) ei.addEventListener('input', () => {
      const x = parseInt(ei.value, 10);
      if (isNaN(x)) return;
      dz.edges = x;
      if (x === g.edges.length) renderDiscover();
      else if (ei.value.length >= String(g.edges.length).length) { ei.classList.add('bad'); SFX.play('wrong'); }
    });
    $('screen-discover').querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => {
      dz.pick = b.dataset.pick;
      if (dz.pick === 'b' && !st.discovered[2]) { st.discovered[2] = true; save(); }
      renderDiscover();
      if (dz.pick !== 'b') setTimeout(() => { dz.pick = null; renderDiscover(); }, 4200);
    }));
    const back = $('btn-disc-map');
    if (back) back.addEventListener('click', () => { dz = null; renderMap(); show('map'); });
  }

  /* ============================================================
     Wiring (runs once the DOM is there)
     ============================================================ */
  function wire() {
    $('svg2').addEventListener('click', ev => {
      const t = ev.target.closest('[data-edge],[data-node]');
      if (!t) return;
      if (t.dataset.node) tapNode(t.dataset.node); else tapEdge(+t.dataset.edge);
    });
    $('svg2').addEventListener('keydown', ev => {
      const t = ev.target.closest('[data-node]');
      if (t && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); tapNode(t.dataset.node); }
    });
    $('c-hint').addEventListener('click', hint);
    $('c-learn').addEventListener('click', learnClicked);
    $('c-map').addEventListener('click', () => { clearInterval(timer); renderMap(); show('map'); });
    let rt = null;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(() => { if (current === 'case' && c && ($('svg2').parentElement.clientWidth < 560) !== portrait) draw(); }, 150);
    });
  }

  const api = {
    levels: LEVELS, SUM_LEVEL, start, render: () => c && render(), renderDiscover, wire,
    // for tests
    _: { degree, adjacent, fits, degSum, checkLevels, randomLevel, makeClues }
  };
  root.W2 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
