import PublicShell from '@/components/guest-portal/PublicShell'
import HotelDetailWithBooking from '@/components/guest-portal/HotelDetailWithBooking'
import { getBranch } from '@/lib/constants/branches'
import {
  DEFAULT_BRANCH_SLUG,
  branchForHotel,
  findHotelForBranch,
} from '@/lib/constants/hotelBranch'
import {
  getHotelById,
  getPublicHotels,
  getPublicRatePlans,
  getPublicRoomTypes,
  getRoomAmenitiesByHotel,
  getRoomTypesByHotel,
  getSeasonalPricingHighlights,
  getViewerContext,
} from '@/lib/supabase/guest-portal'

export default async function RootPage() {
  const hotels = await getPublicHotels()
  const match = findHotelForBranch(hotels, DEFAULT_BRANCH_SLUG)
  const hotel = match ? await getHotelById(match.hotel_id) : null
  const branch = (hotel ? branchForHotel(hotel) : undefined) ?? getBranch(DEFAULT_BRANCH_SLUG)
  if (!branch) return null

  const resolvedId = hotel?.hotel_id
  const [viewer, roomTypes, roomAmenities, allRoomTypes, seasonalPricing, ratePlans] =
    await Promise.all([
      getViewerContext(),
      resolvedId ? getRoomTypesByHotel(resolvedId) : Promise.resolve([]),
      resolvedId ? getRoomAmenitiesByHotel(resolvedId) : Promise.resolve({}),
      getPublicRoomTypes(),
      getSeasonalPricingHighlights(),
      getPublicRatePlans(),
    ])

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
        userEmail={viewer.userEmail}
        isAuthenticated={viewer.isAuthenticated}
      />
    </PublicShell>
  )
}
