/**
 * Branded HTML Email Templates for Yajnavalkya Yoga Kendra Newsletters.
 * Matches the sanctuary visual style of templates/inquiry-email.html.
 */

export function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapShell({ title, eyebrow, heading, subline, bodyInner, unsubscribeUrl }) {
  const unsubRow = unsubscribeUrl
    ? `<p style="margin: 12px 0 0; font-size: 11px; color: #BD9957;">
         Don’t wish to receive these updates?
         <a href="${escapeHtml(unsubscribeUrl)}" style="color: #E8C87A; text-decoration: underline;">Unsubscribe in one click</a>
       </p>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #FBF6EE; color: #231B15; font-family: 'Nunito Sans', 'Noto Sans Kannada', 'Segoe UI', Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #FBF6EE; padding: 30px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; background-color: #FFFDF9; border: 1px solid #E8D9C5; border-radius: 12px; overflow: hidden;">
          <!-- Dark Sanctuary Header -->
          <tr>
            <td align="center" style="background-color: #17120E; padding: 30px 26px 24px; border-bottom: 3px solid #B85D36;">
              <img src="https://yyk.co.in/YYK_logo.png" alt="Yajnavalkya Yoga Kendra" width="52" height="52" style="display: block; width: 52px; height: 52px; margin: 0 auto 12px; border-radius: 50%; border: 1px solid #BD9957; background-color: #FFFFFF;">
              <p style="margin: 0 0 6px; font-size: 11px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: #BD9957;">
                ${escapeHtml(eyebrow || 'Yajnavalkya Yoga Kendra')}
              </p>
              <h1 style="margin: 0; font-family: 'Cormorant Garamond', 'Noto Serif Kannada', Georgia, serif; font-size: 29px; font-weight: 600; line-height: 1.25; color: #FFFDF9;">
                ${escapeHtml(heading)}
              </h1>
              ${subline ? `<p style="margin: 8px 0 0; font-family: 'Cormorant Garamond', Georgia, serif; font-style: italic; font-size: 15px; color: #F2E5D3;">${escapeHtml(subline)}</p>` : ''}
            </td>
          </tr>

          <!-- Content -->
          ${bodyInner}

          <!-- Dark Footer -->
          <tr>
            <td align="center" style="background-color: #231B15; padding: 22px 24px; border-top: 1px solid #3B2E24;">
              <p style="margin: 0 0 6px; font-size: 18px; color: #CFA245; line-height: 1;">&#2384;</p>
              <p style="margin: 0 0 4px; font-family: 'Cormorant Garamond', Georgia, serif; font-size: 16px; font-weight: 600; color: #FFFDF9;">Yajnavalkya Yoga Kendra</p>
              <p style="margin: 0; font-size: 12px; line-height: 1.6; color: #F2E5D3;">
                #667, Soundarya Layout, Bengaluru, Karnataka 560073<br>
                Mon &ndash; Fri: 5:30 AM &middot; 10:30 AM &middot; 5:30 PM &nbsp;|&nbsp;
                <a href="tel:+919241381238" style="color: #E8C87A; text-decoration: none;">+91 92413 81238</a>
              </p>
              ${unsubRow}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildWelcomeEmail({ name, unsubscribeUrl }) {
  const greetingName = name ? escapeHtml(name) : 'Friend';
  const bodyInner = `
    <tr>
      <td style="padding: 30px 28px 26px;">
        <p style="margin: 0 0 14px; font-size: 16px; line-height: 1.65; color: #2D251F;">
          Namaste <strong>${greetingName}</strong>,
        </p>
        <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.7; color: #2D251F;">
          Thank you for joining the <strong>Yajnavalkya Yoga Kendra</strong> newsletter. You will gently receive only meaningful updates from Sumathi S — holiday notices, schedule updates, seasonal sessions, and occasional reflections on practice.
        </p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #FAF3EB; border-left: 4px solid #BD9957; border-radius: 0 8px 8px 0; margin: 18px 0 24px;">
          <tr>
            <td style="padding: 14px 18px;">
              <p style="margin: 0; font-family: 'Cormorant Garamond', Georgia, serif; font-style: italic; font-size: 17px; color: #8E3E1E;">
                &ldquo;Yoga is the journey of the self, through the self, to the self.&rdquo;
              </p>
            </td>
          </tr>
        </table>
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center">
          <tr>
            <td align="center" style="background-color: #B85D36; border-radius: 999px;">
              <a href="https://yyk.co.in/announcements" style="display: inline-block; padding: 12px 26px; font-size: 13px; font-weight: 700; letter-spacing: 0.9px; text-transform: uppercase; color: #FFFDF9; text-decoration: none;">
                View Current Notices
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>`;

  return {
    subject: 'Namaste — Welcome to Yajnavalkya Yoga Kendra Updates',
    text: `Namaste ${name || 'Friend'},\n\nThank you for subscribing to Yajnavalkya Yoga Kendra updates. You will receive holiday notices, schedule updates, and occasional special announcements from Sumathi S.\n\nCurrent notices: https://yyk.co.in/announcements\nUnsubscribe: ${unsubscribeUrl}`,
    html: wrapShell({
      title: 'Welcome — Yajnavalkya Yoga Kendra',
      eyebrow: 'Yajnavalkya Yoga Kendra',
      heading: 'Welcome to Our Updates',
      subline: 'Soundarya Layout · Bengaluru',
      bodyInner,
      unsubscribeUrl
    })
  };
}

