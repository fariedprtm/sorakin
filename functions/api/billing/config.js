import { jsonResponse } from '../../../worker/mayar-core.js';

function cleanMayarUrl(raw) {
  const s = String(raw || '').trim();
  if (!s || !/^https:\/\/[a-z0-9.-]*(?:mayar\.(?:id|club|io)|myr\.id)\/.+/i.test(s)) return '';
  return s;
}

export async function onRequestGet(context) {
  const { env } = context;
  const links = {
    monthly: cleanMayarUrl(env.MAYAR_LINK_SILVER),
    semester: cleanMayarUrl(env.MAYAR_LINK_GOLD),
    school: cleanMayarUrl(env.MAYAR_LINK_DIAMOND)
  };
  const livePaymentReady = Boolean(links.monthly || links.semester || links.school);

  return jsonResponse({
    ok: true,
    provider: 'mayar.id',
    livePaymentReady,
    webhookReady: Boolean(env.MAYAR_WEBHOOK_TOKEN && env.LICENSES_KV),
    links
  });
}
