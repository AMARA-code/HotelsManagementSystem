import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { ensureBookingInvoice } from '@/lib/invoice/ensureBookingInvoice'
import { createClient } from '@/lib/supabase/server'

const resend = new Resend(process.env.RESEND_API_KEY)

// ── helpers ────────────────────────────────────────────────────────────────
const fmt = (n: number) =>
  new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 }).format(n)

const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString('en-PK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })

type EmailPaymentStatus = 'PAID' | 'PARTIALLY PAID' | 'UNPAID'

function escapeEmailHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] ?? character)
}

function buildInvoiceSummaryTable(data: {
  invoiceNo: string
  paymentStatus: EmailPaymentStatus
  nights: number
  ratePerNight: number
  roomCharges: number
  taxAmount: number
  discountAmount: number
  totalAmount: number
  paidAmount: number
  balanceDue: number
}) {
  const statusColor = data.paymentStatus === 'PAID'
    ? '#15803d'
    : data.paymentStatus === 'PARTIALLY PAID'
      ? '#b45309'
      : '#b91c1c'
  const discountRow = data.discountAmount > 0
    ? `<tr><td style="padding:12px 18px;border-bottom:1px solid #eee4d8;font-family:Arial,sans-serif;font-size:13px;color:#15803d;">Online discount</td><td align="right" style="padding:12px 18px;border-bottom:1px solid #eee4d8;font-family:Arial,sans-serif;font-size:13px;font-weight:bold;color:#15803d;">− ${fmt(data.discountAmount)}</td></tr>`
    : ''
  return `<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="border-collapse:collapse;border:1px solid #e8d2b8;background:#fffdf9;">
    <tr><td colspan="2" style="padding:16px 18px;background:#3f2f22;color:#fff;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;">Invoice ${escapeEmailHtml(data.invoiceNo)}</td></tr>
    <tr><td style="padding:12px 18px;border-bottom:1px solid #eee4d8;font-family:Arial,sans-serif;font-size:13px;color:#6b5444;">Room · ${fmt(data.ratePerNight)} × ${data.nights} night${data.nights === 1 ? '' : 's'}</td><td align="right" style="padding:12px 18px;border-bottom:1px solid #eee4d8;font-family:Arial,sans-serif;font-size:13px;font-weight:bold;color:#3f2f22;">${fmt(data.roomCharges)}</td></tr>
    <tr><td style="padding:12px 18px;border-bottom:1px solid #eee4d8;font-family:Arial,sans-serif;font-size:13px;color:#6b5444;">Tax (16%)</td><td align="right" style="padding:12px 18px;border-bottom:1px solid #eee4d8;font-family:Arial,sans-serif;font-size:13px;font-weight:bold;color:#3f2f22;">${fmt(data.taxAmount)}</td></tr>
    ${discountRow}
    <tr><td style="padding:12px 18px;border-bottom:1px solid #eee4d8;font-family:Arial,sans-serif;font-size:13px;color:#6b5444;">Payment status</td><td align="right" style="padding:12px 18px;border-bottom:1px solid #eee4d8;font-family:Arial,sans-serif;font-size:13px;font-weight:bold;color:${statusColor};">${data.paymentStatus}</td></tr>
    <tr><td style="padding:12px 18px;border-bottom:1px solid #eee4d8;font-family:Arial,sans-serif;font-size:13px;color:#6b5444;">Invoice total</td><td align="right" style="padding:12px 18px;border-bottom:1px solid #eee4d8;font-family:Arial,sans-serif;font-size:13px;font-weight:bold;color:#3f2f22;">${fmt(data.totalAmount)}</td></tr>
    <tr><td style="padding:12px 18px;border-bottom:1px solid #eee4d8;font-family:Arial,sans-serif;font-size:13px;color:#6b5444;">Amount paid</td><td align="right" style="padding:12px 18px;border-bottom:1px solid #eee4d8;font-family:Arial,sans-serif;font-size:13px;font-weight:bold;color:#3f2f22;">${fmt(data.paidAmount)}</td></tr>
    <tr><td style="padding:12px 18px;font-family:Arial,sans-serif;font-size:13px;font-weight:bold;color:#3f2f22;">Balance due</td><td align="right" style="padding:12px 18px;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;color:${data.balanceDue > 0 ? '#b91c1c' : '#15803d'};">${fmt(data.balanceDue)}</td></tr>
  </table>`
}

