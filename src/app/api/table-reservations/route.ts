import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import {
  createDiningServiceClient,
  escapeDiningHtml,
  getDiningHotel,
  getHotelForSlug,
  hotelBranchSlug,
  parseHotelId,
  requireDiningStaff,
  type ReservationStatus,
} from '@/lib/dining/server'
import {
  listDiningReservations,
  updateDiningReservationStatus,
} from '@/lib/dining/reservations'
import { addTableReservation } from '@/lib/guest-forms/store'
import { guestEmailLayout, sendGuestEmail } from '@/lib/email/sendGuestEmail'
import { BRAND_NAME } from '@/lib/constants/brand'

function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function readCount(value: unknown, fallback: number) {
  const parsed = Number(value)
  return Number.isInteger(parsed) ? parsed : fallback
}

export async function GET(request: Request) {
  if (!(await requireDiningStaff())) {
    return NextResponse.json({ error: 'An active admin or staff session is required.' }, { status: 401 })
  }
  try {
    const hotelId = new URL(request.url).searchParams.get('hotelId')
    return NextResponse.json({ tables: await listDiningReservations(hotelId) })
  } catch (error) {
    console.error('[table-reservations] list failed:', error)
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Reservations could not be loaded.' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  let body: Record<string, unknown>
  try {
    body = await request.json() as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: 'The booking request could not be read.' }, { status: 400 })
  }

  if (String(body.website ?? body.companyWebsite ?? '').trim()) {
    return NextResponse.json({ ok: true, id: 'received' })
  }

  const restaurantName = String(body.restaurant ?? body.restaurantName ?? '').trim()
  const mealTime = String(body.mealTime ?? '').trim()
  const firstName = String(body.firstName ?? '').trim()
  const lastName = String(body.lastName ?? '').trim()
  const email = String(body.email ?? '').trim().toLowerCase()
  const phone = String(body.phone ?? '').trim()
  const date = String(body.date ?? body.reservationDate ?? '').trim()
  const time = String(body.time ?? body.reservationTime ?? '').trim()
  const guests = String(body.guests ?? '').trim()
  const hasSeparateCounts = body.adults !== undefined || body.children !== undefined
  const adults = readCount(body.adults, hasSeparateCounts ? 0 : Math.max(1, Number(guests.match(/\d+/)?.[0] ?? 1)))
  const children = readCount(body.children, 0)
  const allergies = String(body.allergies ?? body.allergyDiet ?? '').trim()
  const comments = String(body.comments ?? '').trim()
  const consent = body.consent === true || body.privacy === true
  const offers = body.offers === true || body.offersOptIn === true

  if (
    !restaurantName || !mealTime || !firstName || !lastName || !validEmail(email) ||
    !phone || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time) ||
    !consent || adults < 1 || adults > 20 || children < 0 || children > 20 ||
    adults + children > 20 || restaurantName.length > 120 || allergies.length > 2000 ||
    comments.length > 5000 || phone.length > 80 || firstName.length > 100 || lastName.length > 100 ||
    mealTime.length > 80 || guests.length > 100
  ) {
    return NextResponse.json({ error: 'Please complete all required fields with valid values and accept the privacy consent.' }, { status: 400 })
  }
  const bookingDate = new Date(`${date}T${time}:00`)
  if (!Number.isFinite(bookingDate.getTime()) || date < new Date().toISOString().slice(0, 10)) {
    return NextResponse.json({ error: 'Choose a valid reservation date and time.' }, { status: 400 })
  }

  try {
    const requestedHotelId = parseHotelId(body.hotelId)
    const hotelSlug = String(body.hotelSlug ?? '').trim().toLowerCase()
    const hotel = requestedHotelId
      ? await getDiningHotel(requestedHotelId)
      : await getHotelForSlug(hotelSlug)
    if (!hotel) {
      return NextResponse.json({ error: 'Select a valid hotel branch.' }, { status: 400 })
    }

    const db = createDiningServiceClient()
    const restaurantId = parseHotelId(body.restaurantId)
    let restaurantQuery = db
      .from('restaurants')
      .select('restaurant_id, restaurant_name, is_active, accepts_bookings')
      .eq('hotel_id', hotel.hotel_id)
    if (restaurantId) restaurantQuery = restaurantQuery.eq('restaurant_id', restaurantId)
    else restaurantQuery = restaurantQuery.eq('restaurant_name', restaurantName)
    const { data: restaurant, error: restaurantError } = await restaurantQuery.maybeSingle()
    if (restaurantError) throw new Error(restaurantError.message)
    if (restaurantId && !restaurant) {
      return NextResponse.json({ error: 'The selected restaurant is not available at this hotel.' }, { status: 400 })
    }
    if (restaurant && (!restaurant.is_active || !restaurant.accepts_bookings)) {
      return NextResponse.json({ error: 'This restaurant is not currently accepting table bookings.' }, { status: 400 })
    }

    const reservationId = `TBL-${randomUUID()}`
    const row = {
      reservation_id: reservationId,
      hotel_id: hotel.hotel_id,
      restaurant_id: restaurant?.restaurant_id ?? restaurantId,
      hotel_slug: hotelBranchSlug(hotel),
      hotel_name: hotel.hotel_name,
      restaurant_name: restaurant?.restaurant_name ?? restaurantName,
      meal_time: mealTime,
      adults,
      children,
      guests: guests || `${adults} adults${children ? `, ${children} children` : ''}`,
      allergies,
      first_name: firstName,
      last_name: lastName,
      email,
      phone,
      reservation_date: date,
      reservation_time: time,
      comments,
      offers_opt_in: offers,
      consent: true,
      status: 'pending',
    }
    const { error: insertError } = await db.from('table_reservations').insert(row)
    if (insertError) throw new Error(insertError.message)

    try {
      await addTableReservation({
        id: reservationId,
        hotelSlug: row.hotel_slug,
        hotelName: hotel.hotel_name,
        hotelId: hotel.hotel_id,
        restaurantId: row.restaurant_id,
        restaurant: row.restaurant_name,
        mealTime,
        guests: row.guests,
        adults,
        children,
        allergies,
        firstName,
        lastName,
        email,
        phone,
        date,
        time,
        comments,
        offers,
        consent: true,
      })
    } catch (storeError) {
      console.error('[table-reservations] legacy mirror failed:', storeError)
    }

    const guestEmail = sendGuestEmail(
      email,
      `Table request received – ${reservationId} | ${BRAND_NAME}`,
      guestEmailLayout(
        'Table request received',
        `<p>Dear ${escapeDiningHtml(firstName)},</p>
         <p>We have received your table request at <strong>${escapeDiningHtml(row.restaurant_name)}</strong>, ${escapeDiningHtml(hotel.hotel_name)}.</p>
         <p>Date: ${date}<br/>Time: ${time}<br/>Party: ${escapeDiningHtml(row.guests)}<br/>Reference: ${reservationId}</p>
         <p>Our restaurant team will confirm shortly. You will receive another email when your request is updated.</p>`
      )
    )
    const notificationEmail = hotel.reservation_notification_email || hotel.email
    const hotelEmail = notificationEmail && validEmail(notificationEmail)
      ? sendGuestEmail(
          notificationEmail,
          `New table request – ${reservationId} | ${BRAND_NAME}`,
          guestEmailLayout(
            'New table reservation request',
            `<p>A new table request has been received for <strong>${escapeDiningHtml(row.restaurant_name)}</strong> at ${escapeDiningHtml(hotel.hotel_name)}.</p>
             <p>Guest: ${escapeDiningHtml(firstName)} ${escapeDiningHtml(lastName)}<br/>Email: ${escapeDiningHtml(email)}<br/>Phone: ${escapeDiningHtml(phone)}<br/>Date: ${date} at ${time}<br/>Party: ${escapeDiningHtml(row.guests)}<br/>Meal: ${escapeDiningHtml(mealTime)}<br/>Allergies / dietary needs: ${escapeDiningHtml(allergies || 'None provided')}<br/>Comments: ${escapeDiningHtml(comments || 'None')}</p>
             <p>Reservation reference: ${reservationId}</p>`
          )
        )
      : Promise.resolve({ sent: false as const, error: 'No hotel notification email is configured.' })
    const [guestResult, hotelResult] = await Promise.all([
      guestEmail.catch((error: unknown) => ({
        sent: false as const,
        error: error instanceof Error ? error.message : 'Guest email could not be sent.',
      })),
      hotelEmail.catch((error: unknown) => ({
        sent: false as const,
        error: error instanceof Error ? error.message : 'Hotel notification could not be sent.',
      })),
    ])
    const emailWarning = guestResult.sent && hotelResult.sent
      ? undefined
      : 'Your request was saved, but one or more emails could not be sent. Please contact the hotel if you need help.'
    return NextResponse.json({ ok: true, id: reservationId, emailWarning })
  } catch (error) {
    console.error('[table-reservations] submission failed:', error)
    return NextResponse.json({ error: 'Could not save your table request. Please try again.' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  if (!(await requireDiningStaff())) {
    return NextResponse.json({ error: 'An active admin or staff session is required.' }, { status: 401 })
  }
  try {
    const body = await request.json() as { id?: unknown; reservationId?: unknown; status?: unknown; hotelId?: unknown }
    const id = String(body.id ?? body.reservationId ?? '').trim()
    const status = String(body.status ?? '') as ReservationStatus
    const hotelId = body.hotelId == null || body.hotelId === 'all' ? null : parseHotelId(body.hotelId)
    const validStatuses: ReservationStatus[] = ['pending', 'confirmed', 'declined', 'completed', 'no_show', 'cancelled']
    if (!id || !validStatuses.includes(status)) {
      return NextResponse.json({ error: 'A valid reservation and status are required.' }, { status: 400 })
    }
    if (body.hotelId != null && body.hotelId !== 'all' && !hotelId) {
      return NextResponse.json({ error: 'Select a valid hotel branch.' }, { status: 400 })
    }
    const result = await updateDiningReservationStatus(id, status, hotelId)
    if (!result) return NextResponse.json({ error: 'Reservation not found in the selected branch.' }, { status: 404 })
    return NextResponse.json({ ok: true, ...result })
  } catch (error) {
    console.error('[table-reservations] status update failed:', error)
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Reservation could not be updated.' }, { status: 500 })
  }
}
