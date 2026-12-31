/**
 * GRAPH QUEST — Study mode (the 2027–2028 pre-test / post-test study)
 * ------------------------------------------------------------------
 * Turn it on with ?study=1 on the game link. The setting is kept on the
 * device, so a student who reloads the page without the link stays in
 * study mode; ?study=0 turns it off again.
 *
 *   ?study=1            study mode on
 *   ?post=40            the post-test opens 40 minutes after this student
 *                       submits the pre-test (default 40; 0 = only the
 *                       lecturer code opens it). Read only on the load that
 *                       first turns study mode on, so a student can't edit it later.
 *   ?extras=after       Daily Challenge, My Islands and Delivery Company:
 *                       after  = hidden until the post-test, then free play (default)
 *                       on     = shown all the time
 *                       off    = never shown
 *
 * What changes in study mode
 *   - The pre-test is compulsory, with no Skip, before any level.
 *   - The study route: Worlds 1–4 with 16 levels, 4 in each world (W1: 1, 2, 4, 5 ·
 *     W2: 1, 2, 3 and the study-only "Add up the degrees" · W3: 1, the study-only
 *     "Draw the road map", 2, 3 · W4: 1, the study-only "Part of the map", 2, 4),
 *     numbered 1… in each world. Progress is kept apart from normal play on the device.
 *   - The study test forms (tests.js STUDY_FORMS).
 *   - The post-test opens with the lecturer's code (teacher.html shows it)
 *     or after the set time; never after a number of levels. The survey
 *     follows it straight away.
 *   - Worlds 5–6, the Boss Level and the extras are free play after the
 *     post-test.
 *   - Individual play: no Group box, no team or class board.
 *   - Lives (hearts) are always off.
 *   - Every attempt row carries game_version STUDY_VERSION. Keep it frozen
 *     for the whole study; if the study build ever has to change, give it a
 *     new number and write down why.
 *   - World 3: a valid route that is not the shortest is logged as
 *     correct = false, so "correct" means "found the shortest route".
 *
 * Loaded first, before lives.js, so lives can read it. It defines
 * window.STUDY only; the shell and tests.js call it.
 */
