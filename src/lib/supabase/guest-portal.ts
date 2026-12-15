import { createClient } from '@/lib/supabase/server'
import { ADMIN_EMAIL } from '@/lib/constants/admin'

export type ViewerContext = {
  userEmail: string | null
  isAuthenticated: boolean
  isStaff: boolean
}

type PublicRestaurantRow = {
  restaurant_id: number
  hotel_id: number
  restaurant_name: string
  cuisine_type: string | null
  capacity: number | null
  open_time: string | null
  close_time: string | null
  is_active: boolean
  description?: string | null
  images?: string[] | null
  phone?: string | null
  email?: string | null
  opening_hours?: { display?: string } | string | null
  menu_url?: string | null
  menu_file_name?: string | null
  accepts_bookings?: boolean | null
  display_order?: number | null
  hotels?: { hotel_name?: string | null; city?: string | null } | null
}

export async function getViewerContext(): Promise<ViewerContext> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user?.email) {
    return { userEmail: null, isAuthenticated: false, isStaff: false }
  }

  const { data: staff } = await supabase
    .from('staff')
    .select('staff_id')
    .eq('email', user.email)
    .eq('is_active', true)
    .maybeSingle()

  return {
    userEmail: user.email,
    isAuthenticated: true,
    isStaff: Boolean(staff) || user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase(),
  }
}

export async function getPublicHotels() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('hotels')
    .select('hotel_id, hotel_name, city, state_province, star_rating, total_rooms, address_line1, phone')
    .order('hotel_id', { ascending: true })

  return data ?? []
}

export async function getPublicRoomTypes() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('room_types')
    .select('room_type_id, hotel_id, type_name, type_category, description, max_occupancy, base_price, area_sqft, view_type')
    .eq('is_active', true)
    .order('hotel_id', { ascending: true })
    .order('room_type_id', { ascending: true })

  return data ?? []
}

export async function getPublicReviews() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('reviews')
    .select(
      'review_id, hotel_id, overall_rating, title, review_text, platform, created_at, is_verified, is_published, guests(first_name,last_name,city,country), hotels(hotel_name)'
    )
    .eq('is_published', true)
    .order('created_at', { ascending: false })
    .limit(24)

  return data ?? []
}

export async function getSeasonalPricingHighlights() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('seasonal_pricing')
    .select('pricing_id, season_name, start_date, end_date, price_per_night, room_types(hotel_id)')
    .eq('is_active', true)
    .order('start_date', { ascending: false })
    .limit(10)

  return (data ?? []).map((item) => ({
    pricing_id: item.pricing_id,
    season_name: item.season_name,
    start_date: item.start_date,
    end_date: item.end_date,
    price_per_night: item.price_per_night,
    hotel_id: (item.room_types as { hotel_id?: number } | null)?.hotel_id ?? 0,
  }))
}

export async function getPublicRatePlans() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('room_rate_plans')
    .select('rate_plan_id, hotel_id, plan_name, is_active')
    .eq('is_active', true)
    .order('hotel_id', { ascending: true })
    .order('rate_plan_id', { ascending: true })

  return data ?? []
}

export async function getPublicRestaurants() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('restaurants')
    .select('restaurant_id, hotel_id, restaurant_name, cuisine_type, capacity, open_time, close_time, is_active, description, images, phone, email, opening_hours, menu_url, menu_file_name, accepts_bookings, display_order, hotels(hotel_name, city)')
    .eq('is_active', true)
    .order('display_order', { ascending: true })
    .order('restaurant_name', { ascending: true })

  const rows = error
    ? (await supabase
      .from('restaurants')
      .select('restaurant_id, hotel_id, restaurant_name, cuisine_type, capacity, open_time, close_time, is_active, hotels(hotel_name, city)')
      .eq('is_active', true)
      .order('restaurant_name', { ascending: true })).data ?? []
    : data ?? []

  return (rows as unknown as PublicRestaurantRow[]).map((r) => ({
    ...r,
    description: r.description ?? null,
    images: Array.isArray(r.images) ? r.images : [],
    phone: r.phone ?? null,
    email: r.email ?? null,
    opening_hours: r.opening_hours ?? null,
    menu_url: r.menu_url ?? null,
    menu_file_name: r.menu_file_name ?? null,
    accepts_bookings: r.accepts_bookings ?? true,
    display_order: r.display_order ?? 0,
    hotel_name: r.hotels?.hotel_name ?? '',
    city: r.hotels?.city ?? '',
  }))
}

