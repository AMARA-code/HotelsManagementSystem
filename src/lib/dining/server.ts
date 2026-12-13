import 'server-only'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { getViewerContext } from '@/lib/supabase/guest-portal'
import { branchForHotel, hotelToBranchSlug } from '@/lib/constants/hotelBranch'
import { guestEmailLayout, sendGuestEmail } from '@/lib/email/sendGuestEmail'
import { BRAND_NAME } from '@/lib/constants/brand'

export type ReservationStatus =
  | 'pending'
  | 'confirmed'
  | 'declined'
  | 'completed'
  | 'no_show'
  | 'cancelled'

export type DiningHotel = {
  hotel_id: number
  hotel_name: string
  city: string | null
  email: string | null
  dining_intro: string | null
  reservation_notification_email: string | null
}

export function createDiningServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error('Dining management requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.')
  }
  return createSupabaseClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function requireDiningStaff() {
  const viewer = await getViewerContext()
  return viewer.isStaff ? viewer : null
}

export function parseHotelId(value: unknown): number | null {
  const text = String(value ?? '')
  if (!/^[1-9]\d*$/.test(text)) return null
  const id = Number(text)
  return Number.isSafeInteger(id) ? id : null
}

export async function getDiningHotel(hotelId: number): Promise<DiningHotel | null> {
  const db = createDiningServiceClient()
  const { data, error } = await db
    .from('hotels')
    .select('hotel_id, hotel_name, city, email, dining_intro, reservation_notification_email')
    .eq('hotel_id', hotelId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data as DiningHotel | null
}

export async function getHotelForSlug(slug: string): Promise<DiningHotel | null> {
  const db = createDiningServiceClient()
  const { data, error } = await db
    .from('hotels')
    .select('hotel_id, hotel_name, city, email, dining_intro, reservation_notification_email')
  if (error) throw new Error(error.message)
  return ((data ?? []) as DiningHotel[]).find((hotel) =>
    hotelToBranchSlug(hotel) === slug
  ) ?? null
}

export async function validDiningHotel(hotelId: number): Promise<DiningHotel> {
  const hotel = await getDiningHotel(hotelId)
  if (!hotel) throw new Error('The selected hotel branch does not exist.')
  return hotel
}

export function escapeDiningHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char] ?? char)
}

export function statusLabel(status: ReservationStatus) {
  return {
    pending: 'Received',
    confirmed: 'Confirmed',
    declined: 'Declined',
    completed: 'Completed',
    no_show: 'No-show',
    cancelled: 'Cancelled',
  }[status]
}

export async function sendReservationStatusEmail(
  reservation: {
    reservation_id: string
    first_name: string
    last_name?: string | null
    email: string
    hotel_name: string
    restaurant_name: string
    reservation_date: string
    reservation_time: string
    guests?: string | null
    adults?: number | null
    children?: number | null
  },
  status: ReservationStatus
) {
  const title = status === 'confirmed'
    ? 'Your table is confirmed'
    : status === 'declined' || status === 'cancelled'
      ? 'Table request update'
      : `Table reservation ${statusLabel(status).toLowerCase()}`
  const party = reservation.guests ||
    `${reservation.adults ?? 1} adults${reservation.children ? `, ${reservation.children} children` : ''}`
  return sendGuestEmail(
    reservation.email,
    `${title} – ${reservation.reservation_id} | ${BRAND_NAME}`,
    guestEmailLayout(
      title,
      `<p>Dear ${escapeDiningHtml(reservation.first_name)},</p>
       <p>Your table request at <strong>${escapeDiningHtml(reservation.restaurant_name)}</strong>, ${escapeDiningHtml(reservation.hotel_name)}, is now <strong>${statusLabel(status).toLowerCase()}</strong>.</p>
       <p>Date: ${escapeDiningHtml(reservation.reservation_date)}<br/>Time: ${escapeDiningHtml(reservation.reservation_time)}<br/>Party: ${escapeDiningHtml(party)}<br/>Reference: ${escapeDiningHtml(reservation.reservation_id)}</p>
       <p>If you have questions, please contact the hotel directly.</p>`
    )
  )
}

export function hotelBranchSlug(hotel: DiningHotel) {
  return branchForHotel(hotel)?.slug ?? ''
}
