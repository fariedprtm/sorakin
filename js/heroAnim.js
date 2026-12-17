/* SorakIN. — Kinetic Classroom Studio Hero Canvas (Apple Keynote × Linear × Dieter Rams)
 * Zero noisy bit-art/pixel flicker. Crisp HiDPI vector motion graphics, velvet 560ms RGB theme morph,
 * and 3 calm interactive product vignettes: Real-Time Live HP · Tarik Tambang Kelas · Soal HOTS & Paket A/B.
 */
window.SorakHeroAnim = (() => {
  let canvas = null, ctx = null, rafId = null;
  let w = 960, h = 270;

  // Smooth theme interpolation (0 = Sunlit Gallery Paper, 1 = Braun Matte Obsidian)
  let darkT = 0;

  // Active vignette: 0 = Live HP & Peringkat, 1 = Tarik Tambang Kelas, 2 = Paket A/B & Rekap
  let sceneIdx = 0;
  let sceneFade = 1;
  let autoCycleAt = 0;
  let userPinned = false;

  // Velvet cursor parallax & subtle spotlight
  let mx = 0.5, my = 0.5, tx = 0.5, ty = 0.5, hoverActive = false;

  // Interactive physics state for Scene 0 (Live HP & Peringkat)
  const liveRows = [
    { id: 'alya',  ini: 'AN', name: 'Alya Nadhira', color: '#D62828', pts: 4820, targetPts: 4820, ok: 0.84, err: 0.08, streak: 5, y: 0, targetY: 0 },
    { id: 'raka',  ini: 'RP', name: 'Raka Pratama', color: '#1D4ED8', pts: 4640, targetPts: 4640, ok: 0.78, err: 0.10, streak: 4, y: 1, targetY: 1 },
    { id: 'nadia', ini: 'NP', name: 'Nadia Putri',  color: '#059669', pts: 4390, targetPts: 4390, ok: 0.72, err: 0.12, streak: 3, y: 2, targetY: 2 }
  ];
  let packets = [];
  let floatTags = [];
  let rings = [];
  let accPct = 86, targetAccPct = 88;
  let nextAutoPulse = 0;

  // Interactive physics state for Scene 1 (Tarik Tambang Kelas)
  let ropePos = 0;     // -1 (Merah) .. +1 (Biru)
  let ropeVel = 0;
  let ropeTarget = -0.14;
  let scoreRed = 420, scoreBlue = 395;
  let nextTugAuto = 0;

  // Interactive physics state for Scene 2 (Soal HOTS & Paket A/B)
  let examTeacherMode = false;
  let examVariantB = false;
  let examFlipBounce = 0;
  let nextExamAuto = 0;

  /* ==================== COLOR INTERPOLATION HELPERS ==================== */
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const easeOutCubic = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

  function mixRGB(l, d, t, alpha = 1) {
    const r = Math.round(lerp(l[0], d[0], t));
    const g = Math.round(lerp(l[1], d[1], t));
    const b = Math.round(lerp(l[2], d[2], t));
    return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`;
  }

  function rrect(x, y, rw, rh, rad) {
    const r = Math.min(rad, rw / 2, rh / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + rw, y, x + rw, y + rh, r);
    ctx.arcTo(x + rw, y + rh, x, y + rh, r);
    ctx.arcTo(x, y + rh, x, y, r);
    ctx.arcTo(x, y, x + rw, y, r);
    ctx.closePath();
  }

  function palette() {
    const t = darkT;
    return {
      bgTop:      mixRGB([251, 248, 243], [13, 15, 19], t),
      bgBot:      mixRGB([245, 240, 232], [10, 11, 14], t),
      gridLine:   mixRGB([19, 23, 34],    [255, 255, 255], t, lerp(0.038, 0.036, t)),
      cardBg:     mixRGB([255, 255, 255], [20, 23, 29], t, lerp(0.95, 0.94, t)),
      cardInset:  mixRGB([248, 245, 239], [15, 17, 22], t),
      cardBorder: mixRGB([226, 220, 208], [40, 46, 58], t),
      cardHi:     mixRGB([255, 255, 255], [255, 255, 255], t, lerp(0.85, 0.06, t)),
      shadow:     mixRGB([19, 23, 34],    [0, 0, 0], t, lerp(0.075, 0.48, t)),
      ink:        mixRGB([19, 23, 34],    [243, 244, 246], t),
      inkSub:     mixRGB([92, 100, 116],  [146, 154, 168], t),
      inkMuted:   mixRGB([148, 156, 170], [96, 104, 120], t),
      trackBg:    mixRGB([232, 227, 218], [30, 35, 44], t),
      red:        mixRGB([214, 40, 40],   [229, 72, 77], t),
      redSoft:    mixRGB([254, 242, 242], [229, 72, 77], t, lerp(1, 0.14, t)),
      blue:       mixRGB([29, 78, 216],   [96, 165, 250], t),
      blueSoft:   mixRGB([239, 246, 255], [96, 165, 250], t, lerp(1, 0.13, t)),
      emerald:    mixRGB([5, 150, 105],   [52, 211, 153], t),
      emeraldSoft:mixRGB([236, 253, 245], [52, 211, 153], t, lerp(1, 0.14, t)),
      gold:       mixRGB([217, 119, 6],   [245, 188, 66], t),
      goldSoft:   mixRGB([255, 251, 235], [245, 188, 66], t, lerp(1, 0.14, t)),
      fiber:      mixRGB([29, 78, 216],   [148, 163, 184], t, lerp(0.16, 0.22, t)),
      spot:       mixRGB([29, 78, 216],   [255, 255, 255], t, lerp(0.045, 0.04, t))
    };
  }

  /* ==================== SCENE CONTROL & UI PILLS SYNC ==================== */
  /* Precision 5x7 Apple/Braun Monochrome Dot-Matrix Digit Font (Refined Micro-Hardware LED Accent — Zero Jamet!) */
  const DOT_DIGITS = {
    '0': ['01110','10001','10011','10101','11001','10001','01110'],
    '1': ['00100','01100','00100','00100','00100','00100','01110'],
    '2': ['01110','10001','00001','00110','01000','10000','11111'],
    '4': ['00010','00110','01010','10010','11111','00010','00010'],
    '8': ['01110','10001','10001','01110','10001','10001','01110'],
    '9': ['01110','10001','10001','01111','00001','00010','01100']
  };

  function drawDotMatrixString(str, x, y, pitch, dotR, onCol, offCol, shimmerPhase) {
    let curX = x;
    for (let ci = 0; ci < str.length; ci++) {
      const ch = str[ci];
      if (ch === ' ') { curX += pitch * 2.5; continue; }
      const bmp = DOT_DIGITS[ch];
      if (!bmp) continue;
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 5; c++) {
          const on = bmp[r][c] === '1';
          const px = curX + c * pitch;
          const py = y + r * pitch;
          ctx.beginPath();
          ctx.arc(px, py, on ? dotR : dotR * 0.72, 0, Math.PI * 2);
          if (on) {
            const wave = 0.84 + 0.16 * Math.sin(shimmerPhase - ci * 0.65 - r * 0.2);
            ctx.globalAlpha = wave;
            ctx.fillStyle = onCol;
          } else {
            ctx.globalAlpha = 0.22;
            ctx.fillStyle = offCol;
          }
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      curX += pitch * 6.2;
    }
  }

  function drawDotMatrixWaveStrip(x, y, rw, now, onCol, offCol) {
    const cols = Math.floor(rw / 7);
    const rows = 3;
    for (let c = 0; c < cols; c++) {
      const level = Math.round((0.5 + 0.5 * Math.sin(now * 0.0032 + c * 0.34)) * rows);
      for (let r = 0; r < rows; r++) {
        const lit = (rows - 1 - r) < level;
        ctx.beginPath();
        ctx.arc(x + c * 7 + 2, y + r * 5.2, lit ? 1.55 : 1.1, 0, Math.PI * 2);
        ctx.fillStyle = lit ? onCol : offCol;
        ctx.globalAlpha = lit ? 0.72 : 0.18;
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawAppleSpecularSweep(x, y, rw, rh, rad, now) {
    const cycle = (now * 0.00024) % 1;
    if (cycle > 0.42) return;
    const prog = cycle / 0.42;
    const sx = x - 80 + (rw + 160) * prog;
    ctx.save();
    rrect(x, y, rw, rh, rad);
    ctx.clip();
    const g = ctx.createLinearGradient(sx - 44, y, sx + 44, y + rh * 0.7);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, mixRGB([255, 255, 255], [255, 255, 255], darkT, lerp(0.45, 0.065, darkT)));
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, rw, rh);
    ctx.restore();
  }

  function syncHeroScenePills() {
    document.querySelectorAll('[data-hero-scene]').forEach(btn => {
      const idx = Number(btn.dataset.heroScene);
      const active = idx === sceneIdx;
      btn.className = active
        ? 'inline-flex items-center gap-1.5 text-[11px] font-extrabold text-slate-900 cursor-pointer transition'
        : 'inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 hover:text-slate-700 cursor-pointer transition';
      const dot = btn.querySelector ? btn.querySelector('.hero-dot') : null;
      if (dot) dot.className = active ? 'hero-dot w-1.5 h-1.5 rounded-full bg-slate-900' : 'hero-dot w-1.5 h-1.5 rounded-full bg-slate-300';
    });
    const badge = document.getElementById('heroHintBadge');
    if (badge) {
      badge.textContent = sceneIdx === 0
        ? 'Klik area kanvas untuk kirim jawaban live'
        : sceneIdx === 1
          ? 'Klik sisi kiri/kanan kanvas untuk uji tarikan'
          : 'Klik area kanvas untuk pratinjau kunci';
    }
  }

  function setScene(idx, fromUser = true) {
    const next = ((Number(idx) || 0) % 3 + 3) % 3;
    if (next !== sceneIdx) {
      sceneIdx = next;
      sceneFade = 0;
    }
    if (fromUser) {
      userPinned = true;
      if (typeof SorakSound !== 'undefined') SorakSound.tap();
    }
    syncHeroScenePills();
  }

  function togglePanoramaMode() {
    setScene((sceneIdx + 1) % 3, true);
  }

  /* ==================== INTERACTIVE EVENTS ==================== */
  function fireAnswerPacket(startX, startY, targetRowIdx) {
    const rowIdx = typeof targetRowIdx === 'number' ? targetRowIdx : Math.floor(Math.random() * liveRows.length);
    const row = liveRows[rowIdx];
    packets.push({
      sx: startX,
      sy: startY,
      t: 0,
      speed: 0.022 + Math.random() * 0.008,
      rowIdx,
      color: row.color
    });
  }

  function applyRowBoost(rowIdx, cardX, cardY, cardW) {
    const row = liveRows[rowIdx];
    const gain = 180 + Math.floor(Math.random() * 140);
    row.targetPts += gain;
    row.streak = Math.min(9, row.streak + 1);
    row.ok = Math.min(0.92, row.ok + 0.035);
    if (row.targetPts > 9400) {
      // Gently rebalance so scores stay crisp and readable forever
      liveRows.forEach(r => { r.targetPts = Math.round(r.targetPts * 0.56); r.pts = Math.round(r.pts * 0.56); r.ok = 0.45 + Math.random() * 0.25; });
    }
    // Re-sort target slots smoothly!
    const sorted = [...liveRows].sort((a, b) => b.targetPts - a.targetPts);
    sorted.forEach((r, slot) => { r.targetY = slot; });
    targetAccPct = clamp(Math.round(82 + Math.random() * 12), 78, 96);

    floatTags.push({
      x: cardX + cardW - 58,
      y: cardY + 52 + row.targetY * 44,
      text: `+${gain}`,
      color: row.color,
      life: 1
    });
    rings.push({
      x: cardX + 26,
      y: cardY + 56 + row.targetY * 44,
      r: 8,
      maxR: 38,
      color: row.color,
      life: 1
    });
  }

  function handleClick(ev) {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = clamp(((ev.clientX - rect.left) / Math.max(1, rect.width)) * w, 24, w - 24);
    const cy = clamp(((ev.clientY - rect.top) / Math.max(1, rect.height)) * h, 24, h - 24);
    if (typeof SorakSound !== 'undefined') SorakSound.tap();

    if (sceneIdx === 0) {
      // Pick the student currently behind so clicks create satisfying rank overtakes!
      const sorted = [...liveRows].sort((a, b) => a.targetPts - b.targetPts);
      const underIdx = liveRows.indexOf(sorted[0]);
      fireAnswerPacket(cx, cy, underIdx);
      rings.push({ x: cx, y: cy, r: 4, maxR: 34, color: liveRows[underIdx].color, life: 1 });
    } else if (sceneIdx === 1) {
      const pullLeft = cx < w * 0.5;
      ropeTarget = clamp(ropeTarget + (pullLeft ? -0.26 : 0.26), -0.72, 0.72);
      ropeVel += pullLeft ? -0.055 : 0.055;
      if (pullLeft) scoreRed += 25; else scoreBlue += 25;
      rings.push({ x: cx, y: cy, r: 6, maxR: 42, color: pullLeft ? '#D62828' : '#1D4ED8', life: 1 });
    } else {
      examTeacherMode = !examTeacherMode;
      if (!examTeacherMode) examVariantB = !examVariantB;
      examFlipBounce = 1;
      rings.push({ x: cx, y: cy, r: 6, maxR: 40, color: '#1D4ED8', life: 1 });
    }
  }

  /* ==================== SCENE 0: LIVE HP & PERINGKAT REAL-TIME ==================== */
  function drawSceneLive(p, now, px, py) {
    const compact = w < 640;
    const cardW = compact ? w - 36 : Math.min(430, w * 0.44);
    const cardH = 186;
    const cardX = compact ? 18 : Math.round(w * 0.5 - cardW * 0.5 + px * 0.65);
    const cardY = Math.round((h - cardH) * 0.5 + py * 0.55);

    const leftX = compact ? -200 : Math.max(24, cardX - Math.min(220, w * 0.24)) + px * 1.1;
    const leftW = Math.min(186, Math.max(146, cardX - leftX - 28));
    const leftY = Math.round((h - 146) * 0.5 + py * 0.85);

    const rightX = compact ? w + 200 : cardX + cardW + 28 + px * 1.1;
    const rightW = Math.min(182, Math.max(142, w - rightX - 24));
    const rightY = Math.round((h - 146) * 0.5 + py * 0.85);

    // 1. Curved Bezier Fiber Tracks (Left Room Node -> Center Leaderboard)
    if (!compact && leftW >= 120) {
      for (let i = 0; i < 3; i++) {
        const sx = leftX + leftW;
        const sy = leftY + 46 + i * 28;
        const ex = cardX;
        const ey = cardY + 56 + i * 44;
        const cpX = (sx + ex) * 0.5;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.bezierCurveTo(cpX, sy, cpX, ey, ex, ey);
        ctx.strokeStyle = p.fiber;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // Auto gentle packet every ~2.4s (calm, deliberate cadence)
    if (now > nextAutoPulse) {
      nextAutoPulse = now + 2400;
      const sx = compact ? 24 : (leftX + leftW);
      const sy = compact ? h - 24 : (leftY + 46 + Math.floor(Math.random() * 3) * 28);
      const pick = Math.floor(Math.random() * liveRows.length);
      fireAnswerPacket(sx, sy, pick);
    }

    // 2. Left Card: Minimalist Room Code 6-Digit Node
    if (!compact && leftW >= 120) {
      ctx.save();
      ctx.shadowColor = p.shadow; ctx.shadowBlur = 20; ctx.shadowOffsetY = 8;
      rrect(leftX, leftY, leftW, 146, 18);
      ctx.fillStyle = p.cardBg; ctx.fill();
      ctx.restore();
      rrect(leftX, leftY, leftW, 146, 18);
      ctx.strokeStyle = p.cardBorder; ctx.lineWidth = 1; ctx.stroke();

      // Pulsing live dot
      const pulse = 0.55 + 0.45 * Math.sin(now * 0.004);
      ctx.beginPath();
      ctx.arc(leftX + 20, leftY + 24, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = p.emerald; ctx.fill();
      ctx.beginPath();
      ctx.arc(leftX + 20, leftY + 24, 3.6 + pulse * 4.5, 0, Math.PI * 2);
      ctx.strokeStyle = mixRGB([5, 150, 105], [52, 211, 153], darkT, 0.35 * (1 - pulse * 0.6));
      ctx.lineWidth = 1.2; ctx.stroke();

      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = p.emerald;
      ctx.fillText('Room Aktif · 34 HP', leftX + 31, leftY + 27.5);

      // Room Code Pill with Precision Braun/Apple Monochrome LED Dot-Matrix Digits!
      rrect(leftX + 14, leftY + 42, leftW - 28, 48, 12);
      ctx.fillStyle = p.cardInset; ctx.fill();
      ctx.strokeStyle = p.cardBorder; ctx.lineWidth = 1; ctx.stroke();

      ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = p.inkMuted;
      ctx.fillText('Kode Room 6 Digit', leftX + 22, leftY + 55);
      const pitch = leftW >= 170 ? 3.2 : 2.6;
      drawDotMatrixString('482 910', leftX + 23, leftY + 63, pitch, pitch * 0.38, p.ink, p.inkMuted, now * 0.004);
      drawAppleSpecularSweep(leftX, leftY, leftW, 146, 18, now);

      // Subtle student avatars row
      const cols = ['#D62828', '#1D4ED8', '#059669', '#D97706'];
      cols.forEach((c, ci) => {
        const ax = leftX + 24 + ci * 20;
        const ay = leftY + 114;
        ctx.beginPath();
        ctx.arc(ax, ay, 10, 0, Math.PI * 2);
        ctx.fillStyle = c; ctx.fill();
        ctx.strokeStyle = p.cardBg; ctx.lineWidth = 2; ctx.stroke();
      });
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = p.inkSub;
      ctx.fillText('+30 murid', leftX + 104, leftY + 118);
    }

    // 3. Center Card: Floating Real-Time Per-Question Leaderboard (Hero Star!)
    ctx.save();
    ctx.shadowColor = p.shadow; ctx.shadowBlur = 28; ctx.shadowOffsetY = 12;
    rrect(cardX, cardY, cardW, cardH, 20);
    ctx.fillStyle = p.cardBg; ctx.fill();
    ctx.restore();
    rrect(cardX, cardY, cardW, cardH, 20);
    ctx.strokeStyle = p.cardBorder; ctx.lineWidth = 1.2; ctx.stroke();

    // Header inside center card + Apple Titanium Specular Glint
    drawAppleSpecularSweep(cardX, cardY, cardW, cardH, 20, now);
    ctx.font = '800 11.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = p.ink;
    ctx.fillText('Peringkat Real-Time Per Soal', cardX + 18, cardY + 26);
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = p.emerald;
    const liveLbl = '● Sinkron Langsung';
    ctx.fillText(liveLbl, cardX + cardW - ctx.measureText(liveLbl).width - 18, cardY + 26);

    // Subtle hairline divider
    ctx.beginPath();
    ctx.moveTo(cardX + 16, cardY + 36);
    ctx.lineTo(cardX + cardW - 16, cardY + 36);
    ctx.strokeStyle = p.cardBorder; ctx.lineWidth = 1; ctx.stroke();

    // Animate & draw each leaderboard row with spring slot transitions
    liveRows.forEach(row => {
      row.y += (row.targetY - row.y) * 0.11;
      row.pts += (row.targetPts - row.pts) * 0.12;
      const ry = cardY + 46 + row.y * 44;
      const isTop = row.targetY === 0;

      rrect(cardX + 14, ry, cardW - 28, 36, 11);
      ctx.fillStyle = isTop ? p.goldSoft : p.cardInset;
      ctx.fill();
      ctx.strokeStyle = isTop ? mixRGB([243, 208, 130], [234, 179, 8], darkT, lerp(1, 0.36, darkT)) : p.cardBorder;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Rank pill
      const rankNum = Math.round(row.targetY) + 1;
      rrect(cardX + 22, ry + 7, 22, 22, 7);
      ctx.fillStyle = isTop ? p.gold : p.trackBg;
      ctx.fill();
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = isTop ? '#111316' : p.inkSub;
      ctx.fillText(`#${rankNum}`, cardX + 27, ry + 21.5);

      // Name
      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = p.ink;
      ctx.fillText(row.name, cardX + 52, ry + 21.5);

      // Dual-segment Emerald + Coral progress bar
      const barX = cardX + (compact ? 140 : 156);
      const barW = Math.max(54, cardW - (compact ? 215 : 238));
      const barY = ry + 14;
      rrect(barX, barY, barW, 8, 4);
      ctx.fillStyle = p.trackBg; ctx.fill();

      const okW = Math.max(10, barW * row.ok);
      rrect(barX, barY, okW, 8, 4);
      ctx.fillStyle = p.emerald; ctx.fill();

      const errW = Math.min(barW - okW - 2, barW * row.err);
      if (errW > 4) {
        rrect(barX + okW + 1.5, barY, errW, 8, 3);
        ctx.fillStyle = p.red; ctx.fill();
      }

      // Crisp right-aligned score
      const scoreStr = Math.round(row.pts).toLocaleString('id-ID');
      ctx.font = '800 11.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = isTop ? p.gold : p.ink;
      ctx.fillText(scoreStr, cardX + cardW - ctx.measureText(scoreStr).width - 24, ry + 21.5);
    });

    // 4. Right Card: Live Accuracy Ring & Auto Export Status
    if (!compact && rightW >= 132) {
      accPct += (targetAccPct - accPct) * 0.06;
      ctx.save();
      ctx.shadowColor = p.shadow; ctx.shadowBlur = 20; ctx.shadowOffsetY = 8;
      rrect(rightX, rightY, rightW, 146, 18);
      ctx.fillStyle = p.cardBg; ctx.fill();
      ctx.restore();
      rrect(rightX, rightY, rightW, 146, 18);
      ctx.strokeStyle = p.cardBorder; ctx.lineWidth = 1; ctx.stroke();

      const rcx = rightX + rightW * 0.5;
      const rcy = rightY + 60;
      const rad = 32;
      ctx.beginPath();
      ctx.arc(rcx, rcy, rad, 0, Math.PI * 2);
      ctx.strokeStyle = p.trackBg; ctx.lineWidth = 6.5; ctx.stroke();

      ctx.beginPath();
      ctx.arc(rcx, rcy, rad, -Math.PI * 0.5, -Math.PI * 0.5 + (accPct / 100) * Math.PI * 2);
      ctx.strokeStyle = p.emerald; ctx.lineWidth = 6.5; ctx.lineCap = 'round'; ctx.stroke();

      ctx.font = '800 15px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = p.ink;
      const pctTxt = `${Math.round(accPct)}%`;
      ctx.fillText(pctTxt, rcx - ctx.measureText(pctTxt).width * 0.5, rcy + 5.5);

      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = p.inkSub;
      const sub1 = 'Akurasi Kelas Live';
      ctx.fillText(sub1, rcx - ctx.measureText(sub1).width * 0.5, rightY + 114);

      ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = p.blue;
      const sub2 = 'PDF · Word · Excel';
      ctx.fillText(sub2, rcx - ctx.measureText(sub2).width * 0.5, rightY + 131);
    }

    // 5. Update & draw smooth traveling answer packets
    for (let i = packets.length - 1; i >= 0; i--) {
      const pk = packets[i];
      pk.t += pk.speed;
      const ex = cardX + 20;
      const ey = cardY + 56 + liveRows[pk.rowIdx].targetY * 44;
      const cpx = (pk.sx + ex) * 0.5;
      const cpy = Math.min(pk.sy, ey) - 34;
      const u = easeOutCubic(pk.t);
      const qx = (1 - u) * (1 - u) * pk.sx + 2 * (1 - u) * u * cpx + u * u * ex;
      const qy = (1 - u) * (1 - u) * pk.sy + 2 * (1 - u) * u * cpy + u * u * ey;

      // Soft glow orb
      ctx.beginPath();
      ctx.arc(qx, qy, 8, 0, Math.PI * 2);
      ctx.fillStyle = pk.color + '30'; ctx.fill();
      ctx.beginPath();
      ctx.arc(qx, qy, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = pk.color; ctx.fill();

      if (pk.t >= 1) {
        packets.splice(i, 1);
        applyRowBoost(pk.rowIdx, cardX, cardY, cardW);
      }
    }
  }

  /* ==================== SCENE 1: TARIK TAMBANG & PARTY MOMENTUM ==================== */
  function drawSceneTug(p, now, px, py) {
    if (now > nextTugAuto) {
      nextTugAuto = now + 2600;
      const dir = Math.random() < 0.5 ? -1 : 1;
      ropeTarget = clamp(ropeTarget + dir * (0.18 + Math.random() * 0.14), -0.62, 0.62);
      if (dir < 0) scoreRed += 25; else scoreBlue += 25;
    }
    // Spring rope physics
    ropeVel += (ropeTarget - ropePos) * 0.045;
    ropeVel *= 0.86;
    ropePos = clamp(ropePos + ropeVel, -0.82, 0.82);

    const boxW = Math.min(760, w - 44);
    const boxH = 182;
    const bx = Math.round((w - boxW) * 0.5 + px * 0.65);
    const by = Math.round((h - boxH) * 0.5 + py * 0.55);

    ctx.save();
    ctx.shadowColor = p.shadow; ctx.shadowBlur = 28; ctx.shadowOffsetY = 12;
    rrect(bx, by, boxW, boxH, 22);
    ctx.fillStyle = p.cardBg; ctx.fill();
    ctx.restore();
    rrect(bx, by, boxW, boxH, 22);
    ctx.strokeStyle = p.cardBorder; ctx.lineWidth = 1.2; ctx.stroke();

    // Top team headers
    ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = p.red;
    ctx.fillText(`Tim Merah · ${scoreRed}`, bx + 24, by + 34);

    const blueTxt = `${scoreBlue} · Tim Biru`;
    ctx.fillStyle = p.blue;
    ctx.fillText(blueTxt, bx + boxW - ctx.measureText(blueTxt).width - 24, by + 34);

    const centerLbl = 'Tarik Tambang Kelas · Live Proyektor & HP';
    ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = p.inkMuted;
    if (boxW > 480) ctx.fillText(centerLbl, bx + (boxW - ctx.measureText(centerLbl).width) * 0.5, by + 33);

    // Sculptural Momentum Rail
    const railX = bx + 42;
    const railW = boxW - 84;
    const railY = by + 98;
    const knotX = railX + railW * (0.5 + ropePos * 0.36);

    // Center win zone markers
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(railX + railW * 0.5, railY - 36);
    ctx.lineTo(railX + railW * 0.5, railY + 36);
    ctx.strokeStyle = p.cardBorder; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.setLineDash([]);

    // Left / Right goal pills
    rrect(railX, railY - 7, railW, 14, 7);
    ctx.fillStyle = p.trackBg; ctx.fill();

    // Active momentum fill from center to knot
    const midX = railX + railW * 0.5;
    const fillX = Math.min(midX, knotX);
    const fillW = Math.abs(knotX - midX);
    if (fillW > 2) {
      rrect(fillX, railY - 7, fillW, 14, 7);
      ctx.fillStyle = ropePos < 0 ? p.red : p.blue;
      ctx.fill();
    }

    // Subtle taut vector rope line with micro-vibration
    const vib = Math.sin(now * 0.015) * (Math.abs(ropeVel) * 18 + 1.2);
    ctx.beginPath();
    ctx.moveTo(railX + 12, railY);
    ctx.quadraticCurveTo(knotX, railY + vib, railX + railW - 12, railY);
    ctx.strokeStyle = mixRGB([160, 122, 68], [226, 184, 112], darkT);
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Left & Right Anchor Nodes
    [
      { x: railX + 12, col: p.red, lbl: 'M' },
      { x: railX + railW - 12, col: p.blue, lbl: 'B' }
    ].forEach(n => {
      ctx.beginPath();
      ctx.arc(n.x, railY, 15, 0, Math.PI * 2);
      ctx.fillStyle = n.col; ctx.fill();
      ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(n.lbl, n.x - ctx.measureText(n.lbl).width * 0.5, railY + 4);
    });

    // Center Golden Knot + Flag
    ctx.save();
    ctx.shadowColor = p.shadow; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
    ctx.beginPath();
    ctx.arc(knotX, railY, 12, 0, Math.PI * 2);
    ctx.fillStyle = p.cardBg; ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = ropePos <= 0 ? p.red : p.blue;
    ctx.stroke();
    ctx.restore();

    // Sculptural Monochrome Dot-Matrix Momentum Equalizer Strip at bottom of Tug card
    drawDotMatrixWaveStrip(bx + 24, by + boxH - 42, boxW - 48, now, ropePos <= 0 ? p.red : p.blue, p.inkMuted);
    drawAppleSpecularSweep(bx, by, boxW, boxH, 22, now);

    // Bottom hint
    const leadTxt = Math.abs(ropePos) < 0.05
      ? 'Posisi Seimbang — Klik sisi kiri atau kanan untuk uji tarikan!'
      : ropePos < 0
        ? 'Tim Merah memimpin momentum — setiap jawaban benar HP langsung menarik tali'
        : 'Tim Biru memimpin momentum — setiap jawaban benar HP langsung menarik tali';
    ctx.font = '600 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = p.inkSub;
    ctx.fillText(leadTxt, bx + (boxW - ctx.measureText(leadTxt).width) * 0.5, by + boxH - 14);
  }

  /* ==================== SCENE 2: SOAL HOTS & PAKET A/B CETAK ==================== */
  function drawSceneExam(p, now, px, py) {
    if (now > nextExamAuto) {
      nextExamAuto = now + 3200;
      examTeacherMode = !examTeacherMode;
      examFlipBounce = 1;
    }
    examFlipBounce *= 0.88;

    const compact = w < 640;
    const totalW = Math.min(720, w - 40);
    const startX = Math.round((w - totalW) * 0.5 + px * 0.6);
    const leftW = compact ? totalW : Math.round(totalW * 0.48);
    const rightW = totalW - leftW - 22;
    const topY = Math.round((h - 178) * 0.5 + py * 0.5);

    // Left Card: Cognitive Blueprint Card (Bloom's C2-C5)
    ctx.save();
    ctx.shadowColor = p.shadow; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
    rrect(startX, topY, leftW, 178, 18);
    ctx.fillStyle = p.cardBg; ctx.fill();
    ctx.restore();
    rrect(startX, topY, leftW, 178, 18);
    ctx.strokeStyle = p.cardBorder; ctx.lineWidth = 1.2; ctx.stroke();

    ctx.font = '800 11.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = p.ink;
    ctx.fillText('Peta Mutu Kognitif · Kurikulum Merdeka', startX + 18, topY + 28);

    const bars = [
      { lbl: 'C2 Pemahaman', pct: 0.25, col: p.emerald },
      { lbl: 'C3 Aplikasi Kontekstual', pct: 0.35, col: p.blue },
      { lbl: 'C4–C5 Analisis HOTS / AKM', pct: 0.40, col: p.gold }
    ];
    bars.forEach((b, bi) => {
      const by = topY + 52 + bi * 38;
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = p.inkSub;
      ctx.fillText(b.lbl, startX + 18, by);
      const pctTxt = `${Math.round(b.pct * 100)}%`;
      ctx.fillStyle = p.ink;
      ctx.fillText(pctTxt, startX + leftW - ctx.measureText(pctTxt).width - 18, by);

      rrect(startX + 18, by + 7, leftW - 36, 9, 4.5);
      ctx.fillStyle = p.trackBg; ctx.fill();
      const breathe = 1 + 0.03 * Math.sin(now * 0.002 + bi);
      rrect(startX + 18, by + 7, (leftW - 36) * b.pct * breathe, 9, 4.5);
      ctx.fillStyle = b.col; ctx.fill();
    });

    // Right Card: Animated Exam Sheet (Paket A/B + Murid vs Guru Toggle)
    if (!compact && rightW >= 180) {
      const rx = startX + leftW + 22;
      const ry = topY - examFlipBounce * 6;

      // Back shadow sheet (Paket B depth stack)
      rrect(rx + 8, ry + 8, rightW - 8, 174, 18);
      ctx.fillStyle = p.cardInset; ctx.fill();
      ctx.strokeStyle = p.cardBorder; ctx.lineWidth = 1; ctx.stroke();

      // Front exam sheet
      ctx.save();
      ctx.shadowColor = p.shadow; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
      rrect(rx, ry, rightW - 8, 174, 18);
      ctx.fillStyle = p.cardBg; ctx.fill();
      ctx.restore();
      rrect(rx, ry, rightW - 8, 174, 18);
      ctx.strokeStyle = examTeacherMode ? p.emerald : p.cardBorder;
      ctx.lineWidth = 1.2; ctx.stroke();

      // Mode pill
      rrect(rx + 16, ry + 16, rightW - 40, 26, 9);
      ctx.fillStyle = examTeacherMode ? p.emeraldSoft : p.blueSoft; ctx.fill();
      ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = examTeacherMode ? p.emerald : p.blue;
      const mTxt = examTeacherMode
        ? `Versi Guru · ${examVariantB ? 'Soal Diacak' : 'Urutan Asli'} (+ Kunci & Pembahasan)`
        : `Versi Murid · ${examVariantB ? 'Soal Diacak' : 'Urutan Asli'} (Tanpa Kunci)`;
      ctx.fillText(mTxt, rx + 26, ry + 32.5);

      // Stylized clean question lines
      for (let li = 0; li < 3; li++) {
        const ly = ry + 58 + li * 34;
        rrect(rx + 18, ly, (rightW - 60) * (0.85 - li * 0.08), 7, 3.5);
        ctx.fillStyle = p.trackBg; ctx.fill();

        // Option pills A-D
        for (let oi = 0; oi < 4; oi++) {
          const ox = rx + 18 + oi * ((rightW - 56) / 4);
          const isKey = examTeacherMode && oi === (li + 1) % 4;
          rrect(ox, ly + 12, (rightW - 74) / 4, 10, 4);
          ctx.fillStyle = isKey ? p.emerald : p.cardInset;
          ctx.fill();
          if (!isKey) { ctx.strokeStyle = p.cardBorder; ctx.lineWidth = 0.8; ctx.stroke(); }
        }
      }

      // Soft optical scan line
      const scanY = ry + 48 + ((now * 0.032) % 116);
      const sg = ctx.createLinearGradient(rx, scanY - 12, rx, scanY + 2);
      sg.addColorStop(0, mixRGB([29, 78, 216], [96, 165, 250], darkT, 0));
      sg.addColorStop(1, mixRGB([29, 78, 216], [96, 165, 250], darkT, 0.14));
      ctx.fillStyle = sg;
      ctx.fillRect(rx + 6, scanY - 12, rightW - 20, 14);
    }
  }

  /* ==================== MAIN 60FPS RENDER LOOP ==================== */
  function frame(now) {
    if (!canvas || !ctx) return;

    const targetDark = document.documentElement.classList.contains('dark') ? 1 : 0;
    // Silky 520ms-matched RGB transition
    darkT += (targetDark - darkT) * 0.1;
    if (Math.abs(targetDark - darkT) < 0.002) darkT = targetDark;

    // Auto-cycle scenes peacefully if user hasn't manually pinned one
    if (!userPinned) {
      if (!autoCycleAt) autoCycleAt = now + 8500;
      else if (now > autoCycleAt) {
        autoCycleAt = now + 8500;
        sceneIdx = (sceneIdx + 1) % 3;
        sceneFade = 0;
        syncHeroScenePills();
      }
    }
    sceneFade = Math.min(1, sceneFade + 0.065);

    // Velvet cursor parallax damping
    mx += (tx - mx) * 0.045;
    my += (ty - my) * 0.045;
    const px = (mx - 0.5) * -10;
    const py = (my - 0.5) * -6;

    const p = palette();

    // 1. Studio Paper / Braun Obsidian Backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, p.bgTop);
    bg.addColorStop(1, p.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 2. Architectural Hairline Drafting Grid (Ultra-Subtle, Rock-Steady!)
    ctx.strokeStyle = p.gridLine;
    ctx.lineWidth = 1;
    const step = 36;
    ctx.beginPath();
    for (let x = step; x < w; x += step) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); }
    for (let y = step; y < h; y += step) { ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); }
    ctx.stroke();

    // 3. Soft Architectural Mouse Spotlight
    if (hoverActive) {
      const sp = ctx.createRadialGradient(mx * w, my * h, 10, mx * w, my * h, 240);
      sp.addColorStop(0, p.spot);
      sp.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sp;
      ctx.fillRect(0, 0, w, h);
    }

    // 4. Active Interactive Scene (Smooth Fade-In)
    ctx.save();
    ctx.globalAlpha = easeOutCubic(sceneFade);
    if (sceneIdx === 0) drawSceneLive(p, now, px, py);
    else if (sceneIdx === 1) drawSceneTug(p, now, px, py);
    else drawSceneExam(p, now, px, py);
    ctx.restore();

    // 5. Crisp Expanding Ripple Rings & Floating +Score Micro-Tags
    for (let i = rings.length - 1; i >= 0; i--) {
      const rg = rings[i];
      rg.r += (rg.maxR - rg.r) * 0.12;
      rg.life -= 0.032;
      if (rg.life <= 0) { rings.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
      ctx.strokeStyle = rg.color;
      ctx.globalAlpha = rg.life * 0.45;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    for (let i = floatTags.length - 1; i >= 0; i--) {
      const ft = floatTags[i];
      ft.y -= 0.7;
      ft.life -= 0.022;
      if (ft.life <= 0) { floatTags.splice(i, 1); continue; }
      ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = ft.color;
      ctx.globalAlpha = ft.life;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.globalAlpha = 1;
    }

    rafId = requestAnimationFrame(frame);
  }

  function resize() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return; // Ignore hidden-tab resize so HiDPI buffer never shrinks!
    w = Math.max(300, Math.round(rect.width));
    h = Math.max(210, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx = canvas.getContext('2d');
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function mount(canvasId) {
    stop();
    canvas = document.getElementById(canvasId);
    if (!canvas) return;
    darkT = document.documentElement.classList.contains('dark') ? 1 : 0;
    resize();
    canvas.onclick = handleClick;
    canvas.onmousemove = ev => {
      const rect = canvas.getBoundingClientRect();
      tx = clamp((ev.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
      ty = clamp((ev.clientY - rect.top) / Math.max(1, rect.height), 0, 1);
      hoverActive = true;
    };
    canvas.onmouseleave = () => { tx = 0.5; ty = 0.5; hoverActive = false; };
    window.addEventListener('resize', resize);
    syncHeroScenePills();
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  }

  return { mount, stop, resize, setScene, togglePanoramaMode };
})();
