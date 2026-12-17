/* SorakIN. — Global Tactile Motion, Stagger Choreography, 3D Magnetic Tilt & Kinetic Numbers
 * Gives EVERY tab (Buat Kuis, Ruang Kelas, Arsip, Akun, Paywall) cohesive AturJadwal-grade craft + warmth.
 */
window.SorakMotion = (() => {
  /* 1. Smooth Staggered Cascade Reveal for Cards inside Any Newly Mounted View */
  function staggerIn(rootEl, selector = '.stagger-item', stepMs = 46) {
    if (!rootEl || !rootEl.querySelectorAll) return;
    const nodes = rootEl.querySelectorAll(selector);
    nodes.forEach((el, idx) => {
      el.style.animationDelay = `${Math.min(idx * stepMs, 380)}ms`;
      el.classList.remove('stagger-play');
      void el.offsetWidth;
      el.classList.add('stagger-play');
    });
  }

  /* 2. Kinetic Spring Count-Up for Numbers (Scores, Arsip Stats, Podium Metrics) */
  function animateNumbers(rootEl) {
    if (!rootEl || !rootEl.querySelectorAll) return;
    const els = rootEl.querySelectorAll('[data-countup]');
    els.forEach(el => {
      const target = Number(el.dataset.countup);
      if (Number.isNaN(target)) return;
      const prefix = el.dataset.prefix || '';
      const suffix = el.dataset.suffix || '';
      const t0 = performance.now();
      const dur = 520;
      function step(now) {
        const p = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        const cur = Math.round(target * eased);
        el.textContent = `${prefix}${cur.toLocaleString('id-ID')}${suffix}`;
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }

  /* 3. Subtle Velvet 3D Magnetic Tilt for Collectible Cards (Arsip Notebooks, Skuad Trading Cards, Game Tiles) */
  function bindTiltCards(rootEl = document) {
    if (!rootEl || !rootEl.querySelectorAll) return;
    if (typeof window !== 'undefined' && window.innerWidth < 900) return;
    const cards = rootEl.querySelectorAll('[data-tilt-card]');
    cards.forEach(card => {
      if (card.dataset.tiltBound) return;
      card.dataset.tiltBound = '1';
      card.addEventListener('mousemove', (ev) => {
        const r = card.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const nx = (ev.clientX - r.left) / r.width - 0.5;
        const ny = (ev.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(800px) rotateX(${(-ny * 6.5).toFixed(2)}deg) rotateY(${(nx * 6.5).toFixed(2)}deg) translateY(-4px)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  /* 4. Floating +Poin Pop Notification Above Scoreboard */
  function floatPoints(teamId, pts) {
    if (typeof document === 'undefined' || !pts) return;
    const btn = document.querySelector(`[data-score-team="${teamId}"]`);
    if (!btn || !btn.getBoundingClientRect) return;
    const r = btn.getBoundingClientRect();
    const pill = document.createElement('div');
    pill.textContent = `+${pts} Poin!`;
    pill.className = 'score-float-pill';
    pill.style.left = `${r.left + r.width * 0.5}px`;
    pill.style.top = `${r.top + 8}px`;
    pill.style.background = teamId === 'red' ? '#D62828' : teamId === 'blue' ? '#1D4ED8' : '#475569';
    document.body.appendChild(pill);
    setTimeout(() => { if (pill.parentNode) pill.parentNode.removeChild(pill); }, 950);
  }

  /* 5. Smooth Sliding Indicator Pill on Desktop Header Nav */
  function syncNavPill(activeTab) {
    const nav = document.getElementById('desktopNavWrap');
    const pill = document.getElementById('desktopNavPill');
    const target = document.getElementById(`dnav-${activeTab}`);
    if (!nav || !pill || !target) return;
    const nr = nav.getBoundingClientRect();
    const tr = target.getBoundingClientRect();
    if (!tr.width) return;
    pill.style.width = `${tr.width}px`;
    pill.style.transform = `translateX(${tr.left - nr.left - 4}px)`;
    pill.style.opacity = '1';
  }

  /* 6. VisionOS / Linear Specular Cursor Spotlight on Module Cards */
  function bindSpotlightCards(rootEl = document) {
    if (!rootEl || !rootEl.querySelectorAll) return;
    if (typeof window !== 'undefined' && window.innerWidth < 900) return;
    const cards = rootEl.querySelectorAll('.module-card');
    cards.forEach(card => {
      if (card.dataset.spotBound) return;
      card.dataset.spotBound = '1';
      card.addEventListener('mousemove', (ev) => {
        const r = card.getBoundingClientRect();
        if (!r.width || !r.height) return;
        card.style.setProperty('--mx', `${(ev.clientX - r.left).toFixed(1)}px`);
        card.style.setProperty('--my', `${(ev.clientY - r.top).toFixed(1)}px`);
      });
    });
  }

  /* 7. Scroll-Triggered Spring Reveals (IntersectionObserver with Safe Fallback) */
  function observeScrollReveals(rootEl = document) {
    if (!rootEl || !rootEl.querySelectorAll) return;
    const nodes = rootEl.querySelectorAll('.scroll-reveal');
    if (!nodes.length) return;
    if (typeof IntersectionObserver === 'undefined') {
      nodes.forEach(n => n.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    nodes.forEach(n => {
      if (!n.classList.contains('is-visible')) io.observe(n);
    });
  }

  /* 8. Lightweight Global Tactile Micro-Sparkles on Primary Tactile Buttons */
  let clickBurstBound = false;
  function initGlobalClickBurst() {
    if (clickBurstBound || typeof document === 'undefined' || !document.addEventListener) return;
    clickBurstBound = true;
    document.addEventListener('click', (ev) => {
      const btn = ev.target && ev.target.closest ? ev.target.closest('.btn-tactile') : null;
      if (!btn || !document.body) return;
      const x = ev.clientX || 0, y = ev.clientY || 0;
      if (!x && !y) return;
      const cols = ['#D62828', '#1D4ED8', '#F59E0B', '#10B981'];
      for (let i = 0; i < 5; i++) {
        const sp = document.createElement('span');
        const ang = (i / 5) * Math.PI * 2 + Math.random() * 0.4;
        const dist = 16 + Math.random() * 14;
        sp.className = 'click-spark';
        sp.style.left = `${x}px`;
        sp.style.top = `${y}px`;
        sp.style.background = cols[i % cols.length];
        sp.style.setProperty('--tx', `${Math.cos(ang) * dist}px`);
        sp.style.setProperty('--ty', `${Math.sin(ang) * dist}px`);
        document.body.appendChild(sp);
        setTimeout(() => { if (sp.parentNode) sp.parentNode.removeChild(sp); }, 420);
      }
    });
  }

  /* 9. Elastic Magnetic Cursor Pull on Primary CTAs (Desktop Tactile Craft) */
  function bindMagneticButtons(rootEl = document) {
    if (!rootEl || !rootEl.querySelectorAll) return;
    if (typeof window !== 'undefined' && window.innerWidth < 900) return;
    const btns = rootEl.querySelectorAll('#generateBtn, #headerPlanBtn, #heroModeToggleBtn');
    btns.forEach(btn => {
      if (btn.dataset.magBound) return;
      btn.dataset.magBound = '1';
      btn.addEventListener('mousemove', (ev) => {
        const r = btn.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const dx = ((ev.clientX - r.left) / r.width - 0.5) * 9;
        const dy = ((ev.clientY - r.top) / r.height - 0.5) * 6;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  }

  /* Helper: Refresh all motion polish inside a view container */
  function hydrate(container) {
    if (!container) return;
    staggerIn(container);
    animateNumbers(container);
    bindTiltCards(container);
    bindSpotlightCards(container);
    bindMagneticButtons(container);
    observeScrollReveals(container);
  }

  return {
    staggerIn, animateNumbers, bindTiltCards, bindSpotlightCards, bindMagneticButtons,
    observeScrollReveals, initGlobalClickBurst, floatPoints, syncNavPill, hydrate
  };
})();
