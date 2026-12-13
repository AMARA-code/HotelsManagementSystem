import { NextResponse } from 'next/server'
import {
  createDiningServiceClient,
  parseHotelId,
  requireDiningStaff,
  validDiningHotel,
} from '@/lib/dining/server'

export async function GET(request: Request) {
  if (!(await requireDiningStaff())) {
    return NextResponse.json({ error: 'An active admin or staff session is required.' }, { status: 401 })
  }
  const hotelId = parseHotelId(new URL(request.url).searchParams.get('hotelId'))
  if (!hotelId) return NextResponse.json({ error: 'Select a valid hotel branch.' }, { status: 400 })

  try {
    const hotel = await validDiningHotel(hotelId)
    return NextResponse.json({ settings: hotel })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Settings could not be loaded.' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  if (!(await requireDiningStaff())) {
    return NextResponse.json({ error: 'An active admin or staff session is required.' }, { status: 401 })
  }

  try {
    const body = await request.json() as Record<string, unknown>
    const hotelId = parseHotelId(body.hotelId)
    const diningIntro = String(body.diningIntro ?? '').trim()
    const notificationEmail = String(body.reservationNotificationEmail ?? '').trim()
    if (!hotelId) return NextResponse.json({ error: 'Select a valid hotel branch.' }, { status: 400 })
    if (diningIntro.length > 10000) {
      return NextResponse.json({ error: 'Dining introduction must be 10,000 characters or fewer.' }, { status: 400 })
    }
    if (notificationEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(notificationEmail)) {
      return NextResponse.json({ error: 'Enter a valid reservation notification email.' }, { status: 400 })
    }

    await validDiningHotel(hotelId)
    const db = createDiningServiceClient()
    const { data, error } = await db
      .from('hotels')
      .update({
        dining_intro: diningIntro || null,
        reservation_notification_email: notificationEmail || null,
      })
      .eq('hotel_id', hotelId)
      .select('hotel_id, hotel_name, city, email, dining_intro, reservation_notification_email')
      .maybeSingle()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    if (!data) return NextResponse.json({ error: 'Hotel branch was not found.' }, { status: 404 })
    return NextResponse.json({ settings: data })
  } catch (error) {
    console.error('[dining/settings]', error)
    return NextResponse.json({ error: 'Branch dining settings could not be saved.' }, { status: 500 })
  }
}
