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

async function detectMayarKycPending(probeUrl) {
  if (!probeUrl) return false;
  try {
    const cache = typeof caches !== 'undefined' ? caches.default : null;
    const cacheKey = new Request(`https://sorakin-internal.local/kyc-probe?u=${encodeURIComponent(probeUrl)}`);
    if (cache) {
      const hit = await cache.match(cacheKey);
      if (hit) {
        const cached = await hit.json();
        return Boolean(cached.kycPending);
      }
    }
    const res = await fetch(probeUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(2500) : undefined,
      headers: { 'User-Agent': 'SorakIN-HealthProbe/1.0' }
    });
    const html = await res.text();
    const kycPending = /akun\s+mayar\s+belum\s+terverifikasi|verifikasi\s+data\s+untuk\s+enable\s+halaman\s+checkout/i.test(html);
    if (cache) {
      await cache.put(
        cacheKey,
        new Response(JSON.stringify({ kycPending }), {
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=180' }
        })
      );
    }
    return kycPending;
  } catch {
    return false;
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
  const kycPending = livePaymentReady ? await detectMayarKycPending(probeUrl) : false;

  return jsonResponse({
    ok: true,
    provider: 'mayar.id',
    livePaymentReady,
    kycPending,
    webhookReady: Boolean(env.MAYAR_WEBHOOK_TOKEN && env.LICENSES_KV),
    whatsappSupport: cleanWhatsappIntl(env.SORAKIN_WHATSAPP),
    metaPixelId: cleanPixelId(env.META_PIXEL_ID),
    links
  });
}
