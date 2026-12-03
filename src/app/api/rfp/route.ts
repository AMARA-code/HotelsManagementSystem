import { NextResponse } from 'next/server'
import { addEventRfp, getGuestForms, setRecordStatus } from '@/lib/guest-forms/store'
import { guestEmailLayout, sendGuestEmail } from '@/lib/email/sendGuestEmail'
import { BRAND_NAME } from '@/lib/constants/brand'

export async function GET() {
  const store = await getGuestForms()
  return NextResponse.json({ rfps: store.rfps })
}

export async function POST(req: Request) {
  const body = await req.json()
  if (!body.email || !body.firstName || !body.eventDate) {
    return NextResponse.json({ error: 'Please complete the required fields.' }, { status: 400 })
  }
  const item = await addEventRfp({
    hotelSlug: body.hotelSlug,
    hotelName: body.hotelName,
    title: body.title,
    firstName: body.firstName,
    lastName: body.lastName,
    email: body.email,
    phone: body.phone ?? '',
    country: body.country ?? '',
    eventType: body.eventType ?? '',
    eventDate: body.eventDate,
    company: body.company ?? '',
    participants: body.participants,
    accommodation: body.accommodation,
    contactBy: body.contactBy,
    comments: body.comments,
    offers: Boolean(body.offers),
  })

  await sendGuestEmail(
    item.email,
    `Proposal request received – ${item.id} | ${BRAND_NAME}`,
    guestEmailLayout(
      'Proposal request received',
      `<p>Dear ${item.firstName},</p>
       <p>Thank you for requesting a proposal for ${item.eventType || 'your event'} at ${item.hotelName}.</p>
       <p>Date: ${item.eventDate}<br/>Guests: ${item.participants}<br/>Reference: ${item.id}</p>
       <p>Our events team will review the brief and send a confirmation email once the proposal is confirmed.</p>`
    )
  )

  return NextResponse.json({ ok: true, id: item.id })
}

export async function PATCH(req: Request) {
  const { id, status } = await req.json()
  const item = await setRecordStatus('rfps', id, status)
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (status === 'confirmed') {
    await sendGuestEmail(
      item.email,
      `Event proposal confirmed – ${item.id} | ${BRAND_NAME}`,
      guestEmailLayout(
        'Your event is confirmed',
        `<p>Dear ${item.firstName},</p>
         <p>We are pleased to confirm your ${item.eventType || 'event'} at ${item.hotelName} on ${item.eventDate}.</p>
         <p>Reference: ${item.id}</p>
         <p>A colleague will follow up with the detailed proposal.</p>`
      )
    )
  }
  return NextResponse.json({ ok: true, item })
}
