/* SorakIN. — Responsive Desktop + Mobile App Controller (with Skuad Photo Cartoonizer & ?join= Live Mode) */
const PACKS_KEY = 'sorakin_saved_packs_v4';
const THEME_KEY = 'sorakin_theme_v4';

const SorakApp = {
  tab: 'buat',
  packs: [],
  activePack: null,
  hasGeneratedInSession: false, // Default initial stage is empty & clean until user clicks Buat Soal!
  kelasMechanism: 'layar', // 'hp' (Mode HP Murid) | 'layar' (Mode Layar Kelas -> 10 Gim) | 'draft' (Studio Bentuk Tim)
  classroomMode: 'tug', // Active game inside Mode Layar Kelas
  hpGameMode: 'classic', // Active multiplayer arena inside Mode HP Murid ('classic' | 'tug' | 'buzzer' | 'crown' | 'rocket')
  cinemaMode: false, // Intimate Full-Screen Cinema Theater Room Mode!
  selectedPlan: 'semester',
  selectedJenjang: 'SD (Kelas 1–6)',
  selectedCount: 30,
  selectedStyle: 'Kurikulum Merdeka',
  photoFilter: 'cartoon',
  castMode: false,
  hidePreviewKeys: false,
  editingQIdx: -1,
  renamingPackId: null,
  addingManualQ: false,
  arsipSearch: '',
  arsipTierFilter: 'all'
};

/* ==================== DARK / LIGHT MODE THEME CONTROLLER ==================== */
function applyTheme(dark) {
  document.documentElement.classList.toggle('dark', !!dark);
  const moon = document.getElementById('themeIconMoon');
  const sun = document.getElementById('themeIconSun');
  if (moon) moon.classList.toggle('hidden', !!dark);
  if (sun) sun.classList.toggle('hidden', !dark);
}

function initTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    applyTheme(saved === 'dark');
  } catch { applyTheme(false); }
}

