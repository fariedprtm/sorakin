/**
 * SorakIN. — Shared Cryptographic & Mayar.id Billing Engine (Cloudflare Pages Functions)
 * Strictly follows Cloudflare Workers security patterns:
 * - Web Crypto SHA-256 + timingSafeEqual for secret verification
 * - crypto.getRandomValues for activation codes (never Math.random)
 * - Structured JSON logging & zero module-level mutable state
 */

export const PLAN_CATALOG = {
  monthly: {
    id: 'monthly',
    tier: 'silver',
    name: 'SorakIN Silver · Personal',
    price: 14999,
    days: 30
  },
  semester: {
    id: 'semester',
    tier: 'gold',
    name: 'SorakIN Gold · 1 Semester',
    price: 59999,
    days: 180
  },
  school: {
    id: 'school',
    tier: 'diamond',
    name: 'SorakIN Diamond · 1 Ruang Guru (30 Akun)',
    price: 199999,
    days: 180
  }
};

const TIER_RANK = { monthly: 1, semester: 2, school: 3 };
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Excludes 0/O/1/I for zero typo friction

export function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders
    }
  });
}

export function normalizeEmail(raw) {
  return String(raw || '').trim().toLowerCase();
}

export function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('62') && digits.length >= 10) return '0' + digits.slice(2);
  if (digits.startsWith('8') && digits.length >= 9) return '0' + digits;
  return digits;
}

export function normalizeCode(raw) {
  return String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
}

export async function timingSafeEqualStr(provided, expected) {
  if (!provided || !expected) return false;
  const enc = new TextEncoder();
  const [h1, h2] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(String(provided))),
    crypto.subtle.digest('SHA-256', enc.encode(String(expected)))
  ]);
  return crypto.subtle.timingSafeEqual(h1, h2);
}

export function generateActivationCode() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < 8; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `SRK-${out.slice(0, 4)}-${out.slice(4, 8)}`;
}

export async function signLicenseRecord(record, secret) {
  if (!secret) return null;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const canonical = [
    record.code || '',
    record.planId || '',
    record.email || '',
    record.whatsapp || '',
    record.expiresAt || '',
    record.invoiceNo || ''
  ].join('|');
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(canonical));
  return Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function detectPlanFromMayarData(data = {}) {
  const name = String(data.productName || data.product?.name || data.description || '').toLowerCase();
  const amount = Number(data.amount || data.nettAmount || 0);

  if (/\b(diamond|ruang\s*guru|sekolah|30\s*akun|30\s*guru)\b/.test(name) || amount >= 180000) {
    return PLAN_CATALOG.school;
  }
  if (/\b(gold|semester|6\s*bulan)\b/.test(name) || amount >= 50000) {
    return PLAN_CATALOG.semester;
  }
  return PLAN_CATALOG.monthly;
}

export function mergeLicenseUpgrade(existing, incomingPlan, details, nowMs = Date.now()) {
  const existingExpMs = existing?.expiresAt ? Date.parse(existing.expiresAt) : 0;
  const hasActiveTime = Number.isFinite(existingExpMs) && existingExpMs > nowMs;
  const baseMs = hasActiveTime ? existingExpMs : nowMs;
  const newExpiresAt = new Date(baseMs + incomingPlan.days * 86400000).toISOString();

  // Keep the higher tier if renewing/upgrading while active
  const existingRank = existing && hasActiveTime ? (TIER_RANK[existing.planId] || 0) : 0;
  const incomingRank = TIER_RANK[incomingPlan.id] || 1;
  const finalPlan = incomingRank >= existingRank
    ? incomingPlan
    : (PLAN_CATALOG[existing.planId] || incomingPlan);

  return {
    code: existing?.code || details.code || generateActivationCode(),
    planId: finalPlan.id,
    planName: finalPlan.name,
    tier: finalPlan.tier,
    email: details.email || existing?.email || '',
    whatsapp: details.whatsapp || existing?.whatsapp || '',
    teacherName: details.teacherName || existing?.teacherName || '',
    schoolName: details.schoolName || existing?.schoolName || '',
    amountPaid: Number(details.amountPaid) || finalPlan.price,
    invoiceNo: details.invoiceNo || existing?.invoiceNo || `SRKIN-MYR-${Date.now().toString().slice(-6)}`,
    transactionId: details.transactionId || existing?.transactionId || '',
    activatedAt: new Date(nowMs).toISOString(),
    expiresAt: newExpiresAt,
    provider: 'mayar.id',
    verified: true
  };
}

export function isLicenseActive(record, nowMs = Date.now()) {
  if (!record || !record.expiresAt) return false;
  const exp = Date.parse(record.expiresAt);
  return Number.isFinite(exp) && exp > nowMs;
}