export async function getGuestIdByEmail(email: string | null) {
  if (!email) return null
  const supabase = await createClient()
  const { data } = await supabase
    .from('guests')
    .select('guest_id')
    .eq('email', email)
    .maybeSingle()
  return data?.guest_id ?? null
}

export async function getHotelById(hotelId: number) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('hotels')
    .select('hotel_id, hotel_name, city, state_province, star_rating, total_rooms, address_line1, phone, email, dining_intro')
    .eq('hotel_id', hotelId)
    .maybeSingle()

  if (!error) return data
  const fallback = await supabase
    .from('hotels')
    .select('hotel_id, hotel_name, city, state_province, star_rating, total_rooms, address_line1, phone, email')
    .eq('hotel_id', hotelId)
    .maybeSingle()
  return fallback.data ? { ...fallback.data, dining_intro: null } : null
}

export async function getRoomTypesByHotel(hotelId: number) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('room_types')
    .select('room_type_id, hotel_id, type_name, type_category, description, max_occupancy, base_price, area_sqft, view_type, bed_type, bed_count, smoking')
    .eq('hotel_id', hotelId)
    .eq('is_active', true)
    .order('base_price', { ascending: true })

  return data ?? []
}

export async function getAmenitiesByHotel(hotelId: number) {
  const supabase = await createClient()

  const roomTypes = await getRoomTypesByHotel(hotelId)
  const roomTypeIds = roomTypes.map((room) => room.room_type_id)
  if (!roomTypeIds.length) return []

  const { data: links } = await supabase
    .from('room_amenities')
    .select('amenity_id')
    .in('room_type_id', roomTypeIds)

  const amenityIds = Array.from(new Set((links ?? []).map((item) => item.amenity_id)))
  if (!amenityIds.length) return []

  const { data: amenities } = await supabase
    .from('amenities')
    .select('amenity_id, amenity_name, icon_code, amenity_type, description')
    .in('amenity_id', amenityIds)
    .order('amenity_name', { ascending: true })

  return amenities ?? []
}

export async function getRoomAmenitiesByHotel(hotelId: number) {
  const supabase = await createClient()
  const roomTypes = await getRoomTypesByHotel(hotelId)
  const roomTypeIds = roomTypes.map((room) => room.room_type_id)
  if (!roomTypeIds.length) return {}

  const { data } = await supabase
    .from('room_amenities')
    .select('room_type_id, amenities(amenity_name)')
    .in('room_type_id', roomTypeIds)

  const map: Record<number, string[]> = {}
  for (const row of data ?? []) {
    const roomTypeId = row.room_type_id as number
    const name = (row.amenities as { amenity_name?: string } | null)?.amenity_name
    if (!name) continue
    if (!map[roomTypeId]) map[roomTypeId] = []
    map[roomTypeId].push(name)
  }

  // de-dupe and keep stable order
  for (const key of Object.keys(map)) {
    map[Number(key)] = Array.from(new Set(map[Number(key)]))
  }

  return map
}

