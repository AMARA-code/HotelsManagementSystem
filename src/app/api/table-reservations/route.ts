import { NextResponse } from 'next/server'
import { addTableReservation, getGuestForms, setRecordStatus } from '@/lib/guest-forms/store'
import { guestEmailLayout, sendGuestEmail } from '@/lib/email/sendGuestEmail'
import { BRAND_NAME } from '@/lib/constants/brand'

export async function GET() {
  const store = await getGuestForms()
  return NextResponse.json({ tables: store.tables })
}

export async function POST(req: Request) {
  const body = await req.json()
  if (!body.email || !body.firstName || !body.restaurant || !body.date) {
    return NextResponse.json({ error: 'Please complete the required fields.' }, { status: 400 })
  }
  const item = await addTableReservation({
    hotelSlug: body.hotelSlug,
    hotelName: body.hotelName,
    restaurant: body.restaurant,
    mealTime: body.mealTime,
    guests: body.guests,
    allergies: body.allergies ?? '',
    firstName: body.firstName,
    lastName: body.lastName,
    email: body.email,
    phone: body.phone,
    date: body.date,
    time: body.time,
    comments: body.comments ?? '',
    offers: Boolean(body.offers),
  })

  await sendGuestEmail(
    item.email,
    `Table request received – ${item.id} | ${BRAND_NAME}`,
    guestEmailLayout(
      'Table request received',
      `<p>Dear ${item.firstName},</p>
       <p>We have received your table request at <strong>${item.restaurant}</strong>, ${item.hotelName}.</p>
       <p>Date: ${item.date}<br/>Time: ${item.time}<br/>Party: ${item.guests}<br/>Reference: ${item.id}</p>
       <p>Our restaurant team will confirm shortly. You will receive another email once the table is confirmed.</p>`
    )
  )

  return NextResponse.json({ ok: true, id: item.id })
}

export async function PATCH(req: Request) {
  const { id, status } = await req.json()
  const item = await setRecordStatus('tables', id, status)
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (status === 'confirmed') {
    await sendGuestEmail(
      item.email,
      `Table confirmed – ${item.id} | ${BRAND_NAME}`,
      guestEmailLayout(
        'Your table is confirmed',
        `<p>Dear ${item.firstName},</p>
         <p>Your table at <strong>${item.restaurant}</strong> is confirmed.</p>
         <p>${item.date} at ${item.time} · ${item.guests} guests<br/>Reference: ${item.id}</p>
         <p>We look forward to welcoming you to ${item.hotelName}.</p>`
      )
    )
  }
  return NextResponse.json({ ok: true, item })
}
