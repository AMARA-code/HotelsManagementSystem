import { Suspense } from 'react'
import PublicShell from '@/components/guest-portal/PublicShell'
import BookTableForm from '@/components/guest-portal/BookTableForm'
import { getBranch } from '@/lib/constants/branches'
import {
  DEFAULT_BRANCH_SLUG,
  branchForHotel,
  findHotelForBranch,
  parseHotelParam,
  type BranchSlug,
} from '@/lib/constants/hotelBranch'
import {
  getPublicHotels,
  getPublicRestaurants,
  getViewerContext,
} from '@/lib/supabase/guest-portal'

export default async function BookTablePage({
  searchParams,
}: {
  searchParams: Promise<{
    destination?: string
    venue?: string
    restaurant?: string
    hotelId?: string
  }>
}) {
  const params = await searchParams
  const requestedSlug = (params.destination as BranchSlug) || DEFAULT_BRANCH_SLUG
  const [viewer, hotels, publicRestaurants] = await Promise.all([
    getViewerContext(),
    getPublicHotels(),
    getPublicRestaurants(),
  ])
  const requestedId = parseHotelParam(params.hotelId ?? '').hotelId
  const selectedHotel = requestedId
    ? hotels.find((hotel) => hotel.hotel_id === requestedId)
    : findHotelForBranch(hotels, requestedSlug)
  const branch = (selectedHotel ? branchForHotel(selectedHotel) : undefined) ??
    getBranch(requestedSlug) ??
    getBranch(DEFAULT_BRANCH_SLUG)!
  const hotelId = selectedHotel?.hotel_id
  const restaurants = hotelId
    ? publicRestaurants.filter((restaurant) => restaurant.hotel_id === hotelId)
    : []

  return (
    <PublicShell isAuthenticated={viewer.isAuthenticated} isStaff={viewer.isStaff} branch={branch} hotels={hotels}>
      <Suspense>
        <BookTableForm
          defaultSlug={branch.slug}
          defaultVenue={params.venue}
          defaultRestaurantId={params.restaurant}
          hotelId={hotelId}
          restaurants={restaurants}
        />
      </Suspense>
    </PublicShell>
  )
}
