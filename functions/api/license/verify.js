import {
  isLicenseActive,
  jsonResponse,
  normalizeCode,
  normalizeEmail,
  normalizePhone,
  signLicenseRecord
} from '../../../worker/mayar-core.js';

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    if (!env.LICENSES_KV) {
      return jsonResponse({ active: false, error: 'License storage not configured' }, 503);
    }

    let body = {};
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ active: false, error: 'Invalid JSON request' }, 400);
    }

    const code = normalizeCode(body.code);
    const email = normalizeEmail(body.email);
    const whatsapp = normalizePhone(body.whatsapp);

    if (!code && !email && !whatsapp) {
      return jsonResponse({
        active: false,
        error: 'Masukkan Email, Nomor WhatsApp, atau Kode Aktivasi (SRK-XXXX-XXXX) yang dipakai saat pembayaran.'
      }, 400);
    }

    let record = null;
    if (code) record = await env.LICENSES_KV.get(`code:${code}`, { type: 'json' });
    if (!record && email) record = await env.LICENSES_KV.get(`email:${email}`, { type: 'json' });
    if (!record && whatsapp) record = await env.LICENSES_KV.get(`wa:${whatsapp}`, { type: 'json' });

    if (!record) {
      return jsonResponse({
        active: false,
        status: 'not_found',
        message: 'Pembayaran belum terdeteksi di server. Jika baru saja scan QRIS, tunggu 5–10 detik lalu klik Cek Lagi.'
      }, 200);
    }

    if (!isLicenseActive(record)) {
      return jsonResponse({
        active: false,
        status: 'expired',
        expiresAt: record.expiresAt,
        message: 'Masa aktif paket Pro sudah berakhir. Silakan perpanjang untuk membuka akses penuh.'
      }, 200);
    }

    const signature = record.signature || await signLicenseRecord(record, env.LICENSE_SIGNING_SECRET);

    console.log(JSON.stringify({
      event: 'license_verified',
      planId: record.planId,
      invoiceNo: record.invoiceNo
    }));

    return jsonResponse({
      active: true,
      status: 'active',
      license: {
        code: record.code,
        planId: record.planId,
        planName: record.planName,
        tier: record.tier,
        teacherName: record.teacherName,
        schoolName: record.schoolName,
        email: record.email,
        whatsapp: record.whatsapp,
        amountPaid: record.amountPaid,
        invoiceNo: record.invoiceNo,
        activatedAt: record.activatedAt,
        expiresAt: record.expiresAt,
        provider: record.provider || 'mayar.id',
        signature
      }
    }, 200);
  } catch (err) {
    console.error(JSON.stringify({
      event: 'license_verify_error',
      error: err instanceof Error ? err.message : String(err)
    }));
    return jsonResponse({ active: false, error: 'Gagal memverifikasi lisensi.' }, 500);
  }
}
