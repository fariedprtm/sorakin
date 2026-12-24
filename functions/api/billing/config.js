import { jsonResponse } from '../../../worker/mayar-core.js';

function cleanMayarUrl(raw) {
  const s = String(raw || '').trim();
  if (!s || !/^https:\/\/[a-z0-9.-]*(?:mayar\.(?:id|club|io)|myr\.id)\/.+/i.test(s)) return '';
  return s;
}

function cleanWhatsappIntl(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits || digits.length < 9 || digits.length > 16) return '';
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  if (digits.startsWith('8')) return '62' + digits;
  return digits;
}

function cleanPixelId(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 20 ? digits : '';
}

async function detectMayarKycPending(probeUrl, env) {
  if (!probeUrl) return { kycPending: false, probeOk: true, source: 'none' };

  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const cacheKey = new Request(`https://sorakin-internal.local/kyc-probe-v2?u=${encodeURIComponent(probeUrl)}`);
  const kvKey = 'mayar:kyc_probe_v2';

  try {
    if (cache) {
      const hit = await cache.match(cacheKey);
      if (hit) {
        const cached = await hit.json();
        return { kycPending: Boolean(cached.kycPending), probeOk: true, source: 'edge-cache' };
      }
    }
  } catch {}

  let lastKnown = null;
  try {
    if (env && env.LICENSES_KV) {
      const raw = await env.LICENSES_KV.get(kvKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        lastKnown = parsed;
        if (parsed && parsed.checkedAt && (Date.now() - Number(parsed.checkedAt)) < 180000) {
          return { kycPending: Boolean(parsed.kycPending), probeOk: true, source: 'kv-cache' };
        }
      }
    }
  } catch {}

  try {
    const res = await fetch(probeUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(7000) : undefined,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; SorakIN-HealthProbe/1.1)',
        'Accept': 'text/html,application/xhtml+xml'
      }
    });
    const html = await res.text();
    const kycPending = /akun\s+mayar\s+belum\s+terverifikasi|verifikasi\s+data\s+untuk\s+enable\s+halaman\s+checkout|miko-waving\.png/i.test(html);
    const payload = { kycPending, checkedAt: Date.now() };
    if (cache) {
      await cache.put(
        cacheKey,
        new Response(JSON.stringify(payload), {
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=180' }
        })
      );
    }
    if (env && env.LICENSES_KV) {
      await env.LICENSES_KV.put(kvKey, JSON.stringify(payload), { expirationTtl: 86400 });
    }
    return { kycPending, probeOk: true, source: 'live-probe' };
  } catch {
    return {
      kycPending: lastKnown ? Boolean(lastKnown.kycPending) : false,
      probeOk: false,
      source: lastKnown ? 'kv-fallback' : 'probe-error'
    };
  }
}

export async function onRequestGet(context) {
  const { env } = context;
  const links = {
    monthly: cleanMayarUrl(env.MAYAR_LINK_SILVER),
    semester: cleanMayarUrl(env.MAYAR_LINK_GOLD),
    school: cleanMayarUrl(env.MAYAR_LINK_DIAMOND)
  };
  const livePaymentReady = Boolean(links.monthly || links.semester || links.school);
  const probeUrl = links.monthly || links.semester || links.school;
  const probe = livePaymentReady
    ? await detectMayarKycPending(probeUrl, env)
    : { kycPending: false, probeOk: true, source: 'none' };

  return jsonResponse({
    ok: true,
    provider: 'mayar.id',
    livePaymentReady,
    kycPending: probe.kycPending,
    kycProbeOk: probe.probeOk,
    kycProbeSource: probe.source,
    webhookReady: Boolean(env.MAYAR_WEBHOOK_TOKEN && env.LICENSES_KV),
    whatsappSupport: cleanWhatsappIntl(env.SORAKIN_WHATSAPP),
    metaPixelId: cleanPixelId(env.META_PIXEL_ID),
    links
  });
}
