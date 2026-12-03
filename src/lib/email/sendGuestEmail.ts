import { Resend } from 'resend'
import { BRAND_EMAIL_FROM, BRAND_NAME } from '@/lib/constants/brand'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function sendGuestEmail(to: string, subject: string, html: string) {
  const { error } = await resend.emails.send({
    from: BRAND_EMAIL_FROM,
    to: [to],
    subject,
    html,
  })
  if (error) {
    console.error('[email]', error)
    return { sent: false, error: error.message }
  }
  return { sent: true as const }
}

export function guestEmailLayout(title: string, body: string) {
  return `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background:#f5f0eb;font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;background:#f5f0eb;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;">
        <tr>
          <td style="background:#2d1a0a;padding:32px 40px;text-align:center;">
            <p style="margin:0;font-size:11px;letter-spacing:0.28em;text-transform:uppercase;color:#c9905a;">${BRAND_NAME}</p>
            <h1 style="margin:10px 0 0;font-size:28px;color:#f5ede3;font-weight:400;">${title}</h1>
          </td>
        </tr>
        <tr><td style="padding:28px 40px;color:#3f2f22;font-size:15px;line-height:1.7;">${body}</td></tr>
        <tr>
          <td style="padding:16px 40px 28px;font-size:12px;color:#8a7468;">
            ${BRAND_NAME} · Karachi · Islamabad · Lahore
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
}
