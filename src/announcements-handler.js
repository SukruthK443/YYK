/**
 * Cloudflare Worker API handlers for:
 *   - Announcements CRUD + Poster binary storage (via KV binding: env.YYK_DATA)
 *   - Saved Poster Studio presets (synced across devices via KV)
 *   - Secret Admin PIN auth (env.ADMIN_PIN, HttpOnly HMAC cookie)
 *   - Automated Email Newsletter (subscribe, unsubscribe, Resend Batch broadcast)
 */

import {
  clearSessionCookie,
  createSessionCookie,
  createUnsubscribeToken,
  verifyPinWithRateLimit,
  verifySession,
  verifyUnsubscribeToken
} from './auth.js';
import { buildNewsletterEmail, buildWelcomeEmail, escapeHtml } from './email-templates.js';

const DEFAULT_FROM_EMAIL = 'Yajnavalkya Yoga Kendra <inquiries@yyk.co.in>';
const MAX_POSTER_BYTES = 2 * 1024 * 1024; // 2 MB binary cap
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      ...extraHeaders
    }
  });
}

function publicJson(body, maxAge = 30) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': `public, max-age=${maxAge}`
    }
  });
}

function todayIST() {
  // Compute current YYYY-MM-DD in Asia/Kolkata (+05:30)
  const now = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return now.toISOString().slice(0, 10);
}

function isExpired(notice) {
  if (!notice || !notice.expiresAt) return false;
  return String(notice.expiresAt).slice(0, 10) < todayIST();
}

function getFromEmail(env) {
  return env.NEWSLETTER_FROM_EMAIL || env.INQUIRY_FROM_EMAIL || DEFAULT_FROM_EMAIL;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function cleanId(prefix) {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

function decodeDataUrl(dataUrl) {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''));
  if (!match) return null;
  const contentType = match[1];
  if (!ALLOWED_MIME.has(contentType)) return null;
  const bin = atob(match[2]);
  if (bin.length > MAX_POSTER_BYTES) {
    return { error: 'Poster image is larger than 2 MB. Please compress or use JPEG format.' };
  }
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { contentType, bytes };
}

async function kvGetList(env, key) {
  if (!env.YYK_DATA) return [];
  const data = await env.YYK_DATA.get(key, 'json');
  return Array.isArray(data) ? data : [];
}

async function kvSetList(env, key, list) {
  await env.YYK_DATA.put(key, JSON.stringify(list));
}

function requireKV(env) {
  if (!env.YYK_DATA) {
    return json(
      { ok: false, code: 'KV_MISSING', error: 'Cloudflare KV binding "YYK_DATA" is not connected yet.' },
      503
    );
  }
  return null;
}

async function requireAuth(request, env) {
  const ok = await verifySession(request, env);
  if (!ok) return json({ ok: false, error: 'Please sign in with your PIN first.' }, 401);
  return null;
}

function buildWhatsAppUrl(notice) {
  const lines = [
    'Namaste Yajnavalkya Yoga Kendra,',
    '',
    `I would like to know more about: *${notice.title || 'Announcement'}*`,
    notice.eventDate ? `Date: ${notice.eventDate}` : '',
    notice.eventTime ? `Time: ${notice.eventTime}` : ''
  ].filter(Boolean).join('\n');
  return `https://wa.me/919241381238?text=${encodeURIComponent(lines)}`;
}

async function sendResendBatch(env, messages) {
  if (!env.RESEND_API_KEY) {
    return { ok: false, sent: 0, error: 'RESEND_API_KEY is not configured.' };
  }
  if (!messages.length) {
    return { ok: true, sent: 0 };
  }

  let sent = 0;
  for (let i = 0; i < messages.length; i += 100) {
    const chunk = messages.slice(i, i + 100);
    const res = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(chunk)
    });
    if (!res.ok) {
      const errText = await res.text();
      console.error('Resend batch error:', res.status, errText);
      return { ok: sent > 0, sent, error: `Email delivery failed (${res.status}).` };
    }
    sent += chunk.length;
  }
  return { ok: true, sent };
}

