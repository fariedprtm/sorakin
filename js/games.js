/* SorakIN. — 5 Upgraded Indonesian Classroom Games (TK · SD · SMP · SMA)
 * 1) Tarik Tambang: Any-Team-vs-Any-Team Matchup Picker + Art-Directed Bandana Portrait Fighters!
 * 2) Cocokkan Kartu: Centered Auto-Scaled 3D Flashcards + Back-Row Live Reader!
 * 3) Pecahkan Balon: Surprise Trap Chaos (Slime Toxic Drip, Bom Jebakan, Balon Air, Balon Kempes Kabur!)
 * 4) Ular Tangga: True Illustrated Nusantara Board (Non-Overlapping Bamboo Ladders, Cute S-Curve Snakes, 3D Pip Dice!)
 * 5) Estafet Cepat: Full-Screen Cinema KABOOM Explosion + Screen Quake + Smoldering Crater!
 */
window.SorakGames = (() => {
  let activeGame = null;
  let activeStage = null;
  let tugRaf = null;
  let rocketRaf = null;
  let relayRaf = null;
  let relayTimer = null;
  let matchFlipTimer = null;
  let snakesRollInterval = null;
  let snakesAnimTimers = [];
  let buzzerKeyHandler = null;
  const portraitCache = {};

  function cleanup() {
    if (tugRaf) { cancelAnimationFrame(tugRaf); tugRaf = null; }
    if (rocketRaf) { cancelAnimationFrame(rocketRaf); rocketRaf = null; }
    if (relayRaf) { cancelAnimationFrame(relayRaf); relayRaf = null; }
    if (relayTimer) { clearInterval(relayTimer); relayTimer = null; }
    if (matchFlipTimer) { clearTimeout(matchFlipTimer); matchFlipTimer = null; }
    if (snakesRollInterval) { clearInterval(snakesRollInterval); snakesRollInterval = null; }
    snakesAnimTimers.forEach(id => clearTimeout(id));
    snakesAnimTimers = [];
    if (buzzerKeyHandler && typeof window !== 'undefined' && window.removeEventListener) {
      window.removeEventListener('keydown', buzzerKeyHandler);
      buzzerKeyHandler = null;
    }
    if (typeof SorakFX !== 'undefined') SorakFX.stop();
    activeGame = null;
  }

  function getPersona(pack) {
    if (typeof SorakBilling !== 'undefined' && SorakBilling.getAgePersona) {
      return SorakBilling.getAgePersona(pack && pack.jenjang);
    }
    return { tier: 'sd', style: 'arcade', allowSlime: true, allowBomb: true, balloonTitle: 'Pecahkan Balon', balloonSub: 'Slime & Kejutan', wrongLabel: 'Kena Slime!', correctLabel: 'Tepat Sasaran ★', studioLabel: 'Mode Arcade SD' };
  }

  function isDark() { return document.documentElement.classList.contains('dark'); }
  function isTK(pack) { return !!(pack && (pack.tier === 'tk' || (pack.jenjang && pack.jenjang.includes('TK')))); }

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function trimCard(str, maxLen) {
    const clean = String(str || '').trim();
    return clean.length > maxLen ? clean.slice(0, maxLen - 1).trim() + '…' : clean;
  }

  function pickRandomFromTeam(tid) {
    const list = SorakSquad.getTeam(tid);
    const pool = list.length ? list : SorakSquad.getSquad();
    return pool[Math.floor(Math.random() * pool.length)] || null;
  }

  function getTeamBtnClass(tid) {
    return tid === 'red' ? 'bg-[#D62828] hover:bg-[#A61B1B]'
      : tid === 'blue' ? 'bg-[#1D4ED8] hover:bg-[#1E3A8A]'
      : 'bg-[#475569] hover:bg-[#334155]';
  }

  function getTeamHex(tid) {
    return tid === 'red' ? '#D62828' : tid === 'blue' ? '#1D4ED8' : '#475569';
  }

  function getCachedPortrait(dataUrl) {
    if (!dataUrl || typeof Image === 'undefined') return null;
    if (portraitCache[dataUrl]) {
      return portraitCache[dataUrl].loaded ? portraitCache[dataUrl].img : null;
    }
    const entry = { img: new Image(), loaded: false };
    entry.img.onload = () => { entry.loaded = true; };
    entry.img.src = dataUrl;
    portraitCache[dataUrl] = entry;
    return null;
  }

  function getEventOrigin(ev) {
    if (ev && ev.currentTarget && ev.currentTarget.getBoundingClientRect) {
      const r = ev.currentTarget.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
    return { x: window.innerWidth * 0.5, y: window.innerHeight * 0.48 };
  }

  /* ============================================================================
   * GAME 1: TARIK TAMBANG (ANY-TEAM MATCHUP PICKER + BANDANA PORTRAIT FIGHTERS)
   * ============================================================================ */
  let tugState = null;

  function buildTugLineup(tid) {
    const members = SorakSquad.getTeam(tid);
    const cap = members.find(m => m.captain) || members[0];
    const ordered = [];
    if (cap) ordered.push(cap);
    members.forEach(m => { if (!cap || m.id !== cap.id) ordered.push(m); });
    // Preload any uploaded photos into image cache
    ordered.forEach(m => { if (m.avatar) getCachedPortrait(m.avatar); });
    const slots = ordered.slice(0, 3);
    const fallbackStyles = ['hijab', 'short', 'pigtails'];
    while (slots.length < 3) {
      const idx = slots.length;
      slots.push({
        id: `filler-${tid}-${idx}`,
        name: idx === 0 ? SorakSquad.TEAM_META[tid].short : '',
        jersey: idx + 1,
        captain: idx === 0 && !cap,
        avatar: null,
        skin: idx % 2 === 0 ? '#F6C6A2' : '#E8BA96',
        hair: '#1E2430',
        style: fallbackStyles[idx % 3]
      });
    }
    return slots;
  }

  function mountTug(container, pack, customLeft = null, customRight = null) {
    cleanup();
    activeGame = 'tug';
    activeStage = container;
    SorakClassroom.ensureValidActiveTeam();
    const playable = [...SorakClassroom.getPlayable(pack)].sort(() => Math.random() - 0.5);
    const teamIds = SorakSquad.getActiveTeamIds();
    const leftTeam = customLeft && teamIds.includes(customLeft) ? customLeft : teamIds[0];
    let rightTeam = customRight && teamIds.includes(customRight) && customRight !== leftTeam
      ? customRight
      : teamIds.find(t => t !== leftTeam) || teamIds[1] || 'blue';
    const winSteps = isTK(pack) ? 2 : 3;

    tugState = {
      pack,
      questions: playable,
      qIdx: 0,
      leftTeam,
      rightTeam,
      leftLineup: buildTugLineup(leftTeam),
      rightLineup: buildTugLineup(rightTeam),
      turnTeam: leftTeam,
      ropePos: 0,
      ropeTarget: 0,
      winSteps,
      dust: [],
      bannerText: '',
      bannerTimer: 0,
      answered: false,
      lastPicked: -1,
      lastCorrect: false,
      winner: null,
      logged: false,
      spotlight: pickRandomFromTeam(leftTeam)
    };
    SorakClassroom.setActiveTeamValue(leftTeam);
    drawTug();
    startTugLoop();
  }

  function setTugMatchup(side, tid) {
    if (!tugState) return;
    const valid = SorakSquad.getActiveTeamIds();
    if (!valid.includes(tid)) return;
    SorakSound.tap();
    let newLeft = tugState.leftTeam;
    let newRight = tugState.rightTeam;
    if (side === 'left') {
      if (tid === newRight) newRight = newLeft; // clean auto-swap!
      newLeft = tid;
    } else {
      if (tid === newLeft) newLeft = newRight; // clean auto-swap!
      newRight = tid;
    }
    tugState.leftTeam = newLeft;
    tugState.rightTeam = newRight;
    tugState.leftLineup = buildTugLineup(newLeft);
    tugState.rightLineup = buildTugLineup(newRight);
    tugState.ropePos = 0;
    tugState.ropeTarget = 0;
    tugState.winner = null;
    tugState.answered = false;
    tugState.turnTeam = newLeft;
    SorakClassroom.setActiveTeamValue(newLeft);
    tugState.spotlight = pickRandomFromTeam(newLeft);
    drawTug();
    showToast(`Duel diatur: ${SorakSquad.TEAM_META[newLeft].name} vs ${SorakSquad.TEAM_META[newRight].name}!`);
  }

  function swapTugSides() {
    if (!tugState) return;
    setTugMatchup('left', tugState.rightTeam);
  }

  function spawnTugDust(side) {
    if (!tugState) return;
    for (let i = 0; i < 16; i++) {
      tugState.dust.push({
        x: side === 'left' ? 0.22 + Math.random() * 0.18 : 0.60 + Math.random() * 0.18,
        y: 0.72 + Math.random() * 0.1,
        vx: (side === 'left' ? 1 : -1) * (0.002 + Math.random() * 0.005),
        vy: -0.004 - Math.random() * 0.006,
        r: 4 + Math.random() * 6,
        life: 1
      });
    }
  }

  function drawTug() {
    if (!activeStage || !tugState) return;
    const s = tugState;
    const tk = isTK(s.pack);
    const teamIds = SorakSquad.getActiveTeamIds();
    const leftMeta = SorakSquad.TEAM_META[s.leftTeam];
    const rightMeta = SorakSquad.TEAM_META[s.rightTeam];
    const turnMeta = SorakSquad.TEAM_META[s.turnTeam];
    const q = s.questions[s.qIdx % s.questions.length];

    const stepsHtml = [];
    for (let i = -s.winSteps; i <= s.winSteps; i++) {
      const isHere = Math.round(s.ropeTarget) === i;
      const dotCol = i < 0 ? leftMeta.hex : i > 0 ? rightMeta.hex : '#F59E0B';
      stepsHtml.push(`
        <div class="w-3.5 h-3.5 rounded-full transition-all ${isHere ? 'scale-125 ring-4 ring-amber-300/80' : 'opacity-35'}" style="background:${dotCol}"></div>
      `);
    }

    activeStage.innerHTML = `
      <div class="anim-in">
        ${SorakClassroom.renderScoreBar()}

        <div class="module-card p-4 sm:p-6 mb-4 overflow-hidden">
          <!-- Matchup Setup Bar (Pick ANY Team Left vs ANY Team Right from scratch!) -->
          <div class="flex flex-wrap items-center justify-between gap-3 mb-3.5">
            <div>
              <span class="inline-block px-2.5 py-0.5 rounded-full ${tk ? 'bg-[#FFF7ED] text-[#EA580C] border border-[#FED7AA]' : 'bg-[#FFF1F2] text-[#D62828] border border-[#FECDD3]'} text-[11px] font-extrabold mb-1">
                Lomba Tarik Tambang Kelas · Tarik ${s.winSteps} Langkah Menang
              </span>
              <h3 class="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                ${leftMeta.name} vs ${rightMeta.name}
              </h3>
            </div>

            <!-- Dynamic Full Matchup Picker Based on All Active Teams -->
            <div class="flex flex-wrap items-center gap-1.5 bg-[#FAF7F2] border border-[#E7E1D6] p-1.5 rounded-2xl">
              <select aria-label="Pilih Tim Kiri" onchange="SorakGames.setTugMatchup('left', this.value)" class="rounded-xl border border-[#DFDCD3] bg-white px-2.5 py-1.5 text-xs font-extrabold sel-team-${s.leftTeam} outline-none cursor-pointer">
                ${teamIds.map(tid => `<option value="${tid}" class="opt-team-${tid}" ${tid === s.leftTeam ? 'selected' : ''}>Kiri: ${SorakSquad.TEAM_META[tid].name}</option>`).join('')}
              </select>
              <button type="button" onclick="SorakGames.swapTugSides()" title="Tukar Posisi Kiri & Kanan" class="px-2 py-1.5 rounded-xl bg-amber-400 text-slate-900 text-xs font-extrabold cursor-pointer">⇄</button>
              <select aria-label="Pilih Tim Kanan" onchange="SorakGames.setTugMatchup('right', this.value)" class="rounded-xl border border-[#DFDCD3] bg-white px-2.5 py-1.5 text-xs font-extrabold sel-team-${s.rightTeam} outline-none cursor-pointer">
                ${teamIds.map(tid => `<option value="${tid}" class="opt-team-${tid}" ${tid === s.rightTeam ? 'selected' : ''}>Kanan: ${SorakSquad.TEAM_META[tid].name}</option>`).join('')}
              </select>
              <button type="button" onclick="SorakGames.restartTug()" class="px-3 py-1.5 rounded-xl bg-white border border-[#E7E1D6] text-xs font-extrabold text-slate-700 hover:border-[#1D4ED8] cursor-pointer">Ulang</button>
            </div>
          </div>

          <!-- Stadium Step Meter Matched to Selected Left/Right Team Colors -->
          <div class="flex items-center justify-between gap-2 px-3.5 py-2 rounded-2xl bg-[#FAF7F2] border border-[#E7E1D6] mb-3">
            <span class="text-[11px] font-extrabold ${leftMeta.text}">${leftMeta.short} Menang</span>
            <div class="flex items-center gap-2.5 sm:gap-4">${stepsHtml.join('')}</div>
            <span class="text-[11px] font-extrabold ${rightMeta.text}">${rightMeta.short} Menang</span>
          </div>

          <!-- Live 60fps HTML5 Canvas Tug-of-War Arena with Portrait Bandana Fighters! -->
          <div class="rounded-2xl border border-[#E7E1D6] overflow-hidden mb-4">
            <canvas id="tugArenaCanvas" class="w-full h-[215px] sm:h-[260px] block"></canvas>
          </div>

          ${s.winner ? `
            <div class="p-5 sm:p-6 rounded-2xl bg-[#FFFDF9] border-2 ${s.winner === 'red' ? 'border-[#D62828]' : s.winner === 'blue' ? 'border-[#1D4ED8]' : 'border-[#475569]'} flex flex-wrap items-center justify-between gap-4 text-left anim-in">
              <div class="min-w-0">
                <div class="inline-block px-3 py-1 rounded-full bg-amber-400 text-slate-900 text-xs font-extrabold mb-1.5">Juara Tarik Tambang!</div>
                <h3 class="font-display text-xl sm:text-2xl font-extrabold text-slate-900 leading-tight">${SorakSquad.TEAM_META[s.winner].name} Berhasil Menarik Tali!</h3>
                <p class="text-xs sm:text-sm text-slate-600 mt-0.5">Bonus kemenangan +30 poin ditambahkan ke papan skor kelas.</p>
              </div>
              <button type="button" onclick="SorakGames.restartTug()" class="btn-tactile ml-auto shrink-0 px-5 py-3 rounded-xl bg-[#131722] hover:bg-slate-800 text-white font-extrabold text-xs sm:text-sm cursor-pointer">Ronde Berikutnya →</button>
            </div>
          ` : `
            <div class="p-4 sm:p-5 rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6]">
              <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div class="flex items-center gap-2">
                  ${s.spotlight ? SorakSquad.renderAvatarHTML(s.spotlight, 'w-9 h-9') : ''}
                  <div>
                    <div class="text-[10.5px] font-extrabold ${turnMeta.text}">Giliran Menarik: ${turnMeta.name}</div>
                    <div class="text-xs font-bold text-slate-600">${s.spotlight ? `Perwakilan: ${s.spotlight.name}` : 'Jawab bersama tim!'} · Soal ${(s.qIdx % s.questions.length) + 1}/${s.questions.length}</div>
                  </div>
                </div>
                <span class="px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[11px] font-extrabold">Benar = Tarik Tali +15 Poin</span>
              </div>

              <h4 class="font-playful ${tk ? 'text-xl sm:text-3xl' : 'text-lg sm:text-2xl'} font-bold text-[#131722] leading-snug mb-4">${esc(q.q)}</h4>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                ${q.opts.map((opt, idx) => {
                  let cls = 'bg-white border-[#E7E1D6] hover:border-[#1D4ED8] text-slate-800';
                  if (s.answered) {
                    if (idx === q.ans) cls = 'bg-emerald-50 border-2 border-emerald-600 text-emerald-950 font-extrabold';
                    else if (idx === s.lastPicked) cls = 'bg-rose-50 border-rose-400 text-rose-800 anim-shake';
                    else cls = 'bg-white border-[#E7E1D6] opacity-45';
                  }
                  return `
                    <button type="button" ${s.answered ? 'disabled' : ''} onclick="SorakGames.answerTug(${idx})" class="btn-tactile text-left px-4 py-3.5 rounded-2xl border font-bold ${tk ? 'text-base sm:text-lg' : 'text-sm sm:text-base'} cursor-pointer transition ${cls}">
                      <b class="mr-2 ${turnMeta.text}">${['A', 'B', 'C', 'D'][idx]}.</b>${esc(opt)}
                    </button>
                  `;
                }).join('')}
              </div>

              ${s.answered ? `
                <div class="mt-4 p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${s.lastCorrect ? 'bg-emerald-50 border-emerald-300' : 'bg-[#FFF1F2] border-[#FECDD3]'}">
                  <div class="text-xs sm:text-sm font-bold flex-1 min-w-[200px] ${s.lastCorrect ? 'text-emerald-900' : 'text-[#A61B1B]'}">
                    ${s.lastCorrect
                      ? `Tarik kuat! ${turnMeta.name} berhasil geser tali +15 poin. ${esc(q.hint || '')}`
                      : `Belum tepat — tali bertahan! Kunci: ${esc(q.opts[q.ans])}. ${esc(q.hint || '')}`}
                  </div>
                  <button type="button" onclick="SorakGames.nextTugQuestion()" class="btn-tactile ml-auto shrink-0 px-5 py-2.5 rounded-xl bg-[#131722] text-white text-xs font-extrabold cursor-pointer">
                    Ronde Berikutnya (${s.turnTeam === s.leftTeam ? rightMeta.short : leftMeta.short}) →
                  </button>
                </div>
              ` : ''}
            </div>
          `}

          ${SorakClassroom.renderViralBadge()}
        </div>
      </div>
    `;
  }

  function answerTug(pickedIdx) {
    if (!tugState || tugState.answered || tugState.winner) return;
    const s = tugState;
    const q = s.questions[s.qIdx % s.questions.length];
    s.answered = true;
    s.lastPicked = pickedIdx;
    s.lastCorrect = pickedIdx === q.ans;

    if (s.lastCorrect) {
      SorakClassroom.addTeamScore(s.turnTeam, 15);
      SorakSound.pull();
      setTimeout(() => SorakSound.bell(), 90);
      const dir = s.turnTeam === s.leftTeam ? -1 : 1;
      s.ropeTarget = Math.max(-s.winSteps, Math.min(s.winSteps, s.ropeTarget + dir));
      spawnTugDust(dir < 0 ? 'left' : 'right');
      s.bannerText = `${SorakSquad.TEAM_META[s.turnTeam].short} Tarik! +15`;
      s.bannerTimer = 1.45;

      if (Math.abs(s.ropeTarget) >= s.winSteps) {
        s.winner = s.ropeTarget < 0 ? s.leftTeam : s.rightTeam;
        SorakClassroom.addTeamScore(s.winner, 30);
        SorakSound.win();
        SorakClassroom.confettiBurst();
        if (!s.logged) {
          s.logged = true;
          const sc = SorakClassroom.getScores();
          SorakClassroom.logMatchResult({
            mode: 'Tarik Tambang',
            topik: s.pack.topik,
            summary: `${SorakSquad.TEAM_META[s.leftTeam].name} ${sc[s.leftTeam]} · ${SorakSquad.TEAM_META[s.rightTeam].name} ${sc[s.rightTeam]}`,
            winner: SorakSquad.TEAM_META[s.winner].name
          });
        }
      }
    } else {
      SorakSound.wrong();
    }
    drawTug();
  }

  function nextTugQuestion() {
    if (!tugState) return;
    SorakSound.tap();
    tugState.qIdx++;
    tugState.answered = false;
    tugState.lastPicked = -1;
    tugState.turnTeam = tugState.turnTeam === tugState.leftTeam ? tugState.rightTeam : tugState.leftTeam;
    SorakClassroom.setActiveTeamValue(tugState.turnTeam);
    tugState.spotlight = pickRandomFromTeam(tugState.turnTeam);
    drawTug();
  }

  function restartTug() {
    if (!tugState) return;
    SorakSound.tap();
    mountTug(activeStage, tugState.pack, tugState.leftTeam, tugState.rightTeam);
  }

  function startTugLoop() {
    let lastTs = performance.now();
    function frame(now) {
      if (activeGame !== 'tug' || !tugState) return;
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const t = now * 0.001;
      const s = tugState;

      s.ropePos += (s.ropeTarget - s.ropePos) * Math.min(1, dt * 7.5);
      if (s.bannerTimer > 0) s.bannerTimer = Math.max(0, s.bannerTimer - dt);
      s.dust = s.dust.filter(p => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.00025; p.life -= dt * 1.6;
        return p.life > 0;
      });
      paintTugCanvas(t);
      tugRaf = requestAnimationFrame(frame);
    }
    tugRaf = requestAnimationFrame(frame);
  }

  /* Art-Directed Mascot Fighter (Celebrates when winning, CRIES with animated waterfalls & slumped posture when losing!) */
  function drawTugFighter(ctx, x, y, player, teamHex, facingRight, straining, mood, t, phase) {
    const celebrating = mood === 'win';
    const crying = mood === 'lose';
    const sobTremble = crying ? Math.sin(t * 22 + phase) * 1.4 : 0;
    const lean = celebrating
      ? 0
      : crying
        ? (facingRight ? 0.22 : -0.22) + Math.sin(t * 9 + phase) * 0.04
        : (facingRight ? -0.2 : 0.2) + Math.sin(t * (straining ? 13 : 4.2) + phase) * 0.065;
    const bounce = celebrating
      ? Math.abs(Math.sin(t * 7 + phase)) * 13
      : crying
        ? -2.5 + Math.sin(t * 8 + phase) * 1.1
        : Math.abs(Math.sin(t * 5.2 + phase)) * 2.8;
    const hasPhoto = Boolean(player && player.avatar);
    const img = hasPhoto ? getCachedPortrait(player.avatar) : null;

    ctx.save();
    ctx.translate(x + sobTremble, y - bounce);

    // Ground shadow
    ctx.fillStyle = isDark() ? 'rgba(0,0,0,0.45)' : 'rgba(19,23,34,0.14)';
    ctx.beginPath(); ctx.ellipse(0, 26 + bounce * 0.65, crying ? 20 : 18, 4.8, 0, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.rotate(lean);

    // Planted Sneakers & Legs (slumped knees when crying!)
    ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    if (crying) {
      ctx.beginPath(); ctx.moveTo(-4, 14); ctx.lineTo(-9, 24); ctx.moveTo(4, 14); ctx.lineTo(9, 24); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-4, 14); ctx.lineTo(-10, 24); ctx.moveTo(4, 14); ctx.lineTo(11, 24); ctx.stroke();
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.ellipse(-10, 25, 4.5, 2.5, 0, 0, Math.PI * 2); ctx.ellipse(11, 25, 4.5, 2.5, 0, 0, Math.PI * 2); ctx.fill();

    // Jersey & Shorts Body
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(-12, -4, 24, 17, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = teamHex;
    ctx.beginPath(); ctx.roundRect(-12, 6, 24, 10, 5); ctx.fill();
    // Team Collar Stripe
    ctx.fillStyle = teamHex;
    ctx.beginPath(); ctx.moveTo(-4, -3); ctx.lineTo(4, -3); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();

    // Bandana Tails behind head (limp & droopy downward when crying!)
    const tailDir = facingRight ? -1 : 1;
    const wave1 = crying ? Math.sin(t * 4 + phase) * 1.2 : Math.sin(t * 11 + phase) * 4;
    const wave2 = crying ? Math.cos(t * 4 + phase) * 1.2 : Math.cos(t * 9 + phase) * 4;
    ctx.strokeStyle = teamHex; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
    ctx.beginPath();
    if (crying) {
      ctx.moveTo(tailDir * 12, -21);
      ctx.quadraticCurveTo(tailDir * 17, -14 + wave1, tailDir * 15, -4 + wave1);
      ctx.moveTo(tailDir * 11, -18);
      ctx.quadraticCurveTo(tailDir * 15, -10 + wave2, tailDir * 12, -1 + wave2);
    } else {
      ctx.moveTo(tailDir * 12, -23);
      ctx.quadraticCurveTo(tailDir * 22, -25 + wave1, tailDir * 28, -20 + wave1);
      ctx.moveTo(tailDir * 12, -20);
      ctx.quadraticCurveTo(tailDir * 20, -16 + wave2, tailDir * 26, -13 + wave2);
    }
    ctx.stroke();

    const headY = crying ? -15 : -18;
    const headR = img ? 15.5 : 12.5;

    if (img) {
      // Art-Directed Comic Medallion Portrait Head!
      ctx.save();
      ctx.beginPath(); ctx.arc(0, headY, headR + 3, 0, Math.PI * 2);
      ctx.fillStyle = teamHex; ctx.fill();
      ctx.lineWidth = 2.2; ctx.strokeStyle = '#0F172A'; ctx.stroke();

      ctx.beginPath(); ctx.arc(0, headY, headR, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF'; ctx.fill();
      ctx.clip();
      ctx.drawImage(img, -headR, headY - headR, headR * 2, headR * 2);
      const glaze = ctx.createRadialGradient(-4, headY - 5, 2, 0, headY, headR);
      glaze.addColorStop(0, crying ? 'rgba(56,189,248,0.18)' : 'rgba(255,255,255,0.16)');
      glaze.addColorStop(1, crying ? 'rgba(14,116,144,0.34)' : 'rgba(15,23,42,0.18)');
      ctx.fillStyle = glaze; ctx.fillRect(-headR, headY - headR, headR * 2, headR * 2);
      ctx.restore();

      // Team Bandana Ribbon wrapped neatly across forehead!
      ctx.save();
      ctx.beginPath(); ctx.arc(0, headY, headR + 0.5, Math.PI * 1.12, Math.PI * 1.88);
      ctx.strokeStyle = teamHex; ctx.lineWidth = 5.5; ctx.lineCap = 'round'; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, headY, headR + 0.5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 4]); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    } else {
      // Illustrated Chibi Head + Matching Bandana
      if (player && player.style === 'hijab') {
        ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = teamHex; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, headY + 1, headR + 2.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (player && player.style === 'pigtails') {
        ctx.fillStyle = player.hair || '#1E2430';
        ctx.beginPath(); ctx.arc(-13, headY + 2, 4.8, 0, Math.PI * 2); ctx.arc(13, headY + 2, 4.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = (player && player.skin) || '#F6C6A2';
      ctx.beginPath(); ctx.arc(0, headY, headR, 0, Math.PI * 2); ctx.fill();
      if (!player || player.style !== 'hijab') {
        ctx.fillStyle = (player && player.hair) || '#1E2430';
        ctx.beginPath(); ctx.arc(0, headY - 2.5, headR, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); ctx.fill();
      }
      // Team 17-Agustus Forehead Bandana
      ctx.fillStyle = teamHex;
      ctx.beginPath(); ctx.roundRect(-headR + 0.5, headY - 8, (headR - 0.5) * 2, 4.5, 2.2); ctx.fill();

      if (crying) {
        // Expressive Crying Chibi Face: Teary blue gloom cheeks, scrunched "> <" sob eyes, quivering frown & streaming waterfalls!
        ctx.fillStyle = 'rgba(56,189,248,0.28)';
        ctx.beginPath(); ctx.ellipse(-5.5, headY + 2.5, 3.2, 2.0, 0, 0, Math.PI * 2); ctx.ellipse(5.5, headY + 2.5, 3.2, 2.0, 0, 0, Math.PI * 2); ctx.fill();

        // Streaming animated twin tear rivers down cheeks!
        const streamPulse = Math.sin(t * 14 + phase) * 1.2;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
        ctx.beginPath(); ctx.roundRect(-6.8, headY + 0.5, 3.4, 11 + streamPulse, 1.7); ctx.fill();
        ctx.beginPath(); ctx.roundRect(3.4, headY + 0.5, 3.4, 11 - streamPulse, 1.7); ctx.fill();

        // Scrunched crying eyes (> <) + sad angled eyebrows
        ctx.strokeStyle = '#131722'; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-6.2, headY - 2.4); ctx.lineTo(-2.8, headY - 0.5); ctx.lineTo(-6.2, headY + 1.4);
        ctx.moveTo(6.2, headY - 2.4); ctx.lineTo(2.8, headY - 0.5); ctx.lineTo(6.2, headY + 1.4);
        ctx.stroke();

        // Quivering open sobbing mouth
        const sobH = 2.6 + Math.abs(Math.sin(t * 12 + phase)) * 1.6;
        ctx.fillStyle = '#991B1B';
        ctx.beginPath(); ctx.ellipse(0, headY + 5.8, 3.4, sobH, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#131722'; ctx.lineWidth = 1.3; ctx.stroke();
      } else {
        // Cute cheeks, eyes & smile (or joyful ^ ^ cheering!)
        ctx.fillStyle = 'rgba(244,63,94,0.32)';
        ctx.beginPath(); ctx.ellipse(-6, headY + 2.5, 2.4, 1.4, 0, 0, Math.PI * 2); ctx.ellipse(6, headY + 2.5, 2.4, 1.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#131722'; ctx.strokeStyle = '#131722'; ctx.lineWidth = 1.6;
        if (celebrating) {
          ctx.beginPath(); ctx.arc(-3.8, headY, 2.3, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
          ctx.beginPath(); ctx.arc(3.8, headY, 2.3, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
          ctx.fillStyle = '#DC2626';
          ctx.beginPath(); ctx.arc(0, headY + 3.2, 3.4, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(-3.8, headY - 0.5, 1.7, 0, Math.PI * 2); ctx.arc(3.8, headY - 0.5, 1.7, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(0, headY + 3, 2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
        }
      }
    }

    // Animated Flying Teardrop Arcs + Sad Gloom Cloud for BOTH Chibi & Uploaded Photo Losers!
    if (crying) {
      for (let d = 0; d < 2; d++) {
        const dp = (t * 2.4 + phase * 0.5 + d * 0.5) % 1;
        const side = d === 0 ? -1 : 1;
        const tx = side * (6 + dp * 14);
        const ty = headY + 1 - Math.sin(dp * Math.PI) * 7 + dp * 22;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - dp * 0.9);
        ctx.fillStyle = '#38BDF8';
        ctx.strokeStyle = '#0284C7';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(tx, ty, 2.8 * (1 - dp * 0.3), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // Subtle gloomy blue rain-puff above loser's head
      const cloudY = headY - headR - (player && player.captain ? 18 : 11);
      ctx.save();
      ctx.globalAlpha = 0.78;
      ctx.fillStyle = '#64748B';
      ctx.beginPath();
      ctx.arc(-5, cloudY, 4.5, 0, Math.PI * 2);
      ctx.arc(0, cloudY - 2, 5.5, 0, Math.PI * 2);
      ctx.arc(5, cloudY, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Golden Crown above Captain! (Tilts askew when losing!)
    if (player && player.captain) {
      const cyCrown = headY - headR - 9;
      ctx.save();
      if (crying) { ctx.translate(5, cyCrown + 4); ctx.rotate(0.38); ctx.translate(0, -cyCrown - 2); }
      ctx.fillStyle = '#FBBF24'; ctx.strokeStyle = '#92400E'; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-7, cyCrown + 6); ctx.lineTo(-9, cyCrown - 1); ctx.lineTo(-3, cyCrown + 2);
      ctx.lineTo(0, cyCrown - 4); ctx.lineTo(3, cyCrown + 2); ctx.lineTo(9, cyCrown - 1); ctx.lineTo(7, cyCrown + 6);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // Animated straining sweat drops when pulling!
    if (straining && !celebrating && !crying) {
      const sw = (t * 28) % 10;
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath(); ctx.arc(tailDir * (headR + 5), headY - 8 - sw * 0.4, 2.4, 0, Math.PI * 2); ctx.fill();
    }

    // Arms: raised cheering (win), wiping tears/slumped (lose), or gripping rope (idle)
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5.2; ctx.lineCap = 'round';
    if (celebrating) {
      ctx.beginPath(); ctx.moveTo(-10, -1); ctx.lineTo(-18, -16); ctx.moveTo(10, -1); ctx.lineTo(18, -16); ctx.stroke();
      ctx.fillStyle = '#F6C6A2';
      ctx.beginPath(); ctx.arc(-18, -16, 3.5, 0, Math.PI * 2); ctx.arc(18, -16, 3.5, 0, Math.PI * 2); ctx.fill();
    } else if (crying) {
      // Hands up near cheeks wiping tears in dramatic sobbing gesture!
      const wipe = Math.sin(t * 10 + phase) * 2;
      ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-11, headY + 6 + wipe); ctx.moveTo(10, 0); ctx.lineTo(11, headY + 6 - wipe); ctx.stroke();
      ctx.fillStyle = '#F6C6A2';
      ctx.beginPath(); ctx.arc(-11, headY + 6 + wipe, 3.3, 0, Math.PI * 2); ctx.arc(11, headY + 6 - wipe, 3.3, 0, Math.PI * 2); ctx.fill();
    } else {
      const dir = facingRight ? 1 : -1;
      ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(dir * 18, 4); ctx.stroke();
      ctx.fillStyle = '#F6C6A2';
      ctx.beginPath(); ctx.arc(dir * 18, 4, 3.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Crisp Ground Nameplate Pill under real squad players!
    if (player && player.name) {
      const lbl = player.name.slice(0, 9);
      ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
      const pw = Math.max(38, ctx.measureText(lbl).width + 12);
      ctx.fillStyle = isDark() ? 'rgba(15,23,42,0.88)' : 'rgba(255,255,255,0.92)';
      ctx.strokeStyle = teamHex; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(-pw / 2, 29 + bounce * 0.65, pw, 15, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = isDark() ? '#F8FAFC' : '#0F172A';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(lbl, 0, 36.8 + bounce * 0.65);
    }

    ctx.restore();
  }

  function paintTugCanvas(t) {
    const cv = document.getElementById('tugArenaCanvas');
    if (!cv || !tugState) return;
    const rect = cv.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const tw = Math.round(rect.width * dpr), th = Math.round(rect.height * dpr);
    if (cv.width !== tw || cv.height !== th) { cv.width = tw; cv.height = th; }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const W = rect.width, H = rect.height;
    const dark = isDark();
    const s = tugState;
    const tk = isTK(s.pack);
    const leftHex = getTeamHex(s.leftTeam);
    const rightHex = getTeamHex(s.rightTeam);

    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
    if (dark) { sky.addColorStop(0, '#0C1322'); sky.addColorStop(1, '#1A2540'); }
    else if (tk) { sky.addColorStop(0, '#FFF7ED'); sky.addColorStop(1, '#E0F2FE'); }
    else { sky.addColorStop(0, '#DBEAFE'); sky.addColorStop(1, '#FFFDF9'); }
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

    // Stars or Drifting Fluffy Clouds
    if (dark) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (let i = 0; i < 18; i++) {
        const sx = ((i * 83 + 21) % 100) * 0.01 * W;
        const sy = 14 + ((i * 37) % 58);
        ctx.globalAlpha = 0.25 + (0.5 + 0.5 * Math.sin(t * 2.5 + i)) * 0.6;
        ctx.beginPath(); ctx.arc(sx, sy, 1.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      [0.16, 0.52, 0.84].forEach((cx0, i) => {
        const cx = ((cx0 * W + t * (8 + i * 3)) % (W + 70)) - 35;
        const cy = 28 + i * 11;
        ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.arc(cx + 14, cy - 3, 12, 0, Math.PI * 2); ctx.arc(cx + 26, cy + 1, 10, 0, Math.PI * 2); ctx.fill();
      });
    }

    // 17-Agustus Overhead Bunting Flags
    ctx.strokeStyle = dark ? '#334155' : '#CBD5E1'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(W * 0.5, 28, W, 8); ctx.stroke();
    const flagCols = [leftHex, '#FFFFFF', rightHex, '#F59E0B'];
    const flagCount = Math.max(8, Math.floor(W / 44));
    for (let i = 1; i < flagCount; i++) {
      const fProg = i / flagCount;
      const fx = fProg * W;
      const fy = 8 + Math.sin(fProg * Math.PI) * 10;
      const sway = Math.sin(t * 4 + i) * 2.5;
      ctx.fillStyle = flagCols[i % flagCols.length];
      ctx.beginPath(); ctx.moveTo(fx - 6, fy); ctx.lineTo(fx + 6, fy); ctx.lineTo(fx + sway, fy + 11); ctx.closePath(); ctx.fill();
    }

    // Grass Field
    const groundY = H * 0.58;
    const grass = ctx.createLinearGradient(0, groundY, 0, H);
    if (dark) { grass.addColorStop(0, '#143326'); grass.addColorStop(1, '#0C2119'); }
    else { grass.addColorStop(0, '#86EFAC'); grass.addColorStop(1, '#4ADE80'); }
    ctx.fillStyle = grass; ctx.fillRect(0, groundY, W, H - groundY);

    // Center Chalk Line & Dynamic Team-Colored Win Zones
    const maxShiftPx = W * 0.16;
    const leftWinX = W * 0.5 - maxShiftPx;
    const rightWinX = W * 0.5 + maxShiftPx;

    ctx.save();
    ctx.globalAlpha = dark ? 0.24 : 0.15;
    ctx.fillStyle = leftHex; ctx.fillRect(0, groundY, leftWinX, H - groundY);
    ctx.fillStyle = rightHex; ctx.fillRect(rightWinX, groundY, W - rightWinX, H - groundY);
    ctx.restore();

    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.32)' : 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(W * 0.5, groundY); ctx.lineTo(W * 0.5, H); ctx.stroke();
    ctx.setLineDash([]);

    const shiftX = (s.ropePos / s.winSteps) * maxShiftPx;
    const ropeY = groundY + 14;
    const ropeLeftX = W * 0.11 + shiftX;
    const ropeRightX = W * 0.89 + shiftX;

    // Braided Hemp Rope
    ctx.strokeStyle = '#78350F'; ctx.lineWidth = 8.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ropeLeftX, ropeY); ctx.lineTo(ropeRightX, ropeY); ctx.stroke();
    ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 3.5; ctx.setLineDash([8, 7]);
    ctx.beginPath(); ctx.moveTo(ropeLeftX, ropeY); ctx.lineTo(ropeRightX, ropeY); ctx.stroke();
    ctx.setLineDash([]);

    // Center Fluttering Gold Ribbon
    const midX = W * 0.5 + shiftX;
    const ribWave = Math.sin(t * 7) * 4;
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(midX - 5, ropeY); ctx.lineTo(midX + 5, ropeY);
    ctx.lineTo(midX + 7 + ribWave, ropeY + 26); ctx.lineTo(midX + ribWave, ropeY + 19); ctx.lineTo(midX - 7 + ribWave, ropeY + 26);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#D62828';
    ctx.beginPath(); ctx.arc(midX, ropeY, 5.5, 0, Math.PI * 2); ctx.fill();

    // Draw 3 Left & 3 Right Bandana Portrait Fighters (Winners jump cheering, LOSERS cry with animated tears!)
    const leftOffsets = [0.38, 0.27, 0.16];
    const rightOffsets = [0.62, 0.73, 0.84];
    const leftMood = !s.winner ? 'idle' : (s.winner === s.leftTeam ? 'win' : 'lose');
    const rightMood = !s.winner ? 'idle' : (s.winner === s.rightTeam ? 'win' : 'lose');
    s.leftLineup.forEach((pl, i) => {
      drawTugFighter(ctx, W * leftOffsets[i] + shiftX, groundY + 10, pl, leftHex, true, s.bannerTimer > 0, leftMood, t, i * 1.3);
    });
    s.rightLineup.forEach((pl, i) => {
      drawTugFighter(ctx, W * rightOffsets[i] + shiftX, groundY + 10, pl, rightHex, false, s.bannerTimer > 0, rightMood, t, i * 1.5 + 0.7);
    });

    // Dust Puffs
    s.dust.forEach(p => {
      ctx.fillStyle = dark ? `rgba(226,232,240,${p.life * 0.45})` : `rgba(255,251,235,${p.life * 0.88})`;
      ctx.beginPath(); ctx.arc(p.x * W, p.y * H, p.r, 0, Math.PI * 2); ctx.fill();
    });

    // Floating Action Banner
    if (s.bannerTimer > 0 && s.bannerText) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, s.bannerTimer * 2);
      ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
      const bw = ctx.measureText(s.bannerText).width + 28;
      const bx = W * 0.5 - bw / 2, by = 32;
      ctx.fillStyle = '#131722';
      ctx.beginPath(); ctx.roundRect(bx, by, bw, 28, 14); ctx.fill();
      ctx.fillStyle = '#FBBF24';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(s.bannerText, W * 0.5, by + 14.5);
      ctx.restore();
    }
  }

  /* ============================================================================
   * GAME 2: COCOKKAN KARTU (CENTERED BOLD AUTO-SCALED 3D FLASHCARDS!)
   * ============================================================================ */
  let matchState = null;

  /* Smart HOTS Clue Distiller: turns wordy story problems into razor-sharp, complete match cards (ZERO "..." cutoff!) */
  function distillMatchClue(rawQ, maxLen = 68) {
    let s = String(rawQ || '').replace(/\s+/g, ' ').trim();
    if (s.length <= maxLen) return s;

    // 1. Pattern-specific high-rigor math/science distillers (zero loss of HOTS substance!)
    const shipM = s.match(/Timur\s+sejauh\s+([\d.,]+\s*\w+).*?Utara\s+sejauh\s+([\d.,]+\s*\w+)/i);
    if (shipM) return `Kapal ${shipM[1]} Timur → ${shipM[2]} Utara. Jarak lurus?`;

    const ladderM = s.match(/tangga\s+sepanjang\s+([\d.,]+\s*\w+).*?berjarak\s+([\d.,]+\s*\w+)/i);
    if (ladderM) return `Tangga ${ladderM[1]}, alas ${ladderM[2]}. Tinggi tembok?`;

    const cylM = s.match(/jari-jari\s+(?:alas\s+)?([\d.,]+\s*\w+).*?tinggi\s+([\d.,]+\s*\w+)/i);
    if (cylM && /tabung/i.test(s)) return `Tabung r = ${cylM[1]}, t = ${cylM[2]}. Volume?`;

    const balokM = s.match(/panjang\s+([\d.,]+\s*\w+).*?lebar\s+([\d.,]+\s*\w+).*?tinggi\s+([\d.,]+\s*\w+)/i);
    if (balokM) return `Balok ${balokM[1]} × ${balokM[2]} × ${balokM[3]}. ${/volume/i.test(s) ? 'Volume?' : 'Luas?'}`;

    const logM = s.match(/(?:nilai\s+(?:eksak\s+)?dari\s+)([^\n.?]+?)(?:\s+adalah|\?|$)/i);
    if (logM && logM[1].length >= 4 && logM[1].length <= 44) return `Nilai ${logM[1].trim()}?`;

    const meanM = s.match(/rata-rata\s+([\d.,]+).*?(\d+)\s+siswa.*?([\d.,]+)/i);
    if (meanM && s.length > maxLen) return `Rata-rata gabungan ${meanM[2]} siswa (awal ${meanM[1]})?`;

    // 2. Strip verbose narrative openers while keeping core concept & question
    s = s
      .replace(/^(Perhatikan\s+(?:pernyataan|data|kasus|ilustrasi|grafik)\s+berikut\s*:?\s*)/i, '')
      .replace(/^(Berdasarkan\s+(?:data|teks|grafik|ilustrasi)\s+di\s+atas,?\s*)/i, '')
      .replace(/^(Dalam\s+kehidupan\s+sehari-hari,?\s*)/i, '')
      .replace(/^(Menggunakan\s+[^,]+,\s*)/i, '')
      .replace(/^(Manakah\s+pernyataan\s+yang\s+paling\s+tepat\s+(?:mengenai|tentang)\s+)/i, 'Tentang ')
      .replace(/^(Sebuah\s+|Seorang\s+|Suatu\s+|Di\s+sebuah\s+)/i, '')
      .replace(/\s*\(gunakan\s+[^)]+\)/ig, '')
      .replace(/\s+yang\s+paling\s+tepat\s+adalah\.{0,3}$/i, '?')
      .replace(/\s+adalah\.{0,3}$/i, '?')
      .trim();

    if (s.length <= maxLen) return s.charAt(0).toUpperCase() + s.slice(1);

    // 3. If multi-sentence, keep key numeric facts + actual question sentence cleanly without mid-word ellipsis!
    const sentences = s.split(/(?<=[.?!])\s+/).filter(Boolean);
    if (sentences.length >= 2) {
      const qSent = sentences[sentences.length - 1];
      const facts = (sentences[0].match(/[\d.,]+\s*(?:km|cm|m|kg|g|ml|L|°|%|detik|menit|jam|Rp[\d.]+)?/g) || []).filter(x => /\d/.test(x)).slice(0, 3);
      if (qSent.length <= maxLen - 16 && facts.length) {
        const compact = `${facts.join(', ')} — ${qSent}`.trim();
        if (compact.length <= maxLen + 14) return compact;
      }
      if (qSent.length <= maxLen + 10) return qSent;
    }

    // 4. Clean word-boundary compacting (complete words, never "kemudi..."!)
    const words = s.split(/\s+/);
    let out = '';
    for (const wd of words) {
      if ((out + ' ' + wd).trim().length > maxLen) break;
      out = (out + ' ' + wd).trim();
    }
    return out.replace(/[,;:\-]+$/, '') + (/[?.!]$/.test(out) ? '' : '?');
  }

  function distillMatchAnswer(rawA) {
    return String(rawA || '').replace(/\s+/g, ' ').trim();
  }

  function mountMatch(container, pack, batchOffset = 0) {
    cleanup();
    activeGame = 'match';
    activeStage = container;
    SorakClassroom.ensureValidActiveTeam();
    const playable = SorakClassroom.getPlayable(pack);
    // Prefer questions whose answers are crisp & concise for memory cards so every card reads effortlessly!
    const ranked = [...playable].sort((a, b) => {
      const lenA = (a.opts[a.ans] || '').length + Math.min(80, (a.q || '').length * 0.4);
      const lenB = (b.opts[b.ans] || '').length + Math.min(80, (b.q || '').length * 0.4);
      return lenA - lenB;
    });
    const pairCount = Math.min(10, ranked.length);
    const startIdx = batchOffset % Math.max(1, ranked.length);
    const slice = [];
    for (let i = 0; i < pairCount; i++) slice.push(ranked[(startIdx + i) % ranked.length]);

    const deck = [];
    slice.forEach((q, pairId) => {
      deck.push({ uid: `q-${pairId}`, pairId, kind: 'clue', fullText: q.q, shortText: distillMatchClue(q.q, 56), flipped: false, matched: false });
      deck.push({ uid: `a-${pairId}`, pairId, kind: 'ans', fullText: q.opts[q.ans], shortText: distillMatchAnswer(q.opts[q.ans]), flipped: false, matched: false });
    });
    deck.sort(() => Math.random() - 0.5);

    matchState = { pack, batchOffset: startIdx, pairCount, deck, opened: [], moves: 0, matchedPairs: 0, locked: false, lastCardText: '', logged: false };
    drawMatch();
  }

  function cardTextSizeClass(txt, tk) {
    const len = String(txt || '').length;
    if (len <= 10) return 'font-playful text-xl sm:text-2xl font-extrabold leading-tight';
    if (len <= 22) return 'font-playful text-sm sm:text-base font-extrabold leading-snug';
    if (len <= 42) return tk ? 'font-playful text-xs sm:text-sm font-bold leading-snug' : 'text-[11px] sm:text-xs font-extrabold leading-snug';
    if (len <= 64) return 'text-[10px] sm:text-[11px] font-bold leading-tight';
    return 'text-[9.5px] sm:text-[10px] font-bold leading-tight';
  }

  function drawMatch() {
    if (!activeStage || !matchState) return;
    const s = matchState;
    const tk = isTK(s.pack);
    const activeTeam = SorakClassroom.getActiveTeam();
    const tm = SorakSquad.TEAM_META[activeTeam];
    const done = s.matchedPairs >= s.pairCount;

    activeStage.innerHTML = `
      <div class="anim-in">
        ${SorakClassroom.renderScoreBar()}

        <div class="module-card p-4 sm:p-6">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div>
              <h3 class="font-display text-lg sm:text-xl font-extrabold text-slate-900">Cocokkan Pasangan Kartu</h3>
              <p class="text-xs text-slate-500 mt-0.5">Cocokkan kartu <b class="text-[#1D4ED8]">Petunjuk (Biru)</b> dengan kartu <b class="text-[#92400E]">Jawaban (Kuning)</b> — sebut angka 1–${s.deck.length}!</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-3 py-1.5 rounded-xl bg-[#FEF3C7] text-[#92400E] text-xs font-extrabold">Cocok: ${s.matchedPairs}/${s.pairCount}</span>
              <span class="px-3 py-1.5 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] text-xs font-extrabold">Langkah: ${s.moves}</span>
              <button type="button" onclick="SorakGames.restartMatch(false)" class="px-3 py-1.5 rounded-xl bg-white border border-[#E7E1D6] text-xs font-extrabold text-slate-700 hover:border-[#1D4ED8] cursor-pointer">Acak Ulang</button>
              <button type="button" onclick="SorakGames.restartMatch(true)" class="px-3 py-1.5 rounded-xl bg-[#1D4ED8] text-white text-xs font-extrabold cursor-pointer">Set Berikutnya →</button>
            </div>
          </div>

          <div class="p-3 rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] mb-4 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="text-xs font-extrabold ${tm.text}">Giliran: ${tm.name} <span class="text-slate-400 font-semibold">(Cocok = +20 Poin &amp; Lanjut Main!)</span></div>
            </div>
            ${s.lastCardText ? `<div class="text-xs sm:text-sm font-bold text-slate-800 bg-white px-3.5 py-2 rounded-xl border border-[#E7E1D6] leading-snug whitespace-normal break-words"><span class="text-[#1D4ED8] font-extrabold mr-1">Kartu Terbuka:</span>${esc(s.lastCardText)}</div>` : ''}
          </div>

          ${done ? `
            <div class="p-4 sm:p-5 rounded-2xl bg-emerald-50 border-2 border-emerald-500 flex flex-wrap items-center justify-between gap-3 text-left mb-4 anim-in">
              <div>
                <div class="inline-block px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] font-extrabold mb-1">Semua ${s.pairCount} Pasangan Terbuka!</div>
                <h4 class="font-display text-xl sm:text-2xl font-extrabold text-emerald-950">Hebat! Selesai dalam ${s.moves} Langkah!</h4>
                <p class="text-xs text-emerald-800 mt-0.5">Lanjutkan dengan ${s.pairCount} pasangan soal berikutnya agar semua murid dapat giliran.</p>
              </div>
              <button type="button" onclick="SorakGames.restartMatch(true)" class="btn-tactile ml-auto shrink-0 px-5 py-3 rounded-xl bg-[#131722] text-white font-extrabold text-xs sm:text-sm cursor-pointer">Ronde Berikutnya →</button>
            </div>
          ` : ''}

          <!-- Upgraded 20-Card (5x4) Centered 3D Flashcards (Zero Cutoff, Fits 1 Screen Cleanly!) -->
          <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-2.5">
            ${s.deck.map((c, idx) => {
              const isOpen = c.flipped || c.matched;
              const backStyle = tk
                ? 'bg-gradient-to-br from-[#F97316] to-[#EA580C] border-[#C2410C]'
                : (idx % 2 === 0 ? 'bg-gradient-to-br from-[#D62828] to-[#B91C1C] border-[#991B1B]' : 'bg-gradient-to-br from-[#1D4ED8] to-[#1E40AF] border-[#1E3A8A]');
              const frontStyle = c.matched
                ? 'bg-emerald-50 border-2 border-emerald-500 text-emerald-950'
                : c.kind === 'clue'
                  ? 'bg-[#EFF6FF] border-2 border-[#60A5FA] text-[#1E3A8A]'
                  : 'bg-[#FEF3C7] border-2 border-[#F59E0B] text-[#92400E]';
              const pillStyle = c.matched
                ? 'bg-emerald-600 text-white'
                : c.kind === 'clue'
                  ? 'bg-[#1D4ED8] text-white'
                  : 'bg-[#D97706] text-white';
              const textCls = cardTextSizeClass(c.shortText, tk);
              return `
                <button type="button" onclick="SorakGames.flipMatchCard(${idx})" class="flip-card h-[104px] sm:h-[116px] cursor-pointer ${isOpen ? 'is-flipped' : ''} ${c.matched ? 'is-matched' : ''}" ${c.matched ? 'disabled' : ''}>
                  <div class="flip-inner">
                    <div class="flip-face flip-front rounded-2xl border-2 shadow-sm flex flex-col items-center justify-center text-white ${backStyle}">
                      <span class="text-xs sm:text-sm mb-0.5 opacity-95">★</span>
                      <span class="font-playful text-2xl sm:text-3xl font-bold leading-none">${idx + 1}</span>
                      <span class="text-[9.5px] font-bold opacity-85 mt-0.5">Ketuk Buka</span>
                    </div>
                    <div class="flip-face flip-back rounded-2xl p-2 flex flex-col items-center justify-center text-center overflow-hidden shadow-inner ${frontStyle}">
                      <span class="px-2 py-0.5 rounded-full text-[9px] font-extrabold mb-1 shrink-0 ${pillStyle}">
                        ${c.matched ? '✓ Cocok' : (c.kind === 'clue' ? `Petunjuk · #${idx + 1}` : `Jawaban · #${idx + 1}`)}
                      </span>
                      <div class="${textCls} px-0.5 break-words">${esc(c.shortText)}</div>
                    </div>
                  </div>
                </button>
              `;
            }).join('')}
          </div>

          ${SorakClassroom.renderViralBadge()}
        </div>
      </div>
    `;
  }

  function flipMatchCard(idx) {
    if (!matchState || matchState.locked) return;
    const s = matchState;
    const card = s.deck[idx];
    if (!card || card.flipped || card.matched) return;

    SorakSound.tap();
    card.flipped = true;
    s.opened.push(idx);
    s.lastCardText = `#${idx + 1}: ${card.fullText}`;

    if (s.opened.length === 2) {
      s.moves++;
      s.locked = true;
      const [i1, i2] = s.opened;
      const c1 = s.deck[i1], c2 = s.deck[i2];
      drawMatch();

      if (c1.pairId === c2.pairId && c1.kind !== c2.kind) {
        matchFlipTimer = setTimeout(() => {
          c1.matched = true; c2.matched = true;
          s.matchedPairs++; s.opened = []; s.locked = false;
          SorakClassroom.addTeamScore(SorakClassroom.getActiveTeam(), 20);
          SorakSound.bell();
          if (s.matchedPairs >= s.pairCount) {
            SorakSound.win(); SorakClassroom.confettiBurst();
            if (!s.logged) {
              s.logged = true;
              const teamIds = SorakSquad.getActiveTeamIds();
              const sc = SorakClassroom.getScores();
              const sorted = [...teamIds].sort((a, b) => sc[b] - sc[a]);
              SorakClassroom.logMatchResult({ mode: 'Cocokkan Kartu', topik: s.pack.topik, summary: `${s.pairCount} Pasang · ${s.moves} Langkah`, winner: SorakSquad.TEAM_META[sorted[0]].name });
            }
          }
          drawMatch();
        }, 420);
      } else {
        matchFlipTimer = setTimeout(() => {
          SorakSound.wrong();
          c1.flipped = false; c2.flipped = false;
          s.opened = []; s.locked = false;
          SorakClassroom.advanceActiveTeam();
          drawMatch();
        }, 1150);
      }
      return;
    }
    drawMatch();
  }

  function restartMatch(nextBatch) {
    if (!matchState) return;
    SorakSound.tap();
    mountMatch(activeStage, matchState.pack, nextBatch ? matchState.batchOffset + matchState.pairCount : matchState.batchOffset);
  }

  /* ============================================================================
   * GAME 3: PECAHKAN BALON (CHAOTIC SURPRISE TRAP GIMMICKS: SLIME / BOM / AIR / KABUR!)
   * ============================================================================ */
  let balloonState = null;

  const BALLOON_PAL = [
    { grad: 'from-[#FB7185] via-[#E11D48] to-[#9F1239]', hex: '#E11D48', ring: 'border-[#FDA4AF]', dur: '3.2s', delay: '0s' },
    { grad: 'from-[#60A5FA] via-[#2563EB] to-[#1E3A8A]', hex: '#2563EB', ring: 'border-[#93C5FD]', dur: '3.7s', delay: '0.4s' },
    { grad: 'from-[#FBBF24] via-[#EA580C] to-[#9A3412]', hex: '#EA580C', ring: 'border-[#FDE68A]', dur: '3.4s', delay: '0.8s' },
    { grad: 'from-[#2DD4BF] via-[#0D9488] to-[#115E59]', hex: '#0D9488', ring: 'border-[#99F6E4]', dur: '3.9s', delay: '0.2s' }
  ];

  function mountBalloons(container, pack) {
    cleanup();
    activeGame = 'balloon';
    activeStage = container;
    SorakClassroom.ensureValidActiveTeam();
    const playable = [...SorakClassroom.getPlayable(pack)];
    balloonState = {
      pack,
      questions: playable,
      qIdx: 0,
      trapsEnabled: true,
      poppedCorrect: false,
      wrongTraps: {}, // { idx: { kind, badge, detail } }
      message: '',
      messageTone: 'neutral', // 'good' | 'slime' | 'bomb' | 'splash' | 'deflate'
      logged: false
    };
    drawBalloons();
  }

  function toggleBalloonTraps() {
    if (!balloonState) return;
    SorakSound.tap();
    balloonState.trapsEnabled = !balloonState.trapsEnabled;
    drawBalloons();
    showToast(balloonState.trapsEnabled ? 'Mode Jebakan Balon aktif! Hati-hati Slime & Bom!' : 'Mode Santai aktif.');
  }

  function drawBalloons() {
    if (!activeStage || !balloonState) return;
    const s = balloonState;
    const tk = isTK(s.pack);
    const activeTeam = SorakClassroom.getActiveTeam();
    const tm = SorakSquad.TEAM_META[activeTeam];

    if (s.qIdx >= s.questions.length) {
      const pDone = getPersona(s.pack);
      const isMatureDone = pDone.tier === 'smp' || pDone.tier === 'sma';
      if (!s.logged) {
        s.logged = true;
        const teamIds = SorakSquad.getActiveTeamIds();
        const sc = SorakClassroom.getScores();
        const sorted = [...teamIds].sort((a, b) => sc[b] - sc[a]);
        SorakClassroom.logMatchResult({
          mode: pDone.balloonTitle,
          topik: s.pack.topik,
          summary: `${s.questions.length} ${isMatureDone ? 'Target Presisi' : 'Balon Soal'} Selesai`,
          winner: SorakSquad.TEAM_META[sorted[0]].name
        });
      }
      SorakSound.win(); SorakClassroom.confettiBurst();
      activeStage.innerHTML = `
        <div class="anim-in">
          ${SorakClassroom.renderScoreBar()}
          <div class="module-card max-w-xl mx-auto p-6 sm:p-8 text-center">
            <div class="text-4xl mb-2">${isMatureDone ? '🎯✨🏆' : '🎈✨🎉'}</div>
            <h3 class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">${isMatureDone ? 'Semua Target Presisi Tuntas!' : 'Semua Balon Berhasil Dipecahkan!'}</h3>
            <p class="text-sm text-slate-600 mb-5">${isMatureDone ? `Luar biasa! Seisi kelas telah menuntaskan ${s.questions.length} tantangan ${pDone.balloonTitle}.` : `Seru banget! Seisi kelas sudah menaklukkan ${s.questions.length} balon kejutan.`}</p>
            <button type="button" onclick="SorakGames.restartBalloons()" class="btn-tactile px-6 py-3 rounded-xl bg-[#D62828] hover:bg-[#A61B1B] text-white font-extrabold text-sm cursor-pointer">${isMatureDone ? 'Ulangi Sesi Target →' : 'Tiup Balon Lagi →'}</button>
          </div>
        </div>
      `;
      return;
    }

    const q = s.questions[s.qIdx];
    const persona = getPersona(s.pack);
    const isMature = persona.tier === 'smp' || persona.tier === 'sma';
    const msgStyles = {
      good: 'bg-emerald-50 border-emerald-400 text-emerald-900',
      slime: 'bg-[#ECFCCB] border-[#84CC16] text-[#365314]',
      bomb: 'bg-[#FFF1F2] border-[#F43F5E] text-[#9F1239]',
      splash: 'bg-[#E0F2FE] border-[#38BDF8] text-[#075985]',
      deflate: 'bg-[#FEF3C7] border-[#F59E0B] text-[#92400E]',
      tactical: 'bg-[#FFF1F2] border-[#FECDD3] text-[#A61B1B]',
      neutral: 'bg-[#FFF7ED] border-[#FED7AA] text-[#9A3412]'
    };

    // SMP & SMA AGE-ADAPTIVE ARENA: Sleek Architectural Target Taktis / Broadcast Presisi (ZERO Juvenile Slime/Balloons!)
    if (isMature) {
      activeStage.innerHTML = `
        <div class="anim-in">
          ${SorakClassroom.renderScoreBar()}
          <div class="module-card p-5 sm:p-7 relative overflow-hidden">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div class="flex flex-wrap items-center gap-2">
                <span class="px-3 py-1 rounded-full bg-[#F1F5F9] border border-slate-300 text-slate-700 text-xs font-extrabold">
                  ${persona.balloonTitle} · ${persona.studioLabel} · Soal ${s.qIdx + 1}/${s.questions.length}
                </span>
                ${q.level ? `<span class="px-2.5 py-1 rounded-full bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] text-[10.5px] font-extrabold">${q.level}</span>` : ''}
              </div>
              <span class="px-3 py-1 rounded-full bg-white border border-[#E7E1D6] text-xs font-extrabold ${tm.text}">
                Giliran: ${tm.name}
              </span>
            </div>

            <div class="p-5 sm:p-6 rounded-2xl bg-[#FAF7F2] border border-[#E7E1D6] mb-5">
              <h3 class="font-display text-lg sm:text-2xl font-extrabold text-slate-900 leading-snug whitespace-pre-line">${esc(q.q)}</h3>
              <p class="text-xs font-semibold text-slate-500 mt-2">
                Kunci target tepat di percobaan pertama untuk bonus +25 poin. Pilihan meleset langsung terkunci (Signal Lock).
              </p>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              ${q.opts.map((opt, idx) => {
                const trap = s.wrongTraps[idx];
                const isPopped = s.poppedCorrect && idx === q.ans;
                if (trap) {
                  return `
                    <div class="px-4 py-4 rounded-2xl border border-dashed border-[#FECDD3] bg-[#FFF1F2]/70 flex items-center justify-between gap-3 opacity-75">
                      <div class="flex items-start gap-2.5 min-w-0">
                        <span class="w-7 h-7 rounded-lg bg-[#D62828]/15 text-[#D62828] font-display text-xs font-extrabold flex items-center justify-center shrink-0">${['A', 'B', 'C', 'D'][idx]}</span>
                        <span class="text-sm font-bold text-slate-500 line-through leading-snug">${esc(opt)}</span>
                      </div>
                      <span class="px-2 py-0.5 rounded-md bg-[#D62828]/15 text-[#D62828] text-[10px] font-extrabold shrink-0">${trap.badge}</span>
                    </div>
                  `;
                }
                return `
                  <button type="button" onclick="SorakGames.popBalloon(${idx}, event)" ${s.poppedCorrect ? 'disabled' : ''}
                    class="btn-tactile text-left px-4 py-4 rounded-2xl border-2 transition cursor-pointer flex items-start justify-between gap-3 ${
                      isPopped
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-extrabold ring-2 ring-emerald-300/60'
                        : 'bg-white border-[#E7E1D6] hover:border-[#1D4ED8] text-slate-900 font-bold'
                    }">
                    <div class="flex items-start gap-2.5 min-w-0">
                      <span class="w-7 h-7 rounded-lg ${isPopped ? 'bg-emerald-600 text-white' : 'bg-[#131722] text-white'} font-display text-xs font-extrabold flex items-center justify-center shrink-0">${['A', 'B', 'C', 'D'][idx]}</span>
                      <span class="text-sm sm:text-base leading-snug">${esc(opt)}</span>
                    </div>
                    ${isPopped ? '<span class="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-extrabold shrink-0">Tepat ✓</span>' : ''}
                  </button>
                `;
              }).join('')}
            </div>

            ${s.message ? `
              <div class="mt-4 p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${msgStyles[s.messageTone] || msgStyles.neutral}">
                <div class="text-xs sm:text-sm font-bold leading-relaxed flex-1 min-w-[200px]">${esc(s.message)}</div>
                ${s.poppedCorrect ? `
                  <button type="button" onclick="SorakGames.nextBalloon()" class="btn-tactile ml-auto shrink-0 px-5 py-2.5 rounded-xl bg-[#131722] text-white text-xs font-extrabold cursor-pointer">
                    Ronde Berikutnya →
                  </button>
                ` : ''}
              </div>
            ` : ''}

            ${SorakClassroom.renderViralBadge()}
          </div>
        </div>
      `;
      return;
    }

    activeStage.innerHTML = `
      <div class="anim-in">
        ${SorakClassroom.renderScoreBar()}

        <div class="balloon-sky module-card p-4 sm:p-6 relative overflow-hidden">
          <div class="relative z-10 flex flex-wrap items-center justify-between gap-2 mb-4">
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-3 py-1 rounded-full ${tk ? 'bg-[#FFF7ED] text-[#EA580C] border border-[#FED7AA]' : 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]'} text-xs font-extrabold">
                ${persona.balloonTitle} · Soal ${s.qIdx + 1}/${s.questions.length}
              </span>
              ${!tk ? `
                <button type="button" onclick="SorakGames.toggleBalloonTraps()" class="px-3 py-1 rounded-full text-xs font-extrabold cursor-pointer border transition ${
                  s.trapsEnabled ? 'bg-[#D62828] text-white border-[#D62828]' : 'bg-white border-[#E7E1D6] text-slate-600'
                }">
                  ${s.trapsEnabled ? 'Mode Kejutan: Aktif' : 'Mode Kejutan: Mati'}
                </button>
              ` : ''}
            </div>
            <span class="px-3 py-1 rounded-full bg-white border border-[#E7E1D6] text-xs font-extrabold ${tm.text}">
              Giliran: ${tm.name}
            </span>
          </div>

          <!-- Crisp Question Cloud Banner -->
          <div class="relative z-10 p-4 sm:p-6 rounded-3xl bg-white border-2 border-[#E7E1D6] shadow-sm text-center mb-6">
            <h3 class="font-playful ${tk ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'} font-bold text-[#131722] leading-snug">${esc(q.q)}</h3>
            <p class="text-xs font-bold text-slate-500 mt-1.5">
              ${tk
                ? 'Ketuk balon warna-warni berisi jawaban yang paling tepat bersama teman-teman!'
                : (s.trapsEnabled
                  ? 'Tembak tepat pertama dapat +25 Poin! Salah pilih balon? Awas kena Slime, Bom, atau Siraman Air!'
                  : 'Ketuk balon yang berisi jawaban paling tepat sampai meletus!')}
            </p>
          </div>

          <!-- 4 Glossy Floating Animated Balloons with Real Trap Outcomes -->
          <div class="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 py-2">
            ${q.opts.map((opt, idx) => {
              const bs = BALLOON_PAL[idx % 4];
              const trap = s.wrongTraps[idx];
              const isPopped = s.poppedCorrect && idx === q.ans;

              if (trap) {
                const trapCardStyle = trap.kind === 'slime' ? 'bg-[#84CC16]/25 border-[#84CC16] text-[#365314]'
                  : trap.kind === 'bomb' ? 'bg-rose-500/20 border-rose-500 text-rose-700'
                  : trap.kind === 'splash' ? 'bg-sky-500/20 border-sky-400 text-sky-700'
                  : 'bg-amber-500/20 border-amber-400 text-amber-800';
                return `
                  <div class="flex flex-col items-center justify-center min-h-[190px] sm:min-h-[220px]">
                    <div class="w-full max-w-[175px] aspect-[5/6] rounded-3xl border-2 border-dashed p-3 flex flex-col items-center justify-center text-center anim-shake ${trapCardStyle}">
                      <div class="text-3xl sm:text-4xl mb-1">${trap.icon}</div>
                      <div class="font-playful text-sm sm:text-base font-bold leading-tight">${trap.badge}</div>
                      <div class="text-[11px] font-bold opacity-80 mt-1 line-through">${esc(opt)}</div>
                    </div>
                  </div>
                `;
              }

              return `
                <div class="flex flex-col items-center">
                  <button type="button" onclick="SorakGames.popBalloon(${idx}, event)" ${s.poppedCorrect ? 'disabled' : ''}
                    style="animation-duration:${bs.dur}; animation-delay:${bs.delay};"
                    class="balloon-float relative w-full max-w-[175px] aspect-[5/6] rounded-[50%_50%_46%_46%/44%_44%_56%_56%] bg-gradient-to-br ${bs.grad} border-2 ${bs.ring} shadow-xl flex flex-col items-center justify-center p-3.5 text-center text-white cursor-pointer transition ${
                      isPopped ? 'balloon-popped' : 'hover:scale-105'
                    }">
                    <span class="pointer-events-none absolute top-4 left-5 w-4 h-9 rounded-full bg-white/40 rotate-[24deg]"></span>
                    <span class="pointer-events-none absolute bottom-5 right-5 w-2.5 h-4 rounded-full bg-white/20 rotate-[20deg]"></span>
                    <span class="px-2.5 py-0.5 rounded-full bg-black/30 text-xs font-extrabold mb-1.5 shadow-xs">${['A', 'B', 'C', 'D'][idx]}</span>
                    <span class="font-playful ${tk ? 'text-lg sm:text-xl' : 'text-base sm:text-lg'} font-bold leading-snug drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">${esc(opt)}</span>
                  </button>
                  ${isPopped ? `
                    <div class="mt-2 font-playful font-bold text-emerald-600 text-base animate-bounce">★ Tepat!</div>
                  ` : `
                    <div class="w-3.5 h-2 rounded-b-full bg-slate-400/80 -mt-0.5"></div>
                    <svg class="w-5 h-9 text-slate-400/85" viewBox="0 0 20 40" fill="none">
                      <path d="M10 0 C4 10, 16 20, 9 30 C6 35, 12 38, 10 40" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                    </svg>
                  `}
                </div>
              `;
            }).join('')}
          </div>

          ${s.message ? `
            <div class="relative z-10 mt-4 p-4 rounded-2xl border-2 flex flex-wrap items-center justify-between gap-3 ${msgStyles[s.messageTone] || msgStyles.neutral}">
              <div class="text-xs sm:text-sm font-extrabold flex-1 min-w-[200px]">${esc(s.message)}</div>
              ${s.poppedCorrect ? `
                <button type="button" onclick="SorakGames.nextBalloon()" class="btn-tactile ml-auto shrink-0 px-5 py-2.5 rounded-xl bg-[#131722] text-white text-xs font-extrabold cursor-pointer">
                  Ronde Berikutnya →
                </button>
              ` : ''}
            </div>
          ` : ''}

          <div class="relative z-10">${SorakClassroom.renderViralBadge()}</div>
        </div>
      </div>
    `;
  }

  function popBalloon(idx, ev) {
    if (!balloonState || balloonState.poppedCorrect || balloonState.wrongTraps[idx]) return;
    const s = balloonState;
    const q = s.questions[s.qIdx];
    const origin = getEventOrigin(ev);
    const colHex = BALLOON_PAL[idx % 4].hex;
    const persona = getPersona(s.pack);
    const tk = persona.tier === 'tk';
    const isMature = persona.tier === 'smp' || persona.tier === 'sma';

    if (idx === q.ans) {
      s.poppedCorrect = true;
      const firstTry = Object.keys(s.wrongTraps).length === 0;
      const pts = firstTry ? 25 : 15;
      SorakSound.pop();
      setTimeout(() => SorakSound.bell(), 85);
      if (typeof SorakFX !== 'undefined') {
        if (isMature && SorakFX.tacticalPulse) SorakFX.tacticalPulse({ x: origin.x, y: origin.y, kind: 'hit', style: persona.style, label: persona.correctLabel });
        else SorakFX.balloonBurst({ x: origin.x, y: origin.y, color: colHex });
      }
      SorakClassroom.addTeamScore(SorakClassroom.getActiveTeam(), pts);
      SorakClassroom.confettiBurst();
      s.messageTone = 'good';
      s.message = firstTry
        ? `${isMature ? 'Presisi Tepat Pertama!' : 'Tembak Tepat Pertama!'} Bonus +25 Poin untuk ${SorakSquad.TEAM_META[SorakClassroom.getActiveTeam()].name}. ${q.hint || ''}`
        : `${isMature ? 'Jawaban Benar!' : 'Tepat sekali!'} +15 Poin untuk ${SorakSquad.TEAM_META[SorakClassroom.getActiveTeam()].name}. ${q.hint || ''}`;
    } else if (isMature) {
      // SMP & SMA: Sleek Tactical Signal Lock (ZERO Juvenile Slime or Cartoon Bombs!)
      SorakSound.wrong();
      if (typeof SorakFX !== 'undefined' && SorakFX.tacticalPulse) {
        SorakFX.tacticalPulse({ x: origin.x, y: origin.y, kind: 'miss', style: persona.style, label: persona.wrongLabel });
      }
      s.wrongTraps[idx] = { kind: 'tactical', icon: '✕', badge: persona.wrongLabel };
      s.messageTone = 'tactical';
      s.message = `${persona.wrongLabel} — opsi ${['A', 'B', 'C', 'D'][idx]} terkunci. Pilih jawaban yang paling tepat!`;
    } else if (tk) {
      // TK: Ultra-friendly gentle playful feedback (NO toxic slime / NO scary bomb!)
      const tkPool = ['splash', 'deflate'];
      const chosen = tkPool[Math.floor(Math.random() * tkPool.length)];
      if (chosen === 'splash') {
        SorakSound.splash();
        if (typeof SorakFX !== 'undefined') SorakFX.paintSplash({ x: origin.x, y: origin.y, rainbow: true });
        s.wrongTraps[idx] = { kind: 'splash', icon: '🎨', badge: 'Cat Pelangi!' };
        s.messageTone = 'splash';
        s.message = 'Wihh! Cipratan cat pelangi warna-warni! Yuk coba balon lainnya!';
      } else {
        SorakSound.deflate();
        if (typeof SorakFX !== 'undefined') SorakFX.deflateEscape({ x: origin.x, y: origin.y, color: colHex });
        s.wrongTraps[idx] = { kind: 'deflate', icon: '💨', badge: 'Balon Terbang!' };
        s.messageTone = 'deflate';
        s.message = 'Wuuush! Balonnya terbang keliling kelas! Ayo pilih balon lain ya!';
      }
    } else {
      // SD: Classic Arcade Traps (Slime / Bom / Siraman Air / Kempes)!
      const trapPool = ['slime', 'bomb', 'splash', 'deflate'];
      const chosen = s.trapsEnabled ? trapPool[Math.floor(Math.random() * trapPool.length)] : 'deflate';

      if (chosen === 'slime') {
        SorakSound.splat();
        if (typeof SorakFX !== 'undefined') SorakFX.slimeSplat({ x: origin.x, y: origin.y, label: 'Kena Slime!' });
        s.wrongTraps[idx] = { kind: 'slime', icon: '🧪', badge: 'Kena Slime!' };
        s.messageTone = 'slime';
        s.message = 'Waduh! Balon kejutan Slime muncrat ke layar! Ayo tembak balon yang benar!';
      } else if (chosen === 'bomb') {
        SorakSound.boom();
        if (typeof SorakFX !== 'undefined') SorakFX.explodeScreen({ x: origin.x, y: origin.y, mini: true, label: 'Bom Jebakan!' });
        s.wrongTraps[idx] = { kind: 'bomb', icon: '💣', badge: 'Bom Jebakan!' };
        s.messageTone = 'bomb';
        s.message = 'Kaboom! Salah pilih — isinya Bom Jebakan! Pilih balon berikutnya lebih teliti!';
      } else if (chosen === 'splash') {
        SorakSound.splash();
        if (typeof SorakFX !== 'undefined') SorakFX.paintSplash({ x: origin.x, y: origin.y, rainbow: false });
        s.wrongTraps[idx] = { kind: 'splash', icon: '💦', badge: 'Balon Air!' };
        s.messageTone = 'splash';
        s.message = 'Byuur! Kena siraman Balon Air Es! Coba pecahkan balon yang tepat!';
      } else {
        SorakSound.deflate();
        if (typeof SorakFX !== 'undefined') SorakFX.deflateEscape({ x: origin.x, y: origin.y, color: colHex });
        s.wrongTraps[idx] = { kind: 'deflate', icon: '💨', badge: 'Kempes Kabur!' };
        s.messageTone = 'deflate';
        s.message = 'Prrrtt!! Balonnya bocor kabur keliling kelas! Ayo incar balon lain!';
      }
    }
    drawBalloons();
  }

  function nextBalloon() {
    if (!balloonState) return;
    SorakSound.tap();
    balloonState.qIdx++;
    balloonState.poppedCorrect = false;
    balloonState.wrongTraps = {};
    balloonState.message = '';
    balloonState.messageTone = 'neutral';
    SorakClassroom.advanceActiveTeam();
    drawBalloons();
  }

  function restartBalloons() {
    if (!balloonState) return;
    SorakSound.tap();
    mountBalloons(activeStage, balloonState.pack);
  }

  /* ============================================================================
   * GAME 4: ULAR TANGGA NUSANTARA 50 PETAK (10x5 BOUSTROPHEDON BOARD + 5 TANGGA + 5 ULAR + 3D PIP DICE!)
   * ============================================================================ */
  let snakesState = null;
  const SNAKE_MAX = 50;
  // Clean non-overlapping 10x5 classic winding board (viewBox 1000 x 500, 100x100 per square!)
  // Row 0 (top, y=50):    41..50★  (Left -> Right)
  // Row 1 (y=150):        40..31   (Right -> Left)
  // Row 2 (y=250):        21..30   (Left -> Right)
  // Row 3 (y=350):        20..11   (Right -> Left)
  // Row 4 (bot, y=450):    1..10   (Left -> Right)
  const LADDERS = { 4: 16, 9: 29, 18: 37, 25: 45, 32: 48 };
  const SNAKES = { 14: 6, 27: 13, 35: 15, 43: 22, 49: 31 };
  const BOARD_ORDER = [
    41, 42, 43, 44, 45, 46, 47, 48, 49, 50,
    40, 39, 38, 37, 36, 35, 34, 33, 32, 31,
    21, 22, 23, 24, 25, 26, 27, 28, 29, 30,
    20, 19, 18, 17, 16, 15, 14, 13, 12, 11,
     1,  2,  3,  4,  5,  6,  7,  8,  9, 10
  ];

  function tileCenterPx(tileNum) {
    const idx = BOARD_ORDER.indexOf(tileNum);
    const col = idx % 10;
    const row = Math.floor(idx / 10);
    return { x: col * 100 + 50, y: row * 100 + 50 };
  }

  function renderDiceSVG(val) {
    const pipsMap = {
      1: [[50, 50]],
      2: [[28, 28], [72, 72]],
      3: [[28, 28], [50, 50], [72, 72]],
      4: [[28, 28], [72, 28], [28, 72], [72, 72]],
      5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
      6: [[28, 25], [72, 25], [28, 50], [72, 50], [28, 75], [72, 75]]
    };
    const pips = pipsMap[val] || pipsMap[1];
    const pipCol = val === 1 || val === 4 ? '#D62828' : '#131722';
    return `
      <svg class="w-20 h-20 drop-shadow-md" viewBox="0 0 100 100" fill="none">
        <rect x="6" y="6" width="88" height="88" rx="22" fill="#FFFFFF" stroke="#131722" stroke-width="4.5"/>
        <rect x="12" y="12" width="76" height="76" rx="16" fill="#FFFDF9"/>
        ${pips.map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="8.5" fill="${pipCol}"/>`).join('')}
      </svg>
    `;
  }

  function renderIllustratedBoardSVG() {
    let svg = '';
    // 1. Subtle S-Path Flow Chevrons at row turn points (10->11, 20->21, 30->31, 40->41)
    const turnChevrons = [
      [950, 400, -90], [50, 300, -90], [950, 200, -90], [50, 100, -90],
      [300, 450, 0], [700, 450, 0], [700, 350, 180], [300, 350, 180],
      [300, 250, 0], [700, 250, 0], [700, 150, 180], [300, 150, 180],
      [300, 50, 0], [700, 50, 0]
    ];
    turnChevrons.forEach(([x, y, deg]) => {
      svg += `<g transform="translate(${x},${y}) rotate(${deg})" opacity="0.26"><path d="M-5 -4 L4 0 L-5 4" stroke="#64748B" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>`;
    });

    // 2. Art-Directed Golden Bamboo Ladders (5 crisp non-overlapping climbs!)
    Object.entries(LADDERS).forEach(([fromStr, toStr]) => {
      const a = tileCenterPx(Number(fromStr));
      const b = tileCenterPx(Number(toStr));
      const ax = a.x - (a.x === b.x ? 12 : 0), ay = a.y + 12;
      const bx = b.x + (a.x === b.x ? 12 : 0), by = b.y - 10;
      const dx = bx - ax, dy = by - ay;
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * 10.5, ny = (dx / len) * 10.5;

      svg += `<g opacity="0.2" transform="translate(3,4)">
        <line x1="${ax - nx}" y1="${ay - ny}" x2="${bx - nx}" y2="${by - ny}" stroke="#0F172A" stroke-width="6.5" stroke-linecap="round"/>
        <line x1="${ax + nx}" y1="${ay + ny}" x2="${bx + nx}" y2="${by + ny}" stroke="#0F172A" stroke-width="6.5" stroke-linecap="round"/>
      </g>`;

      const rungs = Math.max(4, Math.floor(len / 24));
      for (let r = 1; r < rungs; r++) {
        const t = r / rungs;
        const rx = ax + dx * t, ry = ay + dy * t;
        svg += `<line x1="${rx - nx}" y1="${ry - ny}" x2="${rx + nx}" y2="${ry + ny}" stroke="#78350F" stroke-width="6" stroke-linecap="round"/>`;
        svg += `<line x1="${rx - nx}" y1="${ry - ny}" x2="${rx + nx}" y2="${ry + ny}" stroke="#FBBF24" stroke-width="3.4" stroke-linecap="round"/>`;
      }
      svg += `<line x1="${ax - nx}" y1="${ay - ny}" x2="${bx - nx}" y2="${by - ny}" stroke="#78350F" stroke-width="7.5" stroke-linecap="round"/>`;
      svg += `<line x1="${ax + nx}" y1="${ay + ny}" x2="${bx + nx}" y2="${by + ny}" stroke="#78350F" stroke-width="7.5" stroke-linecap="round"/>`;
      svg += `<line x1="${ax - nx}" y1="${ay - ny}" x2="${bx - nx}" y2="${by - ny}" stroke="#F59E0B" stroke-width="4.4" stroke-linecap="round"/>`;
      svg += `<line x1="${ax + nx}" y1="${ay + ny}" x2="${bx + nx}" y2="${by + ny}" stroke="#F59E0B" stroke-width="4.4" stroke-linecap="round"/>`;
    });

    // 3. Five Friendly Illustrated Cartoon Snakes (1:1 Circular Heads, S-Curve Bodies!)
    const snakeThemes = [
      { body: '#10B981', rim: '#065F46', spot: '#A7F3D0' },
      { body: '#F43F5E', rim: '#881337', spot: '#FECDD3' },
      { body: '#8B5CF6', rim: '#4C1D95', spot: '#DDD6FE' },
      { body: '#0EA5E9', rim: '#0C4A6E', spot: '#BAE6FD' },
      { body: '#EF4444', rim: '#7F1D1D', spot: '#FCA5A5' }
    ];
    Object.entries(SNAKES).forEach(([fromStr, toStr], idx) => {
      const a = tileCenterPx(Number(fromStr));
      const b = tileCenterPx(Number(toStr));
      const st = snakeThemes[idx % snakeThemes.length];
      const swing = idx % 2 === 0 ? 48 : -48;
      const hx = a.x, hy = a.y + 4;
      const tx = b.x, ty = b.y + 10;
      const c1x = hx + swing, c1y = hy + (ty - hy) * 0.34;
      const c2x = tx - swing, c2y = hy + (ty - hy) * 0.68;
      const d = `M ${hx} ${hy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${tx} ${ty}`;

      svg += `<path d="${d}" fill="none" stroke="rgba(15,23,42,0.2)" stroke-width="15" stroke-linecap="round" transform="translate(2,4)"/>`;
      svg += `<path d="${d}" fill="none" stroke="${st.rim}" stroke-width="13.5" stroke-linecap="round"/>`;
      svg += `<path d="${d}" fill="none" stroke="${st.body}" stroke-width="9.5" stroke-linecap="round"/>`;
      svg += `<path d="${d}" fill="none" stroke="${st.spot}" stroke-width="3.6" stroke-linecap="round" stroke-dasharray="2 12"/>`;

      svg += `<g transform="translate(${hx},${hy})">
        <path d="M-1.5 -10 L-4.5 -18 M-1.5 -10 L1.5 -17" stroke="#FB7185" stroke-width="2" stroke-linecap="round"/>
        <circle cx="0" cy="0" r="11.5" fill="${st.body}" stroke="${st.rim}" stroke-width="2.4"/>
        <circle cx="-4.2" cy="-2.8" r="3.6" fill="#FFFFFF"/>
        <circle cx="4.2" cy="-2.8" r="3.6" fill="#FFFFFF"/>
        <circle cx="-3.8" cy="-2.4" r="1.7" fill="#0F172A"/>
        <circle cx="4.6" cy="-2.4" r="1.7" fill="#0F172A"/>
        <path d="M-3.5 3.6 Q0 7.2 3.5 3.6" stroke="#0F172A" stroke-width="1.9" stroke-linecap="round" fill="none"/>
      </g>`;
    });

    return `<svg class="pointer-events-none absolute inset-0 w-full h-full z-20" viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid meet">${svg}</svg>`;
  }

  function mountSnakes(container, pack) {
    cleanup();
    activeGame = 'snakes';
    activeStage = container;
    SorakClassroom.ensureValidActiveTeam();
    const playable = [...SorakClassroom.getPlayable(pack)].sort(() => Math.random() - 0.5);
    snakesState = {
      pack,
      questions: playable,
      qIdx: 0,
      pos: { red: 1, blue: 1, gray: 1 },
      phase: 'question',
      diceVal: 5,
      rolling: false,
      lastNote: 'Jawab soal dengan benar untuk mengocok Dadu 1–6 menuju Petak 50!',
      winner: null,
      logged: false
    };
    drawSnakes();
  }

  function drawSnakes() {
    if (!activeStage || !snakesState) return;
    const s = snakesState;
    const tk = isTK(s.pack);
    const teamIds = SorakSquad.getActiveTeamIds();
    const activeTeam = SorakClassroom.getActiveTeam();
    const tm = SorakSquad.TEAM_META[activeTeam];
    const q = s.questions[s.qIdx % s.questions.length];

    activeStage.innerHTML = `
      <div class="anim-in">
        ${SorakClassroom.renderScoreBar()}

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <!-- Left 8 Cols: Illustrated Proportional 10x5 (50 Petak!) Nusantara Ular Tangga Board -->
          <div class="lg:col-span-8 module-card p-3.5 sm:p-4">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div>
                <h3 class="font-display text-base sm:text-lg font-extrabold text-slate-900">Papan Ular Tangga Nusantara (50 Petak)</h3>
                <p class="text-[10.5px] font-semibold text-slate-500">Tangga Naik: 4→16 · 9→29 · 18→37 · 25→45 · 32→48 &nbsp;|&nbsp; Ular: 14→6 · 27→13 · 35→15 · 43→22 · 49→31</p>
              </div>
              <button type="button" onclick="SorakGames.restartSnakes()" class="px-3 py-1.5 rounded-xl bg-white border border-[#E7E1D6] text-xs font-extrabold text-[#1D4ED8] cursor-pointer">Ulang Papan</button>
            </div>

            <!-- Tabletop Wooden/Arcade Board Frame with exact 2:1 (10x5) Aspect Ratio -->
            <div class="snakes-board-frame relative w-full aspect-[2/1] rounded-2xl overflow-hidden border-[3px] border-[#D97706]/50 shadow-inner">
              ${renderIllustratedBoardSVG()}
              <div class="grid grid-cols-10 grid-rows-5 w-full h-full relative z-10">
                ${BOARD_ORDER.map((num, idx) => {
                  const isFinish = num === SNAKE_MAX;
                  const isStart = num === 1;
                  const tileClass = isFinish ? 'snakes-tile-finish'
                    : isStart ? 'snakes-tile-start'
                    : idx % 4 === 0 ? 'snakes-tile-a'
                    : idx % 4 === 1 ? 'snakes-tile-b'
                    : idx % 4 === 2 ? 'snakes-tile-c' : 'snakes-tile-d';
                  const tokensHere = teamIds.filter(tid => s.pos[tid] === num);

                  return `
                    <div class="relative border border-black/10 p-1 flex flex-col justify-between ${tileClass}">
                      <div class="flex items-start justify-between gap-0.5">
                        <span class="font-playful text-[10px] sm:text-xs font-bold leading-none ${isFinish ? 'text-slate-900' : ''}">${num}${isFinish ? '★' : ''}</span>
                        ${isStart ? '<span class="hidden sm:inline text-[7.5px] font-extrabold px-1 rounded bg-[#1D4ED8] text-white">Start</span>' : ''}
                        ${isFinish ? '<span class="hidden sm:inline text-[7.5px] font-extrabold px-1 rounded bg-[#131722] text-amber-300">Finis</span>' : ''}
                      </div>
                      <div class="relative z-30 flex items-center justify-center gap-0.5 flex-wrap mt-auto">
                        ${tokensHere.map(tid => {
                          const cap = SorakSquad.getCaptain(tid);
                          const ringCol = tid === 'red' ? 'ring-[#D62828]' : tid === 'blue' ? 'ring-[#1D4ED8]' : 'ring-[#475569]';
                          const isAct = tid === activeTeam;
                          return cap
                            ? `<div class="rounded-full ring-2 ${ringCol} shadow-md bg-white transition-transform ${isAct ? 'scale-115 animate-bounce' : ''}" title="${SorakSquad.TEAM_META[tid].name}">${SorakSquad.renderAvatarHTML(cap, 'w-5 h-5 sm:w-6 sm:h-6')}</div>`
                            : `<span class="w-5 h-5 sm:w-6 sm:h-6 rounded-full ${SorakSquad.TEAM_META[tid].bg} ring-2 ring-white text-white text-[9.5px] font-extrabold flex items-center justify-center shadow-md ${isAct ? 'scale-115 animate-bounce' : ''}">${SorakSquad.TEAM_META[tid].short[0]}</span>`;
                        }).join('')}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>

            <div class="mt-2.5 p-2.5 rounded-xl bg-[#FFFDF9] border border-[#E7E1D6] text-xs font-bold text-slate-700 flex items-center justify-between gap-2">
              <span>${esc(s.lastNote)}</span>
              <span class="shrink-0 font-extrabold ${tm.text}">Posisi ${tm.short}: Petak ${s.pos[activeTeam]}/${SNAKE_MAX}</span>
            </div>
          </div>

          <!-- Right 4 Cols: Question & Tactile 3D Pip Dice Deck -->
          <div class="lg:col-span-4 module-card p-4 sm:p-5 space-y-3.5">
            ${s.winner ? `
              <div class="py-3 space-y-3 anim-in">
                <div class="inline-block px-3 py-1 rounded-full bg-amber-400 text-slate-900 text-xs font-extrabold">Sampai Finish Petak ${SNAKE_MAX}!</div>
                <h3 class="font-display text-2xl font-extrabold text-slate-900">${SorakSquad.TEAM_META[s.winner].name} Juara Ular Tangga!</h3>
                <p class="text-xs text-slate-600">Bonus +50 Poin langsung masuk papan skor kelas.</p>
                <div class="flex justify-end pt-1">
                  <button type="button" onclick="SorakGames.restartSnakes()" class="btn-tactile px-5 py-2.5 rounded-xl bg-[#131722] text-white font-extrabold text-xs cursor-pointer">Ronde Berikutnya →</button>
                </div>
              </div>
            ` : s.phase === 'roll' || s.phase === 'moving' ? `
              <div class="text-center py-3 anim-in">
                <span class="inline-block px-3 py-1 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-extrabold mb-3">
                  Jawaban Benar! +10 Poin · Giliran ${tm.name}
                </span>
                <div class="flex items-center justify-center my-3 ${s.rolling ? 'dice-rolling' : ''}">
                  ${renderDiceSVG(s.diceVal)}
                </div>
                <button type="button" onclick="SorakGames.rollSnakesDice()" ${s.phase === 'moving' || s.rolling ? 'disabled' : ''} class="btn-tactile w-full py-3.5 rounded-xl ${getTeamBtnClass(activeTeam)} text-white font-extrabold text-sm cursor-pointer">
                  ${s.rolling ? 'Mengocok Dadu...' : s.phase === 'moving' ? 'Melangkah di Papan...' : 'Kocok Dadu (1–6) Sekarang 🎲'}
                </button>
              </div>
            ` : `
              <div>
                <div class="flex items-center justify-between gap-2 mb-2">
                  <span class="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[11px] font-extrabold">Soal ${(s.qIdx % s.questions.length) + 1}/${s.questions.length}</span>
                  <span class="text-xs font-extrabold ${tm.text}">Giliran: ${tm.name}</span>
                </div>
                <h4 class="font-playful ${tk ? 'text-lg sm:text-xl' : 'text-base sm:text-lg'} font-bold text-[#131722] leading-snug mb-3.5">${esc(q.q)}</h4>
                <div class="space-y-2">
                  ${q.opts.map((opt, idx) => `
                    <button type="button" onclick="SorakGames.answerSnakes(${idx})" class="btn-tactile w-full text-left px-3.5 py-2.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] hover:border-[#1D4ED8] font-bold text-xs sm:text-sm text-slate-800 cursor-pointer">
                      <b class="mr-2 ${tm.text}">${['A', 'B', 'C', 'D'][idx]}.</b>${esc(opt)}
                    </button>
                  `).join('')}
                </div>
              </div>
            `}
            ${SorakClassroom.renderViralBadge()}
          </div>
        </div>
      </div>
    `;
  }

  function answerSnakes(idx) {
    if (!snakesState || snakesState.phase !== 'question') return;
    const s = snakesState;
    const q = s.questions[s.qIdx % s.questions.length];
    const activeTeam = SorakClassroom.getActiveTeam();
    if (idx === q.ans) {
      SorakSound.bell();
      SorakClassroom.addTeamScore(activeTeam, 10);
      s.phase = 'roll';
      s.lastNote = `Benar! ${SorakSquad.TEAM_META[activeTeam].name} boleh mengocok dadu 1–6!`;
    } else {
      SorakSound.wrong();
      s.lastNote = `Belum tepat (Kunci: ${q.opts[q.ans]}). Giliran pindah ke tim sebelah!`;
      s.qIdx++;
      SorakClassroom.advanceActiveTeam();
    }
    drawSnakes();
  }

  function rollSnakesDice() {
    if (!snakesState || snakesState.phase !== 'roll' || snakesState.rolling) return;
    const s = snakesState;
    s.rolling = true;
    drawSnakes();

    let ticks = 0;
    if (snakesRollInterval) { clearInterval(snakesRollInterval); snakesRollInterval = null; }
    snakesRollInterval = setInterval(() => {
      ticks++;
      s.diceVal = 1 + Math.floor(Math.random() * 6);
      SorakSound.tick();
      drawSnakes();
      if (ticks >= 8) {
        clearInterval(snakesRollInterval);
        snakesRollInterval = null;
        const finalSteps = 1 + Math.floor(Math.random() * 6);
        s.diceVal = finalSteps;
        s.rolling = false;
        s.phase = 'moving';
        stepSnakesToken(finalSteps);
      }
    }, 90);
  }

  function stepSnakesToken(stepsLeft) {
    if (!snakesState || activeGame !== 'snakes') return;
    const s = snakesState;
    const activeTeam = SorakClassroom.getActiveTeam();
    const tm = SorakSquad.TEAM_META[activeTeam];

    if (stepsLeft > 0 && s.pos[activeTeam] < SNAKE_MAX) {
      s.pos[activeTeam]++;
      SorakSound.hop();
      s.lastNote = `${tm.name} melompat ke Petak ${s.pos[activeTeam]}!`;
      drawSnakes();
      snakesAnimTimers.push(setTimeout(() => stepSnakesToken(stepsLeft - 1), 210));
      return;
    }

    const landed = s.pos[activeTeam];
    if (LADDERS[landed]) {
      const top = LADDERS[landed];
      s.lastNote = `Hore! ${tm.name} naik tangga bambu dari Petak ${landed} ke Petak ${top}!`;
      drawSnakes();
      snakesAnimTimers.push(setTimeout(() => { s.pos[activeTeam] = top; SorakSound.ladder(); finishSnakesTurn(); }, 340));
      return;
    }
    if (SNAKES[landed]) {
      const tail = SNAKES[landed];
      s.lastNote = `Wih! ${tm.name} ketemu ular di Petak ${landed}, meluncur ke Petak ${tail}!`;
      drawSnakes();
      snakesAnimTimers.push(setTimeout(() => { s.pos[activeTeam] = tail; SorakSound.slide(); finishSnakesTurn(); }, 340));
      return;
    }
    finishSnakesTurn();
  }

  function finishSnakesTurn() {
    if (!snakesState || activeGame !== 'snakes') return;
    const s = snakesState;
    const activeTeam = SorakClassroom.getActiveTeam();
    if (s.pos[activeTeam] >= SNAKE_MAX) {
      s.winner = activeTeam; s.phase = 'won';
      SorakClassroom.addTeamScore(activeTeam, 50);
      SorakSound.win(); SorakClassroom.confettiBurst();
      if (!s.logged) {
        s.logged = true;
        SorakClassroom.logMatchResult({ mode: 'Ular Tangga', topik: s.pack.topik, summary: `${SorakSquad.TEAM_META[activeTeam].name} Finish Petak ${SNAKE_MAX}`, winner: SorakSquad.TEAM_META[activeTeam].name });
      }
    } else {
      s.phase = 'question'; s.qIdx++;
      SorakClassroom.advanceActiveTeam();
    }
    drawSnakes();
  }

  function restartSnakes() {
    if (!snakesState) return;
    SorakSound.tap();
    mountSnakes(activeStage, snakesState.pack);
  }

  /* ============================================================================
   * GAME 5: OVERCLOCK TIMER / ESTAFET CEPAT (PRE-GAME TIMER SETUP · ZERO PAUSE · 60FPS REACTOR & BURNING-FUSE BOMB!)
   * ============================================================================ */
  let relayState = null;

  function mountRelay(container, pack) {
    cleanup();
    activeGame = 'relay';
    activeStage = container;
    SorakClassroom.ensureValidActiveTeam();
    const playable = [...SorakClassroom.getPlayable(pack)].sort(() => Math.random() - 0.5);
    const defaultSec = isTK(pack) ? 20 : 12;

    relayState = {
      pack,
      questions: playable,
      qIdx: 0,
      maxSec: defaultSec,
      timeLeft: defaultSec,
      timeLeftMs: defaultSec * 1000,
      lastTickSec: defaultSec,
      running: false,
      exploded: false,
      explodedAt: 0,
      sparks: [],
      combo: { red: 0, blue: 0, gray: 0 },
      lastBanner: '',
      spotlight: pickRandomFromTeam(SorakClassroom.getActiveTeam())
    };
    drawRelay();
    startRelayCanvasLoop();
  }

  function setRelayTimerSec(sec) {
    if (!relayState || (relayState.running && !relayState.exploded)) return;
    SorakSound.tap();
    const clamped = Math.max(5, Math.min(60, Number(sec) || 12));
    relayState.maxSec = clamped;
    relayState.timeLeft = clamped;
    relayState.timeLeftMs = clamped * 1000;
    relayState.lastTickSec = clamped;
    drawRelay();
    startRelayCanvasLoop();
  }

  function openRelaySetup() {
    if (!relayState) return;
    if (relayTimer) { clearInterval(relayTimer); relayTimer = null; }
    SorakSound.tap();
    relayState.running = false;
    relayState.exploded = false;
    relayState.timeLeft = relayState.maxSec;
    relayState.timeLeftMs = relayState.maxSec * 1000;
    relayState.lastTickSec = relayState.maxSec;
    drawRelay();
    startRelayCanvasLoop();
  }

  function startRelayRound() {
    if (!relayState) return;
    SorakSound.bell();
    const s = relayState;
    s.running = true;
    s.exploded = false;
    s.timeLeft = s.maxSec;
    s.timeLeftMs = s.maxSec * 1000;
    s.lastTickSec = s.maxSec;
    s.lastBanner = '';
    s.spotlight = pickRandomFromTeam(SorakClassroom.getActiveTeam());
    startRelayInterval();
    drawRelay();
    startRelayCanvasLoop();
  }

  function toggleRelayPause() {
    // Pause intentionally removed from Overclock Timer / Estafet Cepat to preserve full countdown adrenaline!
  }

  function startRelayInterval() {
    if (relayTimer) { clearInterval(relayTimer); relayTimer = null; }
    let prevTs = Date.now();
    relayTimer = setInterval(() => {
      if (activeGame !== 'relay' || !relayState || !relayState.running || relayState.exploded) return;
      const now = Date.now();
      const dt = Math.min(250, Math.max(40, now - prevTs));
      prevTs = now;
      relayState.timeLeftMs = Math.max(0, relayState.timeLeftMs - dt);
      const secCeil = Math.ceil(relayState.timeLeftMs / 1000);
      relayState.timeLeft = secCeil;

      if (secCeil < relayState.lastTickSec && secCeil > 0) {
        relayState.lastTickSec = secCeil;
        if (secCeil <= 4) SorakSound.tick();
      }

      const bar = document.getElementById('relayTimerBar');
      const card = document.getElementById('relayArenaCard');
      const ratio = relayState.timeLeftMs / Math.max(1000, relayState.maxSec * 1000);
      if (bar) {
        bar.style.width = `${Math.max(0, Math.round(ratio * 100))}%`;
        bar.className = `h-full rounded-full transition-all duration-100 ${ratio <= 0.35 ? 'bg-[#D62828]' : ratio <= 0.6 ? 'bg-amber-500' : 'bg-[#1D4ED8]'}`;
      }
      if (card) card.classList.toggle('relay-critical-arena', relayState.timeLeftMs <= 4200);

      if (relayState.timeLeftMs <= 0) {
        triggerRelayBoom('Waktu Habis!');
      }
    }, 80);
  }

  function startRelayCanvasLoop() {
    if (relayRaf) { cancelAnimationFrame(relayRaf); relayRaf = null; }
    const loop = (now) => {
      if (activeGame !== 'relay' || !relayState) { relayRaf = null; return; }
      const cv = document.getElementById('relayBombCanvas');
      if (!cv) { relayRaf = null; return; }
      paintRelayBombCanvas(cv, now * 0.001);
      relayRaf = requestAnimationFrame(loop);
    };
    relayRaf = requestAnimationFrame(loop);
  }

  function paintRelayBombCanvas(cv, t) {
    const s = relayState;
    if (!s) return;
    const rect = cv.getBoundingClientRect();
    const W = Math.max(190, Math.round(rect.width || 220));
    const H = Math.max(190, Math.round(rect.height || 220));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    }
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const dark = isDark();
    const persona = getPersona(s.pack);
    const isMature = persona.tier === 'smp' || persona.tier === 'sma';
    const ratio = s.exploded ? 0 : Math.max(0, Math.min(1, s.timeLeftMs / Math.max(1000, s.maxSec * 1000)));
    const critical = s.running && !s.exploded && s.timeLeftMs <= 4200;
    const warn = s.running && !s.exploded && ratio <= 0.55 && !critical;

    const cx = W * 0.5;
    const cy = H * 0.52;
    const shake = critical ? (1 - s.timeLeftMs / 4200) * 4.5 : 0;
    const ox = shake ? (Math.random() - 0.5) * shake * 2 : 0;
    const oy = shake ? (Math.random() - 0.5) * shake * 2 : 0;

    // 1. POST-DETONATION SCORCHED CRATER, FIERY SHOCKWAVE & CHARCOAL EMBER SMOKE (ZERO RAINBOW SLOP!)
    if (s.exploded) {
      const age = Math.min(4, (Date.now() - (s.explodedAt || Date.now())) / 1000);
      // Dark scorched shock backdrop
      const crater = ctx.createRadialGradient(cx, cy, 8, cx, cy, W * 0.46);
      crater.addColorStop(0, 'rgba(234, 88, 12, 0.92)');
      crater.addColorStop(0.38, 'rgba(185, 28, 28, 0.65)');
      crater.addColorStop(0.72, 'rgba(30, 41, 59, 0.45)');
      crater.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = crater;
      ctx.beginPath(); ctx.arc(cx, cy, W * 0.46, 0, Math.PI * 2); ctx.fill();

      // Expanding dual concussive shockwaves
      const waveR = Math.min(W * 0.48, 22 + age * 155);
      if (age < 0.85) {
        const a1 = (1 - age / 0.85) * 0.9;
        ctx.beginPath(); ctx.arc(cx, cy, waveR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(249, 115, 22, ${a1})`; ctx.lineWidth = 7 * (1 - age / 0.85); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy, waveR * 0.78, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(254, 240, 138, ${a1 * 0.8})`; ctx.lineWidth = 3 * (1 - age / 0.85); ctx.stroke();
      }

      // Billowing dark charcoal smoke plumes rising from blast core
      for (let sm = 0; sm < 9; sm++) {
        const p = (t * 0.55 + sm * 0.14) % 1;
        const sx = cx + Math.sin(sm * 1.9 + t * 2.2) * (12 + p * 34);
        const sy = cy + 6 - p * 76;
        ctx.beginPath(); ctx.arc(sx, sy, 10 + p * 18, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(30, 41, 59, ${(1 - p) * 0.55})`; ctx.fill();
      }

      // Flickering molten ember sparks
      for (let i = 0; i < 14; i++) {
        const p = (t * 1.05 + i * 0.27) % 1;
        const px = cx + Math.sin(i * 2.3 + t * 4) * (14 + p * 54);
        const py = cy - p * 86;
        ctx.beginPath(); ctx.arc(px, py, (1 - p) * 4.2, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? `rgba(254, 240, 138, ${1 - p})` : `rgba(249, 115, 22, ${1 - p})`;
        ctx.fill();
      }

      // Crisp Obsidian Detonation Plate
      ctx.fillStyle = '#0B0E14';
      ctx.beginPath(); ctx.roundRect(cx - 58, cy - 17, 116, 34, 10); ctx.fill();
      ctx.strokeStyle = '#F97316'; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#FEF08A';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(isMature ? 'OVERLOAD!' : 'KABOOM!', cx, cy + 0.5);
      return;
    }

    // 2. SMP / SMA: HIGH-TENSION AEROSPACE OVERCLOCK CHRONO REACTOR
    if (isMature) {
      const R = Math.min(W, H) * 0.39;
      const coreCol = critical ? '#EF4444' : warn ? '#F59E0B' : '#2563EB';
      const coreGlow = critical ? 'rgba(239,68,68,' : warn ? 'rgba(245,158,11,' : 'rgba(37,99,235,';
      const beatFreq = critical ? 13 : warn ? 6 : 2.6;
      const beat = 0.5 + 0.5 * Math.sin(t * beatFreq);

      ctx.save();
      ctx.translate(cx + ox, cy + oy);

      // Ambient danger aura
      const aura = ctx.createRadialGradient(0, 0, R * 0.3, 0, 0, R * 1.25);
      aura.addColorStop(0, coreGlow + (critical ? (0.28 + beat * 0.22).toFixed(2) : '0.16') + ')');
      aura.addColorStop(1, coreGlow + '0)');
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(0, 0, R * 1.25, 0, Math.PI * 2); ctx.fill();

      // Dark machined instrument casing
      ctx.beginPath(); ctx.arc(0, 0, R + 8, 0, Math.PI * 2);
      ctx.fillStyle = dark ? '#11141B' : '#131722'; ctx.fill();
      ctx.strokeStyle = critical ? `rgba(239,68,68,${0.55 + beat * 0.45})` : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = critical ? 2.5 : 1.5; ctx.stroke();

      // 48 precision segmented chrono ticks burning away cleanly
      const ticks = 48;
      const lit = Math.ceil(ratio * ticks);
      for (let i = 0; i < ticks; i++) {
        const a = -Math.PI * 0.5 + (i / ticks) * Math.PI * 2;
        const on = i < lit;
        const r1 = R - (i % 4 === 0 ? 11 : 7);
        const r2 = R - 1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.strokeStyle = on ? coreCol : 'rgba(255,255,255,0.12)';
        ctx.lineWidth = i % 4 === 0 ? 2.4 : 1.4;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // Counter-rotating plasma pressure arc
      const spinSpd = critical ? 4.8 : s.running ? 1.8 : 0.6;
      ctx.save();
      ctx.rotate(t * spinSpd);
      ctx.beginPath();
      ctx.arc(0, 0, R - 18, 0, Math.PI * 0.65);
      ctx.strokeStyle = coreCol; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, R - 18, Math.PI, Math.PI * 1.55);
      ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();

      // Critical crackling high-voltage sparks at <=4s!
      if (critical) {
        for (let sp = 0; sp < 6; sp++) {
          const sa = t * 9 + sp * 1.1;
          const sr = R - 4 + Math.sin(t * 25 + sp) * 6;
          ctx.beginPath();
          ctx.arc(Math.cos(sa) * sr, Math.sin(sa) * sr, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = sp % 2 === 0 ? '#FEF08A' : '#FB7185';
          ctx.fill();
        }
      }

      // Crisp Tabular Centisecond Countdown Readout
      const secStr = (s.timeLeftMs / 1000).toFixed(s.running ? 2 : 0);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `800 ${s.running ? 26 : 30}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = critical ? '#FCA5A5' : '#F8FAFC';
      ctx.fillText(s.running ? secStr : `${s.maxSec}s`, 0, -3);

      ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = critical ? '#F87171' : s.running ? '#94A3B8' : '#60A5FA';
      ctx.fillText(critical ? 'KRITIS · MELEDAK!' : s.running ? 'DETIK TERSISA' : 'SIAP AKTIFKAN', 0, 20);
      ctx.restore();
      return;
    }

    // 3. SD / TK: 3D-SHADED ANIMATED BURNING-FUSE BOMB WITH LIVE PHYSICS SPARKS & HEARTBEAT SWELL!
    const beatSpeed = critical ? 14 : s.running ? 5.5 : 2.2;
    const swell = s.running ? 1 + Math.sin(t * beatSpeed) * (critical ? 0.075 : 0.028) : 1;
    const br = Math.min(W, H) * 0.28;

    ctx.save();
    ctx.translate(cx + ox, cy + 12 + oy);
    ctx.scale(swell, swell);

    // Physically burning & shortening fuse!
    const fusePts = [
      { x: 4, y: -br - 4 },
      { x: 16, y: -br - 24 },
      { x: 38, y: -br - 26 },
      { x: 50, y: -br - 10 }
    ];
    const fuseProg = s.running ? Math.max(0.06, ratio) : 1;
    const evalBez = (u) => {
      const m = 1 - u;
      return {
        x: m*m*m*fusePts[0].x + 3*m*m*u*fusePts[1].x + 3*m*u*u*fusePts[2].x + u*u*u*fusePts[3].x,
        y: m*m*m*fusePts[0].y + 3*m*m*u*fusePts[1].y + 3*m*u*u*fusePts[2].y + u*u*u*fusePts[3].y
      };
    };
    ctx.beginPath();
    for (let st = 0; st <= 24; st++) {
      const pt = evalBez((st / 24) * fuseProg);
      if (st === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y);
    }
    ctx.strokeStyle = '#B45309'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
    ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);

    // Live spitting sparks at the burning tip!
    const tip = evalBez(fuseProg);
    if (s.running) {
      for (let i = 0; i < 8; i++) {
        const a = t * 14 + i * (Math.PI / 4);
        const dist = 4 + ((t * 45 + i * 7) % 18);
        ctx.beginPath();
        ctx.arc(tip.x + Math.cos(a) * dist, tip.y + Math.sin(a) * dist, 2.3, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#F97316';
        ctx.fill();
      }
      ctx.beginPath(); ctx.arc(tip.x, tip.y, 7 + Math.sin(t * 24) * 2.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(251,191,36,0.6)'; ctx.fill();
      ctx.beginPath(); ctx.arc(tip.x, tip.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF'; ctx.fill();
    }

    // Metallic bomb cap
    ctx.fillStyle = '#475569';
    ctx.beginPath(); ctx.roundRect(-14, -br - 8, 28, 12, 4); ctx.fill();

    // 3D Spherical Bomb Body (turns fiery crimson as countdown nears 0!)
    const bodyGrad = ctx.createRadialGradient(-br * 0.32, -br * 0.34, 6, 0, 0, br);
    if (critical) {
      bodyGrad.addColorStop(0, '#FB7185'); bodyGrad.addColorStop(0.55, '#DC2626'); bodyGrad.addColorStop(1, '#7F1D1D');
    } else if (warn) {
      bodyGrad.addColorStop(0, '#64748B'); bodyGrad.addColorStop(0.55, '#1E293B'); bodyGrad.addColorStop(1, '#451A03');
    } else {
      bodyGrad.addColorStop(0, '#64748B'); bodyGrad.addColorStop(0.5, '#1E293B'); bodyGrad.addColorStop(1, '#090D16');
    }
    ctx.beginPath(); ctx.arc(0, 0, br, 0, Math.PI * 2);
    ctx.fillStyle = bodyGrad; ctx.fill();
    ctx.strokeStyle = critical ? '#FACC15' : '#0F172A'; ctx.lineWidth = critical ? 3 : 2; ctx.stroke();

    // Specular highlight
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.ellipse(-br * 0.36, -br * 0.32, 8, 14, -0.45, 0, Math.PI * 2); ctx.fill();

    // Molten glowing cracks at <=4s!
    if (critical) {
      ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 2; ctx.beginPath();
      ctx.moveTo(-br * 0.65, -8); ctx.lineTo(-br * 0.35, 2); ctx.lineTo(-br * 0.5, 16);
      ctx.moveTo(br * 0.6, -12); ctx.lineTo(br * 0.36, 4); ctx.lineTo(br * 0.52, 18);
      ctx.stroke();
    }

    // Crisp countdown number on bomb face
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(s.running ? (s.timeLeftMs / 1000).toFixed(1) : `${s.maxSec}s`, 0, 2);
    ctx.restore();
  }

  function triggerRelayBoom(reason) {
    if (!relayState) return;
    if (relayTimer) { clearInterval(relayTimer); relayTimer = null; }
    const s = relayState;
    const losingTeam = SorakClassroom.getActiveTeam();
    s.exploded = true;
    s.explodedAt = Date.now();
    s.timeLeft = 0;
    s.timeLeftMs = 0;
    s.combo[losingTeam] = 0;

    // Dramatic Full-Screen Real Pyrotechnic Detonation + Screen Quake across ALL tiers (ZERO cringe rainbow splatter!)
    const persona = getPersona(s.pack);
    SorakSound.boom();
    if (typeof SorakFX !== 'undefined') {
      SorakFX.explodeScreen({ label: (persona.tier === 'smp' || persona.tier === 'sma') ? 'OVERLOAD!' : 'KABOOM!' });
    }

    const teamIds = SorakSquad.getActiveTeamIds();
    const nextTeam = teamIds[(teamIds.indexOf(losingTeam) + 1) % teamIds.length];
    SorakClassroom.addTeamScore(nextTeam, 15);
    const q = s.questions[s.qIdx % s.questions.length];
    s.lastBanner = `Kaboom! ${reason} Kunci: ${q.opts[q.ans]}. ${SorakSquad.TEAM_META[nextTeam].name} curi +15 Poin!`;
    drawRelay();
    startRelayCanvasLoop();
  }

  function answerRelay(idx) {
    if (!relayState || !relayState.running || relayState.exploded) return;
    const s = relayState;
    const q = s.questions[s.qIdx % s.questions.length];
    const activeTeam = SorakClassroom.getActiveTeam();

    if (idx === q.ans) {
      s.combo[activeTeam] = Math.min(3, (s.combo[activeTeam] || 0) + 1);
      const mult = s.combo[activeTeam];
      const pts = 10 * mult;
      SorakClassroom.addTeamScore(activeTeam, pts);
      SorakSound.bell();
      if (mult >= 2) SorakClassroom.confettiBurst();

      s.lastBanner = `Estafet Lolos! ${SorakSquad.TEAM_META[activeTeam].name} +${pts} Poin${mult > 1 ? ` (Combo ×${mult}!)` : ''}`;
      s.qIdx++;
      s.timeLeft = s.maxSec;
      s.timeLeftMs = s.maxSec * 1000;
      s.lastTickSec = s.maxSec;
      SorakClassroom.advanceActiveTeam();
      s.spotlight = pickRandomFromTeam(SorakClassroom.getActiveTeam());
      drawRelay();
      startRelayCanvasLoop();
    } else {
      triggerRelayBoom('Jawaban Kurang Tepat!');
    }
  }

  function nextRelayAfterBoom() {
    if (!relayState) return;
    relayState.qIdx++;
    SorakClassroom.advanceActiveTeam();
    startRelayRound();
  }

  function drawRelay() {
    if (!activeStage || !relayState) return;
    const s = relayState;
    const tk = isTK(s.pack);
    const persona = getPersona(s.pack);
    const activeTeam = SorakClassroom.getActiveTeam();
    const tm = SorakSquad.TEAM_META[activeTeam];
    const streak = s.combo[activeTeam] || 0;
    const q = s.questions[s.qIdx % s.questions.length];
    const pct = Math.round((s.timeLeftMs / Math.max(1000, s.maxSec * 1000)) * 100);
    const timerPresets = [
      { sec: 8,  lbl: '8 Detik',  tag: 'Kilat ⚡' },
      { sec: 12, lbl: '12 Detik', tag: 'Standar' },
      { sec: 15, lbl: '15 Detik', tag: 'HOTS' },
      { sec: 20, lbl: '20 Detik', tag: 'Hitungan' },
      { sec: 30, lbl: '30 Detik', tag: 'Santai' }
    ];

    activeStage.innerHTML = `
      <div class="anim-in">
        ${SorakClassroom.renderScoreBar()}

        <div id="relayArenaCard" class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch rounded-3xl transition-all ${s.running && !s.exploded && s.timeLeftMs <= 4200 ? 'relay-critical-arena' : ''}">
          <!-- Left 4 Cols: Live 60fps HiDPI Chrono Reactor / Burning-Fuse Bomb -->
          <div class="lg:col-span-4 module-card p-5 text-center flex flex-col justify-between">
            <div>
              <div class="flex items-center justify-between mb-2">
                <span class="px-2.5 py-0.5 rounded-full bg-[#FFF1F2] text-[#D62828] border border-[#FECDD3] text-[11px] font-extrabold">${persona.relayTitle}</span>
                ${streak >= 1 ? `<span class="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-900 text-[11px] font-extrabold">Combo ×${Math.min(3, streak + 1)}</span>` : `<span class="text-[11px] font-bold text-slate-400">Timer ${s.maxSec}d</span>`}
              </div>

              <div class="w-[216px] h-[216px] mx-auto my-1 flex items-center justify-center">
                <canvas id="relayBombCanvas" width="216" height="216" class="w-[216px] h-[216px] block"></canvas>
              </div>

              <div class="w-full h-2.5 rounded-full live-bar-track overflow-hidden my-3">
                <div id="relayTimerBar" class="h-full rounded-full transition-all duration-100 ${s.timeLeft <= 4 || s.exploded ? 'bg-[#D62828]' : 'bg-[#1D4ED8]'}" style="width:${s.exploded ? 0 : pct}%"></div>
              </div>
            </div>

            <div class="space-y-2.5">
              <div class="p-3 rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] flex items-center gap-2.5 text-left">
                ${s.spotlight ? SorakSquad.renderAvatarHTML(s.spotlight, 'w-10 h-10') : ''}
                <div class="min-w-0">
                  <div class="text-[10px] font-extrabold ${tm.text}">Pegang Estafet: ${tm.name}</div>
                  <div class="text-sm font-extrabold text-slate-900 truncate">${s.spotlight ? `${s.spotlight.name} (#${s.spotlight.jersey})` : tm.name}</div>
                </div>
              </div>

              ${!s.running ? `
                <button type="button" onclick="SorakGames.startRelayRound()" class="btn-tactile w-full py-3 rounded-xl bg-[#D62828] hover:bg-[#A61B1B] text-white font-extrabold text-sm cursor-pointer">
                  🔥 Mulai Arena (${s.maxSec} Detik) →
                </button>
              ` : s.exploded ? `
                <button type="button" onclick="SorakGames.openRelaySetup()" class="w-full py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E7E1D6] text-xs font-extrabold text-slate-600 hover:text-slate-900 cursor-pointer">
                  ⚙ Atur Ulang Waktu Timer
                </button>
              ` : `
                <div class="px-3 py-2 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] text-[11px] font-extrabold text-[#D62828]">
                  ⚡ Waktu Terus Berjalan — Jawab Sebelum Meledak!
                </div>
              `}
            </div>
          </div>

          <!-- Right 8 Cols: Pre-Game Timer Settings Lobby OR Rapid Live Question Stage -->
          <div class="lg:col-span-8 module-card p-5 sm:p-6 flex flex-col justify-between">
            <div>
              ${s.lastBanner ? `
                <div class="mb-4 p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
                  s.exploded ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#A61B1B]' : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                }">
                  <div class="text-xs sm:text-sm font-extrabold flex-1 min-w-[200px]">${esc(s.lastBanner)}</div>
                  ${s.exploded ? `
                    <button type="button" onclick="SorakGames.nextRelayAfterBoom()" class="btn-tactile ml-auto shrink-0 px-5 py-2.5 rounded-xl bg-[#131722] text-white text-xs font-extrabold cursor-pointer">
                      Ronde Berikutnya →
                    </button>
                  ` : ''}
                </div>
              ` : ''}

              ${!s.running ? `
                <div class="py-3 space-y-5">
                  <div>
                    <span class="inline-block px-2.5 py-0.5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-[10.5px] font-extrabold mb-2">Pengaturan Arena Sebelum Mulai</span>
                    <h3 class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">Atur Durasi Timer ${persona.relayTitle}</h3>
                    <p class="text-xs sm:text-sm text-slate-500 mt-1">
                      Begitu dimulai, timer berjalan tanpa jeda — tim wajib menjawab tepat sebelum waktu habis atau reaktor meledak dan poin dicuri lawan!
                    </p>
                  </div>

                  <!-- 5 One-Tap Duration Presets -->
                  <div>
                    <div class="text-[11px] font-extrabold text-slate-600 mb-2">1. Pilih Kecepatan Timer per Soal:</div>
                    <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      ${timerPresets.map(p => `
                        <button type="button" onclick="SorakGames.setRelayTimerSec(${p.sec})" class="p-3 rounded-2xl border text-center cursor-pointer transition ${
                          s.maxSec === p.sec
                            ? 'bg-[#131722] text-white border-[#131722] shadow-md'
                            : 'bg-[#FAF7F2] border-[#E7E1D6] text-slate-800 hover:border-[#1D4ED8]'
                        }">
                          <div class="font-display text-base font-extrabold leading-tight">${p.lbl}</div>
                          <div class="text-[10px] font-bold opacity-75 mt-0.5">${p.tag}</div>
                        </button>
                      `).join('')}
                    </div>
                  </div>

                  <!-- Fine-Tune Custom Stepper (5-60 Detik) -->
                  <div class="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#E7E1D6] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div class="text-xs font-extrabold text-slate-800">2. Sesuaikan Manual (5–60 Detik)</div>
                      <div class="text-[10.5px] text-slate-500">Cocok untuk soal hitungan HOTS atau kuis kilat.</div>
                    </div>
                    <div class="flex items-center gap-2">
                      <button type="button" onclick="SorakGames.setRelayTimerSec(${s.maxSec - 2})" class="w-9 h-9 rounded-xl bg-white border border-[#E7E1D6] hover:border-[#D62828] font-display text-base font-extrabold text-slate-800 cursor-pointer">−2</button>
                      <span class="min-w-[78px] text-center font-display text-lg font-extrabold text-[#1D4ED8] tabular-nums">${s.maxSec} dtk</span>
                      <button type="button" onclick="SorakGames.setRelayTimerSec(${s.maxSec + 2})" class="w-9 h-9 rounded-xl bg-white border border-[#E7E1D6] hover:border-[#1D4ED8] font-display text-base font-extrabold text-slate-800 cursor-pointer">+2</button>
                    </div>
                  </div>

                  <button type="button" onclick="SorakGames.startRelayRound()" class="btn-tactile w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-[#D62828] hover:bg-[#A61B1B] text-white font-extrabold text-sm cursor-pointer">
                    🔥 Aktifkan Detonator &amp; Mulai (${s.maxSec} Detik) →
                  </button>
                </div>
              ` : `
                <div class="flex items-center justify-between gap-2 mb-3">
                  <span class="px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[11px] font-extrabold">Soal ${(s.qIdx % s.questions.length) + 1}/${s.questions.length}</span>
                  <span class="text-xs font-extrabold ${tm.text}">Jawab Cepat: ${tm.name}</span>
                </div>
                <h3 class="font-playful ${tk ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'} font-bold text-[#131722] leading-snug mb-5 whitespace-pre-line">${esc(q.q)}</h3>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  ${q.opts.map((opt, idx) => `
                    <button type="button" ${s.exploded ? 'disabled' : ''} onclick="SorakGames.answerRelay(${idx})" class="btn-tactile text-left px-4 py-4 rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] hover:border-[#D62828] font-bold text-sm sm:text-base text-slate-800 cursor-pointer ${s.exploded ? 'opacity-50' : ''}">
                      <b class="mr-2 ${tm.text}">${['A', 'B', 'C', 'D'][idx]}.</b>${esc(opt)}
                    </button>
                  `).join('')}
                </div>
              `}
            </div>
            ${SorakClassroom.renderViralBadge()}
          </div>
        </div>
      </div>
    `;
  }

  /* ============================================================================
   * GAME 6: BALAP ROKET ANTARKELAS (60FPS STARFIELD SPACE RACE + ASTRONAUT PHOTO + HYPER-WARP COMBO!)
   * ============================================================================ */
  let rocketState = null;

  function mountRocket(container, pack) {
    cleanup();
    activeGame = 'rocket';
    activeStage = container;
    SorakClassroom.ensureValidActiveTeam();
    const teamIds = SorakSquad.getActiveTeamIds();
    const pos = {}, vis = {}, streaks = {}, boostUntil = {}, wobbleUntil = {};
    teamIds.forEach(t => { pos[t] = 0; vis[t] = 0; streaks[t] = 0; boostUntil[t] = 0; wobbleUntil[t] = 0; });
    const playable = [...SorakClassroom.getPlayable(pack)];
    rocketState = {
      pack,
      questions: playable,
      qIdx: 0,
      teamIds,
      pos,
      vis,
      streaks,
      boostUntil,
      wobbleUntil,
      answered: false,
      pickedOpt: -1,
      winner: null,
      banner: 'Jawab benar untuk menyalakan Turbo Roket! Combo 2× aktifkan Hyper-Warp Pelangi!',
      bannerTone: 'neutral',
      particles: [],
      stars: Array.from({ length: 58 }, (_, i) => ({
        x: (i * 97) % 1000,
        y: (i * 53) % 260,
        r: 0.9 + (i % 3) * 0.75,
        spd: 0.4 + (i % 4) * 0.45
      })),
      logged: false
    };
    drawRocket();
  }

  function startRocketLoop() {
    if (rocketRaf) { cancelAnimationFrame(rocketRaf); rocketRaf = null; }
    const loop = (now) => {
      if (activeGame !== 'rocket' || !rocketState) { rocketRaf = null; return; }
      const cv = document.getElementById('rocketRaceCanvas');
      if (!cv) { rocketRaf = null; return; }
      paintRocketCanvas(cv, now * 0.001);
      rocketRaf = requestAnimationFrame(loop);
    };
    rocketRaf = requestAnimationFrame(loop);
  }

  function paintRocketCanvas(cv, t) {
    const s = rocketState;
    if (!s) return;
    const rect = cv.getBoundingClientRect();
    const W = Math.max(320, rect.width || 720);
    const H = Math.max(210, rect.height || 235);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Deep Luminous Nebula Space Background!
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#070B1A');
    bg.addColorStop(0.55, '#0F1733');
    bg.addColorStop(1, '#1A1138');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // Subtle glowing nebula clouds
    const neb1 = ctx.createRadialGradient(W * 0.25, H * 0.3, 10, W * 0.25, H * 0.3, 150);
    neb1.addColorStop(0, 'rgba(99, 102, 241, 0.22)'); neb1.addColorStop(1, 'rgba(99, 102, 241, 0)');
    ctx.fillStyle = neb1; ctx.fillRect(0, 0, W, H);
    const neb2 = ctx.createRadialGradient(W * 0.85, H * 0.5, 10, W * 0.85, H * 0.5, 160);
    neb2.addColorStop(0, 'rgba(251, 191, 36, 0.20)'); neb2.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = neb2; ctx.fillRect(0, 0, W, H);

    // 2. Scrolling Parallax Starfield!
    s.stars.forEach(st => {
      st.x -= st.spd * 1.4;
      if (st.x < -4) st.x = W + 4;
      const sy = (st.y / 260) * H;
      ctx.fillStyle = st.r > 2 ? 'rgba(253, 224, 71, 0.85)' : 'rgba(248, 250, 252, 0.72)';
      ctx.beginPath(); ctx.arc((st.x / 1000) * W, sy, st.r, 0, Math.PI * 2); ctx.fill();
    });

    // 3. Finish Line & Golden Star Planet (100% Target!)
    const startX = 68;
    const finishX = W - 64;
    ctx.save();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(finishX, 16); ctx.lineTo(finishX, H - 16); ctx.stroke();
    ctx.setLineDash([]);
    // Ringed Golden Finish Planet
    const pY = H * 0.5;
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath(); ctx.arc(finishX + 22, pY, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath(); ctx.arc(finishX + 17, pY - 6, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(finishX + 22, pY, 34, 9, -0.35, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('FINISH ★', finishX, 12);
    ctx.restore();

    // 4. Draw Each Team's Lane & Roaring Rocket with Captain Portrait inside Astronaut Window!
    const laneH = (H - 36) / s.teamIds.length;
    const teamCols = {
      red: { body: '#F43F5E', dark: '#9F1239', glow: 'rgba(244,63,94,0.45)', label: 'Merah' },
      blue: { body: '#3B82F6', dark: '#1E3A8A', glow: 'rgba(59,130,246,0.45)', label: 'Biru' },
      gray: { body: '#94A3B8', dark: '#334155', glow: 'rgba(148,163,184,0.45)', label: 'Abu' }
    };

    s.teamIds.forEach((tid, idx) => {
      const ly = 24 + laneH * idx + laneH * 0.5;
      const pal = teamCols[tid] || teamCols.red;
      const isTurn = !s.winner && SorakClassroom.getActiveTeam() === tid;

      // Subtle track lane rail
      ctx.strokeStyle = isTurn ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = isTurn ? 2 : 1;
      ctx.beginPath(); ctx.moveTo(startX - 24, ly); ctx.lineTo(finishX, ly); ctx.stroke();

      // Smooth spring interpolation toward target progress (0..100)
      s.vis[tid] += (s.pos[tid] - s.vis[tid]) * 0.14;
      const rx = startX + (Math.min(100, s.vis[tid]) / 100) * (finishX - startX - 18);
      const isBoosting = t < (s.boostUntil[tid] || 0);
      const isWobble = t < (s.wobbleUntil[tid] || 0);
      const isHyper = (s.streaks[tid] || 0) >= 2;
      const hoverY = ly + Math.sin(t * 5.2 + idx * 1.9) * 3.2 + (isWobble ? Math.sin(t * 42) * 5 : 0);

      // Emit exhaust sparks when boosting or hyper-warping!
      if (isBoosting || isHyper) {
        s.particles.push({
          x: rx - 28, y: hoverY + (Math.random() - 0.5) * 10,
          vx: -(2.8 + Math.random() * 4.5), vy: (Math.random() - 0.5) * 1.6,
          r: 2.2 + Math.random() * 3.2,
          col: isHyper ? ['#FB7185', '#FDE047', '#38BDF8', '#34D399'][Math.floor(Math.random() * 4)] : '#FBBF24',
          life: 1
        });
      }

      ctx.save();
      ctx.translate(rx, hoverY);
      if (isWobble) ctx.rotate(Math.sin(t * 36) * 0.2);

      // Hyper-Warp Rainbow Plasma Stream OR Standard Thruster Flame!
      const flameLen = (isBoosting ? 36 : isHyper ? 28 : 16) + Math.sin(t * 32 + idx) * 6;
      if (isHyper) {
        const rb = ctx.createLinearGradient(-22 - flameLen, 0, -18, 0);
        rb.addColorStop(0, 'rgba(56,189,248,0)'); rb.addColorStop(0.4, '#38BDF8'); rb.addColorStop(0.7, '#FDE047'); rb.addColorStop(1, '#FB7185');
        ctx.fillStyle = rb;
        ctx.beginPath(); ctx.moveTo(-20, -9); ctx.lineTo(-22 - flameLen, 0); ctx.lineTo(-20, 9); ctx.closePath(); ctx.fill();
      } else {
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath(); ctx.moveTo(-20, -7.5); ctx.lineTo(-20 - flameLen, 0); ctx.lineTo(-20, 7.5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath(); ctx.moveTo(-20, -4); ctx.lineTo(-20 - flameLen * 0.6, 0); ctx.lineTo(-20, 4); ctx.closePath(); ctx.fill();
      }

      // Rocket Fins (Top & Bottom)
      ctx.fillStyle = pal.dark;
      ctx.beginPath(); ctx.moveTo(-18, -11); ctx.lineTo(-27, -21); ctx.lineTo(-6, -12); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-18, 11); ctx.lineTo(-27, 21); ctx.lineTo(-6, 12); ctx.closePath(); ctx.fill();

      // Sleek Horizontal Rocket Fuselage
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = pal.body; ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(30, 0);
      ctx.quadraticCurveTo(16, -15, -20, -13);
      ctx.lineTo(-22, 13);
      ctx.quadraticCurveTo(16, 15, 30, 0);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // Colored Nose Cone + Stripe
      ctx.fillStyle = pal.body;
      ctx.beginPath(); ctx.moveTo(30, 0); ctx.quadraticCurveTo(21, -9.5, 13, -11.5); ctx.lineTo(13, 11.5); ctx.quadraticCurveTo(21, 9.5, 30, 0); ctx.closePath(); ctx.fill();
      ctx.fillRect(-19, -12, 6, 24);

      // Round Astronaut Cockpit Porthole — Featuring Team Captain's Uploaded Cartoon Photo!
      const members = SorakSquad.getTeam(tid);
      const cap = members.find(m => m.captain) || members[0];
      const img = cap && cap.avatar ? (portraitCache[cap.avatar] || (() => { const im = new Image(); im.src = cap.avatar; portraitCache[cap.avatar] = im; return im; })()) : null;

      ctx.save();
      ctx.beginPath(); ctx.arc(-1, 0, 10, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = '#0F172A'; ctx.fillRect(-12, -12, 24, 24);
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, -10.5, -10.5, 21, 21);
      } else {
        // Cute chibi astronaut helmet face fallback
        ctx.fillStyle = '#F7C9A6'; ctx.beginPath(); ctx.arc(-1, 1, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#131722'; ctx.beginPath(); ctx.arc(-3.5, 0, 1.3, 0, Math.PI * 2); ctx.arc(1.5, 0, 1.3, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#131722'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(-1, 2, 2.2, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(-1, 0, 10, 0, Math.PI * 2); ctx.stroke();

      // Label Pill Below Rocket (Team + Progress %)
      ctx.fillStyle = isTurn ? '#FDE047' : '#CBD5E1';
      ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`${pal.label} · ${Math.round(s.pos[tid])}%${isHyper ? ' ⚡' : ''}`, 0, 26);

      ctx.restore();
    });

    // 5. Render Exhaust & Warp Particles
    s.particles = s.particles.filter(p => {
      p.x += p.vx; p.y += p.vy; p.life -= 0.045;
      if (p.life > 0) {
        ctx.save(); ctx.globalAlpha = p.life; ctx.fillStyle = p.col;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        return true;
      }
      return false;
    });
  }

  function answerRocket(optIdx) {
    if (!rocketState || rocketState.answered || rocketState.winner) return;
    const s = rocketState;
    const q = s.questions[s.qIdx % s.questions.length];
    const activeTeam = SorakClassroom.getActiveTeam();
    const tm = SorakSquad.TEAM_META[activeTeam];
    s.answered = true;
    s.pickedOpt = optIdx;

    if (optIdx === q.ans) {
      s.streaks[activeTeam] = (s.streaks[activeTeam] || 0) + 1;
      const isWarp = s.streaks[activeTeam] >= 2;
      const stepDist = isWarp ? 30 : 20;
      const pts = isWarp ? 25 : 15;
      s.pos[activeTeam] = Math.min(100, s.pos[activeTeam] + stepDist);
      const nowSec = performance.now() * 0.001;
      s.boostUntil[activeTeam] = nowSec + 1.1;
      SorakClassroom.addTeamScore(activeTeam, pts);
      if (isWarp) {
        SorakSound.hyperWarp();
        s.banner = `⚡ HYPER-WARP ${s.streaks[activeTeam]}×! Roket ${tm.name} melesat +${stepDist}% (+${pts} poin)!`;
      } else {
        SorakSound.rocketBoost();
        s.banner = `🚀 TURBO BOOST! Roket ${tm.name} meluncur +${stepDist}% (+${pts} poin)!`;
      }
      s.bannerTone = 'good';
      if (s.pos[activeTeam] >= 100) {
        s.winner = activeTeam;
        SorakSound.fanfare();
        SorakClassroom.confettiBurst();
        if (!s.logged) {
          s.logged = true;
          SorakClassroom.logMatchResult({ mode: 'Balap Roket', topik: s.pack.topik, summary: `${tm.name} Tiba di Planet Bintang`, winner: tm.name });
        }
      }
    } else {
      s.streaks[activeTeam] = 0;
      s.wobbleUntil[activeTeam] = performance.now() * 0.001 + 0.85;
      SorakSound.asteroidBonk();
      s.banner = `☄️ Bonk! Roket ${tm.name} menyerempet asteroid kecil — giliran pindah ke tim berikutnya!`;
      s.bannerTone = 'bad';
    }
    drawRocket();
  }

  function nextRocketQuestion() {
    if (!rocketState) return;
    SorakSound.tap();
    rocketState.qIdx++;
    rocketState.answered = false;
    rocketState.pickedOpt = -1;
    SorakClassroom.advanceActiveTeam();
    drawRocket();
  }

  function restartRocket() {
    if (!rocketState) return;
    SorakSound.tap();
    mountRocket(activeStage, rocketState.pack);
  }

  function drawRocket() {
    const s = rocketState;
    if (!s || !activeStage) return;
    const tk = isTK(s.pack);
    const activeTeam = SorakClassroom.getActiveTeam();
    const tm = SorakSquad.TEAM_META[activeTeam];
    const q = s.questions[s.qIdx % s.questions.length];

    activeStage.innerHTML = `
      <div class="space-y-4 anim-in">
        ${SorakClassroom.renderScoreBar()}

        <!-- 60fps Space Race Track Canvas -->
        <div class="module-card p-4 sm:p-5 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="inline-block px-2.5 py-0.5 rounded-full bg-[#EEF2FF] border border-[#C7D2FE] text-[#4F46E5] text-[11px] font-extrabold mb-1">
                🚀 Balap Roket Antarkelas · Target 100% Planet Bintang
              </span>
              <h3 class="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                ${s.winner ? `Juara Luar Angkasa: ${SorakSquad.TEAM_META[s.winner].name}! ★` : `Giliran Meluncur: ${tm.name}`}
              </h3>
            </div>
            <button type="button" onclick="SorakGames.restartRocket()" class="px-3.5 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#E7E1D6] text-xs font-extrabold text-slate-700 cursor-pointer">
              Ulang Balapan
            </button>
          </div>

          <div class="rounded-2xl overflow-hidden border-2 border-[#312E81] shadow-inner">
            <canvas id="rocketRaceCanvas" class="w-full h-[215px] sm:h-[240px] block"></canvas>
          </div>

          <div class="px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-extrabold ${
            s.bannerTone === 'good'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : s.bannerTone === 'bad'
                ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#A61B1B]'
                : 'bg-[#EEF2FF] border-[#C7D2FE] text-[#3730A3]'
          }">${esc(s.banner)}</div>
        </div>

        <!-- Question Panel -->
        <div class="module-card p-5 sm:p-6">
          ${s.winner ? `
            <div class="flex flex-wrap items-center justify-between gap-4 py-3 text-left">
              <div>
                <div class="text-xs font-extrabold text-[#4F46E5] mb-1">🏆 Juara Luar Angkasa</div>
                <h3 class="font-display text-2xl font-extrabold text-slate-900">${SorakSquad.TEAM_META[s.winner].name} Mendarat Pertama di Planet Bintang!</h3>
                <p class="text-xs sm:text-sm text-slate-500 mt-0.5">Selamat! Siap meluncurkan balapan ronde baru?</p>
              </div>
              <button type="button" onclick="SorakGames.restartRocket()" class="btn-tactile ml-auto shrink-0 px-5 py-3 rounded-xl bg-[#131722] text-white font-extrabold text-xs sm:text-sm cursor-pointer">
                Ronde Berikutnya →
              </button>
            </div>
          ` : `
            <div class="flex items-center justify-between gap-2 mb-3">
              <span class="px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[11px] font-extrabold">Soal ${(s.qIdx % s.questions.length) + 1}/${s.questions.length}</span>
              <span class="text-xs font-extrabold ${tm.text}">Pilot Aktif: ${tm.name} ${(s.streaks[activeTeam] || 0) >= 1 ? `· Streak ${s.streaks[activeTeam]}× 🔥` : ''}</span>
            </div>
            <h3 class="font-playful ${tk ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'} font-bold text-[#131722] leading-snug mb-5">${esc(q.q)}</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              ${q.opts.map((opt, idx) => {
                let cls = 'bg-[#FFFDF9] border-[#E7E1D6] hover:border-[#4F46E5] text-slate-800';
                if (s.answered) {
                  if (idx === q.ans) cls = 'bg-emerald-50 border-emerald-500 text-emerald-950';
                  else if (idx === s.pickedOpt) cls = 'bg-[#FFF1F2] border-[#D62828] text-[#A61B1B]';
                  else cls = 'bg-slate-50 border-slate-200 text-slate-400';
                }
                return `
                  <button type="button" ${s.answered ? 'disabled' : ''} onclick="SorakGames.answerRocket(${idx})" class="btn-tactile text-left px-4 py-4 rounded-2xl border font-bold text-sm sm:text-base cursor-pointer ${cls}">
                    <b class="mr-2 ${tm.text}">${['A', 'B', 'C', 'D'][idx]}.</b>${esc(opt)}
                  </button>
                `;
              }).join('')}
            </div>
            ${s.answered ? `
              <div class="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E7E1D6]">
                <div class="text-xs font-semibold text-slate-600 flex-1 min-w-[200px]">${esc(q.hint || '')}</div>
                <button type="button" onclick="SorakGames.nextRocketQuestion()" class="btn-tactile ml-auto shrink-0 px-5 py-2.5 rounded-xl bg-[#131722] text-white text-xs font-extrabold cursor-pointer">
                  Ronde Berikutnya →
                </button>
              </div>
            ` : ''}
          `}
          ${SorakClassroom.renderViralBadge()}
        </div>
      </div>
    `;
    startRocketLoop();
  }

  /* ============================================================================
   * GAME 9: BUZZER AIRCONSOLE (FREE HOOK — REAL-TIME MILLISECOND BUZZER RACE!)
   * Inspired by AirConsole: 1 main screen, instant giant buzzers + Keyboard A/L/Space!
   * ============================================================================ */
  let buzzerState = null;

  function mountBuzzer(container, pack) {
    cleanup();
    activeGame = 'buzzer';
    activeStage = container;
    SorakClassroom.ensureValidActiveTeam();
    const playable = [...SorakClassroom.getPlayable(pack)].sort(() => Math.random() - 0.5);
    buzzerState = {
      pack,
      questions: playable,
      qIdx: 0,
      openedAt: performance.now(),
      buzzedTeam: null,
      reactMs: 0,
      lockedOut: {},
      resolved: false,
      lastPicked: -1,
      banner: '',
      bannerTone: 'neutral',
      logged: false
    };
    buzzerKeyHandler = (ev) => {
      if (activeGame !== 'buzzer' || !buzzerState || buzzerState.buzzedTeam || buzzerState.resolved) return;
      if (ev.target && /INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) return;
      const teamIds = SorakSquad.getActiveTeamIds();
      const k = (ev.key || '').toLowerCase();
      if (k === 'a' && teamIds.includes('red')) { ev.preventDefault(); pressBuzzer('red'); }
      else if (k === 'l' && teamIds.includes('blue')) { ev.preventDefault(); pressBuzzer('blue'); }
      else if (ev.code === 'Space' && teamIds.includes('gray')) { ev.preventDefault(); pressBuzzer('gray'); }
    };
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('keydown', buzzerKeyHandler);
    }
    drawBuzzer();
  }

  function pressBuzzer(teamId) {
    if (!buzzerState || buzzerState.buzzedTeam || buzzerState.resolved || buzzerState.lockedOut[teamId]) return;
    buzzerState.buzzedTeam = teamId;
    buzzerState.reactMs = Math.max(80, Math.round(performance.now() - buzzerState.openedAt));
    SorakClassroom.setActiveTeamValue(teamId);
    SorakSound.bell();
    drawBuzzer();
  }

  function answerBuzzer(optIdx) {
    if (!buzzerState || !buzzerState.buzzedTeam || buzzerState.resolved) return;
    const s = buzzerState;
    const q = s.questions[s.qIdx];
    const teamId = s.buzzedTeam;
    const tm = SorakSquad.TEAM_META[teamId];
    s.lastPicked = optIdx;

    if (optIdx === q.ans) {
      s.resolved = true;
      const speedBonus = s.reactMs < 3500 ? 10 : 0;
      const pts = 25 + speedBonus;
      SorakClassroom.addTeamScore(teamId, pts);
      SorakSound.win();
      SorakClassroom.confettiBurst();
      s.bannerTone = 'good';
      s.banner = `${tm.name} Rebut Panggung dalam ${(s.reactMs / 1000).toFixed(2)} dtk! +${pts} Poin${speedBonus ? ' (Termasuk Bonus Kilat +10)' : ''}. ${q.hint || ''}`;
    } else {
      s.lockedOut[teamId] = true;
      s.buzzedTeam = null;
      s.openedAt = performance.now();
      SorakSound.wrong();
      const teamIds = SorakSquad.getActiveTeamIds();
      const remaining = teamIds.filter(id => !s.lockedOut[id]);
      if (!remaining.length) {
        s.resolved = true;
        s.bannerTone = 'bad';
        s.banner = `Semua tim terkunci! Kunci jawaban: ${['A', 'B', 'C', 'D'][q.ans]}. ${q.opts[q.ans]}. ${q.hint || ''}`;
      } else {
        s.bannerTone = 'steal';
        s.banner = `${tm.name} kurang tepat & dikunci! Kesempatan Rebut Poin terbuka — tekan buzzer sekarang!`;
      }
    }
    drawBuzzer();
  }

  function nextBuzzerQuestion() {
    if (!buzzerState) return;
    SorakSound.tap();
    buzzerState.qIdx++;
    buzzerState.openedAt = performance.now();
    buzzerState.buzzedTeam = null;
    buzzerState.reactMs = 0;
    buzzerState.lockedOut = {};
    buzzerState.resolved = false;
    buzzerState.lastPicked = -1;
    buzzerState.banner = '';
    buzzerState.bannerTone = 'neutral';
    drawBuzzer();
  }

  function drawBuzzer() {
    if (!activeStage || !buzzerState) return;
    const s = buzzerState;
    const teamIds = SorakSquad.getActiveTeamIds();

    if (s.qIdx >= s.questions.length) {
      if (!s.logged) {
        s.logged = true;
        const sc = SorakClassroom.getScores();
        const sorted = [...teamIds].sort((a, b) => sc[b] - sc[a]);
        SorakClassroom.logMatchResult({ mode: 'Buzzer AirConsole', topik: s.pack.topik, summary: `${s.questions.length} Ronde Buzzer`, winner: SorakSquad.TEAM_META[sorted[0]].name });
      }
      SorakSound.win(); SorakClassroom.confettiBurst();
      activeStage.innerHTML = `
        <div class="anim-in">
          ${SorakClassroom.renderScoreBar()}
          <div class="module-card max-w-xl mx-auto p-6 sm:p-8 text-center">
            <div class="inline-block px-3 py-1 rounded-full bg-amber-400 text-slate-900 text-xs font-extrabold mb-2">Arena Buzzer Selesai</div>
            <h3 class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">Ronde Rebutan Tuntas!</h3>
            <p class="text-sm text-slate-600 mb-5">Seluruh ${s.questions.length} soal rebutan berhasil dimainkan bersama kelas.</p>
            <button type="button" onclick="SorakGames.mountBuzzer(document.getElementById('classroomStage'), SorakApp.activePack)" class="btn-tactile px-6 py-3 rounded-xl bg-[#D62828] text-white font-extrabold text-sm cursor-pointer">Main Ulang Arena Buzzer →</button>
          </div>
        </div>
      `;
      return;
    }

    const q = s.questions[s.qIdx];
    const persona = getPersona(s.pack);
    const keyHint = { red: 'Tombol A', blue: 'Tombol L', gray: 'Spasi' };
    const buzzerBg = {
      red: 'bg-[#D62828] hover:bg-[#A61B1B] border-[#991B1B] text-white',
      blue: 'bg-[#1D4ED8] hover:bg-[#1E3A8A] border-[#1E3A8A] text-white',
      gray: 'bg-[#334155] hover:bg-[#1E293B] border-[#0F172A] text-white'
    };

    activeStage.innerHTML = `
      <div class="anim-in">
        ${SorakClassroom.renderScoreBar()}
        <div class="module-card p-5 sm:p-7 space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-3 py-1 rounded-full bg-[#131722] text-white text-xs font-extrabold">
                ⚡ Buzzer AirConsole · Soal ${s.qIdx + 1}/${s.questions.length}
              </span>
              <span class="px-2.5 py-1 rounded-full bg-[#FAF7F2] border border-[#E7E1D6] text-slate-600 text-[10.5px] font-bold">
                ${persona.studioLabel}
              </span>
            </div>
            <span class="text-xs font-bold text-slate-500">Klik tombol buzzer atau tekan keyboard [A] / [L] / [Spasi]</span>
          </div>

          <div class="p-5 sm:p-6 rounded-2xl bg-[#FAF7F2] border border-[#E7E1D6]">
            <h3 class="font-display text-lg sm:text-2xl font-extrabold text-slate-900 leading-snug whitespace-pre-line">${esc(q.q)}</h3>
          </div>

          ${!s.buzzedTeam && !s.resolved ? `
            <div>
              <div class="text-center text-xs font-extrabold text-[#D62828] mb-3">Siapa Tercepat? Tekan Buzzer Sekarang!</div>
              <div class="grid grid-cols-1 sm:grid-cols-${teamIds.length} gap-3">
                ${teamIds.map(tid => {
                  const locked = Boolean(s.lockedOut[tid]);
                  const tm = SorakSquad.TEAM_META[tid];
                  return `
                    <button type="button" ${locked ? 'disabled' : ''} onclick="SorakGames.pressBuzzer('${tid}')"
                      class="btn-tactile py-6 sm:py-8 px-4 rounded-3xl border-b-4 text-center transition cursor-pointer ${
                        locked ? 'bg-slate-200 border-slate-300 text-slate-400 opacity-55 cursor-not-allowed' : buzzerBg[tid]
                      }">
                      <div class="font-display text-xl sm:text-2xl font-extrabold">${locked ? 'Terkunci' : tm.name}</div>
                      <div class="text-xs font-bold opacity-85 mt-1">${locked ? 'Sudah gagal di soal ini' : `Tekan Buzzer · ${keyHint[tid]}`}</div>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          ` : `
            ${s.buzzedTeam ? `
              <div class="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-[#FEF3C7] border border-[#FDE68A]">
                <span class="text-xs sm:text-sm font-extrabold text-[#92400E]">
                  ⚡ ${SorakSquad.TEAM_META[s.buzzedTeam].name} Tercepat (${(s.reactMs / 1000).toFixed(2)} detik!) — Pilih jawaban sekarang:
                </span>
                <span class="text-[11px] font-extrabold text-[#B45309]">Benar +35 · Salah = Rebut!</span>
              </div>
            ` : ''}
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              ${q.opts.map((opt, oi) => {
                let cls = 'bg-white border-[#E7E1D6] hover:border-[#1D4ED8] text-slate-900';
                if (s.resolved && oi === q.ans) cls = 'bg-emerald-50 border-2 border-emerald-500 text-emerald-950 font-extrabold';
                return `
                  <button type="button" ${s.resolved ? 'disabled' : ''} onclick="SorakGames.answerBuzzer(${oi})"
                    class="btn-tactile text-left px-4 py-3.5 rounded-2xl border font-bold text-sm sm:text-base cursor-pointer transition ${cls}">
                    <b class="mr-2 text-[#1D4ED8]">${['A', 'B', 'C', 'D'][oi]}.</b>${esc(opt)}
                  </button>
                `;
              }).join('')}
            </div>
          `}

          ${s.banner ? `
            <div class="p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
              s.bannerTone === 'good' ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : s.bannerTone === 'steal' ? 'bg-[#FEF3C7] border-[#FDE68A] text-[#92400E]'
                : 'bg-[#FFF1F2] border-[#FECDD3] text-[#A61B1B]'
            }">
              <div class="text-xs sm:text-sm font-bold leading-relaxed">${esc(s.banner)}</div>
              ${s.resolved ? `
                <button type="button" onclick="SorakGames.nextBuzzerQuestion()" class="btn-tactile shrink-0 px-5 py-2.5 rounded-xl bg-[#131722] text-white text-xs font-extrabold cursor-pointer">
                  Ronde Berikutnya →
                </button>
              ` : ''}
            </div>
          ` : ''}

          ${SorakClassroom.renderViralBadge()}
        </div>
      </div>
    `;
  }

  /* ============================================================================
   * GAME 10: REBUT MAHKOTA (RABBIDS PARTY OF LEGENDS INSPIRED — COLLAPSING PLATFORMS!)
   * Every team picks their safe platform A/B/C/D -> 3 wrong platforms COLLAPSE,
   * survivors on the safe platform STEAL THE GOLDEN CROWN (2x Combo)!
   * ============================================================================ */
  let crownState = null;

  function mountCrown(container, pack) {
    cleanup();
    activeGame = 'crown';
    activeStage = container;
    SorakClassroom.ensureValidActiveTeam();
    const playable = [...SorakClassroom.getPlayable(pack)].sort(() => Math.random() - 0.5);
    crownState = {
      pack,
      questions: playable,
      qIdx: 0,
      picks: {},
      crownHolder: null,
      revealed: false,
      banner: '',
      logged: false
    };
    drawCrown();
  }

  function pickCrownPlatform(teamId, optIdx) {
    if (!crownState || crownState.revealed) return;
    SorakSound.tap();
    crownState.picks[teamId] = optIdx;
    drawCrown();
  }

  function revealCrownPlatforms() {
    if (!crownState || crownState.revealed) return;
    const s = crownState;
    const q = s.questions[s.qIdx];
    const teamIds = SorakSquad.getActiveTeamIds();
    s.revealed = true;

    const survivors = teamIds.filter(tid => s.picks[tid] === q.ans);
    if (survivors.length) {
      SorakSound.win();
      SorakClassroom.confettiBurst();
      const parts = [];
      survivors.forEach(tid => {
        const hadCrown = s.crownHolder === tid;
        const pts = hadCrown ? 35 : 20;
        SorakClassroom.addTeamScore(tid, pts);
        parts.push(`${SorakSquad.TEAM_META[tid].name} +${pts}${hadCrown ? ' (Pertahankan Mahkota ♛!)' : ''}`);
      });
      s.crownHolder = survivors[0];
      s.banner = `Platform ${['A', 'B', 'C', 'D'][q.ans]} Aman! 3 pijakan lain runtuh! ${parts.join(' · ')}. ${q.hint || ''}`;
    } else {
      SorakSound.wrong();
      s.crownHolder = null;
      s.banner = `Semua tim jatuh dari pijakan! Platform aman adalah ${['A', 'B', 'C', 'D'][q.ans]} (${q.opts[q.ans]}). ${q.hint || ''}`;
    }
    drawCrown();
  }

  function nextCrownRound() {
    if (!crownState) return;
    SorakSound.tap();
    crownState.qIdx++;
    crownState.picks = {};
    crownState.revealed = false;
    crownState.banner = '';
    drawCrown();
  }

  function drawCrown() {
    if (!activeStage || !crownState) return;
    const s = crownState;
    const teamIds = SorakSquad.getActiveTeamIds();

    if (s.qIdx >= s.questions.length) {
      if (!s.logged) {
        s.logged = true;
        const sc = SorakClassroom.getScores();
        const sorted = [...teamIds].sort((a, b) => sc[b] - sc[a]);
        SorakClassroom.logMatchResult({ mode: 'Rebut Mahkota', topik: s.pack.topik, summary: `${s.questions.length} Ronde Pijakan`, winner: SorakSquad.TEAM_META[sorted[0]].name });
      }
      SorakSound.win(); SorakClassroom.confettiBurst();
      activeStage.innerHTML = `
        <div class="anim-in">
          ${SorakClassroom.renderScoreBar()}
          <div class="module-card max-w-xl mx-auto p-6 sm:p-8 text-center">
            <div class="inline-block px-3 py-1 rounded-full bg-amber-400 text-slate-900 text-xs font-extrabold mb-2">♛ Mahkota Arena Selesai</div>
            <h3 class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">Raja Pijakan Kelas Terpilih!</h3>
            <p class="text-sm text-slate-600 mb-5">${s.questions.length} ronde bertahan di pijakan telah tuntas.</p>
            <button type="button" onclick="SorakGames.mountCrown(document.getElementById('classroomStage'), SorakApp.activePack)" class="btn-tactile px-6 py-3 rounded-xl bg-[#D62828] text-white font-extrabold text-sm cursor-pointer">Main Ulang Rebut Mahkota →</button>
          </div>
        </div>
      `;
      return;
    }

    const q = s.questions[s.qIdx];
    const allPicked = teamIds.every(tid => typeof s.picks[tid] === 'number');
    const platStyles = [
      { border: 'border-[#FECDD3]', badge: 'bg-[#D62828] text-white' },
      { border: 'border-[#BFDBFE]', badge: 'bg-[#1D4ED8] text-white' },
      { border: 'border-[#FDE68A]', badge: 'bg-[#D97706] text-white' },
      { border: 'border-emerald-200', badge: 'bg-emerald-600 text-white' }
    ];

    activeStage.innerHTML = `
      <div class="anim-in">
        ${SorakClassroom.renderScoreBar()}
        <div class="module-card p-5 sm:p-7 space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="px-3 py-1 rounded-full bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] text-xs font-extrabold">
              ♛ Rebut Mahkota · Ronde ${s.qIdx + 1}/${s.questions.length}
            </span>
            <span class="text-xs font-extrabold ${s.crownHolder ? SorakSquad.TEAM_META[s.crownHolder].text : 'text-slate-500'}">
              ${s.crownHolder ? `Pemegang Mahkota Saat Ini: ♛ ${SorakSquad.TEAM_META[s.crownHolder].name} (Bonus ×2)` : 'Mahkota Bebas — Rebut di Ronde Ini!'}
            </span>
          </div>

          <div class="p-5 rounded-2xl bg-[#FAF7F2] border border-[#E7E1D6]">
            <h3 class="font-display text-lg sm:text-2xl font-extrabold text-slate-900 leading-snug whitespace-pre-line">${esc(q.q)}</h3>
            <p class="text-xs font-semibold text-slate-500 mt-1.5">Setiap tim pilih pijakan A / B / C / D lalu klik <b>Uji Pijakan Arena</b> — 3 pijakan salah akan runtuh!</p>
          </div>

          <!-- 4 Arena Platforms (Collapses when wrong, shines Gold when Safe!) -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            ${q.opts.map((opt, oi) => {
              const isSafe = s.revealed && oi === q.ans;
              const isFall = s.revealed && oi !== q.ans;
              const standing = teamIds.filter(tid => s.picks[tid] === oi);
              const ps = platStyles[oi];
              return `
                <div class="rounded-2xl border-2 p-3.5 transition-all duration-500 flex flex-col justify-between min-h-[156px] ${
                  isSafe ? 'bg-emerald-50 border-emerald-500 ring-2 ring-amber-300 -translate-y-1 shadow-lg'
                    : isFall ? 'bg-slate-100 border-dashed border-slate-300 opacity-40 translate-y-3 scale-95'
                    : `bg-white ${ps.border}`
                }">
                  <div>
                    <div class="flex items-center justify-between gap-1.5 mb-2">
                      <span class="w-7 h-7 rounded-lg ${isSafe ? 'bg-emerald-600 text-white' : ps.badge} font-display text-xs font-extrabold flex items-center justify-center">${['A', 'B', 'C', 'D'][oi]}</span>
                      ${isSafe ? '<span class="px-2 py-0.5 rounded-full bg-amber-400 text-slate-900 text-[10px] font-extrabold">♛ Aman!</span>' : ''}
                      ${isFall ? '<span class="text-[10px] font-extrabold text-rose-500">Runtuh!</span>' : ''}
                    </div>
                    <div class="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug mb-3">${esc(opt)}</div>
                  </div>
                  <div class="flex flex-wrap gap-1 pt-2 border-t border-[#E7E1D6]">
                    ${standing.length ? standing.map(tid => {
                      const tm = SorakSquad.TEAM_META[tid];
                      return `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold text-white" style="background:${tm.hex}">${s.crownHolder === tid ? '♛ ' : ''}${tm.short}</span>`;
                    }).join('') : `<span class="text-[10px] font-semibold text-slate-400">Belum ada tim</span>`}
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <!-- Team Platform Picker Controls -->
          ${!s.revealed ? `
            <div class="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E7E1D6] space-y-2.5">
              <div class="text-[11px] font-extrabold text-slate-600">Pilih Pijakan Masing-Masing Tim:</div>
              <div class="grid grid-cols-1 sm:grid-cols-${teamIds.length} gap-2.5">
                ${teamIds.map(tid => {
                  const tm = SorakSquad.TEAM_META[tid];
                  return `
                    <div class="p-2.5 rounded-xl bg-white border border-[#E7E1D6] flex items-center justify-between gap-2">
                      <span class="text-xs font-extrabold ${tm.text} truncate">${tm.name}</span>
                      <div class="flex gap-1">
                        ${[0, 1, 2, 3].map(oi => `
                          <button type="button" onclick="SorakGames.pickCrownPlatform('${tid}', ${oi})"
                            class="w-7 h-7 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                              s.picks[tid] === oi ? 'bg-[#131722] text-white scale-105' : 'bg-[#FAF7F2] border border-[#E7E1D6] text-slate-600 hover:border-[#1D4ED8]'
                            }">${['A', 'B', 'C', 'D'][oi]}</button>
                        `).join('')}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
              <div class="pt-1 text-right">
                <button type="button" onclick="SorakGames.revealCrownPlatforms()" ${allPicked ? '' : 'disabled'}
                  class="btn-tactile px-6 py-3 rounded-xl font-extrabold text-xs sm:text-sm cursor-pointer ${
                    allPicked ? 'bg-[#D62828] hover:bg-[#A61B1B] text-white' : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }">
                  ${allPicked ? '♛ Uji Pijakan Arena Sekarang!' : 'Pilih Pijakan Semua Tim Dulu...'}
                </button>
              </div>
            </div>
          ` : `
            <div class="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 flex flex-wrap items-center justify-between gap-3">
              <div class="text-xs sm:text-sm font-bold text-emerald-950 leading-relaxed flex-1 min-w-[200px]">${esc(s.banner)}</div>
              <button type="button" onclick="SorakGames.nextCrownRound()" class="btn-tactile ml-auto shrink-0 px-5 py-2.5 rounded-xl bg-[#131722] text-white text-xs font-extrabold cursor-pointer">
                Ronde Berikutnya →
              </button>
            </div>
          `}

          ${SorakClassroom.renderViralBadge()}
        </div>
      </div>
    `;
  }

  function onTeamChanged() {
    if (!activeGame) return;
    if (activeGame === 'tug' && tugState) {
      const tid = SorakClassroom.getActiveTeam();
      if (tid === tugState.leftTeam || tid === tugState.rightTeam) {
        tugState.turnTeam = tid;
        tugState.spotlight = pickRandomFromTeam(tid);
      }
      drawTug();
    } else if (activeGame === 'match') drawMatch();
    else if (activeGame === 'balloon') drawBalloons();
    else if (activeGame === 'snakes') drawSnakes();
    else if (activeGame === 'rocket') drawRocket();
    else if (activeGame === 'buzzer') drawBuzzer();
    else if (activeGame === 'crown') drawCrown();
    else if (activeGame === 'relay' && relayState) {
      relayState.spotlight = pickRandomFromTeam(SorakClassroom.getActiveTeam());
      drawRelay();
    }
  }

  return {
    cleanup, onTeamChanged,
    mountTug, setTugMatchup, swapTugSides, answerTug, nextTugQuestion, restartTug,
    mountMatch, flipMatchCard, restartMatch,
    mountBalloons, toggleBalloonTraps, popBalloon, nextBalloon, restartBalloons,
    mountSnakes, answerSnakes, rollSnakesDice, restartSnakes,
    mountRelay, setRelayTimerSec, openRelaySetup, startRelayRound, toggleRelayPause, answerRelay, nextRelayAfterBoom,
    mountRocket, answerRocket, nextRocketQuestion, restartRocket,
    mountBuzzer, pressBuzzer, answerBuzzer, nextBuzzerQuestion,
    mountCrown, pickCrownPlatform, revealCrownPlatforms, nextCrownRound
  };
})();
