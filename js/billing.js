/* SorakIN. — Rp 14.999 Behavioral Pricing, Teacher Profile & CRM Retention Database Engine
 * Free Tier (Generous / Viral): Roda Murid 100% Gratis, semua mode terbuka s/d 10 soal, 2 arsip, badge SorakIN.
 * Pro Tier (Rp 14.999/bln): Full 5–30 soal, Link HP Murid sekelas (50 siswa) + Rekap Excel/CSV, PDF + Kunci, Bebas Watermark, Kuitansi SPJ.
 * CRM Retention Ready: Structured teacher profile (Photo, Name, School, City, WhatsApp, Email, Jenjang, Opt-Ins) persisted to sorakin_crm_leads_v1.
 */
window.SorakBilling = (() => {
  const ACCOUNT_KEY = 'sorakin_account_v4';
  const CRM_KEY = 'sorakin_crm_leads_v1';
  const FREE_MAX_QUESTIONS = 10;
  const PRO_MAX_QUESTIONS = 45;
  const FREE_MAX_PACKS = 2;

  const PLANS = {
    monthly: {
      id: 'monthly',
      name: 'SorakIN Silver · Personal',
      price: 14999,
      priceFmt: 'Rp 14.999',
      anchorFmt: 'Rp 39.000',
      savePct: 62,
      period: '/ bulan',
      dailyNote: 'Fleksibel, ditagih per 30 hari · Batalkan kapan saja',
      days: 30,
      mayarUrl: 'https://sorakin.myr.id/pl/sorakin-silver-personal/'
    },
    semester: {
      id: 'semester',
      name: 'SorakIN Gold · 1 Semester',
      price: 59999,
      priceFmt: 'Rp 59.999',
      anchorFmt: 'Rp 199.000',
      savePct: 70,
      period: '/ 6 bulan',
      dailyNote: 'Setara Rp 9.999/bulan untuk 1 semester penuh',
      days: 180,
      mayarUrl: 'https://sorakin.myr.id/pl/sorakin-gold-1-semester/'
    },
    school: {
      id: 'school',
      name: 'SorakIN Diamond · 1 Ruang Guru (30 Akun)',
      price: 199999,
      priceFmt: 'Rp 199.999',
      anchorFmt: 'Rp 750.000',
      savePct: 73,
      period: '/ 6 bulan',
      dailyNote: 'Untuk 30 akun guru + Kuitansi SPJ Sekolah resmi',
      days: 180,
      mayarUrl: 'https://sorakin.myr.id/pl/sorakin-diamond-ruang-guru/'
    }
  };

  function defaultAccount() {
    const nowIso = new Date().toISOString();
    return {
      teacherId: 'GR-' + Math.floor(100000 + Math.random() * 900000),
      isPro: false,
      planId: 'free',
      planName: 'Gratis (Semua Mode s/d 10 Soal)',
      teacherName: 'Ibu Sari Wulandari',
      schoolName: 'SDN Jatirahayu 01',
      email: '',
      whatsapp: '',
      city: '',
      jenjangUtama: 'SD (Kelas 1–6)',
      mapelUtama: 'IPAS',
      avatar: null,
      optInWA: true,
      optInEmail: true,
      activatedAt: null,
      expiresAt: null,
      invoiceNo: null,
      pricePaid: 0,
      autoRenew: true,
      cancelledAt: null,
      cancelReason: '',
      certNo: null,
      licenseCode: null,
      licenseSignature: null,
      verifiedProvider: null,
      trial7Claimed: false,
      bonus14Claimed: false,
      goldVfxEnabled: true,
      createdAt: nowIso,
      lastActiveAt: nowIso,
      stats: { packsCreated: 0, questionsGenerated: 0, liveSessions: 0, modesPlayed: [] }
    };
  }

  function getAccount() {
    try {
      const raw = localStorage.getItem(ACCOUNT_KEY);
      if (!raw) return defaultAccount();
      const parsed = JSON.parse(raw);
      return {
        ...defaultAccount(),
        ...parsed,
        stats: { ...defaultAccount().stats, ...(parsed.stats || {}) }
      };
    } catch { return defaultAccount(); }
  }

  function normalizeWhatsApp(raw) {
    const str = String(raw || '').trim();
    if (!str) return '';
    const digits = str.replace(/[^\d+]/g, '');
    if (digits.startsWith('+62')) return '0' + digits.slice(3);
    if (digits.startsWith('62') && digits.length >= 11) return '0' + digits.slice(2);
    return digits;
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
  }

  function isValidWA(wa) {
    const digits = String(wa || '').replace(/\D/g, '');
    return digits.length >= 9 && digits.length <= 15;
  }

  function getDaysRemaining(acc) {
    if (!acc || !acc.isPro || !acc.expiresAt) return 0;
    const diff = new Date(acc.expiresAt).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / 86400000));
  }

  function getProfileCompleteness(accInput) {
    const acc = accInput || getAccount();
    const checks = [
      { key: 'avatar', label: 'Foto Profil', ok: Boolean(acc.avatar) },
      { key: 'teacherName', label: 'Nama Guru', ok: Boolean(acc.teacherName && acc.teacherName.trim().length >= 3) },
      { key: 'schoolName', label: 'Nama Sekolah', ok: Boolean(acc.schoolName && acc.schoolName.trim().length >= 3) },
      { key: 'whatsapp', label: 'Nomor WhatsApp', ok: isValidWA(acc.whatsapp) },
      { key: 'email', label: 'Alamat Email', ok: isValidEmail(acc.email) },
      { key: 'city', label: 'Kota / Kab.', ok: Boolean(acc.city && acc.city.trim().length >= 2) }
    ];
    const done = checks.filter(c => c.ok).length;
    const missing = checks.filter(c => !c.ok).map(c => c.label);
    return {
      done,
      total: checks.length,
      pct: Math.round((done / checks.length) * 100),
      missing,
      checks
    };
  }

  function syncCRMRecord(acc) {
    try {
      const daysLeft = getDaysRemaining(acc);
      const renewalStage = !acc.isPro
        ? (acc.cancelReason ? 'churned' : 'free_nurture')
        : daysLeft <= 0
          ? 'expired_winback'
          : acc.autoRenew === false
            ? 'cancel_scheduled'
            : daysLeft <= 7
              ? 'renewal_due_7d'
              : 'active_pro';
      const comp = getProfileCompleteness(acc);
      const tags = [
        (acc.jenjangUtama || 'SD').split(' ')[0],
        acc.isPro ? `Pro-${acc.planId}` : 'Standar',
        acc.city ? acc.city.trim() : null,
        acc.optInWA && isValidWA(acc.whatsapp) ? 'WA-Ready' : null,
        acc.optInEmail && isValidEmail(acc.email) ? 'Email-Ready' : null
      ].filter(Boolean);

      const record = {
        teacherId: acc.teacherId,
        teacherName: acc.teacherName,
        schoolName: acc.schoolName,
        city: acc.city || '',
        jenjangUtama: acc.jenjangUtama || 'SD (Kelas 1–6)',
        mapelUtama: acc.mapelUtama || 'IPAS',
        whatsapp: acc.whatsapp || '',
        whatsappIntl: isValidWA(acc.whatsapp) ? '62' + acc.whatsapp.replace(/\D/g, '').replace(/^0/, '') : '',
        email: acc.email || '',
        hasAvatar: Boolean(acc.avatar),
        profileCompleteness: comp.pct,
        isPro: Boolean(acc.isPro),
        planId: acc.planId,
        planName: acc.planName,
        invoiceNo: acc.invoiceNo || null,
        pricePaid: acc.pricePaid || 0,
        expiresAt: acc.expiresAt || null,
        daysRemaining: daysLeft,
        autoRenew: acc.autoRenew !== false,
        cancelledAt: acc.cancelledAt || null,
        cancelReason: acc.cancelReason || '',
        renewalStage,
        optInWA: Boolean(acc.optInWA),
        optInEmail: Boolean(acc.optInEmail),
        stats: acc.stats || { packsCreated: 0, questionsGenerated: 0, liveSessions: 0 },
        tags,
        updatedAt: new Date().toISOString()
      };
      localStorage.setItem(CRM_KEY, JSON.stringify(record));
      return record;
    } catch { return null; }
  }

  function getCRMRecord() {
    try {
      const raw = localStorage.getItem(CRM_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return syncCRMRecord(getAccount());
  }

  function saveAccount(acc) {
    acc.lastActiveAt = new Date().toISOString();
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(acc));
    syncCRMRecord(acc);
  }

  function isPro() {
    const acc = getAccount();
    if (!acc.isPro) return false;
    if (acc.expiresAt && Date.now() > new Date(acc.expiresAt).getTime()) return false;
    return true;
  }

  function activatePlan(planId, teacherName, schoolName, whatsapp, email) {
    const plan = PLANS[planId] || PLANS.monthly;
    const now = new Date();
    const acc = getAccount();
    // If renewing while still active, stack remaining days ethically instead of wiping paid time!
    const baseTime = (acc.isPro && acc.expiresAt && new Date(acc.expiresAt).getTime() > now.getTime())
      ? new Date(acc.expiresAt).getTime()
      : now.getTime();
    const exp = new Date(baseTime + plan.days * 86400000);
    const inv = `SRKIN-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`;
    acc.isPro = true;
    acc.planId = plan.id;
    acc.planName = plan.name;
    acc.teacherName = (teacherName || '').trim() || acc.teacherName;
    acc.schoolName = (schoolName || '').trim() || acc.schoolName;
    if (whatsapp && whatsapp.trim()) acc.whatsapp = normalizeWhatsApp(whatsapp);
    if (email && email.trim()) acc.email = email.trim();
    acc.activatedAt = now.toISOString();
    acc.expiresAt = exp.toISOString();
    acc.invoiceNo = inv;
    acc.pricePaid = plan.price;
    acc.autoRenew = true;
    acc.cancelledAt = null;
    acc.cancelReason = '';
    saveAccount(acc);
    return acc;
  }

  /* ==================== LIVE MAYAR.ID BILLING RUNTIME & SERVER LICENSE VERIFICATION ==================== */
  const billingRuntime = {
    loaded: false,
    livePaymentReady: false,
    kycPending: false,
    webhookReady: false,
    whatsappSupport: '',
    metaPixelId: '',
    links: { monthly: '', semester: '', school: '' }
  };

  function isRealMayarLink(url) {
    return /^https:\/\/[a-z0-9.-]*(?:mayar\.(?:id|club|io)|myr\.id)\/.+/i.test(String(url || '').trim());
  }

  function isLivePaymentReady() {
    if (billingRuntime.livePaymentReady) return true;
    return Object.values(PLANS).some(p => isRealMayarLink(p.mayarUrl));
  }

  function isMayarKycPending() {
    return Boolean(billingRuntime.kycPending);
  }

  function getWhatsappSupport() {
    return billingRuntime.whatsappSupport || '';
  }

  function getMetaPixelId() {
    return billingRuntime.metaPixelId || '';
  }

  async function fetchBillingConfig() {
    try {
      if (typeof window === 'undefined' || !window.fetch || window.location?.protocol === 'file:') {
        return billingRuntime;
      }
      const res = await window.fetch('/api/billing/config', { cache: 'no-store' });
      if (!res.ok) return billingRuntime;
      const data = await res.json();
      billingRuntime.loaded = true;
      billingRuntime.webhookReady = Boolean(data.webhookReady);
      billingRuntime.kycPending = Boolean(data.kycPending);
      billingRuntime.whatsappSupport = String(data.whatsappSupport || '').replace(/\D/g, '');
      billingRuntime.metaPixelId = String(data.metaPixelId || '').replace(/\D/g, '');
      if (billingRuntime.metaPixelId && typeof window.SorakAnalytics !== 'undefined' && window.SorakAnalytics.initPixel) {
        window.SorakAnalytics.initPixel(billingRuntime.metaPixelId);
      }
      if (data.links) {
        if (isRealMayarLink(data.links.monthly)) {
          PLANS.monthly.mayarUrl = data.links.monthly;
          billingRuntime.links.monthly = data.links.monthly;
        }
        if (isRealMayarLink(data.links.semester)) {
          PLANS.semester.mayarUrl = data.links.semester;
          billingRuntime.links.semester = data.links.semester;
        }
        if (isRealMayarLink(data.links.school)) {
          PLANS.school.mayarUrl = data.links.school;
          billingRuntime.links.school = data.links.school;
        }
      }
      billingRuntime.livePaymentReady = Boolean(data.livePaymentReady) || isLivePaymentReady();
      return billingRuntime;
    } catch {
      return billingRuntime;
    }
  }

  function getCheckoutUrl(planId, prefill = {}) {
    const plan = PLANS[planId] || PLANS.semester;
    const base = billingRuntime.links[plan.id] || plan.mayarUrl || 'https://mayar.id';
    if (!isRealMayarLink(base)) return base;
    try {
      const u = new URL(base);
      if (prefill.email) u.searchParams.set('email', prefill.email.trim());
      if (prefill.teacherName) u.searchParams.set('name', prefill.teacherName.trim());
      if (prefill.whatsapp) u.searchParams.set('mobile', normalizeWhatsApp(prefill.whatsapp));
      return u.toString();
    } catch {
      return base;
    }
  }

  function applyVerifiedLicense(license, fallbackMeta = {}) {
    if (!license || !license.planId) return null;
    const plan = PLANS[license.planId] || PLANS.monthly;
    const acc = getAccount();
    acc.isPro = true;
    acc.planId = plan.id;
    acc.planName = license.planName || plan.name;
    if (license.teacherName || fallbackMeta.teacherName) acc.teacherName = (license.teacherName || fallbackMeta.teacherName).trim();
    if (license.schoolName || fallbackMeta.schoolName) acc.schoolName = (license.schoolName || fallbackMeta.schoolName).trim();
    if (license.email || fallbackMeta.email) acc.email = (license.email || fallbackMeta.email).trim();
    if (license.whatsapp || fallbackMeta.whatsapp) acc.whatsapp = normalizeWhatsApp(license.whatsapp || fallbackMeta.whatsapp);
    acc.activatedAt = license.activatedAt || new Date().toISOString();
    acc.expiresAt = license.expiresAt || new Date(Date.now() + plan.days * 86400000).toISOString();
    acc.invoiceNo = license.invoiceNo || acc.invoiceNo || `SRKIN-MYR-${Date.now().toString().slice(-6)}`;
    acc.pricePaid = Number(license.amountPaid) || plan.price;
    acc.licenseCode = license.code || acc.licenseCode || null;
    acc.licenseSignature = license.signature || null;
    acc.verifiedProvider = license.provider || 'mayar.id';
    acc.autoRenew = true;
    acc.cancelledAt = null;
    acc.cancelReason = '';
    saveAccount(acc);
    return acc;
  }

  async function verifyRemoteLicense({ email = '', whatsapp = '', code = '' } = {}, fallbackMeta = {}) {
    if (typeof window === 'undefined' || !window.fetch || window.location?.protocol === 'file:') {
      return { ok: false, reason: 'offline', message: 'Verifikasi otomatis aktif di versi online SorakIN.' };
    }
    try {
      const res = await window.fetch('/api/license/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: String(email || '').trim(),
          whatsapp: normalizeWhatsApp(whatsapp),
          code: String(code || '').trim().toUpperCase()
        })
      });
      const data = await res.json();
      if (data && data.active && data.license) {
        const acc = applyVerifiedLicense(data.license, fallbackMeta);
        return { ok: true, acc, license: data.license };
      }
      return {
        ok: false,
        status: data?.status || 'not_found',
        message: data?.message || data?.error || 'Pembayaran belum terdeteksi. Tunggu beberapa detik setelah scan QRIS lalu coba lagi.'
      };
    } catch {
      return { ok: false, reason: 'network', message: 'Koneksi ke server verifikasi sedang sibuk. Coba beberapa detik lagi.' };
    }
  }

  function getTierMeta(accInput) {
    const acc = accInput || getAccount();
    if (!acc.isPro) {
      return {
        tier: 'bronze',
        name: 'Bronze',
        badge: '● Standar · Bronze',
        subtitle: 'Akun Pengajar Standar',
        cardClass: 'tier-card-bronze',
        badgeClass: 'tier-badge-bronze',
        accentText: 'text-[#9A5B25]',
        isHighest: false,
        upgradeLabel: 'Upgrade Pro — Rp 14.999'
      };
    }
    if (acc.planId === 'school') {
      return {
        tier: 'diamond',
        name: 'Diamond',
        badge: '✦ Ruang Guru · Diamond',
        subtitle: 'Akun Ruang Guru Terverifikasi',
        cardClass: 'tier-card-diamond',
        badgeClass: 'tier-badge-diamond',
        accentText: 'text-[#4F46E5]',
        isHighest: true,
        upgradeLabel: null
      };
    }
    if (acc.planId === 'semester') {
      return {
        tier: 'gold',
        name: 'Gold',
        badge: '♛ Pro 1 Semester · Gold',
        subtitle: 'Akun Pro 1 Semester Terverifikasi',
        cardClass: 'tier-card-gold',
        badgeClass: 'tier-badge-gold',
        accentText: 'text-[#B45309]',
        isHighest: false,
        upgradeLabel: 'Upgrade ke 1 Ruang Guru (30 Akun · Diamond) →'
      };
    }
    return {
      tier: 'silver',
      name: 'Silver',
      badge: '◈ Pro Personal · Silver',
      subtitle: 'Akun Pro Personal Terverifikasi',
      cardClass: 'tier-card-silver',
      badgeClass: 'tier-badge-silver',
      accentText: 'text-[#334155]',
      isHighest: false,
      upgradeLabel: 'Bandingkan dengan Gold (1 Semester) atau Diamond (30 Guru) →'
    };
  }

  function cancelAutoRenew(reason = '') {
    const acc = getAccount();
    acc.autoRenew = false;
    acc.cancelledAt = new Date().toISOString();
    acc.cancelReason = (reason || '').trim();
    saveAccount(acc);
    return acc;
  }

  function reactivateAutoRenew() {
    const acc = getAccount();
    acc.autoRenew = true;
    acc.cancelledAt = null;
    acc.cancelReason = '';
    saveAccount(acc);
    return acc;
  }

  function cancelImmediately(reason = '') {
    const acc = getAccount();
    const fresh = defaultAccount();
    fresh.teacherId = acc.teacherId;
    fresh.teacherName = acc.teacherName;
    fresh.schoolName = acc.schoolName;
    fresh.email = acc.email;
    fresh.whatsapp = acc.whatsapp;
    fresh.city = acc.city;
    fresh.jenjangUtama = acc.jenjangUtama;
    fresh.mapelUtama = acc.mapelUtama;
    fresh.avatar = acc.avatar;
    fresh.optInWA = acc.optInWA;
    fresh.optInEmail = acc.optInEmail;
    fresh.stats = acc.stats;
    fresh.certNo = acc.certNo;
    fresh.trial7Claimed = acc.trial7Claimed;
    fresh.bonus14Claimed = acc.bonus14Claimed;
    fresh.goldVfxEnabled = acc.goldVfxEnabled;
    fresh.cancelledAt = new Date().toISOString();
    fresh.cancelReason = (reason || '').trim() || 'Dihentikan langsung oleh pengguna';
    saveAccount(fresh);
    return fresh;
  }

  function updateProfile(partial = {}) {
    const acc = getAccount();
    if (typeof partial.teacherName === 'string' && partial.teacherName.trim()) acc.teacherName = partial.teacherName.trim();
    if (typeof partial.schoolName === 'string' && partial.schoolName.trim()) acc.schoolName = partial.schoolName.trim();
    if (typeof partial.email === 'string') acc.email = partial.email.trim();
    if (typeof partial.whatsapp === 'string') acc.whatsapp = normalizeWhatsApp(partial.whatsapp);
    if (typeof partial.city === 'string') acc.city = partial.city.trim();
    if (typeof partial.jenjangUtama === 'string' && partial.jenjangUtama) acc.jenjangUtama = partial.jenjangUtama;
    if (typeof partial.mapelUtama === 'string' && partial.mapelUtama) acc.mapelUtama = partial.mapelUtama;
    if (typeof partial.optInWA === 'boolean') acc.optInWA = partial.optInWA;
    if (typeof partial.optInEmail === 'boolean') acc.optInEmail = partial.optInEmail;
    if ('avatar' in partial) acc.avatar = partial.avatar;
    saveAccount(acc);
    return acc;
  }

  function clearProfileAvatar() {
    const acc = getAccount();
    acc.avatar = null;
    saveAccount(acc);
    return acc;
  }

  function processProfilePhoto(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const size = 240;
          const cv = document.createElement('canvas');
          cv.width = size;
          cv.height = size;
          const ctx = cv.getContext('2d');
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          resolve(cv.toDataURL('image/jpeg', 0.85));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ==================== PARETO SUBSCRIPTION ENTITLEMENTS & AGE-ADAPTIVE ART ENGINE ==================== */
  const GAME_TIERS = {
    host:    { minTier: 0, label: 'Gratis', tierName: 'Bronze' },
    tug:     { minTier: 0, label: 'Gratis', tierName: 'Bronze' },
    buzzer:  { minTier: 0, label: 'Gratis', tierName: 'Bronze' },
    crown:   { minTier: 1, label: 'Pro', tierName: 'Silver' },
    rocket:  { minTier: 1, label: 'Pro', tierName: 'Silver' },
    balloon: { minTier: 1, label: 'Pro', tierName: 'Silver' },
    match:   { minTier: 1, label: 'Pro', tierName: 'Silver' },
    snakes:  { minTier: 1, label: 'Pro', tierName: 'Silver' },
    relay:   { minTier: 2, label: 'Semester', tierName: 'Gold' },
    boxes:   { minTier: 2, label: 'Semester', tierName: 'Gold' }
  };

  function getTierLevel(accInput) {
    const acc = accInput || getAccount();
    if (!acc.isPro) return 0;
    if (acc.expiresAt && Date.now() > new Date(acc.expiresAt).getTime()) return 0;
    if (acc.planId === 'school') return 3;
    if (acc.planId === 'semester') return 2;
    return 1; // monthly / trial -> Silver (1)
  }

  function getEntitlements(accInput) {
    const lv = getTierLevel(accInput);
    return {
      tierLevel: lv,
      canRenamePack: lv >= 1,           // Silver+ : Rename quiz packs in Studio & Arsip
      canEditQuestion: lv >= 1,         // Silver+ : Manual inline edit of question text, options, key & pembahasan
      canAddDeleteQuestion: lv >= 2,    // Gold+   : Add custom manual questions from scratch & delete questions
      canExportAllFormats: lv >= 1,     // Silver+ : PDF/Word/Excel/CSV + Paket A/B
      canSchoolShare: lv >= 3,          // Diamond : 30 Guru & Bank Soal Kolektif Sekolah
      maxLivePlayers: lv === 0 ? 10 : lv === 1 ? 50 : lv === 2 ? 100 : 250,
      freeGameCount: 3,
      unlockedGameCount: Object.values(GAME_TIERS).filter(g => lv >= g.minTier).length
    };
  }

  function canAccessGame(gameId, accInput) {
    const meta = GAME_TIERS[gameId] || { minTier: 0, label: 'Gratis', tierName: 'Bronze' };
    const lv = getTierLevel(accInput);
    return { allowed: lv >= meta.minTier, requiredTier: meta.minTier, badge: meta.label, tierName: meta.tierName };
  }

  function getAgePersona(jenjang) {
    const j = String(jenjang || '').toLowerCase();
    if (j.includes('tk') || j.includes('paud')) {
      return {
        tier: 'tk', style: 'storybook', allowSlime: false, allowBomb: false,
        balloonTitle: 'Pecahkan Balon', balloonSub: 'Balon Ceria',
        relayTitle: 'Estafet Bintang', relaySub: 'Cepat & Seru',
        wrongLabel: 'Coba Lagi Yuk!', correctLabel: 'Hebat Sekali ★',
        studioLabel: 'Mode Taman Bermain TK'
      };
    }
    if (j.includes('sma')) {
      return {
        tier: 'sma', style: 'broadcast', allowSlime: false, allowBomb: false,
        balloonTitle: 'Target Presisi', balloonSub: 'Arena Studio',
        relayTitle: 'Adu Detik', relaySub: 'Countdown Studio',
        wrongLabel: 'Sinyal Terputus', correctLabel: 'Presisi Tepat',
        studioLabel: 'Mode Broadcast SMA'
      };
    }
    if (j.includes('smp')) {
      return {
        tier: 'smp', style: 'esports', allowSlime: false, allowBomb: false,
        balloonTitle: 'Target Taktis', balloonSub: 'Tembak Presisi',
        relayTitle: 'Overclock Timer', relaySub: 'Estafet Taktis',
        wrongLabel: 'Target Meleset', correctLabel: 'Eksekusi Tepat',
        studioLabel: 'Mode Arena SMP'
      };
    }
    return {
      tier: 'sd', style: 'arcade', allowSlime: true, allowBomb: true,
      balloonTitle: 'Pecahkan Balon', balloonSub: 'Slime & Kejutan',
      relayTitle: 'Estafet Cepat', relaySub: 'Bom & Combo',
      wrongLabel: 'Kena Slime!', correctLabel: 'Tepat Sasaran ★',
      studioLabel: 'Mode Arcade SD'
    };
  }

  /* Hardcore Prestigious Teacher Milestones & Real Functional Privileges (Full Academic Year Mastery!) */
  const MILESTONE_TARGETS = {
    packs: 120,
    questions: 3600,
    sessions: 200,
    profilePct: 100,
    profileMinSessions: 30,
    squad: 150,
    modesPlayed: 10
  };

  function evaluateMilestones({ packCount = 0, questionCount = 0, sessionCount = 0, squadCount = 0 } = {}) {
    const acc = getAccount();
    const comp = getProfileCompleteness(acc);
    const modesCount = Array.isArray(acc.stats && acc.stats.modesPlayed) ? acc.stats.modesPlayed.length : 0;
    const profileSesCur = Math.min(sessionCount, MILESTONE_TARGETS.profileMinSessions);
    const profileOk = comp.pct >= MILESTONE_TARGETS.profilePct && sessionCount >= MILESTONE_TARGETS.profileMinSessions;
    const profileProgressPct = Math.min(
      100,
      Math.round((comp.pct * 0.5) + ((profileSesCur / MILESTONE_TARGETS.profileMinSessions) * 50))
    );
    const profileProg = comp.pct < 100
      ? `Profil ${comp.pct}% · ${profileSesCur}/${MILESTONE_TARGETS.profileMinSessions} sesi`
      : `${profileSesCur}/${MILESTONE_TARGETS.profileMinSessions} sesi kelas`;

    const items = [
      {
        id: 'packs',
        anim: 'packs',
        title: '120 Paket Kuis',
        sub: 'Koleksi 1 Tahun Ajaran',
        cur: packCount,
        target: MILESTONE_TARGETS.packs,
        pct: Math.min(100, Math.round((packCount / MILESTONE_TARGETS.packs) * 100)),
        prog: `${packCount}/${MILESTONE_TARGETS.packs} paket`,
        ok: packCount >= MILESTONE_TARGETS.packs,
        bg: 'bg-[#FFF1F2] border-[#FECDD3]'
      },
      {
        id: 'questions',
        anim: 'questions',
        title: '3.600 Butir Soal',
        sub: 'Pustaka Soal Master',
        cur: questionCount,
        target: MILESTONE_TARGETS.questions,
        pct: Math.min(100, Math.round((questionCount / MILESTONE_TARGETS.questions) * 100)),
        prog: `${questionCount.toLocaleString('id-ID')}/${MILESTONE_TARGETS.questions.toLocaleString('id-ID')} soal`,
        ok: questionCount >= MILESTONE_TARGETS.questions,
        bg: 'bg-[#EFF6FF] border-[#BFDBFE]'
      },
      {
        id: 'sessions',
        anim: 'sessions',
        title: '200 Sesi Kelas',
        sub: 'Dedikasi 2 Semester',
        cur: sessionCount,
        target: MILESTONE_TARGETS.sessions,
        pct: Math.min(100, Math.round((sessionCount / MILESTONE_TARGETS.sessions) * 100)),
        prog: `${sessionCount}/${MILESTONE_TARGETS.sessions} sesi`,
        ok: sessionCount >= MILESTONE_TARGETS.sessions,
        bg: 'bg-[#FFF7ED] border-[#FED7AA]'
      },
      {
        id: 'profile',
        anim: 'profile',
        title: 'Pendidik Terverifikasi',
        sub: 'Profil 100% + 30 Sesi',
        cur: profileProgressPct,
        target: 100,
        pct: profileProgressPct,
        prog: profileProg,
        ok: profileOk,
        bg: 'bg-emerald-50 border-emerald-200'
      },
      {
        id: 'squad',
        anim: 'squad',
        title: '5 Rombel Aktif',
        sub: '150+ Murid Terdaftar',
        cur: squadCount,
        target: MILESTONE_TARGETS.squad,
        pct: Math.min(100, Math.round((squadCount / MILESTONE_TARGETS.squad) * 100)),
        prog: `${squadCount}/${MILESTONE_TARGETS.squad} murid`,
        ok: squadCount >= MILESTONE_TARGETS.squad,
        bg: 'bg-[#FEF3C7] border-[#FDE68A]'
      },
      {
        id: 'pro',
        anim: 'pro',
        title: '10 Variasi Arena',
        sub: 'Kuasai Proyektor & HP',
        cur: modesCount,
        target: MILESTONE_TARGETS.modesPlayed,
        pct: Math.min(100, Math.round((modesCount / MILESTONE_TARGETS.modesPlayed) * 100)),
        prog: `${modesCount}/${MILESTONE_TARGETS.modesPlayed} jenis gim`,
        ok: modesCount >= MILESTONE_TARGETS.modesPlayed,
        bg: 'bg-[#EEF2FF] border-[#C7D2FE]'
      }
    ];
    const unlocked = items.filter(x => x.ok).length;
    return {
      items,
      unlocked,
      total: items.length,
      tier1Ready: unlocked >= 3,
      masterReady: unlocked === items.length,
      trial7Claimed: Boolean(acc.trial7Claimed),
      bonus14Claimed: Boolean(acc.bonus14Claimed),
      goldVfxActive: unlocked >= 3 && acc.goldVfxEnabled !== false,
      certNo: acc.certNo || null
    };
  }

  function trackGameModePlayed(modeId) {
    if (!modeId) return;
    const acc = getAccount();
    if (!Array.isArray(acc.stats.modesPlayed)) acc.stats.modesPlayed = [];
    if (!acc.stats.modesPlayed.includes(modeId)) {
      acc.stats.modesPlayed.push(modeId);
      saveAccount(acc);
    }
  }

  function ensureCertNo(acc) {
    if (!acc.certNo) {
      const y = new Date().getFullYear();
      acc.certNo = `SRK-CERT-${y}-${Math.floor(10000 + Math.random() * 89999)}`;
    }
    return acc.certNo;
  }

  function claimMilestoneTrial7(metrics) {
    const ev = evaluateMilestones(metrics);
    const acc = getAccount();
    if (!ev.tier1Ready || acc.isPro || acc.trial7Claimed) return { ok: false, reason: 'not_eligible' };
    const now = new Date();
    acc.isPro = true;
    acc.planId = 'monthly';
    acc.planName = 'Trial Pro 7 Hari (Hadiah Lencana)';
    acc.activatedAt = now.toISOString();
    acc.expiresAt = new Date(now.getTime() + 7 * 86400000).toISOString();
    acc.invoiceNo = `SRKIN-TRIAL-${Math.floor(1000 + Math.random() * 9000)}`;
    acc.autoRenew = false;
    acc.trial7Claimed = true;
    saveAccount(acc);
    return { ok: true, acc };
  }

  function claimMilestoneBonus14(metrics) {
    const ev = evaluateMilestones(metrics);
    const acc = getAccount();
    if (!ev.masterReady || acc.bonus14Claimed) return { ok: false, reason: 'not_eligible' };
    const now = Date.now();
    const base = (acc.expiresAt && new Date(acc.expiresAt).getTime() > now) ? new Date(acc.expiresAt).getTime() : now;
    acc.expiresAt = new Date(base + 30 * 86400000).toISOString();
    acc.bonus14Claimed = true;
    ensureCertNo(acc);
    saveAccount(acc);
    return { ok: true, acc };
  }

  function toggleGoldVfx() {
    const acc = getAccount();
    acc.goldVfxEnabled = acc.goldVfxEnabled === false ? true : false;
    saveAccount(acc);
    return acc.goldVfxEnabled;
  }

  function trackUsage(field, delta = 1) {
    const acc = getAccount();
    acc.stats[field] = (acc.stats[field] || 0) + delta;
    saveAccount(acc);
  }

  // Strictly internal/QA helper (never exposed as a destructive button to paying teachers!)
  function resetToFree() {
    const acc = getAccount();
    const fresh = defaultAccount();
    fresh.teacherId = acc.teacherId;
    fresh.teacherName = acc.teacherName;
    fresh.schoolName = acc.schoolName;
    fresh.email = acc.email;
    fresh.whatsapp = acc.whatsapp;
    fresh.city = acc.city;
    fresh.jenjangUtama = acc.jenjangUtama;
    fresh.mapelUtama = acc.mapelUtama;
    fresh.avatar = acc.avatar;
    fresh.optInWA = acc.optInWA;
    fresh.optInEmail = acc.optInEmail;
    fresh.stats = acc.stats;
    saveAccount(fresh);
    return fresh;
  }

  return {
    PLANS, GAME_TIERS, FREE_MAX_QUESTIONS, PRO_MAX_QUESTIONS, FREE_MAX_PACKS, MILESTONE_TARGETS,
    getAccount, isPro, getTierLevel, getTierMeta, getEntitlements, canAccessGame, getAgePersona,
    activatePlan, applyVerifiedLicense, verifyRemoteLicense, fetchBillingConfig, isLivePaymentReady, isMayarKycPending, getWhatsappSupport, getMetaPixelId, getCheckoutUrl,
    updateProfile, clearProfileAvatar,
    cancelAutoRenew, reactivateAutoRenew, cancelImmediately,
    evaluateMilestones, ensureCertNo, claimMilestoneTrial7, claimMilestoneBonus14, toggleGoldVfx,
    processProfilePhoto, getProfileCompleteness, getDaysRemaining,
    getCRMRecord, syncCRMRecord, isValidEmail, isValidWA,
    trackUsage, trackGameModePlayed, resetToFree
  };
})();