async function broadcastToSubscribers(request, env, { subject, badge, heading, message, eventDate, eventTime, mode, posterUrl, showWhatsApp, noticeId }) {
  const subs = (await kvGetList(env, 'subscribers')).filter(s => s.status === 'active');
  if (!subs.length) {
    return { ok: true, sent: 0, note: 'No active subscribers yet.' };
  }

  const origin = new URL(request.url).origin;
  const fromEmail = getFromEmail(env);
  const fullPosterUrl = posterUrl
    ? (posterUrl.startsWith('http') ? posterUrl : `${origin}${posterUrl}`)
    : '';
  const waUrl = showWhatsApp ? buildWhatsAppUrl({ title: heading, eventDate, eventTime }) : '';

  const messages = await Promise.all(subs.map(async (sub) => {
    const token = await createUnsubscribeToken(env, sub.email);
    const unsubscribeUrl = `${origin}/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}`;
    const built = buildNewsletterEmail({
      subject,
      badge,
      heading,
      message,
      eventDate,
      eventTime,
      mode,
      posterUrl: fullPosterUrl,
      waUrl,
      ctaUrl: `${origin}/announcements`,
      ctaLabel: 'View on yyk.co.in',
      unsubscribeUrl
    });
    return {
      from: fromEmail,
      to: [sub.email],
      subject: built.subject,
      text: built.text,
      html: built.html,
      headers: {
        'List-Unsubscribe': `<${unsubscribeUrl}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'
      }
    };
  }));

  const result = await sendResendBatch(env, messages);

  // Save log regardless of partial failure so Mom sees history
  const logs = await kvGetList(env, 'newsletters');
  logs.unshift({
    id: cleanId('nl'),
    subject: subject || heading,
    heading,
    noticeId: noticeId || '',
    sentCount: result.sent,
    totalTargets: subs.length,
    ok: result.ok,
    error: result.error || '',
    sentAt: new Date().toISOString()
  });
  await kvSetList(env, 'newsletters', logs.slice(0, 50));
  return result;
}

function unsubscribePageHtml(heading, bodyText, actionHtml = '') {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow">
  <title>${escapeHtml(heading)} — Yajnavalkya Yoga Kendra</title>
  <style>
    body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center; padding:24px;
      background:#FBF6EE; color:#231B15; font-family:'Segoe UI', system-ui, sans-serif; }
    .card { max-width:460px; width:100%; background:#FFFDF9; border:1px solid rgba(189,153,87,0.4);
      border-radius:16px; padding:36px 28px; text-align:center; box-shadow:0 10px 30px rgba(35,27,21,0.08); }
    img { width:58px; height:58px; border-radius:50%; border:1.5px solid #BD9957; padding:3px; margin:0 auto 12px; display:block; }
    h1 { font-family:Georgia, serif; font-size:28px; font-weight:500; margin:0 0 10px; }
    p { font-size:15px; line-height:1.6; color:#4A392E; margin:0 0 22px; }
    a.btn { display:inline-block; padding:11px 24px; border-radius:999px; background:#B85D36; color:#fff;
      text-decoration:none; font-size:13px; font-weight:700; letter-spacing:0.08em; text-transform:uppercase; }
  </style>
</head>
<body>
  <div class="card">
    <img src="https://yyk.co.in/YYK_logo.png" alt="YYK">
    <h1>${escapeHtml(heading)}</h1>
    <p>${escapeHtml(bodyText)}</p>
    ${actionHtml || '<a class="btn" href="/">Back to yyk.co.in</a>'}
  </div>
</body>
</html>`;
}

function sanitizeNoticeType(t) {
  if (t === 'holiday' || t === 'special' || t === 'note') return t;
  return 'note';
}

function getNoticeBadgeLabel(notice, noteFallback = 'Kendra Update') {
  const custom = String(notice?.badge || notice?.posterMeta?.badge || '').trim();
  if (custom) return custom;
  if (notice?.type === 'holiday') return 'Holiday Notice';
  if (notice?.type === 'special') return 'Special Class';
  return noteFallback;
}

export async function handleApiRequest(request, env, url) {
  const path = url.pathname;
  const method = request.method.toUpperCase();

  // ---------------- PUBLIC: ANNOUNCEMENTS ----------------
  if (path === '/api/announcements' && method === 'GET') {
    if (!env.YYK_DATA) {
      return publicJson({ ok: true, storageReady: false, notices: [] }, 60);
    }
    const all = await kvGetList(env, 'notices');
    const visible = all
      .filter(n => n.active && !isExpired(n))
      .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
    return publicJson({ ok: true, storageReady: true, notices: visible }, 30);
  }

  // ---------------- PUBLIC: POSTER BINARY ----------------
  if (path.startsWith('/api/poster/') && method === 'GET') {
    if (!env.YYK_DATA) return new Response('Not Found', { status: 404 });
    const id = path.slice('/api/poster/'.length).replace(/[^a-zA-Z0-9_-]/g, '');
    if (!id) return new Response('Not Found', { status: 404 });
    const obj = await env.YYK_DATA.getWithMetadata(`poster:${id}`, 'arrayBuffer');
    if (!obj || !obj.value) return new Response('Not Found', { status: 404 });
    return new Response(obj.value, {
      status: 200,
      headers: {
        'Content-Type': (obj.metadata && obj.metadata.contentType) || 'image/png',
        'Cache-Control': 'public, max-age=86400'
      }
    });
  }

  // ---------------- PUBLIC: NEWSLETTER SUBSCRIBE ----------------
  if (path === '/api/newsletter/subscribe' && method === 'POST') {
    const kvErr = requireKV(env);
    if (kvErr) return kvErr;
    const body = await readJson(request);
    if (!body) return json({ ok: false, error: 'Invalid request body.' }, 400);
    if (String(body['bot-field'] || '').trim()) return json({ ok: true });

    const email = String(body.email || '').trim().toLowerCase();
    const name = String(body.name || '').trim().slice(0, 80);
    if (!isValidEmail(email)) {
      return json({ ok: false, error: 'Please enter a valid email address.' }, 400);
    }

    const subs = await kvGetList(env, 'subscribers');
    const existing = subs.find(s => s.email === email);
    const alreadyActive = existing && existing.status === 'active';

    if (existing) {
      existing.status = 'active';
      if (name) existing.name = name;
      existing.updatedAt = new Date().toISOString();
    } else {
      subs.unshift({
        email,
        name,
        status: 'active',
        source: 'website',
        subscribedAt: new Date().toISOString()
      });
    }
    await kvSetList(env, 'subscribers', subs);

    // Send Welcome email only to new or re-subscribing addresses
    if (!alreadyActive && env.RESEND_API_KEY) {
      try {
        const origin = url.origin;
        const token = await createUnsubscribeToken(env, email);
        const unsubscribeUrl = `${origin}/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}`;
        const welcome = buildWelcomeEmail({ name, unsubscribeUrl });
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${env.RESEND_API_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            from: getFromEmail(env),
            to: [email],
            subject: welcome.subject,
            text: welcome.text,
            html: welcome.html,
            headers: {
              'List-Unsubscribe': `<${unsubscribeUrl}>`,
              'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'
            }
          })
        });
      } catch (err) {
        console.warn('Welcome email failed:', err);
      }
    }

    return json({ ok: true, alreadyActive });
  }

  // ---------------- PUBLIC: NEWSLETTER UNSUBSCRIBE ----------------
  if (path === '/api/newsletter/unsubscribe' && (method === 'GET' || method === 'POST')) {
    const token = url.searchParams.get('token') || '';
    const email = await verifyUnsubscribeToken(env, token);
    if (!email) {
      return new Response(
        unsubscribePageHtml('Link Expired or Invalid', 'We could not verify this unsubscribe link. Call or WhatsApp +91 92413 81238 if you need help.'),
        { status: 400, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      );
    }
    if (env.YYK_DATA) {
      const subs = await kvGetList(env, 'subscribers');
      const found = subs.find(s => s.email === email);
      if (found) {
        found.status = 'unsubscribed';
        found.unsubAt = new Date().toISOString();
        await kvSetList(env, 'subscribers', subs);
      }
    }
    if (method === 'POST') return new Response('Unsubscribed', { status: 200 });
    return new Response(
      unsubscribePageHtml('Unsubscribed Gently', `${email} has been removed from Yajnavalkya Yoga Kendra email updates. You can always rejoin from our homepage.`),
      { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }

  // ---------------- ADMIN AUTH ----------------
  if (path === '/api/admin/session' && method === 'GET') {
    const authenticated = await verifySession(request, env);
    return json({
      ok: true,
      authenticated,
      storageReady: Boolean(env.YYK_DATA),
      resendReady: Boolean(env.RESEND_API_KEY),
      pinConfigured: Boolean(env.ADMIN_PIN)
    });
  }

  if (path === '/api/admin/login' && method === 'POST') {
    const body = await readJson(request);
    if (!body) return json({ ok: false, error: 'Invalid request.' }, 400);
    const check = await verifyPinWithRateLimit(request, env, body.pin);
    if (!check.ok) return json({ ok: false, error: check.error }, check.status);
    const cookie = await createSessionCookie(request, env);
    return json({ ok: true }, 200, { 'Set-Cookie': cookie });
  }

  if (path === '/api/admin/logout' && method === 'POST') {
    return json({ ok: true }, 200, { 'Set-Cookie': clearSessionCookie(request) });
  }

  // ---------------- PROTECTED ADMIN ROUTES ----------------
  if (path.startsWith('/api/admin/')) {
    const authErr = await requireAuth(request, env);
    if (authErr) return authErr;

    // Notices CRUD
    if (path === '/api/admin/notices' && method === 'GET') {
      if (!env.YYK_DATA) return json({ ok: true, storageReady: false, notices: [] });
      const list = await kvGetList(env, 'notices');
      return json({
        ok: true,
        storageReady: true,
        notices: list.map(n => ({ ...n, expired: isExpired(n) }))
      });
    }

    if (path === '/api/admin/notices' && method === 'POST') {
      const kvErr = requireKV(env);
      if (kvErr) return kvErr;
      const body = await readJson(request);
      if (!body || !String(body.title || '').trim()) {
        return json({ ok: false, error: 'Please enter a headline.' }, 400);
      }

      const id = cleanId('n');
      let posterUrl = '';
      if (body.posterDataUrl) {
        const decoded = decodeDataUrl(body.posterDataUrl);
        if (!decoded) return json({ ok: false, error: 'Invalid poster image format.' }, 400);
        if (decoded.error) return json({ ok: false, error: decoded.error }, 413);
        await env.YYK_DATA.put(`poster:${id}`, decoded.bytes, { metadata: { contentType: decoded.contentType } });
        posterUrl = `/api/poster/${id}`;
      }

      const list = await kvGetList(env, 'notices');
      const pinned = Boolean(body.pinned);
      if (pinned) list.forEach(x => { x.pinned = false; });

      const notice = {
        id,
        type: sanitizeNoticeType(body.type),
        badge: String(body.badge || '').trim().slice(0, 60),
        title: String(body.title).trim().slice(0, 140),
        message: String(body.message || body.title).trim().slice(0, 1200),
        eventDate: String(body.eventDate || '').slice(0, 20),
        eventTime: String(body.eventTime || '').trim().slice(0, 80),
        mode: String(body.mode || '').trim().slice(0, 80),
        expiresAt: String(body.expiresAt || '').slice(0, 20),
        pinned,
        active: body.active !== false,
        showWhatsApp: Boolean(body.showWhatsApp),
        posterUrl,
        posterMeta: body.posterMeta && typeof body.posterMeta === 'object' ? body.posterMeta : null,
        createdAt: new Date().toISOString()
      };

      list.unshift(notice);
      await kvSetList(env, 'notices', list);

      let newsletterResult = null;
      if (body.sendNewsletter && notice.active) {
        const badgeLabel = getNoticeBadgeLabel(notice, 'Kendra Update');
        const subjectPrefix = getNoticeBadgeLabel(notice, 'YYK Update');
        newsletterResult = await broadcastToSubscribers(request, env, {
          subject: `${subjectPrefix}: ${notice.title}`,
          badge: badgeLabel,
          heading: notice.title,
          message: notice.message,
          eventDate: notice.eventDate,
          eventTime: notice.eventTime,
          mode: notice.mode,
          posterUrl: notice.posterUrl,
          showWhatsApp: notice.showWhatsApp,
          noticeId: notice.id
        });
      }

      return json({ ok: true, notice, newsletterResult });
    }

    if (path.startsWith('/api/admin/notices/') && method === 'PUT') {
      const kvErr = requireKV(env);
      if (kvErr) return kvErr;
      const id = path.slice('/api/admin/notices/'.length).replace(/[^a-zA-Z0-9_-]/g, '');
      const body = await readJson(request);
      if (!body) return json({ ok: false, error: 'Invalid body.' }, 400);

      const list = await kvGetList(env, 'notices');
      const idx = list.findIndex(n => n.id === id);
      if (idx === -1) return json({ ok: false, error: 'Notice not found.' }, 404);

      const existing = list[idx];
      let posterUrl = existing.posterUrl || '';

      if (body.removePoster) {
        await env.YYK_DATA.delete(`poster:${id}`);
        posterUrl = '';
      } else if (body.posterDataUrl) {
        const decoded = decodeDataUrl(body.posterDataUrl);
        if (!decoded) return json({ ok: false, error: 'Invalid poster image format.' }, 400);
        if (decoded.error) return json({ ok: false, error: decoded.error }, 413);
        await env.YYK_DATA.put(`poster:${id}`, decoded.bytes, { metadata: { contentType: decoded.contentType } });
        posterUrl = `/api/poster/${id}?v=${Date.now()}`;
      }

      const nextPinned = typeof body.pinned === 'boolean' ? body.pinned : existing.pinned;
      if (nextPinned) list.forEach(x => { x.pinned = false; });

      const updated = {
        ...existing,
        type: body.type ? sanitizeNoticeType(body.type) : existing.type,
        badge: typeof body.badge === 'string' ? body.badge.trim().slice(0, 60) : (existing.badge || ''),
        title: typeof body.title === 'string' ? body.title.trim().slice(0, 140) : existing.title,
        message: typeof body.message === 'string' ? body.message.trim().slice(0, 1200) : existing.message,
        eventDate: typeof body.eventDate === 'string' ? body.eventDate.slice(0, 20) : existing.eventDate,
        eventTime: typeof body.eventTime === 'string' ? body.eventTime.trim().slice(0, 80) : existing.eventTime,
        mode: typeof body.mode === 'string' ? body.mode.trim().slice(0, 80) : existing.mode,
        expiresAt: typeof body.expiresAt === 'string' ? body.expiresAt.slice(0, 20) : existing.expiresAt,
        pinned: nextPinned,
        active: typeof body.active === 'boolean' ? body.active : existing.active,
        showWhatsApp: typeof body.showWhatsApp === 'boolean' ? body.showWhatsApp : Boolean(existing.showWhatsApp),
        posterUrl,
        posterMeta: body.posterMeta !== undefined ? body.posterMeta : existing.posterMeta,
        updatedAt: new Date().toISOString()
      };

      list[idx] = updated;
      await kvSetList(env, 'notices', list);
      return json({ ok: true, notice: updated });
    }

    if (path.startsWith('/api/admin/notices/') && method === 'DELETE') {
      const kvErr = requireKV(env);
      if (kvErr) return kvErr;
      const id = path.slice('/api/admin/notices/'.length).replace(/[^a-zA-Z0-9_-]/g, '');
      const list = await kvGetList(env, 'notices');
      const next = list.filter(n => n.id !== id);
      await kvSetList(env, 'notices', next);
      await env.YYK_DATA.delete(`poster:${id}`);
      return json({ ok: true });
    }

    // Poster Presets CRUD
    if (path === '/api/admin/presets' && method === 'GET') {
      if (!env.YYK_DATA) return json({ ok: true, storageReady: false, presets: [] });
      const presets = await kvGetList(env, 'presets');
      return json({ ok: true, storageReady: true, presets });
    }

    if (path === '/api/admin/presets' && method === 'POST') {
      const kvErr = requireKV(env);
      if (kvErr) return kvErr;
      const body = await readJson(request);
      if (!body || !String(body.name || '').trim() || !body.config) {
        return json({ ok: false, error: 'Preset name and style config required.' }, 400);
      }
      const presets = await kvGetList(env, 'presets');
      const preset = {
        id: cleanId('pr'),
        name: String(body.name).trim().slice(0, 60),
        config: body.config,
        createdAt: new Date().toISOString()
      };
      presets.unshift(preset);
      await kvSetList(env, 'presets', presets.slice(0, 30));
      return json({ ok: true, preset });
    }

    if (path.startsWith('/api/admin/presets/') && method === 'DELETE') {
      const kvErr = requireKV(env);
      if (kvErr) return kvErr;
      const id = path.slice('/api/admin/presets/'.length).replace(/[^a-zA-Z0-9_-]/g, '');
      const presets = await kvGetList(env, 'presets');
      await kvSetList(env, 'presets', presets.filter(p => p.id !== id));
      return json({ ok: true });
    }

    // Newsletter Admin
    if (path === '/api/admin/newsletter' && method === 'GET') {
      if (!env.YYK_DATA) {
        return json({ ok: true, storageReady: false, subscribers: [], activeCount: 0, logs: [] });
      }
      const subscribers = await kvGetList(env, 'subscribers');
      const logs = await kvGetList(env, 'newsletters');
      const activeCount = subscribers.filter(s => s.status === 'active').length;
      return json({ ok: true, storageReady: true, subscribers, activeCount, totalCount: subscribers.length, logs });
    }

    if (path === '/api/admin/newsletter/subscribers' && method === 'POST') {
      const kvErr = requireKV(env);
      if (kvErr) return kvErr;
      const body = await readJson(request);
      const email = String(body?.email || '').trim().toLowerCase();
      const name = String(body?.name || '').trim().slice(0, 80);
      if (!isValidEmail(email)) return json({ ok: false, error: 'Please enter a valid email.' }, 400);
      const subs = await kvGetList(env, 'subscribers');
      const found = subs.find(s => s.email === email);
      if (found) {
        found.status = 'active';
        if (name) found.name = name;
      } else {
        subs.unshift({ email, name, status: 'active', source: 'admin', subscribedAt: new Date().toISOString() });
      }
      await kvSetList(env, 'subscribers', subs);
      return json({ ok: true });
    }

    if (path === '/api/admin/newsletter/subscribers' && method === 'DELETE') {
      const kvErr = requireKV(env);
      if (kvErr) return kvErr;
      const body = await readJson(request);
      const email = String(body?.email || '').trim().toLowerCase();
      const subs = await kvGetList(env, 'subscribers');
      await kvSetList(env, 'subscribers', subs.filter(s => s.email !== email));
      return json({ ok: true });
    }

    if (path === '/api/admin/newsletter/send' && method === 'POST') {
      const kvErr = requireKV(env);
      if (kvErr) return kvErr;
      const body = await readJson(request);
      if (!body) return json({ ok: false, error: 'Invalid request.' }, 400);

      if (body.noticeId) {
        const list = await kvGetList(env, 'notices');
        const notice = list.find(n => n.id === body.noticeId);
        if (!notice) return json({ ok: false, error: 'Notice not found.' }, 404);
        const badgeLabel = getNoticeBadgeLabel(notice, 'Kendra Update');
        const subjectPrefix = getNoticeBadgeLabel(notice, 'YYK Update');
        const res = await broadcastToSubscribers(request, env, {
          subject: String(body.subject || `${subjectPrefix}: ${notice.title}`).trim(),
          badge: badgeLabel,
          heading: notice.title,
          message: notice.message,
          eventDate: notice.eventDate,
          eventTime: notice.eventTime,
          mode: notice.mode,
          posterUrl: notice.posterUrl,
          showWhatsApp: Boolean(notice.showWhatsApp),
          noticeId: notice.id
        });
        return json(res, res.ok ? 200 : 502);
      }

      const subject = String(body.subject || '').trim();
      const heading = String(body.heading || subject).trim();
      const message = String(body.message || '').trim();
      if (!subject || !message) {
        return json({ ok: false, error: 'Subject and message are required.' }, 400);
      }
      const res = await broadcastToSubscribers(request, env, {
        subject,
        badge: String(body.badge || 'Kendra Newsletter').trim(),
        heading,
        message,
        showWhatsApp: Boolean(body.showWhatsApp)
      });
      return json(res, res.ok ? 200 : 502);
    }

    return json({ ok: false, error: 'Not found.' }, 404);
  }

  return json({ ok: false, error: 'Not found.' }, 404);
}