// ── Unpaid confirmation email ──────────────────────────────────────────────
function buildUnpaidConfirmationEmail(data: {
  guestName: string
  confirmationNo: string
  hotelName: string
  hotelCity: string
  roomTypeName: string
  checkIn: string
  checkOut: string
  nights: number
  adults: number
  children: number
  invoiceSummary: string
  specialRequests: string | null
  logoUrl: string
}): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>Booking Confirmed – Grand Azure</title>
</head>
<body style="margin:0;padding:0;background:#f5f0eb;font-family:'Georgia',serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f0eb;padding:40px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- Header -->
        <tr>
          <td style="background:#1a0f07;border-radius:20px 20px 0 0;padding:40px 40px 32px;text-align:center;">
            <img src="${data.logoUrl}" alt="Grand Azure" width="72" height="72" style="display:block;margin:0 auto 14px;" />
            <p style="margin:0 0 4px;font-size:11px;letter-spacing:0.3em;text-transform:uppercase;color:#c9905a;font-family:Arial,sans-serif;">Grand Azure Hotel Group</p>
            <h1 style="margin:0;font-size:32px;color:#f5ede3;font-weight:400;letter-spacing:0.05em;">Booking Confirmed</h1>
            <p style="margin:16px 0 0;font-size:13px;color:#a07050;font-family:Arial,sans-serif;">Your stay has been confirmed by our team</p>
            <table align="center" width="60" cellpadding="0" cellspacing="0" role="presentation" style="margin:24px auto 0;border-collapse:collapse;"><tr><td height="2" style="height:2px;background:#D4722A;font-size:0;line-height:0;">&nbsp;</td></tr></table>
          </td>
        </tr>

        <!-- Confirmation badge -->
        <tr>
          <td style="background:#ffffff;padding:28px 40px 20px;text-align:center;">
            <p style="margin:0 0 6px;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#b07a56;font-family:Arial,sans-serif;">Confirmation Number</p>
            <p style="margin:0;font-size:28px;font-weight:700;color:#D4722A;letter-spacing:0.06em;font-family:Arial,sans-serif;">${escapeEmailHtml(data.confirmationNo)}</p>
          </td>
        </tr>

        <!-- Greeting -->
        <tr>
          <td style="background:#ffffff;padding:0 40px 24px;">
            <p style="margin:0;font-size:16px;color:#3f2f22;line-height:1.7;">Dear <strong>${escapeEmailHtml(data.guestName)}</strong>,</p>
            <p style="margin:12px 0 0;font-size:15px;color:#6b5444;line-height:1.7;">
              We are delighted to confirm your reservation at <strong>${escapeEmailHtml(data.hotelName)}</strong>.
              Our team looks forward to welcoming you and ensuring an exceptional stay.
            </p>
          </td>
        </tr>

        <!-- Stay details -->
        <tr>
          <td style="background:#ffffff;padding:0 40px 28px;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#fffdf9;border:1px solid #e8d2b8;border-radius:16px;overflow:hidden;">
              <tr><td style="padding:20px 24px 16px;border-bottom:1px solid #f0dece;">
                <p style="margin:0;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#b07a56;font-family:Arial,sans-serif;">Stay Details</p>
              </td></tr>
              <tr><td style="padding:16px 24px 0;">
                <table width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td width="50%" style="padding-bottom:14px;vertical-align:top;">
                      <p style="margin:0 0 4px;font-size:11px;color:#b07a56;text-transform:uppercase;letter-spacing:0.1em;font-family:Arial,sans-serif;">Property</p>
                      <p style="margin:0;font-size:14px;font-weight:700;color:#3f2f22;">${escapeEmailHtml(data.hotelName)}</p>
                      <p style="margin:2px 0 0;font-size:12px;color:#8b5a3c;">${escapeEmailHtml(data.hotelCity)}, Pakistan</p>
                    </td>
                    <td width="50%" style="padding-bottom:14px;vertical-align:top;">
                      <p style="margin:0 0 4px;font-size:11px;color:#b07a56;text-transform:uppercase;letter-spacing:0.1em;font-family:Arial,sans-serif;">Room Type</p>
                      <p style="margin:0;font-size:14px;font-weight:700;color:#3f2f22;">${escapeEmailHtml(data.roomTypeName)}</p>
                    </td>
                  </tr>
                  <tr>
                    <td width="50%" style="padding-bottom:14px;vertical-align:top;">
                      <p style="margin:0 0 4px;font-size:11px;color:#b07a56;text-transform:uppercase;letter-spacing:0.1em;font-family:Arial,sans-serif;">Check-In</p>
                      <p style="margin:0;font-size:13px;font-weight:600;color:#3f2f22;">${fmtDate(data.checkIn)}</p>
                      <p style="margin:2px 0 0;font-size:11px;color:#8b5a3c;">From 3:00 PM</p>
                    </td>
                    <td width="50%" style="padding-bottom:14px;vertical-align:top;">
                      <p style="margin:0 0 4px;font-size:11px;color:#b07a56;text-transform:uppercase;letter-spacing:0.1em;font-family:Arial,sans-serif;">Check-Out</p>
                      <p style="margin:0;font-size:13px;font-weight:600;color:#3f2f22;">${fmtDate(data.checkOut)}</p>
                      <p style="margin:2px 0 0;font-size:11px;color:#8b5a3c;">Until 12:00 PM</p>
                    </td>
                  </tr>
                  <tr>
                    <td width="50%" style="padding-bottom:14px;vertical-align:top;">
                      <p style="margin:0 0 4px;font-size:11px;color:#b07a56;text-transform:uppercase;letter-spacing:0.1em;font-family:Arial,sans-serif;">Duration</p>
                      <p style="margin:0;font-size:14px;font-weight:700;color:#3f2f22;">${data.nights} Night${data.nights !== 1 ? 's' : ''}</p>
                    </td>
                    <td width="50%" style="padding-bottom:14px;vertical-align:top;">
                      <p style="margin:0 0 4px;font-size:11px;color:#b07a56;text-transform:uppercase;letter-spacing:0.1em;font-family:Arial,sans-serif;">Guests</p>
                      <p style="margin:0;font-size:14px;font-weight:700;color:#3f2f22;">${data.adults} Adult${data.adults !== 1 ? 's' : ''}${data.children > 0 ? ` + ${data.children} Child${data.children !== 1 ? 'ren' : ''}` : ''}</p>
                    </td>
                  </tr>
                </table>
              </td></tr>
            </table>
          </td>
        </tr>

        <!-- Invoice summary -->
        <tr>
          <td style="background:#ffffff;padding:0 40px 28px;">
            ${data.invoiceSummary}
          </td>
        </tr>

        ${data.specialRequests ? `
        <tr>
          <td style="background:#ffffff;padding:0 40px 28px;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#fffbf5;border:1px solid #f0dece;border-radius:16px;padding:20px 24px;">
              <tr><td>
                <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#b07a56;font-family:Arial,sans-serif;">Special Requests Noted</p>
                <p style="margin:0;font-size:13px;color:#6b5444;line-height:1.6;">${escapeEmailHtml(data.specialRequests)}</p>
              </td></tr>
            </table>
          </td>
        </tr>` : ''}

        <!-- Policies -->
        <tr>
          <td style="background:#ffffff;padding:0 40px 32px;">
            <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e8d2b8;border-radius:16px;overflow:hidden;">
              <tr style="background:#3f2f22;">
                <td style="padding:14px 20px;">
                  <p style="margin:0;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#c9905a;font-family:Arial,sans-serif;">Important Information</p>
                </td>
              </tr>
              <tr>
                <td style="padding:16px 20px;background:#fdf6ee;">
                  <p style="margin:0 0 8px;font-size:12px;color:#6b5444;line-height:1.7;">• Please present this confirmation and a valid CNIC / Passport at check-in.</p>
                  <p style="margin:0 0 8px;font-size:12px;color:#6b5444;line-height:1.7;">• Check-in time: 3:00 PM &nbsp;|&nbsp; Check-out time: 12:00 PM</p>
                  <p style="margin:0 0 8px;font-size:12px;color:#6b5444;line-height:1.7;">• For amendments or cancellations, please contact us at least 24 hours in advance.</p>
                  <p style="margin:0;font-size:12px;color:#6b5444;line-height:1.7;">• Payment is due at check-in unless otherwise arranged.</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#1a0f07;border-radius:0 0 20px 20px;padding:32px 40px;text-align:center;">
            <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#f5ede3;letter-spacing:0.1em;">Grand Azure Hotel Group</p>
            <p style="margin:0 0 4px;font-size:11px;color:#a07050;font-family:Arial,sans-serif;">Karachi &nbsp;·&nbsp; Lahore &nbsp;·&nbsp; Islamabad</p>
            <p style="margin:16px 0 0;font-size:11px;color:#6b4c30;font-family:Arial,sans-serif;">
              Questions? Reply to this email or visit <a href="https://grandazure.com" style="color:#D4722A;text-decoration:none;">grandazure.com</a>
            </p>
            <p style="margin:8px 0 0;font-size:10px;color:#4a3020;font-family:Arial,sans-serif;">© ${new Date().getFullYear()} Grand Azure Hotel Group. All rights reserved.</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`
}

// ── Paid confirmation email ────────────────────────────────────────────────
function buildPaidConfirmationEmail(data: {
  guestName: string
  confirmationNo: string
  hotelName: string
  hotelCity: string
  roomTypeName: string
  checkIn: string
  checkOut: string
  nights: number
  adults: number
  children: number
  paymentStatus: EmailPaymentStatus
  specialRequests: string | null
  invoiceSummary: string
  logoUrl: string
}): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>Booking Confirmed – Grand Azure</title>
</head>
<body style="margin:0;padding:0;background:#f5f0eb;font-family:'Georgia',serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f0eb;padding:40px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- Header — green tint for paid -->
        <tr>
          <td style="background:#0a1f12;border-radius:20px 20px 0 0;padding:40px 40px 32px;text-align:center;">
            <img src="${data.logoUrl}" alt="Grand Azure" width="72" height="72" style="display:block;margin:0 auto 14px;" />
            <p style="margin:0 0 4px;font-size:11px;letter-spacing:0.3em;text-transform:uppercase;color:#6ee7a0;font-family:Arial,sans-serif;">Grand Azure Hotel Group</p>
            <h1 style="margin:0;font-size:32px;color:#f5ede3;font-weight:400;letter-spacing:0.05em;">Booking Confirmed</h1>
            <table align="center" cellpadding="0" cellspacing="0" role="presentation" style="margin:16px auto 0;border-collapse:separate;"><tr><td style="background:${data.paymentStatus === 'PAID' ? '#15803d' : '#b45309'};border-radius:999px;padding:6px 20px;color:#fff;font-family:Arial,sans-serif;font-size:12px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;">${data.paymentStatus}</td></tr></table>
            <table align="center" width="60" cellpadding="0" cellspacing="0" role="presentation" style="margin:20px auto 0;border-collapse:collapse;"><tr><td height="2" style="height:2px;background:#6ee7a0;font-size:0;line-height:0;">&nbsp;</td></tr></table>
          </td>
        </tr>

        <!-- Confirmation badge -->
        <tr>
          <td style="background:#ffffff;padding:28px 40px 20px;text-align:center;">
            <p style="margin:0 0 6px;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#b07a56;font-family:Arial,sans-serif;">Confirmation Number</p>
            <p style="margin:0;font-size:28px;font-weight:700;color:#D4722A;letter-spacing:0.06em;font-family:Arial,sans-serif;">${escapeEmailHtml(data.confirmationNo)}</p>
          </td>
        </tr>

        <!-- Greeting -->
        <tr>
          <td style="background:#ffffff;padding:0 40px 24px;">
            <p style="margin:0;font-size:16px;color:#3f2f22;line-height:1.7;">Dear <strong>${escapeEmailHtml(data.guestName)}</strong>,</p>
            <p style="margin:12px 0 0;font-size:15px;color:#6b5444;line-height:1.7;">
              We are delighted to confirm your reservation at <strong>${escapeEmailHtml(data.hotelName)}</strong>.
              Please review your invoice summary below for the payment received and any remaining balance.
            </p>
          </td>
        </tr>

        <!-- Stay details -->
        <tr>
          <td style="background:#ffffff;padding:0 40px 28px;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#fffdf9;border:1px solid #e8d2b8;border-radius:16px;overflow:hidden;">
              <tr><td style="padding:20px 24px 16px;border-bottom:1px solid #f0dece;">
                <p style="margin:0;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#b07a56;font-family:Arial,sans-serif;">Stay Details</p>
              </td></tr>
              <tr><td style="padding:16px 24px 0;">
                <table width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td width="50%" style="padding-bottom:14px;vertical-align:top;">
                      <p style="margin:0 0 4px;font-size:11px;color:#b07a56;text-transform:uppercase;letter-spacing:0.1em;font-family:Arial,sans-serif;">Property</p>
                      <p style="margin:0;font-size:14px;font-weight:700;color:#3f2f22;">${escapeEmailHtml(data.hotelName)}</p>
                      <p style="margin:2px 0 0;font-size:12px;color:#8b5a3c;">${escapeEmailHtml(data.hotelCity)}, Pakistan</p>
                    </td>
                    <td width="50%" style="padding-bottom:14px;vertical-align:top;">
                      <p style="margin:0 0 4px;font-size:11px;color:#b07a56;text-transform:uppercase;letter-spacing:0.1em;font-family:Arial,sans-serif;">Room Type</p>
                      <p style="margin:0;font-size:14px;font-weight:700;color:#3f2f22;">${escapeEmailHtml(data.roomTypeName)}</p>
                    </td>
                  </tr>
                  <tr>
                    <td width="50%" style="padding-bottom:14px;vertical-align:top;">
                      <p style="margin:0 0 4px;font-size:11px;color:#b07a56;text-transform:uppercase;letter-spacing:0.1em;font-family:Arial,sans-serif;">Check-In</p>
                      <p style="margin:0;font-size:13px;font-weight:600;color:#3f2f22;">${fmtDate(data.checkIn)}</p>
                      <p style="margin:2px 0 0;font-size:11px;color:#8b5a3c;">From 3:00 PM</p>
                    </td>
                    <td width="50%" style="padding-bottom:14px;vertical-align:top;">
                      <p style="margin:0 0 4px;font-size:11px;color:#b07a56;text-transform:uppercase;letter-spacing:0.1em;font-family:Arial,sans-serif;">Check-Out</p>
                      <p style="margin:0;font-size:13px;font-weight:600;color:#3f2f22;">${fmtDate(data.checkOut)}</p>
                      <p style="margin:2px 0 0;font-size:11px;color:#8b5a3c;">Until 12:00 PM</p>
                    </td>
                  </tr>
                  <tr>
                    <td width="50%" style="padding-bottom:14px;vertical-align:top;">
                      <p style="margin:0 0 4px;font-size:11px;color:#b07a56;text-transform:uppercase;letter-spacing:0.1em;font-family:Arial,sans-serif;">Duration</p>
                      <p style="margin:0;font-size:14px;font-weight:700;color:#3f2f22;">${data.nights} Night${data.nights !== 1 ? 's' : ''}</p>
                    </td>
                    <td width="50%" style="padding-bottom:14px;vertical-align:top;">
                      <p style="margin:0 0 4px;font-size:11px;color:#b07a56;text-transform:uppercase;letter-spacing:0.1em;font-family:Arial,sans-serif;">Guests</p>
                      <p style="margin:0;font-size:14px;font-weight:700;color:#3f2f22;">${data.adults} Adult${data.adults !== 1 ? 's' : ''}${data.children > 0 ? ` + ${data.children} Child${data.children !== 1 ? 'ren' : ''}` : ''}</p>
                    </td>
                  </tr>
                </table>
              </td></tr>
            </table>
          </td>
        </tr>

        <!-- Invoice summary -->
        <tr>
          <td style="background:#ffffff;padding:0 40px 28px;">
            ${data.invoiceSummary}
          </td>
        </tr>

        ${data.specialRequests ? `
        <tr>
          <td style="background:#ffffff;padding:0 40px 28px;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#fffbf5;border:1px solid #f0dece;border-radius:16px;padding:20px 24px;">
              <tr><td>
                <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#b07a56;font-family:Arial,sans-serif;">Special Requests Noted</p>
                <p style="margin:0;font-size:13px;color:#6b5444;line-height:1.6;">${escapeEmailHtml(data.specialRequests)}</p>
              </td></tr>
            </table>
          </td>
        </tr>` : ''}

        <!-- Policies -->
        <tr>
          <td style="background:#ffffff;padding:0 40px 32px;">
            <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e8d2b8;border-radius:16px;overflow:hidden;">
              <tr style="background:#3f2f22;">
                <td style="padding:14px 20px;">
                  <p style="margin:0;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#c9905a;font-family:Arial,sans-serif;">Important Information</p>
                </td>
              </tr>
              <tr>
                <td style="padding:16px 20px;background:#fdf6ee;">
                  <p style="margin:0 0 8px;font-size:12px;color:#6b5444;line-height:1.7;">• Please present this email and a valid CNIC / Passport at check-in.</p>
                  <p style="margin:0 0 8px;font-size:12px;color:#6b5444;line-height:1.7;">• Check-in time: 3:00 PM &nbsp;|&nbsp; Check-out time: 12:00 PM</p>
                  <p style="margin:0 0 8px;font-size:12px;color:#6b5444;line-height:1.7;">• For amendments or cancellations, please contact us at least 24 hours in advance.</p>
                  <p style="margin:0;font-size:12px;color:#6b5444;line-height:1.7;">Please settle any remaining balance shown in the invoice summary at check-in.</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#1a0f07;border-radius:0 0 20px 20px;padding:32px 40px;text-align:center;">
            <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#f5ede3;letter-spacing:0.1em;">Grand Azure Hotel Group</p>
            <p style="margin:0 0 4px;font-size:11px;color:#a07050;font-family:Arial,sans-serif;">Karachi &nbsp;·&nbsp; Lahore &nbsp;·&nbsp; Islamabad</p>
            <p style="margin:16px 0 0;font-size:11px;color:#6b4c30;font-family:Arial,sans-serif;">
              Questions? Reply to this email or visit <a href="https://grandazure.com" style="color:#D4722A;text-decoration:none;">grandazure.com</a>
            </p>
            <p style="margin:8px 0 0;font-size:10px;color:#4a3020;font-family:Arial,sans-serif;">© ${new Date().getFullYear()} Grand Azure Hotel Group. All rights reserved.</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`
}