export async function getGuestAccountSnapshot(userEmail: string | null) {
  if (!userEmail) {
    return {
      guest: null,
      bookings: [],
      invoices: [],
      loyalty: null,
      stats: {
        totalVisits: 0,
        totalNights: 0,
        totalSpend: 0,
        upcomingVisits: 0,
        pendingBookings: 0,
        lastVisitDate: null as string | null,
      },
    }
  }

  const supabase = await createClient()

  const { data: guest, error: guestError } = await supabase
    .from('guests')
    .select('guest_id, first_name, last_name, email, vip_status, created_at')
    .eq('email', userEmail)
    .maybeSingle()
  if (guestError) throw guestError

  if (!guest) {
    return {
      guest: null,
      bookings: [],
      invoices: [],
      loyalty: null,
      stats: {
        totalVisits: 0,
        totalNights: 0,
        totalSpend: 0,
        upcomingVisits: 0,
        pendingBookings: 0,
        lastVisitDate: null as string | null,
      },
    }
  }

  const [bookingsResult, invoicesResult, loyaltyResult] = await Promise.all([
    supabase
      .from('bookings')
      .select('booking_id, confirmation_no, booking_status, check_in_date, check_out_date, total_nights, total_amount, payment_method, payment_status, jazzcash_transaction_id, hotels(hotel_name, city)')
      .eq('guest_id', guest.guest_id)
      .eq('is_deleted', false)
      .order('check_in_date', { ascending: false }),
    supabase
      .from('invoices')
      .select('invoice_id, invoice_no, booking_id, hotel_id, guest_id, invoice_date, total_amount, paid_amount, balance_due, payment_method, status, hotels(hotel_name), bookings(check_in_date, check_out_date, payment_status)')
      .eq('guest_id', guest.guest_id)
      .order('invoice_date', { ascending: false }),
    supabase
      .from('loyalty_program')
      .select('loyalty_id, card_number, total_points, lifetime_points, expiry_date, enrolled_at, loyalty_tiers(tier_name)')
      .eq('guest_id', guest.guest_id)
      .maybeSingle(),
  ])
  if (bookingsResult.error) throw bookingsResult.error
  if (invoicesResult.error) throw invoicesResult.error
  if (loyaltyResult.error) throw loyaltyResult.error

  const bookingRows = bookingsResult.data ?? []
  const invoiceRows = invoicesResult.data ?? []
  const loyaltyRow = loyaltyResult.data
  const loyaltyTier = Array.isArray(loyaltyRow?.loyalty_tiers)
    ? loyaltyRow.loyalty_tiers[0]
    : loyaltyRow?.loyalty_tiers
  const loyalty = loyaltyRow
    ? { ...loyaltyRow, tier_name: loyaltyTier?.tier_name ?? 'Classic' }
    : null
  const today = new Date().toISOString().slice(0, 10)

  // Checked-out / completed stays only — the true "past" visits
  const checkedOutRows = bookingRows.filter((row) => {
    const s = String(row.booking_status).toLowerCase()
    return s === 'checked_out' || s === 'completed'
  })

  // Confirmed bookings with a future check-in date
  const upcomingConfirmed = bookingRows.filter(
    (row) =>
      String(row.booking_status).toLowerCase() === 'confirmed' &&
      String(row.check_in_date) >= today
  )

  // Pending bookings (any date)
  const pendingBookings = bookingRows.filter((row) =>
    ['pending', 'pending_payment', 'pending_approval'].includes(String(row.booking_status).toLowerCase())
  ).length

  // Visits & nights: checked-out / completed stays only
  const totalVisits = checkedOutRows.length
  const totalNights = checkedOutRows.reduce((sum, row) => sum + Number(row.total_nights ?? 0), 0)

  // Spend: checked-out / completed stays only (actual past payments)
  const totalSpend = checkedOutRows.reduce((sum, row) => sum + Number(row.total_amount ?? 0), 0)

  const upcomingVisits = upcomingConfirmed.length

  // Last stay date: most recent checked-out check_out date
  const lastVisitDate =
    checkedOutRows.length > 0
      ? String(
          [...checkedOutRows].sort((a, b) =>
            String(b.check_out_date).localeCompare(String(a.check_out_date))
          )[0].check_out_date
        )
      : null

  return {
    guest,
    bookings: bookingRows,
    invoices: invoiceRows,
    loyalty,
    stats: { totalVisits, totalNights, totalSpend, upcomingVisits, pendingBookings, lastVisitDate },
  }
}