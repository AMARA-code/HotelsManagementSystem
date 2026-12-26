import { createClient } from '@supabase/supabase-js'

type InvoiceBooking = {
  bookingId: number
  confirmationNo: string
  hotelId: number
  guestId: number
  checkIn: string
  totalAmount: number
  taxAmount: number
  discountAmount: number
  paymentMethod: string | null
  nights: number
  ratePerNight?: number
  roomTypeName?: string
}

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  if (!url || !key) throw new Error('Supabase admin credentials are not configured')
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
}

export async function ensureBookingInvoice(booking: InvoiceBooking) {
  const db = adminClient()
  const { data: existing, error: lookupError } = await db
    .from('invoices')
    .select('invoice_id, invoice_no')
    .eq('booking_id', booking.bookingId)
    .order('invoice_id', { ascending: false })
    .limit(1)
  if (lookupError) throw new Error(lookupError.message)
  if (existing?.[0]) return existing[0]

  const discount = Math.max(0, booking.discountAmount || 0)
  const tax = Math.max(0, booking.taxAmount || 0)
  const total = Math.max(0, booking.totalAmount || 0)
  const roomCharges = Math.max(0, total + discount - tax)
  const nights = Math.max(1, booking.nights || 1)
  const rate = booking.ratePerNight && booking.ratePerNight > 0
    ? booking.ratePerNight
    : Math.round(roomCharges / nights)
  const now = new Date().toISOString()
  const invoiceNo = `INV-${booking.confirmationNo}`.slice(0, 20)
  const roomName = booking.roomTypeName?.trim() || 'Room'

  const { data: created, error: createError } = await db
    .from('invoices')
    .insert({
      booking_id: booking.bookingId,
      hotel_id: booking.hotelId,
      guest_id: booking.guestId,
      invoice_no: invoiceNo,
      invoice_date: booking.checkIn,
      due_date: booking.checkIn,
      subtotal: roomCharges,
      discount_amount: discount,
      tax_rate: roomCharges > 0 ? Math.round((tax / roomCharges) * 100) : 16,
      tax_amount: tax,
      total_amount: total,
      paid_amount: 0,
      balance_due: total,
      currency_code: 'PKR',
      status: 'issued',
      payment_method: booking.paymentMethod,
      created_at: now,
      updated_at: now,
    })
    .select('invoice_id, invoice_no')
    .single()
  if (createError || !created) throw new Error(createError?.message ?? 'Invoice insert failed')

  const { error: itemError } = await db.from('invoice_items').insert({
    invoice_id: created.invoice_id,
    item_type: 'room_charge',
    description: `${roomName} · PKR ${rate.toLocaleString('en-PK')} × ${nights} night${nights === 1 ? '' : 's'}`,
    quantity: nights,
    unit_price: rate,
    total_price: roomCharges,
    tax_rate: 16,
  })
  if (itemError) console.error('[invoice] Room line could not be stored:', itemError.message)

  return created
}
