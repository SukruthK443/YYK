/**
 * Security & authentication helpers for Yajnavalkya Yoga Kendra (Cloudflare Worker).
 * Uses Web Crypto API (HMAC-SHA256 + timing-safe comparison).
 *
 * Required Cloudflare Secrets (NEVER commit secrets to git):
 *   - ADMIN_PIN        (4-8 digit secret code stored in Cloudflare)
 *   - SESSION_SECRET   (optional random 32+ char secret; derives from ADMIN_PIN + domain if omitted)
 */

const SESSION_COOKIE = 'yyk_desk_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 60 * 10; // 10 minutes

const encoder = new TextEncoder();

function base64UrlEncode(bytes) {
  let str = '';
  for (let i = 0; i < bytes.length; i++) str += String.fromCharCode(bytes[i]);
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function hmacSign(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return base64UrlEncode(new Uint8Array(sig));
}

export function timingSafeEqualStr(a, b) {
  const ab = encoder.encode(String(a || ''));
  const bb = encoder.encode(String(b || ''));
  const len = Math.max(ab.length, bb.length);
  let diff = ab.length ^ bb.length;
  for (let i = 0; i < len; i++) {
    diff |= (ab[i] || 0) ^ (bb[i] || 0);
  }
  return diff === 0;
}

function getSigningSecret(env) {
  if (env.SESSION_SECRET) return String(env.SESSION_SECRET);
  if (env.ADMIN_PIN) return `yyk-hmac-v1:${env.ADMIN_PIN}:${env.RESEND_API_KEY || 'local'}`;
  return '';
}

export function parseCookies(request) {
  const raw = request.headers.get('Cookie') || '';
  const map = {};
  raw.split(';').forEach(part => {
    const idx = part.indexOf('=');
    if (idx === -1) return;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) map[k] = v;
  });
  return map;
}

export async function createSessionCookie(request, env) {
  const secret = getSigningSecret(env);
  if (!secret) return '';
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const nonceBytes = new Uint8Array(12);
  crypto.getRandomValues(nonceBytes);
  const payload = `${exp}.${base64UrlEncode(nonceBytes)}`;
  const sig = await hmacSign(secret, payload);
  const token = `${payload}.${sig}`;
  const isHttps = new URL(request.url).protocol === 'https:';
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_TTL_SECONDS}${isHttps ? '; Secure' : ''}`;
}

export function clearSessionCookie(request) {
  const isHttps = new URL(request.url).protocol === 'https:';
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${isHttps ? '; Secure' : ''}`;
}

export async function verifySession(request, env) {
  const secret = getSigningSecret(env);
  if (!secret) return false;
  const token = parseCookies(request)[SESSION_COOKIE] || '';
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [expStr, nonce, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  const expected = await hmacSign(secret, `${expStr}.${nonce}`);
  return timingSafeEqualStr(sig, expected);
}

export async function verifyPinWithRateLimit(request, env, candidatePin) {
  const configuredPin = String(env.ADMIN_PIN || '').trim();
  if (!configuredPin) {
    return { ok: false, status: 503, error: 'ADMIN_PIN secret is not configured in Cloudflare.' };
  }

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const rlKey = `login_rl:${ip}`;

  if (env.YYK_DATA) {
    try {
      const raw = await env.YYK_DATA.get(rlKey, 'json');
      if (raw && raw.count >= MAX_LOGIN_ATTEMPTS && raw.until > Date.now()) {
        const mins = Math.max(1, Math.ceil((raw.until - Date.now()) / 60000));
        return { ok: false, status: 429, error: `Too many tries. Please wait ${mins} min and try again.` };
      }
    } catch {
      // Proceed even if KV rate limit check fails transiently
    }
  }

  if (timingSafeEqualStr(String(candidatePin || '').trim(), configuredPin)) {
    if (env.YYK_DATA) {
      try { await env.YYK_DATA.delete(rlKey); } catch {}
    }
    return { ok: true };
  }

  if (env.YYK_DATA) {
    try {
      const prev = (await env.YYK_DATA.get(rlKey, 'json')) || { count: 0, until: 0 };
      const count = prev.until > Date.now() ? prev.count + 1 : 1;
      await env.YYK_DATA.put(
        rlKey,
        JSON.stringify({ count, until: Date.now() + LOCKOUT_SECONDS * 1000 }),
        { expirationTtl: LOCKOUT_SECONDS }
      );
      const remaining = Math.max(0, MAX_LOGIN_ATTEMPTS - count);
      if (remaining === 0) {
        return { ok: false, status: 429, error: 'Too many wrong attempts. Locked for 10 minutes.' };
      }
      return { ok: false, status: 401, error: `Wrong code. ${remaining} ${remaining === 1 ? 'try' : 'tries'} left.` };
    } catch {
      return { ok: false, status: 401, error: 'Wrong code. Please try again.' };
    }
  }

  return { ok: false, status: 401, error: 'Wrong code. Please try again.' };
}

export async function createUnsubscribeToken(env, email) {
  const secret = getSigningSecret(env) || `yyk-unsub:${env.RESEND_API_KEY || 'dev'}`;
  const clean = String(email || '').trim().toLowerCase();
  const payload = base64UrlEncode(encoder.encode(clean));
  const sig = await hmacSign(secret, `unsub:${payload}`);
  return `${payload}.${sig}`;
}

export async function verifyUnsubscribeToken(env, token) {
  const secret = getSigningSecret(env) || `yyk-unsub:${env.RESEND_API_KEY || 'dev'}`;
  const parts = String(token || '').split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = await hmacSign(secret, `unsub:${payload}`);
  if (!timingSafeEqualStr(sig, expected)) return null;
  try {
    return new TextDecoder().decode(base64UrlDecode(payload));
  } catch {
    return null;
  }
}
