import { jsonResponse } from '../../worker/mayar-core.js';

export async function onRequestGet(context) {
  const { env } = context;
  const hasLiveLinks = Boolean(
    (env.MAYAR_LINK_SILVER && env.MAYAR_LINK_SILVER.trim())
    || (env.MAYAR_LINK_GOLD && env.MAYAR_LINK_GOLD.trim())
    || (env.MAYAR_LINK_DIAMOND && env.MAYAR_LINK_DIAMOND.trim())
  );

  return jsonResponse({
    ok: true,
    service: 'sorakin-billing-api',
    kvBound: Boolean(env.LICENSES_KV),
    realtimeBound: Boolean(env.CLASSROOM_ROOMS),
    webhookConfigured: Boolean(env.MAYAR_WEBHOOK_TOKEN),
    signingConfigured: Boolean(env.LICENSE_SIGNING_SECRET),
    liveMayarLinksConfigured: hasLiveLinks,
    timestamp: new Date().toISOString()
  });
}
