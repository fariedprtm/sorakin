/* SorakIN. — Dual-Mechanism Classroom Engine (2/3 Teams: Merah, Biru, Abu-Abu + Editable Invite + Match History) */
window.SorakClassroom = (() => {
  const LIVE_ROOM_KEY = 'sorakin_live_room_v4';
  const LIVE_SCORES_KEY = 'sorakin_live_scores_v4';
  const LIVE_PLAYERS_KEY = 'sorakin_live_players_v5';
  const LIVE_BUZZER_KEY = 'sorakin_live_buzzer_v1';
  const MATCH_HISTORY_KEY = 'sorakin_match_history_v4';

  let scores = { red: 0, blue: 0, gray: 0 };
  let activeTeam = 'red';
  let liveRoomCode = String(Math.floor(100000 + Math.random() * 899999));
  let antiCheatShuffle = true;
  let wheelFilter = 'all'; // 'all' | 'red' | 'blue' | 'gray'
  let customInviteDraft = '';
  let lastInvitePackId = '';
  let liveDashTab = 'leaderboard'; // 'leaderboard' | 'questions'
  let hpGameMode = 'classic'; // 'classic' | 'tug' | 'buzzer' | 'crown' | 'rocket'
  let liveTop5Only = false;
  let liveDemoTimer = null;
  let simPlayerId = '';
  let simTeam = 'red';
  let simBuzzed = false;
  let simBuzzStart = 0;
  let simLastReactMs = 0;
  let simWrong = 0;
  let simStreak = 0;
  let simPoints = 0;
  let simQResults = [];
  let simStandaloneFlag = false;
  let simBuzzerResult = null;

  /* ==================== CLOUDFLARE DURABLE OBJECTS REAL-TIME WEBSOCKET TRANSPORT ==================== */
  let roomWs = null;
  let roomWsCode = '';
  let roomWsRole = '';
  let roomWsStatus = 'idle'; // 'idle' | 'connecting' | 'live' | 'offline'
  let roomWsReconnectTimer = null;
  let roomWsPingTimer = null;
  let roomWsRetryCount = 0;
  let roomWsQueue = [];
  let roomOnlineCounts = { total: 0, teachers: 0, students: 0 };

  function canUseCloudRealtime() {
    return typeof window !== 'undefined'
      && typeof WebSocket !== 'undefined'
      && window.location
      && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  }

  function cleanCodeParam(raw) {
    return String(raw || '').replace(/[^0-9A-Za-z-]/g, '').slice(0, 16);
  }

  function buildRoomApiUrl(code) {
    return `${window.location.origin}/api/room/${cleanCodeParam(code)}`;
  }

  function buildRoomWsUrl(code, role) {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/api/room/${cleanCodeParam(code)}?role=${role === 'teacher' ? 'teacher' : 'student'}`;
  }

  function sendRoomWs(msg) {
    if (!canUseCloudRealtime()) return false;
    try {
      const payload = JSON.stringify(msg);
      if (roomWs && roomWs.readyState === WebSocket.OPEN) {
        roomWs.send(payload);
        return true;
      }
      roomWsQueue.push(payload);
      if (roomWsQueue.length > 30) roomWsQueue.shift();
      return false;
    } catch {
      return false;
    }
  }

  function disconnectRoomSocket() {
    if (roomWsReconnectTimer) { clearTimeout(roomWsReconnectTimer); roomWsReconnectTimer = null; }
    if (roomWsPingTimer) { clearInterval(roomWsPingTimer); roomWsPingTimer = null; }
    if (roomWs) {
      const old = roomWs;
      roomWs = null;
      try { old.onclose = null; old.onerror = null; old.onmessage = null; old.close(); } catch {}
    }
    roomWsCode = '';
    roomWsRole = '';
    roomWsStatus = 'idle';
    roomWsQueue = [];
  }

  function refreshActiveClassroomUI() {
    if (simOpen) {
      const target = simStandaloneFlag
        ? document.getElementById('standaloneStudentStage')
        : document.getElementById('classroomStage');
      if (target) drawStudentSim(target, simStandaloneFlag);
    } else if (typeof SorakApp !== 'undefined' && SorakApp.tab === 'kelas' && SorakApp.kelasMechanism === 'hp') {
      const stage = document.getElementById('classroomStage');
      if (stage) drawStudentLink(stage);
    }
  }

  function applyRemoteRoomMessage(msg) {
    if (!msg || typeof msg.type !== 'string') return;
    if (msg.online) roomOnlineCounts = msg.online;

    if (msg.type === 'PONG' || msg.type === 'ONLINE_COUNT') {
      if (!simOpen && typeof SorakApp !== 'undefined' && SorakApp.tab === 'kelas' && SorakApp.kelasMechanism === 'hp') {
        const badge = document.getElementById('liveCloudBadgeText');
        if (badge) {
          const lp = loadLivePlayers();
          badge.textContent = `Cloud Real-Time · ${roomOnlineCounts.students || 0} HP Online · ${lp.length} Murid`;
        }
      }
      return;
    }

    if (msg.type === 'ROOM_FULL') {
      if (typeof showToast === 'function') showToast(msg.message || 'Kapasitas room sudah penuh.');
      return;
    }

    if (msg.type === 'ROOM_SNAPSHOT') {
      if (Array.isArray(msg.players)) saveLivePlayers(msg.players);
      if (Array.isArray(msg.records) && msg.records.length) saveRecords(msg.records);
      if (msg.buzzer) {
        try { localStorage.setItem(LIVE_BUZZER_KEY, JSON.stringify(msg.buzzer)); } catch {}
      }
      if (msg.room && simStandaloneFlag) {
        linkPack = msg.room;
        if (msg.room.hpMode) setHpGameMode(msg.room.hpMode);
      }
      refreshActiveClassroomUI();
      return;
    }

    if (msg.type === 'PLAYERS_SYNC') {
      if (Array.isArray(msg.players)) saveLivePlayers(msg.players);
      if (msg.buzzer) {
        try { localStorage.setItem(LIVE_BUZZER_KEY, JSON.stringify(msg.buzzer)); } catch {}
      }
      refreshActiveClassroomUI();
      return;
    }

    if (msg.type === 'NEW_SCORE') {
      if (Array.isArray(msg.records) && msg.records.length) saveRecords(msg.records);
      else if (msg.record) {
        const cur = loadRecords().filter(r => r.id !== msg.record.id);
        cur.unshift(msg.record);
        saveRecords(cur);
      }
      if (msg.record) onExternalScore(msg.record);
      return;
    }

    if (msg.type === 'BUZZER_STATE' || msg.type === 'BUZZER_OPEN' || msg.type === 'BUZZER_LOCKED') {
      if (msg.session) {
        try { localStorage.setItem(LIVE_BUZZER_KEY, JSON.stringify(msg.session)); } catch {}
      }
      if (msg.type === 'BUZZER_LOCKED' && !simOpen) {
        if (SorakSound.buzzerLock) SorakSound.buzzerLock(); else SorakSound.bell();
        if (msg.session && msg.session.winner && typeof showToast === 'function') {
          const w = msg.session.winner;
          const tm = (SorakSquad.TEAM_META[w.team] || SorakSquad.TEAM_META.red).name;
          showToast(`⚡ Sinyal tercepat: ${w.name} (${tm}) — ${(w.reactMs / 1000).toFixed(2)} dtk!`);
        }
      }
      refreshActiveClassroomUI();
      return;
    }

    if (msg.type === 'BUZZER_ANSWER_REQ' && !simOpen) {
      judgeBuzzerOperator(false, Number(msg.optIdx));
      return;
    }

    if (msg.type === 'ROOM_RESET') {
      try { localStorage.setItem(LIVE_PLAYERS_KEY, '[]'); } catch {}
      if (msg.buzzer) {
        try { localStorage.setItem(LIVE_BUZZER_KEY, JSON.stringify(msg.buzzer)); } catch {}
      }
      refreshActiveClassroomUI();
    }
  }

  function connectRoomSocket(code, role = 'teacher') {
    if (!canUseCloudRealtime()) {
      roomWsStatus = 'offline';
      return;
    }
    const clean = cleanCodeParam(code || liveRoomCode);
    if (!clean) return;
    if (roomWs && roomWsCode === clean && roomWsRole === role && (roomWs.readyState === WebSocket.OPEN || roomWs.readyState === WebSocket.CONNECTING)) {
      return;
    }
    disconnectRoomSocket();
    roomWsCode = clean;
    roomWsRole = role;
    roomWsStatus = 'connecting';

    try {
      const ws = new WebSocket(buildRoomWsUrl(clean, role));
      roomWs = ws;

      ws.onopen = () => {
        roomWsStatus = 'live';
        roomWsRetryCount = 0;
        while (roomWsQueue.length > 0 && ws.readyState === WebSocket.OPEN) {
          ws.send(roomWsQueue.shift());
        }
        if (role === 'teacher' && linkPack) {
          const ent = SorakBilling.getEntitlements ? SorakBilling.getEntitlements() : { maxLivePlayers: 10 };
          sendRoomWs({
            type: 'PUBLISH_ROOM',
            room: {
              code: clean,
              hpMode: hpGameMode,
              topik: linkPack.topik,
              jenjang: linkPack.jenjang,
              mapel: linkPack.mapel,
              shuffle: antiCheatShuffle,
              isPro: SorakBilling.isPro(),
              maxPlayers: ent.maxLivePlayers || 10,
              questions: getPlayable(linkPack)
            },
            buzzer: loadBuzzerSession()
          });
        }
        if (roomWsPingTimer) clearInterval(roomWsPingTimer);
        roomWsPingTimer = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'PING' }));
        }, 25000);
        refreshActiveClassroomUI();
      };

      ws.onmessage = (ev) => {
        try {
          const parsed = JSON.parse(ev.data);
          applyRemoteRoomMessage(parsed);
        } catch {}
      };

      ws.onclose = () => {
        if (roomWs !== ws) return;
        roomWs = null;
        if (roomWsPingTimer) { clearInterval(roomWsPingTimer); roomWsPingTimer = null; }
        roomWsStatus = 'offline';
        const delay = Math.min(12000, 1000 * Math.pow(1.6, Math.min(roomWsRetryCount++, 5)));
        roomWsReconnectTimer = setTimeout(() => {
          if (roomWsCode === clean) connectRoomSocket(clean, role);
        }, delay);
      };

      ws.onerror = () => {
        roomWsStatus = 'offline';
      };
    } catch {
      roomWsStatus = 'offline';
    }
  }

  async function fetchRemoteRoom(code) {
    const clean = cleanCodeParam(code);
    if (!clean || !canUseCloudRealtime() || typeof window.fetch !== 'function') return null;
    try {
      const res = await window.fetch(buildRoomApiUrl(clean), { cache: 'no-store' });
      if (!res.ok) return null;
      const data = await res.json();
      if (data && data.exists && data.room) {
        if (Array.isArray(data.players)) saveLivePlayers(data.players);
        if (Array.isArray(data.records) && data.records.length) saveRecords(data.records);
        if (data.buzzer) {
          try { localStorage.setItem(LIVE_BUZZER_KEY, JSON.stringify(data.buzzer)); } catch {}
        }
        if (data.online) roomOnlineCounts = data.online;
        return data.room;
      }
      return null;
    } catch {
      return null;
    }
  }

  function defaultBuzzerSession() {
    return {
      roomCode: liveRoomCode,
      qIdx: 0,
      status: 'ready', // 'ready' | 'open' | 'locked' | 'resolved'
      openedAt: 0,
      winner: null,
      lockedOutTeams: [],
      signals: [],
      connected: [],
      verdict: '',
      verdictTone: 'neutral',
      showKey: false,
      updatedAt: Date.now()
    };
  }

  function loadBuzzerSession() {
    try {
      const raw = localStorage.getItem(LIVE_BUZZER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return { ...defaultBuzzerSession(), ...parsed };
      }
    } catch {}
    return defaultBuzzerSession();
  }

  function saveBuzzerSession(session, broadcastType = 'BUZZER_STATE') {
    const next = { ...session, roomCode: liveRoomCode, updatedAt: Date.now() };
    try { localStorage.setItem(LIVE_BUZZER_KEY, JSON.stringify(next)); } catch {}
    if (liveChannel) liveChannel.postMessage({ type: broadcastType, session: next });
    sendRoomWs({ type: broadcastType, session: next });
    return next;
  }

  function registerBuzzerPhone({ id, name, team }) {
    const st = loadBuzzerSession();
    const list = (st.connected || []).filter(c => c.id !== id);
    list.push({ id, name, team: team || 'red', onlineAt: Date.now() });
    st.connected = list;
    return saveBuzzerSession(st, 'BUZZER_STATE');
  }

  function openBuzzerRoundOperator() {
    if (!linkPack) return;
    SorakSound.bell();
    const st = loadBuzzerSession();
    st.status = 'open';
    st.openedAt = Date.now();
    st.winner = null;
    st.signals = [];
    st.verdict = '';
    st.verdictTone = 'neutral';
    saveBuzzerSession(st, 'BUZZER_OPEN');
    const stage = document.getElementById('classroomStage');
    if (stage) drawStudentLink(stage);
  }

  function toggleBuzzerOperatorKey() {
    SorakSound.tap();
    const st = loadBuzzerSession();
    st.showKey = !st.showKey;
    saveBuzzerSession(st, 'BUZZER_STATE');
    const stage = document.getElementById('classroomStage');
    if (stage) drawStudentLink(stage);
  }

  function receiveLiveBuzzerPress({ id, name, team, reactMs }) {
    const st = loadBuzzerSession();
    if (st.status !== 'open') return { accepted: false, session: st };
    const cleanTeam = ['red', 'blue', 'gray'].includes(team) ? team : 'red';
    if ((st.lockedOutTeams || []).includes(cleanTeam)) return { accepted: false, lockedOut: true, session: st };

    const computedMs = Math.max(90, Number(reactMs) || (st.openedAt ? Math.round(Date.now() - st.openedAt) : 450));
    const sig = { id: id || ('bz-' + Date.now()), name: name || 'Murid', team: cleanTeam, reactMs: computedMs, at: Date.now() };
    st.signals = [...(st.signals || []), sig].sort((a, b) => a.reactMs - b.reactMs);
    if (!st.connected.some(c => c.id === sig.id)) {
      st.connected = [...(st.connected || []), { id: sig.id, name: sig.name, team: cleanTeam, onlineAt: Date.now() }];
    }
    if (!st.winner) {
      st.winner = sig;
      st.status = 'locked';
      if (typeof SorakSound !== 'undefined' && SorakSound.buzzerLock) SorakSound.buzzerLock();
      else SorakSound.bell();
    }
    saveBuzzerSession(st, 'BUZZER_LOCKED');

    // Sync into live players table too so reaction speed shows in leaderboard!
    const existing = loadLivePlayers().find(p => p.id === sig.id);
    pushLivePlayerProgress({
      id: sig.id,
      name: sig.name,
      color: cleanTeam === 'red' ? '#D62828' : cleanTeam === 'blue' ? '#1D4ED8' : '#475569',
      team: cleanTeam,
      correct: existing ? existing.correct : 0,
      wrong: existing ? existing.wrong : 0,
      total: (linkPack && getPlayable(linkPack).length) || 10,
      streak: existing ? existing.streak : 0,
      points: existing ? existing.points : 0,
      lastReactMs: computedMs,
      lastPick: 0,
      qResults: existing ? existing.qResults : [],
      done: false
    });

    if (!simOpen) {
      const stage = document.getElementById('classroomStage');
      if (stage) drawStudentLink(stage);
      const tName = (SorakSquad.TEAM_META[cleanTeam] || SorakSquad.TEAM_META.red).name;
      showToast(`⚡ Sinyal tercepat: ${sig.name} (${tName}) — ${(computedMs / 1000).toFixed(2)} dtk!`);
    }
    return { accepted: true, session: st };
  }

  function simulateTeamBuzzerSignal() {
    const st = loadBuzzerSession();
    if (st.status !== 'open') openBuzzerRoundOperator();
    const locked = loadBuzzerSession().lockedOutTeams || [];
    const activeTeams = SorakSquad.getActiveTeamIds().filter(t => !locked.includes(t));
    if (!activeTeams.length) return;
    const pickedTeam = activeTeams[Math.floor(Math.random() * activeTeams.length)];
    const teamMembers = SorakSquad.getTeam(pickedTeam);
    const member = teamMembers.length ? teamMembers[Math.floor(Math.random() * teamMembers.length)] : null;
    const fallbackNames = { red: 'Alya Nadhira', blue: 'Raka Pratama', gray: 'Dimas Aditya' };
    const winnerName = member ? member.name : fallbackNames[pickedTeam];
    const reactMs = Math.round(340 + Math.random() * 880);
    // Also add a realistic runner-up signal 140-360ms behind!
    const otherTeams = activeTeams.filter(t => t !== pickedTeam);
    const res = receiveLiveBuzzerPress({ id: 'sim-bz-' + pickedTeam + '-' + winnerName, name: winnerName, team: pickedTeam, reactMs });
    if (res.accepted && otherTeams.length) {
      const rt = otherTeams[0];
      const rm = SorakSquad.getTeam(rt)[0];
      const sNow = loadBuzzerSession();
      sNow.signals.push({ id: 'sim-bz-' + rt, name: rm ? rm.name : fallbackNames[rt], team: rt, reactMs: reactMs + Math.round(140 + Math.random() * 240), at: Date.now() });
      saveBuzzerSession(sNow, 'BUZZER_STATE');
      const stage = document.getElementById('classroomStage');
      if (stage && !simOpen) drawStudentLink(stage);
    }
  }

  function judgeBuzzerOperator(isCorrect, pickedOptIdx = -1) {
    if (!linkPack) return;
    const st = loadBuzzerSession();
    if (st.status !== 'locked' || !st.winner) return;
    const playable = getPlayable(linkPack);
    const q = playable[st.qIdx % Math.max(1, playable.length)];
    const w = st.winner;
    const tm = SorakSquad.TEAM_META[w.team] || SorakSquad.TEAM_META.red;
    const actualOk = pickedOptIdx >= 0 ? (pickedOptIdx === q.ans) : Boolean(isCorrect);

    if (actualOk) {
      const speedBonus = w.reactMs < 2500 ? 10 : 0;
      const teamPts = 25 + speedBonus;
      addTeamScore(w.team, teamPts);
      // Credit student live points & accuracy!
      const curP = loadLivePlayers().find(p => p.id === w.id);
      const nextOk = (curP ? curP.correct : 0) + 1;
      const nextStreak = (curP ? curP.streak : 0) + 1;
      const nextPts = (curP ? curP.points : 0) + 1000 + Math.max(100, Math.round(600 - w.reactMs * 0.2));
      pushLivePlayerProgress({
        id: w.id, name: w.name, color: tm.hex, team: w.team,
        correct: nextOk, wrong: curP ? curP.wrong : 0, total: playable.length,
        streak: nextStreak, points: nextPts, lastReactMs: w.reactMs,
        lastPick: q.ans, qResults: [...((curP && curP.qResults) || []), 1], done: false
      });
      st.status = 'resolved';
      st.verdictTone = 'good';
      st.verdict = `${w.name} (${tm.name}) menjawab BENAR dalam ${(w.reactMs / 1000).toFixed(2)} dtk! +${teamPts} Poin. ${q.hint || ''}`;
      SorakSound.win();
      confettiBurst();
    } else {
      st.lockedOutTeams = Array.from(new Set([...(st.lockedOutTeams || []), w.team]));
      const activeTeams = SorakSquad.getActiveTeamIds();
      const remaining = activeTeams.filter(t => !st.lockedOutTeams.includes(t));
      SorakSound.wrong();
      if (!remaining.length) {
        st.status = 'resolved';
        st.verdictTone = 'bad';
        st.verdict = `Semua tim terkunci! Kunci jawaban: ${['A', 'B', 'C', 'D'][q.ans]}. ${q.opts[q.ans]}. ${q.hint || ''}`;
      } else {
        st.winner = null;
        st.status = 'open';
        st.openedAt = Date.now();
        st.signals = [];
        st.verdictTone = 'steal';
        st.verdict = `${w.name} (${tm.name}) kurang tepat & tim dikunci! Sinyal Rebut Poin terbuka kembali untuk tim lain!`;
      }
    }
    saveBuzzerSession(st, 'BUZZER_STATE');
    const stage = document.getElementById('classroomStage');
    if (stage && !simOpen) drawStudentLink(stage);
  }

  function nextBuzzerRoundOperator() {
    if (!linkPack) return;
    SorakSound.tap();
    const playable = getPlayable(linkPack);
    const st = loadBuzzerSession();
    st.qIdx = (st.qIdx + 1) % Math.max(1, playable.length);
    st.status = 'ready';
    st.openedAt = 0;
    st.winner = null;
    st.lockedOutTeams = [];
    st.signals = [];
    st.verdict = '';
    st.verdictTone = 'neutral';
    st.showKey = false;
    saveBuzzerSession(st, 'BUZZER_STATE');
    const stage = document.getElementById('classroomStage');
    if (stage && !simOpen) drawStudentLink(stage);
  }

  function formatRoomCode(code) {
    const clean = String(code || liveRoomCode).replace(/\s+/g, '');
    return clean.length === 6 ? `${clean.slice(0, 3)} ${clean.slice(3)}` : clean;
  }

  function getLiveRoomCode() { return liveRoomCode; }
  function getFormattedRoomCode() { return formatRoomCode(liveRoomCode); }
  function setHpGameMode(mode) {
    hpGameMode = ['classic', 'tug', 'buzzer', 'crown', 'rocket'].includes(mode) ? mode : 'classic';
  }

  function loadLivePlayers() {
    try {
      const raw = localStorage.getItem(LIVE_PLAYERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          // Backfill team evenly (Merah / Biru) for any legacy cached players lacking .team!
          parsed.forEach((p, idx) => {
            if (p.team !== 'red' && p.team !== 'blue') p.team = idx % 2 === 0 ? 'red' : 'blue';
          });
          return parsed;
        }
      }
    } catch {}
    return [];
  }

  function saveLivePlayers(list) {
    const prevOrder = {};
    list.forEach((p, idx) => { prevOrder[p.id] = p.rank || (idx + 1); });
    list.sort((a, b) => (b.points - a.points) || (b.correct - a.correct));
    list.forEach((p, idx) => {
      const newRank = idx + 1;
      p.climbed = prevOrder[p.id] && newRank < prevOrder[p.id];
      p.rank = newRank;
    });
    try { localStorage.setItem(LIVE_PLAYERS_KEY, JSON.stringify(list)); } catch {}
    return list;
  }

  function pushLivePlayerProgress(update) {
    const list = loadLivePlayers();
    const idx = list.findIndex(p => p.id === update.id);
    if (idx >= 0) list[idx] = { ...list[idx], ...update, updatedAt: Date.now() };
    else list.push({ ...update, updatedAt: Date.now() });
    const sorted = saveLivePlayers(list);
    if (liveChannel) liveChannel.postMessage({ type: 'LIVE_TICK', player: update });
    sendRoomWs({ type: 'PLAYER_PROGRESS', player: update });
    return sorted;
  }

  function stopLiveDemoSim() {
    if (liveDemoTimer) { clearInterval(liveDemoTimer); liveDemoTimer = null; }
  }

  function removeLivePlayer(playerId) {
    SorakSound.tap();
    const next = loadLivePlayers().filter(p => p.id !== playerId);
    saveLivePlayers(next);
    sendRoomWs({ type: 'REMOVE_PLAYER', playerId });
    const stage = document.getElementById('classroomStage');
    if (stage) drawStudentLink(stage);
  }

  function resetLiveRoomBoard() {
    stopLiveDemoSim();
    SorakSound.tap();
    try { localStorage.setItem(LIVE_PLAYERS_KEY, '[]'); } catch {}
    saveBuzzerSession(defaultBuzzerSession(), 'BUZZER_STATE');
    sendRoomWs({ type: 'RESET_ROOM' });
    const stage = document.getElementById('classroomStage');
    if (stage) drawStudentLink(stage);
    showToast('Papan peringkat live & sesi buzzer direset.');
  }

  function regenerateRoomCode() {
    stopLiveDemoSim();
    SorakSound.tap();
    liveRoomCode = String(Math.floor(100000 + Math.random() * 899999));
    try { localStorage.setItem(LIVE_PLAYERS_KEY, '[]'); } catch {}
    saveBuzzerSession(defaultBuzzerSession(), 'BUZZER_STATE');
    lastInvitePackId = '';
    if (linkPack) publishRoomState(linkPack);
    if (typeof syncCinemaHeader === 'function') syncCinemaHeader();
    const stage = document.getElementById('classroomStage');
    if (stage) drawStudentLink(stage);
    showToast(`Kode Room baru dibuat: ${formatRoomCode(liveRoomCode)}`);
  }

  function setLiveDashTab(tab) {
    SorakSound.tap();
    liveDashTab = tab === 'questions' ? 'questions' : 'leaderboard';
    const stage = document.getElementById('classroomStage');
    if (stage) drawStudentLink(stage);
  }

  function toggleLiveTop5(val) {
    SorakSound.tap();
    liveTop5Only = Boolean(val);
    const stage = document.getElementById('classroomStage');
    if (stage) drawStudentLink(stage);
  }

  function toggleLiveDemoSim() {
    if (liveDemoTimer) {
      stopLiveDemoSim();
      SorakSound.tap();
      const st = document.getElementById('classroomStage');
      if (st) drawStudentLink(st);
      showToast('Simulasi kelas live dijeda.');
      return;
    }
    if (!linkPack) return;
    SorakSound.bell();
    const totalQ = getPlayable(linkPack).length || 10;
    const demoRoster = [
      { id: 'sim-1', name: 'Alya Nadhira', color: '#D62828', team: 'red', acc: 0.88 },
      { id: 'sim-2', name: 'Raka Pratama', color: '#1D4ED8', team: 'blue', acc: 0.82 },
      { id: 'sim-3', name: 'Nadia Putri', color: '#E11D48', team: 'red', acc: 0.78 },
      { id: 'sim-4', name: 'Dimas Aditya', color: '#2563EB', team: 'blue', acc: 0.74 },
      { id: 'sim-5', name: 'Salsabila K.', color: '#B91C1C', team: 'red', acc: 0.85 },
      { id: 'sim-6', name: 'Fajar Nugroho', color: '#0284C7', team: 'blue', acc: 0.68 },
      { id: 'sim-7', name: 'Bagas Mahendra', color: '#DC2626', team: 'red', acc: 0.62 },
      { id: 'sim-8', name: 'Citra Lestari', color: '#1E40AF', team: 'blue', acc: 0.76 }
    ];
    let cur = loadLivePlayers();
    if (!cur.some(p => p.id.startsWith('sim-'))) {
      demoRoster.forEach((d, idx) => {
        cur.push({
          id: d.id, name: d.name, color: d.color, team: d.team, accBias: d.acc,
          correct: 0, wrong: 0, total: totalQ, streak: 0, points: 0,
          lastReactMs: 0, lastPick: idx % 4,
          qResults: [], done: false, rank: idx + 1, climbed: false
        });
      });
      saveLivePlayers(cur);
    }
    liveDemoTimer = setInterval(() => {
      if (typeof SorakApp !== 'undefined' && (SorakApp.tab !== 'kelas' || SorakApp.kelasMechanism !== 'hp' || simOpen)) {
        stopLiveDemoSim();
        return;
      }
      const players = loadLivePlayers();
      const pending = players.filter(p => p.id.startsWith('sim-') && (p.correct + p.wrong) < p.total);
      if (!pending.length) {
        stopLiveDemoSim();
        // Sync final scores into permanent Rekap Nilai table automatically!
        const recs = loadRecords();
        players.filter(p => p.id.startsWith('sim-')).forEach(p => {
          const score100 = Math.round((p.correct / Math.max(1, p.total)) * 100);
          if (!recs.some(r => r.name === p.name)) {
            recs.unshift({
              id: 'rec-' + p.id + '-' + Date.now(),
              name: p.name, correct: p.correct, total: p.total, score: score100,
              time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }), isNew: true
            });
          }
        });
        saveRecords(recs);
        SorakSound.win();
        const st = document.getElementById('classroomStage');
        if (st) drawStudentLink(st);
        showToast('Semua 8 murid simulasi selesai — nilai otomatis masuk Rekap Nilai!');
        return;
      }
      // Advance 2 random students per tick so rank overtakes feel genuinely alive!
      for (let k = 0; k < Math.min(2, pending.length); k++) {
        const pick = pending[Math.floor(Math.random() * pending.length)];
        const answered = pick.correct + pick.wrong;
        if (answered >= pick.total) continue;
        const ok = Math.random() < (pick.accBias || 0.72);
        if (ok) {
          pick.correct++;
          pick.streak = (pick.streak || 0) + 1;
          pick.lastReactMs = Math.round(360 + Math.random() * 1450);
          const speedBonus = hpGameMode === 'buzzer' ? Math.max(80, Math.round(600 - pick.lastReactMs * 0.25)) : Math.floor(Math.random() * 180);
          const crownMult = (hpGameMode === 'crown' && pick.rank === 1) ? 1.35 : 1;
          pick.points += Math.round((1000 + Math.min(400, pick.streak * 100) + speedBonus) * crownMult);
        } else {
          pick.wrong++;
          pick.streak = 0;
        }
        pick.lastPick = Math.floor(Math.random() * 4);
        pick.qResults = [...(pick.qResults || []), ok ? 1 : 0];
        pick.done = (pick.correct + pick.wrong) >= pick.total;
      }
      saveLivePlayers(players);
      const st = document.getElementById('classroomStage');
      if (st) drawStudentLink(st);
    }, 880);
    const stageNow = document.getElementById('classroomStage');
    if (stageNow) drawStudentLink(stageNow);
    showToast('Simulasi 8 murid aktif — lihat peringkat saling salip real-time!');
  }

  const DEFAULT_RECORDS = [
    { id: 'rec-1', name: 'Salsabila (4A)', correct: 10, total: 10, score: 100, time: '1m 58d', isNew: false },
    { id: 'rec-2', name: 'Nadia Putri (4A)', correct: 9, total: 10, score: 90, time: '2m 14d', isNew: false },
    { id: 'rec-3', name: 'Raka Pratama (4A)', correct: 8, total: 10, score: 80, time: '2m 41d', isNew: false }
  ];

  const DEFAULT_HISTORY = [
    { id: 'hist-1', mode: 'Link HP Murid', topik: 'Ekosistem, Siklus Air & Energi', summary: '3 Murid · Rata-Rata 90', winner: 'Salsabila (100)', date: 'Hari Ini' },
    { id: 'hist-2', mode: 'Proyektor', topik: 'Perkalian, Pembagian & Keliling', summary: 'Tim Merah 80 · Tim Biru 60', winner: 'Tim Merah', date: 'Kemarin' }
  ];

  const liveChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('sorakin_live_sync') : null;

  function loadRecords() {
    try {
      const raw = localStorage.getItem(LIVE_SCORES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch {}
    return DEFAULT_RECORDS.map(r => ({ ...r }));
  }

  function saveRecords(list) {
    list.sort((a, b) => b.score - a.score);
    try { localStorage.setItem(LIVE_SCORES_KEY, JSON.stringify(list)); } catch {}
  }

  function getLiveRecords() { return loadRecords(); }

  function loadMatchHistory() {
    try {
      const raw = localStorage.getItem(MATCH_HISTORY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch {}
    return DEFAULT_HISTORY.map(h => ({ ...h }));
  }

  function logMatchResult({ mode, topik, summary, winner }) {
    const hist = loadMatchHistory();
    hist.unshift({
      id: 'hist-' + Date.now(),
      mode,
      topik,
      summary,
      winner,
      date: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
    });
    try { localStorage.setItem(MATCH_HISTORY_KEY, JSON.stringify(hist.slice(0, 15))); } catch {}
  }

  function getMatchHistory() { return loadMatchHistory(); }

  function submitLiveScore(studentName, correct, total) {
    const score = Math.round((correct / Math.max(1, total)) * 100);
    const list = loadRecords();
    const rec = {
      id: 'rec-' + Date.now(),
      name: studentName,
      correct,
      total,
      score,
      time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      isNew: true
    };
    list.unshift(rec);
    saveRecords(list);
    if (linkPack) {
      const avg = Math.round(list.reduce((s, r) => s + r.score, 0) / list.length);
      logMatchResult({
        mode: 'Link HP Murid',
        topik: linkPack.topik,
        summary: `${list.length} Murid · Rata-Rata ${avg}`,
        winner: `${list[0].name} (${list[0].score})`
      });
    }
    if (liveChannel) liveChannel.postMessage({ type: 'NEW_SCORE', record: rec });
    sendRoomWs({ type: 'SUBMIT_SCORE', record: rec });
    const rank = list.findIndex(r => r.id === rec.id) + 1;
    return { rec, rank, totalStudents: list.length };
  }

  function publishRoomState(pack) {
    if (!pack) return;
    const playable = getPlayable(pack);
    const ent = SorakBilling.getEntitlements ? SorakBilling.getEntitlements() : { maxLivePlayers: 10 };
    const roomPayload = {
      code: liveRoomCode,
      hpMode: hpGameMode,
      topik: pack.topik,
      jenjang: pack.jenjang,
      mapel: pack.mapel,
      shuffle: antiCheatShuffle,
      isPro: SorakBilling.isPro(),
      maxPlayers: ent.maxLivePlayers || 10,
      questions: playable
    };
    try { localStorage.setItem(LIVE_ROOM_KEY, JSON.stringify(roomPayload)); } catch {}

    // Publish to Cloudflare Durable Objects for real cross-device 40–250 phone sync!
    if (canUseCloudRealtime()) {
      const bzSnap = loadBuzzerSession();
      if (typeof window.fetch === 'function') {
        window.fetch(buildRoomApiUrl(liveRoomCode), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'PUBLISH_ROOM', room: roomPayload, buzzer: bzSnap })
        }).catch(() => {});
      }
      connectRoomSocket(liveRoomCode, 'teacher');
      sendRoomWs({ type: 'PUBLISH_ROOM', room: roomPayload, buzzer: bzSnap });
    }
  }

  function onExternalScore(rec) {
    if (SorakApp.tab === 'kelas' && SorakApp.kelasMechanism === 'hp' && !simOpen) {
      SorakSound.bell();
      drawStudentLink(document.getElementById('classroomStage'));
      showToast(`Nilai baru masuk: ${rec.name} (${rec.score})!`);
    }
  }

  if (liveChannel) {
    liveChannel.onmessage = (e) => {
      if (!e.data) return;
      if (e.data.type === 'NEW_SCORE') onExternalScore(e.data.record);
      else if (e.data.type === 'BUZZER_PRESS_REQ' && !simOpen) {
        receiveLiveBuzzerPress(e.data.payload || {});
      } else if (e.data.type === 'BUZZER_ANSWER_REQ' && !simOpen) {
        judgeBuzzerOperator(false, Number(e.data.optIdx));
      } else if ((e.data.type === 'BUZZER_STATE' || e.data.type === 'BUZZER_OPEN' || e.data.type === 'BUZZER_LOCKED')) {
        if (e.data.type === 'BUZZER_LOCKED' && !simOpen) {
          if (SorakSound.buzzerLock) SorakSound.buzzerLock(); else SorakSound.bell();
        }
        if (simOpen && hpGameMode === 'buzzer') {
          const target = simStandaloneFlag ? document.getElementById('standaloneStudentStage') : document.getElementById('classroomStage');
          if (target) drawStudentSim(target, simStandaloneFlag);
        } else if (typeof SorakApp !== 'undefined' && SorakApp.tab === 'kelas' && SorakApp.kelasMechanism === 'hp' && !simOpen) {
          drawStudentLink(document.getElementById('classroomStage'));
        }
      } else if (e.data.type === 'LIVE_TICK' && typeof SorakApp !== 'undefined' && SorakApp.tab === 'kelas' && SorakApp.kelasMechanism === 'hp' && !simOpen) {
        drawStudentLink(document.getElementById('classroomStage'));
      }
    };
  }
  window.addEventListener('storage', (e) => {
    if (e.key === LIVE_BUZZER_KEY) {
      if (simOpen && hpGameMode === 'buzzer') {
        const target = simStandaloneFlag ? document.getElementById('standaloneStudentStage') : document.getElementById('classroomStage');
        if (target) drawStudentSim(target, simStandaloneFlag);
      } else if (typeof SorakApp !== 'undefined' && SorakApp.tab === 'kelas' && SorakApp.kelasMechanism === 'hp' && !simOpen) {
        const stNow = loadBuzzerSession();
        if (stNow.status === 'locked' && stNow.winner) {
          if (SorakSound.buzzerLock) SorakSound.buzzerLock(); else SorakSound.bell();
        }
        drawStudentLink(document.getElementById('classroomStage'));
      }
      return;
    }
    if ((e.key === LIVE_SCORES_KEY || e.key === LIVE_PLAYERS_KEY) && typeof SorakApp !== 'undefined' && SorakApp.tab === 'kelas' && SorakApp.kelasMechanism === 'hp' && !simOpen) {
      drawStudentLink(document.getElementById('classroomStage'));
    }
  });

  function resetScores() { scores = { red: 0, blue: 0, gray: 0 }; activeTeam = 'red'; }
  function getScores() { return { ...scores }; }
  function addTeamScore(tid, pts) {
    if (scores[tid] !== undefined) {
      scores[tid] += pts;
      if (typeof SorakMotion !== 'undefined') SorakMotion.floatPoints(tid, pts);
    }
  }
  function getActiveTeam() { ensureValidActiveTeam(); return activeTeam; }
  function setActiveTeamValue(t) { activeTeam = t; ensureValidActiveTeam(); }

  function ensureValidActiveTeam() {
    const valid = SorakSquad.getActiveTeamIds();
    if (!valid.includes(activeTeam)) activeTeam = 'red';
  }

  function advanceActiveTeam() {
    const valid = SorakSquad.getActiveTeamIds();
    const idx = valid.indexOf(activeTeam);
    activeTeam = valid[(idx + 1) % valid.length];
  }

  function getPlayable(pack) {
    if (!pack || !pack.questions) return [];
    return SorakBilling.isPro() ? pack.questions : pack.questions.slice(0, SorakBilling.FREE_MAX_QUESTIONS);
  }

  function confettiBurst() {
    const canvas = document.getElementById('confettiCanvas');
    if (!canvas) return;
    canvas.classList.remove('hidden');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const acc = typeof SorakBilling !== 'undefined' ? SorakBilling.getAccount() : null;
    const useGold = Boolean(acc && acc.goldVfxEnabled !== false && typeof SorakApp !== 'undefined' && typeof SorakBilling !== 'undefined' && SorakBilling.evaluateMilestones({
      packCount: SorakApp.packs ? SorakApp.packs.length : 0,
      questionCount: (SorakApp.packs || []).reduce((s, p) => s + (p.questions ? p.questions.length : 0), 0),
      sessionCount: loadMatchHistory().length,
      squadCount: typeof SorakSquad !== 'undefined' ? SorakSquad.getSquad().length : 0
    }).goldVfxActive);
    const cols = useGold
      ? ['#F59E0B', '#FDE047', '#FEF08A', '#D97706', '#FFFFFF', '#FBBF24']
      : ['#D62828', '#1D4ED8', '#D62828', '#2563EB', '#F59E0B', '#475569'];
    const parts = Array.from({ length: useGold ? 78 : 58 }, () => ({
      x: canvas.width * (0.2 + Math.random() * 0.6),
      y: canvas.height * 0.35,
      vx: (Math.random() - 0.5) * 14,
      vy: -5 - Math.random() * 11,
      size: 6 + Math.random() * 6,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.25,
      col: cols[Math.floor(Math.random() * cols.length)],
      life: 1
    }));
    let f = 0;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy; p.vy += 0.38; p.rot += p.vr; p.life -= 0.017;
        if (p.life > 0) {
          alive = true;
          ctx.save(); ctx.globalAlpha = p.life; ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.fillStyle = p.col; ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
          ctx.restore();
        }
      }
      if (alive && ++f < 90) requestAnimationFrame(tick);
      else canvas.classList.add('hidden');
    }
    requestAnimationFrame(tick);
  }

  function brandWordmark(sizeClass = 'text-base') {
    return `<span class="font-display font-extrabold ${sizeClass} tracking-tight"><span class="logo-sorak text-[#64748B]">Sorak</span><span class="logo-in text-[#D62828]">IN</span><span class="logo-dot text-[#131722]">.</span></span>`;
  }

  function renderScoreBar() {
    ensureValidActiveTeam();
    const teamIds = SorakSquad.getActiveTeamIds();
    const gridCls = teamIds.length === 3 ? 'grid-cols-3' : 'grid-cols-2';

    return `
      <div class="grid ${gridCls} gap-2.5 sm:gap-3 mb-4">
        ${teamIds.map(tid => {
          const m = SorakSquad.TEAM_META[tid];
          const cap = SorakSquad.getCaptain(tid);
          const cnt = SorakSquad.getTeam(tid).length;
          const isAct = activeTeam === tid;
          const activeStyle = tid === 'red' ? 'border-[#D62828] bg-[#FFF1F2] ring-2 ring-[#FECDD3]'
            : tid === 'blue' ? 'border-[#1D4ED8] bg-[#EFF6FF] ring-2 ring-[#BFDBFE]'
            : 'border-[#475569] bg-[#F1F5F9] ring-2 ring-[#CBD5E1]';
          return `
            <button type="button" data-score-team="${tid}" onclick="SorakClassroom.setTeam('${tid}')" class="module-card p-3 sm:p-3.5 text-left transition cursor-pointer flex items-center gap-2.5 ${isAct ? activeStyle : ''}">
              ${cap ? SorakSquad.renderAvatarHTML(cap, 'w-10 h-10 hidden sm:block') : ''}
              <div class="flex-1 min-w-0">
                <div class="flex items-center justify-between gap-1">
                  <span class="text-[11px] sm:text-xs font-extrabold ${m.text} truncate">${m.name} · ${cnt}</span>
                  ${isAct ? `<span class="px-1.5 py-0.5 rounded-full ${m.bg} text-white text-[9.5px] font-extrabold shrink-0">Giliran</span>` : ''}
                </div>
                <div class="font-display text-xl sm:text-3xl font-extrabold text-[#131722] mt-0.5 anim-score">${scores[tid]} <span class="text-xs font-bold text-slate-400">poin</span></div>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderViralBadge() {
    if (SorakBilling.isPro()) return '';
    return `
      <div class="mt-4 pt-3 border-t border-dashed border-[#E7E1D6] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <span>Disajikan dengan ${brandWordmark('text-xs')}</span>
        <button type="button" onclick="openPaywallSheet('watermark')" class="text-[#1D4ED8] font-extrabold hover:underline cursor-pointer">Hapus Lencana di Pro →</button>
      </div>
    `;
  }

  /* ==================== MEKANISME 1: LINK HP MURID (CUSTOM EDITABLE INVITE + AUTO-SYNC) ==================== */
  let linkPack = null, simOpen = false, simIdx = 0, simRight = 0, simName = '', simQuestions = [], simResult = null;

  function mountStudentLink(container, pack, forcedHpMode) {
    linkPack = pack;
    simOpen = false;
    if (forcedHpMode) setHpGameMode(forcedHpMode);
    // Prevent stale buzzer lock from a previous room/session from ever trapping new rounds!
    const curBz = loadBuzzerSession();
    if (curBz.roomCode !== liveRoomCode || (Date.now() - (curBz.updatedAt || 0)) > 180000) {
      saveBuzzerSession(defaultBuzzerSession(), 'BUZZER_STATE');
    }
    publishRoomState(pack);
    drawStudentLink(container);
  }

  function renderHpArenaVisualizer(livePlayers, playable) {
    const modeMeta = {
      classic: { title: 'Klasik Real-Time', badge: 'Klasik Real-Time · Kecepatan & Akurasi' },
      tug:     { title: 'Tarik Tambang HP Live', badge: 'Tarik Tambang HP Live · Setiap Jawaban Benar Menarik Tali!' },
      buzzer:  { title: 'Buzzer AirConsole HP', badge: 'Buzzer AirConsole HP · Adu Refleks Milidetik' },
      crown:   { title: 'Rebut Mahkota HP', badge: 'Rebut Mahkota HP · Bertahan di Pijakan Aman ♛ 2×' },
      rocket:  { title: 'Balap Roket HP Live', badge: 'Balap Roket HP Live · Turbo Thruster Skuad' }
    }[hpGameMode] || { title: 'Klasik Real-Time', badge: 'Mode HP Live' };

    if (hpGameMode === 'tug') {
      const redPlayers = livePlayers.filter(p => p.team === 'red');
      const bluePlayers = livePlayers.filter(p => p.team === 'blue');
      const redPulls = redPlayers.reduce((s, p) => s + (p.correct || 0), 0);
      const bluePulls = bluePlayers.reduce((s, p) => s + (p.correct || 0), 0);
      const delta = redPulls - bluePulls; // Positive = Merah leads & expands Red bar! Negative = Biru leads & expands Blue bar!
      const redBarPct = Math.max(12, Math.min(88, 50 + delta * 5));
      const mvp = [...livePlayers].sort((a, b) => (b.correct || 0) - (a.correct || 0))[0];
      const leadMsg = delta === 0
        ? 'Tarikan Masih Seimbang — Ayo Jawab Cepat di HP!'
        : delta > 0
          ? `Tim Merah Unggul +${delta} Tarikan!`
          : `Tim Biru Unggul +${Math.abs(delta)} Tarikan!`;

      return `
        <div class="p-4 sm:p-5 rounded-2xl live-row-card mb-4 space-y-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="px-2.5 py-0.5 rounded-full bg-[#FFF1F2] border border-[#FECDD3] text-[#D62828] text-[10px] font-extrabold">${modeMeta.badge}</span>
              <div class="font-display text-base sm:text-lg font-extrabold text-slate-900 mt-1">${leadMsg}</div>
            </div>
            ${mvp && mvp.correct > 0 ? `<span class="px-3 py-1 rounded-xl live-streak-hot text-[11px] font-extrabold">MVP Penarik: ${mvp.name} (${mvp.correct}✓)</span>` : ''}
          </div>

          <div class="grid grid-cols-2 gap-3 text-center">
            <div class="p-3 rounded-xl bg-[#FFF1F2] border border-[#FECDD3]">
              <div class="text-[11px] font-extrabold text-[#D62828]">Tim Merah · ${redPlayers.length} HP</div>
              <div class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">${redPulls} <span class="text-xs font-bold text-slate-500">tarikan</span></div>
            </div>
            <div class="p-3 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]">
              <div class="text-[11px] font-extrabold text-[#1D4ED8]">Tim Biru · ${bluePlayers.length} HP</div>
              <div class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">${bluePulls} <span class="text-xs font-bold text-slate-500">tarikan</span></div>
            </div>
          </div>

          <!-- Intuitive Territory Tug Rope Bar: Leading Team Expands & Pushes Opponent Back! -->
          <div class="relative pt-2 pb-1">
            <div class="relative h-6 rounded-full live-bar-track overflow-hidden flex items-center">
              <div class="h-full bg-[#D62828] transition-all duration-500" style="width:${redBarPct}%"></div>
              <div class="h-full bg-[#1D4ED8] flex-1 transition-all duration-500"></div>
              <div class="absolute top-0 bottom-0 left-1/2 w-0.5 bg-white/75 -translate-x-1/2"></div>
            </div>
            <div class="absolute top-0.5 -translate-x-1/2 transition-all duration-500" style="left:${redBarPct}%">
              <div class="w-8 h-8 rounded-full bg-amber-400 border-2 border-[#131722] shadow-md flex items-center justify-center text-xs font-extrabold text-[#131722]">🪢</div>
            </div>
            <div class="flex justify-between text-[10px] font-extrabold text-slate-500 mt-2">
              <span class="text-[#D62828]">Dominasi Merah (${Math.round(redBarPct)}%)</span>
              <span>Titik Tengah</span>
              <span class="text-[#1D4ED8]">Dominasi Biru (${Math.round(100 - redBarPct)}%)</span>
            </div>
          </div>
        </div>
      `;
    }

    if (hpGameMode === 'buzzer') {
      const bz = loadBuzzerSession();
      const q = playable[bz.qIdx % Math.max(1, playable.length)] || { q: 'Belum ada soal', opts: ['A', 'B', 'C', 'D'], ans: 0 };
      const activeTeams = SorakSquad.getActiveTeamIds();
      const connected = bz.connected || [];
      const fastest = [...livePlayers].filter(p => p.lastReactMs > 0).sort((a, b) => a.lastReactMs - b.lastReactMs).slice(0, 3);
      const buzzerTabUrl = `${window.location.href.split('?')[0]}?join=${liveRoomCode}&mode=buzzer`;
      const winnerMeta = bz.winner ? (SorakSquad.TEAM_META[bz.winner.team] || SorakSquad.TEAM_META.red) : null;

      return `
        <div class="p-4 sm:p-5 rounded-2xl live-row-card mb-4 space-y-4">
          ${renderScoreBar()}

          <!-- Live Operator Header + Connected HP Signal Status -->
          <div class="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-[#E7E1D6]">
            <div class="space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-extrabold">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Sinyal Operator Aktif · ${connected.length} HP Terhubung
                </span>
                <span class="px-2.5 py-0.5 rounded-full bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] text-[10px] font-extrabold">
                  Buzzer AirConsole HP · Soal ${(bz.qIdx % Math.max(1, playable.length)) + 1}/${playable.length}
                </span>
              </div>
              <div class="font-display text-base sm:text-lg font-extrabold text-slate-900">Papan Reaksi Tercepat AirConsole HP (Dashboard Operator Guru)</div>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" onclick="SorakClassroom.toggleBuzzerOperatorKey()" class="px-3 py-1.5 rounded-xl bg-white border border-[#E7E1D6] text-[11px] font-extrabold text-slate-700 hover:border-[#1D4ED8] cursor-pointer">
                ${bz.showKey ? '🙈 Sembunyikan Kunci' : '👁 Kunci Guru'}
              </button>
              <a href="${buzzerTabUrl}" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-[11px] font-extrabold text-[#1D4ED8] hover:bg-blue-100">
                📱 Buka HP Murid (Auto-Connect) ↗
              </a>
            </div>
          </div>

          <!-- Active Live Question on Teacher Projector -->
          <div class="p-4 sm:p-5 rounded-2xl live-code-box space-y-2.5">
            <h4 class="font-display text-lg sm:text-2xl font-extrabold text-slate-900 leading-snug whitespace-pre-line">${q.q}</h4>
            ${bz.showKey ? `<div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold">Kunci Operator: ${['A', 'B', 'C', 'D'][q.ans]}. ${q.opts[q.ans]}</div>` : ''}
          </div>

          <!-- Real-Time Incoming Team Member Signal Console -->
          ${bz.status === 'ready' ? `
            <div class="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E7E1D6] flex flex-wrap items-center justify-between gap-3">
              <div class="min-w-0">
                <div class="text-xs font-extrabold text-slate-800">Ronde Siap Dimulai — Semua HP Murid Standby</div>
                <div class="text-[11px] text-slate-500 mt-0.5">Klik buka kunci agar tombol Buzzer di HP seluruh anggota tim aktif serentak dan sinyal tercepat langsung masuk ke sini.</div>
              </div>
              <button type="button" onclick="SorakClassroom.openBuzzerRoundOperator()" class="btn-tactile ml-auto shrink-0 px-5 py-3 rounded-xl bg-[#D62828] hover:bg-[#A61B1B] text-white text-xs sm:text-sm font-extrabold cursor-pointer">
                ⚡ Buka Kunci Buzzer Sekarang
              </button>
            </div>
          ` : bz.status === 'open' ? `
            <div class="p-4 sm:p-5 rounded-2xl bg-[#FFF1F2] border-2 border-[#D62828] buzzer-radar-pulse space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-2.5">
                  <span class="w-3 h-3 rounded-full bg-[#D62828] animate-ping shrink-0"></span>
                  <div>
                    <div class="text-xs sm:text-sm font-extrabold text-[#A61B1B]">📡 Sinyal Buzzer Terbuka — Menunggu Anggota Tim Tercepat di HP!</div>
                    <div class="text-[11px] font-semibold text-slate-600">Anggota tim pertama yang menekan tombol di HP langsung otomatis mengunci layar operator ini.</div>
                  </div>
                </div>
                <button type="button" onclick="SorakClassroom.simulateTeamBuzzerSignal()" class="btn-tactile ml-auto shrink-0 px-4 py-2 rounded-xl bg-[#131722] text-white text-xs font-extrabold cursor-pointer">
                  ⚡ Simulasi Sinyal Tim Masuk
                </button>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-${activeTeams.length} gap-2">
                ${activeTeams.map(tid => {
                  const tm = SorakSquad.TEAM_META[tid];
                  const isOut = (bz.lockedOutTeams || []).includes(tid);
                  const teamPhones = connected.filter(c => c.team === tid);
                  return `
                    <div class="px-3 py-2 rounded-xl bg-white/95 border ${isOut ? 'border-slate-200 opacity-50' : 'border-[#E7E1D6]'} flex items-center justify-between gap-2 text-xs">
                      <span class="font-extrabold ${tm.text}">${tm.name}</span>
                      <span class="text-[10.5px] font-bold text-slate-500">${isOut ? '🔒 Terkunci' : `${teamPhones.length ? teamPhones.length + ' HP Siap' : 'Menunggu sinyal...'}`}</span>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          ` : bz.status === 'locked' && bz.winner ? `
            <div class="p-4 sm:p-5 rounded-2xl border-2 space-y-4 anim-in" style="border-color:${winnerMeta.hex}; background:${bz.winner.team === 'red' ? '#FFF1F2' : bz.winner.team === 'blue' ? '#EFF6FF' : '#F1F5F9'}">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span class="inline-block px-2.5 py-0.5 rounded-full text-white text-[10px] font-extrabold mb-1" style="background:${winnerMeta.hex}">
                    ⚡ SINYAL TERCEPAT MASUK KE OPERATOR!
                  </span>
                  <div class="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                    ${bz.winner.name} <span class="text-sm font-extrabold ${winnerMeta.text}">(${winnerMeta.name})</span>
                  </div>
                  ${bz.signals && bz.signals.length > 1 ? `
                    <div class="text-[11px] font-semibold text-slate-500 mt-0.5">
                      Urutan sinyal: ${bz.signals.slice(0, 3).map((sg, i) => `#${i + 1} ${sg.name} (${(sg.reactMs / 1000).toFixed(2)} dtk)`).join(' · ')}
                    </div>
                  ` : ''}
                </div>
                <div class="px-4 py-2 rounded-2xl bg-[#131722] text-amber-300 font-display text-xl font-extrabold tabular-nums shrink-0">
                  ${(bz.winner.reactMs / 1000).toFixed(2)} dtk
                </div>
              </div>

              <!-- Operator Choice Verification Grid (Click Student's Spoken Choice OR Quick Benar/Salah!) -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                ${q.opts.map((opt, oi) => `
                  <button type="button" onclick="SorakClassroom.judgeBuzzerOperator(false, ${oi})" class="btn-tactile text-left px-3.5 py-3 rounded-xl bg-white border border-[#E7E1D6] hover:border-[#1D4ED8] text-xs sm:text-sm font-bold text-slate-900 cursor-pointer">
                    <b class="mr-1.5 text-[#1D4ED8]">${['A', 'B', 'C', 'D'][oi]}.</b>${opt}
                  </button>
                `).join('')}
              </div>

              <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/10">
                <span class="text-[11px] font-bold text-slate-600">Pilih opsi jawaban murid di atas atau putuskan langsung sebagai Operator:</span>
                <div class="flex items-center gap-2 ml-auto">
                  <button type="button" onclick="SorakClassroom.judgeBuzzerOperator(false, -1)" class="px-3.5 py-2 rounded-xl bg-white border border-[#FECDD3] text-[#D62828] text-xs font-extrabold cursor-pointer">
                    ✕ Salah (Lempar Rebut)
                  </button>
                  <button type="button" onclick="SorakClassroom.judgeBuzzerOperator(true, -1)" class="btn-tactile px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer">
                    ✓ Benar (+25 Poin)
                  </button>
                </div>
              </div>
            </div>
          ` : ''}

          ${bz.verdict ? `
            <div class="p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
              bz.verdictTone === 'good' ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                : bz.verdictTone === 'steal' ? 'bg-[#FEF3C7] border-[#FDE68A] text-[#92400E]'
                : 'bg-[#FFF1F2] border-[#FECDD3] text-[#A61B1B]'
            }">
              <div class="text-xs sm:text-sm font-extrabold flex-1 min-w-[200px]">${bz.verdict}</div>
              ${bz.status === 'resolved' ? `
                <button type="button" onclick="SorakClassroom.nextBuzzerRoundOperator()" class="btn-tactile ml-auto shrink-0 px-5 py-2.5 rounded-xl bg-[#131722] text-white text-xs font-extrabold cursor-pointer">
                  Ronde Berikutnya →
                </button>
              ` : ''}
            </div>
          ` : ''}

          <!-- Top 3 Fastest Reaction Times Bar -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            ${[0, 1, 2].map(i => {
              const fp = fastest[i];
              return `
                <div class="p-2.5 rounded-xl ${i === 0 ? 'live-row-rank1' : 'live-code-box'} flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-[10px] font-extrabold text-slate-500">Refleks #${i + 1}</div>
                    <div class="text-xs font-extrabold text-slate-900 truncate">${fp ? fp.name : 'Menunggu buzzer...'}</div>
                  </div>
                  <span class="font-display text-xs sm:text-sm font-extrabold ${i === 0 ? 'live-row-pts text-[#D97706]' : 'text-[#1D4ED8]'} tabular-nums shrink-0">${fp ? `${(fp.lastReactMs / 1000).toFixed(2)} dtk` : '—'}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    if (hpGameMode === 'crown') {
      const king = livePlayers[0];
      return `
        <div class="p-4 sm:p-5 rounded-2xl live-row-card mb-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="px-2.5 py-0.5 rounded-full bg-[#FFF7ED] border border-[#FED7AA] text-[#EA580C] text-[10px] font-extrabold">${modeMeta.badge}</span>
              <div class="font-display text-base sm:text-lg font-extrabold text-slate-900 mt-1">
                ${king ? `Pemegang Mahkota Live: ♛ ${king.name} (${king.points.toLocaleString('id-ID')} poin)` : 'Mahkota Arena Menunggu Pemilik Pertama'}
              </div>
            </div>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            ${['A', 'B', 'C', 'D'].map((ltr, pi) => {
              const onPlat = livePlayers.filter(p => (p.lastPick ?? (p.rank % 4)) === pi);
              return `
                <div class="p-3 rounded-xl live-code-box space-y-1.5">
                  <div class="flex items-center justify-between">
                    <span class="w-6 h-6 rounded-lg bg-[#131722] text-white font-display text-xs font-extrabold flex items-center justify-center">${ltr}</span>
                    <span class="text-[10px] font-bold text-slate-500">${onPlat.length} murid</span>
                  </div>
                  <div class="flex flex-wrap gap-1 min-h-[20px]">
                    ${onPlat.slice(0, 4).map(p => `<span class="px-1.5 py-0.5 rounded-md text-[9.5px] font-extrabold text-white" style="background:${p.color || '#1D4ED8'}">${p.name.split(' ')[0]}</span>`).join('') || '<span class="text-[10px] text-slate-400">Kosong</span>'}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    if (hpGameMode === 'rocket') {
      const redP = livePlayers.filter(p => (p.team || 'red') === 'red');
      const blueP = livePlayers.filter(p => p.team === 'blue');
      const totalGoal = Math.max(4, playable.length * 2);
      const redPct = Math.min(100, Math.round((redP.reduce((s, p) => s + (p.correct || 0), 0) / totalGoal) * 100));
      const bluePct = Math.min(100, Math.round((blueP.reduce((s, p) => s + (p.correct || 0), 0) / totalGoal) * 100));
      return `
        <div class="p-4 sm:p-5 rounded-2xl live-row-card mb-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="px-2.5 py-0.5 rounded-full bg-[#EEF2FF] border border-[#C7D2FE] text-[#1D4ED8] text-[10px] font-extrabold">${modeMeta.badge}</span>
              <div class="font-display text-base sm:text-lg font-extrabold text-slate-900 mt-1">Lintasan Balap Roket Skuad HP</div>
            </div>
            <span class="text-[11px] font-bold text-slate-500">Setiap jawaban benar HP dorong bahan bakar roket skuad!</span>
          </div>
          <div class="space-y-2.5">
            ${[
              { lbl: 'Skuad Merah', pct: redPct, col: '#D62828', cnt: redP.length },
              { lbl: 'Skuad Biru',  pct: bluePct, col: '#1D4ED8', cnt: blueP.length }
            ].map(r => `
              <div class="space-y-1">
                <div class="flex items-center justify-between text-xs font-extrabold">
                  <span style="color:${r.col}">${r.lbl} · ${r.cnt} HP</span>
                  <span class="tabular-nums text-slate-700">${r.pct}% Menuju Orbit</span>
                </div>
                <div class="relative h-5 rounded-full live-bar-track overflow-hidden flex items-center">
                  <div class="h-full rounded-full transition-all duration-500" style="width:${Math.max(6, r.pct)}%; background:${r.col}"></div>
                  <span class="absolute text-xs transition-all duration-500" style="left:calc(${Math.max(4, Math.min(93, r.pct))}% - 8px)">🚀</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    // Classic mode compact live KPI strip
    const totalAns = livePlayers.reduce((s, p) => s + (p.correct || 0) + (p.wrong || 0), 0);
    const totalOk = livePlayers.reduce((s, p) => s + (p.correct || 0), 0);
    const classAcc = totalAns ? Math.round((totalOk / totalAns) * 100) : 0;
    const leader = livePlayers[0];
    return livePlayers.length ? `
      <div class="grid grid-cols-3 gap-2.5 mb-4">
        <div class="p-3 rounded-2xl live-code-box">
          <div class="text-[10px] font-bold text-slate-500">Akurasi Kelas Live</div>
          <div class="font-display text-lg sm:text-xl font-extrabold text-emerald-600 tabular-nums">${classAcc}%</div>
        </div>
        <div class="p-3 rounded-2xl live-code-box">
          <div class="text-[10px] font-bold text-slate-500">Pemimpin Papan</div>
          <div class="font-display text-sm sm:text-base font-extrabold text-slate-900 truncate">${leader ? leader.name : '—'}</div>
        </div>
        <div class="p-3 rounded-2xl live-code-box">
          <div class="text-[10px] font-bold text-slate-500">Total Jawaban Masuk</div>
          <div class="font-display text-lg sm:text-xl font-extrabold text-[#1D4ED8] tabular-nums">${totalAns}</div>
        </div>
      </div>
    ` : '';
  }

  function getDefaultInviteText(pack, shareUrl) {
    return `Halo anak-anak, yuk gabung kuis ${pack.mapel} — ${pack.topik}!\nBuka: ${shareUrl}\nMasukkan Kode Room: ${formatRoomCode(liveRoomCode)}\nPeringkat muncul langsung secara real-time di papan kelas!`;
  }

  function drawStudentLink(container) {
    if (!container || !linkPack) return;
    const pro = SorakBilling.isPro();
    const ent = SorakBilling.getEntitlements ? SorakBilling.getEntitlements() : { maxLivePlayers: pro ? 50 : 10 };
    const playable = getPlayable(linkPack);
    const total = linkPack.questions.length;
    const records = loadRecords();
    const livePlayers = loadLivePlayers();
    const shownPlayers = liveTop5Only ? livePlayers.slice(0, 5) : livePlayers;
    const liveOrigin = canUseCloudRealtime() ? window.location.origin : 'https://sorakin-2xu.pages.dev';
    const shareUrl = `${liveOrigin}/?join=${liveRoomCode}${hpGameMode === 'buzzer' ? '&mode=buzzer' : ''}`;
    const localTabUrl = `${window.location.href.split('?')[0]}?join=${liveRoomCode}${hpGameMode === 'buzzer' ? '&mode=buzzer' : ''}`;
    const codeFormatted = formatRoomCode(liveRoomCode);

    if (lastInvitePackId !== linkPack.id || !customInviteDraft) {
      customInviteDraft = getDefaultInviteText(linkPack, shareUrl);
      lastInvitePackId = linkPack.id;
    }

    // Per-question live class accuracy analytics
    const qStats = playable.map((q, qi) => {
      let ok = 0, totalAns = 0;
      livePlayers.forEach(p => {
        if (p.qResults && typeof p.qResults[qi] === 'number') {
          totalAns++;
          if (p.qResults[qi] === 1) ok++;
        }
      });
      const pct = totalAns ? Math.round((ok / totalAns) * 100) : null;
      return { idx: qi + 1, q: q.q, level: q.level || '', ok, totalAns, pct };
    });

    container.innerHTML = `
      <div class="space-y-5 anim-in">
        <!-- HERO ROOM CODE + REAL-TIME LIVE PROJECTOR LEADERBOARD (KILLER USP OVER KAHOOT & QUIZIZZ!) -->
        <div class="module-card p-5 sm:p-6">
          <div class="flex flex-wrap items-center justify-between gap-4 pb-4 mb-4 border-b border-[#E7E1D6]">
            <div>
              <div class="flex flex-wrap items-center gap-2 mb-1">
                <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10.5px] font-extrabold">
                  <span class="w-1.5 h-1.5 rounded-full ${roomWsStatus === 'live' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}"></span>
                  <span id="liveCloudBadgeText">${roomWsStatus === 'live' ? `Cloud Real-Time · ${roomOnlineCounts.students || 0} HP Online · ${livePlayers.length} Murid` : `Live Real-Time · ${livePlayers.length} Murid di Room`}</span>
                </span>
                <span class="px-2.5 py-0.5 rounded-full bg-[#FAF7F2] border border-[#E7E1D6] text-slate-600 text-[10.5px] font-bold">
                  ${playable.length}/${total} Soal · Maks ${ent.maxLivePlayers} Murid
                </span>
              </div>
              <h3 class="font-display text-lg sm:text-xl font-extrabold text-slate-900">Bagikan Link Kuis ke HP Murid &amp; Peringkat Real-Time</h3>
              <p class="text-xs text-slate-500 mt-0.5">Murid cukup ketik 6 digit kode room di HP lalu main — peringkat &amp; bar akurasi langsung bergerak detik itu juga per soal.</p>
            </div>

            <!-- Giant Architectural 6-Digit Room Code Display -->
            <div class="flex items-center gap-3 px-4 py-3 rounded-2xl live-code-box">
              <div>
                <div class="text-[10px] font-extrabold text-slate-500">Kode Room Siswa</div>
                <div class="font-display text-2xl sm:text-3xl font-extrabold tracking-[0.14em] text-[#131722] tabular-nums leading-none mt-0.5">${codeFormatted}</div>
              </div>
              <div class="flex flex-col gap-1">
                <button type="button" id="copyCodeQuickBtn" class="px-2.5 py-1 rounded-lg bg-[#131722] text-white text-[10px] font-extrabold cursor-pointer">Salin</button>
                <button type="button" onclick="SorakClassroom.regenerateRoomCode()" class="px-2.5 py-1 rounded-lg bg-white border border-[#E7E1D6] text-slate-600 hover:text-[#1D4ED8] text-[10px] font-bold cursor-pointer" title="Ganti kode room baru">Baru ↻</button>
              </div>
            </div>
          </div>

          ${renderHpArenaVisualizer(livePlayers, playable)}

          <!-- Dashboard Controls Bar: Tabs (Peringkat Live vs Analisis Soal) + Top 5 + Live Demo + Export -->
          <div class="flex flex-wrap items-center justify-between gap-2.5 mb-4">
            <div class="flex flex-wrap items-center gap-2">
              <div class="inline-flex p-1 rounded-xl bg-[#FAF7F2] border border-[#E7E1D6]">
                <button type="button" onclick="SorakClassroom.setLiveDashTab('leaderboard')" class="px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                  liveDashTab === 'leaderboard' ? 'bg-[#131722] text-white' : 'text-slate-600 hover:text-slate-900'
                }">Peringkat Real-Time (${livePlayers.length})</button>
                <button type="button" onclick="SorakClassroom.setLiveDashTab('questions')" class="px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                  liveDashTab === 'questions' ? 'bg-[#131722] text-white' : 'text-slate-600 hover:text-slate-900'
                }">Analisis Butir Soal</button>
              </div>
              ${liveDashTab === 'leaderboard' ? `
                <label class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#E7E1D6] text-[11px] font-bold text-slate-600 cursor-pointer">
                  <input type="checkbox" ${liveTop5Only ? 'checked' : ''} onchange="SorakClassroom.toggleLiveTop5(this.checked)" class="w-3.5 h-3.5 accent-[#1D4ED8] cursor-pointer" />
                  <span>Top 5 Saja</span>
                </label>
              ` : ''}
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <button type="button" onclick="SorakClassroom.toggleLiveDemoSim()" class="btn-tactile px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                liveDemoTimer ? 'bg-amber-400 text-slate-900' : 'bg-[#1D4ED8] hover:bg-[#1E3A8A] text-white'
              }">
                ${liveDemoTimer ? '⏸ Jeda Simulasi Live' : '▶ Simulasi Kelas Live (8 Murid)'}
              </button>
              <button type="button" onclick="SorakClassroom.enterStudentSim()" class="btn-tactile px-3.5 py-2 rounded-xl bg-[#D62828] hover:bg-[#A61B1B] text-white text-xs font-extrabold cursor-pointer">
                Gabung Pakai Kode →
              </button>
              ${livePlayers.length ? `<button type="button" onclick="SorakClassroom.resetLiveRoomBoard()" class="px-2.5 py-2 rounded-xl bg-[#FAF7F2] border border-[#E7E1D6] text-slate-500 hover:text-[#D62828] text-[11px] font-bold cursor-pointer" title="Kosongkan papan live">Reset</button>` : ''}
              ${renderExportScoreWidget('hp')}
            </div>
          </div>

          ${liveDashTab === 'leaderboard' ? `
            ${shownPlayers.length ? `
              <div class="space-y-2">
                ${shownPlayers.map((p, idx) => {
                  const totalQ = Math.max(1, p.total || playable.length);
                  const okPct = Math.round(((p.correct || 0) / totalQ) * 100);
                  const wrongPct = Math.round(((p.wrong || 0) / totalQ) * 100);
                  const answered = (p.correct || 0) + (p.wrong || 0);
                  const rankStyle = idx === 0
                    ? 'bg-amber-400 text-slate-900'
                    : idx === 1
                      ? 'bg-slate-300 text-slate-900'
                      : idx === 2
                        ? 'bg-orange-200 text-orange-950'
                        : 'bg-[#FAF7F2] border border-[#E7E1D6] text-slate-600';
                  const ini = (p.name || 'M').trim().slice(0, 2).toUpperCase();
                  return `
                    <div class="p-3 rounded-2xl transition-all duration-300 flex flex-col sm:flex-row sm:items-center gap-3 ${
                      idx === 0 ? 'live-row-rank1' : 'live-row-card'
                    }">
                      <div class="flex items-center gap-2.5 sm:w-56 shrink-0 min-w-0">
                        <span class="w-7 h-7 rounded-xl font-display text-xs font-extrabold flex items-center justify-center shrink-0 ${rankStyle}">#${idx + 1}</span>
                        <span class="w-8 h-8 rounded-full text-white font-display text-[11px] font-extrabold flex items-center justify-center shrink-0" style="background:${p.color || '#1D4ED8'}">${ini}</span>
                        <div class="min-w-0">
                          <div class="flex items-center gap-1.5">
                            <span class="text-xs sm:text-sm font-extrabold text-slate-900 truncate">${p.name}</span>
                            ${(hpGameMode === 'tug' || hpGameMode === 'rocket') && p.team ? `<span class="px-1.5 py-0.5 rounded text-[9px] font-extrabold text-white shrink-0" style="background:${p.team === 'red' ? '#D62828' : '#1D4ED8'}">${p.team === 'red' ? 'Merah' : 'Biru'}</span>` : ''}
                            ${p.climbed ? '<span class="text-[10px] font-extrabold text-emerald-500">▲</span>' : ''}
                          </div>
                          <div class="live-row-meta text-[10px] font-semibold text-slate-500">
                            ${p.done ? 'Selesai ✓' : `Mengerjakan ${answered}/${totalQ}`} · ${p.correct} benar
                          </div>
                        </div>
                      </div>

                      <!-- Dual-Segment Real-Time Accuracy Bar (Emerald Correct + Coral Wrong + Recessed Dark/Light Track!) -->
                      <div class="flex-1 flex items-center gap-2.5 min-w-0">
                        <span class="px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold shrink-0 tabular-nums ${
                          (p.streak || 0) >= 2 ? 'live-streak-hot' : 'live-streak-cold'
                        }">🔥 ${p.streak || 0}</span>
                        <div class="flex-1 h-3.5 rounded-full live-bar-track overflow-hidden flex">
                          <div class="h-full bg-emerald-500 transition-all duration-500" style="width:${okPct}%"></div>
                          <div class="h-full bg-[#E5484D] transition-all duration-500" style="width:${wrongPct}%"></div>
                        </div>
                      </div>

                      <div class="flex items-center justify-between sm:justify-end gap-3 sm:w-32 shrink-0">
                        <div class="text-right">
                          <div class="live-row-pts font-display text-sm sm:text-base font-extrabold text-slate-900 tabular-nums">${(p.points || 0).toLocaleString('id-ID')}</div>
                          <div class="live-row-meta text-[9.5px] font-bold text-slate-400">poin live</div>
                        </div>
                        <button type="button" onclick="SorakClassroom.removeLivePlayer('${p.id}')" class="w-6 h-6 rounded-lg bg-[#FAF7F2] hover:bg-[#FFF1F2] text-slate-400 hover:text-[#D62828] text-[11px] font-bold cursor-pointer" title="Keluarkan dari room">✕</button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : `
              <div class="p-7 rounded-2xl bg-[#FAF7F2] border border-dashed border-[#DFDCD3] text-center space-y-2.5">
                <div class="font-display text-base font-extrabold text-slate-900">Menunggu Murid Masuk ke Room ${codeFormatted}</div>
                <p class="text-xs text-slate-500 max-w-md mx-auto">
                  Begitu murid memasukkan kode <b>${codeFormatted}</b> atau kamu klik <b>▶ Simulasi Kelas Live (8 Murid)</b>, bar akurasi hijau/merah &amp; peringkat langsung bergerak real-time di sini!
                </p>
                <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button type="button" onclick="SorakClassroom.toggleLiveDemoSim()" class="btn-tactile px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-xs font-extrabold cursor-pointer">▶ Lihat Simulasi 8 Murid Real-Time</button>
                  <a href="${localTabUrl}" target="_blank" rel="noopener" class="px-4 py-2 rounded-xl bg-white border border-[#E7E1D6] hover:border-[#1D4ED8] text-xs font-extrabold text-slate-700">Buka Layar HP Murid (Tab Baru) ↗</a>
                </div>
              </div>
            `}
          ` : `
            <!-- Live Per-Question Diagnostic Analytics Tab -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
              ${qStats.map(qs => `
                <div class="p-3 rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6]">
                  <div class="flex items-center justify-between gap-2 mb-1">
                    <span class="text-[11px] font-extrabold text-slate-800">Soal #${qs.idx} ${qs.level ? `· ${qs.level}` : ''}</span>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      qs.pct === null ? 'bg-slate-100 text-slate-500'
                        : qs.pct >= 70 ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-[#FFF1F2] text-[#D62828]'
                    }">${qs.pct === null ? 'Belum dijawab' : `${qs.pct}% Benar (${qs.ok}/${qs.totalAns})`}</span>
                  </div>
                  <div class="text-xs font-semibold text-slate-600 line-clamp-2 mb-2">${qs.q}</div>
                  <div class="w-full h-2 rounded-full bg-slate-200/75 overflow-hidden">
                    <div class="h-full ${qs.pct !== null && qs.pct < 60 ? 'bg-[#E5484D]' : 'bg-emerald-500'} transition-all duration-500" style="width:${qs.pct || 0}%"></div>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>

        <!-- Secondary Grid: Bagikan Link & Undangan Grup (Left 7) + Rekap Nilai Permanen (Right 5) -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div class="lg:col-span-7 module-card p-5 space-y-3.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="font-display text-sm font-extrabold text-slate-900">Bagikan Undangan &amp; Pengaturan Room</div>
              <a href="${localTabUrl}" target="_blank" rel="noopener" class="text-xs font-extrabold text-[#1D4ED8] hover:underline">Uji 2 Layar (Tab Murid) ↗</a>
            </div>
            <div class="p-3 rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] flex flex-wrap items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="text-[10px] font-bold text-slate-400">Link Join Langsung</div>
                <div class="font-display text-xs sm:text-sm font-extrabold text-[#1D4ED8] truncate">${shareUrl}</div>
              </div>
              <button type="button" id="copyLinkOnlyBtn" class="btn-tactile shrink-0 px-3 py-1.5 rounded-xl bg-[#131722] text-white text-[11px] font-extrabold cursor-pointer">Salin Link</button>
            </div>
            <div>
              <div class="flex items-center justify-between mb-1">
                <label for="customInviteMsg" class="text-[11px] font-extrabold text-slate-600">Teks Undangan Grup WA Kelas (Bisa Diedit)</label>
                <button type="button" onclick="SorakClassroom.resetInviteDraft()" class="text-[11px] font-bold text-slate-400 hover:text-[#1D4ED8] cursor-pointer">Reset Teks</button>
              </div>
              <textarea id="customInviteMsg" rows="2" oninput="SorakClassroom.updateInviteDraft(this.value)" class="w-full rounded-xl border border-[#DFDCD3] bg-[#FFFDF9] p-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-[#1D4ED8]">${customInviteDraft}</textarea>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label class="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input type="checkbox" id="antiCheatToggle" ${antiCheatShuffle ? 'checked' : ''} onchange="SorakClassroom.toggleAntiCheat(this.checked)" class="w-4 h-4 accent-[#1D4ED8] rounded cursor-pointer" />
                <span>Acak Urutan Soal (Anti-Nyontek)</span>
              </label>
              <button type="button" id="copyWaLinkBtn" class="btn-tactile px-4 py-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E3A8A] text-white font-extrabold text-xs cursor-pointer">
                Salin Undangan Grup WA
              </button>
            </div>
            ${!pro && total > playable.length ? `
              <div class="p-3 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 text-xs">
                <span class="font-bold text-[#A61B1B]">Standar: 10 soal &amp; maks 10 murid live. Buka 30 soal &amp; 50 murid sekelas di Pro.</span>
                <button type="button" onclick="openPaywallSheet('link-hp')" class="shrink-0 px-3 py-1.5 rounded-lg bg-[#D62828] text-white font-extrabold text-[11px] cursor-pointer">Buka Pro Rp 14.999</button>
              </div>
            ` : ''}
            ${renderViralBadge()}
          </div>

          <div class="lg:col-span-5 module-card p-5">
            <div class="flex items-center justify-between gap-2 mb-3">
              <div>
                <div class="text-[10.5px] font-extrabold text-emerald-700">Riwayat Nilai Terkumpul</div>
                <div class="font-display text-sm font-extrabold text-slate-900">Rekap Nilai Kelas (${records.length})</div>
              </div>
            </div>
            <div class="space-y-1.5 max-h-52 overflow-y-auto pr-1">
              ${records.map((r, i) => `
                <div class="flex items-center justify-between px-3 py-2 rounded-xl border text-xs ${
                  r.isNew ? 'bg-emerald-50 border-emerald-300' : 'bg-[#FFFDF9] border-[#E7E1D6]'
                }">
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="w-5 h-5 rounded-full text-[10px] font-extrabold flex items-center justify-center shrink-0 ${
                      i === 0 ? 'bg-[#D62828] text-white' : i === 1 ? 'bg-[#1D4ED8] text-white' : 'bg-slate-200 text-slate-700'
                    }">${i + 1}</span>
                    <div class="min-w-0">
                      <div class="font-bold text-slate-800 truncate">${r.name}</div>
                      <div class="text-[10px] text-slate-400">${r.correct}/${r.total} benar · ${r.time}</div>
                    </div>
                  </div>
                  <span class="font-display text-sm font-extrabold text-emerald-700 shrink-0">${r.score}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    const cCode = document.getElementById('copyCodeQuickBtn');
    if (cCode) cCode.onclick = () => {
      SorakSound.tap();
      navigator.clipboard?.writeText(liveRoomCode).catch(() => {});
      showToast(`Kode Room ${codeFormatted} disalin!`);
    };
    const cLink = document.getElementById('copyLinkOnlyBtn');
    if (cLink) cLink.onclick = () => {
      SorakSound.tap();
      navigator.clipboard?.writeText(shareUrl).catch(() => {});
      showToast('Link HP Murid disalin!');
    };
    const cWa = document.getElementById('copyWaLinkBtn');
    if (cWa) cWa.onclick = () => {
      SorakSound.tap();
      const ta = document.getElementById('customInviteMsg');
      const finalMsg = (ta && ta.value.trim()) || customInviteDraft;
      navigator.clipboard?.writeText(finalMsg).catch(() => {});
      showToast('Teks undangan grup WA disalin!');
    };
  }

  function updateInviteDraft(val) { customInviteDraft = val; }

  function resetInviteDraft() {
    if (!linkPack) return;
    SorakSound.tap();
    const liveOrigin = canUseCloudRealtime() ? window.location.origin : 'https://sorakin-2xu.pages.dev';
    const shareUrl = `${liveOrigin}/?room=${liveRoomCode}`;
    customInviteDraft = getDefaultInviteText(linkPack, shareUrl);
    const ta = document.getElementById('customInviteMsg');
    if (ta) ta.value = customInviteDraft;
  }

  function toggleAntiCheat(val) {
    antiCheatShuffle = !!val;
    publishRoomState(linkPack);
    showToast(antiCheatShuffle ? 'Anti-Nyontek aktif: urutan soal diacak per HP.' : 'Urutan soal standar aktif.');
  }

  function renderExportScoreWidget(scopeId = 'hp') {
    const pro = SorakBilling.isPro();
    return `
      <div class="relative inline-block" data-export-wrap>
        <button type="button" onclick="SorakClassroom.toggleExportMenu('${scopeId}', event)" class="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] sm:text-xs font-extrabold shadow-xs cursor-pointer whitespace-nowrap">
          <!-- Cute Kawaii Smiling Clipboard Export Mascot SVG! -->
          <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none">
            <rect x="4" y="4" width="16" height="17" rx="4" fill="#ECFDF5" stroke="#065F46" stroke-width="1.8"/>
            <rect x="8.5" y="2" width="7" height="4" rx="1.8" fill="#34D399" stroke="#065F46" stroke-width="1.5"/>
            <circle cx="9.2" cy="10.8" r="1.1" fill="#065F46"/>
            <circle cx="14.8" cy="10.8" r="1.1" fill="#065F46"/>
            <path d="M9.8 13.6 Q12 15.5 14.2 13.6" stroke="#065F46" stroke-width="1.5" stroke-linecap="round" fill="none"/>
            <circle cx="7.4" cy="12.2" r="1" fill="#FB7185" opacity="0.7"/>
            <circle cx="16.6" cy="12.2" r="1" fill="#FB7185" opacity="0.7"/>
            <path d="M12 16.5 L12 19.2 M10.2 17.7 L12 19.4 L13.8 17.7" stroke="#059669" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <span>Unduh Rekap Nilai</span>
          <span class="text-[10px] opacity-90">▾</span>
        </button>
        <div id="exportMenu-${scopeId}" class="hidden absolute right-0 mt-2 w-64 rounded-2xl bg-white border border-emerald-200 shadow-xl p-2 z-50 text-left anim-in">
          <div class="flex items-center justify-between px-2.5 py-1.5 border-b border-[#E7E1D6] mb-1">
            <span class="text-[10.5px] font-extrabold text-emerald-700">Pilih Format Unduhan</span>
            ${!pro ? '<span class="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[9.5px] font-extrabold">Pro</span>' : '<span class="text-[9.5px] font-bold text-slate-400">4 Format</span>'}
          </div>
          <button type="button" onclick="SorakClassroom.exportScores('pdf')" class="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-emerald-50 text-left cursor-pointer transition">
            <span class="w-7 h-7 rounded-lg bg-[#FFF1F2] border border-[#FECDD3] text-[#D62828] font-display text-[10px] font-extrabold flex items-center justify-center shrink-0">PDF</span>
            <div class="min-w-0">
              <div class="text-xs font-extrabold text-slate-900">Laporan PDF Resmi</div>
              <div class="text-[10px] text-slate-500 truncate">Siap cetak &amp; lampiran SPJ</div>
            </div>
          </button>
          <button type="button" onclick="SorakClassroom.exportScores('word')" class="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-emerald-50 text-left cursor-pointer transition">
            <span class="w-7 h-7 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] font-display text-[10px] font-extrabold flex items-center justify-center shrink-0">DOC</span>
            <div class="min-w-0">
              <div class="text-xs font-extrabold text-slate-900">Microsoft Word (.doc)</div>
              <div class="text-[10px] text-slate-500 truncate">Bisa diedit di Word &amp; Docs</div>
            </div>
          </button>
          <button type="button" onclick="SorakClassroom.exportScores('excel')" class="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-emerald-50 text-left cursor-pointer transition">
            <span class="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-display text-[10px] font-extrabold flex items-center justify-center shrink-0">XLS</span>
            <div class="min-w-0">
              <div class="text-xs font-extrabold text-slate-900">Microsoft Excel (.xls)</div>
              <div class="text-[10px] text-slate-500 truncate">Tabel rapi + rata-rata kelas</div>
            </div>
          </button>
          <button type="button" onclick="SorakClassroom.exportScores('csv')" class="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-emerald-50 text-left cursor-pointer transition">
            <span class="w-7 h-7 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 font-display text-[10px] font-extrabold flex items-center justify-center shrink-0">CSV</span>
            <div class="min-w-0">
              <div class="text-xs font-extrabold text-slate-900">Data Mentah (.csv)</div>
              <div class="text-[10px] text-slate-500 truncate">Ringan untuk Dapodik &amp; Sheets</div>
            </div>
          </button>
        </div>
      </div>
    `;
  }

  function closeAllExportMenus() {
    document.querySelectorAll('[id^="exportMenu-"]').forEach(el => el.classList.add('hidden'));
  }

  function toggleExportMenu(scopeId, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    SorakSound.tap();
    const target = document.getElementById(`exportMenu-${scopeId}`);
    if (!target) return;
    const willShow = target.classList.contains('hidden');
    closeAllExportMenus();
    if (willShow) target.classList.remove('hidden');
  }

  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('click', (e) => {
      if (!e.target || !e.target.closest || !e.target.closest('[data-export-wrap]')) closeAllExportMenus();
    });
  }

  function getGradePredicate(score) {
    if (score >= 90) return 'A (Sangat Baik)';
    if (score >= 75) return 'B (Baik)';
    if (score >= 60) return 'C (Cukup)';
    return 'D (Perlu Bimbingan)';
  }

  function exportScores(format = 'excel') {
    closeAllExportMenus();
    if (!SorakBilling.isPro()) { openPaywallSheet('export-' + format); return; }
    const records = loadRecords();
    const acc = SorakBilling.getAccount();
    const topik = (linkPack && linkPack.topik) || (typeof SorakApp !== 'undefined' && SorakApp.activePack && SorakApp.activePack.topik) || 'Evaluasi Kelas';
    const avg = records.length ? Math.round(records.reduce((s, r) => s + r.score, 0) / records.length) : 0;
    const todayStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const slug = `Rekap-Nilai-SorakIN-${liveRoomCode}`;

    if (format === 'pdf') {
      const overlay = document.getElementById('printOverlay');
      if (overlay) {
        overlay.innerHTML = `
          <div class="max-w-3xl mx-auto bg-white p-6 sm:p-10 text-slate-900">
            <div class="no-print flex items-center justify-between pb-4 mb-6 border-b border-slate-200">
              <button type="button" onclick="SorakClassroom.closePrint()" class="px-4 py-2 rounded-xl bg-slate-100 font-bold text-xs cursor-pointer">← Tutup</button>
              <button type="button" onclick="window.print()" class="btn-tactile px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-extrabold text-xs cursor-pointer">Cetak / Simpan Laporan PDF</button>
            </div>
            <div class="border-b-2 border-slate-900 pb-4 mb-5 flex justify-between items-start gap-3">
              <div>
                <div class="text-xs font-extrabold text-emerald-700">Laporan Rekap Nilai Kelas</div>
                <h1 class="text-2xl font-extrabold mt-0.5">${topik}</h1>
                <div class="text-xs text-slate-600 mt-1">${acc.schoolName} · Pengajar: <b>${acc.teacherName}</b></div>
              </div>
              <div class="text-right text-xs text-slate-500">
                <div>Tanggal: <b>${todayStr}</b></div>
                <div>Rata-Rata Kelas: <b class="text-emerald-700">${avg}</b></div>
              </div>
            </div>
            <table class="w-full text-xs border-collapse mb-6">
              <thead>
                <tr class="bg-emerald-50 text-emerald-950">
                  <th class="border border-slate-300 px-3 py-2 text-center">No</th>
                  <th class="border border-slate-300 px-3 py-2 text-left">Nama Siswa</th>
                  <th class="border border-slate-300 px-3 py-2 text-center">Benar</th>
                  <th class="border border-slate-300 px-3 py-2 text-center">Nilai</th>
                  <th class="border border-slate-300 px-3 py-2 text-left">Predikat</th>
                  <th class="border border-slate-300 px-3 py-2 text-center">Waktu</th>
                </tr>
              </thead>
              <tbody>
                ${records.map((r, i) => `
                  <tr>
                    <td class="border border-slate-300 px-3 py-2 text-center font-bold">${i + 1}</td>
                    <td class="border border-slate-300 px-3 py-2 font-bold">${r.name}</td>
                    <td class="border border-slate-300 px-3 py-2 text-center">${r.correct}/${r.total}</td>
                    <td class="border border-slate-300 px-3 py-2 text-center font-extrabold text-emerald-700">${r.score}</td>
                    <td class="border border-slate-300 px-3 py-2">${getGradePredicate(r.score)}</td>
                    <td class="border border-slate-300 px-3 py-2 text-center text-slate-500">${r.time}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
            <div class="flex justify-between items-end pt-4 text-xs text-slate-600">
              <div>Diterbitkan otomatis oleh <b>SorakIN.</b></div>
              <div class="text-center">
                <div>${acc.city ? acc.city + ', ' : ''}${todayStr}</div>
                <div class="mt-12 font-bold text-slate-900 border-t border-slate-400 pt-1">${acc.teacherName}</div>
              </div>
            </div>
          </div>
        `;
        overlay.classList.remove('hidden');
      }
      SorakSound.bell();
      showToast('Laporan Rekap Nilai PDF siap dicetak / disimpan!');
      return;
    }

    const triggerDownload = (content, mime, ext, label) => {
      const blob = new Blob([content], { type: mime });
      if (typeof URL !== 'undefined' && URL.createObjectURL) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${slug}.${ext}`;
        a.click();
        URL.revokeObjectURL(url);
      }
      SorakSound.bell();
      showToast(`File Rekap Nilai (${label}) berhasil diunduh!`);
    };

    if (format === 'word') {
      const wordHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>Rekap Nilai ${topik}</title><style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#111}h2{color:#047857;margin-bottom:2px}table{border-collapse:collapse;width:100%;margin-top:12px}th{background:#059669;color:#fff;padding:6px 8px;border:1px solid #047857;text-align:left}td{padding:6px 8px;border:1px solid #cbd5e1}</style></head><body><h2>Rekap Nilai Kelas — ${topik}</h2><p><b>Sekolah:</b> ${acc.schoolName} &nbsp;|&nbsp; <b>Guru:</b> ${acc.teacherName} &nbsp;|&nbsp; <b>Tanggal:</b> ${todayStr} &nbsp;|&nbsp; <b>Rata-Rata:</b> ${avg}</p><table><thead><tr><th>Peringkat</th><th>Nama Siswa</th><th>Benar</th><th>Nilai</th><th>Predikat</th><th>Waktu</th></tr></thead><tbody>${records.map((r, i) => `<tr><td>${i + 1}</td><td><b>${r.name}</b></td><td>${r.correct}/${r.total}</td><td><b>${r.score}</b></td><td>${getGradePredicate(r.score)}</td><td>${r.time}</td></tr>`).join('')}</tbody></table><p style="margin-top:18px;font-size:9.5pt;color:#64748b">Diekspor otomatis melalui SorakIN. (Soal Kelas Interaktif Indonesia)</p></body></html>`;
      triggerDownload('\ufeff' + wordHtml, 'application/msword;charset=utf-8', 'doc', 'Microsoft Word .doc');
      return;
    }

    if (format === 'excel') {
      const xlsHtml = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"><style>th{background:#059669;color:#ffffff;font-weight:bold;border:1px solid #047857}td{border:1px solid #cbd5e1}</style></head><body><table><tr><th colspan="6" style="font-size:13pt;text-align:left">Rekap Nilai SorakIN — ${topik} (${acc.schoolName})</th></tr><tr><td colspan="6">Pengajar: ${acc.teacherName} | Tanggal: ${todayStr} | Rata-Rata Kelas: ${avg}</td></tr><tr><th>Peringkat</th><th>Nama Siswa</th><th>Benar</th><th>Total Soal</th><th>Nilai</th><th>Predikat</th></tr>${records.map((r, i) => `<tr><td>${i + 1}</td><td>${r.name}</td><td>${r.correct}</td><td>${r.total}</td><td><b>${r.score}</b></td><td>${getGradePredicate(r.score)}</td></tr>`).join('')}</table></body></html>`;
      triggerDownload('\ufeff' + xlsHtml, 'application/vnd.ms-excel;charset=utf-8', 'xls', 'Microsoft Excel .xls');
      return;
    }

    // Default: UTF-8 BOM CSV
    const rows = [['Peringkat', 'Nama Siswa', 'Benar', 'Total Soal', 'Nilai', 'Predikat', 'Waktu']];
    records.forEach((r, idx) => rows.push([idx + 1, r.name, r.correct, r.total, r.score, getGradePredicate(r.score), r.time]));
    const csv = '\ufeff' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    triggerDownload(csv, 'text/csv;charset=utf-8;', 'csv', 'CSV .csv');
  }

  function exportScoresCSV() { return exportScores('csv'); }

  function enterStudentSim(standaloneRoom = null) {
    SorakSound.tap();
    simOpen = true;
    simStandaloneFlag = !!standaloneRoom;
    simIdx = 0;
    simRight = 0;
    simName = '';
    simResult = null;
    simBuzzed = false;
    simBuzzerResult = null;
    simBuzzStart = performance.now();
    simLastReactMs = 0;
    if (standaloneRoom) {
      linkPack = standaloneRoom;
      liveRoomCode = standaloneRoom.code || liveRoomCode;
      if (standaloneRoom.hpMode) setHpGameMode(standaloneRoom.hpMode);
      const base = [...standaloneRoom.questions];
      // In Buzzer AirConsole mode, keep exact question order synced with Teacher Operator's qIdx!
      simQuestions = (standaloneRoom.shuffle && hpGameMode !== 'buzzer') ? base.sort(() => Math.random() - 0.5) : base;
      connectRoomSocket(liveRoomCode, 'student');
    } else {
      const base = [...getPlayable(linkPack)];
      simQuestions = (antiCheatShuffle && hpGameMode !== 'buzzer') ? base.sort(() => Math.random() - 0.5) : base;
      // Launch directly into intimate Full-Screen Cinema Theater Mode (zero outer dashboard clutter!)
      if (typeof enterCinemaRoom === 'function') enterCinemaRoom();
    }
    const target = standaloneRoom ? document.getElementById('standaloneStudentStage') : document.getElementById('classroomStage');
    drawStudentSim(target, !!standaloneRoom);
  }

  function pressSimBuzzer(isStandalone = false) {
    const st = loadBuzzerSession();
    if (isStandalone && st.status !== 'open') return;
    const reactMs = Math.max(95, st.openedAt ? Math.round(Date.now() - st.openedAt) : Math.round(performance.now() - simBuzzStart));
    simBuzzed = true;
    simLastReactMs = reactMs;

    // Single-device sim: always ensure current question's buzzer round is cleanly open before locking THIS question!
    if (!isStandalone && st.status !== 'open') {
      st.qIdx = simIdx;
      st.status = 'open';
      st.winner = null;
      st.lockedOutTeams = [];
      st.signals = [];
      st.openedAt = Date.now() - reactMs;
      saveBuzzerSession(st, 'BUZZER_OPEN');
    }
    const payload = { id: simPlayerId || ('phone-' + Date.now()), name: simName || 'Murid', team: simTeam, reactMs };
    if (isStandalone) {
      if (liveChannel) liveChannel.postMessage({ type: 'BUZZER_PRESS_REQ', payload });
      if (sendRoomWs({ type: 'BUZZER_PRESS_REQ', payload })) {
        // Let authoritative Durable Object resolve the exact first-arrived phone across all 40+ devices!
        const target = document.getElementById('standaloneStudentStage');
        if (target) drawStudentSim(target, true);
        return;
      }
    }
    receiveLiveBuzzerPress(payload);

    const target = isStandalone ? document.getElementById('standaloneStudentStage') : document.getElementById('classroomStage');
    drawStudentSim(target, isStandalone);
  }

  function nextSimBuzzerRound() {
    SorakSound.tap();
    simIdx++;
    simBuzzed = false;
    simBuzzerResult = null;
    simLastReactMs = 0;
    simBuzzStart = performance.now();
    // Fresh Family-100 buzzer race for the NEXT question! Zero carryover from previous question!
    const st = loadBuzzerSession();
    st.qIdx = simIdx % Math.max(1, simQuestions.length);
    st.status = 'open';
    st.openedAt = Date.now();
    st.winner = null;
    st.lockedOutTeams = [];
    st.signals = [];
    st.verdict = '';
    st.verdictTone = 'neutral';
    saveBuzzerSession(st, 'BUZZER_OPEN');
    const target = simStandaloneFlag ? document.getElementById('standaloneStudentStage') : document.getElementById('classroomStage');
    drawStudentSim(target, simStandaloneFlag);
  }

  function drawStudentSim(container, isStandalone = false) {
    const pro = isStandalone ? !!(linkPack && linkPack.isPro) : SorakBilling.isPro();
    const stageArg = isStandalone ? 'true' : 'false';

    if (!simName) {
      container.innerHTML = `
        <div class="module-card max-w-md mx-auto p-6 border-[#131722] anim-in">
          <div class="flex items-center justify-between mb-3">
            <span class="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[11px] font-extrabold">Gabung Room Murid</span>
            ${!isStandalone ? `<button type="button" onclick="SorakClassroom.exitStudentSim()" class="text-xs font-bold text-slate-400 hover:text-slate-700 cursor-pointer">✕ Tutup</button>` : ''}
          </div>
          <div class="mb-2">${brandWordmark('text-xl')}</div>
          <h3 class="font-display text-xl font-extrabold text-slate-900 mb-1">${linkPack.topik}</h3>
          <p class="text-xs text-slate-500 mb-4">${linkPack.jenjang.split(' ')[0]} · ${simQuestions.length} Soal · Setiap jawaban langsung update ke Peringkat Live proyektor!</p>
          <div class="space-y-3 mb-4">
            <div>
              <label for="simRoomCodeInput" class="block text-xs font-extrabold text-slate-600 mb-1">1. Kode Room (6 Digit)</label>
              <input id="simRoomCodeInput" type="text" value="${formatRoomCode(liveRoomCode)}" placeholder="Contoh: 482 910" class="w-full rounded-xl border border-[#DFDCD3] px-3.5 py-2.5 font-display text-lg font-extrabold tracking-[0.16em] text-center outline-none focus:border-[#1D4ED8]" />
            </div>
            <div>
              <label for="simMuridInput" class="block text-xs font-extrabold text-slate-600 mb-1">2. Nama Kamu</label>
              <input id="simMuridInput" type="text" value="Bintang Pratama" class="w-full rounded-xl border border-[#DFDCD3] px-3.5 py-3 text-sm font-bold outline-none focus:border-[#1D4ED8]" />
            </div>
            ${(hpGameMode === 'tug' || hpGameMode === 'rocket' || hpGameMode === 'buzzer') ? `
              <div>
                <div class="block text-xs font-extrabold text-slate-600 mb-1">3. Pilih Tim Skuad Kamu</div>
                <div class="grid grid-cols-${SorakSquad.getActiveTeamIds().length === 3 && hpGameMode === 'buzzer' ? '3' : '2'} gap-2">
                  <button type="button" onclick="SorakClassroom.setSimTeam('red', ${stageArg})" class="py-2.5 rounded-xl border-2 text-xs font-extrabold cursor-pointer transition ${
                    simTeam === 'red' ? 'bg-[#D62828] border-[#D62828] text-white' : 'bg-[#FFF1F2] border-[#FECDD3] text-[#D62828]'
                  }">Tim Merah</button>
                  <button type="button" onclick="SorakClassroom.setSimTeam('blue', ${stageArg})" class="py-2.5 rounded-xl border-2 text-xs font-extrabold cursor-pointer transition ${
                    simTeam === 'blue' ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white' : 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]'
                  }">Tim Biru</button>
                  ${SorakSquad.getActiveTeamIds().length === 3 && hpGameMode === 'buzzer' ? `
                    <button type="button" onclick="SorakClassroom.setSimTeam('gray', ${stageArg})" class="py-2.5 rounded-xl border-2 text-xs font-extrabold cursor-pointer transition ${
                      simTeam === 'gray' ? 'bg-[#475569] border-[#475569] text-white' : 'bg-[#F1F5F9] border-[#CBD5E1] text-[#475569]'
                    }">Tim Abu</button>
                  ` : ''}
                </div>
              </div>
            ` : ''}
          </div>
          <button type="button" onclick="SorakClassroom.startSimQuiz(${stageArg})" class="btn-tactile w-full py-3.5 rounded-xl bg-[#D62828] hover:bg-[#A61B1B] text-white font-extrabold text-sm cursor-pointer">
            Masuk Room &amp; Main Sekarang →
          </button>
          ${!pro ? `<div class="text-center text-[10px] font-bold text-slate-400 mt-4">Disajikan oleh ${brandWordmark('text-[11px]')}</div>` : ''}
        </div>
      `;
      return;
    }

    if (simIdx >= simQuestions.length) {
      if (!simResult) simResult = submitLiveScore(simName, simRight, simQuestions.length);
      SorakSound.win();
      confettiBurst();
      container.innerHTML = `
        <div class="module-card max-w-md mx-auto p-6 text-center anim-in">
          <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-extrabold mb-3">
            <span>✓ Nilai otomatis masuk ke Dashboard Guru!</span>
          </div>
          <div class="font-display text-5xl font-extrabold text-[#1D4ED8] mb-1">${simResult.rec.score}</div>
          <div class="text-xs font-bold text-slate-600 mb-4">${simName} · Benar ${simRight} dari ${simQuestions.length} soal</div>

          <div class="p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] mb-5 flex items-center justify-around text-center">
            <div>
              <div class="text-[11px] font-bold text-slate-400">Peringkat Live</div>
              <div class="font-display text-lg font-extrabold text-[#D62828]">#${simResult.rank} dari ${simResult.totalStudents}</div>
            </div>
            <div class="h-8 w-px bg-[#E7E1D6]"></div>
            <div>
              <div class="text-[11px] font-bold text-slate-400">Status Pengumpulan</div>
              <div class="font-display text-sm font-extrabold text-emerald-700">Tersimpan · ${simResult.rec.time}</div>
            </div>
          </div>

          ${!isStandalone ? `
            <button type="button" onclick="SorakClassroom.exitStudentSim()" class="btn-tactile w-full py-3 rounded-xl bg-[#1D4ED8] text-white font-extrabold text-xs cursor-pointer">
              Lihat Nilai di Papan Rekap Guru →
            </button>
          ` : `
            <div class="text-xs font-semibold text-slate-500">Cek tab Dashboard Guru — nilaimu baru saja muncul otomatis di sana!</div>
          `}
        </div>
      `;
      return;
    }

    const bzActive = hpGameMode === 'buzzer' ? loadBuzzerSession() : null;
    const displayIdx = (hpGameMode === 'buzzer' && isStandalone && bzActive)
      ? (bzActive.qIdx % Math.max(1, simQuestions.length))
      : simIdx;
    const q = simQuestions[displayIdx];
    const pct = Math.round((displayIdx / Math.max(1, simQuestions.length)) * 100);
    const liveList = loadLivePlayers();
    const myRank = Math.max(1, liveList.findIndex(p => p.id === simPlayerId) + 1);
    container.innerHTML = `
      <div class="module-card max-w-md mx-auto p-5 anim-in">
        <div class="flex items-center justify-between text-xs font-bold text-slate-500 mb-2">
          <span>${simName} · Soal ${displayIdx + 1}/${simQuestions.length}</span>
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-[10px] font-extrabold">Live #${myRank} · 🔥${simStreak}</span>
            ${!isStandalone ? `<button type="button" onclick="SorakClassroom.exitStudentSim()" class="text-[#D62828] font-extrabold cursor-pointer">Keluar</button>` : ''}
          </div>
        </div>
        <div class="w-full h-2 rounded-full bg-slate-100 overflow-hidden mb-4">
          <div class="h-full bg-[#1D4ED8] rounded-full transition-all" style="width:${pct}%"></div>
        </div>
        <h3 class="font-display text-lg font-extrabold text-slate-900 leading-snug mb-4 whitespace-pre-line">${q.q}</h3>
        ${hpGameMode === 'buzzer' ? (() => {
          const bz = bzActive || loadBuzzerSession();
          const tm = SorakSquad.TEAM_META[simTeam] || SorakSquad.TEAM_META.red;
          const teamBtnCol = simTeam === 'red' ? 'bg-[#D62828] hover:bg-[#A61B1B] border-[#991B1B]'
            : simTeam === 'blue' ? 'bg-[#1D4ED8] hover:bg-[#1E3A8A] border-[#1E3A8A]'
            : 'bg-[#334155] hover:bg-[#1E293B] border-[#0F172A]';

          // MODE A: Single-Device Preview (!isStandalone) — TRUE Per-Question Family 100 Buzzer Race!
          // Every single question #1..#30 MUST start at the Giant Buzzer button first, NEVER carrying over lock from Q#1!
          if (!isStandalone) {
            if (simBuzzerResult) {
              return `
                <div class="space-y-3 anim-in">
                  <div class="p-4 rounded-2xl border ${simBuzzerResult.ok ? 'bg-emerald-50 border-emerald-300 text-emerald-950' : 'bg-[#FFF1F2] border-[#FECDD3] text-[#A61B1B]'}">
                    <div class="font-display text-base font-extrabold mb-1">
                      ${simBuzzerResult.ok ? `✓ Benar! +${simBuzzerResult.pts} Poin (${tm.name})` : `✕ Belum Tepat — Kunci: ${simBuzzerResult.correctText}`}
                    </div>
                    ${simBuzzerResult.hint ? `<div class="text-xs font-semibold opacity-90">${simBuzzerResult.hint}</div>` : ''}
                  </div>
                  <div class="flex items-center justify-between gap-2 pt-1">
                    <span class="text-[11px] font-bold text-slate-500">Siap rebutan buzzer soal berikutnya?</span>
                    <button type="button" onclick="SorakClassroom.nextSimBuzzerRound()" class="btn-tactile ml-auto shrink-0 px-5 py-2.5 rounded-xl bg-[#131722] text-white text-xs font-extrabold cursor-pointer">
                      Ronde Berikutnya →
                    </button>
                  </div>
                </div>
              `;
            }
            if (simBuzzed) {
              return `
                <div class="space-y-3 text-center py-1 anim-in">
                  <div class="p-3.5 rounded-2xl bg-emerald-50 border-2 border-emerald-500">
                    <div class="text-[10.5px] font-extrabold text-emerald-700 mb-0.5">📡 SINYAL TERKUNCI DI OPERATOR GURU!</div>
                    <div class="font-display text-xl font-extrabold text-emerald-950">🎯 Kamu Tercepat di Soal #${displayIdx + 1}!</div>
                    <div class="text-xs font-bold text-emerald-800 mt-0.5">Waktu Buzzer: ${(simLastReactMs / 1000).toFixed(2)} detik — Pilih jawaban sekarang!</div>
                  </div>
                  <div class="space-y-2 text-left">
                    ${q.opts.map((o, i) => `
                      <button type="button" onclick="SorakClassroom.pickSimAns(${i}, false)" class="btn-tactile w-full text-left px-4 py-3 rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] hover:border-[#1D4ED8] font-bold text-sm text-slate-800 cursor-pointer">
                        <b class="mr-2 text-[#D62828]">${['A', 'B', 'C', 'D'][i]}.</b>${o}
                      </button>
                    `).join('')}
                  </div>
                </div>
              `;
            }
            return `
              <div class="space-y-3 text-center py-2">
                <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-extrabold">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>Rebutan Soal #${displayIdx + 1} · ${tm.name}
                </div>
                <button type="button" onclick="SorakClassroom.pressSimBuzzer(false)" class="btn-tactile buzzer-radar-pulse w-full py-9 rounded-3xl border-b-4 text-white cursor-pointer ${teamBtnCol}">
                  <div class="font-display text-2xl sm:text-3xl font-extrabold">⚡ Tekan Buzzer!</div>
                  <div class="text-xs font-bold opacity-90 mt-1">Setiap soal rebutan baru — tekan secepat mungkin!</div>
                </button>
              </div>
            `;
          }

          // MODE B: Real Multi-Device / Multi-Tab Student Phone (?join=CODE&mode=buzzer) — 100% Synced with Teacher Operator!
          const isMeWinner = bz.status === 'locked' && bz.winner && bz.winner.id === simPlayerId;
          const isOtherWinner = bz.status === 'locked' && bz.winner && bz.winner.id !== simPlayerId;
          const myTeamLockedOut = (bz.lockedOutTeams || []).includes(simTeam);
          const isStealRound = (bz.lockedOutTeams || []).length > 0 && !myTeamLockedOut;

          if (bz.status === 'resolved') {
            return `
              <div class="p-5 rounded-2xl border text-center space-y-2 ${bz.verdictTone === 'good' ? 'bg-emerald-50 border-emerald-300' : 'bg-[#FFF1F2] border-[#FECDD3]'}">
                <div class="text-xs font-extrabold ${bz.verdictTone === 'good' ? 'text-emerald-800' : 'text-[#A61B1B]'}">${bz.verdict || 'Ronde soal ini selesai!'}</div>
                <div class="text-[11px] font-semibold text-slate-500">Menunggu Guru Operator klik <b>Ronde Berikutnya</b> untuk rebutan soal selanjutnya...</div>
              </div>
            `;
          }
          if (isMeWinner) {
            return `
              <div class="space-y-3 text-center py-2 anim-in">
                <div class="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-500">
                  <div class="text-[11px] font-extrabold text-emerald-700 mb-1">📡 SINYAL TERKUNCI DI OPERATOR GURU!</div>
                  <div class="font-display text-2xl font-extrabold text-emerald-950">🎯 Kamu Tercepat di Soal #${displayIdx + 1}!</div>
                  <div class="text-xs font-bold text-emerald-800 mt-1">Waktu Buzzer: ${(bz.winner.reactMs / 1000).toFixed(2)} detik · Pilih atau sebutkan jawabanmu!</div>
                </div>
                <div class="space-y-2 text-left">
                  ${q.opts.map((o, i) => `
                    <button type="button" onclick="SorakClassroom.pickSimAns(${i}, true)" class="btn-tactile w-full text-left px-4 py-3 rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] hover:border-[#1D4ED8] font-bold text-sm text-slate-800 cursor-pointer">
                      <b class="mr-2 text-[#D62828]">${['A', 'B', 'C', 'D'][i]}.</b>${o}
                    </button>
                  `).join('')}
                </div>
              </div>
            `;
          }
          if (isOtherWinner) {
            const wm = SorakSquad.TEAM_META[bz.winner.team] || SorakSquad.TEAM_META.red;
            return `
              <div class="p-5 rounded-2xl bg-slate-100 border border-slate-300 text-center space-y-1.5">
                <div class="text-xs font-extrabold text-slate-500">🔒 Kalah Cepat di Soal #${displayIdx + 1}</div>
                <div class="font-display text-lg font-extrabold text-slate-900">${bz.winner.name} (${wm.name}) Lebih Cepat!</div>
                <div class="text-xs font-semibold text-slate-500">Refleks ${(bz.winner.reactMs / 1000).toFixed(2)} dtk · Siap-siap jika jawabannya salah (kesempatan rebut)!</div>
              </div>
            `;
          }
          if (myTeamLockedOut) {
            return `
              <div class="p-5 rounded-2xl bg-[#FFF1F2] border border-[#FECDD3] text-center space-y-1">
                <div class="font-display text-base font-extrabold text-[#A61B1B]">🔒 ${tm.name} Terkunci di Soal #${displayIdx + 1}</div>
                <div class="text-xs font-semibold text-slate-600">Timmu sudah gagal di soal ini — bersiap untuk rebutan baru di Soal #${displayIdx + 2}!</div>
              </div>
            `;
          }
          if (bz.status === 'ready') {
            return `
              <div class="p-5 rounded-2xl bg-[#FAF7F2] border border-[#E7E1D6] text-center space-y-2">
                <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-extrabold">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>Terhubung ke Operator Guru · ${tm.name}
                </span>
                <div class="font-display text-base font-extrabold text-slate-900">Tangan Siap untuk Soal #${displayIdx + 1}...</div>
                <div class="text-xs text-slate-500">Tombol akan menyala otomatis begitu Guru Operator klik "Buka Kunci Buzzer"!</div>
              </div>
            `;
          }
          return `
            <div class="space-y-3 text-center py-2">
              <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full ${isStealRound ? 'bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E]' : 'bg-emerald-50 border border-emerald-200 text-emerald-700'} text-[10px] font-extrabold">
                <span class="w-1.5 h-1.5 rounded-full ${isStealRound ? 'bg-amber-500' : 'bg-emerald-500'} animate-pulse"></span>${isStealRound ? `KESEMPATAN REBUT POIN! · ${tm.name}` : `Sinyal Aktif Soal #${displayIdx + 1} · ${tm.name}`}
              </div>
              <button type="button" onclick="SorakClassroom.pressSimBuzzer(true)" class="btn-tactile buzzer-radar-pulse w-full py-9 rounded-3xl border-b-4 text-white cursor-pointer ${teamBtnCol}">
                <div class="font-display text-2xl sm:text-3xl font-extrabold">${isStealRound ? '⚡ Rebut Sekarang!' : '⚡ Tekan Buzzer!'}</div>
                <div class="text-xs font-bold opacity-90 mt-1">Kirim sinyal tercepat timmu langsung ke layar Operator Guru</div>
              </button>
            </div>
          `;
        })() : `
          <div class="space-y-2.5">
            ${q.opts.map((o, i) => `
              <button type="button" onclick="SorakClassroom.pickSimAns(${i}, ${stageArg})" class="btn-tactile w-full text-left px-4 py-3.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] hover:border-[#1D4ED8] font-bold text-sm text-slate-800 cursor-pointer">
                <b class="mr-2 text-[#D62828]">${['A', 'B', 'C', 'D'][i]}.</b>${o}
              </button>
            `).join('')}
          </div>
        `}
      </div>
    `;
  }

  function setSimTeam(team, isStandalone = false) {
    SorakSound.tap();
    simTeam = ['red', 'blue', 'gray'].includes(team) ? team : 'red';
    const target = isStandalone ? document.getElementById('standaloneStudentStage') : document.getElementById('classroomStage');
    drawStudentSim(target, isStandalone);
  }

  function startSimQuiz(isStandalone = false) {
    SorakSound.tap();
    const inp = document.getElementById('simMuridInput');
    simName = (inp && inp.value.trim()) || 'Murid Kelas';
    simPlayerId = 'live-' + Date.now();
    simWrong = 0;
    simStreak = 0;
    simPoints = 0;
    simQResults = [];
    simBuzzed = false;
    simBuzzerResult = null;
    simBuzzStart = performance.now();
    if (hpGameMode === 'buzzer') {
      if (!isStandalone) {
        // Fresh clean Family-100 race on Soal #1 (never poisoned by an old locked session!)
        const fresh = defaultBuzzerSession();
        fresh.qIdx = 0;
        fresh.status = 'open';
        fresh.openedAt = Date.now();
        fresh.connected = [{ id: simPlayerId, name: simName, team: simTeam, onlineAt: Date.now() }];
        saveBuzzerSession(fresh, 'BUZZER_OPEN');
      } else {
        registerBuzzerPhone({ id: simPlayerId, name: simName, team: simTeam });
      }
    }
    const playerInit = {
      id: simPlayerId, name: simName, color: simTeam === 'red' ? '#D62828' : simTeam === 'blue' ? '#1D4ED8' : '#475569', team: simTeam,
      correct: 0, wrong: 0, total: simQuestions.length, streak: 0, points: 0, lastReactMs: 0, lastPick: 0, qResults: [], done: false
    };
    if (isStandalone) {
      connectRoomSocket(liveRoomCode, 'student');
      sendRoomWs({ type: 'JOIN_STUDENT', player: playerInit });
    }
    pushLivePlayerProgress(playerInit);
    const target = isStandalone ? document.getElementById('standaloneStudentStage') : document.getElementById('classroomStage');
    drawStudentSim(target, isStandalone);
  }

  function pickSimAns(i, isStandalone = false) {
    // Real Remote Phone in Buzzer AirConsole mode: submit choice straight to Teacher Operator!
    if (hpGameMode === 'buzzer' && isStandalone) {
      if (liveChannel) liveChannel.postMessage({ type: 'BUZZER_ANSWER_REQ', optIdx: i });
      const sentRemote = sendRoomWs({ type: 'BUZZER_ANSWER_REQ', optIdx: i, playerId: simPlayerId });
      if (!sentRemote) judgeBuzzerOperator(false, i);
      const target = document.getElementById('standaloneStudentStage');
      if (target) drawStudentSim(target, true);
      return;
    }

    const curQ = simQuestions[simIdx];
    const ok = i === curQ.ans;
    if (ok) {
      simRight++;
      simStreak++;
      const spd = hpGameMode === 'buzzer' && simLastReactMs ? Math.max(80, Math.round(600 - simLastReactMs * 0.25)) : 0;
      simPoints += 1000 + Math.min(400, simStreak * 100) + spd;
      if (hpGameMode === 'buzzer') addTeamScore(simTeam, 25 + (simLastReactMs < 2500 ? 10 : 0));
      SorakSound.bell();
    } else {
      simWrong++;
      simStreak = 0;
      SorakSound.wrong();
    }
    simQResults.push(ok ? 1 : 0);

    // Single-Device Buzzer Preview: show verdict for THIS question & require pressing Buzzer fresh on the NEXT question!
    if (hpGameMode === 'buzzer') {
      simBuzzed = false;
      simBuzzerResult = {
        ok,
        correctText: curQ.opts[curQ.ans],
        hint: curQ.hint || '',
        pts: ok ? (25 + (simLastReactMs < 2500 ? 10 : 0)) : 0
      };
      const st = loadBuzzerSession();
      st.status = 'resolved';
      st.winner = null;
      st.verdictTone = ok ? 'good' : 'bad';
      st.verdict = ok
        ? `${simName} menjawab BENAR dalam ${(simLastReactMs / 1000).toFixed(2)} dtk! +${simBuzzerResult.pts} Poin.`
        : `${simName} belum tepat. Kunci: ${curQ.opts[curQ.ans]}.`;
      saveBuzzerSession(st, 'BUZZER_STATE');
      pushLivePlayerProgress({
        id: simPlayerId, name: simName, color: simTeam === 'red' ? '#D62828' : simTeam === 'blue' ? '#1D4ED8' : '#475569', team: simTeam,
        correct: simRight, wrong: simWrong, total: simQuestions.length,
        streak: simStreak, points: simPoints, lastReactMs: simLastReactMs, lastPick: i, qResults: [...simQResults],
        done: (simIdx + 1) >= simQuestions.length
      });
      const target = document.getElementById('classroomStage');
      drawStudentSim(target, false);
      return;
    }

    simIdx++;
    simBuzzed = false;
    simBuzzStart = performance.now();
    pushLivePlayerProgress({
      id: simPlayerId, name: simName, color: simTeam === 'red' ? '#D62828' : simTeam === 'blue' ? '#1D4ED8' : '#475569', team: simTeam,
      correct: simRight, wrong: simWrong, total: simQuestions.length,
      streak: simStreak, points: simPoints, lastReactMs: simLastReactMs, lastPick: i, qResults: [...simQResults],
      done: simIdx >= simQuestions.length
    });
    const target = isStandalone ? document.getElementById('standaloneStudentStage') : document.getElementById('classroomStage');
    drawStudentSim(target, isStandalone);
  }

  function exitStudentSim() {
    SorakSound.tap();
    simOpen = false;
    drawStudentLink(document.getElementById('classroomStage'));
  }

  /* ==================== MEKANISME 2: PROYEKTOR / NON-HP (SUPPORTS 2 OR 3 TEAMS + SLOT ROULETTE DRUMROLL!) ==================== */
  let hostPack = null, hostIdx = 0, hostReveal = false, pickedPlayer = null, hostLogged = false;
  let rouletteSpinning = false, rouletteTimer = null;

  function stopHostRoulette() {
    if (rouletteTimer) { clearTimeout(rouletteTimer); rouletteTimer = null; }
    rouletteSpinning = false;
  }

  function mountHost(container, pack) {
    stopHostRoulette();
    hostPack = pack; hostIdx = 0; hostReveal = false; pickedPlayer = null; hostLogged = false;
    ensureValidActiveTeam();
    drawHost(container);
  }

  function drawHost(container) {
    ensureValidActiveTeam();
    const playable = getPlayable(hostPack);
    const total = hostPack.questions.length;
    const pro = SorakBilling.isPro();
    const teamIds = SorakSquad.getActiveTeamIds();

    if (hostIdx >= playable.length) {
      const sorted = [...teamIds].sort((a, b) => scores[b] - scores[a]);
      const isTie = sorted.length >= 2 && scores[sorted[0]] === scores[sorted[1]];
      const winnerName = isTie ? 'Skor Seri!' : `${SorakSquad.TEAM_META[sorted[0]].name} Menang!`;
      const summaryLine = teamIds.map(id => `${SorakSquad.TEAM_META[id].name} ${scores[id]}`).join(' · ');
      if (!hostLogged) {
        hostLogged = true;
        logMatchResult({ mode: 'Proyektor', topik: hostPack.topik, summary: summaryLine, winner: isTie ? 'Seri' : SorakSquad.TEAM_META[sorted[0]].name });
      }
      SorakSound.win(); confettiBurst();
      container.innerHTML = `
        <div class="module-card max-w-xl mx-auto p-6 sm:p-8 text-center anim-in">
          <div class="inline-block px-3 py-1 rounded-full bg-[#FFF1F2] text-[#D62828] text-xs font-extrabold mb-2">Pertandingan Selesai</div>
          <h2 class="font-display text-3xl font-extrabold text-slate-900 mb-2">${winnerName}</h2>
          <p class="text-sm text-slate-600 mb-6">${summaryLine} (${playable.length} soal selesai).</p>
          ${!pro && total > playable.length ? `
            <div class="p-4 rounded-2xl bg-[#FFF1F2] border border-[#FECDD3] mb-4 text-left">
              <div class="font-extrabold text-xs text-[#A61B1B] mb-1">Masih ada ${total - playable.length} soal siap tampil!</div>
              <div class="text-xs text-slate-600 mb-3">Aktifkan SorakIN Pro (Rp 14.999/bln) untuk membuka penuh ${total} soal di kelas &amp; tampilan bebas lencana.</div>
              <button type="button" onclick="openPaywallSheet('host-done')" class="btn-tactile w-full py-2.5 rounded-xl bg-[#D62828] text-white font-extrabold text-xs cursor-pointer">Buka Penuh ${total} Soal — Rp 14.999</button>
            </div>
          ` : ''}
          <button type="button" onclick="SorakClassroom.restartHost()" class="btn-tactile px-6 py-3 rounded-xl bg-[#1D4ED8] text-white font-extrabold text-sm cursor-pointer">Main Ulang Dari Soal #1</button>
        </div>
      `;
      return;
    }

    const q = playable[hostIdx];
    const tm = SorakSquad.TEAM_META[activeTeam];
    const teamBg = activeTeam === 'red' ? 'bg-[#D62828] hover:bg-[#A61B1B]'
      : activeTeam === 'blue' ? 'bg-[#1D4ED8] hover:bg-[#1E3A8A]'
      : 'bg-[#475569] hover:bg-[#334155]';

    container.innerHTML = `
      <div class="anim-in">
        ${renderScoreBar()}

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div class="lg:col-span-8 module-card p-5 sm:p-7">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="px-2.5 py-1 rounded-full bg-[#FFF1F2] text-[#D62828] border border-[#FECDD3] text-[11px] font-extrabold">
                  Cerdas Cermat · Layar Kelas · Soal ${hostIdx + 1}/${playable.length}
                </span>
                ${q.level ? `<span class="px-2 py-0.5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-[10px] font-extrabold">${q.level}</span>` : ''}
              </div>
              <span class="text-xs font-extrabold ${tm.text}">Giliran: ${tm.name}</span>
            </div>

            <h3 class="font-playful text-xl sm:text-3xl font-bold text-[#131722] leading-snug mb-5">${q.q}</h3>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              ${q.opts.map((opt, idx) => {
                const isAns = idx === q.ans;
                const style = hostReveal && isAns
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-extrabold ring-2 ring-emerald-200'
                  : 'border-[#E7E1D6] bg-[#FFFDF9] text-slate-800 font-semibold';
                return `
                  <div class="px-4 py-3.5 rounded-2xl border text-sm sm:text-base flex items-center justify-between gap-2 ${style}">
                    <span><b class="mr-2 text-[#1D4ED8]">${['A', 'B', 'C', 'D'][idx]}.</b>${opt}</span>
                    ${hostReveal && isAns ? '<span class="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold shrink-0">Benar</span>' : ''}
                  </div>
                `;
              }).join('')}
            </div>

            ${hostReveal && q.hint ? `
              <div class="mt-4 p-3.5 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs sm:text-sm font-semibold text-[#1E3A8A]">
                <b>Pembahasan:</b> ${q.hint}
              </div>
            ` : ''}

            ${renderViralBadge()}
          </div>

          <div class="lg:col-span-4 module-card p-4 sm:p-5 space-y-3">
            <div class="flex items-center justify-between">
              <div class="text-xs font-extrabold text-slate-500">Kontrol Guru</div>
              <button type="button" onclick="SorakSquad.openMatchLineup(SorakApp.activePack)" class="text-[11px] font-extrabold text-[#1D4ED8] hover:underline cursor-pointer">Line-Up (VS) ★</button>
            </div>

            <div id="hostRouletteWindow" class="p-3 rounded-2xl bg-[#FFFDF9] border-2 border-[#E7E1D6] space-y-2.5 transition-all">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[10.5px] font-extrabold ${tm.text}">Slot Undi Penjawab · ${tm.name}</span>
                <span id="hostRouletteStatus" class="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold ${
                  pickedPlayer ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500'
                }">${pickedPlayer ? '🎯 Terpilih!' : 'Siap Diundi'}</span>
              </div>

              <!-- 3-Row Vertical Tension Slot-Roulette Reel -->
              <div class="rounded-xl bg-[#FAF7F2] border border-[#E7E1D6] p-2 overflow-hidden relative">
                <div id="hostSlotPrev" class="text-center text-[10.5px] font-bold text-slate-400 opacity-45 truncate h-4 leading-4 select-none">
                  ${pickedPlayer ? '···' : 'Siapa ya yang kena?'}
                </div>
                <div id="hostSlotCenter" class="my-1 px-2.5 py-2 rounded-xl bg-white border-2 border-[#131722]/15 shadow-xs flex items-center justify-between gap-2">
                  <span class="text-[#D62828] font-extrabold text-xs shrink-0">▸</span>
                  <div class="flex items-center gap-2 min-w-0 flex-1 justify-center">
                    <div id="hostStudentAvatar" class="shrink-0">${pickedPlayer ? SorakSquad.renderAvatarHTML(pickedPlayer, 'w-8 h-8') : ''}</div>
                    <div id="hostStudentOut" class="text-sm font-extrabold text-slate-900 truncate">${pickedPlayer ? `${pickedPlayer.name} (#${pickedPlayer.jersey})` : 'Tekan Acak Nama!'}</div>
                  </div>
                  <span class="text-[#D62828] font-extrabold text-xs shrink-0">◂</span>
                </div>
                <div id="hostSlotNext" class="text-center text-[10.5px] font-bold text-slate-400 opacity-45 truncate h-4 leading-4 select-none">
                  ${pickedPlayer ? '···' : 'Deg-degan bareng kelas!'}
                </div>
              </div>

              <button type="button" id="hostPickBtn" onclick="SorakClassroom.pickStudent()" class="btn-tactile w-full py-2.5 rounded-xl bg-[#131722] hover:bg-slate-800 text-white text-xs font-extrabold cursor-pointer">
                🎲 Putar Slot Acak Nama
              </button>
            </div>

            <button type="button" onclick="SorakClassroom.toggleHostReveal()" class="btn-tactile w-full py-2.5 rounded-xl bg-white border border-slate-300 text-slate-800 font-extrabold text-xs cursor-pointer">
              ${hostReveal ? 'Sembunyikan Kunci' : 'Tampilkan Kunci & Pembahasan'}
            </button>

            <button type="button" onclick="SorakClassroom.awardHost(true)" class="btn-tactile w-full py-3.5 rounded-xl ${teamBg} text-white font-extrabold text-sm cursor-pointer">
              Benar! +10 ${tm.name}
            </button>

            <div class="flex justify-end pt-1">
              <button type="button" onclick="SorakClassroom.awardHost(false)" class="btn-tactile ml-auto px-4 py-2.5 rounded-xl bg-[#131722] text-white font-extrabold text-xs cursor-pointer">
                Ronde Berikutnya →
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function pickStudent() {
    if (rouletteSpinning) return;
    stopHostRoulette();
    const teamList = SorakSquad.getTeam(activeTeam);
    const fullSquad = SorakSquad.getSquad();
    const targetPool = teamList.length ? teamList : fullSquad;
    if (!targetPool.length) return;

    // Pick final winner (avoid exact back-to-back repeat if >= 2 candidates!)
    const eligible = targetPool.length > 1 && pickedPlayer
      ? targetPool.filter(p => p.id !== pickedPlayer.id)
      : targetPool;
    const finalWinner = eligible[Math.floor(Math.random() * eligible.length)] || targetPool[0];

    // Visual reel always has >= 4 exciting entries so students feel genuine slot-machine suspense!
    const visualReel = [...targetPool];
    fullSquad.forEach(s => { if (!visualReel.some(v => v.id === s.id)) visualReel.push(s); });
    if (visualReel.length < 3) {
      ['Alya', 'Raka', 'Nadia', 'Dimas'].forEach((nm, i) => {
        if (!visualReel.some(v => v.name === nm)) visualReel.push({ id: 'decoy-' + i, name: nm, jersey: i + 7, team: activeTeam });
      });
    }

    const totalSteps = 22;
    let step = 0;
    let cursor = Math.floor(Math.random() * visualReel.length);
    rouletteSpinning = true;

    const winEl = document.getElementById('hostRouletteWindow');
    const stEl = document.getElementById('hostRouletteStatus');
    const btnEl = document.getElementById('hostPickBtn');
    if (winEl) winEl.classList.remove('roulette-winner-lock');
    if (stEl) {
      stEl.textContent = '🥁 Deg-degan...';
      stEl.className = 'px-2 py-0.5 rounded-full text-[9.5px] font-extrabold bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] animate-pulse';
    }
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = '🥁 Mengundi Penjawab...'; }

    function tickReel() {
      const out = document.getElementById('hostStudentOut');
      const av = document.getElementById('hostStudentAvatar');
      const prevEl = document.getElementById('hostSlotPrev');
      const nextEl = document.getElementById('hostSlotNext');
      const centerEl = document.getElementById('hostSlotCenter');
      if (!out) { stopHostRoulette(); return; }

      const isFinal = step >= totalSteps;
      const curItem = isFinal ? finalWinner : visualReel[cursor % visualReel.length];
      const prevItem = visualReel[(cursor - 1 + visualReel.length) % visualReel.length];
      const nextItem = visualReel[(cursor + 1) % visualReel.length];

      out.textContent = `${curItem.name} (#${curItem.jersey})`;
      if (av) av.innerHTML = SorakSquad.renderAvatarHTML(curItem, 'w-8 h-8');
      if (prevEl) prevEl.textContent = `${prevItem.name} (#${prevItem.jersey})`;
      if (nextEl) nextEl.textContent = `${nextItem.name} (#${nextItem.jersey})`;
      if (centerEl && centerEl.classList) {
        centerEl.classList.remove('roulette-tick-bump');
        void centerEl.offsetWidth;
        centerEl.classList.add('roulette-tick-bump');
      }

      if (isFinal) {
        rouletteSpinning = false;
        rouletteTimer = null;
        pickedPlayer = finalWinner;
        if (SorakSound.rouletteReveal) SorakSound.rouletteReveal();
        else SorakSound.bell();
        confettiBurst();
        if (winEl) winEl.classList.add('roulette-winner-lock');
        if (stEl) {
          stEl.textContent = '🎯 Terpilih Menjawab!';
          stEl.className = 'px-2 py-0.5 rounded-full text-[9.5px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200';
        }
        if (btnEl) { btnEl.disabled = false; btnEl.textContent = '🎲 Putar Slot Lagi'; }
        showToast(`🎯 Terpilih menjawab: ${finalWinner.name} (#${finalWinner.jersey})!`);
        return;
      }

      const progress = step / totalSteps;
      if (SorakSound.rouletteTick) SorakSound.rouletteTick(progress);
      else SorakSound.tick();
      step++;
      cursor++;
      // Realistic suspenseful exponential slowdown (42ms fast blur -> 360ms dramatic final ticks!)
      const delay = Math.round(42 + Math.pow(progress, 2.75) * 320);
      rouletteTimer = setTimeout(tickReel, delay);
    }

    tickReel();
  }

  function toggleHostReveal() { SorakSound.tap(); hostReveal = !hostReveal; drawHost(document.getElementById('classroomStage')); }

  function awardHost(isCorrect) {
    stopHostRoulette();
    if (isCorrect) { addTeamScore(activeTeam, 10); SorakSound.bell(); confettiBurst(); } else { SorakSound.wrong(); }
    advanceActiveTeam();
    hostIdx++; hostReveal = false; pickedPlayer = null;
    drawHost(document.getElementById('classroomStage'));
  }

  function restartHost() { stopHostRoulette(); SorakSound.tap(); hostIdx = 0; hostReveal = false; pickedPlayer = null; hostLogged = false; resetScores(); drawHost(document.getElementById('classroomStage')); }

  /* ==================== MODE 3: KOTAK MISTERI ==================== */
  let boxPack = null, boxes = [];

  function mountBoxes(container, pack) {
    boxPack = pack;
    ensureValidActiveTeam();
    const pro = SorakBilling.isPro();
    const playable = [...getPlayable(pack)].sort(() => Math.random() - 0.5);
    const count = pro ? Math.min(30, Math.max(10, playable.length)) : Math.min(10, playable.length);
    const bonusIdx = count >= 5 ? Math.floor(Math.random() * count) : -1;
    let qCursor = 0;
    boxes = Array.from({ length: count }, (_, i) => {
      if (i === bonusIdx) return { kind: 'bonus', pts: 20, text: 'Kotak Bintang! +20 Poin gratis untuk tim yang sedang giliran.', opened: false };
      const data = playable[qCursor % playable.length];
      qCursor++;
      return { kind: 'q', data, opened: false };
    });
    drawBoxes(container);
  }

  function drawBoxes(container) {
    const pro = SorakBilling.isPro();
    const total = boxPack.questions.length;
    const gridCls = boxes.length > 20
      ? 'grid-cols-3 sm:grid-cols-6 lg:grid-cols-10 gap-2 sm:gap-2.5'
      : boxes.length > 10
        ? 'grid-cols-4 sm:grid-cols-5 lg:grid-cols-5 gap-2.5'
        : 'grid-cols-2 sm:grid-cols-5 gap-3';
    const tileH = boxes.length > 20
      ? 'h-[82px] sm:h-[96px]'
      : boxes.length > 10
        ? 'h-[92px] sm:h-[104px]'
        : 'h-[112px] sm:h-[132px]';
    const numSz = boxes.length > 20 ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl';

    container.innerHTML = `
      <div class="anim-in">
        ${renderScoreBar()}
        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 class="font-display text-lg font-extrabold text-slate-900">Kotak Misteri (${boxes.length} Kotak)</h3>
            <p class="text-xs text-slate-500">Suruh murid sebut angka 1–${boxes.length} di depan layar proyektor — semua kotak terlihat utuh dalam 1 layar.</p>
          </div>
          <button type="button" onclick="SorakClassroom.resetBoxes()" class="px-3 py-1.5 rounded-xl bg-white border border-[#E7E1D6] text-xs font-extrabold text-[#1D4ED8] cursor-pointer">Acak Ulang</button>
        </div>

        <div class="grid ${gridCls}">
          ${boxes.map((b, i) => {
            const mod = i % 10;
            const tone = mod < 5 ? 'bg-[#D62828] text-white border-[#A61B1B]'
              : mod < 9 ? 'bg-[#1D4ED8] text-white border-[#1E3A8A]'
              : 'bg-[#475569] text-white border-[#334155]';
            return `
              <button type="button" onclick="SorakClassroom.openBox(${i})" ${b.opened ? 'disabled' : ''} class="box-tile btn-tactile rounded-2xl p-2.5 ${tileH} flex flex-col items-center justify-center border cursor-pointer ${
                b.opened ? 'bg-slate-200 text-slate-400 border-slate-300 opacity-50 cursor-default' : tone
              }">
                <span class="font-playful ${numSz} font-bold leading-none">${i + 1}</span>
                <span class="text-[10px] font-bold mt-1 opacity-85">${b.opened ? 'Terbuka' : 'Pilih'}</span>
              </button>
            `;
          }).join('')}
        </div>

        ${!pro && total > boxes.length ? `
          <div class="mt-4 module-card p-4 border-[#D62828] bg-[#FFF1F2] flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
            <div class="text-xs font-bold text-[#A61B1B]">Tersedia 10 kotak. Buka penuh <b>${total} kotak</b> sekelas di SorakIN Pro cuma Rp 14.999/bln.</div>
            <button type="button" onclick="openPaywallSheet('boxes')" class="btn-tactile shrink-0 px-4 py-2 rounded-xl bg-[#D62828] text-white text-xs font-extrabold cursor-pointer">Buka ${total} Kotak</button>
          </div>
        ` : ''}
      </div>
    `;
  }

  function openBox(idx) {
    const b = boxes[idx];
    if (!b || b.opened) return;
    b.opened = true; SorakSound.tap();
    const modal = document.getElementById('boxModal');
    const card = document.getElementById('boxModalCard');
    modal.classList.remove('hidden'); modal.classList.add('flex');
    const tm = SorakSquad.TEAM_META[activeTeam];

    if (b.kind === 'bonus') {
      addTeamScore(activeTeam, b.pts); SorakSound.win(); confettiBurst();
      card.innerHTML = `<div class="text-center py-3"><div class="text-xs font-extrabold text-[#D62828] mb-1">Kotak #${idx + 1}</div><h3 class="font-playful text-2xl font-bold text-slate-900 mb-4">${b.text}</h3><button type="button" onclick="SorakClassroom.closeBox(true)" class="btn-tactile px-6 py-3 rounded-xl bg-[#1D4ED8] text-white font-extrabold text-sm cursor-pointer">Lanjut →</button></div>`;
    } else {
      const q = b.data;
      card.innerHTML = `
        <div>
          <div class="flex items-center justify-between gap-2 text-xs font-extrabold mb-2">
            <span class="text-[#D62828]">Kotak #${idx + 1} (+20 Poin)</span>
            <div class="flex items-center gap-2">
              <span class="${tm.text}">Giliran: ${tm.name}</span>
              <button type="button" id="boxCancelBtn" onclick="SorakClassroom.cancelBox(${idx})" class="w-6 h-6 rounded-md bg-slate-100 text-slate-500 hover:text-slate-900 font-bold text-xs cursor-pointer" title="Batalkan pilihan kotak">✕</button>
            </div>
          </div>
          <h3 class="font-playful text-xl font-bold text-slate-900 leading-snug mb-4">${q.q}</h3>
          <div id="boxOpts" class="space-y-2">
            ${q.opts.map((o, i) => `
              <button type="button" onclick="SorakClassroom.answerBox(${idx}, ${i})" class="btn-tactile w-full text-left px-4 py-3 rounded-xl bg-[#FFFDF9] border border-[#E7E1D6] hover:border-[#1D4ED8] font-bold text-sm text-slate-800 cursor-pointer">
                <b class="mr-2 text-[#1D4ED8]">${['A', 'B', 'C', 'D'][i]}.</b>${o}
              </button>
            `).join('')}
          </div>
          <div id="boxFb" class="hidden mt-4 p-3.5 rounded-xl text-center"></div>
        </div>
      `;
    }
  }

  function answerBox(boxIdx, picked) {
    const cancelBtn = document.getElementById('boxCancelBtn');
    if (cancelBtn) cancelBtn.classList.add('hidden');
    const q = boxes[boxIdx].data;
    const opts = document.getElementById('boxOpts');
    const fb = document.getElementById('boxFb');
    Array.from(opts.querySelectorAll('button')).forEach((btn, i) => {
      btn.disabled = true;
      if (i === q.ans) btn.className = 'w-full text-left px-4 py-3 rounded-xl bg-emerald-50 border-2 border-emerald-600 font-extrabold text-sm text-emerald-900';
      else if (i === picked) btn.className = 'w-full text-left px-4 py-3 rounded-xl bg-rose-50 border border-rose-400 font-bold text-sm text-rose-800 anim-shake';
      else btn.classList.add('opacity-45');
    });
    fb.classList.remove('hidden');
    if (picked === q.ans) {
      addTeamScore(activeTeam, 20); SorakSound.bell(); confettiBurst();
      fb.className = 'mt-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 flex flex-wrap items-center justify-between gap-3 text-left';
      fb.innerHTML = `<div class="font-extrabold text-emerald-900 text-xs sm:text-sm flex-1 min-w-[160px]">Benar! +20 Poin. ${q.hint || ''}</div><button type="button" onclick="SorakClassroom.closeBox(true)" class="btn-tactile ml-auto shrink-0 px-4 py-2 rounded-lg bg-[#131722] text-white text-xs font-extrabold cursor-pointer">Ronde Berikutnya →</button>`;
    } else {
      SorakSound.wrong();
      fb.className = 'mt-4 p-3.5 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] flex flex-wrap items-center justify-between gap-3 text-left';
      fb.innerHTML = `<div class="font-extrabold text-[#A61B1B] text-xs sm:text-sm flex-1 min-w-[160px]">Belum tepat. Kunci: ${q.opts[q.ans]}.</div><button type="button" onclick="SorakClassroom.closeBox(true)" class="btn-tactile ml-auto shrink-0 px-4 py-2 rounded-lg bg-[#131722] text-white text-xs font-extrabold cursor-pointer">Ronde Berikutnya →</button>`;
    }
  }

  function cancelBox(idx) { if (boxes[idx]) boxes[idx].opened = false; closeBox(false); }

  function closeBox(switchTurn) {
    const m = document.getElementById('boxModal');
    if (m) { m.classList.add('hidden'); m.classList.remove('flex'); }
    if (switchTurn) advanceActiveTeam();
    drawBoxes(document.getElementById('classroomStage'));
  }

  function resetBoxes() { SorakSound.tap(); if (boxPack) mountBoxes(document.getElementById('classroomStage'), boxPack); }

  /* ==================== STUDIO BENTUK TIM: MURID NAIK PANGGUNG -> PUTAR RODA TIM ACAK MURNI! ==================== */
  let wAngle = 0, wSpinning = false, wPack = null, activeDraftStudentId = null, lastDraftAnnouncement = '';

  function getDraftWheelSlices() {
    const teamIds = SorakSquad.getActiveTeamIds();
    // 6-slice game-show wheel repeating active teams (Merah/Biru or Merah/Biru/Abu-Abu)
    return teamIds.length === 3
      ? ['red', 'blue', 'gray', 'red', 'blue', 'gray']
      : ['red', 'blue', 'red', 'blue', 'red', 'blue'];
  }

  function getCurrentDraftStudent(waitingPool) {
    if (!waitingPool.length) return null;
    const found = waitingPool.find(s => s.id === activeDraftStudentId);
    return found || waitingPool[0];
  }

  function getWheelPool() {
    const assigned = SorakSquad.getSquad().filter(s => s.team !== 'pool');
    if (['red', 'blue', 'gray'].includes(wheelFilter)) {
      const sub = assigned.filter(s => s.team === wheelFilter);
      return sub.length >= 1 ? sub : assigned;
    }
    return assigned;
  }

  function mountWheel(container, pack) {
    wPack = pack; wSpinning = false;
    const teamCount = SorakSquad.getTeamCount();
    const teamIds = SorakSquad.getActiveTeamIds();
    if (wheelFilter === 'gray' && teamCount === 2) wheelFilter = 'all';

    const squad = SorakSquad.getSquad();
    const waitingPool = SorakSquad.getPool();
    const isDraftMode = waitingPool.length > 0;
    const currentStudent = getCurrentDraftStudent(waitingPool);
    if (currentStudent) activeDraftStudentId = currentStudent.id;
    const counts = { red: squad.filter(s => s.team === 'red').length, blue: squad.filter(s => s.team === 'blue').length, gray: squad.filter(s => s.team === 'gray').length };

    container.innerHTML = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start anim-in">
        <!-- Left 5 Cols: Pure Random Spin Wheel! (No rigged team pre-picker!) -->
        <div class="lg:col-span-5 module-card p-5 sm:p-6 text-center">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span class="px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
              isDraftMode ? 'bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]' : 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]'
            }">
              ${isDraftMode ? `Roda Acak Tim · Sisa ${waitingPool.length} Murid` : 'Roda Undi Penjawab Kelas'}
            </span>
            <button type="button" onclick="switchKelasMechanism('layar')" class="px-2.5 py-1 rounded-xl bg-[#FAF7F2] border border-[#E7E1D6] text-[11px] font-extrabold text-slate-700 hover:border-[#1D4ED8] cursor-pointer">
              ← Main Gim
            </button>
          </div>

          ${isDraftMode && currentStudent ? `
            <!-- Spotlight: Who Is Spinning For Their Random Team Right Now! -->
            <div class="p-3 rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] mb-3 flex items-center justify-center gap-3">
              ${SorakSquad.renderAvatarHTML(currentStudent, 'w-11 h-11')}
              <div class="text-left min-w-0">
                <div class="text-[10.5px] font-extrabold text-[#D62828]">Giliran Diundi Sekarang</div>
                <div class="font-display text-base sm:text-lg font-extrabold text-slate-900 truncate">${currentStudent.name}</div>
                <div class="text-[10.5px] font-semibold text-slate-500">Kira-kira masuk tim mana ya? Putar rodanya!</div>
              </div>
            </div>
          ` : `
            <div class="flex flex-wrap items-center justify-center gap-1 bg-[#FAF7F2] border border-[#E7E1D6] p-1 rounded-xl mb-3">
              <button type="button" onclick="SorakClassroom.setWheelFilter('all')" class="px-2 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${wheelFilter === 'all' ? 'bg-[#131722] text-white' : 'text-slate-600'}">Semua (${squad.length})</button>
              <button type="button" onclick="SorakClassroom.setWheelFilter('red')" class="px-2 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${wheelFilter === 'red' ? 'bg-[#D62828] text-white' : 'text-[#D62828]'}">Merah (${counts.red})</button>
              <button type="button" onclick="SorakClassroom.setWheelFilter('blue')" class="px-2 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${wheelFilter === 'blue' ? 'bg-[#1D4ED8] text-white' : 'text-[#1D4ED8]'}">Biru (${counts.blue})</button>
              ${teamCount === 3 ? `<button type="button" onclick="SorakClassroom.setWheelFilter('gray')" class="px-2 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${wheelFilter === 'gray' ? 'bg-[#475569] text-white' : 'text-[#475569]'}">Abu (${counts.gray})</button>` : ''}
            </div>
          `}

          <div class="relative inline-flex items-center justify-center my-1">
            <div class="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[12px] border-r-[12px] border-t-[19px] border-l-transparent border-r-transparent border-t-[#F59E0B] drop-shadow-sm"></div>
            <canvas id="sorakWheel" width="340" height="340" class="w-[260px] h-[260px] sm:w-[295px] sm:h-[295px] cursor-pointer" onclick="SorakClassroom.spinWheel()"></canvas>
            <button type="button" onclick="SorakClassroom.spinWheel()" class="btn-tactile absolute w-16 h-16 rounded-full bg-white border-2 border-[#131722] font-display font-extrabold text-xs text-slate-900 cursor-pointer">
              Putar!
            </button>
          </div>

          <div id="wheelOut" class="mt-3 p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] text-xs sm:text-sm font-extrabold text-slate-800">
            ${lastDraftAnnouncement || (isDraftMode && currentStudent
              ? `Ketuk <b>Putar!</b> untuk mengacak tim buat <b>${currentStudent.name}</b> — deg-degan bareng sekelas!`
              : 'Semua murid sudah masuk tim! Putar roda untuk undi penjawab acak, atau klik "Undi Ulang Semua".')}
          </div>

          ${renderViralBadge()}
        </div>

        <!-- Right 7 Cols: Step 1 Input Semua Murid -> Daftar Tunggu -> Step 2 Hasil Tim -->
        <div class="lg:col-span-7 module-card p-5 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <h3 class="font-display text-base sm:text-lg font-extrabold text-slate-900">Bentuk Tim Acak Lewat Roda (${teamCount} Tim)</h3>
              <p class="text-xs text-slate-500">1. Masukkan semua nama murid · 2. Tiap murid putar roda tim di kiri biar ketahuan masuk tim mana secara acak!</p>
            </div>
            <div class="flex items-center gap-2 flex-wrap shrink-0">
              <div class="inline-flex bg-[#FAF7F2] border border-[#E7E1D6] p-1 rounded-xl">
                <button type="button" onclick="SorakClassroom.switchTeamCount(2)" class="px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${teamCount === 2 ? 'bg-[#131722] text-white' : 'text-slate-600'}">2 Tim</button>
                <button type="button" onclick="SorakClassroom.switchTeamCount(3)" class="px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${teamCount === 3 ? 'bg-[#131722] text-white' : 'text-slate-600'}">3 Tim</button>
              </div>
              <button type="button" onclick="SorakClassroom.pullAllToPool()" class="px-3 py-2 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] text-xs font-extrabold cursor-pointer">
                Undi Ulang Semua
              </button>
              <button type="button" onclick="SorakClassroom.randomizeWheelTeams()" class="btn-tactile px-3 py-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E3A8A] text-white text-xs font-extrabold cursor-pointer">
                Bagi Cepat
              </button>
            </div>
          </div>

          <!-- Bulk or Single Input straight into Waiting Pool -->
          <div class="p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] space-y-2">
            <div class="text-[11px] font-extrabold text-slate-600">Langkah 1 · Masukkan Nama Murid (Bisa Banyak Sekaligus Pisahkan Koma):</div>
            <div class="flex flex-wrap sm:flex-nowrap gap-2">
              <input id="quickAddName" type="text" placeholder="Contoh: Budi, Siti, Raka, Nadia, Faried..." class="w-full sm:flex-1 min-w-0 rounded-xl border border-[#DFDCD3] bg-white px-3 py-2.5 text-xs font-bold outline-none focus:border-[#1D4ED8]" />
              <button type="button" onclick="SorakClassroom.quickAddToPool()" class="btn-tactile px-4 py-2.5 rounded-xl bg-[#D62828] hover:bg-[#A61B1B] text-white text-xs font-extrabold cursor-pointer shrink-0">+ Masuk Antrean</button>
            </div>

            ${waitingPool.length > 0 ? `
              <div class="pt-2 border-t border-[#E7E1D6]">
                <div class="flex items-center justify-between mb-1.5">
                  <span class="text-[11px] font-extrabold text-[#92400E]">Antrean Undi Tim (${waitingPool.length} Murid)</span>
                  <span class="text-[10px] font-bold text-slate-400">Klik nama murid kalau mau diundi duluan</span>
                </div>
                <div class="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  ${waitingPool.map(s => {
                    const isNext = currentStudent && s.id === currentStudent.id;
                    return `
                      <div class="inline-flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-xl border text-xs font-bold cursor-pointer transition ${
                        isNext ? 'bg-[#FFF1F2] border-[#D62828] text-[#D62828] ring-2 ring-[#FECDD3]' : 'bg-white border-[#FDE68A] text-slate-800 hover:border-[#1D4ED8]'
                      }" onclick="SorakClassroom.pickDraftStudent('${s.id}')">
                        ${SorakSquad.renderAvatarHTML(s, 'w-5 h-5')}
                        <span>${s.name}${isNext ? ' ★' : ''}</span>
                        <button type="button" onclick="event.stopPropagation(); SorakClassroom.removeWheelStudent('${s.id}')" class="text-slate-400 hover:text-[#D62828] font-bold text-[11px] cursor-pointer ml-0.5">✕</button>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            ` : ''}
          </div>

          <!-- Step 2: Live 2 or 3 Column Team Rosters -->
          <div class="grid grid-cols-1 ${teamCount === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3">
            ${teamIds.map(tid => {
              const m = SorakSquad.TEAM_META[tid];
              const members = squad.filter(s => s.team === tid);
              const boxCls = tid === 'red' ? 'bg-[#FFF1F2]/70 border-[#FECDD3]'
                : tid === 'blue' ? 'bg-[#EFF6FF]/70 border-[#BFDBFE]'
                : 'bg-[#F1F5F9]/90 border-[#CBD5E1]';
              const nextTidBtn = teamIds[(teamIds.indexOf(tid) + 1) % teamIds.length];
              const nextMetaBtn = SorakSquad.TEAM_META[nextTidBtn];
              const nextBtnCls = nextTidBtn === 'red' ? 'bg-[#FFF1F2] text-[#D62828]'
                : nextTidBtn === 'blue' ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                : 'bg-[#F1F5F9] text-[#475569]';
              return `
                <div class="p-3 rounded-2xl border ${boxCls}">
                  <div class="text-xs font-extrabold ${m.text} mb-2">${m.name} (${members.length})</div>
                  <div class="space-y-1.5 max-h-52 overflow-y-auto pr-0.5">
                    ${members.length ? members.map(s => `
                      <div class="flex items-center justify-between gap-1.5 p-1.5 rounded-xl bg-white border border-slate-200/80">
                        <div class="flex items-center gap-1.5 min-w-0">
                          ${SorakSquad.renderAvatarHTML(s, 'w-7 h-7')}
                          <span class="text-xs font-bold text-slate-800 truncate">${s.name}${s.captain ? ' ★' : ''}</span>
                        </div>
                        <div class="flex items-center gap-1 shrink-0">
                          <button type="button" onclick="SorakClassroom.moveStudentTeam('${s.id}')" class="px-1.5 py-0.5 rounded ${nextBtnCls} text-[10px] font-extrabold cursor-pointer" title="Pindah ke ${nextMetaBtn.name}">→ ${nextMetaBtn.short}</button>
                          <button type="button" onclick="SorakClassroom.returnToPool('${s.id}')" class="px-1 text-slate-400 hover:text-[#92400E] text-[11px] font-bold cursor-pointer" title="Kembalikan ke Antrean Roda">↺</button>
                          <button type="button" onclick="SorakClassroom.removeWheelStudent('${s.id}')" class="px-1 text-slate-400 hover:text-[#D62828] text-xs font-bold cursor-pointer">✕</button>
                        </div>
                      </div>
                    `).join('') : '<div class="text-[11px] font-semibold text-slate-400 py-4 text-center">Belum ada anggota — putar roda!</div>'}
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="flex items-center justify-between gap-2 pt-1 text-xs">
            <span class="text-slate-500">Mau pasang foto kartun murid untuk Tarik Tambang &amp; Line-Up?</span>
            <button type="button" onclick="switchTab('akun')" class="font-extrabold text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap shrink-0">Upload di Akun →</button>
          </div>
        </div>
      </div>
    `;
    paintWheel();
  }

  function pickDraftStudent(id) {
    SorakSound.tap();
    activeDraftStudentId = id;
    mountWheel(document.getElementById('classroomStage'), wPack);
  }

  function pullAllToPool() {
    SorakSound.tap();
    lastDraftAnnouncement = '';
    activeDraftStudentId = null;
    SorakSquad.sendAllToPool();
    mountWheel(document.getElementById('classroomStage'), wPack);
    showToast('Semua murid masuk ke antrean! Putar roda tim satu per satu.');
  }

  function returnToPool(id) {
    SorakSound.tap();
    SorakSquad.setStudentTeam(id, 'pool');
    activeDraftStudentId = id;
    mountWheel(document.getElementById('classroomStage'), wPack);
  }

  function quickAddToPool() {
    const inp = document.getElementById('quickAddName');
    if (!inp || !inp.value.trim()) { showToast('Ketik minimal 1 nama murid dulu ya.'); return; }
    SorakSound.tap();
    const added = SorakSquad.addToPool(inp.value.trim());
    lastDraftAnnouncement = '';
    mountWheel(document.getElementById('classroomStage'), wPack);
    showToast(`${added.length} murid masuk antrean! Putar roda untuk acak tim.`);
  }

  function switchTeamCount(cnt) {
    SorakSound.tap();
    SorakSquad.setTeamCount(cnt);
    ensureValidActiveTeam();
    mountWheel(document.getElementById('classroomStage'), wPack);
    showToast(`Mode ${cnt} Tim aktif (${cnt === 3 ? 'Merah · Biru · Abu-Abu' : 'Merah · Biru'})!`);
  }

  function setWheelFilter(f) { SorakSound.tap(); wheelFilter = f; mountWheel(document.getElementById('classroomStage'), wPack); }

  function randomizeWheelTeams() {
    SorakSound.tap();
    lastDraftAnnouncement = '';
    SorakSquad.randomizeTeams();
    mountWheel(document.getElementById('classroomStage'), wPack);
    showToast(`Semua murid dibagi acak menjadi ${SorakSquad.getTeamCount()} tim!`);
  }

  function quickAddStudent() { quickAddToPool(); }

  function moveStudentTeam(id) { SorakSound.tap(); SorakSquad.cycleStudentTeam(id); mountWheel(document.getElementById('classroomStage'), wPack); }

  function removeWheelStudent(id) {
    SorakSound.tap();
    if (!SorakSquad.removeStudent(id)) { showToast('Minimal 1 murid tersisa di kelas.'); return; }
    mountWheel(document.getElementById('classroomStage'), wPack);
  }

  function paintWheel() {
    const canvas = document.getElementById('sorakWheel');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const cx = canvas.width / 2, cy = canvas.height / 2, r = cx - 10;
    const isDraftMode = SorakSquad.getPool().length > 0;
    const dark = document.documentElement.classList.contains('dark');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const entries = isDraftMode
      ? getDraftWheelSlices().map((tid, i) => ({
          label: SorakSquad.TEAM_META[tid].name,
          bg: tid === 'red' ? (i < 3 ? '#D62828' : '#C81E1E')
            : tid === 'blue' ? (i < 3 ? '#1D4ED8' : '#1E40AF')
            : (i < 3 ? '#475569' : '#3B4859')
        }))
      : getWheelPool().map((s, i) => ({
          label: s.name.slice(0, 14),
          bg: s.team === 'red' ? (i % 2 === 0 ? '#D62828' : '#B91C1C')
            : s.team === 'blue' ? (i % 2 === 0 ? '#1D4ED8' : '#1E40AF')
            : (i % 2 === 0 ? '#475569' : '#334155')
        }));

    if (!entries.length) return;
    const n = entries.length, arc = (Math.PI * 2) / n;
    for (let i = 0; i < n; i++) {
      const start = wAngle + i * arc;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, start, start + arc); ctx.closePath();
      ctx.fillStyle = entries[i].bg;
      ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = dark ? '#0B0E14' : '#FAF7F2'; ctx.stroke();

      ctx.save(); ctx.translate(cx, cy); ctx.rotate(start + arc / 2);
      ctx.textAlign = 'right'; ctx.fillStyle = '#FFFFFF';
      ctx.font = isDraftMode
        ? '800 15.5px "Fredoka", "Plus Jakarta Sans", sans-serif'
        : `800 ${n > 14 ? 10.5 : 13}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(entries[i].label, r - 18, 5);
      ctx.restore();
    }

    // Crisp Outer Bezel Ring
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = 3.5; ctx.strokeStyle = dark ? 'rgba(248,250,252,0.85)' : '#131722'; ctx.stroke();
  }

  function spinWheel() {
    if (wSpinning) return;
    const waitingPool = SorakSquad.getPool();
    const isDraftMode = waitingPool.length > 0;

    if (isDraftMode) {
      const currentStudent = getCurrentDraftStudent(waitingPool);
      if (!currentStudent) return;
      const slices = getDraftWheelSlices();
      const sliceArc = (Math.PI * 2) / slices.length;

      // Pure random among teams that still have capacity so spin stays genuinely unpredictable yet balanced!
      const teamIds = SorakSquad.getActiveTeamIds();
      const maxCap = Math.ceil(SorakSquad.getSquad().length / teamIds.length);
      let openTeams = teamIds.filter(tid => SorakSquad.getTeam(tid).length < maxCap);
      if (!openTeams.length) openTeams = teamIds;
      const eligibleIdx = slices.map((t, i) => openTeams.includes(t) ? i : -1).filter(i => i >= 0);
      const chosenSliceIdx = eligibleIdx[Math.floor(Math.random() * eligibleIdx.length)];
      const landedTeam = slices[chosenSliceIdx];

      // Compute exact end angle so chosenSliceIdx lands cleanly under the top pointer (1.5 * PI)!
      const withinOffset = (0.2 + Math.random() * 0.6) * sliceArc;
      const targetNorm = chosenSliceIdx * sliceArc + withinOffset;
      const desiredAngleMod = ((Math.PI * 1.5 - targetNorm) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const currentMod = ((wAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const delta = ((desiredAngleMod - currentMod) + Math.PI * 2) % (Math.PI * 2);
      const totalSpin = Math.PI * 2 * (6 + Math.floor(Math.random() * 3)) + delta;

      wSpinning = true;
      const startA = wAngle;
      const t0 = performance.now(); let lastIdx = -1;
      function animDraft(now) {
        const p = Math.min(1, (now - t0) / 2450);
        wAngle = startA + totalSpin * (1 - Math.pow(1 - p, 3.2));
        paintWheel();
        const norm = ((Math.PI * 1.5 - wAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        const idx = Math.floor(norm / sliceArc) % slices.length;
        if (idx !== lastIdx) { SorakSound.tick(); lastIdx = idx; }
        if (p < 1) requestAnimationFrame(animDraft);
        else {
          wSpinning = false;
          SorakSound.bell(); confettiBurst();
          SorakSquad.assignFromPool(currentStudent.id, landedTeam);
          const m = SorakSquad.TEAM_META[landedTeam];
          const updated = SorakSquad.getSquad().find(x => x.id === currentStudent.id) || currentStudent;
          activeDraftStudentId = null;
          lastDraftAnnouncement = `
            <div class="flex items-center justify-center gap-3">
              ${SorakSquad.renderAvatarHTML(updated, 'w-11 h-11')}
              <div class="text-left">
                <div class="text-[11px] font-extrabold ${m.text}">Hasil Putar Roda!</div>
                <div class="font-display text-base font-extrabold text-slate-900">${currentStudent.name} → ${m.name}!</div>
              </div>
            </div>
          `;
          mountWheel(document.getElementById('classroomStage'), wPack);
          showToast(`${currentStudent.name} kena acak masuk ke ${m.name}!`);
        }
      }
      requestAnimationFrame(animDraft);
      return;
    }

    // Post-draft mode: spin student names to call random answerer
    const list = getWheelPool();
    if (!list.length) { showToast('Tambahkan nama murid dulu ya!'); return; }
    wSpinning = true;
    const startA = wAngle, extra = Math.PI * 2 * (5 + Math.random() * 3) + Math.random() * Math.PI * 2;
    const t0 = performance.now(); let lastIdx = -1;
    function anim(now) {
      const p = Math.min(1, (now - t0) / 2200);
      wAngle = startA + extra * (1 - Math.pow(1 - p, 3));
      paintWheel();
      const slice = (Math.PI * 2) / list.length;
      const norm = ((Math.PI * 1.5 - wAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const idx = Math.floor(norm / slice) % list.length;
      if (idx !== lastIdx) { SorakSound.tick(); lastIdx = idx; }
      if (p < 1) requestAnimationFrame(anim);
      else {
        wSpinning = false;
        const picked = list[idx];
        SorakSound.bell(); confettiBurst();
        const out = document.getElementById('wheelOut');
        if (!out) return;
        const pool = getPlayable(wPack);
        const randQ = pool[Math.floor(Math.random() * pool.length)];
        const m = SorakSquad.TEAM_META[picked.team] || SorakSquad.TEAM_META.red;
        out.innerHTML = `
          <div class="flex items-center justify-center gap-3 mb-2">
            ${SorakSquad.renderAvatarHTML(picked, 'w-12 h-12')}
            <div class="text-left">
              <div class="text-[11px] font-extrabold ${m.text}">${m.name} · No. ${picked.jersey}</div>
              <div class="font-display text-lg font-extrabold text-slate-900">Terpilih: ${picked.name}!</div>
            </div>
          </div>
          <div class="text-xs font-semibold text-slate-600 pt-2 border-t border-[#E7E1D6]">${randQ.q} <span class="text-[#1D4ED8] font-bold">(Kunci: ${randQ.opts[randQ.ans]})</span></div>
        `;
      }
    }
    requestAnimationFrame(anim);
  }

  /* ==================== CETAK PDF & WORD SOAL (VERSI MURID TANPA KUNCI · VERSI GURU · KUNCI SAJA · PAKET A/B!) ==================== */
  let printExamState = null;

  function openPrintableExam(pack) {
    if (!SorakBilling.isPro()) { openPaywallSheet('print-pdf'); return; }
    if (typeof SorakAnalytics !== 'undefined') {
      SorakAnalytics.trackPrintPdf({
        mode: 'open_preview',
        questionCount: pack?.questions?.length || 0,
        jenjang: pack?.jenjang || '',
        mapel: pack?.mapel || ''
      });
    }
    printExamState = {
      pack,
      mode: 'student', // 'student' (Tanpa Kunci — aman dibagikan ke murid!) | 'teacher' (Soal + Kunci) | 'keys' (Kunci & Pembahasan Saja)
      shuffleCount: 0,
      questions: pack.questions.map(q => ({ ...q, opts: [...q.opts] }))
    };
    renderPrintableExam();
    document.getElementById('printOverlay').classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
  }

  function setPrintExamMode(mode) {
    if (!printExamState) return;
    SorakSound.tap();
    printExamState.mode = mode;
    renderPrintableExam();
  }

  function shufflePrintExam() {
    if (!printExamState) return;
    SorakSound.tap();
    const list = printExamState.pack.questions.map(q => ({ ...q, opts: [...q.opts] }));
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    printExamState.shuffleCount = (printExamState.shuffleCount || 0) + 1;
    printExamState.questions = list;
    renderPrintableExam();
    showToast(`Urutan soal berhasil diacak (Acak #${printExamState.shuffleCount})!`);
  }

  function resetPrintExamOrder() {
    if (!printExamState) return;
    SorakSound.tap();
    printExamState.shuffleCount = 0;
    printExamState.questions = printExamState.pack.questions.map(q => ({ ...q, opts: [...q.opts] }));
    renderPrintableExam();
    showToast('Kembali ke urutan soal asli.');
  }

  function togglePrintExamVariant() { return shufflePrintExam(); }

  function downloadExamWord() {
    if (!printExamState) return;
    const { pack, mode, shuffleCount, questions } = printExamState;
    const acc = SorakBilling.getAccount();
    const today = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const modeTag = mode === 'student' ? 'Versi-Murid-Tanpa-Kunci' : mode === 'keys' ? 'Kunci-Jawaban' : 'Versi-Guru-Lengkap';
    const orderTag = shuffleCount > 0 ? ` · Urutan Acak #${shuffleCount}` : '';
    const qsHtml = mode === 'keys' ? '' : `
      <table style="width:100%;border:1px solid #64748b;border-collapse:collapse;margin-bottom:16px;font-size:10.5pt">
        <tr><td style="padding:6px 10px;width:55%"><b>Nama Siswa:</b> ___________________________</td><td style="padding:6px 10px"><b>Tanggal:</b> ${today}</td></tr>
        <tr><td style="padding:6px 10px"><b>Kelas / Absen:</b> _________________________</td><td style="padding:6px 10px"><b>Nilai / Paraf:</b> __________________</td></tr>
      </table>
      <ol style="font-size:10.5pt;line-height:1.55">
        ${questions.map(q => `<li style="margin-bottom:10px"><b>${q.q}</b><br>${q.opts.map((o, i) => `${['A', 'B', 'C', 'D'][i]}. ${o}`).join('&nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;')}</li>`).join('')}
      </ol>
    `;
    const keysHtml = mode === 'student' ? '' : `
      <div style="${mode === 'teacher' ? 'page-break-before:always;margin-top:24px;border-top:2px solid #111;padding-top:14px;' : ''}">
        <h3 style="margin-bottom:8px">Kunci Jawaban &amp; Pembahasan${orderTag} (${questions.length} Soal)</h3>
        <ol style="font-size:10pt;line-height:1.5">
          ${questions.map(q => `<li><b>${['A', 'B', 'C', 'D'][q.ans]}. ${q.opts[q.ans]}</b>${q.hint ? ` — <i>${q.hint}</i>` : ''}</li>`).join('')}
        </ol>
      </div>
    `;
    const doc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${pack.topik}</title><style>body{font-family:Calibri,Arial,sans-serif;color:#111}</style></head><body><div style="text-align:center;border-bottom:2px solid #111;padding-bottom:10px;margin-bottom:14px"><div style="font-size:10pt;color:#475569">${acc.schoolName} · Lembar Penilaian Harian / LKPD${orderTag}</div><h2 style="margin:4px 0">${pack.topik}</h2><div style="font-size:10pt">${pack.jenjang} · ${pack.mapel} · ${questions.length} Butir Soal</div></div>${qsHtml}${keysHtml}</body></html>`;
    const blob = new Blob(['\ufeff' + doc], { type: 'application/msword;charset=utf-8' });
    if (typeof URL !== 'undefined' && URL.createObjectURL) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Soal-SorakIN${shuffleCount > 0 ? '-Acak-' + shuffleCount : ''}-${modeTag}.doc`;
      a.click();
      URL.revokeObjectURL(url);
    }
    SorakSound.bell();
    showToast(`File Word (${modeTag.replace(/-/g, ' ')}) berhasil diunduh!`);
  }

  function renderPrintableExam() {
    if (!printExamState) return;
    const { pack, mode, shuffleCount, questions } = printExamState;
    const overlay = document.getElementById('printOverlay');
    const acc = SorakBilling.getAccount();
    const today = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const modeLabel = mode === 'student' ? 'Versi Murid · Tanpa Kunci' : mode === 'keys' ? 'Lembar Kunci & Pembahasan Guru' : 'Versi Guru · Lengkap dengan Kunci';
    const orderTag = shuffleCount > 0 ? ` · Urutan Acak #${shuffleCount}` : '';

    overlay.innerHTML = `
      <div class="max-w-3xl mx-auto bg-white p-6 sm:p-10 text-slate-900">
        <!-- Print Control Bar (Never Appears on Printed PDF!) -->
        <div class="no-print space-y-3 pb-4 mb-6 border-b border-slate-200">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <button type="button" onclick="SorakClassroom.closePrint()" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-xs cursor-pointer">← Kembali</button>
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" onclick="SorakClassroom.shufflePrintExam()" class="px-3.5 py-2 rounded-xl bg-[#FAF7F2] border border-[#E7E1D6] hover:border-[#1D4ED8] text-slate-800 font-extrabold text-xs cursor-pointer">
                🔀 Acak Soal${shuffleCount > 0 ? ` (#${shuffleCount})` : ''}
              </button>
              ${shuffleCount > 0 ? `
                <button type="button" onclick="SorakClassroom.resetPrintExamOrder()" class="px-3 py-2 rounded-xl bg-white border border-[#E7E1D6] text-slate-600 hover:text-slate-900 font-bold text-xs cursor-pointer">
                  Urutan Asli ↺
                </button>
              ` : ''}
              <button type="button" onclick="if (typeof shareSorakinToWhatsApp === 'function') shareSorakinToWhatsApp('print-pdf')" class="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-extrabold text-xs cursor-pointer">
                Bagikan WA ↗
              </button>
              <button type="button" onclick="SorakClassroom.downloadExamWord()" class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs cursor-pointer">
                Unduh Word (.doc)
              </button>
              <button type="button" onclick="if (typeof SorakAnalytics !== 'undefined') SorakAnalytics.trackPrintPdf({ mode: '${mode}', questionCount: ${questions.length}, jenjang: '${String(pack.jenjang || '').replace(/'/g, '')}', mapel: '${String(pack.mapel || '').replace(/'/g, '')}' }); window.print()" class="btn-tactile px-5 py-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E3A8A] text-white font-extrabold text-xs cursor-pointer">
                Cetak / Simpan PDF (${mode === 'keys' ? 'Kunci' : questions.length + ' Soal'})
              </button>
            </div>
          </div>

          <!-- 3-Mode Student / Teacher Version Switcher -->
          <div class="flex flex-wrap items-center justify-between gap-2 p-2 rounded-2xl bg-[#FAF7F2] border border-[#E7E1D6]">
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" onclick="SorakClassroom.setPrintExamMode('student')" class="px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                mode === 'student' ? 'bg-[#131722] text-white shadow-xs' : 'bg-white text-slate-600 hover:text-slate-900 border border-[#E7E1D6]'
              }">
                🙈 Versi Murid (Tanpa Kunci)
              </button>
              <button type="button" onclick="SorakClassroom.setPrintExamMode('teacher')" class="px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                mode === 'teacher' ? 'bg-[#131722] text-white shadow-xs' : 'bg-white text-slate-600 hover:text-slate-900 border border-[#E7E1D6]'
              }">
                👩‍🏫 Versi Guru (+ Kunci)
              </button>
              <button type="button" onclick="SorakClassroom.setPrintExamMode('keys')" class="px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                mode === 'keys' ? 'bg-[#131722] text-white shadow-xs' : 'bg-white text-slate-600 hover:text-slate-900 border border-[#E7E1D6]'
              }">
                🔑 Kunci &amp; Pembahasan Saja
              </button>
            </div>
            <span class="text-[11px] font-bold px-2 ${mode === 'student' ? 'text-emerald-700' : 'text-[#1D4ED8]'}">
              ${mode === 'student' ? '✓ Aman dibagikan / difotokopi untuk murid' : modeLabel}
            </span>
          </div>
        </div>

        <!-- Printed Sheet Header -->
        <div class="border-b-2 border-slate-900 pb-3 mb-5 text-center">
          <div class="text-xs font-extrabold text-slate-500">
            ${acc.schoolName} · ${mode === 'keys' ? 'Kunci Jawaban &amp; Pembahasan Guru' : 'Lembar Penilaian Harian / LKPD'}${orderTag}
          </div>
          <h1 class="text-xl font-extrabold mt-1">${pack.topik}</h1>
          <div class="text-xs font-semibold text-slate-600 mt-0.5">${pack.jenjang} · Mata Pelajaran: ${pack.mapel} · ${questions.length} Butir Soal</div>
        </div>

        ${mode !== 'keys' ? `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs mb-5 p-3 border border-slate-400 rounded-lg">
            <div class="flex items-center gap-1"><b>Nama Siswa:</b> <span class="flex-1 border-b border-slate-400">&nbsp;</span></div>
            <div><b>Tanggal:</b> ${today}</div>
            <div class="flex items-center gap-1"><b>Kelas / Absen:</b> <span class="flex-1 border-b border-slate-400">&nbsp;</span></div>
            <div class="flex items-center gap-1"><b>Nilai / Paraf:</b> <span class="flex-1 border-b border-slate-400">&nbsp;</span></div>
          </div>
          <ol class="space-y-3 text-xs list-decimal pl-5">
            ${questions.map(q => `
              <li class="leading-relaxed">
                <div class="font-bold mb-1">${q.q}</div>
                <div class="grid grid-cols-2 gap-x-4 gap-y-0.5 pl-1">
                  ${q.opts.map((o, i) => `<div>${['A', 'B', 'C', 'D'][i]}. ${o}</div>`).join('')}
                </div>
              </li>
            `).join('')}
          </ol>
        ` : ''}

        ${mode !== 'student' ? `
          <div class="${mode === 'teacher' ? 'mt-8 pt-5 border-t-2 border-slate-900' : ''}" ${mode === 'teacher' ? 'style="page-break-before: always;"' : ''}>
            <h2 class="text-base font-extrabold mb-3">Kunci Jawaban &amp; Pembahasan${orderTag} (${questions.length} Soal)</h2>
            <div class="grid grid-cols-1 ${mode === 'keys' ? '' : 'sm:grid-cols-2'} gap-x-6 gap-y-2.5 text-xs">
              ${questions.map((q, idx) => `
                <div class="${mode === 'keys' ? 'pb-2 border-b border-slate-200' : ''}">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <b>${idx + 1}. ${['A', 'B', 'C', 'D'][q.ans]}</b> — ${q.opts[q.ans]}
                    ${q.level ? `<span class="px-1.5 py-0.5 rounded bg-slate-100 text-[9.5px] font-extrabold text-slate-600">${q.level}</span>` : ''}
                  </div>
                  ${q.hint ? `<div class="text-[10.5px] text-slate-600 mt-0.5 leading-snug"><b>Pembahasan:</b> ${q.hint}</div>` : ''}
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        ${!SorakBilling.isPro() ? `
          <div class="mt-8 pt-3 border-t border-slate-200 flex items-center justify-between text-[9.5px] text-slate-400">
            <span>Disusun dengan <b class="text-slate-500">SorakIN.</b> — Ruang Kuis &amp; Gim Kelas Indonesia</span>
            <span>sorakin-2xu.pages.dev</span>
          </div>
        ` : ''}
      </div>
    `;
  }

  function openKuitansiSPJ() {
    const acc = SorakBilling.getAccount();
    const overlay = document.getElementById('printOverlay');
    const dateStr = acc.activatedAt ? new Date(acc.activatedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : new Date().toLocaleDateString('id-ID');
    const amt = (acc.pricePaid || 14999).toLocaleString('id-ID');
    overlay.innerHTML = `
      <div class="max-w-2xl mx-auto bg-white p-6 sm:p-10 text-slate-900">
        <div class="no-print flex items-center justify-between pb-4 mb-6 border-b border-slate-200">
          <button type="button" onclick="SorakClassroom.closePrint()" class="px-4 py-2 rounded-xl bg-slate-100 font-bold text-xs cursor-pointer">← Tutup</button>
          <button type="button" onclick="window.print()" class="btn-tactile px-5 py-2.5 rounded-xl bg-[#D62828] text-white font-extrabold text-xs cursor-pointer">Cetak / Simpan Kuitansi PDF</button>
        </div>
        <div class="border-2 border-slate-900 rounded-xl p-6">
          <div class="flex justify-between items-start gap-3 border-b border-slate-300 pb-4 mb-4">
            <div>
              <div>${brandWordmark('text-xl')}</div>
              <div class="text-[11px] font-bold text-slate-500">Kuitansi Resmi Media Pembelajaran Digital</div>
            </div>
            <div class="text-right text-xs shrink-0">
              <div>No: <b>${acc.invoiceNo || 'SRKIN-202612-0001'}</b></div>
              <div>Tanggal: ${dateStr}</div>
            </div>
          </div>
          <div class="space-y-2 text-xs mb-5">
            <div class="flex gap-2"><span class="w-28 shrink-0 text-slate-500 font-bold">Terima Dari</span><span>: <b>${acc.teacherName}</b> (${acc.schoolName}${acc.city ? ' · ' + acc.city : ''})</span></div>
            ${acc.email || acc.whatsapp ? `<div class="flex gap-2"><span class="w-28 shrink-0 text-slate-500 font-bold">Kontak</span><span>: ${[acc.whatsapp, acc.email].filter(Boolean).join(' · ')}</span></div>` : ''}
            <div class="flex gap-2"><span class="w-28 shrink-0 text-slate-500 font-bold">Paket</span><span>: <b>${acc.planName}</b></span></div>
            <div class="flex gap-2"><span class="w-28 shrink-0 text-slate-500 font-bold">Pembayaran</span><span>: QRIS Digital — <b>Lunas</b></span></div>
          </div>
          <div class="flex flex-wrap items-end justify-between gap-3 pt-4 border-t border-dashed border-slate-300">
            <div class="px-4 py-2.5 bg-[#FFFDF9] border border-slate-300 rounded-lg shrink-0 whitespace-nowrap">
              <div class="text-[11px] font-bold text-slate-500">Total Dibayar</div>
              <div class="text-xl font-extrabold whitespace-nowrap">Rp ${amt},-</div>
            </div>
            <div class="text-right text-[11px] text-slate-500">
              Diterbitkan otomatis oleh <b>SorakIN.</b> (Soal Kelas Interaktif Indonesia)<br>Sah sebagai lampiran SPJ / administrasi sekolah
            </div>
          </div>
        </div>
      </div>
    `;
    overlay.classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
  }

  function openTeacherCertificate(metrics = {}) {
    const acc = SorakBilling.getAccount();
    const certNo = SorakBilling.ensureCertNo(acc);
    SorakBilling.updateProfile({}); // persist certNo if newly issued
    const overlay = document.getElementById('printOverlay');
    const dateStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const mt = (typeof SorakBilling !== 'undefined' && SorakBilling.MILESTONE_TARGETS) || { packs: 120, questions: 3600, sessions: 200, squad: 150 };
    const packCnt = metrics.packCount || mt.packs;
    const qCnt = metrics.questionCount || mt.questions;
    const sesCnt = metrics.sessionCount || mt.sessions;
    const sqCnt = metrics.squadCount || mt.squad;

    overlay.innerHTML = `
      <div class="max-w-3xl mx-auto bg-white p-6 sm:p-10 text-slate-900">
        <div class="no-print flex items-center justify-between pb-4 mb-6 border-b border-slate-200">
          <button type="button" onclick="SorakClassroom.closePrint()" class="px-4 py-2 rounded-xl bg-slate-100 font-bold text-xs cursor-pointer">← Tutup</button>
          <button type="button" onclick="window.print()" class="btn-tactile px-5 py-2.5 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white font-extrabold text-xs cursor-pointer">Cetak / Simpan Sertifikat PDF</button>
        </div>

        <div class="relative border-[4px] border-double border-[#D97706] rounded-2xl p-8 sm:p-10 text-center bg-[#FFFDF8]">
          <div class="flex items-center justify-between text-[11px] font-bold text-slate-500 mb-6">
            <div>${brandWordmark('text-lg')}</div>
            <div>No. Seri: <b class="text-slate-800">${certNo}</b></div>
          </div>

          <div class="inline-block px-3.5 py-1 rounded-full bg-[#FEF3C7] border border-[#F59E0B] text-[#92400E] text-[11px] font-extrabold mb-3">
            Sertifikat Penghargaan Pendidik Digital Inovatif
          </div>
          <div class="text-xs font-semibold text-slate-500">Diberikan dengan penuh hormat kepada:</div>
          <h1 class="font-display text-3xl sm:text-4xl font-extrabold text-[#131722] mt-2 mb-1">${acc.teacherName}</h1>
          <div class="text-sm font-bold text-[#1D4ED8] mb-5">${acc.schoolName}${acc.city ? ' · ' + acc.city : ''}</div>

          <p class="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-xl mx-auto mb-6">
            Atas dedikasi nyata dalam mentransformasi pembelajaran kelas interaktif berbasis Kurikulum Merdeka melalui <b>SorakIN.</b> dengan pencapaian terverifikasi:
            <b>${packCnt} Paket Kuis</b> (<b>${qCnt} Butir Soal</b>), <b>${sesCnt} Sesi Gim Kelas</b>, dan pembinaan <b>${sqCnt} Peserta Didik</b> aktif.
          </p>

          <div class="grid grid-cols-3 gap-3 max-w-lg mx-auto mb-8">
            <div class="p-3 rounded-xl bg-white border border-[#E7E1D6]">
              <div class="font-display text-xl font-extrabold text-[#D62828]">${packCnt}</div>
              <div class="text-[10px] font-bold text-slate-500">Paket Kuis</div>
            </div>
            <div class="p-3 rounded-xl bg-white border border-[#E7E1D6]">
              <div class="font-display text-xl font-extrabold text-[#1D4ED8]">${qCnt}</div>
              <div class="text-[10px] font-bold text-slate-500">Butir Soal</div>
            </div>
            <div class="p-3 rounded-xl bg-white border border-[#E7E1D6]">
              <div class="font-display text-xl font-extrabold text-[#059669]">${sesCnt}</div>
              <div class="text-[10px] font-bold text-slate-500">Sesi Interaktif</div>
            </div>
          </div>

          <div class="flex flex-wrap items-end justify-between gap-4 pt-5 border-t border-dashed border-[#D97706]/45 text-left">
            <div class="text-[11px] text-slate-500">
              Diterbitkan pada <b>${dateStr}</b><br>
              Terverifikasi otomatis oleh sistem <b>SorakIN.</b> · Siap lampiran portofolio pendidik
            </div>
            <div class="text-center">
              <div class="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#FEF3C7] border-2 border-[#D97706] text-[#92400E] font-display font-extrabold text-sm mb-1">★</div>
              <div class="text-xs font-extrabold text-slate-900">Tim Kurikulum SorakIN.</div>
              <div class="text-[10px] text-slate-500">Soal Kelas Interaktif Indonesia</div>
            </div>
          </div>
        </div>
      </div>
    `;
    overlay.classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
  }

  function closePrint() {
    document.getElementById('printOverlay').classList.add('hidden');
    document.body.classList.remove('overflow-hidden');
  }

  function setTeam(t) {
    SorakSound.tap(); activeTeam = t; pickedPlayer = null;
    const st = document.getElementById('classroomStage');
    if (typeof SorakGames !== 'undefined' && ['tug', 'rocket', 'match', 'balloon', 'snakes', 'relay'].includes(SorakApp.classroomMode)) {
      SorakGames.onTeamChanged();
      return;
    }
    if (document.getElementById('hostStudentOut')) drawHost(st);
    else drawBoxes(st);
  }

  function loadLiveRoomFromStorage() {
    try {
      const raw = localStorage.getItem(LIVE_ROOM_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  return {
    resetScores, getScores, addTeamScore, getActiveTeam, setActiveTeamValue, setTeam,
    ensureValidActiveTeam, advanceActiveTeam, getPlayable, renderScoreBar, renderViralBadge, logMatchResult,
    confettiBurst, loadLiveRoomFromStorage, fetchRemoteRoom, connectRoomSocket, disconnectRoomSocket, getLiveRecords, getMatchHistory,
    mountStudentLink, updateInviteDraft, resetInviteDraft, toggleAntiCheat,
    getLiveRoomCode, getFormattedRoomCode, setHpGameMode,
    openBuzzerRoundOperator, toggleBuzzerOperatorKey, receiveLiveBuzzerPress, simulateTeamBuzzerSignal, judgeBuzzerOperator, nextBuzzerRoundOperator, loadBuzzerSession,
    regenerateRoomCode, setLiveDashTab, toggleLiveTop5, toggleLiveDemoSim, removeLivePlayer, resetLiveRoomBoard, stopLiveDemoSim,
    renderExportScoreWidget, toggleExportMenu, exportScores, exportScoresCSV,
    enterStudentSim, setSimTeam, pressSimBuzzer, nextSimBuzzerRound, startSimQuiz, pickSimAns, exitStudentSim,
    mountHost, pickStudent, stopHostRoulette, toggleHostReveal, awardHost, restartHost,
    mountBoxes, openBox, answerBox, cancelBox, closeBox, resetBoxes,
    mountWheel, pickDraftStudent, pullAllToPool, returnToPool, quickAddToPool, switchTeamCount, setWheelFilter, randomizeWheelTeams, quickAddStudent, moveStudentTeam, removeWheelStudent, spinWheel,
    openPrintableExam, setPrintExamMode, shufflePrintExam, resetPrintExamOrder, togglePrintExamVariant, downloadExamWord, openKuitansiSPJ, openTeacherCertificate, closePrint
  };
})();