export function buildNewsletterEmail({
  subject,
  badge,
  heading,
  message,
  eventDate,
  eventTime,
  mode,
  posterUrl,
  waUrl,
  ctaUrl = 'https://yyk.co.in/announcements',
  ctaLabel = 'Open Notice Board',
  unsubscribeUrl
}) {
  const safeMsg = escapeHtml(message || '').replace(/\n/g, '<br>');
  const metaParts = [
    eventDate ? `<strong>Date:</strong> ${escapeHtml(eventDate)}` : '',
    eventTime ? `<strong>Time:</strong> ${escapeHtml(eventTime)}` : '',
    mode ? `<strong>Mode:</strong> ${escapeHtml(mode)}` : ''
  ].filter(Boolean);

  const metaBox = metaParts.length
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #FAF3EB; border: 1px solid #E8D9C5; border-radius: 8px; margin: 18px 0;">
         <tr>
           <td style="padding: 14px 18px;">
             <p style="margin: 0; font-size: 14px; line-height: 1.65; color: #231B15;">
               ${metaParts.join(' &nbsp;&middot;&nbsp; ')}
             </p>
           </td>
         </tr>
       </table>`
    : '';

  const posterBlock = posterUrl
    ? `<div style="margin: 8px 0 20px; text-align: center;">
         <img src="${escapeHtml(posterUrl)}" alt="${escapeHtml(heading)}" style="max-width: 100%; width: 460px; height: auto; border-radius: 10px; border: 1px solid #E8D9C5; display: inline-block;">
       </div>`
    : '';

  const waBtn = waUrl
    ? `<td width="10"></td>
       <td align="center" style="border: 1.5px solid #128C7E; border-radius: 999px; background-color: #FFFFFF;">
         <a href="${escapeHtml(waUrl)}" style="display: inline-block; padding: 11px 22px; font-size: 12px; font-weight: 700; letter-spacing: 0.8px; text-transform: uppercase; color: #128C7E; text-decoration: none;">
           Message on WhatsApp
         </a>
       </td>`
    : '';

  const bodyInner = `
    <tr>
      <td style="padding: 28px 28px 26px;">
        ${posterBlock}
        <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.7; color: #2D251F;">
          ${safeMsg}
        </p>
        ${metaBox}
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin-top: 22px;">
          <tr>
            <td align="center" style="background-color: #B85D36; border-radius: 999px;">
              <a href="${escapeHtml(ctaUrl)}" style="display: inline-block; padding: 12px 24px; font-size: 12px; font-weight: 700; letter-spacing: 0.8px; text-transform: uppercase; color: #FFFDF9; text-decoration: none;">
                ${escapeHtml(ctaLabel)}
              </a>
            </td>
            ${waBtn}
          </tr>
        </table>
      </td>
    </tr>`;

  const textLines = [
    `${badge ? badge + ': ' : ''}${heading}`,
    '',
    message || '',
    '',
    eventDate ? `Date: ${eventDate}` : '',
    eventTime ? `Time: ${eventTime}` : '',
    mode ? `Mode: ${mode}` : '',
    '',
    `View online: ${ctaUrl}`,
    waUrl ? `WhatsApp: ${waUrl}` : '',
    '',
    `Unsubscribe: ${unsubscribeUrl}`
  ].filter(Boolean).join('\n');

  return {
    subject: subject || heading,
    text: textLines,
    html: wrapShell({
      title: heading,
      eyebrow: badge || 'Yajnavalkya Yoga Kendra',
      heading,
      subline: 'From Sumathi S · Soundarya Layout',
      bodyInner,
      unsubscribeUrl
    })
  };
}
