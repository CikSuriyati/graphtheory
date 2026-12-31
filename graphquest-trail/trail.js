/**
 * GRAPH QUEST — the Trail Map look
 * ------------------------------------------------------------------
 * Pictures and small motions only. Nothing here reads or writes progress,
 * marks an answer, touches a timer or sends anything.
 *
 *   TRAIL.zone(o)      one world on the trail map (picture, name, level tiles, stamp)
 *   TRAIL.onShow(name) called by the shell when a screen opens (level look, story fold)
 *   TRAIL.lang()       called by the shell after the language changes
 *   TRAIL.fx(kind)     'right' | 'wrong' | 'win' — a short sign on the map of the level
 *
 * Level stops on the trail are square tiles; a vertex is always a circle,
 * so the map can never be read as a puzzle. All pictures are drawn here in
 * SVG: no image files, no outside requests.
 */
(function (root) {
  'use strict';

  const INK = '#17130c';
  const F = { ground: 'rgba(23,19,12,.08)', wall: '#ffd54a', wall2: '#fff', roof: INK, leaf: '#a2dd70', trunk: '#df876e', road: '#57514a', dash: '#ffd54a', win: '#fff', acc: '#ee6c34', acc2: '#7ca3f9', path: '#eef8e6', hill: 'rgba(162,221,112,.45)' };
  const A = k => 'fill="' + F[k] + '" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"';
  const LN = w => 'fill="none" stroke="' + INK + '" stroke-width="' + (w || 2) + '" stroke-linecap="round"';
  const GROUND = '<ellipse cx="80" cy="99" rx="78" ry="10" fill="' + F.ground + '"/>';

  /* The page has an old rule that empties every svg path; the pictures state their fill as a style so that they stay filled. */
  const filled = html => html.replace(/<path ([^>]*?)fill="([^"]+)"/g, '<path $1style="fill:$2"');

  function tree(x, y, k) {
    return '<rect x="' + (x - 2 * k) + '" y="' + (y - 14 * k) + '" width="' + 4 * k + '" height="' + 14 * k + '" fill="' + F.trunk + '"/>' +
      '<path d="M' + x + ' ' + (y - 52 * k) + ' L' + (x + 13 * k) + ' ' + (y - 28 * k) + ' H' + (x + 7 * k) + ' L' + (x + 16 * k) + ' ' + (y - 10 * k) + ' H' + (x - 16 * k) + ' L' + (x - 7 * k) + ' ' + (y - 28 * k) + ' H' + (x - 13 * k) + ' Z" ' + A('leaf') + '/>';
  }
  function palm(x, y, k) {
    const tx = x - 2 * k, ty = y - 44 * k;
    let o = '<path d="M' + x + ' ' + y + ' q' + 6 * k + ' ' + (-22 * k) + ' ' + (-2 * k) + ' ' + (-44 * k) + '" fill="none" stroke="' + F.trunk + '" stroke-width="' + 4.5 * k + '" stroke-linecap="round"/>';
    [[-26, 6], [-19, -13], [1, -22], [20, -12], [26, 7]].forEach(d => {
      const ex = tx + d[0] * k, ey = ty + d[1] * k, mx = (tx + ex) / 2, my = (ty + ey) / 2, len = Math.hypot(d[0], d[1]), nx = -d[1] / len * 8 * k, ny = d[0] / len * 8 * k;
      o += '<path d="M' + tx + ' ' + ty + ' Q' + (mx + nx) + ' ' + (my + ny - 4 * k) + ' ' + ex + ' ' + ey + ' Q' + (mx - nx * .2) + ' ' + (my - ny * .2 + 1) + ' ' + tx + ' ' + ty + 'Z" ' + A('leaf') + '/>';
    });
    return o;
  }
  const wave = (y, c) => '<path d="M0 ' + y + ' q10 -7 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 V104 H0Z" fill="' + c + '"/>';

  /* One picture for each world: 1 rainforest maze · 2 school · 3 highway · 4 kampung · 5 river bridges · 6 paint workshop · 7 lighthouse */
  const SCENE = {
    1: () => '<path d="M96 60 a26 26 0 0 1 52 0Z" fill="#ffd54a"/><path d="M0 92 Q36 50 84 62 Q128 44 160 78 V98 H0Z" fill="#cfe8b4"/>' + GROUND + tree(22, 96, 1) + tree(142, 96, 1.05) + tree(122, 80, .7) + tree(40, 80, .65) +
      '<rect x="46" y="54" width="70" height="44" rx="7" ' + A('leaf') + '/>' +
      '<path d="M81 98 V86 H60 V66 H81 V76 H102 V54" fill="none" stroke="' + F.path + '" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M102 54 V30" ' + LN() + '/><path d="M102 30 L120 36 L102 43Z" ' + A('acc') + '/>',
    2: () => '<path d="M0 98 Q40 70 86 80 Q130 68 160 90 V98Z" fill="#fbe7b0"/>' + GROUND + '<rect x="26" y="54" width="112" height="44" ' + A('wall') + '/><path d="M20 54 H144 L134 38 H30Z" ' + A('roof') + '/>' +
      '<path d="M60 54 L82 24 L104 54Z" ' + A('acc2') + '/><rect x="78" y="38" width="8" height="8" ' + A('win') + '/>' +
      [34, 50, 104, 120].map(x => '<rect x="' + x + '" y="63" width="10" height="13" ' + A('win') + '/>').join('') +
      '<rect x="73" y="70" width="18" height="28" ' + A('roof') + '/>' +
      '<path d="M12 98 V40" ' + LN() + '/><path d="M12 40 L29 46 L12 53Z" ' + A('acc') + '/>' +
      '<path d="M118 98 v-9 h30 v9" ' + A('wall2') + '/>',
    3: () => '<path d="M0 82 Q28 44 58 70 Q88 34 122 66 Q144 50 160 82Z" fill="' + F.hill + '"/>' +
      '<rect x="0" y="80" width="160" height="22" rx="4" ' + A('road') + '/><path d="M8 91 H152" fill="none" stroke="' + F.dash + '" stroke-width="2.5" stroke-dasharray="9 8"/>' +
      '<rect x="46" y="52" width="42" height="26" rx="2" ' + A('acc') + '/><path d="M88 60 H102 L109 68 V78 H88Z" ' + A('wall') + '/><rect x="92" y="63" width="8" height="6" ' + A('win') + '/>' +
      '<rect x="52" y="75" width="12" height="10" rx="5" fill="' + INK + '"/><rect x="92" y="75" width="12" height="10" rx="5" fill="' + INK + '"/>' +
      '<path d="M138 80 V46" ' + LN(2.5) + '/><rect x="122" y="24" width="32" height="22" rx="3" ' + A('acc2') + '/><path d="M138 41 V30 M133 35 L138 29 L143 35" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="14" y="64" width="11" height="16" rx="2" ' + A('wall2') + '/>',
    4: () => '<path d="M0 98 Q30 62 80 72 Q126 58 160 86 V98Z" fill="#dcefc9"/>' + GROUND + palm(24, 98, 1.05) +
      '<path d="M52 78 V98 M64 78 V98 M88 78 V98 M100 78 V98" ' + LN(2.6) + '/>' +
      '<rect x="46" y="56" width="60" height="22" ' + A('wall') + '/><path d="M38 56 L76 24 L114 56Z" ' + A('roof') + '/>' +
      '<path d="M71 29 L81 19 M81 29 L71 19" ' + LN(2.2) + '/>' +
      '<rect x="70" y="61" width="12" height="17" ' + A('acc') + '/><rect x="52" y="62" width="10" height="9" ' + A('win') + '/><rect x="90" y="62" width="10" height="9" ' + A('win') + '/>' +
      '<path d="M82 78 L92 98 M76 78 L86 98" ' + LN(2) + '/>' +
      '<path d="M124 82 V98 M144 82 V98" ' + LN(2.4) + '/><rect x="118" y="66" width="32" height="16" ' + A('wall2') + '/><path d="M113 66 L134 48 L155 66Z" ' + A('roof') + '/>',
    5: () => wave(78, '#c9d9fb') + wave(88, '#aec5f7') +
      '<path d="M6 74 Q80 18 154 74 V62 Q80 6 6 62Z" ' + A('trunk') + '/>' +
      '<path d="M34 55 V74 M58 42 V70 M80 38 V68 M102 42 V70 M126 55 V74" ' + LN(2.4) + '/>' +
      '<rect x="0" y="70" width="18" height="34" ' + A('leaf') + '/><rect x="142" y="70" width="18" height="34" ' + A('leaf') + '/>' +
      '<path d="M70 94 h22 l-5 8 h-12Z" ' + A('wall') + '/><path d="M81 94 V78 l11 12Z" ' + A('wall2') + '/>',
    6: () => GROUND + '<path d="M8 30 Q80 46 152 30" ' + LN(2) + '/>' +
      [[24, 33, 'acc'], [50, 37, 'wall'], [76, 39, 'leaf'], [102, 37, 'acc2'], [128, 33, 'trunk']].map(p => '<path d="M' + (p[0] - 8) + ' ' + p[1] + ' h16 l-8 17Z" ' + A(p[2]) + '/>').join('') +
      [[30, 'acc'], [62, 'leaf'], [94, 'acc2']].map(p => '<path d="M' + p[0] + ' 72 h28 l-3 26 h-22Z" ' + A('wall2') + '/><rect x="' + (p[0] - 2) + '" y="66" width="32" height="8" rx="2" ' + A(p[1]) + '/>').join('') +
      '<rect x="132" y="50" width="7" height="48" rx="2" ' + A('wall') + '/><path d="M129 50 h13 l-2 -14 h-9Z" ' + A('roof') + '/>',
    7: () => wave(84, '#c9d9fb') + wave(93, '#aec5f7') +
      '<path d="M28 90 Q50 66 80 70 Q116 64 134 90Z" ' + A('wall2') + '/>' +
      '<path d="M68 78 L72 30 H90 L94 78Z" ' + A('win') + '/><path d="M70.4 54 H91.6 L92.8 66 H69.2Z" fill="' + F.acc + '"/>' +
      '<rect x="71" y="16" width="20" height="14" ' + A('dash') + '/><path d="M66 16 L81 3 L96 16Z" ' + A('roof') + '/>' +
      '<path d="M96 22 L150 10 V36Z" fill="#ffd54a" opacity=".35"/>'
  };
  /* ============================================================
     The land behind the trail: one landscape from the rainforest hills to the sea.
     Soft filled shapes only (no outlines, no circles on a line), every colour light
     enough for the text that sits on it. Decoration: it answers nothing.
     ============================================================ */
  const GROUNDS = { 1: '#e3f3d4', 2: '#fff7e0', 3: '#fdeee7', 4: '#eef8e6' };   // the colours of the chosen design, in its order
  const stretch = (cls, vb, body) => '<svg class="' + cls + '" viewBox="' + vb + '" preserveAspectRatio="none" focusable="false">' + body + '</svg>';
  const bit = (cls, css, vb, body) => '<svg class="tl-d ' + cls + '" style="' + css + '" viewBox="' + vb + '" focusable="false">' + body + '</svg>';
  const cloud = (css, cls) => bit(cls || '', css, '0 0 60 24', '<path d="M8 22 a8 8 0 0 1 2 -15.6 a12 12 0 0 1 22 -1.4 a9 9 0 0 1 14 5 a6.5 6.5 0 0 1 4 12Z" fill="#fff" opacity=".9"/>');
  const bush = (css, c, cls) => bit(cls || '', css, '0 0 60 30', '<path d="M4 30 a11 11 0 0 1 9 -17 a13 13 0 0 1 24 -3 a11 11 0 0 1 16 9 a8 8 0 0 1 3 11Z" fill="' + c + '"/>');
  const pines = (css, cls) => bit(cls || '', css, '0 0 70 60', [[14, 60, 1], [36, 60, 1.25], [56, 60, .85]].map(t =>
    '<rect x="' + (t[0] - 2) + '" y="' + (t[1] - 10) + '" width="4" height="10" fill="#ecc0ae"/><path d="M' + t[0] + ' ' + (t[1] - 44 * t[2]) + ' l' + 12 * t[2] + ' ' + 36 * t[2] + ' h' + (-24 * t[2]) + 'Z" fill="#b7dd95"/>').join(''));
  const palms = (css, cls) => bit(cls || '', css, '0 0 70 60', [[20, 1], [50, .8]].map(t => {
    const x = t[0], k = t[1], ty = 60 - 40 * k;
    return '<path d="M' + x + ' 60 q' + 5 * k + ' ' + (-20 * k) + ' ' + (-1 * k) + ' ' + (-40 * k) + '" fill="none" stroke="#ecc0ae" stroke-width="' + 4 * k + '" stroke-linecap="round"/>' +
      [[-18, 6], [-12, -10], [2, -15], [14, -9], [18, 7]].map(d => '<path d="M' + x + ' ' + ty + ' q' + d[0] * k * .5 + ' ' + (d[1] * k - 7 * k) + ' ' + d[0] * k + ' ' + d[1] * k + ' q' + (-d[0] * k * .4) + ' ' + (-3 * k) + ' ' + (-d[0] * k) + ' ' + (-d[1] * k) + 'Z" fill="#b7dd95"/>').join('');
  }).join(''));
  /* World 1: a little sky, the far hills, then the near hill that carries the level tiles. Worlds 2–4 are one calm colour each. */
  const HILLS = {
    1: '<rect width="400" height="100" fill="#eaf0fe"/><path d="M0 50 C50 24 100 28 150 44 S250 14 310 32 S380 42 400 30 V100 H0Z" fill="#cfe8b4"/><path d="M0 84 C70 64 150 86 230 76 S340 62 400 78 V100 H0Z" fill="#e3f3d4"/>'
  };
  const DECOR = {
    1: () => cloud('left:8%;top:10px;width:70px', 'wide') + cloud('left:44%;top:12px;width:84px') + cloud('left:60%;top:40px;width:56px', 'wide') + pines('left:38%;bottom:22px;width:84px', 'wide') + pines('left:54%;bottom:12px;width:60px', 'wide'),
    2: () => cloud('right:10%;top:34px;width:60px', 'wide') + bush('right:22%;bottom:14px;width:74px', '#e3f3d4', 'wide') + bush('right:38%;bottom:8px;width:52px', '#cfe8b4', 'wide') + bush('right:4%;bottom:6px;width:60px', '#e3f3d4', 'wide'),
    3: () => cloud('left:14%;top:30px;width:56px', 'wide') + bush('left:42%;bottom:20px;width:70px', '#f8d8ca', 'wide') + bush('left:58%;bottom:10px;width:54px', '#f8d8ca', 'wide'),
    4: () => palms('right:30%;bottom:18px;width:86px', 'wide') + palms('right:50%;bottom:10px;width:60px', 'wide') + bush('right:8%;bottom:6px;width:64px', '#cfe8b4', 'wide')
  };
  const WAVE_TOP = 'M0 0H400V9C340 24 290 2 220 12S90 23 0 8Z';
  function land(n, joined) {
    return filled('<div class="tz-land" aria-hidden="true">' +
      '<div class="tl-box">' + stretch('tl-hills', '0 0 400 100', HILLS[n] || '') + (DECOR[n] ? DECOR[n]() : '') + '</div>' +
      (joined && GROUNDS[n - 1] ? stretch('tl-top', '0 0 400 24', '<path d="' + WAVE_TOP + '" fill="' + GROUNDS[n - 1] + '"/>') : '') +
      '</div>');
  }
  function scene(n) {
    return '<svg class="tz-pic" viewBox="0 0 160 104" aria-hidden="true" focusable="false">' + filled(SCENE[n] ? SCENE[n]() : '') + '</svg>';
  }

  /* The ink stamp on a cleared world: tilted, inked border, a tick. Decoration only (the pill already says "Cleared"). */
  function stamp(fresh) {
    return '<svg class="tz-stamp' + (fresh ? ' fresh' : '') + '" viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
      '<g transform="rotate(-10 32 32)" fill="none" stroke="#a63d22" stroke-linecap="round" stroke-linejoin="round">' +
      '<rect x="5" y="5" width="54" height="54" rx="12" fill="rgba(255,253,251,.86)" stroke-width="4" stroke-dasharray="46 3 30 2 58 4"/>' +
      '<rect x="11.5" y="11.5" width="41" height="41" rx="8" stroke-width="1.6" stroke-dasharray="20 2 34 3"/>' +
      '<path d="M20 33 L29 42 L45 22" stroke-width="6.5"/></g></svg>';
  }

  /**
   * One world on the trail.
   * o: { n, color, name, topic, pill (html), steps (html of the level buttons), extra (html under the tiles),
   *      locked, cleared, recommended, done, total, rev (tiles run right to left), link ('' | 'todo' | 'done'),
   *      fresh (the stamp lands now), inner (ready-made card html, used for the Boss) }
   */
  function zone(o) {
    const frac = !o.total || !o.done ? 0 : o.total === 1 ? 1 : Math.max(0, (o.done - 1) / (o.total - 1));
    const cls = 'tz tz-' + o.n + (o.locked ? ' locked' : ' open') + (o.cleared ? ' cleared' : '') + (o.rev ? ' rev' : '') + (o.recommended ? ' recommended' : '');
    const body = o.inner || ('<div class="world ' + (o.locked ? 'locked' : 'open') + (o.recommended ? ' recommended' : '') + (o.cleared ? ' cleared' : '') + '">' +
      '<div class="n" style="background:' + o.color + '">' + o.n + '</div><h3>' + o.name + '</h3><div class="topic">' + o.topic + '</div>' + (o.pill || '') +
      (o.steps ? '<div class="steps">' + o.steps + '</div>' : '') + (o.extra || '') + '</div>');
    return '<div class="' + cls + '" style="--wc:' + o.color + ';--done:' + frac.toFixed(3) + '">' +
      land(o.n, !!o.link) +
      (o.link ? '<span class="tz-link ' + o.link + '" aria-hidden="true"></span>' : '') +
      '<div class="tz-art" aria-hidden="true">' + scene(o.n) + (o.cleared ? stamp(o.fresh) : '') + '</div>' + body + '</div>';
  }

  /* ============================================================
     Level screens: the world's look, and the story that folds away
     ============================================================ */
  const LEVEL_SCREENS = { level: 3, case: 2, play: 0 };
  const T2 = (en, bm) => (typeof LANG !== 'undefined' && LANG === 'bm') ? bm : en;
  const reduced = () => !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const screenEl = name => document.getElementById('screen-' + name);
  const now = () => (typeof current !== 'undefined' ? current : '');

  function setStory(m, open) {
    m.classList.toggle('tm-open', open);
    const b = m.querySelector('.tm-story-btn');
    if (b) { b.setAttribute('aria-expanded', String(open)); b.innerHTML = T2('Story', 'Cerita') + ' <span aria-hidden="true">' + (open ? '▴' : '▾') + '</span>'; }
  }
  function prepare(name) {
    const sec = screenEl(name), m = sec && sec.querySelector('.mission');
    if (!m) return null;
    if (!m.querySelector('.tm-story')) {
      const h = m.querySelector('h2'), wrap = document.createElement('div'), btn = document.createElement('button');
      wrap.className = 'tm-story'; wrap.id = 'tm-story-' + name;
      Array.from(m.children).forEach(ch => { if (ch !== h) wrap.appendChild(ch); });
      btn.type = 'button'; btn.className = 'tm-story-btn'; btn.setAttribute('aria-controls', wrap.id);
      btn.addEventListener('click', ev => { ev.stopPropagation(); setStory(m, !m.classList.contains('tm-open')); });
      m.appendChild(btn); m.appendChild(wrap);
    }
    return m;
  }
  function onShow(name) {
    const lvl = name in LEVEL_SCREENS;
    document.body.classList.toggle('tm-lvl', lvl);
    if (!lvl) return;
    const sec = screenEl(name);
    if (LEVEL_SCREENS[name]) sec.dataset.world = LEVEL_SCREENS[name];
    const m = prepare(name);
    if (m) setStory(m, true);                       // a level opens with its story in full
    watch(sec);
  }
  /* On a phone a short question stays in view under the level bar while the graph is scrolled,
     so the question and the graph are read together. A long one (a worked example) scrolls as before. */
  let seen = null;
  function pin() {
    const name = now();
    if (!(name in LEVEL_SCREENS)) return;
    const sec = screenEl(name), head = sec.querySelector('.lvl-head'), ask = sec.querySelector('#c-ask, #p-ask');
    if (head) sec.style.setProperty('--tm-head', head.offsetHeight + 'px');
    if (ask) ask.classList.toggle('tm-pin', ask.offsetHeight > 0 && ask.offsetHeight <= Math.min(210, root.innerHeight * 0.27));
  }
  function watch(sec) {
    if (seen) seen.disconnect();
    if (!root.ResizeObserver) return pin();
    seen = new root.ResizeObserver(pin);
    sec.querySelectorAll('.lvl-head, #c-ask, #p-ask').forEach(el => seen.observe(el));
    pin();
  }
  function lang() {
    Object.keys(LEVEL_SCREENS).forEach(name => { const sec = screenEl(name), m = sec && sec.querySelector('.mission'); if (m && m.querySelector('.tm-story-btn')) setStory(m, m.classList.contains('tm-open')); });
  }
  /* On a phone the open story lies over the top of the level (nothing moves when it folds).
     It folds after the first tap anywhere; a tap on the story itself only folds it. */
  document.addEventListener('click', ev => {
    const name = now();
    if (!(name in LEVEL_SCREENS)) return;
    const m = screenEl(name).querySelector('.mission.tm-open');
    if (!m || (ev.target.closest && ev.target.closest('.tm-story-btn'))) return;
    if (root.matchMedia && !root.matchMedia('(max-width: 600px)').matches) return;   // wide screens keep the story in view
    setStory(m, false);
  });

  /* ============================================================
     Feedback: a short sign on the board. Never in the way of a tap, never a timer of the game.
     ============================================================ */
  const SIGN = { right: '✓', wrong: '✕', win: '⚑' };
  function fx(kind) {
    const name = now();
    if (!(name in LEVEL_SCREENS) || reduced() || !SIGN[kind]) return;
    const board = screenEl(name).querySelector('.board');
    if (!board) return;
    board.querySelectorAll('.tm-fx').forEach(el => el.remove());
    const el = document.createElement('span');
    el.className = 'tm-fx ' + kind; el.setAttribute('aria-hidden', 'true'); el.textContent = SIGN[kind];
    board.appendChild(el);
    board.classList.remove('tm-right', 'tm-wrong', 'tm-win'); void board.offsetWidth; board.classList.add('tm-' + kind);
    const off = () => { el.remove(); board.classList.remove('tm-' + kind); };
    el.addEventListener('animationend', off, { once: true });
    setTimeout(off, 1400);
  }
  /* The game already plays a sound at these moments (even when muted the call is made): show the sign with it. */
  if (root.SFX && typeof root.SFX.play === 'function') {
    const play = root.SFX.play;
    root.SFX.play = function (kind) { try { fx(kind); } catch (e) { } return play.apply(this, arguments); };
  }

  root.TRAIL = { zone: zone, scene: scene, stamp: stamp, onShow: onShow, lang: lang, fx: fx };
})(typeof window !== 'undefined' ? window : globalThis);
