/**
 * GRAPH QUEST — fun layer: stars, confetti, the lorry drive, the Daily Challenge
 * ------------------------------------------------------------------
 * Every reward here is earned by the maths, never by speed alone:
 * One star for each goal (they are separate, not tiers):
 *   ★ clear the level (the game only clears a level on the best answer)
 *   ★ the quick check right (the idea, not just the answer)
 *   ★ no Hint or Learn, and under the target time
 * The XP card lists the three goals with ticks, so a student sees which one to replay for.
 * The stars read the XP parts every world already builds
 * (['correct'|'reasoning'|'nohint'|'speed'|'learn', label, xp]).
 *
 * The Daily Challenge is one new shortest-route map a day, the same for the
 * whole class (seeded by date + class code). It stays on this device: it is
 * not sent to the results Sheet, so the teacher's data is unchanged.
 *
 * Uses the shell's helpers (T, SFX) only when called.
 */
(function (root) {
  'use strict';

  const reduced = () => !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const partXp = (parts, k) => { const p = parts.find(x => x[0] === k); return p ? p[2] : 0; };

  /* ---------- stars ---------- */
  function stars(parts) {
    return 1 + (partXp(parts, 'reasoning') > 0 ? 1 : 0) + (partXp(parts, 'nohint') > 0 && partXp(parts, 'speed') > 0 ? 1 : 0);
  }

  /** The three goals with ticks, so a student knows what to replay for. */
  function goals(parts) {
    const why = parts.find(x => x[0] === 'reasoning');            // each world names its own: quick check, prediction, right tool
    return [
      [true, T('Best answer', 'Jawapan terbaik')],
      [partXp(parts, 'reasoning') > 0, why ? why[1] : T('Quick check right', 'Semakan pantas betul')],
      [partXp(parts, 'nohint') > 0 && partXp(parts, 'speed') > 0, T('No hint, beat the clock', 'Tanpa petunjuk, kalahkan masa')]
    ];
  }

  function row(n, cls) {
    return '<span class="stars ' + (cls || '') + '" role="img" aria-label="' + n + T(' of 3 stars', ' daripada 3 bintang') + '">' +
      [0, 1, 2].map(i => '<i class="' + (i < n ? 'on' : 'off') + '" style="animation-delay:' + (0.25 + i * 0.32) + 's">★</i>').join('') + '</span>';
  }

  /** The block at the top of an XP card. x = { parts, stars, prevStars }. */
  function starCard(x) {
    const g = goals(x.parts);
    const better = x.stars > (x.prevStars || 0) && x.prevStars;
    const gained = x.practice ? 0 : x.stars - (x.prevStars || 0);           // every new star is a pearl for My Islands
    return '<div class="star-card">' + row(x.stars, 'big pop') +
      '<ul class="star-goals">' + g.map(([ok, label]) => '<li class="' + (ok ? 'ok' : '') + '">' + (ok ? '★' : '☆') + ' ' + label + '</li>').join('') + '</ul>' +
      (better ? '<div class="star-better">' + T('New star record!', 'Rekod bintang baharu!') + '</div>' :
        x.stars < 3 ? '<div class="star-hint">' + T('Replay to collect every star.', 'Main semula untuk kumpul semua bintang.') + '</div>' : '') +
      (gained > 0 && (!window.STUDY || window.STUDY.extras()) ? '<div class="star-pearls"><span class="pearl-dot"></span>+' + gained + T(gained === 1 ? ' pearl' : ' pearls', ' mutiara') + T(' for your islands', ' untuk pulau anda') + '</div>' : '') +
      '</div>';
  }

  /** Small star row for a level button on the map. */
  /* The level button's own aria-label names the stars, so this row is hidden from screen readers. */
  const mini = n => '<span class="mini-stars" aria-hidden="true">' + '★'.repeat(n) + '<span class="off">' + '★'.repeat(3 - n) + '</span></span>';

  /** Plays the rising star chimes in time with the star pop animation. */
  function chime(n) {
    for (let i = 0; i < n; i++) setTimeout(() => root.SFX && SFX.play('star', i), 250 + i * 320);
  }

  /* ---------- confetti ---------- */
  const COLOURS = ['#ee6c34', '#ffd54a', '#a2dd70', '#7aa7ff', '#ff8fb1', '#17130c'];
  function confetti(power) {
    if (reduced() || !document.body) return;
    const c = document.createElement('canvas'), dpr = Math.min(2, root.devicePixelRatio || 1);
    const W = root.innerWidth, H = root.innerHeight;
    c.className = 'confetti'; c.width = W * dpr; c.height = H * dpr;
    c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    const ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
    const n = 40 + 45 * (power || 1), bits = [];
    for (let i = 0; i < n; i++) {
      const fromLeft = i % 2 === 0;
      bits.push({
        x: fromLeft ? -10 : W + 10, y: H * (0.55 + Math.random() * 0.3),
        vx: (fromLeft ? 1 : -1) * (4 + Math.random() * 7), vy: -(9 + Math.random() * 9),
        r: Math.random() * 6.3, vr: (Math.random() - 0.5) * 0.4,
        w: 6 + Math.random() * 6, h: 4 + Math.random() * 5, col: COLOURS[i % COLOURS.length]
      });
    }
    const t0 = performance.now();
    (function frame(t) {
      const k = (t - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      bits.forEach(b => {
        b.vy += 0.38; b.vx *= 0.99; b.x += b.vx; b.y += b.vy; b.r += b.vr;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r);
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, k - 1.4) / 0.6);
        ctx.fillStyle = b.col; ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); ctx.restore();
      });
      if (k < 2) requestAnimationFrame(frame); else c.remove();
    })(t0);
  }

  /* ---------- the lorry drives the route ---------- */
  /** Moves an SVG <text> (the 🚚) through pts [{x,y}…], then calls done. */
  function drive(el, pts, done) {
    if (!el || pts.length < 2 || reduced()) { done(); return; }
    const segs = [], dy = -25;
    let total = 0;
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); segs.push(d); total += d; }
    const ms = Math.min(2200, Math.max(900, total * 2.6));
    let reached = 0;
    const t0 = performance.now();
    (function frame(t) {
      let d = Math.min(1, (t - t0) / ms);
      d = d < 0.5 ? 2 * d * d : 1 - Math.pow(-2 * d + 2, 2) / 2;          // ease in-out
      let along = d * total, i = 0;
      while (i < segs.length - 1 && along > segs[i]) { along -= segs[i]; i++; }
      if (i > reached) { reached = i; root.SFX && SFX.play('tap'); }
      const f = segs[i] ? Math.min(1, along / segs[i]) : 1, A = pts[i], B = pts[i + 1];
      el.setAttribute('x', A.x + (B.x - A.x) * f);
      el.setAttribute('y', A.y + (B.y - A.y) * f + dy + Math.sin(t / 45) * 1.5);  // a little road bounce
      if (d < 1) requestAnimationFrame(frame); else done();
    })(t0);
  }

  /** A short wobble on a block element (the board) after a wrong answer. */
  function bump(el) {
    if (!el || reduced()) return;
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    el.addEventListener('animationend', () => el.classList.remove('bump'), { once: true });
  }

  /* ---------- Daily Challenge ---------- */
  const pad = x => String(x).padStart(2, '0');
  const dayKey = d => { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const seed = cls => hash('GQ-daily|' + (cls || '') + '|' + dayKey());

  /** Days in a row with a cleared daily, counting back from today (or yesterday, if today is still open). */
  function streak(daily) {
    daily = daily || {};
    const d = new Date();
    if (!daily[dayKey(d)]) d.setDate(d.getDate() - 1);
    let n = 0;
    while (daily[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  /** The last 7 days as dots, oldest first. */
  function week(daily) {
    const out = [], d = new Date();
    d.setDate(d.getDate() - 6);
    for (let i = 0; i < 7; i++) {
      const k = dayKey(d), r = (daily || {})[k];
      out.push('<span class="day' + (r ? ' on' : '') + (i === 6 ? ' today' : '') + '" title="' + k + '">' +
        d.toLocaleDateString(T('en-GB', 'ms-MY'), { weekday: 'narrow' }) + '</span>');
      d.setDate(d.getDate() + 1);
    }
    return '<div class="week">' + out.join('') + '</div>';
  }

  root.FUN = { stars, starCard, row, mini, chime, confetti, drive, bump, dayKey, seed, streak, week };
})(typeof window !== 'undefined' ? window : globalThis);
