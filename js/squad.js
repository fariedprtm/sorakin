/* SorakIN. — Skuad Kelas (2 Tim atau 3 Tim: Merah, Biru, Abu-Abu), Photo Cartoonizer & World Cup Match Line-Up */
window.SorakSquad = (() => {
  const SQUAD_KEY = 'sorakin_squad_v4';
  const TEAM_MODE_KEY = 'sorakin_team_count_v4';

  const TEAM_META = {
    red:  { id: 'red',  name: 'Tim Merah',   short: 'Merah',   hex: '#D62828', dark: '#A61B1B', soft: '#FFF1F2', border: '#FECDD3', text: 'text-[#D62828]', bg: 'bg-[#D62828]' },
    blue: { id: 'blue', name: 'Tim Biru',    short: 'Biru',    hex: '#1D4ED8', dark: '#1E3A8A', soft: '#EFF6FF', border: '#BFDBFE', text: 'text-[#1D4ED8]', bg: 'bg-[#1D4ED8]' },
    gray: { id: 'gray', name: 'Tim Abu-Abu', short: 'Abu-Abu', hex: '#475569', dark: '#334155', soft: '#F1F5F9', border: '#CBD5E1', text: 'text-[#475569]', bg: 'bg-[#475569]' }
  };

  const DEFAULT_SQUAD = [
    { id: 'st-1', name: 'Nadia', team: 'red', jersey: 10, captain: true, avatar: null, filter: 'cartoon', skin: '#F7C9A6', hair: '#231F20', style: 'hijab' },
    { id: 'st-2', name: 'Farhan', team: 'red', jersey: 7, captain: false, avatar: null, filter: 'cartoon', skin: '#E9BE9C', hair: '#1E2430', style: 'short' },
    { id: 'st-3', name: 'Alya', team: 'red', jersey: 9, captain: false, avatar: null, filter: 'cartoon', skin: '#F5C4A1', hair: '#2B2220', style: 'pigtails' },
    { id: 'st-4', name: 'Dimas', team: 'red', jersey: 4, captain: false, avatar: null, filter: 'cartoon', skin: '#E0B28F', hair: '#181C24', style: 'quiff' },
    { id: 'st-5', name: 'Raka', team: 'blue', jersey: 12, captain: true, avatar: null, filter: 'cartoon', skin: '#ECC2A0', hair: '#181C24', style: 'quiff' },
    { id: 'st-6', name: 'Salsabila', team: 'blue', jersey: 11, captain: false, avatar: null, filter: 'cartoon', skin: '#F7C9A6', hair: '#231F20', style: 'hijab' },
    { id: 'st-7', name: 'Bagas', team: 'blue', jersey: 8, captain: false, avatar: null, filter: 'cartoon', skin: '#E5B795', hair: '#1E2430', style: 'short' },
    { id: 'st-8', name: 'Gita', team: 'blue', jersey: 6, captain: false, avatar: null, filter: 'cartoon', skin: '#F4C4A0', hair: '#2A2120', style: 'pigtails' },
    { id: 'st-9', name: 'Kevin', team: 'gray', jersey: 15, captain: true, avatar: null, filter: 'cartoon', skin: '#E8BC9A', hair: '#1E2430', style: 'short' }
  ];

  function getTeamCount() {
    try {
      const val = Number(localStorage.getItem(TEAM_MODE_KEY));
      return val === 3 ? 3 : 2;
    } catch { return 2; }
  }

  function getActiveTeamIds() {
    return getTeamCount() === 3 ? ['red', 'blue', 'gray'] : ['red', 'blue'];
  }

  function setTeamCount(count) {
    const cnt = Number(count) === 3 ? 3 : 2;
    try { localStorage.setItem(TEAM_MODE_KEY, String(cnt)); } catch {}
    const list = loadSquad();
    if (cnt === 2) {
      // Move any gray students cleanly into red/blue alternating
      let toggle = 0;
      list.forEach(s => {
        if (s.team === 'gray') {
          s.team = toggle % 2 === 0 ? 'red' : 'blue';
          s.captain = false;
          toggle++;
        }
      });
    } else {
      // If nobody is in gray yet, move last 2 students evenly into gray so 3rd team immediately has members!
      if (!list.some(s => s.team === 'gray') && list.length >= 3) {
        const take = Math.max(1, Math.floor(list.length / 3));
        for (let i = list.length - 1; i >= list.length - take; i--) {
          list[i].team = 'gray';
          list[i].captain = (i === list.length - 1);
        }
      }
    }
    ensureCaptains(list);
    saveSquad(list);
    return cnt;
  }

  function loadSquad() {
    try {
      const raw = localStorage.getItem(SQUAD_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length >= 1) return parsed;
      }
    } catch {}
    const cnt = getTeamCount();
    const base = DEFAULT_SQUAD.map(s => ({ ...s }));
    if (cnt === 2) {
      base.forEach(s => { if (s.team === 'gray') { s.team = 'blue'; s.captain = false; } });
    }
    return base;
  }

  function saveSquad(list) {
    try { localStorage.setItem(SQUAD_KEY, JSON.stringify(list)); } catch {}
  }

  function getSquad() { return loadSquad(); }

  function getTeam(team) { return loadSquad().filter(s => s.team === team); }

  function getPool() { return loadSquad().filter(s => s.team === 'pool'); }

  function addToPool(rawText) {
    const names = String(rawText || '').split(/[\n,;]+/).map(s => s.trim()).filter(Boolean);
    if (!names.length) return [];
    const list = loadSquad();
    const styles = ['hijab', 'short', 'pigtails', 'quiff'];
    const skins = ['#F7C9A6', '#ECC2A0', '#E5B795', '#F4C4A0'];
    const usedJerseys = new Set(list.map(x => x.jersey));
    const added = [];
    names.forEach(clean => {
      let j = 1;
      while (usedJerseys.has(j) && j < 99) j++;
      usedJerseys.add(j);
      const st = {
        id: 'st-' + Date.now() + '-' + Math.floor(Math.random() * 9999),
        name: clean,
        team: 'pool',
        jersey: j,
        captain: false,
        avatar: null,
        filter: 'cartoon',
        skin: skins[list.length % skins.length],
        hair: '#1E2430',
        style: styles[list.length % styles.length]
      };
      list.push(st);
      added.push(st);
    });
    saveSquad(list);
    return added;
  }

  function sendAllToPool() {
    const list = loadSquad();
    list.forEach(s => { s.team = 'pool'; s.captain = false; });
    saveSquad(list);
    return list;
  }

  function assignFromPool(id, teamId) {
    const valid = getActiveTeamIds();
    const chosen = valid.includes(teamId) ? teamId : valid[0];
    const list = loadSquad();
    const s = list.find(x => x.id === id);
    if (!s) return null;
    s.team = chosen;
    s.captain = !list.some(x => x.team === chosen && x.captain);
    ensureCaptains(list);
    saveSquad(list);
    return s;
  }

  function getCaptain(team) {
    const members = getTeam(team);
    return members.find(s => s.captain) || members[0] || null;
  }

  function addStudent(name, team = 'red', avatar = null, filter = 'cartoon') {
    const clean = (name || '').trim();
    if (!clean) return null;
    const validTeams = getActiveTeamIds();
    const chosenTeam = validTeams.includes(team) ? team : 'red';
    const list = loadSquad();
    const styles = ['hijab', 'short', 'pigtails', 'quiff'];
    const skins = ['#F7C9A6', '#ECC2A0', '#E5B795', '#F4C4A0'];
    const usedJerseys = new Set(list.map(x => x.jersey));
    let j = 1;
    while (usedJerseys.has(j) && j < 99) j++;
    const st = {
      id: 'st-' + Date.now() + '-' + Math.floor(Math.random() * 999),
      name: clean,
      team: chosenTeam,
      jersey: j,
      captain: !list.some(x => x.team === chosenTeam && x.captain),
      avatar,
      filter,
      skin: skins[list.length % skins.length],
      hair: '#1E2430',
      style: styles[list.length % styles.length]
    };
    list.push(st);
    saveSquad(list);
    return st;
  }

  function removeStudent(id) {
    let list = loadSquad();
    if (list.length <= 1) return false;
    list = list.filter(s => s.id !== id);
    ensureCaptains(list);
    saveSquad(list);
    return true;
  }

  function setStudentTeam(id, newTeam) {
    const valid = [...getActiveTeamIds(), 'pool'];
    if (!valid.includes(newTeam)) return;
    const list = loadSquad();
    const s = list.find(x => x.id === id);
    if (!s) return;
    s.team = newTeam;
    s.captain = false;
    ensureCaptains(list);
    saveSquad(list);
  }

  function cycleStudentTeam(id) {
    const valid = getActiveTeamIds();
    const list = loadSquad();
    const s = list.find(x => x.id === id);
    if (!s) return;
    const nextIdx = (valid.indexOf(s.team) + 1) % valid.length;
    s.team = valid[nextIdx];
    s.captain = false;
    ensureCaptains(list);
    saveSquad(list);
  }

  function setCaptain(id) {
    const list = loadSquad();
    const target = list.find(x => x.id === id);
    if (!target) return;
    list.forEach(s => { if (s.team === target.team) s.captain = (s.id === id); });
    saveSquad(list);
  }

  function randomizeTeams() {
    const valid = getActiveTeamIds();
    const list = loadSquad();
    const shuffled = [...list].sort(() => Math.random() - 0.5);
    shuffled.forEach((s, idx) => {
      s.team = valid[idx % valid.length];
      s.captain = idx < valid.length;
    });
    saveSquad(shuffled);
    return shuffled;
  }

  function ensureCaptains(list) {
    getActiveTeamIds().forEach(t => {
      const members = list.filter(s => s.team === t);
      if (members.length && !members.some(s => s.captain)) members[0].captain = true;
    });
  }

  function updateStudentAvatar(id, dataUrl, filter = 'cartoon', rawAvatar = null) {
    const list = loadSquad();
    const s = list.find(x => x.id === id);
    if (!s) return;
    s.avatar = dataUrl;
    s.filter = filter;
    if (rawAvatar) s.rawAvatar = rawAvatar;
    saveSquad(list);
  }

  function clearStudentAvatar(id) {
    const list = loadSquad();
    const s = list.find(x => x.id === id);
    if (!s) return false;
    s.avatar = null;
    s.rawAvatar = null;
    saveSquad(list);
    return true;
  }

  async function setStudentFilter(id, newFilter) {
    const list = loadSquad();
    const s = list.find(x => x.id === id);
    if (!s) return false;
    s.filter = newFilter;
    if (s.rawAvatar) {
      try { s.avatar = await cartoonizeImageSource(s.rawAvatar, newFilter); } catch {}
    }
    saveSquad(list);
    return true;
  }

  function compressRawPhoto(imgSrc) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const size = 220;
        const c = document.createElement('canvas');
        c.width = size; c.height = size;
        const ctx = c.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(c.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = reject;
      img.src = imgSrc;
    });
  }

  function cartoonizeImageSource(imgSrc, style = 'cartoon') {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const size = 220;
        const c = document.createElement('canvas');
        c.width = size; c.height = size;
        const ctx = c.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        if (style === 'original') {
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          resolve(c.toDataURL('image/jpeg', 0.85));
          return;
        }

        ctx.filter = style === 'komik'
          ? 'saturate(1.65) contrast(1.28) brightness(1.04)'
          : 'saturate(1.45) contrast(1.16) brightness(1.06)';
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        ctx.filter = 'none';

        const imgData = ctx.getImageData(0, 0, size, size);
        const d = imgData.data;
        const copy = new Uint8ClampedArray(d);
        const levels = style === 'komik' ? 5 : 7;
        const step = 255 / (levels - 1);

        for (let y = 1; y < size - 1; y++) {
          for (let x = 1; x < size - 1; x++) {
            const idx = (y * size + x) * 4;
            const left = idx - 4;
            const up = idx - size * 4;
            const lumC = 0.299 * copy[idx] + 0.587 * copy[idx + 1] + 0.114 * copy[idx + 2];
            const lumL = 0.299 * copy[left] + 0.587 * copy[left + 1] + 0.114 * copy[left + 2];
            const lumU = 0.299 * copy[up] + 0.587 * copy[up + 1] + 0.114 * copy[up + 2];
            const edge = Math.abs(lumC - lumL) + Math.abs(lumC - lumU);
            const thresh = style === 'komik' ? 32 : 46;

            if (edge > thresh) {
              d[idx] = 28; d[idx + 1] = 32; d[idx + 2] = 44;
            } else {
              d[idx] = Math.round(copy[idx] / step) * step;
              d[idx + 1] = Math.round(copy[idx + 1] / step) * step;
              d[idx + 2] = Math.round(copy[idx + 2] / step) * step;
            }
          }
        }
        ctx.putImageData(imgData, 0, 0);
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 6;
        ctx.strokeRect(3, 3, size - 6, size - 6);
        resolve(c.toDataURL('image/jpeg', 0.84));
      };
      img.onerror = reject;
      img.src = imgSrc;
    });
  }

  function processUploadedPhoto(file, style = 'cartoon') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const raw = await compressRawPhoto(ev.target.result);
          const filtered = await cartoonizeImageSource(raw, style);
          resolve({ filtered, raw });
        } catch (err) { reject(err); }
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function renderAvatarHTML(st, sizeClass = 'w-11 h-11') {
    const meta = TEAM_META[st.team] || { hex: '#D97706', soft: '#FEF3C7' };
    const ring = st.team === 'red' ? 'border-[#D62828] bg-[#FFF1F2]'
      : st.team === 'blue' ? 'border-[#1D4ED8] bg-[#EFF6FF]'
      : st.team === 'gray' ? 'border-[#475569] bg-[#F1F5F9]'
      : 'border-amber-400 bg-[#FEF3C7]';
    if (st.avatar) {
      return `<img src="${st.avatar}" alt="${st.name}" class="${sizeClass} rounded-2xl object-cover border-2 ${ring} shrink-0 shadow-xs" />`;
    }
    const uniform = meta.hex;
    const skin = st.skin || '#F7C9A6';
    const hair = st.hair || '#1E2430';
    const bg = meta.soft;
    const headExtra = st.style === 'hijab'
      ? `<circle cx="32" cy="28" r="18" fill="#FFFFFF" stroke="${uniform}" stroke-width="2.2"/>`
      : st.style === 'pigtails'
        ? `<circle cx="15" cy="29" r="6" fill="${hair}"/><circle cx="49" cy="29" r="6" fill="${hair}"/>`
        : '';
    const bang = st.style !== 'hijab'
      ? `<path d="M18 25 C20 12, 44 12, 46 25 C40 20, 24 20, 18 25 Z" fill="${hair}"/>`
      : '';
    const comicClass = st.filter === 'komik' ? 'contrast-125 saturate-150' : st.filter === 'original' ? 'saturate-75' : '';
    return `
      <svg class="${sizeClass} ${comicClass} rounded-2xl border-2 ${ring} shrink-0 shadow-xs" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" fill="${bg}"/>
        <rect x="14" y="42" width="36" height="22" rx="11" fill="#FFFFFF"/>
        <rect x="14" y="51" width="36" height="14" rx="6" fill="${uniform}"/>
        <path d="M29 43 L35 43 L32 52 Z" fill="${uniform}"/>
        ${headExtra}
        <circle cx="32" cy="27" r="14" fill="${skin}"/>
        ${bang}
        <circle cx="27" cy="27" r="2" fill="#131722"/>
        <circle cx="37" cy="27" r="2" fill="#131722"/>
        <ellipse cx="23.5" cy="31" rx="2.8" ry="1.6" fill="#FB7185" opacity="0.35"/>
        <ellipse cx="40.5" cy="31" rx="2.8" ry="1.6" fill="#FB7185" opacity="0.35"/>
        <path d="M28 32 Q32 36 36 32" stroke="#131722" stroke-width="2" stroke-linecap="round" fill="none"/>
      </svg>
    `;
  }

  /* ==================== WORLD CUP MATCHDAY LINE-UP MODAL (2 TIM OR 3 TIM!) ==================== */
  function openMatchLineup(pack) {
    SorakSound.win();
    const teamIds = getActiveTeamIds();
    const isThree = teamIds.length === 3;
    const modal = document.getElementById('lineupModal');
    const body = document.getElementById('lineupModalBody');
    if (!modal || !body) return;

    const topic = (pack && pack.topik) || 'Pertandingan Kuis Kelas';
    const meta = pack ? `${pack.jenjang.split(' ')[0]} · ${pack.mapel} · ${pack.questions.length} Soal` : 'Duel Tim Kelas';

    const capCards = teamIds.map(tid => {
      const m = TEAM_META[tid];
      const cap = getCaptain(tid);
      const count = getTeam(tid).length;
      const grad = tid === 'red' ? 'from-[#D62828]/85 to-[#7F1D1D]/90 border-rose-400/40'
        : tid === 'blue' ? 'from-[#1D4ED8]/85 to-[#1E3A8A]/90 border-blue-400/40'
        : 'from-[#475569]/90 to-[#1E293B]/95 border-slate-400/40';
      return `
        <div class="p-2.5 sm:p-3.5 rounded-2xl bg-gradient-to-br ${grad} border text-center flex-1 min-w-0 flex flex-col items-center justify-between">
          <div class="inline-block px-2 py-0.5 rounded-full bg-white/20 text-[9.5px] sm:text-[10px] font-extrabold mb-2 whitespace-nowrap">${isThree ? m.short : `Kapten ${m.short}`}</div>
          <div class="flex justify-center mb-2">${cap ? renderAvatarHTML(cap, isThree ? 'w-14 h-14 sm:w-20 sm:h-20' : 'w-20 h-20 sm:w-24 sm:h-24') : ''}</div>
          <div class="w-full">
            <div class="font-display text-sm sm:text-lg font-extrabold text-white truncate">${cap ? cap.name : m.name}</div>
            <div class="text-[10px] sm:text-[11px] font-bold text-white/80">#${cap ? cap.jersey : 1} · ${count} Pemain</div>
          </div>
        </div>
      `;
    });

    const rosterCols = teamIds.map(tid => {
      const m = TEAM_META[tid];
      const members = getTeam(tid);
      const bdr = tid === 'red' ? 'border-rose-400/25' : tid === 'blue' ? 'border-blue-400/25' : 'border-slate-400/30';
      const titleCol = tid === 'red' ? 'text-rose-300' : tid === 'blue' ? 'text-blue-300' : 'text-slate-300';
      return `
        <div class="p-3 rounded-2xl bg-white/8 border ${bdr}">
          <div class="text-[11px] font-extrabold ${titleCol} mb-2">Skuad ${m.name} (${members.length})</div>
          <div class="grid ${isThree ? 'grid-cols-1' : 'grid-cols-2'} gap-1.5">
            ${members.map(s => `
              <div class="flex items-center gap-2 p-1.5 rounded-xl bg-white/8">
                ${renderAvatarHTML(s, 'w-8 h-8')}
                <div class="min-w-0">
                  <div class="text-xs font-extrabold text-white truncate">${s.name} ${s.captain ? '★' : ''}</div>
                  <div class="text-[10px] text-slate-300 font-bold">No. ${s.jersey}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }).join('');

    body.innerHTML = `
      <div class="relative overflow-hidden rounded-t-3xl sm:rounded-3xl bg-[#0F172A] text-white">
        <div class="school-bar"><div class="b-red"></div><div class="b-blue"></div><div class="b-gray"></div></div>

        <div class="relative p-5 sm:p-7" style="background: radial-gradient(circle at 18% 35%, rgba(214,40,40,0.42), transparent 52%), radial-gradient(circle at 82% 35%, rgba(29,78,216,0.45), transparent 52%), #0F172A;">
          <div class="flex items-start justify-between gap-3 mb-5">
            <div>
              <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-extrabold text-amber-300">
                ★ Matchday Line-Up (${teamIds.length} Tim) · Soal Kelas Interaktif Indonesia
              </div>
              <h3 class="font-display text-xl sm:text-2xl font-extrabold text-white mt-2 leading-tight">${topic}</h3>
              <div class="text-xs font-semibold text-slate-300">${meta}</div>
            </div>
            <button type="button" onclick="SorakSquad.closeMatchLineup()" class="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm cursor-pointer shrink-0">✕</button>
          </div>

          <!-- CAPTAIN FACE-OFF -->
          <div class="flex items-stretch justify-center gap-1.5 sm:gap-3 mb-6">
            ${capCards.join('<div class="self-center w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-amber-400 text-[#0F172A] font-display font-black text-xs sm:text-lg flex items-center justify-center shadow-lg rotate-[-6deg] shrink-0">VS</div>')}
          </div>

          <!-- STARTING LINE-UPS -->
          <div class="grid grid-cols-1 ${isThree ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3 mb-5">
            ${rosterCols}
          </div>

          <div class="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <button type="button" onclick="SorakSquad.shuffleFromLineup()" class="px-4 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 text-white text-xs font-extrabold cursor-pointer">
              Acak Ulang Susunan Tim
            </button>
            <button type="button" onclick="SorakSquad.kickOffMatch()" class="btn-tactile px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0F172A] font-extrabold text-sm cursor-pointer">
              Kick-Off! Mulai di Proyektor →
            </button>
          </div>
        </div>
      </div>
    `;

    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.body.classList.add('overflow-hidden');
    if (window.SorakClassroom) SorakClassroom.confettiBurst();
  }

  function closeMatchLineup() {
    const modal = document.getElementById('lineupModal');
    if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
    document.body.classList.remove('overflow-hidden');
  }

  function shuffleFromLineup() {
    SorakSound.tap();
    randomizeTeams();
    openMatchLineup(SorakApp.activePack);
    showToast('Susunan tim diacak ulang!');
  }

  function kickOffMatch() {
    SorakSound.bell();
    closeMatchLineup();
    SorakApp.kelasMechanism = 'layar';
    SorakApp.classroomMode = 'host';
    switchTab('kelas');
  }

  return {
    TEAM_META, getTeamCount, setTeamCount, getActiveTeamIds,
    getSquad, getTeam, getPool, getCaptain,
    addStudent, addToPool, sendAllToPool, assignFromPool, removeStudent, setStudentTeam, cycleStudentTeam, setCaptain,
    randomizeTeams, updateStudentAvatar, clearStudentAvatar, setStudentFilter,
    processUploadedPhoto, cartoonizeImageSource, renderAvatarHTML,
    openMatchLineup, closeMatchLineup, shuffleFromLineup, kickOffMatch
  };
})();
