import { NextRequest, NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { ADMIN_EMAIL } from '@/lib/constants/admin'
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
    const action = body && typeof body === 'object' && 'action' in body
      ? body.action
      : null

    if (!Number.isInteger(bookingId) || bookingId < 1) {
      return NextResponse.json({ error: 'A valid bookingId is required' }, { status: 400 })
    }
    if (action !== 'verify_online' && action !== 'cash_received') {
      return NextResponse.json({ error: 'A valid payment action is required' }, { status: 400 })
    }

    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user?.email) {
      return NextResponse.json({ error: 'Sign in with a staff account to record payment' }, { status: 401 })
    }

    const { data: staff, error: staffError } = await supabaseAdmin
      .from('staff')
      .select('staff_id')
      .eq('email', user.email)
      .eq('is_active', true)
      .maybeSingle()
    if (staffError) {
      console.error('[record-payment] Staff lookup failed:', staffError)
      return NextResponse.json({ error: 'Could not verify staff access' }, { status: 500 })
    }

    const isAdmin = user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
    if (!staff && !isAdmin) {
      return NextResponse.json({ error: 'Only active staff can verify or record payments' }, { status: 403 })
    }

    const { data: booking, error: bookingError } = await supabaseAdmin
      .from('bookings')
      .select(`
        booking_id,
        confirmation_no,
        booking_status,
        payment_method,
        payment_status,
        total_amount,
        tax_amount,
        discount_amount,
        advance_payment_amount,
        jazzcash_transaction_id,
        hotel_id,
        guest_id,
        check_in_date
      `)
      .eq('booking_id', bookingId)
      .single()

    if (bookingError || !booking) {
      console.error('[record-payment] Booking lookup failed:', bookingError)
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 })
    }
    if (['cancelled', 'no_show'].includes(booking.booking_status ?? '')) {
      return NextResponse.json({ error: 'A cancelled booking cannot be marked paid' }, { status: 400 })
    }
    if (['completed', 'verified'].includes(booking.payment_status ?? '')) {
      return NextResponse.json({ success: true, alreadyPaid: true })
    }

    const transactionId = booking.jazzcash_transaction_id?.trim() ?? ''
    if (action === 'verify_online' && (
      booking.payment_status !== 'pending_verification' || !transactionId
    )) {
      return NextResponse.json(
        { error: 'No online payment reference is awaiting verification' },
        { status: 400 }
      )
    }
    if (action === 'verify_online') {
      const { data: referencePayment, error: referencePaymentError } = await supabaseAdmin
        .from('payments')
        .select('booking_id')
        .eq('transaction_ref', transactionId)
        .maybeSingle()

      if (referencePaymentError) {
        console.error('[record-payment] Payment reference lookup failed:', referencePaymentError)
        return NextResponse.json({ error: 'Could not verify the payment reference' }, { status: 500 })
      }
      if (referencePayment && referencePayment.booking_id !== bookingId) {
        return NextResponse.json({ error: 'This payment reference is already used by another booking' }, { status: 409 })
      }
    }

    const totalAmount = Number(booking.total_amount ?? 0)
    if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
      return NextResponse.json({ error: 'The booking has no valid amount to settle' }, { status: 400 })
    }

    const paymentMethod = action === 'cash_received' ? 'cash' : 'jazzcash'
    const paidAt = new Date().toISOString()
    const { data: existingInvoice, error: invoiceLookupError } = await supabaseAdmin
      .from('invoices')
      .select('invoice_id')
      .eq('booking_id', bookingId)
      .maybeSingle()

    if (invoiceLookupError) {
      console.error('[record-payment] Invoice lookup failed:', invoiceLookupError)
      return NextResponse.json({ error: 'Could not load the booking invoice' }, { status: 500 })
    }

    let invoiceId = existingInvoice?.invoice_id
    if (!invoiceId) {
      const taxAmount = Number(booking.tax_amount ?? 0)
      const subtotal = Math.max(0, totalAmount - taxAmount)
      const invoiceNo = `INV-${booking.confirmation_no}`
      const { data: createdInvoice, error: createInvoiceError } = await supabaseAdmin
        .from('invoices')
        .insert({
          booking_id: bookingId,
          hotel_id: booking.hotel_id,
          guest_id: booking.guest_id,
          invoice_no: invoiceNo,
          invoice_date: booking.check_in_date,
          due_date: booking.check_in_date,
          subtotal,
          discount_amount: Number(booking.discount_amount ?? 0),
          tax_rate: subtotal > 0 ? Math.round((taxAmount / subtotal) * 100) : 16,
          tax_amount: taxAmount,
          total_amount: totalAmount,
          paid_amount: 0,
          balance_due: totalAmount,
          currency_code: 'PKR',
          status: 'sent',
          payment_method: booking.payment_method ?? paymentMethod,
          created_at: paidAt,
          updated_at: paidAt,
        })
        .select('invoice_id')
        .single()

      if (createInvoiceError || !createdInvoice) {
        console.error('[record-payment] Invoice creation failed:', createInvoiceError)
        return NextResponse.json({ error: 'Could not create the booking invoice' }, { status: 500 })
      }
      invoiceId = createdInvoice.invoice_id
    }

    let existingPaymentQuery = supabaseAdmin
      .from('payments')
      .select('payment_id, booking_id')
      .eq('invoice_id', invoiceId)
      .eq('payment_status', 'completed')

    existingPaymentQuery = action === 'verify_online'
      ? existingPaymentQuery.eq('transaction_ref', transactionId)
      : existingPaymentQuery
        .eq('payment_method', 'cash')
        .eq('amount', totalAmount)
        .is('transaction_ref', null)

    const { data: existingPayment, error: paymentLookupError } = await existingPaymentQuery.maybeSingle()
    if (paymentLookupError) {
      console.error('[record-payment] Payment lookup failed:', paymentLookupError)
      return NextResponse.json({ error: 'Could not check the payment ledger' }, { status: 500 })
    }
    if (existingPayment && existingPayment.booking_id !== bookingId) {
      return NextResponse.json({ error: 'This payment reference is already used by another booking' }, { status: 409 })
    }

    if (!existingPayment) {
      const { error: paymentInsertError } = await supabaseAdmin
        .from('payments')
        .insert({
          invoice_id: invoiceId,
          booking_id: bookingId,
          payment_method: paymentMethod,
          payment_status: 'completed',
          amount: totalAmount,
          currency_code: 'PKR',
          transaction_ref: action === 'verify_online' ? transactionId : null,
          paid_at: paidAt,
        })

      if (paymentInsertError) {
        console.error('[record-payment] Payment ledger insert failed:', paymentInsertError)
        return NextResponse.json({ error: 'Could not record the payment in the ledger' }, { status: 500 })
      }
    }

    const { error: invoiceUpdateError } = await supabaseAdmin
      .from('invoices')
      .update({
        total_amount: totalAmount,
        paid_amount: totalAmount,
        balance_due: 0,
        status: 'paid',
        payment_method: paymentMethod,
        updated_at: paidAt,
      })
      .eq('invoice_id', invoiceId)

    if (invoiceUpdateError) {
      console.error('[record-payment] Invoice settlement failed:', invoiceUpdateError)
      return NextResponse.json({ error: 'Payment recorded, but the invoice could not be updated' }, { status: 500 })
    }

    let bookingUpdateQuery = supabaseAdmin
      .from('bookings')
      .update({
        payment_method: paymentMethod,
        payment_status: 'completed',
        advance_payment_amount: totalAmount,
        payment_verified_by: staff?.staff_id ?? null,
        payment_verified_at: paidAt,
      })
      .eq('booking_id', bookingId)

    bookingUpdateQuery = booking.payment_status
      ? bookingUpdateQuery.eq('payment_status', booking.payment_status)
      : bookingUpdateQuery.is('payment_status', null)

    const { data: updatedBooking, error: bookingUpdateError } = await bookingUpdateQuery
      .select('booking_id')
      .maybeSingle()

    if (bookingUpdateError) {
      console.error('[record-payment] Booking settlement failed:', bookingUpdateError)
      return NextResponse.json({ error: 'Payment was recorded, but booking status could not be updated' }, { status: 500 })
    }
    if (!updatedBooking) {
      return NextResponse.json(
        { error: 'Payment data was recorded, but the booking status changed. Refresh and verify it.' },
        { status: 409 }
      )
    }

    return NextResponse.json({ success: true, paymentStatus: 'completed' })
  } catch (error: unknown) {
    console.error('[record-payment] Unhandled error:', error)
    const message = error instanceof Error ? error.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
