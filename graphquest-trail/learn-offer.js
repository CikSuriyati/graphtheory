/**
 * GRAPH QUEST — the Learn offer
 * ------------------------------------------------------------------
 * In the pilot (3 Oct 2026) students made many wrong tries but rarely
 * opened Learn. So after 2 wrong tries on the same level, the game offers
 * the Learn note itself: "Open Learn" shows the working, and Learn opened
 * from this offer costs no XP (the no-hint bonus still goes, as for any help).
 *
 * A wrong try is an attempt row with correct = false, or a valid answer
 * that is not the best one (optimal = false), e.g. a longer route in World 3.
 * The count starts again each time a level is opened. Works in every world
 * that has a Learn button; normal play and study mode alike.
 *
 * The shell calls begin (a level opens), onAttempt (each row), adjustParts
 * (the XP card) and hide (the screen changes).
 */
(function (root) {
  'use strict';

  const AFTER = 2;
  const LEARN_BTN = { 1: 'w1-learn', 2: 'c-learn', 3: 'btn-learn', 4: 'w4-learn', 5: 'w5-learn', 6: 'w6-learn' };
  let key = '', wrong = 0, offered = false, used = '';
  let box = null, timer = 0;

  function begin(w, level) { key = w + '-' + level; wrong = 0; offered = false; used = ''; free(false); hide(); }
  /** While Learn from the offer is open, its "−10 XP" label is hidden (it costs nothing). */
  function free(on) { document.body.classList.toggle('learn-free', !!on); }

  function onAttempt(row) {
    if (row.world === 7) return;                         // the Boss Level has no Learn note
    const k = row.world + '-' + row.level;
    if (k !== key) { key = k; wrong = 0; offered = false; used = ''; free(false); }
    if (row.correct === false || row.optimal === false) {
      wrong++;
      if (wrong >= AFTER && !offered) { offered = true; const k0 = key; timer = setTimeout(() => { if (key === k0) offer(row.world); }, 700); }
    } else { hide(); }
  }

  /** Learn opened from the offer: no −10 XP on this level's card. */
  function adjustParts(w, i, parts) {
    const k = w + '-' + (i + 1);
    if (used !== k) return parts;
    used = ''; free(false);
    return parts.filter(p => p[0] !== 'learn');
  }

  function ensure() {
    if (box) return box;
    const css = document.createElement('style');
    css.textContent =
      '#learn-offer{position:fixed;left:50%;transform:translateX(-50%);bottom:max(16px,env(safe-area-inset-bottom,0px));z-index:45;width:min(460px,calc(100vw - 32px));' +
      'background:#fff;border:2px solid var(--ink,#17130c);border-radius:16px;box-shadow:0 4px 0 var(--ink,#17130c);padding:14px 16px;font:15px/1.45 "DM Sans",sans-serif;color:var(--ink,#17130c)}' +
      '#learn-offer.hidden{display:none}' +
      'body.learn-free .note h3 .pill.alert{display:none}' +
      '#learn-offer h3{margin:0 0 4px;font:800 17px Fraunces,Georgia,serif}' +
      '#learn-offer p{margin:0 0 10px;color:var(--ink-soft,#57514a)}' +
      '#learn-offer .row{display:flex;gap:8px;flex-wrap:wrap}' +
      '@media (prefers-reduced-motion:no-preference){#learn-offer:not(.hidden){animation:lo-in .25s ease-out}}' +
      '@keyframes lo-in{from{opacity:0;transform:translate(-50%,12px)}to{opacity:1;transform:translate(-50%,0)}}';
    document.head.appendChild(css);
    box = document.createElement('div');
    box.id = 'learn-offer'; box.className = 'hidden';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-labelledby', 'lo-h');
    document.body.appendChild(box);
    return box;
  }

  /** The Learn button showing now: the world's own, or the one of a study-only level (studylevels.js). */
  function learnBtn(w) {
    return [LEARN_BTN[w], 'slv-learn'].map(id => id && document.getElementById(id)).find(b => b && b.offsetParent !== null) || null;
  }

  function offer(w) {
    const btn = learnBtn(w);
    if (!btn || btn.disabled || btn.offsetParent === null) return;     // that level's screen is not showing
    const b = ensure();
    b.innerHTML = '<h3 id="lo-h">📖 ' + T('Two tries — want to see how it works?', 'Dua cubaan — mahu lihat cara menyelesaikannya?') + '</h3>' +
      '<p>' + T('The Learn note shows the working for this level. Opening it from here costs no XP.', 'Nota Belajar menunjukkan jalan kerja untuk tahap ini. Buka dari sini tanpa kehilangan XP.') + '</p>' +
      '<div class="row"><button class="btn sm" id="lo-open">' + T('Open Learn', 'Buka Belajar') + '</button>' +
      '<button class="btn ghost sm" id="lo-later">' + T('Not now', 'Bukan sekarang') + '</button></div>';
    b.className = '';
    document.getElementById('lo-open').addEventListener('click', () => {
      hide();
      const now = learnBtn(w);                                // the world may have redrawn its buttons
      if (now && !now.disabled) { used = key; free(true); now.click(); }
    });
    document.getElementById('lo-later').addEventListener('click', hide);
  }

  function hide() { if (box) box.className = 'hidden'; }
  /** A step was answered correctly (levels with several questions log no row for it): drop a waiting offer and close an open one. */
  function cancel() { clearTimeout(timer); hide(); }

  root.LEARNOFFER = { begin, onAttempt, adjustParts, hide, cancel, AFTER };
})(window);
