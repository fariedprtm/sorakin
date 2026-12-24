import {
  detectPlanFromMayarData,
  generateActivationCode,
  jsonResponse,
  mergeLicenseUpgrade,
  normalizeEmail,
  normalizePhone,
  signLicenseRecord,
  timingSafeEqualStr
} from '../../worker/mayar-core.js';

const MAX_BODY_BYTES = 65536;

export async function onRequestPost(context) {
  const { request, env } = context;
  const url = new URL(request.url);

  try {
    // 1. Constant-time webhook token authentication (query ?token= or X-Webhook-Token / Bearer)
    const expectedToken = env.MAYAR_WEBHOOK_TOKEN || '';
    if (!expectedToken) {
      console.error(JSON.stringify({ event: 'webhook_misconfigured', reason: 'missing_secret' }));
      return jsonResponse({ ok: false, error: 'Webhook secret belum dikonfigurasi.' }, 503);
    }

    const authHeader = request.headers.get('Authorization') || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const providedToken = url.searchParams.get('token')
      || request.headers.get('X-Webhook-Token')
      || request.headers.get('X-Callback-Token')
      || bearerToken;

    const authorized = await timingSafeEqualStr(providedToken, expectedToken);
    if (!authorized) {
      console.error(JSON.stringify({ event: 'webhook_unauthorized', path: url.pathname }));
      return jsonResponse({ ok: false, error: 'Unauthorized webhook token' }, 401);
    }

    // 2. Bounded payload read (max 64 KB)
    const contentLength = Number(request.headers.get('content-length') || 0);
    if (contentLength > MAX_BODY_BYTES) {
      return jsonResponse({ ok: false, error: 'Payload too large' }, 413);
    }
    const rawText = await request.text();
    if (rawText.length > MAX_BODY_BYTES) {
      return jsonResponse({ ok: false, error: 'Payload too large' }, 413);
    }

    let payload;
    try {
      payload = JSON.parse(rawText || '{}');
    } catch {
      return jsonResponse({ ok: false, error: 'Invalid JSON payload' }, 400);
    }

    const eventName = String(payload.event || payload.type || '').trim().toLowerCase();
    const data = payload.data || payload.payload || payload;

    // 3. Support Mayar Dashboard "Test Webhook" ping cleanly so setup turns green immediately
    if (eventName === 'testing' || eventName === 'test' || eventName === 'ping') {
      if (env.LICENSES_KV) {
        await env.LICENSES_KV.put('_meta:last_webhook', JSON.stringify({ at: new Date().toISOString(), event: eventName, ok: true, mode: 'test_ping' }));
      }
      console.log(JSON.stringify({ event: 'mayar_webhook_test_ping', ok: true }));
      return jsonResponse({ ok: true, mode: 'test_ping', service: 'sorakin-mayar-webhook' });
    }

    // Ignore non-paid reminder/expired events gracefully with 200 OK
    const rawStatus = String(data?.status ?? data?.paymentStatus ?? '').toLowerCase();
    const isPaidEvent = eventName === 'payment.received'
      || eventName === 'payment.success'
      || eventName === 'transaction.paid'
      || (data && (data.status === true || rawStatus === 'paid' || rawStatus === 'success' || rawStatus === 'settled'));

    if (!isPaidEvent || eventName === 'payment.reminder') {
      if (env.LICENSES_KV) {
        await env.LICENSES_KV.put('_meta:last_webhook', JSON.stringify({ at: new Date().toISOString(), event: eventName || 'unknown', ok: true, ignored: true }));
      }
      console.log(JSON.stringify({ event: 'mayar_webhook_ignored', eventName }));
      return jsonResponse({ ok: true, ignored: true, event: eventName });
    }

    if (!env.LICENSES_KV) {
      console.error(JSON.stringify({ event: 'kv_binding_missing' }));
      return jsonResponse({ ok: false, error: 'KV storage binding unavailable' }, 503);
    }

    const email = normalizeEmail(data.customerEmail || data.customer_email || data.email || data.customer?.email);
    const whatsapp = normalizePhone(data.customerMobile || data.customer_mobile || data.customerPhone || data.mobile || data.phone || data.customer?.mobile);
    const teacherName = String(data.customerName || data.customer_name || data.name || data.customer?.name || '').trim();
    const txId = String(data.transactionId || data.transaction_id || data.id || data.paymentId || '').trim();

    if (!email && !whatsapp) {
      console.error(JSON.stringify({ event: 'mayar_missing_customer_identity', txId }));
      return jsonResponse({ ok: false, error: 'Missing customerEmail or customerMobile' }, 400);
    }

    // 4. Idempotency check (prevent duplicate Mayar retries from double-extending days)
    if (txId) {
      const existingTx = await env.LICENSES_KV.get(`tx:${txId}`, { type: 'json' });
      if (existingTx) {
        console.log(JSON.stringify({ event: 'mayar_webhook_duplicate', txId, code: existingTx.code }));
        return jsonResponse({ ok: true, duplicate: true, code: existingTx.code, planId: existingTx.planId });
      }
    }

    // 5. Look up existing active license by email or WhatsApp to ethically stack days on renewal
    let existing = null;
    if (email) existing = await env.LICENSES_KV.get(`email:${email}`, { type: 'json' });
    if (!existing && whatsapp) existing = await env.LICENSES_KV.get(`wa:${whatsapp}`, { type: 'json' });

    const plan = detectPlanFromMayarData({
      ...data,
      productName: data.productName || data.product_name || data.product?.name || data.description,
      amount: data.amount || data.totalAmount || data.nettAmount || 0
    });
    const now = new Date();
    const invoiceSuffix = txId ? txId.replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase() : generateActivationCode().slice(-4);
    const invoiceNo = `SRKIN-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${invoiceSuffix}`;

    const merged = mergeLicenseUpgrade(existing, plan, {
      code: existing?.code || generateActivationCode(),
      email,
      whatsapp,
      teacherName,
      amountPaid: Number(data.amount || data.totalAmount || data.nettAmount || plan.price),
      invoiceNo,
      transactionId: txId || invoiceNo
    });

    merged.signature = await signLicenseRecord(merged, env.LICENSE_SIGNING_SECRET);

    // Persist under email, WhatsApp, activation code, idempotency tx key, and non-PII diagnostic meta
    const serialized = JSON.stringify(merged);
    const writes = [
      env.LICENSES_KV.put(`code:${merged.code}`, serialized),
      env.LICENSES_KV.put('_meta:last_webhook', JSON.stringify({
        at: new Date().toISOString(),
        event: eventName || 'payment.received',
        ok: true,
        planId: merged.planId
      }))
    ];
    if (email) writes.push(env.LICENSES_KV.put(`email:${email}`, serialized));
    if (whatsapp) writes.push(env.LICENSES_KV.put(`wa:${whatsapp}`, serialized));
    if (txId) writes.push(env.LICENSES_KV.put(`tx:${txId}`, serialized));
    await Promise.all(writes);

    console.log(JSON.stringify({
      event: 'mayar_license_issued',
      planId: merged.planId,
      invoiceNo: merged.invoiceNo,
      hasEmail: Boolean(email),
      hasWa: Boolean(whatsapp),
      expiresAt: merged.expiresAt
    }));

    return jsonResponse({
      ok: true,
      planId: merged.planId,
      planName: merged.planName,
      invoiceNo: merged.invoiceNo,
      code: merged.code,
      expiresAt: merged.expiresAt
    });
  } catch (err) {
    console.error(JSON.stringify({
      event: 'mayar_webhook_error',
      error: err instanceof Error ? err.message : String(err)
    }));
    return jsonResponse({ ok: false, error: 'Internal server error' }, 500);
  }
}

export async function onRequestGet() {
  return jsonResponse({ ok: true, endpoint: 'SorakIN. Mayar.id Webhook Listener (POST only)' }, 200);
}
