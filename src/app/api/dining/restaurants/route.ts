import { NextResponse } from 'next/server'
import {
  createDiningServiceClient,
  parseHotelId,
  requireDiningStaff,
  validDiningHotel,
} from '@/lib/dining/server'

function isDiningAssetUrl(value: string) {
  if (
    /^\/(?:dining|images)\/[a-zA-Z0-9._/-]+$/.test(value) &&
    !value.includes('..')
  ) return true
  const configuredUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!configuredUrl || value.includes('..')) return false
  try {
    const asset = new URL(value)
    const project = new URL(configuredUrl)
    return asset.origin === project.origin &&
      asset.pathname.startsWith('/storage/v1/object/public/dining-assets/')
  } catch {
    return false
  }
}

function diningObjectPath(value: string, hotelId: number) {
  const configuredUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!configuredUrl) return null
  try {
    const asset = new URL(value)
    const project = new URL(configuredUrl)
    const prefix = '/storage/v1/object/public/dining-assets/'
    if (asset.origin !== project.origin || !asset.pathname.startsWith(prefix)) return null
    const objectPath = decodeURIComponent(asset.pathname.slice(prefix.length))
    if (!objectPath.startsWith(`${hotelId}/`) || objectPath.includes('..')) return null
    return objectPath
  } catch {
    return null
  }
}

export async function GET(request: Request) {
  if (!(await requireDiningStaff())) {
    return NextResponse.json({ error: 'An active admin or staff session is required.' }, { status: 401 })
  }

  const hotelParam = new URL(request.url).searchParams.get('hotelId')
  const db = createDiningServiceClient()
  let query = db
    .from('restaurants')
    .select('restaurant_id, hotel_id, restaurant_name, cuisine_type, description, images, phone, email, open_time, close_time, opening_hours, menu_url, menu_file_name, accepts_bookings, display_order, is_active')
    .order('display_order')
    .order('restaurant_name')

  if (hotelParam !== 'all') {
    const hotelId = parseHotelId(hotelParam)
    if (!hotelId) return NextResponse.json({ error: 'Select a valid hotel branch.' }, { status: 400 })
    try {
      await validDiningHotel(hotelId)
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : 'Hotel branch not found.' }, { status: 404 })
    }
    query = query.eq('hotel_id', hotelId)
  }

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ restaurants: data ?? [] })
}

export async function POST(request: Request) {
  if (!(await requireDiningStaff())) {
    return NextResponse.json({ error: 'An active admin or staff session is required.' }, { status: 401 })
  }

  try {
    const body = await request.json() as Record<string, unknown>
    const hotelId = parseHotelId(body.hotelId)
    const restaurantId = body.restaurantId === null || body.restaurantId === undefined
      ? null
      : parseHotelId(body.restaurantId)
    const restaurantName = String(body.restaurantName ?? '').trim()
    const description = String(body.description ?? '').trim()
    const cuisineType = String(body.cuisineType ?? '').trim()
    const phone = String(body.phone ?? '').trim()
    const email = String(body.email ?? '').trim()
    const openingHours = body.openingHours
    const images = Array.isArray(body.images)
      ? body.images.filter((image): image is string => typeof image === 'string').map((image) => image.trim())
      : []
    const menuUrl = body.menuUrl === null || body.menuUrl === '' ? null : String(body.menuUrl)
    const menuFileName = body.menuFileName === null || body.menuFileName === '' ? null : String(body.menuFileName)
    const displayOrder = Number(body.displayOrder ?? 0)
    const acceptsBookings = body.acceptsBookings !== false
    const isActive = body.isActive !== false

    if (!hotelId || (body.restaurantId != null && !restaurantId)) {
      return NextResponse.json({ error: 'Select a valid hotel branch and restaurant.' }, { status: 400 })
    }
    if (!restaurantName || restaurantName.length > 120) {
      return NextResponse.json({ error: 'Restaurant name is required and must be 120 characters or fewer.' }, { status: 400 })
    }
    if (description.length > 5000 || cuisineType.length > 120 || phone.length > 80 || email.length > 254) {
      return NextResponse.json({ error: 'One or more restaurant fields exceed the allowed length.' }, { status: 400 })
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Enter a valid restaurant email address.' }, { status: 400 })
    }
    if (images.length < 2 || images.length > 12 || images.some((image) => !isDiningAssetUrl(image))) {
      return NextResponse.json({ error: 'Add at least two valid restaurant photos.' }, { status: 400 })
    }
    if (
      openingHours === null ||
      typeof openingHours !== 'object' ||
      Array.isArray(openingHours)
    ) {
      return NextResponse.json({ error: 'Opening hours must be supplied as structured text.' }, { status: 400 })
    }
    if (!Number.isInteger(displayOrder) || displayOrder < 0 || displayOrder > 10000) {
      return NextResponse.json({ error: 'Display order must be a non-negative whole number.' }, { status: 400 })
    }
    if (menuUrl && (
      !isDiningAssetUrl(menuUrl) ||
      !/\.(?:pdf|docx)(?:$|\?)/i.test(menuUrl)
    )) {
      return NextResponse.json({ error: 'Menu documents must be an uploaded PDF or DOCX file.' }, { status: 400 })
    }

    await validDiningHotel(hotelId)
    const db = createDiningServiceClient()
    let previousMenuUrl: string | null = null
    if (restaurantId) {
      const { data: previous, error: previousError } = await db
        .from('restaurants')
        .select('menu_url')
        .eq('restaurant_id', restaurantId)
        .eq('hotel_id', hotelId)
        .maybeSingle()
      if (previousError) return NextResponse.json({ error: previousError.message }, { status: 500 })
      previousMenuUrl = previous?.menu_url ?? null
    }

    const values = {
      hotel_id: hotelId,
      restaurant_name: restaurantName,
      cuisine_type: cuisineType || null,
      description: description || null,
      images: Array.from(new Set(images)),
      phone: phone || null,
      email: email || null,
      opening_hours: openingHours,
      menu_url: menuUrl,
      menu_file_name: menuFileName,
      accepts_bookings: acceptsBookings,
      display_order: displayOrder,
      is_active: isActive,
    }

    const selectColumns = 'restaurant_id, hotel_id, restaurant_name, cuisine_type, description, images, phone, email, open_time, close_time, opening_hours, menu_url, menu_file_name, accepts_bookings, display_order, is_active'
    const result = restaurantId
      ? await db
        .from('restaurants')
        .update(values)
        .eq('restaurant_id', restaurantId)
        .eq('hotel_id', hotelId)
        .select(selectColumns)
        .maybeSingle()
      : await db
        .from('restaurants')
        .insert(values)
        .select(selectColumns)
        .maybeSingle()
    const { data, error } = result
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    if (!data) return NextResponse.json({ error: 'Restaurant was not found for this branch.' }, { status: 404 })
    if (previousMenuUrl && previousMenuUrl !== menuUrl) {
      const oldPath = diningObjectPath(previousMenuUrl, hotelId)
      if (oldPath) {
        const { error: removeError } = await db.storage.from('dining-assets').remove([oldPath])
        if (removeError) console.warn('[dining/restaurants] old menu cleanup failed:', removeError.message)
      }
    }
    return NextResponse.json({ restaurant: data })
  } catch (error) {
    console.error('[dining/restaurants]', error)
    return NextResponse.json({ error: 'The restaurant could not be saved.' }, { status: 500 })
  }
}