// ── POST handler ───────────────────────────────────────────────────────────
export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json()
    const bookingId = body && typeof body === 'object' && 'bookingId' in body
      ? body.bookingId
      : null

    if (
      (typeof bookingId !== 'number' && typeof bookingId !== 'string') ||
      String(bookingId).trim() === ''
    ) {
      return NextResponse.json({ error: 'bookingId is required' }, { status: 400 })
    }

    const supabase = await createClient()

    const { data: booking, error: fetchError } = await supabase
      .from('bookings')
      .select(`
        booking_id,
        confirmation_no,
        booking_status,
        invoice_email_sent_at,
        check_in_date,
        check_out_date,
        total_nights,
        adults,
        children,
        total_amount,
        tax_amount,
        discount_amount,
        discount_applied,
        advance_payment_amount,
        payment_method,
        payment_status,
        special_requests,
        guests (
          guest_id,
          first_name,
          last_name,
          email,
          phone
        ),
        hotels (
          hotel_id,
          hotel_name,
          city,
          address_line1,
          phone,
          email
        ),
        booking_rooms (
          room_id,
          rate_per_night,
          room_types (
            type_name
          )
        )
      `)
      .eq('booking_id', bookingId)
      .single()

    if (fetchError) {
      console.error('[confirm/route] Booking lookup failed:', fetchError)
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 })
    }
    if (!booking) return NextResponse.json({ error: 'Booking not found' }, { status: 404 })

    if (booking.invoice_email_sent_at) {
      return NextResponse.json({ success: true, emailSent: true, alreadySent: true })
    }

    const isPendingStatus =
      booking.booking_status === 'pending_approval' ||
      booking.booking_status === 'pending'
    const isConfirmed = booking.booking_status === 'confirmed'

    if (!isPendingStatus && !isConfirmed) {
      return NextResponse.json(
        { error: `Booking cannot be confirmed from status ${booking.booking_status}` },
        { status: 400 }
      )
    }

    const guest       = booking.guests as any
    const hotel       = booking.hotels as any
    const bookingRooms = booking.booking_rooms as any[]
    const roomTypeName = bookingRooms?.[0]?.room_types?.type_name ?? 'Deluxe Room'

    const guestName  = `${guest?.first_name ?? ''} ${guest?.last_name ?? ''}`.trim()
    const guestEmail = guest?.email

    if (!guestEmail) {
      return NextResponse.json({ success: true, emailSent: false, reason: 'No guest email on record' })
    }

    const configuredSite = process.env.NEXT_PUBLIC_SITE_URL?.trim()
    let siteUrl: URL
    try {
      siteUrl = configuredSite ? new URL(configuredSite) : request.nextUrl
    } catch {
      siteUrl = request.nextUrl
    }
    if (process.env.NODE_ENV === 'production' && siteUrl.protocol !== 'https:' && siteUrl.hostname !== 'localhost') {
      return NextResponse.json(
        { error: 'Set NEXT_PUBLIC_SITE_URL to the public HTTPS site address before sending confirmation emails' },
        { status: 500 }
      )
    }
    if (!process.env.RESEND_API_KEY?.trim()) {
      return NextResponse.json(
        { error: 'RESEND_API_KEY is missing. Add a valid Resend key to .env.local, then restart the dev server.' },
        { status: 500 }
      )
    }
    const logoUrl = new URL('/grand-azure-icon-premium.png', siteUrl).toString()

    const claimNow = new Date()
    const claimExpiredBefore = new Date(claimNow.getTime() - 10 * 60 * 1000).toISOString()
    const { data: claim, error: claimError } = await supabase
      .from('bookings')
      .update({ invoice_email_claimed_at: claimNow.toISOString() })
      .eq('booking_id', bookingId)
      .is('invoice_email_sent_at', null)
      .or(`invoice_email_claimed_at.is.null,invoice_email_claimed_at.lt.${claimExpiredBefore}`)
      .select('booking_id')
      .maybeSingle()

    if (claimError) {
      console.error('[confirm/route] Invoice email claim failed:', claimError)
      return NextResponse.json({ error: 'Failed to prepare confirmation email' }, { status: 500 })
    }
    if (!claim) {
      const { data: latestBooking, error: latestError } = await supabase
        .from('bookings')
        .select('invoice_email_sent_at')
        .eq('booking_id', bookingId)
        .maybeSingle()

      if (latestError) console.error('[confirm/route] Could not verify invoice email status:', latestError)
      if (latestBooking?.invoice_email_sent_at) {
        return NextResponse.json({ success: true, emailSent: true, alreadySent: true })
      }
      return NextResponse.json(
        { error: 'A confirmation email is already being sent; try again shortly' },
        { status: 409 }
      )
    }

    let ensuredInvoice: { invoice_no: string } | null = null
    try {
      ensuredInvoice = await ensureBookingInvoice({
        bookingId: Number(bookingId),
        confirmationNo: booking.confirmation_no,
        hotelId: hotel?.hotel_id,
        guestId: guest?.guest_id,
        checkIn: booking.check_in_date,
        totalAmount: Number(booking.total_amount ?? 0),
        taxAmount: Number(booking.tax_amount ?? 0),
        discountAmount: Number(booking.discount_amount ?? 0),
        paymentMethod: booking.payment_method,
        nights: Number(booking.total_nights ?? 1),
        ratePerNight: Number(bookingRooms?.[0]?.rate_per_night ?? 0),
        roomTypeName,
      })
    } catch (invoiceCreateError) {
      console.error('[confirm/route] Invoice creation failed:', invoiceCreateError)
      const { error: releaseError } = await supabase.from('bookings')
        .update({ invoice_email_claimed_at: null })
        .eq('booking_id', bookingId)
        .is('invoice_email_sent_at', null)
      if (releaseError) console.error('[confirm/route] Could not release email claim:', releaseError)
      const message = invoiceCreateError instanceof Error ? invoiceCreateError.message : 'Failed to create the booking invoice'
      return NextResponse.json({ error: message }, { status: 500 })
    }

    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .select('invoice_no, total_amount, paid_amount, balance_due')
      .eq('booking_id', bookingId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (invoiceError && !ensuredInvoice) {
      console.error('[confirm/route] Invoice lookup failed:', invoiceError)
      const { error: releaseError } = await supabase.from('bookings')
        .update({ invoice_email_claimed_at: null })
        .eq('booking_id', bookingId)
        .is('invoice_email_sent_at', null)
      if (releaseError) console.error('[confirm/route] Could not release email claim:', releaseError)
      return NextResponse.json({ error: 'Failed to load booking invoice' }, { status: 500 })
    }
    if (invoiceError) console.error('[confirm/route] Invoice lookup failed, using the invoice just created:', invoiceError)

    const asAmount = (value: number | string | null | undefined, fallback = 0) => {
      const amount = Number(value)
      return Number.isFinite(amount) ? Math.max(0, amount) : fallback
    }
    const totalAmount = asAmount(invoice?.total_amount ?? booking.total_amount)
    const paymentUnverified =
      booking.payment_status === 'pending' ||
      booking.payment_status === 'pending_verification'
    const recordedPaidAmount = invoice?.paid_amount == null
      ? asAmount(booking.advance_payment_amount)
      : asAmount(invoice.paid_amount)
    const paidAmount = paymentUnverified
      ? 0
      : Math.min(totalAmount, recordedPaidAmount)
    const balanceDue = paymentUnverified
      ? totalAmount
      : Math.max(
        invoice?.balance_due == null ? 0 : asAmount(invoice.balance_due),
        totalAmount - paidAmount
      )
    const paymentStatus: EmailPaymentStatus =
      totalAmount > 0 && paidAmount >= totalAmount && balanceDue <= 0
        ? 'PAID'
        : paidAmount > 0
          ? 'PARTIALLY PAID'
          : 'UNPAID'
    const taxAmount = asAmount(booking.tax_amount)
    const discountAmount = asAmount(booking.discount_amount)
    const nights = Math.max(1, Number(booking.total_nights) || 1)
    const roomCharges = Math.max(0, totalAmount + discountAmount - taxAmount)
    const storedRate = Number(bookingRooms?.[0]?.rate_per_night)
    const ratePerNight = storedRate > 0 ? storedRate : Math.round(roomCharges / nights)
    const invoiceSummary = buildInvoiceSummaryTable({
      invoiceNo: invoice?.invoice_no ?? ensuredInvoice?.invoice_no ?? `INV-${booking.confirmation_no}`,
      paymentStatus,
      nights,
      ratePerNight,
      roomCharges,
      taxAmount,
      discountAmount,
      totalAmount,
      paidAmount,
      balanceDue,
    })

    let html: string
    let subject: string

    if (paymentStatus !== 'UNPAID') {
      html = buildPaidConfirmationEmail({
        guestName,
        confirmationNo:  booking.confirmation_no,
        hotelName:       hotel?.hotel_name ?? 'Grand Azure Hotel',
        hotelCity:       hotel?.city       ?? 'Pakistan',
        roomTypeName,
        checkIn:         booking.check_in_date,
        checkOut:        booking.check_out_date,
        nights:          booking.total_nights,
        adults:          booking.adults,
        children:        booking.children,
        paymentStatus,
        specialRequests: booking.special_requests,
        invoiceSummary,
        logoUrl,
      })

      subject = `${paymentStatus === 'PAID' ? 'Paid' : 'Partially Paid'} & Confirmed – ${booking.confirmation_no} | Grand Azure Hotels`
    } else {
      html = buildUnpaidConfirmationEmail({
        guestName,
        confirmationNo:  booking.confirmation_no,
        hotelName:       hotel?.hotel_name ?? 'Grand Azure Hotel',
        hotelCity:       hotel?.city       ?? 'Pakistan',
        roomTypeName,
        checkIn:         booking.check_in_date,
        checkOut:        booking.check_out_date,
        nights:          booking.total_nights,
        adults:          booking.adults,
        children:        booking.children,
        invoiceSummary,
        specialRequests: booking.special_requests,
        logoUrl,
      })

      subject = `Booking Confirmed – ${booking.confirmation_no} | Grand Azure Hotels`
    }

    let emailError: { message: string } | null
    try {
      const { error } = await resend.emails.send({
        from:    'Grand Azure Hotels <bookings@grandazure.com>',
        to:      [guestEmail],
        subject,
        html,
      })
      emailError = error
    } catch (error) {
      const { error: releaseError } = await supabase.from('bookings')
        .update({ invoice_email_claimed_at: null })
        .eq('booking_id', bookingId)
        .is('invoice_email_sent_at', null)
      if (releaseError) console.error('[confirm/route] Could not release email claim:', releaseError)
      throw error
    }

    if (emailError) {
      console.error('[Resend] Email send failed:', emailError)
      const { error: releaseError } = await supabase.from('bookings')
        .update({ invoice_email_claimed_at: null })
        .eq('booking_id', bookingId)
        .is('invoice_email_sent_at', null)
      if (releaseError) console.error('[confirm/route] Could not release email claim:', releaseError)
      return NextResponse.json({
        success:    false,
        emailSent:  false,
        emailError: emailError.message,
      }, { status: 502 })
    }

    const { error: markerError } = await supabase
      .from('bookings')
      .update({
        booking_status: 'confirmed',
        invoice_email_sent_at: new Date().toISOString(),
        invoice_email_claimed_at: null,
      })
      .eq('booking_id', bookingId)
      .is('invoice_email_sent_at', null)

    if (markerError) {
      console.error('[confirm/route] Email sent but sent marker could not be saved:', markerError)
      return NextResponse.json(
        { error: 'Confirmation email was sent, but its sent marker could not be saved. Do not retry until checked.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, emailSent: true })

  } catch (err: unknown) {
    console.error('[confirm/route] Unhandled error:', err)
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}