import {
  jsonResponse,
  timingSafeEqualStr
} from '../../worker/mayar-core.js';

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;
const NOINDEX_HEADERS = { 'X-Robots-Tag': 'noindex, nofollow' };

function parseLimit(raw) {
  if (raw === null || raw === '') return DEFAULT_LIMIT;
  const parsed = Number.parseInt(String(raw), 10);
  if (!Number.isFinite(parsed) || parsed < 1) return DEFAULT_LIMIT;
  return Math.min(parsed, MAX_LIMIT);
}

function extractToken(request, url) {
  const authHeader = request.headers.get('Authorization') || '';
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  const bearerToken = bearerMatch ? bearerMatch[1].trim() : '';
  const headerToken = (request.headers.get('X-Webhook-Token') || '').trim();
  const queryToken = (url.searchParams.get('token') || '').trim();
  return bearerToken || headerToken || queryToken;
}

function sanitizeLeadEntry(item) {
  if (!item || typeof item !== 'object') return null;
  const planId = String(item.planId || 'unknown').trim() || 'unknown';
  const utmSource = String(item.utm_source || item.utm?.utm_source || 'direct').trim() || 'direct';
  return {
    leadId: String(item.leadId || ''),
    planId,
    teacherName: String(item.teacherName || 'Guru SorakIN'),
    schoolName: String(item.schoolName || '-'),
    hasWa: Boolean(item.hasWa),
    hasEmail: Boolean(item.hasEmail),
    channel: String(item.channel || 'whatsapp'),
    utm_source: utmSource,
    createdAt: String(item.createdAt || '')
  };
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);

  try {
    const expectedToken = String(env?.MAYAR_WEBHOOK_TOKEN || '').trim();
    if (!expectedToken) {
      console.error(JSON.stringify({ event: 'leads_api_misconfigured', reason: 'missing_secret' }));
      return jsonResponse(
        { ok: false, error: 'Autentikasi endpoint leads belum dikonfigurasi.' },
        503,
        NOINDEX_HEADERS
      );
    }

    const providedToken = extractToken(request, url);
    const authorized = await timingSafeEqualStr(providedToken, expectedToken);
    if (!authorized) {
      console.warn(JSON.stringify({ event: 'leads_api_unauthorized', path: url.pathname }));
      return jsonResponse(
        { ok: false, error: 'Unauthorized' },
        401,
        { ...NOINDEX_HEADERS, 'WWW-Authenticate': 'Bearer realm="sorakin-leads"' }
      );
    }

    if (!env?.LICENSES_KV) {
      console.error(JSON.stringify({ event: 'leads_api_kv_missing' }));
      return jsonResponse(
        { ok: false, error: 'Penyimpanan leads tidak tersedia.' },
        503,
        NOINDEX_HEADERS
      );
    }

    const limit = parseLimit(url.searchParams.get('limit'));
    const rawIndex = await env.LICENSES_KV.get('lead:recent_index');

    let parsedIndex = [];
    if (rawIndex) {
      try {
        const parsed = JSON.parse(rawIndex);
        if (Array.isArray(parsed)) {
          parsedIndex = parsed;
        } else {
          console.warn(JSON.stringify({ event: 'leads_api_unexpected_index_shape' }));
        }
      } catch {
        console.warn(JSON.stringify({ event: 'leads_api_corrupt_index' }));
      }
    }

    const sanitizedLeads = [];
    const byPlanId = Object.create(null);
    const byUtmSource = Object.create(null);

    for (const item of parsedIndex) {
      const lead = sanitizeLeadEntry(item);
      if (!lead) continue;
      sanitizedLeads.push(lead);
      byPlanId[lead.planId] = (byPlanId[lead.planId] || 0) + 1;
      byUtmSource[lead.utm_source] = (byUtmSource[lead.utm_source] || 0) + 1;
    }

    const leads = sanitizedLeads.slice(0, limit);

    console.log(JSON.stringify({
      event: 'leads_api_read',
      total: sanitizedLeads.length,
      returned: leads.length,
      limit
    }));

    return jsonResponse(
      {
        ok: true,
        total: sanitizedLeads.length,
        returned: leads.length,
        limit,
        summary: {
          byPlanId,
          byUtmSource
        },
        leads,
        generatedAt: new Date().toISOString()
      },
      200,
      NOINDEX_HEADERS
    );
  } catch (err) {
    console.error(JSON.stringify({
      event: 'leads_api_error',
      message: err instanceof Error ? err.message : 'unknown_error'
    }));
    return jsonResponse(
      { ok: false, error: 'Gagal memuat ringkasan leads.' },
      500,
      NOINDEX_HEADERS
    );
  }
}
