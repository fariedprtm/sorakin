import {
  PLAN_CATALOG,
  jsonResponse,
  normalizeEmail,
  normalizePhone
} from '../../worker/mayar-core.js';

const MAX_BODY_BYTES = 16384;
const LEAD_TTL_SECONDS = 180 * 86400; // 180 days retention

function generateLeadId() {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `LEAD-${hex}`;
}

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const contentLength = Number(request.headers.get('content-length') || 0);
    if (contentLength > MAX_BODY_BYTES) {
      return jsonResponse({ ok: false, error: 'Payload terlalu besar.' }, 413);
    }

    const rawText = await request.text();
    if (rawText.length > MAX_BODY_BYTES) {
      return jsonResponse({ ok: false, error: 'Payload terlalu besar.' }, 413);
    }

    let body;
    try {
      body = JSON.parse(rawText || '{}');
    } catch {
      return jsonResponse({ ok: false, error: 'Format JSON tidak valid.' }, 400);
    }

    const planKey = PLAN_CATALOG[body.planId] ? body.planId : 'semester';
    const plan = PLAN_CATALOG[planKey];
    const teacherName = String(body.teacherName || '').trim().slice(0, 120);
    const schoolName = String(body.schoolName || '').trim().slice(0, 140);
    const email = normalizeEmail(body.email).slice(0, 140);
    const whatsapp = normalizePhone(body.whatsapp).slice(0, 24);
    const channel = String(body.channel || 'whatsapp').trim().slice(0, 40);
    const utm = body.utm && typeof body.utm === 'object'
      ? {
          utm_source: String(body.utm.utm_source || '').slice(0, 80),
          utm_medium: String(body.utm.utm_medium || '').slice(0, 80),
          utm_campaign: String(body.utm.utm_campaign || '').slice(0, 80)
        }
      : {};

    if (!whatsapp && !email) {
      return jsonResponse(
        { ok: false, error: 'Isi minimal nomor WhatsApp atau alamat Email aktif agar tim SorakIN. dapat menghubungi Anda.' },
        400
      );
    }

    const leadId = generateLeadId();
    const createdAt = new Date().toISOString();
    const record = {
      leadId,
      planId: plan.id,
      planName: plan.name,
      planPrice: plan.price,
      teacherName: teacherName || 'Guru SorakIN',
      schoolName: schoolName || '-',
      email,
      whatsapp,
      channel,
      utm,
      createdAt
    };

    let persisted = false;
    if (env && env.LICENSES_KV) {
      const key = `lead:${createdAt.replace(/[:.]/g, '-')}:${leadId}`;
      await env.LICENSES_KV.put(key, JSON.stringify(record), { expirationTtl: LEAD_TTL_SECONDS });

      try {
        const idxRaw = await env.LICENSES_KV.get('lead:recent_index');
        const idx = idxRaw ? JSON.parse(idxRaw) : [];
        const nextIdx = Array.isArray(idx) ? idx : [];
        nextIdx.unshift({
          leadId,
          planId: plan.id,
          teacherName: record.teacherName,
          schoolName: record.schoolName,
          hasWa: Boolean(whatsapp),
          hasEmail: Boolean(email),
          channel,
          utm_source: utm.utm_source || 'direct',
          createdAt
        });
        await env.LICENSES_KV.put('lead:recent_index', JSON.stringify(nextIdx.slice(0, 200)), {
          expirationTtl: LEAD_TTL_SECONDS
        });
      } catch {}

      persisted = true;
    }

    console.log(JSON.stringify({
      event: 'early_access_lead',
      leadId,
      planId: plan.id,
      channel,
      hasWa: Boolean(whatsapp),
      hasEmail: Boolean(email),
      utm_source: utm.utm_source || 'direct',
      persisted
    }));

    return jsonResponse({ ok: true, leadId, persisted });
  } catch (err) {
    console.error(JSON.stringify({ event: 'early_access_error', message: err?.message || 'unknown' }));
    return jsonResponse({ ok: false, error: 'Gagal menyimpan permintaan sementara. Silakan coba lagi.' }, 500);
  }
}
