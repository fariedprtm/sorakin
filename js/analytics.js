/* SorakIN. — End-to-End Growth Attribution, UTM Capture, Meta Pixel & Viral WhatsApp Share Engine
 * - Captures first-touch & last-touch UTM parameters (utm_source, utm_medium, utm_campaign, utm_content, utm_term, fbclid)
 * - Loads Meta Pixel cleanly once a valid numeric Pixel ID is configured (build constant or /api/billing/config env)
 * - Fires deduplicated Standard & Custom Meta conversion events across the entire teacher funnel
 * - Never blocks UI or throws if ad-blockers / offline mode disable third-party tracking
 */
window.SorakAnalytics = (() => {
  const FIRST_UTM_KEY = 'sorakin_utm_first_v1';
  const LAST_UTM_KEY = 'sorakin_utm_last_v1';
  const TRACKED_PURCHASES_KEY = 'sorakin_tracked_purchases_v1';
  const DEFAULT_PIXEL_ID = '2719186995199934'; // SorakIN. Web Pixel (Business Portfolio: Mohammad Faried Pratama · overrideable via env META_PIXEL_ID)

  let activePixelId = '';
  let pixelBooted = false;
  const eventQueue = [];

  function sanitizePixelId(raw) {
    const digits = String(raw || '').replace(/\D/g, '');
    return digits.length >= 10 && digits.length <= 20 ? digits : '';
  }

  function safeReadJson(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function safeWriteJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {}
  }

  function captureAttribution() {
    if (typeof window === 'undefined' || !window.location) return {};
    try {
      const params = new URLSearchParams(window.location.search || '');
      const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'];
      const found = {};
      let hasParam = false;
      keys.forEach((k) => {
        const v = (params.get(k) || '').trim().slice(0, 120);
        if (v) {
          found[k] = v;
          hasParam = true;
        }
      });

      const refHost = (() => {
        try {
          if (!document.referrer) return '';
          const r = new URL(document.referrer);
          return r.hostname === window.location.hostname ? '' : r.hostname;
        } catch {
          return '';
        }
      })();

      const existingFirst = safeReadJson(FIRST_UTM_KEY);
      if (hasParam || (!existingFirst && refHost)) {
        const snapshot = {
          ...found,
          referrer: refHost || '',
          landingPath: window.location.pathname || '/',
          capturedAt: new Date().toISOString()
        };
        if (!existingFirst) safeWriteJson(FIRST_UTM_KEY, snapshot);
        if (hasParam) safeWriteJson(LAST_UTM_KEY, snapshot);
      }
    } catch {}
    return getAttribution();
  }

  function getAttribution() {
    const first = safeReadJson(FIRST_UTM_KEY) || {};
    const last = safeReadJson(LAST_UTM_KEY) || {};
    const merged = { ...first, ...last };
    return {
      utm_source: merged.utm_source || (merged.fbclid ? 'facebook' : (merged.referrer || 'direct')),
      utm_medium: merged.utm_medium || (merged.fbclid ? 'social' : (merged.referrer ? 'referral' : 'organic')),
      utm_campaign: merged.utm_campaign || '',
      utm_content: merged.utm_content || '',
      utm_term: merged.utm_term || '',
      has_fbclid: Boolean(merged.fbclid),
      first_source: first.utm_source || first.referrer || 'direct'
    };
  }

  function cleanEventParams(extra = {}) {
    const attr = getAttribution();
    const out = {
      utm_source: attr.utm_source,
      utm_medium: attr.utm_medium
    };
    if (attr.utm_campaign) out.utm_campaign = attr.utm_campaign;
    if (attr.utm_content) out.utm_content = attr.utm_content;
    Object.keys(extra || {}).forEach((k) => {
      const v = extra[k];
      if (v !== undefined && v !== null && v !== '') out[k] = v;
    });
    return out;
  }

  function ensureFbqStub() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return false;
    if (typeof window.fbq === 'function') return true;
    const n = function () {
      if (n.callMethod) n.callMethod.apply(n, arguments);
      else n.queue.push(arguments);
    };
    if (!window._fbq) window._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = '2.0';
    n.queue = [];
    window.fbq = n;

    const existing = document.querySelector('script[src*="connect.facebook.net/en_US/fbevents.js"]');
    if (!existing) {
      const s = document.createElement('script');
      s.async = true;
      s.src = 'https://connect.facebook.net/en_US/fbevents.js';
      const firstScript = document.getElementsByTagName('script')[0];
      if (firstScript && firstScript.parentNode) firstScript.parentNode.insertBefore(s, firstScript);
      else document.head.appendChild(s);
    }
    return true;
  }

  function initPixel(rawId) {
    const id = sanitizePixelId(rawId || window.SORAKIN_META_PIXEL_ID || DEFAULT_PIXEL_ID);
    if (!id) return false;
    if (pixelBooted && activePixelId === id) return true;
    if (typeof window === 'undefined' || window.location?.protocol === 'file:') return false;
    if (!ensureFbqStub()) return false;

    activePixelId = id;
    pixelBooted = true;
    try {
      window.fbq('init', id);
      window.fbq('track', 'PageView', cleanEventParams({ page_path: window.location.pathname || '/' }));
      while (eventQueue.length) {
        const item = eventQueue.shift();
        dispatchNow(item.method, item.name, item.params, item.options);
      }
      return true;
    } catch {
      return false;
    }
  }

  function dispatchNow(method, name, params, options) {
    if (!pixelBooted || typeof window === 'undefined' || typeof window.fbq !== 'function') {
      if (eventQueue.length < 30) eventQueue.push({ method, name, params, options });
      return;
    }
    try {
      if (options && options.eventID) {
        window.fbq(method, name, params, { eventID: options.eventID });
      } else {
        window.fbq(method, name, params);
      }
    } catch {}
  }

  function trackStandard(eventName, params = {}, options = {}) {
    dispatchNow('track', eventName, cleanEventParams(params), options);
  }

  function trackCustom(eventName, params = {}, options = {}) {
    dispatchNow('trackCustom', eventName, cleanEventParams(params), options);
  }

  function trackViewContent(name, extra = {}) {
    trackStandard('ViewContent', {
      content_name: String(name || 'app'),
      content_category: 'education_app',
      ...extra
    });
  }

  function trackGenerateSoal({ jenjang = '', mapel = '', topik = '', count = 0, source = '' } = {}) {
    trackCustom('GenerateSoal', {
      jenjang,
      mapel,
      topik: String(topik || '').slice(0, 80),
      question_count: Number(count) || 0,
      source
    });
  }

  function trackLaunchArena({ mode = '', mechanism = '', jenjang = '', mapel = '' } = {}) {
    trackCustom('LaunchArena', { mode, mechanism, jenjang, mapel });
  }

  function trackPrintPdf({ mode = 'student', questionCount = 0, jenjang = '', mapel = '' } = {}) {
    trackCustom('PrintPDF', {
      print_mode: mode,
      question_count: Number(questionCount) || 0,
      jenjang,
      mapel
    });
  }

  function trackInitiateCheckout({ planId = 'semester', planName = '', value = 0, trigger = '' } = {}) {
    trackStandard('InitiateCheckout', {
      content_ids: [planId],
      content_name: planName || planId,
      content_type: 'product',
      currency: 'IDR',
      value: Number(value) || 0,
      trigger
    });
  }

  function trackLead({ channel = 'whatsapp', planId = '', planName = '', value = 0 } = {}) {
    trackStandard('Lead', {
      content_name: planName || planId || 'SorakIN Pro Early Access',
      content_category: channel,
      currency: 'IDR',
      value: Number(value) || 0,
      channel
    });
  }

  function trackPurchaseOnce(acc) {
    if (!acc || !acc.isPro) return false;
    const dedupKey = String(acc.invoiceNo || acc.licenseCode || `${acc.planId}-${acc.activatedAt || ''}`).trim();
    if (!dedupKey) return false;
    const seen = safeReadJson(TRACKED_PURCHASES_KEY) || [];
    if (Array.isArray(seen) && seen.includes(dedupKey)) return false;

    const val = Number(acc.pricePaid) || (window.SorakBilling?.PLANS?.[acc.planId]?.price) || 0;
    trackStandard('Purchase', {
      content_ids: [acc.planId || 'pro'],
      content_name: acc.planName || 'SorakIN Pro',
      content_type: 'product',
      currency: 'IDR',
      value: val
    }, { eventID: `srkin-pur-${dedupKey}` });

    const nextSeen = Array.isArray(seen) ? seen.slice(-19) : [];
    nextSeen.push(dedupKey);
    safeWriteJson(TRACKED_PURCHASES_KEY, nextSeen);
    return true;
  }

  function trackShareWhatsApp({ surface = 'preview', topik = '', mapel = '', jenjang = '' } = {}) {
    trackCustom('ShareWhatsApp', {
      surface,
      topik: String(topik || '').slice(0, 80),
      mapel,
      jenjang
    });
  }

  function trackSocialClick(channel, placement = 'footer') {
    trackCustom('ClickSocialChannel', { channel, placement });
  }

  function buildWhatsAppShareUrl(pack, surface = 'preview') {
    const shareLink = 'https://sorakin-2xu.pages.dev/?utm_source=whatsapp_guru&utm_medium=referral&utm_campaign=share_ruang_guru';
    const hasPack = Boolean(pack && pack.topik);
    const lines = hasPack
      ? [
          `Izin berbagi ke rekan-rekan Bapak/Ibu Guru, barusan saya bikin paket soal "${pack.topik}" (${pack.jenjang ? pack.jenjang.split(' ')[0] + ' · ' : ''}${pack.mapel || 'Kurikulum Merdeka'}) pakai SorakIN.`,
          '',
          'Lumayan menghemat waktu: langsung bisa cetak PDF tanpa kunci (plus acak urutan soal) atau main 9 gim proyektor kelas cukup pakai 1 laptop guru tanpa install aplikasi.',
          '',
          `Bisa dicoba gratis langsung di browser:\n${shareLink}`
        ]
      : [
          'Izin berbagi alat bantu mengajar berbasis browser untuk rekan-rekan Bapak/Ibu Guru: SorakIN.',
          '',
          'Bisa bikin soal Kurikulum Merdeka, cetak PDF rapi tanpa kunci jawaban (plus acak urutan), sampai main 9 gim proyektor kelas cukup pakai 1 laptop guru tanpa install aplikasi.',
          '',
          `Bisa dicoba gratis langsung di browser:\n${shareLink}`
        ];
    return `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
  }

  // Boot attribution immediately and init Pixel if build-time constant is set
  captureAttribution();
  if (sanitizePixelId(window.SORAKIN_META_PIXEL_ID || DEFAULT_PIXEL_ID)) {
    initPixel(window.SORAKIN_META_PIXEL_ID || DEFAULT_PIXEL_ID);
  }

  return {
    initPixel,
    getPixelId: () => activePixelId,
    getAttribution,
    trackStandard,
    trackCustom,
    trackViewContent,
    trackGenerateSoal,
    trackLaunchArena,
    trackPrintPdf,
    trackInitiateCheckout,
    trackLead,
    trackPurchaseOnce,
    trackShareWhatsApp,
    trackSocialClick,
    buildWhatsAppShareUrl
  };
})();
