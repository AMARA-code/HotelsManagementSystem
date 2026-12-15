import { NextRequest, NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json()
    const bookingId = body && typeof body === 'object' && 'bookingId' in body
      ? Number(body.bookingId)
      : NaN
    const transactionId = body && typeof body === 'object' && 'transactionId' in body &&
      typeof body.transactionId === 'string'
      ? body.transactionId.trim()
      : ''

    if (!Number.isInteger(bookingId) || bookingId < 1) {
      return NextResponse.json({ error: 'A valid bookingId is required' }, { status: 400 })
    }
    if (transactionId.length < 3 || transactionId.length > 120) {
      return NextResponse.json(
        { error: 'Enter a payment reference between 3 and 120 characters' },
        { status: 400 }
      )
    }

    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user?.email) {
      return NextResponse.json({ error: 'Sign in to submit a payment reference' }, { status: 401 })
    }

    const { data: booking, error: bookingError } = await supabaseAdmin
      .from('bookings')
      .select('booking_id, booking_status, payment_status, guests!inner(email)')
      .eq('booking_id', bookingId)
      .single()

    if (bookingError || !booking) {
      console.error('[payment-reference] Booking lookup failed:', bookingError)
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 })
    }

    const guest = booking.guests as { email?: string } | { email?: string }[] | null
    const guestEmail = Array.isArray(guest) ? guest[0]?.email : guest?.email
    if (!guestEmail || guestEmail.toLowerCase() !== user.email.toLowerCase()) {
      return NextResponse.json({ error: 'You do not have access to this booking' }, { status: 403 })
    }

    if (['cancelled', 'no_show'].includes(booking.booking_status ?? '')) {
      return NextResponse.json({ error: 'A cancelled booking cannot accept payment' }, { status: 400 })
    }
    if (['completed', 'verified'].includes(booking.payment_status ?? '')) {
      return NextResponse.json({ error: 'This booking is already marked as paid' }, { status: 409 })
    }
    if (booking.payment_status === 'pending_verification') {
      return NextResponse.json(
        { error: 'A payment reference is already awaiting verification' },
        { status: 409 }
      )
    }
    if (booking.payment_status && !['pending', 'failed'].includes(booking.payment_status)) {
      return NextResponse.json({ error: 'This booking cannot accept a payment reference' }, { status: 400 })
    }

    let updateQuery = supabaseAdmin
      .from('bookings')
      .update({
        payment_method: 'jazzcash',
        payment_status: 'pending_verification',
        jazzcash_transaction_id: transactionId,
      })
      .eq('booking_id', bookingId)

    updateQuery = booking.payment_status
      ? updateQuery.eq('payment_status', booking.payment_status)
      : updateQuery.is('payment_status', null)

    const { data: updatedBooking, error: updateError } = await updateQuery
      .select('booking_id')
      .maybeSingle()

    if (updateError) {
      console.error('[payment-reference] Payment reference update failed:', updateError)
      return NextResponse.json({ error: 'Could not submit the payment reference' }, { status: 500 })
    }
    if (!updatedBooking) {
      return NextResponse.json(
        { error: 'Payment status changed. Refresh your account and try again.' },
        { status: 409 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    console.error('[payment-reference] Unhandled error:', error)
    const message = error instanceof Error ? error.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