(function (root) {
  'use strict';

  const STUDY_VERSION = '107';     // the frozen study build: the 16-level route (106 was the unreleased 13-level build); fits the collector's 1–3 digits
  const NORMAL_VERSION = '6';      // normal play on this build: v5 + World 2 rebuild + Learn offer
  const KEY = 'gq_study';
  const DEFAULT_POST_MIN = 40;

  /* The study route: original level numbers kept in each core world. */
  // World 2 goes easy → hard, one idea each: degree, find by degree, loops and multiple
  // edges, then 'sum' = the study-only level "Add up the degrees" (world2.js SUM_LEVEL).
  // 'draw' and 'sub' are the study-only levels in studylevels.js: Draw the road map (World 3) and Part of the map (World 4).
  const ROUTE = { 1: [1, 2, 4, 5], 2: [1, 2, 3, 'sum'], 3: [1, 'draw', 2, 3], 4: [1, 'sub', 2, 4] };
  const STUDY_ONLY = { sum: 'SUM_LEVEL', draw: 'DRAW_LEVEL', sub: 'SUB_LEVEL' };

  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } };
  const write = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { } };

  let cfg = read() || { on: false, post: DEFAULT_POST_MIN, extras: 'after' };
  try {
    const q = new URLSearchParams(location.search);
    const turningOn = q.get('study') === '1' && !cfg.on;
    if (q.get('study') === '1') cfg.on = true;
    if (q.get('study') === '0') cfg.on = false;
    // the session settings are fixed by the first study link; later edits to the address are ignored
    if (turningOn || !cfg.on) {
      const p = q.get('post');
      cfg.post = p != null && /^\d{1,3}$/.test(p) ? +p : DEFAULT_POST_MIN;
      const x = q.get('extras');
      cfg.extras = ['after', 'on', 'off'].includes(x) ? x : 'after';
    }
    if (q.has('study') || q.has('post') || q.has('extras')) write(cfg);
  } catch (e) { }

  const state = () => (typeof st === 'object' && st) ? st : {};
  const tests = () => state().tests || [];
  const preTaken = () => tests().some(r => r.test === 'pre' && !r.skipped);
  const postTaken = () => tests().some(r => r.test === 'post');

  /** Free play (bonus worlds, Boss) begins once the post-test is in. */
  const free = () => !cfg.on || postTaken();
  /** Daily Challenge, My Islands, Delivery Company. */
  const extras = () => !cfg.on || cfg.extras === 'on' || (cfg.extras === 'after' && postTaken());

  /** Cut each core world down to the study route. The arrays are the worlds'
   *  own LEVELS, changed in place, so every world sees the same levels. */
  const pick = (WORLD, w, n) => { const W = WORLD[w]; return !W ? null : STUDY_ONLY[n] ? W[STUDY_ONLY[n]] : (W.levels && W.levels._study ? W.levels[ROUTE[w].indexOf(n)] : W.levels && W.levels[n - 1]); };
  /** The route levels that are not there, as 'world-level' (empty = the route is whole). A level is never dropped
   *  silently: the shell checks this before anything starts. partial = only the worlds given are checked. */
  function routeMissing(WORLD, partial) {
    const out = [];
    Object.keys(ROUTE).forEach(w => {
      if (partial && !WORLD[w]) return;
      ROUTE[w].forEach(n => { if (!pick(WORLD, w, n)) out.push(w + '-' + n); });
      const arr = WORLD[w] && WORLD[w].levels;
      if (arr && arr._study && arr.length !== ROUTE[w].length) out.push(w + '-count');
    });
    return out;
  }
  function trim(WORLD) {
    if (!cfg.on) return;
    if (routeMissing(WORLD).length) return;          // left as it is; the shell stops and shows the load message
    Object.keys(ROUTE).forEach(w => {
      const arr = WORLD[w] && WORLD[w].levels;
      if (!arr || arr._study) return;
      const keep = ROUTE[w].map(n => STUDY_ONLY[n] ? WORLD[w][STUDY_ONLY[n]] : arr[n - 1]);
      keep.forEach((L, i) => { L.studyFrom = ROUTE[w][i]; });
      arr.splice(0, arr.length, ...keep);
      Object.defineProperty(arr, '_study', { value: true });
    });
  }

  /* ---------- the lecturer's code: 4 digits, new each day, per class ---------- */
  function ymd(d) { d = d || new Date(); const p = x => String(x).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function code(classCode, day) {
    const base = String(classCode || '').trim().toUpperCase().replace(/\s+/g, '').split('-')[0];
    let h = 0x811c9dc5;
    const s = 'graphquest-study|' + base + '|' + (day || ymd());
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return String(1000 + (h % 9000));
  }

  /* ---------- when the post-test opens ---------- */
  function notePre() { if (cfg.on && !state().studyPreAt) { state().studyPreAt = Date.now(); if (typeof save === 'function') save(); } }
  function opensAt() {
    const t = state().studyPreAt;
    return cfg.on && cfg.post > 0 && t ? t + cfg.post * 60000 : 0;
  }
  function postUnlocked() {
    if (!cfg.on) return false;
    if (state().studyPostOpen) return true;
    const at = opensAt();
    return !!at && Date.now() >= at;
  }
  /** The student types the code the lecturer reads out. */
  function tryCode(v) {
    if (String(v || '').trim() !== code(state().classCode)) return false;
    state().studyPostOpen = Date.now();
    if (typeof save === 'function') save();
    return true;
  }
  function opensAtText() {
    const at = opensAt();
    if (!at) return '';
    const d = new Date(at), p = x => String(x).padStart(2, '0');
    return p(d.getHours()) + ':' + p(d.getMinutes());
  }

  root.STUDY = {
    get on() { return cfg.on; },
    get post() { return cfg.post; },
    get extrasSetting() { return cfg.extras; },
    VERSION: STUDY_VERSION, NORMAL_VERSION, ROUTE, STUDY_ONLY,
    version: () => cfg.on ? STUDY_VERSION : NORMAL_VERSION,
    trim, routeMissing, free, extras, preTaken, postTaken, notePre, postUnlocked, opensAt, opensAtText, tryCode, code, ymd
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.STUDY;
})(typeof window !== 'undefined' ? window : globalThis);
