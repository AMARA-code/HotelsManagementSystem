import { notFound } from 'next/navigation'
import PublicShell from '@/components/guest-portal/PublicShell'
import HotelDetailWithBooking from '@/components/guest-portal/HotelDetailWithBooking'
import { getBranch } from '@/lib/constants/branches'
import { getVenueMenus } from '@/lib/guest-forms/store'
import {
  branchForHotel,
  findHotelForBranch,
  parseHotelParam,
} from '@/lib/constants/hotelBranch'
import {
  getHotelById,
  getPublicHotels,
  getPublicRestaurants,
  getPublicRatePlans,
  getPublicRoomTypes,
  getRoomAmenitiesByHotel,
  getRoomTypesByHotel,
  getSeasonalPricingHighlights,
  getViewerContext,
} from '@/lib/supabase/guest-portal'

export default async function HotelDetailPage({
  params,
}: {
  params: Promise<{ hotelId: string }>
}) {
  const { hotelId } = await params
  const parsed = parseHotelParam(hotelId)
  const hotels = await getPublicHotels()

  let hotel = parsed.hotelId ? await getHotelById(parsed.hotelId) : null
  if (!hotel && parsed.slug) {
    const match = findHotelForBranch(hotels, parsed.slug)
    if (match) hotel = await getHotelById(match.hotel_id)
  }

  const branch = hotel ? branchForHotel(hotel) : parsed.slug ? getBranch(parsed.slug) : undefined
  if (!branch) notFound()

  const resolvedId = hotel?.hotel_id
  const [viewer, roomTypes, roomAmenities, allRoomTypes, seasonalPricing, ratePlans, menus, allRestaurants] =
    await Promise.all([
      getViewerContext(),
      resolvedId ? getRoomTypesByHotel(resolvedId) : Promise.resolve([]),
      resolvedId ? getRoomAmenitiesByHotel(resolvedId) : Promise.resolve({}),
      getPublicRoomTypes(),
      getSeasonalPricingHighlights(),
      getPublicRatePlans(),
      getVenueMenus(),
      getPublicRestaurants(),
    ])
  const diningRestaurants = resolvedId
    ? allRestaurants.filter((restaurant) => restaurant.hotel_id === resolvedId)
    : []

  return (
    <PublicShell
      isAuthenticated={viewer.isAuthenticated}
      isStaff={viewer.isStaff}
      branch={branch}
      hotels={hotels}
    >
      <HotelDetailWithBooking
        branch={branch}
        hotel={hotel}
        roomTypes={roomTypes}
        roomAmenities={roomAmenities}
        hotels={hotels}
        allRoomTypes={allRoomTypes}
        seasonalPricing={seasonalPricing}
        ratePlans={ratePlans}
        menus={menus}
        diningRestaurants={diningRestaurants}
        userEmail={viewer.userEmail}
        isAuthenticated={viewer.isAuthenticated}
      />
    </PublicShell>
  )
}
