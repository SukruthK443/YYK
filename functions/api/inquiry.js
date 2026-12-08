/**
 * Cloudflare Pages Function: POST /api/inquiry
 * Delivers Yajnavalkya Yoga Kendra contact form submissions via Resend.
 *
 * Required Cloudflare Pages environment variable (Secret):
 *   RESEND_API_KEY    — API key from https://resend.com
 *
 * Optional Cloudflare Pages environment variables:
 *   INQUIRY_TO_EMAIL   — Recipient email (default: sumathikrishnamurti@gmail.com)
 *   INQUIRY_FROM_EMAIL — Verified sender (default: Yajnavalkya Yoga Kendra <inquiries@yyk.co.in>)
 */

const DEFAULT_TO_EMAIL = 'sumathikrishnamurti@gmail.com';
const DEFAULT_FROM_EMAIL = 'Yajnavalkya Yoga Kendra <inquiries@yyk.co.in>';

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function parsePayload(request) {
  const contentType = (request.headers.get('content-type') || '').toLowerCase();

  if (contentType.includes('application/json')) {
    return await request.json();
  }

  const formData = await request.formData();
  return Object.fromEntries(formData.entries());
}

export async function onRequestPost(context) {
  const { request, env } = context;

  let payload;
  try {
    payload = await parsePayload(request);
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid request body.' }, 400);
  }

  // Honeypot check: silently succeed for bots without sending email
  const botField = String(payload['bot-field'] || '').trim();
  if (botField) {
    return jsonResponse({ ok: true });
  }

  const name = String(payload.name || '').trim();
  const phone = String(payload.phone || '').trim() || 'Not provided';
  const email = String(payload.email || '').trim();
  const batch = String(payload.batch || '').trim() || 'Flexible / Any';
  const interest = String(payload.interest || '').trim() || 'General Inquiry';
  const message = String(payload.message || '').trim();

  if (!name || !email || !message) {
    return jsonResponse(
      { ok: false, error: 'Please fill in your name, email address, and message.' },
      400
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonResponse({ ok: false, error: 'Please enter a valid email address.' }, 400);
  }

  if (!env.RESEND_API_KEY) {
    console.error('Missing RESEND_API_KEY environment variable.');
    return jsonResponse({ ok: false, error: 'Email service is not configured.' }, 503);
  }

  const toEmail = env.INQUIRY_TO_EMAIL || DEFAULT_TO_EMAIL;
  const fromEmail = env.INQUIRY_FROM_EMAIL || DEFAULT_FROM_EMAIL;

  const textBody = [
    'Namaste,',
    '',
    'A new inquiry was submitted via yyk.co.in:',
    '',
    `Name: ${name}`,
    `Phone: ${phone}`,
    `Email: ${email}`,
    `Preferred Batch: ${batch}`,
    `Focus Area: ${interest}`,
    '',
    'Message:',
    message
  ].join('\n');

  const htmlBody = `
    <div style="font-family: Georgia, serif; color: #231B15; max-width: 600px; margin: 0 auto; padding: 24px; background: #FFFDF9; border: 1px solid #E8DCCB; border-radius: 8px;">
      <p style="margin: 0 0 8px; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: #B85D36;">Yajnavalkya Yoga Kendra · New Inquiry</p>
      <h2 style="margin: 0 0 18px; font-size: 22px; color: #231B15;">Namaste, a new inquiry arrived from yyk.co.in</h2>
      <table style="width: 100%; border-collapse: collapse; font-family: Arial, sans-serif; font-size: 14px; margin-bottom: 18px;">
        <tr><td style="padding: 8px 0; color: #7A5B47; width: 140px;"><strong>Name</strong></td><td style="padding: 8px 0;">${escapeHtml(name)}</td></tr>
        <tr><td style="padding: 8px 0; color: #7A5B47;"><strong>Phone</strong></td><td style="padding: 8px 0;">${escapeHtml(phone)}</td></tr>
        <tr><td style="padding: 8px 0; color: #7A5B47;"><strong>Email</strong></td><td style="padding: 8px 0;"><a href="mailto:${escapeHtml(email)}" style="color: #B85D36;">${escapeHtml(email)}</a></td></tr>
        <tr><td style="padding: 8px 0; color: #7A5B47;"><strong>Preferred Batch</strong></td><td style="padding: 8px 0;">${escapeHtml(batch)}</td></tr>
        <tr><td style="padding: 8px 0; color: #7A5B47;"><strong>Focus Area</strong></td><td style="padding: 8px 0;">${escapeHtml(interest)}</td></tr>
      </table>
      <div style="padding: 14px 16px; background: #FBF6EE; border-left: 3px solid #B85D36; font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6;">
        <strong style="display: block; margin-bottom: 6px; color: #7A5B47;">Message</strong>
        ${escapeHtml(message).replace(/\n/g, '<br>')}
      </div>
    </div>
  `;

  try {
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: email,
        subject: `YYK Inquiry from ${name} (${interest})`,
        text: textBody,
        html: htmlBody
      })
    });

    if (!resendRes.ok) {
      const errText = await resendRes.text();
      console.error('Resend API error:', resendRes.status, errText);
      return jsonResponse({ ok: false, error: 'Could not deliver inquiry email.' }, 502);
    }

    return jsonResponse({ ok: true });
  } catch (err) {
    console.error('Inquiry delivery failed:', err);
    return jsonResponse({ ok: false, error: 'Network error delivering inquiry.' }, 502);
  }
}
