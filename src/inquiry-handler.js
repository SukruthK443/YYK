/**
 * Shared inquiry POST handler for Cloudflare Workers & Cloudflare Pages Functions.
 * Delivers Yajnavalkya Yoga Kendra contact form submissions via Resend.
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

export async function handleInquiryPost(request, env) {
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

  const htmlBody = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; background-color: #FBF6EE; color: #231B15; font-family: 'Nunito Sans', 'Segoe UI', Arial, sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #FBF6EE; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; background-color: #FFFDF9; border: 1px solid #E8D9C5; border-radius: 12px; overflow: hidden;">
          <tr>
            <td align="center" style="background-color: #17120E; padding: 32px 28px 26px; border-bottom: 3px solid #B85D36;">
              <img src="https://yyk.co.in/YYK_logo.png" alt="Yajnavalkya Yoga Kendra" width="54" height="54" style="display: block; width: 54px; height: 54px; margin: 0 auto 12px; border-radius: 50%; border: 1px solid #BD9957;">
              <p style="margin: 0 0 6px; font-family: 'Nunito Sans', Arial, sans-serif; font-size: 11px; font-weight: 700; letter-spacing: 2.2px; text-transform: uppercase; color: #BD9957;">
                Yajnavalkya Yoga Kendra
              </p>
              <h1 style="margin: 0; font-family: 'Cormorant Garamond', Georgia, serif; font-size: 28px; font-weight: 600; line-height: 1.25; color: #FFFDF9;">
                New Sanctuary Inquiry
              </h1>
              <p style="margin: 8px 0 0; font-family: 'Cormorant Garamond', Georgia, serif; font-style: italic; font-size: 15px; color: #F2E5D3;">
                Soundarya Layout &middot; Bengaluru
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 28px 28px 8px;">
              <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.6; color: #2D251F;">
                Namaste, a new practitioner has reached out through <strong>yyk.co.in</strong>.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #FAF3EB; border: 1px solid #E8D9C5; border-radius: 8px;">
                <tr>
                  <td style="padding: 14px 18px;">
                    <p style="margin: 0 0 4px; font-size: 11px; font-weight: 700; letter-spacing: 1.4px; text-transform: uppercase; color: #B85D36;">At a Glance</p>
                    <p style="margin: 0; font-size: 14px; line-height: 1.5; color: #231B15;">
                      <strong>Batch:</strong> ${escapeHtml(batch)} &nbsp;&middot;&nbsp; <strong>Focus:</strong> ${escapeHtml(interest)}
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding: 18px 28px 8px;">
              <p style="margin: 0 0 10px; font-size: 11px; font-weight: 700; letter-spacing: 1.6px; text-transform: uppercase; color: #8E3E1E;">Practitioner Details</p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse: collapse; font-size: 14px;">
                <tr><td style="padding: 10px 0; width: 145px; color: #7A5B47; border-bottom: 1px solid #F2E5D3;"><strong>Name</strong></td><td style="padding: 10px 0; color: #231B15; border-bottom: 1px solid #F2E5D3;">${escapeHtml(name)}</td></tr>
                <tr><td style="padding: 10px 0; color: #7A5B47; border-bottom: 1px solid #F2E5D3;"><strong>Phone</strong></td><td style="padding: 10px 0; color: #231B15; border-bottom: 1px solid #F2E5D3;">${escapeHtml(phone)}</td></tr>
                <tr><td style="padding: 10px 0; color: #7A5B47; border-bottom: 1px solid #F2E5D3;"><strong>Email</strong></td><td style="padding: 10px 0; border-bottom: 1px solid #F2E5D3;"><a href="mailto:${escapeHtml(email)}" style="color: #B85D36; text-decoration: none; font-weight: 600;">${escapeHtml(email)}</a></td></tr>
                <tr><td style="padding: 10px 0; color: #7A5B47; border-bottom: 1px solid #F2E5D3;"><strong>Preferred Batch</strong></td><td style="padding: 10px 0; color: #231B15; border-bottom: 1px solid #F2E5D3;">${escapeHtml(batch)}</td></tr>
                <tr><td style="padding: 10px 0; color: #7A5B47;"><strong>Focus Area</strong></td><td style="padding: 10px 0; color: #231B15;">${escapeHtml(interest)}</td></tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding: 16px 28px 24px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #FAF3EB; border-left: 4px solid #B85D36; border-radius: 0 8px 8px 0;">
                <tr>
                  <td style="padding: 16px 18px;">
                    <p style="margin: 0 0 8px; font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: #8E3E1E;">Message / Health Background</p>
                    <p style="margin: 0; font-size: 14px; line-height: 1.65; color: #231B15;">${escapeHtml(message).replace(/\n/g, '<br>')}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding: 0 28px 32px;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="center" style="background-color: #B85D36; border-radius: 6px;">
                    <a href="mailto:${escapeHtml(email)}?subject=${encodeURIComponent('Re: Your Inquiry at Yajnavalkya Yoga Kendra')}" style="display: inline-block; padding: 12px 24px; font-family: 'Nunito Sans', Arial, sans-serif; font-size: 13px; font-weight: 700; letter-spacing: 0.8px; text-transform: uppercase; color: #FFFDF9; text-decoration: none;">
                      Reply to ${escapeHtml(name)}
                    </a>
                  </td>
                  <td width="12"></td>
                  <td align="center" style="border: 1px solid #BD9957; border-radius: 6px; background-color: #FFFDF9;">
                    <a href="https://yyk.co.in" style="display: inline-block; padding: 11px 20px; font-family: 'Nunito Sans', Arial, sans-serif; font-size: 13px; font-weight: 700; letter-spacing: 0.8px; text-transform: uppercase; color: #2E2219; text-decoration: none;">
                      Visit yyk.co.in
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="background-color: #231B15; padding: 22px 24px; border-top: 1px solid #3B2E24;">
              <p style="margin: 0 0 6px; font-size: 18px; color: #CFA245; line-height: 1;">&#2384;</p>
              <p style="margin: 0 0 4px; font-family: 'Cormorant Garamond', Georgia, serif; font-size: 16px; font-weight: 600; color: #FFFDF9;">Yajnavalkya Yoga Kendra</p>
              <p style="margin: 0; font-size: 12px; line-height: 1.6; color: #F2E5D3;">
                #667, Soundarya Layout, Bengaluru, Karnataka 560073<br>
                Mon &ndash; Fri: 5:30 AM &middot; 10:30 AM &middot; 5:30 PM &nbsp;|&nbsp;
                <a href="tel:+919241381238" style="color: #E8C87A; text-decoration: none;">+91 92413 81238</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const inlineBody = {
    from: fromEmail,
    to: [toEmail],
    reply_to: email,
    subject: `YYK Inquiry from ${name} (${interest})`,
    text: textBody,
    html: htmlBody
  };

  async function sendViaResend(body) {
    return fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });
  }

  try {
    let resendRes;

    if (env.RESEND_TEMPLATE_ID) {
      resendRes = await sendViaResend({
        from: fromEmail,
        to: [toEmail],
        reply_to: email,
        subject: `YYK Inquiry from ${name} (${interest})`,
        template: {
          id: String(env.RESEND_TEMPLATE_ID).trim(),
          variables: {
            NAME: escapeHtml(name),
            PHONE: escapeHtml(phone),
            EMAIL: escapeHtml(email),
            BATCH: escapeHtml(batch),
            INTEREST: escapeHtml(interest),
            MESSAGE: escapeHtml(message).replace(/\n/g, '<br>')
          }
        }
      });

      if (!resendRes.ok) {
        const templateErr = await resendRes.text();
        console.warn('Resend template send failed, falling back to built-in HTML:', resendRes.status, templateErr);
        resendRes = await sendViaResend(inlineBody);
      }
    } else {
      resendRes = await sendViaResend(inlineBody);
    }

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
