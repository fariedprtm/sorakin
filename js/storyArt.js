/* SorakIN. — Elite Luminous Dot-Matrix × Color-Bloom Storybook Canvas Engine (60fps)
 * Inspired by AturJadwal's editorial dot-matrix storybook taste, crafted 100% originally for Indonesian schools:
 * 1) 4 Large Homepage Drama Story Cards (data-story-canvas="sleepy|tugmini|cattea|printer")
 * 2) Dedicated Animated Banners for Arsip (data-story-canvas="library") & Akun (data-story-canvas="stadium")
 * 3) 7 Live Animated Game-Tile Canvases in Ruang Kelas (canvas[data-game-anim])
 */
window.SorakStoryArt = (() => {
  let rafId = null;
  let startTs = 0;
  const storyClicks = {}; // { kind: { at: sec, x: norm, y: norm } }

  function isDark() { return document.documentElement.classList.contains('dark'); }

  function dotGrid(ctx, W, H, cols, rows, drawFn, dark) {
    const padX = 10, padY = 10;
    const stepX = (W - padX * 2) / (cols - 1);
    const stepY = (H - padY * 2) / (rows - 1);
    const baseR = Math.max(1.3, Math.min(stepX, stepY) * 0.34);

    // Subtle unlit matrix lattice (signature Bourdieu precision!)
    ctx.fillStyle = dark ? 'rgba(255, 255, 255, 0.045)' : 'rgba(19, 23, 34, 0.055)';
    for (let r = 0; r < rows; r++) {
      const py = padY + r * stepY;
      for (let c = 0; c < cols; c++) {
        ctx.beginPath();
        ctx.arc(padX + c * stepX, py, baseR * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const palette = dark
      ? { W: '#F8FAFC', B: '#818CF8', S: '#60A5FA', R: '#F87171', Y: '#FDE047', G: '#34D399', O: '#FB923C' }
      : { W: '#131722', B: '#1D4ED8', S: '#2563EB', R: '#D62828', Y: '#D97706', G: '#059669', O: '#EA580C' };

    function px(c, r, key = 'W', scale = 1.05, glow = false) {
      const ci = Math.round(c), ri = Math.round(r);
      if (ci < 0 || ci >= cols || ri < 0 || ri >= rows) return;
      const x = padX + ci * stepX, y = padY + ri * stepY;
      const col = palette[key] || palette.W;
      ctx.fillStyle = col;
      if (dark && glow) {
        ctx.shadowColor = col;
        ctx.shadowBlur = 7;
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.beginPath();
      ctx.arc(x, y, baseR * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    function rect(c0, r0, w, h, key = 'B', fill = false) {
      for (let r = r0; r < r0 + h; r++) {
        for (let c = c0; c < c0 + w; c++) {
          if (fill || r === r0 || r === r0 + h - 1 || c === c0 || c === c0 + w - 1) px(c, r, key);
        }
      }
    }

    function circle(cx, cy, rad, key = 'W', fill = false, glow = false) {
      for (let r = Math.floor(cy - rad - 1); r <= Math.ceil(cy + rad + 1); r++) {
        for (let c = Math.floor(cx - rad - 1); c <= Math.ceil(cx + rad + 1); c++) {
          const d = Math.hypot(c - cx, r - cy);
          if (fill ? d <= rad : Math.abs(d - rad) <= 0.6) px(c, r, key, 1.08, glow);
        }
      }
    }

    function line(x0, y0, x1, y1, key = 'W', glow = false) {
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let i = 0; i <= steps; i++) {
        px(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, key, 1.05, glow);
      }
    }

    drawFn({ px, rect, circle, line, cols, rows });
    ctx.shadowBlur = 0;
  }

  /* ==================== 1. FOUR LARGE HOMEPAGE STORYBOOK CARDS ==================== */
  // Card A: Sleepy Afternoon Class -> Balloon Pops -> Student Wakes Up Cheering with Stars!
  function drawStorySleepy(ctx, W, H, t, dark) {
    const phase = (t % 4.4) / 4.4;
    const awake = phase > 0.45;
    dotGrid(ctx, W, H, 28, 24, ({ px, rect, circle, line }) => {
      // School desk
      rect(3, 18, 22, 5, 'B', false);
      line(3, 19, 24, 19, 'B');

      if (!awake) {
        // Sleepy chibi head resting on desk + drifting Zzz dots!
        const bob = Math.sin(t * 3) * 0.6;
        circle(14, 13 + bob, 4.5, 'W', false);
        // Closed sleepy eyes (- -)
        line(11, 13 + bob, 13, 13 + bob, 'B');
        line(15, 13 + bob, 17, 13 + bob, 'B');
        // Rising Z-z-z dots
        const zLift = Math.floor((t * 3.5) % 6);
        px(20, 10 - zLift, 'S', 1.2, true); px(21, 10 - zLift, 'S', 1.2, true); px(20, 11 - zLift, 'S', 1.1); px(21, 12 - zLift, 'S', 1.1);
        px(23, 6 - (zLift % 4), 'Y', 1.2, true); px(24, 6 - (zLift % 4), 'Y', 1.2, true);
        // Approaching bouncy red SorakIN balloon from left!
        const bx = 4 + Math.min(6, phase * 18);
        circle(bx, 7 + Math.sin(t * 6), 2.5, 'R', true, true);
      } else {
        // AWAKE & CHEERING!! Jumping chibi with raised arms + bursting golden stars!
        const hop = Math.round(Math.abs(Math.sin(t * 9)) * 2.2);
        const hy = 11 - hop;
        circle(14, hy, 4.3, 'W', false, true);
        // Happy starry eyes (^ ^) & open smile
        px(12, hy - 1, 'Y', 1.3, true); px(16, hy - 1, 'Y', 1.3, true);
        line(13, hy + 2, 15, hy + 2, 'R', true);
        // Raised cheering arms!
        line(10, 16 - hop, 6, 11 - hop, 'W', true);
        line(18, 16 - hop, 22, 11 - hop, 'W', true);
        // Confetti burst stars overhead!
        const burst = (phase - 0.45) * 9;
        [[7, 5, 'R'], [14, 3, 'Y'], [21, 5, 'S'], [10, 4, 'G'], [18, 4, 'O']].forEach(([sx, sy, col], i) => {
          const dy = Math.sin(burst + i) * 1.4;
          px(sx, sy + dy, col, 1.45, true);
        });
      }
    }, dark);
  }

  // Card B: Non-Gadget Classroom Tug-of-War Rope Tugging Back & Forth!
  function drawStoryTugMini(ctx, W, H, t, dark) {
    const pull = Math.round(Math.sin(t * 3.4) * 3);
    dotGrid(ctx, W, H, 28, 24, ({ px, circle, line }) => {
      // Overhead festival pennant flags
      for (let c = 2; c <= 25; c += 4) {
        const yOff = Math.round(Math.sin(c * 0.25) * 1.5);
        px(c, 2 + yOff, c % 8 === 2 ? 'R' : 'S', 1.25, true);
        px(c + 1, 3 + yOff, 'Y', 1.1, true);
      }
      // Center dotted win line on ground
      for (let r = 17; r <= 22; r += 2) px(14, r, 'Y', 1.0);
      line(2, 20, 25, 20, 'B');

      // Braided Rope + Moving Glowing Ribbon!
      line(5 + pull, 14, 22 + pull, 14, 'O', true);
      px(14 + pull, 14, 'Y', 1.5, true);
      px(14 + pull, 15, 'R', 1.35, true);
      px(14 + pull, 16, 'Y', 1.2, true);

      // Left Chibi Team (Merah) leaning & pulling left!
      const lx = 7 + pull;
      circle(lx - 1, 10, 2.2, 'R', false, true);
      line(lx, 12, lx + 1, 17, 'R', true);
      line(lx + 1, 17, lx - 1, 20, 'W');
      line(lx + 1, 17, lx + 3, 20, 'W');
      line(lx, 14, lx + 3, 14, 'W');

      // Right Chibi Team (Biru) leaning & pulling right!
      const rx = 20 + pull;
      circle(rx + 1, 10, 2.2, 'S', false, true);
      line(rx, 12, rx - 1, 17, 'S', true);
      line(rx - 1, 17, rx + 1, 20, 'W');
      line(rx - 1, 17, rx - 3, 20, 'W');
      line(rx, 14, rx - 3, 14, 'W');
    }, dark);
  }

  // Card C: Adorable "Bu Kucing" Teacher Sipping Warm Tea while Scores Auto-Stack! (Bourdieu × Cuteness Icon!)
  function drawStoryCatTea(ctx, W, H, t, dark) {
    dotGrid(ctx, W, H, 28, 24, ({ px, rect, circle, line }) => {
      // Cute Cat Ears & Round Head!
      circle(12, 10, 4.6, 'W', false, true);
      // Pointy cat ears
      px(8, 5, 'W', 1.2); px(9, 4, 'W', 1.2); px(10, 5, 'W', 1.2);
      px(14, 5, 'W', 1.2); px(15, 4, 'W', 1.2); px(16, 5, 'W', 1.2);
      // Cute Teacher Round Glasses + Blinking Eyes!
      const blink = (t % 3.4) > 3.25;
      if (blink) {
        line(9, 10, 11, 10, 'S', true); line(13, 10, 15, 10, 'S', true);
      } else {
        px(10, 10, 'S', 1.25, true); px(14, 10, 'S', 1.25, true);
      }
      // Rosy whiskers / blush & cute kitty smile (:3)
      px(8, 11, 'R', 1.15, true); px(16, 11, 'R', 1.15, true);
      px(12, 12, 'O', 1.15, true);

      // Cozy Torso
      circle(12, 18, 4.8, 'B', false);

      // Steaming Warm Tea Mug held on right!
      const sip = Math.sin(t * 2.2) > 0.65 ? -1 : 0;
      rect(19, 14 + sip, 5, 5, 'Y', true);
      px(24, 15 + sip, 'Y'); px(24, 17 + sip, 'Y');
      // Rising wavy steam dots!
      const st = Math.floor((t * 4) % 4);
      px(20 + (st % 2), 12 + sip - st * 0.8, 'W', 1.0);
      px(22 - (st % 2), 11 + sip - ((st + 2) % 4) * 0.8, 'S', 1.0);

      // Auto-Synced Floating Checkmark Score Pills on Left!
      const pop = (t * 2) % 3;
      if (pop > 0.5) px(3, 6, 'G', 1.35, true);
      if (pop > 1.2) px(4, 10, 'G', 1.35, true);
      if (pop > 1.9) px(3, 14, 'G', 1.35, true);
    }, dark);
  }

  // Card D: Thermal Quiz Printer Feeding Out Serrated 30-Soal Sheet -> Transforming into Sparkles!
  function drawStoryPrinter(ctx, W, H, t, dark) {
    const feed = (t % 3.2) / 3.2;
    const sheetH = Math.min(11, Math.floor(feed * 14));
    dotGrid(ctx, W, H, 28, 24, ({ px, rect, line }) => {
      // Metallic Printer Slot Top
      rect(4, 3, 20, 4, 'B', false);
      px(21, 4, 'R', 1.35, true); // Red power LED
      px(19, 4, 'G', 1.1, true); // Green ready LED

      // Rolling Paper Sheet with Serrated Bottom Edge!
      if (sheetH >= 2) {
        rect(7, 7, 14, sheetH, 'W', false);
        // Printed question lines & colored answer dots inside sheet
        for (let r = 9; r < 6 + sheetH; r += 2) {
          px(9, r, r % 4 === 1 ? 'R' : 'S', 1.15, true);
          line(11, r, 18, r, 'B');
        }
        // Serrated teeth at bottom of paper!
        for (let c = 7; c <= 20; c += 2) {
          px(c, 7 + sheetH, 'W', 1.0);
        }
      }
      // Twinkling sparkle stars when sheet completes!
      if (feed > 0.65) {
        px(4, 14, 'Y', 1.4, true);
        px(24, 12, 'Y', 1.4, true);
        px(23, 18, 'G', 1.3, true);
      }
    }, dark);
  }

  /* ==================== 2. ANIMATED BANNERS FOR ARSIP (LIBRARY) & AKUN (STADIUM) ==================== */
  function drawBannerLibrary(ctx, W, H, t, dark) {
    dotGrid(ctx, W, H, 36, 14, ({ px, rect, line }) => {
      // Bookshelf rows with colorful spine books popping softly
      line(2, 11, 33, 11, 'B');
      const cols = ['R', 'S', 'Y', 'G', 'O', 'R', 'S'];
      cols.forEach((col, i) => {
        const bx = 4 + i * 4;
        const lift = Math.floor(t * 2.5) % cols.length === i ? 2 : 0;
        rect(bx, 4 - lift, 3, 7, col, false);
        px(bx + 1, 6 - lift, 'W', 1.1, true);
      });
      // Floating twinkling reading star
      const sx = 6 + ((t * 5) % 24);
      px(sx, 2 + Math.round(Math.sin(t * 4)), 'Y', 1.45, true);
    }, dark);
  }

  function drawBannerStadium(ctx, W, H, t, dark) {
    dotGrid(ctx, W, H, 36, 14, ({ px, rect, line }) => {
      // 3-Tier Dot Podium (Silver, Gold Center, Bronze)
      rect(10, 9, 5, 4, 'S', false);
      rect(15, 6, 6, 7, 'Y', false);
      rect(21, 10, 5, 3, 'O', false);
      // Floating glowing Trophy Crown above #1!
      const bob = Math.round(Math.sin(t * 4.5));
      px(16, 3 + bob, 'Y', 1.35, true); px(18, 2 + bob, 'Y', 1.5, true); px(20, 3 + bob, 'Y', 1.35, true);
      line(16, 4 + bob, 20, 4 + bob, 'Y', true);
      // Cheering firework bursts left & right!
      const f = (t * 2.2) % 1;
      const rad = 1 + f * 3.5;
      [[6, 5, 'R'], [30, 5, 'S']].forEach(([fx, fy, col]) => {
        for (let a = 0; a < 6; a++) {
          const ang = (a * Math.PI) / 3 + t;
          px(fx + Math.cos(ang) * rad, fy + Math.sin(ang) * rad * 0.7, col, 1.3 * (1 - f * 0.4), true);
        }
      });
    }, dark);
  }

  /* ==================== 3. SEVEN LIVE ANIMATED GAME-TILE CANVASES IN RUANG KELAS ==================== */
  function drawGameTileIcon(cv, t) {
    const rect = cv.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);
    const kind = cv.dataset.gameAnim;
    const cx = W / 2, cy = H / 2;

    if (kind === 'host') {
      // Soundwave Quiz Mic pulsing
      ctx.fillStyle = '#1D4ED8';
      ctx.beginPath(); ctx.roundRect(cx - 5, cy - 11, 10, 14, 5); ctx.fill();
      ctx.strokeStyle = '#1D4ED8'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(cx, cy - 1, 9, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, cy + 8); ctx.lineTo(cx, cy + 13); ctx.moveTo(cx - 5, cy + 13); ctx.lineTo(cx + 5, cy + 13); ctx.stroke();
      const w = (t * 2.4) % 1;
      ctx.strokeStyle = `rgba(29,78,216,${1 - w})`; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(cx + 9, cy - 5, 3 + w * 6, -0.7, 0.7); ctx.stroke();
    } else if (kind === 'tug') {
      // Oscillating braided rope + ribbon!
      const sh = Math.sin(t * 5.2) * 5;
      ctx.strokeStyle = '#92400E'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(4, cy); ctx.lineTo(W - 4, cy); ctx.stroke();
      ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(4, cy); ctx.lineTo(W - 4, cy); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#D62828'; ctx.beginPath(); ctx.arc(cx + sh, cy, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FBBF24'; ctx.beginPath(); ctx.moveTo(cx + sh - 3, cy + 3); ctx.lineTo(cx + sh + 3, cy + 3); ctx.lineTo(cx + sh, cy + 12); ctx.closePath(); ctx.fill();
    } else if (kind === 'match') {
      // Smooth 3D horizontal flipping card!
      const sc = Math.cos(t * 2.6);
      const isFront = sc >= 0;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(Math.max(0.12, Math.abs(sc)), 1);
      ctx.fillStyle = isFront ? '#D62828' : '#FEF3C7';
      ctx.strokeStyle = isFront ? '#991B1B' : '#D97706'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-11, -13, 22, 26, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = isFront ? '#FFFFFF' : '#92400E';
      ctx.font = '800 12px "Fredoka", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(isFront ? '★' : '✓', 0, 1);
      ctx.restore();
    } else if (kind === 'balloon') {
      // Bobbing glossy balloon + shimmer!
      const bob = Math.sin(t * 3.6) * 2.5;
      ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(cx, cy + 9 + bob); ctx.quadraticCurveTo(cx - 3, cy + 14, cx + 2, cy + 18); ctx.stroke();
      ctx.fillStyle = '#EA580C';
      ctx.beginPath(); ctx.ellipse(cx, cy - 2 + bob, 10, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.48)';
      ctx.beginPath(); ctx.ellipse(cx - 3.5, cy - 6 + bob, 2.5, 4.2, -0.3, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'snakes') {
      // Tumbling 3D Pip Die!
      const rot = Math.sin(t * 3.5) * 0.28;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#059669'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.roundRect(-11, -11, 22, 22, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#059669';
      [[-5, -5], [5, -5], [0, 0], [-5, 5], [5, 5]].forEach(([px, py]) => {
        ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
    } else if (kind === 'relay') {
      // Pulsing Bomb with Sizzling Spark!
      const pulse = 1 + Math.sin(t * 8) * 0.06;
      ctx.save(); ctx.translate(cx, cy + 2); ctx.scale(pulse, pulse);
      ctx.fillStyle = '#1E293B'; ctx.beginPath(); ctx.arc(0, 2, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#92400E'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(3, -8); ctx.quadraticCurveTo(8, -14, 12, -10); ctx.stroke();
      ctx.fillStyle = Math.sin(t * 18) > 0 ? '#FDE047' : '#EF4444';
      ctx.beginPath(); ctx.arc(12, -10, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (kind === 'boxes') {
      // Bouncing Gift Box with Popping Star Lid!
      const lidLift = Math.abs(Math.sin(t * 3.2)) * 4;
      ctx.fillStyle = '#475569';
      ctx.beginPath(); ctx.roundRect(cx - 10, cy - 2, 20, 14, 4); ctx.fill();
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(cx - 2, cy - 2, 4, 14);
      ctx.fillStyle = '#D62828';
      ctx.beginPath(); ctx.roundRect(cx - 12, cy - 8 - lidLift, 24, 6, 3); ctx.fill();
      ctx.fillStyle = '#FDE047';
      ctx.beginPath(); ctx.arc(cx, cy - 11 - lidLift, 2.6, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'rocket') {
      // Tilted Blasting Space Rocket with Roaring Flame & Star Sparkle!
      const bob = Math.sin(t * 7) * 1.8;
      ctx.save();
      ctx.translate(cx + bob * 0.4, cy - bob);
      ctx.rotate(-0.68);
      // Flame
      const fl = 6 + Math.sin(t * 24) * 2.5;
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath(); ctx.moveTo(-4, 8); ctx.lineTo(4, 8); ctx.lineTo(0, 8 + fl); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath(); ctx.moveTo(-2, 8); ctx.lineTo(2, 8); ctx.lineTo(0, 8 + fl * 0.65); ctx.closePath(); ctx.fill();
      // Fins
      ctx.fillStyle = '#D62828';
      ctx.beginPath(); ctx.moveTo(-6, 3); ctx.lineTo(-10, 9); ctx.lineTo(-4, 8); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(6, 3); ctx.lineTo(10, 9); ctx.lineTo(4, 8); ctx.closePath(); ctx.fill();
      // Body
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#4F46E5'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -13); ctx.quadraticCurveTo(8, -4, 6, 8); ctx.lineTo(-6, 8); ctx.quadraticCurveTo(-8, -4, 0, -13); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Nose cone + Cockpit Window
      ctx.fillStyle = '#D62828';
      ctx.beginPath(); ctx.moveTo(0, -13); ctx.quadraticCurveTo(4.2, -8, 4.5, -5); ctx.lineTo(-4.5, -5); ctx.quadraticCurveTo(-4.2, -8, 0, -13); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath(); ctx.arc(0, 0.5, 3.1, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (kind === 'buzzer') {
      // AirConsole-style Dome Buzzer Button with Pulsing Ring!
      const press = Math.max(0, Math.sin(t * 4.5)) * 2.5;
      ctx.strokeStyle = 'rgba(214,40,40,0.35)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(cx, cy, 13 + (t * 8 % 5), 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#334155';
      ctx.beginPath(); ctx.roundRect(cx - 12, cy + 5, 24, 6, 3); ctx.fill();
      ctx.fillStyle = '#D62828';
      ctx.beginPath(); ctx.arc(cx, cy + 5 + press, 10, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FCA5A5';
      ctx.beginPath(); ctx.arc(cx - 3.5, cy + press, 2.4, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'crown') {
      // Rabbids Party-style Floating Golden Crown!
      const hover = Math.sin(t * 4) * 2.2;
      ctx.save(); ctx.translate(cx, cy - hover);
      ctx.fillStyle = '#F59E0B'; ctx.strokeStyle = '#B45309'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-11, 6); ctx.lineTo(-12, -5); ctx.lineTo(-5, 0); ctx.lineTo(0, -8); ctx.lineTo(5, 0); ctx.lineTo(12, -5); ctx.lineTo(11, 6);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#D62828'; ctx.beginPath(); ctx.arc(0, 2, 2.1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(-6, 2.5, 1.5, 0, Math.PI * 2); ctx.arc(6, 2.5, 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  /* ==================== 4. SIX 60FPS ANIMATED MEDAL CANVASES FOR JEJAK MENGAJAR ==================== */
  function drawBadgeMedal(cv, t) {
    const kind = cv.dataset.badgeAnim;
    const unlocked = cv.dataset.badgeOk === '1';
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    const cx = W / 2, cy = H / 2;
    ctx.clearRect(0, 0, W, H);

    // Subtle glowing orbital aura behind unlocked medals
    if (unlocked) {
      const glow = 0.22 + Math.sin(t * 3.5) * 0.08;
      ctx.fillStyle = kind === 'pro' ? `rgba(99,102,241,${glow})`
        : kind === 'profile' ? `rgba(16,185,129,${glow})`
        : kind === 'squad' ? `rgba(245,158,11,${glow})`
        : kind === 'packs' ? `rgba(214,40,40,${glow})`
        : `rgba(29,78,216,${glow})`;
      ctx.beginPath(); ctx.arc(cx, cy, 19, 0, Math.PI * 2); ctx.fill();
    }

    const mutedMain = '#94A3B8', mutedSoft = '#CBD5E1';

    if (kind === 'packs') {
      // Stacking Floating Quiz Notebooks with Shimmering Page Lift!
      const lift = Math.sin(t * 3.4) * 2.2;
      ctx.fillStyle = unlocked ? '#1D4ED8' : mutedSoft;
      ctx.beginPath(); ctx.roundRect(cx - 12, cy - 2, 20, 14, 3); ctx.fill();
      ctx.fillStyle = unlocked ? '#D62828' : mutedMain;
      ctx.beginPath(); ctx.roundRect(cx - 8, cy - 10 - lift, 20, 15, 3); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx - 4, cy - 6 - lift, 11, 2);
      ctx.fillRect(cx - 4, cy - 2 - lift, 8, 2);
      if (unlocked) {
        ctx.fillStyle = '#FDE047';
        ctx.beginPath(); ctx.arc(cx + 12, cy - 12 - lift, 2.3 + Math.sin(t * 8) * 0.6, 0, Math.PI * 2); ctx.fill();
      }
    } else if (kind === 'questions') {
      // Animated Pen Writing Sparkling Question Lines!
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = unlocked ? '#1D4ED8' : mutedMain; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(cx - 12, cy - 13, 22, 26, 4); ctx.fill(); ctx.stroke();
      const prog = (t * 0.85) % 1;
      ctx.strokeStyle = unlocked ? '#60A5FA' : mutedSoft; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 7, cy - 6); ctx.lineTo(cx - 7 + 12 * Math.min(1, prog * 2), cy - 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 7, cy); ctx.lineTo(cx - 7 + 12 * Math.max(0, Math.min(1, (prog - 0.3) * 2)), cy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 7, cy + 6); ctx.lineTo(cx - 7 + 9 * Math.max(0, Math.min(1, (prog - 0.6) * 2.5)), cy + 6); ctx.stroke();
      // Moving Pencil Nib
      const px = cx + 4 + Math.sin(t * 6) * 3, py = cy - 4 + Math.cos(t * 6) * 4;
      ctx.save(); ctx.translate(px, py); ctx.rotate(0.6);
      ctx.fillStyle = unlocked ? '#F59E0B' : mutedMain;
      ctx.fillRect(-2, -8, 4, 12);
      ctx.fillStyle = '#131722';
      ctx.beginPath(); ctx.moveTo(-2, 4); ctx.lineTo(2, 4); ctx.lineTo(0, 8); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (kind === 'sessions') {
      // Pulsing Classroom Stage Spotlights + Rising Star!
      const sway = Math.sin(t * 3.2) * 5;
      ctx.fillStyle = unlocked ? 'rgba(251, 146, 60, 0.28)' : 'rgba(148,163,184,0.18)';
      ctx.beginPath(); ctx.moveTo(cx - 12, cy + 14); ctx.lineTo(cx - 2 + sway, cy - 14); ctx.lineTo(cx + 6 + sway, cy - 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = unlocked ? '#EA580C' : mutedMain;
      ctx.beginPath(); ctx.roundRect(cx - 13, cy + 5, 26, 9, 3); ctx.fill();
      const hop = Math.abs(Math.sin(t * 5)) * 4;
      ctx.fillStyle = unlocked ? '#FACC15' : mutedSoft;
      ctx.beginPath(); ctx.arc(cx, cy - 4 - hop, 6.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(cx - 2, cy - 6 - hop, 1.5, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'profile') {
      // Rotating Verification Seal Ring + Breathing Emerald Checkmark!
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.9);
      ctx.strokeStyle = unlocked ? '#10B981' : mutedMain; ctx.lineWidth = 2.2; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]); ctx.restore();
      const s = 1 + Math.sin(t * 4) * 0.06;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
      ctx.fillStyle = unlocked ? '#059669' : mutedSoft;
      ctx.beginPath(); ctx.arc(0, 0, 10.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(-4.5, 0.5); ctx.lineTo(-1, 4); ctx.lineTo(5, -3.5); ctx.stroke();
      ctx.restore();
    } else if (kind === 'squad') {
      // 3 Cute Bouncing Mini Chibi Students Waving in Wave!
      const cols = unlocked ? ['#D62828', '#F59E0B', '#1D4ED8'] : [mutedMain, mutedSoft, mutedMain];
      [-11, 0, 11].forEach((ox, i) => {
        const bounce = Math.abs(Math.sin(t * 4.5 + i * 0.9)) * 4;
        ctx.fillStyle = cols[i];
        ctx.beginPath(); ctx.roundRect(cx + ox - 4.5, cy + 2 - bounce, 9, 9, 4); ctx.fill();
        ctx.fillStyle = unlocked ? '#F7C9A6' : '#E2E8F0';
        ctx.beginPath(); ctx.arc(cx + ox, cy - 3 - bounce, 4.5, 0, Math.PI * 2); ctx.fill();
      });
    } else if (kind === 'pro') {
      // Faceted Shimmering Diamond / Crown Gem with Orbiting Light Sparkles!
      const bob = Math.sin(t * 3.6) * 2.2;
      ctx.save(); ctx.translate(cx, cy + bob);
      const grad = ctx.createLinearGradient(-12, -12, 12, 12);
      if (unlocked) {
        grad.addColorStop(0, '#38BDF8'); grad.addColorStop(0.5, '#6366F1'); grad.addColorStop(1, '#A855F7');
      } else {
        grad.addColorStop(0, '#CBD5E1'); grad.addColorStop(1, '#94A3B8');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -14); ctx.lineTo(13, -3); ctx.lineTo(0, 14); ctx.lineTo(-13, -3);
      ctx.closePath(); ctx.fill();
      // Facet glint
      ctx.fillStyle = `rgba(255,255,255,${(0.35 + Math.sin(t * 6) * 0.25).toFixed(2)})`;
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(6, -3); ctx.lineTo(0, 14); ctx.lineTo(-6, -3); ctx.closePath(); ctx.fill();
      ctx.restore();
      if (unlocked) {
        const ang = t * 2.4;
        ctx.fillStyle = '#FDE047';
        ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * 16, cy + Math.sin(ang) * 11, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath(); ctx.arc(cx - Math.cos(ang) * 15, cy - Math.sin(ang) * 10, 1.8, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function renderAll(now) {
    const t = (now - startTs) * 0.001;
    const dark = isDark();

    // 1. Render all visible Storybook Dot-Matrix Cards & Tab Banners (Now Interactive on Click!)
    const stories = document.querySelectorAll('canvas[data-story-canvas]');
    stories.forEach(cv => {
      const kind = cv.dataset.storyCanvas;
      if (!cv.dataset.storyBound && cv.addEventListener) {
        cv.dataset.storyBound = '1';
        cv.style.cursor = 'pointer';
        cv.addEventListener('click', (ev) => {
          const r = cv.getBoundingClientRect();
          storyClicks[kind] = {
            at: (performance.now() - startTs) * 0.001,
            x: r.width ? (ev.clientX - r.left) / r.width : 0.5,
            y: r.height ? (ev.clientY - r.top) / r.height : 0.5
          };
          if (typeof SorakSound !== 'undefined') SorakSound.pop();
        });
      }
      const rect = cv.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const tw = Math.round(rect.width * dpr), th = Math.round(rect.height * dpr);
      if (cv.width !== tw || cv.height !== th) { cv.width = tw; cv.height = th; }
      const ctx = cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);

      const clk = storyClicks[kind];
      const boostAge = clk ? (t - clk.at) : 99;
      const tBoost = boostAge < 1.2 ? t + (1.2 - boostAge) * 1.4 : t;

      if (kind === 'sleepy') drawStorySleepy(ctx, rect.width, rect.height, tBoost, dark);
      else if (kind === 'tugmini') drawStoryTugMini(ctx, rect.width, rect.height, tBoost, dark);
      else if (kind === 'cattea') drawStoryCatTea(ctx, rect.width, rect.height, tBoost, dark);
      else if (kind === 'printer') drawStoryPrinter(ctx, rect.width, rect.height, tBoost, dark);
      else if (kind === 'library') drawBannerLibrary(ctx, rect.width, rect.height, tBoost, dark);
      else if (kind === 'stadium') drawBannerStadium(ctx, rect.width, rect.height, tBoost, dark);

      // Interactive Click Sparkle Ring Burst right inside the Storybook Canvas!
      if (clk && boostAge >= 0 && boostAge < 0.85) {
        const bx = clk.x * rect.width, by = clk.y * rect.height;
        const p = boostAge / 0.85;
        const cols = ['#FDE047', '#FB7185', '#38BDF8', '#34D399'];
        for (let i = 0; i < 10; i++) {
          const ang = (i / 10) * Math.PI * 2 + p * 1.2;
          const dist = 6 + p * 44;
          ctx.save();
          ctx.globalAlpha = 1 - p;
          ctx.fillStyle = cols[i % cols.length];
          ctx.beginPath();
          ctx.arc(bx + Math.cos(ang) * dist, by + Math.sin(ang) * dist, 3.2 * (1 - p * 0.5), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    });

    // 2. Render all Live Animated Game-Tile Canvases in Ruang Kelas
    const gameTiles = document.querySelectorAll('canvas[data-game-anim]');
    gameTiles.forEach(cv => drawGameTileIcon(cv, t));

    // 3. Render all 6 Live Animated Jejak Mengajar Medal Canvases in Akun
    const badges = document.querySelectorAll('canvas[data-badge-anim]');
    badges.forEach(cv => drawBadgeMedal(cv, t));

    // 4. Render all 6 Crisp HiDPI Vector Feature Icons (Homepage 4 Cards + Arsip + Akun)
    const dotIcons = document.querySelectorAll('canvas[data-dot-icon]');
    dotIcons.forEach(cv => drawFeatureIcon(cv, t, dark));

    // 5. Render Calm Editorial Quiz-Forge Preview Stage (#chibiClassroomCanvas in Buat Kuis empty state)
    const previewCv = document.getElementById('chibiClassroomCanvas');
    if (previewCv) drawQuizForgeStage(previewCv, t, dark);

    rafId = requestAnimationFrame(renderAll);
  }

  function rrectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawFeatureIcon(cv, t, dark) {
    const kind = cv.dataset.dotIcon;
    const rect = cv.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sz = Math.round(rect.width);
    if (cv.width !== Math.round(sz * dpr) || cv.height !== Math.round(sz * dpr)) {
      cv.width = Math.round(sz * dpr);
      cv.height = Math.round(sz * dpr);
    }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, sz, sz);
    const cx = sz * 0.5, cy = sz * 0.5;
    const sc = sz / 44;
    ctx.save();
    ctx.scale(sc, sc);

    if (kind === 'link') {
      // Sleek Smartphone + Pulsing Live Emerald Signal Wave
      rrectPath(ctx, 13, 8, 18, 28, 4.5);
      ctx.fillStyle = dark ? '#1E293B' : '#EFF6FF';
      ctx.fill();
      ctx.strokeStyle = dark ? '#60A5FA' : '#1D4ED8';
      ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = dark ? '#60A5FA' : '#1D4ED8';
      ctx.fillRect(19, 32, 6, 1.8);
      // Pulsing emerald live dot & wave
      const p = (t * 1.4) % 1;
      ctx.beginPath(); ctx.arc(22, 19, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#10B981'; ctx.fill();
      ctx.beginPath(); ctx.arc(22, 19, 3 + p * 7, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(16,185,129,${(1 - p) * 0.7})`; ctx.lineWidth = 1.6; ctx.stroke();
    } else if (kind === 'projector') {
      // Cinema Projector Screen + Live Crimson Play Indicator
      rrectPath(ctx, 8, 10, 28, 19, 4);
      ctx.fillStyle = dark ? '#271519' : '#FFF1F2';
      ctx.fill();
      ctx.strokeStyle = dark ? '#F87171' : '#D62828';
      ctx.lineWidth = 2; ctx.stroke();
      // Stand
      ctx.beginPath(); ctx.moveTo(22, 29); ctx.lineTo(22, 35); ctx.moveTo(15, 35); ctx.lineTo(29, 35);
      ctx.strokeStyle = dark ? '#94A3B8' : '#475569'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.stroke();
      // Gentle pulsing play triangle
      const s = 1 + Math.sin(t * 3.2) * 0.08;
      ctx.save(); ctx.translate(22, 19.5); ctx.scale(s, s);
      ctx.beginPath(); ctx.moveTo(-3.5, -5); ctx.lineTo(5.5, 0); ctx.lineTo(-3.5, 5); ctx.closePath();
      ctx.fillStyle = dark ? '#F87171' : '#D62828'; ctx.fill();
      ctx.restore();
    } else if (kind === 'team') {
      // Smooth Rotating 3-Team Wheel (Merah / Biru / Abu)
      const ang = t * 0.75;
      const segs = ['#D62828', '#1D4ED8', '#64748B'];
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(22, 22);
        ctx.arc(22, 22, 13, ang + i * (Math.PI * 2 / 3), ang + (i + 1) * (Math.PI * 2 / 3));
        ctx.closePath();
        ctx.fillStyle = segs[i]; ctx.fill();
      }
      ctx.beginPath(); ctx.arc(22, 22, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = dark ? '#111316' : '#FFFFFF'; ctx.fill();
      // Top pointer
      ctx.beginPath(); ctx.moveTo(22, 11); ctx.lineTo(19, 6); ctx.lineTo(25, 6); ctx.closePath();
      ctx.fillStyle = '#F59E0B'; ctx.fill();
    } else if (kind === 'lineup') {
      // Matchday Crest Shield + Shimmering Gold Star
      ctx.beginPath();
      ctx.moveTo(22, 7); ctx.lineTo(34, 12); ctx.lineTo(33, 25);
      ctx.quadraticCurveTo(22, 36, 22, 37);
      ctx.quadraticCurveTo(22, 36, 11, 25); ctx.lineTo(10, 12); ctx.closePath();
      ctx.fillStyle = dark ? '#241D0F' : '#FEF3C7'; ctx.fill();
      ctx.strokeStyle = '#D97706'; ctx.lineWidth = 2; ctx.stroke();
      // Rotating subtle star
      const pulse = 1 + Math.sin(t * 3.4) * 0.1;
      ctx.save(); ctx.translate(22, 21.5); ctx.scale(pulse, pulse);
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a1 = -Math.PI / 2 + i * (Math.PI * 2 / 5);
        const a2 = a1 + Math.PI / 5;
        if (i === 0) ctx.moveTo(Math.cos(a1) * 7.5, Math.sin(a1) * 7.5);
        else ctx.lineTo(Math.cos(a1) * 7.5, Math.sin(a1) * 7.5);
        ctx.lineTo(Math.cos(a2) * 3.3, Math.sin(a2) * 3.3);
      }
      ctx.closePath(); ctx.fillStyle = '#D97706'; ctx.fill();
      ctx.restore();
    } else if (kind === 'arsip') {
      // Crisp Stacked Quiz Notebooks gently breathing
      const bob = Math.sin(t * 2.4) * 1.4;
      rrectPath(ctx, 13, 14 + bob * 0.5, 21, 21, 3.5);
      ctx.fillStyle = dark ? '#1E293B' : '#DBEAFE'; ctx.fill();
      ctx.strokeStyle = dark ? '#60A5FA' : '#1D4ED8'; ctx.lineWidth = 1.6; ctx.stroke();
      rrectPath(ctx, 9, 9 - bob * 0.5, 21, 22, 3.5);
      ctx.fillStyle = dark ? '#111317' : '#FFFFFF'; ctx.fill();
      ctx.strokeStyle = dark ? '#93C5FD' : '#1D4ED8'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = '#D62828'; ctx.fillRect(10, 10 - bob * 0.5, 3.5, 20);
      ctx.fillStyle = dark ? '#94A3B8' : '#64748B';
      ctx.fillRect(16, 15 - bob * 0.5, 10, 2);
      ctx.fillRect(16, 20 - bob * 0.5, 7, 2);
    } else if (kind === 'trophy') {
      // Precision Brushed-Gold Trophy Cup
      const bob = Math.sin(t * 2.8) * 1.3;
      ctx.save(); ctx.translate(0, bob);
      ctx.beginPath();
      ctx.moveTo(14, 11); ctx.lineTo(30, 11); ctx.lineTo(28, 22);
      ctx.quadraticCurveTo(22, 27, 16, 22); ctx.closePath();
      ctx.fillStyle = '#F59E0B'; ctx.fill();
      ctx.strokeStyle = '#B45309'; ctx.lineWidth = 1.6; ctx.stroke();
      // Handles
      ctx.beginPath(); ctx.arc(13, 16, 3.5, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
      ctx.beginPath(); ctx.arc(31, 16, 3.5, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
      // Pedestal
      ctx.fillStyle = '#D97706'; ctx.fillRect(20, 25, 4, 6);
      rrectPath(ctx, 15, 31, 14, 3.5, 1.5); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawQuizForgeStage(cv, t, dark) {
    const rect = cv.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width), h = Math.round(rect.height);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Calm studio backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    if (dark) {
      bg.addColorStop(0, '#101217'); bg.addColorStop(1, '#0B0D11');
    } else {
      bg.addColorStop(0, '#FBF8F3'); bg.addColorStop(1, '#F3EDE2');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle architectural grid
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.035)' : 'rgba(19,23,34,0.04)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 28; x < w; x += 28) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); }
    for (let y = 28; y < h; y += 28) { ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); }
    ctx.stroke();

    // Floating crisp Quiz Blueprint Paper Sheet in center
    const cardW = Math.min(410, w - 44);
    const cardH = Math.min(168, h - 54);
    const bob = Math.sin(t * 1.8) * 3.5;
    const cx = Math.round((w - cardW) * 0.5);
    const cy = Math.round((h - cardH) * 0.5 - 6 + bob);

    // Layered back paper for depth
    rrectPath(ctx, cx + 10, cy + 9, cardW - 20, cardH, 16);
    ctx.fillStyle = dark ? '#151922' : '#EFEAE0';
    ctx.fill();
    ctx.strokeStyle = dark ? '#252B37' : '#DFD8CA';
    ctx.lineWidth = 1; ctx.stroke();

    // Front main paper sheet
    ctx.save();
    ctx.shadowColor = dark ? 'rgba(0,0,0,0.55)' : 'rgba(19,23,34,0.09)';
    ctx.shadowBlur = 22; ctx.shadowOffsetY = 10;
    rrectPath(ctx, cx, cy, cardW, cardH, 16);
    ctx.fillStyle = dark ? '#14171D' : '#FFFFFF';
    ctx.fill();
    ctx.restore();
    rrectPath(ctx, cx, cy, cardW, cardH, 16);
    ctx.strokeStyle = dark ? '#2A303D' : '#E5DFD3';
    ctx.lineWidth = 1.2; ctx.stroke();

    // Top sheet header bar
    ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = dark ? '#F3F4F6' : '#131722';
    ctx.fillText('Pratinjau Lembar Soal · Siap Cetak & Main', cx + 16, cy + 25);

    // Animated HOTS pill on top-right
    const pillW = 86;
    rrectPath(ctx, cx + cardW - pillW - 14, cy + 12, pillW, 19, 7);
    ctx.fillStyle = dark ? 'rgba(245,188,66,0.14)' : '#FEF3C7';
    ctx.fill();
    ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = dark ? '#F5BC42' : '#B45309';
    ctx.fillText('C2–C5 HOTS', cx + cardW - pillW - 2, cy + 25);

    // 2 stylized live question rows
    const activeRow = Math.floor(t * 0.55) % 2;
    for (let r = 0; r < 2; r++) {
      const ry = cy + 44 + r * 54;
      const isHi = r === activeRow;
      rrectPath(ctx, cx + 14, ry, cardW - 28, 44, 10);
      ctx.fillStyle = dark ? (isHi ? '#1A1E28' : '#11141A') : (isHi ? '#FAF7F2' : '#FFFFFF');
      ctx.fill();
      ctx.strokeStyle = isHi ? (dark ? 'rgba(96,165,250,0.4)' : '#BFDBFE') : (dark ? '#232833' : '#EFECE6');
      ctx.lineWidth = 1; ctx.stroke();

      // Number circle
      rrectPath(ctx, cx + 22, ry + 11, 20, 20, 6);
      ctx.fillStyle = isHi ? '#1D4ED8' : (dark ? '#242936' : '#E2E8F0');
      ctx.fill();
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = isHi ? '#FFFFFF' : (dark ? '#94A3B8' : '#475569');
      ctx.fillText(`#${r + 1}`, cx + 26.5, ry + 24.5);

      // Question text bars
      rrectPath(ctx, cx + 50, ry + 11, (cardW - 110) * (r === 0 ? 0.86 : 0.72), 6.5, 3);
      ctx.fillStyle = dark ? '#384052' : '#CBD5E1'; ctx.fill();

      // 4 Option chips A B C D
      const optW = Math.max(32, (cardW - 102) / 4 - 5);
      for (let oi = 0; oi < 4; oi++) {
        const ox = cx + 50 + oi * (optW + 5);
        const isAns = isHi && oi === (r === 0 ? 1 : 2);
        rrectPath(ctx, ox, ry + 24, optW, 11, 4);
        ctx.fillStyle = isAns ? (dark ? 'rgba(16,185,129,0.22)' : '#D1FAE5') : (dark ? '#171B24' : '#F8FAFC');
        ctx.fill();
        ctx.strokeStyle = isAns ? '#10B981' : (dark ? '#282F3D' : '#E2E8F0');
        ctx.lineWidth = 0.9; ctx.stroke();
      }
    }

    // Soft optical verification scan line
    const scanY = cy + 38 + ((t * 42) % (cardH - 46));
    const sg = ctx.createLinearGradient(cx, scanY - 12, cx, scanY + 2);
    sg.addColorStop(0, 'rgba(29,78,216,0)');
    sg.addColorStop(1, dark ? 'rgba(96,165,250,0.16)' : 'rgba(29,78,216,0.12)');
    ctx.fillStyle = sg;
    ctx.fillRect(cx + 8, scanY - 12, cardW - 16, 14);

    // Bottom 3 output destination badges
    const tags = ['6-Digit HP Live', '10 Gim Proyektor', 'PDF Paket A/B'];
    const gap = 10;
    const chipW = Math.min(116, (cardW - gap * 2) / 3);
    const rowW = chipW * 3 + gap * 2;
    const startX = Math.round((w - rowW) * 0.5);
    const chipY = h - 28;
    tags.forEach((lbl, i) => {
      const tx = startX + i * (chipW + gap);
      rrectPath(ctx, tx, chipY, chipW, 20, 8);
      ctx.fillStyle = dark ? '#161A22' : '#FFFFFF'; ctx.fill();
      ctx.strokeStyle = dark ? '#29303D' : '#E2DDD2'; ctx.lineWidth = 1; ctx.stroke();
      ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = dark ? '#B8C0CE' : '#475569';
      ctx.fillText(lbl, tx + (chipW - ctx.measureText(lbl).width) * 0.5, chipY + 13.5);
    });
  }

  function start() {
    if (rafId) cancelAnimationFrame(rafId);
    startTs = performance.now();
    rafId = requestAnimationFrame(renderAll);
  }

  return { start };
})();