let themeTransTimer = null;
function toggleTheme(ev) {
  SorakSound.tap();
  const nextDark = !document.documentElement.classList.contains('dark');
  const toggleBtn = (ev && ev.currentTarget) || document.getElementById('themeToggleBtn');

  // Trigger silky 520ms CSS Velvet Theme Morph across every card, text, border & shadow!
  document.documentElement.classList.add('theme-morphing');
  clearTimeout(themeTransTimer);

  // Subtle GPU-composited radial atmospheric bloom expanding out from the toggle button
  if (toggleBtn && toggleBtn.getBoundingClientRect && typeof document.body.appendChild === 'function') {
    const r = toggleBtn.getBoundingClientRect();
    const cx = Math.round(r.left + r.width * 0.5);
    const cy = Math.round(r.top + r.height * 0.5);
    const dia = Math.ceil(Math.hypot(window.innerWidth || 1280, window.innerHeight || 720) * 2.1);
    const wave = document.createElement('div');
    wave.className = 'theme-bloom-wave';
    wave.style.left = `${cx}px`;
    wave.style.top = `${cy}px`;
    wave.style.width = `${dia}px`;
    wave.style.height = `${dia}px`;
    wave.style.background = nextDark
      ? 'radial-gradient(circle, rgba(10,11,13,0.92) 0%, rgba(17,19,22,0.55) 55%, rgba(10,11,13,0) 75%)'
      : 'radial-gradient(circle, rgba(250,247,242,0.92) 0%, rgba(255,253,249,0.55) 55%, rgba(250,247,242,0) 75%)';
    document.body.appendChild(wave);
    setTimeout(() => { if (wave.parentNode) wave.parentNode.removeChild(wave); }, 660);
  }

  // Apply theme on next animation frame so CSS transition catches every element cleanly!
  requestAnimationFrame(() => {
    applyTheme(nextDark);
    const activeIcon = document.getElementById(nextDark ? 'themeIconSun' : 'themeIconMoon');
    if (activeIcon && activeIcon.classList) {
      activeIcon.classList.remove('theme-icon-spin');
      void activeIcon.offsetWidth;
      activeIcon.classList.add('theme-icon-spin');
    }
  });

  themeTransTimer = setTimeout(() => {
    document.documentElement.classList.remove('theme-morphing');
  }, 580);

  try { localStorage.setItem(THEME_KEY, nextDark ? 'dark' : 'light'); } catch {}
  showToast(nextDark ? 'Mode Gelap aktif.' : 'Mode Terang aktif.');
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('sorakToast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
}

function loadPacks() {
  try {
    const raw = localStorage.getItem(PACKS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function savePacks(list) { localStorage.setItem(PACKS_KEY, JSON.stringify(list)); }

async function ensureStarterPack() {
  let list = loadPacks();
  if (!list.length) {
    const qs = await SorakGenerator.generate({
      jenjang: 'SD (Kelas 1–6)',
      mapel: 'IPAS',
      topik: 'Ekosistem, Siklus Air & Energi',
      count: 30
    });
    list = [{
      id: 'srkin-starter-sd',
      jenjang: 'SD (Kelas 1–6)',
      mapel: 'IPAS',
      topik: 'Ekosistem, Siklus Air & Energi',
      style: 'Kurikulum Merdeka',
      tier: 'sd',
      createdAt: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
      questions: qs
    }];
    savePacks(list);
    SorakBilling.trackUsage('packsCreated', 1);
    SorakBilling.trackUsage('questionsGenerated', qs.length);
  }
  SorakApp.packs = list;
  if (!SorakApp.activePack) SorakApp.activePack = list[0];
}

function populateCountDropdown() {
  const sel = document.getElementById('inputCount');
  if (!sel) return;
  let html = '';
  for (let n = 5; n <= 30; n++) {
    html += `<option value="${n}" ${n === 30 ? 'selected' : ''}>${n} Soal</option>`;
  }
  sel.innerHTML = html;
}

function populateMapelForJenjang(jenjang, preferredMapel = null) {
  const mapelEl = document.getElementById('inputMapel');
  if (!mapelEl || typeof SorakGenerator === 'undefined' || !SorakGenerator.getMapelsForJenjang) return;
  const list = SorakGenerator.getMapelsForJenjang(jenjang);
  const currentVal = preferredMapel || mapelEl.value;
  mapelEl.innerHTML = list.map(item => `<option value="${item.value}">${item.label}</option>`).join('');
  const match = list.find(x => x.value === currentVal);
  mapelEl.value = match ? match.value : list[0].value;
  handleMapelChange();
}

function handleMapelChange() {
  const mapelEl = document.getElementById('inputMapel');
  const topikEl = document.getElementById('inputTopik');
  if (!mapelEl || typeof SorakGenerator === 'undefined') return;
  if (topikEl && SorakGenerator.getPlaceholderFor) {
    topikEl.placeholder = SorakGenerator.getPlaceholderFor(SorakApp.selectedJenjang, mapelEl.value);
  }
  renderTopicSuggestionChips();
}

function renderTopicSuggestionChips() {
  const wrap = document.getElementById('topicSuggestionChips');
  const mapelEl = document.getElementById('inputMapel');
  if (!wrap || !mapelEl || typeof SorakGenerator === 'undefined' || !SorakGenerator.getTopicChipsFor) return;
  const chips = SorakGenerator.getTopicChipsFor(SorakApp.selectedJenjang, mapelEl.value);
  if (!chips.length) { wrap.innerHTML = ''; return; }
  wrap.innerHTML = `<span class="text-[10px] font-bold text-slate-400 mr-0.5">Ide Cepat:</span>` + chips.map(ch => {
    const safe = String(ch).replace(/'/g, "\\'");
    return `<button type="button" onclick="pickTopicChip('${safe}')" class="px-2.5 py-1 rounded-full bg-[#FAF7F2] hover:bg-[#EFF6FF] border border-[#E7E1D6] hover:border-[#BFDBFE] text-[10.5px] font-bold text-slate-600 hover:text-[#1D4ED8] transition cursor-pointer">${ch}</button>`;
  }).join('');
}

function pickTopicChip(topicText) {
  SorakSound.tap();
  const topikEl = document.getElementById('inputTopik');
  if (topikEl) {
    topikEl.value = topicText;
    topikEl.focus();
  }
}

function syncFormToPack(pack) {
  if (!pack) return;
  selectJenjangChip(pack.jenjang, true, pack.mapel);
  const topikEl = document.getElementById('inputTopik');
  const countEl = document.getElementById('inputCount');
  const styleEl = document.getElementById('inputStyle');
  if (topikEl) topikEl.value = pack.topik;
  const cnt = Math.min(30, Math.max(5, pack.questions ? pack.questions.length : 30));
  SorakApp.selectedCount = cnt;
  if (countEl) countEl.value = String(cnt);
  if (styleEl && pack.style) styleEl.value = pack.style;
  updateGenerateBtnText();
}

function updateGenerateBtnText() {
  const genBtn = document.getElementById('generateBtn');
  if (genBtn && !genBtn.disabled) genBtn.textContent = `Buat ${SorakApp.selectedCount} Soal Sekarang`;
}

function handleCountChange(val) {
  SorakSound.tap();
  SorakApp.selectedCount = Math.min(30, Math.max(5, Number(val) || 30));
  updateGenerateBtnText();
}

function updateAIBadge() {
  const badge = document.getElementById('aiEngineBadge');
  if (!badge) return;
  if (SorakGenerator.hasLiveAI()) {
    badge.textContent = 'AI Live · Gemini Aktif';
    badge.className = 'px-2.5 py-1 rounded-full bg-[#1D4ED8] text-white text-[10.5px] font-extrabold cursor-pointer transition';
  } else {
    badge.textContent = 'Atur Mesin AI';
    badge.className = 'px-2.5 py-1 rounded-full bg-[#EFF6FF] hover:bg-blue-100 border border-[#BFDBFE] text-[#1D4ED8] text-[10.5px] font-extrabold cursor-pointer transition';
  }
}

function openAIConfigModal() {
  SorakSound.tap();
  const cfg = SorakGenerator.getAIConfig();
  const kEl = document.getElementById('aiApiKeyInput');
  const wEl = document.getElementById('aiWorkerInput');
  const mEl = document.getElementById('aiModelSelect');
  if (kEl) kEl.value = cfg.apiKey || '';
  if (wEl) wEl.value = cfg.workerUrl || '';
  if (mEl) mEl.value = cfg.model || 'gemini-2.5-flash';
  const m = document.getElementById('aiConfigModal');
  if (m) { m.classList.remove('hidden'); m.classList.add('flex'); }
}

function closeAIConfigModal() {
  const m = document.getElementById('aiConfigModal');
  if (m) { m.classList.add('hidden'); m.classList.remove('flex'); }
}

function saveAIConfigFromModal() {
  const apiKey = (document.getElementById('aiApiKeyInput')?.value || '').trim();
  const workerUrl = (document.getElementById('aiWorkerInput')?.value || '').trim();
  const model = document.getElementById('aiModelSelect')?.value || 'gemini-2.5-flash';
  SorakGenerator.saveAIConfig({ apiKey, workerUrl, model });
  updateAIBadge();
  closeAIConfigModal();
  SorakSound.bell();
  showToast(SorakGenerator.hasLiveAI() ? 'Mesin AI Live Gemini aktif! Coba ketik topik bebas.' : 'Kembali ke Mode Bank Offline.');
}

function clearAIConfigFromModal() {
  SorakGenerator.saveAIConfig({ apiKey: '', workerUrl: '' });
  updateAIBadge();
  closeAIConfigModal();
  showToast('API Key dihapus — kembali ke Mode Bank Offline.');
}

async function activateInlineKeyAndGenerate() {
  const inp = document.getElementById('inlineGeminiKey');
  const key = (inp && inp.value.trim()) || '';
  if (!key) { showToast('Tempel Gemini API Key dulu ya.'); return; }
  SorakGenerator.saveAIConfig({ apiKey: key });
  updateAIBadge();
  await handleGenerateNow();
}

function setHeroSpotlightJenjang(jenjang) {
  SorakSound.tap();
  selectJenjangChip(jenjang, true);
  document.querySelectorAll('.spot-j-btn').forEach(btn => {
    const act = btn.dataset.spotJ === jenjang;
    btn.className = act
      ? 'spot-j-btn px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold bg-[#131722] text-white cursor-pointer transition'
      : 'spot-j-btn px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold text-slate-500 hover:text-slate-900 cursor-pointer transition';
  });
  const inp = document.getElementById('heroSpotlightInput');
  if (inp && SorakGenerator.getPlaceholderFor) {
    const mapel = document.getElementById('inputMapel')?.value || 'IPAS';
    inp.placeholder = `Ketik topik ${jenjang.split(' ')[0]} di sini (${SorakGenerator.getPlaceholderFor(jenjang, mapel)})...`;
  }
}

async function handleHeroSpotlightSubmit(ev) {
  if (ev) ev.preventDefault();
  const inp = document.getElementById('heroSpotlightInput');
  const topik = (inp && inp.value.trim()) || '';
  if (!topik) {
    if (inp) inp.focus();
    showToast('Ketik topik pelajaran dulu ya — contoh: Fotosintesis atau Trigonometri!');
    return;
  }
  // Smart Auto-Mapel Detection (Typo-Tolerant!) so Spotlight users NEVER need to hunt the Mapel dropdown!
  const j = SorakApp.selectedJenjang || 'SD (Kelas 1–6)';
  const fuzzySpot = (typeof SorakGenerator !== 'undefined' && SorakGenerator.fuzzyNormalizeTopic)
    ? SorakGenerator.fuzzyNormalizeTopic(topik)
    : { normalized: topik.toLowerCase() };
  const t = (fuzzySpot.normalized || topik.toLowerCase());
  let bestMapel = null;
  if (/\b(matematika|aritmatika|trigonometri|logaritma|matriks|vektor|kalkulus|turunan|integral|limit|pythagoras|pecahan|perkalian|pembagian|kuadrat|statistika|peluang|fpb|kpk|eksponen|barisan|deret|volume|keliling)\b/.test(t)) bestMapel = 'Matematika';
  else if (/\b(fisika|newton|kinematika|listrik|ohm|energi|archimedes|momentum|gelombang|optik|termodinamika)\b/.test(t)) bestMapel = j.includes('SMA') ? 'Fisika' : j.includes('SMP') ? 'IPA Terpadu' : 'IPAS';
  else if (/\b(kimia|stoikiometri|atom|ikatan|asam|basa|ph|redoks|hidrokarbon|molaritas)\b/.test(t)) bestMapel = j.includes('SMA') ? 'Kimia' : j.includes('SMP') ? 'IPA Terpadu' : 'IPAS';
  else if (/\b(biologi|fotosintesis|sel|mitosis|genetika|mendel|dna|enzim|ekosistem|simbiosis|metamorfosis|pencernaan|pernapasan)\b/.test(t)) bestMapel = j.includes('SMA') ? 'Biologi' : j.includes('SMP') ? 'IPA Terpadu' : 'IPAS';
  else if (/\b(sejarah|proklamasi|majapahit|sriwijaya|diponegoro|kemerdekaan|rengasdengklok|politik etis)\b/.test(t)) bestMapel = j.includes('SMA') ? 'Sejarah' : j.includes('SMP') ? 'IPS Terpadu' : 'IPAS';
  else if (/\b(ekonomi|geografi|sosiologi|inflasi|biaya peluang|permintaan|penawaran|wallace|atmosfer)\b/.test(t)) bestMapel = j.includes('SMA') ? 'Ekonomi & Geografi' : j.includes('SMP') ? 'IPS Terpadu' : 'IPAS';
  else if (/\b(tenses|grammar|vocabulary|english|inggris|passive|conditional|narrative)\b/.test(t)) bestMapel = j.includes('TK') ? 'Bahasa Inggris TK' : 'Bahasa Inggris';
  else if (/\b(pai|rukun|salat|zakat|tajwid|thaharah|akhlak|puasa|nabi)\b/.test(t)) bestMapel = 'PAI & Budi Pekerti';
  else if (/\b(informatika|algoritma|biner|excel|coding|html|python|phishing|stack|binary)\b/.test(t)) bestMapel = 'Informatika';
  else if (/\b(pancasila|uud|bhinneka|demokrasi|ham|otonomi)\b/.test(t)) bestMapel = 'Pendidikan Pancasila';
  else if (/\b(pantun|majas|sinonim|antonim|kbbi|kalimat efektif|eksposisi|ide pokok)\b/.test(t)) bestMapel = 'Bahasa Indonesia';

  if (bestMapel) {
    const valid = SorakGenerator.getMapelsForJenjang(j);
    if (valid.some(m => m.value === bestMapel)) selectJenjangChip(j, true, bestMapel);
  }
  const tEl = document.getElementById('inputTopik');
  if (tEl) tEl.value = topik;
  await handleGenerateNow();
  const prev = document.getElementById('generatedPreview');
  if (prev && prev.scrollIntoView) prev.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function tryInstantTopic(jenjang, mapel, topik) {
  selectJenjangChip(jenjang, true, mapel);
  const tEl = document.getElementById('inputTopik');
  if (tEl) tEl.value = topik;
  handleGenerateNow();
}

function renderMismatchStickerSVG(sticker) {
  if (sticker === 'tk-shock') {
    return `
      <svg class="w-32 h-32 mx-auto drop-shadow-md" viewBox="0 0 140 140" fill="none">
        <circle cx="70" cy="70" r="62" fill="#FFF7ED" stroke="#FB923C" stroke-width="4"/>
        <!-- Tiny scary math board behind TK kid -->
        <rect x="82" y="18" width="44" height="30" rx="7" fill="#1E293B" stroke="#F59E0B" stroke-width="2.5" transform="rotate(8 82 18)"/>
        <text x="103" y="38" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="11" fill="#FDE047" transform="rotate(8 103 38)">∫ x² ?!</text>
        <!-- TK Apron Body -->
        <rect x="44" y="88" width="52" height="36" rx="16" fill="#FB923C" stroke="#131722" stroke-width="3"/>
        <rect x="55" y="92" width="30" height="28" rx="8" fill="#FEF3C7"/>
        <!-- Cute Stunned Head -->
        <circle cx="70" cy="64" r="28" fill="#F7C9A6" stroke="#131722" stroke-width="3"/>
        <path d="M44 58 C46 34, 94 34, 96 58 C86 48, 54 48, 44 58 Z" fill="#231F20"/>
        <!-- Giant Sweat Drop -->
        <path d="M98 46 C103 54, 105 60, 98 63 C91 60, 93 54, 98 46 Z" fill="#38BDF8" stroke="#0284C7" stroke-width="2"/>
        <!-- Dizzy Spiral Eyes @_@ -->
        <circle cx="59" cy="64" r="6" fill="#FFFFFF" stroke="#131722" stroke-width="2.2"/>
        <circle cx="59" cy="64" r="2.2" fill="#131722"/>
        <circle cx="81" cy="64" r="6" fill="#FFFFFF" stroke="#131722" stroke-width="2.2"/>
        <circle cx="81" cy="64" r="2.2" fill="#131722"/>
        <!-- Rosy Blush + Tiny Shocked 'o' Mouth -->
        <ellipse cx="50" cy="72" rx="4.5" ry="2.5" fill="#FB7185" opacity="0.45"/>
        <ellipse cx="90" cy="72" rx="4.5" ry="2.5" fill="#FB7185" opacity="0.45"/>
        <ellipse cx="70" cy="77" rx="5" ry="6.5" fill="#D62828" stroke="#131722" stroke-width="2.2"/>
        <!-- Tiny Crayon in hand -->
        <rect x="26" y="90" width="22" height="8" rx="3" fill="#EF4444" stroke="#131722" stroke-width="2" transform="rotate(-24 26 90)"/>
      </svg>
    `;
  }
  if (sticker === 'sd-smoke') {
    return `
      <svg class="w-32 h-32 mx-auto drop-shadow-md" viewBox="0 0 140 140" fill="none">
        <circle cx="70" cy="70" r="62" fill="#FFF1F2" stroke="#D62828" stroke-width="4"/>
        <!-- Steam Puffs rising from brain overload! -->
        <g class="smoke-rise">
          <circle cx="52" cy="22" r="9" fill="#CBD5E1" stroke="#64748B" stroke-width="2"/>
          <circle cx="72" cy="16" r="11" fill="#E2E8F0" stroke="#64748B" stroke-width="2"/>
          <circle cx="90" cy="24" r="8" fill="#CBD5E1" stroke="#64748B" stroke-width="2"/>
        </g>
        <!-- SD Red-White Uniform -->
        <rect x="44" y="90" width="52" height="34" rx="14" fill="#FFFFFF" stroke="#131722" stroke-width="3"/>
        <rect x="44" y="106" width="52" height="18" rx="8" fill="#D62828" stroke="#131722" stroke-width="2.5"/>
        <path d="M65 92 L75 92 L70 106 Z" fill="#D62828"/>
        <!-- Head + Sideways Red SD Cap -->
        <circle cx="70" cy="66" r="26" fill="#F5C4A1" stroke="#131722" stroke-width="3"/>
        <path d="M44 58 C46 38, 94 38, 96 58 Z" fill="#D62828" stroke="#131722" stroke-width="2.8"/>
        <rect x="86" y="51" width="18" height="7" rx="3.5" fill="#991B1B" stroke="#131722" stroke-width="2"/>
        <!-- Wide Shocked Eyes -->
        <circle cx="60" cy="67" r="5.5" fill="#FFFFFF" stroke="#131722" stroke-width="2.2"/>
        <circle cx="60" cy="67" r="2" fill="#131722"/>
        <circle cx="80" cy="67" r="5.5" fill="#FFFFFF" stroke="#131722" stroke-width="2.2"/>
        <circle cx="80" cy="67" r="2" fill="#131722"/>
        <path d="M61 80 Q70 73 79 80" stroke="#131722" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      </svg>
    `;
  }
  if (sticker === 'sma-cool') {
    return `
      <svg class="w-32 h-32 mx-auto drop-shadow-md" viewBox="0 0 140 140" fill="none">
        <circle cx="70" cy="70" r="62" fill="#F1F5F9" stroke="#475569" stroke-width="4"/>
        <!-- SMA Grey Uniform -->
        <rect x="44" y="90" width="52" height="34" rx="14" fill="#FFFFFF" stroke="#131722" stroke-width="3"/>
        <path d="M65 92 L75 92 L70 109 Z" fill="#475569"/>
        <!-- Cool SMA Head -->
        <circle cx="70" cy="64" r="26" fill="#ECC2A0" stroke="#131722" stroke-width="3"/>
        <path d="M44 58 C46 34, 94 34, 96 56 C86 44, 56 46, 44 58 Z" fill="#1E2430"/>
        <!-- Cool Glossy Sunglasses -->
        <rect x="47" y="57" width="21" height="13" rx="4" fill="#0F172A" stroke="#131722" stroke-width="2"/>
        <rect x="72" y="57" width="21" height="13" rx="4" fill="#0F172A" stroke="#131722" stroke-width="2"/>
        <line x1="68" y1="62" x2="72" y2="62" stroke="#131722" stroke-width="2.5"/>
        <line x1="51" y1="61" x2="57" y2="61" stroke="#38BDF8" stroke-width="2" stroke-linecap="round"/>
        <line x1="76" y1="61" x2="82" y2="61" stroke="#38BDF8" stroke-width="2" stroke-linecap="round"/>
        <!-- Deadpan Smirk -->
        <path d="M61 78 Q72 80 80 74" stroke="#131722" stroke-width="2.8" stroke-linecap="round" fill="none"/>
        <!-- Tiny Rubber Ducky Badge -->
        <circle cx="105" cy="96" r="14" fill="#FEF08A" stroke="#D97706" stroke-width="2.5"/>
        <text x="105" y="101" text-anchor="middle" font-size="16">🐥</text>
      </svg>
    `;
  }
  if (sticker === 'mapel-confused') {
    return `
      <svg class="w-32 h-32 mx-auto drop-shadow-md" viewBox="0 0 140 140" fill="none">
        <circle cx="70" cy="70" r="62" fill="#FEFCE8" stroke="#EAB308" stroke-width="4"/>
        <!-- Floating Confused Mapel Bubbles: ABC vs ∑ -->
        <rect x="14" y="20" width="38" height="24" rx="10" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="2.2" transform="rotate(-10 14 20)"/>
        <text x="33" y="36" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="800" font-size="11" fill="#1D4ED8" transform="rotate(-10 33 36)">ABC</text>
        <rect x="88" y="18" width="38" height="24" rx="10" fill="#FFF1F2" stroke="#D62828" stroke-width="2.2" transform="rotate(10 88 18)"/>
        <text x="107" y="34" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="800" font-size="11" fill="#D62828" transform="rotate(10 107 34)">2+2?</text>
        <!-- Teacher Coat -->
        <rect x="44" y="88" width="52" height="36" rx="15" fill="#1D4ED8" stroke="#131722" stroke-width="3"/>
        <path d="M62 88 L78 88 L70 106 Z" fill="#FFFFFF"/>
        <!-- Cute Confused Chibi Teacher Head -->
        <circle cx="70" cy="63" r="26" fill="#F7C9A6" stroke="#131722" stroke-width="3"/>
        <path d="M44 58 C46 34, 94 34, 96 58 C86 46, 54 46, 44 58 Z" fill="#1E293B"/>
        <!-- Big Round Glasses with Squinted/Uneven Eyes -->
        <circle cx="59" cy="64" r="7.5" fill="#FFFFFF" stroke="#131722" stroke-width="2.4"/>
        <circle cx="81" cy="64" r="7.5" fill="#FFFFFF" stroke="#131722" stroke-width="2.4"/>
        <line x1="66.5" y1="64" x2="73.5" y2="64" stroke="#131722" stroke-width="2.4"/>
        <circle cx="59" cy="63" r="2.4" fill="#131722"/>
        <circle cx="81" cy="65" r="2.4" fill="#131722"/>
        <!-- Wavy "Huh?!" Mouth + Sweat Drop -->
        <path d="M62 77 Q66 74 70 77 T78 77" stroke="#131722" stroke-width="2.6" stroke-linecap="round" fill="none"/>
        <path d="M98 48 C102 55, 103 59, 98 62 C93 59, 94 55, 98 48 Z" fill="#38BDF8" stroke="#0284C7" stroke-width="1.8"/>
        <!-- Open Textbook at bottom -->
        <path d="M44 108 L70 103 L96 108 L96 124 L70 119 L44 124 Z" fill="#FFFFFF" stroke="#131722" stroke-width="2.5"/>
        <line x1="70" y1="103" x2="70" y2="119" stroke="#131722" stroke-width="2"/>
      </svg>
    `;
  }
  return `
    <svg class="w-32 h-32 mx-auto drop-shadow-md" viewBox="0 0 140 140" fill="none">
      <circle cx="70" cy="70" r="62" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="4"/>
      <rect x="44" y="90" width="52" height="34" rx="14" fill="#1D4ED8" stroke="#131722" stroke-width="3"/>
      <circle cx="70" cy="64" r="26" fill="#F7C9A6" stroke="#131722" stroke-width="3"/>
      <path d="M44 60 C46 36, 94 36, 96 60 C86 48, 54 48, 44 60 Z" fill="#1E293B"/>
      <!-- Raised Eyebrow Teacher Glasses -->
      <circle cx="59" cy="65" r="7.5" fill="#FFFFFF" stroke="#131722" stroke-width="2.5"/>
      <circle cx="81" cy="65" r="7.5" fill="#FFFFFF" stroke="#131722" stroke-width="2.5"/>
      <line x1="66.5" y1="65" x2="73.5" y2="65" stroke="#131722" stroke-width="2.5"/>
      <circle cx="60" cy="65" r="2.2" fill="#131722"/>
      <circle cx="82" cy="65" r="2.2" fill="#131722"/>
      <path d="M74 52 Q82 47 89 53" stroke="#131722" stroke-width="2.5" stroke-linecap="round" fill="none"/>
      <path d="M63 78 Q70 83 77 77" stroke="#131722" stroke-width="2.5" stroke-linecap="round" fill="none"/>
      <!-- Comic Speech Pill -->
      <rect x="84" y="18" width="46" height="22" rx="11" fill="#FACC15" stroke="#131722" stroke-width="2.2"/>
      <text x="107" y="33" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="800" font-size="11" fill="#131722">Eitss!</text>
    </svg>
  `;
}

function renderMismatchCard(m) {
  const preview = document.getElementById('generatedPreview');
  if (!preview || !m) return;
  const escAttr = s => String(s || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
  preview.innerHTML = `
    <div class="relative pt-2">
      <div class="paper-feeder-slot mx-3 sm:mx-5 relative z-10 flex items-center justify-end px-3">
        <span class="w-1.5 h-1.5 rounded-full bg-[#EA580C]"></span>
      </div>
      <div class="module-card paper-sheet paper-slide-out -mt-2 pt-7 px-5 pb-6 sm:px-7 relative z-0 rounded-t-xl text-center">
        <div class="inline-block px-3 py-1 rounded-full bg-[#FFF7ED] border border-[#FED7AA] text-[#EA580C] text-[11px] font-extrabold mb-3">
          ${m.badge}
        </div>

        <div class="my-1 anim-in">${renderMismatchStickerSVG(m.sticker)}</div>

        <h3 class="font-playful text-xl sm:text-2xl font-bold text-slate-900 leading-snug mt-3 mb-2">
          ${m.headline}
        </h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-md mx-auto mb-5">
          ${m.subcopy}
        </p>

        <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
          ${m.primaryBtn ? `
            <button type="button" onclick="tryInstantTopic('${escAttr(m.primaryBtn.jenjang)}', '${escAttr(m.primaryBtn.mapel)}', '${escAttr(m.primaryBtn.topik)}')" class="btn-tactile px-5 py-3 rounded-xl bg-[#D62828] hover:bg-[#A61B1B] text-white text-xs font-extrabold cursor-pointer">
              ${m.primaryBtn.label}
            </button>
          ` : ''}
          ${m.altBtn ? `
            <button type="button" onclick="tryInstantTopic('${escAttr(m.altBtn.jenjang)}', '${escAttr(m.altBtn.mapel)}', '${escAttr(m.altBtn.topik)}')" class="btn-tactile px-5 py-3 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] hover:bg-blue-100 text-xs font-extrabold cursor-pointer">
              ${m.altBtn.label}
            </button>
          ` : ''}
        </div>
        ${m.allowManualNotesTopic ? `
          <div class="mt-4 pt-3 border-t border-dashed border-[#E7E1D6]">
            <button type="button" onclick="renderCustomNotesCard('${escAttr(m.allowManualNotesTopic)}', SorakApp.selectedCount || 15)" class="text-[11px] font-semibold text-slate-400 hover:text-slate-700 hover:underline cursor-pointer">
              Tetap buat kuis dari catatan manualku untuk "${m.allowManualNotesTopic}" →
            </button>
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

function convertTeacherNotesNow(topik) {
  const ta = document.getElementById('teacherNotesPaste');
  const raw = (ta && ta.value.trim()) || '';
  if (!raw) {
    showToast('Tempel minimal 3 baris catatan materi dulu ya!');
    if (ta) ta.focus();
    return;
  }
  const mapel = document.getElementById('inputMapel')?.value || 'Umum';
  // Context-aware banter / profanity check on pasted notes too (never generate silly "Babi ___ = babi anjing"!)
  if (SorakGenerator.detectCurriculumMismatch) {
    const mm = SorakGenerator.detectCurriculumMismatch(SorakApp.selectedJenjang, mapel, `${topik} ${raw}`);
    if (mm && mm.kind === 'prank') {
      SorakSound.wrong();
      renderMismatchCard(mm);
      showToast('Hahaha ketahuan iseng di catatan juga nih!');
      return;
    }
  }
  const maxQ = SorakBilling.PRO_MAX_QUESTIONS || 45;
  const count = Math.min(maxQ, SorakApp.selectedCount || 15);
  const qs = (window.SorakCurriculum ? window.SorakCurriculum.parseTeacherNotesToQuiz(raw, topik, count) : []).slice(0, maxQ);
  if (qs.length < 3) {
    showToast('Tempel minimal 3 baris materi format "Istilah = Pengertian" supaya pilihan jawabannya bermutu ya!');
    return;
  }
  const style = document.getElementById('inputStyle')?.value || 'Kurikulum Merdeka';
  const tier = SorakApp.selectedJenjang.includes('TK') ? 'tk'
    : SorakApp.selectedJenjang.includes('SD') ? 'sd'
    : SorakApp.selectedJenjang.includes('SMP') ? 'smp' : 'sma';
  const newPack = {
    id: 'srkin-' + Date.now(),
    jenjang: SorakApp.selectedJenjang,
    mapel,
    topik,
    style,
    sourceLabel: 'Dari Catatan Guru',
    tier,
    createdAt: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
    questions: qs
  };
  SorakApp.packs.unshift(newPack);
  if (!SorakBilling.isPro() && SorakApp.packs.length > SorakBilling.FREE_MAX_PACKS) {
    SorakApp.packs = SorakApp.packs.slice(0, SorakBilling.FREE_MAX_PACKS);
  }
  savePacks(SorakApp.packs);
  SorakApp.activePack = newPack;
  SorakApp.hasGeneratedInSession = true;
  SorakSound.bell();
  if (typeof SorakFX !== 'undefined') {
    const srcEl = document.getElementById('generateBtn');
    if (SorakFX.quizForgeBurst && srcEl) SorakFX.quizForgeBurst(srcEl, document.getElementById('generatedPreview'));
    else SorakFX.balloonBurst({ x: window.innerWidth * 0.65, y: 260, color: '#D62828' });
  }
  showToast(`Mantap! ${qs.length} soal "${topik}" dari catatanmu langsung siap dimainkan!`);
  renderBuatView();
}

function renderCustomNotesCard(topik, count) {
  const preview = document.getElementById('generatedPreview');
  if (!preview) return;
  const escT = String(topik || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
  preview.innerHTML = `
    <div class="relative pt-2">
      <div class="paper-feeder-slot mx-3 sm:mx-5 relative z-10 flex items-center justify-end px-3">
        <span class="w-1.5 h-1.5 rounded-full bg-[#1D4ED8]"></span>
      </div>
      <div class="module-card paper-sheet paper-slide-out -mt-2 pt-7 px-5 pb-6 sm:px-6 relative z-0 rounded-t-xl">
        <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-[11px] font-extrabold mb-3">
          <span>Mode Catatan Guru Instan · Tanpa Ribet</span>
        </div>
        <h3 class="font-display text-xl font-extrabold text-slate-900 mb-1.5">
          Ubah Catatan "${topik}" Jadi Game Kelas dalam 1 Detik!
        </h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
          Tempel ringkasan materi atau daftar istilah dari buku/Word di bawah ini (pisahkan dengan tanda <b>=</b> atau titik dua), langsung otomatis jadi kuis interaktif siap main!
        </p>

        <div class="p-4 rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] space-y-2.5 mb-5">
          <label for="teacherNotesPaste" class="block text-xs font-extrabold text-slate-700">Tempel Catatan Materi "${topik}" (1 Baris = 1 Soal)</label>
          <textarea id="teacherNotesPaste" rows="5" placeholder="Contoh:&#10;Fotosintesis = Proses tumbuhan hijau membuat makanan dengan cahaya matahari&#10;Klorofil = Zat hijau daun penangkap cahaya&#10;Stomata = Mulut daun tempat keluar masuk udara&#10;Xilem = Pembuluh pengangkut air dari akar ke daun" class="w-full rounded-xl border border-[#DFDCD3] bg-white p-3 text-xs font-semibold text-slate-800 leading-relaxed outline-none focus:border-[#1D4ED8]"></textarea>
          <button type="button" onclick="convertTeacherNotesNow('${escT}')" class="btn-tactile w-full py-3 rounded-xl bg-[#D62828] hover:bg-[#A61B1B] text-white text-xs font-extrabold cursor-pointer">
            Ubah Catatan Jadi Kuis &amp; Mainkan Sekarang →
          </button>
        </div>

        <div class="text-xs font-extrabold text-slate-500 mb-2">Atau pilih cabang pelajaran yang langsung jadi 30 soal otomatis:</div>
        <div class="flex flex-wrap gap-2">
          <button type="button" onclick="tryInstantTopic('SMA (Kelas 10–12)', 'Matematika', 'Trigonometri')" class="px-3 py-1.5 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] text-[#D62828] text-xs font-extrabold cursor-pointer">Trigonometri</button>
          <button type="button" onclick="tryInstantTopic('SMA (Kelas 10–12)', 'Matematika', 'Matriks & Vektor')" class="px-3 py-1.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-xs font-extrabold cursor-pointer">Matriks &amp; Vektor</button>
          <button type="button" onclick="tryInstantTopic('SMP (Kelas 7–9)', 'IPA Terpadu', 'Fisika (Gaya, Energi & Listrik)')" class="px-3 py-1.5 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] text-xs font-extrabold cursor-pointer">Fisika</button>
          <button type="button" onclick="tryInstantTopic('SMA (Kelas 10–12)', 'Kimia', 'Kimia (Unsur, pH & Ikatan)')" class="px-3 py-1.5 rounded-xl bg-[#FFF7ED] border border-[#FED7AA] text-[#EA580C] text-xs font-extrabold cursor-pointer">Kimia</button>
          <button type="button" onclick="tryInstantTopic('SMA (Kelas 10–12)', 'Biologi', 'Biologi (Sel, Enzim & Genetika)')" class="px-3 py-1.5 rounded-xl bg-[#F1F5F9] border border-slate-300 text-slate-700 text-xs font-extrabold cursor-pointer">Biologi</button>
          <button type="button" onclick="tryInstantTopic('SMP (Kelas 7–9)', 'IPS Terpadu', 'Sejarah Nusantara & Kemerdekaan')" class="px-3 py-1.5 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] text-[#D62828] text-xs font-extrabold cursor-pointer">Sejarah</button>
          <button type="button" onclick="tryInstantTopic('SMA (Kelas 10–12)', 'Ekonomi & Geografi', 'Ekonomi, Geografi & Sosiologi')" class="px-3 py-1.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-xs font-extrabold cursor-pointer">Ekonomi &amp; Geo</button>
          <button type="button" onclick="tryInstantTopic('SMP (Kelas 7–9)', 'Informatika', 'Informatika & Algoritma')" class="px-3 py-1.5 rounded-xl bg-[#F1F5F9] border border-slate-300 text-slate-700 text-xs font-extrabold cursor-pointer">Informatika</button>
        </div>
      </div>
    </div>
  `;
}

function handleHeaderPlanClick() {
  if (SorakBilling.isPro()) switchTab('akun');
  else openPaywallSheet('header');
}

function updateHeaderStatus() {
  const pro = SorakBilling.isPro();
  const btn = document.getElementById('headerPlanBtn');
  if (!btn) return;
  if (pro) {
    btn.textContent = 'Pro Aktif';
    btn.className = 'px-3.5 py-2 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-xs font-extrabold cursor-pointer whitespace-nowrap';
  } else {
    btn.textContent = 'Mulai Pro · Rp 14.999';
    btn.className = 'btn-tactile px-3.5 py-2 rounded-xl bg-[#D62828] hover:bg-[#A61B1B] text-white text-xs font-extrabold cursor-pointer whitespace-nowrap';
  }
}

/* ==================== UNIFIED RESPONSIVE NAVIGATION ==================== */
function switchTab(tabName) {
  SorakSound.tap();
  if (tabName !== 'kelas') {
    if (SorakApp.cinemaMode) exitCinemaRoom(true);
    if (typeof SorakGames !== 'undefined') SorakGames.cleanup();
    if (typeof SorakClassroom !== 'undefined' && SorakClassroom.stopLiveDemoSim) SorakClassroom.stopLiveDemoSim();
    if (typeof SorakFX !== 'undefined') SorakFX.stop();
  }
  SorakApp.tab = tabName;

  ['buat', 'kelas', 'arsip', 'akun'].forEach(t => {
    const view = document.getElementById(`view-${t}`);
    const mNav = document.getElementById(`mnav-${t}`);
    const dNav = document.getElementById(`dnav-${t}`);
    const active = t === tabName;
    if (view) {
      view.classList.toggle('hidden', !active);
      if (active) {
        view.classList.remove('view-seamless-in');
        void view.offsetWidth;
        view.classList.add('view-seamless-in');
      }
    }
    if (mNav) {
      mNav.className = `flex-1 flex flex-col items-center justify-center py-2 text-[11px] font-extrabold transition cursor-pointer ${
        active ? 'text-[#D62828]' : 'text-slate-400 hover:text-slate-700'
      }`;
    }
    if (dNav) {
      dNav.className = `relative z-10 px-4 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
        active ? 'text-white dark-active-nav' : 'text-slate-600 hover:text-slate-900'
      }`;
    }
  });
  if (typeof SorakMotion !== 'undefined') setTimeout(() => SorakMotion.syncNavPill(tabName), 15);

  if (tabName === 'buat') {
    renderBuatView();
    if (typeof SorakHeroAnim !== 'undefined' && SorakHeroAnim.resize) requestAnimationFrame(() => SorakHeroAnim.resize());
  }
  if (tabName === 'kelas') renderKelasView();
  if (tabName === 'arsip') renderArsipView();
  if (tabName === 'akun') renderAkunView();
  if (typeof SorakAnalytics !== 'undefined') SorakAnalytics.trackViewContent(`tab-${tabName}`);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ==================== TAB 1: BUAT KUIS ==================== */
function renderBuatView() {
  const pro = SorakBilling.isPro();
  const pack = SorakApp.activePack;

  document.getElementById('quickPresetRow').innerHTML = SorakGenerator.QUICK_PRESETS.map((p, idx) => {
    const dot = p.tier === 'tk' ? 'bg-[#EA580C]' : p.tier === 'sd' ? 'bg-[#D62828]' : p.tier === 'smp' ? 'bg-[#1D4ED8]' : 'bg-[#475569]';
    const isSel = SorakApp.hasGeneratedInSession && pack && pack.jenjang === p.jenjang && pack.topik === p.topik;
    return `
      <button type="button" onclick="applyQuickPreset(${idx})" class="card-spring shrink-0 lg:shrink lg:min-w-0 px-3 py-2 rounded-2xl text-left transition cursor-pointer ${
        isSel
          ? 'bg-[#131722] text-white border border-[#131722]'
          : 'bg-white border border-[#E7E1D6] hover:border-[#131722]'
      }">
        <div class="flex items-center gap-1.5 text-[11px] font-extrabold ${isSel ? 'text-slate-300' : 'text-slate-500'}">
          <span class="w-2 h-2 rounded-full shrink-0 ${dot}"></span>
          <span class="truncate">${p.jenjang.split(' ')[0]} · ${p.mapel}</span>
        </div>
        <div class="text-xs font-bold mt-0.5 leading-snug ${isSel ? 'text-white' : 'text-slate-900'}">${p.topik}</div>
      </button>
    `;
  }).join('');

  const preview = document.getElementById('generatedPreview');

  // CLEAN EMPTY INITIAL STATE: Restores our beloved Cute Chibi Classroom Animation waiting for user input!
  if (!SorakApp.hasGeneratedInSession || !pack) {
    preview.innerHTML = `
      <div class="relative pt-2 anim-in">
        <div class="paper-feeder-slot mx-3 sm:mx-5 relative z-10 flex items-center justify-end px-3">
          <span class="w-1.5 h-1.5 rounded-full bg-[#D62828]"></span>
        </div>
        <div class="module-card -mt-2 pt-7 px-5 pb-6 sm:px-6 relative z-0 rounded-t-xl">
          <div class="rounded-2xl border border-[#E7E1D6] overflow-hidden mb-4">
            <canvas id="chibiClassroomCanvas" class="w-full h-[225px] sm:h-[250px] block"></canvas>
          </div>
          <div>
            <h3 class="font-display text-lg font-extrabold text-slate-900">Lembar Kuis Siap Dicetak</h3>
            <p class="text-xs text-slate-500 mt-0.5">Ketik <b>Topik / Bab Pelajaran</b> di panel kiri lalu klik <b>Buat Soal Sekarang</b> — lembar soal langsung meluncur keluar di sini.</p>
          </div>
        </div>
      </div>
    `;
    return;
  }

  const ent = SorakBilling.getEntitlements ? SorakBilling.getEntitlements() : { canRenamePack: pro, canEditQuestion: pro, canAddDeleteQuestion: false };
  const freeMax = SorakBilling.FREE_MAX_QUESTIONS;
  const visible = pro ? pack.questions.length : Math.min(freeMax, pack.questions.length);
  const locked = Math.max(0, pack.questions.length - visible);
  const tierBadge = pack.tier === 'tk' ? 'bg-[#FFF7ED] text-[#EA580C] border-[#FED7AA]'
    : pack.tier === 'sd' ? 'bg-[#FFF1F2] text-[#D62828] border-[#FECDD3]'
    : pack.tier === 'smp' ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
    : 'bg-[#F1F5F9] text-[#475569] border-slate-300';
  const defaultPlayAction = pack.tier === 'tk' ? "openModeFromPreview('balloon')" : "switchTab('kelas')";
  const cog = (typeof window.SorakEngine2000 !== 'undefined' && window.SorakEngine2000.summarizeCognitiveProfile)
    ? window.SorakEngine2000.summarizeCognitiveProfile(pack.questions)
    : { c2Pct: 30, c3Pct: 40, hotsPct: 30, hots: 0 };

  function levelBadgeHTML(lv) {
    const s = String(lv || 'C3 Aplikasi');
    const up = s.toUpperCase();
    const cls = (up.includes('C5') || up.includes('EVALUASI'))
      ? 'bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]'
      : (up.includes('C4') || up.includes('HOTS') || up.includes('KREATIF'))
        ? 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]'
        : (up.includes('C3') || up.includes('LOGIKA'))
          ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
          : 'bg-emerald-50 text-emerald-700 border-emerald-200';
    return `<span class="inline-flex items-center px-2 py-0.5 rounded-md border text-[9.5px] font-extrabold ${cls}">${s}</span>`;
  }

  function renderQuestionCardHTML(q, numIdx) {
    const letters = ['A', 'B', 'C', 'D'];
    const showKey = !SorakApp.hidePreviewKeys;
    return `
      <div class="stagger-item p-3.5 sm:p-4 rounded-2xl bg-white/95 border border-[#E7E1D6] hover:border-[#BFDBFE] transition group">
        <div class="flex items-start justify-between gap-2 mb-1.5">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-lg bg-[#131722] text-white text-[10px] font-extrabold">#${numIdx + 1}</span>
            ${levelBadgeHTML(q.level || (pack.tier === 'tk' ? 'Mengenal' : 'C3 Aplikasi'))}
            ${q.subtopic ? `<span class="text-[10px] font-bold text-slate-500">· ${q.subtopic}</span>` : ''}
          </div>
        </div>
        <div class="text-xs sm:text-[13.5px] font-extrabold text-slate-900 leading-relaxed whitespace-pre-line mb-2.5">${q.q}</div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 mb-2">
          ${(q.opts || []).map((opt, oi) => {
            const isAns = showKey && oi === q.ans;
            return `
              <div class="px-2.5 py-1.5 rounded-xl border text-[11px] sm:text-xs flex items-start gap-1.5 leading-snug ${
                isAns
                  ? 'bg-emerald-50/90 border-emerald-400 text-emerald-950 font-extrabold'
                  : 'bg-[#FAF7F2]/75 border-[#E7E1D6] text-slate-700 font-semibold'
              }">
                <span class="shrink-0 font-extrabold ${isAns ? 'text-emerald-700' : 'text-slate-500'}">${letters[oi]}.</span>
                <span class="flex-1">${opt}</span>
                ${isAns ? '<span class="shrink-0 text-emerald-600 font-extrabold">✓</span>' : ''}
              </div>
            `;
          }).join('')}
        </div>
        ${showKey && q.hint ? `
          <div class="px-3 py-2 rounded-xl bg-[#EFF6FF]/80 border border-[#BFDBFE]/80 text-[11px] font-semibold text-[#1E3A8A] leading-relaxed">
            <span class="font-extrabold text-[#1D4ED8]">💡 Pembahasan:</span> ${q.hint}
          </div>
        ` : (!showKey ? `<div class="text-[10.5px] font-bold text-slate-400">Kunci &amp; pembahasan disembunyikan (Mode Proyektor)</div>` : '')}
      </div>
    `;
  }

  preview.innerHTML = `
    <div class="relative pt-2">
      <!-- Minimal Stationery Paper-Feeder Slot with Glowing Laser Indicator -->
      <div class="paper-feeder-slot mx-3 sm:mx-5 relative z-10 flex items-center justify-between px-3.5">
        <span class="text-[9.5px] font-extrabold tracking-wide text-slate-400">SorakIN · Kurikulum Merdeka</span>
        <span class="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34D399]"></span>
      </div>

      <!-- Tactile Thermal-Printed Lembar Soal with Laser Scan Reveal + Real Serrated Tear-Off Edge! -->
      <div class="module-card paper-sheet paper-slide-out receipt-edge laser-print-reveal -mt-2 pt-7 px-5 pb-6 sm:px-6 sm:pb-7 relative z-0 rounded-t-xl">
      <div class="flex flex-wrap items-start justify-between gap-3 pb-4 mb-3.5 border-b border-[#E7E1D6]">
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="inline-block px-2.5 py-0.5 rounded-full border text-[11px] font-extrabold ${tierBadge}">${pack.jenjang.split(' ')[0]} · ${pack.mapel}</span>
            <span class="inline-block px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-[11px] font-extrabold">${pack.style || 'Kurikulum Merdeka'}</span>
            ${pack.sourceLabel ? `<span class="inline-block px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[10.5px] font-extrabold">${pack.sourceLabel}</span>` : ''}
          </div>
          <h3 class="font-display text-xl font-extrabold text-slate-900 mt-1.5">${pack.topik}</h3>
          <div class="text-xs font-semibold text-slate-500 mt-0.5">${pack.questions.length} butir soal terstruktur · pengecoh diagnostik + pembahasan langkah demi langkah</div>
        </div>
        <button type="button" onclick="${defaultPlayAction}" class="btn-tactile shrink-0 px-4 py-2.5 rounded-xl bg-[#D62828] hover:bg-[#A61B1B] text-white text-xs font-extrabold cursor-pointer">
          Mainkan di Kelas →
        </button>
      </div>

      <!-- Cognitive Quality Meter (Bloom's Taxonomy Distribution Bar!) -->
      <div class="p-3 rounded-2xl bg-[#FAF7F2] border border-[#E7E1D6] mb-3.5">
        <div class="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-extrabold text-slate-600 mb-1.5">
          <span>Peta Mutu Kognitif Paket</span>
          <div class="flex flex-wrap items-center gap-2.5">
            <span class="inline-flex items-center gap-1 text-[#B45309]"><span class="w-2 h-2 rounded-full bg-[#F59E0B]"></span>${pack.tier === 'tk' ? 'Kreatif' : 'HOTS (C4–C5)'} ${cog.hotsPct}%</span>
            <span class="inline-flex items-center gap-1 text-[#1D4ED8]"><span class="w-2 h-2 rounded-full bg-[#2563EB]"></span>${pack.tier === 'tk' ? 'Logika' : 'Aplikasi (C3)'} ${cog.c3Pct}%</span>
            <span class="inline-flex items-center gap-1 text-emerald-700"><span class="w-2 h-2 rounded-full bg-emerald-500"></span>${pack.tier === 'tk' ? 'Mengenal' : 'Konsep (C2)'} ${cog.c2Pct}%</span>
          </div>
        </div>
        <div class="w-full h-2 rounded-full bg-slate-200/80 overflow-hidden flex">
          <div class="h-full bg-[#F59E0B] transition-all duration-500" style="width:${cog.hotsPct}%"></div>
          <div class="h-full bg-[#2563EB] transition-all duration-500" style="width:${cog.c3Pct}%"></div>
          <div class="h-full bg-emerald-500 transition-all duration-500" style="width:${cog.c2Pct}%"></div>
        </div>
      </div>

      <!-- Clean Unified Quiz Utility Strip (1 Single Authoritative Edit Studio Button + Shuffle + Hide Key!) -->
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span class="text-[11px] font-extrabold text-slate-500">Pratinjau Butir Soal &amp; Pembahasan</span>
        <div class="flex flex-wrap items-center gap-1.5">
          <button type="button" onclick="openPackEditor('${pack.id}')" class="px-3 py-1.5 rounded-lg bg-[#131722] text-white text-[10.5px] font-extrabold cursor-pointer">
            ${ent.canEditQuestion ? '✎ Edit Paket & Soal' : '🔒 Edit Paket & Soal'}
          </button>
          <button type="button" onclick="shuffleActivePackQuestions()" class="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#EFF6FF] border border-[#E7E1D6] text-[10.5px] font-extrabold text-slate-700 cursor-pointer">🔀 Acak Urutan</button>
          <button type="button" onclick="togglePreviewAnswers()" class="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#EFF6FF] border border-[#E7E1D6] text-[10.5px] font-extrabold text-slate-700 cursor-pointer">
            ${SorakApp.hidePreviewKeys ? '👁 Tampilkan Kunci' : '🙈 Sembunyikan Kunci'}
          </button>
          <button type="button" onclick="shareSorakinToWhatsApp('quiz-preview')" class="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[10.5px] font-extrabold text-emerald-800 cursor-pointer">
            Bagikan ke Grup WA ↗
          </button>
        </div>
      </div>

      ${SorakApp.addingManualQ ? `
        <div class="p-4 rounded-2xl bg-[#EFF6FF]/70 border-2 border-[#1D4ED8] space-y-2.5 mb-3 anim-in">
          <div class="flex items-center justify-between">
            <span class="text-xs font-extrabold text-[#1D4ED8]">+ Tambah Butir Soal Manual Baru (Paket Gold/Diamond)</span>
            <button type="button" onclick="cancelAddManualQuestion()" class="text-[11px] font-bold text-slate-500 cursor-pointer">Batal</button>
          </div>
          <textarea id="newManualQText" rows="2" placeholder="Tulis pertanyaan atau stimulus kasus AKM di sini..." class="w-full rounded-xl border border-[#BFDBFE] bg-white px-3 py-2 text-xs font-bold text-slate-900 outline-none"></textarea>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            ${[0, 1, 2, 3].map(oi => `
              <div class="flex items-center gap-1.5">
                <span class="text-[11px] font-extrabold text-[#1D4ED8] w-4">${['A', 'B', 'C', 'D'][oi]}.</span>
                <input id="newManualQOpt${oi}" type="text" placeholder="Pilihan ${['A', 'B', 'C', 'D'][oi]}" class="flex-1 rounded-lg border border-[#DFDCD3] bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none" />
              </div>
            `).join('')}
          </div>
          <input id="newManualQHint" type="text" placeholder="Pembahasan langkah demi langkah (opsional)..." class="w-full rounded-lg border border-[#BFDBFE] bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none" />
          <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div class="flex flex-wrap items-center gap-2">
              <label class="flex items-center gap-1 text-[11px] font-extrabold text-slate-700">
                <span>Kunci:</span>
                <select id="newManualQAns" class="rounded-lg border border-[#DFDCD3] bg-white px-2 py-1 text-xs font-extrabold cursor-pointer">
                  <option value="0">A</option><option value="1">B</option><option value="2">C</option><option value="3">D</option>
                </select>
              </label>
            </div>
            <button type="button" onclick="saveNewManualQuestion()" class="btn-tactile px-4 py-1.5 rounded-xl bg-[#1D4ED8] text-white text-xs font-extrabold cursor-pointer">Tambahkan ke Paket ✓</button>
          </div>
        </div>
      ` : ''}

      <!-- Visible Questions with Full 4 Options, Bloom's Badge, Pembahasan & Inline 1-Tap Teacher Editor! -->
      <div class="space-y-2.5">
        ${pack.questions.slice(0, Math.min(5, visible)).map((q, idx) => {
          if (SorakApp.editingQIdx === idx) {
            return `
              <div class="p-3.5 rounded-2xl bg-[#EFF6FF]/60 border-2 border-[#1D4ED8] space-y-2.5 anim-in">
                <div class="flex items-center justify-between">
                  <span class="text-[11px] font-extrabold text-[#1D4ED8]">Edit Soal #${idx + 1}</span>
                  <button type="button" onclick="cancelInlineEditQuestion()" class="text-[11px] font-bold text-slate-500 cursor-pointer">Batal</button>
                </div>
                <textarea id="editQText" rows="2" class="w-full rounded-xl border border-[#BFDBFE] bg-white px-3 py-2 text-xs font-bold text-slate-900 outline-none">${q.q}</textarea>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  ${[0, 1, 2, 3].map(oi => `
                    <div class="flex items-center gap-1.5">
                      <span class="text-[11px] font-extrabold text-[#1D4ED8] w-4">${['A', 'B', 'C', 'D'][oi]}.</span>
                      <input id="editQOpt${oi}" type="text" value="${String(q.opts[oi] || '').replace(/"/g, '&quot;')}" class="flex-1 rounded-lg border border-[#DFDCD3] bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none" />
                    </div>
                  `).join('')}
                </div>
                <input id="editQHint" type="text" value="${String(q.hint || '').replace(/"/g, '&quot;')}" placeholder="Pembahasan singkat untuk guru & siswa..." class="w-full rounded-lg border border-[#BFDBFE] bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none" />
                <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label class="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-700">
                    <span>Kunci Benar:</span>
                    <select id="editQAns" class="rounded-lg border border-[#DFDCD3] bg-white px-2 py-1 text-xs font-extrabold cursor-pointer">
                      ${[0, 1, 2, 3].map(oi => `<option value="${oi}" ${q.ans === oi ? 'selected' : ''}>Pilihan ${['A', 'B', 'C', 'D'][oi]}</option>`).join('')}
                    </select>
                  </label>
                  <div class="flex items-center gap-1.5">
                    ${ent.canAddDeleteQuestion && pack.questions.length > 5 ? `<button type="button" onclick="deleteQuestionAt(${idx})" class="px-3 py-1.5 rounded-xl bg-[#FFF1F2] text-[#D62828] text-xs font-extrabold cursor-pointer">Hapus</button>` : ''}
                    <button type="button" onclick="saveInlineEditQuestion(${idx})" class="btn-tactile px-4 py-1.5 rounded-xl bg-[#1D4ED8] text-white text-xs font-extrabold cursor-pointer">Simpan Soal ✓</button>
                  </div>
                </div>
              </div>
            `;
          }
          return renderQuestionCardHTML(q, idx, true);
        }).join('')}
      </div>

      ${visible > 5 ? `
        <details class="mt-3">
          <summary class="text-xs font-extrabold text-[#1D4ED8] cursor-pointer py-1.5">
            Tampilkan soal #6 sampai #${visible} (${visible - 5} soal lainnya + pembahasan)
          </summary>
          <div class="space-y-2.5 mt-2 max-h-[420px] overflow-y-auto pr-1">
            ${pack.questions.slice(5, visible).map((q, idx) => renderQuestionCardHTML(q, idx + 5, true)).join('')}
          </div>
        </details>
      ` : ''}

      <!-- Smart Value Gate (Soal #11–#30) -->
      ${!pro && locked > 0 ? `
        <div class="relative mt-4 pt-2 min-h-[260px]">
          <div class="blur-wall space-y-2">
            ${pack.questions.slice(visible, visible + 4).map((q, idx) => `
              <div class="p-3.5 rounded-xl bg-white border border-[#E7E1D6]">
                <div class="text-xs font-bold">${visible + idx + 1}. ${q.q}</div>
                <div class="text-[11px]">Kunci: ${q.opts[q.ans]}</div>
              </div>
            `).join('')}
          </div>

          <div class="absolute inset-0 flex items-center justify-center p-2">
            <div class="module-card p-5 sm:p-6 max-w-md w-full text-center border-[#E5E7EB] shadow-xl bg-white/98">
              <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10.5px] font-bold mb-2">
                +${locked} Soal Lainnya Tersedia
              </div>
              <div class="font-display text-base sm:text-lg font-extrabold text-slate-900 leading-snug mb-1.5">
                Buka Seluruh ${pack.questions.length} Soal &amp; Evaluasi Kelas
              </div>
              <p class="text-xs text-slate-500 mb-4 leading-relaxed">
                Akses penuh semua butir soal HOTS, editor paket manual, arena HP hingga 50 murid, serta cetak PDF/Word &amp; rekap nilai. Mulai Rp 14.999/bulan.
              </p>
              <button type="button" onclick="openPaywallSheet('unlock-full')" class="pricing-btn-primary w-full py-2.5 rounded-xl text-xs font-bold cursor-pointer transition">
                Lihat Paket Langganan →
              </button>
            </div>
          </div>
        </div>
      ` : ''}
      </div>
    </div>
  `;
  if (typeof SorakMotion !== 'undefined') SorakMotion.hydrate(preview);
}

function shuffleActivePackQuestions() {
  const pack = SorakApp.activePack;
  if (!pack || !pack.questions || pack.questions.length < 2) return;
  SorakSound.tap();
  pack.questions = [...pack.questions].sort(() => Math.random() - 0.5);
  SorakApp.editingQIdx = -1;
  savePacks(SorakApp.packs);
  renderBuatView();
  showToast('Urutan soal berhasil diacak ulang!');
}

function togglePreviewAnswers() {
  SorakSound.tap();
  SorakApp.hidePreviewKeys = !SorakApp.hidePreviewKeys;
  renderBuatView();
}

function startRenamePack(packId, origin = 'buat') {
  const ent = SorakBilling.getEntitlements ? SorakBilling.getEntitlements() : { canRenamePack: SorakBilling.isPro() };
  if (!ent.canRenamePack) {
    SorakSound.tap();
    showToast('Edit nama paket soal terbuka mulai Paket Silver Pro (Rp 14.999/bln).');
    openPaywallSheet('rename-pack');
    return;
  }
  SorakSound.tap();
  SorakApp.renamingPackId = packId;
  if (origin === 'arsip') renderArsipView();
  else renderBuatView();
}

function cancelRenamePack() {
  SorakSound.tap();
  SorakApp.renamingPackId = null;
  if (SorakApp.tab === 'arsip') renderArsipView();
  else renderBuatView();
}

function saveRenamePack(packId, inputId) {
  const inp = document.getElementById(inputId);
  const nextTitle = (inp && inp.value.trim()) || '';
  if (!nextTitle) { showToast('Nama paket soal tidak boleh kosong.'); return; }
  const target = SorakApp.packs.find(p => p.id === packId);
  if (target) target.topik = nextTitle;
  if (SorakApp.activePack && SorakApp.activePack.id === packId) SorakApp.activePack.topik = nextTitle;
  SorakApp.renamingPackId = null;
  savePacks(SorakApp.packs);
  SorakSound.bell();
  if (SorakApp.tab === 'arsip') renderArsipView();
  else renderBuatView();
  showToast(`Nama paket diperbarui menjadi "${nextTitle}" ✓`);
}

function openAddManualQuestion() {
  const ent = SorakBilling.getEntitlements ? SorakBilling.getEntitlements() : { canAddDeleteQuestion: false };
  if (!ent.canAddDeleteQuestion) {
    SorakSound.tap();
    showToast('Tambah & hapus soal manual dari nol terbuka di Paket Gold (1 Semester) & Diamond!');
    openPaywallSheet('add-manual-q');
    return;
  }
  SorakSound.tap();
  SorakApp.addingManualQ = true;
  SorakApp.editingQIdx = -1;
  renderBuatView();
}

function cancelAddManualQuestion() {
  SorakSound.tap();
  SorakApp.addingManualQ = false;
  renderBuatView();
}

function saveNewManualQuestion() {
  const pack = SorakApp.activePack;
  if (!pack) return;
  const maxQ = SorakBilling.PRO_MAX_QUESTIONS || 45;
  if (pack.questions.length >= maxQ) {
    SorakSound.tap();
    showToast(`Kapasitas ${maxQ} butir soal per paket sudah penuh agar arena kelas tetap lancar.`);
    return;
  }
  const qTxt = (document.getElementById('newManualQText')?.value || '').trim();
  const opts = [0, 1, 2, 3].map(i => (document.getElementById(`newManualQOpt${i}`)?.value || '').trim());
  if (!qTxt || opts.some(o => !o)) {
    showToast('Lengkapi pertanyaan dan keempat pilihan A–D dulu ya.');
    return;
  }
  const ans = Math.min(3, Math.max(0, Number(document.getElementById('newManualQAns')?.value) || 0));
  const hint = (document.getElementById('newManualQHint')?.value || '').trim() || 'Soal disusun manual oleh guru.';
  pack.questions.unshift({ q: qTxt, opts, ans, level: 'C3 Aplikasi', subtopic: 'Soal Manual Guru', hint });
  SorakApp.addingManualQ = false;
  savePacks(SorakApp.packs);
  SorakSound.bell();
  renderBuatView();
  showToast('Soal manual baru ditambahkan ke posisi #1 ✓');
}

function deleteQuestionAt(idx) {
  const ent = SorakBilling.getEntitlements ? SorakBilling.getEntitlements() : { canAddDeleteQuestion: false };
  if (!ent.canAddDeleteQuestion) { openPaywallSheet('delete-q'); return; }
  const pack = SorakApp.activePack;
  if (!pack || pack.questions.length <= 5) { showToast('Minimal 5 soal per paket.'); return; }
  pack.questions.splice(idx, 1);
  SorakApp.editingQIdx = -1;
  savePacks(SorakApp.packs);
  SorakSound.tap();
  renderBuatView();
  showToast('Butir soal dihapus.');
}

function startInlineEditQuestion(idx) {
  const ent = SorakBilling.getEntitlements ? SorakBilling.getEntitlements() : { canEditQuestion: SorakBilling.isPro() };
  if (!ent.canEditQuestion) {
    SorakSound.tap();
    showToast('Edit butir soal manual terbuka mulai Paket Silver Pro (Rp 14.999/bln).');
    openPaywallSheet('edit-question');
    return;
  }
  SorakSound.tap();
  SorakApp.addingManualQ = false;
  SorakApp.editingQIdx = idx;
  renderBuatView();
}

function cancelInlineEditQuestion() {
  SorakSound.tap();
  SorakApp.editingQIdx = -1;
  renderBuatView();
}

function saveInlineEditQuestion(idx) {
  const pack = SorakApp.activePack;
  if (!pack || !pack.questions[idx]) return;
  const qTxt = (document.getElementById('editQText')?.value || '').trim();
  if (!qTxt) { showToast('Teks soal tidak boleh kosong.'); return; }
  const opts = [0, 1, 2, 3].map(i => (document.getElementById(`editQOpt${i}`)?.value || '').trim() || pack.questions[idx].opts[i]);
  const hintTxt = (document.getElementById('editQHint')?.value || '').trim();
  const ans = Math.min(3, Math.max(0, Number(document.getElementById('editQAns')?.value) || 0));
  pack.questions[idx] = { ...pack.questions[idx], q: qTxt, opts, ans, hint: hintTxt || pack.questions[idx].hint };
  SorakApp.editingQIdx = -1;
  savePacks(SorakApp.packs);
  SorakSound.bell();
  renderBuatView();
  showToast(`Soal #${idx + 1} berhasil diperbarui!`);
}

function selectJenjangChip(jenjang, silent = false, preferredMapel = null) {
  if (!silent) SorakSound.tap();
  SorakApp.selectedJenjang = jenjang;
  document.querySelectorAll('.jenjang-chip').forEach(btn => {
    const active = btn.dataset.val === jenjang;
    const tier = btn.dataset.tier;
    if (active) {
      btn.className = `jenjang-chip flex-1 py-2.5 rounded-xl font-extrabold text-xs transition cursor-pointer ${
        tier === 'tk' ? 'bg-[#EA580C] text-white' : tier === 'sd' ? 'bg-[#D62828] text-white' : tier === 'smp' ? 'bg-[#1D4ED8] text-white' : 'bg-[#475569] text-white'
      }`;
    } else {
      btn.className = 'jenjang-chip flex-1 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E7E1D6] text-slate-600 font-bold text-xs transition cursor-pointer';
    }
  });
  populateMapelForJenjang(jenjang, preferredMapel);
  document.querySelectorAll('.spot-j-btn').forEach(btn => {
    const act = btn.dataset.spotJ === jenjang;
    btn.className = act
      ? 'spot-j-btn px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold bg-[#131722] text-white cursor-pointer transition'
      : 'spot-j-btn px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold text-slate-500 hover:text-slate-900 cursor-pointer transition';
  });
}

function applyQuickPreset(idx) {
  const p = SorakGenerator.QUICK_PRESETS[idx];
  if (!p) return;
  selectJenjangChip(p.jenjang, false, p.mapel);
  document.getElementById('inputTopik').value = p.topik;
  handleGenerateNow();
}

async function handleGenerateNow(e) {
  if (e) e.preventDefault();
  SorakSound.tap();
  const mapel = document.getElementById('inputMapel').value;
  const topikInput = document.getElementById('inputTopik');
  const topik = (topikInput && topikInput.value.trim()) || '';
  if (!topik) {
    if (topikInput) {
      topikInput.focus();
      topikInput.classList.add('anim-shake', 'border-[#D62828]');
      setTimeout(() => topikInput.classList.remove('anim-shake', 'border-[#D62828]'), 450);
    }
    showToast('Isi Topik / Bab Pelajaran dulu ya!');
    return;
  }
  const style = document.getElementById('inputStyle').value;
  const maxQ = SorakBilling.PRO_MAX_QUESTIONS || 45;
  const count = Math.min(maxQ, Math.max(5, Number(document.getElementById('inputCount').value) || 30));
  SorakApp.selectedCount = count;
  SorakApp.selectedStyle = style;

  const btn = document.getElementById('generateBtn');
  btn.disabled = true;
  btn.textContent = SorakGenerator.hasLiveAI()
    ? `Gemini AI sedang menyusun ${count} soal...`
    : `Mencetak ${count} soal...`;

  // Physical Thermal-Receipt Tear-Off Animation if a previous sheet is already on deck!
  const oldSheet = document.querySelector('#generatedPreview .receipt-edge');
  if (oldSheet) oldSheet.classList.add('receipt-tear-away');

  if (!SorakGenerator.hasLiveAI()) await new Promise(r => setTimeout(r, 340));

  const res = await SorakGenerator.generateDetailed({
    jenjang: SorakApp.selectedJenjang,
    mapel,
    topik,
    count,
    style
  });

  btn.disabled = false;
  updateGenerateBtnText();

  if (res.source === 'mismatch' && res.mismatch) {
    SorakSound.deflate();
    renderMismatchCard(res.mismatch);
    showToast(res.mismatch.badge);
    return;
  }

  if (!res.questions || !res.questions.length) {
    SorakSound.tap();
    renderCustomNotesCard(topik, count);
    showToast(`Tempel catatan "${topik}" di kanan untuk langsung jadi kuis!`);
    return;
  }

  const qs = res.questions;
  const finalTopik = res.correctedTo || topik;
  const tier = SorakApp.selectedJenjang.includes('TK') ? 'tk'
    : SorakApp.selectedJenjang.includes('SD') ? 'sd'
    : SorakApp.selectedJenjang.includes('SMP') ? 'smp' : 'sma';
  const sourceLabel = res.source === 'gemini-live' || res.source === 'ai-worker'
    ? `AI Live · ${res.modelUsed || 'Gemini'}`
    : (res.label || 'Bank Offline');

  const newPack = {
    id: 'srkin-' + Date.now(),
    jenjang: SorakApp.selectedJenjang,
    mapel,
    topik: finalTopik,
    style,
    sourceLabel,
    tier,
    createdAt: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
    questions: qs
  };

  SorakApp.packs.unshift(newPack);
  if (!SorakBilling.isPro() && SorakApp.packs.length > SorakBilling.FREE_MAX_PACKS) {
    SorakApp.packs = SorakApp.packs.slice(0, SorakBilling.FREE_MAX_PACKS);
  }
  savePacks(SorakApp.packs);
  SorakApp.activePack = newPack;
  SorakApp.hasGeneratedInSession = true;
  SorakBilling.trackUsage('packsCreated', 1);
  SorakBilling.trackUsage('questionsGenerated', qs.length);
  if (typeof SorakAnalytics !== 'undefined') {
    SorakAnalytics.trackGenerateSoal({
      jenjang: SorakApp.selectedJenjang,
      mapel,
      topik: finalTopik,
      count: qs.length,
      source: sourceLabel
    });
  }

  SorakSound.bell();
  if (typeof SorakFX !== 'undefined') {
    const srcEl = document.getElementById('generateBtn');
    if (SorakFX.quizForgeBurst && srcEl) SorakFX.quizForgeBurst(srcEl, document.getElementById('generatedPreview'));
    else SorakFX.balloonBurst({ x: window.innerWidth * 0.65, y: 260, color: '#D62828' });
  }
  showToast(res.correctedTo
    ? `Ejaan disesuaikan: "${res.correctedFrom}" → "${res.correctedTo}" (${qs.length} soal siap!)`
    : `${qs.length} soal "${finalTopik}" (${sourceLabel}) siap dimainkan!`);
  renderBuatView();
}

function openModeFromPreview(mode) {
  if (mode === 'link') {
    SorakApp.kelasMechanism = 'hp';
  } else if (mode === 'wheel') {
    SorakApp.kelasMechanism = 'draft';
  } else {
    SorakApp.kelasMechanism = 'layar';
    SorakApp.classroomMode = mode;
  }
  switchTab('kelas');
  if (mode !== 'wheel') enterCinemaRoom();
}

/* ==================== CINEMA THEATER ROOM ENGINE (INTIMATE FULL-SCREEN BIOSKOP MODE) ==================== */
const HP_GAME_MODES = [
  { id: 'classic', name: 'Klasik Real-Time', sub: 'Peringkat & Streak Live', anim: 'host', bg: 'bg-[#EFF6FF]', minTier: 0, badge: 'Gratis', tierName: 'Bronze' },
  { id: 'tug',     name: 'Tarik Tambang HP', sub: 'Tarik Tali Bareng HP',    anim: 'tug',  bg: 'bg-[#FFF1F2]', minTier: 0, badge: 'Gratis', tierName: 'Bronze' },
  { id: 'buzzer',  name: 'Buzzer AirConsole HP', sub: 'Auto-Connect ke Operator', anim: 'buzzer', bg: 'bg-[#FEF3C7]', minTier: 0, badge: 'Gratis', tierName: 'Bronze' },
  { id: 'crown',   name: 'Rebut Mahkota HP', sub: 'Pijakan Runtuh Live',     anim: 'crown', bg: 'bg-[#FFF7ED]', minTier: 1, badge: 'Pro', tierName: 'Silver' },
  { id: 'rocket',  name: 'Balap Roket HP',   sub: 'Turbo Skuad 60fps',       anim: 'rocket', bg: 'bg-[#EEF2FF]', minTier: 1, badge: 'Pro', tierName: 'Silver' }
];

function getLayarGamesCatalog() {
  const pack = SorakApp.activePack;
  const persona = SorakBilling.getAgePersona ? SorakBilling.getAgePersona(pack && pack.jenjang) : { balloonTitle: 'Pecahkan Balon', balloonSub: 'Slime & Kejutan', relayTitle: 'Estafet Cepat', relaySub: 'Bom & Combo' };
  return [
    { id: 'host', name: 'Cerdas Cermat', sub: 'Slot Acak & Duel', bg: 'bg-[#EFF6FF]' },
    { id: 'tug', name: 'Tarik Tambang', sub: 'Lomba 17-an', bg: 'bg-[#FFF1F2]' },
    { id: 'crown', name: 'Rebut Mahkota', sub: 'Pijakan Runtuh', bg: 'bg-[#FFF7ED]' },
    { id: 'rocket', name: 'Balap Roket', sub: 'Turbo & Warp', bg: 'bg-[#EEF2FF]' },
    { id: 'balloon', name: persona.balloonTitle, sub: persona.balloonSub, bg: 'bg-[#FFF7ED]' },
    { id: 'match', name: 'Cocokkan Kartu', sub: '20 Kartu Memori', bg: 'bg-[#FEF3C7]' },
    { id: 'snakes', name: 'Ular Tangga', sub: 'Papan 50 ★', bg: 'bg-emerald-50' },
    { id: 'relay', name: persona.relayTitle, sub: persona.relaySub, bg: 'bg-[#FFF1F2]' },
    { id: 'boxes', name: 'Kotak Misteri', sub: 'Kejutan Poin', bg: 'bg-[#F1F5F9]' }
  ];
}

function canAccessHpGame(hpId) {
  const m = HP_GAME_MODES.find(x => x.id === hpId) || HP_GAME_MODES[0];
  const lv = SorakBilling.getTierLevel ? SorakBilling.getTierLevel() : (SorakBilling.isPro() ? 1 : 0);
  return { allowed: lv >= m.minTier, requiredTier: m.minTier, badge: m.badge, tierName: m.tierName };
}

function closeCinemaPopovers() {
  const fx = document.getElementById('cinemaFxMenu');
  const gm = document.getElementById('cinemaGameMenu');
  if (fx) fx.classList.add('hidden');
  if (gm) gm.classList.add('hidden');
}

function toggleCinemaPopover(id) {
  SorakSound.tap();
  const target = document.getElementById(id);
  const otherId = id === 'cinemaFxMenu' ? 'cinemaGameMenu' : 'cinemaFxMenu';
  const other = document.getElementById(otherId);
  if (other) other.classList.add('hidden');
  if (target) target.classList.toggle('hidden');
}

function syncCinemaHeader() {
  const pack = SorakApp.activePack;
  const titleEl = document.getElementById('cinemaTitle');
  const subEl = document.getElementById('cinemaSub');
  const roomEl = document.getElementById('cinemaRoomPill');
  const menuEl = document.getElementById('cinemaGameMenu');

  if (SorakApp.kelasMechanism === 'hp') {
    const gm = HP_GAME_MODES.find(x => x.id === SorakApp.hpGameMode) || HP_GAME_MODES[0];
    if (titleEl) titleEl.textContent = gm.name;
    if (subEl) subEl.textContent = `${pack ? pack.topik : 'Kuis Aktif'} · Mode HP Murid`;
    if (roomEl && typeof SorakClassroom !== 'undefined' && SorakClassroom.getFormattedRoomCode) {
      roomEl.textContent = `Room ${SorakClassroom.getFormattedRoomCode()}`;
      roomEl.classList.remove('hidden');
    }
    if (menuEl) {
      menuEl.innerHTML = `<div class="text-[10px] font-extrabold text-slate-500 px-2 py-1">Pindah Arena HP Murid</div>` + HP_GAME_MODES.map(g => {
        const acc = canAccessHpGame(g.id);
        const isAct = SorakApp.hpGameMode === g.id;
        return `
          <button type="button" onclick="selectHpGameMode('${g.id}', true); closeCinemaPopovers()" class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs font-extrabold cursor-pointer transition ${
            isAct ? 'bg-[#131722] text-white' : 'hover:bg-[#FAF7F2] text-slate-800'
          }">
            <span class="truncate">${g.name}</span>
            ${!acc.allowed ? `<span class="text-[9.5px] text-[#D62828] shrink-0">🔒 ${acc.badge}</span>` : (isAct ? '<span class="text-[10px]">●</span>' : '')}
          </button>
        `;
      }).join('');
    }
  } else {
    const list = getLayarGamesCatalog();
    const gm = list.find(x => x.id === SorakApp.classroomMode) || list[0];
    if (titleEl) titleEl.textContent = SorakApp.kelasMechanism === 'draft' ? 'Studio Bentuk Tim Acak' : gm.name;
    if (subEl) subEl.textContent = `${pack ? pack.topik : 'Kuis Aktif'} · Mode Layar Kelas`;
    if (roomEl) roomEl.classList.add('hidden');
    if (menuEl) {
      menuEl.innerHTML = `<div class="text-[10px] font-extrabold text-slate-500 px-2 py-1">Pindah Gim Proyektor</div>` + list.map(g => {
        const acc = SorakBilling.canAccessGame ? SorakBilling.canAccessGame(g.id) : { allowed: true };
        const isAct = SorakApp.classroomMode === g.id;
        return `
          <button type="button" onclick="switchClassroomMode('${g.id}', false, true); closeCinemaPopovers()" class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs font-extrabold cursor-pointer transition ${
            isAct ? 'bg-[#131722] text-white' : 'hover:bg-[#FAF7F2] text-slate-800'
          }">
            <span class="truncate">${g.name}</span>
            ${!acc.allowed ? `<span class="text-[9.5px] text-[#D62828] shrink-0">🔒 ${acc.badge}</span>` : (isAct ? '<span class="text-[10px]">●</span>' : '')}
          </button>
        `;
      }).join('');
    }
  }
}

function enterCinemaRoom() {
  SorakApp.cinemaMode = true;
  SorakApp.castMode = true;
  document.body.classList.add('cinema-active');
  const bar = document.getElementById('cinemaBar');
  if (bar) bar.classList.remove('hidden');
  closeCinemaPopovers();
  syncCinemaHeader();
  if (typeof SorakAnalytics !== 'undefined') {
    const pack = SorakApp.activePack || {};
    SorakAnalytics.trackLaunchArena({
      mode: SorakApp.kelasMechanism === 'hp' ? SorakApp.hpGameMode : SorakApp.classroomMode,
      mechanism: SorakApp.kelasMechanism || 'layar',
      jenjang: pack.jenjang || '',
      mapel: pack.mapel || ''
    });
  }
  if (typeof window.scrollTo === 'function') window.scrollTo({ top: 0, behavior: 'smooth' });
}

function shareSorakinToWhatsApp(surface = 'preview') {
  SorakSound.tap();
  const pack = SorakApp.activePack || null;
  if (typeof SorakAnalytics !== 'undefined') {
    SorakAnalytics.trackShareWhatsApp({
      surface,
      topik: pack?.topik || '',
      mapel: pack?.mapel || '',
      jenjang: pack?.jenjang || ''
    });
    const waUrl = SorakAnalytics.buildWhatsAppShareUrl(pack, surface);
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  } else {
    const fallbackUrl = 'https://wa.me/?text=' + encodeURIComponent('Coba SorakIN. (buat soal Kurikulum Merdeka, cetak PDF tanpa kunci, & 9 gim proyektor kelas): https://sorakin-2xu.pages.dev/?utm_source=whatsapp_guru&utm_medium=referral');
    window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
  }
  showToast('Membuka WhatsApp untuk berbagi ke rekan guru!');
}

function exitCinemaRoom(silent = false) {
  if (!silent) SorakSound.tap();
  SorakApp.cinemaMode = false;
  SorakApp.castMode = false;
  document.body.classList.remove('cinema-active', 'cast-mode');
  const bar = document.getElementById('cinemaBar');
  if (bar) bar.classList.add('hidden');
  const bModal = document.getElementById('boxModal');
  if (bModal) { bModal.classList.add('hidden'); bModal.classList.remove('flex'); }
  closeCinemaPopovers();
  if (typeof document.fullscreenElement !== 'undefined' && document.fullscreenElement && document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  }
}

function copyCinemaRoomCode() {
  SorakSound.tap();
  if (typeof SorakClassroom !== 'undefined' && SorakClassroom.getLiveRoomCode) {
    const code = SorakClassroom.getLiveRoomCode();
    navigator.clipboard?.writeText(code).catch(() => {});
    showToast(`Kode Room ${SorakClassroom.getFormattedRoomCode()} disalin!`);
  }
}

function toggleBrowserFullscreen() {
  SorakSound.tap();
  if (typeof document.fullscreenElement !== 'undefined' && document.fullscreenElement) {
    if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
  } else if (document.documentElement && document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(() => {
      showToast('Mode Bioskop Penuh sudah aktif.');
    });
  }
}

if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('keydown', ev => {
    if (ev && ev.key === 'Escape' && SorakApp.cinemaMode) exitCinemaRoom();
  });
}

/* ==================== TAB 2: RUANG KELAS (LOBBY + 5 HP ARENAS + 10 LAYAR GAMES + CINEMA ROOM!) ==================== */
function renderKelasView() {
  const pack = SorakApp.activePack;
  if (!pack) return;
  document.getElementById('kelasPackTitle').textContent = pack.topik;
  document.getElementById('kelasPackMeta').textContent = `${pack.jenjang.split(' ')[0]} · ${pack.mapel} · ${pack.questions.length} Soal`;
  const pdfBtn = document.getElementById('kelasPdfBtn');
  if (pdfBtn) pdfBtn.textContent = `PDF ${pack.questions.length} Soal`;
  switchKelasMechanism(SorakApp.kelasMechanism, true);
}

function renderHpGamesBar() {
  const grid = document.getElementById('hpGamesGrid');
  if (!grid) return;
  grid.innerHTML = HP_GAME_MODES.map(g => {
    const acc = canAccessHpGame(g.id);
    const active = SorakApp.hpGameMode === g.id;
    const tag = !acc.allowed
      ? `<span class="px-1.5 py-0.5 rounded-md bg-[#FFF1F2] border border-[#FECDD3] text-[#D62828] text-[9px] font-extrabold shrink-0">🔒 ${acc.badge}</span>`
      : `<span class="px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[9px] font-extrabold shrink-0">Gratis</span>`;
    return `
      <button type="button" data-hp-mode="${g.id}" onclick="selectHpGameMode('${g.id}', true)" class="game-tile-card text-left p-3 rounded-2xl border cursor-pointer transition ${
        active
          ? 'bg-[#131722] text-white border-[#131722] shadow-lg'
          : (!acc.allowed ? 'bg-white/75 border-dashed border-[#DFDCD3] text-slate-700 hover:border-[#D62828]' : 'bg-white border-[#E7E1D6] text-slate-800 hover:border-[#1D4ED8]')
      }">
        <div class="flex items-start justify-between gap-1 mb-1.5">
          <canvas data-game-anim="${g.anim}" width="38" height="38" class="w-9 h-9 rounded-xl ${g.bg} block shrink-0 ${!acc.allowed ? 'opacity-65' : ''}"></canvas>
          ${!active ? tag : '<span class="px-1.5 py-0.5 rounded-md bg-white/15 text-[9px] font-extrabold">Live</span>'}
        </div>
        <div class="font-display text-xs font-extrabold leading-tight truncate">${g.name}</div>
        <div class="text-[10px] opacity-75 mt-0.5 truncate">${g.sub}</div>
      </button>
    `;
  }).join('');
}

function selectHpGameMode(hpId, launchCinema = false) {
  const acc = canAccessHpGame(hpId);
  if (!acc.allowed) {
    SorakSound.tap();
    showToast(`Arena HP "${HP_GAME_MODES.find(x => x.id === hpId)?.name || hpId}" terbuka di Paket ${acc.tierName} (${acc.badge})!`);
    openPaywallSheet('hp-game-' + hpId);
    return;
  }
  SorakSound.tap();
  SorakApp.kelasMechanism = 'hp';
  SorakApp.hpGameMode = hpId;
  if (SorakBilling.trackGameModePlayed) SorakBilling.trackGameModePlayed('hp-' + hpId);
  renderHpGamesBar();
  const stage = document.getElementById('classroomStage');
  if (typeof SorakClassroom !== 'undefined') {
    if (SorakClassroom.setHpGameMode) SorakClassroom.setHpGameMode(hpId);
    SorakClassroom.mountStudentLink(stage, SorakApp.activePack, hpId);
  }
  syncCinemaHeader();
  if (launchCinema) enterCinemaRoom();
}

function switchKelasMechanism(mech, silent = false) {
  if (!silent) SorakSound.tap();
  if (typeof SorakGames !== 'undefined') SorakGames.cleanup();
  if (typeof SorakClassroom !== 'undefined' && SorakClassroom.stopHostRoulette) SorakClassroom.stopHostRoulette();
  if (mech !== 'hp' && typeof SorakClassroom !== 'undefined' && SorakClassroom.stopLiveDemoSim) SorakClassroom.stopLiveDemoSim();
  if (typeof SorakFX !== 'undefined') SorakFX.stop();
  SorakApp.kelasMechanism = mech;

  document.querySelectorAll('.mech-switch-btn').forEach(btn => {
    const active = btn.dataset.mech === mech;
    btn.className = `mech-switch-btn text-left px-3.5 py-2.5 rounded-2xl border transition cursor-pointer ${
      active
        ? 'bg-[#131722] text-white border-[#131722]'
        : 'bg-[#FFFDF9] border-[#E7E1D6] text-slate-700 hover:border-[#1D4ED8]'
    }`;
  });

  const draftBtn = document.getElementById('kelasDraftBtn');
  if (draftBtn) {
    draftBtn.className = `btn-tactile px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
      mech === 'draft'
        ? 'bg-[#D62828] text-white border border-[#D62828]'
        : 'bg-[#FFFDF9] border border-[#DFDCD3] text-slate-800'
    }`;
  }

  const gamesBar = document.getElementById('kelasGamesBar');
  const hpBar = document.getElementById('hpGamesBar');
  const stage = document.getElementById('classroomStage');
  if (mech === 'hp') {
    if (gamesBar) gamesBar.classList.add('hidden');
    if (hpBar) hpBar.classList.remove('hidden');
    if (!canAccessHpGame(SorakApp.hpGameMode).allowed) SorakApp.hpGameMode = 'classic';
    renderHpGamesBar();
    SorakClassroom.mountStudentLink(stage, SorakApp.activePack, SorakApp.hpGameMode);
  } else if (mech === 'draft') {
    if (gamesBar) gamesBar.classList.add('hidden');
    if (hpBar) hpBar.classList.add('hidden');
    SorakClassroom.mountWheel(stage, SorakApp.activePack);
  } else {
    if (hpBar) hpBar.classList.add('hidden');
    if (gamesBar) gamesBar.classList.remove('hidden');
    renderKelasGamesBar();
    const validGames = ['host', 'tug', 'crown', 'rocket', 'balloon', 'match', 'snakes', 'relay', 'boxes'];
    if (!validGames.includes(SorakApp.classroomMode)) SorakApp.classroomMode = 'tug';
    const accCheck = SorakBilling.canAccessGame ? SorakBilling.canAccessGame(SorakApp.classroomMode) : { allowed: true };
    if (!accCheck.allowed) SorakApp.classroomMode = 'tug';
    switchClassroomMode(SorakApp.classroomMode, true, false);
  }
  syncCinemaHeader();
}

function renderKelasGamesBar() {
  const grid = document.getElementById('kelasGamesGrid');
  if (!grid) return;
  const gamesList = getLayarGamesCatalog();

  grid.innerHTML = gamesList.map(g => {
    const access = SorakBilling.canAccessGame ? SorakBilling.canAccessGame(g.id) : { allowed: true, badge: 'Gratis' };
    const active = SorakApp.classroomMode === g.id;
    const lockTag = !access.allowed
      ? `<span class="px-1.5 py-0.5 rounded-md bg-[#FFF1F2] border border-[#FECDD3] text-[#D62828] text-[9px] font-extrabold shrink-0">🔒 ${access.badge}</span>`
      : (access.requiredTier === 0 ? `<span class="px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[9px] font-extrabold shrink-0">Gratis</span>` : '');
    return `
      <button type="button" data-mode="${g.id}" onclick="switchClassroomMode('${g.id}', false, true)" class="cls-mode-btn game-tile-card shrink-0 w-[144px] lg:w-auto text-left p-2.5 rounded-2xl border cursor-pointer transition ${
        active
          ? 'bg-[#131722] text-white border-[#131722] shadow-lg scale-[1.02]'
          : (!access.allowed ? 'bg-white/75 border-dashed border-[#DFDCD3] text-slate-700 hover:border-[#D62828]' : 'bg-white border-[#E7E1D6] text-slate-800 hover:border-[#1D4ED8]')
      }">
        <div class="flex items-start justify-between gap-1 mb-1.5">
          <canvas data-game-anim="${g.id}" width="38" height="38" class="w-9 h-9 rounded-xl ${g.bg} block shrink-0 ${!access.allowed ? 'opacity-65' : ''}"></canvas>
          ${!active ? lockTag : ''}
        </div>
        <div class="font-display text-xs font-extrabold leading-tight truncate">${g.name}</div>
        <div class="text-[10px] opacity-70 mt-0.5 truncate">${g.sub}</div>
      </button>
    `;
  }).join('');
}

/* Live Classroom Hype Soundboard & Quick Timer Controllers */
let classQuickTimerId = null;
let classQuickTimerSec = 0;

function triggerClassHype(kind) {
  if (kind === 'applause') {
    SorakSound.applause();
    if (typeof SorakFX !== 'undefined') SorakFX.applauseRain();
    showToast('👏 Tepuk tangan meriah untuk kelas hari ini!');
  } else if (kind === 'drumroll') {
    SorakSound.drumroll();
    if (typeof SorakFX !== 'undefined') SorakFX.drumrollSpotlights();
    showToast('🥁 Drumroll... Siap-siap dengar pengumuman!');
  } else if (kind === 'bell') {
    SorakSound.schoolBell();
    if (typeof SorakFX !== 'undefined') SorakFX.bellRings();
    showToast('🔔 Teng-teng-teng! Perhatian seluruh kelas!');
  } else if (kind === 'confetti') {
    SorakSound.fanfare();
    if (typeof SorakClassroom !== 'undefined') SorakClassroom.confettiBurst();
    showToast('🎉 Pesta konfeti kelas diluncurkan!');
  }
}

function renderQuickTimerUI() {
  const badges = [document.getElementById('quickTimerBadge'), document.getElementById('cinemaTimerBadge')].filter(Boolean);
  const stopBtn = document.getElementById('quickTimerStopBtn');
  const mm = String(Math.floor(classQuickTimerSec / 60)).padStart(2, '0');
  const ss = String(classQuickTimerSec % 60).padStart(2, '0');
  badges.forEach(badge => {
    if (classQuickTimerSec > 0) {
      badge.textContent = `${mm}:${ss}`;
      badge.classList.remove('hidden');
      badge.classList.toggle('animate-pulse', classQuickTimerSec <= 5);
    } else {
      badge.classList.add('hidden');
      badge.classList.remove('animate-pulse');
    }
  });
  if (stopBtn) stopBtn.classList.toggle('hidden', classQuickTimerSec <= 0);
}

function startClassQuickTimer(seconds) {
  stopClassQuickTimer(true);
  SorakSound.tap();
  classQuickTimerSec = seconds;
  renderQuickTimerUI();
  classQuickTimerId = setInterval(() => {
    classQuickTimerSec--;
    if (classQuickTimerSec <= 5 && classQuickTimerSec > 0) SorakSound.tick();
    renderQuickTimerUI();
    if (classQuickTimerSec <= 0) {
      stopClassQuickTimer(true);
      SorakSound.schoolBell();
      showToast('⏱ Waktu diskusi habis! Teng-teng-teng!');
    }
  }, 1000);
}

function stopClassQuickTimer(silent = false) {
  if (classQuickTimerId) { clearInterval(classQuickTimerId); classQuickTimerId = null; }
  classQuickTimerSec = 0;
  renderQuickTimerUI();
  if (!silent) SorakSound.tap();
}

function toggleClassSound() {
  const muted = SorakSound.toggle();
  const btn = document.getElementById('soundMuteBtn');
  const cBtn = document.getElementById('cinemaMuteBtn');
  if (btn) btn.textContent = muted ? '🔇 Bisu' : '🔊 Suara';
  if (cBtn) cBtn.textContent = muted ? '🔇' : '🔊';
  showToast(muted ? 'Suara efek kelas dimatikan.' : 'Suara efek kelas aktif kembali.');
}

function switchClassroomMode(mode, silent = false, launchCinema = false) {
  // Buzzer AirConsole lives EXCLUSIVELY in Mode HP Murid (real-time student phone -> teacher operator auto-connect)!
  if (mode === 'buzzer') {
    selectHpGameMode('buzzer', launchCinema);
    if (!silent) showToast('Buzzer AirConsole aktif khusus di Mode HP Murid (Auto-Connect ke Operator)!');
    return;
  }
  const access = SorakBilling.canAccessGame ? SorakBilling.canAccessGame(mode) : { allowed: true };
  if (!access.allowed) {
    if (!silent) SorakSound.tap();
    showToast(`Gim ini terbuka di paket ${access.tierName} (${access.badge}) — buka sekarang untuk seisi kelas!`);
    openPaywallSheet('game-' + mode);
    return;
  }
  if (!silent) SorakSound.tap();
  if (typeof SorakGames !== 'undefined') SorakGames.cleanup();
  if (typeof SorakClassroom !== 'undefined' && SorakClassroom.stopHostRoulette) SorakClassroom.stopHostRoulette();
  if (typeof SorakClassroom !== 'undefined' && SorakClassroom.stopLiveDemoSim) SorakClassroom.stopLiveDemoSim();
  if (typeof SorakFX !== 'undefined') SorakFX.stop();
  const bModal = document.getElementById('boxModal');
  if (bModal) { bModal.classList.add('hidden'); bModal.classList.remove('flex'); }
  SorakApp.kelasMechanism = 'layar';
  SorakApp.classroomMode = mode;
  if (SorakBilling.trackGameModePlayed) SorakBilling.trackGameModePlayed(mode);
  renderKelasGamesBar();

  const stage = document.getElementById('classroomStage');
  if (stage) {
    stage.classList.remove('stage-seamless-in');
    void stage.offsetWidth;
    stage.classList.add('stage-seamless-in');
  }
  if (mode === 'host') SorakClassroom.mountHost(stage, SorakApp.activePack);
  else if (mode === 'tug') SorakGames.mountTug(stage, SorakApp.activePack);
  else if (mode === 'crown') SorakGames.mountCrown(stage, SorakApp.activePack);
  else if (mode === 'rocket') SorakGames.mountRocket(stage, SorakApp.activePack);
  else if (mode === 'match') SorakGames.mountMatch(stage, SorakApp.activePack);
  else if (mode === 'balloon') SorakGames.mountBalloons(stage, SorakApp.activePack);
  else if (mode === 'snakes') SorakGames.mountSnakes(stage, SorakApp.activePack);
  else if (mode === 'relay') SorakGames.mountRelay(stage, SorakApp.activePack);
  else if (mode === 'boxes') SorakClassroom.mountBoxes(stage, SorakApp.activePack);
  if (typeof SorakMotion !== 'undefined') SorakMotion.hydrate(document.getElementById('view-kelas'));
  syncCinemaHeader();
  if (launchCinema) enterCinemaRoom();
}

function toggleCastMode() {
  if (SorakApp.cinemaMode) exitCinemaRoom();
  else enterCinemaRoom();
}

/* ==================== TAB 3: ARSIP (ILLUSTRATED NOTEBOOK LIBRARY + LIVE SEARCH & FILTER!) ==================== */
function setArsipSearch(val) {
  SorakApp.arsipSearch = (val || '').trim().toLowerCase();
  renderArsipView();
}

function setArsipTierFilter(tier) {
  SorakSound.tap();
  SorakApp.arsipTierFilter = tier;
  renderArsipView();
}

function renderArsipView() {
  const allPacks = SorakApp.packs;
  const pro = SorakBilling.isPro();
  const totalQ = allPacks.reduce((sum, p) => sum + (p.questions ? p.questions.length : 0), 0);

  const statsEl = document.getElementById('arsipStatsWrap');
  if (statsEl) {
    statsEl.innerHTML = `
      <div class="px-3.5 py-2 rounded-2xl bg-white/90 border border-[#BFDBFE] text-center">
        <div class="font-display text-base font-extrabold text-[#1D4ED8]" data-countup="${allPacks.length}">${allPacks.length}</div>
        <div class="text-[9.5px] font-bold text-slate-500">Buku Soal</div>
      </div>
      <div class="px-3.5 py-2 rounded-2xl bg-white/90 border border-[#FECDD3] text-center">
        <div class="font-display text-base font-extrabold text-[#D62828]" data-countup="${totalQ}">${totalQ}</div>
        <div class="text-[9.5px] font-bold text-slate-500">Total Butir</div>
      </div>
    `;
  }

  const filterEl = document.getElementById('arsipTierFilters');
  if (filterEl) {
    const tiers = [
      { id: 'all', lbl: `Semua (${allPacks.length})` },
      { id: 'tk', lbl: 'TK' },
      { id: 'sd', lbl: 'SD' },
      { id: 'smp', lbl: 'SMP' },
      { id: 'sma', lbl: 'SMA' }
    ];
    filterEl.innerHTML = tiers.map(t => `
      <button type="button" onclick="setArsipTierFilter('${t.id}')" class="shrink-0 px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition cursor-pointer ${
        SorakApp.arsipTierFilter === t.id
          ? 'bg-[#131722] text-white border-[#131722]'
          : 'bg-white border-[#E7E1D6] text-slate-600 hover:border-[#1D4ED8]'
      }">${t.lbl}</button>
    `).join('');
  }

  const q = SorakApp.arsipSearch || '';
  const packs = allPacks.filter(p => {
    const tierOk = SorakApp.arsipTierFilter === 'all' || p.tier === SorakApp.arsipTierFilter;
    const textOk = !q || `${p.topik} ${p.mapel} ${p.jenjang}`.toLowerCase().includes(q);
    return tierOk && textOk;
  });

  const listEl = document.getElementById('arsipList');
  if (!packs.length) {
    listEl.innerHTML = `
      <div class="md:col-span-2 lg:col-span-3 module-card p-8 text-center space-y-2">
        <div class="font-display text-lg font-extrabold text-slate-900">Belum ada buku kuis yang cocok</div>
        <p class="text-xs text-slate-500">Coba kata kunci lain atau pilih filter "Semua".</p>
        <button type="button" onclick="setArsipTierFilter('all'); const i=document.getElementById('arsipSearchInput'); if(i)i.value=''; setArsipSearch('');" class="px-4 py-2 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] text-xs font-extrabold cursor-pointer">Tampilkan Semua Arsip</button>
      </div>
    `;
    return;
  }

  const entArsip = SorakBilling.getEntitlements ? SorakBilling.getEntitlements() : { canEditQuestion: pro, canRenamePack: pro };
  listEl.innerHTML = packs.map(p => {
    const spine = p.tier === 'tk' ? 'bg-[#EA580C]' : p.tier === 'sd' ? 'bg-[#D62828]' : p.tier === 'smp' ? 'bg-[#1D4ED8]' : 'bg-[#475569]';
    const badgeCol = p.tier === 'tk' ? 'bg-[#FFF7ED] text-[#EA580C]' : p.tier === 'sd' ? 'bg-[#FFF1F2] text-[#D62828]' : p.tier === 'smp' ? 'bg-[#EFF6FF] text-[#1D4ED8]' : 'bg-[#F1F5F9] text-[#475569]';
    const isActive = SorakApp.activePack && SorakApp.activePack.id === p.id;
    const sampleQ = p.questions && p.questions[0] ? p.questions[0].q : 'Soal interaktif siap dimainkan di kelas.';
    return `
      <div data-tilt-card class="stagger-item notebook-card module-card pl-6 pr-4 py-4 flex flex-col justify-between gap-3 ${isActive ? 'border-[#131722] ring-2 ring-[#1D4ED8]/25' : ''}">
        <div class="notebook-spine ${spine}"></div>
        <div>
          <div class="flex items-center justify-between gap-2 mb-2">
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${badgeCol}">${p.jenjang.split(' ')[0]} · ${p.mapel}</span>
            <div class="flex items-center gap-1.5">
              ${isActive ? '<span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[9.5px] font-extrabold">Aktif</span>' : ''}
              <span class="text-[10px] font-bold text-slate-400">${p.createdAt}</span>
            </div>
          </div>
          <div class="font-display font-extrabold text-base text-slate-900 leading-snug mb-1.5">${p.topik}</div>
          <div class="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E7E1D6] text-[11px] font-semibold text-slate-600 line-clamp-2">
            “${sampleQ}”
          </div>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E7E1D6]">
          <span class="text-[11px] font-extrabold text-slate-500">${p.questions.length} Soal</span>
          <div class="flex items-center gap-1.5 flex-wrap">
            <button type="button" onclick="openPackEditor('${p.id}')" class="px-2.5 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#E7E1D6] hover:border-[#1D4ED8] text-slate-800 text-[11px] font-extrabold cursor-pointer" title="Edit Judul & Semua Butir Soal Manual">
              ${entArsip.canEditQuestion ? 'Edit Paket & Soal' : '🔒 Edit Paket & Soal'}
            </button>
            <button type="button" onclick="printArchivedPack('${p.id}')" class="px-2.5 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#E7E1D6] hover:border-[#1D4ED8] text-slate-700 text-[11px] font-extrabold cursor-pointer" title="Cetak Lembar Ulangan PDF">PDF</button>
            <button type="button" onclick="duplicateArchivedPack('${p.id}')" class="px-2.5 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#E7E1D6] hover:border-emerald-400 text-slate-700 text-[11px] font-extrabold cursor-pointer" title="Duplikat untuk kelas lain">Duplikat</button>
            <button type="button" onclick="openArchivedPack('${p.id}')" class="btn-tactile px-3 py-1.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E3A8A] text-white text-xs font-extrabold cursor-pointer">Mainkan →</button>
            ${allPacks.length > 1 ? `<button type="button" onclick="deleteArchivedPack('${p.id}')" class="p-1.5 rounded-xl bg-slate-100 text-slate-500 hover:text-[#D62828] text-xs font-bold cursor-pointer" title="Hapus arsip">✕</button>` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('') + (!pro ? `
    <div class="stagger-item module-card bento-aura-red p-5 border-dashed border-[#D62828] flex flex-col justify-between gap-3">
      <div>
        <span class="inline-block px-2.5 py-0.5 rounded-full bg-white text-[#D62828] text-[10px] font-extrabold mb-2">Slot Arsip: ${allPacks.length}/${SorakBilling.FREE_MAX_PACKS}</span>
        <div class="font-display font-extrabold text-base text-slate-900 mb-1">Simpan Bank Soal 1 Semester Tanpa Batas</div>
        <p class="text-xs text-slate-600">Buka arsip unlimited, cetak PDF ulangan, &amp; Link HP 50 siswa cuma Rp 14.999/bln.</p>
      </div>
      <button type="button" onclick="openPaywallSheet('arsip')" class="btn-tactile w-full py-2.5 rounded-xl bg-[#D62828] text-white text-xs font-extrabold cursor-pointer">Buka Unlimited Pro →</button>
    </div>
  ` : '');

  if (typeof SorakMotion !== 'undefined') SorakMotion.hydrate(document.getElementById('view-arsip'));
}

/* ==================== FULL PACK MANUAL QUESTION EDITOR STUDIO (SILVER+ EDIT ALL Q, GOLD+ ADD/DUPLICATE/DELETE!) ==================== */
let packEditorDraft = null;
let packEditorSearch = '';

function escAttr(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function openPackEditor(packId) {
  const ent = SorakBilling.getEntitlements ? SorakBilling.getEntitlements() : { canEditQuestion: SorakBilling.isPro(), canAddDeleteQuestion: false };
  if (!ent.canEditQuestion) {
    SorakSound.tap();
    showToast('Studio Editor Paket & Soal Manual terbuka mulai Paket Silver Pro (Rp 14.999/bln).');
    openPaywallSheet('pack-editor');
    return;
  }
  const found = SorakApp.packs.find(p => p.id === packId) || SorakApp.activePack;
  if (!found) return;
  SorakSound.tap();
  packEditorDraft = {
    id: found.id,
    topik: found.topik || '',
    jenjang: found.jenjang || 'SD (Kelas 1–6)',
    mapel: found.mapel || 'Matematika',
    style: found.style || 'Kurikulum Merdeka',
    questions: (found.questions || []).map(q => ({
      q: q.q || '',
      opts: Array.isArray(q.opts) ? [...q.opts.slice(0, 4)] : ['', '', '', ''],
      ans: typeof q.ans === 'number' ? q.ans : 0,
      level: q.level || 'C3 Aplikasi',
      subtopic: q.subtopic || '',
      hint: q.hint || ''
    }))
  };
  packEditorSearch = '';
  renderPackEditor();
  const modal = document.getElementById('packEditorModal');
  if (modal) { modal.classList.remove('hidden'); modal.classList.add('flex'); }
}

function closePackEditor() {
  const modal = document.getElementById('packEditorModal');
  if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
  packEditorDraft = null;
}

function packEditorUpdateMeta(field, val) {
  if (!packEditorDraft) return;
  packEditorDraft[field] = val;
}

function packEditorUpdateQ(idx, field, val) {
  if (!packEditorDraft || !packEditorDraft.questions[idx]) return;
  packEditorDraft.questions[idx][field] = val;
}

function packEditorUpdateOpt(idx, optIdx, val) {
  if (!packEditorDraft || !packEditorDraft.questions[idx]) return;
  packEditorDraft.questions[idx].opts[optIdx] = val;
}

function packEditorSetAns(idx, optIdx) {
  if (!packEditorDraft || !packEditorDraft.questions[idx]) return;
  SorakSound.tap();
  packEditorDraft.questions[idx].ans = optIdx;
  renderPackEditor(true);
}

function packEditorMoveQ(idx, dir) {
  if (!packEditorDraft) return;
  const target = idx + dir;
  if (target < 0 || target >= packEditorDraft.questions.length) return;
  SorakSound.tap();
  const qs = packEditorDraft.questions;
  [qs[idx], qs[target]] = [qs[target], qs[idx]];
  renderPackEditor(true);
}

function packEditorAddQ() {
  const ent = SorakBilling.getEntitlements ? SorakBilling.getEntitlements() : { canAddDeleteQuestion: false };
  if (!ent.canAddDeleteQuestion) {
    SorakSound.tap();
    showToast('Tambah, duplikat & hapus butir soal manual terbuka di Paket Gold (1 Semester) & Diamond!');
    openPaywallSheet('pack-editor-gold');
    return;
  }
  if (!packEditorDraft) return;
  const maxQ = SorakBilling.PRO_MAX_QUESTIONS || 45;
  if (packEditorDraft.questions.length >= maxQ) {
    SorakSound.tap();
    showToast(`Kapasitas ${maxQ} butir soal per paket sudah penuh agar arena kelas tetap lancar.`);
    return;
  }
  SorakSound.bell();
  packEditorDraft.questions.unshift({
    q: '',
    opts: ['', '', '', ''],
    ans: 0,
    level: 'C3 Aplikasi',
    subtopic: 'Soal Manual Guru',
    hint: ''
  });
  packEditorSearch = '';
  renderPackEditor(false);
  const scroller = document.getElementById('packEditorScroll');
  if (scroller) scroller.scrollTop = 0;
  showToast('Butir soal kosong baru ditambahkan di posisi #1.');
}

function packEditorDupQ(idx) {
  const ent = SorakBilling.getEntitlements ? SorakBilling.getEntitlements() : { canAddDeleteQuestion: false };
  if (!ent.canAddDeleteQuestion) {
    SorakSound.tap();
    showToast('Duplikat & hapus butir soal terbuka di Paket Gold (1 Semester) & Diamond!');
    openPaywallSheet('pack-editor-gold');
    return;
  }
  if (!packEditorDraft || !packEditorDraft.questions[idx]) return;
  const maxQ = SorakBilling.PRO_MAX_QUESTIONS || 45;
  if (packEditorDraft.questions.length >= maxQ) {
    SorakSound.tap();
    showToast(`Kapasitas ${maxQ} butir soal per paket sudah penuh agar arena kelas tetap lancar.`);
    return;
  }
  SorakSound.tap();
  const src = packEditorDraft.questions[idx];
  packEditorDraft.questions.splice(idx + 1, 0, { ...src, opts: [...src.opts] });
  renderPackEditor(true);
  showToast(`Soal #${idx + 1} diduplikat ke #${idx + 2}.`);
}

function packEditorDeleteQ(idx) {
  const ent = SorakBilling.getEntitlements ? SorakBilling.getEntitlements() : { canAddDeleteQuestion: false };
  if (!ent.canAddDeleteQuestion) {
    SorakSound.tap();
    showToast('Hapus butir soal terbuka di Paket Gold (1 Semester) & Diamond!');
    openPaywallSheet('pack-editor-gold');
    return;
  }
  if (!packEditorDraft) return;
  if (packEditorDraft.questions.length <= 5) {
    showToast('Minimal 5 butir soal dalam satu paket.');
    return;
  }
  SorakSound.tap();
  packEditorDraft.questions.splice(idx, 1);
  renderPackEditor(true);
  showToast('Butir soal dihapus dari draf.');
}

function packEditorFilter(val) {
  packEditorSearch = (val || '').trim().toLowerCase();
  renderPackEditor(false, true);
}

function savePackEditor() {
  if (!packEditorDraft) return;
  const cleanTitle = (packEditorDraft.topik || '').trim();
  if (!cleanTitle) { showToast('Nama paket soal tidak boleh kosong.'); return; }
  const maxQ = SorakBilling.PRO_MAX_QUESTIONS || 45;
  const cleanedQs = packEditorDraft.questions.slice(0, maxQ).map((q, i) => ({
    ...q,
    q: (q.q || '').trim() || `Soal #${i + 1}`,
    opts: q.opts.map((o, oi) => (o || '').trim() || `Pilihan ${['A', 'B', 'C', 'D'][oi]}`),
    ans: Math.min(3, Math.max(0, Number(q.ans) || 0)),
    level: q.level || 'C3 Aplikasi',
    hint: (q.hint || '').trim()
  }));

  const j = packEditorDraft.jenjang || 'SD (Kelas 1–6)';
  const tier = j.includes('TK') ? 'tk' : j.includes('SD') ? 'sd' : j.includes('SMP') ? 'smp' : 'sma';
  const target = SorakApp.packs.find(p => p.id === packEditorDraft.id);
  if (target) {
    target.topik = cleanTitle;
    target.jenjang = j;
    target.mapel = (packEditorDraft.mapel || target.mapel).trim();
    target.style = packEditorDraft.style || target.style;
    target.tier = tier;
    target.questions = cleanedQs;
  }
  if (SorakApp.activePack && SorakApp.activePack.id === packEditorDraft.id) {
    SorakApp.activePack = target || { ...SorakApp.activePack, topik: cleanTitle, jenjang: j, mapel: packEditorDraft.mapel, tier, questions: cleanedQs };
  }
  savePacks(SorakApp.packs);
  closePackEditor();
  SorakSound.win();
  if (SorakApp.tab === 'arsip') renderArsipView();
  else if (SorakApp.tab === 'kelas') renderKelasView();
  else renderBuatView();
  showToast(`Paket "${cleanTitle}" (${cleanedQs.length} soal) berhasil disimpan ✓`);
}

function renderPackEditor(preserveScroll = false, keepSearchFocus = false) {
  const dlg = document.getElementById('packEditorDialog');
  if (!dlg || !packEditorDraft) return;
  const prevScroll = preserveScroll ? (document.getElementById('packEditorScroll')?.scrollTop || 0) : 0;
  const ent = SorakBilling.getEntitlements ? SorakBilling.getEntitlements() : { canAddDeleteQuestion: false };
  const d = packEditorDraft;
  const qFilter = packEditorSearch;
  const visibleEntries = d.questions
    .map((q, idx) => ({ q, idx }))
    .filter(({ q, idx }) => !qFilter || `#${idx + 1} ${q.q} ${q.opts.join(' ')} ${q.hint}`.toLowerCase().includes(qFilter));

  const jenjangOpts = ['TK / PAUD', 'SD (Kelas 1–6)', 'SMP (Kelas 7–9)', 'SMA (Kelas 10–12)'];

  dlg.innerHTML = `
    <div class="school-bar shrink-0"><div class="b-red"></div><div class="b-blue"></div><div class="b-gray"></div></div>

    <!-- Sticky Studio Header: Pack Metadata + Search + Tier Benefit Pill -->
    <div class="p-4 sm:p-5 border-b border-[#E7E1D6] bg-[#FAF7F2] space-y-3 shrink-0">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <h3 class="font-display text-base sm:text-lg font-extrabold text-slate-900">Studio Editor Paket &amp; Soal Manual</h3>
          <span class="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-extrabold">
            ${ent.canAddDeleteQuestion ? 'Akses Penuh (Gold / Diamond)' : 'Akses Edit Semua Soal (Silver Pro)'}
          </span>
        </div>
        <button type="button" onclick="closePackEditor()" class="w-8 h-8 rounded-xl bg-white border border-[#E7E1D6] text-slate-600 hover:text-slate-900 font-bold text-sm cursor-pointer">✕</button>
      </div>

      <!-- Editable Pack Title, Jenjang & Mapel -->
      <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <div class="sm:col-span-6">
          <label class="block text-[10px] font-extrabold text-slate-500 mb-1">Nama Paket Soal</label>
          <input id="packEdTitleInput" type="text" value="${escAttr(d.topik)}" oninput="packEditorUpdateMeta('topik', this.value)" class="w-full rounded-xl border border-[#DFDCD3] bg-white px-3 py-2 text-xs sm:text-sm font-extrabold text-slate-900 outline-none focus:border-[#1D4ED8]" />
        </div>
        <div class="sm:col-span-3">
          <label class="block text-[10px] font-extrabold text-slate-500 mb-1">Jenjang</label>
          <select id="packEdJenjangInput" onchange="packEditorUpdateMeta('jenjang', this.value)" class="w-full rounded-xl border border-[#DFDCD3] bg-white px-2.5 py-2 text-xs font-bold text-slate-800 outline-none cursor-pointer">
            ${jenjangOpts.map(j => `<option value="${j}" ${d.jenjang === j ? 'selected' : ''}>${j}</option>`).join('')}
          </select>
        </div>
        <div class="sm:col-span-3">
          <label class="block text-[10px] font-extrabold text-slate-500 mb-1">Mata Pelajaran</label>
          <input id="packEdMapelInput" type="text" value="${escAttr(d.mapel)}" oninput="packEditorUpdateMeta('mapel', this.value)" class="w-full rounded-xl border border-[#DFDCD3] bg-white px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-[#1D4ED8]" />
        </div>
      </div>

      <!-- Quick Filter & Add Manual Question Action Bar -->
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2 flex-1 min-w-[180px] max-w-sm">
          <input id="packEdSearchInput" type="search" value="${escAttr(packEditorSearch)}" oninput="packEditorFilter(this.value)" placeholder="Cari butir soal #1–#${d.questions.length}..." class="w-full rounded-xl border border-[#DFDCD3] bg-white px-3 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-[#1D4ED8]" />
        </div>
        <div class="flex items-center gap-2">
          <span class="text-[11px] font-extrabold text-slate-500">${visibleEntries.length}/${d.questions.length} Butir</span>
          <button type="button" onclick="packEditorAddQ()" class="btn-tactile px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
            ent.canAddDeleteQuestion ? 'bg-[#1D4ED8] hover:bg-[#1E3A8A] text-white' : 'bg-white border border-dashed border-[#D62828] text-[#D62828]'
          }">
            ${ent.canAddDeleteQuestion ? '+ Tambah Butir Baru' : '🔒 + Tambah Soal (Gold)'}
          </button>
        </div>
      </div>
    </div>

    <!-- Scrollable Editor Cards for ALL Questions (#1 .. #30) -->
    <div id="packEditorScroll" class="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 bg-[#FFFDF9]">
      ${visibleEntries.length ? visibleEntries.map(({ q, idx }) => `
        <div class="p-4 rounded-2xl bg-white border border-[#E7E1D6] space-y-3 shadow-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-1 rounded-lg bg-[#131722] text-white font-display text-xs font-extrabold">Soal #${idx + 1}</span>
            </div>
            <div class="flex items-center gap-1">
              <button type="button" onclick="packEditorMoveQ(${idx}, -1)" ${idx === 0 ? 'disabled' : ''} class="px-2 py-1 rounded-lg bg-[#FAF7F2] border border-[#E7E1D6] text-[11px] font-extrabold text-slate-600 hover:border-[#1D4ED8] disabled:opacity-35 cursor-pointer" title="Geser naik">↑</button>
              <button type="button" onclick="packEditorMoveQ(${idx}, 1)" ${idx === d.questions.length - 1 ? 'disabled' : ''} class="px-2 py-1 rounded-lg bg-[#FAF7F2] border border-[#E7E1D6] text-[11px] font-extrabold text-slate-600 hover:border-[#1D4ED8] disabled:opacity-35 cursor-pointer" title="Geser turun">↓</button>
              <button type="button" onclick="packEditorDupQ(${idx})" class="px-2 py-1 rounded-lg bg-[#FAF7F2] border border-[#E7E1D6] text-[10.5px] font-extrabold text-slate-600 hover:border-[#1D4ED8] cursor-pointer" title="${ent.canAddDeleteQuestion ? 'Duplikat soal' : 'Terbuka di Paket Gold'}">${ent.canAddDeleteQuestion ? 'Duplikat' : '🔒 Duplikat'}</button>
              <button type="button" onclick="packEditorDeleteQ(${idx})" class="px-2 py-1 rounded-lg bg-[#FFF1F2] border border-[#FECDD3] text-[10.5px] font-extrabold text-[#D62828] cursor-pointer" title="${ent.canAddDeleteQuestion ? 'Hapus butir soal' : 'Terbuka di Paket Gold'}">${ent.canAddDeleteQuestion ? 'Hapus' : '🔒 Hapus'}</button>
            </div>
          </div>

          <textarea id="packEdQ_${idx}" rows="2" oninput="packEditorUpdateQ(${idx}, 'q', this.value)" placeholder="Tulis pertanyaan di sini..." class="w-full rounded-xl border border-[#DFDCD3] bg-[#FAF7F2] px-3 py-2 text-xs sm:text-sm font-bold text-slate-900 outline-none focus:border-[#1D4ED8]">${escAttr(q.q)}</textarea>

          <!-- 2x2 Options A-D with 1-Click Tactile Answer Key Toggle -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            ${[0, 1, 2, 3].map(oi => {
              const isKey = q.ans === oi;
              return `
                <div class="flex items-center gap-1.5 p-1.5 rounded-xl border transition ${
                  isKey ? 'bg-emerald-50 border-emerald-400' : 'bg-[#FAF7F2] border-[#E7E1D6]'
                }">
                  <button type="button" onclick="packEditorSetAns(${idx}, ${oi})" class="w-7 h-7 rounded-lg font-display text-xs font-extrabold flex items-center justify-center shrink-0 cursor-pointer transition ${
                    isKey ? 'bg-emerald-600 text-white' : 'bg-white border border-[#DFDCD3] text-slate-600 hover:border-emerald-500'
                  }" title="Jadikan ${['A', 'B', 'C', 'D'][oi]} sebagai kunci jawaban">${isKey ? '✓' : ['A', 'B', 'C', 'D'][oi]}</button>
                  <input id="packEdOpt_${idx}_${oi}" type="text" value="${escAttr(q.opts[oi])}" oninput="packEditorUpdateOpt(${idx}, ${oi}, this.value)" placeholder="Pilihan ${['A', 'B', 'C', 'D'][oi]}" class="flex-1 min-w-0 bg-transparent px-1.5 py-1 text-xs font-bold text-slate-900 outline-none" />
                </div>
              `;
            }).join('')}
          </div>

          <input id="packEdHint_${idx}" type="text" value="${escAttr(q.hint)}" oninput="packEditorUpdateQ(${idx}, 'hint', this.value)" placeholder="💡 Pembahasan langkah demi langkah..." class="w-full rounded-xl border border-[#E7E1D6] bg-[#FAF7F2] px-3 py-1.5 text-[11.5px] font-semibold text-slate-700 outline-none focus:border-[#1D4ED8]" />
        </div>
      `).join('') : `
        <div class="p-8 text-center text-xs font-bold text-slate-500">Tidak ada butir soal yang cocok dengan pencarian "${escAttr(packEditorSearch)}".</div>
      `}
    </div>

    <!-- Sticky Studio Footer -->
    <div class="p-3.5 sm:p-4 border-t border-[#E7E1D6] bg-[#FAF7F2] flex flex-wrap items-center justify-between gap-2 shrink-0">
      <div class="text-[11px] font-semibold text-slate-500">
        Klik huruf <b>A / B / C / D</b> di tiap opsi untuk memindah kunci jawaban benar.
      </div>
      <div class="flex items-center gap-2">
        <button type="button" onclick="closePackEditor()" class="px-4 py-2 rounded-xl bg-white border border-[#DFDCD3] text-slate-700 text-xs font-bold cursor-pointer">Batal</button>
        <button type="button" onclick="savePackEditor()" class="btn-tactile px-5 py-2 rounded-xl bg-[#D62828] hover:bg-[#A61B1B] text-white text-xs font-extrabold cursor-pointer">
          Simpan Semua (${d.questions.length} Soal) ✓
        </button>
      </div>
    </div>
  `;

  if (preserveScroll) {
    const sc = document.getElementById('packEditorScroll');
    if (sc) sc.scrollTop = prevScroll;
  }
  if (keepSearchFocus) {
    const si = document.getElementById('packEdSearchInput');
    if (si && si.focus) { si.focus(); si.setSelectionRange?.(si.value.length, si.value.length); }
  }
}

function duplicateArchivedPack(id) {
  const found = SorakApp.packs.find(p => p.id === id);
  if (!found) return;
  if (!SorakBilling.isPro() && SorakApp.packs.length >= SorakBilling.FREE_MAX_PACKS) {
    openPaywallSheet('arsip-duplicate');
    return;
  }
  SorakSound.bell();
  const clone = {
    ...found,
    id: 'srkin-' + Date.now(),
    topik: `${found.topik} (Salinan)`,
    createdAt: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
    questions: found.questions.map(q => ({ ...q, opts: [...q.opts] }))
  };
  SorakApp.packs.unshift(clone);
  savePacks(SorakApp.packs);
  renderArsipView();
  showToast('Kuis berhasil diduplikat untuk kelas paralel!');
}

function printArchivedPack(id) {
  const found = SorakApp.packs.find(p => p.id === id);
  if (!found) return;
  SorakSound.tap();
  SorakClassroom.openPrintableExam(found);
}

function openArchivedPack(id) {
  const found = SorakApp.packs.find(p => p.id === id);
  if (!found) return;
  SorakApp.activePack = found;
  syncFormToPack(found);
  SorakClassroom.resetScores();
  switchTab('kelas');
}

function deleteArchivedPack(id) {
  SorakSound.tap();
  SorakApp.packs = SorakApp.packs.filter(p => p.id !== id);
  savePacks(SorakApp.packs);
  if (SorakApp.activePack && SorakApp.activePack.id === id) {
    SorakApp.activePack = SorakApp.packs[0];
    syncFormToPack(SorakApp.activePack);
  }
  renderArsipView();
  showToast('Kuis dihapus dari arsip.');
}

/* ==================== TAB 4: AKUN + PAPAN JUARA / RIWAYAT GAME + SKUAD 2/3 TIM ==================== */
function renderAkunView() {
  const acc = SorakBilling.getAccount();
  const storedQCount = SorakApp.packs.reduce((sum, p) => sum + (p.questions ? p.questions.length : 0), 0);
  const expFmt = acc.expiresAt ? new Date(acc.expiresAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Belum berlangganan';
  const squad = SorakSquad.getSquad();
  const teamCount = SorakSquad.getTeamCount();
  const records = SorakClassroom.getLiveRecords();
  const history = SorakClassroom.getMatchHistory();
  const avgScore = records.length ? Math.round(records.reduce((s, r) => s + r.score, 0) / records.length) : 0;
  const top3 = records.slice(0, 3);

  function findSquadAvatar(nameStr) {
    const first = (nameStr || '').split(' ')[0].toLowerCase();
    const match = squad.find(s => s.name.toLowerCase() === first);
    if (match) return SorakSquad.renderAvatarHTML(match, 'w-10 h-10');
    return `<div class="w-10 h-10 rounded-2xl bg-[#EFF6FF] border-2 border-[#BFDBFE] text-[#1D4ED8] font-display font-extrabold text-sm flex items-center justify-center shrink-0">${(first[0] || 'M').toUpperCase()}</div>`;
  }

  const comp = SorakBilling.getProfileCompleteness(acc);
  const daysLeft = SorakBilling.getDaysRemaining(acc);
  const tierMeta = SorakBilling.getTierMeta(acc);
  const milestoneEval = SorakBilling.evaluateMilestones({
    packCount: SorakApp.packs.length,
    questionCount: storedQCount,
    sessionCount: history.length,
    squadCount: squad.length
  });
  const initials = (acc.teacherName || 'GR').replace(/^(ibu|bapak|pak|bu|ustadz|ustadzah)\s+/i, '').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'GR';
  const avatarBg = tierMeta.tier === 'diamond' ? 'bg-gradient-to-br from-[#38BDF8] via-[#6366F1] to-[#A855F7]'
    : tierMeta.tier === 'gold' ? 'bg-gradient-to-br from-[#F59E0B] to-[#B45309]'
    : tierMeta.tier === 'silver' ? 'bg-gradient-to-br from-[#64748B] to-[#334155]'
    : 'bg-gradient-to-br from-[#B47A4A] to-[#7C4315]';
  const avatarBlock = acc.avatar
    ? `<img src="${acc.avatar}" alt="${acc.teacherName}" class="w-full h-full object-cover" />`
    : `<span>${initials}</span>`;

  document.getElementById('akunContent').innerHTML = `
    <div class="space-y-6 anim-in">
      <!-- TOP ROW: Tiered Bronze/Silver/Gold/Diamond CRM Profile Card + 3-Tier Olympic Hall of Fame Podium! -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div class="lg:col-span-5 stagger-item module-card ${tierMeta.cardClass} p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div class="space-y-4">
            <!-- Teacher Avatar + Tiered Identity Header -->
            <div class="flex items-start justify-between gap-3">
              <div class="flex items-center gap-3.5 min-w-0">
                <button type="button" onclick="openProfileModal()" title="Ganti Foto & Edit Profil" class="group relative w-14 h-14 rounded-2xl overflow-hidden ${avatarBg} text-white font-display text-lg font-extrabold flex items-center justify-center shrink-0 border-2 border-white shadow-sm cursor-pointer">
                  ${avatarBlock}
                  <span class="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-[10px] font-extrabold text-white">Ubah</span>
                </button>
                <div class="min-w-0">
                  <div class="text-[11px] font-extrabold ${tierMeta.accentText}">
                    ${tierMeta.subtitle}
                  </div>
                  <h3 class="font-display text-lg sm:text-xl font-extrabold text-slate-900 mt-0.5 truncate">${acc.teacherName}</h3>
                  <div class="text-xs font-semibold text-slate-600 truncate">${acc.schoolName}${acc.city ? ' · ' + acc.city : ''}</div>
                </div>
              </div>
              <span class="px-2.5 py-1 rounded-xl text-[10.5px] font-extrabold whitespace-nowrap shrink-0 ${tierMeta.badgeClass}">
                ${tierMeta.badge}
              </span>
            </div>

            <!-- Key Classroom Metrics -->
            <div class="grid grid-cols-3 gap-2.5">
              <div class="p-3 rounded-2xl bg-white/90 border border-[#FECDD3] text-center shadow-xs">
                <div class="font-display text-2xl font-extrabold text-[#D62828]" data-countup="${SorakApp.packs.length}">${SorakApp.packs.length}</div>
                <div class="text-[10px] font-bold text-slate-600 mt-0.5">Arsip Kuis</div>
              </div>
              <div class="p-3 rounded-2xl bg-white/90 border border-[#BFDBFE] text-center shadow-xs">
                <div class="font-display text-2xl font-extrabold text-[#1D4ED8]" data-countup="${storedQCount}">${storedQCount}</div>
                <div class="text-[10px] font-bold text-slate-600 mt-0.5">Soal di Arsip</div>
              </div>
              <div class="p-3 rounded-2xl bg-white/90 border border-[#CBD5E1] text-center shadow-xs">
                <div class="font-display text-2xl font-extrabold text-[#334155]" data-countup="${squad.length}">${squad.length}</div>
                <div class="text-[10px] font-bold text-slate-600 mt-0.5">Skuad Murid</div>
              </div>
            </div>

            <!-- CRM Contact & Retention Completeness Panel -->
            <div class="p-3.5 rounded-2xl bg-white/88 border border-[#E7E1D6] space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[11px] font-extrabold text-slate-800">
                  ${comp.pct === 100 ? '✓ Profil Lengkap · Pengingat Aktif' : `Kelengkapan Profil & Kontak (${comp.pct}%)`}
                </span>
                <button type="button" onclick="openProfileModal()" class="text-[11px] font-extrabold text-[#1D4ED8] hover:underline cursor-pointer">
                  Edit Profil ✎
                </button>
              </div>
              <div class="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div class="h-full rounded-full transition-all duration-500 ${comp.pct === 100 ? 'bg-emerald-500' : 'bg-[#1D4ED8]'}" style="width: ${comp.pct}%"></div>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                <div class="px-2.5 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#E7E1D6] truncate">
                  <span class="text-[9.5px] font-bold text-slate-400 block">WhatsApp (Pengingat H-7)</span>
                  <span class="font-extrabold ${acc.whatsapp ? 'text-slate-800' : 'text-[#D62828]'}">${acc.whatsapp || 'Belum diisi — Tambah'}</span>
                </div>
                <div class="px-2.5 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#E7E1D6] truncate">
                  <span class="text-[9.5px] font-bold text-slate-400 block">Email (Kuitansi &amp; Bank Soal)</span>
                  <span class="font-extrabold ${acc.email ? 'text-slate-800' : 'text-[#D62828]'}">${acc.email || 'Belum diisi — Tambah'}</span>
                </div>
              </div>
              ${comp.pct < 100 ? `
                <button type="button" onclick="openProfileModal()" class="w-full py-1.5 rounded-xl bg-[#EFF6FF] hover:bg-blue-100 border border-[#BFDBFE] text-[#1D4ED8] text-[10.5px] font-extrabold cursor-pointer transition">
                  Lengkapi ${comp.missing.slice(0, 2).join(' & ')} untuk Pengingat Otomatis →
                </button>
              ` : `
                <div class="flex items-center justify-between text-[10px] font-bold text-emerald-700">
                  <span>● ${acc.optInWA ? 'Pengingat WA H-7 Aktif' : 'WA Nonaktif'}</span>
                  <span>● ${acc.optInEmail ? 'Bank Soal Mingguan Aktif' : 'Email Nonaktif'}</span>
                </div>
              `}
            </div>
          </div>

          <!-- Tier-Aware Subscription Footer (Highest Tier = Zero Upsell Clutter + Ethical Kelola Langganan!) -->
          <div class="pt-3 border-t border-slate-200/70 space-y-2.5">
            ${acc.isPro ? `
              <div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span class="font-semibold text-slate-600">
                  ${acc.autoRenew === false
                    ? `<span class="text-amber-700 font-extrabold">Berakhir otomatis</span> pada <b class="text-slate-900">${expFmt}</b>`
                    : `Aktif s/d <b class="text-slate-900">${expFmt}</b> (${daysLeft} hari)`}
                </span>
                <span class="text-[10px] font-bold text-slate-400">${acc.invoiceNo}</span>
              </div>
              <div class="grid grid-cols-2 gap-2.5">
                <button type="button" onclick="SorakClassroom.openKuitansiSPJ()" class="btn-tactile py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E3A8A] text-white text-xs font-extrabold cursor-pointer">
                  Cetak Kuitansi SPJ
                </button>
                <button type="button" onclick="openSubscriptionModal()" class="py-2.5 rounded-xl bg-white/95 hover:bg-white border border-slate-300 text-slate-800 text-xs font-extrabold cursor-pointer">
                  Kelola Langganan
                </button>
              </div>
              ${tierMeta.isHighest ? (daysLeft <= 14 ? `
                <button type="button" onclick="openPaywallSheet('renew')" class="w-full py-1.5 text-[11px] font-extrabold text-[#4F46E5] hover:underline cursor-pointer text-center">
                  Perpanjang Paket Ruang Guru →
                </button>
              ` : '') : `
                <button type="button" onclick="openPaywallSheet('upgrade')" class="w-full py-1.5 text-[11px] font-extrabold text-[#1D4ED8] hover:underline cursor-pointer text-center">
                  ${tierMeta.upgradeLabel}
                </button>
              `}
            ` : `
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button type="button" onclick="openProfileModal()" class="py-3 rounded-xl bg-white/95 border border-slate-300 text-slate-800 text-xs font-extrabold cursor-pointer">
                  Edit Profil &amp; Foto
                </button>
                <button type="button" onclick="openPaywallSheet('akun')" class="pricing-btn-primary py-3 rounded-xl text-xs font-bold cursor-pointer transition">
                  Lihat Paket Langganan →
                </button>
              </div>
            `}
          </div>
        </div>

        <!-- True 3-Tier Visual Olympic Podium & Database Riwayat Game -->
        <div class="lg:col-span-7 stagger-item module-card p-5 sm:p-6">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 class="font-display text-lg font-extrabold text-slate-900">Podium Kelas &amp; Riwayat Sesi</h3>
              <p class="text-xs text-slate-500">Top 3 murid terbaik dan catatan hasil kuis kelas tersimpan otomatis.</p>
            </div>
            ${SorakClassroom.renderExportScoreWidget('akun')}
          </div>

          <!-- True Elevated 3-Tier Olympic Podium (#2 Left, #1 Gold Center Elevated, #3 Right) -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end mb-4">
            ${[top3[1], top3[0], top3[2]].map((r, visualPos) => {
              if (!r) return '';
              const rank = visualPos === 1 ? 1 : visualPos === 0 ? 2 : 3;
              const isGold = rank === 1;
              const medal = isGold ? 'bg-amber-400 text-slate-900' : rank === 2 ? 'bg-slate-300 text-slate-900' : 'bg-orange-200 text-orange-950';
              return `
                <div data-tilt-card class="stagger-item rounded-2xl border p-3.5 text-center transition ${
                  isGold ? 'podium-gold anim-crown sm:py-5 order-first sm:order-none' : 'bg-[#FFFDF9] border-[#E7E1D6]'
                }">
                  ${isGold ? '<div class="text-lg leading-none mb-1 float-soft">👑</div>' : ''}
                  <div class="flex justify-center mb-2">${findSquadAvatar(r.name)}</div>
                  <span class="inline-block px-2 py-0.5 rounded-full text-[9.5px] font-extrabold ${medal} mb-1">Juara #${rank}</span>
                  <div class="text-xs font-extrabold text-slate-900 truncate">${r.name}</div>
                  <div class="font-display text-sm font-extrabold text-[#1D4ED8] mt-0.5">Skor ${r.score} <span class="text-[10px] text-slate-400 font-semibold">(${r.correct}/${r.total})</span></div>
                </div>
              `;
            }).join('')}
          </div>

          <!-- Past Game Sessions Database -->
          <div class="flex items-center justify-between text-xs font-extrabold text-slate-600 mb-2">
            <span>Riwayat Sesi &amp; Nilai (${history.length} Sesi)</span>
            <span class="text-[#D62828]">Rata-Rata Kelas: ${avgScore}</span>
          </div>
          <div class="space-y-1.5 max-h-36 overflow-y-auto pr-1">
            ${history.map(h => `
              <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E7E1D6] text-xs">
                <div class="min-w-0">
                  <div class="font-extrabold text-slate-800 truncate">${h.topik}</div>
                  <div class="text-[10.5px] text-slate-500">${h.mode} · ${h.summary}</div>
                </div>
                <div class="text-right shrink-0">
                  <div class="text-[11px] font-extrabold text-[#1D4ED8]">${h.winner}</div>
                  <div class="text-[10px] text-slate-400">${h.date}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- JEJAK MENGAJAR: 6 LIVE ANIMATED 60FPS MEDAL CANVASES + REAL REWARD VAULT -->
      <div class="module-card scroll-reveal p-5 sm:p-6 space-y-4">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 class="font-display text-lg font-extrabold text-slate-900">Jejak Mengajar</h3>
            <p class="text-xs text-slate-500">Tuntaskan pencapaian mengajar lintas semester untuk membuka efek proyektor emas, sertifikat resmi, dan bonus masa aktif.</p>
          </div>
          <span class="px-2.5 py-1 rounded-full bg-[#FEF3C7] text-[#92400E] text-[11px] font-extrabold shrink-0">
            ${milestoneEval.unlocked}/${milestoneEval.total} Tercapai ★
          </span>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          ${milestoneEval.items.map(b => `
            <div data-tilt-card class="p-3.5 rounded-2xl border flex flex-col justify-between gap-2.5 transition ${b.ok ? b.bg : 'bg-[#FAF7F2] border-[#E7E1D6]'}">
              <div class="text-center">
                <canvas data-badge-anim="${b.anim}" data-badge-ok="${b.ok ? '1' : '0'}" width="46" height="46" class="w-11 h-11 mx-auto mb-1.5 block"></canvas>
                <div class="font-display text-xs font-extrabold text-slate-900 leading-tight">${b.title}</div>
                <div class="text-[10px] font-semibold text-slate-500 mt-0.5">${b.ok ? 'Tercapai ✓' : b.prog}</div>
              </div>
              <div class="w-full h-1.5 rounded-full bg-slate-200/90 overflow-hidden">
                <div class="h-full rounded-full liquid-bar transition-all duration-500 ${b.ok ? 'bg-emerald-500' : 'bg-[#1D4ED8]'}" style="width: ${b.pct}%"></div>
              </div>
            </div>
          `).join('')}
        </div>

        <!-- Real Concrete Rewards Vault (3/6 Tier 1 + 6/6 Master Privileges!) -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <!-- Tier 1 Reward (3/6): Konfeti Emas Proyektor + Trial Pro 7 Hari (Free Users) -->
          <div class="p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
            milestoneEval.tier1Ready ? 'bg-amber-50 border-amber-300' : 'bg-[#FAF7F2] border-[#E7E1D6]'
          }">
            <div class="min-w-0 flex-1">
              <div class="text-[10.5px] font-extrabold ${milestoneEval.tier1Ready ? 'text-amber-800' : 'text-slate-500'}">
                3/6 Tercapai ${milestoneEval.tier1Ready ? '· Terbuka ✓' : `· Kurang ${Math.max(0, 3 - milestoneEval.unlocked)} target`}
              </div>
              <div class="text-xs font-extrabold text-slate-900 mt-0.5">Konfeti Emas Proyektor${!acc.isPro ? ' + Trial Pro 7 Hari' : ''}</div>
              <div class="text-[10.5px] text-slate-500">Hujan partikel emas eksklusif setiap tim menang di 10 gim kelas.</div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              ${milestoneEval.tier1Ready ? `
                <button type="button" onclick="handleToggleGoldVfx()" class="px-3 py-1.5 rounded-xl text-[11px] font-extrabold cursor-pointer ${
                  milestoneEval.goldVfxActive ? 'bg-amber-400 text-slate-900' : 'bg-white border border-slate-300 text-slate-600'
                }">
                  ${milestoneEval.goldVfxActive ? '✨ Emas: Aktif' : 'Emas: Mati'}
                </button>
                ${!acc.isPro && !milestoneEval.trial7Claimed ? `
                  <button type="button" onclick="handleClaimTrial7()" class="btn-tactile px-3 py-1.5 rounded-xl bg-[#D62828] text-white text-[11px] font-extrabold cursor-pointer">
                    Klaim 7 Hari Pro →
                  </button>
                ` : ''}
              ` : `<span class="px-2.5 py-1 rounded-xl bg-white border border-[#E7E1D6] text-[10.5px] font-bold text-slate-400">Terkunci</span>`}
            </div>
          </div>

          <!-- Master Reward (6/6): Official Certificate PDF + Real +14 Extra Active Days! -->
          <div class="p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
            milestoneEval.masterReady ? 'bg-emerald-50 border-emerald-300' : 'bg-[#FAF7F2] border-[#E7E1D6]'
          }">
            <div class="min-w-0 flex-1">
              <div class="text-[10.5px] font-extrabold ${milestoneEval.masterReady ? 'text-emerald-700' : 'text-slate-500'}">
                6/6 Tercapai ${milestoneEval.masterReady ? '· Terbuka ✓' : `· Kurang ${Math.max(0, 6 - milestoneEval.unlocked)} target`}
              </div>
              <div class="text-xs font-extrabold text-slate-900 mt-0.5">Sertifikat Resmi PDF + Bonus +30 Hari</div>
              <div class="text-[10.5px] text-slate-500">Sertifikat bernomor seri untuk portofolio guru &amp; ekstra 30 hari aktif.</div>
            </div>
            <div class="flex flex-wrap items-center gap-1.5 shrink-0">
              ${milestoneEval.masterReady ? `
                ${!milestoneEval.bonus14Claimed ? `
                  <button type="button" onclick="handleClaimBonus14()" class="btn-tactile px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold cursor-pointer">
                    Klaim +30 Hari
                  </button>
                ` : `<span class="px-2.5 py-1 rounded-xl bg-white border border-emerald-200 text-emerald-700 text-[10.5px] font-extrabold">+30 Hari Diklaim ✓</span>`}
                <button type="button" onclick="handleOpenTeacherCert()" class="btn-tactile px-3 py-1.5 rounded-xl bg-[#131722] text-white text-[11px] font-extrabold cursor-pointer">
                  Cetak Sertifikat PDF
                </button>
              ` : `<span class="px-2.5 py-1 rounded-xl bg-white border border-[#E7E1D6] text-[10.5px] font-bold text-slate-400">Terkunci</span>`}
            </div>
          </div>
        </div>
      </div>

      <!-- CREATIVE STUDIO: SKUAD & FOTO KARTUN MURID (2 TIM ATAU 3 TIM: MERAH · BIRU · ABU-ABU!) -->
      <div class="module-card p-5 sm:p-6">
        <div class="flex flex-wrap items-start justify-between gap-3 pb-4 mb-4 border-b border-[#E7E1D6]">
          <div>
            <span class="inline-block px-2.5 py-0.5 rounded-full bg-[#0F172A] text-amber-300 text-[11px] font-extrabold mb-1.5">
              ★ Mode Pertandingan Kelas · Line-Up World Cup
            </span>
            <h3 class="font-display text-lg sm:text-xl font-extrabold text-slate-900">Skuad Murid &amp; Foto Kartun</h3>
            <p class="text-xs text-slate-500 mt-0.5">Upload foto murid &amp; atur tema <b>Kartun / Komik / Asli</b> di tiap profil. Bebas pilih mode <b>2 Tim</b> atau <b>3 Tim (Tim Abu-Abu)</b>.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div class="inline-flex bg-[#FAF7F2] border border-[#E7E1D6] p-1 rounded-xl">
              <button type="button" onclick="setTeamCountFromAkun(2)" class="px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${teamCount === 2 ? 'bg-[#131722] text-white' : 'text-slate-600'}">2 Tim</button>
              <button type="button" onclick="setTeamCountFromAkun(3)" class="px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${teamCount === 3 ? 'bg-[#131722] text-white' : 'text-slate-600'}">3 Tim</button>
            </div>
            <button type="button" onclick="randomizeSquadFromAkun()" class="px-3.5 py-2 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-xs font-extrabold cursor-pointer whitespace-nowrap">
              Acak ${teamCount} Tim
            </button>
            <button type="button" onclick="SorakSquad.openMatchLineup(SorakApp.activePack)" class="btn-tactile px-3.5 py-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-amber-300 text-xs font-extrabold cursor-pointer whitespace-nowrap">
              Line-Up Match (VS) ★
            </button>
          </div>
        </div>

        <!-- Clean Add New Student Bar (Supports 2 or 3 Teams!) -->
        <div class="p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] mb-5 flex flex-wrap items-center gap-2.5">
          <input id="akunAddName" type="text" placeholder="Tambah nama murid baru (cth: Kevin)..." class="flex-1 min-w-[180px] rounded-xl border border-[#DFDCD3] bg-white px-3 py-2 text-xs font-bold outline-none focus:border-[#1D4ED8]" />
          <select id="akunAddTeam" onchange="this.className='rounded-xl border border-[#DFDCD3] bg-white px-3 py-2 text-xs font-extrabold outline-none cursor-pointer sel-team-' + this.value" class="rounded-xl border border-[#DFDCD3] bg-white px-3 py-2 text-xs font-extrabold outline-none cursor-pointer sel-team-red">
            <option value="red" class="opt-team-red">Tim Merah</option>
            <option value="blue" class="opt-team-blue">Tim Biru</option>
            ${teamCount === 3 ? '<option value="gray" class="opt-team-gray">Tim Abu-Abu</option>' : ''}
          </select>
          <button type="button" onclick="addStudentFromAkun()" class="btn-tactile px-4 py-2 rounded-xl bg-[#D62828] hover:bg-[#A61B1B] text-white text-xs font-extrabold cursor-pointer">
            + Tambah ke Skuad
          </button>
        </div>

        <!-- Collectible Trading-Card Squad Grid -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          ${squad.map(s => {
            const m = SorakSquad.TEAM_META[s.team] || { name: 'Daftar Tunggu', text: 'text-[#92400E]', short: 'Tunggu' };
            const cardBdr = s.team === 'red' ? 'border-[#FECDD3]' : s.team === 'blue' ? 'border-[#BFDBFE]' : s.team === 'gray' ? 'border-[#CBD5E1]' : 'border-[#FDE68A]';
            const topBand = s.team === 'red' ? 'bg-[#D62828]' : s.team === 'blue' ? 'bg-[#1D4ED8]' : s.team === 'gray' ? 'bg-[#475569]' : 'bg-[#D97706]';
            const fLabel = s.filter === 'komik' ? 'Komik' : s.filter === 'original' ? 'Asli' : 'Kartun';
            return `
              <div data-tilt-card class="stagger-item relative overflow-hidden p-3.5 pt-4 rounded-2xl border bg-white flex flex-col gap-2.5 shadow-xs ${cardBdr}">
                <div class="absolute top-0 inset-x-0 h-1.5 ${topBand}"></div>
                <span class="pointer-events-none absolute right-2 top-3 font-display text-4xl font-black opacity-[0.06] select-none">#${s.jersey}</span>
                <div class="relative z-10 flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2.5 min-w-0">
                    ${SorakSquad.renderAvatarHTML(s, 'w-14 h-14')}
                    <div class="min-w-0">
                      <div class="flex items-center gap-1">
                        <span class="font-display font-extrabold text-sm text-slate-900 truncate">${s.name}</span>
                        ${s.captain ? '<span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-extrabold shrink-0">Kapten</span>' : ''}
                      </div>
                      <div class="text-[11px] font-bold ${m.text}">
                        ${m.name} · No. ${s.jersey}
                      </div>
                      <div class="text-[10px] text-slate-400 font-semibold">${s.avatar ? `Foto · ${fLabel}` : `Avatar · ${fLabel}`}</div>
                    </div>
                  </div>
                  <button type="button" onclick="removeStudentAkun('${s.id}')" class="p-1 rounded-lg text-slate-300 hover:text-[#D62828] text-xs font-bold cursor-pointer self-start" title="Hapus murid">✕</button>
                </div>

                <!-- Per-Student Photo Upload / Delete + Photo Theme Selector -->
                ${s.avatar ? `
                  <div class="space-y-1.5 pt-2 border-t border-slate-100">
                    <div class="grid grid-cols-2 gap-1.5">
                      <label class="text-center py-1.5 px-2 rounded-lg bg-[#FFFDF9] border border-[#E7E1D6] hover:border-[#1D4ED8] text-[10.5px] font-extrabold text-slate-700 cursor-pointer truncate">
                        Ganti Foto
                        <input type="file" name="photo-${s.id}" accept="image/*" class="hidden" onchange="uploadExistingStudentPhoto('${s.id}', this)" />
                      </label>
                      <button type="button" onclick="clearStudentPhotoAkun('${s.id}')" class="py-1.5 px-2 rounded-lg bg-[#FFF1F2] border border-[#FECDD3] hover:bg-rose-100 text-[10.5px] font-extrabold text-[#D62828] cursor-pointer truncate">
                        Hapus Foto
                      </button>
                    </div>
                    <select name="theme-${s.id}" aria-label="Tema foto ${s.name}" onchange="changeStudentFilterAkun('${s.id}', this.value)" class="w-full py-1.5 px-2.5 rounded-lg bg-[#FFFDF9] border border-[#E7E1D6] hover:border-[#1D4ED8] text-[10.5px] font-extrabold text-slate-700 outline-none cursor-pointer">
                      <option value="cartoon" ${s.filter === 'cartoon' || !s.filter ? 'selected' : ''}>Tema Foto: Kartun</option>
                      <option value="komik" ${s.filter === 'komik' ? 'selected' : ''}>Tema Foto: Komik</option>
                      <option value="original" ${s.filter === 'original' ? 'selected' : ''}>Tema Foto: Asli</option>
                    </select>
                  </div>
                ` : `
                  <div class="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-100">
                    <label class="text-center py-1.5 px-2 rounded-lg bg-[#FFFDF9] border border-[#E7E1D6] hover:border-[#1D4ED8] text-[10.5px] font-extrabold text-slate-700 cursor-pointer truncate">
                      Upload Foto
                      <input type="file" name="photo-${s.id}" accept="image/*" class="hidden" onchange="uploadExistingStudentPhoto('${s.id}', this)" />
                    </label>
                    <select name="theme-${s.id}" aria-label="Tema foto ${s.name}" onchange="changeStudentFilterAkun('${s.id}', this.value)" class="py-1.5 px-2 rounded-lg bg-[#FFFDF9] border border-[#E7E1D6] hover:border-[#1D4ED8] text-[10.5px] font-extrabold text-slate-700 outline-none cursor-pointer">
                      <option value="cartoon" ${s.filter === 'cartoon' || !s.filter ? 'selected' : ''}>Tema: Kartun</option>
                      <option value="komik" ${s.filter === 'komik' ? 'selected' : ''}>Tema: Komik</option>
                      <option value="original" ${s.filter === 'original' ? 'selected' : ''}>Tema: Asli</option>
                    </select>
                  </div>
                `}

                <!-- Team Assign (2-Team Quick Swap OR 3-Team Color-Matched Selector) + Captain -->
                <div class="flex items-center gap-1.5">
                  ${teamCount === 3 || s.team === 'pool' ? `
                    <select name="team-${s.id}" aria-label="Pilih tim ${s.name}" onchange="changeStudentTeamAkun('${s.id}', this.value)" class="flex-1 py-1.5 px-2 rounded-lg bg-[#FAF7F2] border border-[#E7E1D6] text-[10.5px] font-extrabold sel-team-${s.team || 'pool'} outline-none cursor-pointer">
                      ${s.team === 'pool' ? '<option value="pool" class="opt-team-pool" selected>Daftar Tunggu</option>' : ''}
                      <option value="red" class="opt-team-red" ${s.team === 'red' ? 'selected' : ''}>Tim Merah</option>
                      <option value="blue" class="opt-team-blue" ${s.team === 'blue' ? 'selected' : ''}>Tim Biru</option>
                      ${teamCount === 3 ? `<option value="gray" class="opt-team-gray" ${s.team === 'gray' ? 'selected' : ''}>Tim Abu-Abu</option>` : ''}
                    </select>
                  ` : `
                    <button type="button" onclick="toggleStudentTeamAkun('${s.id}')" class="flex-1 py-1.5 rounded-lg text-[10.5px] font-extrabold cursor-pointer ${s.team === 'red' ? 'bg-[#EFF6FF] text-[#1D4ED8]' : 'bg-[#FFF1F2] text-[#D62828]'}">
                      Pindah ke ${s.team === 'red' ? 'Tim Biru' : 'Tim Merah'}
                    </button>
                  `}
                  <button type="button" onclick="setCaptainAkun('${s.id}')" class="px-2.5 py-1.5 rounded-lg text-[10.5px] font-extrabold cursor-pointer ${s.captain ? 'bg-amber-400 text-slate-900' : 'bg-slate-100 text-slate-500 hover:text-amber-700'}" title="Jadikan Kapten Tim">
                    ★ ${s.captain ? 'Kapten' : ''}
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;
  if (typeof SorakMotion !== 'undefined') SorakMotion.hydrate(document.getElementById('akunContent'));
}

/* ==================== FULL TEACHER PROFILE STUDIO & CRM RETENTION MODAL ==================== */
let pendingProfileAvatar = undefined; // undefined = unchanged, null = deleted, string = new base64

function renderProfileModalAvatar(avatarUrl, nameStr) {
  const prev = document.getElementById('profileModalAvatarPreview');
  const delBtn = document.getElementById('profileDeletePhotoBtn');
  if (!prev) return;
  if (avatarUrl) {
    prev.innerHTML = `<img src="${avatarUrl}" alt="Foto Profil" class="w-full h-full object-cover" />`;
    if (delBtn) delBtn.classList.remove('hidden');
  } else {
    const ini = (nameStr || 'GR').replace(/^(ibu|bapak|pak|bu|ustadz|ustadzah)\s+/i, '').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'GR';
    prev.textContent = ini;
    if (delBtn) delBtn.classList.add('hidden');
  }
}

function refreshProfileModalMeter() {
  const acc = SorakBilling.getAccount();
  const draft = {
    ...acc,
    avatar: pendingProfileAvatar === undefined ? acc.avatar : pendingProfileAvatar,
    teacherName: document.getElementById('profNameInput')?.value || '',
    schoolName: document.getElementById('profSchoolInput')?.value || '',
    city: document.getElementById('profCityInput')?.value || '',
    whatsapp: document.getElementById('profWhatsappInput')?.value || '',
    email: document.getElementById('profEmailInput')?.value || ''
  };
  const comp = SorakBilling.getProfileCompleteness(draft);
  const pctEl = document.getElementById('profileModalPct');
  const barEl = document.getElementById('profileModalBar');
  if (pctEl) pctEl.textContent = `${comp.pct}%`;
  if (barEl) {
    barEl.style.width = `${comp.pct}%`;
    barEl.className = `h-full rounded-full transition-all duration-300 ${comp.pct === 100 ? 'bg-emerald-500' : 'bg-[#1D4ED8]'}`;
  }
}

function openProfileModal() {
  SorakSound.tap();
  const acc = SorakBilling.getAccount();
  pendingProfileAvatar = undefined;
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
  setVal('profNameInput', acc.teacherName);
  setVal('profSchoolInput', acc.schoolName);
  setVal('profCityInput', acc.city);
  setVal('profJenjangInput', acc.jenjangUtama || 'SD (Kelas 1–6)');
  setVal('profWhatsappInput', acc.whatsapp);
  setVal('profEmailInput', acc.email);
  const waChk = document.getElementById('profOptInWA');
  const emChk = document.getElementById('profOptInEmail');
  if (waChk) waChk.checked = acc.optInWA !== false;
  if (emChk) emChk.checked = acc.optInEmail !== false;
  renderProfileModalAvatar(acc.avatar, acc.teacherName);
  refreshProfileModalMeter();
  const m = document.getElementById('profileModal');
  if (m) { m.classList.remove('hidden'); m.classList.add('flex'); }
}

function closeProfileModal() {
  const m = document.getElementById('profileModal');
  if (m) { m.classList.add('hidden'); m.classList.remove('flex'); }
}

async function handleTeacherPhotoUpload(input) {
  const file = input && input.files && input.files[0];
  if (!file) return;
  try {
    const dataUrl = await SorakBilling.processProfilePhoto(file);
    pendingProfileAvatar = dataUrl;
    renderProfileModalAvatar(dataUrl, document.getElementById('profNameInput')?.value);
    refreshProfileModalMeter();
    SorakSound.bell();
    showToast('Foto profil siap! Klik "Simpan Perubahan Profil" untuk menerapkan.');
  } catch {
    showToast('Format foto tidak didukung — gunakan JPG/PNG.');
  }
}

function handleTeacherPhotoDelete() {
  SorakSound.tap();
  pendingProfileAvatar = null;
  renderProfileModalAvatar(null, document.getElementById('profNameInput')?.value);
  refreshProfileModalMeter();
  showToast('Foto profil dihapus.');
}

function saveFullProfileModal() {
  const name = (document.getElementById('profNameInput')?.value || '').trim();
  const school = (document.getElementById('profSchoolInput')?.value || '').trim();
  const city = (document.getElementById('profCityInput')?.value || '').trim();
  const jenjangUtama = document.getElementById('profJenjangInput')?.value || 'SD (Kelas 1–6)';
  const whatsapp = (document.getElementById('profWhatsappInput')?.value || '').trim();
  const email = (document.getElementById('profEmailInput')?.value || '').trim();
  const optInWA = Boolean(document.getElementById('profOptInWA')?.checked);
  const optInEmail = Boolean(document.getElementById('profOptInEmail')?.checked);

  if (!name) { showToast('Nama guru wajib diisi ya.'); return; }
  if (whatsapp && !SorakBilling.isValidWA(whatsapp)) {
    showToast('Format Nomor WhatsApp kurang pas — contoh: 0812-3456-7890');
    return;
  }
  if (email && !SorakBilling.isValidEmail(email)) {
    showToast('Format Alamat Email kurang pas — contoh: nama@guru.belajar.id');
    return;
  }

  const payload = { teacherName: name, schoolName: school, city, jenjangUtama, whatsapp, email, optInWA, optInEmail };
  if (pendingProfileAvatar !== undefined) payload.avatar = pendingProfileAvatar;
  const updated = SorakBilling.updateProfile(payload);
  if (typeof SorakAnalytics !== 'undefined' && (whatsapp || email)) {
    SorakAnalytics.trackLead({ channel: 'profile_crm', planId: updated.planId || 'free', planName: 'Teacher Profile CRM' });
  }
  closeProfileModal();
  SorakSound.bell();
  const comp = SorakBilling.getProfileCompleteness(updated);
  if (comp.pct === 100 && typeof SorakClassroom !== 'undefined') SorakClassroom.confettiBurst();
  renderAkunView();
  showToast(comp.pct === 100
    ? 'Profil 100% lengkap! Kuitansi SPJ & pengingat otomatis aktif.'
    : 'Profil guru berhasil disimpan!');
}

/* ==================== ETHICAL SUBSCRIPTION & CANCEL MANAGER MODAL ==================== */
function openSubscriptionModal() {
  SorakSound.tap();
  const body = document.getElementById('subscriptionModalBody');
  const modal = document.getElementById('subscriptionModal');
  if (!body || !modal) return;
  renderSubscriptionModalBody(false);
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeSubscriptionModal() {
  const modal = document.getElementById('subscriptionModal');
  if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
}

function renderSubscriptionModalBody(showCancelFlow = false) {
  const body = document.getElementById('subscriptionModalBody');
  if (!body) return;
  const acc = SorakBilling.getAccount();
  const tierMeta = SorakBilling.getTierMeta(acc);
  const daysLeft = SorakBilling.getDaysRemaining(acc);
  const expFmt = acc.expiresAt ? new Date(acc.expiresAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';

  body.innerHTML = `
    <div class="flex items-start justify-between gap-3">
      <div>
        <span class="inline-block px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold ${tierMeta.badgeClass} mb-1.5">
          ${tierMeta.badge}
        </span>
        <h3 class="font-display text-lg sm:text-xl font-extrabold text-slate-900">Kelola Langganan &amp; Penagihan</h3>
        <p class="text-xs text-slate-500 mt-0.5">Transparan &amp; aman — kamu selalu memegang kendali penuh atas paketmu.</p>
      </div>
      <button type="button" onclick="closeSubscriptionModal()" class="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 font-bold text-sm cursor-pointer shrink-0">✕</button>
    </div>

    <!-- Active Plan Status Card -->
    <div class="p-4 rounded-2xl border ${tierMeta.cardClass} space-y-2">
      <div class="flex items-center justify-between gap-2">
        <span class="font-display text-base font-extrabold text-slate-900">${acc.planName}</span>
        <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${acc.autoRenew === false ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}">
          ${acc.autoRenew === false ? 'Berhenti di Akhir Periode' : 'Aktif'}
        </span>
      </div>
      <div class="text-xs text-slate-600 space-y-1">
        <div>Berlaku sampai: <b class="text-slate-900">${expFmt}</b> (${daysLeft} hari tersisa)</div>
        <div>Nomor Kuitansi: <b class="text-slate-900">${acc.invoiceNo || '—'}</b></div>
        <div>Status Perpanjangan: <b class="${acc.autoRenew === false ? 'text-amber-700' : 'text-emerald-700'}">${acc.autoRenew === false ? 'Nonaktif (tidak akan ditagih lagi)' : 'Pengingat WA H-7 Aktif'}</b></div>
      </div>
    </div>

    ${acc.autoRenew === false ? `
      <div class="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 space-y-2">
        <div class="text-xs font-extrabold text-amber-900">Langganan dijadwalkan berhenti pada ${expFmt}</div>
        <p class="text-[11px] text-amber-800">Tenang, seluruh fitur Pro &amp; arsip soalmu tetap aktif penuh sampai tanggal tersebut.</p>
        <button type="button" onclick="handleReactivateSub()" class="btn-tactile w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer">
          Aktifkan Kembali Langganan ✓
        </button>
      </div>
    ` : ''}

    <!-- Quick Billing Actions -->
    <div class="grid grid-cols-1 ${!tierMeta.isHighest ? 'sm:grid-cols-2' : ''} gap-2">
      <button type="button" onclick="closeSubscriptionModal(); SorakClassroom.openKuitansiSPJ();" class="py-2.5 px-3 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-xs font-extrabold cursor-pointer">
        Cetak Kuitansi SPJ
      </button>
      ${!tierMeta.isHighest ? `
        <button type="button" onclick="closeSubscriptionModal(); openPaywallSheet('upgrade');" class="btn-tactile py-2.5 px-3 rounded-xl bg-[#131722] text-white text-xs font-extrabold cursor-pointer">
          Upgrade ke Paket Lebih Tinggi →
        </button>
      ` : ''}
    </div>

    <!-- Ethical 2-Step Cancellation Section (Never Accidental!) -->
    <div class="pt-3 border-t border-[#E7E1D6]">
      ${!showCancelFlow ? `
        <button type="button" onclick="renderSubscriptionModalBody(true)" class="w-full py-2 text-[11.5px] font-bold text-slate-500 hover:text-[#D62828] cursor-pointer text-center transition">
          Ingin membatalkan langganan atau berhenti perpanjang? Klik di sini
        </button>
      ` : `
        <div class="p-4 rounded-2xl bg-[#FFFDF9] border border-[#FECDD3] space-y-3 anim-in">
          <div>
            <div class="text-xs font-extrabold text-[#D62828]">Konfirmasi Pembatalan Langganan</div>
            <p class="text-[11px] text-slate-600 mt-0.5">Boleh bantu kami tahu alasannya supaya SorakIN bisa lebih baik ke depannya?</p>
          </div>
          <select id="cancelReasonSelect" class="w-full rounded-xl border border-[#DFDCD3] bg-white px-3 py-2 text-xs font-bold text-slate-800 outline-none cursor-pointer">
            <option value="Libur semester / sedang tidak mengajar">Libur semester / sedang tidak mengajar</option>
            <option value="Biaya belum sesuai anggaran">Biaya belum sesuai anggaran</option>
            <option value="Pindah ke akun sekolah / ruang guru">Pindah ke akun sekolah / ruang guru</option>
            <option value="Fitur belum sesuai kebutuhan kelas">Fitur belum sesuai kebutuhan kelas</option>
            <option value="Lainnya">Lainnya</option>
          </select>

          ${acc.autoRenew !== false ? `
            <button type="button" onclick="confirmCancelAutoRenew()" class="btn-tactile w-full py-2.5 rounded-xl bg-[#131722] text-white text-xs font-extrabold cursor-pointer">
              Berhenti Perpanjang Otomatis (Tetap Pro s/d ${expFmt})
            </button>
          ` : ''}

          <div class="pt-2 border-t border-slate-200/80 space-y-2">
            <label class="flex items-start gap-2 text-[11px] font-semibold text-slate-600 cursor-pointer">
              <input id="confirmImmediateCancelChk" type="checkbox" class="mt-0.5 accent-[#D62828]" />
              <span>Saya ingin menghentikan akses Pro <b>sekarang juga</b> dan kembali ke akun Standar (Bronze). Arsip &amp; profil tetap aman.</span>
            </label>
            <button type="button" onclick="confirmCancelImmediately()" class="w-full py-2 rounded-xl bg-[#FFF1F2] hover:bg-rose-100 border border-[#FECDD3] text-[#D62828] text-[11.5px] font-extrabold cursor-pointer">
              Hentikan Akses Pro Sekarang
            </button>
          </div>
        </div>
      `}
    </div>
  `;
}

function confirmCancelAutoRenew() {
  const reason = document.getElementById('cancelReasonSelect')?.value || '';
  SorakBilling.cancelAutoRenew(reason);
  SorakSound.tap();
  renderSubscriptionModalBody(false);
  renderAkunView();
  showToast('Perpanjangan otomatis dimatikan — akses Pro tetap aktif sampai akhir masa berlaku.');
}

function handleReactivateSub() {
  SorakBilling.reactivateAutoRenew();
  SorakSound.bell();
  renderSubscriptionModalBody(false);
  renderAkunView();
  showToast('Langganan Pro kamu diaktifkan kembali!');
}

function confirmCancelImmediately() {
  const chk = document.getElementById('confirmImmediateCancelChk');
  if (chk && !chk.checked) {
    showToast('Centang kotak konfirmasi dulu sebelum menghentikan akses Pro sekarang.');
    return;
  }
  const reason = document.getElementById('cancelReasonSelect')?.value || '';
  SorakBilling.cancelImmediately(reason);
  closeSubscriptionModal();
  updateHeaderStatus();
  renderAkunView();
  showToast('Langganan dihentikan — akun kembali ke Standar (Bronze). Semua arsip & profilmu aman.');
}

function getCurrentMilestoneMetrics() {
  return {
    packCount: SorakApp.packs.length,
    questionCount: SorakApp.packs.reduce((s, p) => s + (p.questions ? p.questions.length : 0), 0),
    sessionCount: SorakClassroom.getMatchHistory().length,
    squadCount: SorakSquad.getSquad().length
  };
}

function handleToggleGoldVfx() {
  const active = SorakBilling.toggleGoldVfx();
  SorakSound.tap();
  if (active) SorakClassroom.confettiBurst();
  renderAkunView();
  showToast(active ? 'Efek Konfeti Emas Proyektor aktif!' : 'Efek Konfeti Emas dimatikan.');
}

function handleClaimTrial7() {
  const res = SorakBilling.claimMilestoneTrial7(getCurrentMilestoneMetrics());
  if (!res.ok) { showToast('Belum memenuhi syarat klaim Trial Pro 7 Hari.'); return; }
  SorakSound.fanfare();
  SorakClassroom.confettiBurst();
  updateHeaderStatus();
  renderAkunView();
  showToast('Selamat! Trial Pro 7 Hari Gratis resmi aktif!');
}

function handleClaimBonus14() {
  const res = SorakBilling.claimMilestoneBonus14(getCurrentMilestoneMetrics());
  if (!res.ok) { showToast('Selesaikan 6/6 target Jejak Mengajar dulu untuk klaim Bonus +30 Hari.'); return; }
  SorakSound.fanfare();
  SorakClassroom.confettiBurst();
  renderAkunView();
  showToast('Bonus +30 Hari Masa Aktif ditambahkan ke langgananmu! 🎉');
}

function handleOpenTeacherCert() {
  const m = getCurrentMilestoneMetrics();
  const ev = SorakBilling.evaluateMilestones(m);
  if (!ev.masterReady) { showToast('Selesaikan 6/6 lencana untuk membuka Sertifikat Resmi PDF.'); return; }
  SorakSound.bell();
  SorakClassroom.openTeacherCertificate(m);
}

function addStudentFromAkun() {
  const nameInp = document.getElementById('akunAddName');
  const teamSel = document.getElementById('akunAddTeam');
  if (!nameInp || !nameInp.value.trim()) { showToast('Isi nama murid dulu ya.'); return; }
  SorakSound.tap();
  SorakSquad.addStudent(nameInp.value.trim(), teamSel ? teamSel.value : 'red', null, 'cartoon');
  renderAkunView();
  showToast('Murid ditambahkan! Kamu bisa langsung upload foto & pilih temanya di kartu profil.');
}

async function uploadExistingStudentPhoto(id, input) {
  const file = input.files && input.files[0];
  if (!file) return;
  const student = SorakSquad.getSquad().find(s => s.id === id);
  const chosenFilter = (student && student.filter) || 'cartoon';
  try {
    const { filtered, raw } = await SorakSquad.processUploadedPhoto(file, chosenFilter);
    SorakSquad.updateStudentAvatar(id, filtered, chosenFilter, raw);
    SorakSound.bell();
    renderAkunView();
    showToast(`Foto terpasang! Coba ganti tema Kartun / Komik / Asli kapan saja.`);
  } catch { showToast('Format gambar tidak didukung.'); }
}

function clearStudentPhotoAkun(id) {
  SorakSound.tap();
  SorakSquad.clearStudentAvatar(id);
  renderAkunView();
  showToast('Foto dihapus — kembali ke Avatar Kartun.');
}

async function changeStudentFilterAkun(id, newFilter) {
  SorakSound.tap();
  await SorakSquad.setStudentFilter(id, newFilter);
  renderAkunView();
  const lbl = newFilter === 'komik' ? 'Komik' : newFilter === 'original' ? 'Asli' : 'Kartun';
  showToast(`Tema foto murid diubah ke ${lbl}!`);
}

function toggleStudentTeamAkun(id) { SorakSound.tap(); SorakSquad.cycleStudentTeam(id); renderAkunView(); }
function changeStudentTeamAkun(id, newTeam) { SorakSound.tap(); SorakSquad.setStudentTeam(id, newTeam); renderAkunView(); }
function setTeamCountFromAkun(cnt) {
  SorakSound.tap();
  SorakSquad.setTeamCount(cnt);
  renderAkunView();
  showToast(`Mode ${cnt} Tim aktif (${cnt === 3 ? 'Merah · Biru · Abu-Abu' : 'Merah · Biru'})!`);
}
function setCaptainAkun(id) { SorakSound.bell(); SorakSquad.setCaptain(id); renderAkunView(); showToast('Kapten tim diperbarui!'); }
function removeStudentAkun(id) {
  SorakSound.tap();
  if (!SorakSquad.removeStudent(id)) { showToast('Minimal 2 murid di skuad.'); return; }
  renderAkunView();
}
function randomizeSquadFromAkun() { SorakSound.tap(); SorakSquad.randomizeTeams(); renderAkunView(); showToast(`Skuad diacak merata ke ${SorakSquad.getTeamCount()} tim!`); }

function resetDemoToFree() {
  SorakBilling.resetToFree();
  updateHeaderStatus();
  renderAkunView();
  showToast('Kembali ke Mode Standar.');
}

/* ==================== QUIET-LUXURY PRICING + SEAMLESS QRIS ==================== */
function openJoinRoomModal() {
  SorakSound.tap();
  const m = document.getElementById('joinRoomModal');
  if (!m) return;
  m.classList.remove('hidden');
  m.classList.add('flex');
  const inp = document.getElementById('quickJoinCodeInput');
  if (inp) { inp.value = ''; setTimeout(() => inp.focus(), 40); }
}

function closeJoinRoomModal() {
  const m = document.getElementById('joinRoomModal');
  if (!m) return;
  m.classList.add('hidden');
  m.classList.remove('flex');
}

function submitJoinRoomCode(ev) {
  if (ev) ev.preventDefault();
  const inp = document.getElementById('quickJoinCodeInput');
  const clean = String(inp?.value || '').replace(/\D/g, '').slice(0, 8);
  if (clean.length < 4) {
    showToast('Masukkan 6 digit kode room dari layar guru ya.');
    if (inp) inp.focus();
    return;
  }
  SorakSound.tap();
  closeJoinRoomModal();
  window.location.href = `${window.location.pathname}?join=${encodeURIComponent(clean)}`;
}

function setPaywallShellSize(compact = false) {
  const shell = document.getElementById('paywallShell');
  if (!shell) return;
  shell.classList.toggle('max-w-lg', compact);
  shell.classList.toggle('max-w-[960px]', !compact);
}

function openPaywallSheet(trigger = 'general') {
  SorakSound.tap();
  const sheet = document.getElementById('paywallModal');
  setPaywallShellSize(false);
  document.getElementById('paywallStepOffer').classList.remove('hidden');
  document.getElementById('paywallStepQRIS').classList.add('hidden');
  document.getElementById('paywallStepSuccess').classList.add('hidden');
  const acc = SorakBilling.getAccount();
  if (acc.isPro && acc.planId === 'semester') SorakApp.selectedPlan = 'school';
  else if (acc.isPro && acc.planId === 'monthly') SorakApp.selectedPlan = 'semester';
  selectPlanCard(SorakApp.selectedPlan);
  sheet.classList.remove('hidden');
  sheet.classList.add('flex');
  if (typeof SorakAnalytics !== 'undefined') {
    const plan = SorakBilling.PLANS[SorakApp.selectedPlan] || SorakBilling.PLANS.semester;
    SorakAnalytics.trackInitiateCheckout({
      planId: plan.id,
      planName: plan.name,
      value: plan.price,
      trigger: typeof trigger === 'string' ? trigger : 'general'
    });
  }
}

function closePaywallSheet() {
  const sheet = document.getElementById('paywallModal');
  sheet.classList.add('hidden');
  sheet.classList.remove('flex');
}

function selectPlanCard(planId) {
  SorakApp.selectedPlan = planId;
  document.querySelectorAll('.plan-option').forEach(el => {
    const active = el.dataset.plan === planId;
    el.classList.toggle('pricing-col-featured', active);
    el.classList.toggle('border-slate-900', active);
    el.classList.toggle('border-[1.5px]', active);
    el.classList.toggle('border-[#E5E7EB]', !active);
    el.classList.toggle('bg-[#FAF9F6]', active);
    el.classList.toggle('bg-white', !active);
  });
}

function choosePlanAndCheckout(planId) {
  selectPlanCard(planId);
  goToQrisCheckout();
}

function goToQrisCheckout() {
  SorakSound.tap();
  const plan = SorakBilling.PLANS[SorakApp.selectedPlan];
  const acc = SorakBilling.getAccount();
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
  setVal('checkoutTeacherName', acc.teacherName);
  setVal('checkoutSchoolName', acc.schoolName);
  setVal('checkoutWhatsapp', acc.whatsapp);
  setVal('checkoutEmail', acc.email);
  document.getElementById('qrisPlanLabel').textContent = plan.name;
  document.getElementById('qrisAmountLabel').textContent = plan.priceFmt;
  const liveReady = SorakBilling.isLivePaymentReady && SorakBilling.isLivePaymentReady();
  const kycPending = Boolean(liveReady && SorakBilling.isMayarKycPending && SorakBilling.isMayarKycPending());
  const liveWrap = document.getElementById('mayarLiveControls');
  const liveSummary = document.getElementById('liveMayarSummaryBox');
  const kycSummary = document.getElementById('kycPendingSummaryBox');
  const kycWrap = document.getElementById('kycPendingControls');
  const placeholderQr = document.getElementById('placeholderQrBox');
  const simBtn = document.getElementById('simQrisBtn');
  const liveLink = document.getElementById('liveMayarLink');
  const hintEl = document.getElementById('mayarVerifyHint');
  if (hintEl) hintEl.textContent = '';
  if (kycSummary) kycSummary.classList.toggle('hidden', !kycPending);
  if (kycWrap) kycWrap.classList.toggle('hidden', !kycPending);
  if (liveWrap) liveWrap.classList.toggle('hidden', !liveReady || kycPending);
  if (liveSummary) liveSummary.classList.toggle('hidden', !liveReady || kycPending);
  if (placeholderQr) placeholderQr.classList.toggle('hidden', liveReady);
  if (simBtn) simBtn.classList.toggle('hidden', liveReady);
  const liveBtn = document.getElementById('liveMayarBtn');
  if (liveBtn) {
    liveBtn.href = SorakBilling.getCheckoutUrl ? SorakBilling.getCheckoutUrl(plan.id, acc) : plan.mayarUrl;
  }
  const earlyBtn = document.getElementById('earlyAccessMailBtn');
  if (earlyBtn) {
    earlyBtn.href = buildEarlyAccessMailto(plan, acc);
  }
  const waFeedback = document.getElementById('earlyAccessLeadFeedback');
  if (waFeedback) {
    waFeedback.classList.add('hidden');
    waFeedback.innerHTML = '';
  }
  const waBtn = document.getElementById('earlyAccessWhatsappBtn');
  if (waBtn) {
    const waSupport = SorakBilling.getWhatsappSupport ? SorakBilling.getWhatsappSupport() : '';
    waBtn.disabled = false;
    waBtn.textContent = waSupport
      ? 'Aktivasi Pro via WhatsApp (Respon Cepat) ↗'
      : 'Aktivasi Pro via WhatsApp (Kirim Nomor WA Saya) →';
  }
  if (liveLink) {
    liveLink.href = SorakBilling.getCheckoutUrl ? SorakBilling.getCheckoutUrl(plan.id, acc) : plan.mayarUrl;
    liveLink.classList.toggle('hidden', liveReady);
  }
  setPaywallShellSize(true);
  document.getElementById('paywallStepOffer').classList.add('hidden');
  document.getElementById('paywallStepQRIS').classList.remove('hidden');
}

function toggleRestoreLicenseBox() {
  SorakSound.tap();
  const box = document.getElementById('restoreLicenseBox');
  if (!box) return;
  box.classList.toggle('hidden');
  const inp = document.getElementById('restoreLicenseInput');
  if (!box.classList.contains('hidden') && inp) inp.focus();
}

async function submitRestoreLicense() {
  const inp = document.getElementById('restoreLicenseInput');
  const btn = document.getElementById('restoreLicenseBtn');
  const msg = document.getElementById('restoreLicenseMsg');
  const raw = (inp?.value || '').trim();
  if (!raw) {
    if (msg) msg.textContent = 'Masukkan email, nomor WhatsApp, atau kode SRK-XXXX-XXXX yang dipakai saat bayar.';
    return;
  }
  SorakSound.tap();
  if (btn) { btn.disabled = true; btn.textContent = 'Mengecek...'; }
  const payload = raw.toUpperCase().startsWith('SRK-')
    ? { code: raw }
    : raw.includes('@') ? { email: raw } : { whatsapp: raw };
  const res = await SorakBilling.verifyRemoteLicense(payload);
  if (btn) { btn.disabled = false; btn.textContent = 'Aktifkan'; }
  if (res.ok && res.acc) {
    SorakSound.win();
    SorakClassroom.confettiBurst();
    if (typeof SorakAnalytics !== 'undefined') SorakAnalytics.trackPurchaseOnce(res.acc);
    updateHeaderStatus();
    if (msg) msg.textContent = '';
    const receipt = document.getElementById('successReceiptInfo');
    if (receipt) receipt.textContent = `${res.acc.planName} terverifikasi resmi (${res.acc.invoiceNo}${res.acc.licenseCode ? ' · Kode: ' + res.acc.licenseCode : ''})`;
    setPaywallShellSize(true);
    document.getElementById('paywallStepOffer').classList.add('hidden');
    document.getElementById('paywallStepQRIS').classList.add('hidden');
    document.getElementById('paywallStepSuccess').classList.remove('hidden');
  } else {
    if (msg) msg.textContent = res.message || 'Lisensi aktif belum ditemukan untuk data tersebut.';
  }
}

function buildEarlyAccessMailto(plan, info = {}) {
  const subj = `Akses Awal SorakIN. ${plan?.name || 'Pro'} (Uji Coba 14 Hari)`;
  const body = [
    'Halo Tim SorakIN.,',
    '',
    `Saya ingin mengajukan Akses Awal Pro (Gratis 14 Hari) untuk paket ${plan?.name || 'SorakIN Pro'}:`,
    `- Nama Guru: ${info.teacherName || '-'}`,
    `- Sekolah: ${info.schoolName || '-'}`,
    `- Email: ${info.email || '-'}`,
    `- WhatsApp: ${info.whatsapp || '-'}`,
    '',
    'Terima kasih.'
  ].join('\n');
  return `mailto:fariedprtm@gmail.com?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
}

function readCheckoutFormInfo() {
  return {
    teacherName: (document.getElementById('checkoutTeacherName')?.value || '').trim(),
    schoolName: (document.getElementById('checkoutSchoolName')?.value || '').trim(),
    whatsapp: (document.getElementById('checkoutWhatsapp')?.value || '').trim(),
    email: (document.getElementById('checkoutEmail')?.value || '').trim()
  };
}

function buildEarlyAccessWhatsappUrl(plan, info = {}, supportIntl = '') {
  const cleanNum = String(supportIntl || '').replace(/\D/g, '');
  const attr = typeof SorakAnalytics !== 'undefined' ? SorakAnalytics.getAttribution() : {};
  const lines = [
    'Halo Tim SorakIN., saya ingin Aktivasi Pro via WhatsApp (sementara verifikasi QRIS Mayar.id diproses):',
    '',
    `- Paket: ${plan?.name || 'SorakIN Pro'} (${plan?.priceFmt || ''})`,
    `- Nama Guru: ${info.teacherName || '-'}`,
    `- Sekolah: ${info.schoolName || '-'}`,
    `- Email Aktif: ${info.email || '-'}`,
    `- WhatsApp: ${info.whatsapp || '-'}`
  ];
  if (attr.utm_source && attr.utm_source !== 'direct') {
    lines.push(`- Sumber: ${attr.utm_source}${attr.utm_campaign ? ' / ' + attr.utm_campaign : ''}`);
  }
  lines.push('', 'Mohon dibantu aktivasi Pro / Akses Awal 14 Hari ya. Terima kasih!');
  return `https://wa.me/${cleanNum}?text=${encodeURIComponent(lines.join('\n'))}`;
}

async function sendEarlyAccessLead(plan, info, channel) {
  if (typeof window === 'undefined' || !window.fetch || window.location?.protocol === 'file:') {
    return { ok: true, leadId: 'LOCAL', persisted: false };
  }
  try {
    const utm = typeof SorakAnalytics !== 'undefined' ? SorakAnalytics.getAttribution() : {};
    const res = await window.fetch('/api/early-access', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        planId: plan?.id || 'semester',
        teacherName: info.teacherName,
        schoolName: info.schoolName,
        email: info.email,
        whatsapp: info.whatsapp,
        channel,
        utm
      })
    });
    return await res.json();
  } catch {
    return { ok: false, error: 'Jaringan sedang sibuk.' };
  }
}

async function handleEarlyAccessWhatsappClick(btnEl) {
  SorakSound.tap();
  const plan = SorakBilling.PLANS[SorakApp.selectedPlan] || SorakBilling.PLANS.semester;
  const info = readCheckoutFormInfo();
  const feedback = document.getElementById('earlyAccessLeadFeedback');
  const waSupport = SorakBilling.getWhatsappSupport ? SorakBilling.getWhatsappSupport() : '';

  if (info.whatsapp && !SorakBilling.isValidWA(info.whatsapp)) {
    const waInp = document.getElementById('checkoutWhatsapp');
    if (waInp) waInp.focus();
    showToast('Format nomor WhatsApp kurang pas — contoh: 0812-3456-7890');
    return;
  }
  if (!waSupport && !info.whatsapp && !info.email) {
    const waInp = document.getElementById('checkoutWhatsapp');
    if (waInp) waInp.focus();
    showToast('Isi nomor WhatsApp Anda di kolom atas dulu agar tim kami bisa langsung menghubungi!');
    return;
  }

  SorakBilling.updateProfile(info);
  if (typeof SorakAnalytics !== 'undefined') {
    SorakAnalytics.trackLead({
      channel: waSupport ? 'whatsapp_direct' : 'whatsapp_callback',
      planId: plan.id,
      planName: plan.name,
      value: plan.price
    });
  }

  if (waSupport) {
    if (info.whatsapp || info.email) sendEarlyAccessLead(plan, info, 'whatsapp_direct');
    const url = buildEarlyAccessWhatsappUrl(plan, info, waSupport);
    window.open(url, '_blank', 'noopener,noreferrer');
    if (feedback) {
      feedback.classList.remove('hidden');
      feedback.innerHTML = 'WhatsApp resmi SorakIN. terbuka di tab baru. Kirim pesan yang sudah terisi otomatis agar akses Pro Anda langsung kami aktifkan.';
    }
    return;
  }

  if (btnEl) {
    btnEl.disabled = true;
    btnEl.textContent = 'Mengirim permintaan aktivasi...';
  }
  const res = await sendEarlyAccessLead(plan, info, 'whatsapp_callback');
  if (btnEl) {
    btnEl.disabled = false;
    btnEl.textContent = 'Permintaan Terkirim ✓ (Kirim Ulang)';
  }
  if (feedback) {
    feedback.classList.remove('hidden');
    if (res && res.ok) {
      const targetContact = info.whatsapp || info.email;
      feedback.innerHTML = `Permintaan tercatat (<b>${res.leadId || 'Tersimpan'}</b>)! Tim SorakIN. akan menghubungi <b>${targetContact}</b> untuk aktivasi Pro / Akses Awal 14 Hari. Ingin langsung terhubung sekarang? Klik <b>Chat Messenger ↗</b> di bawah.`;
      showToast('Permintaan aktivasi via WhatsApp berhasil dicatat ✓');
    } else {
      feedback.innerHTML = `${res?.error || 'Koneksi sibuk.'} Bapak/Ibu bisa langsung klik <b>Chat Messenger ↗</b> atau <b>Kirim via Email ↗</b> di bawah.`;
    }
  }
}

function handleEarlyAccessChannelClick(channel) {
  SorakSound.tap();
  const plan = SorakBilling.PLANS[SorakApp.selectedPlan] || SorakBilling.PLANS.semester;
  const info = readCheckoutFormInfo();
  SorakBilling.updateProfile(info);
  if (info.whatsapp || info.email) sendEarlyAccessLead(plan, info, channel);
  if (typeof SorakAnalytics !== 'undefined') {
    SorakAnalytics.trackLead({ channel, planId: plan.id, planName: plan.name, value: plan.price });
  }
  return true;
}

function handleEarlyAccessClick(anchorEl) {
  SorakSound.tap();
  const plan = SorakBilling.PLANS[SorakApp.selectedPlan] || SorakBilling.PLANS.semester;
  const info = readCheckoutFormInfo();
  SorakBilling.updateProfile(info);
  if (info.whatsapp || info.email) sendEarlyAccessLead(plan, info, 'email');
  if (typeof SorakAnalytics !== 'undefined') {
    SorakAnalytics.trackLead({ channel: 'email', planId: plan.id, planName: plan.name, value: plan.price });
  }
  if (anchorEl && anchorEl.setAttribute) {
    anchorEl.setAttribute('href', buildEarlyAccessMailto(plan, info));
  }
  return true;
}

function handleLiveMayarClick(anchorEl) {
  SorakSound.tap();
  const tName = (document.getElementById('checkoutTeacherName')?.value || '').trim();
  const sName = (document.getElementById('checkoutSchoolName')?.value || '').trim();
  const wa = (document.getElementById('checkoutWhatsapp')?.value || '').trim();
  const em = (document.getElementById('checkoutEmail')?.value || '').trim();
  SorakBilling.updateProfile({ teacherName: tName, schoolName: sName, whatsapp: wa, email: em });
  const url = SorakBilling.getCheckoutUrl(SorakApp.selectedPlan, { teacherName: tName, whatsapp: wa, email: em });
  if (anchorEl && anchorEl.setAttribute) anchorEl.setAttribute('href', url);
  const hint = document.getElementById('mayarVerifyHint');
  if (hint) {
    hint.textContent = (!em && !wa)
      ? 'Kasir Mayar.id terbuka — setelah bayar, masukkan Email/WA yang dipakai bayar lalu klik tombol hijau di atas.'
      : 'Kasir Mayar.id terbuka di tab baru — setelah scan QRIS selesai, klik tombol hijau di atas (atau tunggu redirect otomatis).';
  }
  return true; // Always allow native <a> navigation — zero popup blocker failures!
}

function openLiveMayarCheckout() {
  const anchor = document.getElementById('liveMayarBtn');
  handleLiveMayarClick(anchor);
  const url = (anchor && anchor.href) || SorakBilling.getCheckoutUrl(SorakApp.selectedPlan);
  window.open(url, '_blank', 'noopener');
}

async function verifyMayarPaymentNow() {
  const btn = document.getElementById('verifyMayarBtn');
  const hint = document.getElementById('mayarVerifyHint');
  const tName = (document.getElementById('checkoutTeacherName')?.value || '').trim();
  const sName = (document.getElementById('checkoutSchoolName')?.value || '').trim();
  const wa = (document.getElementById('checkoutWhatsapp')?.value || '').trim();
  const em = (document.getElementById('checkoutEmail')?.value || '').trim();
  if (!em && !wa) {
    if (hint) hint.textContent = 'Isi Email atau nomor WhatsApp yang sama dengan saat pembayaran di Mayar.id.';
    return;
  }
  SorakSound.tap();
  if (btn) { btn.disabled = true; btn.textContent = 'Memeriksa konfirmasi Mayar.id...'; }
  const res = await SorakBilling.verifyRemoteLicense({ email: em, whatsapp: wa }, { teacherName: tName, schoolName: sName, email: em, whatsapp: wa });
  if (btn) { btn.disabled = false; btn.textContent = 'Saya Sudah Scan QRIS → Aktifkan Pro Otomatis ✓'; }
  if (res.ok && res.acc) {
    SorakSound.win();
    SorakClassroom.confettiBurst();
    if (typeof SorakAnalytics !== 'undefined') SorakAnalytics.trackPurchaseOnce(res.acc);
    updateHeaderStatus();
    document.getElementById('successReceiptInfo').textContent = `${res.acc.planName} aktif otomatis untuk ${res.acc.teacherName} (${res.acc.schoolName}) · Kuitansi: ${res.acc.invoiceNo}${res.acc.licenseCode ? ' · Kode: ' + res.acc.licenseCode : ''}`;
    document.getElementById('paywallStepQRIS').classList.add('hidden');
    document.getElementById('paywallStepSuccess').classList.remove('hidden');
  } else if (hint) {
    hint.textContent = res.message || 'Pembayaran belum masuk — tunggu 5–10 detik setelah scan QRIS lalu klik cek lagi.';
  }
}

function backToPlanOffer() {
  setPaywallShellSize(false);
  document.getElementById('paywallStepQRIS').classList.add('hidden');
  document.getElementById('paywallStepOffer').classList.remove('hidden');
}

function simulateQrisPaid() {
  const btn = document.getElementById('simQrisBtn');
  btn.disabled = true;
  btn.textContent = 'Memverifikasi pembayaran QRIS...';
  const tName = document.getElementById('checkoutTeacherName').value;
  const sName = document.getElementById('checkoutSchoolName').value;
  const wa = document.getElementById('checkoutWhatsapp')?.value || '';
  const em = document.getElementById('checkoutEmail')?.value || '';

  setTimeout(() => {
    const acc = SorakBilling.activatePlan(SorakApp.selectedPlan, tName, sName, wa, em);
    btn.disabled = false;
    btn.textContent = 'Konfirmasi Pembayaran QRIS';
    SorakSound.win();
    SorakClassroom.confettiBurst();
    updateHeaderStatus();
    document.getElementById('successReceiptInfo').textContent = `${acc.planName} aktif otomatis untuk ${acc.teacherName} (${acc.schoolName}) · Kuitansi: ${acc.invoiceNo}`;
    document.getElementById('paywallStepQRIS').classList.add('hidden');
    document.getElementById('paywallStepSuccess').classList.remove('hidden');
  }, 800);
}

function finishCheckoutAndContinue() {
  closePaywallSheet();
  if (SorakApp.tab === 'buat') renderBuatView();
  else if (SorakApp.tab === 'kelas') renderKelasView();
  else if (SorakApp.tab === 'arsip') renderArsipView();
  else if (SorakApp.tab === 'akun') renderAkunView();
  showToast('SorakIN Pro aktif! Semua soal HOTS, editor paket, CSV, & PDF terbuka penuh.');
}

function finishCheckoutAndOpenKuitansi() {
  closePaywallSheet();
  if (SorakApp.tab === 'buat') renderBuatView();
  else if (SorakApp.tab === 'kelas') renderKelasView();
  else if (SorakApp.tab === 'arsip') renderArsipView();
  else if (SorakApp.tab === 'akun') renderAkunView();
  SorakClassroom.openKuitansiSPJ();
}

window.addEventListener('DOMContentLoaded', async () => {
  initTheme();
  // Real Standalone Student HP Mode when opened via ?join=SRK-XXX!
  const params = new URLSearchParams(window.location.search);
  const joinCode = params.get('join');
  const joinMode = params.get('mode');
  if (joinCode) {
    await ensureStarterPack();
    const cleanJoin = String(joinCode).replace(/[^0-9A-Za-z-]/g, '');
    document.getElementById('topBar').classList.add('hidden');
    document.getElementById('mainWrap').classList.add('hidden');
    document.getElementById('mobileBottomBar').classList.add('hidden');
    const standalone = document.getElementById('standaloneStudentWrap');
    standalone.classList.remove('hidden');

    // First fetch live teacher room across the internet via Cloudflare Durable Objects!
    let remoteRoom = null;
    if (SorakClassroom.fetchRemoteRoom) {
      const stageEl = document.getElementById('standaloneStudentStage');
      if (stageEl) {
        stageEl.innerHTML = `<div class="module-card max-w-md mx-auto p-6 text-center"><div class="text-xs font-extrabold text-[#1D4ED8] mb-1">Menghubungkan ke Room ${cleanJoin}...</div><div class="text-xs text-slate-500">Mengambil paket soal langsung dari layar guru...</div></div>`;
      }
      remoteRoom = await SorakClassroom.fetchRemoteRoom(cleanJoin);
    }

    const storedRoom = SorakClassroom.loadLiveRoomFromStorage();
    const matchedLocal = (storedRoom && String(storedRoom.code || '').replace(/\s+/g, '') === cleanJoin) ? storedRoom : null;
    const isOnlineCloud = window.location.protocol === 'https:';
    if (!remoteRoom && !matchedLocal && isOnlineCloud) {
      const stageEl = document.getElementById('standaloneStudentStage');
      if (stageEl) {
        stageEl.innerHTML = `
          <div class="module-card max-w-md mx-auto p-6 text-center space-y-4 anim-in">
            <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF1F2] border border-[#FECDD3] text-[#D62828] text-[11px] font-extrabold">
              Room ${cleanJoin} Belum Aktif
            </div>
            <h2 class="font-display text-xl font-extrabold text-slate-900">Kode Room Tidak Ditemukan</h2>
            <p class="text-xs text-slate-500 leading-relaxed">Pastikan Guru sudah membuka <b>Mode HP Murid</b> di proyektor, lalu cek ulang 6 digit kodenya di bawah.</p>
            <form onsubmit="event.preventDefault(); const c=String(document.getElementById('retryJoinCodeInp').value||'').replace(/\\D/g,''); if(c.length>=4) window.location.href='?join='+encodeURIComponent(c);" class="space-y-2.5">
              <input id="retryJoinCodeInp" type="text" inputmode="numeric" value="${cleanJoin}" class="w-full rounded-xl border border-[#DFDCD3] bg-[#FFFDF9] px-4 py-2.5 font-display text-xl font-extrabold tracking-[0.2em] text-center outline-none focus:border-[#1D4ED8]" />
              <div class="flex gap-2">
                <a href="./" class="flex-1 py-2.5 rounded-xl border border-[#DFDCD3] bg-white text-slate-700 text-xs font-extrabold no-underline">Beranda</a>
                <button type="submit" class="btn-tactile flex-1 py-2.5 rounded-xl bg-[#131722] text-white text-xs font-extrabold cursor-pointer">Coba Lagi →</button>
              </div>
            </form>
          </div>`;
      }
      return;
    }
    const room = remoteRoom
      || matchedLocal
      || storedRoom
      || {
        code: cleanJoin,
        hpMode: joinMode || 'classic',
        topik: SorakApp.activePack.topik,
        jenjang: SorakApp.activePack.jenjang,
        mapel: SorakApp.activePack.mapel,
        shuffle: true,
        isPro: SorakBilling.isPro(),
        questions: SorakApp.activePack.questions.slice(0, 10)
      };
    if (joinMode) room.hpMode = joinMode;
    SorakClassroom.enterStudentSim(room);
    return;
  }

  populateCountDropdown();
  await ensureStarterPack();
  updateHeaderStatus();
  updateAIBadge();
  // Sync live Mayar.id billing config & handle automatic post-payment return (?activate=SRK-... or ?payment=success)
  SorakBilling.fetchBillingConfig().then(async () => {
    const actCode = params.get('activate') || params.get('code');
    const payStatus = params.get('payment') || params.get('status');
    const retEmail = params.get('email') || SorakBilling.getAccount().email;
    const retWa = params.get('mobile') || params.get('wa') || SorakBilling.getAccount().whatsapp;
    if (actCode || (payStatus && /success|paid|lunas/i.test(payStatus) && (retEmail || retWa))) {
      const vr = await SorakBilling.verifyRemoteLicense({ code: actCode || '', email: retEmail || '', whatsapp: retWa || '' });
      if (vr.ok && vr.acc) {
        if (typeof SorakAnalytics !== 'undefined') SorakAnalytics.trackPurchaseOnce(vr.acc);
        updateHeaderStatus();
        if (SorakApp.tab === 'buat') renderBuatView();
        else if (SorakApp.tab === 'akun') renderAkunView();
        SorakSound.win();
        SorakClassroom.confettiBurst();
        showToast(`${vr.acc.planName} resmi aktif otomatis ✓`);
        if (window.history && window.history.replaceState) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      }
    }
  });
  // Keep initial default form clean & empty so user enters their own topic first!
  selectJenjangChip('SD (Kelas 1–6)', true);
  SorakApp.selectedCount = 30;
  const countEl = document.getElementById('inputCount');
  if (countEl) countEl.value = '30';
  const topikEl = document.getElementById('inputTopik');
  if (topikEl) topikEl.value = '';
  updateGenerateBtnText();
  renderBuatView();
  SorakHeroAnim.mount('heroClassroomCanvas');
  if (typeof SorakStoryArt !== 'undefined') SorakStoryArt.start();
  if (typeof SorakMotion !== 'undefined') {
    SorakMotion.initGlobalClickBurst();
    setTimeout(() => {
      SorakMotion.syncNavPill(SorakApp.tab);
      SorakMotion.bindTiltCards(document.getElementById('view-buat'));
      SorakMotion.bindSpotlightCards(document);
      if (SorakMotion.bindMagneticButtons) SorakMotion.bindMagneticButtons(document);
      SorakMotion.observeScrollReveals(document);
    }, 60);
    window.addEventListener('resize', () => SorakMotion.syncNavPill(SorakApp.tab));
  }
  document.getElementById('generatorForm').addEventListener('submit', handleGenerateNow);
  // Hidden founder shortcut (Ctrl+Shift+A) + Global Escape Key Handler (Closes any modal / exits fullscreen cleanly!)
  window.addEventListener('keydown', (ev) => {
    if (ev.ctrlKey && ev.shiftKey && (ev.key === 'A' || ev.key === 'a')) openAIConfigModal();
    if (ev.key === 'Escape') {
      closePaywallSheet();
      closeJoinRoomModal();
      closeProfileModal();
      closeSubscriptionModal();
      closeAIConfigModal();
      closePackEditor();
      if (typeof SorakClassroom !== 'undefined') SorakClassroom.closePrint();
      if (typeof SorakSquad !== 'undefined' && SorakSquad.closeMatchLineup) SorakSquad.closeMatchLineup();
      if (SorakApp.castMode) toggleCastMode();
    }
  });
});
