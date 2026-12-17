/* SorakIN. — Full-Screen Classroom VFX Canvas Engine
 * Real Screen-Shaking KABOOM Explosion, Dripping Toxic Slime Splat, Water/Paint Splash,
 * Balloon Pop Shard Burst, & Hilarious Farting-Balloon Escape!
 */
window.SorakFX = (() => {
  let rafId = null;
  let quakeTimer = null;

  function getCanvas() {
    const cv = document.getElementById('fxOverlayCanvas');
    if (!cv) return null;
    cv.classList.remove('hidden');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth, h = window.innerHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { cv, ctx, w, h };
  }

  function stop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    const cv = document.getElementById('fxOverlayCanvas');
    if (cv) cv.classList.add('hidden');
  }

  function shakeScreen(ms = 560) {
    document.body.classList.remove('fx-quake');
    void document.body.offsetWidth;
    document.body.classList.add('fx-quake');
    clearTimeout(quakeTimer);
    quakeTimer = setTimeout(() => document.body.classList.remove('fx-quake'), ms);
  }

  function drawComicStamp(ctx, cx, cy, label, fillCol, rimCol, scale, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.rotate(-0.07);
    ctx.font = '900 44px "Fredoka", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 11;
    ctx.strokeStyle = '#0F172A';
    ctx.lineJoin = 'round';
    ctx.strokeText(label, 0, 0);
    ctx.lineWidth = 5;
    ctx.strokeStyle = rimCol;
    ctx.strokeText(label, 0, 0);
    ctx.fillStyle = fillCol;
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }

  /* 1. FULL-SCREEN CINEMATIC PYROTECHNIC BOMB DETONATION (Zero Cringe Rainbow — Real Fireball, Shockwave, Embers & Smoke!) */
  function explodeScreen(opts = {}) {
    stop();
    const res = getCanvas();
    if (!res) return;
    const { cv, ctx, w, h } = res;
    const cx = opts.x ?? w * 0.5;
    const cy = opts.y ?? h * 0.48;
    const mini = !!opts.mini;
    const label = opts.label || (mini ? 'BOM JEBAKAN!' : 'KABOOM!');

    shakeScreen(mini ? 460 : 760);

    // High-velocity incandescent embers & streaking metallic sparks
    const sparks = Array.from({ length: mini ? 58 : 115 }, () => {
      const a = Math.random() * Math.PI * 2;
      const spd = (mini ? 6 : 10) + Math.random() * (mini ? 17 : 26);
      return {
        x: cx, y: cy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 3.5,
        size: 2.2 + Math.random() * 4.5,
        col: ['#FFFFFF', '#FEF08A', '#FBBF24', '#F97316', '#EA580C', '#DC2626'][Math.floor(Math.random() * 6)],
        life: 0.65 + Math.random() * 0.6
      };
    });

    // Billowing dark charcoal smoke & glowing ash clouds
    const smokes = Array.from({ length: mini ? 22 : 42 }, (_, i) => {
      const a = (i / (mini ? 22 : 42)) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const spd = 2.5 + Math.random() * (mini ? 7.5 : 13.5);
      return {
        x: cx + (Math.random() - 0.5) * 32,
        y: cy + (Math.random() - 0.5) * 32,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 1.8,
        r: (mini ? 18 : 28) + Math.random() * (mini ? 28 : 52),
        shade: ['#0F172A', '#1E293B', '#334155', '#475569', '#7C2D12', '#9A3412'][Math.floor(Math.random() * 6)],
        life: 1
      };
    });

    // Chunks of dark charred shrapnel debris
    const debris = Array.from({ length: mini ? 14 : 26 }, () => {
      const a = Math.random() * Math.PI * 2;
      const spd = 5 + Math.random() * 16;
      return {
        x: cx, y: cy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 5,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.35,
        sz: 4 + Math.random() * 7,
        life: 0.85 + Math.random() * 0.35
      };
    });

    const t0 = performance.now();
    const duration = mini ? 1300 : 1750;

    function tick(now) {
      const el = now - t0;
      const p = Math.min(1, el / duration);
      ctx.clearRect(0, 0, w, h);

      // 1. Dark dramatic contrast vignette during detonation peak
      const vigA = p < 0.72 ? Math.sin((p / 0.72) * Math.PI) * (mini ? 0.25 : 0.42) : 0;
      if (vigA > 0.01) {
        const vg = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.18, cx, cy, Math.max(w, h) * 0.85);
        vg.addColorStop(0, 'rgba(15, 23, 42, 0)');
        vg.addColorStop(1, `rgba(9, 11, 16, ${vigA})`);
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, w, h);
      }

      // 2. Blinding white-hot thermal ignition flash (first 260ms)
      if (el < 280) {
        const fa = (1 - el / 280) * (mini ? 0.58 : 0.92);
        const fg = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(w, h) * 0.78);
        fg.addColorStop(0, `rgba(255, 255, 255, ${fa})`);
        fg.addColorStop(0.22, `rgba(254, 240, 138, ${fa * 0.9})`);
        fg.addColorStop(0.5, `rgba(234, 88, 12, ${fa * 0.65})`);
        fg.addColorStop(1, `rgba(127, 29, 29, ${fa * 0.15})`);
        ctx.fillStyle = fg;
        ctx.fillRect(0, 0, w, h);
      }

      // 3. Expanding concussive shockwave rings (Primary Pressure Wave + Thermal Secondary Ring)
      if (p < 0.62) {
        const rp = p / 0.62;
        const ease = 1 - Math.pow(1 - rp, 2.4);
        const maxR = Math.hypot(w, h) * (mini ? 0.44 : 0.72);
        ctx.save();
        ctx.globalAlpha = (1 - rp) * 0.88;
        ctx.strokeStyle = '#F97316';
        ctx.lineWidth = Math.max(2, (1 - rp) * (mini ? 24 : 38));
        ctx.beginPath(); ctx.arc(cx, cy, ease * maxR, 0, Math.PI * 2); ctx.stroke();

        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = Math.max(1.5, (1 - rp) * 10);
        ctx.beginPath(); ctx.arc(cx, cy, ease * maxR * 0.84, 0, Math.PI * 2); ctx.stroke();

        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = Math.max(1, (1 - rp) * 4);
        ctx.beginPath(); ctx.arc(cx, cy, ease * maxR * 1.07, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // 4. Incandescent fireball plasma core expanding & cooling into ember crimson
      if (p < 0.56) {
        const fp = p / 0.56;
        const fireR = (mini ? 115 : 210) * Math.sin(Math.min(1, fp * 1.35) * Math.PI * 0.5);
        const coreG = ctx.createRadialGradient(cx, cy, fireR * 0.08, cx, cy, Math.max(8, fireR));
        coreG.addColorStop(0, `rgba(255, 255, 255, ${Math.max(0, 1 - fp * 1.3)})`);
        coreG.addColorStop(0.28, `rgba(253, 224, 71, ${Math.max(0, 0.95 - fp * 1.1)})`);
        coreG.addColorStop(0.62, `rgba(234, 88, 12, ${Math.max(0, 0.85 - fp * 1.05)})`);
        coreG.addColorStop(1, 'rgba(127, 29, 29, 0)');
        ctx.fillStyle = coreG;
        ctx.beginPath(); ctx.arc(cx, cy, fireR, 0, Math.PI * 2); ctx.fill();
      }

      // 5. Billowing dark smoke clouds
      for (const s of smokes) {
        s.x += s.vx; s.y += s.vy;
        s.vx *= 0.935; s.vy = s.vy * 0.935 - 0.1;
        s.r += 0.78;
        s.life -= 0.014;
        if (s.life > 0) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, s.life * 0.78);
          ctx.fillStyle = s.shade;
          ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }

      // 6. Dark charred debris chunks
      for (const d of debris) {
        d.x += d.vx; d.y += d.vy; d.vy += 0.52; d.rot += d.vr; d.life -= 0.018;
        if (d.life > 0) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, d.life);
          ctx.translate(d.x, d.y);
          ctx.rotate(d.rot);
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(-d.sz / 2, -d.sz / 2, d.sz, d.sz * 0.65);
          ctx.restore();
        }
      }

      // 7. High-velocity molten spark streaks
      for (const sp of sparks) {
        const ox = sp.x, oy = sp.y;
        sp.x += sp.vx; sp.y += sp.vy; sp.vy += 0.42; sp.vx *= 0.982; sp.life -= 0.019;
        if (sp.life > 0) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, sp.life);
          ctx.strokeStyle = sp.col;
          ctx.lineWidth = sp.size;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(sp.x, sp.y); ctx.stroke();
          ctx.restore();
        }
      }

      // 8. Sharp Tactical Impact Plate (Crisp Dark Obsidian Plate + Amber Rim — Zero Goofy Cartoon Slop!)
      if (p > 0.06 && p < 0.86) {
        const sc = p < 0.15 ? 0.65 + ((p - 0.06) / 0.09) * 0.45 : 1.04 - (p - 0.15) * 0.08;
        const a = p > 0.66 ? Math.max(0, 1 - (p - 0.66) / 0.2) : 1;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(cx, cy);
        ctx.scale(sc, sc);
        ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
        const tw = Math.max(180, ctx.measureText(label).width + 54);
        ctx.fillStyle = 'rgba(11, 14, 20, 0.92)';
        ctx.strokeStyle = '#F97316';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(-tw / 2, -32, tw, 64, 16); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FEF08A';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, 0, 1);
        ctx.restore();
      }

      if (p < 1) rafId = requestAnimationFrame(tick);
      else { cv.classList.add('hidden'); rafId = null; }
    }
    rafId = requestAnimationFrame(tick);
  }

  /* 2. TOXIC SLIME SPLAT & DRIPPING GOO (Pecahkan Balon Trap!) */
  function slimeSplat(opts = {}) {
    stop();
    const res = getCanvas();
    if (!res) return;
    const { cv, ctx, w, h } = res;
    const cx = opts.x ?? w * 0.5;
    const cy = opts.y ?? h * 0.45;
    const label = opts.label || 'Slime Toxic!!';
    shakeScreen(340);

    // Big sticky blobs splattered around screen
    const blobs = Array.from({ length: 14 }, (_, i) => {
      const ang = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
      const dist = i === 0 ? 0 : 75 + Math.random() * Math.min(w, h) * 0.36;
      const tx = Math.max(40, Math.min(w - 40, cx + Math.cos(ang) * dist));
      const ty = Math.max(50, Math.min(h - 90, cy + Math.sin(ang) * dist * 0.72));
      return {
        x: cx, y: cy, tx, ty,
        r: i === 0 ? 64 : 22 + Math.random() * 38,
        dripLen: 0,
        dripMax: 45 + Math.random() * 115,
        dripSpd: 0.7 + Math.random() * 1.6,
        col: ['#84CC16', '#65A30D', '#4ADE80', '#A3E635'][i % 4]
      };
    });

    const t0 = performance.now();
    const duration = 2150;

    function tick(now) {
      const p = Math.min(1, (now - t0) / duration);
      ctx.clearRect(0, 0, w, h);
      const fade = p > 0.76 ? Math.max(0, 1 - (p - 0.76) / 0.24) : 1;

      // Translucent green toxic tint vignette
      ctx.fillStyle = `rgba(132, 204, 22, ${fade * 0.14})`;
      ctx.fillRect(0, 0, w, h);

      const flyP = Math.min(1, p * 7);
      const easeFly = 1 - Math.pow(1 - flyP, 3);

      for (const b of blobs) {
        const bx = b.x + (b.tx - b.x) * easeFly;
        const by = b.y + (b.ty - b.y) * easeFly;
        if (flyP >= 1 && b.dripLen < b.dripMax) b.dripLen += b.dripSpd;

        ctx.save();
        ctx.globalAlpha = fade * 0.94;
        // Dripping goo strand
        if (b.dripLen > 4) {
          ctx.fillStyle = b.col;
          ctx.beginPath();
          ctx.roundRect(bx - b.r * 0.22, by, b.r * 0.44, b.dripLen, b.r * 0.22);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(bx, by + b.dripLen, b.r * 0.26, 0, Math.PI * 2);
          ctx.fill();
        }
        // Main irregular goo splat
        ctx.fillStyle = b.col;
        ctx.strokeStyle = '#365314';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(bx, by, b.r * (0.4 + easeFly * 0.6), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Glossy slime shine
        ctx.fillStyle = 'rgba(255,255,255,0.52)';
        ctx.beginPath();
        ctx.ellipse(bx - b.r * 0.28, by - b.r * 0.26, b.r * 0.24, b.r * 0.13, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (p > 0.06 && p < 0.85) {
        const sc = p < 0.15 ? 0.5 + ((p - 0.06) / 0.09) * 0.65 : 1.05;
        drawComicStamp(ctx, w * 0.5, h * 0.44, label, '#BEF264', '#365314', sc, fade);
      }

      if (p < 1) rafId = requestAnimationFrame(tick);
      else { cv.classList.add('hidden'); rafId = null; }
    }
    rafId = requestAnimationFrame(tick);
  }

  /* 3. WATER / RAINBOW PAINT SPLASH (Pecahkan Balon Trap!) */
  function paintSplash(opts = {}) {
    stop();
    const res = getCanvas();
    if (!res) return;
    const { cv, ctx, w, h } = res;
    const cx = opts.x ?? w * 0.5;
    const cy = opts.y ?? h * 0.45;
    const rainbow = !!opts.rainbow;
    const label = opts.label || (rainbow ? 'Cipratan Pelangi!' : 'Byuur! Kena Air!');
    shakeScreen(260);

    const cols = rainbow
      ? ['#FB7185', '#FBBF24', '#38BDF8', '#34D399', '#A78BFA']
      : ['#0EA5E9', '#38BDF8', '#0284C7', '#7DD3FC', '#E0F2FE'];

    const drops = Array.from({ length: 68 }, () => {
      const a = Math.random() * Math.PI * 2;
      const spd = 4 + Math.random() * 19;
      return {
        x: cx, y: cy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 4,
        r: 5 + Math.random() * 16,
        col: cols[Math.floor(Math.random() * cols.length)],
        life: 0.85 + Math.random() * 0.35
      };
    });

    const t0 = performance.now();
    const duration = 1550;

    function tick(now) {
      const p = Math.min(1, (now - t0) / duration);
      ctx.clearRect(0, 0, w, h);
      const fade = p > 0.7 ? Math.max(0, 1 - (p - 0.7) / 0.3) : 1;

      ctx.fillStyle = rainbow ? `rgba(251,191,36,${fade * 0.1})` : `rgba(14,165,233,${fade * 0.14})`;
      ctx.fillRect(0, 0, w, h);

      for (const d of drops) {
        d.x += d.vx; d.y += d.vy; d.vy += 0.42; d.vx *= 0.97;
        ctx.save();
        ctx.globalAlpha = fade * Math.min(1, d.life);
        ctx.fillStyle = d.col;
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath(); ctx.arc(d.x - d.r * 0.3, d.y - d.r * 0.3, d.r * 0.28, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      if (p > 0.05 && p < 0.86) {
        drawComicStamp(ctx, w * 0.5, h * 0.44, label, rainbow ? '#FEF08A' : '#E0F2FE', rainbow ? '#EA580C' : '#0369A1', 1.0, fade);
      }

      if (p < 1) rafId = requestAnimationFrame(tick);
      else { cv.classList.add('hidden'); rafId = null; }
    }
    rafId = requestAnimationFrame(tick);
  }

  /* 4. DEFLATED BALLOON FARTING ESCAPE (Hilarious Slapstick Trap!) */
  function deflateEscape(opts = {}) {
    stop();
    const res = getCanvas();
    if (!res) return;
    const { cv, ctx, w, h } = res;
    const startX = opts.x ?? w * 0.5;
    const startY = opts.y ?? h * 0.55;
    const col = opts.color || '#F59E0B';
    const trail = [];

    const t0 = performance.now();
    const duration = 1250;

    function tick(now) {
      const p = Math.min(1, (now - t0) / duration);
      ctx.clearRect(0, 0, w, h);

      const bx = startX + Math.sin(p * Math.PI * 5) * (w * 0.24) + (p * w * 0.25);
      const by = startY - p * (h * 0.72) + Math.cos(p * Math.PI * 6) * 42;
      trail.push({ x: bx, y: by, r: 9 * (1 - p * 0.5), a: 0.75 });
      if (trail.length > 26) trail.shift();

      // Air puff spiral trail
      trail.forEach((pt, idx) => {
        ctx.save();
        ctx.globalAlpha = (idx / trail.length) * 0.55 * (1 - p);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });

      // Shrinking spinning deflated balloon
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(p * Math.PI * 9);
      const sc = Math.max(0.28, 1 - p * 0.72);
      ctx.scale(sc, sc * 0.78);
      ctx.fillStyle = col;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, 32, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();

      if (p > 0.08 && p < 0.85) {
        const fade = p > 0.65 ? 1 - (p - 0.65) / 0.2 : 1;
        drawComicStamp(ctx, w * 0.5, h * 0.44, 'Prrrtt! Balon Kabur!', '#FDE68A', '#B45309', 0.95, fade);
      }

      if (p < 1) rafId = requestAnimationFrame(tick);
      else { cv.classList.add('hidden'); rafId = null; }
    }
    rafId = requestAnimationFrame(tick);
  }

  /* 5. CORRECT BALLOON POP SHARDS + GOLDEN STAR BURST */
  function balloonBurst(opts = {}) {
    stop();
    const res = getCanvas();
    if (!res) return;
    const { cv, ctx, w, h } = res;
    const cx = opts.x ?? w * 0.5;
    const cy = opts.y ?? h * 0.48;
    const baseCol = opts.color || '#E11D48';

    const bits = Array.from({ length: 52 }, (_, i) => {
      const a = Math.random() * Math.PI * 2;
      const spd = 5 + Math.random() * 14;
      return {
        x: cx, y: cy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 3,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.35,
        size: 6 + Math.random() * 8,
        col: i % 3 === 0 ? '#FBBF24' : i % 3 === 1 ? baseCol : '#FFFFFF',
        life: 1
      };
    });

    const t0 = performance.now();
    const duration = 950;
    function tick(now) {
      const p = Math.min(1, (now - t0) / duration);
      ctx.clearRect(0, 0, w, h);

      if (p < 0.32) {
        const rp = p / 0.32;
        ctx.save();
        ctx.globalAlpha = 1 - rp;
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 6 * (1 - rp);
        ctx.beginPath(); ctx.arc(cx, cy, 24 + rp * 110, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      for (const b of bits) {
        b.x += b.vx; b.y += b.vy; b.vy += 0.36; b.rot += b.vr; b.life -= 0.022;
        if (b.life > 0) {
          ctx.save();
          ctx.globalAlpha = b.life;
          ctx.translate(b.x, b.y);
          ctx.rotate(b.rot);
          ctx.fillStyle = b.col;
          ctx.fillRect(-b.size / 2, -b.size / 2, b.size, b.size * 0.65);
          ctx.restore();
        }
      }

      if (p < 1) rafId = requestAnimationFrame(tick);
      else { cv.classList.add('hidden'); rafId = null; }
    }
    rafId = requestAnimationFrame(tick);
  }

  /* 6. GOLDEN SCHOOL BELL SOUNDWAVE RINGS (Live Hype Soundboard!) */
  function bellRings() {
    stop();
    const res = getCanvas();
    if (!res) return;
    const { cv, ctx, w, h } = res;
    const cx = w * 0.5, cy = h * 0.42;
    const t0 = performance.now();
    const duration = 1250;

    function tick(now) {
      const p = Math.min(1, (now - t0) / duration);
      ctx.clearRect(0, 0, w, h);
      [0, 0.16, 0.32, 0.48].forEach((delay, idx) => {
        const rp = Math.max(0, Math.min(1, (p - delay) / 0.52));
        if (rp > 0 && rp < 1) {
          ctx.save();
          ctx.globalAlpha = (1 - rp) * 0.72;
          ctx.strokeStyle = idx % 2 === 0 ? '#F59E0B' : '#38BDF8';
          ctx.lineWidth = Math.max(1.5, 9 * (1 - rp));
          ctx.beginPath();
          ctx.arc(cx, cy, 24 + rp * Math.min(w, h) * 0.52, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      });
      if (p < 0.78) {
        const wobble = Math.sin(p * 42) * 0.22 * (1 - p);
        ctx.save();
        ctx.globalAlpha = p > 0.55 ? (0.78 - p) / 0.23 : 1;
        ctx.translate(cx, cy); ctx.rotate(wobble);
        ctx.font = '48px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('🔔', 0, 0);
        ctx.restore();
      }
      if (p < 1) rafId = requestAnimationFrame(tick);
      else { cv.classList.add('hidden'); rafId = null; }
    }
    rafId = requestAnimationFrame(tick);
  }

  /* 7. BUOYANT APPLAUSE & STAR CASCADE (Live Hype Soundboard!) */
  function applauseRain() {
    stop();
    const res = getCanvas();
    if (!res) return;
    const { cv, ctx, w, h } = res;
    const glyphs = ['👏', '👏', '⭐', '✨', '🎉'];
    const items = Array.from({ length: 26 }, (_, i) => ({
      x: w * (0.08 + ((i * 0.037 + Math.random() * 0.06) % 0.84)),
      y: h + 20 + Math.random() * 140,
      vy: -(4.2 + Math.random() * 4.5),
      swayPhase: Math.random() * Math.PI * 2,
      size: 22 + Math.random() * 14,
      glyph: glyphs[i % glyphs.length]
    }));
    const t0 = performance.now();
    const duration = 1700;

    function tick(now) {
      const p = Math.min(1, (now - t0) / duration);
      ctx.clearRect(0, 0, w, h);
      const fade = p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : 1;
      for (const it of items) {
        it.y += it.vy;
        const sx = it.x + Math.sin(p * 12 + it.swayPhase) * 14;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.font = `${Math.round(it.size)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(it.glyph, sx, it.y);
        ctx.restore();
      }
      if (p < 1) rafId = requestAnimationFrame(tick);
      else { cv.classList.add('hidden'); rafId = null; }
    }
    rafId = requestAnimationFrame(tick);
  }

  /* 8. SWEEPING THEATER SPOTLIGHTS FOR DRUMROLL! */
  function drumrollSpotlights() {
    stop();
    const res = getCanvas();
    if (!res) return;
    const { cv, ctx, w, h } = res;
    const t0 = performance.now();
    const duration = 1350;

    function tick(now) {
      const p = Math.min(1, (now - t0) / duration);
      ctx.clearRect(0, 0, w, h);
      const env = p < 0.15 ? p / 0.15 : p > 0.8 ? (1 - p) / 0.2 : 1;
      const sweep = Math.sin(p * Math.PI * 4) * (w * 0.24) * (1 - p * 0.55);

      // Left golden spotlight cone
      ctx.save();
      ctx.globalAlpha = env * 0.28;
      const g1 = ctx.createLinearGradient(0, h, w * 0.5 + sweep, 0);
      g1.addColorStop(0, '#FDE047'); g1.addColorStop(1, 'rgba(253,224,71,0)');
      ctx.fillStyle = g1;
      ctx.beginPath(); ctx.moveTo(-20, h); ctx.lineTo(w * 0.42 + sweep, 0); ctx.lineTo(w * 0.58 + sweep, 0); ctx.closePath(); ctx.fill();

      // Right indigo-sky spotlight cone
      const g2 = ctx.createLinearGradient(w, h, w * 0.5 - sweep, 0);
      g2.addColorStop(0, '#60A5FA'); g2.addColorStop(1, 'rgba(96,165,250,0)');
      ctx.fillStyle = g2;
      ctx.beginPath(); ctx.moveTo(w + 20, h); ctx.lineTo(w * 0.42 - sweep, 0); ctx.lineTo(w * 0.58 - sweep, 0); ctx.closePath(); ctx.fill();
      ctx.restore();

      if (p < 1) rafId = requestAnimationFrame(tick);
      else { cv.classList.add('hidden'); rafId = null; }
    }
    rafId = requestAnimationFrame(tick);
  }

  /* 9. QUIZ FORGE BEZIER COMET RIBBON (Flies from Buat Soal Button -> Thermal Paper Feeder!) */
  function quizForgeBurst(fromEl, toEl) {
    stop();
    const res = getCanvas();
    if (!res) return;
    const { cv, ctx, w, h } = res;
    const fr = fromEl && fromEl.getBoundingClientRect ? fromEl.getBoundingClientRect() : { left: w * 0.25, top: h * 0.65, width: 120, height: 40 };
    const tr = toEl && toEl.getBoundingClientRect ? toEl.getBoundingClientRect() : { left: w * 0.65, top: h * 0.35, width: 200, height: 30 };
    const sx = fr.left + fr.width * 0.5, sy = fr.top + fr.height * 0.5;
    const ex = tr.left + tr.width * 0.5, ey = Math.max(80, tr.top + 16);
    const cx = (sx + ex) * 0.5;
    const cy = Math.min(sy, ey) - 110;
    const cols = ['#D62828', '#2563EB', '#F59E0B', '#10B981', '#8B5CF6', '#FFFFFF'];

    const comets = Array.from({ length: 28 }, (_, i) => ({
      delay: i * 0.014,
      dur: 0.44 + Math.random() * 0.16,
      spreadX: (Math.random() - 0.5) * 90,
      spreadY: (Math.random() - 0.5) * 70,
      r: 2.4 + Math.random() * 3.4,
      col: cols[i % cols.length]
    }));

    const t0 = performance.now();
    const totalDur = 920;

    function tick(now) {
      const el = (now - t0) / 1000;
      const pAll = (now - t0) / totalDur;
      ctx.clearRect(0, 0, w, h);

      let arrivalFlash = 0;
      for (const c of comets) {
        const local = (el - c.delay) / c.dur;
        if (local < 0 || local > 1.2) continue;
        if (local <= 1) {
          const t = 1 - Math.pow(1 - local, 2.4);
          const u = 1 - t;
          const midX = cx + c.spreadX, midY = cy + c.spreadY;
          const x = u * u * sx + 2 * u * t * midX + t * t * ex;
          const y = u * u * sy + 2 * u * t * midY + t * t * ey;
          const tPrev = Math.max(0, t - 0.09);
          const uP = 1 - tPrev;
          const px = uP * uP * sx + 2 * uP * tPrev * midX + tPrev * tPrev * ex;
          const py = uP * uP * sy + 2 * uP * tPrev * midY + tPrev * tPrev * ey;

          ctx.save();
          ctx.globalAlpha = Math.sin(t * Math.PI) * 0.92 + 0.08;
          ctx.strokeStyle = c.col;
          ctx.lineWidth = c.r * 1.15;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath(); ctx.arc(x, y, c.r * 0.72, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        } else {
          arrivalFlash = Math.max(arrivalFlash, 1 - (local - 1) / 0.2);
        }
      }

      if (arrivalFlash > 0.02) {
        ctx.save();
        ctx.globalAlpha = arrivalFlash * 0.55;
        const g = ctx.createRadialGradient(ex, ey, 4, ex, ey, 72 * (1.2 - arrivalFlash * 0.3));
        g.addColorStop(0, '#FEF08A');
        g.addColorStop(0.5, 'rgba(37, 99, 235, 0.35)');
        g.addColorStop(1, 'rgba(37, 99, 235, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(ex, ey, 72, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      if (pAll < 1) rafId = requestAnimationFrame(tick);
      else { cv.classList.add('hidden'); rafId = null; }
    }
    rafId = requestAnimationFrame(tick);
  }

  /* 10. AGE-ADAPTIVE TACTICAL / BROADCAST STUDIO PULSE (Clean SMP Esports & SMA Broadcast — ZERO Juvenile Slime!) */
  function tacticalPulse(opts = {}) {
    stop();
    const res = getCanvas();
    if (!res) return;
    const { cv, ctx, w, h } = res;
    const cx = opts.x ?? w * 0.5;
    const cy = opts.y ?? h * 0.48;
    const isHit = opts.kind === 'hit';
    const isBroadcast = opts.style === 'broadcast';
    const accent = isHit ? '#10B981' : (isBroadcast ? '#E5484D' : '#F43F5E');
    const label = opts.label || (isHit ? 'Presisi Tepat' : (isBroadcast ? 'Sinyal Terputus' : 'Target Meleset'));

    const shards = Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * Math.PI * 2;
      const spd = 4 + Math.random() * 8;
      return { x: cx, y: cy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, len: 8 + Math.random() * 14, ang: a };
    });

    const t0 = performance.now();
    const dur = 820;

    function tick(now) {
      const p = Math.min(1, (now - t0) / dur);
      ctx.clearRect(0, 0, w, h);
      const fade = p > 0.65 ? Math.max(0, 1 - (p - 0.65) / 0.35) : 1;

      // Subtle architectural scanline vignette
      ctx.fillStyle = isHit ? `rgba(16, 185, 129, ${(0.07 * fade).toFixed(3)})` : `rgba(229, 72, 77, ${(0.08 * fade).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);

      // Precision expanding vector reticle rings (Zero comic cartoon wobble!)
      const r1 = 22 + Math.sin(p * Math.PI * 0.5) * 165;
      ctx.save();
      ctx.globalAlpha = fade * 0.85;
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(1.2, (1 - p) * 3.5);
      ctx.beginPath(); ctx.arc(cx, cy, r1, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(cx, cy, r1 * 0.68, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Clean geometric radial tick rays
      for (const sh of shards) {
        sh.x += sh.vx; sh.y += sh.vy; sh.vx *= 0.92; sh.vy *= 0.92;
        ctx.save();
        ctx.globalAlpha = fade * 0.78;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(sh.x - Math.cos(sh.ang) * sh.len, sh.y - Math.sin(sh.ang) * sh.len);
        ctx.stroke();
        ctx.restore();
      }

      // Dieter Rams / Broadcast Studio Minimalist HUD Pill (No childish comic stroke!)
      if (p > 0.04 && p < 0.92) {
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.font = '800 15px "Plus Jakarta Sans", sans-serif';
        const tw = Math.max(156, ctx.measureText(label).width + 40);
        const rx = cx - tw / 2, ry = cy - 20;
        ctx.fillStyle = 'rgba(11, 12, 15, 0.90)';
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(rx, ry, tw, 40, 12) : ctx.rect(rx, ry, tw, 40);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#F3F4F6';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, cx, cy);
        ctx.restore();
      }

      if (p < 1) rafId = requestAnimationFrame(tick);
      else { cv.classList.add('hidden'); rafId = null; }
    }
    rafId = requestAnimationFrame(tick);
  }

  return { stop, explodeScreen, slimeSplat, paintSplash, deflateEscape, balloonBurst, bellRings, applauseRain, drumrollSpotlights, quizForgeBurst, tacticalPulse };
})();
