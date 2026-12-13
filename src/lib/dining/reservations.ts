import {
  createDiningServiceClient,
  hotelBranchSlug,
  parseHotelId,
  sendReservationStatusEmail,
  type ReservationStatus,
} from '@/lib/dining/server'
import { getGuestForms, type TableReservation } from '@/lib/guest-forms/store'
import { hotelToBranchSlug } from '@/lib/constants/hotelBranch'
import { setRecordStatus } from '@/lib/guest-forms/store'

type HotelBranch = {
  hotel_id: number
  hotel_name: string
  city: string | null
}

type StoredReservation = {
  reservation_id: string
  hotel_id: number
  restaurant_id: number | null
  hotel_slug: string | null
  hotel_name: string
  restaurant_name: string
  meal_time: string
  adults: number
  children: number
  guests: string
  allergies: string
  first_name: string
  last_name: string
  email: string
  phone: string
  reservation_date: string
  reservation_time: string
  comments: string
  offers_opt_in: boolean
  consent: boolean
  status: ReservationStatus
  created_at: string
  updated_at: string
}

export type ReservationRecord = TableReservation & {
  reservationId?: string
  reservationDate?: string
  reservationTime?: string
  restaurantId?: number | null
}

export function normalizeReservationStatus(status: string): ReservationStatus {
  if (status === 'cancelled') return 'declined'
  if (status === 'confirmed' || status === 'declined' || status === 'completed' || status === 'no_show') {
    return status
  }
  return 'pending'
}

function mapStoredReservation(row: StoredReservation): ReservationRecord {
  return {
    id: row.reservation_id,
    reservationId: row.reservation_id,
    status: normalizeReservationStatus(row.status),
    createdAt: row.created_at,
    hotelSlug: row.hotel_slug || '',
    hotelName: row.hotel_name,
    hotelId: row.hotel_id,
    restaurantId: row.restaurant_id,
    restaurant: row.restaurant_name,
    mealTime: row.meal_time,
    guests: row.guests || `${row.adults} adults${row.children ? `, ${row.children} children` : ''}`,
    adults: row.adults,
    children: row.children,
    allergies: row.allergies,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    phone: row.phone,
    date: row.reservation_date,
    time: row.reservation_time,
    reservationDate: row.reservation_date,
    reservationTime: row.reservation_time,
    comments: row.comments,
    offers: row.offers_opt_in,
    consent: row.consent,
  }
}

function mapLegacyReservation(row: TableReservation, hotels: HotelBranch[]): ReservationRecord {
  const hotel = row.hotelId
    ? hotels.find((item) => item.hotel_id === row.hotelId)
    : hotels.find((item) => hotelToBranchSlug(item) === row.hotelSlug)
  return {
    ...row,
    status: normalizeReservationStatus(row.status),
    hotelId: row.hotelId ?? hotel?.hotel_id,
    hotelSlug: row.hotelSlug || (hotel ? hotelToBranchSlug(hotel) ?? '' : ''),
    hotelName: row.hotelName || hotel?.hotel_name || 'Hotel branch',
    adults: row.adults ?? 1,
    children: row.children ?? 0,
    reservationId: row.id,
    reservationDate: row.date,
    reservationTime: row.time,
  }
}

export async function listDiningReservations(hotelParam: string | null) {
  const db = createDiningServiceClient()
  const { data: hotelsData, error: hotelsError } = await db
    .from('hotels')
    .select('hotel_id, hotel_name, city')
  if (hotelsError) throw new Error(hotelsError.message)
  const hotels = (hotelsData ?? []) as HotelBranch[]

  const selectedHotelId = hotelParam && hotelParam !== 'all' ? parseHotelId(hotelParam) : null
  if (hotelParam && hotelParam !== 'all' && !selectedHotelId) {
    throw new Error('Select a valid hotel branch.')
  }

  let query = db
    .from('table_reservations')
    .select('reservation_id, hotel_id, restaurant_id, hotel_slug, hotel_name, restaurant_name, meal_time, adults, children, guests, allergies, first_name, last_name, email, phone, reservation_date, reservation_time, comments, offers_opt_in, consent, status, created_at, updated_at')
    .order('created_at', { ascending: false })
  if (selectedHotelId) query = query.eq('hotel_id', selectedHotelId)
  const { data, error } = await query
  if (error) throw new Error(error.message)

  const store = await getGuestForms()
  const databaseRows = ((data ?? []) as StoredReservation[]).map(mapStoredReservation)
  const legacyRows = store.tables
    .map((row) => mapLegacyReservation(row, hotels))
    .filter((row) => !selectedHotelId || row.hotelId === selectedHotelId)
  const combined = new Map<string, ReservationRecord>()
  for (const row of legacyRows) combined.set(row.id, row)
  for (const row of databaseRows) combined.set(row.id, row)
  return Array.from(combined.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function updateDiningReservationStatus(
  id: string,
  status: ReservationStatus,
  hotelId?: number | null
) {
  const db = createDiningServiceClient()
  const { data: stored, error: lookupError } = await db
    .from('table_reservations')
    .select('*')
    .eq('reservation_id', id)
    .maybeSingle()
  if (lookupError) throw new Error(lookupError.message)

  let item: TableReservation | Record<string, unknown> | null = null
  let priorStatus = ''
  if (stored) {
    if (hotelId && stored.hotel_id !== hotelId) return null
    priorStatus = String(stored.status)
    const { data, error } = await db
      .from('table_reservations')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('reservation_id', id)
      .select('*')
      .maybeSingle()
    if (error) throw new Error(error.message)
    item = data
  } else {
    const reservations = await listDiningReservations(hotelId ? String(hotelId) : 'all')
    const reservation = reservations.find((row) => row.id === id)
    if (!reservation) return null
    priorStatus = reservation.status
    item = await setRecordStatus('tables', id, status)
  }
  if (!item) return null

  let emailWarning: string | undefined
  if (normalizeReservationStatus(priorStatus) !== normalizeReservationStatus(status)) {
    const notification = {
      reservation_id: String(('reservation_id' in item ? item.reservation_id : item.id) ?? id),
      first_name: String(('first_name' in item ? item.first_name : item.firstName) ?? ''),
      last_name: String(('last_name' in item ? item.last_name : item.lastName) ?? ''),
      email: String(item.email ?? ''),
      hotel_name: String(('hotel_name' in item ? item.hotel_name : item.hotelName) ?? ''),
      restaurant_name: String(('restaurant_name' in item ? item.restaurant_name : item.restaurant) ?? ''),
      reservation_date: String(('reservation_date' in item ? item.reservation_date : item.date) ?? ''),
      reservation_time: String(('reservation_time' in item ? item.reservation_time : item.time) ?? ''),
      guests: String(item.guests ?? ''),
      adults: typeof item.adults === 'number' ? item.adults : null,
      children: typeof item.children === 'number' ? item.children : null,
    }
    try {
      const result = await sendReservationStatusEmail(notification, status)
      if (!result.sent) emailWarning = result.error ?? 'Guest email could not be sent.'
    } catch (error) {
      emailWarning = error instanceof Error ? error.message : 'Guest email could not be sent.'
    }
  }
  return { item, emailWarning }
}

export function hotelSlugForId(hotelId: number, hotels: HotelBranch[]) {
  const hotel = hotels.find((item) => item.hotel_id === hotelId)
  return hotel ? hotelBranchSlug({ ...hotel, email: null, dining_intro: null, reservation_notification_email: null }) : ''
}

